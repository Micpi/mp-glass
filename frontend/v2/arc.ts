import { LitElement, css, html, svg } from 'lit';
import { defineElement } from '../registry';

/** Behind the sphere a button is small and gone; it is whole again half a step further. */
const smooth = (t: number) => t * t * (3 - 2 * t);

/**
 * The buttons that stand on the ring around the sphere. When they do not all fit, the ring turns under the finger:
 * they follow its curve, pass behind the sphere, and come back from the other end.
 */
export class MPNexusArc extends LitElement {
  static properties = { step: { type: Number }, gap: { type: Number }, curve: { type: Number }, still: { type: Boolean }, shown: { type: Number } };
  static styles = css`
    :host{position:absolute;inset:0;display:block;pointer-events:none}
    :host([turns]){pointer-events:auto;touch-action:none;cursor:grab}
    svg{opacity:var(--way,1);transition:opacity .3s;position:absolute;left:50%;bottom:0;transform:translateX(-50%);overflow:visible;pointer-events:none;fill:none;stroke:#9fd6ff;stroke-width:1.1;-webkit-mask:linear-gradient(90deg,transparent,#000 14%,#000 38%,transparent 43%,transparent 57%,#000 62%,#000 86%,transparent);mask:linear-gradient(90deg,transparent,#000 14%,#000 38%,transparent 43%,transparent 57%,#000 62%,#000 86%,transparent)}
    .line{opacity:.6}.tick{opacity:.32}
    ::slotted(button){position:absolute!important;left:50%;bottom:0;pointer-events:auto;touch-action:none;will-change:transform}
    ::slotted([slot=orb]){z-index:2}.tick{display:none}.line{opacity:.42}
`;
  /** Between two buttons, and between the middle of the sphere and the edge of the first one. */
  step = 72;
  gap = 45;
  curve = 6e-4;
  still = false;
  /** The button in force: the ring turns to it when it stands out of sight. */
  shown = -1;
  private at = 0;
  private goal = 0;
  private speed = 0;
  private frame = 0;
  private last = 0;
  private met = false;
  private size?: ResizeObserver;
  private hold?: { pointer: number; x: number; y: number; at: number; on: boolean; trail: { x: number; t: number }[] };
  private turned = false;

  constructor() {
    super();
    this.addEventListener('pointerdown', this.down); this.addEventListener('pointermove', this.move);
    this.addEventListener('pointerup', this.up); this.addEventListener('pointercancel', this.up);
    // The browser must not take the turn for a scroll of its own, nor the end of it for a touch.
    this.addEventListener('touchmove', e => { if (this.hold && e.cancelable) e.preventDefault(); }, { passive: false });
    this.addEventListener('click', e => { if (this.turned) { this.turned = false; e.preventDefault(); e.stopPropagation(); } }, true);
    this.addEventListener('focusin', e => { const i = this.items.indexOf(e.target as HTMLElement); if (i >= 0 && !this.hold) this.see(i); });
    this.addEventListener('keydown', e => {
      const way = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0, items = this.items, i = items.indexOf(e.target as HTMLElement);
      if (way && i >= 0) { e.preventDefault(); items[(i + way + items.length) % items.length]!.focus({ preventScroll: true }); }
    });
  }
  connectedCallback() { super.connectedCallback(); this.size = new ResizeObserver(() => this.place()); this.size.observe(this); }
  disconnectedCallback() { super.disconnectedCallback(); this.size?.disconnect(); cancelAnimationFrame(this.frame); this.frame = 0; this.hold = undefined; }
  protected updated(changed: Map<string, unknown>) { if (changed.has('shown') && this.met && this.shown >= 0) this.see(this.shown); this.place(); }

