import type { HAState } from '../../shared/models';
import { available, brightnessPercent, MPCapabilityEngine } from '../../shared/capabilities';
import { canCover, canMedia, coverClosed, coverPosition, finite, groupCover, mediaOn, mediaPlaying, mediaVolume, roomEntityIds } from '../../shared/spatial-state';
import { isSaunaRoom } from '../../shared/sauna';
import type { SpatialRoom } from '../../shared/spatial';
import { dimmed, levelOf } from './sphere';
import type { SceneTarget } from './scenes';

type States = Record<string, HAState>;
/** What the sphere reaches, always in this order; the scenes stand in the middle. */
export type ReachKind = 'light' | 'cover' | 'sound' | 'heat';
export const REACH_KINDS: readonly ReachKind[] = ['light', 'cover', 'sound', 'heat'];
export interface ReachFloor { id: string; name: string; elevation: number; rooms: SpatialRoom[] }
/** Where one stands: the whole house, one of its floors, or a room. */
export interface Standing { floors: readonly ReachFloor[]; floor?: string; room?: string }
export type SpotKind = 'house' | 'floor' | 'room' | 'device';
export interface Reach { key: string; of: SpotKind; name: string; ids: string[]; into?: Reach[] }
export interface Order { domain: string; service: string; data: Record<string, unknown> }

const DOMAIN: Record<ReachKind, string> = { light: 'light.', cover: 'cover.', sound: 'media_player.', heat: 'climate.' };
/** The devices of a kind in these rooms, each once. A group that stands for lamps already there is no lamp of its own. */
export function devicesOf(kind: ReachKind, rooms: readonly SpatialRoom[], states: States): string[] {
  const all = [...new Set(rooms.flatMap(room => kind === 'heat' && isSaunaRoom(room, states) ? [] : roomEntityIds(room)))].filter(id => id.startsWith(DOMAIN[kind]) && states[id]);
  const ids = kind === 'cover' ? all.filter(id => groupCover(states[id])) : all;
  return kind === 'light' ? ids.filter(id => { const members = states[id]!.attributes.entity_id; return !(Array.isArray(members) && members.some(m => ids.includes(String(m)))); }) : ids;
}
/**
 * The places a kind can be set in from where one stands: everything there first, then one step closer, each with what it holds in
 * turn. A step with a single place says nothing and is skipped. From a room or a floor the whole house stays within reach.
 */
export function reachOf(kind: ReachKind, { floors, floor, room }: Standing, states: States, words: { house: string; floor: string; room: string; label: (id: string, room?: string) => string }): Reach[] {
  const node = (key: string, of: SpotKind, name: string, rooms: readonly SpatialRoom[], into: Reach[]): Reach => ({ key, of, name, ids: devicesOf(kind, rooms, states), ...(into.length > 1 ? { into } : {}) });
  const devices = (r: SpatialRoom) => devicesOf(kind, [r], states).map((id): Reach => ({ key: id, of: 'device', name: words.label(id, r.name), ids: [id] }));
  const rooms = (f: ReachFloor) => f.rooms.map(r => node(`${f.id}/${r.id}`, 'room', r.name, [r], devices(r))).filter(r => r.ids.length);
  /** Closer and closer, until there is a choice to make. */
  const inside = (list: Reach[], next: () => Reach[]): Reach[] => list.length > 1 ? list : next();
  const every = floors.flatMap(f => f.rooms), levels = [...floors].sort((a, b) => a.elevation - b.elevation).map(f => { const into = rooms(f); return node(f.id, 'floor', f.name, f.rooms, into.length > 1 ? into : into[0]?.into ?? []); }).filter(f => f.ids.length);
  const only = levels.length === 1 ? floors.find(f => f.id === levels[0]!.key) : undefined, home = node('house', 'house', words.house, every, []);
  const inRooms = (f: ReachFloor) => inside(rooms(f), () => f.rooms.flatMap(devices)), choice = (list: Reach[]) => list.length > 1 ? list : [];
  if (!home.ids.length) return [];
  const wide = (whole: Reach, list: Reach[]) => { const all = whole.ids.length ? [whole, ...choice(list)] : []; return home.ids.length > whole.ids.length ? [...all, home] : all; };
  const f = floors.find(f => room ? f.rooms.some(r => r.id === room) && (!floor || f.id === floor) : f.id === floor) ?? (room ? floors.find(f => f.rooms.some(r => r.id === room)) : undefined);
  if (f && room) { const r = f.rooms.find(r => r.id === room)!; return wide(node('here', 'room', words.room, [r], []), devices(r)); }
  if (f && floors.length > 1) return wide(node('here', 'floor', words.floor, f.rooms, []), inRooms(f));
  return [home, ...choice(only ? inRooms(only) : levels)];
}

