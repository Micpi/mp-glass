import { reversed, type Extra, type FactShape, type SceneShape, type StoredExtra } from '../shared/extras';
import { same } from '../shared/proposal';
import type { Hass } from './ha/client';
import { locale, tr } from './i18n';
import { addFact, loadFacts, removeFact, setPersona, type Fact, type FactTopic } from './v2/facts';
import { deleteScene, listScenes, saveScene, sceneValue, type NexusScene, type SceneTarget, type SceneValue } from './v2/scenes';

/** The scenes and the knowledge of the house as they are, against which a proposal is read. */
export interface Beside { scenes: NexusScene[]; facts: Fact[]; persona: string }
/** One part of a proposal: a scene, what concerns Nexus itself, or a guest. */
export interface ExtraPart { group: string; extras: Extra[]; conflict: boolean }

export async function readBeside(hass: Hass, extras: readonly Extra[]): Promise<Beside> {
  const [scenes, known] = await Promise.all([
    extras.some(e => e.kind === 'scene') ? listScenes(hass).then(l => l.scenes) : [],
    extras.some(e => e.kind === 'persona' || e.kind === 'fact') ? loadFacts(hass) : undefined,
  ]);
  return { scenes, facts: known?.facts ?? [], persona: known?.persona ?? 'standard' };
}
const factOf = (beside: Beside, fact?: FactShape) => fact && beside.facts.find(f => f.text === fact.text);
const sceneOf = (beside: Beside, id: string) => beside.scenes.find(s => s.id === id);
const groupOf = (e: Extra) => e.kind === 'scene' ? `scene:${e.id}` : e.kind === 'guest' ? 'guest' : 'nexus';

/** Already so in the house: there is nothing to accept. */
function settled(e: Extra, beside: Beside) {
  if (e.kind === 'guest') return false;
  if (e.kind === 'persona') return beside.persona === e.after;
  if (e.kind === 'fact') return (!e.before || e.before.text === e.after?.text || !factOf(beside, e.before)) && (!e.after || !!factOf(beside, e.after));
  const now = sceneOf(beside, e.id);
  return e.after ? !!now && same(sceneValue(now), e.after) : !now;
}
/** Someone changed it since the proposal was written. */
function clashes(e: Extra, beside: Beside) {
  if (e.kind === 'persona') return e.before !== undefined && beside.persona !== e.before;
  if (e.kind !== 'scene') return false;
  const now = sceneOf(beside, e.id);
  return e.before ? !now || !same(sceneValue(now), e.before) : !!now;
}
export function extraParts(extras: readonly Extra[], beside: Beside): ExtraPart[] {
  const parts = new Map<string, ExtraPart>();
  for (const e of extras) {
    if (settled(e, beside)) continue;
    const group = groupOf(e), part = parts.get(group) ?? { group, extras: [], conflict: false };
    part.extras.push(e); part.conflict ||= clashes(e, beside); parts.set(group, part);
  }
  return [...parts.values()];
}

/** Does one thing, and tells what was there before. */
async function applyOne(hass: Hass, e: StoredExtra): Promise<StoredExtra> {
  // Read again each time: a fact kept may take the place of a near one.
  const beside = await readBeside(hass, [e]);
  if (e.kind === 'persona') { await setPersona(hass, e.after); return { kind: 'persona', before: beside.persona, after: e.after }; }
  if (e.kind === 'scene') {
    const now = sceneOf(beside, e.id), before = now ? { before: sceneValue(now) as SceneShape } : {};
    if (!e.after) { if (now) await deleteScene(hass, now); return { kind: 'scene', id: e.id, ...before }; }
    const saved = await saveScene(hass, e.after as SceneValue, now, e.id);
    return { kind: 'scene', id: e.id, ...before, after: sceneValue(saved) as SceneShape };
  }
  const shape = (f: Fact): FactShape => ({ text: f.text, topic: f.topic }), old = factOf(beside, e.before);
  if (old) await removeFact(hass, old);
  if (!e.after) return { kind: 'fact', ...(old ? { before: shape(old) } : {}) };
  const rest = beside.facts.filter(f => f !== old), next = await addFact(hass, e.after.text, e.after.topic as FactTopic), kept = next.facts.find(f => !rest.some(r => r.id === f.id && r.text === f.text && r.topic === f.topic));
  const replaced = old ?? rest.find(f => f.id === kept?.id);
  return { kind: 'fact', ...(replaced ? { before: shape(replaced) } : {}), after: kept ? shape(kept) : e.after };
}
/** All of them or none: when one fails, those already done are undone. `done` is what the proposal keeps to be taken back. */
export async function applyExtras(hass: Hass, extras: readonly Extra[]): Promise<{ done: StoredExtra[]; undo: () => Promise<void> }> {
  const done: StoredExtra[] = [];
  const undo = async () => { for (const e of reversed(done)) await applyOne(hass, e).catch(() => undefined); };
  try {
    for (const e of extras) if (e.kind !== 'guest') { const was = await applyOne(hass, e); if (was.before !== undefined || was.after !== undefined) done.push(was); }
  } catch (error) { await undo(); throw error; }
  return { done, undo };
}

