import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { ouvertures, pieces, meubles } from '../mcp/exemples/maison.mjs';
import { detecter, nomDePiece, ouvertureDe, meubleDe, redresser, surfaceEcrite } from '../mcp/src/detecter';
import { convertisseurs, dwgVersDxf, type Convertisseur } from '../mcp/src/dwg';
import { anterieure, fusionner } from '../mcp/src/enregistrement';
import { adresseValide, maisons } from '../mcp/src/ha';
import { ouvrirSource } from '../mcp/src/source';
import { examplePlan, insideRoom, type SpatialPlan } from '../shared/spatial';

// Des images de plusieurs millions de pixels : lent quand les autres essais tournent en même temps.
vi.setConfig({ testTimeout: 60_000 });
const exemple = (ext: string) => `mcp/exemples/maison.${ext}`;
/** Ce qui est lu, comparé à la maison dont tous les exemples sont tirés, en mètres depuis son angle nord-ouest. */
async function comparer(ext: string, m: number, angle: [number, number]) {
  const source = await ouvrirSource(exemple(ext)), found = await detecter(source, m), at = (p: readonly number[]) => [p[0]! * m - angle[0], p[1]! * m - angle[1]] as [number, number];
  expect(found.pieces).toHaveLength(pieces.length);
  for (const piece of pieces) {
    const same = found.pieces.find(p => insideRoom({ polygon: p.polygone.map(at) }, [piece.x + piece.l / 2, piece.y + piece.h / 2]))!, ring = same.polygone.map(at), xs = ring.map(p => p[0]), ys = ring.map(p => p[1]);
    expect(ring, piece.nom).toHaveLength(4);
    for (const [got, want] of [[Math.min(...xs), piece.x], [Math.max(...xs), piece.x + piece.l], [Math.min(...ys), piece.y], [Math.max(...ys), piece.y + piece.h]] as const) expect(Math.abs(got - want), `${ext} ${piece.nom}`).toBeLessThan(.04);
    if (source.scan) { expect(same.nom).toBeUndefined(); expect(same.doutes.join()).toMatch(/nom à donner/); } else { expect(same.nom).toBe(piece.nom); expect(same.doutes).toEqual([]); }
  }
  expect(found.ouvertures).toHaveLength(ouvertures.length);
  for (const o of ouvertures) {
    const same = found.ouvertures.find(f => { const [x, y] = at([(f.a[0] + f.b[0]) / 2, (f.a[1] + f.b[1]) / 2]); return Math.hypot(x - o.x - o.l / 2, y - o.y - o.h / 2) < .06; });
    expect(same, `${ext} ${o.type} ${o.piece}`).toBeDefined(); expect(Math.abs(same!.largeur - Math.max(o.l, o.h))).toBeLessThan(.05);
    // Un type que le plan ne dit pas est signalé.
    if (same!.type !== o.type) expect(same!.doutes.length).toBeGreaterThan(0);
  }
  return { source, found };
}
describe('lecture des plans', () => {
  it('DXF : pièces, ouvertures et meubles exacts', async () => {
    const { source, found } = await comparer('dxf', 1, [.3, .8]);
    expect(source.metresParUnite).toBe(1); expect(found.calquesMurs).toEqual(['MURS']); expect(found.doutes).toEqual([]);
    expect(found.meubles.map(m => [m.type, m.rotation]).sort()).toEqual(meubles.map(m => [m.type, m.r]).sort());
  });
  it('PDF vectoriel : au rapport écrit, avec le doute sur les murs', async () => { const { source, found } = await comparer('pdf', 50 * .0254 / 72, [120 * 50 * .0254 / 72 + .3, 130 * 50 * .0254 / 72 + .3]); expect(source.echelleEcrite).toBe(50); expect(found.doutes.join()).toMatch(/calques_murs/); });
  it('PNG', async () => { await comparer('png', .01, [1.3, 1.8]); });
  it('JPEG sali comme un scan', async () => { await comparer('jpg', 1 / 80, [1.3, 1.8]); });
  it('signale une échelle qui contredit les surfaces écrites', async () => {
    const found = await detecter(await ouvrirSource(exemple('dxf')), 1.2); expect(found.doutes.join()).toMatch(/multiplier par 0[.,]83/); expect(found.pieces.every(p => p.doutes.length)).toBe(true);
  });
  it('refuse un fichier inconnu, dit une échelle absurde', async () => {
    await expect(ouvrirSource('package.json')).rejects.toThrow(/Format non reconnu/); await expect(ouvrirSource('absent.pdf')).rejects.toThrow(/introuvable/);
    await expect(detecter(await ouvrirSource(exemple('png')), 1)).rejects.toThrow(/vérifiez l’échelle/);
  });
  it('lit noms, surfaces et blocs sans inventer', () => {
    expect(surfaceEcrite('Salon 30,5 m²')).toBe(30.5); expect(surfaceEcrite('12 m')).toBeUndefined(); expect(nomDePiece('Salon : 30,5 m²')).toBe('Salon'); for (const t of ['10,60', 'Échelle 1:50', '12 m²', 'HSP 250 cm', 'Niveau 0']) expect(nomDePiece(t), t).toBeUndefined();
    expect(ouvertureDe('PORTE_FENETRE_140')).toBe('french_window'); expect(meubleDe('TABLE_BASSE')).toBe('coffee_table'); expect(meubleDe('CARTOUCHE')).toBeUndefined();
    expect(redresser([[0, 0], [5, .03], [5.02, 4], [2, 4.02], [2, 4.07], [0, 4.06]])).toHaveLength(4);
  });
});
describe('conversion DWG', () => {
  const faux = (nom: string, convertir: Convertisseur['convertir']): Convertisseur => ({ nom, programme: nom, convertir });
  it('explique quoi installer, essaie le convertisseur suivant, travaille sur une copie', async () => {
    await expect(dwgVersDxf(exemple('dwg'), { liste: [] })).rejects.toThrow(/ODA File Converter, gratuit/);
    let vu = ''; const bon = faux('second', async dir => { vu = dir; await writeFile(join(dir, 'sortie', 'plan.dxf'), 'ok'); });
    expect(await dwgVersDxf(exemple('dwg'), { liste: [faux('premier', async () => undefined), bon] })).toMatchObject({ convertisseur: 'second' }); expect(vu).not.toContain('exemples');
    await expect(dwgVersDxf(exemple('dwg'), { liste: [faux('muet', async () => undefined)] })).rejects.toThrow(/en DXF depuis votre logiciel/);
  });
  it('lit le DWG d’exemple avec le convertisseur installé', async context => { if (!(await convertisseurs()).length) return context.skip(); await comparer('dwg', 1, [.3, .8]); }, 100_000);
});
describe('fusion avec le plan de la maison', () => {
  const ancien = (): SpatialPlan => { const plan = examplePlan(); plan.floors[0]!.rooms[0]!.areaId = 'salon'; plan.floors.push({ id: 'up', name: 'Étage', elevation: 3, height: 2.5, rooms: [{ id: 'suite', name: 'Suite', polygon: [[0, 0], [4, 0], [4, 4], [0, 4]] }] }); return plan; };
  const neuf: SpatialPlan = { version: 1, enabled: true, floors: [{ id: 'rdc', name: 'Rez-de-chaussée', elevation: 0, height: 2.5, rooms: [{ id: 'salon', name: 'Salon', polygon: [[0, 0], [6, 0], [6, 5], [0, 5]] }, { id: 'suite', name: 'Véranda', polygon: [[6, 0], [9, 0], [9, 5], [6, 5]] }] }] };
  it('ne touche que les niveaux du brouillon, garde identifiants et liens, nomme les pertes', () => {
    const avant = ancien(), { plan, pertes, repris, remplaces } = fusionner(avant, neuf, 'niveaux');
    expect(plan.floors.map(f => f.id)).toEqual(['ground', 'up']); expect(plan.floors[1]).toEqual(avant.floors[1]); expect(remplaces).toEqual(['Rez-de-chaussée']);
    expect(plan.floors[0]!.rooms[0]).toMatchObject({ id: 'living', areaId: 'salon' }); expect(plan.floors[0]!.rooms[1]!.id).toBe('suite-2'); expect(repris).toHaveLength(1);
    expect(pertes).toContain('la pièce « Cuisine »'); expect(avant).toEqual(ancien());
  });
  it('en mode tout, nomme les niveaux perdus', () => { const { plan, pertes } = fusionner(ancien(), neuf, 'tout'); expect(plan.floors).toHaveLength(1); expect(pertes[0]).toMatch(/« Étage » et ses 1 pièces/); });
  it('compare les versions', () => { expect(anterieure('0.71.9', '0.72.0')).toBe(true); expect(anterieure('0.72.0', '0.72.0')).toBe(false); expect(anterieure('1.0.0', '0.72.0')).toBe(false); });
});
describe('réglage des maisons', () => {
  let dir: string; const before = process.env.MP_NEXUS_DOSSIER;
  beforeAll(async () => { dir = await mkdtemp(join(tmpdir(), 'mp-maisons-')); process.env.MP_NEXUS_DOSSIER = dir; });
  afterAll(async () => { if (before === undefined) delete process.env.MP_NEXUS_DOSSIER; else process.env.MP_NEXUS_DOSSIER = before; await rm(dir, { recursive: true, force: true }); });
  it('refuse le jeton en clair sur Internet, accepte le réseau de la maison', () => {
    expect(() => adresseValide('http://maison.exemple.fr:8123')).toThrow(/https/); expect(() => adresseValide('http://8.8.8.8')).toThrow(/https/); expect(() => adresseValide('http://a:b@192.168.1.2')).toThrow(/identifiant/);
    expect(adresseValide('homeassistant.local:8123/lovelace')).toBe('http://homeassistant.local:8123'); expect(adresseValide('https://maison.exemple.fr/')).toBe('https://maison.exemple.fr'); expect(adresseValide('http://192.168.1.20:8123')).toBe('http://192.168.1.20:8123');
  });
  it('lit plusieurs maisons', async () => { await writeFile(join(dir, 'maisons.json'), '\uFEFF{"maisons":[{"nom":"A","adresse":"http://a.local","jeton":"x"},{"nom":"incomplète"}]}'); expect((await maisons({})).map(m => m.nom)).toEqual(['A']); });
});
