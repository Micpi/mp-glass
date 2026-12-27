import { createHash, randomBytes } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import type { ProjectConfig } from '../../shared/models';
import { applyProposal } from '../../shared/proposal';
import { parseSpatial, type SpatialBackdrop, type SpatialPlan } from '../../shared/spatial';
import { identifiant, lireBrouillon, simple, valider, type Brouillon } from './brouillon';
import { Refus } from './erreurs';
import { direChangements } from './dire';
import { avec, sauvegarder, sauvegardes, type Liaison, type Maison, type Projet } from './ha';
import { ouvrirSource, vue, type Source } from './source';

/** Première version de MP Nexus qui connaît le mobilier : les précédentes refusent un plan qui en contient. */
export const MOBILIER_DEPUIS = '0.72.0';
/** Première version où une proposition s'accepte dans le Studio : plus rien n'y est écrit directement. */
export const PROPOSITIONS_DEPUIS = '0.94.0';
export const anterieure = (a: string, b: string) => { const [x, y] = [a, b].map(v => v.split('.').map(n => parseInt(n, 10) || 0)); for (let i = 0; i < 3; i++) if ((x![i] ?? 0) !== (y![i] ?? 0)) return (x![i] ?? 0) < (y![i] ?? 0); return false; };
export type Mode = 'niveaux' | 'tout';
const compte = (plan: SpatialPlan | undefined) => ({ niveaux: plan?.floors.length ?? 0, pieces: plan?.floors.reduce((n, f) => n + f.rooms.length, 0) ?? 0 });
/**
 * Le plan de la maison une fois le brouillon posé. En mode « niveaux », seuls les niveaux du brouillon changent (même
 * identifiant ou même nom) ; en mode « tout », le brouillon remplace tout. Une pièce du même nom garde son identifiant et ses
 * liens avec Home Assistant ; tout ce qui disparaît est nommé dans `pertes`.
 */
