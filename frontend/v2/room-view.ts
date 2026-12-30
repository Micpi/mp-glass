import { LitElement, css, html, nothing, type TemplateResult } from 'lit';
import type { HAState } from '../../shared/models';
import { available, brightnessPercent, MPCapabilityEngine } from '../../shared/capabilities';
import { canCover, canMedia, coverClosed, coverPosition, finite, groupCover, mediaIsTv, mediaOn, mediaPlaying, mediaVolume, nowPlaying, roomEntityIds, roomTemperature } from '../../shared/spatial-state';
import { isSaunaRoom } from '../../shared/sauna';
import type { SpatialRoom } from '../../shared/spatial';
import { tr, locale } from '../i18n';
import type { MessageKey } from '../locales';
import { mpIcon, type MPIconName } from '../icons';
import { defineElement } from '../registry';

type Spot = { x: number; y: number };
/** Where on the page the things a room is set by stand, in pixels: its lamps in their order, its covers and its players by entity. */
export interface RoomSpots { light: Spot; heat: Spot; cover?: Spot; lamps: Spot[]; things: Record<string, Spot> }
/** Under the room, above the sphere; or on its left when the page is low. */
export type RoomPlace = 'sheet' | 'left';
type Kind = 'light' | 'cover' | 'heat' | 'sound';
/** What the bar sets: everything of a kind, or one device of it. */
interface Aim { key: string; name: string; ids: string[] }
interface Tool { name: string; icon?: MPIconName; bare?: boolean; on?: boolean; run?: () => void }
interface Fill { key: string; label: string; text: string; value: string; tone: string; at: number; min: number; max: number; step: number; off?: boolean; set?: (value: number) => void; tap?: () => void }
const WARM = '255,207,135', HOT = '255,168,119', COLD = '143,202,255', SHADE = '127,214,234', SOUND = '195,166,255';
const KINDS: Record<Kind, { name: MessageKey; tone: string; icon: MPIconName }> = { light: { name: 'Lumière', tone: WARM, icon: 'bulb' }, cover: { name: 'Volets', tone: SHADE, icon: 'shutter' }, heat: { name: 'Climat', tone: HOT, icon: 'thermo' }, sound: { name: 'Médias', tone: SOUND, icon: 'speaker' } };
const MODES: Record<string, [MessageKey, MPIconName]> = { heat: ['Chauffer', 'flame'], cool: ['Rafraîchir', 'snow'], heat_cool: ['Chaud et froid', 'sparkle'], auto: ['Auto', 'sparkle'], dry: ['Sécher', 'drop'], fan_only: ['Ventiler', 'fan'], off: ['Arrêter', 'power'] };
const FANS: Record<string, MessageKey> = { auto: 'Auto', low: 'Faible', medium: 'Moyenne', high: 'Forte' };
/** The three whites, in kelvins for the lamps that know them, in colour for the others. */
const WHITES: [MessageKey, number, [number, number, number]][] = [['Chaud#white', 2700, [255, 190, 120]], ['Neutre#white', 4000, [255, 226, 196]], ['Froid#white', 6000, [214, 232, 255]]];
/** What was asked stays shown this long while Home Assistant follows. */
const KEPT = 2500;
const strings = (value: unknown) => Array.isArray(value) ? value.map(String) : [];

