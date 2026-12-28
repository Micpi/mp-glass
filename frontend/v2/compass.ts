import { LitElement, css, html, nothing, svg } from 'lit';
import type { HAState } from '../../shared/models';
import { available } from '../../shared/capabilities';
import { canMedia, mediaPlaying } from '../../shared/spatial-state';
import { mpIcon, type MPIconName } from '../icons';
import { tr, locale } from '../i18n';
import type { MessageKey } from '../locales';
import { defineElement } from '../registry';
import { roomIcon } from '../spatial/viewer';
import { asBefore } from './sphere';
import { broughtOrders, closes, dosed, heatModes, inside, NEUTRAL, whiteBy, whitened, whiteOf, whiteOrders } from './gestures';
import { coverOrders, devicesOf, doseOf, flipOrders, foretold, namesOf, pourOrders, REACH_KINDS, reachOf, type Dose, type Order, type Reach, type ReachKind, type Standing } from './reach';
import type { FanItem, MPNexusFan } from './fan';
import './fan';

/** What a slide did: told by the sphere, and taken back from there. */
export interface CompassDone { name: string; words?: string; hue: number; before: Record<string, HAState>; ids: string[] }
/** How the page and the sphere follow: the house comes closer while its rooms are pointed at, and the sphere fills up to a value. */
export interface CompassLook { kind: string; aim: boolean; alone: boolean; fill?: { level: number; hue: number } }
/** Music brought from a room to another, as the speakers allow it. */
export interface CompassMusic { from: string; to: string; move?: 'transfer' | 'handoff' | 'leave'; names: [string, string] }
interface Spot { reach: Reach; x: number; y: number }
export const KINDS: Record<ReachKind, { name: MessageKey; icon: MPIconName; rgb: string; hue: number }> = {
  light: { name: 'Lumières', icon: 'bulb', rgb: '255,207,135', hue: 36 }, cover: { name: 'Volets', icon: 'shutter', rgb: '127,214,234', hue: 191 },
  sound: { name: 'Musique', icon: 'music', rgb: '195,166,255', hue: 260 }, heat: { name: 'Climat', icon: 'thermo', rgb: '255,168,119', hue: 22 },
};
const number = (value: number) => new Intl.NumberFormat(locale(), { maximumFractionDigits: 1 }).format(value);
const measured = (kind: ReachKind, value: number) => kind === 'heat' ? `${number(value)}°` : tr('{n} %', { n: Math.round(value) });
/** How a place stands, in a word. */
export function placeState(kind: ReachKind, ids: readonly string[], states: Record<string, HAState>) {
  const d = doseOf(kind, ids, states), about = d.mixed ? '≈ ' : '';
  if (!ids.some(id => available(states[id]))) return tr('Indisponible');
  if (kind === 'light') return !d.on ? tr('Éteint') : d.known ? measured(kind, d.value) : tr('Allumé');
  if (kind === 'cover') return d.value < 3 ? tr('Fermé') : d.value > 97 ? tr('Ouvert') : about + measured(kind, d.value);
  if (kind === 'sound') return d.on ? d.known ? measured(kind, d.value) : tr('En lecture') : ids.some(id => states[id]?.state === 'paused') ? tr('En pause') : tr('À l’arrêt');
  return d.known ? about + measured(kind, d.value) : tr('À l’arrêt');
}
const SCENES = 'scenes', ICE = '159,210,255';
/** Resting on a place this long lets the finger measure; passing over another word this long takes it. */
const REST_MS = 330, PASS_MS = 260;
/** On the house: staying on a room opens it on its lamps or lets it be measured; staying on after it opened measures the whole room. */
const ROOM_MS = 480, LAMP_MS = 620, WHOLE_MS = 1700, TAKE_MS = 130;
/** How long what was asked stays shown while the house follows, and a line drawn after the finger left. */
const KEPT = 2500, FADE_MS = 900;
const MODES: Record<string, MessageKey> = { heat: 'Chauffer', heat_cool: 'Auto', auto: 'Auto', cool: 'Rafraîchir' };

/**
 * What the sphere reaches: a word, a place, then how much. In one slide, let go where it should stop; or touch after touch, the
 * sphere itself then being what is slid. The rooms are pointed at on the house: several taken together, encircled, opened on their
 * lamps, or carried one to another. The host sits at the centre of the sphere.
 */
