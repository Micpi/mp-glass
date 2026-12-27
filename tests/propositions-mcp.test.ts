import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { WALLPAPERS } from '../frontend/wallpapers';
import { avec, type Projet } from '../mcp/src/ha';
import { creerServeur } from '../mcp/src/outils';
import { APPARENCE, PHOTOS, PRESENCE } from '../mcp/src/reglages';
import { reversed, type Extra } from '../shared/extras';
import type { ProjectConfig } from '../shared/models';
import schema from '../shared/project.schema.json';
import { applyProposal } from '../shared/proposal';
import { examplePlan, parseSpatial } from '../shared/spatial';

vi.setConfig({ testTimeout: 60_000 });
/** Une maison où les changements se proposent et s'acceptent : le vrai protocole MCP, le vrai dépôt et les vraies propositions de l'intégration. */
const JETON = 'jeton-de-test-jamais-montre', python = [['py', '-3.11'], ['python3'], ['python']].find(([cmd, ...a]) => spawnSync(cmd!, [...a, '-c', 'import aiohttp, jsonschema'], { stdio: 'ignore', windowsHide: true }).status === 0);
const CLES = ['MP_NEXUS_DOSSIER', 'MP_NEXUS_ADRESSE', 'MP_NEXUS_JETON', 'MP_NEXUS_NOM'], env = { ...process.env };
let dir: string, ha: ChildProcess, port: string, client: Client;
const appel = async (name: string, args: Record<string, unknown> = {}) => {
  const out = await client.callTool({ name, arguments: args }) as { isError?: boolean; content: { type: string; text?: string }[] }, text = out.content[0]!.text!;
  return { erreur: !!out.isError, texte: text, images: out.content.filter(x => x.type === 'image').length, json: (out.isError || !text.startsWith('{') ? {} : JSON.parse(text)) as any }; // eslint-disable-line @typescript-eslint/no-explicit-any
};
const maison = () => ({ nom: 'Démo', adresse: `http://127.0.0.1:${port}`, jeton: JETON }), projet = () => avec(maison(), l => l.projet());
/** Ce que fait le Studio quand la personne accepte ou annule. */
const decider = async (id: string, quoi: 'accept' | 'take_back') => avec(maison(), async l => {
  const [now, p] = await Promise.all([l.projet(), l.demander<{ base: ProjectConfig; project: ProjectConfig }>('mp_glass/proposals/get', { proposal_id: id })]), current = now.project as unknown as ProjectConfig;
  await l.demander(`mp_glass/proposals/${quoi}`, { proposal_id: id, revision: now.revision, project: quoi === 'accept' ? applyProposal(current, p.base, p.project) : applyProposal(current, p.project, p.base) });
});

it('connaît chaque réglage du contrat et chaque photo de la bibliothèque', () => {
  expect(Object.keys(APPARENCE).sort()).toEqual(Object.keys(schema.properties.appearance.properties).sort());
  expect(Object.keys(PRESENCE).sort()).toEqual(Object.keys(schema.properties.presence.properties).sort());
  expect(PHOTOS).toEqual(Object.fromEntries(WALLPAPERS.map(w => [w.id, w.name])));
});

