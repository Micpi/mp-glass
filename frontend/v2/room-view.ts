import { LitElement, css, html, nothing, svg } from 'lit';
import { repeat } from 'lit/directives/repeat.js';
import type { HAState } from '../../shared/models';
import { available, brightnessPercent, MPCapabilityEngine } from '../../shared/capabilities';
import { canCover, canMedia, coverClosed, coverPosition, finite, groupCover, mediaOn, mediaPlaying, mediaVolume, nowPlaying, roomEntityIds, roomTemperature } from '../../shared/spatial-state';
import { isSaunaRoom } from '../../shared/sauna';
import type { SpatialRoom } from '../../shared/spatial';
import { tr, locale } from '../i18n';
import { defineElement } from '../registry';

/** Where on the page the things a room is set by stand, in pixels. */
export interface RoomSpots { light: { x: number; y: number }; heat: { x: number; y: number }; cover?: { x: number; y: number } }
/** Beside the room on a wide page, under it on a tall one, all on its left when the page is low. */
export type RoomPlace = 'sides' | 'sheet' | 'left';
const WARM = '255,201,110', HOT = '255,92,58', COLD = '84,178,255', SHADE = '143,208,255', SOUND = '195,166,255';
/** What was asked stays shown this long while Home Assistant follows. */
const KEPT = 2500;
interface Fill { key: string; label: string; text: string; value: string; tone: string; at: number; min: number; max: number; step: number; off?: boolean; set?: (value: number) => void; tap?: () => void }