/** A room of the hologram seen from inside: its name, four words, and one bar for the word chosen, which unfolds into its devices and commands. */
export class MPNexusRoom extends LitElement {
  static properties = { room: { attribute: false }, states: { attribute: false }, unit: {}, who: { attribute: false }, place: { reflect: true }, beside: { attribute: false }, still: { type: Boolean }, touch: { type: Boolean }, unfolded: { type: Boolean, reflect: true }, label: { attribute: false }, send: { attribute: false }, spots: { attribute: false }, players: { attribute: false }, kind: { state: true }, aims: { state: true }, more: { state: true }, drafts: { state: true } };
  static styles = css`
    :host{position:absolute;inset:0;pointer-events:none;color:#f7fbff;font-size:16px;font-variant-numeric:lining-nums;--ink:0 1px 10px rgba(0,8,18,.9),0 0 2px rgba(0,8,18,.75);text-shadow:var(--ink)}
    button{font:inherit;color:inherit;border:0;background:none;padding:0;cursor:pointer;text-shadow:inherit}button:disabled{opacity:.4;cursor:default}:focus-visible{outline:2px solid var(--accent,#70b9ff);outline-offset:2px;border-radius:10px}
    .under{position:absolute;left:50%;bottom:var(--low,120px);transform:translateX(-50%);width:min(520px,calc(100% - 40px));box-sizing:border-box;text-align:center;pointer-events:auto}
    .under::before{content:"";position:absolute;z-index:-1;inset:-30px -70px -40px;background:radial-gradient(closest-side,rgba(3,12,22,.72),rgba(3,12,22,.5) 60%,transparent);pointer-events:none}
    .head{display:flex;align-items:center;justify-content:center;gap:6px;touch-action:pan-y}.head button{display:grid;place-items:center;flex:none;width:44px;height:44px;color:#b9cadb}
    h2{margin:0;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:600 30px/1.3 var(--mp-serif);letter-spacing:-.02em}
    .who{margin:-2px 0 0;font-size:15px;color:#c9dbeb}
    .tabs{display:flex;justify-content:center;gap:6px}.tabs button{display:inline-flex;align-items:center;gap:5px;min-height:44px;padding:0 12px;color:#b9cadb}.tabs [aria-pressed=true]{color:rgb(var(--c));font-weight:600}
    .tabs i{display:grid;transition:rotate .25s}.tabs [aria-expanded=true] i{rotate:180deg}
    .deep{display:grid;align-content:start}.deep.whole{min-height:136px}
    .fill{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:end;gap:0 12px;width:100%;min-height:48px;padding:0 0 10px;box-sizing:border-box;text-align:left;color:#dbe8f5}
    .fill[role=slider]{cursor:pointer;touch-action:pan-y;user-select:none;-webkit-user-select:none}.fill.off{opacity:.55;cursor:default}
    .fill span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.fill b{font-weight:600;color:#fff;font-variant-numeric:tabular-nums lining-nums}
    .fill i{grid-column:1/-1;height:3px;margin-top:7px;border-radius:2px;background:rgba(255,255,255,.19)}.fill u{position:relative;display:block;height:100%;border-radius:2px;background:rgb(var(--c));box-shadow:0 0 10px rgb(var(--c))}
    .fill u::after{content:"";position:absolute;right:-6px;top:-5px;width:13px;height:13px;border-radius:50%;background:#fff;box-shadow:0 0 10px rgb(var(--c))}
    :is(.aims,.tools){display:flex;flex-wrap:wrap;justify-content:center;column-gap:4px;animation:come .25s ease-out;max-height:132px;overflow-y:auto;scrollbar-width:none}@keyframes come{from{opacity:0;transform:translateY(-6px)}}
    :is(.aims,.tools) button{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-width:44px;min-height:44px;padding:0 9px;font-size:15px;color:#c9dbec}.tools svg{color:rgb(var(--c))}.tools .bare{padding:0 6px}
    :is(.aims,.tools) [aria-pressed=true]{color:#fff;font-weight:600;text-decoration:underline;text-decoration-color:rgb(var(--c));text-decoration-thickness:2px;text-underline-offset:7px}
    @media(hover:hover){:is(.aims,.tools,.tabs,.head) button:hover:not(:disabled){color:#fff}}
    .none{margin:4px 0 0;color:#c9dbeb}
    .thing{position:absolute;left:-99px;transform:translate(-50%,-50%);display:grid;place-items:center;width:46px;height:46px;border-radius:50%;color:#eaf4ff;pointer-events:auto;touch-action:manipulation}
    .thing::before{content:"";position:absolute;z-index:-1;inset:4px;border-radius:50%;background:radial-gradient(closest-side,rgba(3,12,22,.85) 40%,transparent)}.thing svg{filter:drop-shadow(0 0 4px rgba(0,0,0,.85))}
    .thing[aria-pressed=true]{color:rgb(var(--c))}.thing[aria-pressed=true] svg{scale:1.25;filter:drop-shadow(0 0 8px rgb(var(--c))) drop-shadow(0 0 3px #000)}.thing.idle:not([aria-pressed=true]){opacity:.6}
    .thing.far::before{display:none}.thing.far i{width:9px;height:9px;border-radius:50%;background:rgb(var(--c));box-shadow:0 0 8px rgb(var(--c)),0 0 0 3px rgba(3,12,22,.53)}
    :host([place=left]) .under{left:14px;bottom:auto;top:50%;transform:translateY(-50%);width:326px;padding:0 8px;max-height:calc(100% - 12px);overflow-y:auto;scrollbar-width:none;text-align:left}:host([place=left]) .under::before{display:none}
    :host([place=left]) :is(.head,.tabs,.aims,.tools){justify-content:flex-start}:host([place=left]) .head{margin-left:-14px}:host([place=left]) .tabs{gap:0}:host([place=left]) .tabs button{padding:0 14px 0 0}:host([place=left]) .deep.whole{min-height:0}
    :host([place=left]) :is(.aims,.tools){column-gap:0;margin-left:-8px;max-height:none}:host([place=left]) :is(.aims,.tools) button{min-height:40px;padding:0 8px}
    @media(max-width:700px){.deep.whole{min-height:180px}.tools{column-gap:0}.tools button{gap:5px;padding:0 7px}}
    @media(max-width:360px){.tabs{gap:0}.tabs button{padding:0 9px}:is(.aims,.tools){margin:0 -14px;column-gap:0}:is(.aims,.tools) button{padding:0 5px;font-size:14px}.tools button{gap:3px}.tools .bare{min-width:40px}}
    @media(prefers-reduced-motion:reduce){:is(.aims,.tools){animation:none}.tabs i{transition:none}}
  `;
  room?: SpatialRoom;
  states: Record<string, HAState> = {};
  unit = '°C';
  /** Who is in the room, in words; empty when nobody is or nothing tells it. */
  who = '';
  place: RoomPlace = 'sheet';
  /** The names of the rooms on each side, reached by a slide or a touch. */
  beside?: { before: string; after: string };
  private way = 0;
  still = false;
  /** Whether the lamps, covers, players and thermostats of the room answer to touch where they stand. */
  touch = false;
  private unfolded = false;
  /** The name of an equipment, without that of its room. */
  label: (id: string) => string = id => id;
  send: (domain: string, service: string, data: Record<string, unknown>) => void = () => undefined;
  spots?: () => RoomSpots | undefined;
  /** The players of the room Nexus Music can open. */
  players: readonly string[] = [];
  private kind: Kind | '' = '';
  private aims: Partial<Record<Kind, string>> = {};
  /** The second row of commands, in place of the first: the speeds of a fan, the sources of a player. */
  private more: '' | 'fan' | 'source' = '';
  private drafts: ReadonlyMap<string, number> = new Map();
  private size?: ResizeObserver;
  private held?: { key: string; pointer: number; value: number };
  private swipe?: { pointer: number; x: number; y: number; dx: number; on: boolean };

