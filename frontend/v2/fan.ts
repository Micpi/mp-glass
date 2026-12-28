import { LitElement, css, html, nothing, svg } from 'lit';
import { repeat } from 'lit/directives/repeat.js';
import { mpIcon, type MPIconName } from '../icons';
import { tr } from '../i18n';
import { defineElement } from '../registry';

export interface FanItem { id: string; name: string; icon: MPIconName; rgb: string; note?: string; /** It opens on closer places when touched again. */ deep?: boolean }
const PEEK_MS = 340;

/**
 * The scenes that came out of the sphere, standing on an arc above it. The host sits at the centre of the sphere. When they do not
 * all fit, the arc turns under the finger. Kept under the finger, a scene is shown on the house before it runs.
 */
export class MPNexusFan extends LitElement {
  static properties = { items: { attribute: false }, chosen: {}, also: { attribute: false }, peeking: {}, tag: {}, reach: { type: Number }, rise: { type: Number }, phone: { type: Boolean }, still: { type: Boolean }, plain: { type: Boolean }, turn: { type: Number }, side: { type: Number }, wide: { type: Number }, axis: {}, at: { state: true } };
  static styles = css`
    :host{position:absolute;left:50%;width:0;height:0;color:#eef6ff;text-shadow:0 1px 8px rgba(0,8,20,.95),0 0 2px rgba(0,8,20,.85);font-family:inherit}
    svg.way{position:absolute;left:0;top:0;width:1px;height:1px;overflow:visible;pointer-events:none;transition:opacity .3s}
    .band{pointer-events:stroke;touch-action:none;cursor:grab}
    :host([data-peek]) svg.way{opacity:.35}
    button{position:absolute;left:0;top:0;display:grid;grid-template-columns:100%;justify-items:center;align-content:start;width:var(--wide);margin:-34px 0 0 calc(var(--wide) / -2);padding:0;border:0;background:none;color:inherit;font:inherit;text-shadow:inherit;cursor:pointer;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;transform:translate(var(--x),var(--y)) scale(var(--s,1));transform-origin:50% 34px;opacity:var(--o,1);transition:opacity .25s}
    :host(:not([data-turning])) button{transition:opacity .25s,transform .35s cubic-bezier(.2,.8,.3,1)}
    button.out{animation:out .5s cubic-bezier(.16,.9,.3,1) backwards;animation-delay:calc(var(--i) * 38ms)}
    @keyframes out{from{transform:translate(0,0) scale(.15);opacity:0}}
    .sign{position:relative;display:grid;place-items:center;width:68px;height:68px}
    .sign::before{content:"";position:absolute;inset:-38px;border-radius:50%;background:radial-gradient(closest-side,rgba(var(--rgb),.46),rgba(var(--rgb),.14) 48%,transparent);transition:scale .3s,opacity .3s;pointer-events:none}
    .sign>*{position:relative;scale:1.55;filter:drop-shadow(0 0 5px rgb(var(--rgb)));transition:scale .3s}
    b{font-size:17px;font-weight:500;line-height:1.2;max-width:100%;overflow-wrap:break-word;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;padding:0 2px}
    small{white-space:nowrap;font-size:13.5px;line-height:1.25;color:#c9dbec;margin-top:2px}
    button.hot b{font-size:19px;font-weight:600}button.hot .sign>*{scale:1.95}button.hot .sign::before{scale:1.3}
    button:is(:hover,:focus-visible) .sign::before{scale:1.25}button:focus-visible{outline:none}button:focus-visible b{text-decoration:underline;text-underline-offset:4px}
    :host([data-peek]) button:not(.peek){opacity:calc(var(--o,1) * .28)}button.peek .sign>*{scale:2.05}button.peek .sign::before{scale:1.45}
    :host([phone]) .sign{width:60px;height:60px}:host([phone]) button{margin-top:-30px;transform-origin:50% 30px}:host([phone]) .sign>*{scale:1.3}:host([phone]) .sign::before{inset:-26px}:host([phone]) button:is(.hot,.peek) .sign>*{scale:1.65}:host([phone]) b{font-size:15px}:host([phone]) button.hot b{font-size:16px}:host([phone]) small{font-size:13px}
 :host([plain]) .sign::before{opacity:.55}:host([plain]) button:is(.hot,:hover) .sign::before{opacity:1}:host([plain]) .sign>*{scale:1.2}:host([plain]) button.hot .sign>*{scale:1.45}b i{display:inline-grid;vertical-align:-2px;margin-left:4px;opacity:.8}
    :host(.back) button:not(.hot){opacity:calc(var(--o,1) * .3)}:host(.back) svg.way{opacity:.3}:host([plain]) b{text-wrap:balance}:host([plain]) small{font-variant-numeric:tabular-nums lining-nums}
    @media(prefers-reduced-motion:reduce){button,:host(:not([data-turning])) button{animation:none;transition:none}}
    :host([still]) button{animation:none!important;transition:none!important}b{font-size:15px;font-weight:600}small{font-size:13px;color:#c9dbeb}button.hot b{font-size:17px;font-weight:600}
.sign::before{background:radial-gradient(closest-side,rgba(var(--rgb),.34),rgba(var(--rgb),.1) 50%,transparent)}
:host([phone]) b{font-size:13px}:host([phone]) button.hot b{font-size:15px}:host([phone]) small{font-size:13px}
`;
  items: FanItem[] = [];
  /** The scene put forward, and why. */
  chosen = '';
  /** The others taken along with it. */
  also: readonly string[] = [];
  tag = '';
  peeking = '';
  reach = 340;
  rise = 236;
  phone = false;
  still = false;
  /** A choice rather than scenes: nothing is shown on the house by holding, and a touch is a touch however long. */
  plain = false;
  /** The degrees between two signs, how many stand in sight on each side of the middle, and the width of each; 0 for those of the scenes. */
  turn = 0;
  side = 2;
  wide = 0;
  /** The sign that stands straight above the sphere, whatever stands on each side. */
  axis = '';
  private at = 0;
  private met = '';
  private hold?: { pointer: number; id: string; x: number; y: number; at: number; turning: boolean; peek: boolean };
  private timer = 0;
  private used = false;

