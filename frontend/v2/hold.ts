import { LitElement, css, html, nothing } from 'lit';
import type { HAState } from '../../shared/models';
import type { SpatialRoom } from '../../shared/spatial';
import { tr } from '../i18n';
import { defineElement } from '../registry';
import { KINDS, placeState } from './compass';
import type { FanItem, MPNexusFan } from './fan';
import './fan';
import { devicesOf, doseOf, REACH_KINDS, type ReachKind } from './reach';

/** Held this long, a room gives its settings; kept this long on one of them, the finger sets it. The ring grows after a first moment. */
const HOLD = 380, GROW = 130, REST = 420, ICE = '159,214,255';
export interface HoldRoom { key: string; room: SpatialRoom }
export interface HoldPick { kind: ReachKind; key: string; x: number; y: number }

/**
 * A room held down on the house: what can be set there comes out around the finger. Let go on a word, it goes to its other state;
 * kept there, the slide of the sphere takes over; let go at once, the words stay to be touched. Fills the page, and never stands
 * in the way of a finger by itself.
 */
export class MPNexusHold extends LitElement {
  static properties = { states: { attribute: false }, rooms: { attribute: false }, muted: { type: Boolean }, still: { type: Boolean }, held: { state: true }, over: { state: true }, stays: { state: true }, ring: { state: true } };
  static styles = css`
    :host{position:absolute;inset:0;pointer-events:none;overflow:hidden;color:#f7fbff}:host([open]){z-index:6}
    .hand{position:absolute;inset:0;animation:come .18s ease-out}@keyframes come{from{opacity:0}}.hand.stays{pointer-events:auto}
    .veil{position:absolute;width:620px;height:560px;transform:translate(-50%,-62%);background:radial-gradient(closest-side,rgba(3,12,22,.86),rgba(3,12,22,.62) 58%,transparent)}
    b{position:absolute;transform:translate(-50%,-50%);font-size:22px;font-weight:600;white-space:nowrap;text-shadow:0 1px 9px #00080f}
    .at,.grow{position:absolute;width:64px;height:64px;margin:-32px;border-radius:50%;border:2px solid #cfe9ff;box-sizing:border-box;box-shadow:0 0 20px #8fcaff99,inset 0 0 18px #8fcaff44}
    .grow{animation:grow .3s ease-out}@keyframes grow{from{scale:.3;opacity:0}}
    mp-nexus-fan{pointer-events:auto}
    :host([still]) *{animation:none}@media(prefers-reduced-motion:reduce){*{animation:none!important}}
  `;
  states: Record<string, HAState> = {};
  rooms: readonly HoldRoom[] = [];
  /** Players may only be looked at. */
  muted = false;
  still = false;
  /** How far down the words of the page come, where they fill its whole width. */
  head = 0;
  /** Whether the house is free to be held at this moment, and what of it stands under a point of the window. */
  free: (e: PointerEvent) => boolean = () => false;
  roomAt: (x: number, y: number) => string | undefined = () => undefined;
  private held?: { place: HoldRoom; cx: number; cy: number; reach: number; turn: number; name: number; left: boolean };
  private over: ReachKind | '' = '';
  private stays = false;
  private ring?: { x: number; y: number };
  private down?: { id: number; x: number; y: number; target: EventTarget };
  private last = { x: 0, y: 0 };
  /** The slide of the sphere has taken the finger over. */
  private setting = false;
  /** The touch that held the room is no click on what came out under it. */
  private spent = false;
  /** The house is being told to let go of the finger. */
  private letting = false;
  private timer = 0; private rest = 0; private spend = 0;

  connectedCallback() { super.connectedCallback(); for (const [type, act] of this.heard) addEventListener(type, act as EventListener, true); }
  disconnectedCallback() { super.disconnectedCallback(); for (const [type, act] of this.heard) removeEventListener(type, act as EventListener, true); this.drop(); this.down = undefined; }
  protected updated() { this.toggleAttribute('still', this.still); this.toggleAttribute('open', this.open); }
  /** The words are out. */
  get open() { return !!this.held; }
  private drop() { clearTimeout(this.timer); clearTimeout(this.rest); this.ring = this.held = undefined; this.over = ''; this.stays = this.setting = false; }
  close() { if (this.held && !this.setting) this.drop(); }
  private tell(name: string, detail?: unknown) { this.dispatchEvent(new CustomEvent(name, { detail })); }
  private ids(kind: ReachKind, place: HoldRoom) { return devicesOf(kind, [place.room], this.states); }
  private kinds(place: HoldRoom) { return REACH_KINDS.filter(kind => !(kind === 'sound' && this.muted) && this.ids(kind, place).length); }
  private items(place: HoldRoom): FanItem[] { return this.kinds(place).map(kind => { const ids = this.ids(kind, place), { icon, rgb, name } = KINDS[kind]; return { id: kind, name: tr(name), icon, rgb: kind === 'light' && !doseOf(kind, ids, this.states).on ? ICE : rgb, note: placeState(kind, ids, this.states) }; }); }

