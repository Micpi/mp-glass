import { LitElement, css, html } from 'lit';
import { tr } from '../i18n';
import { defineElement } from '../registry';
import type { MPNexusCompass } from './compass';

export type LessonId = 'press' | 'sphere' | 'word' | 'dose' | 'open' | 'loop' | 'carry';
type P = [number, number];
interface Lesson { id: LessonId; words: string; path: () => P[] | undefined; taps?: boolean; hold?: boolean; line?: boolean }
/** Shown this often in all to someone who never tries it, a gesture is left alone. */
const TIMES = 4, KEY = 'mp-nexus.gestures', TICK = 120, IN = 420, OUT = 620;

/** What has been done once needs no showing: kept on this device. */
export class Lessons {
  private done: Set<string>; private shown: Record<string, number>;
  constructor(private readonly store: Pick<Storage, 'getItem' | 'setItem'> | undefined, known: readonly LessonId[] = []) {
    let kept: { done?: unknown; shown?: unknown } = {}; try { kept = JSON.parse(store?.getItem(KEY) ?? '{}') as typeof kept; } catch { /* Starts again. */ }
    this.done = new Set([...known, ...(Array.isArray(kept?.done) ? kept.done.map(String) : [])]); this.shown = kept?.shown && typeof kept.shown === 'object' ? { ...kept.shown as Record<string, number> } : {};
  }
  private keep() { try { this.store?.setItem(KEY, JSON.stringify({ done: [...this.done], shown: this.shown })); } catch { /* For this page only. */ } }
  learnt(id: LessonId) { if (this.done.has(id)) return; this.done.add(id); this.keep(); }
  seen(id: LessonId) { this.shown[id] = (Number(this.shown[id]) || 0) + 1; this.keep(); }
  wants(id: LessonId) { return !this.done.has(id) && (Number(this.shown[id]) || 0) < TIMES; }
  get over() { return !(['press', 'sphere', 'word', 'dose', 'open', 'loop', 'carry'] as const).some(id => this.wants(id)); }
}
const far = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const bend = (a: P, b: P, up = 40): P[] => Array.from({ length: 25 }, (_, i) => { const t = i / 24, k = 1 - t; return [k * k * a[0] + 2 * k * t * (a[0] + b[0]) / 2 + t * t * b[0], k * k * a[1] + 2 * k * t * (Math.min(a[1], b[1]) - up) + t * t * b[1]] as P; });

/** The gesture that shows itself: a point of light does it where it is to be done, only while nobody touches anything. */
export class MPNexusGuide extends LitElement {
  static properties = { still: { type: Boolean }, lessons: { attribute: false } };
  static styles = css`
    :host{position:absolute;inset:0;pointer-events:none;overflow:hidden;color:#fff}svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
    path{fill:none;stroke:#cfe9ff;stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round;filter:drop-shadow(0 0 7px #8fcaff)}.dot{fill:#fff;filter:drop-shadow(0 0 5px #fff) drop-shadow(0 0 14px #8fcaff)}.ring{fill:none;stroke:#cfe9ff;stroke-width:2;filter:drop-shadow(0 0 6px #8fcaff)}
    p{position:absolute;transform:translate(-50%,-50%);margin:0;width:max-content;max-width:calc(100% - 40px);text-align:center;font-size:17px;font-weight:600;opacity:0;transition:opacity .35s;text-shadow:0 1px 9px #00080ff2,0 0 3px #00080fd9}p.on{opacity:1}p::before{content:"";position:absolute;z-index:-1;inset:-34px -60px;background:radial-gradient(closest-side,rgba(3,12,22,.7),rgba(3,12,22,.4) 60%,transparent)}
  `;
  still = false;
  lessons?: Lessons;
  /** Whether nothing else is going on; the sphere, a room to hold, and the menu once it is open, in the window. */
  free: () => boolean = () => false;
  orb: () => Element | null = () => null;
  room: () => P | undefined = () => undefined;
  compass: () => MPNexusCompass | null = () => null;
  private playing?: { id: LessonId; menu?: MPNexusCompass }; private run = 0; private beat = 0; private touched = 0; private held = false;
  /** Shown since the last touch: nothing is shown twice to a page nobody looks at. */
  private since = new Set<LessonId>();