  private get step() { return this.turn || (this.phone ? 36 : 32.5); }
  /** The sign under a finger that came from the sphere, measured from its centre. */
  hit(x: number, y: number, within: number): { id: string; x: number; y: number } | undefined {
    let best: { id: string; x: number; y: number } | undefined, near = within;
    this.items.forEach((item, i) => { if (this.turns && Math.abs(i - this.at) > this.side + .2) return; const p = this.spot(i - this.at), far = Math.hypot(p.x - x, p.y - y); if (far < near) { near = far; best = { id: item.id, ...p }; } });
    return best;
  }
  private get turns() { return this.items.length > this.side * 2 + 1; }
  disconnectedCallback() { super.disconnectedCallback(); clearTimeout(this.timer); this.hold = undefined; }
  protected willUpdate(changed: Map<string, unknown>) {
    const ids = this.items.map(i => i.id).join('|');
    if (changed.has('items') && ids !== this.met) { this.met = ids; const middle = this.items.findIndex(i => i.id === (this.axis || this.chosen)), half = (this.items.length - 1) / 2; this.at = this.turns ? middle < 0 ? Math.floor(half) : middle : this.axis && middle >= 0 ? middle : this.phone && !this.plain ? Math.floor(half) : half; }
  }
  protected updated() { this.toggleAttribute('phone', this.phone); this.toggleAttribute('still', this.still); this.toggleAttribute('plain', this.plain); this.toggleAttribute('data-peek', !!this.peeking); }
  private limit(at: number) { return Math.max(0, Math.min(this.items.length - 1, at)); }
  private spot(u: number) { const a = (u * this.step - 90) * Math.PI / 180; return { x: Math.cos(a) * this.reach, y: Math.sin(a) * this.rise }; }
  private tell(name: string, detail: string) { this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true })); }
  private peek(id: string) { if (id !== this.peeking) this.tell('fan-peek', id); }

  private down = (e: PointerEvent) => {
    this.used = false; if (e.button || !e.isPrimary) return;
    // Between two scenes the arc is taken too; it only turns.
    const id = (e.currentTarget as HTMLElement).dataset.id ?? '';
    this.hold = { pointer: e.pointerId, id, x: e.clientX, y: e.clientY, at: this.at, turning: false, peek: false };
    clearTimeout(this.timer); if (!this.plain) this.timer = window.setTimeout(() => { if (this.hold && id) { this.hold.peek = this.used = true; this.peek(id); } }, PEEK_MS);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  private move = (e: PointerEvent) => {
    const hold = this.hold; if (!hold || hold.pointer !== e.pointerId) return;
    const dx = e.clientX - hold.x, far = Math.hypot(dx, e.clientY - hold.y);
    // Slid away from the scene, the finger gives it up.
    if (hold.peek) { this.peek(far > 58 ? '' : hold.id); return; }
    if (!hold.turning && far > 9) { clearTimeout(this.timer); this.used = true; hold.turning = this.turns; this.toggleAttribute('data-turning', hold.turning); if (!hold.turning) { this.hold = undefined; return; } }
    if (hold.turning) this.at = this.limit(hold.at - dx / (this.reach * Math.sin(this.step * Math.PI / 180)));
  };
  private up = (e: PointerEvent) => {
    const hold = this.hold; clearTimeout(this.timer); if (!hold || hold.pointer !== e.pointerId) return;
    this.hold = undefined; this.removeAttribute('data-turning');
    if (hold.turning) this.at = this.limit(Math.round(this.at + (Math.abs(this.at - hold.at) > .22 ? Math.sign(this.at - hold.at) * .3 : 0)));
    else if (hold.peek) { const run = e.type === 'pointerup' && this.peeking === hold.id; this.peek(''); if (run) this.tell('fan-run', hold.id); }
    else if (!hold.id && e.type === 'pointerup') this.tell('fan-void', '');
  };
  private chosenBy = (e: MouseEvent) => { const id = (e.currentTarget as HTMLElement).dataset.id!; if (this.used && e.detail !== 0) { this.used = false; return; } this.used = false; clearTimeout(this.timer); this.peek(''); this.tell('fan-run', id); };
  /** A mouse resting on a scene shows it too: it has nothing to hold down. */
  private enter = (e: PointerEvent) => { if (this.plain || e.pointerType !== 'mouse' || this.hold) return; const id = (e.currentTarget as HTMLElement).dataset.id!; clearTimeout(this.timer); this.timer = window.setTimeout(() => this.peek(id), PEEK_MS + 120); };
  private leave = (e: PointerEvent) => { if (e.pointerType !== 'mouse' || this.hold) return; clearTimeout(this.timer); this.peek(''); };
  private focused = (i: number, e: FocusEvent) => { if (this.turns && !this.hold && (e.currentTarget as HTMLElement).matches(':focus-visible') && Math.abs(i - this.at) > this.side - .5) this.at = this.limit(i); };
  private key = (i: number, e: KeyboardEvent) => {
    const way = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!way) return;
    e.preventDefault(); this.renderRoot.querySelectorAll<HTMLElement>('button')[(i + way + this.items.length) % this.items.length]?.focus({ preventScroll: true });
  };
  protected render() {
    const seen = (i: number) => { const far = Math.abs(i - this.at); return this.turns ? Math.max(0, Math.min(1, (this.side + .6 - far) / .5)) : 1; };
    const wide = this.wide || (this.phone ? Math.min(92, this.reach * .66) : 136), edge = this.turns ? this.side + .7 : Math.max(1.2, this.at + .45, this.items.length - 1 - this.at + .45);
    const line = Array.from({ length: 41 }, (_, i) => { const p = this.spot(-edge + i * edge / 20); return `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`; }).join('');
    return html`<svg class="way" aria-hidden="true"><defs><linearGradient id="g" gradientUnits="userSpaceOnUse" x1=${-this.reach} x2=${this.reach}><stop offset="0" stop-color="#9fd6ff" stop-opacity="0"/><stop offset=".5" stop-color="#cfe9ff" stop-opacity=".7"/><stop offset="1" stop-color="#9fd6ff" stop-opacity="0"/></linearGradient></defs>
      ${this.turns ? svg`<path class="band" d=${line} fill="none" stroke="transparent" stroke-width="120" @pointerdown=${this.down} @pointermove=${this.move} @pointerup=${this.up} @pointercancel=${this.up}/>` : nothing}<path d=${line} fill="none" stroke="url(#g)" stroke-width="1.3"/>
      ${this.items.map((item, i) => { const o = seen(i); if (o < .05) return nothing; const { x, y } = this.spot(i - this.at), d = Math.hypot(x, y) || 1;
        // The grains of light each scene left on its way out.
        return svg`<g fill=${`rgb(${item.rgb})`} opacity=${o}>${Array.from({ length: 13 }, (_, k) => { const t = .36 + k * .034, off = Math.sin(k * 9.7 + i * 3) * (5.5 * (1 - t) + 1.2); return svg`<circle cx=${(x * t - y / d * off).toFixed(1)} cy=${(y * t + x / d * off).toFixed(1)} r=${(.6 + t * 1.1).toFixed(2)} opacity=${((t - .3) * .95).toFixed(2)}/>`; })}</g>`; })}</svg>
      ${repeat(this.items, item => item.id, (item, i) => { const { x, y } = this.spot(i - this.at), o = seen(i), hot = item.id === this.chosen || this.also.includes(item.id), peek = item.id === this.peeking, note = peek ? this.hold ? tr('Relâchez pour lancer') : tr('Touchez pour lancer') : hot && this.tag ? this.tag : item.note;
        return html`<button class=${`out ${hot ? 'hot' : ''} ${peek ? 'peek' : ''}`} data-id=${item.id} style=${`--wide:${wide}px;--x:${x.toFixed(1)}px;--y:${y.toFixed(1)}px;--o:${o.toFixed(2)};--rgb:${item.rgb};--i:${i};${o < .3 ? 'pointer-events:none' : ''}`}
          @pointerdown=${this.down} @pointermove=${this.move} @pointerup=${this.up} @pointercancel=${this.up} @pointerenter=${this.enter} @pointerleave=${this.leave} @click=${this.chosenBy} @contextmenu=${(e: Event) => e.preventDefault()} @focus=${(e: FocusEvent) => this.focused(i, e)} @keydown=${(e: KeyboardEvent) => this.key(i, e)}
          aria-label=${item.name} aria-pressed=${this.plain ? hot : nothing}><span class="sign">${mpIcon(item.icon, 24)}</span><b>${item.name}${item.deep && hot ? html`<i>${mpIcon('down', 13)}</i>` : nothing}</b>${note ? html`<small>${note}</small>` : nothing}</button>`; })}`;
  }
}
defineElement('mp-nexus-fan', MPNexusFan);
declare global { interface HTMLElementTagNameMap { 'mp-nexus-fan': MPNexusFan } }