describe.skipIf(!python)('les propositions', () => {
  beforeAll(async () => {
    dir = await mkdtemp(join(tmpdir(), 'mp-proposer-')); const seed = join(dir, 'maison.json');
    await writeFile(seed, JSON.stringify({ token: JETON, version: '0.95.0', scenes: { scenes: { ['a'.repeat(32)]: { id: 'a'.repeat(32), revision: 2, name: 'Soirée', icon: 'moon', transition: 0, entities: [{ entity_id: 'light.salon', state: 'on', attributes: { brightness: 120 } }] } } }, facts: { facts: { f1: { id: 'f1', topic: 'maison', text: 'On dîne à 20 h', at: 1 } } }, guests: [{ id: 'u1', name: 'Paul', kind: 'permanent', profile: 'read', username: 'paul.4821' }], spatial: examplePlan(), areas: [['salon', 'Salon'], ['cuisine', 'Cuisine']].map(([area_id, name]) => ({ area_id, name })), entities: [{ id: 'k1', entity_id: 'light.salon', area_id: 'salon', name: 'Plafonnier' }, { id: 'k2', entity_id: 'cover.baie', name: 'Volet' }], states: [{ entity_id: 'light.salon', state: 'on', attributes: {} }, { entity_id: 'cover.baie', state: 'open', attributes: { device_class: 'shutter' } }, { entity_id: 'person.a', state: 'home', attributes: { friendly_name: 'A' } }] }));
    ha = spawn(python![0]!, [...python!.slice(1), 'tests/fixtures/faux_ha.py', seed, join(dir, 'images')], { stdio: ['pipe', 'pipe', 'inherit'], windowsHide: true });
    port = await new Promise((resolve, reject) => { ha.stdout!.once('data', d => resolve(String(d).trim())); ha.once('exit', code => reject(new Error(`faux HA arrêté : ${code}`))); });
    Object.assign(process.env, { MP_NEXUS_DOSSIER: join(dir, 'donnees'), MP_NEXUS_ADRESSE: maison().adresse, MP_NEXUS_JETON: JETON, MP_NEXUS_NOM: 'Démo' });
    const [a, b] = InMemoryTransport.createLinkedPair(); client = new Client({ name: 'claude-ai', version: '1' }); await creerServeur('essai').connect(a); await client.connect(b);
  }, 60_000);
  afterAll(async () => { await client?.close(); ha?.stdin?.end(); for (const k of CLES) if (env[k] === undefined) delete process.env[k]; else process.env[k] = env[k]; await rm(dir, { recursive: true, force: true, maxRetries: 5 }); });

  it('change tout le plan d’une maison sans rien écrire avant l’accord, puis revient', async () => {
    const avant = await projet(), id = (await appel('creer_brouillon', { nom: 'Travaux', depuis_maison: 'Démo' })).json.brouillon as string, rdc = examplePlan().floors[0]!, ici = { brouillon: id, niveau: rdc.id, repere: 'metres' }, salon = rdc.rooms[0]!;
    expect((await appel('proposer_plan', { brouillon: id, titre: 'Rien' })).texte).toMatch(/rien à changer/);
    const faire = async (outil: string, args: Record<string, unknown>) => { const r = await appel(outil, args); expect(r.erreur ? r.texte : '').toBe(''); return r; };
    await faire('modifier_pieces', { ...ici, pieces: [{ id: salon.id, nom: 'Grand salon', entites: ['light.salon'] }, { id: rdc.rooms[1]!.id, sauna: true }] });
    await faire('modifier_ouvertures', { ...ici, ouvertures: [{ piece: salon.id, type: 'fenetre', position: [salon.polygon[0]![0] + 1, salon.polygon[0]![1]], largeur_m: 1, entites: ['cover.baie'], nom: 'Baie' }] });
    await faire('modifier_equipements', { ...ici, equipements: [{ piece: salon.id, id: 'machine', type: 'washer', position: [1, 1], rotation: 90, largeur_m: .6 }, { piece: salon.id, id: 'seche', type: 'dryer', position: [1, 1], pose_sur: 'machine' }] });
    expect((await appel('modifier_equipements', { ...ici, equipements: [{ piece: salon.id, type: 'tv', position: [90, 90] }] })).erreur).toBe(true);
    await faire('modifier_equipements', { ...ici, equipements: [{ piece: salon.id, id: 'machine', nom: 'Lave-linge' }] });
    expect((await faire('meubler', { brouillon: id, niveau: rdc.id, pieces: [{ piece: salon.id, usage: ['living'], remplacer: true }] })).json.meublees[0].meubles).toContain('sofa');
    expect((await faire('deplacer_coin', { ...ici, piece: salon.id, coin: 3, vers: [salon.polygon[2]![0] + .5, salon.polygon[2]![1]] })).json.pieces_changees.length).toBeGreaterThan(1);
    await faire('modifier_niveau', { brouillon: id, niveau: 'Combles', altitude: 6, hauteur: 2.3, place: 1 }); await faire('modifier_pieces', { ...ici, niveau: 'Combles', pieces: [{ nom: 'Grenier', polygone: [[0, 0], [4, 0], [4, 4], [0, 4]] }] });
    await faire('modifier_domaine', { brouillon: id, maisons: [{ nom: 'Maison', position: [10, 10] }, { nom: 'Dépendance' }], plan_de_masse: { largeur: 100, hauteur: 80, couches: [{ nom: 'Terrain', genre: 'boundary', traits: [[0, 0, 100, 0, 100, 80]] }] } });
    await faire('modifier_niveau', { brouillon: id, niveau: 'Combles', maison_du_domaine: 'Dépendance', decalage: [2, 0] });
    expect((await appel('modifier_domaine', { brouillon: id, maisons: [{ id: 'dependance', supprimer: true }] })).texte).toMatch(/contient encore Combles/);
    // Quelqu'un change autre chose dans la maison pendant ce temps : cela reste.
    const autre = structuredClone(avant.project) as unknown as ProjectConfig; autre.project.name = 'Villa'; autre.spatial!.floors[0]!.rooms[2]!.name = 'Renommée'; await avec(maison(), l => l.enregistrer(avant.revision, autre as unknown as Projet));
    const envoi = await faire('proposer_plan', { brouillon: id, titre: 'Réaménager le salon', message: 'Plus de place.' }); expect(envoi.images).toBe(1); expect(envoi.json.changements.join('\n')).toMatch(/renommée « Grand salon »[\s\S]*Niveau « Combles » ajouté/); expect(envoi.texte).not.toContain(JETON);
    expect((await projet()).project).toEqual(autre); expect((await appel('propositions')).json.propositions[0]).toMatchObject({ titre: 'Réaménager le salon', etat: 'en attente dans le Studio' });
    await decider(envoi.json.proposition, 'accept'); const plan = parseSpatial((await projet()).project.spatial), piece = plan.floors.find(f => f.id === rdc.id)!.rooms;
    expect(plan.floors[0]).toMatchObject({ name: 'Combles', buildingId: 'dependance', shift: [2, 0] }); expect(plan.buildings).toHaveLength(2); expect(plan.site?.layers).toHaveLength(1);
    expect(piece[0]).toMatchObject({ name: 'Grand salon', entityIds: ['light.salon'], laundry: [{ id: 'machine', name: 'Lave-linge', rotation: 90, width: .6 }, { id: 'seche', stackedOn: 'machine' }] }); expect(piece[0]!.openings!.at(-1)).toMatchObject({ name: 'Baie', entityIds: ['cover.baie'] }); expect(piece[2]!.name).toBe('Renommée');
    await decider(envoi.json.proposition, 'take_back'); expect((await projet()).project).toEqual(autre); expect((await appel('propositions')).json.propositions[0].etat).toMatch(/annulée/);
    // L'ancien chemin, qui écrivait directement, est fermé dans cette maison.
    const pret = await appel('preparer_enregistrement', { brouillon: id }); expect((await appel('enregistrer', { code: pret.json.code })).texte).toMatch(/proposer_plan/); expect((await projet()).project).toEqual(autre);
  });

  it('propose des scènes, la voix, le savoir et un invité, sans secret ni écriture', async () => {
    const lu = (await appel('lire_reglages', { parties: ['scenes', 'nexus', 'invites'] })); expect(lu.json.scenes.actuelles).toMatchObject([{ nom: 'Soirée', equipements: [{ entite: 'light.salon', etat: 'on' }] }]); expect(lu.json.nexus).toMatchObject({ personnalite: { actuel: 'standard' }, sait: [{ fait: 'On dîne à 20 h' }] }); expect(lu.json.invites).toEqual([{ nom: 'Paul', permanent: true, peut_commander: false }]); expect(lu.texte).not.toMatch(/4821|u1/);
    const avant = await projet(), dit = async (args: Record<string, unknown>) => (await appel('proposer_reglages', { titre: 'Essai', ...args })).texte, salon = (etat: string, reglages = {}) => [{ entite: 'light.salon', etat, reglages }];
    expect(await dit({ scenes: [{ scene: 'Inconnue', nom: 'x' }] })).toMatch(/Scène inconnue/); expect(await dit({ scenes: [{ nom: 'Vide' }] })).toMatch(/demande un nom et des équipements/); expect(await dit({ scenes: [{ nom: 'x', equipements: salon('ouvert') }] })).toMatch(/on ou off/); expect(await dit({ scenes: [{ nom: 'x', equipements: salon('on', { temperature: 3 }) }] })).toMatch(/ne connaît pas temperature/); expect(await dit({ scenes: [{ nom: 'x', equipements: [{ entite: 'light.rien', etat: 'on' }] }] })).toMatch(/impossible/);
    expect(await dit({ retenir: [{ fait: 'Le code de l’alarme est 1234' }] })).toMatch(/ni code/); expect(await dit({ oublier: ['Rien de tel'] })).toMatch(/ne sait pas/); expect(await dit({ invite: { nom: 'Marie', fin: '2020-01-01T00:00:00Z' } })).toMatch(/à venir/); expect(await dit({ interface: 2, voix: { parle: 'home_assistant', moteur: 'tts.rien' } })).toMatch(/Voix inconnue/); expect(await dit({ personnalite: 'standard' })).toMatch(/rien à proposer/);
    const envoi = await appel('proposer_reglages', { titre: 'Soirée film', interface: 2, voix: { parle: 'muette' }, personnalite: 'majordome', scenes: [{ scene: 'soiree', equipements: salon('on', { brightness: 30 }) }, { nom: 'Départ', icone: 'door', equipements: [...salon('off'), { entite: 'cover.baie', etat: 'closed' }] }], retenir: [{ fait: 'Le salon s’appelle le séjour', sujet: 'pieces' }], oublier: ['on dîne à 20 h'], invite: { nom: 'Marie' } });
    expect(envoi.erreur ? envoi.texte : '').toBe(''); expect(envoi.json.changements.join('\n')).toMatch(/Voix de la maison[\s\S]*« Soirée » modifiée[\s\S]*« Départ » ajoutée[\s\S]*Inviter Marie/); expect(await projet()).toEqual(avant);
    const { extras } = await avec(maison(), l => l.demander<{ extras: Extra[] }>('mp_glass/proposals/get', { proposal_id: envoi.json.proposition })); expect(extras.map(e => e.kind)).toEqual(['scene', 'scene', 'persona', 'fact', 'fact', 'guest']); expect(extras[0]).toMatchObject({ before: { name: 'Soirée', entities: [{ attributes: { brightness: 120 } }] }, after: { icon: 'moon' } });
    expect(reversed(extras)).toMatchObject([{ kind: 'fact', before: { topic: 'pieces' } }, { kind: 'fact', after: { text: 'On dîne à 20 h' } }, { kind: 'persona', after: 'standard' }, { kind: 'scene', before: { name: 'Départ' } }, { kind: 'scene', after: { entities: [{ attributes: { brightness: 120 } }] } }]); expect(reversed(extras)[3]).not.toHaveProperty('after');
    await appel('propositions', { retirer: envoi.json.proposition });
  });

  it('lit tous les réglages et propose les autres', async () => {
    const lu = (await appel('lire_reglages')).json; expect(lu.apparence.reglages.glassBlur).toMatchObject({ permis: 'entier de 0 à 40' }); expect(lu.equipements).toMatchObject({ a_ranger: 1 }); expect(lu.equipements.liste.find((e: { entite: string }) => e.entite === 'cover.baie')).toMatchObject({ a_ranger: true, piece: null }); expect(lu.personnes.personnes).toEqual([{ id: 'person.a', nom: 'A' }]);
    const avant = await projet(), dit = async (args: Record<string, unknown>) => (await appel('proposer_reglages', { titre: 'Essai', ...args })).texte;
    expect(await dit({ apparence: { glassBlur: 99 } })).toMatch(/au plus 40/); expect(await dit({ apparence: { inconnu: 1 } })).toMatch(/Réglage inconnu/); expect(await dit({ equipements: [{ entite: 'light.rien', nom: 'x' }] })).toMatch(/inconnu/); expect(await dit({ equipements: [{ entite: 'light.salon', piece: 'Cave' }] })).toMatch(/pas de pièce/); expect(await dit({ ecrans: [{ nom: 'Mur' }] })).toMatch(/interface: 2/); expect(await dit({ nom: (avant.project.project as { name: string }).name })).toMatch(/rien à proposer/);
    const envoi = await appel('proposer_reglages', { titre: 'Ambiance du soir', interface: 2, menu: { showLabels: false }, apparence: { wallpaper: 'nuit', accent: '#a78bfa', planStyle: 'hologram', planColors: { lights: '#ffcc00' }, quote: null }, presence: { enabled: true, people: { 'person.a': { color: '#ffffff' } } }, ecrans: [{ nom: 'Cuisine', style: 'maison', piece: 'kitchen', tv: true }], equipements: [{ entite: 'cover.baie', piece: 'Salon', nom: 'Volet de la baie' }, { entite: 'light.salon', affiche: false }] });
    expect(envoi.erreur ? envoi.texte : '').toBe(''); expect(envoi.json.changements.join('\n')).toMatch(/Équipement cover.baie/); expect(await projet()).toEqual(avant);
    await decider(envoi.json.proposition, 'accept'); const p = (await projet()).project as unknown as ProjectConfig;
    expect(p).toMatchObject({ interface: { version: 2 }, navigation: { showLabels: false }, appearance: { wallpaper: 'nuit', planStyle: 'hologram', planColors: { lights: '#ffcc00' } }, presence: { people: { 'person.a': { color: '#ffffff' } } }, overrides: { k1: { hidden: true }, k2: { areaId: 'salon', name: 'Volet de la baie' } } }); expect(p.appearance.quote).toBeUndefined(); expect(Object.values(p.interface!.screens!)).toEqual([{ name: 'Cuisine', style: 'maison', roomId: 'kitchen', tv: true }]);
    const suite = await appel('proposer_reglages', { titre: 'Rendre visible', apparence: { planColors: { lights: null } }, presence: { people: { 'person.a': null } }, ecrans: [{ ecran: 'cuisine', tv: null }], equipements: [{ entite: 'light.salon', affiche: null }] }); expect(suite.erreur ? suite.texte : '').toBe('');
    // Refusée avec un mot : Claude le lit et propose autrement.
    await avec(maison(), l => l.demander('mp_glass/proposals/refuse', { proposal_id: suite.json.proposition, note: 'Garde le doré' })); expect((await appel('propositions')).json.propositions[0]).toMatchObject({ etat: 'refusée', mot_de_la_personne: 'Garde le doré' });
    const encore = await appel('proposer_reglages', { titre: 'Encore', nom: 'Mas' }), remplace = await appel('proposer_reglages', { titre: 'Mieux', nom: 'Bastide', remplace: encore.json.proposition }); expect((await appel('propositions')).json.propositions.map((x: { titre: string }) => x.titre).slice(0, 2)).toEqual(['Mieux', 'Rendre visible']);
    expect((await appel('propositions', { retirer: remplace.json.proposition })).json.retiree).toBe(remplace.json.proposition); expect((await appel('propositions', { retirer: suite.json.proposition })).texte).toMatch(/déjà été acceptée ou refusée/);
  });
});