  connectedCallback() { super.connectedCallback(); this.size = new ResizeObserver(() => this.measure()); this.size.observe(this); }
  disconnectedCallback() { super.disconnectedCallback(); this.size?.disconnect(); }
  protected willUpdate(changed: Map<string, unknown>) { if (changed.has('room') && (changed.get('room') as SpatialRoom | undefined)?.id !== this.room?.id) { this.unfolded = false; this.swipe = undefined; this.kind = this.more = ''; this.aims = {}; this.drafts = new Map(); this.held = undefined; } }
  protected updated() { if (this.way) this.arrive(); this.measure(); this.follow(); }
  /** How much of the page, from its bottom, the room leaves to its settings and to the sphere. */
  private measure() { const box = this.renderRoot.querySelector('.under')?.getBoundingClientRect(); if (box) this.dispatchEvent(new CustomEvent('room-size', { detail: Math.round(this.getBoundingClientRect().bottom - box.top) })); }

  private step(way: number) { this.dispatchEvent(new CustomEvent('room-step', { detail: way })); }
  /** The next room comes in from the side it stands on. */
  comeFrom(way: number) { this.way = way; }
  private arrive() {
    const way = this.way; this.way = 0; if (!way || this.still || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    this.renderRoot.querySelector('.under')?.animate([{ opacity: 0, translate: `${way * 44}px 0` }, { opacity: 1, translate: '0 0' }], { duration: 520, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }
  /** The name of the room is slid aside to go to the next one. */
  private swipeDown = (e: PointerEvent) => { if (this.beside && !e.button && e.isPrimary) this.swipe = { pointer: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, on: false }; };
  private swipeMove = (e: PointerEvent) => {
    const swipe = this.swipe, head = e.currentTarget as HTMLElement; if (!swipe || swipe.pointer !== e.pointerId) return;
    swipe.dx = e.clientX - swipe.x; if (!swipe.on && Math.abs(swipe.dx) < 10) return;
    if (!swipe.on) { if (Math.abs(swipe.dx) < Math.abs(e.clientY - swipe.y)) { this.swipe = undefined; return; } swipe.on = true; head.setPointerCapture(e.pointerId); }
    head.style.translate = `${(swipe.dx * .35).toFixed(1)}px 0`;
  };
  private swipeUp = (e: PointerEvent) => {
    const swipe = this.swipe; if (!swipe || swipe.pointer !== e.pointerId) return;
    this.swipe = undefined; (e.currentTarget as HTMLElement).style.translate = '';
    if (swipe.on && e.type !== 'pointercancel' && Math.abs(swipe.dx) > 44) this.step(swipe.dx < 0 ? 1 : -1);
  };

  /** Stands the things of the room where the house shows them, each with room for a finger. */
  follow() {
    const things = [...this.renderRoot.querySelectorAll<HTMLElement>('.thing')]; if (!things.length) return;
    const at = this.spots?.(), lamps = this.lights, heats = things.filter(el => el.dataset.id!.startsWith('climate.'));
    const placed = things.flatMap(el => {
      const id = el.dataset.id!, lamp = lamps.indexOf(id), spot = lamp >= 0 ? at?.lamps[lamp] : id.startsWith('climate.') ? at?.heat && { x: at.heat.x + heats.indexOf(el) * 46, y: at.heat.y } : at?.things[id];
      el.style.visibility = spot ? '' : 'hidden'; return spot ? [{ el, x: spot.x, y: spot.y }] : [];
    });
    // In a room drawn very small they come closer, rather than leaving it.
    const wide = placed.length ? Math.max(...placed.map(p => p.x)) - Math.min(...placed.map(p => p.x)) : 0, gap = placed.length > 4 ? Math.max(28, Math.min(46, wide / 3)) : 46;
    for (let round = 0; round < 24; round++) for (let i = 0; i < placed.length; i++) for (let j = 0; j < i; j++) {
      const p = placed[i]!, q = placed[j]!, dx = p.x - q.x || .1, dy = p.y - q.y || .1, d = Math.hypot(dx, dy);
      if (d < gap) { const k = (gap - d) / 2 / d; p.x += dx * k; p.y += dy * k; q.x -= dx * k; q.y -= dy * k; }
    }
    for (const { el, x, y } of placed) { el.style.left = `${x.toFixed(1)}px`; el.style.top = `${y.toFixed(1)}px`; }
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
  /** The lamps of the room; a group stands for lamps already there, it is no lamp of its own. */
  private get lights() {
    const ids = roomEntityIds(this.room!).filter(id => id.startsWith('light.') && this.states[id]);
    return ids.filter(id => { const members = this.states[id]!.attributes.entity_id; return !(Array.isArray(members) && members.some(m => ids.includes(String(m)))); });
  }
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
  private lightFill(ids: string[]): Fill {
    const known = ids.filter(id => available(this.states[id])), top = Math.max(0, ...known.map(id => this.level(id))), dim = known.some(id => this.dims(id)), one = ids.length === 1 ? ids[0]! : '', all = this.lights.length, on = known.filter(id => this.level(id) > 0).length;
    return { key: one && all > 1 ? one : 'light', label: one && all > 1 ? this.label(one) : tr('Lumière de la pièce'), text: !known.length ? tr('Indisponible') : one ? tr(top ? 'Allumée' : 'Éteinte') : on ? tr('{n} sur {total} allumée|{n} sur {total} allumées', { n: on, total: ids.length }) : tr('Tout est éteint'), value: top && dim ? this.percent(top) : '', tone: WARM, at: top, min: 0, max: 100, step: 5, off: !known.length, set: !dim ? undefined : one && all > 1 ? value => this.sendLamps(new Map([[one, value]])) : value => this.sendLamps(this.share(value)) };
  }
  private white(id: string): 'kelvin' | 'colour' | undefined { const modes = strings(this.states[id]?.attributes.supported_color_modes); return modes.includes('color_temp') ? 'kelvin' : modes.some(m => ['rgb', 'rgbw', 'rgbww', 'hs', 'xy'].includes(m)) ? 'colour' : undefined; }
  private lightTools(ids: string[]): Tool[] {
    const known = ids.filter(id => available(this.states[id])), lit = known.filter(id => this.level(id) > 0), tinted = (lit.length ? lit : known).filter(id => this.white(id));
    const kelvin = (id: string, asked: number) => Math.round(Math.max(finite(this.states[id]!.attributes.min_color_temp_kelvin) ?? 2000, Math.min(finite(this.states[id]!.attributes.max_color_temp_kelvin) ?? 6500, asked)));
    const near = (id: string, asked: number, rgb: number[]) => { const a = this.states[id]!.attributes, now = finite(a.color_temp_kelvin), seen = Array.isArray(a.rgb_color) ? a.rgb_color.map(Number) : []; return this.white(id) === 'kelvin' ? now !== undefined && (a.color_mode === undefined || a.color_mode === 'color_temp') && Math.abs(now - kelvin(id, asked)) < 300 : seen.length === 3 && rgb.every((v, i) => Math.abs(v - seen[i]!) < 14); };
    const tint = (asked: number, rgb: number[]) => () => {
      const groups = new Map<string, string[]>(); for (const id of tinted) { const key = this.white(id) === 'kelvin' ? String(kelvin(id, asked)) : ''; groups.set(key, [...groups.get(key) ?? [], id]); }
      for (const [key, list] of groups) this.send('light', 'turn_on', { entity_id: list.length === 1 ? list[0] : list, ...(key ? { color_temp_kelvin: Number(key) } : { rgb_color: rgb }) });
    };
    return [{ name: tr(lit.length ? 'Éteindre' : 'Allumer'), icon: 'power', run: known.length ? () => this.sendLamps(new Map((lit.length ? lit : known).map(id => [id, lit.length ? 0 : 100]))) : undefined },
      ...(tinted.length ? WHITES.map(([name, k, rgb]): Tool => ({ name: tr(name), on: !!lit.length && tinted.every(id => near(id, k, rgb)), run: tint(k, rgb) })) : [])];
  }

  // ——— Climate ———
  private heatFill(id: string): Fill {
    const s = this.states[id]!, a = s.attributes, target = finite(a.temperature), min = finite(a.min_temp) ?? 7, max = finite(a.max_temp) ?? 30, step = finite(a.target_temp_step) ?? .5, on = available(s) && s.state !== 'off', asked = this.drafts.get(id) ?? target;
    const action = String(a.hvac_action ?? ''), flow = action === 'heating' ? 1 : action === 'cooling' ? -1 : 0, open = () => this.open(id);
    const text = !available(s) ? tr('Indisponible') : !on ? tr('À l’arrêt') : flow > 0 ? tr('Chauffe vers') : flow < 0 ? tr('Rafraîchit vers') : tr('Demandé');
    return { key: id, label: tr('Température demandée'), text: on && finite(a.current_temperature) !== undefined ? tr('Il fait {t}', { t: `${this.number(finite(a.current_temperature)!)} ${this.unit}` }) : text, value: on && asked !== undefined ? `${this.number(asked)} ${this.unit}` : '', tone: flow < 0 || !flow && s.state === 'cool' ? COLD : HOT, at: on && asked !== undefined ? asked : min, min, max, step, off: !available(s), set: on && target !== undefined ? value => { this.send('climate', 'set_temperature', { entity_id: id, temperature: value }); this.keep(new Map([[id, value]])); } : undefined, tap: on && target !== undefined ? undefined : open };
  }
  private heatTools(id: string): Tool[] {
    const s = this.states[id]!, a = s.attributes, fans = strings(a.fan_modes), modes = strings(a.hvac_modes), on = available(s);
    if (this.more === 'fan') return [this.back, ...fans.map((f): Tool => ({ name: FANS[f] ? tr(FANS[f]!) : f, on: a.fan_mode === f, run: () => this.send('climate', 'set_fan_mode', { entity_id: id, fan_mode: f }) }))];
    return [...Object.keys(MODES).filter(m => modes.includes(m)).map((m): Tool => ({ name: tr(MODES[m]![0]), icon: MODES[m]![1], on: s.state === m, run: on ? () => this.send('climate', 'set_hvac_mode', { entity_id: id, hvac_mode: m }) : undefined })),
      ...(fans.length ? [{ name: tr('Ventilation'), icon: 'fan', run: on ? () => { this.more = 'fan'; } : undefined } satisfies Tool] : [])];
  }
  private get back(): Tool { return { name: tr('Retour'), icon: 'back', bare: true, run: () => { this.more = ''; } }; }

  // ——— Covers ———
  private coverFill(id: string): Fill {
    const s = this.states[id]!, position = this.drafts.get(id) ?? coverPosition(s) ?? (coverClosed(s) === undefined ? 0 : (1 - coverClosed(s)!) * 100), moving = s.state === 'opening' || s.state === 'closing';
    const go = (value: number) => { this.send('cover', 'set_cover_position', { entity_id: id, position: value }); this.keep(new Map([[id, value]])); }, set = canCover(s, 'set_cover_position') ? go : undefined;
    const tap = () => { if (moving && canCover(s, 'stop_cover')) this.send('cover', 'stop_cover', { entity_id: id }); else if (position > 50) this.send('cover', 'close_cover', { entity_id: id }); else this.send('cover', 'open_cover', { entity_id: id }); };
    return { key: id, label: tr('Ouverture {name}', { name: this.label(id) }), text: !available(s) ? tr('Indisponible') : moving ? s.state === 'opening' ? tr('S’ouvre') : tr('Se ferme') : position < 3 ? tr('Fermé') : position > 97 ? tr('Ouvert') : tr('Entrouvert'), value: !available(s) ? '' : this.percent(position), tone: SHADE, at: position, min: 0, max: 100, step: 5, off: !available(s), set, tap };
  }
  /** The covers of the room together, as its lamps are: one slider, their mean position. */
  private coversFill(): Fill {
    const ids = this.covers, known = ids.filter(id => available(this.states[id])), each = new Map(known.map(id => [id, this.coverFill(id).at] as const)), at = known.length ? Math.round([...each.values()].reduce((a, b) => a + b, 0) / known.length) : 0;
    const moving = known.filter(id => ['opening', 'closing'].includes(this.states[id]!.state) && canCover(this.states[id], 'stop_cover')), placed = known.filter(id => canCover(this.states[id], 'set_cover_position')), plain = known.filter(id => !placed.includes(id));
    const ask = (service: string, list: string[], data: Record<string, unknown> = {}) => { if (list.length) this.send('cover', service, { entity_id: list.length === 1 ? list[0] : list, ...data }); };
    const set = (value: number) => { ask('set_cover_position', placed, { position: value }); ask(value >= 50 ? 'open_cover' : 'close_cover', plain); this.keep(new Map(placed.map(id => [id, value]))); };
    const text = !known.length ? tr('Indisponible') : moving.length ? tr(this.states[moving[0]!]!.state === 'opening' ? 'S’ouvre' : 'Se ferme') : at < 3 ? tr('Fermés') : at > 97 ? tr('Ouverts') : tr('Entrouverts');
    return { key: 'cover', label: tr('Ouverture des volets'), text, value: !known.length ? '' : this.percent(at), tone: SHADE, at, min: 0, max: 100, step: 5, off: !known.length, set: placed.length ? set : undefined, tap: () => { if (moving.length) ask('stop_cover', moving); else ask(at > 50 ? 'close_cover' : 'open_cover', known); } };
  }
  private coverTools(ids: string[]): Tool[] {
    const known = ids.filter(id => available(this.states[id])), target = (list: string[]) => list.length === 1 ? list[0] : list;
    const act = (service: 'open_cover' | 'close_cover' | 'stop_cover', to?: number) => {
      const can = known.filter(id => canCover(this.states[id], service)), placed = to === undefined ? [] : known.filter(id => !can.includes(id) && canCover(this.states[id], 'set_cover_position'));
      return can.length || placed.length ? () => { if (can.length) this.send('cover', service, { entity_id: target(can) }); if (placed.length) this.send('cover', 'set_cover_position', { entity_id: target(placed), position: to }); } : undefined;
    };
    const stop = act('stop_cover');
    return [{ name: tr('Ouvrir'), icon: 'up', run: act('open_cover', 100) }, ...(stop ? [{ name: tr('Arrêter'), icon: 'stop', run: stop } satisfies Tool] : []), { name: tr('Fermer#cover'), icon: 'down', run: act('close_cover', 0) }];
  }

  // ——— Music and television ———
  private get speakers() { return roomEntityIds(this.room!).filter(id => id.startsWith('media_player.') && this.states[id]); }
  private soundFill(id: string): Fill {
    const s = this.states[id]!, a = s.attributes, on = mediaOn(s), volume = mediaVolume(s), at = this.drafts.get(id) ?? volume ?? 0, muted = a.is_volume_muted === true;
    const by = a.media_artist ?? a.media_series_title ?? a.app_name, what = a.media_title ? [a.media_title, by].filter(Boolean).join(' · ') : nowPlaying(s) ?? '';
    return { key: id, label: tr('Volume {name}', { name: this.label(id) }), text: !available(s) ? tr('Indisponible') : !on ? tr('Éteint') : what || tr('Rien en lecture'), value: !on || volume === undefined ? '' : muted ? tr('Son coupé') : this.percent(at), tone: SOUND, at, min: 0, max: 100, step: 5, off: !available(s), set: on && volume !== undefined && canMedia(s, 'volume_set') ? value => { this.send('media_player', 'volume_set', { entity_id: id, volume_level: value / 100 }); this.keep(new Map([[id, value]])); } : undefined };
  }
  private soundTools(id: string): Tool[] {
    const s = this.states[id]!, on = mediaOn(s), playing = mediaPlaying(s), sources = canMedia(s, 'select_source') ? strings(s.attributes.source_list) : [];
    // A player that was just commanded keeps the bar, even paused while another one plays.
    const media = (service: string, data = {}) => () => { this.aims = { ...this.aims, sound: id }; this.send('media_player', service, { entity_id: id, ...data }); };
    if (this.more === 'source') return [this.back, ...sources.map((source): Tool => ({ name: source, on: s.attributes.source === source, run: () => { media('select_source', { source })(); this.more = ''; } }))];
    const skip = (way: 'previous_track' | 'next_track', name: MessageKey, icon: MPIconName): Tool[] => on && canMedia(s, way) ? [{ name: tr(name), icon, bare: true, run: media(`media_${way}`) }] : [];
    return [...(!on ? [{ name: tr('Allumer'), icon: 'power', run: canMedia(s, 'turn_on') ? media('turn_on') : undefined } satisfies Tool] : [...skip('previous_track', 'Précédent', 'previous'), { name: tr(playing ? 'Pause' : 'Lecture'), icon: playing ? 'pause' : 'play', bare: true, run: canMedia(s, playing ? 'pause' : 'play') ? media(playing ? 'media_pause' : 'media_play') : undefined } satisfies Tool, ...skip('next_track', 'Suivant', 'next')]),
      ...(on && sources.length ? [{ name: String(s.attributes.source ?? '') || tr('Source'), icon: 'layers', run: () => { this.more = 'source'; } } satisfies Tool] : []),
      ...(mediaIsTv(s) ? [{ name: tr('Télécommande'), icon: 'remote', run: () => this.tell('room-remote', id) } satisfies Tool] : this.players.includes(id) ? [{ name: 'Nexus Music', icon: 'music', run: () => this.tell('room-music', id) } satisfies Tool] : [])];
  }
  private get covers() { return roomEntityIds(this.room!).filter(id => id.startsWith('cover.') && groupCover(this.states[id]) && this.states[id]); }
  private tell(type: string, id: string) { this.dispatchEvent(new CustomEvent(type, { detail: id })); }
  private open(id: string) { this.tell('room-detail', id); }

  // ——— One bar ———
  private listing(kind: Kind) { return kind === 'light' ? this.lights : kind === 'cover' ? this.covers : kind === 'sound' ? this.speakers : isSaunaRoom(this.room!, this.states) ? [] : roomEntityIds(this.room!).filter(id => id.startsWith('climate.') && this.states[id]); }
  private choices(kind: Kind): Aim[] {
    const ids = this.listing(kind), each = ids.map((id): Aim => ({ key: id, name: this.label(id), ids: [id] }));
    return each.length > 1 && (kind === 'light' || kind === 'cover') ? [{ key: 'all', name: tr(kind === 'light' ? 'Toutes#lamps' : 'Tous'), ids }, ...each] : each;
  }
  private aim(kind: Kind) {
    const list = this.choices(kind), lead = kind === 'sound' ? list.find(a => mediaPlaying(this.states[a.key])) ?? list.find(a => mediaOn(this.states[a.key])) : undefined;
    return list.find(a => a.key === this.aims[kind]) ?? lead ?? list[0]!;
  }
  private fillOf(kind: Kind, aim: Aim) { return kind === 'light' ? this.lightFill(aim.ids) : kind === 'cover' ? aim.ids.length > 1 ? this.coversFill() : this.coverFill(aim.ids[0]!) : kind === 'heat' ? this.heatFill(aim.key) : this.soundFill(aim.key); }
  private toolsOf(kind: Kind, aim: Aim) { return kind === 'light' ? this.lightTools(aim.ids) : kind === 'cover' ? this.coverTools(aim.ids) : kind === 'heat' ? this.heatTools(aim.key) : this.soundTools(aim.key); }

  /** The bar follows the finger from where it lands; what is asked leaves once, when the finger does. */
  private bar(f: Fill) {
    const at = this.held?.key === f.key ? this.held.value : f.at, share = Math.max(0, Math.min(1, (at - f.min) / (f.max - f.min || 1))), snap = (v: number) => Math.max(f.min, Math.min(f.max, Number((Math.round((v - f.min) / f.step) * f.step + f.min).toFixed(3))));
    const show = (value: number) => f.key === 'light' ? this.share(value) : f.key === 'cover' ? new Map(this.covers.filter(id => canCover(this.states[id], 'set_cover_position')).map(id => [id, value])) : new Map([[f.key, value]]);
    const slide = (e: PointerEvent) => { const box = (e.currentTarget as HTMLElement).getBoundingClientRect(), v = f.min + Math.max(0, Math.min(1, (e.clientX - box.left) / box.width)) * (f.max - f.min); this.held = { key: f.key, pointer: e.pointerId, value: f.step < 1 || f.max - f.min < 60 ? snap(v) : Math.round(v) }; this.draft(show(this.held.value)); };
    const down = (e: PointerEvent) => { if (f.off || e.button || !e.isPrimary) return; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); slide(e); };
    const move = (e: PointerEvent) => { if (this.held?.pointer === e.pointerId && this.held.key === f.key) slide(e); };
    const up = (e: PointerEvent) => { const held = this.held; if (held?.pointer !== e.pointerId || held.key !== f.key) return; this.held = undefined; this.drop(show(held.value)); f.set!(held.value); this.requestUpdate(); };
    const cancel = () => { const held = this.held; this.held = undefined; if (held) this.drop(show(held.value)); };
    const key = (e: KeyboardEvent) => { const way = ['ArrowRight', 'ArrowUp'].includes(e.key) ? 1 : ['ArrowLeft', 'ArrowDown'].includes(e.key) ? -1 : 0; if (f.off || !way) return; f.set!(snap(f.at + way * f.step)); e.preventDefault(); e.stopPropagation(); };
    const words = html`<span>${f.text}</span><b>${f.value}</b>`;
    return f.set
      ? html`<div class="fill ${f.off ? 'off' : ''}" role="slider" tabindex="0" aria-label=${f.label} aria-disabled=${!!f.off} aria-valuemin=${f.min} aria-valuemax=${f.max} aria-valuenow=${Math.round(at * 10) / 10} aria-valuetext=${f.value || f.text} @pointerdown=${down} @pointermove=${move} @pointerup=${up} @pointercancel=${cancel} @keydown=${key}>${words}<i><u style=${`width:${(share * 100).toFixed(2)}%`}></u></i></div>`
      : f.tap && !f.off ? html`<button class="fill" aria-label=${`${f.label} : ${[f.text, f.value].filter(Boolean).join(' ')}`} @click=${() => f.tap!()}>${words}</button>` : html`<div class="fill ${f.off ? 'off' : ''}">${words}</div>`;
  }
  /** Forgets what the finger was showing: the lamps of a room are shared out again from where they really are. */
  private drop(values: ReadonlyMap<string, number>) { const next = new Map(this.drafts); for (const id of values.keys()) next.delete(id); this.drafts = next; }

  protected render() {
    const room = this.room; if (!room) return nothing;
    const kinds = (Object.keys(KINDS) as Kind[]).filter(kind => this.listing(kind).length), kind = kinds.find(k => k === this.kind) ?? kinds[0], beside = this.beside;
    // The air of a room without a thermostat stands under its name; with one, it is on its bar.
    const reading = this.who || kinds.includes('heat') || isSaunaRoom(room, this.states) ? undefined : roomTemperature(room, this.states, this.unit), under = this.who || (reading ? `${this.number(reading.value)} ${this.unit}` : '');
    const go = (way: number, label: string, icon: MPIconName) => html`<button aria-label=${label} title=${label} @click=${() => this.step(way)}>${mpIcon(icon, 16)}</button>`;
    const head = html`<div class="head" @pointerdown=${this.swipeDown} @pointermove=${this.swipeMove} @pointerup=${this.swipeUp} @pointercancel=${this.swipeUp}>${beside ? go(-1, tr('Pièce précédente : {name}', { name: beside.before }), 'back') : nothing}<h2>${room.name}</h2>${beside ? go(1, tr('Pièce suivante : {name}', { name: beside.after }), 'arrow') : nothing}</div>${under ? html`<p class="who">${under}</p>` : nothing}`;
    if (!kind) return html`<section class="under" aria-label=${room.name}>${head}<p class="none">${tr('Rien à régler ici')}</p></section>`;
    const aim = this.aim(kind), list = this.choices(kind), fill = this.fillOf(kind, aim), full = this.unfolded;
    const tab = (k: Kind) => html`<button aria-pressed=${k === kind} aria-expanded=${k === kind ? full : nothing} style=${`--c:${KINDS[k].tone}`} @click=${() => { this.more = ''; if (k === kind) this.unfolded = !full; else this.kind = k; }}>${tr(KINDS[k].name)}${k === kind ? html`<i>${mpIcon('down', 14)}</i>` : nothing}</button>`;
    const tool = (t: Tool): TemplateResult => html`<button class=${t.bare ? 'bare' : ''} aria-label=${t.name} aria-pressed=${t.on ?? nothing} ?disabled=${!t.run} @click=${t.run}>${t.icon ? mpIcon(t.icon, t.bare ? 24 : 18) : nothing}${t.bare ? nothing : html`<span>${t.name}</span>`}</button>`;
    return html`${this.touch ? kinds.flatMap(k => this.listing(k).map(id => this.thing(k, id, k === kind, aim))) : nothing}
      <section class="under" aria-label=${room.name}>${head}<div class="tabs" role="group" aria-label=${tr('Réglages de la pièce')}>${kinds.map(tab)}</div>
      <div class="deep ${full ? 'whole' : ''}" style=${`--c:${fill.tone}`}>
        ${full && list.length > 1 ? html`<div class="aims" role="group" aria-label=${tr('Appareil')}>${list.map(a => html`<button aria-pressed=${a.key === aim.key} @click=${() => { this.aims = { ...this.aims, [kind]: a.key }; this.more = ''; }}>${a.name}</button>`)}</div>` : nothing}
        ${this.bar(!full && list.length > 1 && aim.key !== 'all' ? { ...fill, text: `${aim.name} · ${fill.text}` } : fill)}
        ${full ? html`<div class="tools" role="group" aria-label=${tr('Commandes')}>${this.toolsOf(kind, aim).map(tool)}</div>` : nothing}</div></section>`;
  }
  /** A thing of the room, where it stands: touched, the bar and its commands are for it. */
  private thing(kind: Kind, id: string, near: boolean, aim: Aim) {
    const s = this.states[id], on = kind === 'light' ? this.level(id) > 0 : kind === 'heat' ? s?.state !== 'off' : kind === 'sound' ? mediaOn(s) : true;
    return html`<button data-on-house class="thing ${near ? '' : 'far'} ${on ? '' : 'idle'}" data-id=${id} aria-label=${tr('Régler {name}', { name: this.label(id) })} aria-pressed=${near && aim.ids.includes(id)} style=${`--c:${KINDS[kind].tone}`} @click=${() => { this.kind = kind; this.aims = { ...this.aims, [kind]: id }; this.more = ''; this.unfolded = true; }}>${near ? mpIcon(kind === 'sound' && mediaIsTv(s) ? 'tv' : KINDS[kind].icon, 20) : html`<i></i>`}</button>`;
  }
}
defineElement('mp-nexus-room', MPNexusRoom);
declare global { interface HTMLElementTagNameMap { 'mp-nexus-room': MPNexusRoom } }