export class MPNexusCompass extends LitElement {
  static properties = { states: { attribute: false }, standing: { attribute: false }, scenes: { attribute: false }, peeking: {}, label: { attribute: false }, send: { attribute: false }, wide: { type: Number }, high: { type: Number }, phone: { type: Boolean }, still: { type: Boolean }, muted: { type: Boolean }, solo: { type: Boolean }, unit: {}, hint: {}, anchors: { attribute: false }, pass: { attribute: false }, head: { type: Number }, kind: { state: true }, trail: { state: true }, over: { state: true }, dose: { state: true }, draft: { state: true }, sliding: { state: true }, picked: { state: true }, note: { state: true }, lesson: { state: true } };
  static styles = css`
    :host{position:absolute;left:0;top:0;width:0;height:0;color:#f7fbff;font-size:16px;font-variant-numeric:lining-nums;text-shadow:0 1px 9px rgba(0,8,18,.95),0 0 3px rgba(0,8,18,.85)}
    button{font:inherit;color:inherit;border:0;background:none;padding:0;cursor:pointer;text-shadow:inherit;-webkit-tap-highlight-color:transparent}button:disabled{opacity:.4;cursor:default}:focus-visible{outline:2px solid var(--accent,#70b9ff);outline-offset:2px;border-radius:10px}
    mp-nexus-fan{transition:opacity .22s}mp-nexus-fan.back{pointer-events:none}mp-nexus-fan.gone{opacity:0;pointer-events:none}
    .where{position:absolute;left:0;transform:translate(-50%,-50%);width:min(420px,calc(100vw - 32px));margin:0;text-align:center;font-size:15px;color:#c9dbeb;pointer-events:none;animation:come .35s ease-out}.where b{display:block;color:#fff;font-weight:600}
    .panel{position:absolute;left:0;transform:translateX(-50%);width:var(--room);animation:come .3s ease-out}
    .panel::before{content:"";position:absolute;z-index:-1;inset:-34px -60px -30px;background:radial-gradient(closest-side,rgba(3,12,22,.66),rgba(3,12,22,.42) 60%,transparent);pointer-events:none}
    @keyframes come{from{opacity:0;translate:0 8px}}
    .fill{min-height:44px;color:#dbe8f5;text-align:center}.said{min-height:44px;padding-bottom:4px;text-align:center;font-size:15px;color:#c9dbeb}.said b{display:block;font-size:17px;font-weight:600;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .tools{display:flex;justify-content:center;gap:4px}.tools button{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-width:44px;min-height:44px;padding:0 9px;font-size:15px;color:#c9dbec;white-space:nowrap}.tools svg{color:rgb(var(--c))}
    @media(hover:hover){.tools button:hover:not(:disabled){color:#fff}}
    .beside{position:absolute;transform:translateY(-50%);display:flex;align-items:center;gap:18px;pointer-events:none;white-space:nowrap;animation:come .2s ease-out}.beside.left{flex-direction:row-reverse;text-align:right}
    .beside::before{content:"";position:absolute;z-index:-1;inset:-50px -60px;background:radial-gradient(closest-side,rgba(3,12,22,.75),rgba(3,12,22,.4) 60%,transparent)}
    .beside b{display:block;font-size:44px;font-weight:300;line-height:1.1;letter-spacing:-.02em;font-variant-numeric:tabular-nums lining-nums}.beside small{display:block;font-size:15px;color:#c9dbec;max-width:150px;overflow:hidden;text-overflow:ellipsis}
    @media(max-width:360px){.tools{gap:0}.tools button{padding:0 6px;font-size:14px;gap:5px}}
    .spot{position:absolute;transform:translate(-50%,-50%);display:grid;place-items:center;width:44px;height:44px;touch-action:none}.spot::before{content:"";width:9px;height:9px;border-radius:50%;background:#fff;box-shadow:0 0 0 4px rgba(var(--c),.3),0 0 14px 4px rgba(var(--c),.8);transition:scale .2s}.spot.on::before{scale:1.7}.spot.all::before{scale:1.2}
    .spot span{position:absolute;bottom:34px;left:50%;transform:translateX(-50%);white-space:nowrap;font-size:15px;font-weight:600;text-align:center;pointer-events:none}.spot.on span{font-size:19px;bottom:38px}.spot small{display:block;font-size:13px;font-weight:400;color:#c9dbeb}.spot span::before{content:"";position:absolute;z-index:-1;inset:-12px -26px;background:radial-gradient(closest-side,rgba(3,12,22,.8),rgba(3,12,22,.45) 60%,transparent)}
    .spot.under span{bottom:auto!important;top:34px}.spot.free{pointer-events:none}.spot.goal::before{scale:2;box-shadow:0 0 0 7px rgba(var(--c),.22),0 0 26px 9px rgba(var(--c),.9)}.spot.from::before{box-shadow:0 0 0 7px rgba(var(--c),.3),0 0 20px 6px rgba(var(--c),.9)}
    .draw{position:absolute;touch-action:none;cursor:crosshair}.ink{position:absolute;left:0;top:0;width:1px;height:1px;overflow:visible;pointer-events:none;fill:none;stroke:rgb(var(--c));stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round;filter:drop-shadow(0 0 6px rgb(var(--c)))}.ink .thin{stroke-width:1.2;opacity:.55}.ink .veil{fill:rgba(var(--c),.09);stroke:none}.ink.fade{animation:ink .9s ease-out forwards}@keyframes ink{to{opacity:0}}
    .bead{position:absolute;transform:translate(-50%,-50%);width:16px;height:16px;border-radius:50%;background:#fff;box-shadow:0 0 0 7px rgba(var(--c),.3),0 0 28px 10px rgba(var(--c),.85);pointer-events:none;z-index:3}
    .tale{position:absolute;left:0;transform:translate(-50%,-50%);width:max-content;max-width:calc(100vw - 32px);margin:0;text-align:center;font-size:15px;color:#c9dbeb;pointer-events:none}.tale b{display:block;font-size:17px;font-weight:600;color:#fff}button.tale{pointer-events:auto;min-width:44px;min-height:44px;color:#9fd2ff;font-weight:600}
    .within{position:absolute;left:0;top:0;transform:translate(-50%,-50%);font-size:23px;font-weight:600;letter-spacing:-.02em;pointer-events:none;z-index:9;white-space:nowrap;text-shadow:0 0 10px #03101d,0 0 5px #03101d,0 0 3px #03101d}
    .aside{display:grid;gap:7px;width:var(--side,210px);white-space:nowrap;text-align:left;margin-top:12px;font-size:14px;color:#a9bed0}.aside p{display:flex;justify-content:space-between;gap:10px;margin:0}.aside em{font-style:normal}.aside em.on{color:#fff;font-weight:600}.aside>i{position:relative;height:4px;border-radius:2px;background:linear-gradient(90deg,#ffa054,#fff6ec 66%,#c4dcff)}.aside u{position:absolute;left:0;top:-5px;width:14px;height:14px;margin-left:-7px;border-radius:50%;background:#fff;box-shadow:0 0 10px #fff}
    :host([still]) *{animation:none!important}@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
  `;
  states: Record<string, HAState> = {};
  standing: Standing = { floors: [] };
  /** The scenes, the one that suits the moment first in mind; undefined when they are not wanted. */
  scenes?: { items: FanItem[]; chosen: string; tag: string };
  /** The scene shown on the house. */
  peeking = '';
  /** The name of a device, without that of its room. */
  label: (id: string, room?: string) => string = id => id;
  send: (domain: string, service: string, data: Record<string, unknown>) => void = () => undefined;
  /** The page, in pixels. */
  wide = 1200;
  high = 800;
  phone = false;
  still = false;
  /** Players may only be looked at. */
  muted = false;
  unit = '°C';
  /** One word over the arc, while the gesture is still new. */
  hint = '';
  /** Where the rooms stand in the window, by floor and room; nothing while the house is being drawn. */
  anchors: () => Map<string, { x: number; y: number }> = () => new Map();
  /** How the music of a room can go on in another; undefined when it cannot. */
  pass: (from: string, to: string) => Omit<CompassMusic, 'names'> | undefined = () => undefined;
  /** Where the summary of the house ends, from the top of the page. */
  head = 0;
  /** What the gesture being shown is called. */
  lesson = '';
  /** Opened from a word of the bar: going back leaves, the other words are down there. */
  solo = false;
  private kind: ReachKind | typeof SCENES | '' = '';
  /** The places opened one after the other; the last one is on the arc. `key`: the place set by the bar. */
  private trail: { list: Reach[]; key: string }[] = [];
  private over = '';
  private sliding = false;
  private dose?: { reach: Reach; from: number; value: number; y: number; at: { x: number; y: number }; span: Dose };
  private draft?: { key: string; value: number };
  private held?: number;
  private note = '';
  private timer = 0;
  private crossed?: { id: string; x: number; y: number; since: number };
  private past: Record<string, HAState> = {};
  private touched = new Set<string>();
  private kept = 0;
  private last?: { x: number; y: number };
  /** Places taken together, by their keys. */
  private picked: string[] = [];
  /** What going sideways asks: a white from warm to cold, the song before or after, the way of heating. */
  private aside?: { x: number; from: number; at: number; used: boolean };
  /** The sphere itself is what is slid. */
  private direct = false;
  private rested = { x: 0, y: 0 };
  private dwell = 0;
  /** The places as they stand on the house, from the centre of the sphere. */
  private seen: Spot[] = [];
  private beat = 0;
  /** The line under the finger, and what it carries from a room to another. */
  private ink: [number, number][] = [];
  private faded = false;
  private fading = 0;
  private noted = 0;
  private carry?: { from: Reach; x: number; y: number; ox: number; oy: number; over: string; moved: boolean };
  private look = '';

  disconnectedCallback() { super.disconnectedCallback(); for (const t of [this.timer, this.kept, this.dwell, this.fading, this.noted]) clearTimeout(t); clearInterval(this.beat); this.beat = 0; }
  protected willUpdate(changed: Map<string, unknown>) {
    this.toggleAttribute('still', this.still);
    // With a single word there is nothing to choose from.
    if (!this.kind && !this.sliding && !changed.get('kind')) { const only = this.words; if (only.length === 1) this.enter(only[0]!.id as ReachKind); }
    // Its rooms came to their place after the word was chosen: nothing taken yet, they are pointed at from now on.
    const last = this.trail[0]; if (this.kind && this.kind !== SCENES && this.trail.length === 1 && !this.dose && !this.over && !this.picked.length && last!.key === last!.list[0]!.key && !last!.list.some(r => r.of === 'room')) { const list = this.onHouse(this.kind); if (list) this.trail = [{ list, key: list[0]!.key }]; }
    this.seen = this.stand();
  }
  protected updated(changed: Map<string, unknown>) {
    const reach = this.dose?.reach ?? this.reach, kind = this.kind, d = kind && kind !== SCENES && reach && (!this.sliding || this.dose) ? doseOf(kind, reach.ids, this.states) : undefined;
    const look: CompassLook = { kind: this.kind, aim: this.aiming && !this.dose, alone: this.aiming, ...(d?.known ? { fill: { level: (this.shown(reach!, d) - d.min) / (d.max - d.min || 1), hue: KINDS[kind as ReachKind].hue } } : {}) }, key = JSON.stringify(look);
    if (key !== this.look) { this.look = key; this.tell('compass-look', look); }
    // The house still moves to its place: the points follow it.
    const live = !!kind && kind !== SCENES && !this.standing.room;
    if (live && !this.beat) this.beat = window.setInterval(() => { const next = this.stand(); if (!this.seen.length && this.anchors().size > 1 || next.length !== this.seen.length || next.some((p, i) => Math.abs(p.x - this.seen[i]!.x) + Math.abs(p.y - this.seen[i]!.y) > .4)) this.requestUpdate(); }, 60);
    else if (!live && this.beat) { clearInterval(this.beat); this.beat = 0; }
    if (changed.has('kind') || changed.has('sliding')) this.tell('compass-scenes', this.kind === SCENES && !this.sliding); if (changed.has('kind') && this.sliding) void this.again();
  }
  /** What just came out may already stand under a finger that no longer moves. */
  private async again() { await this.updateComplete; await Promise.all([...this.renderRoot.querySelectorAll<MPNexusFan>('mp-nexus-fan')].map(f => f.updateComplete)); if (this.sliding && this.last && !this.dose) this.slide(this.last.x, this.last.y); }
  private tell(name: string, detail?: unknown) { this.dispatchEvent(new CustomEvent(name, { detail })); }

