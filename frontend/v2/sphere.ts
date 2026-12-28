import type { HAState } from '../../shared/models';
import { available } from '../../shared/capabilities';
import type { SceneIcon, SceneTarget } from './scenes';
import { captureTarget } from './scenes';

type States = Record<string, HAState>;
/** The light of each kind of scene: the glow of its sign, and the colour the sphere takes when it runs. */
const GLOW: Partial<Record<SceneIcon, readonly [rgb: string, hue: number]>> = {
  moon: ['140,160,255', 232], bed: ['140,160,255', 232], tv: ['255,122,66', 18], music: ['196,140,255', 268], party: ['255,120,205', 318], sun: ['255,214,140', 42], coffee: ['255,206,130', 38],
  bulb: ['255,184,108', 32], kitchen: ['255,184,108', 32], sofa: ['255,184,108', 32], heart: ['255,132,150', 348], flame: ['255,128,72', 16], snow: ['130,214,255', 196], leaf: ['130,226,160', 140], shield: ['120,226,196', 162], star: ['255,220,120', 46],
};
export const sceneGlow = (icon: SceneIcon) => { const [rgb, hue] = GLOW[icon] ?? ['150,208,255', 205]; return { rgb, hue }; };

// ——— The scene that suits the moment ———
export interface SceneChoice { id: string; name: string; icon: SceneIcon; ran?: number }
export type Moment = 'away' | 'night' | 'morning' | 'meal' | 'film' | 'evening';
export interface Present { hour: number; away: boolean; lit: boolean; film: boolean; dark: boolean; now: number }
const MATCHES: Record<Moment, { icons: readonly SceneIcon[]; name: RegExp }> = {
  away: { icons: ['power', 'door'], name: /éteindre|départ|absen|\b(off|away|leave|leaving)\b|\baus\b|abwesen|spegni|uscita|assen|выкл|ухо/iu },
  night: { icons: ['moon', 'bed'], name: /nuit|couch|dormir|night|sleep|\bbed|nacht|schlaf|notte|dormi|ноч|сон/iu },
  morning: { icons: ['sun', 'coffee'], name: /matin|réveil|morning|wake|morgen|aufwach|mattin|sveglia|утр/iu },
  meal: { icons: ['kitchen'], name: /dîner|repas|déjeuner|dinner|lunch|meal|essen|cena|pranzo|ужин|обед/iu },
  film: { icons: ['tv'], name: /ciné|film|movie|kino|кино/iu },
  evening: { icons: ['heart', 'sofa'], name: /soir|détente|cocoon|evening|relax|abend|sera\b|serata|вечер/iu },
};
/** The moments a scene may suit now, the most telling first. */
export function moments({ hour, away, lit, film, dark }: Present): Moment[] {
  const all: [Moment, boolean][] = [['away', away && lit], ['film', film && (dark || hour >= 18)], ['meal', !away && (hour >= 11.5 && hour < 13.5 || hour >= 18.5 && hour < 20.5)],
    ['night', !away && (hour >= 21 || hour < 4)], ['morning', !away && hour >= 5 && hour < 10], ['evening', !away && hour >= 16 && hour < 21 && dark]];
  return all.filter(([, fits]) => fits).map(([moment]) => moment);
}
/** The scene to put in the middle, never one that has just run; undefined when none stands out. */
export function suitedScene(scenes: readonly SceneChoice[], present: Present): { id: string; moment: Moment } | undefined {
  const fresh = scenes.filter(s => s.ran === undefined || present.now - s.ran > 30 * 60_000);
  for (const moment of moments(present)) {
    const { icons, name } = MATCHES[moment], found = fresh.find(s => name.test(s.name)) ?? fresh.find(s => icons.includes(s.icon));
    if (found) return { id: found.id, moment };
  }
  return undefined;
}
/** The scene that suits takes the middle of the arc; the others keep their order on both sides. */
export function centred<T extends { id: string }>(items: readonly T[], id?: string): T[] {
  const chosen = items.find(i => i.id === id); if (!chosen) return [...items];
  const rest = items.filter(i => i !== chosen); rest.splice(Math.floor(rest.length / 2), 0, chosen); return rest;
}