/** A room of the hologram seen from inside: its name, and a few settings joined by fine lines to what they move. */
export class MPNexusRoom extends LitElement {
  static properties = { room: { attribute: false }, states: { attribute: false }, unit: {}, who: { attribute: false }, place: { reflect: true }, label: { attribute: false }, send: { attribute: false }, spots: { attribute: false }, lamps: { state: true }, shades: { state: true }, drafts: { state: true } };
  static styles = css`
    :host{position:absolute;inset:0;pointer-events:none;color:#f7fbff;font-size:16px}
    button{font:inherit;color:inherit;border:0;background:none;padding:0;cursor:pointer}:focus-visible{outline:2px solid var(--accent,#70b9ff);outline-offset:3px;border-radius:12px}
    svg.wires{position:absolute;inset:0;width:100%;height:100%;overflow:visible}.wires path{fill:none;stroke:#bfe3ff;stroke-width:1.2;opacity:.8}.wires circle{fill:#e8f6ff;filter:drop-shadow(0 0 5px #8fd0ff)}
    .col{position:absolute;width:var(--col,258px);display:grid;gap:36px;align-content:start}.col>*{pointer-events:auto;animation:in .5s .25s cubic-bezier(.2,.8,.2,1) both}@keyframes in{from{opacity:0;transform:translateY(10px)}}
    :host([place=sides]) .one{left:var(--edge,24px);top:calc(var(--top,154px) + 26px)}:host([place=sides]) .two{right:var(--edge-right,96px);top:calc(var(--top,154px) + 58px)}
    :host([place=sides])::before{content:"";position:absolute;left:calc(var(--edge,24px) - 190px);top:90px;width:640px;height:640px;background:radial-gradient(closest-side,rgba(3,12,22,.6),rgba(3,12,22,.3) 60%,transparent)}
    :host([place=sides]) .col{max-height:calc(100% - var(--top,154px) - 190px);overflow-y:auto;scrollbar-width:none}
    h2{margin:0;font:400 36px/1.05 var(--mp-serif,Georgia,serif);text-shadow:0 1px 14px rgba(0,8,18,.8)}
    .who{margin:6px 0 0;color:#dbe7f2;font-size:15px;text-shadow:0 1px 8px rgba(0,8,18,.9)}
    h3{margin:0 0 7px;font-size:15px;font-weight:600;display:flex;justify-content:space-between;gap:10px;text-shadow:0 1px 8px rgba(0,8,18,.9)}h3 span{font-weight:400;color:#dbe7f2;text-align:right}
    .set{display:grid;gap:7px}.set h3{margin:0}
    .fill{position:relative;height:56px;border-radius:16px;overflow:hidden;background:rgba(9,26,42,.6);display:flex;align-items:center;justify-content:space-between;gap:10px;padding:0 16px;box-shadow:inset 0 0 0 1px rgba(213,234,255,.2);touch-action:pan-y;user-select:none;-webkit-user-select:none;cursor:ew-resize}
    .fill.tap{cursor:pointer}.fill.small{height:46px;border-radius:13px;font-size:15px}.fill.off{opacity:.55;cursor:default}
    .fill i{position:absolute;inset:0 auto 0 0;background:linear-gradient(90deg,rgba(var(--c),.22),rgba(var(--c),.6));box-shadow:1px 0 0 1px rgba(var(--c),.95),0 0 16px rgba(var(--c),.55)}.fill i.none{box-shadow:none}
    .fill :is(span,b){position:relative;text-shadow:0 1px 5px rgba(0,8,18,.85);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.fill b{flex:none;font-weight:600;font-variant-numeric:tabular-nums}
    .more{justify-self:start;display:inline-flex;align-items:center;gap:7px;min-height:44px;font-size:15px;text-shadow:0 1px 8px rgba(0,8,18,.9);text-decoration:underline;text-decoration-color:rgba(213,234,255,.35);text-underline-offset:5px}
    @media(max-height:779px){.col{gap:24px}}
    .lamps{display:grid;gap:6px}
    :host(:not([place=sides])) .under{position:absolute;display:grid;gap:12px;pointer-events:auto;overflow-y:auto;scrollbar-width:none}
    :host([place=sheet]) .under{left:50%;transform:translateX(-50%);width:min(620px,calc(100% - 36px));bottom:calc(16px + env(safe-area-inset-bottom,0px));max-height:52%}
    :host([place=left]) .under{left:20px;top:14px;bottom:14px;width:290px;align-content:start}
    :host([place=sheet])::before{content:"";position:absolute;inset:auto 0 0;height:62%;background:linear-gradient(transparent,rgba(3,12,22,.72) 34%)}
    :host(:not([place=sides])) .col{position:static;width:auto;gap:12px}:host(:not([place=sides])) .title{display:flex;justify-content:space-between;align-items:baseline;gap:10px}
    :host(:not([place=sides])) h2{font-size:26px}:host(:not([place=sides])) .who{margin:0;text-align:right}:host(:not([place=sides])) .set.pair{grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:7px 12px}:host(:not([place=sides])) .set.pair .lamps{grid-column:1/-1}
    :host(:not([place=sides])) .fill{height:52px}:host(:not([place=sides])) .fill.small{height:46px}
    @media(prefers-reduced-motion:reduce){.col>*{animation:none}}`;
  room?: SpatialRoom;
  states: Record<string, HAState> = {};
  unit = '°C';
  /** Who is in the room, in words; empty when nothing tells it. */
  who = '';
  place: RoomPlace = 'sides';
  /** The name of an equipment, without that of its room. */
  label: (id: string) => string = id => id;
  send: (domain: string, service: string, data: Record<string, unknown>) => void = () => undefined;
  spots?: () => RoomSpots | undefined;
  private lamps = false;
  private shades = false;
  private drafts: ReadonlyMap<string, number> = new Map();
  private size?: ResizeObserver;
  private held?: { key: string; pointer: number; x: number; from: number; moved: boolean; value: number };

  connectedCallback() { super.connectedCallback(); this.size = new ResizeObserver(() => { this.follow(); this.dispatchEvent(new CustomEvent('room-size', { detail: this.renderRoot.querySelector<HTMLElement>('.under')?.offsetHeight ?? 0 })); }); }
  disconnectedCallback() { super.disconnectedCallback(); this.size?.disconnect(); }
  protected willUpdate(changed: Map<string, unknown>) { if (changed.has('room') && (changed.get('room') as SpatialRoom | undefined)?.id !== this.room?.id) { this.lamps = this.shades = false; this.drafts = new Map(); this.held = undefined; } }
  protected updated() { this.size?.disconnect(); for (const el of this.renderRoot.querySelectorAll('.under,.col')) this.size?.observe(el); this.follow(); }

