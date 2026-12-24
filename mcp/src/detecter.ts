import { createCanvas } from '@napi-rs/canvas';
import { insideRoom, nearestSide, roomArea, validRoom, FURNITURE_SIZES, type FurnitureKind, type OpeningKind, type Point } from '../../shared/spatial';
import { arrondi, Refus } from './erreurs';
import { tracer, type Bloc, type Source, type Zone } from './source';

export interface PieceTrouvee { nom?: string; noms: string[]; polygone: Point[]; surface: number; surfaceEcrite?: number; doutes: string[] }
export interface OuvertureTrouvee { type: OpeningKind; a: Point; b: Point; largeur: number; pieces: number[]; doutes: string[] }
export interface MeubleTrouve { type: FurnitureKind; bloc: string; at: Point; largeur: number; profondeur: number; rotation: number; piece?: number; doutes: string[] }
export interface Detection { pieces: PieceTrouvee[]; ouvertures: OuvertureTrouvee[]; meubles: MeubleTrouve[]; calquesMurs: string[]; doutes: string[] }

export const CALQUE_MUR = /\bmurs?\b|wall|cloison|porteu|ma[cç]onn|gros.?[oœ]e?uvre|a-wall|bati\b|b[aâ]ti\b/i;
const PORTE = /porte|door|\bp\d{2,3}\b|vantail/i, FENETRE = /fen[eê]tre|window|ch[aâ]ssis|glaz|vitrage|\bf\d{2,3}\b/i, BAIE = /baie|porte.?fen|french|coulissant|\bpf\b/i;
const MEUBLES: [RegExp, FurnitureKind][] = [
  [/baignoire|bath.?tub|\bbath\b/i, 'bath'], [/douche|shower/i, 'shower'], [/\bwc\b|toilet|cuvette/i, 'toilet'], [/lavabo|vasque|basin|lave.?main/i, 'basin'], [/[ée]vier|\bsink\b/i, 'sink'],
  [/plaque|cuisson|\bhob\b|cook|stove/i, 'hob'], [/frigo|r[ée]frig|fridge/i, 'fridge'], [/plan.?de.?travail|worktop|counter/i, 'worktop'], [/table.?basse|coffee/i, 'coffee_table'], [/table.?ronde|round.?table/i, 'round_table'],
  [/canap|sofa|couch/i, 'sofa'], [/fauteuil|armchair/i, 'armchair'], [/chaise|\bchair\b/i, 'chair'], [/bureau|\bdesk\b/i, 'desk'], [/\btable\b|table/i, 'table'], [/\blits?\b|lit_|\bbed\b|bed_/i, 'bed'],
  [/armoire|penderie|wardrobe|closet|placard/i, 'wardrobe'], [/[ée]tag[eè]re|biblioth|shelf|bookcase/i, 'shelf'], [/chemin[ée]e|po[eê]le|fireplace/i, 'fireplace'], [/escalier|stair/i, 'stairs'], [/plante|plant\b|arbre|tree/i, 'plant'],
];
export const meubleDe = (nom: string) => MEUBLES.find(([pattern]) => pattern.test(nom.replace(/_/g, ' ')))?.[1];
export const ouvertureDe = (nom: string): OpeningKind | undefined => { const text = nom.replace(/_/g, ' '); return BAIE.test(text) ? 'french_window' : FENETRE.test(text) ? 'window' : PORTE.test(text) ? 'door' : undefined; };
/** « 12,5 m² » : une surface écrite, qui permet de vérifier l'échelle. */
export const surfaceEcrite = (texte: string) => { const m = /(\d{1,3}(?:[.,]\d{1,2})?)\s*m\s*(?:²|2\b)/i.exec(texte); return m ? Number(m[1]!.replace(',', '.')) : undefined; };
/** Un texte qui peut être le nom d'une pièce : ni cote, ni surface, ni échelle, ni note. */
export const nomDePiece = (texte: string) => {
  const net = texte.replace(/(\d{1,3}(?:[.,]\d{1,2})?)\s*m\s*(?:²|2\b).*/i, '').replace(/[\s:–-]+$/, '').trim();
  return net.length >= 2 && net.length <= 40 && /\p{L}{2}/u.test(net) && !/[ée]chelle|scale|^plan\b|niveau|^nord$|^h\s*[=:]|hsp|\d{3,}|^\d+[.,]?\d*\s*(cm|mm|m)?$/i.test(net) ? net : undefined;
};