  // ——— On the house ———
  /** The top left corner of the page, from the centre of the sphere. */
  private get corner() { const me = this.getBoundingClientRect(), page = ((this.getRootNode() as ShadowRoot).host as HTMLElement | undefined)?.getBoundingClientRect(); return { x: (page?.left ?? 0) - me.left, y: (page?.top ?? 0) - me.top }; }
  /** The rooms are pointed at on the house itself. */
  private get aiming() { return this.seen.length > 1; }
  /** A room opened: its devices stand around it. */
  private get petals() { return !this.standing.room && this.trail.length === 2 && this.trail[1]!.list[0]!.of === 'room'; }
  private get bloom() { return this.high < 620 ? 68 : this.phone ? 86 : 104; }
  private stand(): Spot[] {
    if (!this.kind || this.kind === SCENES || this.standing.room || !this.trail.length || this.trail.length > 1 && !this.petals) return [];
    const at = this.anchors(), me = this.getBoundingClientRect(); if (!at.size) return [];
    if (!this.petals) return this.list.flatMap(reach => { const p = reach.of === 'room' ? at.get(reach.key) : undefined; return p ? [{ reach, x: p.x - me.left, y: p.y - me.top }] : []; });
    const [room, ...parts] = this.list, p = at.get(room!.key); if (!p) return [];
    const n = parts.length, turn = Math.min(62, 200 / Math.max(1, n - 1)), wide = this.bloom + 50, c = this.corner, head = this.wide < this.high ? this.head : 0;
    const x = Math.max(c.x + wide, Math.min(c.x + this.wide - wide, p.x - me.left)), y = Math.max(c.y + head + this.bloom + 82, p.y - me.top);
    return [{ reach: room!, x, y }, ...parts.map((reach, i) => { const a = (-90 + (i - (n - 1) / 2) * turn) * Math.PI / 180; return { reach, x: x + Math.cos(a) * this.bloom, y: y + Math.sin(a) * this.bloom }; })];
  }
  private shown(reach: Reach, d: Dose) { return this.dose?.reach.key === reach.key ? this.dose.value : this.draft?.key === reach.key ? this.draft.value : d.value; }
  private isWhole(key: string) { return key === 'house' || key === 'here' || this.list[0]?.key === key; }
  private together(keys: readonly string[]): Reach | undefined {
    const all = keys.flatMap(k => this.list.find(r => r.key === k) ?? []); if (all.length < 2) return all[0];
    return { key: 'many', of: 'room', name: all.length === 2 ? all.map(r => r.name).join(' + ') : all.every(r => r.of === 'room') ? tr('{n} pièce|{n} pièces', { n: all.length }) : tr('{n} appareil|{n} appareils', { n: all.length }), ids: [...new Set(all.flatMap(r => r.ids))] };
  }

  // ——— Words and places ———
  private get size() {
    const { wide, high, phone } = this, low = high < 620, flat = low && wide > high;
    const seat = phone && !flat ? Math.min(74, (wide - 20) / 5) : flat ? 104 : 136, side = !phone && wide > 1180 ? 3 : 2;
    return flat ? { rx: 250, ry: 104, rise: 232, seat, side, low, small: true } : phone ? { rx: Math.min(148, wide / 2 - 36), ry: low ? 148 : 138, rise: low ? 248 : 254, seat, side, low, small: true } : { rx: 262, ry: 152, rise: 292, seat, side, low, small: false };
  }
  private get rooms() { return this.standing.floors.flatMap(f => f.rooms); }
  private state(kind: ReachKind, ids: string[]) { return placeState(kind, ids, this.states); }
  /** Where one stands, and only what is there: a word without any device in the house is not shown. */
  private get words(): FanItem[] {
    // A very small phone keeps the words alone.
    const brief = this.high < 620 && this.wide < this.high, everywhere = this.rooms, all = REACH_KINDS.filter(kind => !(kind === 'sound' && this.muted) && devicesOf(kind, everywhere, this.states).length).map((kind): FanItem => {
      const place = this.places(kind)[0]!, lit = kind === 'light' ? doseOf(kind, place.ids, this.states).on : 0;
      return { id: kind, name: tr(KINDS[kind].name), icon: KINDS[kind].icon, rgb: KINDS[kind].rgb, note: brief ? undefined : lit ? tr('{n} allumée|{n} allumées', { n: lit }) : this.state(kind, place.ids) };
    });
    if (this.scenes) { const hot = this.scenes.items.find(i => i.id === this.scenes!.chosen); all.splice(Math.min(2, Math.ceil(all.length / 2)), 0, { id: SCENES, name: tr('Scènes'), icon: 'sparkle', rgb: ICE, note: brief ? undefined : hot?.name }); }
    return all;
  }
  private places(kind: ReachKind) { return reachOf(kind, this.standing, this.states, { house: tr('Toute la maison'), floor: tr('Tout l’étage'), room: tr('Toute la pièce'), label: this.label }); }
  private get list() { return this.trail.at(-1)?.list ?? []; }
  private get reach(): Reach | undefined { if (this.picked.length > 1) return this.together(this.picked); const last = this.trail.at(-1); return last?.list.find(r => r.key === last.key) ?? last?.list[0]; }
  /** The widest place stands in the middle, straight above the sphere. */
  private get seats(): FanItem[] {
    const kind = this.kind as ReachKind, list = this.list, rest = list.slice(1); if (list[0]) rest.splice(Math.floor(rest.length / 2), 0, list[0]);
    const icon = (r: Reach): MPIconName => r.of === 'house' ? 'home' : r.of === 'floor' ? 'layers' : r.of === 'room' ? r.key === 'here' ? 'rooms' : roomIcon(r.name) : KINDS[kind].icon;
    return rest.map(r => { const off = kind === 'light' && !doseOf(kind, r.ids, this.states).on; return { id: r.key, name: r.name, icon: icon(r), rgb: off ? ICE : KINDS[kind].rgb, note: this.state(kind, r.ids), deep: !!r.into }; });
  }
  private enter(kind: ReachKind | typeof SCENES) { this.kind = kind; this.over = ''; this.draft = undefined; this.picked = []; const list = kind === SCENES ? [] : this.onHouse(kind) ?? this.places(kind); this.trail = list.length ? [{ list, key: list[0]!.key }] : []; }
  /** On the house every room stands in its place, whatever its floor; undefined while there is nothing to point at. */
  private onHouse(kind: ReachKind): Reach[] | undefined {
    const { floors, floor, room } = this.standing; if (room || this.anchors().size < 2) return undefined;
    const all = this.places(kind), whole = all[0], house = all.find(r => r.key === 'house'); if (!whole) return undefined;
    const rooms = floors.filter(f => !floor || f.id === floor).flatMap(f => f.rooms.map((r): Reach => { const ids = devicesOf(kind, [r], this.states); return { key: `${f.id}/${r.id}`, of: 'room', name: r.name, ids, ...(ids.length > 1 ? { into: ids.map((id): Reach => ({ key: id, of: 'device', name: this.label(id, r.name), ids: [id] })) } : {}) }; })).filter(r => r.ids.length);
    return rooms.length > 1 ? [whole, ...rooms, ...(house && house !== whole ? [house] : [])] : undefined;
  }
  /** One step back; false when there is none left. */
  back() {
    this.draft = undefined; this.picked = [];
    if (this.trail.length > 1) { this.trail = this.trail.slice(0, -1); return true; }
    if (!this.kind || this.solo || this.words.length < 2) return false;
    this.kind = ''; this.trail = []; return true;
  }
  private pick = (e: CustomEvent<string>) => { e.stopPropagation(); this.choose(e.detail, !!(e.currentTarget as MPNexusFan).renderRoot.querySelector(':focus-visible')); };
  private choose(id: string, keyed = false) {
    if (!this.kind) { this.enter(id as ReachKind); this.past = {}; this.touched.clear(); if (keyed) void this.focusOn(); return; }
    const last = this.trail.at(-1), place = last?.list.find(r => r.key === id); if (!last || !place) return;
    this.draft = undefined;
    // Places touched one after the other are set together; the whole alone, and touched again a single one opens.
    if (this.trail.length === 1 && this.isWhole(id)) { this.picked = []; this.trail = [{ ...last, key: id }]; this.glow(place); return; }
    if (this.trail.length === 1) {
      const now = this.picked.length ? this.picked : this.isWhole(last.key) ? [] : [last.key];
      if (now.length !== 1 || now[0] !== id) { const next = now.includes(id) ? now.filter(k => k !== id) : [...now, id]; this.picked = next.length > 1 ? next : []; this.trail = [{ ...last, key: next.at(-1) ?? last.list[0]!.key }]; this.glow(this.reach!); return; }
      this.picked = [];
    }
    if (this.petals && last.key === id && id === last.list[0]!.key) { this.back(); return; }
    // Touched again, a place opens on what it holds.
    if (last.key === id && place.into) this.trail = [...this.trail, { list: [{ ...place, into: undefined }, ...place.into], key: place.key }];
    else this.trail = [...this.trail.slice(0, -1), { ...last, key: id }];
    this.glow(place);
  }
  /** From the keyboard, the hand goes on to the bar. */
  private async focusOn() { await this.updateComplete; this.renderRoot.querySelector<HTMLElement>('[role=slider],.tools button')?.focus({ preventScroll: true }); }
  private quiet = (e: Event) => { e.stopPropagation(); if (e.type === 'fan-void') this.tell('compass-close'); };
  /** The rooms of a place light up on the house as it is chosen. */
  private glow(place: Reach) { if (this.kind && this.kind !== SCENES && !(this.standing.room && place.of === 'house')) this.tell('compass-glow', { ids: place.ids, rgb: KINDS[this.kind].rgb }); }