  /** Draws the lines again after the house moved. */
  follow() {
    const at = this.place === 'sides' ? this.spots?.() : undefined, frame = this.getBoundingClientRect();
    for (const wire of this.renderRoot.querySelectorAll<SVGGElement>('.wires g')) {
      const kind = wire.dataset.to as keyof RoomSpots, to = at?.[kind], box = this.renderRoot.querySelector(`[data-from="${kind}"] .fill`)?.getBoundingClientRect(), shown = !!to && !!box;
      wire.style.display = shown ? '' : 'none';
      if (!to || !box) continue;
      const right = box.left - frame.left > to.x, x = (right ? box.left - 8 : box.right + 8) - frame.left, y = box.top + box.height / 2 - frame.top, bend = x + (right ? -1 : 1) * Math.min(46, Math.abs(to.x - x) / 2);
      wire.querySelector('path')!.setAttribute('d', `M${x.toFixed(1)} ${y.toFixed(1)}H${bend.toFixed(1)}L${to.x.toFixed(1)} ${to.y.toFixed(1)}`);
      const dot = wire.querySelector('circle')!; dot.setAttribute('cx', to.x.toFixed(1)); dot.setAttribute('cy', to.y.toFixed(1));
    }
  }

  private draft(values: ReadonlyMap<string, number>) { this.drafts = new Map([...this.drafts, ...values]); }
  private keep(values: ReadonlyMap<string, number>) {
    this.draft(values);
    // A newer gesture on the same setting keeps its own value.
    window.setTimeout(() => { const next = new Map(this.drafts); for (const [id, value] of values) if (next.get(id) === value) next.delete(id); this.drafts = next; }, KEPT);
  }
  private number(value: number, digits = 1) { return new Intl.NumberFormat(locale(), { maximumFractionDigits: digits }).format(value); }
  private percent(value: number) { return tr('{n} %', { n: Math.round(value) }); }

  // ——— Lamps ———
  private get lights() { return roomEntityIds(this.room!).filter(id => id.startsWith('light.') && this.states[id]); }
  private lit(id: string) { const s = this.states[id]; return s?.state === 'on' ? brightnessPercent(s.attributes.brightness) ?? 100 : 0; }
  private level(id: string) { return this.drafts.get(id) ?? this.lit(id); }
  private dims(id: string) { const s = this.states[id]; return available(s) && MPCapabilityEngine.detect(id, s!).some(b => b.capability === 'DIM'); }
  /** The room moves its lit lamps together and keeps their differences; a dark room lights up evenly. */
  private share(value: number) {
    const ids = this.lights.filter(id => available(this.states[id])), top = Math.max(0, ...ids.map(id => this.lit(id)));
    return new Map(ids.filter(id => !top || this.lit(id) > 0).map(id => [id, !value ? 0 : !this.dims(id) ? 100 : top ? Math.max(1, Math.min(100, Math.round(this.lit(id) * value / top))) : value]));
  }
  private sendLamps(levels: ReadonlyMap<string, number>) {
    const groups = new Map<string, string[]>();
    for (const [id, level] of levels) { const key = !level ? 'off' : this.dims(id) ? String(level) : 'on'; groups.set(key, [...groups.get(key) ?? [], id]); }
    for (const [key, ids] of groups) this.send('light', key === 'off' ? 'turn_off' : 'turn_on', { entity_id: ids.length === 1 ? ids[0] : ids, ...(key === 'off' || key === 'on' ? {} : { brightness_pct: Number(key) }) });
    this.keep(levels);
  }
  private lightFills() {
    const ids = this.lights, known = ids.filter(id => available(this.states[id])), top = Math.max(0, ...known.map(id => this.level(id))), dim = known.some(id => this.dims(id));
    const room: Fill = { key: 'light', label: tr('Lumière de la pièce'), text: !known.length ? tr('Indisponible') : top ? tr('Allumée') : tr('Éteinte'), value: top && dim ? this.percent(top) : '', tone: WARM, at: top, min: 0, max: 100, step: 5, off: !known.length, set: dim ? value => this.sendLamps(this.share(value)) : undefined, tap: () => this.sendLamps(top ? new Map(known.filter(id => this.level(id) > 0).map(id => [id, 0])) : new Map(known.map(id => [id, 100]))) };
    const each = ids.map((id): Fill => { const s = this.states[id], on = available(s), level = this.level(id); return { key: id, label: this.label(id), text: this.label(id), value: !on ? tr('Indisponible') : !level ? tr('Éteinte') : this.dims(id) ? this.percent(level) : tr('Allumée'), tone: WARM, at: level, min: 0, max: 100, step: 5, off: !on, set: this.dims(id) ? value => this.sendLamps(new Map([[id, value]])) : undefined, tap: () => this.sendLamps(new Map([[id, level ? 0 : 100]])) }; });
    return { room, each, on: known.filter(id => this.level(id) > 0).length, total: ids.length };
  }