/** Points qui gardent la ligne à `tolerance` près (Douglas–Peucker), sur un contour fermé. */
function simplifier(ring: Point[], tolerance: number): Point[] {
  const line = (points: Point[]): Point[] => {
    if (points.length < 3) return points;
    const a = points[0]!, b = points.at(-1)!, dx = b[0] - a[0], dy = b[1] - a[1], length = Math.hypot(dx, dy);
    let far = 0, at = 0;
    for (let i = 1; i < points.length - 1; i++) { const p = points[i]!, d = length ? Math.abs((p[0] - a[0]) * dy - (p[1] - a[1]) * dx) / length : Math.hypot(p[0] - a[0], p[1] - a[1]); if (d > far) { far = d; at = i; } }
    return far <= tolerance ? [a, b] : [...line(points.slice(0, at + 1)).slice(0, -1), ...line(points.slice(at))];
  };
  // Coupé en ses deux points les plus éloignés, qui sont de vrais angles.
  let i0 = 0, i1 = 0, far = -1;
  ring.forEach((p, i) => { if (p[0] + p[1] < ring[i0]![0] + ring[i0]![1]) i0 = i; });
  ring.forEach((p, i) => { const d = Math.hypot(p[0] - ring[i0]![0], p[1] - ring[i0]![1]); if (d > far) { far = d; i1 = i; } });
  const turned = [...ring.slice(i0), ...ring.slice(0, i0)], cut = (i1 - i0 + ring.length) % ring.length;
  return [...line(turned.slice(0, cut + 1)).slice(0, -1), ...line([...turned.slice(cut), turned[0]!]).slice(0, -1)];
}
/** Les murs à moins de 4° d'un axe y sont remis, chacun à sa position moyenne ; petits crans et points alignés retirés. */
export function redresser(points: Point[], cran = .1): Point[] {
  let ring = points.map(p => [...p] as Point);
  for (let pass = 0; pass < 6; pass++) {
    const n = ring.length, xs = ring.map(p => p[0]), ys = ring.map(p => p[1]);
    ring.forEach((a, i) => {
      const j = (i + 1) % n, b = ring[j]!, dx = Math.abs(b[0] - a[0]), dy = Math.abs(b[1] - a[1]);
      if (dy < dx * .07) { const y = (a[1] + b[1]) / 2; ys[i] = ys[j] = y; } else if (dx < dy * .07) { const x = (a[0] + b[0]) / 2; xs[i] = xs[j] = x; }
    });
    ring = ring.map((_, i) => [xs[i]!, ys[i]!]);
    const before = ring.length;
    for (let i = 0; i < ring.length && ring.length > 4; i++) {
      const m = ring.length, p = ring[(i + m - 1) % m]!, a = ring[i]!, b = ring[(i + 1) % m]!, q = ring[(i + 2) % m]!, length = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const aligned = Math.abs((a[0] - p[0]) * (b[1] - p[1]) - (a[1] - p[1]) * (b[0] - p[0])) < Math.hypot(b[0] - p[0], b[1] - p[1]) * .02;
      if (aligned || length < .02) { ring.splice(i, 1); i--; continue; }
      // Un cran : deux murs parallèles décalés de moins de `cran`, réunis sur le plus long.
      const along = Math.abs(p[0] - a[0]) < .02 && Math.abs(b[0] - q[0]) < .02 ? 0 : Math.abs(p[1] - a[1]) < .02 && Math.abs(b[1] - q[1]) < .02 ? 1 : undefined;
      if (length < cran && along !== undefined) {
        const first = Math.hypot(a[0] - p[0], a[1] - p[1]) >= Math.hypot(q[0] - b[0], q[1] - b[1]), value = first ? a[along] : b[along];
        p[along] = value; q[along] = value; ring.splice(i, 1); ring.splice(i % ring.length, 1); i = Math.max(-1, i - 2);
      }
    }
    if (ring.length === before) break;
  }
  return ring;
}
interface Bande { fixe0: number; fixe1: number; de: number; a: number; vertical: boolean }
/**
 * Pièces et ouvertures lues sur les murs. Les murs sont dessinés sur une grille d'environ 2 cm ; un vide entre deux bouts de
 * mur, pas plus profond qu'un mur, est une ouverture et ferme la pièce ; chaque espace clos est une pièce. Rien n'est deviné en
 * silence : ce qui ne se lit pas avec certitude est rendu dans `doutes`. Résultats dans le repère du plan source.
 */
