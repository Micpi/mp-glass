import { randomUUID } from 'node:crypto';
import type { Extra } from '../../shared/extras';
import type { ProjectConfig } from '../../shared/models';
import { lireBrouillon } from './brouillon';
import { direChangements } from './dire';
import { anterieure, composer, deposerFonds, projetRestaure, PROPOSITIONS_DEPUIS, type OptionsPlan } from './enregistrement';
import { Refus } from './erreurs';
import { avec, type Maison } from './ha';

export interface Annonce { titre: string; message?: string; auteur: string; remplace?: string }
const ETATS: Record<string, string> = { waiting: 'en attente dans le Studio', accepted: 'acceptée', refused: 'refusée', taken_back: 'annulée après coup' };
const A_FAIRE = 'Rien n’a changé dans la maison. Dites à la personne d’ouvrir MP Nexus Studio : elle y voit l’avant et l’après, et accepte ou refuse.';

export async function proposerPlan(brouillonId: string, m: Maison, options: OptionsPlan, annonce: Annonce) {
  const c = await composer(brouillonId, m, options);
  return avec(m, async l => {
    exiger(c.version, m);
    const project = structuredClone(c.project); await deposerFonds(l, c.fonds, project);
    const { id } = await l.proposer({ revision: c.revision, project, ...envoi(annonce) });
    return { proposition: id, maison: m.nom, changements: c.lignes, sera_retire: c.perdu, repris: c.repris, doutes_ouverts: (await lireBrouillon(brouillonId)).doutes, remarques: c.remarques, a_faire: A_FAIRE, plan: project.spatial! };
  });
}
export async function proposerRetour(m: Maison, sauvegarde: string, portee: 'plan' | 'tout', annonce: Annonce) {
  const { fiche, project, texte, fonds } = await projetRestaure(m, sauvegarde, portee);
  return avec(m, async l => {
    exiger(fiche.version, m); await l.remettreFonds(project, fonds);
    const { id } = await l.proposer({ revision: fiche.revision, project, ...envoi(annonce) });
    return { proposition: id, maison: m.nom, changement: texte, a_faire: A_FAIRE, plan: project.spatial };
  });
}
/** Scènes, voix, savoir et invités : dans des propositions depuis cette version. */
export const A_COTE_DEPUIS = '0.95.0';
export async function proposerProjet(m: Maison, revision: number, version: string, avant: ProjectConfig, apres: ProjectConfig, annonce: Annonce, nomAppareil?: (key: string) => string, aCote: { extras: Extra[]; lignes: string[] } = { extras: [], lignes: [] }) {
  exiger(version, m, aCote.extras.length || apres.interface?.voice ? A_COTE_DEPUIS : PROPOSITIONS_DEPUIS);
  const lignes = [...direChangements(avant, apres, avant, nomAppareil).lignes, ...aCote.lignes]; if (!lignes.length) throw new Refus('Ces réglages sont déjà ceux de la maison : rien à proposer.');
  const { id } = await avec(m, l => l.proposer({ revision, project: apres as never, ...envoi(annonce), ...(aCote.extras.length ? { extras: aCote.extras } : {}) }));
  return { proposition: id, maison: m.nom, changements: lignes, a_faire: A_FAIRE };
}
export async function listerPropositions(m: Maison) {
  const { proposals } = await avec(m, l => l.propositions());
  return { maison: m.nom, propositions: proposals.map(p => ({ proposition: p.id, titre: p.title, etat: ETATS[p.status] ?? p.status, ...(p.message ? { message: p.message } : {}), proposee_le: date(p.created), ...(p.decided ? { decidee_le: date(p.decided) } : {}), ...(p.note ? { mot_de_la_personne: p.note } : {}) })) };
}
export async function retirerProposition(m: Maison, id: string) { await avec(m, l => l.demander('mp_glass/proposals/withdraw', { proposal_id: idDe(id) })); return { retiree: id, maison: m.nom }; }

const date = (seconds: number) => new Date(seconds * 1000).toISOString();
const idDe = (id: string) => { if (!/^[a-f0-9]{32}$/.test(id)) throw new Refus(`Proposition inconnue : ${id}. Voir l’outil propositions.`); return id; };
const envoi = (a: Annonce) => ({ title: a.titre, message: a.message ?? '', author: a.auteur, ...(a.remplace ? { replaces: idDe(a.remplace) } : {}) });
function exiger(version: string, m: Maison, depuis = PROPOSITIONS_DEPUIS) { if (anterieure(version, depuis)) throw new Refus(`MP Nexus ${version} est installé sur « ${m.nom} » : ${depuis === PROPOSITIONS_DEPUIS ? 'les propositions demandent' : 'proposer des scènes, une voix, un savoir ou un invité demande'} la version ${depuis}. Mettez MP Nexus à jour par HACS. Pour un plan 3D, preparer_enregistrement puis enregistrer marchent encore.`); }
/** Une nouvelle fiche d'écran, comme le Studio les nomme. */
export const nouvelEcran = () => `screen_${randomUUID().replaceAll('-', '').slice(0, 20)}`;