const nameOf = (hass: Hass | undefined, id: string) => String(hass?.states[id]?.attributes.friendly_name ?? id);
/** « Lampadaire : allumé, 40 % » */
function target(hass: Hass | undefined, t: SceneTarget) {
  const a = t.attributes, words = { on: tr('Allumé'), off: tr('Éteint'), open: tr('Ouvert'), closed: tr('Fermé'), playing: tr('Lecture') } as Record<string, string>;
  const percent = typeof a.brightness === 'number' ? Math.round(a.brightness / 2.55) : typeof a.volume_level === 'number' ? Math.round(a.volume_level * 100) : a.current_position ?? a.percentage;
  const said = [percent !== undefined && !['off', 'closed'].includes(t.state) ? '' : words[t.state] ?? t.state, percent !== undefined && !['off', 'closed'].includes(t.state) ? `${String(percent)} %` : '', typeof a.temperature === 'number' ? `${a.temperature.toLocaleString(locale())}°` : ''].filter(Boolean).join(', ');
  return `${nameOf(hass, t.entity_id)} : ${said}`;
}
export function extraName(part: ExtraPart): string {
  const e = part.extras[0]!;
  return e.kind === 'scene' ? (e.after ?? e.before)!.name : e.kind === 'guest' ? tr('Inviter {name}', { name: e.after.name }) : 'Nexus';
}
export function extraWords(part: ExtraPart, hass?: Hass): string[] {
  return part.extras.flatMap(e => {
    if (e.kind === 'persona') return [`${tr('Personnalité')} : ${e.after === 'majordome' ? tr('Majordome') : tr('Standard')}`];
    if (e.kind === 'fact') return [...(e.before && e.before.text !== e.after?.text ? [tr('Oublier : {fact}', { fact: e.before.text })] : []), ...(e.after ? [tr('Retenir : {fact}', { fact: e.after.text })] : [])];
    if (e.kind === 'guest') {
      const g = e.after, until = g.until && new Date(g.until * 1000).toLocaleString(locale(), { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
      return [g.kind === 'permanent' ? tr('Permanent') : until ? tr('jusqu’au {when}', { when: until }) : tr('Temporaire'), g.profile === 'user' ? tr('Peut commander') : tr('Lecture seule'), ...(g.local_only ? [tr('Wi-Fi de la maison')] : []), tr('Une fois accepté, vous créez vous-même l’invitation.')];
    }
    if (!e.after) return [tr('Scène supprimée')];
    const old = e.before, was = new Map(old?.entities.map(t => [t.entity_id, t])), moved = e.after.entities.filter(t => !same(was.get(t.entity_id), t)), gone = old?.entities.filter(t => !e.after!.entities.some(n => n.entity_id === t.entity_id)) ?? [];
    return [old ? '' : tr('Nouvelle scène'), old && old.name !== e.after.name ? tr('s’appellera « {name} »', { name: e.after.name }) : '', ...moved.map(t => target(hass, t)), ...gone.map(t => tr('{name} : retiré de la scène', { name: nameOf(hass, t.entity_id) }))].filter(Boolean).concat(old && old.name === e.after.name && !moved.length && !gone.length ? [tr('détails')] : []);
  });
}
