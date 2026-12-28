import type { HAState } from '../../shared/models';
import type { SpatialRoom } from '../../shared/spatial';
import { brightnessPercent } from '../../shared/capabilities';
import { finite, groupCover, mediaIsTv, mediaPlaying } from '../../shared/spatial-state';
import { tr, locale } from '../i18n';
import { devicesOf, type ReachKind } from './reach';
import type { SceneTarget } from './scenes';
import { asBefore } from './sphere';

type States = Record<string, HAState>;
export type KnotKind = ReachKind | 'other';
/** What an order wants of a device: lit or not, how much, how warm, another tint or another mode. */
interface Aim { on?: boolean; pct?: number; tone?: boolean; mode?: string }
/** One gesture made from this page: what it asked, and how the devices stood before it. */
export interface Knot { at: number; ids: string[]; before: States; aims: Record<string, Aim>; kind: KnotKind; scene: string; undone: boolean }
export const KNOT_RGB: Record<KnotKind, string> = { light: '255,207,135', cover: '127,214,234', sound: '195,166,255', heat: '255,168,119', other: '159,210,255' };
const KINDS: Record<string, KnotKind> = { light: 'light', cover: 'cover', media_player: 'sound', climate: 'heat', switch: 'other', fan: 'other', input_boolean: 'other' };
const domainOf = (id: string) => id.split('.')[0]!, kindOf = (id: string) => KINDS[domainOf(id)];
/** Two orders sent together are one gesture; so is a value set again on the same devices a moment later. */
const TOGETHER_MS = 250, AGAIN_MS = 5000, KEPT = 8;

/** What an order asks of a device; undefined for what could not be put back as it was: a song skipped, a gate. */
function aimOf(service: string, data: Record<string, unknown>, state: HAState): Aim | undefined {
  const kind = kindOf(state.entity_id);
  if (kind === 'light') {
    if (service === 'turn_off') return { on: false }; if (service === 'toggle') return { on: state.state !== 'on' }; if (service !== 'turn_on') return undefined;
    const pct = finite(data.brightness_pct) ?? brightnessPercent(data.brightness);
    return { on: true, ...(pct === undefined ? {} : { pct }), ...(Object.keys(data).some(k => /^(rgb|hs|xy|rgbw|rgbww|color)/.test(k)) ? { tone: true } : {}) };
  }
  if (kind === 'cover') { const at = finite(data.position); if (!groupCover(state)) return undefined; return service === 'open_cover' ? { pct: 100 } : service === 'close_cover' ? { pct: 0 } : service === 'set_cover_position' && at !== undefined ? { pct: at } : service === 'toggle' ? { pct: state.state === 'closed' ? 100 : 0 } : undefined; }
  if (kind === 'sound') { const level = finite(data.volume_level); return service === 'volume_set' && level !== undefined ? { pct: Math.round(level * 100) } : service === 'media_play' || service === 'turn_on' ? { on: true } : ['media_pause', 'media_stop', 'turn_off'].includes(service) ? { on: false } : service === 'media_play_pause' ? { on: !mediaPlaying(state) } : undefined; }
  if (kind === 'heat') { const at = finite(data.temperature); return service === 'set_temperature' && at !== undefined ? { pct: at } : service === 'set_hvac_mode' ? { mode: String(data.hvac_mode) } : service === 'turn_off' ? { mode: 'off' } : undefined; }
  return kind === 'other' ? service === 'turn_on' ? { on: true } : service === 'turn_off' ? { on: false } : service === 'toggle' ? { on: state.state !== 'on' } : undefined : undefined;
}
const listed = (data: Record<string, unknown>) => (Array.isArray(data.entity_id) ? data.entity_id : [data.entity_id]).filter((id): id is string => typeof id === 'string');

