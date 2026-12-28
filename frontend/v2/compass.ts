import { LitElement, css, html, nothing } from 'lit';
import type { HAState } from '../../shared/models';
import { available } from '../../shared/capabilities';
import { canMedia, mediaPlaying } from '../../shared/spatial-state';
import { mpIcon, type MPIconName } from '../icons';
import { tr, locale } from '../i18n';
import type { MessageKey } from '../locales';
import { defineElement } from '../registry';
import { roomIcon } from '../spatial/viewer';
import { asBefore } from './sphere';
import { coverOrders, devicesOf, doseOf, flipOrders, foretold, namesOf, pourOrders, REACH_KINDS, reachOf, type Dose, type Order, type Reach, type ReachKind, type Standing } from './reach';
import type { FanItem, MPNexusFan } from './fan';
import './fan';

/** What a slide did: told by the sphere, and taken back from there. */
export interface CompassDone { name: string; words?: string; hue: number; before: Record<string, HAState>; ids: string[] }
const KINDS: Record<ReachKind, { name: MessageKey; icon: MPIconName; rgb: string; hue: number }> = {
  light: { name: 'Lumières', icon: 'bulb', rgb: '255,207,135', hue: 36 }, cover: { name: 'Volets', icon: 'shutter', rgb: '127,214,234', hue: 191 },
  sound: { name: 'Musique', icon: 'music', rgb: '195,166,255', hue: 260 }, heat: { name: 'Climat', icon: 'thermo', rgb: '255,168,119', hue: 22 },
};
const SCENES = 'scenes', ICE = '159,210,255';
/** Resting on a place this long lets the finger measure; passing over another word this long takes it. */
const REST_MS = 330, PASS_MS = 260;
/** The travel of the finger for the whole measure, in pixels, and how long what was asked stays shown while the house follows. */
const TRAVEL = 190, KEPT = 2500;

/**
 * What the sphere reaches: a word, a place, then how much. In one slide, let go where it should stop; or touch after touch, with
 * the bar of the rooms. The host sits at the centre of the sphere.
 */
