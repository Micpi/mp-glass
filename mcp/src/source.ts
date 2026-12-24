import { createHash } from 'node:crypto';
import { readFile, stat } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { basename, dirname, extname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createCanvas, loadImage, type Canvas, type Image, type SKRSContext2D } from '@napi-rs/canvas';
import { decodeDxf, flattenDxf, parseDxf } from '../../shared/dxf';
import type { Point } from '../../shared/spatial';
import { dwgVersDxf } from './dwg';
import { arrondi, Refus } from './erreurs';

/**
 * Un plan source, quel que soit son format, dans un seul repère : x vers la droite, y vers le bas, depuis son coin en haut à
 * gauche, dans l'unité du document (pixels d'une image, points d'une page PDF, unités d'un dessin).
 */
export interface Trait { calque: string; points: Point[]; ferme: boolean; plein: boolean }
export interface Texte { texte: string; at: Point; calque: string }
export interface Bloc { nom: string; calque: string; at: Point; largeur: number; profondeur: number; rotation: number }
export interface Calque { nom: string; masque: boolean; traits: number; longueur: number }
export type Format = 'dwg' | 'dxf' | 'pdf' | 'image';
export interface Zone { x: number; y: number; largeur: number; hauteur: number }
export interface Source {
  id: string; fichier: string; format: Format; page: number; pages: number; largeur: number; hauteur: number;
  unite: string; /** Mètres par unité quand le document le déclare lui-même. */ metresParUnite?: number; /** Rapport écrit sur le plan, 50 pour 1:50. */ echelleEcrite?: number;
  traits: Trait[]; textes: Texte[]; blocs: Bloc[]; calques: Calque[]; /** Le plan est une photo ou un scan : aucun trait exploitable. */ scan: boolean;
  notes: string[]; dessiner(ctx: SKRSContext2D, zone: Zone, echelle: number, calques?: ReadonlySet<string>): Promise<void>;
}
const MAX_FICHIER = 120 * 1024 * 1024;
const longueurDe = (points: Point[]) => points.reduce((sum, p, i) => i ? sum + Math.hypot(p[0] - points[i - 1]![0], p[1] - points[i - 1]![1]) : 0, 0);
function calquesDe(traits: Trait[], masques: ReadonlySet<string> = new Set()): Calque[] {
  const found = new Map<string, Calque>();
  for (const trait of traits) {
    const calque = found.get(trait.calque) ?? { nom: trait.calque, masque: masques.has(trait.calque), traits: 0, longueur: 0 };
    calque.traits++; calque.longueur += longueurDe(trait.points); found.set(trait.calque, calque);
  }
  return [...found.values()].sort((a, b) => b.longueur - a.longueur);
}
export function tracer(ctx: SKRSContext2D, traits: Iterable<Trait>, zone: Zone, k: number, epaisseur = 1, encre = '#1c2733') {
  ctx.strokeStyle = encre; ctx.fillStyle = encre; ctx.lineWidth = epaisseur; ctx.lineJoin = 'miter';
  for (const { points, ferme, plein } of traits) {
    ctx.beginPath();
    points.forEach((p, i) => { const x = (p[0] - zone.x) * k, y = (p[1] - zone.y) * k; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
    if (ferme) ctx.closePath();
    if (plein) ctx.fill();
    ctx.stroke();
  }
}
const ECHELLE = /(?:\b[ée]ch(?:elle)?|scale)?\s*[:.]?\s*\b1\s*[/:]\s*(10|20|25|33|50|75|100|125|150|200|250|500)\b/i;
const echelleEcrite = (textes: Texte[]) => { const found = new Set(textes.flatMap(t => { const m = ECHELLE.exec(t.texte); return m ? [Number(m[1])] : []; })); return found.size === 1 ? [...found][0] : undefined; };

const UNITES: Record<number, [string, number]> = { 1: ['pouces', .0254], 2: ['pieds', .3048], 4: ['millimètres', .001], 5: ['centimètres', .01], 6: ['mètres', 1], 14: ['décimètres', .1] };
function depuisDxf(data: Buffer, commun: Pick<Source, 'id' | 'fichier'>, format: Format, notes: string[]): Source {
  const drawing = parseDxf(decodeDxf(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer)), flat = flattenDxf(drawing);
  const masques = new Set(drawing.layers.filter(l => l.hidden).map(l => l.name)), visibles = flat.shapes.filter(s => !masques.has(s.layer));
  if (!visibles.length) throw new Refus('Ce dessin ne contient aucun trait visible dans l’espace objet.');
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const { points } of visibles) for (const [x, y] of points) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  const at = ([x, y]: readonly [number, number]): Point => [x - x0, y1 - y], traits = flat.shapes.map(s => ({ calque: s.layer, points: s.points.map(at), ferme: s.closed, plein: !!s.fill }));
  const unite = UNITES[drawing.units], textes = flat.texts.filter(t => !masques.has(t.layer)).map(t => ({ texte: t.text, at: at(t.at), calque: t.layer }));
  if (!unite) notes.push('Le dessin ne déclare pas son unité : l’échelle est à caler.');
  const largeur = x1 - x0, hauteur = y1 - y0;
  if (!(largeur > 0) || !(hauteur > 0)) throw new Refus('Ce dessin n’a pas d’étendue : vérifiez le fichier.');
  return {
    ...commun, format, page: 1, pages: 1, largeur, hauteur, unite: unite?.[0] ?? 'unités du dessin', ...(unite ? { metresParUnite: unite[1] } : {}), traits, textes, scan: false, notes,
    blocs: flat.placed.filter(b => !masques.has(b.layer)).map(b => ({ nom: b.name, calque: b.layer, at: at(b.at), largeur: b.size[0], profondeur: b.size[1], rotation: ((-b.rotation % 360) + 360) % 360 })),
    calques: calquesDe(traits, masques),
    async dessiner(ctx, zone, k, calques) {
      const shown = traits.filter(t => calques ? calques.has(t.calque) : !masques.has(t.calque));
      tracer(ctx, shown.filter(t => t.plein), zone, k, .5, '#8b96a3'); tracer(ctx, shown.filter(t => !t.plein), zone, k, 1.2);
      ctx.fillStyle = '#1f4f86'; ctx.font = '13px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      if (!calques) for (const t of textes) ctx.fillText(t.texte.slice(0, 60), (t.at[0] - zone.x) * k, (t.at[1] - zone.y) * k);
    },
  };
}

type Matrix = [number, number, number, number, number, number];
const fois = (m: Matrix, n: Matrix): Matrix => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
async function pdfjs() {
  const lib = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const root = dirname(createRequire(import.meta.url).resolve('pdfjs-dist/package.json'));
  lib.GlobalWorkerOptions.workerSrc = pathToFileURL(join(root, 'legacy', 'build', 'pdf.worker.mjs')).href;
  return { lib, options: { cMapUrl: join(root, 'cmaps') + '/', cMapPacked: true, standardFontDataUrl: join(root, 'standard_fonts') + '/', wasmUrl: join(root, 'wasm') + '/', verbosity: 0 } };
}
async function depuisPdf(data: Buffer, commun: Pick<Source, 'id' | 'fichier'>, page: number): Promise<Source> {
  const { lib, options } = await pdfjs(), OPS = lib.OPS as Record<string, number>;
  const document = await lib.getDocument({ data: new Uint8Array(data), ...options }).promise.catch((error: Error) => {
    throw new Refus(/password/i.test(error.message) ? 'Ce PDF est protégé par un mot de passe.' : 'Ce fichier PDF est illisible.');
  });
  if (page > document.numPages) throw new Refus(`Ce PDF a ${document.numPages} page(s) : la page ${page} n’existe pas.`);
  const sheet = await document.getPage(page), view = sheet.getViewport({ scale: 1 }), traits: Trait[] = [], notes: string[] = [];
  const list = await sheet.getOperatorList(), stack: { m: Matrix; width: number; stroke: string; fill: string }[] = [];
  let state = { m: view.transform as Matrix, width: 1, stroke: '#000000', fill: '#000000' }, points = 0, images = 0;
  const peint = new Map<number, [boolean, boolean, boolean]>([['stroke', [true, false, false]], ['closeStroke', [true, false, true]], ['fill', [false, true, true]], ['eoFill', [false, true, true]], ['fillStroke', [true, true, true]], ['eoFillStroke', [true, true, true]], ['closeFillStroke', [true, true, true]], ['closeEOFillStroke', [true, true, true]]].map(([name, flags]) => [OPS[name as string]!, flags as [boolean, boolean, boolean]]));
  const trace = (path: ArrayLike<number>, [stroke, fill, close]: [boolean, boolean, boolean]) => {
    const m = state.m, at = (x: number, y: number): Point => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]], thick = state.width * Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2]));
    const calque = fill ? `plein ${state.fill}` : `trait ${arrondi(thick, 2)} ${state.stroke}`;
    let ring: Point[] = [], x = 0, y = 0;
    const end = (closed: boolean) => { if (ring.length > 1 && points < 900_000) { points += ring.length; traits.push({ calque, points: ring, ferme: closed || close, plein: fill }); } ring = []; };
    const curve = (n: number, f: (t: number) => Point) => { for (let k = 1; k <= n; k++) ring.push(f(k / n)); };
    for (let i = 0; i < path.length;) {
      const op = path[i++]!, take = () => path[i++]!;
      if (op === 0) { end(false); x = take(); y = take(); ring.push(at(x, y)); }
      else if (op === 1) { x = take(); y = take(); ring.push(at(x, y)); }
      else if (op === 2) { const [ax, ay] = [x, y], [bx, by, cx, cy, dx, dy] = [take(), take(), take(), take(), take(), take()]; curve(8, t => { const u = 1 - t; return at(u ** 3 * ax + 3 * u * u * t * bx + 3 * u * t * t * cx + t ** 3 * dx, u ** 3 * ay + 3 * u * u * t * by + 3 * u * t * t * cy + t ** 3 * dy); }); x = dx; y = dy; }
      else if (op === 3) { const [ax, ay] = [x, y], [bx, by, cx, cy] = [take(), take(), take(), take()]; curve(6, t => { const u = 1 - t; return at(u * u * ax + 2 * u * t * bx + t * t * cx, u * u * ay + 2 * u * t * by + t * t * cy); }); x = cx; y = cy; }
      else if (op === 4) { const first = ring[0]; end(true); if (first) ring = [first]; }
      else break;
    }
    end(false);
    void stroke;
  };
  list.fnArray.forEach((fn, i) => {
    const args = list.argsArray[i] as unknown[];
    if (fn === OPS.save) stack.push({ ...state });
    else if (fn === OPS.restore) state = stack.pop() ?? state;
    else if (fn === OPS.transform) state = { ...state, m: fois(state.m, args as unknown as Matrix) };
    else if (fn === OPS.paintFormXObjectBegin) { stack.push({ ...state }); if (args[0]) state = { ...state, m: fois(state.m, [...args[0] as number[]] as Matrix) }; }
    else if (fn === OPS.paintFormXObjectEnd) state = stack.pop() ?? state;
    else if (fn === OPS.setLineWidth) state = { ...state, width: args[0] as number };
    else if (fn === OPS.setStrokeRGBColor) state = { ...state, stroke: String(args[0]) };
    else if (fn === OPS.setFillRGBColor) state = { ...state, fill: String(args[0]) };
    else if (fn === OPS.paintImageXObject || fn === OPS.paintInlineImageXObject || fn === OPS.paintImageMaskXObject) images++;
    else if (fn === OPS.constructPath) { const flags = peint.get(args[0] as number), path = (args[1] as (ArrayLike<number> | null)[] | null)?.[0]; if (flags && path) trace(path, flags); }
  });
  // Le fond blanc de la page et les cadres pleins aussi grands qu'elle ne sont pas des murs.
  const utiles = traits.filter(t => { if (!t.plein) return true; const xs = t.points.map(p => p[0]), ys = t.points.map(p => p[1]); return (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys)) < view.width * view.height * .85 && !/#f[a-f0-9]f[a-f0-9]f[a-f0-9]/i.test(t.calque); });
  const content = await sheet.getTextContent(), textes = content.items.flatMap(item => {
    if (!('str' in item) || !item.str.trim()) return [];
    const m = fois(view.transform as Matrix, item.transform as Matrix), half = item.width / 2 / (Math.hypot(item.transform[0] as number, item.transform[1] as number) || 1);
    return [{ texte: item.str.trim(), at: [m[4] + m[0] * half, m[5] + m[1] * half] as Point, calque: 'texte' }];
  });
  const scan = images > 0 && utiles.length < 40, ecrite = echelleEcrite(textes);
  if (scan) notes.push('Cette page est une image numérisée : pas de traits exploitables, la lecture se fait sur l’image.');
  // Chaque dessin de pdf.js épuise la page : rendue une fois en grand, puis découpée.
  let rendue: { canvas: Canvas; k: number } | undefined;
  return {
    ...commun, format: 'pdf', page, pages: document.numPages, largeur: view.width, hauteur: view.height, unite: 'points PDF (1/72 pouce)', ...(ecrite ? { echelleEcrite: ecrite } : {}),
    traits: utiles, textes, blocs: [], calques: calquesDe(utiles), scan, notes,
    async dessiner(ctx, zone, k, calques) {
      if (calques) { tracer(ctx, utiles.filter(t => calques.has(t.calque)), zone, k, 1.2); return; }
      const scale = Math.min(Math.max(k, 1), 5000 / Math.max(view.width, view.height));
      if (!rendue || rendue.k < scale * .99) {
        const port = sheet.getViewport({ scale }), canvas = createCanvas(Math.ceil(port.width), Math.ceil(port.height)), context = canvas.getContext('2d');
        context.fillStyle = '#fff'; context.fillRect(0, 0, canvas.width, canvas.height);
        await sheet.render({ canvas: canvas as unknown as HTMLCanvasElement, canvasContext: context as unknown as CanvasRenderingContext2D, viewport: port }).promise;
        rendue = { canvas, k: scale };
      }
      const r = rendue.k;
      ctx.drawImage(rendue.canvas, -zone.x * k, -zone.y * k, rendue.canvas.width * k / r, rendue.canvas.height * k / r);
    },
  };
}
async function depuisImage(data: Buffer, commun: Pick<Source, 'id' | 'fichier'>): Promise<Source> {
  const image: Image = await loadImage(data).catch(() => { throw new Refus('Cette image est illisible.'); });
  if (image.width * image.height > 120e6) throw new Refus('Cette image est trop grande (plus de 120 millions de pixels) : réduisez-la.');
  return {
    ...commun, format: 'image', page: 1, pages: 1, largeur: image.width, hauteur: image.height, unite: 'pixels', traits: [], textes: [], blocs: [], calques: [], scan: true,
    notes: ['Une image ne contient ni traits ni textes exploitables : les pièces se lisent sur l’image, et l’échelle est à caler sur une cote.'],
    async dessiner(ctx, zone, k) { ctx.drawImage(image, -zone.x * k, -zone.y * k, image.width * k, image.height * k); },
  };
}
export async function ouvrirSource(fichier: string, page = 1): Promise<Source> {
  const info = await stat(fichier).catch(() => undefined);
  if (!info?.isFile()) throw new Refus(`Fichier introuvable : ${fichier}`);
  if (info.size > MAX_FICHIER) throw new Refus('Ce fichier dépasse 120 Mo.');
  let data: Buffer = await readFile(fichier);
  const id = `plan-${createHash('sha256').update(data).update(String(page)).digest('hex').slice(0, 10)}`, commun = { id, fichier }, head = data.subarray(0, 12).toString('latin1');
  // Le contenu décide, pas l'extension.
  if (/^AC10\d\d/.test(head)) { const { dxf, convertisseur } = await dwgVersDxf(fichier); data = dxf; return depuisDxf(data, commun, 'dwg', [`Converti en DXF sur cet ordinateur par ${convertisseur}.`]); }
  if (data.subarray(0, 1024).toString('latin1').includes('%PDF-')) return depuisPdf(data, commun, page);
  if (head.startsWith('\x89PNG') || head.startsWith('\xff\xd8\xff') || (head.startsWith('RIFF') && head.slice(8) === 'WEBP')) return depuisImage(data, commun);
  if (extname(fichier).toLowerCase() === '.dxf') return depuisDxf(data, commun, 'dxf', []);
  throw new Refus(`Format non reconnu : ${basename(fichier)}. Formats acceptés : DWG, DXF, PDF, JPEG, PNG, WebP.`);
}
/** Une vue du plan : la zone demandée, une grille graduée dans le repère du plan, et ce que `dessus` y ajoute. */
export async function vue(source: Source, options: { zone?: Zone; largeur?: number; calques?: ReadonlySet<string>; grille?: boolean; dessus?: (ctx: SKRSContext2D, zone: Zone, k: number) => void } = {}) {
  const zone = options.zone ?? { x: 0, y: 0, largeur: source.largeur, hauteur: source.hauteur }, max = options.largeur ?? 1500;
  if (!(zone.largeur > 0) || !(zone.hauteur > 0)) throw new Refus('La zone demandée est vide.');
  const k = max / Math.max(zone.largeur, zone.hauteur), canvas = createCanvas(Math.max(1, Math.round(zone.largeur * k)), Math.max(1, Math.round(zone.hauteur * k))), ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.save(); await source.dessiner(ctx, zone, k, options.calques); ctx.restore();
  if (options.grille !== false) {
    const brut = Math.max(zone.largeur, zone.hauteur) / 9, dix = 10 ** Math.floor(Math.log10(brut)), pas = [1, 2, 5, 10].map(n => n * dix).find(n => n >= brut)!;
    ctx.font = '12px sans-serif'; ctx.lineWidth = 1;
    const label = (text: string, x: number, y: number) => { const w = ctx.measureText(text).width; ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillRect(x - 2, y - 11, w + 4, 14); ctx.fillStyle = '#b3261e'; ctx.fillText(text, x, y); };
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    for (let v = Math.ceil(zone.x / pas) * pas; v < zone.x + zone.largeur; v += pas) { const x = (v - zone.x) * k; ctx.strokeStyle = 'rgba(179,38,30,.18)'; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke(); label(String(arrondi(v)), x + 3, 12); }
    for (let v = Math.ceil(zone.y / pas) * pas; v < zone.y + zone.hauteur; v += pas) { const y = (v - zone.y) * k; ctx.strokeStyle = 'rgba(179,38,30,.18)'; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke(); label(String(arrondi(v)), 3, y - 3 < 24 ? y + 26 : y - 3); }
  }
  options.dessus?.(ctx, zone, k);
  return canvas;
}