// ——— What a scene would do, and what it did ———
const rgbOfHs = (h: number, s: number) => [5, 3, 1].map(n => { const k = (n + h / 60) % 6; return Math.round(255 * (1 - s / 100 * Math.max(0, Math.min(k, 4 - k, 1)))); });
/** The house as the scene would leave it. Nothing is asked of any device. */
export function foreseen(states: States, targets: readonly SceneTarget[]): States {
  const next: States = {};
  for (const target of targets) {
    const old = states[target.entity_id]; if (!available(old)) continue;
    const attributes: Record<string, unknown> = { ...old!.attributes, ...target.attributes }, hs = target.attributes.hs_color;
    if (target.entity_id.startsWith('light.')) {
      const coloured = ['rgb_color', 'hs_color', 'xy_color', 'rgbw_color', 'rgbww_color'].some(key => key in target.attributes), white = 'color_temp_kelvin' in target.attributes;
      if (coloured || white) {
        if (white) delete attributes.rgb_color; else delete attributes.color_temp_kelvin;
        if (Array.isArray(hs) && !('rgb_color' in target.attributes)) attributes.rgb_color = rgbOfHs(Number(hs[0]), Number(hs[1]));
        attributes.color_mode = white ? 'color_temp' : 'rgb';
      }
    }
    next[target.entity_id] = { ...old!, state: target.state, attributes } as HAState;
  }
  return next;
}
export interface Changes { off: number; on: number; closed: number; opened: number; dimmed: number; other: number }
/** What moved between two moments, among these devices. */
export function changes(before: States, now: States, ids: readonly string[]): Changes {
  const out: Changes = { off: 0, on: 0, closed: 0, opened: 0, dimmed: 0, other: 0 };
  for (const id of new Set(ids)) {
    const a = before[id], b = now[id]; if (!available(a) || !available(b)) continue;
    const domain = id.split('.')[0];
    if (domain === 'light') {
      if (a!.state !== b!.state) out[b!.state === 'on' ? 'on' : 'off']++;
      else if (b!.state === 'on' && (a!.attributes.brightness !== b!.attributes.brightness || JSON.stringify(a!.attributes.rgb_color) !== JSON.stringify(b!.attributes.rgb_color))) out.dimmed++;
    } else if (domain === 'cover') {
      const from = Number(a!.attributes.current_position ?? (a!.state === 'closed' ? 0 : 100)), to = Number(b!.attributes.current_position ?? (b!.state === 'closed' ? 0 : 100));
      if (to < from || b!.state === 'closing') out.closed++; else if (to > from || b!.state === 'opening') out.opened++;
    } else if (a!.state !== b!.state) out.other++;
  }
  return out;
}
/** What puts these devices back as they were: the data of `scene.apply`. */
export function asBefore(before: States, ids: readonly string[]) {
  const entities: Record<string, Record<string, unknown>> = {};
  for (const id of new Set(ids)) {
    const state = before[id]; if (!available(state) || !/^(light|cover|climate|media_player|fan|switch|input_boolean|humidifier|select|input_select|number|input_number)\./.test(id)) continue;
    const target = captureTarget(state!);
    // A lamp that was off takes no brightness; a cover on its way is put back where it was, not where it went.
    entities[id] = { state: target.state, ...(id.startsWith('light.') && target.state !== 'on' ? {} : target.attributes) };
  }
  return entities;
}

// ——— Turning around the sphere ———
export interface Lamp { id: string; pct: number }
export const lampsOn = (states: States, ids: readonly string[]): Lamp[] => {
  const known = new Set(ids);
  return [...known].filter(id => id.startsWith('light.') && states[id]?.state === 'on').filter(id => {
    // A group follows its lamps; one that does not dim would only go out.
    const { entity_id: members, supported_color_modes: modes } = states[id]!.attributes;
    return !(Array.isArray(members) && members.some(m => known.has(String(m)))) && !(Array.isArray(modes) && modes.length && modes.every(m => m === 'onoff'));
  }).map(id => { const level = Number(states[id]!.attributes.brightness); return { id, pct: Number.isFinite(level) && level > 0 ? Math.max(1, Math.round(level / 2.55)) : 100 }; });
};
export const levelOf = (lamps: readonly Lamp[]) => lamps.length ? Math.round(lamps.reduce((sum, l) => sum + l.pct, 0) / lamps.length) : 0;
/** Every lamp follows in its own proportion, so that the balance of the room holds; none goes out. */
export function dimmed(lamps: readonly Lamp[], level: number): Lamp[] {
  const from = levelOf(lamps) || 1, full = level >= 100;
  return lamps.map(({ id, pct }) => ({ id, pct: full ? 100 : level <= from ? Math.max(1, Math.round(pct * level / from)) : Math.min(100, Math.round(pct + (100 - pct) * (level - from) / Math.max(1, 100 - from))) }));
}
/** The full travel, from 1 to 100 %, takes three quarters of a turn. */
export const DIAL_ARC = 270;
export const wound = (level: number, degrees: number) => Math.max(1, Math.min(100, level + degrees / DIAL_ARC * 100));

