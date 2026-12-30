import { LitElement, css, html, nothing, svg } from 'lit';
import { repeat } from 'lit/directives/repeat.js';
import type { HAState } from '../../shared/models';
import { finite, mediaIsTv, mediaPlaying } from '../../shared/spatial-state';
import { tr } from '../i18n';
import { mpIcon } from '../icons';
import { defineElement } from '../registry';
import { groupOf } from './media';

/** A room of the plan and its speakers, by the name the plan gives it. */
export interface CarryRoom { key: string; floor: string; id: string; name: string; players: string[] }
export type PlatformOf = (id: string) => string | undefined;
/** What can really be done from one speaker to another: carry on there, or play together. */
export interface CarryWay { move?: 'transfer' | 'handoff' | 'leave'; join: boolean }
const GROUPING = 524288, groups = (s?: HAState) => ((finite(s?.attributes.supported_features) ?? 0) & GROUPING) !== 0;
/**
 * Music Assistant hands its queue over; Sonos lets a room take over from the one that leaves. Elsewhere nothing says that the
 * music would go on: speakers of one system then only play together. Undefined between two systems that do not know each other.
 */
export function carryWay(states: Record<string, HAState>, platform: PlatformOf, from: string, to: string): CarryWay | undefined {
  const a = states[from], b = states[to]; if (!a || !b || from === to || b.state === 'unavailable' || b.state === 'unknown') return undefined;
  const system = platform(from), same = !!system && system === platform(to), join = same && groups(a) && groups(b);
  if (groupOf(states, from).includes(to)) return { move: 'leave', join: true };
  const move = same && system === 'music_assistant' ? 'transfer' as const : join && system === 'sonos' ? 'handoff' as const : undefined;
  return move || join ? { move, join } : undefined;
}
/** The speaker whose music a room shows: the one that plays, never a television. */
export const roomPlaying = (states: Record<string, HAState>, room: CarryRoom) => room.players.find(id => mediaPlaying(states[id]) && !mediaIsTv(states[id]));
/** The speaker of a room that can take the music of `from`, and how. */
export function receiver(states: Record<string, HAState>, platform: PlatformOf, from: string, room: CarryRoom): { to: string; way: CarryWay } | undefined {
  for (const to of room.players) { if (mediaIsTv(states[to])) continue; const way = carryWay(states, platform, from, to); if (way) return { to, way }; }
  return undefined;
}

