import { randomUUID } from 'node:crypto';
import { mkdir, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { insideRoom, nearestSide, parseSpatial, roomArea, sideLength, validRoom, type Point, type SpatialFloor, type SpatialPlan, type SpatialRoom } from '../../shared/spatial';
import type { Detection } from './detecter';
import { arrondi, Refus } from './erreurs';

/** Ce qui n'est pas certain reste écrit jusqu'à ce que la personne ait tranché. `sujet` : ce qu'une correction lève d'elle-même. */
export interface Doute { id: string; sur: string; sujet: 'echelle' | 'nom' | 'forme' | 'type' | 'mobilier' | 'autre'; texte: string }
export interface Echelle { metresParUnite: number; preuve: string }
export interface Calage { plan: string; metresParUnite: number; origine: Point; /** Partie du document que couvre ce niveau. */ zone?: { x: number; y: number; largeur: number; hauteur: number } }
export interface Brouillon {
  id: string; nom: string; cree: string; modifie: string; plan: SpatialPlan; doutes: Doute[]; numero: number;
  sources: Record<string, { fichier: string; page: number; format: string }>; echelles: Record<string, Echelle>; calages: Record<string, Calage>; maison?: string;
  /** Le plan de cette maison au moment du départ : seuls les changements faits depuis lui sont proposés. */ depart?: SpatialPlan;
}
export const dossierDonnees = () => process.env.MP_NEXUS_DOSSIER || join(homedir(), '.mp-nexus');
const ID = /^[a-z0-9-]{1,80}$/;
const chemin = (id: string) => { if (!ID.test(id)) throw new Refus(`Brouillon inconnu : ${id}`); return join(dossierDonnees(), 'brouillons', `${id}.json`); };
/** Écrit entier ou pas du tout. */
export async function ecrire(path: string, data: string | Buffer) {
  await mkdir(join(path, '..'), { recursive: true });
  const partial = `${path}.${randomUUID().slice(0, 8)}.part`;
  await writeFile(partial, data, { mode: 0o600 }); await rename(partial, path);
}
export const simple = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
export function identifiant(nom: string, pris: ReadonlySet<string>, sinon = 'element') {
  const base = (simple(nom) || sinon).slice(0, 56); let id = base;
  for (let n = 2; pris.has(id); n++) id = `${base}-${n}`;
  return id;
}
export async function nouveauBrouillon(nom: string, plan?: SpatialPlan, maison?: string): Promise<Brouillon> {
  const now = new Date().toISOString();
  const brouillon: Brouillon = { id: `${simple(nom).slice(0, 40) || 'plan'}-${randomUUID().slice(0, 6)}`, nom, cree: now, modifie: now, plan: plan ? structuredClone(plan) : { version: 1, enabled: true, floors: [] }, doutes: [], numero: 1, sources: {}, echelles: {}, calages: {}, ...(maison ? { maison } : {}), ...(maison && plan ? { depart: structuredClone(plan) } : {}) };
  await sauver(brouillon); return brouillon;
}
export async function sauver(brouillon: Brouillon) { brouillon.modifie = new Date().toISOString(); await ecrire(chemin(brouillon.id), `${JSON.stringify(brouillon, null, 1)}\n`); }
export async function lireBrouillon(id: string): Promise<Brouillon> {
  const text = await readFile(chemin(id), 'utf8').catch(() => { throw new Refus(`Brouillon inconnu : ${id}. Appelez lire_brouillon sans argument pour la liste.`); });
  return JSON.parse(text) as Brouillon;
}
export async function listerBrouillons() {
  const names = (await readdir(join(dossierDonnees(), 'brouillons')).catch(() => [] as string[])).filter(n => n.endsWith('.json'));
  const all = await Promise.all(names.map(n => lireBrouillon(n.slice(0, -5)).catch(() => undefined)));
  return all.filter(b => !!b).sort((a, b) => a.modifie < b.modifie ? 1 : -1);
}
export const supprimerBrouillon = (id: string) => rm(chemin(id));

export function douter(b: Brouillon, sur: string, sujet: Doute['sujet'], texte: string) {
  if (b.doutes.some(d => d.sur === sur && d.texte === texte)) return;
  b.doutes.push({ id: `d${b.numero++}`, sur, sujet, texte });
}
export const lever = (b: Brouillon, sur: string, sujet?: Doute['sujet']) => { b.doutes = b.doutes.filter(d => d.sur !== sur || (sujet && d.sujet !== sujet)); };
export const niveau = (b: Brouillon, id: string): SpatialFloor => {
  const found = b.plan.floors.find(f => f.id === id) ?? b.plan.floors.find(f => simple(f.name) === simple(id));
  if (!found) throw new Refus(`Niveau inconnu : ${id}. Niveaux du brouillon : ${b.plan.floors.map(f => `${f.id} (${f.name})`).join(', ') || 'aucun'}.`);
  return found;
};
/** Une pièce par son identifiant, ou par son nom s'il est le seul de ce nom. */
export function pieceDe(b: Brouillon, ref: string, floor?: SpatialFloor): { floor: SpatialFloor; room: SpatialRoom } {
  const all = (floor ? [floor] : b.plan.floors).flatMap(f => f.rooms.map(room => ({ floor: f, room })));
  const exact = all.find(e => e.room.id === ref), named = all.filter(e => simple(e.room.name) === simple(ref));
  if (exact) return exact;
  if (named.length === 1) return named[0]!;
  throw new Refus(named.length ? `Plusieurs pièces s’appellent « ${ref} » : ${named.map(e => e.room.id).join(', ')}. Donnez l’identifiant.` : `Pièce inconnue : ${ref}.`);
}
export const idsPieces = (b: Brouillon) => new Set(b.plan.floors.flatMap(f => f.rooms.map(r => r.id)));
const cm = (v: number) => arrondi(v, 3);
export const point = (p: readonly number[]): Point => [cm(p[0]!), cm(p[1]!)];
/** Du repère du document aux mètres du niveau, et retour. */
export const enMetres = (c: Calage, p: readonly number[]): Point => [(p[0]! - c.origine[0]) * c.metresParUnite, (p[1]! - c.origine[1]) * c.metresParUnite];
export const enPlan = (c: Calage, p: readonly number[]): Point => [p[0]! / c.metresParUnite + c.origine[0], p[1]! / c.metresParUnite + c.origine[1]];
export function calageDe(b: Brouillon, floor: SpatialFloor): Calage {
  const found = b.calages[floor.id];
  if (!found) throw new Refus(`Le niveau « ${floor.name} » n’est pas relié à un plan : donnez les positions en mètres (repere: "metres").`);
  return found;
}
export function verifierPiece(room: SpatialRoom) {
  if (room.polygon.length > 40) throw new Refus(`« ${room.name} » a ${room.polygon.length} angles, 40 au plus.`);
  if (room.polygon.some(p => p.some(v => !Number.isFinite(v) || Math.abs(v) > 200))) throw new Refus(`« ${room.name} » sort des limites (200 m) : vérifiez l’échelle et l’origine.`);
  if (!validRoom(room)) throw new Refus(`Le contour de « ${room.name} » est impossible : ses murs se croisent, ou il a moins de trois angles.`);
}
/** Met une ouverture sur le mur le plus proche de `at` (mètres), dans `room` ou n'importe quelle pièce du niveau. */
export function murProche(rooms: SpatialRoom[], at: Point, portee = .6) {
  const best = rooms.map(room => ({ room, ...nearestSide(room, at) })).sort((a, b) => a.distance - b.distance)[0];
  return best && best.distance <= portee ? best : undefined;
}
/** Reporte une détection sur un niveau, avec tous ses doutes. */
export function appliquer(b: Brouillon, floor: SpatialFloor, calage: Calage, found: Detection, avecMobilier: boolean) {
  for (const room of floor.rooms) for (const key of [room.id, ...[...room.openings ?? [], ...room.furniture ?? []].map(o => `${room.id}/${o.id}`)]) lever(b, key);
  lever(b, floor.id, 'forme'); floor.rooms = []; b.calages[floor.id] = calage;
  const pris = idsPieces(b), rooms = found.pieces.map((piece, i) => {
    const nom = (piece.nom ?? `Pièce ${i + 1}`).slice(0, 80), id = identifiant(nom, pris, 'piece'); pris.add(id);
    const room: SpatialRoom = { id, name: nom, polygon: piece.polygone.map(p => point(enMetres(calage, p))) };
    verifierPiece(room); floor.rooms.push(room);
    for (const texte of piece.doutes) douter(b, id, /nom/i.test(texte) ? 'nom' : 'forme', texte);
    return room;
  });
  for (const ouverture of found.ouvertures) {
    const at = enMetres(calage, [(ouverture.a[0] + ouverture.b[0]) / 2, (ouverture.a[1] + ouverture.b[1]) / 2]);
    const wall = murProche(ouverture.pieces.map(n => rooms[n]!), at, .9);
    if (!wall || (wall.room.openings?.length ?? 0) >= 24) { douter(b, floor.id, 'forme', `Une ouverture de ${arrondi(ouverture.largeur, 2)} m vers ${point(at).join(' ; ')} m n’a pas pu être posée.`); continue; }
    const openings = wall.room.openings ??= [], id = identifiant(ouverture.type === 'door' ? 'porte' : ouverture.type === 'window' ? 'fenetre' : 'porte-fenetre', new Set(openings.map(o => o.id)));
    openings.push({ id, kind: ouverture.type, side: wall.side, at: arrondi(wall.t, 4), width: Math.min(12, Math.max(.3, arrondi(ouverture.largeur, 2))) });
    for (const texte of ouverture.doutes) douter(b, `${wall.room.id}/${id}`, 'type', texte);
  }
  if (avecMobilier) for (const meuble of found.meubles) {
    const room = rooms[meuble.piece!]!, list = room.furniture ??= []; if (list.length >= 60) continue;
    const id = identifiant(meuble.type.replace('_', '-'), new Set(list.map(o => o.id)));
    list.push({ id, kind: meuble.type, at: point(enMetres(calage, meuble.at)), width: arrondi(meuble.largeur, 2), depth: arrondi(meuble.profondeur, 2), ...(Math.round(meuble.rotation) % 360 ? { rotation: Math.round(meuble.rotation) % 360 } : {}) });
    for (const texte of meuble.doutes) douter(b, `${room.id}/${id}`, 'mobilier', texte);
  }
  for (const texte of found.doutes) douter(b, floor.id, 'forme', texte);
}
/** Erreurs qui empêchent d'enregistrer, et remarques qui méritent un regard. */
export function valider(b: Brouillon): { erreurs: string[]; remarques: string[] } {
  const erreurs: string[] = [], remarques: string[] = [];
  if (!b.plan.floors.length) erreurs.push('Le brouillon n’a aucun niveau.');
  for (const floor of b.plan.floors) {
    if (!floor.rooms.length) { erreurs.push(`Le niveau « ${floor.name} » n’a aucune pièce.`); continue; }
    const noms = new Map<string, number>();
    for (const room of floor.rooms) {
      noms.set(room.name, (noms.get(room.name) ?? 0) + 1);
      const area = roomArea(room);
      if (area < 1) remarques.push(`« ${room.name} » (${floor.name}) ne fait que ${arrondi(area, 2)} m².`);
      if (area > 200) remarques.push(`« ${room.name} » (${floor.name}) fait ${arrondi(area, 0)} m² : échelle à vérifier ?`);
      for (const o of room.openings ?? []) if (o.width > sideLength(room, o.side) + .05) remarques.push(`« ${room.name} » : ouverture ${o.id} plus large que son mur.`);
      for (const m of room.furniture ?? []) if (!insideRoom(room, m.at)) remarques.push(`« ${room.name} » : le meuble ${m.name ?? m.id} est hors de la pièce.`);
    }
    for (const [nom, n] of noms) if (n > 1) remarques.push(`${n} pièces s’appellent « ${nom} » (${floor.name}).`);
    floor.rooms.forEach((a, i) => floor.rooms.slice(i + 1).forEach(c => { const commun = recouvrement(a, c); if (commun > .3) remarques.push(`« ${a.name} » et « ${c.name} » se chevauchent sur environ ${arrondi(commun, 1)} m².`); }));
  }
  if (!erreurs.length) try { parseSpatial(b.plan); } catch (error) { erreurs.push((error as Error).message); }
  return { erreurs, remarques };
}
function recouvrement(a: SpatialRoom, b: SpatialRoom) {
  const box = (r: SpatialRoom, i: 0 | 1) => { const v = r.polygon.map(p => p[i]); return [Math.min(...v), Math.max(...v)] as const; };
  const [x0, x1, y0, y1] = [Math.max(box(a, 0)[0], box(b, 0)[0]), Math.min(box(a, 0)[1], box(b, 0)[1]), Math.max(box(a, 1)[0], box(b, 1)[0]), Math.min(box(a, 1)[1], box(b, 1)[1])];
  if (x1 - x0 < .1 || y1 - y0 < .1) return 0;
  const pas = Math.max(.1, Math.sqrt((x1 - x0) * (y1 - y0) / 2500)); let n = 0;
  for (let x = x0 + pas / 2; x < x1; x += pas) for (let y = y0 + pas / 2; y < y1; y += pas) if (insideRoom(a, [x, y]) && insideRoom(b, [x, y])) n++;
  return n * pas * pas;
}
export function resume(b: Brouillon, detail = true) {
  return {
    brouillon: b.id, nom: b.nom, modifie: b.modifie, ...(b.maison ? { parti_de_la_maison: b.maison } : {}),
    plans: Object.entries(b.sources).map(([id, s]) => ({ plan: id, ...s, echelle: b.echelles[id] ?? 'à caler' })),
    ...(b.plan.enabled ? {} : { plan_masque: true }), ...(b.plan.buildings ? { maisons_du_domaine: b.plan.buildings.map(m => ({ id: m.id, nom: m.name, ...(m.site ? { position: m.site.at, ...(m.site.outline ? { contour: m.site.outline } : {}) } : {}) })) } : {}), ...(b.plan.site ? { plan_de_masse: { largeur: b.plan.site.width, hauteur: b.plan.site.height, couches: b.plan.site.layers.map(c => `${c.name} (${c.kind})`), etiquettes: b.plan.site.labels ?? [] } } : {}),
    niveaux: b.plan.floors.map(f => ({
      id: f.id, nom: f.name, altitude: f.elevation, hauteur: f.height, ...(f.buildingId ? { maison: f.buildingId } : {}), ...(f.shift ? { decalage: f.shift } : {}), ...(b.calages[f.id] ? { calage: b.calages[f.id] } : {}), surface: arrondi(f.rooms.reduce((s, r) => s + roomArea(r), 0), 1),
      pieces: detail ? f.rooms.map(r => ({ id: r.id, nom: r.name, surface: arrondi(roomArea(r), 1), ...(r.areaId ? { piece_home_assistant: r.areaId } : {}), polygone_m: r.polygon.map(p => p.map(v => arrondi(v, 2))), ...(r.sauna ? { sauna: true } : {}), ...(r.arcs ? { arcs: r.arcs } : {}), ...(r.openings?.length ? { ouvertures: r.openings } : {}), ...(r.furniture?.length ? { mobilier: r.furniture } : {}), ...(r.media?.length ? { ecrans_et_enceintes: r.media } : {}), ...(r.laundry?.length ? { linge: r.laundry } : {}), ...(r.entityIds ? { equipements_choisis: r.entityIds } : {}) })) : f.rooms.map(r => r.name),
    })),
    doutes: b.doutes,
  };
}
