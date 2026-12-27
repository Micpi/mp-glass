import { randomUUID } from 'node:crypto';
import type { Extra, FactShape, SceneShape } from '../../shared/extras';
import type { HAState, ProjectConfig } from '../../shared/models';
import { same } from '../../shared/proposal';
import { SCENE_ATTRIBUTES, SCENE_ICONS } from '../../frontend/v2/scenes';
import { simple } from './brouillon';
import { Refus } from './erreurs';
import type { Liaison } from './ha';

/** Ce qui vit à côté du projet : scènes, voix et savoir de Nexus, invités. Lu ici, proposé, jamais écrit. */
type Scene = SceneShape & { id: string; revision: number };
interface Savoir { facts: (FactShape & { id: string })[]; persona?: string; max?: number }
interface Invite { name: string; kind: string; profile: string; local_only?: boolean; until?: number | null; ended?: number | null }
export const SUJETS = ['maison', 'pieces', 'appareils', 'habitudes', 'ambiances', 'style', 'autre'] as const;
export const ETATS_SCENE = 'light, switch, fan : on | off ; cover, valve : open | closed ; climate : mode de l’appareil ; media_player : playing | paused | on | off';
const ETATS: Record<string, string[]> = { light: ['on', 'off'], switch: ['on', 'off'], input_boolean: ['on', 'off'], fan: ['on', 'off'], humidifier: ['on', 'off'], cover: ['open', 'closed'], valve: ['open', 'closed'], media_player: ['on', 'off', 'playing', 'paused', 'idle', 'standby'] };
/** Comme facts_core.py : Nexus refuse ces phrases. */
const SECRET = /mot de passe|password|passcode|\bcode\b|\bpin\b|\btoken\b|\bcl[eé]\b|\bsecret\b|iban|carte (?:bancaire|bleue)/i;
const forme = ({ name, icon, transition, entities, source }: SceneShape): SceneShape => ({ name, icon, transition, entities, ...(source ? { source } : {}) });
const lireScenes = (l: Liaison) => l.demander<{ scenes: Scene[]; candidates: string[] }>('mp_glass/scenes/list');
const lireSavoir = (l: Liaison) => l.demander<Savoir>('mp_glass/assistant/facts');
const jour = (s: number) => new Date(s * 1000).toISOString();

export async function lireACote(l: Liaison, parties: readonly string[], project: ProjectConfig, etats: HAState[]) {
  const nom = (id: string) => String(etats.find(s => s.entity_id === id)?.attributes.friendly_name ?? id), out: Record<string, unknown> = {};
  if (parties.includes('scenes')) {
    const { scenes, candidates } = await lireScenes(l);
    out.scenes = { actuelles: scenes.map(s => ({ scene: s.id, nom: s.name, icone: s.icon, transition: s.transition, ...(s.source ? { bouton_de: s.source } : { equipements: s.entities.map(e => ({ entite: e.entity_id, etat: e.state, reglages: e.attributes })) }) })), icones: Object.fromEntries(SCENE_ICONS), equipements_possibles: candidates.slice(0, 400).map(id => ({ entite: id, nom: nom(id), etat: etats.find(s => s.entity_id === id)?.state })), sert_a: ETATS_SCENE };
  }
  if (parties.includes('nexus')) {
    const { facts, persona, max } = await lireSavoir(l);
    out.nexus = { voix: { actuel: project.interface?.voice ?? null, voix_possibles: etats.filter(s => s.entity_id.startsWith('tts.')).map(s => ({ moteur: s.entity_id, nom: s.attributes.friendly_name ?? s.entity_id })), sert_a: 'Voix des écrans qui n’ont pas choisi la leur. Le mot d’éveil se choisit sur chaque écran.' }, personnalite: { actuel: persona ?? 'standard', permis: 'standard | majordome' }, sait: facts.map(f => ({ fait: f.text, sujet: f.topic })), sujets: SUJETS, place: `${facts.length} faits sur ${max ?? 80}` };
  }
  if (parties.includes('invites')) {
    // Le nom, la durée et les droits ; ni compte, ni lien, ni mot de passe.
    const { guests } = await l.demander<{ guests: Invite[] }>('mp_glass/guests/list');
    out.invites = guests.map(g => ({ nom: g.name, permanent: g.kind === 'permanent', peut_commander: g.profile === 'user', ...(g.until ? { fin: jour(g.until) } : {}), ...(g.ended ? { termine: true } : {}) }));
  }
  return out;
}