  // ——— The other settings ———
  private heatFill(id: string): Fill {
    const s = this.states[id]!, a = s.attributes, target = finite(a.temperature), min = finite(a.min_temp) ?? 7, max = finite(a.max_temp) ?? 30, step = finite(a.target_temp_step) ?? .5, on = available(s) && s.state !== 'off', asked = this.drafts.get(id) ?? target;
    const action = String(a.hvac_action ?? ''), flow = action === 'heating' ? 1 : action === 'cooling' ? -1 : 0, open = () => this.open(id);
    const text = !available(s) ? tr('Indisponible') : !on ? tr('À l’arrêt') : flow > 0 ? tr('Chauffe vers') : flow < 0 ? tr('Rafraîchit vers') : tr('Demandé');
    return { key: id, label: tr('Température demandée'), text, value: on && asked !== undefined ? `${this.number(asked)} ${this.unit}` : '', tone: flow < 0 || !flow && s.state === 'cool' ? COLD : HOT, at: on && asked !== undefined ? asked : min, min, max, step, off: !available(s), set: on && target !== undefined ? value => { this.send('climate', 'set_temperature', { entity_id: id, temperature: value }); this.keep(new Map([[id, value]])); } : undefined, tap: on && target !== undefined ? undefined : open };
  }
  private coverFill(id: string): Fill {
    const s = this.states[id]!, position = this.drafts.get(id) ?? coverPosition(s) ?? (coverClosed(s) === undefined ? 0 : (1 - coverClosed(s)!) * 100), moving = s.state === 'opening' || s.state === 'closing';
    const go = (value: number) => { this.send('cover', 'set_cover_position', { entity_id: id, position: value }); this.keep(new Map([[id, value]])); }, set = canCover(s, 'set_cover_position') ? go : undefined;
    const tap = () => { if (moving && canCover(s, 'stop_cover')) this.send('cover', 'stop_cover', { entity_id: id }); else if (position > 50) this.send('cover', 'close_cover', { entity_id: id }); else this.send('cover', 'open_cover', { entity_id: id }); };
    return { key: id, label: tr('Ouverture {name}', { name: this.label(id) }), text: this.covers.length > 1 ? this.label(id) : !available(s) ? tr('Indisponible') : moving ? s.state === 'opening' ? tr('S’ouvre') : tr('Se ferme') : position < 3 ? tr('Fermé') : position > 97 ? tr('Ouvert') : tr('Entrouvert'), value: position < 3 && this.covers.length < 2 || position > 97 && this.covers.length < 2 || !available(s) ? '' : this.percent(position), tone: SHADE, at: position, min: 0, max: 100, step: 5, off: !available(s), set, tap };
  }
  /** The covers of the room together, as its lamps are: one slider, their mean position. */
  private coversFill(): Fill {
    const ids = this.covers, known = ids.filter(id => available(this.states[id])), each = new Map(known.map(id => [id, this.coverFill(id).at] as const)), at = known.length ? Math.round([...each.values()].reduce((a, b) => a + b, 0) / known.length) : 0;
    const moving = known.filter(id => ['opening', 'closing'].includes(this.states[id]!.state) && canCover(this.states[id], 'stop_cover')), placed = known.filter(id => canCover(this.states[id], 'set_cover_position')), plain = known.filter(id => !placed.includes(id));
    const ask = (service: string, list: string[], data: Record<string, unknown> = {}) => { if (list.length) this.send('cover', service, { entity_id: list.length === 1 ? list[0] : list, ...data }); };
    const set = (value: number) => { ask('set_cover_position', placed, { position: value }); ask(value >= 50 ? 'open_cover' : 'close_cover', plain); this.keep(new Map(placed.map(id => [id, value]))); };
    const text = !known.length ? tr('Indisponible') : moving.length ? tr(this.states[moving[0]!]!.state === 'opening' ? 'S’ouvre' : 'Se ferme') : at < 3 ? tr('Fermés') : at > 97 ? tr('Ouverts') : tr('Entrouverts');
    return { key: 'cover', label: tr('Ouverture des volets'), text, value: !known.length || at < 3 ? '' : this.percent(at), tone: SHADE, at, min: 0, max: 100, step: 5, off: !known.length, set: placed.length ? set : undefined, tap: () => { if (moving.length) ask('stop_cover', moving); else ask(at > 50 ? 'close_cover' : 'open_cover', known); } };
  }
  private soundFill(id: string): Fill {
    const s = this.states[id]!, volume = mediaVolume(s), at = this.drafts.get(id) ?? volume ?? 0, set = canMedia(s, 'volume_set') && volume !== undefined, name = this.label(id), can = canMedia(s, 'play') || canMedia(s, 'pause');
    return { key: id, label: tr('Volume {name}', { name }), text: nowPlaying(s) || name, value: set ? this.percent(at) : mediaPlaying(s) ? tr('En lecture') : '', tone: SOUND, at: set ? at : 0, min: 0, max: 100, step: 5, set: set ? value => { this.send('media_player', 'volume_set', { entity_id: id, volume_level: value / 100 }); this.keep(new Map([[id, value]])); } : undefined, tap: can ? () => this.send('media_player', mediaPlaying(s) ? 'media_pause' : 'media_play', { entity_id: id }) : () => this.open(id) };
  }
  private get covers() { return roomEntityIds(this.room!).filter(id => id.startsWith('cover.') && groupCover(this.states[id]) && this.states[id]); }
  private open(id: string) { this.dispatchEvent(new CustomEvent('room-detail', { detail: id })); }