  private show(place: HoldRoom, clientX: number, clientY: number) {
    const count = this.kinds(place).length, box = this.getBoundingClientRect(), x = clientX - box.left, y = clientY - box.top;
    const reach = box.width < 760 ? 104 : 124, turn = count > 3 ? 52 : 58, side = Math.sin(Math.min(90, (count - 1) / 2 * turn) * Math.PI / 180) * reach + 48;
    const cx = Math.max(side, Math.min(box.width - side, x)), cy = Math.max(reach + 92, this.head + reach + 34, Math.min(box.height - 40, y));
    this.held = { place, cx, cy, reach, turn, name: cy + 54 > box.height - 24 ? cy - reach - 66 : cy + 54, left: false }; this.over = ''; this.stays = false;
    this.tell('hold-open'); this.tell('hold-glow', { ids: this.kinds(place).flatMap(kind => this.ids(kind, place)), rgb: ICE }); try { navigator.vibrate?.(12); } catch { /* No vibration on this device. */ }
  }
  private stop(e: Event) { e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault(); }
  private pressed = (e: PointerEvent) => {
    if (this.letting) return; this.spent = false;
    if (this.held && !this.down) { if (!e.composedPath().includes(this.renderRoot.querySelector('mp-nexus-fan')!)) { this.drop(); this.stop(e); this.spent = true; } return; }
    // A second finger moves the house: nothing is held any more.
    if (this.down) { clearTimeout(this.timer); this.ring = undefined; if (!this.held && !this.setting) this.down = undefined; return; }
    if (e.button || !e.isPrimary || !this.free(e)) return;
    const key = this.roomAt(e.clientX, e.clientY), place = this.rooms.find(r => r.key === key); if (!place || !this.kinds(place).length) return;
    this.last = { x: e.clientX, y: e.clientY }; const down = this.down = { id: e.pointerId, ...this.last, target: e.composedPath()[0]! };
    this.timer = window.setTimeout(() => {
      const box = this.getBoundingClientRect(); this.ring = { x: down.x - box.left, y: down.y - box.top };
      this.timer = window.setTimeout(() => {
        this.ring = undefined; if (this.down !== down) return;
        // The house lets go of the finger: it neither turns nor opens the room.
        this.letting = true; for (const target of [down.target, window]) target.dispatchEvent(new PointerEvent('pointercancel', { pointerId: down.id, bubbles: true, composed: true, clientX: down.x, clientY: down.y })); this.letting = false;
        this.show(place, down.x, down.y);
      }, HOLD - GROW);
    }, GROW);
  };
  private moved = (e: PointerEvent) => {
    const { down, held } = this; if (this.letting || !down || e.pointerId !== down.id) return; this.last = { x: e.clientX, y: e.clientY };
    if (this.setting) { this.stop(e); this.tell('hold-slide', this.last); return; }
    const far = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    if (!held) { if (far > 9) { clearTimeout(this.timer); this.ring = undefined; this.down = undefined; } return; }
    this.stop(e); if (far > 14) held.left = true;
    const box = this.getBoundingClientRect(), over = (this.renderRoot.querySelector<MPNexusFan>('mp-nexus-fan')?.hit(e.clientX - box.left - held.cx, e.clientY - box.top - held.cy, 52)?.id ?? '') as ReachKind | '';
    if (over === this.over) return; this.over = over; clearTimeout(this.rest); if (!over) return;
    const ids = this.ids(over, held.place); this.tell('hold-glow', { ids, rgb: KINDS[over].rgb });
    this.rest = window.setTimeout(() => { if (this.held !== held || this.over !== over || !this.down || !doseOf(over, ids, this.states).known) return; const detail: HoldPick = { kind: over, key: held.place.key, ...this.last }; this.held = undefined; this.over = ''; this.setting = true; this.tell('hold-set', detail); }, REST);
  };
  private raised = (e: PointerEvent) => {
    const { down, held, over, setting } = this; if (this.letting || !down || e.pointerId !== down.id) return;
    clearTimeout(this.timer); clearTimeout(this.rest); this.ring = undefined; this.down = undefined; const given = e.type === 'pointerup'; if (!held && !setting) return;
    this.stop(e); this.spent = true; clearTimeout(this.spend); this.spend = window.setTimeout(() => { this.spent = false; }, 500);
    if (setting) { this.setting = false; this.tell('hold-end', given); return; }
    if (given && over) { this.drop(); this.tell('hold-flip', { kind: over, key: held!.place.key, ...this.last } satisfies HoldPick); return; }
    if (given && !held!.left) { this.stays = true; return; }
    this.drop();
  };
  private clicked = (e: Event) => { if (this.spent) { this.spent = false; this.stop(e); } };
  private menu = (e: Event) => { if (this.down || this.held || this.spent) e.preventDefault(); };
  private readonly heard = [['pointerdown', this.pressed], ['pointermove', this.moved], ['pointerup', this.raised], ['pointercancel', this.raised], ['click', this.clicked], ['contextmenu', this.menu]] as const;
  private picked = (e: CustomEvent<string>) => { e.stopPropagation(); const key = this.held?.place.key; this.drop(); if (key) this.tell('hold-choose', { kind: e.detail as ReachKind, key, ...this.last } satisfies HoldPick); };
  protected render() {
    const { held: h, ring } = this;
    return html`${ring && !h ? html`<i class="grow" style=${`left:${ring.x}px;top:${ring.y}px`}></i>` : nothing}${h ? html`<div class=${`hand ${this.stays ? 'stays' : ''}`} role="group" aria-label=${h.place.room.name}><div class="veil" style=${`left:${h.cx}px;top:${h.cy}px`}></div><i class="at" style=${`left:${h.cx}px;top:${h.cy}px`}></i><b style=${`left:${h.cx}px;top:${h.name}px`}>${h.place.room.name}</b>
      <mp-nexus-fan plain phone style=${`left:${h.cx}px;top:${h.cy}px`} .items=${this.items(h.place)} .plain=${true} .phone=${true} .still=${this.still} .reach=${h.reach} .rise=${h.reach} .turn=${h.turn} .wide=${84} .chosen=${this.over} @fan-run=${this.picked} @fan-void=${(e: Event) => { e.stopPropagation(); this.drop(); }}></mp-nexus-fan></div>` : nothing}`;
  }
}
defineElement('mp-nexus-hold', MPNexusHold);
declare global { interface HTMLElementTagNameMap { 'mp-nexus-hold': MPNexusHold } }
