import { LitElement, css, html, nothing, svg, type TemplateResult } from 'lit';
import { repeat } from 'lit/directives/repeat.js';
import type { HAState } from '../../shared/models';
import { available, brightnessPercent, MPCapabilityEngine } from '../../shared/capabilities';
import { canCover, canMedia, coverClosed, coverPosition, finite, groupCover, mediaOn, mediaPlaying, mediaVolume, nowPlaying, roomEntityIds, roomTemperature } from '../../shared/spatial-state';
import { isSaunaRoom } from '../../shared/sauna';
import type { SpatialRoom } from '../../shared/spatial';
import { tr, locale } from '../i18n';
import { entityIcon } from '../entities';
import { mpIcon, type MPIconName } from '../icons';
import { defineElement } from '../registry';

/** Where on the page the things a room is set by stand, in pixels. */
export interface RoomSpots { light: { x: number; y: number }; heat: { x: number; y: number }; cover?: { x: number; y: number } }
/** Beside the room on a wide page, under it on a tall one, all on its left when the page is low. */
export type RoomPlace = 'sides' | 'sheet' | 'left';
const WARM = '255,201,110', HOT = '255,92,58', COLD = '84,178,255', SHADE = '143,208,255', SOUND = '195,166,255';
/** What was asked stays shown this long while Home Assistant follows. */
const KEPT = 2500;
interface Fill { key: string; name?: string; label: string; text: string; value: string; tone: string; at: number; min: number; max: number; step: number; off?: boolean; set?: (value: number) => void; tap?: () => void }