  /** One gesture everywhere: slide to set, touch to switch. */
  private bar(f: Fill, small = false) {
    const at = this.held?.key === f.key && this.held.moved ? this.held.value : f.at, share = Math.max(0, Math.min(1, (at - f.min) / (f.max - f.min || 1))), snap = (v: number) => Math.max(f.min, Math.min(f.max, Number((Math.round((v - f.min) / f.step) * f.step + f.min).toFixed(3))));
    const show = (value: number) => f.key === 'light' ? this.share(value) : f.key === 'cover' ? new Map(this.covers.filter(id => canCover(this.states[id], 'set_cover_position')).map(id => [id, value])) : new Map([[f.key, value]]);
    const down = (e: PointerEvent) => { if (f.off || e.button) return; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); this.held = { key: f.key, pointer: e.pointerId, x: e.clientX, from: at, moved: false, value: at }; };
    const move = (e: PointerEvent) => {
      const held = this.held; if (!held || held.pointer !== e.pointerId || held.key !== f.key || !f.set) return;
      const d = e.clientX - held.x; if (!held.moved && Math.abs(d) < 6) return;
      held.moved = true; held.value = Math.max(f.min, Math.min(f.max, held.from + d / (e.currentTarget as HTMLElement).clientWidth * (f.max - f.min)));
      if (f.step < 1 || f.max - f.min < 60) held.value = snap(held.value); else held.value = Math.round(held.value);
      this.draft(show(held.value));
    };
    const up = (e: PointerEvent) => { const held = this.held; if (!held || held.pointer !== e.pointerId) return; this.held = undefined; if (held.moved) f.set?.(held.value); else f.tap?.(); this.requestUpdate(); };
    const key = (e: KeyboardEvent) => {
      if (f.off) return;
      const way = ['ArrowRight', 'ArrowUp'].includes(e.key) ? 1 : ['ArrowLeft', 'ArrowDown'].includes(e.key) ? -1 : 0;
      if (way && f.set) f.set(snap(f.at + way * f.step)); else if (e.key === 'Enter' || e.key === ' ') f.tap?.(); else return;
      e.preventDefault(); e.stopPropagation();
    };
    const style = `--c:${f.tone}`, inside = html`<i class=${share ? '' : 'none'} style=${`width:${(share * 100).toFixed(2)}%`}></i><span>${f.text}</span><b>${f.value}</b>`, look = `fill ${small ? 'small' : ''} ${f.off ? 'off' : ''} ${f.set ? '' : 'tap'}`;
    const cancel = () => { const held = this.held; this.held = undefined; if (held?.moved) { const next = new Map(this.drafts); for (const id of show(held.value).keys()) next.delete(id); this.drafts = next; } };
    return f.set
      ? html`<div class=${look} role="slider" tabindex="0" aria-label=${f.label} aria-disabled=${!!f.off} aria-valuemin=${f.min} aria-valuemax=${f.max} aria-valuenow=${Math.round(at * 10) / 10} aria-valuetext=${f.value || f.text} style=${style} @pointerdown=${down} @pointermove=${move} @pointerup=${up} @pointercancel=${cancel} @keydown=${key}>${inside}</div>`
      : html`<button class=${look} style=${`${style};width:100%`} aria-label=${`${f.label} : ${[f.text, f.value].filter(Boolean).join(' ')}`} ?disabled=${f.off} @click=${() => f.tap?.()}>${inside}</button>`;
  }

  protected render() {
    const room = this.room; if (!room) return nothing;
    const ids = roomEntityIds(room), sauna = isSaunaRoom(room, this.states), light = this.lightFills(), climates = sauna ? [] : ids.filter(id => id.startsWith('climate.') && this.states[id]), covers = this.covers, players = ids.filter(id => id.startsWith('media_player.') && mediaOn(this.states[id])).slice(0, 2);
    const reading = sauna ? undefined : roomTemperature(room, this.states, this.unit), wide = this.place === 'sides';
    const humid = ids.map(id => this.states[id]).find(s => s?.attributes.device_class === 'humidity' && available(s)), dry = finite(humid?.state);
    // The air of the room stands over its thermostat; without one, or on a phone where nothing stands over it, under the name.
    const air = reading ? `${this.number(reading.value)} ${this.unit}` : '', sub = [this.who, !this.who && air && (!wide || !climates.length) ? wide ? `${air} ${tr('dans la pièce')}` : air : '', this.who || dry === undefined ? '' : tr('{n} % d’humidité', { n: this.number(dry, 0) })].filter(Boolean).join(wide ? ', ' : ' · ');
    const title = html`<div class="title"><h2>${room.name}</h2>${sub ? html`<p class="who">${sub}</p>` : nothing}</div>`;
    const lights = light.total ? html`<div class="set ${light.total > 1 ? 'pair' : ''}" data-from="light">${wide ? html`<h3>${tr('Lumière')}<span>${tr('{on} sur {total}', { on: light.on, total: light.total })}</span></h3>` : nothing}${this.bar(light.room)}
      ${light.total > 1 ? html`<button class="more" aria-expanded=${this.lamps} @click=${() => { this.lamps = !this.lamps; }}>${tr('Lampe par lampe')}</button>${this.lamps ? html`<div class="lamps">${repeat(light.each, f => f.key, f => this.bar(f, true))}</div>` : nothing}` : nothing}</div>` : nothing;
    const heat = climates.length ? html`<div class="set" data-from="heat">${wide ? html`<h3>${tr('Température')}<span>${air ? `${air} ${tr('dans la pièce')}` : ''}</span></h3>` : nothing}${climates.map(id => this.bar(this.heatFill(id)))}</div>` : nothing;
    const shade = covers.length ? html`<div class="set ${covers.length > 1 ? 'pair' : ''}" data-from="cover">${wide ? html`<h3>${tr('Volets')}</h3>` : nothing}${this.bar(this.coversFill())}
      ${covers.length > 1 ? html`<button class="more" aria-expanded=${this.shades} @click=${() => { this.shades = !this.shades; }}>${tr('Volet par volet')}</button>${this.shades ? html`<div class="lamps">${repeat(covers, id => id, id => this.bar(this.coverFill(id), true))}</div>` : nothing}` : nothing}</div>` : nothing;
    const sound = players.length ? html`<div class="set">${wide ? html`<h3>${tr('Médias')}</h3>` : nothing}${players.map(id => this.bar(this.soundFill(id)))}</div>` : nothing;
    const wires = wide ? html`<svg class="wires" aria-hidden="true">${['light', 'heat', 'cover'].map(to => svg`<g data-to=${to} style="display:none"><path></path><circle r="3.5"></circle></g>`)}</svg>` : nothing;
    return wide ? html`${wires}<section class="col one" aria-label=${room.name} @animationend=${() => this.follow()}>${title}${lights}</section><div class="col two" @animationend=${() => this.follow()}>${shade}${heat}${sound}</div>`
      : html`<section class="under" aria-label=${room.name}>${title}${lights}${heat}${shade}${sound}</section>`;
  }
}
defineElement('mp-nexus-room', MPNexusRoom);
declare global { interface HTMLElementTagNameMap { 'mp-nexus-room': MPNexusRoom } }