  private get items() { return [...this.children].filter((el): el is HTMLElement => el instanceof HTMLElement && el.slot !== 'orb'); }
  private get quiet() { return this.still || matchMedia('(prefers-reduced-motion: reduce)').matches; }
  /** How the buttons stand for this width: their step, how many on each side, whether they turn. */
  private get seats() {
    const half = this.clientWidth / 2, count = this.items.length;
    // Two on each side is the least, a little closer on a narrow phone.
    const step = Math.min(this.step, (half - 30 - this.gap) / 1.5), side = Math.max(2, Math.floor((half - 30 - this.gap) / step + .5)), turns = count > side * 2;
    return { half, count, step, side, turns, base: (turns ? side : Math.max(1, Math.min(side, Math.ceil(count / 2)))) - .5 };
  }
  private spot(i: number, seats = this.seats) {
    const u = i - this.at - seats.base, n = seats.count;
    return seats.turns ? ((u + n / 2) % n + n) % n - n / 2 : u;
  }
  private see(i: number) {
    const seats = this.seats; if (!seats.turns || !seats.half) return;
    const spot = i - this.goal - seats.base, n = seats.count, u = ((spot + n / 2) % n + n) % n - n / 2, edge = seats.side - .5;
    if (Math.abs(u) > edge + .1) this.turnTo(this.goal + u - Math.sign(u) * edge);
  }
  private turnTo(goal: number) {
    this.goal = goal;
    if (this.quiet) { this.at = goal; this.speed = 0; this.place(); return; }
    if (!this.frame) { this.last = performance.now(); this.frame = requestAnimationFrame(this.turn); }
  }
  /** A spring without rebound, which keeps the speed the finger gave. */
  private turn = (now: number) => {
    this.frame = 0; let left = Math.min(.05, Math.max(0, (now - this.last) / 1000)); this.last = now;
    while (left > 0) { const dt = Math.min(.004, left); this.speed += (-144 * (this.at - this.goal) - 24 * this.speed) * dt; this.at += this.speed * dt; left -= dt; }
    if (Math.abs(this.at - this.goal) < .002 && Math.abs(this.speed) < .02) { this.at = this.goal; this.speed = 0; } else this.frame = requestAnimationFrame(this.turn);
    this.place();
  };
  private place() {
    const seats = this.seats, { half, step, side, count } = seats; if (!half || !count) return;
    this.toggleAttribute('turns', seats.turns);
    if (!seats.turns && (this.at || this.goal)) { cancelAnimationFrame(this.frame); this.frame = 0; this.at = this.goal = this.speed = 0; }
    if (!this.met) {
      this.met = true;
      // The ring arrives turning, once: this is how it tells that it turns.
      if (seats.turns) { if (this.shown >= 0) this.see(this.shown); if (!this.quiet) { this.at = this.goal - 1; this.turnTo(this.goal); } }
    }
    // On a narrow phone each button keeps to its own place, so that a touch never reaches its neighbour.
    const width = step < this.step ? `${Math.floor(step - 6)}px` : '';
    for (const el of this.items) if (el.style.width !== width) el.style.width = width;
    this.items.forEach((el, i) => {
      const u = this.spot(i, seats), far = Math.abs(u), out = Math.min(1, far * 2), wide = el.offsetWidth / 2, limit = half - Math.min(wide, 36);
      const seen = smooth(out) * (seats.turns ? Math.max(0, Math.min(1, (side + .35 - far) / .4)) : 1);
      // It leaves by the edge of the page; once gone, it waits inside it.
      const free = step * u + Math.sign(u) * this.gap * Math.sin(out * Math.PI / 2), x = seen ? free : Math.max(-limit, Math.min(limit, free));
      el.style.transform = `translate(${(x - wide).toFixed(1)}px,${(-x * x * this.curve).toFixed(1)}px) scale(${(.55 + .45 * smooth(out)).toFixed(3)})`;
      el.style.opacity = seen > .995 ? '' : seen.toFixed(3); el.style.pointerEvents = seen < .4 ? 'none' : '';
    });
    this.draw(half, step, Math.min(side, Math.ceil(count / 2)), seats.turns);
  }
  private draw(half: number, step: number, side: number, turns: boolean) {
    const reach = Math.min(half - 2, this.gap + side * step + 14), y = (x: number) => -(x * x * this.curve), shift = turns ? -this.at * step : 0, ticks: string[] = [];
    for (let k = Math.ceil((-reach - shift) / 12); k * 12 + shift <= reach; k++) { const x = k * 12 + shift; ticks.push(`M${x.toFixed(1)} ${(y(x) + 3).toFixed(1)}v${k % 5 ? 4 : 8}`); }
    const box = this.renderRoot.querySelector('svg'); if (!box) return;
    box.setAttribute('width', String(reach * 2)); box.setAttribute('viewBox', `${-reach} -70 ${reach * 2} 80`);
    box.querySelector('.line')!.setAttribute('d', `M${-reach} ${y(reach)}Q0 ${-y(reach)} ${reach} ${y(reach)}`); box.querySelector('.tick')!.setAttribute('d', ticks.join(''));
  }

  private down = (e: PointerEvent) => {
    this.turned = false; if (e.button || !e.isPrimary || !this.seats.turns) return;
    // A finger laid on a turning ring holds it where it is.
    cancelAnimationFrame(this.frame); this.frame = 0; this.speed = 0;
    this.hold = { pointer: e.pointerId, x: e.clientX, y: e.clientY, at: this.at, on: false, trail: [{ x: e.clientX, t: e.timeStamp }] };
  };
  private move = (e: PointerEvent) => {
    const hold = this.hold; if (!hold || hold.pointer !== e.pointerId) return;
    const dx = e.clientX - hold.x;
    if (!hold.on) { if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - hold.y)) return; hold.on = this.turned = true; hold.x = e.clientX; this.setPointerCapture(e.pointerId); return; }
    hold.trail = [...hold.trail.filter(p => e.timeStamp - p.t < 90), { x: e.clientX, t: e.timeStamp }];
    this.at = hold.at - dx / this.seats.step; this.place();
  };
  private up = (e: PointerEvent) => {
    const hold = this.hold; if (!hold || hold.pointer !== e.pointerId) return;
    this.hold = undefined;
    const first = hold.trail[0]!, last = hold.trail.at(-1)!, time = last.t - first.t, fast = hold.on && time > 0 && e.timeStamp - last.t < 80 ? -(last.x - first.x) / time * 1000 / this.seats.step : 0;
    this.speed = Math.max(-16, Math.min(16, fast));
    // A short slide is enough for one step.
    const goal = Math.round(this.at + this.speed * .16), from = Math.round(hold.at), gone = this.at - hold.at;
    this.turnTo(hold.on && goal === from && Math.abs(gone) > .25 ? from + Math.sign(gone) : goal);
  };
  protected render() { return html`<svg aria-hidden="true" height="80">${svg`<path class="line"></path><path class="tick"></path>`}</svg><slot @slotchange=${() => this.place()}></slot><slot name="orb"></slot>`; }
}
defineElement('mp-nexus-arc', MPNexusArc);
declare global { interface HTMLElementTagNameMap { 'mp-nexus-arc': MPNexusArc } }