export interface SphereActs { tap(): void; hold(): void; press(on: boolean): void; dialStart(): boolean; dial(degrees: number): void; dialEnd(): void; slideStart(): boolean; slide(x: number, y: number): void; slideEnd(done: boolean): void }
export const HOLD_MS = 480;
/**
 * One finger on the sphere: a touch, a long press, or a slide out of it, towards what it reaches. The ring of the lights, once
 * drawn around the sphere, is turned by the finger laid on it.
 */
export class SphereGesture {
  private from?: { pointer: number; x: number; y: number; cx: number; cy: number; angle?: number; dial: boolean; slide: boolean };
  private timer = 0;
  private used = false;
  constructor(private readonly acts: SphereActs, private readonly wait = HOLD_MS) {}
  private rest() { clearTimeout(this.timer); this.timer = 0; this.acts.press(false); }
  down = (e: PointerEvent, turning = false) => {
    this.used = false; if (e.button || !e.isPrimary) return;
    const el = e.currentTarget as Element, box = el.getBoundingClientRect();
    this.from = { pointer: e.pointerId, x: e.clientX, y: e.clientY, cx: box.x + box.width / 2, cy: box.y + box.height / 2, dial: false, slide: false };
    // A mouse that leaves the sphere is still followed.
    if (e.pointerType === 'mouse') try { el.setPointerCapture(e.pointerId); } catch { /* Already released. */ }
    if (turning) { this.begin(e); return; }
    this.acts.press(true);
    // On a slow screen the finger may have moved already without having been heard: the next picture tells before the voice opens.
    const from = this.from, long = () => { if (this.from !== from || from.dial || from.slide) return; this.rest(); this.from = undefined; this.used = true; this.acts.hold(); };
    this.timer = window.setTimeout(() => requestAnimationFrame(() => { this.timer = window.setTimeout(long); }), this.wait);
  };
  private begin(e: PointerEvent) {
    const from = this.from!; this.used = true;
    if (!this.acts.dialStart()) { this.from = undefined; return; }
    from.dial = true; try { (e.currentTarget as Element).setPointerCapture(e.pointerId); } catch { /* The finger is already gone. */ }
    this.turn(e);
  }
  private turn(e: PointerEvent) {
    const from = this.from!, x = e.clientX - from.cx, y = e.clientY - from.cy;
    // Near the middle an angle means nothing: the turn starts once the finger is out.
    if (Math.hypot(x, y) < 26) { from.angle = undefined; return; }
    const angle = Math.atan2(y, x) * 180 / Math.PI;
    if (from.angle !== undefined) { const by = ((angle - from.angle) % 360 + 540) % 360 - 180; if (by) this.acts.dial(by); }
    from.angle = angle;
  }
  move = (e: PointerEvent) => {
    const from = this.from; if (!from || from.pointer !== e.pointerId) return;
    if (from.dial) { e.stopPropagation(); this.turn(e); return; }
    if (from.slide) { e.stopPropagation(); this.acts.slide(e.clientX, e.clientY); return; }
    const dx = e.clientX - from.x, dy = e.clientY - from.y; if (Math.hypot(dx, dy) < 10) return;
    this.rest();
    // Almost level, the slide belongs to the ring of buttons when it turns: every word stands higher than that.
    if (Math.abs(dx) >= 2.6 * Math.abs(dy) && (e.currentTarget as Element).closest('mp-nexus-arc[turns]')) { this.from = undefined; this.used = true; return; }
    this.used = true; if (!this.acts.slideStart()) { this.from = undefined; return; }
    e.stopPropagation(); from.slide = true; try { (e.currentTarget as Element).setPointerCapture(e.pointerId); } catch { /* The finger is already gone. */ }
    this.acts.slide(e.clientX, e.clientY);
  };
  up = (e: PointerEvent) => {
    const from = this.from; if (from && from.pointer !== e.pointerId) return;
    this.rest(); this.from = undefined; if (from?.dial) this.acts.dialEnd(); if (from?.slide) this.acts.slideEnd(e.type === 'pointerup');
  };
  /** The keyboard comes here too, without any pointer. */
  click = (e: Event) => { if (this.used && (e as MouseEvent).detail !== 0) { this.used = false; return; } this.used = false; this.acts.tap(); };
  drop() { this.rest(); this.from = undefined; }
}