type Spot = { x: number; y: number };
interface Held { key: string; pointer: number; x: number; y: number; sx: number; sy: number; moved: boolean; to: string; since: number; lift: number }
const HOLD = 900;
/** On the whole house, what plays shows as its cover above its room: carried to another room, the music goes on there; held over it a moment, both play together. */
export class MPNexusCarry extends LitElement {
  static properties = { rooms: { attribute: false }, states: { attribute: false }, platform: { attribute: false }, art: { attribute: false }, spots: { attribute: false }, still: { type: Boolean }, locked: { type: Boolean }, note: { state: true }, over: { state: true }, heldKey: { state: true } };
  static styles = css`
    :host{--c:#c3a6ff;position:absolute;inset:0;z-index:2;pointer-events:none;overflow:hidden;user-select:none;-webkit-user-select:none;color:#f4f9ff}
    svg{position:absolute;inset:0;width:100%;height:100%;fill:none;stroke-linecap:round;stroke:var(--c)}.soft{stroke-width:7;opacity:.16}.run{stroke-width:2.6;stroke-dasharray:.1 12.9;filter:drop-shadow(0 0 4px currentColor)}
    .disc{position:absolute;left:-26px;top:-26px;width:52px;height:52px;padding:0;border:0;border-radius:50%;background:none;pointer-events:auto;touch-action:none;cursor:grab;box-shadow:0 0 0 1.5px var(--c),0 0 22px color-mix(in srgb,var(--c) 65%,transparent)}
    .disc[hidden]{display:none}.plain{display:grid;place-items:center;width:100%;height:100%;border-radius:50%;background:#1b1a3a;color:#d6c4ff}.plain svg{position:static;width:24px;height:24px}.disc img{display:block;width:100%;height:100%;border-radius:50%;object-fit:cover;pointer-events:none;-webkit-user-drag:none;transition:transform .25s}.disc.held{cursor:grabbing;z-index:3}.disc.held img{transform:scale(1.14)}.disc:focus-visible{outline:2px solid #8fcaff;outline-offset:4px}
    .mark{position:absolute;left:0;top:0;opacity:0;transition:opacity .25s}.mark.on{opacity:1}.mark i{position:absolute;left:-15px;top:-15px;width:30px;height:30px;border-radius:50%;box-sizing:border-box;border:1.5px solid var(--c);opacity:.7;transition:transform .25s,opacity .25s}
    .mark.hot i{transform:scale(2.3);opacity:1;box-shadow:0 0 18px var(--c),inset 0 0 14px var(--c)}.mark.both i{background:radial-gradient(closest-side,transparent 40%,var(--c))}
    .mark span{position:absolute;left:50%;top:22px;transform:translateX(-50%);white-space:nowrap;font-size:14px;text-shadow:0 1px 6px #000,0 0 3px #000}.mark.mute span{opacity:0}.mark.hot span{top:44px;font-weight:600;font-size:15px}
    p{position:absolute;left:50%;bottom:152px;transform:translateX(-50%);margin:0;width:max-content;max-width:min(88%,520px);text-align:center;font-size:15px;line-height:1.4;opacity:0;transition:opacity .6s;text-shadow:0 1px 8px rgba(0,0,0,.85),0 0 3px rgba(0,0,0,.75)}p.on{opacity:1}@media(max-width:1023px){p{bottom:186px}}
    @media(prefers-reduced-motion:reduce){*{transition:none!important}}`;
  rooms: CarryRoom[] = []; states: Record<string, HAState> = {}; still = false; locked = false;
  platform: PlatformOf = () => undefined; art: (id: string) => string | undefined = () => undefined;
  /** Where each room stands on the page, in pixels of the window; nothing while the house is being drawn. */
  spots: () => Map<string, Spot> = () => new Map();
  private note = ''; private over = ''; private heldKey = ''; private held?: Held; private frame = 0; private quiet = 0; private loose = new Map<string, Spot>(); private trail?: { a: string; b: string; until: number }; private ripe = false;
  connectedCallback() { super.connectedCallback(); this.frame = requestAnimationFrame(this.step); }
  disconnectedCallback() { super.disconnectedCallback(); cancelAnimationFrame(this.frame); clearTimeout(this.quiet); this.drop(false); this.carrying(false); }
  say(text: string, ms = 5200) { clearTimeout(this.quiet); this.note = text; if (text) this.quiet = window.setTimeout(() => { this.note = ''; }, ms); }
  private carrying(on: boolean) { this.dispatchEvent(new CustomEvent('carrying', { detail: on })); }
  private get live() { return this.rooms.flatMap(room => { const id = roomPlaying(this.states, room), art = id ? this.art(id) : undefined; return id ? [{ room, id, art }] : []; }); }
  private source(key: string) { const room = this.rooms.find(r => r.key === key); return room && roomPlaying(this.states, room); }
  private takers(key: string) { const from = this.source(key); return from ? this.rooms.flatMap(room => { const to = room.key === key ? undefined : receiver(this.states, this.platform, from, room); return to ? [{ room, ...to }] : []; }) : []; }
  private both(key: string, to: string) { const taker = this.takers(key).find(t => t.room.key === to); return !!taker && taker.way.join && (this.ripe && taker.way.move !== 'leave' || !taker.way.move); }
  private give(key: string, to: string, both: boolean) {
    const from = this.source(key), taker = this.takers(key).find(t => t.room.key === to), room = this.rooms.find(r => r.key === key); if (!from || !taker || !room) return;
    this.trail = { a: key, b: to, until: performance.now() + 2200 };
    this.dispatchEvent(new CustomEvent('carry', { detail: { from, to: taker.to, move: both ? undefined : taker.way.move, names: [room.name, taker.room.name] } }));
  }
  private drop(keep: boolean) {
    const h = this.held; this.held = undefined; this.heldKey = ''; this.over = ''; if (!h) return;
    this.carrying(false);
    if (!h.moved) { if (keep) this.dispatchEvent(new CustomEvent('open', { detail: this.rooms.find(r => r.key === h.key) })); return; }
    const both = this.both(h.key, h.to), at = this.spots().get(keep && h.to && !both ? h.to : h.key);
    if (at) this.loose.set(keep && h.to && !both ? h.to : h.key, { x: h.x - at.x, y: h.y - h.lift - at.y });
    if (keep && h.to) this.give(h.key, h.to, both);
  }
  private down(e: PointerEvent, key: string) {
    if (e.button || this.held) return;
    e.preventDefault(); (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    this.held = { key, pointer: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false, to: '', since: 0, lift: e.pointerType === 'mouse' ? 0 : 44 };
  }
  private move(e: PointerEvent) {
    const h = this.held; if (!h || h.pointer !== e.pointerId) return;
    h.x = e.clientX; h.y = e.clientY;
    if (!h.moved && Math.hypot(h.x - h.sx, h.y - h.sy) > 8) {
      if (this.locked) return;
      if (!this.takers(h.key).length) { this.held = undefined; this.say(tr('Aucune autre pièce ne peut reprendre cette musique.')); return; }
      h.moved = true; this.heldKey = h.key; this.say(''); this.carrying(true);
    }
    if (!h.moved) return;
    let best = '', far = innerWidth < 700 ? 58 : 90; const at = this.spots();
    for (const { room } of this.takers(h.key)) { const p = at.get(room.key), d = p ? Math.hypot(p.x - h.x, p.y - h.y) : far; if (d < far) { far = d; best = room.key; } }
    if (best !== h.to) { h.to = best; h.since = performance.now(); this.ripe = false; this.over = best; }
  }
  private keys(e: KeyboardEvent, key: string) {
    const way = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.dispatchEvent(new CustomEvent('open', { detail: this.rooms.find(r => r.key === key) })); return; }
    if (!way || this.locked) return;
    e.preventDefault(); const to = this.takers(key); if (!to.length) { this.say(tr('Aucune autre pièce ne peut reprendre cette musique.')); return; }
    const next = to[way > 0 ? 0 : to.length - 1]!; this.give(key, next.room.key, !next.way.move);
  }
  private step = (now: number) => {
    this.frame = requestAnimationFrame(this.step); if (document.hidden || !this.hasUpdated) return;
    const box = this.getBoundingClientRect(), all = this.spots(), h = this.held, put = (el: HTMLElement, p: Spot) => { el.style.transform = `translate(${(p.x - box.left).toFixed(1)}px,${(p.y - box.top).toFixed(1)}px)`; };
    for (const el of this.renderRoot.querySelectorAll<HTMLElement>('.disc')) {
      const key = el.dataset.key!, p = all.get(key), mine = h?.moved && h.key === key; el.hidden = !p && !mine; if (!p && !mine) continue;
      const off = this.loose.get(key); if (off) { off.x *= this.still ? 0 : .84; off.y *= this.still ? 0 : .84; if (Math.hypot(off.x, off.y) < .5) this.loose.delete(key); }
      put(el, mine ? { x: h.x, y: h.y - h.lift } : { x: p!.x + (off?.x ?? 0), y: p!.y + (off?.y ?? 0) });
    }
    for (const el of this.renderRoot.querySelectorAll<HTMLElement>('.mark')) { const p = all.get(el.dataset.key!); if (p) put(el, p); else el.classList.remove('on'); }
    if (h?.to && !this.ripe && now - h.since > HOLD) { this.ripe = true; this.requestUpdate(); }
    if (this.trail && now > this.trail.until) this.trail = undefined;
    for (const el of this.renderRoot.querySelectorAll<SVGGElement>('g')) {
      const end = (key: string) => { const p = all.get(key); return p && { x: p.x - box.left, y: p.y - box.top }; }, a = end(el.dataset.a!), b = el.dataset.b ? end(el.dataset.b) : h?.moved ? { x: h.x - box.left, y: h.y - h.lift - box.top } : undefined, trail = el.dataset.kind === 'trail';
      const show = !!a && !!b && (!trail || !!this.trail); el.style.opacity = !show ? '0' : trail ? String(Math.min(1, (this.trail!.until - now) / 900)) : '.85'; if (!show) continue;
      const lift = Math.min(120, Math.hypot(a.x - b.x, a.y - b.y) * .35), d = `M${a.x.toFixed(1)} ${a.y.toFixed(1)}Q${((a.x + b.x) / 2).toFixed(1)} ${(Math.min(a.y, b.y) - lift).toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
      for (const path of el.children) path.setAttribute('d', d);
      if (!this.still) el.lastElementChild!.setAttribute('stroke-dashoffset', (-now / 22 % 26).toFixed(1));
    }
  };
  protected render() {
    const live = this.live, held = this.heldKey, takers = held ? this.takers(held) : [], thread = (a: string, b: string, kind: string) => svg`<g data-a=${a} data-b=${b} data-kind=${kind} style="opacity:0"><path class="soft"></path><path class="run"></path></g>`;
    // Rooms that play together are joined by a thread, from the one that leads them.
    const joined = held ? [] : live.flatMap(({ room, id }) => { const g = groupOf(this.states, id), raw = this.states[id]?.attributes.group_members; return g.length > 1 && (!Array.isArray(raw) || String(raw[0]) === id) ? this.rooms.filter(r => r !== room && r.players.some(p => g.includes(p) && p !== id)).map(r => [room.key, r.key] as const) : []; });
    return html`<svg aria-hidden="true">${joined.map(([a, b]) => thread(a, b, 'group'))}${held ? thread(held, '', 'held') : nothing}${this.trail ? thread(this.trail.a, this.trail.b, 'trail') : nothing}</svg>
      ${repeat(this.rooms, r => r.key, r => { const taker = takers.find(t => t.room === r), hot = !!taker && this.over === r.key, both = hot && this.both(held, r.key); return html`<div class=${`mark ${taker ? 'on' : ''} ${hot ? 'hot' : ''} ${taker && !hot && this.over ? 'mute' : ''} ${both ? 'both' : ''}`} data-key=${r.key}><i></i><span>${hot ? both ? tr('Avec {room}', { room: this.rooms.find(o => o.key === held)?.name ?? '' }) : tr('Continuer : {room}', { room: r.name }) : r.name}</span></div>`; })}
      ${repeat(live, l => l.room.key, ({ room, id, art }) => html`<button data-on-house class=${`disc ${held === room.key ? 'held' : ''}`} data-key=${room.key} aria-label=${`${String(this.states[id]?.attributes.media_title ?? tr('En lecture'))}, ${room.name}. ${this.locked ? '' : tr('Glisser vers une autre pièce pour y continuer la musique.')}`} @pointerdown=${(e: PointerEvent) => this.down(e, room.key)} @pointermove=${this.move} @pointerup=${(e: PointerEvent) => { if (this.held?.pointer === e.pointerId) this.drop(true); }} @pointercancel=${(e: PointerEvent) => { if (this.held?.pointer === e.pointerId) this.drop(false); }} @contextmenu=${(e: Event) => e.preventDefault()} @keydown=${(e: KeyboardEvent) => this.keys(e, room.key)}>${art ? html`<img src=${art} alt="" draggable="false">` : html`<span class="plain">${mpIcon('music', 24)}</span>`}</button>`)}
      <p class=${this.note ? 'on' : ''} role="status">${this.note}</p>`;
  }
}
defineElement('mp-nexus-carry', MPNexusCarry);
