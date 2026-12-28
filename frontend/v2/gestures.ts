import type { HAState } from '../../shared/models';
import type { SpatialRoom } from '../../shared/spatial';
import { available } from '../../shared/capabilities';
import { canMedia, finite, mediaPlaying } from '../../shared/spatial-state';
import { coverOrders, devicesOf, doseOf, pourOrders, REACH_KINDS, type Order, type ReachKind } from './reach';

type States = Record<string, HAState>;
const strings = (value: unknown) => Array.isArray(value) ? value.map(String) : [];
const one = (ids: readonly string[]) => ids.length === 1 ? ids[0]! : [...ids];

// ——— Whites, from warm to cold ———
const COLOURS = ['rgb', 'rgbw', 'rgbww', 'hs', 'xy'];
const WARM = 2700, COLD = 6000;
/** The three whites of the rooms, the neutral one between: each as a colour for the lamps that do not know kelvins. */
const TONES: readonly [at: number, rgb: readonly [number, number, number]][] = [[0, [255, 190, 120]], [(4000 - WARM) / (COLD - WARM), [255, 226, 196]], [1, [214, 232, 255]]];
export const NEUTRAL = TONES[1]![0];
const modes = (s?: HAState) => strings(s?.attributes.supported_color_modes);
/** How a lamp makes its white; undefined when it has only one. */
export const whiteBy = (s?: HAState): 'kelvin' | 'colour' | undefined => modes(s).includes('color_temp') ? 'kelvin' : modes(s).some(m => COLOURS.includes(m)) ? 'colour' : undefined;
const within = (s: HAState, kelvin: number) => Math.round(Math.max(finite(s.attributes.min_color_temp_kelvin) ?? 2000, Math.min(finite(s.attributes.max_color_temp_kelvin) ?? 6500, kelvin)));
/** The white between warm (0) and cold (1), as a colour. */
export function whiteRgb(at: number): [number, number, number] {
  const t = Math.max(0, Math.min(1, at)), i = t < NEUTRAL ? 0 : 1, [a, from] = TONES[i]!, [b, to] = TONES[i + 1]!, k = (t - a) / (b - a);
  return from.map((v, n) => Math.round(v + (to[n]! - v) * k)) as [number, number, number];
}
/** Where the white of a lamp stands now, between warm and cold. */
export function whiteOf(s?: HAState): number {
  const kelvin = finite(s?.attributes.color_temp_kelvin), rgb = strings(s?.attributes.rgb_color).map(Number), blue = rgb[2];
  const at = kelvin !== undefined && (whiteBy(s) === 'kelvin' || s?.attributes.color_mode === 'color_temp') ? (kelvin - WARM) / (COLD - WARM) : blue === undefined ? 0 : blue < 196 ? (blue - 120) / 76 * NEUTRAL : NEUTRAL + (blue - 196) / 59 * (1 - NEUTRAL);
  return Math.max(0, Math.min(1, at));
}
/** The same orders, with a tint for the lamps that light up: each is asked in its own words, and only what it can do. */
function tinted(orders: readonly Order[], tint: (id: string) => Record<string, unknown> | undefined): Order[] {
  return orders.flatMap(order => {
    if (order.domain !== 'light' || order.service !== 'turn_on') return [order];
    const groups = new Map<string, { data: Record<string, unknown>; ids: string[] }>();
    for (const id of [order.data.entity_id as string | string[]].flat()) { const data = tint(id) ?? {}, key = JSON.stringify(data); groups.set(key, { data, ids: [...groups.get(key)?.ids ?? [], id] }); }
    return [...groups.values()].map(({ data, ids }) => ({ ...order, data: { ...order.data, entity_id: one(ids), ...data } }));
  });
}
const whiteFor = (s: HAState | undefined, at: number) => { const by = whiteBy(s); return by === 'kelvin' ? { color_temp_kelvin: within(s!, WARM + at * (COLD - WARM)) } : by ? { rgb_color: whiteRgb(at) } : undefined; };
export const whitened = (orders: readonly Order[], at: number, states: States) => tinted(orders, id => whiteFor(states[id], at));
/** Only the white, for the lamps that are on and can change it. */
export function whiteOrders(ids: readonly string[], at: number, states: States): Order[] {
  const lit = ids.filter(id => states[id]?.state === 'on' && whiteBy(states[id])); return lit.length ? whitened([{ domain: 'light', service: 'turn_on', data: { entity_id: lit } }], at, states) : [];
}

// ——— Ways of heating ———
/** The modes that all these devices share, among those that heat, keep or cool; those that are off are left alone. */
export function heatModes(ids: readonly string[], states: States): { ids: string[]; modes: string[]; at: number } {
  const on = ids.filter(id => available(states[id]) && states[id]!.state !== 'off'), all = on.map(id => strings(states[id]!.attributes.hvac_modes)), can = (mode: string) => on.length > 0 && all.every(list => list.includes(mode));
  const list = ['heat', can('heat_cool') ? 'heat_cool' : 'auto', 'cool'].filter(can); return { ids: on, modes: list, at: list.indexOf(states[on[0] ?? '']?.state ?? '') };
}

