import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { ElicitRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { avec, type Projet } from '../mcp/src/ha';
import { creerServeur } from '../mcp/src/outils';
import { examplePlan, parseSpatial } from '../shared/spatial';

vi.setConfig({ testTimeout: 60_000 });
/** De bout en bout sur la maison de démonstration : le vrai protocole MCP d'un côté, le vrai dépôt et le vrai contrat de l'intégration de l'autre. */
const JETON = 'jeton-de-test-jamais-montre', python = [['py', '-3.11'], ['python3'], ['python']].find(([cmd, ...a]) => spawnSync(cmd!, [...a, '-c', 'import aiohttp, jsonschema'], { stdio: 'ignore', windowsHide: true }).status === 0);
let dir: string, ha: ChildProcess, port: string, client: Client; const env = { ...process.env }, recu: string[] = [];
const appel = async (name: string, args: Record<string, unknown> = {}, c = client) => {
  const out = await c.callTool({ name, arguments: args }) as { isError?: boolean; content: { type: string; text?: string }[] }, text = out.content[0]!.text!; recu.push(JSON.stringify(out.content.filter(x => x.type === 'text')));
  return { erreur: !!out.isError, texte: text, images: out.content.filter(x => x.type === 'image').length, json: (out.isError || !text.startsWith('{') ? {} : JSON.parse(text)) as any }; // eslint-disable-line @typescript-eslint/no-explicit-any
};
const maison = () => ({ nom: 'Démo', adresse: `http://127.0.0.1:${port}`, jeton: JETON }), projet = () => avec(maison(), l => l.projet());
async function brancher(elicitation?: (message: string) => boolean) {
  const [a, b] = InMemoryTransport.createLinkedPair(), c = new Client({ name: 'essai', version: '1' }, { capabilities: elicitation ? { elicitation: {} } : {} });
  if (elicitation) c.setRequestHandler(ElicitRequestSchema, request => ({ action: 'accept' as const, content: { accord: elicitation(request.params.message) } }));
  await creerServeur('essai').connect(a); await c.connect(b); return c;
}
describe.skipIf(!python)('du plan à Home Assistant', () => {
  beforeAll(async () => {
    dir = await mkdtemp(join(tmpdir(), 'mp-plan-')); const seed = join(dir, 'maison.json');
    await writeFile(seed, JSON.stringify({ token: JETON, version: '0.93.0', spatial: examplePlan(), areas: [['salon', 'Salon'], ['cuisine', 'Cuisine'], ['chambre', 'Chambre'], ['entree', 'Entrée'], ['sdb', 'Salle de bain'], ['garage', 'Garage']].map(([area_id, name]) => ({ area_id, name })), entities: [{ entity_id: 'light.salon', area_id: 'salon', name: 'Plafonnier' }] }));
    ha = spawn(python![0]!, [...python!.slice(1), 'tests/fixtures/faux_ha.py', seed, join(dir, 'images')], { stdio: ['pipe', 'pipe', 'inherit'], windowsHide: true });
    port = await new Promise((resolve, reject) => { ha.stdout!.once('data', d => resolve(String(d).trim())); ha.once('exit', code => reject(new Error(`faux HA arrêté : ${code}`))); });
    Object.assign(process.env, { MP_NEXUS_DOSSIER: join(dir, 'donnees'), MP_NEXUS_ADRESSE: maison().adresse, MP_NEXUS_JETON: JETON, MP_NEXUS_NOM: 'Démo', MP_NEXUS_PLANS: join(process.cwd(), 'mcp', 'exemples') });
    client = await brancher();
  }, 60_000);
  afterAll(async () => { await client?.close(); ha?.stdin?.end(); for (const k of ['MP_NEXUS_DOSSIER', 'MP_NEXUS_ADRESSE', 'MP_NEXUS_JETON', 'MP_NEXUS_NOM', 'MP_NEXUS_PLANS']) if (env[k] === undefined) delete process.env[k]; else process.env[k] = env[k]; await rm(dir, { recursive: true, force: true, maxRetries: 5 }); });

  it('construit, relie, montre, enregistre après accord, puis revient en arrière', async () => {
    expect((await appel('ouvrir_plan')).json.plans.map((p: { fichier: string }) => p.fichier)).toContain('maison.pdf');
    const plan = await appel('ouvrir_plan', { fichier: 'maison.pdf' }); expect(plan.images).toBe(1); expect(plan.json.echelle).toMatch(/1:50/);
    const id = (await appel('creer_brouillon', { nom: 'Essai' })).json.brouillon as string, p = plan.json.plan as string;
    expect((await appel('detecter_pieces', { brouillon: id, plan: p, niveau: 'Rez-de-chaussée' })).texte).toMatch(/caler_echelle/);
    expect((await appel('caler_echelle', { brouillon: id, plan: p, rapport: 50 })).json.doutes[0].texte).toMatch(/à confirmer/);
    // La cote de 10,60 m écrite au-dessus de la maison.
    const k = 72 / .0254 / 50, cote = await appel('caler_echelle', { brouillon: id, plan: p, point_a: [120, 90], point_b: [120 + 10.6 * k, 90], distance_m: 10.6, certaine: true }); expect(cote.json.doutes).toEqual([]);
    const essai = await appel('detecter_pieces', { brouillon: id, plan: p, niveau: 'Rez-de-chaussée' }); expect(essai.json).toMatchObject({ applique: false }); expect((await appel('lire_brouillon', { brouillon: id })).json.niveaux).toEqual([]);
    const lu = await appel('detecter_pieces', { brouillon: id, plan: p, niveau: 'Rez-de-chaussée', appliquer: true, hauteur: 2.5, altitude: 0 }); expect(lu.images).toBe(1); expect(lu.json.resultat.pieces).toHaveLength(6);
    const salon = lu.json.resultat.pieces.find((r: { nom: string }) => r.nom === 'Salon'), baie = salon.ouvertures.find((o: { width: number }) => o.width > 2); expect(lu.json.doutes.some((d: { sur: string }) => d.sur === `salon/${baie.id}`)).toBe(true);
    const corrige = await appel('modifier_ouvertures', { brouillon: id, niveau: 'Rez-de-chaussée', ouvertures: [{ piece: 'salon', id: baie.id, type: 'porte_fenetre' }] }); expect(corrige.json.doutes.some((d: { sur: string }) => d.sur === `salon/${baie.id}`)).toBe(false);
    expect((await appel('modifier_mobilier', { brouillon: id, niveau: 'Rez-de-chaussée', repere: 'metres', meubles: [{ type: 'sofa', position: [3, 4.4], adosser: true }, { type: 'plant', position: [.5, .5] }] })).json.meubles[0]).toMatchObject({ piece: 'salon', rotation: 180 });
    expect((await appel('modifier_mobilier', { brouillon: id, niveau: 'Rez-de-chaussée', repere: 'metres', meubles: [{ type: 'bed', position: [50, 50] }] })).erreur).toBe(true);
    const liens = await appel('relier', { brouillon: id, automatique: true }); expect(liens.json.relies).toHaveLength(5); expect(liens.json.a_relier.map((r: { nom: string }) => r.nom)).toEqual(['Dressing']);
    expect((await appel('valider_plan', { brouillon: id })).json).toMatchObject({ valide: true, remarques: [] }); expect((await appel('apercu', { brouillon: id })).images).toBe(2);

    const avant = await projet(), pret = await appel('preparer_enregistrement', { brouillon: id, image_de_fond: true });
    expect(pret.images).toBe(2); expect(pret.json.changement).toMatch(/Remplace « Rez-de-chaussée »/); expect(pret.json.perdu).toContain('la pièce « Bureau »'); expect(await projet()).toEqual(avant);
    expect((await appel('enregistrer', { code: 'FFFFFFFF' })).erreur).toBe(true);
    const fait = await appel('enregistrer', { code: pret.json.code }); expect(fait.erreur ? fait.texte : '').toBe(''); expect(fait.json).toMatchObject({ enregistre: true, pieces: 6 });
    const apres = await projet(), floor = parseSpatial(apres.project.spatial).floors[0]!; expect(apres.project).toMatchObject({ ...avant.project, spatial: expect.anything() }); expect(floor.rooms.find(r => r.name === 'Salon')).toMatchObject({ id: 'living', areaId: 'salon' });
    // L'angle intérieur nord-ouest (0, 0) tombe bien sur l'image de fond envoyée.
    const fond = floor.backdrop!; expect(Math.abs(fond.origin[0]! / fond.width - (120 + .3 * k) / 1190.55)).toBeLessThan(.002); expect(Math.abs(fond.origin[1]! / fond.height - (130 + .3 * k) / 841.89)).toBeLessThan(.002); expect(await avec(maison(), l => l.fond(fond.id))).toMatchObject({ type: 'image/png' });
    // Un code ne sert qu'une fois.
    expect((await appel('enregistrer', { code: pret.json.code })).texte).toMatch(/déjà servi/);
    if (process.env.MP_PLAN_SORTIE) await writeFile(process.env.MP_PLAN_SORTIE, JSON.stringify(apres.project.spatial));

    const copies = await appel('sauvegardes'); expect(copies.json.sauvegardes[0].id).toBe(fait.json.sauvegarde);
    const retour = await appel('preparer_restauration', { sauvegarde: fait.json.sauvegarde }); expect(await projet()).toEqual(apres); expect((await appel('enregistrer', { code: retour.json.code })).erreur).toBe(false);
    expect((await projet()).project).toEqual(avant.project);
  }, 60_000);

  it('refuse d’écrire si la maison ou le brouillon a changé, ou si la personne dit non', async () => {
    const id = (await appel('creer_brouillon', { nom: 'Refus', depuis_maison: 'Démo' })).json.brouillon as string, preparer = async (c = client) => (await appel('preparer_enregistrement', { brouillon: id }, c)).json.code as string;
    expect((await appel('preparer_enregistrement', { brouillon: id })).texte).toMatch(/rien à changer/); await appel('modifier_pieces', { brouillon: id, niveau: 'ground', repere: 'metres', pieces: [{ id: 'office', nom: 'Bibliothèque' }] });
    let code = await preparer(); await appel('modifier_pieces', { brouillon: id, niveau: 'ground', repere: 'metres', pieces: [{ id: 'office', nom: 'Atelier' }] }); expect((await appel('enregistrer', { code })).texte).toMatch(/brouillon a changé/);
    code = await preparer(); const fiche = await projet(), autre = { ...fiche.project, project: { name: 'Changé ailleurs' } } as Projet; await avec(maison(), l => l.enregistrer(fiche.revision, autre)); expect((await appel('enregistrer', { code })).texte).toMatch(/modifié dans Home Assistant/);
    const questions: string[] = [], prudent = await brancher(m => { questions.push(m); return false; }), before = await projet(); expect((await appel('enregistrer', { code: await preparer(prudent) }, prudent)).texte).toMatch(/pas donné son accord/); expect(questions[0]).toMatch(/Démo/); expect(await projet()).toEqual(before); await prudent.close();
  });
  it('ne perd rien quand deux modifications arrivent ensemble', async () => {
    const id = (await appel('creer_brouillon', { nom: 'Ensemble' })).json.brouillon as string; await appel('modifier_niveau', { brouillon: id, niveau: 'RDC' });
    await Promise.all([0, 5, 10, 15].map(x => appel('modifier_pieces', { brouillon: id, niveau: 'RDC', repere: 'metres', pieces: [{ nom: `Pièce ${x}`, polygone: [[x, 0], [x + 4, 0], [x + 4, 4], [x, 4]] }] })));
    expect((await appel('lire_brouillon', { brouillon: id })).json.niveaux[0].pieces).toHaveLength(4);
  });
  it('ne montre ni n’écrit jamais le jeton hors des réglages', async () => {
    expect((await appel('maisons')).json.maisons[0]).toMatchObject({ liaison: 'bonne', administrateur: true }); expect((await appel('lire_maison')).json.pieces[0].equipements).toEqual(['light.salon (Plafonnier)']);
    process.env.MP_NEXUS_JETON = 'mauvais-jeton'; expect((await appel('lire_maison')).texte).toMatch(/refuse le jeton/); process.env.MP_NEXUS_JETON = JETON;
    expect(recu.join()).not.toContain(JETON); expect(recu.join()).not.toContain('mauvais-jeton');
    const walk = async (d: string): Promise<string[]> => (await Promise.all((await readdir(d, { withFileTypes: true })).map(e => e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]))).flat(); for (const f of await walk(join(dir, 'donnees'))) expect(await readFile(f, 'utf8')).not.toContain(JETON);
  });
});