export function fusionner(ancien: SpatialPlan | undefined, neuf: SpatialPlan, mode: Mode) {
  const pertes: string[] = [], repris: string[] = [], ajoutes: string[] = [], remplaces: string[] = [], result: SpatialPlan = structuredClone(ancien ?? { version: 1, enabled: true, floors: [] });
  const cible = (floor: SpatialPlan['floors'][number]) => ancien?.floors.find(f => f.id === floor.id) ?? ancien?.floors.find(f => simple(f.name) === simple(floor.name)), floors = structuredClone(neuf.floors), ids = new Map<string, string>(), touches = new Set(floors.map(f => cible(f)?.id));
  if (mode === 'tout') {
    for (const f of ancien?.floors ?? []) if (!touches.has(f.id)) pertes.push(`le niveau « ${f.name} » et ses ${f.rooms.length} pièces`);
    if (neuf.site) result.site = structuredClone(neuf.site); else if (ancien?.site) repris.push('le plan de masse du domaine');
    if (neuf.buildings) result.buildings = structuredClone(neuf.buildings);
    result.floors = [];
  }
  const gardes = mode === 'tout' ? [] : (ancien?.floors ?? []).filter(f => !touches.has(f.id)), idsF = new Set(gardes.map(f => f.id)), idsR = new Set(gardes.flatMap(f => f.rooms.map(r => r.id)));
  const poses = floors.map(floor => {
    const avant = cible(floor), origine = floor.id; (avant ? remplaces : ajoutes).push(floor.name);
    floor.id = avant && !idsF.has(avant.id) ? avant.id : identifiant(floor.id, idsF, 'niveau'); idsF.add(floor.id); ids.set(origine, floor.id);
    if (avant?.buildingId && !floor.buildingId) floor.buildingId = avant.buildingId;
    if (floor.buildingId && !result.buildings?.some(b => b.id === floor.buildingId)) delete floor.buildingId;
    const parNom = (name: string) => { const same = avant?.rooms.filter(r => simple(r.name) === simple(name)) ?? []; return same.length === 1 && floor.rooms.filter(r => simple(r.name) === simple(name)).length === 1 ? same[0] : undefined; }, vues = new Set<string>();
    const paires = floor.rooms.map(room => ({ room, old: avant?.rooms.find(r => r.id === room.id) ?? parNom(room.name) }));
    for (const { old } of paires) if (old) vues.add(old.id);
    for (const { room, old } of paires) {
      if (old && !idsR.has(old.id)) room.id = old.id; else if (idsR.has(room.id) || avant?.rooms.some(r => r.id === room.id)) room.id = identifiant(room.id, new Set([...idsR, ...avant?.rooms.map(r => r.id) ?? []]), 'piece');
      idsR.add(room.id);
      if (!old) continue;
      if (old.areaId && !room.areaId && !floor.rooms.some(r => r.areaId === old.areaId)) { room.areaId = old.areaId; repris.push(`le lien de « ${room.name} » avec Home Assistant`); }
      if (old.entityIds && !room.entityIds && (!room.areaId || room.areaId === old.areaId)) room.entityIds = [...old.entityIds];
      if (old.sauna && room.sauna === undefined) room.sauna = true;
      for (const [key, label] of [['media', 'écrans et enceintes'], ['laundry', 'machines à laver et sèche-linge'], ['furniture', 'meubles'], ['openings', 'portes et fenêtres']] as const) if (old[key]?.length && !room[key]?.length) pertes.push(`les ${label} de « ${old.name} » (${old[key]!.length})`);
      const capteurs = (old.openings ?? []).filter(o => o.entityIds?.length).length; if (capteurs && !(room.openings ?? []).some(o => o.entityIds?.length)) pertes.push(`les capteurs ou volets liés à ${capteurs} ouverture(s) de « ${old.name} »`);
    }
    for (const r of avant?.rooms ?? []) if (!vues.has(r.id)) pertes.push(`la pièce « ${r.name} »${r.areaId ? ' et son lien avec Home Assistant' : ''}`);
    if (avant?.backdrop && !floor.backdrop) pertes.push(`l’image de fond du niveau « ${avant.name} » dans le Studio`);
    return { floor, avant };
  });
  // Un niveau remplacé garde sa place dans la liste.
  if (mode === 'niveaux') { result.floors = result.floors.map(f => poses.find(p => p.avant?.id === f.id)?.floor ?? f); for (const p of poses) if (!p.avant || !result.floors.includes(p.floor)) result.floors.push(p.floor); }
  else result.floors = poses.map(p => p.floor);
  return { plan: result, ids, pertes: [...new Set(pertes)], repris, ajoutes, remplaces, avant: compte(ancien), apres: compte(result) };
}
interface Fond { niveau: string; data: Buffer; type: string; cadre: Omit<SpatialBackdrop, 'id'> }
interface Attente { maison: Maison; revision: number; project: Projet; fonds: Fond[]; anciensFonds: Record<string, { type: string; base64: string }>; brouillon?: { id: string; empreinte: string }; raison: string; resume: string; expire: number }
const attentes = new Map<string, Attente>();
const DUREE = 10 * 60_000;
const empreinte = (b: Brouillon) => createHash('sha256').update(JSON.stringify([b.plan, b.doutes, b.calages])).digest('hex');
function promettre(value: Omit<Attente, 'expire'>) { const now = Date.now(); for (const [code, a] of attentes) if (a.expire < now) attentes.delete(code); const code = randomBytes(4).toString('hex').toUpperCase(); attentes.set(code, { ...value, expire: now + DUREE }); return code; }
export const resumeAttente = (code: string) => attentes.get(code.trim().toUpperCase())?.resume;
/** L'image du plan source sous un niveau, cadrée sur sa zone : pixel = mètre / scale + origin. */
export async function fondDe(source: Source, b: Brouillon, floorId: string): Promise<Omit<Fond, 'niveau'>> {
  const calage = b.calages[floorId]!, zone = calage.zone ?? { x: 0, y: 0, largeur: source.largeur, hauteur: source.hauteur };
  for (const max of [2400, 1600]) {
    const canvas = await vue(source, { zone, largeur: max, grille: false }), k = canvas.width / zone.largeur, ky = canvas.height / zone.hauteur, cadre = { width: canvas.width, height: canvas.height, scale: [calage.metresParUnite / k, calage.metresParUnite / ky], origin: [(calage.origine[0] - zone.x) * k, (calage.origine[1] - zone.y) * ky] };
    const png = canvas.toBuffer('image/png'); if (png.length < 7.5e6) return { data: png, type: 'image/png', cadre };
    const jpeg = canvas.toBuffer('image/jpeg', 85); if (jpeg.length < 7.5e6) return { data: jpeg, type: 'image/jpeg', cadre };
  }
  throw new Refus('L’image du plan est trop lourde pour être envoyée en fond : préparez sans fond.');
}
export interface OptionsPlan { mode: Mode; fond: boolean; sansMobilier: boolean; ouvrir?: (id: string) => Promise<Source> }
/** Le projet de la maison une fois le brouillon posé dessus, sans rien écrire. */
export async function composer(brouillonId: string, m: Maison, options: OptionsPlan) {
  const b = await lireBrouillon(brouillonId), controle = valider(b);
  if (controle.erreurs.length) throw new Refus(`Ce brouillon ne peut pas être enregistré : ${controle.erreurs.join(' ')}`);
  const fiche = await avec(m, l => l.projet()), neuf = structuredClone(b.plan), meubles = neuf.floors.flatMap(f => f.rooms.flatMap(r => r.furniture ?? [])).length, avis: string[] = [];
  const parti = b.depart && b.maison && simple(b.maison) === simple(m.nom) && fiche.project.spatial ? b.depart : undefined;
  if (options.sansMobilier && !parti) for (const r of neuf.floors.flatMap(f => f.rooms)) delete r.furniture;
  else if (meubles && anterieure(fiche.version, MOBILIER_DEPUIS)) throw new Refus(`MP Nexus ${fiche.version} est installé sur « ${m.nom} » : le mobilier demande la version ${MOBILIER_DEPUIS}. Mettez MP Nexus à jour par HACS, ou préparez avec sans_mobilier.`);
  const fonds: Fond[] = [];
  if (options.fond) for (const floor of neuf.floors) { const calage = b.calages[floor.id]; if (!calage) continue; const source = b.sources[calage.plan]; if (!source) continue; fonds.push({ niveau: floor.id, ...await fondDe(await (options.ouvrir?.(calage.plan) ?? ouvrirSource(source.fichier, source.page)), b, floor.id) }); }
  // Une place provisoire, pour valider le plan exactement comme il sera.
  for (const f of fonds) neuf.floors.find(x => x.id === f.niveau)!.backdrop = { id: '0'.repeat(32), ...f.cadre };
  const actuel = fiche.project as unknown as ProjectConfig;
  // Parti du plan de la maison, le brouillon n'apporte que ses changements : ce qui a bougé depuis dans la maison reste.
  const fusion = parti ? { plan: applyProposal(actuel, { ...actuel, spatial: parti }, { ...actuel, spatial: neuf }).spatial!, ids: new Map(neuf.floors.map(f => [f.id, f.id])), repris: [] as string[], pertes: undefined } : fusionner(fiche.project.spatial, neuf, options.mode);
  try { parseSpatial(fusion.plan); } catch (error) { throw new Refus(`Ce plan ne tient pas dans celui de la maison, qui a changé depuis : ${(error as Error).message} Repartez du plan actuel.`); }
  // Un niveau a pu prendre l'identifiant de celui qu'il remplace.
  for (const f of fonds) f.niveau = fusion.ids.get(f.niveau)!;
  const rooms = fusion.plan.floors.flatMap(f => f.rooms), libres = rooms.filter(r => !r.areaId), doubles = new Map<string, string[]>();
  for (const r of rooms) if (r.areaId) doubles.set(r.areaId, [...doubles.get(r.areaId) ?? [], r.name]);
  for (const [, names] of doubles) if (names.length > 1) avis.push(`${names.map(n => `« ${n} »`).join(' et ')} sont reliées à la même pièce de Home Assistant.`);
  if (libres.length) avis.push(`${libres.length} pièce(s) sans lien avec Home Assistant : ${libres.slice(0, 8).map(r => r.name).join(', ')}. Elles s’afficheront sans leurs équipements.`);
  if (!fusion.plan.enabled) avis.push('Le plan 3D est désactivé dans cette maison ; il le restera, à activer dans le Studio.');
  const project: Projet = { ...fiche.project, spatial: fusion.plan }, { lignes, enleve } = direChangements(actuel, project as unknown as ProjectConfig);
  if (!lignes.length) throw new Refus('Ce brouillon est identique au plan de la maison : rien à changer.');
  return { b, revision: fiche.revision, version: fiche.version, project, fonds, lignes, perdu: fusion.pertes ?? enleve, repris: fusion.repris, remarques: [...controle.remarques, ...avis], avant: compte(fiche.project.spatial), apres: compte(fusion.plan), ...('remplaces' in fusion ? { remplaces: fusion.remplaces, ajoutes: fusion.ajoutes } : { remplaces: [], ajoutes: [] }) };
}
/** Envoie les images de fond et met leur identifiant dans le plan. */
export async function deposerFonds(l: Liaison, fonds: Fond[], project: Projet) { for (const fond of fonds) project.spatial!.floors.find(f => f.id === fond.niveau)!.backdrop = { id: await l.envoyerFond(fond.data, fond.type), ...fond.cadre }; }
export async function preparer(brouillonId: string, m: Maison, options: OptionsPlan) {
  const c = await composer(brouillonId, m, options), { b, avant, apres, perdu } = c;
  const texte = `${c.remplaces.length ? `Remplace ${c.remplaces.map(n => `« ${n} »`).join(', ')}. ` : ''}${c.ajoutes.length ? `Ajoute ${c.ajoutes.map(n => `« ${n} »`).join(', ')}. ` : ''}Le plan passe de ${avant.niveaux} niveau(x) et ${avant.pieces} pièce(s) à ${apres.niveaux} niveau(x) et ${apres.pieces} pièce(s).${perdu.length ? ` Sera perdu : ${perdu.join(' ; ')}.` : ''}`;
  const code = promettre({ maison: m, revision: c.revision, project: c.project, fonds: c.fonds, anciensFonds: {}, brouillon: { id: b.id, empreinte: empreinte(b) }, raison: `Avant l’enregistrement de « ${b.nom} »`, resume: `« ${m.nom} » — ${texte}` });
  return { code, maison: m.nom, version_mp_nexus: c.version, changement: texte, perdu, repris: c.repris, fonds_envoyes: c.fonds.length, doutes_ouverts: b.doutes, remarques: c.remarques, plan: c.project.spatial!, valable_minutes: DUREE / 60_000 };
}
export async function projetRestaure(m: Maison, id: string, portee: 'plan' | 'tout') {
  const found = (await sauvegardes(m)).find(s => s.id === id); if (!found) throw new Refus(`Sauvegarde inconnue pour « ${m.nom} » : ${id}.`);
  const fiche = await avec(m, l => l.projet()), project: Projet = structuredClone(portee === 'tout' ? found.project : { ...fiche.project, ...(found.project.spatial ? { spatial: found.project.spatial } : {}) });
  if (portee === 'plan' && !found.project.spatial) delete project.spatial;
  const avant = compte(fiche.project.spatial), apres = compte(project.spatial);
  const texte = `${portee === 'tout' ? 'Remet tout le projet MP Nexus (apparence comprise)' : 'Remet seulement le plan 3D'} tel qu’il était le ${new Date(found.date).toLocaleString('fr-FR')}. Le plan passe de ${avant.niveaux} niveau(x) et ${avant.pieces} pièce(s) à ${apres.niveaux} niveau(x) et ${apres.pieces} pièce(s).`;
  return { fiche, project, texte, fonds: found.fonds };
}
export async function preparerRestauration(m: Maison, id: string, portee: 'plan' | 'tout') {
  const { fiche, project, texte, fonds } = await projetRestaure(m, id, portee);
  const code = promettre({ maison: m, revision: fiche.revision, project, fonds: [], anciensFonds: fonds, raison: `Avant la restauration de ${id}`, resume: `« ${m.nom} » — ${texte}` });
  return { code, maison: m.nom, changement: texte, plan: project.spatial, valable_minutes: DUREE / 60_000 };
}
/** N'écrit que ce qui a été préparé et montré : code à usage unique, brouillon et maison inchangés, sauvegarde faite avant, relecture après. */
export async function enregistrer(entree: string) {
  const code = entree.trim().toUpperCase(), a = attentes.get(code); attentes.delete(code);
  if (!a || a.expire < Date.now()) throw new Refus('Ce code n’existe pas, a déjà servi ou a plus de 10 minutes : refaites la préparation et montrez de nouveau l’aperçu.');
  if (a.brouillon && empreinte(await lireBrouillon(a.brouillon.id)) !== a.brouillon.empreinte) throw new Refus('Le brouillon a changé depuis l’aperçu : refaites la préparation.');
  return avec(a.maison, async l => {
    const fiche = await l.projet();
    if (!anterieure(fiche.version, PROPOSITIONS_DEPUIS)) throw new Refus('Dans cette maison, la personne décide dans le Studio : envoyez le brouillon avec proposer_plan.');
    if (fiche.revision !== a.revision) throw new Refus('Le projet a été modifié dans Home Assistant depuis l’aperçu : rien n’a été enregistré. Refaites la préparation.');
    const { sauvegarde, fichier } = await sauvegarder(l, a.maison, fiche, a.raison), project = structuredClone(a.project);
    await deposerFonds(l, a.fonds, project); await l.remettreFonds(project, a.anciensFonds);
    await l.enregistrer(fiche.revision, project);
    const relu = await l.projet();
    if (!isDeepStrictEqual(relu.project, JSON.parse(JSON.stringify(project)))) throw new Refus(`Le plan a été envoyé, mais la relecture diffère de l’aperçu. L’ancien est dans la sauvegarde ${sauvegarde.id}, à restaurer avec preparer_restauration.`);
    return { enregistre: true, maison: a.maison.nom, revision: relu.revision, ...compte(relu.project.spatial), sauvegarde: sauvegarde.id, fichier_sauvegarde: fichier, note: `Relu et vérifié dans Home Assistant. Pour revenir en arrière : preparer_restauration avec ${sauvegarde.id}.` };
  });
}