// ——— From one room to another ———
/** A room set as another one stands: its light and its tint, the opening of its covers, its temperature. */
export function broughtOrders(kind: Exclude<ReachKind, 'sound'>, from: readonly string[], to: readonly string[], states: States): Order[] {
  const dose = doseOf(kind, from, states), ids = to.filter(id => available(states[id])); if (!ids.length || !from.some(id => available(states[id]))) return [];
  if (kind === 'cover') return pourOrders(kind, ids, dose.value, states);
  if (kind === 'heat') { const there = doseOf(kind, ids, states); return dose.known && there.known ? pourOrders(kind, ids, Math.max(there.min, Math.min(there.max, dose.value)), states) : []; }
  if (!dose.on) return pourOrders(kind, ids, 0, states);
  const lit = from.map(id => states[id]).filter((s): s is HAState => s?.state === 'on'), model = lit.find(whiteBy), kelvin = finite(model?.attributes.color_temp_kelvin), rgb = strings(model?.attributes.rgb_color).map(Number), white = model?.attributes.color_mode === 'color_temp' || !rgb.length;
  return tinted(pourOrders(kind, ids, dose.value, states), id => {
    const by = modes(states[id]); if (white && kelvin !== undefined && by.includes('color_temp')) return { color_temp_kelvin: within(states[id]!, kelvin) };
    return rgb.length === 3 && by.some(m => COLOURS.includes(m)) ? { rgb_color: rgb } : undefined;
  });
}

// ——— What usually goes along ———
export interface NextStep { kind: ReachKind; ids: string[]; orders: Order[]; /** The light softens instead of going out. */ soft?: boolean }
const COOLER = 18;
/** What could follow in the rooms just set: never the same kind of thing again, and only what would change something. */
export function nextSteps(done: readonly string[], rooms: readonly SpatialRoom[], states: States, can: { sound: boolean; celsius: boolean }): NextStep[] {
  const domains = new Set(done.map(id => id.split('.')[0])), here = rooms.filter(room => REACH_KINDS.some(kind => devicesOf(kind, [room], states).some(id => done.includes(id)))), of = (kind: ReachKind) => devicesOf(kind, here, states).filter(id => available(states[id]));
  const steps: NextStep[] = [], add = (kind: ReachKind, domain: string, ids: string[], orders: Order[], soft?: boolean) => { if (!domains.has(domain) && ids.length && orders.length) steps.push({ kind, ids, orders, ...(soft ? { soft } : {}) }); };
  const open = of('cover').filter(id => doseOf('cover', [id], states).value > 2), lit = of('light').filter(id => states[id]!.state === 'on'), playing = can.sound ? of('sound').filter(id => mediaPlaying(states[id]) && canMedia(states[id], 'pause')) : [];
  const warm = can.celsius ? of('heat').filter(id => states[id]!.state === 'heat' && (finite(states[id]!.attributes.temperature) ?? 0) > COOLER && (finite(states[id]!.attributes.min_temp) ?? 7) <= COOLER) : [];
  add('cover', 'cover', open, coverOrders('close_cover', open, states));
  // After the covers or the music, a softer light; after the rest, none.
  const soft = domains.has('cover') || domains.has('media_player'), dose = doseOf('light', lit, states);
  if (soft && dose.known) { if (dose.value > 30) add('light', 'light', lit, pourOrders('light', lit, 25, states), true); } else add('light', 'light', lit, pourOrders('light', lit, 0, states));
  add('sound', 'media_player', playing, playing.length ? [{ domain: 'media_player', service: 'media_pause', data: { entity_id: one(playing) } }] : []);
  add('heat', 'climate', warm, pourOrders('heat', warm, COOLER, states));
  return steps;
}

// ——— A line drawn around ———
/** Whether a point is inside the line, closed from its end to its start. */
export function inside(line: readonly (readonly [number, number])[], x: number, y: number): boolean {
  let within = false;
  for (let i = 0, j = line.length - 1; i < line.length; j = i++) { const [ax, ay] = line[i]!, [bx, by] = line[j]!; if (ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax) within = !within; }
  return within;
}
/** A line that comes back close to where it began, after going some way. */
export function closes(line: readonly (readonly [number, number])[]): boolean {
  const [a, z] = [line[0], line.at(-1)]; if (!a || !z) return false;
  const far = Math.max(...line.map(p => Math.hypot(p[0] - a[0], p[1] - a[1]))); return far > 60 && Math.hypot(z[0] - a[0], z[1] - a[1]) < far * .35;
}
/** What a move of the finger asks: 190 pixels for the whole measure, less where the page ends sooner, so that both ends stay within reach. */
export function dosed(from: number, min: number, max: number, moved: number, room: { up: number; down: number }, travel = 190): number {
  const span = max - min || 1, down = moved > 0, left = down ? from - min : max - from; if (!moved || left <= 0) return from;
  const need = Math.max(24, Math.min(travel * left / span, down ? room.down : room.up)); return Math.max(min, Math.min(max, from - moved * left / need));
}