  connectedCallback() { super.connectedCallback(); this.touched = performance.now() + 1500; for (const type of this.heard) addEventListener(type, this.hush, { capture: true, passive: true }); for (const type of ['pointerup', 'pointercancel']) addEventListener(type, this.raised, true); }
  disconnectedCallback() { super.disconnectedCallback(); this.quiet(); clearInterval(this.beat); this.beat = 0; for (const type of this.heard) removeEventListener(type, this.hush, true); for (const type of ['pointerup', 'pointercancel']) removeEventListener(type, this.raised, true); }
  private readonly heard = ['pointerdown', 'keydown', 'wheel'] as const;
  private hush = (e: Event) => { if (e.type === 'pointerdown') this.held = true; this.touched = performance.now(); this.since.clear(); this.quiet(); };
  private raised = () => { this.held = false; this.touched = performance.now(); };
  protected updated() { const wanted = !this.still && !!this.lessons && !this.lessons.over && !matchMedia('(prefers-reduced-motion: reduce)').matches; if (wanted && !this.beat) this.beat = window.setInterval(this.look, TICK); else if (!wanted && this.beat) { clearInterval(this.beat); this.beat = 0; this.quiet(); } }

  private look = () => {
    const known = this.lessons!, menu = this.compass(), now = menu?.stance;
    if (now) { known.learnt('sphere'); if (now.kind) known.learnt('word'); if (now.picked > 1) known.learnt('loop'); if (now.carrying) known.learnt('carry'); if (now.dosing) known.learnt('dose'); if (now.petals) known.learnt('open'); }
    if (known.over && !this.playing) { this.requestUpdate(); return; }
    if (this.playing && (!known.wants(this.playing.id) && !this.since.has(this.playing.id) || !this.free())) this.quiet();
    if (this.playing || this.held || document.hidden || !this.free()) return;
    const next = this.next(menu); if (next && performance.now() - this.touched > (menu ? 1500 : 2600)) this.play(next, menu);
  };
  private middle(el?: Element | null): P | undefined { const b = el?.getBoundingClientRect(), me = this.getBoundingClientRect(); return b?.width ? [b.x + b.width / 2 - me.x, b.y + b.height / 2 - me.y] : undefined; }
  private near(p?: P): P | undefined { const me = this.getBoundingClientRect(); return p && [p[0] - me.x, p[1] - me.y]; }
  private next(menu: MPNexusCompass | null): Lesson | undefined {
    const o = () => this.middle(this.orb()), at = o(); if (!at) return undefined; const spots = () => (menu?.stance.spots ?? []).map(s => this.near(s.at)!), now = menu?.stance;
    const lessons: (Lesson & { when: boolean })[] = !menu || !now ? [
      { id: 'press', when: !!this.room(), words: tr('Restez appuyé sur une pièce'), hold: true, path: () => { const p = this.near(this.room()); return p && [p]; } },
      { id: 'sphere', when: true, words: tr('Touchez la sphère'), taps: true, path: () => { const p = o(); return p && [p]; } }] : !now.kind ? [
      { id: 'word', when: true, words: '', path: () => { const to = this.middle(menu.wordSign), from = o(); return to && from && bend(from, to, 0); } }] : now.aiming && !now.petals && !now.dosing ? now.chosen ? [
      { id: 'dose', when: true, words: tr('Montez ou descendez le doigt'), path: () => { const p = o(); if (!p) return undefined; const up = Math.min(84, p[1] * .2); return [...bend(p, [p[0], p[1] - up], 0), ...bend([p[0], p[1] - up], [p[0], p[1] - up * .35], 0)]; } },
      { id: 'open', when: now.opens, words: tr('Touchez encore : ses appareils s’ouvrent'), taps: true, path: () => { const p = this.near(menu.stance.spots.find(s => s.chosen)?.at); return p && [p]; } }] : [
      { id: 'loop', when: now.spots.length > 2, words: tr('Entourez plusieurs pièces'), line: true, path: () => this.around(spots()) },
      { id: 'carry', when: !!menu.exampleCarry, words: tr('Tirez une pièce vers une autre'), line: true, path: () => { const [a, b] = (menu.exampleCarry ?? []).map(p => this.near(p)!); return a && b && bend(a, b, 46); } }] : [];
    return lessons.find(l => l.when && this.lessons!.wants(l.id) && !this.since.has(l.id));
  }
  /** A line around two rooms not too close to one another, and what stands between them. */
  private around(spots: P[]): P[] | undefined {
    const wide = this.clientWidth, ideal = Math.min(230, wide * .4); let two: [P, P] | undefined, score = Infinity;
    for (const a of spots) for (const b of spots) if (a !== b) { const off = Math.abs(far(a, b) - ideal); if (off < score) { score = off; two = [a, b]; } } if (!two) return undefined;
    const [a, b] = two, cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2 - 8, long = far(a, b) / 2 + 40, high = Math.min(54, 26 + long * .3), t = Math.atan2(b[1] - a[1], b[0] - a[0]);
    return Array.from({ length: 49 }, (_, i) => { const q = Math.PI * (.75 + i / 48 * 2.04), x = Math.cos(q) * long, y = Math.sin(q) * high; return [Math.max(10, Math.min(wide - 10, cx + x * Math.cos(t) - y * Math.sin(t))), cy + x * Math.sin(t) + y * Math.cos(t)] as P; });
  }
  private quiet() {
    cancelAnimationFrame(this.run); this.run = 0; const was = this.playing; this.playing = undefined; if (!was) return; if (was.menu) was.menu.lesson = '';
    this.renderRoot.querySelector('svg')?.setAttribute('opacity', '0'); this.renderRoot.querySelector('p')?.classList.remove('on');
  }
  private say(words: string, id: LessonId, menu: MPNexusCompass | null) {
    if (!words) return; if (menu?.stance.kind) { menu.lesson = words; return; }
    const p = this.renderRoot.querySelector('p')!, o = this.middle(this.orb())!; p.textContent = words; p.style.left = `${o[0]}px`; p.style.top = `${o[1] - (id === 'press' ? this.clientHeight < 480 ? 84 : 112 : 96)}px`; p.classList.add('on');
  }
  private play(lesson: Lesson, menu: MPNexusCompass | null) {
    const mine = this.playing = { id: lesson.id, menu: menu ?? undefined }; this.since.add(lesson.id); this.lessons!.seen(lesson.id); this.say(lesson.words, lesson.id, menu);
    const start = performance.now(), go = lesson.hold ? 900 : lesson.taps ? 260 : lesson.id === 'word' ? 800 : 1700, turn = IN + go + OUT + 380, root = this.renderRoot, svg = root.querySelector('svg')!, line = root.querySelector('path')!, ring = root.querySelector('.ring')!, dot = root.querySelector('.dot')!;
    const set = (el: Element, all: Record<string, string | number>) => { for (const [k, v] of Object.entries(all)) el.setAttribute(k, typeof v === 'number' ? v.toFixed(2) : v); };
    const draw = (now: number) => {
      const t = now - start, n = Math.floor(t / turn), u = t - n * turn, pts = n < 2 && this.playing === mine ? lesson.path() : undefined;
      if (!pts?.length) { if (this.playing === mine) { this.quiet(); this.touched = performance.now() - 900; } return; }
      const q = Math.max(0, Math.min(1, (u - IN) / go)), e = q < .5 ? 2 * q * q : 1 - (2 - 2 * q) ** 2 / 2, i = e * (pts.length - 1), k = Math.floor(i), a = pts[k]!, b = pts[Math.min(pts.length - 1, k + 1)]!, x = a[0] + (b[0] - a[0]) * (i - k), y = a[1] + (b[1] - a[1]) * (i - k);
      const come = Math.min(1, u / IN), gone = Math.max(0, Math.min(1, (u - IN - go) / OUT)), alpha = come * (1 - gone), grown = lesson.hold ? 18 : 0;
      set(svg, { opacity: 1 }); set(line, { d: pts.length > 1 ? [...pts.slice(0, k + 1), [x, y]].map(([x, y], j) => `${j ? 'L' : 'M'}${x!.toFixed(1)} ${y!.toFixed(1)}`).join('') : '', opacity: alpha * (lesson.line ? .95 : .5) });
      set(ring, { cx: x, cy: y, r: u < IN ? 34 - come * 18 : 16 + grown * q + gone * 30, opacity: alpha * .9 }); set(dot, { cx: x, cy: y, opacity: alpha }); this.run = requestAnimationFrame(draw);
    };
    this.run = requestAnimationFrame(draw);
  }
  protected render() { return html`<svg aria-hidden="true" opacity="0"><path d=""/><circle class="ring" r="16"/><circle class="dot" r="7"/></svg><p aria-hidden="true"></p>`; }
}
defineElement('mp-nexus-guide', MPNexusGuide);
declare global { interface HTMLElementTagNameMap { 'mp-nexus-guide': MPNexusGuide } }