export async function detecter(source: Source, metresParUnite: number, options: { zone?: Zone; calquesMurs?: string[]; murMinimum?: number; ouvertureMaximum?: number } = {}): Promise<Detection> {
  const zone = options.zone ?? { x: 0, y: 0, largeur: source.largeur, hauteur: source.hauteur }, doutes: string[] = [];
  const large = zone.largeur * metresParUnite, haut = zone.hauteur * metresParUnite;
  if (!(large > 1) || !(haut > 1) || Math.max(large, haut) > 250) throw new Refus(`À cette échelle, la zone mesure ${arrondi(large, 1)} × ${arrondi(haut, 1)} m : vérifiez l’échelle, ou donnez la zone d’un seul niveau.`);
  // Pixels par mètre, une marge d'un mètre autour pour que l'extérieur fasse le tour.
  const ppm = Math.min(50, 3000 / Math.max(large, haut)), marge = Math.ceil(ppm), k = ppm * metresParUnite;
  const w = Math.ceil(zone.largeur * k) + 2 * marge, h = Math.ceil(zone.hauteur * k) + 2 * marge, bord = { x: zone.x - marge / k, y: zone.y - marge / k, largeur: w / k, hauteur: h / k };
  const encre = async (draw: (ctx: ReturnType<ReturnType<typeof createCanvas>['getContext']>) => void | Promise<void>, seuil?: number) => {
    const canvas = createCanvas(w, h), ctx = canvas.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); await draw(ctx);
    const pixels = ctx.getImageData(0, 0, w, h).data, grey = new Uint8Array(w * h), out = new Uint8Array(w * h), histogram = new Uint32Array(256);
    for (let i = 0; i < grey.length; i++) { grey[i] = Math.round(pixels[i * 4]! * .3 + pixels[i * 4 + 1]! * .59 + pixels[i * 4 + 2]! * .11); histogram[grey[i]!]!++; }
    if (seuil === undefined) {
      // Otsu, borné : un scan pâle garde ses murs, le papier n'en devient jamais un.
      let total = 0, weight = 0, sum = 0, best = 0; seuil = 130;
      for (let v = 0; v < 256; v++) total += v * histogram[v]!;
      for (let v = 0; v < 255; v++) { weight += histogram[v]!; sum += v * histogram[v]!; const rest = grey.length - weight; if (!weight || !rest) continue; const variance = weight * rest * (sum / weight - (total - sum) / rest) ** 2; if (variance > best) { best = variance; seuil = (sum / weight + (total - sum) / rest) / 2; } }
      seuil = Math.min(190, Math.max(100, seuil));
    }
    for (let i = 0; i < grey.length; i++) out[i] = grey[i]! < seuil ? 1 : 0;
    return out;
  };
  let calquesMurs = options.calquesMurs ?? [];
  for (const nom of calquesMurs) if (!source.calques.some(c => c.nom === nom)) throw new Refus(`Calque inconnu : « ${nom} ».`);
  if (!calquesMurs.length && !source.scan) {
    calquesMurs = source.calques.filter(c => !c.masque && CALQUE_MUR.test(c.nom)).map(c => c.nom);
    if (!calquesMurs.length) {
      const pleins = source.calques.filter(c => c.nom.startsWith('plein ')), epais = Math.max(0, ...source.calques.map(c => Number(/^trait ([\d.]+)/.exec(c.nom)?.[1] ?? 0)));
      calquesMurs = pleins.length ? pleins.map(c => c.nom) : source.calques.filter(c => !c.masque && (source.format !== 'pdf' || Number(/^trait ([\d.]+)/.exec(c.nom)?.[1] ?? 0) >= epais * .8)).map(c => c.nom);
      doutes.push(`Aucun calque ne porte un nom de mur : murs lus sur ${calquesMurs.slice(0, 6).map(n => `« ${n} »`).join(', ')}. À vérifier sur l’aperçu, ou précisez calques_murs.`);
    }
  }
  const choisis = new Set(calquesMurs), tout = await encre(ctx => source.dessiner(ctx, bord, k), source.scan ? undefined : 215);
  let mur: Uint8Array;
  if (source.scan) {
    // Sur une image, un mur est un trait épais : les traits fins (cotes, meubles, vitrages) disparaissent.
    const r = Math.max(1, Math.floor((options.murMinimum ?? .06) * ppm / 2)); mur = ouvrir(tout, w, h, r);
  } else mur = await encre(ctx => tracer(ctx, source.traits.filter(t => choisis.has(t.calque)), bord, k, 1.5, '#000'), 160);

  const maxVide = Math.round((options.ouvertureMaximum ?? 2.6) * ppm), minVide = Math.max(4, Math.round(.45 * ppm)), profondeur = Math.round(.55 * ppm), bandes: Bande[] = [];
  const lu = (vertical: boolean, fixe: number, long: number) => mur[vertical ? long * w + fixe : fixe * w + long]!;
  for (const vertical of [false, true]) {
    const across = vertical ? w : h, along = vertical ? h : w; let ouvertes: Bande[] = [];
    for (let f = 0; f < across; f++) {
      const suivantes: Bande[] = []; let dernier = -1;
      for (let l = 0; l < along; l++) if (lu(vertical, f, l)) {
        const vide = l - dernier - 1;
        if (dernier >= 0 && vide >= minVide && vide <= maxVide) {
          const bande = ouvertes.find(b => Math.abs(b.de - dernier - 1) <= 3 && Math.abs(b.a - l) <= 3);
          if (bande) { bande.fixe1 = f; bande.de = Math.min(bande.de, dernier + 1); bande.a = Math.max(bande.a, l); suivantes.push(bande); ouvertes = ouvertes.filter(b => b !== bande); }
          else suivantes.push({ fixe0: f, fixe1: f, de: dernier + 1, a: l, vertical });
        }
        dernier = l;
      }
      bandes.push(...ouvertes); ouvertes = suivantes;
    }
    bandes.push(...ouvertes);
  }
  // Une ouverture n'est pas plus profonde qu'un mur, et l'espace de part et d'autre est libre.
  const libre = (b: Bande, fixe: number) => { if (fixe < 0 || fixe >= (b.vertical ? w : h)) return true; let n = 0; for (let l = b.de; l < b.a; l++) if (!lu(b.vertical, fixe, l)) n++; return n > (b.a - b.de) * .75; };
  const vides = bandes.filter(b => b.fixe1 - b.fixe0 + 1 <= profondeur && libre(b, b.fixe0 - 2) && libre(b, b.fixe1 + 2));
  // Deux faces d'un même mur (trait double) donnent deux bandes : réunies en une seule ouverture.
  const reunies: Bande[] = [];
  for (const b of vides.sort((p, q) => p.fixe0 - q.fixe0)) {
    const twin = reunies.find(o => o.vertical === b.vertical && Math.abs(o.de - b.de) <= 4 && Math.abs(o.a - b.a) <= 4 && b.fixe0 - o.fixe1 <= profondeur);
    if (twin) { twin.fixe1 = Math.max(twin.fixe1, b.fixe1); } else reunies.push({ ...b });
  }
  const clos = mur.slice();
  for (const b of reunies) for (let f = b.fixe0; f <= b.fixe1; f++) for (let l = b.de; l < b.a; l++) clos[b.vertical ? l * w + f : f * w + l] = 1;
  // Espaces clos, par remplissage ; celui qui touche le bord est l'extérieur (0).
  const zones = new Int32Array(w * h).fill(-1), tailles: number[] = []; const pile: number[] = [];
  const remplir = (from: number, id: number) => {
    let n = 0; pile.push(from); zones[from] = id;
    while (pile.length) {
      const i = pile.pop()!, x = i % w; n++;
      if (x > 0 && !clos[i - 1] && zones[i - 1]! < 0) { zones[i - 1] = id; pile.push(i - 1); }
      if (x < w - 1 && !clos[i + 1] && zones[i + 1]! < 0) { zones[i + 1] = id; pile.push(i + 1); }
      if (i >= w && !clos[i - w] && zones[i - w]! < 0) { zones[i - w] = id; pile.push(i - w); }
      if (i < w * (h - 1) && !clos[i + w] && zones[i + w]! < 0) { zones[i + w] = id; pile.push(i + w); }
    }
    tailles[id] = n;
  };
  remplir(0, 0);
  for (let i = 0; i < clos.length; i++) if (!clos[i] && zones[i]! < 0) remplir(i, tailles.length);
  const versPlan = (x: number, y: number): Point => [bord.x + x / k, bord.y + y / k], metres = (p: Point): Point => [p[0] * metresParUnite, p[1] * metresParUnite];
  // Positions exactes des murs d'un dessin : un mur lu à un pixel près reprend celle du trait.
  const lignes: [number[], number[]] = [[], []], bouts: [number[], number[]] = [[], []];
  if (!source.scan) for (const t of source.traits) if (choisis.has(t.calque)) { const n = t.points.length; for (let i = 0; i < (t.ferme ? n : n - 1); i++) { const a = t.points[i]!, b = t.points[(i + 1) % n]!; for (const axis of [0, 1] as const) if (Math.abs(a[axis] - b[axis]) * metresParUnite < .002 && Math.abs(a[1 - axis]! - b[1 - axis]!) * metresParUnite > .04) { bouts[axis].push(a[axis]); if (Math.abs(a[1 - axis]! - b[1 - axis]!) * metresParUnite > .3) lignes[axis].push(a[axis]); } } }
  const caler = (value: number, axis: 0 | 1, parmi = lignes, portee = 1.8) => { let best = value, gap = portee / k; for (const line of parmi[axis]) if (Math.abs(line - value) < gap) { gap = Math.abs(line - value); best = line; } return best; };
  // L'intérieur d'un mur dessiné par ses deux faces est clos lui aussi : une pièce contient au moins un carré de 55 cm.
  const habitable = new Set<number>(), coeur = eroder(Uint8Array.from(zones, z => z > 0 ? 1 : 0), w, h, Math.round(.275 * ppm));
  for (let i = 0; i < coeur.length; i++) if (coeur[i]) habitable.add(zones[i]!);
  const pieces: PieceTrouvee[] = [], numero = new Map<number, number>();
  for (let id = 1; id < tailles.length; id++) {
    if (tailles[id]! < .7 * ppm * ppm || !habitable.has(id)) continue;
    const ring = contour(zones, w, h, id).map(([x, y]) => [x / ppm, y / ppm] as Point);
    let points = redresser(simplifier(ring, .055));
    for (let t = .08; points.length > 40 && t < .6; t *= 1.5) points = redresser(simplifier(ring, t));
    const polygone = points.map(([x, y]): Point => { const p = versPlan(x * ppm, y * ppm); return [caler(p[0], 0), caler(p[1], 1)]; }), forme = { polygon: polygone.map(metres) };
    if (!validRoom(forme) || roomArea(forme) < .7) continue;
    numero.set(id, pieces.length);
    pieces.push({ noms: [], polygone, surface: roomArea(forme), doutes: [] });
  }
  // Un meuble fermé dessiné avec les murs n'est pas une pièce dans la pièce.
  const dedans = pieces.map((p, i) => pieces.some((q, j) => i !== j && q.surface > p.surface && p.polygone.every(c => insideRoom({ polygon: q.polygone }, c))));
  const gardees = pieces.filter((_, i) => !dedans[i]), nouveau = new Map(pieces.map((p, i) => [i, gardees.indexOf(p)]));
  const pieceA = (p: Point) => gardees.findIndex(r => insideRoom({ polygon: r.polygone }, p));
  for (const t of source.textes) {
    const at = pieceA(t.at); if (at < 0) continue;
    const surface = surfaceEcrite(t.texte), nom = nomDePiece(t.texte), piece = gardees[at]!;
    if (surface !== undefined) piece.surfaceEcrite ??= surface;
    if (nom) piece.noms.push(nom);
  }
  for (const piece of gardees) {
    if (piece.noms.length === 1) piece.nom = piece.noms[0]!;
    else if (piece.noms.length) { piece.nom = piece.noms[0]!; piece.doutes.push(`Plusieurs textes dans cette pièce (${piece.noms.slice(0, 5).join(', ')}) : nom à confirmer, ou deux pièces à séparer.`); }
    else piece.doutes.push('Aucun nom lisible dans cette pièce : nom à donner.');
    if (piece.surfaceEcrite && Math.abs(piece.surface - piece.surfaceEcrite) > Math.max(.5, piece.surfaceEcrite * .08)) piece.doutes.push(`Le plan écrit ${piece.surfaceEcrite} m², le contour lu fait ${arrondi(piece.surface, 1)} m².`);
  }
  const ecrites = gardees.filter(p => p.surfaceEcrite), rapports = ecrites.map(p => p.surface / p.surfaceEcrite!).sort((a, b) => a - b), milieu = rapports[Math.floor(rapports.length / 2)];
  if (milieu && Math.abs(milieu - 1) > .08) doutes.push(`Les surfaces lues valent ${arrondi(milieu, 2)} fois celles écrites sur le plan : l’échelle est sans doute à multiplier par ${arrondi(1 / Math.sqrt(milieu), 3)}.`);
  const ouvertures: OuvertureTrouvee[] = [];
  for (const b of reunies) {
    const milieuFixe = (b.fixe0 + b.fixe1 + 1) / 2, milieuLong = (b.de + b.a) / 2, zoneA = (f: number) => { const x = Math.round(b.vertical ? f : milieuLong), y = Math.round(b.vertical ? milieuLong : f); return x < 0 || y < 0 || x >= w || y >= h ? 0 : zones[y * w + x]!; };
    const voisin = (sens: number) => { for (let d = 1; d < .6 * ppm; d++) { const z = zoneA((sens > 0 ? b.fixe1 : b.fixe0) + sens * d); if (z >= 0) return z; } return -1; };
    const cotes = [voisin(-1), voisin(1)];
    if (cotes[0] === cotes[1]) continue;
    const autour = cotes.flatMap(z => { const n = nouveau.get(numero.get(z) ?? -1); return n === undefined || n < 0 ? [] : [n]; });
    if (!autour.length) continue;
    const bout = (l: number): Point => { const [x, y] = b.vertical ? versPlan(milieuFixe, l) : versPlan(l, milieuFixe); return b.vertical ? [x, caler(y, 1, bouts, 2.6)] : [caler(x, 0, bouts, 2.6), y]; }, a = bout(b.de), c = bout(b.a), largeur = Math.hypot(c[0] - a[0], c[1] - a[1]) * metresParUnite, exterieur = cotes.includes(0), centre: Point = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], notes: string[] = [];
    // Un vitrage se dessine par des traits le long du mur, une porte laisse le passage vide.
    let vitrage = 0; for (let f = b.fixe0; f <= b.fixe1; f++) { let n = 0; for (let l = b.de; l < b.a; l++) n += tout[b.vertical ? l * w + f : f * w + l]!; if (n > (b.a - b.de) * .85) vitrage++; }
    const proche = source.blocs.filter(o => ouvertureDe(o.nom) && Math.hypot(o.at[0] - centre[0], o.at[1] - centre[1]) * metresParUnite < .9).sort((p, q) => Math.hypot(p.at[0] - centre[0], p.at[1] - centre[1]) - Math.hypot(q.at[0] - centre[0], q.at[1] - centre[1]))[0];
    let type: OpeningKind = vitrage ? 'window' : 'door';
    if (proche) type = ouvertureDe(proche.nom)!;
    else {
      if (vitrage && !exterieur) notes.push('Vitrage lu entre deux pièces : fenêtre intérieure ou porte, à confirmer.');
      else if (vitrage && largeur >= 1.3) notes.push('Fenêtre ou porte-fenêtre : le plan vu de dessus ne le dit pas.');
      else if (!vitrage && exterieur) notes.push('Vide dans un mur extérieur : porte, fenêtre ou baie, à confirmer.');
      else if (!vitrage && largeur > 1.15) notes.push('Large passage : porte ou simple ouverture sans porte, à confirmer.');
    }
    ouvertures.push({ type, a, b: c, largeur, pieces: autour, doutes: notes });
  }
  if (!gardees.length) doutes.push('Aucune pièce fermée trouvée : précisez calques_murs, ouverture_maximum, ou tracez les pièces à la main avec modifier_pieces.');
  const meubles = source.blocs.flatMap(bloc => { const meuble = placer(bloc, gardees, metresParUnite); return meuble ? [meuble] : []; })
    // Un bloc fait de blocs du même meuble (un lit et son oreiller) n'en est qu'un : le plus grand.
    .sort((p, q) => q.largeur * q.profondeur - p.largeur * p.profondeur).filter((m, i, all) => !all.slice(0, i).some(o => o.type === m.type && Math.hypot(o.at[0] - m.at[0], o.at[1] - m.at[1]) * metresParUnite < Math.min(o.largeur, o.profondeur) / 2));
  return { pieces: gardees, ouvertures, meubles, calquesMurs, doutes };
}
/** Un bloc nommé comme un meuble, son dos tourné vers le mur le plus proche : le nom d'un bloc ne dit pas où est son dos. */
function placer(bloc: Bloc, pieces: PieceTrouvee[], metresParUnite: number): MeubleTrouve | undefined {
  const type = meubleDe(bloc.nom); if (!type) return undefined;
  const piece = pieces.findIndex(p => insideRoom({ polygon: p.polygone }, bloc.at)); if (piece < 0) return undefined;
  const cotes = [bloc.largeur * metresParUnite, bloc.profondeur * metresParUnite] as const, usuel = FURNITURE_SIZES[type];
  if (Math.min(...cotes) < .1 || Math.max(...cotes) > 12) return undefined;
  let best = { score: Infinity, largeur: cotes[0], profondeur: cotes[1], rotation: bloc.rotation };
  for (let quart = 0; quart < 4; quart++) {
    const [largeur, profondeur] = quart % 2 ? [cotes[1], cotes[0]] : cotes, rotation = (bloc.rotation + quart * 90) % 360, angle = rotation * Math.PI / 180;
    const dos: Point = [bloc.at[0] + Math.sin(angle) * profondeur / 2 / metresParUnite, bloc.at[1] - Math.cos(angle) * profondeur / 2 / metresParUnite];
    const mal = Math.abs(usuel.width / usuel.depth - 1) > .15 && Math.abs(largeur / profondeur - 1) > .1 && (usuel.width > usuel.depth) !== (largeur > profondeur);
    // Loin des murs (table basse au milieu du salon), le sens du dessin est gardé.
    const score = Math.min(.6, nearestSide({ polygon: pieces[piece]!.polygone }, dos).distance * metresParUnite) + quart * .001 + (mal ? 100 : 0);
    if (score < best.score - 1e-6) best = { score, largeur, profondeur, rotation };
  }
  return { type, bloc: bloc.nom, at: bloc.at, largeur: best.largeur, profondeur: best.profondeur, rotation: best.rotation, piece, doutes: type === 'chair' || type === 'armchair' || type === 'desk' ? ['Sens du meuble déduit du mur le plus proche.'] : [] };
}
/** Un passage d'érosion (`tous`) ou de dilatation, le long d'un axe, sur 2r + 1 pixels. */
function passe(input: Uint8Array, w: number, h: number, r: number, vertical: boolean, tous: boolean) {
    const out = new Uint8Array(input.length), across = vertical ? w : h, along = vertical ? h : w, step = vertical ? w : 1;
    for (let f = 0; f < across; f++) {
      const base = vertical ? f : f * w; let n = 0;
      for (let l = -r; l < along; l++) {
        if (l + r < along) n += input[base + (l + r) * step]!;
        if (l - r - 1 >= 0) n -= input[base + (l - r - 1) * step]!;
        if (l >= 0) out[base + l * step] = tous ? n === 2 * r + 1 ? 1 : 0 : n ? 1 : 0;
      }
    }
    return out;
}
const eroder = (source: Uint8Array, w: number, h: number, r: number) => passe(passe(source, w, h, r, false, true), w, h, r, true, true);
/** Érosion puis dilatation d'un carré de côté 2r + 1 : ne garde que ce qui est au moins aussi épais. */
const ouvrir = (source: Uint8Array, w: number, h: number, r: number) => passe(passe(eroder(source, w, h, r), w, h, r, false, false), w, h, r, true, false);
/** Le contour extérieur d'un espace, sur les arêtes de ses pixels, x vers la droite et y vers le bas. */
function contour(zones: Int32Array, w: number, h: number, id: number): Point[] {
  const start = zones.indexOf(id), dedans = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && zones[y * w + x] === id;
  let x = start % w, y = Math.floor(start / w), dir = 0; const x0 = x, y0 = y, out: Point[] = [], pas = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;
  // L'espace reste à droite du chemin : pixel devant à droite et devant à gauche, selon la direction.
  const droite = [[0, 0], [-1, 0], [-1, -1], [0, -1]] as const, gauche = [[0, -1], [0, 0], [-1, 0], [-1, -1]] as const;
  for (let guard = 0; guard < 8 * w * h; guard++) {
    if (dedans(x + gauche[dir]![0], y + gauche[dir]![1])) { out.push([x, y]); dir = (dir + 3) % 4; }
    else if (!dedans(x + droite[dir]![0], y + droite[dir]![1])) { out.push([x, y]); dir = (dir + 1) % 4; }
    x += pas[dir]![0]; y += pas[dir]![1];
    if (x === x0 && y === y0 && out.length) break;
  }
  return [[x0, y0], ...out.filter(p => p[0] !== x0 || p[1] !== y0)];
}