// ——— How much of it ———
export interface Dose { value: number; min: number; max: number; step: number; on: number; total: number; known: boolean; mixed: boolean }
const mean = (list: number[]) => list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0;
const dims = (states: States, id: string) => MPCapabilityEngine.detect(id, states[id]!).some(b => b.capability === 'DIM');
const openness = (s: HAState) => coverPosition(s) ?? (1 - (coverClosed(s) ?? 0)) * 100;
const lamps = (states: States, ids: readonly string[]) => ids.filter(id => states[id]!.state === 'on').map(id => ({ id, pct: brightnessPercent(states[id]!.attributes.brightness) ?? 100 }));
const heard = (states: States, ids: readonly string[]) => ids.filter(id => mediaOn(states[id]) && mediaVolume(states[id]) !== undefined && canMedia(states[id], 'volume_set')).map(id => ({ id, pct: mediaVolume(states[id])! }));
const heated = (states: States, ids: readonly string[]) => ids.filter(id => states[id]!.state !== 'off' && finite(states[id]!.attributes.temperature) !== undefined);

/** Where the devices stand together; `value` means nothing when none can tell it (`known`). */
export function doseOf(kind: ReachKind, every: readonly string[], states: States): Dose {
  const ids = every.filter(id => available(states[id])), base = { min: 0, max: 100, step: 5, total: every.length, mixed: false };
  if (kind === 'light') { const lit = lamps(states, ids); return { ...base, value: levelOf(lit), on: lit.length, known: ids.length > 0 && ids.some(id => dims(states, id)) }; }
  if (kind === 'cover') { const at = ids.map(id => openness(states[id]!)); return { ...base, value: Math.round(mean(at)), on: at.filter(v => v > 2).length, known: ids.some(id => canCover(states[id], 'set_cover_position')), mixed: at.length > 1 && Math.max(...at) - Math.min(...at) > 5 }; }
  if (kind === 'sound') { const on = heard(states, ids); return { ...base, value: levelOf(on), on: ids.filter(id => mediaPlaying(states[id])).length, known: on.length > 0 }; }
  const warm = heated(states, ids), attr = (key: string, other: number, pick: (...n: number[]) => number) => warm.length ? pick(...warm.map(id => finite(states[id]!.attributes[key]) ?? other)) : other, step = attr('target_temp_step', .5, Math.max), at = warm.map(id => finite(states[id]!.attributes.temperature)!);
  return { value: Math.round(mean(at) / step) * step, min: attr('min_temp', 7, Math.max), max: attr('max_temp', 30, Math.min), step, on: warm.length, total: every.length, known: warm.length > 0, mixed: at.length > 1 && Math.max(...at) !== Math.min(...at) };
}
const one = (ids: readonly string[]) => ids.length === 1 ? ids[0]! : [...ids];
const levels = (all: { id: string; pct: number }[]) => { const by = new Map<number, string[]>(); for (const { id, pct } of all) by.set(pct, [...by.get(pct) ?? [], id]); return by; };
/** The orders that bring these devices to a value. Lamps and players keep their differences; what is dark lights up evenly. */
export function pourOrders(kind: ReachKind, every: readonly string[], value: number, states: States): Order[] {
  const ids = every.filter(id => available(states[id])); if (!ids.length) return [];
  if (kind === 'light') {
    const lit = lamps(states, ids); if (!value) return lit.length ? [{ domain: 'light', service: 'turn_off', data: { entity_id: one(lit.map(l => l.id)) } }] : [];
    const to = lit.length ? dimmed(lit, value) : ids.map(id => ({ id, pct: value })), plain = to.filter(l => !dims(states, l.id)).map(l => l.id), soft = to.filter(l => dims(states, l.id));
    return [...[...levels(soft)].map(([brightness_pct, list]) => ({ domain: 'light', service: 'turn_on', data: { entity_id: one(list), brightness_pct } })), ...(plain.length && !lit.length ? [{ domain: 'light', service: 'turn_on', data: { entity_id: one(plain) } }] : [])];
  }
  if (kind === 'cover') {
    const placed = ids.filter(id => canCover(states[id], 'set_cover_position')), plain = ids.filter(id => !placed.includes(id) && canCover(states[id], value >= 50 ? 'open_cover' : 'close_cover'));
    return [...(placed.length ? [{ domain: 'cover', service: 'set_cover_position', data: { entity_id: one(placed), position: value } }] : []), ...(plain.length ? [{ domain: 'cover', service: value >= 50 ? 'open_cover' : 'close_cover', data: { entity_id: one(plain) } }] : [])];
  }
  if (kind === 'sound') return [...levels(value ? dimmed(heard(states, ids), value) : heard(states, ids).map(p => ({ ...p, pct: 0 })))].map(([pct, list]) => ({ domain: 'media_player', service: 'volume_set', data: { entity_id: one(list), volume_level: pct / 100 } }));
  const warm = heated(states, ids); return warm.length ? [{ domain: 'climate', service: 'set_temperature', data: { entity_id: one(warm), temperature: value } }] : [];
}
/** The other state of a place at one touch: out or lit, closed or open, paused or playing. A temperature has none. */
export function flipOrders(kind: ReachKind, every: readonly string[], states: States): Order[] {
  const ids = every.filter(id => available(states[id])), order = (domain: string, service: string, list: string[], data = {}): Order[] => list.length ? [{ domain, service, data: { entity_id: one(list), ...data } }] : [];
  if (kind === 'light') { const lit = ids.filter(id => states[id]!.state === 'on'); return lit.length ? order('light', 'turn_off', lit) : order('light', 'turn_on', ids); }
  if (kind === 'cover') return coverOrders(ids.some(id => openness(states[id]!) > 2) ? 'close_cover' : 'open_cover', ids, states);
  if (kind === 'sound') { const now = ids.filter(id => mediaPlaying(states[id]) && canMedia(states[id], 'pause')); return now.length ? order('media_player', 'media_pause', now) : order('media_player', 'media_play', ids.filter(id => states[id]!.state === 'paused' && canMedia(states[id], 'play'))); }
  return [];
}
export function coverOrders(service: 'open_cover' | 'close_cover' | 'stop_cover', ids: readonly string[], states: States): Order[] {
  const can = ids.filter(id => canCover(states[id], service)), placed = service === 'stop_cover' ? [] : ids.filter(id => !can.includes(id) && canCover(states[id], 'set_cover_position'));
  return [...(can.length ? [{ domain: 'cover', service, data: { entity_id: one(can) } }] : []), ...(placed.length ? [{ domain: 'cover', service: 'set_cover_position', data: { entity_id: one(placed), position: service === 'open_cover' ? 100 : 0 } }] : [])];
}
/** What the orders would leave, for the house to show it before anything is asked. */
export function foretold(orders: readonly Order[]): SceneTarget[] {
  return orders.flatMap(({ domain, service, data }) => (Array.isArray(data.entity_id) ? data.entity_id as string[] : [String(data.entity_id)]).flatMap((entity_id): SceneTarget[] => {
    if (domain === 'light') return [{ entity_id, state: service === 'turn_off' ? 'off' : 'on', attributes: { ...(typeof data.brightness_pct === 'number' ? { brightness: Math.round(data.brightness_pct * 2.55) } : {}), ...(data.rgb_color ? { rgb_color: data.rgb_color } : {}), ...(data.color_temp_kelvin ? { color_temp_kelvin: data.color_temp_kelvin } : {}) } }];
    if (domain === 'cover' && service !== 'stop_cover') { const to = service === 'open_cover' ? 100 : service === 'close_cover' ? 0 : Number(data.position); return [{ entity_id, state: to ? 'open' : 'closed', attributes: { current_position: to } }]; }
    return [];
  }));
}
export const namesOf = (orders: readonly Order[]) => [...new Set(orders.flatMap(o => o.data.entity_id as string | string[]))];