  // ——— What is asked ———
  private foresee(orders?: readonly Order[]) { this.tell('compass-foresee', orders?.length ? foretold(orders) : undefined); }
  ask(orders: readonly Order[]) {
    for (const id of namesOf(orders)) { this.touched.add(id); if (this.states[id]) this.past[id] ??= this.states[id]!; }
    for (const { domain, service, data } of orders) this.send(domain, service, data);
  }
  private pour(reach: Reach, value: number) {
    this.ask(pourOrders(this.kind as ReachKind, reach.ids, value, this.states)); this.keep(reach, value);
  }
  private keep(reach: Reach, value: number) {
    this.draft = { key: reach.key, value }; clearTimeout(this.kept); this.kept = window.setTimeout(() => { this.draft = undefined; }, KEPT);
  }
  private undo = () => { this.send('scene', 'apply', { entities: asBefore(this.past, [...this.touched]) }); this.past = {}; this.touched.clear(); this.draft = undefined; this.requestUpdate(); };
  private report(reach: Reach, words?: string) { const kind = this.kind as ReachKind; this.tell('compass-done', { name: reach.name, words, hue: KINDS[kind].hue, before: this.past, ids: [...this.touched] } satisfies CompassDone); }
  private say(text: string) { this.note = text; clearTimeout(this.noted); this.noted = window.setTimeout(() => { this.note = ''; }, 3200); }

  // ——— Opened from elsewhere on the page ———
  /** Opens on a kind with these rooms already chosen, by their keys. */
  async openOn(kind: ReachKind, keys: readonly string[]) {
    this.enter(kind); await this.updateComplete; let list = this.list;
    if (!keys.every(k => list.some(r => r.key === k))) { const whole = this.places(kind)[0]; list = [...whole ? [whole] : [], ...this.standing.floors.flatMap(f => f.rooms.filter(r => keys.includes(`${f.id}/${r.id}`)).map((r): Reach => ({ key: `${f.id}/${r.id}`, of: 'room', name: r.name, ids: devicesOf(kind, [r], this.states) })))]; }
    if (!list.length) return; this.picked = keys.length > 1 ? [...keys] : []; this.trail = [{ list, key: keys.at(-1) ?? list[0]!.key }]; this.past = {}; this.touched.clear();
    await this.updateComplete; if (this.reach) this.glow(this.reach);
  }
  /** A finger already on the page sets a room at once: it goes on from there as after a slide out of the sphere. */
  take(kind: ReachKind, room: { key: string; name: string; ids: string[] }, clientX: number, clientY: number) {
    const box = this.getBoundingClientRect(); this.sliding = true; this.direct = false; this.picked = []; this.past = {}; this.touched.clear(); this.kind = kind; this.over = ''; this.aside = this.draft = this.crossed = undefined;
    this.trail = [{ list: [{ ...room, of: 'room' }], key: room.key }]; this.last = { x: clientX, y: clientY }; this.measure({ id: room.key, x: clientX - box.left, y: clientY - box.top }, clientY - box.top);
  }
  get measuring() { return !!this.dose; }
  /** What the menu is at, for the gesture that shows itself; the places in the window. */
  get stance() {
    const box = this.getBoundingClientRect(), key = this.trail.at(-1)?.key, whole = this.list[0]?.key;
    return { kind: this.kind, picked: this.picked.length, chosen: this.picked.length > 0 || key !== whole, opens: !this.picked.length && !!this.reach?.into, aiming: this.aiming, petals: this.petals, dosing: !!this.dose, carrying: !!this.carry?.moved, spots: this.seen.map(s => ({ chosen: s.reach.key === key, at: [s.x + box.left, s.y + box.top] as [number, number] })) };
  }
  /** The first word on the arc that sets something. */
  get wordSign() { const words = this.renderRoot.querySelector<MPNexusFan>('mp-nexus-fan.words')?.renderRoot; return words && ([...words.querySelectorAll<HTMLElement>('button[data-id]')].find(b => b.dataset.id !== SCENES)?.querySelector('.sign') ?? null); }
  /** Two rooms one of which can be brought to the other, in the window. */
  get exampleCarry(): [[number, number], [number, number]] | undefined {
    const box = this.getBoundingClientRect(); let best: [[number, number], [number, number]] | undefined, near = Infinity;
    for (const a of this.seen) if (this.kind !== 'light' || a.reach.ids.some(id => this.states[id]?.state === 'on')) for (const b of this.seen) { const off = Math.abs(Math.hypot(a.x - b.x, a.y - b.y) - 200); if (a !== b && off < near && this.takes(a.reach, b.reach)) { near = off; best = [[a.x + box.left, a.y + box.top], [b.x + box.left, b.y + box.top]]; } }
    return best;
  }