export class MPNexusCompass extends LitElement {
  static properties = { states: { attribute: false }, standing: { attribute: false }, scenes: { attribute: false }, peeking: {}, label: { attribute: false }, send: { attribute: false }, wide: { type: Number }, high: { type: Number }, phone: { type: Boolean }, still: { type: Boolean }, muted: { type: Boolean }, unit: {}, hint: {}, kind: { state: true }, trail: { state: true }, over: { state: true }, dose: { state: true }, draft: { state: true }, sliding: { state: true } };
  static styles = css`
    :host{position:absolute;left:0;top:0;width:0;height:0;color:#f7fbff;font-size:16px;font-variant-numeric:lining-nums;text-shadow:0 1px 9px rgba(0,8,18,.95),0 0 3px rgba(0,8,18,.85)}
    button{font:inherit;color:inherit;border:0;background:none;padding:0;cursor:pointer;text-shadow:inherit;-webkit-tap-highlight-color:transparent}button:disabled{opacity:.4;cursor:default}:focus-visible{outline:2px solid var(--accent,#70b9ff);outline-offset:2px;border-radius:10px}
    mp-nexus-fan{transition:opacity .22s}mp-nexus-fan.back{pointer-events:none}mp-nexus-fan.gone{opacity:0;pointer-events:none}
    .where{position:absolute;left:0;transform:translate(-50%,-50%);width:min(420px,calc(100vw - 32px));margin:0;text-align:center;font-size:15px;color:#c9dbeb;pointer-events:none;animation:come .35s ease-out}.where b{display:block;color:#fff;font-weight:600}
    .panel{position:absolute;left:0;transform:translateX(-50%);width:var(--room);animation:come .3s ease-out}
    .panel::before{content:"";position:absolute;z-index:-1;inset:-34px -60px -30px;background:radial-gradient(closest-side,rgba(3,12,22,.66),rgba(3,12,22,.42) 60%,transparent);pointer-events:none}
    @keyframes come{from{opacity:0;translate:0 8px}}
    .fill{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:end;gap:0 12px;min-height:48px;padding:0 0 10px;box-sizing:border-box;color:#dbe8f5}
    .fill[role=slider]{cursor:pointer;touch-action:none;user-select:none;-webkit-user-select:none}.fill span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.fill b{font-weight:600;color:#fff;font-variant-numeric:tabular-nums lining-nums}
    .fill i{grid-column:1/-1;height:3px;margin-top:7px;border-radius:2px;background:rgba(255,255,255,.19)}.fill u{position:relative;display:block;height:100%;border-radius:2px;background:rgb(var(--c));box-shadow:0 0 10px rgb(var(--c))}
    .fill u::after{content:"";position:absolute;right:-6px;top:-5px;width:13px;height:13px;border-radius:50%;background:#fff;box-shadow:0 0 10px rgb(var(--c))}
    .tools{display:flex;justify-content:center;gap:4px}.tools button{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-width:44px;min-height:44px;padding:0 9px;font-size:15px;color:#c9dbec;white-space:nowrap}.tools svg{color:rgb(var(--c))}
    @media(hover:hover){.tools button:hover:not(:disabled){color:#fff}}
    .beside{position:absolute;transform:translateY(-50%);display:flex;align-items:center;gap:18px;pointer-events:none;white-space:nowrap;animation:come .2s ease-out}.beside.left{flex-direction:row-reverse;text-align:right}
    .beside::before{content:"";position:absolute;z-index:-1;inset:-50px -60px;background:radial-gradient(closest-side,rgba(3,12,22,.75),rgba(3,12,22,.4) 60%,transparent)}
    .beside>i{position:relative;width:5px;height:var(--tall,170px);border-radius:3px;background:rgba(255,255,255,.2)}.beside u{position:absolute;inset:auto 0 0;border-radius:3px;background:rgb(var(--c));box-shadow:0 0 12px rgb(var(--c))}.beside u::after{content:"";position:absolute;left:-5px;top:-7px;width:15px;height:15px;border-radius:50%;background:#fff;box-shadow:0 0 12px rgb(var(--c))}
    .beside b{display:block;font-size:44px;font-weight:300;line-height:1.1;letter-spacing:-.02em;font-variant-numeric:tabular-nums lining-nums}.beside small{display:block;font-size:15px;color:#c9dbec;max-width:150px;overflow:hidden;text-overflow:ellipsis}
    @media(max-width:360px){.tools{gap:0}.tools button{padding:0 6px;font-size:14px;gap:5px}}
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
  private kind: ReachKind | typeof SCENES | '' = '';
  /** The places opened one after the other; the last one is on the arc. `key`: the place set by the bar. */
  private trail: { list: Reach[]; key: string }[] = [];
  private over = '';
  private sliding = false;
  private dose?: { reach: Reach; from: number; value: number; y: number; at: { x: number; y: number }; span: Dose };
  private draft?: { key: string; value: number };
  private held?: number;
  private timer = 0;
  private pass?: { id: string; x: number; y: number; since: number };
  private past: Record<string, HAState> = {};
  private touched = new Set<string>();
  private kept = 0;
  private last?: { x: number; y: number };

  disconnectedCallback() { super.disconnectedCallback(); clearTimeout(this.timer); clearTimeout(this.kept); }
  protected willUpdate(changed: Map<string, unknown>) {
    this.toggleAttribute('still', this.still);
    // With a single word there is nothing to choose from.
    if (!this.kind && !this.sliding && !changed.get('kind')) { const only = this.words; if (only.length === 1) this.enter(only[0]!.id as ReachKind); }
  }
  protected updated(changed: Map<string, unknown>) { if (changed.has('kind') || changed.has('sliding')) this.tell('compass-scenes', this.kind === SCENES && !this.sliding); if (changed.has('kind') && this.sliding) void this.again(); }
  /** What just came out may already stand under a finger that no longer moves. */
  private async again() { await this.updateComplete; await Promise.all([...this.renderRoot.querySelectorAll<MPNexusFan>('mp-nexus-fan')].map(f => f.updateComplete)); if (this.sliding && this.last && !this.dose) this.slide(this.last.x, this.last.y); }
  private tell(name: string, detail?: unknown) { this.dispatchEvent(new CustomEvent(name, { detail })); }

  // ——— Words and places ———
  private get size() {
    const { wide, high, phone } = this, low = high < 620, flat = low && wide > high;
    const seat = phone && !flat ? Math.min(74, (wide - 20) / 5) : flat ? 104 : 136, side = !phone && wide > 1180 ? 3 : 2;
    return flat ? { rx: 250, ry: 104, rise: 232, seat, side, low, small: true } : phone ? { rx: Math.min(148, wide / 2 - 36), ry: low ? 148 : 138, rise: low ? 248 : 240, seat, side, low, small: true } : { rx: 262, ry: 152, rise: 292, seat, side, low, small: false };
  }
  private get rooms() { return this.standing.floors.flatMap(f => f.rooms); }
  private number(value: number, digits = 1) { return new Intl.NumberFormat(locale(), { maximumFractionDigits: digits }).format(value); }
  private measured(kind: ReachKind, value: number) { return kind === 'heat' ? `${this.number(value)}°` : tr('{n} %', { n: Math.round(value) }); }
  /** How a place stands, in a word. */
  private state(kind: ReachKind, ids: string[]) {
    const d = doseOf(kind, ids, this.states), about = d.mixed ? '≈ ' : '';
    if (!ids.some(id => available(this.states[id]))) return tr('Indisponible');
    if (kind === 'light') return !d.on ? tr('Éteint') : d.known ? this.measured(kind, d.value) : tr('Allumé');
    if (kind === 'cover') return d.value < 3 ? tr('Fermé') : d.value > 97 ? tr('Ouvert') : about + this.measured(kind, d.value);
    if (kind === 'sound') return d.on ? d.known ? this.measured(kind, d.value) : tr('En lecture') : ids.some(id => this.states[id]?.state === 'paused') ? tr('En pause') : tr('À l’arrêt');
    return d.known ? about + this.measured(kind, d.value) : tr('À l’arrêt');
  }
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
  private get reach(): Reach | undefined { const last = this.trail.at(-1); return last?.list.find(r => r.key === last.key) ?? last?.list[0]; }
  /** The widest place stands in the middle, straight above the sphere. */
  private get seats(): FanItem[] {
    const kind = this.kind as ReachKind, list = this.list, rest = list.slice(1); if (list[0]) rest.splice(Math.floor(rest.length / 2), 0, list[0]);
    const icon = (r: Reach): MPIconName => r.of === 'house' ? 'home' : r.of === 'floor' ? 'layers' : r.of === 'room' ? r.key === 'here' ? 'rooms' : roomIcon(r.name) : KINDS[kind].icon;
    return rest.map(r => { const off = kind === 'light' && !doseOf(kind, r.ids, this.states).on; return { id: r.key, name: r.name, icon: icon(r), rgb: off ? ICE : KINDS[kind].rgb, note: this.state(kind, r.ids), deep: !!r.into }; });
  }
  private enter(kind: ReachKind | typeof SCENES) { this.kind = kind; this.over = ''; this.draft = undefined; const list = kind === SCENES ? [] : this.places(kind); this.trail = list.length ? [{ list, key: list[0]!.key }] : []; }
  /** One step back; false when there is none left. */
  back() {
    this.draft = undefined;
    if (this.trail.length > 1) { this.trail = this.trail.slice(0, -1); return true; }
    if (!this.kind || this.words.length < 2) return false;
    this.kind = ''; this.trail = []; return true;
  }
  private pick = (e: CustomEvent<string>) => {
    e.stopPropagation(); const id = e.detail, keyed = !!(e.currentTarget as MPNexusFan).renderRoot.querySelector(':focus-visible'); if (!this.kind) { this.enter(id as ReachKind); this.past = {}; this.touched.clear(); if (keyed) void this.focusOn(); return; }
    const last = this.trail.at(-1), place = last?.list.find(r => r.key === id); if (!last || !place) return;
    this.draft = undefined;
    // Touched again, a place opens on what it holds.
    if (last.key === id && place.into) this.trail = [...this.trail, { list: [{ ...place, into: undefined }, ...place.into], key: place.key }];
    else this.trail = [...this.trail.slice(0, -1), { ...last, key: id }];
    this.glow(place);
  };
  /** From the keyboard, the hand goes on to the bar. */
  private async focusOn() { await this.updateComplete; this.renderRoot.querySelector<HTMLElement>('.fill,.tools button')?.focus({ preventScroll: true }); }
  private quiet = (e: Event) => { e.stopPropagation(); if (e.type === 'fan-void') this.tell('compass-close'); };
  /** The rooms of a place light up on the house as it is chosen. */
  private glow(place: Reach) { if (this.kind && this.kind !== SCENES && !(this.standing.room && place.of === 'house')) this.tell('compass-glow', { ids: place.ids, rgb: KINDS[this.kind].rgb }); }

  // ——— What is asked ———
  private foresee(orders?: readonly Order[]) { this.tell('compass-foresee', orders ? foretold(orders) : undefined); }
  private ask(orders: readonly Order[]) {
    for (const id of namesOf(orders)) { this.touched.add(id); if (this.states[id]) this.past[id] ??= this.states[id]!; }
    for (const { domain, service, data } of orders) this.send(domain, service, data);
  }
  private pour(reach: Reach, value: number) {
    this.ask(pourOrders(this.kind as ReachKind, reach.ids, value, this.states)); this.draft = { key: reach.key, value };
    clearTimeout(this.kept); this.kept = window.setTimeout(() => { this.draft = undefined; }, KEPT);
  }
  private undo = () => { this.send('scene', 'apply', { entities: asBefore(this.past, [...this.touched]) }); this.past = {}; this.touched.clear(); this.draft = undefined; this.requestUpdate(); };
  private report(reach: Reach, words?: string) { const kind = this.kind as ReachKind; this.tell('compass-done', { name: reach.name, words, hue: KINDS[kind].hue, before: this.past, ids: [...this.touched] } satisfies CompassDone); }

  // ——— One slide ———
  /** The finger left the sphere: what is under it is taken as it goes. */
  slideFrom() { this.sliding = true; this.kind = this.over = ''; this.trail = []; this.dose = this.draft = this.pass = undefined; this.past = {}; this.touched.clear(); }
  slide(clientX: number, clientY: number) {
    this.last = { x: clientX, y: clientY };
    const box = this.getBoundingClientRect(), x = clientX - box.left, y = clientY - box.top, kindly = this.kind as ReachKind;
    if (Math.hypot(x, y) < (this.phone ? 40 : 54)) { this.stopRest(); if (this.dose) this.foresee(); this.dose = this.pass = undefined; this.kind = this.over = ''; this.trail = []; return; }
    if (this.dose) {
      const { span, from, y: start } = this.dose, raw = from - (y - start) * (span.max - span.min) / TRAVEL, step = kindly === 'heat' ? span.step : kindly === 'cover' ? 5 : 1;
      const value = Number(Math.max(span.min, Math.min(span.max, Math.round(raw / step) * step)).toFixed(2));
      if (value !== this.dose.value) { this.dose = { ...this.dose, value }; this.foresee(pourOrders(kindly, this.dose.reach.ids, value, this.states)); }
      return;
    }
    const fan = (name: string) => this.renderRoot.querySelector<MPNexusFan>(`mp-nexus-fan.${name}`), { seat } = this.size, place = this.kind ? fan('places')?.hit(x, y, Math.max(48, seat * .6)) : undefined;
    if (place) {
      this.pass = undefined;
      if (place.id !== this.over) { this.over = place.id; this.stopRest(); if (this.kind !== SCENES) { const reach = this.list.find(r => r.key === place.id); if (reach) this.glow(reach); this.timer = window.setTimeout(() => { if (this.last) this.measure(place, this.last.y - this.getBoundingClientRect().top); }, REST_MS); } }
      // Going on above the place measures at once.
      if (y < place.y - 36) this.measure(place, y);
      return;
    }
    const word = fan('words')?.hit(x, y, this.kind ? 40 : 58); this.stopRest();
    if (!word) { this.pass = undefined; this.over = ''; return; }
    if (!this.kind) this.enter(word.id as ReachKind);
    else if (word.id === this.kind) { this.pass = undefined; this.over = ''; }
    // On the way to a place another word may be crossed: it is taken only when the finger stays there, still.
    else {
      if (this.pass?.id !== word.id || Math.hypot(x - this.pass.x, y - this.pass.y) > 7) this.pass = { id: word.id, x, y, since: performance.now() };
      const pass = this.pass; this.timer = window.setTimeout(() => { if (this.pass === pass && this.sliding) { this.pass = undefined; this.enter(pass.id as ReachKind); } }, Math.max(0, PASS_MS - (performance.now() - pass.since)));
    }
  }
  private stopRest() { clearTimeout(this.timer); }
  private measure(at: { id: string; x: number; y: number }, y: number) {
    this.stopRest(); if (this.dose || !this.sliding || !this.kind || this.kind === SCENES) return;
    const reach = this.list.find(r => r.key === at.id), span = reach && doseOf(this.kind, reach.ids, this.states); if (!reach || !span?.known) return;
    this.dose = { reach, from: span.value, value: span.value, y, at, span };
  }
  /** Let go: on a place, its other state; after measuring, the value; on a word alone, its places stay open. */
  async slideEnd(done: boolean) {
    if (done && !this.dose) { await this.again(); await this.again(); }
    if (!this.sliding) return;
    this.stopRest(); this.last = undefined; const { dose, over } = this, kind = this.kind; this.sliding = false; this.dose = this.pass = undefined; this.over = '';
    if (dose) this.foresee();
    if (!done || !kind) { this.kind = ''; this.tell('compass-close'); return; }
    if (kind === SCENES) { if (over) this.dispatchEvent(new CustomEvent('fan-run', { detail: over, bubbles: true, composed: true })); return; }
    const reach = dose?.reach ?? this.list.find(r => r.key === over); if (!reach) return;
    if (dose && dose.value !== dose.from) { this.ask(pourOrders(kind, reach.ids, dose.value, this.states)); this.report(reach, this.told(kind, dose.value)); return; }
    const orders = dose ? [] : flipOrders(kind, reach.ids, this.states);
    if (orders.length) { const paused = orders[0]!.service === 'media_pause'; this.ask(orders); this.report(reach, kind === 'sound' ? tr(paused ? 'Musique en pause' : 'La musique reprend') : undefined); return; }
    this.trail = [{ ...this.trail[0]!, key: reach.key }];
  }
  private told(kind: ReachKind, value: number) {
    const v = this.measured(kind, value);
    return kind === 'light' ? value ? tr('Lumière à {v}', { v }) : tr('Lumière éteinte') : kind === 'cover' ? value < 1 ? tr('Volets fermés') : value > 99 ? tr('Volets ouverts') : tr('Volets à {v}', { v }) : kind === 'heat' ? tr('{v} demandés', { v }) : tr('Volume à {v}', { v });
  }

  // ——— Touch after touch ———
  private bar(kind: ReachKind, reach: Reach) {
    const d = doseOf(kind, reach.ids, this.states), at = this.draft?.key === reach.key ? this.draft.value : d.value, share = Math.max(0, Math.min(1, (at - d.min) / (d.max - d.min || 1)));
    const state = this.state(kind, reach.ids), word = kind === 'light' && d.total > 1 && d.on ? tr('{n} sur {total} allumée|{n} sur {total} allumées', { n: d.on, total: d.total }) : kind === 'sound' && d.on ? String(this.states[reach.ids.find(id => mediaPlaying(this.states[id]))!]?.attributes.media_title ?? '') || tr('En lecture') : kind === 'heat' && d.known ? tr('Demandé') : d.known && state.includes('%') ? '' : state;
    const text = [tr(KINDS[kind].name), this.list.length > 1 ? word : reach.name].filter(Boolean).join(' · '), value = d.known && (kind !== 'light' || at > 0) ? `${d.mixed && this.draft?.key !== reach.key ? '≈ ' : ''}${this.measured(kind, at)}` : '';
    if (!d.known) return html`<div class="fill"><span>${text}</span></div>`;
    const snap = (v: number) => Number(Math.max(d.min, Math.min(d.max, Math.round(v / (kind === 'heat' ? d.step : kind === 'cover' ? 5 : 1)) * (kind === 'heat' ? d.step : kind === 'cover' ? 5 : 1))).toFixed(2));
    const slide = (e: PointerEvent) => { const box = (e.currentTarget as HTMLElement).getBoundingClientRect(), value = snap(d.min + Math.max(0, Math.min(1, (e.clientX - box.left) / box.width)) * (d.max - d.min)); clearTimeout(this.kept); this.draft = { key: reach.key, value }; this.foresee(pourOrders(kind, reach.ids, value, this.states)); };
    const down = (e: PointerEvent) => { if (e.button || !e.isPrimary) return; this.held = e.pointerId; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); slide(e); }, move = (e: PointerEvent) => { if (this.held === e.pointerId) slide(e); };
    const up = (e: PointerEvent) => { if (this.held !== e.pointerId) return; this.held = undefined; this.foresee(); if (e.type === 'pointerup' && this.draft) this.pour(reach, this.draft.value); else this.draft = undefined; };
    const key = (e: KeyboardEvent) => { const way = ['ArrowRight', 'ArrowUp'].includes(e.key) ? 1 : ['ArrowLeft', 'ArrowDown'].includes(e.key) ? -1 : 0; if (!way) return; e.preventDefault(); e.stopPropagation(); this.pour(reach, Number(Math.max(d.min, Math.min(d.max, at + way * d.step)).toFixed(2))); };
    return html`<div class="fill" role="slider" tabindex="0" aria-label=${`${tr(KINDS[kind].name)} · ${reach.name}`} aria-valuemin=${d.min} aria-valuemax=${d.max} aria-valuenow=${at} aria-valuetext=${value || state} @pointerdown=${down} @pointermove=${move} @pointerup=${up} @pointercancel=${up} @keydown=${key}><span>${text}</span><b>${value}</b><i><u style=${`width:${(share * 100).toFixed(2)}%`}></u></i></div>`;
  }
  private tools(kind: ReachKind, reach: Reach) {
    const ids = reach.ids.filter(id => available(this.states[id])), d = doseOf(kind, ids, this.states), tight = this.phone && this.wide < 700;
    const tool = (name: string, icon: MPIconName, orders: readonly Order[] | (() => void), bare = false) => html`<button aria-label=${name} title=${bare ? name : nothing} ?disabled=${Array.isArray(orders) && !orders.length} @click=${() => { if (typeof orders === 'function') orders(); else { this.draft = undefined; this.ask(orders); this.requestUpdate(); } }}>${mpIcon(icon, bare ? 22 : 18)}${bare ? nothing : html`<span>${name}</span>`}</button>`;
    const player = (service: string, feature: 'previous_track' | 'next_track') => { const on = ids.filter(id => mediaPlaying(this.states[id]) && canMedia(this.states[id], feature)); return on.length ? [{ domain: 'media_player', service, data: { entity_id: on.length === 1 ? on[0] : on } }] : []; };
    const heat = (by: number) => { const to = Math.max(d.min, Math.min(d.max, (this.draft?.key === reach.key ? this.draft.value : d.value) + by * d.step)); return d.known ? () => this.pour(reach, Number(to.toFixed(2))) : []; };
    const stop = coverOrders('stop_cover', ids, this.states);
    return html`<div class="tools" role="group" aria-label=${tr('Commandes')}>${this.words.length > 1 || this.trail.length > 1 ? tool(tr('Retour'), 'back', () => { this.back(); }, true) : nothing}
      ${kind === 'light' ? html`${tool(d.on ? tr('Éteindre') : tr('Allumer'), 'power', flipOrders(kind, ids, this.states))}${d.known && !tight ? html`${tool(tr('Tamiser'), 'moon', () => this.pour(reach, 25))}${tool(tr('Plein feu'), 'sun', () => this.pour(reach, 100))}` : d.known ? tool(tr('Tamiser'), 'moon', () => this.pour(reach, 25)) : nothing}`
      : kind === 'cover' ? html`${tool(tr('Ouvrir'), 'up', coverOrders('open_cover', ids, this.states), tight)}${stop.length ? tool(tr('Arrêter'), 'stop', stop, tight) : nothing}${tool(tr('Fermer#cover'), 'down', coverOrders('close_cover', ids, this.states), tight)}`
      : kind === 'sound' ? html`${tool(tr('Précédent'), 'previous', player('media_previous_track', 'previous_track'), true)}${tool(tr(d.on ? 'Pause' : 'Lecture'), d.on ? 'pause' : 'play', flipOrders(kind, ids, this.states), true)}${tool(tr('Suivant'), 'next', player('media_next_track', 'next_track'), true)}`
      : html`${tool(tr('Moins chaud'), 'minus', heat(-1), tight)}${tool(tr('Plus chaud'), 'plus', heat(1), tight)}`}
      ${this.touched.size ? html`<button @click=${this.undo}>${tr('Annuler#undo')}</button>` : nothing}</div>`;
  }

  protected render() {
    const { rx, ry, rise, seat, side, small } = this.size, kind = this.kind, words = this.words, scenic = kind === SCENES, slide = this.sliding;
    const far = 14, long = seat / Math.sin(far * Math.PI / 180), dose = this.dose, reach = this.reach;
    if (scenic && !slide) return nothing;
    const items = scenic ? this.scenes!.items : kind ? this.seats : [], orb = this.phone ? 42 : 56;
    const right = dose && (this.wide / 2 + dose.at.x + 210 < this.wide), top = dose ? Math.max(-(this.high * .82), Math.min(dose.at.y - 30, -orb - 100)) : 0;
    return html`${!kind || slide ? html`<mp-nexus-fan class=${`words ${dose ? 'gone' : kind ? 'back' : ''}`} plain .items=${words} .chosen=${kind} .reach=${rx} .rise=${ry} .turn=${words.length < 5 ? 34 : 32} .phone=${small} .still=${this.still} .wide=${this.phone ? 84 : 0} @fan-run=${this.pick} @fan-void=${this.quiet} @fan-peek=${this.quiet}></mp-nexus-fan>` : nothing}
      ${!kind ? html`<p class="where" style=${`top:${-ry - (small ? 56 : 66)}px`}><b>${this.here}</b>${this.hint}</p>` : nothing}
      ${items.length > (slide ? 0 : 1) ? html`<mp-nexus-fan class=${`places ${dose ? 'gone' : ''}`} plain .items=${items} .axis=${scenic ? '' : this.list[0]?.key ?? ''} .chosen=${slide ? this.over : reach?.key ?? ''} .reach=${long} .rise=${rise} .turn=${far} .side=${side} .wide=${seat - 6} .phone=${small} .still=${this.still} @fan-run=${this.pick} @fan-void=${this.quiet} @fan-peek=${this.quiet}></mp-nexus-fan>` : nothing}
      ${kind && !scenic && !slide && reach ? html`<section class="panel" aria-label=${tr(KINDS[kind].name)} style=${`--c:${KINDS[kind].rgb};--room:${Math.min(this.wide - 40, this.phone ? 330 : 440)}px;bottom:${orb + 4}px`}>${this.bar(kind, reach)}${this.tools(kind, reach)}</section>` : nothing}
      ${dose ? html`<div class=${`beside ${right ? '' : 'left'}`} role="status" style=${`--c:${KINDS[kind as ReachKind].rgb};--tall:${this.size.low ? 110 : 170}px;top:${top}px;${right ? `left:${dose.at.x + 46}px` : `right:${46 - dose.at.x}px`}`}><i><u style=${`height:${((dose.value - dose.span.min) / (dose.span.max - dose.span.min || 1) * 100).toFixed(1)}%`}></u></i><div><b>${this.measured(kind as ReachKind, dose.value)}</b><small>${dose.reach.name}</small><small>${tr(KINDS[kind as ReachKind].name)}</small></div></div>` : nothing}`;
  }
  private get here() { const { floors, floor, room } = this.standing, r = room && this.rooms.find(r => r.id === room); return r ? r.name : floors.length > 1 && floors.find(f => f.id === floor)?.name || tr('Toute la maison'); }
}
defineElement('mp-nexus-compass', MPNexusCompass);
declare global { interface HTMLElementTagNameMap { 'mp-nexus-compass': MPNexusCompass } }