export interface ACote {
  scenes?: { scene?: string; nom?: string; icone?: string; transition?: number; equipements?: { entite: string; etat: string; reglages?: Record<string, unknown> }[]; supprimer?: boolean }[];
  personnalite?: string; retenir?: { fait: string; sujet: string }[]; oublier?: string[];
  invite?: { nom: string; fin?: string; permanent: boolean; peut_commander: boolean; wifi_seulement: boolean };
}
export async function composerACote(l: Liaison, c: ACote, etats: HAState[]): Promise<{ extras: Extra[]; lignes: string[] }> {
  const extras: Extra[] = [], lignes: string[] = [];
  if (c.scenes?.length) {
    const { scenes } = await lireScenes(l), vues = new Set<string>();
    for (const s of c.scenes) {
      const now = s.scene ? scenes.find(x => x.id === s.scene) ?? scenes.find(x => simple(x.name) === simple(s.scene!)) : undefined;
      if (s.scene && !now) throw new Refus(`Scène inconnue : ${s.scene}. Scènes : ${scenes.map(x => x.name).join(', ') || 'aucune'}.`);
      if (now && vues.has(now.id)) throw new Refus(`La scène « ${now.name} » est donnée deux fois.`); if (now) vues.add(now.id);
      if (s.supprimer) { if (!now) throw new Refus('Donnez la scène à supprimer.'); extras.push({ kind: 'scene', id: now.id, before: forme(now) }); lignes.push(`Scène « ${now.name} » supprimée`); continue; }
      if (!now && (!s.nom || !s.equipements)) throw new Refus('Une nouvelle scène demande un nom et des équipements.');
      if (now?.source && s.equipements) throw new Refus(`« ${now.name} » est le bouton d’une scène de Home Assistant : ses équipements se règlent là-bas.`);
      if (s.icone && !SCENE_ICONS.some(([k]) => k === s.icone)) throw new Refus(`Icône inconnue : ${s.icone}. Icônes : ${SCENE_ICONS.map(([k]) => k).join(', ')}.`);
      const vus = new Set<string>(), entities = s.equipements?.map(e => {
        const domaine = e.entite.split('.')[0]!, permis = SCENE_ATTRIBUTES[domaine], attributes = e.reglages ?? {};
        if (!permis || !etats.some(x => x.entity_id === e.entite)) throw new Refus(`Équipement impossible dans une scène : ${e.entite}. Voir lire_reglages, partie scenes.`);
        if (vus.has(e.entite)) throw new Refus(`${e.entite} est donné deux fois dans la même scène.`); vus.add(e.entite);
        if (ETATS[domaine] && !ETATS[domaine].includes(e.etat)) throw new Refus(`${e.entite} : etat doit être ${ETATS[domaine].join(' ou ')}.`);
        const autre = Object.keys(attributes).find(k => !permis.includes(k)); if (autre) throw new Refus(`${e.entite} ne connaît pas ${autre}. Réglages : ${permis.join(', ') || 'aucun'}.`);
        return { entity_id: e.entite, state: e.etat, attributes };
      });
      const after: SceneShape = { name: (s.nom ?? now!.name).trim(), icon: s.icone ?? now?.icon ?? 'sparkle', transition: s.transition ?? now?.transition ?? 0, entities: entities ?? now!.entities, ...(now?.source ? { source: now.source } : {}) }, before = now && forme(now);
      if (before && same(before, after)) continue;
      extras.push({ kind: 'scene', id: now?.id ?? randomUUID().replaceAll('-', ''), ...(before ? { before } : {}), after });
      lignes.push(`Scène « ${after.name} » ${before ? 'modifiée' : 'ajoutée'} (${after.entities.length} équipement${after.entities.length > 1 ? 's' : ''})`);
    }
  }
  if (c.personnalite || c.retenir?.length || c.oublier?.length) {
    const savoir = await lireSavoir(l), persona = savoir.persona ?? 'standard';
    if (c.personnalite && c.personnalite !== persona) { extras.push({ kind: 'persona', before: persona, after: c.personnalite }); lignes.push(`Personnalité : ${persona} → ${c.personnalite}`); }
    for (const texte of new Set(c.oublier)) { const f = savoir.facts.find(x => x.text === texte) ?? savoir.facts.find(x => simple(x.text) === simple(texte)); if (!f) throw new Refus(`Nexus ne sait pas cela : « ${texte} ». Voir lire_reglages, partie nexus.`); extras.push({ kind: 'fact', before: { text: f.text, topic: f.topic } }); lignes.push(`Nexus oubliera : ${f.text}`); }
    for (const { fait, sujet } of c.retenir ?? []) {
      const texte = fait.replace(/\s+/g, ' ').trim(); if (SECRET.test(texte)) throw new Refus('Nexus ne garde ni mot de passe, ni code, ni clé. Reformulez sans ce mot.');
      if (savoir.facts.some(f => f.text === texte)) continue;
      extras.push({ kind: 'fact', after: { text: texte, topic: sujet } }); lignes.push(`Nexus retiendra : ${texte}`);
    }
  }
  if (c.invite) {
    const { nom, fin, permanent, peut_commander, wifi_seulement } = c.invite, until = fin ? Date.parse(fin) / 1000 : undefined;
    if (fin && permanent) throw new Refus('Un accès permanent n’a pas de fin : donnez l’un ou l’autre.');
    if (until !== undefined && !(until > Date.now() / 1000)) throw new Refus('La fin de l’accès doit être une date à venir, au format ISO 8601.');
    extras.push({ kind: 'guest', after: { name: nom.trim(), kind: permanent ? 'permanent' : 'temporary', profile: peut_commander ? 'user' : 'read', local_only: wifi_seulement, ...(until ? { until } : {}) } });
    lignes.push(`Inviter ${nom.trim()} (${permanent ? 'permanent' : until ? `jusqu’au ${jour(until)}` : 'durée à choisir'}, ${peut_commander ? 'peut commander' : 'lecture seule'})`);
  }
  if (extras.length > 20) throw new Refus('Trop de choses à la fois : 20 au plus par proposition, hors réglages.');
  return { extras, lignes };
}