  // ——— One slide ———
  /** The finger left the sphere: what is under it is taken as it goes. Once a place is chosen, the sphere is what is set. */
  slideFrom() {
    this.aside = undefined; this.direct = false; const kind = this.kind, reach = this.reach, span = !this.sliding && kind && kind !== SCENES && reach ? doseOf(kind, reach.ids, this.states) : undefined;
    if (span?.known) { this.sliding = this.direct = true; this.past = {}; this.touched.clear(); this.over = ''; this.dose = { reach: reach!, from: span.value, value: span.value, y: 0, at: { x: 0, y: 0 }, span }; return; }
    this.sliding = true; this.picked = []; this.kind = this.over = ''; this.trail = []; this.dose = this.draft = this.crossed = undefined; this.past = {}; this.touched.clear();
  }
  slide(clientX: number, clientY: number) {
    this.last = { x: clientX, y: clientY };
    const box = this.getBoundingClientRect(), x = clientX - box.left, y = clientY - box.top, kindly = this.kind as ReachKind;
    if (!this.direct && Math.hypot(x, y) < (this.phone ? 40 : 54)) { this.stopRest(); if (this.dose) this.foresee(); this.picked = []; this.dose = this.aside = this.crossed = undefined; this.kind = this.over = ''; this.trail = []; return; }
    if (this.dose) {
      const { span, from, y: start } = this.dose, top = this.corner.y, step = kindly === 'heat' ? span.step : kindly === 'cover' ? 5 : 1, raw = dosed(from, span.min, span.max, y - start, { up: start - top - 12, down: top + this.high - start - 16 });
      const value = raw === from ? from : Number(Math.max(span.min, Math.min(span.max, Math.round(raw / step) * step)).toFixed(2));
      this.sideways(x); if (value !== this.dose.value) this.dose = { ...this.dose, value };
      this.foresee(this.wanted(this.dose)); return;
    }
    const fan = (name: string) => this.renderRoot.querySelector<MPNexusFan>(`mp-nexus-fan.${name}`), { seat } = this.size, aim = this.aiming, place = aim ? this.pointedAt(x, y) : this.kind ? fan('places')?.hit(x, y, Math.max(48, seat * .6)) : undefined;
    if (place) {
      this.crossed = undefined; const whole = this.isWhole(place.id), fresh = place.id !== this.over;
      if (fresh || Math.hypot(x - this.rested.x, y - this.rested.y) > 7) {
        this.rested = { x, y }; this.over = place.id; this.stopRest();
        if (this.kind !== SCENES) {
          // Staying a moment on a place adds it to those already taken.
          if (!whole && !this.picked.includes(place.id)) this.dwell = window.setTimeout(() => { if (this.sliding && this.over === place.id && !this.dose) this.picked = [...this.picked, place.id]; }, TAKE_MS);
          const reach = this.list.find(r => r.key === place.id); if (reach && fresh) this.glow(reach);
          this.timer = window.setTimeout(() => { if (!this.open(place) && this.last) this.measure(place, this.last.y - this.getBoundingClientRect().top); }, whole && this.picked.length ? 650 : this.petals ? LAMP_MS : aim ? ROOM_MS : REST_MS);
        }
      }
      // Going on above a place of the arc measures at once.
      if (!aim && y < place.y - 58 && !(whole && this.picked.length)) this.measure(place, y);
      return;
    }
    const word = fan('words')?.hit(x, y, this.kind ? 40 : 58); this.stopRest();
    if (!word) { this.crossed = undefined; this.over = ''; return; }
    if (!this.kind) this.enter(word.id as ReachKind);
    else if (word.id === this.kind) { this.crossed = undefined; this.over = ''; }
    // On the way to a place another word may be crossed: it is taken only when the finger stays there, still.
    else {
      if (this.crossed?.id !== word.id || Math.hypot(x - this.crossed.x, y - this.crossed.y) > 7) this.crossed = { id: word.id, x, y, since: performance.now() };
      const pass = this.crossed; this.timer = window.setTimeout(() => { if (this.crossed === pass && this.sliding) { this.crossed = undefined; this.enter(pass.id as ReachKind); } }, Math.max(0, PASS_MS - (performance.now() - pass.since)));
    }
  }
  /** What of the house is under the finger: the closest point, or everything where there is none. */
  private pointedAt(x: number, y: number): { id: string; x: number; y: number } | undefined {
    if (y > -(this.size.ry + (this.phone ? 52 : 60))) return undefined;
    const best = this.nearest(x, y, this.phone ? 44 : 70);
    if (!best && this.petals) { const c = this.seen[0]!; if (Math.hypot(c.x - x, c.y - y) > this.bloom + 64) { this.stopRest(); this.trail = this.trail.slice(0, 1); this.picked = []; this.over = ''; } return undefined; }
    return best ? { id: best.reach.key, x: best.x, y: best.y } : { id: this.list[0]!.key, x, y };
  }
  private nearest(x: number, y: number, within: number) { let best: Spot | undefined, near = within; for (const p of this.seen) { const far = Math.hypot(p.x - x, p.y - y); if (far < near) { near = far; best = p; } } return best; }
  /** A room one stays on opens on its devices before being set as a whole. */
  private open(at: { id: string; x: number; y: number }) {
    const room = this.list.find(r => r.key === at.id); if (!this.aiming || this.trail.length !== 1 || !room?.into || this.picked.some(k => k !== at.id)) return false;
    this.stopRest(); this.picked = []; this.trail = [...this.trail, { list: [{ ...room, into: undefined }, ...room.into], key: room.key }];
    this.timer = window.setTimeout(() => { if (this.last && this.petals && this.over === room.key) this.measure(at, this.last.y - this.getBoundingClientRect().top); }, WHOLE_MS); return true;
  }
  private stopRest() { clearTimeout(this.timer); clearTimeout(this.dwell); }
  private measure(at: { id: string; x: number; y: number }, y: number) {
    this.stopRest(); if (this.dose || !this.sliding || !this.kind || this.kind === SCENES) return;
    const whole = this.isWhole(at.id); if (whole) this.picked = [];
    const reach = !whole && this.picked.length ? this.together([...new Set([...this.picked, at.id])]) : this.list.find(r => r.key === at.id), span = reach && doseOf(this.kind, reach.ids, this.states); if (!reach || !span?.known) return;
    this.aside = undefined; this.dose = { reach, from: span.value, value: span.value, y, at, span };
  }
  /** What going sideways can change here: nothing where the devices cannot. */
  private ways(ids: readonly string[]): { modes?: string[]; at: number } | undefined {
    if (this.kind === 'light') { const lamp = ids.find(id => this.states[id]?.state === 'on' && whiteBy(this.states[id])) ?? ids.find(id => whiteBy(this.states[id])); return lamp ? { at: whiteOf(this.states[lamp]) } : undefined; }
    if (this.kind === 'heat') { const { modes, at } = heatModes(ids, this.states); return modes.length > 1 && at >= 0 ? { modes, at } : undefined; }
    return this.kind === 'sound' && ids.some(id => mediaPlaying(this.states[id]) && (canMedia(this.states[id], 'next_track') || canMedia(this.states[id], 'previous_track'))) ? { at: 0 } : undefined;
  }
  private sideways(x: number) {
    const ways = this.dose && this.ways(this.dose.reach.ids); if (!ways) return;
    if (!this.aside) { this.aside = { x, from: ways.at, at: ways.at, used: false }; return; }
    const a = this.aside, by = x - a.x; if (!a.used && Math.abs(by) < 22) return;
    const at = this.kind === 'light' ? Math.max(0, Math.min(1, a.from + by / 200)) : ways.modes ? Math.max(0, Math.min(ways.modes.length - 1, a.from + Math.round(by / 62))) : Math.abs(by) > 54 ? Math.sign(by) : 0;
    if (at !== a.at || !a.used) { this.aside = { ...a, at, used: true }; this.requestUpdate(); }
  }
  /** What letting go would ask: how much, and what going sideways adds. */
  private wanted(dose: { reach: Reach; from: number; value: number }): Order[] {
    const kind = this.kind as ReachKind, a = this.aside?.used ? this.aside : undefined, ids = dose.reach.ids, orders = dose.value !== dose.from || kind === 'light' && a ? pourOrders(kind, ids, dose.value, this.states) : [];
    if (!a) return orders;
    if (kind === 'light') return whitened(orders, a.at, this.states);
    if (kind === 'heat') { const { ids: on, modes } = heatModes(ids, this.states), mode = modes[a.at]; return mode && a.at !== a.from ? [{ domain: 'climate', service: 'set_hvac_mode', data: { entity_id: on.length === 1 ? on[0] : on, hvac_mode: mode } }, ...orders] : orders; }
    const on = ids.filter(id => mediaPlaying(this.states[id]) && canMedia(this.states[id], a.at > 0 ? 'next_track' : 'previous_track'));
    return a.at && on.length ? [...orders, { domain: 'media_player', service: a.at > 0 ? 'media_next_track' : 'media_previous_track', data: { entity_id: on.length === 1 ? on[0] : on } }] : orders;
  }
  /** Let go: on a place, its other state; after measuring, the value; on a word alone, its places stay open. */
  async slideEnd(done: boolean) {
    if (done && !this.dose) { await this.again(); await this.again(); }
    if (!this.sliding) return;
    this.stopRest(); this.last = undefined; const { dose, over, direct, kind } = this, asked = dose ? this.wanted(dose) : [], words = dose && asked.length ? this.toldAll(kind as ReachKind, dose) : ''; let picked = this.picked;
    if (over && picked.length && !this.isWhole(over) && !picked.includes(over)) picked = [...picked, over];
    this.sliding = this.direct = false; this.dose = this.aside = this.crossed = undefined; this.over = '';
    if (dose) this.foresee();
    if (direct) { if (done && asked.length) { this.ask(asked); this.keep(dose!.reach, dose!.value); } return; }
    if (!done || !kind) { this.kind = ''; this.picked = []; this.tell('compass-close'); return; }
    if (kind === SCENES) { if (over) this.dispatchEvent(new CustomEvent('fan-run', { detail: over, bubbles: true, composed: true })); return; }
    const reach = dose?.reach ?? (picked.length > 1 && !this.isWhole(over) ? this.together(picked) : this.list.find(r => r.key === over)); if (!reach) { this.picked = []; return; }
    if (asked.length) { this.ask(asked); this.report(reach, words); return; }
    const orders = dose ? [] : flipOrders(kind, reach.ids, this.states);
    if (orders.length) { const paused = orders[0]!.service === 'media_pause'; this.ask(orders); this.report(reach, kind === 'sound' ? tr(paused ? 'Musique en pause' : 'La musique reprend') : undefined); return; }
    this.picked = reach.key === 'many' ? picked : []; const last = this.trail.at(-1); if (last && reach.key !== 'many') this.trail = [...this.trail.slice(0, -1), { ...last, key: reach.key }];
  }
  /** The value reached, and what going sideways added. */
  private toldAll(kind: ReachKind, dose: { reach: Reach; from: number; value: number }) {
    const a = this.aside?.used ? this.aside : undefined, modes = kind === 'heat' ? heatModes(dose.reach.ids, this.states).modes : [];
    const side = !a || kind === 'light' && !dose.value ? '' : kind === 'light' ? tr(a.at < .2 ? 'Blanc chaud' : a.at > .7 ? 'Blanc froid' : 'Blanc neutre') : kind === 'heat' ? a.at !== a.from && modes[a.at] ? tr(MODES[modes[a.at]!]!) : '' : a.at ? tr(a.at > 0 ? 'Morceau suivant' : 'Morceau précédent') : '';
    return [dose.value !== dose.from || kind === 'light' ? this.told(kind, dose.value) : '', side].filter(Boolean).join(' · ');
  }
  private told(kind: ReachKind, value: number) {
    const v = measured(kind, value);
    return kind === 'light' ? value ? tr('Lumière à {v}', { v }) : tr('Lumière éteinte') : kind === 'cover' ? value < 1 ? tr('Volets fermés') : value > 99 ? tr('Volets ouverts') : tr('Volets à {v}', { v }) : kind === 'heat' ? tr('{v} demandés', { v }) : tr('Volume à {v}', { v });
  }