/** A room of the hologram seen from inside: its name, and a few settings joined by fine lines to what they move. */
export class MPNexusRoom extends LitElement {
  static properties = { room: { attribute: false }, states: { attribute: false }, unit: {}, who: { attribute: false }, place: { reflect: true }, beside: { attribute: false }, folds: { type: Boolean, reflect: true }, still: { type: Boolean }, unfolded: { type: Boolean, reflect: true }, label: { attribute: false }, send: { attribute: false }, spots: { attribute: false }, art: { attribute: false }, artwork: { attribute: false }, players: { attribute: false }, player: { state: true }, lamps: { state: true }, shades: { state: true }, drafts: { state: true } };
  static styles = css`
    :host{position:absolute;inset:0;pointer-events:none;color:#f7fbff;font-size:16px}
    button{font:inherit;color:inherit;border:0;background:none;padding:0;cursor:pointer}:focus-visible{outline:2px solid var(--accent,#70b9ff);outline-offset:3px;border-radius:12px}
    svg.wires{position:absolute;inset:0;width:100%;height:100%;overflow:visible}.wires path{fill:none;stroke:#bfe3ff;stroke-width:1.2;opacity:.8}.wires circle{fill:#e8f6ff;filter:drop-shadow(0 0 5px #8fd0ff)}
    .col{position:absolute;width:var(--col,258px);display:grid;gap:36px;align-content:start}.col>*{pointer-events:auto;animation:in .5s .25s cubic-bezier(.2,.8,.2,1) both}@keyframes in{from{opacity:0;transform:translateY(10px)}}
    :host([place=sides]) .one{left:var(--edge,24px);top:calc(var(--top,154px) + 26px)}:host([place=sides]) .two{right:var(--edge-right,96px);top:calc(var(--top,154px) + 58px)}
    :host([place=sides])::before,:host([place=sides])::after{content:"";position:absolute;left:calc(var(--edge,24px) - 190px);top:90px;width:640px;height:640px;background:radial-gradient(closest-side,rgba(3,12,22,.6),rgba(3,12,22,.3) 60%,transparent)}
    /* The photo is often lit on this side: its light goes down behind the settings and the buttons, without an edge. */
    :host([place=sides])::after{left:auto;right:calc(var(--edge-right,96px) - 300px);top:-60px;width:820px;height:760px;background:radial-gradient(closest-side,rgba(3,12,22,.8),rgba(3,12,22,.62) 45%,rgba(3,12,22,.25) 76%,transparent);z-index:-1}
    :host([place=sides]) .col{max-height:calc(100% - var(--top,154px) - 190px);overflow-y:auto;scrollbar-width:none}:host([place=sides]) .one{max-height:calc(100% - var(--top,154px) - 40px);gap:28px}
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
    .acts{display:flex;justify-content:space-between;gap:8px;margin:0 -6px}
    .act{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-width:44px;min-height:44px;padding:0 6px;font-size:15px;text-shadow:0 1px 8px rgba(0,8,18,.9);transition:color .2s,transform .12s}
    .act svg{filter:drop-shadow(0 1px 5px rgba(0,8,18,.9))}.act:active{transform:scale(.94)}.act:disabled{opacity:.35;cursor:default}
    @media(hover:hover){.act:hover:not(:disabled),.more:hover{color:rgb(var(--c,143,208,255))}}
    .shut{display:grid;grid-template-columns:minmax(0,1fr) 58px;gap:12px;align-items:center}
    .pane{display:block;width:58px;height:58px;overflow:visible}.pane .slats{transition:transform .6s cubic-bezier(.3,.7,.3,1)}
    .song{display:grid;grid-template-columns:76px minmax(0,1fr);gap:14px;align-items:center;text-align:left;width:100%;text-shadow:0 1px 8px rgba(0,8,18,.9)}
    .cover{position:relative;width:76px;height:76px;border-radius:14px;overflow:hidden;display:grid;place-items:center;color:#e9deff;background:linear-gradient(140deg,rgba(195,166,255,.42),rgba(60,48,110,.5));box-shadow:0 0 0 1px rgba(213,234,255,.2),0 8px 26px rgba(0,8,18,.5)}.cover img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
    .cover.on{box-shadow:0 0 0 1px rgba(195,166,255,.6),0 0 26px rgba(195,166,255,.45)}
    .song b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-weight:600;line-height:1.25}.song small{display:block;margin-top:4px;color:#dbe7f2;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .deck{display:flex;align-items:center;justify-content:space-between}.deck .act{min-width:52px}.deck .main{min-width:60px;min-height:52px}
    h3 .more,.who-plays .more{min-height:44px;margin:-12px 0;font-weight:400}.who-plays .more{margin:0 0 0 auto}.play{display:grid;gap:7px}
    :host(:not([place=sides])) .play{grid-template-columns:minmax(0,1fr) auto;align-items:center}:host(:not([place=sides])) .song{grid-template-columns:56px minmax(0,1fr);gap:11px}:host(:not([place=sides])) .cover{width:56px;height:56px;border-radius:12px}:host(:not([place=sides])) .deck .act{min-width:44px;padding:0}:host([place=left]) .play{grid-template-columns:minmax(0,1fr)}
    @media(max-height:779px){:host([place=sides]) .col.one{gap:16px}.song{grid-template-columns:60px minmax(0,1fr)}.cover{width:60px;height:60px}}
    .who-plays{display:flex;flex-wrap:wrap;gap:0 16px}.who-plays button{min-height:44px;font-size:15px;color:#c3d3e2;text-shadow:0 1px 8px rgba(0,8,18,.9)}.who-plays button[aria-pressed=true]{color:#fff;text-decoration:underline;text-decoration-color:rgb(195,166,255);text-decoration-thickness:2px;text-underline-offset:7px}
    :host(:not([place=sides])) .under{position:absolute;display:grid;gap:12px;pointer-events:auto;overflow-y:auto;scrollbar-width:none}
    :host([place=sheet]) .under{left:50%;transform:translateX(-50%);width:min(620px,calc(100% - 36px));bottom:calc(16px + env(safe-area-inset-bottom,0px));max-height:52%}
    :host([place=left]) .under{left:20px;top:14px;bottom:14px;width:290px;align-content:start}
    :host([place=sheet])::before{content:"";position:absolute;inset:auto 0 0;height:62%;background:linear-gradient(transparent,rgba(3,12,22,.72) 34%)}
    :host(:not([place=sides])) .col{position:static;width:auto;gap:12px}:host(:not([place=sides])) .title{display:flex;justify-content:space-between;align-items:baseline;gap:10px}
    :host(:not([place=sides])) h2{font-size:26px}:host(:not([place=sides])) .who{margin:0;text-align:right}:host(:not([place=sides])) .set.pair{grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:7px 12px}:host(:not([place=sides])) .set.pair .lamps{grid-column:1/-1}
    :host(:not([place=sides])) .fill{height:52px}:host(:not([place=sides])) .fill.small{height:46px}
    :host([folds]) .under{gap:10px;grid-template-rows:auto;grid-auto-rows:auto;max-height:62%;overscroll-behavior:contain}:host([folds])::before{height:calc(var(--high,240px) + 130px);transition:height .35s cubic-bezier(.2,.8,.2,1)}
    :host([folds]) .head{touch-action:none;cursor:grab}.grab{display:grid;place-items:center;width:100%;height:44px;margin:-14px 0 -8px;touch-action:none}.grab i{width:44px;height:4px;border-radius:2px;background:#dbe7f2;opacity:.65}
    .sides{display:flex;align-items:center;justify-content:space-between;gap:8px}.sides>button:not(.grab){display:flex;align-items:center;gap:5px;min-width:0;min-height:44px;font-size:14px;color:#dbe7f2;text-shadow:0 1px 8px rgba(0,8,18,.9)}.sides>button:not(.grab):last-child{justify-content:flex-end;text-align:right}.sides span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sides svg{flex:none}
    :host([place=sides]) .sides{justify-content:flex-start;gap:20px;margin:4px 0 -14px}:host(:not([place=sides])) .sides>button:not(.grab){flex:1 1 0}
    :host([folds]) .sides{margin:-14px 0 -6px}.sides .grab{flex:0 0 72px;margin:0}@media(hover:hover){.sides>button:not(.grab):hover{color:#fff}}
    .under.folded,.under.folded *{touch-action:none}
    .peeks{display:flex;justify-content:space-between;gap:16px}.peek{display:flex;align-items:center;gap:8px;min-width:0;min-height:44px;font-size:15px;text-shadow:0 1px 8px rgba(0,8,18,.9)}.peek svg{flex:none;color:rgb(var(--c))}.peek span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    @media(prefers-reduced-motion:reduce){.col>*{animation:none}}@media(prefers-reduced-motion:reduce){:host([folds])::before{transition:none}}/* A setting: its name, its state and its value on one line, its bar under them, with nothing written on it. */
:host([place=sides]){--col:300px}
:host{--t2:#c9dbeb;--ink:0 1px 10px rgba(0,8,18,.9),0 0 2px rgba(0,8,18,.75);font-size:15px;font-variant-numeric:lining-nums}
:host([place=sides])::before,:host([place=sides])::after{display:none!important}
h2{font:600 28px/1.15 var(--mp-serif)!important;letter-spacing:-.015em;text-shadow:var(--ink)}:host(:not([place=sides])) h2{font-size:26px!important}
.who{font-size:15px;color:var(--t2);text-shadow:var(--ink)}
.sides>button:not(.grab){font-size:15px;color:var(--t2);text-shadow:var(--ink)}
.set{gap:2px}.setting{display:grid;gap:0;min-width:0}
.cap{display:flex;align-items:baseline;justify-content:space-between;gap:12px;line-height:1.4;text-shadow:var(--ink)}.cap span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--t2)}.cap strong{font-weight:600;color:#f4f9ff;margin-right:9px}.cap b{flex:none;font-weight:600;font-variant-numeric:tabular-nums lining-nums}
.fill,.fill.small,:host(:not([place=sides])) .fill,:host(:not([place=sides])) .fill.small{height:44px;border-radius:12px;background:none;box-shadow:none;overflow:visible;padding:0;display:block}
.fill::before{content:"";position:absolute;inset:7px 0;border-radius:10px;background:rgba(150,196,236,.13);box-shadow:inset 0 0 0 1px rgba(191,225,255,.24)}
.fill{container-type:inline-size}.fill i{inset:7px auto 7px 0;min-width:3px;--end:max(0px,calc(10px - (100cqw - 100%)));border-radius:10px var(--end) var(--end) 10px/10px;overflow:hidden;background:linear-gradient(90deg,rgba(var(--c),.42),rgba(var(--c),.86));box-shadow:none}
.fill i::after{content:"";position:absolute;right:0;top:0;bottom:0;width:3px;background:#fff}.fill i.none{min-width:0;width:0!important}.fill i.none::after{display:none}.fill.tap i::after{display:none}
.fill:is(.none-yet)::before{opacity:.7}
.shut{grid-template-columns:minmax(0,1fr) 56px;gap:14px;align-items:end}.pane{width:56px;height:56px;margin-bottom:5px}
.acts{display:grid;grid-template-columns:repeat(3,auto);justify-content:space-between;margin:0}.act{padding:0;gap:8px;text-shadow:var(--ink)}
.more{text-decoration:none;color:#f4f9ff;gap:8px;text-shadow:var(--ink)}.more::after{content:"";width:6px;height:6px;border:solid currentColor;border-width:1.5px 1.5px 0 0;rotate:45deg;opacity:.75;flex:none;margin-right:3px}.more[aria-expanded=false]::after{rotate:135deg;translate:0 -2px}.more[aria-expanded=true]::after{rotate:-45deg;translate:0 2px}
.lamps{gap:4px;padding-top:4px}.air{font-size:13px;color:var(--t2);text-shadow:var(--ink)}
.who-plays button{color:var(--t2);text-shadow:var(--ink)}.who-plays button[aria-pressed=true]{font-weight:600;text-underline-offset:8px}
.song{margin-top:8px}.song b{font-size:17px}.song small{font-size:15px;color:var(--t2)}
.wires path{stroke-width:1;opacity:.5}.wires circle{r:3px;filter:none}
.peek{font-size:15px}
:host(:not([place=sides])) .play{margin-bottom:6px}
/* « Lampe par lampe » stands under its bar, as « Volet par volet » does: every bar has the same length. */
:host(:not([place=sides])) .set.pair{grid-template-columns:minmax(0,1fr)}
/* Lying tablet: two columns under the room, so that every setting is seen without scrolling. */
@media(min-width:1000px){:host([place=sheet]:not([folds])) .under{width:min(1000px,calc(100% - 72px));grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 56px;align-items:start;grid-template-rows:auto auto auto 1fr}
:host([place=sheet]:not([folds])) .under>.head{grid-column:1/-1}
:host([place=sheet]:not([folds])) .under>.set{grid-column:1;grid-row:3/span 2}
:host([place=sheet]:not([folds])) .under>[data-from=light]{grid-row:2}
:host([place=sheet]:not([folds])) .under>[data-from=cover]{grid-column:2;grid-row:2/span 2}
:host([place=sheet]:not([folds])) .under>[data-from=heat]{grid-column:2;grid-row:4}
:host([place=sheet]:not([folds])) .under:not(:has([data-from=light]))>.set:not([data-from]){grid-row:2/span 3}
:host([place=sheet]:not([folds])) .under:not(:has([data-from=cover]))>[data-from=heat]{grid-row:2/span 2}
:host([place=sheet]:not([folds])) .under:not(:has([data-from=light],.set:not([data-from])))>[data-from=cover]{grid-column:1}
:host([place=sheet]:not([folds])) .under:not(:has([data-from=light],.set:not([data-from]))):has([data-from=cover])>[data-from=heat]{grid-row:2/span 2}
:host([place=sheet]:not([folds])) .under:not(:has([data-from=cover],[data-from=heat]))>.set:not([data-from]){grid-column:2;grid-row:2/span 3}}
/* The sheet of a phone, open: what goes on under its edges fades there instead of being cut. */
.under.open{padding-bottom:22px;-webkit-mask-image:linear-gradient(#000 calc(100% - 26px),transparent);mask-image:linear-gradient(#000 calc(100% - 26px),transparent)}
.under.open[data-slid]{-webkit-mask-image:linear-gradient(transparent,#000 26px,#000 calc(100% - 26px),transparent);mask-image:linear-gradient(transparent,#000 26px,#000 calc(100% - 26px),transparent)}
`;
  room?: SpatialRoom;
  states: Record<string, HAState> = {};
  unit = '°C';
  /** Who is in the room, in words; empty when nothing tells it. */
  who = '';
  place: RoomPlace = 'sides';
  /** On a phone, only the first setting and a line on the others show until the sheet is slid up. */
  folds = false;
  /** The names of the rooms on each side, reached by a slide or a touch. */
  beside?: { before: string; after: string };
  private way = 0;
  still = false;
  private unfolded = false;
  private swipe?: { pointer: number; x: number; y: number; on: boolean; side: boolean; dy: number; at: number };
  private swiped = false;
  /** The name of an equipment, without that of its room. */
  label: (id: string) => string = id => id;
  send: (domain: string, service: string, data: Record<string, unknown>) => void = () => undefined;
  spots?: () => RoomSpots | undefined;
  /** The picture of what a player plays, when there is one to show. */
  art: (id: string) => string | undefined = () => undefined;
  /** Changes with the pictures: they arrive after the room is drawn. */
  artwork = 0;
  /** The players of the room Nexus Music can open. */
  players: readonly string[] = [];
  private player = '';
  private lamps = false;
  private shades = false;
  private drafts: ReadonlyMap<string, number> = new Map();
  private size?: ResizeObserver;
  private held?: { key: string; pointer: number; x: number; from: number; moved: boolean; value: number };