/** The last gestures made from this page, the newest first; each can be taken back, even later. */
export class GestureThread {
  knots: Knot[] = [];
  /** `touched`: what a scene is known to change. */
  record(domain: string, service: string, data: Record<string, unknown>, states: States, touched: (scene: string) => string[], now = Date.now()) {
    if (domain === 'scene' && service === 'apply') { this.returned(Object.keys(data.entities ?? {})); return; }
    const scene = domain === 'scene' && service === 'turn_on' ? listed(data)[0] ?? '' : '', aims: Record<string, Aim> = {};
    for (const id of scene ? touched(scene) : listed(data)) { const state = states[id], aim = state && kindOf(id) && (scene ? kindOf(id) === 'cover' && !groupCover(state) ? undefined : {} : aimOf(service, data, state)); if (aim) aims[id] = aim; }
    const ids = Object.keys(aims); if (!ids.length) return;
    const last = this.knots[0], same = !!last && !last.undone && !scene && !last.scene && (now - last.at < TOGETHER_MS || now - last.at < AGAIN_MS && ids.every(id => last.ids.includes(id)));
    const knot: Knot = same ? last! : { at: now, ids: [], before: {}, aims: {}, kind: kindOf(ids[0]!)!, scene, undone: false };
    for (const id of ids) { knot.before[id] ??= states[id]!; if (!knot.ids.includes(id)) knot.ids.push(id); knot.aims[id] = { ...knot.aims[id], ...aims[id] }; }
    knot.at = now; this.knots = same ? [...this.knots] : [knot, ...this.knots].slice(0, KEPT);
  }
  /** These devices went back as they were, from elsewhere on the page: the last gestures that set them are undone. */
  private returned(ids: readonly string[]) {
    let some = false;
    for (const knot of this.knots) { if (knot.undone) continue; if (!knot.ids.every(id => ids.includes(id))) break; knot.undone = some = true; }
    if (!some) { const knot = this.knots.find(k => !k.undone && k.ids.some(id => ids.includes(id))); if (knot) knot.undone = true; }
    this.knots = [...this.knots];
  }
  entities(knot: Knot) { return asBefore(knot.before, knot.ids); }
  /** How the house would be without this gesture. */
  without(knot: Knot): SceneTarget[] { return Object.entries(this.entities(knot)).map(([entity_id, { state, ...attributes }]) => ({ entity_id, state: String(state), attributes })); }
}

/** Where a gesture was made: a room, two of them, everywhere, or the device alone in a room that has several. */
export function knotName(knot: Knot, rooms: readonly SpatialRoom[], states: States, label: (id: string, room?: string) => string): string {
  if (knot.scene) return label(knot.scene);
  const { ids, kind } = knot, first = ids[0]!, several = () => ids.length > 1 ? tr('{n} appareil|{n} appareils', { n: ids.length }) : label(first); if (kind === 'other') return several();
  const here = rooms.filter(room => ids.some(id => devicesOf(kind, [room], states).includes(id))); if (!here.length) return several();
  if (here.length === 1) return ids.length === 1 && devicesOf(kind, here, states).length > 1 ? `${here[0]!.name} · ${label(first, here[0]!.name)}` : here[0]!.name;
  return here.length === 2 ? here.map(r => r.name).join(' + ') : here.length === rooms.filter(r => devicesOf(kind, [r], states).length).length ? tr('Toute la maison') : tr('{n} pièce|{n} pièces', { n: here.length });
}
const mean = (list: (number | undefined)[]) => { const known = list.filter((v): v is number => v !== undefined); return known.length ? known.reduce((a, b) => a + b, 0) / known.length : undefined; };
/** What a gesture asked, in a few words. */
export function knotWords(knot: Knot): string {
  if (knot.scene) return tr('Scène lancée');
  const said = [...new Set(knot.ids.map(id => kindOf(id)!))].slice(0, 2).map(kind => {
    const ids = knot.ids.filter(id => kindOf(id) === kind), aims = ids.map(id => knot.aims[id]!), n = ids.length, on = aims.filter(a => a.on), pct = mean((kind === 'light' ? on : aims).map(a => a.pct)), v = pct === undefined ? '' : tr('{n} %', { n: Math.round(pct) });
    if (kind === 'light') return !on.length ? tr('Lumière éteinte|Lumières éteintes', { n }) : pct !== undefined ? tr('Lumière à {v}', { v }) : on.some(a => a.tone) ? tr('Teinte changée') : tr('Lumière allumée|Lumières allumées', { n });
    if (kind === 'cover') return pct! < 3 ? tr('Volet fermé|Volets fermés', { n }) : pct! > 97 ? tr('Volet ouvert|Volets ouverts', { n }) : tr('Volet à {v}|Volets à {v}', { n, v });
    if (kind === 'sound') { const tv = ids.every(id => mediaIsTv(knot.before[id])); return pct !== undefined && !aims.some(a => a.on !== undefined) ? tr('Volume à {v}', { v }) : on.length ? tv ? tr('Allumé') : tr('Musique lancée') : tv ? tr('Éteint') : tr('Musique en pause'); }
    if (kind === 'heat') return pct !== undefined ? tr('{v} demandés', { v: `${new Intl.NumberFormat(locale(), { maximumFractionDigits: 1 }).format(pct)}°` }) : aims.every(a => a.mode === 'off') ? tr('Climat arrêté') : tr('Mode changé');
    return on.length ? tr('Allumé') : tr('Éteint');
  });
  return said.map((words, i) => i ? words[0]!.toLocaleLowerCase(locale()) + words.slice(1) : words).join(', ');
}
export function knotTime(at: number, now = Date.now()) {
  const n = Math.round((now - at) / 60_000);
  return n < 1 ? tr('À l’instant') : n < 60 ? tr('Il y a {n} min', { n }) : new Intl.DateTimeFormat(locale(), { ...(new Date(at).toDateString() === new Date(now).toDateString() ? {} : { weekday: 'long' as const }), hour: '2-digit', minute: '2-digit' }).format(at);
}