  // ——— Touch after touch ———
  /** What is chosen, over its commands; the sphere shows the value, and the arrows of the keyboard change it. */
  private said(kind: ReachKind, reach: Reach) {
    const d = doseOf(kind, reach.ids, this.states), at = this.shown(reach, d), name = tr(KINDS[kind].name);
    if (!d.known) return html`<p class="said" style="margin:0"><b>${reach.name}</b>${name} · ${this.state(kind, reach.ids)}</p>`;
    const key = (e: KeyboardEvent) => { const way = ['ArrowRight', 'ArrowUp'].includes(e.key) ? 1 : ['ArrowLeft', 'ArrowDown'].includes(e.key) ? -1 : 0; if (!way) return; e.preventDefault(); e.stopPropagation(); this.pour(reach, Number(Math.max(d.min, Math.min(d.max, at + way * d.step)).toFixed(2))); };
    return html`<div class="said" role="slider" tabindex="0" aria-label=${`${name} · ${reach.name}`} aria-valuemin=${d.min} aria-valuemax=${d.max} aria-valuenow=${at} aria-valuetext=${measured(kind, at)} @keydown=${key}><b>${reach.name}</b>${this.size.low && this.lesson || tr('{name} · glissez sur la sphère', { name })}</div>`;
  }
  private tools(kind: ReachKind, reach: Reach) {
    const ids = reach.ids.filter(id => available(this.states[id])), d = doseOf(kind, ids, this.states), tight = this.phone && this.wide < 700;
    const tool = (name: string, icon: MPIconName, orders: readonly Order[] | (() => void), bare = false) => html`<button aria-label=${name} title=${bare ? name : nothing} ?disabled=${Array.isArray(orders) && !orders.length} @click=${() => { if (typeof orders === 'function') orders(); else { this.draft = undefined; this.ask(orders); this.requestUpdate(); } }}>${mpIcon(icon, bare ? 22 : 18)}${bare ? nothing : html`<span>${name}</span>`}</button>`;
    const player = (service: string, feature: 'previous_track' | 'next_track') => { const on = ids.filter(id => mediaPlaying(this.states[id]) && canMedia(this.states[id], feature)); return on.length ? [{ domain: 'media_player', service, data: { entity_id: on.length === 1 ? on[0] : on } }] : []; };
    const heat = (by: number) => { const to = Math.max(d.min, Math.min(d.max, (this.draft?.key === reach.key ? this.draft.value : d.value) + by * d.step)); return d.known ? () => this.pour(reach, Number(to.toFixed(2))) : []; };
    const stop = coverOrders('stop_cover', ids, this.states);
    return html`<div class="tools" role="group" aria-label=${tr('Commandes')}>${this.solo || this.words.length > 1 || this.trail.length > 1 ? tool(tr('Retour'), 'back', () => { if (!this.back()) this.tell('compass-close'); }, true) : nothing}${this.aiming && !this.petals && this.size.low && (this.picked.length || this.trail[0]?.key !== this.list[0]?.key) ? tool(this.list[0]!.name, 'home', () => this.choose(this.list[0]!.key), true) : nothing}
      ${kind === 'light' ? html`${tool(d.on ? tr('Éteindre') : tr('Allumer'), 'power', flipOrders(kind, ids, this.states))}${ids.some(id => whiteBy(this.states[id])) ? this.whites(ids) : d.known ? html`${this.wide < 360 && this.touched.size ? nothing : tool(tr('Tamiser'), 'moon', () => this.pour(reach, 25))}${tight ? nothing : tool(tr('Plein feu'), 'sun', () => this.pour(reach, 100))}` : nothing}`
      : kind === 'cover' ? html`${tool(tr('Ouvrir'), 'up', coverOrders('open_cover', ids, this.states), tight)}${stop.length ? tool(tr('Arrêter'), 'stop', stop, tight) : nothing}${tool(tr('Fermer#cover'), 'down', coverOrders('close_cover', ids, this.states), tight)}`
      : kind === 'sound' ? html`${tool(tr('Précédent'), 'previous', player('media_previous_track', 'previous_track'), true)}${tool(tr(d.on ? 'Pause' : 'Lecture'), d.on ? 'pause' : 'play', flipOrders(kind, ids, this.states), true)}${tool(tr('Suivant'), 'next', player('media_next_track', 'next_track'), true)}`
      : html`${tool(tr('Moins chaud'), 'minus', heat(-1), tight)}${tool(tr('Plus chaud'), 'plus', heat(1), tight)}`}
      ${this.touched.size ? html`<button @click=${this.undo}>${tr('Annuler#undo')}</button>` : nothing}</div>`;
  }