  connectedCallback() { super.connectedCallback(); this.size = new ResizeObserver(() => { this.follow(); this.dispatchEvent(new CustomEvent('room-size', { detail: this.renderRoot.querySelector<HTMLElement>('.under')?.offsetHeight ?? 0 })); }); }
  disconnectedCallback() { super.disconnectedCallback(); this.size?.disconnect(); }
  protected willUpdate(changed: Map<string, unknown>) { if (changed.has('room') && (changed.get('room') as SpatialRoom | undefined)?.id !== this.room?.id) { this.lamps = this.shades = this.unfolded = false; this.swipe = undefined; this.player = ''; this.drafts = new Map(); this.held = undefined; } }
  protected updated() { if (this.way) this.arrive(); this.size?.disconnect(); for (const el of this.renderRoot.querySelectorAll('.under,.col')) this.size?.observe(el); this.follow(); }

  private step(way: number) { this.dispatchEvent(new CustomEvent('room-step', { detail: way })); }
  /** The next room comes in from the side it stands on. */
  comeFrom(way: number) { this.way = way; }
  private arrive() {
    const way = this.way; this.way = 0; if (!way || this.still || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    for (const el of this.renderRoot.querySelectorAll<HTMLElement>('.under,.col')) el.animate([{ opacity: 0, translate: `${way * 44}px 0` }, { opacity: 1, translate: '0 0' }], { duration: 520, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }
  private sides(middle: TemplateResult | typeof nothing = nothing) {
    const beside = this.beside; if (!beside) return middle;
    return html`<div class="sides"><button aria-label=${tr('Pièce précédente : {name}', { name: beside.before })} @click=${() => this.step(-1)}>${mpIcon('back', 15)}<span>${beside.before}</span></button>${middle}<button aria-label=${tr('Pièce suivante : {name}', { name: beside.after })} @click=${() => this.step(1)}><span>${beside.after}</span>${mpIcon('arrow', 15)}</button></div>`;
  }

  /** The sheet opens or folds from where it stood: its height changes once, only its picture slides. */
  private async unfold(open: boolean, to = '') {
    const sheet = this.renderRoot.querySelector<HTMLElement>('.under'); if (!sheet) return;
    const from = sheet.getBoundingClientRect().top; sheet.style.translate = '';
    this.unfolded = open; if (!open) this.lamps = this.shades = false;
    await this.updateComplete;
    if (!open) sheet.scrollTop = 0; else if (to) sheet.querySelector(`[data-part="${to}"]`)?.scrollIntoView({ block: 'nearest' });
    const gap = from - sheet.getBoundingClientRect().top;
    if (gap && !this.still && !matchMedia('(prefers-reduced-motion: reduce)').matches) sheet.animate([{ translate: `0 ${gap}px` }, { translate: '0 0' }], { duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }
  /** Folded, the whole sheet is slid up; open, it is slid down by its head, the rest scrolls. */
  private swipeDown = (e: PointerEvent) => {
    this.swiped = false;
    if (!this.folds || e.button || !e.isPrimary || this.unfolded && !(e.target as Element).closest('.head')) return;
    this.swipe = { pointer: e.pointerId, x: e.clientX, y: e.clientY, on: false, side: false, dy: 0, at: e.timeStamp };
  };
  private swipeMove = (e: PointerEvent) => {
    const swipe = this.swipe; if (!swipe || swipe.pointer !== e.pointerId) return;
    const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y;
    if (!swipe.on) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 10) return;
      // A setting slid sideways keeps the gesture; sliding up over one never switches it.
      if (this.held?.moved || Math.abs(dx) >= Math.abs(dy)) {
        if (this.held || !this.beside || !(e.target as Element).closest('.head,.peeks')) { this.swipe = undefined; return; }
        swipe.side = true;
      }
      swipe.on = this.swiped = true; this.held = undefined; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    }
    if (swipe.side) { swipe.dy = dx; (e.currentTarget as HTMLElement).style.translate = `${(dx * .35).toFixed(1)}px 0`; return; }
    swipe.dy = dy; const way = this.unfolded ? 1 : -1;
    (e.currentTarget as HTMLElement).style.translate = `0 ${(dy * way > 0 ? Math.max(-46, Math.min(90, dy * .5)) : dy * .1).toFixed(1)}px`;
  };
  private swipeUp = (e: PointerEvent) => {
    const swipe = this.swipe; if (!swipe || swipe.pointer !== e.pointerId) return;
    this.swipe = undefined; if (!swipe.on) return;
    if (swipe.side) { (e.currentTarget as HTMLElement).style.translate = ''; if (e.type !== 'pointercancel' && Math.abs(swipe.dy) > 44) this.step(swipe.dy < 0 ? 1 : -1); return; }
    void this.unfold(e.type === 'pointercancel' ? this.unfolded : this.unfolded ? swipe.dy < 36 : swipe.dy < -36);
  };
  /** The browser must not take the slide for a scroll of its own: it would swallow the touch that follows. */
  private swipeTouch = (e: Event) => { if (e.cancelable && (this.swipe || this.held?.moved || this.folds && !this.unfolded)) e.preventDefault(); };
  /** The touch that ends a slide presses nothing. */
  private swipeClick = (e: Event) => { if (this.swiped) { this.swiped = false; e.preventDefault(); e.stopPropagation(); } };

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
  /** The covers of the room: how far they are open, drawn on a window, and the three gestures of a wall switch. */
  private coverCard() {
    const ids = this.covers, known = ids.filter(id => available(this.states[id])), fill = { ...this.coversFill(), name: tr('Volets') };
    const act = (service: 'open_cover'|'close_cover'|'stop_cover', to?: number) => {
      const can = known.filter(id => canCover(this.states[id], service)), placed = to === undefined ? [] : known.filter(id => !can.includes(id) && canCover(this.states[id], 'set_cover_position'));
      const target = (list: string[]) => list.length === 1 ? list[0] : list;
      return can.length || placed.length ? () => { if (can.length) this.send('cover', service, { entity_id: target(can) }); if (placed.length) this.send('cover', 'set_cover_position', { entity_id: target(placed), position: to }); } : undefined;
    };
    const button = (icon: MPIconName, label: string, run?: () => void) => html`<button class="act" ?disabled=${!run} @click=${run}>${mpIcon(icon, 18)}${label}</button>`;
    const stop = act('stop_cover');
    return html`<div class="shut">${this.bar(fill)}${this.pane(fill.at)}</div>
      <div class="acts" style=${`--c:${SHADE}`} role="group" aria-label=${tr('Volets')}>${button('up', tr('Ouvrir'), act('open_cover', 100))}${stop ? button('stop', tr('Arrêter'), stop) : nothing}${button('down', tr('Fermer#cover'), act('close_cover', 0))}</div>`;
  }
  /** A window whose slats stand where the covers do. */
  private pane(open: number) {
    return html`<svg class="pane" viewBox="0 0 58 58" aria-hidden="true"><defs><clipPath id="glass"><rect x="3" y="3" width="52" height="52" rx="8"/></clipPath><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd0ff" stop-opacity=".5"/><stop offset="1" stop-color="#ffd9a0" stop-opacity=".4"/></linearGradient></defs>
      <g clip-path="url(#glass)"><rect x="3" y="3" width="52" height="52" fill="url(#sky)"/><path d="M29 3v52" stroke="#e8f6ff" stroke-opacity=".5"/><g class="slats" style=${`transform:translateY(${(-52 * open / 100).toFixed(1)}px)`}><rect x="3" y="3" width="52" height="52" fill="#0d2438" fill-opacity=".94"/>${[0, 1, 2, 3, 4, 5, 6, 7].map(i => svg`<path d="M4 ${9.2 + i * 6.5}h50" stroke="#a9d8ff" stroke-width="1.3" stroke-opacity=".75"/>`)}</g></g>
      <rect x="3" y="3" width="52" height="52" rx="8" fill="none" stroke="#d5eaff" stroke-opacity=".6"/></svg>`;
  }
  /** What plays in the room, its commands, its volume, and the way to all the music. */
  private soundCard(ids: string[], wide: boolean) {
    const id = ids.includes(this.player) ? this.player : ids.find(p => mediaPlaying(this.states[p])) ?? ids.find(p => mediaOn(this.states[p])) ?? ids[0]!, s = this.states[id]!, a = s.attributes, on = mediaOn(s), playing = mediaPlaying(s);
    const name = this.label(id), title = String((on && a.media_title) || '') || (on && nowPlaying(s)) || name, by = on ? String(a.media_artist ?? a.media_series_title ?? a.app_name ?? a.source ?? '') : '', picture = on ? this.art(id) : undefined;
    // A player that was just commanded keeps the card, even paused while another one plays.
    const media = (service: string) => () => { this.player = id; this.send('media_player', service, { entity_id: id }); };
    const button = (icon: MPIconName, label: string, run: (() => void) | undefined, size = 26, main = false) => html`<button class=${`act ${main ? 'main' : ''}`} aria-label=${label} title=${label} ?disabled=${!run} @click=${run}>${mpIcon(icon, size)}</button>`;
    const lead = !on && canMedia(s, 'turn_on') ? button('power', tr('Allumer'), media('turn_on'), 30, true) : button(playing ? 'pause' : 'play', playing ? tr('Pause') : tr('Lecture'), canMedia(s, playing ? 'pause' : 'play') ? media(playing ? 'media_pause' : 'media_play') : undefined, 34, true);
    const music = this.players.includes(id) ? html`<button class="more" style=${`--c:${SOUND}`} @click=${() => this.dispatchEvent(new CustomEvent('room-music', { detail: id }))}>${mpIcon('music', 17)}Nexus Music</button>` : nothing;
    return html`${wide ? html`<h3>${tr('Médias')}${music}</h3>` : nothing}${ids.length > 1 || !wide ? html`<div class="who-plays" role="group" aria-label=${tr('Lecteurs')}>${ids.length > 1 ? ids.map(p => html`<button aria-pressed=${p === id} @click=${() => { this.player = p; }}>${this.label(p)}</button>`) : nothing}${wide ? nothing : music}</div>` : nothing}
      <div class="play"><button class="song" aria-label=${tr('Détails de {name}', { name })} @click=${() => this.open(id)}><span class="cover ${playing ? 'on' : ''}">${mpIcon(entityIcon(id, s), 30)}${picture ? html`<img src=${picture} alt="" @error=${(e: Event) => { (e.target as HTMLElement).hidden = true; }}>` : nothing}</span><span><b>${title}</b><small>${by || (title === name ? available(s) ? on ? tr('Rien en lecture') : tr('Éteint') : tr('Indisponible') : name)}</small></span></button>
      <div class="deck" style=${`--c:${SOUND}`} role="group" aria-label=${name}>${button('previous', tr('Précédent'), on && canMedia(s, 'previous_track') ? media('media_previous_track') : undefined)}${lead}${button('next', tr('Suivant'), on && canMedia(s, 'next_track') ? media('media_next_track') : undefined)}</div></div>
      ${on && canMedia(s, 'volume_set') && mediaVolume(s) !== undefined ? this.bar(this.soundFill(id), true) : nothing}`;
  }
  private soundFill(id: string): Fill {
    const s = this.states[id]!, at = this.drafts.get(id) ?? mediaVolume(s) ?? 0, muted = s.attributes.is_volume_muted === true;
    return { key: id, label: tr('Volume {name}', { name: this.label(id) }), text: muted ? tr('Son coupé') : tr('Volume'), value: this.percent(at), tone: SOUND, at, min: 0, max: 100, step: 5, set: value => { this.send('media_player', 'volume_set', { entity_id: id, volume_level: value / 100 }); this.keep(new Map([[id, value]])); }, tap: canMedia(s, 'volume_mute') ? () => this.send('media_player', 'volume_mute', { entity_id: id, is_volume_muted: !muted }) : undefined };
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
    const style = `--c:${f.tone}`, inside = html`<i class=${share ? '' : 'none'} style=${`width:${(share * 100).toFixed(2)}%`}></i>`, cap = html`<div class="cap"><span>${f.name ? html`<strong>${f.name}</strong>` : nothing}${f.text}</span><b>${f.value}</b></div>`, look = `fill ${small ? 'small' : ''} ${f.off ? 'off' : ''} ${f.set ? '' : 'tap'}`;
    const cancel = () => { const held = this.held; this.held = undefined; if (held?.moved) { const next = new Map(this.drafts); for (const id of show(held.value).keys()) next.delete(id); this.drafts = next; } };
    return f.set
      ? html`<div class="setting">${cap}<div class=${look} role="slider" tabindex="0" aria-label=${f.label} aria-disabled=${!!f.off} aria-valuemin=${f.min} aria-valuemax=${f.max} aria-valuenow=${Math.round(at * 10) / 10} aria-valuetext=${f.value || f.text} style=${style} @pointerdown=${down} @pointermove=${move} @pointerup=${up} @pointercancel=${cancel} @keydown=${key}>${inside}</div></div>`
      : html`<div class="setting">${cap}<button class=${look} style=${`${style};width:100%`} aria-label=${`${f.label} : ${[f.text, f.value].filter(Boolean).join(' ')}`} ?disabled=${f.off} @click=${() => f.tap?.()}>${inside}</button></div>`;
  }

  private sheet(title: TemplateResult, parts: [string, TemplateResult | typeof nothing][], climates: string[], players: string[]) {
    const shown = parts.filter(([, part]) => part !== nothing), name = this.room!.name;
    if (!this.folds || shown.length < 2) return html`<section class="under" aria-label=${name} @pointerdown=${this.swipeDown} @pointermove=${this.swipeMove} @pointerup=${this.swipeUp} @pointercancel=${this.swipeUp} @touchmove=${{ handleEvent: this.swipeTouch, passive: false }} @click=${{ handleEvent: this.swipeClick, capture: true }}><div class="head">${this.sides()}${title}</div>${shown.map(([, part]) => part)}</section>`;
    const open = this.unfolded, rest = shown.slice(1).map(([kind]) => kind);
    const peek = (kind: string) => {
      const heat = kind === 'heat' ? this.heatFill(climates[0]!) : undefined, cover = kind === 'cover' ? this.coversFill() : undefined, on = players.find(id => mediaPlaying(this.states[id])), s = on ? this.states[on] : undefined;
      const [icon, tone, what, text]: [MPIconName, string, string, string] = heat ? ['thermo', heat.tone, tr('Température'), heat.value || heat.text] : cover ? ['shutter', SHADE, tr('Volets'), cover.text] : ['music', SOUND, tr('Médias'), s ? String(s.attributes.media_title || '') || nowPlaying(s) || tr('En lecture') : tr('Médias')];
      return html`<button class="peek" style=${`--c:${tone}`} aria-label=${text === what ? what : `${what} : ${text}`} @click=${() => void this.unfold(true, kind)}>${mpIcon(icon, 20)}<span>${text}</span></button>`;
    };
    return html`<section class="under ${open ? 'open' : 'folded'}" @scroll=${(e: Event) => { const sheet = e.currentTarget as HTMLElement; sheet.toggleAttribute('data-slid', sheet.scrollTop > 4); }} aria-label=${name} @pointerdown=${this.swipeDown} @pointermove=${this.swipeMove} @pointerup=${this.swipeUp} @pointercancel=${this.swipeUp} @touchmove=${{ handleEvent: this.swipeTouch, passive: false }} @click=${{ handleEvent: this.swipeClick, capture: true }}>
      <div class="head">${this.sides(html`<button class="grab" aria-expanded=${open} aria-label=${open ? tr('Moins de réglages') : tr('Plus de réglages')} @click=${() => void this.unfold(!open)}><i></i></button>`)}${title}</div>
      ${shown[0]![1]}${open ? shown.slice(1).map(([kind, part]) => html`<div data-part=${kind}>${part}</div>`) : html`<div class="peeks">${rest.map(peek)}</div>`}</section>`;
  }

  protected render() {
    const room = this.room; if (!room) return nothing;
    const ids = roomEntityIds(room), sauna = isSaunaRoom(room, this.states), light = this.lightFills(), climates = sauna ? [] : ids.filter(id => id.startsWith('climate.') && this.states[id]), covers = this.covers, players = ids.filter(id => id.startsWith('media_player.') && this.states[id]);
    const reading = sauna ? undefined : roomTemperature(room, this.states, this.unit), wide = this.place === 'sides', brief = this.folds && !this.unfolded && !!light.total && climates.length + covers.length + players.length > 0;
    const humid = ids.map(id => this.states[id]).find(s => s?.attributes.device_class === 'humidity' && available(s)), dry = finite(humid?.state);
    // The air of the room stands over its thermostat; without one, or on a phone where nothing stands over it, under the name.
    const air = reading ? `${this.number(reading.value)} ${this.unit}` : '', sub = [this.who, !this.who && air && (!wide || !climates.length) ? wide ? `${air} ${tr('dans la pièce')}` : air : '', this.who || dry === undefined ? '' : tr('{n} % d’humidité', { n: this.number(dry, 0) })].filter(Boolean).join(wide ? ', ' : ' · ');
    const title = html`<div class="title"><h2>${room.name}</h2>${sub ? html`<p class="who">${sub}</p>` : nothing}${wide ? this.sides() : nothing}</div>`;
    const lights = light.total ? html`<div class="set ${light.total > 1 && !brief ? 'pair' : ''}" data-from="light">${this.bar({ ...light.room, name: tr('Lumière'), text: light.total > 1 ? tr('{on} sur {total}', { on: light.on, total: light.total }) : light.room.text })}
      ${light.total > 1 && !brief ? html`<button class="more" aria-expanded=${this.lamps} @click=${() => { this.lamps = !this.lamps; }}>${tr('Lampe par lampe')}</button>${this.lamps ? html`<div class="lamps">${repeat(light.each, f => f.key, f => this.bar(f, true))}</div>` : nothing}` : nothing}</div>` : nothing;
    const heat = climates.length ? html`<div class="set" data-from="heat">${climates.map(id => this.bar({ ...this.heatFill(id), name: tr('Température') }))}${wide && air ? html`<span class="air">${air} ${tr('dans la pièce')}</span>` : nothing}</div>` : nothing;
    const shade = covers.length ? html`<div class="set" data-from="cover">${this.coverCard()}
      ${covers.length > 1 ? html`<button class="more" aria-expanded=${this.shades} @click=${() => { this.shades = !this.shades; }}>${tr('Volet par volet')}</button>${this.shades ? html`<div class="lamps">${repeat(covers, id => id, id => this.bar(this.coverFill(id), true))}</div>` : nothing}` : nothing}</div>` : nothing;
    const sound: TemplateResult | typeof nothing = players.length ? html`<div class="set">${this.soundCard(players, wide)}</div>` : nothing;
    const wires = wide ? html`<svg class="wires" aria-hidden="true">${['light', 'heat', 'cover'].map(to => svg`<g data-to=${to} style="display:none"><path></path><circle r="3.5"></circle></g>`)}</svg>` : nothing;
    return wide ? html`${wires}<section class="col one" aria-label=${room.name} @animationend=${() => this.follow()}>${title}${lights}${sound}</section><div class="col two" @animationend=${() => this.follow()}>${shade}${heat}</div>`
      : this.sheet(title, [['light', lights], ['heat', heat], ['cover', shade], ['sound', sound]], climates, players);
  }
}
defineElement('mp-nexus-room', MPNexusRoom);
declare global { interface HTMLElementTagNameMap { 'mp-nexus-room': MPNexusRoom } }