  private whites(ids: readonly string[]) {
    const busy = this.wide < 360 && (this.picked.length > 1 || this.trail[0]?.key !== this.list[0]?.key || this.touched.size > 0 || !doseOf('light', ids, this.states).on);
    return ([['Chaud#white', 0], ['Neutre#white', NEUTRAL], ['Froid#white', 1]] as const).filter(([, at]) => at !== NEUTRAL || !busy).map(([name, at]) => { const orders = whiteOrders(ids, at, this.states); return html`<button ?disabled=${!orders.length} @click=${() => { this.ask(orders); this.requestUpdate(); }}>${tr(name)}</button>`; });
  }

  // ——— Around the rooms, and from one to another ———
  /** The page the finger draws on. The closest point answers a touch: on a phone they stand closer than a finger is wide. */
  private sheet() {
    const c = this.corner, top = c.y, bottom = -(this.size.low ? 156 : this.phone ? 210 : 226), tone = KINDS[this.kind as ReachKind].rgb, line = this.ink.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join('');
    const at = (e: PointerEvent): [number, number] => { const me = this.getBoundingClientRect(); return [Math.round(e.clientX - me.left), Math.round(e.clientY - me.top)]; }, ringed = () => this.seen.filter(p => inside(this.ink, p.x, p.y)).map(p => p.reach.key);
    const down = (e: PointerEvent) => {
      if (e.button || !e.isPrimary) return; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); clearTimeout(this.fading); this.faded = false; this.held = e.pointerId; this.ink = [at(e)];
      const near = this.nearest(...at(e), this.phone ? 20 : 24); this.carry = near ? { from: near.reach, ox: near.x, oy: near.y, x: near.x, y: near.y, over: '', moved: false } : undefined;
    };
    const move = (e: PointerEvent) => {
      if (this.held !== e.pointerId) return; const p = at(e), q = this.ink.at(-1)!; if (Math.hypot(p[0] - q[0], p[1] - q[1]) <= 4) return;
      this.ink = [...this.ink, p]; if (this.carry) this.bear(...p); else { const keys = ringed(); this.picked = keys.length > 1 ? keys : []; } this.requestUpdate();
    };
    const up = (e: PointerEvent) => {
      if (this.held !== e.pointerId) return; this.held = undefined; const carry = this.carry, given = e.type === 'pointerup'; this.carry = undefined; this.foresee(); this.requestUpdate();
      if (!given) { this.ink = []; this.picked = []; return; }
      // Back where it began, a line is one drawn around rooms, wherever it started.
      if (carry?.moved && !(closes(this.ink) && ringed().length)) { this.ink = []; this.lay(carry); return; }
      if (this.ink.length < 7) { const [x, y] = this.ink[0]!, near = this.nearest(x, y, 34); this.ink = []; if (near) this.choose(near.reach.key); else this.tell('compass-close'); return; }
      const keys = ringed(), last = this.trail[0]!; this.picked = keys.length > 1 ? keys : []; this.trail = [{ ...last, key: keys.at(-1) ?? last.list[0]!.key }]; if (this.reach) this.glow(this.reach);
      this.faded = true; this.fading = window.setTimeout(() => { this.ink = []; this.requestUpdate(); }, FADE_MS);
    };
    // The browser would turn the touch into a click, which would land on what just came out under the finger.
    return html`<div class="draw" style=${`left:${c.x}px;top:${top}px;width:${this.wide - 64}px;height:${Math.max(0, bottom - top)}px`} @touchend=${(e: Event) => e.preventDefault()} @pointerdown=${down} @pointermove=${move} @pointerup=${up} @pointercancel=${up}></div>${this.ink.length > 1 && !this.carry ? html`<svg class=${`ink ${this.faded ? 'fade' : ''}`} aria-hidden="true" style=${`--c:${tone}`}><path class="veil" d=${`${line}Z`}></path><path d=${line}></path></svg>` : nothing}`;
  }
  private player(reach: Reach) { return reach.ids.find(id => mediaPlaying(this.states[id])); }
  private brought(from: Reach, to: Reach): Order[] { return this.kind === 'sound' ? [] : broughtOrders(this.kind as Exclude<ReachKind, 'sound'>, from.ids, to.ids, this.states); }
  private music(from: Reach, to: Reach) { for (const a of from.ids) if (mediaPlaying(this.states[a])) for (const b of to.ids) { const way = this.pass(a, b); if (way) return way; } return undefined; }
  private takes(from: Reach, to: Reach) { return this.kind === 'sound' ? !!this.music(from, to) : this.brought(from, to).length > 0; }
  /** From one room to another: the music goes there, a light, an opening or a temperature is copied. */
  private bear(x: number, y: number) {
    const c = this.carry!; if (!c.moved && Math.hypot(x - c.ox, y - c.oy) < 14) return;
    const others = this.seen.filter(p => p.reach !== c.from && this.takes(c.from, p.reach));
    if (!c.moved && !others.length) { if (this.kind === 'sound' && this.player(c.from)) this.say(tr('Aucune autre pièce ne peut reprendre cette musique.')); this.carry = undefined; return; }
    let over = '', near = this.phone ? 38 : 62; for (const p of others) { const far = Math.hypot(p.x - x, p.y - y); if (far < near) { near = far; over = p.reach.key; } }
    const fresh = over !== c.over, to = fresh ? this.list.find(r => r.key === over) : undefined; this.carry = { ...c, x, y, over, moved: true };
    if (fresh) { this.foresee(to ? this.brought(c.from, to) : undefined); if (to) this.glow(to); }
  }
  private lay({ from, over }: { from: Reach; over: string }) {
    const to = this.list.find(r => r.key === over); if (!to) return;
    if (this.kind === 'sound') { const way = this.music(from, to); if (way) this.tell('compass-music', { ...way, names: [from.name, to.name] } satisfies CompassMusic); return; }
    const orders = this.brought(from, to); if (!orders.length) return;
    this.past = {}; this.touched.clear(); this.ask(orders); this.report(to, tr('Comme {room}', { room: from.name }));
  }
  /** The rooms on the house: a point each, and the names that find room, those chosen first. */
  private pointed() {
    const kind = this.kind as ReachKind, spots = this.seen, petals = this.petals, slide = this.sliding, one = slide ? this.over : this.trail.at(-1)?.key ?? '', whole = this.list[0]!, c = this.carry?.moved ? this.carry : undefined, tone = KINDS[kind].rgb, edge = this.corner.x;
    const hot = (key: string) => c ? key === c.over : key === one || this.picked.includes(key), kept: number[][] = [], first = c?.over || one;
    const named = new Set([...spots].sort((a, b) => Number(hot(b.reach.key)) - Number(hot(a.reach.key)) || b.y - a.y).filter(p => {
      if (petals) return true; if (c?.from === p.reach) return false;
      const w = Math.max(56, p.reach.name.length * (hot(p.reach.key) ? 10 : 8.2)) / 2 + 5, box = [p.x - w, p.y - 78, p.x + w, p.y - 14] as const;
      if (p.reach.key !== first && (box[0] < edge + 6 || box[2] > edge + this.wide - 6 || kept.some(k => box[0] < k[2]! && k[0]! < box[2] && box[1] < k[3]! && k[1]! < box[3]) || spots.some(o => o !== p && o.x > box[0] && o.x < box[2] && o.y > box[1] && o.y < box[3] - 4))) return false;
      kept.push([...box]); return true;
    }).map(p => p.reach.key)), all = !petals && !this.picked.length && this.isWhole(one), free = !slide && !petals, home = this.list.find(r => r.key === 'house' && r !== whole), other = one !== whole.key || this.picked.length ? whole : home;
    return html`${free ? this.sheet() : nothing}${petals || c ? html`<svg class="ink" aria-hidden="true" style=${`--c:${tone}`}>${c ? svg`<path d=${`M${c.ox} ${c.oy}Q${(c.ox + c.x) / 2} ${Math.min(c.oy, c.y) - 46} ${c.x} ${c.y}`}></path>` : spots.slice(1).map(p => svg`<path class="thin" d=${`M${spots[0]!.x} ${spots[0]!.y}L${p.x} ${p.y}`}></path>`)}</svg>` : nothing}${c ? html`<i class="bead" style=${`--c:${tone};left:${c.x}px;top:${c.y}px`}></i>` : nothing}
      ${spots.map(({ reach: r, x, y }, i) => { const chosen = hot(r.key), dark = kind === 'light' && !doseOf(kind, r.ids, this.states).on; return html`<button class=${`spot ${chosen ? 'on' : all ? 'all' : ''} ${petals && !i ? 'under' : ''} ${free ? 'free' : ''} ${c?.over === r.key ? 'goal' : c?.from === r ? 'from' : ''}`} data-key=${r.key} aria-label=${r.name} aria-pressed=${chosen} style=${`left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;--c:${dark ? ICE : tone};z-index:${chosen ? 2 : 1}`} @click=${() => this.choose(r.key)}>${named.has(r.key) && !(petals && !i && this.size.low && !slide) ? html`<span>${r.name}<small>${this.state(kind, r.ids)}</small></span>` : nothing}</button>`; })}
      ${this.note || this.lesson && !this.size.low ? html`<p class="tale" role="status" style=${`top:${this.taleAt}px`}>${this.note || this.lesson}</p>` : this.size.low ? nothing : slide ? html`<p class="tale" style=${`top:${-this.size.ry - (this.phone ? 54 : 66)}px`}><b>${this.picked.length > 1 ? this.together(this.picked)!.name : this.list.find(r => r.key === one)?.name ?? (petals ? whole.name : tr('Montez jusqu’à une pièce'))}</b></p>` : other ? html`<button class="tale" style=${`top:${this.taleAt}px`} @click=${() => this.choose(other.key)}>${other.name}</button>` : nothing}`;
  }
  private get taleAt() { return this.phone ? -194 : -216; }
  /** What going sideways would change, under the value. */
  private sides() {
    const ways = this.dose && this.ways(this.dose.reach.ids), at = this.aside?.at ?? ways?.at ?? 0; if (!ways) return nothing;
    if (this.kind === 'light') return html`<div class="aside"><i><u style=${`left:${(at * 100).toFixed(0)}%`}></u></i><p><em>${tr('Chaud#white')}</em><em>${tr('Froid#white')}</em></p></div>`;
    if (ways.modes) return html`<div class="aside"><p>${ways.modes.map((m, i) => html`<em class=${i === at ? 'on' : ''}>${tr(MODES[m]!)}</em>`)}</p></div>`;
    return html`<div class="aside"><p><em class=${at < 0 ? 'on' : ''}>‹ ${tr('Précédent')}</em><em class=${at > 0 ? 'on' : ''}>${tr('Suivant')} ›</em></p></div>`;
  }

  protected render() {
    const { rx, ry, rise, seat, side, small } = this.size, kind = this.kind, words = this.words, scenic = kind === SCENES, slide = this.sliding;
    const far = 14, long = seat / Math.sin(far * Math.PI / 180), dose = this.dose, reach = this.reach;
    if (scenic && !slide) return nothing;
    const items = scenic ? this.scenes!.items : kind ? this.seats : [], orb = this.phone ? 42 : 56;
    const c = dose ? this.corner : { x: 0, y: 0 }, right = dose && dose.at.x < (this.phone ? 20 : this.wide / 2 - 330), top = dose ? Math.max(-(this.high * .82), c.y + 74, Math.min(dose.at.y - 30, -orb - 100)) : 0, aim = this.aiming, set = dose?.reach ?? reach, d = kind && !scenic && set && (dose || !slide) ? doseOf(kind, set.ids, this.states) : undefined;
    return html`${aim && !dose ? this.pointed() : nothing}${d?.known ? html`<b class="within" aria-hidden="true">${measured(kind as ReachKind, this.shown(set!, d))}</b>` : nothing}
      ${!kind || slide ? html`<mp-nexus-fan class=${`words ${dose ? 'gone' : kind ? 'back' : ''}`} plain .items=${words} .chosen=${kind} .reach=${rx} .rise=${ry} .turn=${words.length < 5 ? 34 : 32} .phone=${small} .still=${this.still} .wide=${this.phone ? 84 : 0} @fan-run=${this.pick} @fan-void=${this.quiet} @fan-peek=${this.quiet}></mp-nexus-fan>` : nothing}
      ${!kind ? html`<p class="where" style=${`top:${-ry - (small ? 56 : 66)}px`}><b>${this.here}</b>${this.hint}</p>` : nothing}
      ${items.length > (slide ? 0 : 1) && (scenic || !aim) ? html`<mp-nexus-fan class=${`places ${dose ? 'gone' : ''}`} plain .items=${items} .axis=${scenic ? '' : this.list[0]?.key ?? ''} .chosen=${slide ? this.over : this.picked.length ? this.picked.at(-1)! : reach?.key ?? ''} .also=${this.picked} .reach=${long} .rise=${rise} .turn=${far} .side=${side} .wide=${seat - 6} .phone=${small} .still=${this.still} @fan-run=${this.pick} @fan-void=${this.quiet} @fan-peek=${this.quiet}></mp-nexus-fan>` : nothing}
      ${kind && !scenic && !slide && reach ? html`<section class="panel" aria-label=${tr(KINDS[kind].name)} style=${`--c:${KINDS[kind].rgb};--room:${Math.min(this.wide - 40, this.phone && this.wide < 700 ? 330 : 440)}px;bottom:${orb + 4}px`}>${this.said(kind, reach)}${this.tools(kind, reach)}</section>` : nothing}
      ${dose && (this.direct || this.wide < 360) ? html`<div class="tale" role="status" style=${`top:${-orb - 92}px`}><b>${dose.reach.name}</b>${tr(KINDS[kind as ReachKind].name)}<div style="display:grid;justify-content:center">${this.sides()}</div></div>` : dose ? html`<div class=${`beside ${right ? '' : 'left'}`} role="status" style=${`--c:${KINDS[kind as ReachKind].rgb};--side:${Math.round(Math.max(120, Math.min(210, right ? c.x + this.wide - dose.at.x - 86 : dose.at.x - c.x - 86)))}px;top:${top}px;${right ? `left:${dose.at.x + 46}px` : `right:${46 - dose.at.x}px`}`}><div><b>${measured(kind as ReachKind, dose.value)}</b><small>${dose.reach.name}</small><small>${tr(KINDS[kind as ReachKind].name)}</small>${this.sides()}</div></div>` : nothing}`;
  }
  private get here() { const { floors, floor, room } = this.standing, r = room && this.rooms.find(r => r.id === room); return r ? r.name : floors.length > 1 && floors.find(f => f.id === floor)?.name || tr('Toute la maison'); }
}
defineElement('mp-nexus-compass', MPNexusCompass);
declare global { interface HTMLElementTagNameMap { 'mp-nexus-compass': MPNexusCompass } }
