import { LitElement, css, html, nothing, svg } from 'lit';
import { defineElement } from '../registry';
import { sunOver, type Sun } from './sun';

const RAD = Math.PI / 180, DAY = 86_400_000;
/** Where the moon stands over a place at a moment, within a degree, and how much of it is lit. */
export function moonOver(at: number, latitude: number, longitude: number): Sun & { lit: number; waxing: boolean } {
  const n = at / DAY - 10_957.5, L = 218.316 + 13.176396 * n, M = (134.963 + 13.064993 * n) * RAD, F = (93.272 + 13.22935 * n) * RAD, l = (L + 6.289 * Math.sin(M)) * RAD, b = 5.128 * Math.sin(F) * RAD, tilt = 23.439 * RAD;
  const right = Math.atan2(Math.sin(l) * Math.cos(tilt) - Math.tan(b) * Math.sin(tilt), Math.cos(l)), lean = Math.asin(Math.sin(b) * Math.cos(tilt) + Math.cos(b) * Math.sin(tilt) * Math.sin(l));
  const hour = (280.46061837 + 360.98564736629 * n + longitude) * RAD - right, la = latitude * RAD;
  const elevation = Math.asin(Math.sin(la) * Math.sin(lean) + Math.cos(la) * Math.cos(lean) * Math.cos(hour)) / RAD, azimuth = (Math.atan2(-Math.sin(hour) * Math.cos(lean), Math.cos(la) * Math.sin(lean) - Math.sin(la) * Math.cos(lean) * Math.cos(hour)) / RAD + 360) % 360;
  const g = (357.528 + .9856003 * n) * RAD, sun = (280.46 + .9856474 * n + 1.915 * Math.sin(g)) * RAD, apart = ((l - sun) / RAD % 360 + 360) % 360;
  return { elevation, azimuth, lit: (1 - Math.cos(apart * RAD) * Math.cos(b)) / 2, waxing: apart < 180 };
}
export interface Way { rise: number; set: number }
/** When what `height` follows rose and will set, around a moment it is up; or the day whose middle is nearest, for the sun under the horizon. */
function crossing(at: number, height: (t: number) => number, level: number, reach: number): Way | undefined {
  const step = 600_000, find = (dir: 1 | -1) => { for (let t = at, i = 0; i * step < reach; i++, t += dir * step) if (height(t + dir * step) < level) { let a = t, b = t + dir * step; for (let k = 0; k < 9; k++) { const m = (a + b) / 2; if (height(m) < level) b = m; else a = m; } return (a + b) / 2; } return undefined; };
  const rise = find(-1), set = find(1); return rise === undefined || set === undefined ? undefined : { rise, set };
}
const kept = new Map<string, Way | undefined>();
/** The sunrise and the sunset of the day of a moment. Without them, near the poles, the day of the clock. */
export function sunDay(at: number, latitude: number, longitude: number): Way {
  const start = new Date(at).setHours(0, 0, 0, 0), key = `${start}|${latitude}|${longitude}`;
  if (!kept.has(key)) { let top = start, best = -90; for (let t = start; t < start + DAY; t += 900_000) { const e = sunOver(t, latitude, longitude).elevation; if (e > best) { best = e; top = t; } } if (kept.size > 40) kept.clear(); kept.set(key, best < -.83 ? undefined : crossing(top, t => sunOver(t, latitude, longitude).elevation, -.83, DAY * .6)); }
  return kept.get(key) ?? { rise: start, set: start + DAY };
}
export function moonWay(at: number, latitude: number, longitude: number): Way | undefined { return moonOver(at, latitude, longitude).elevation < 0 ? undefined : crossing(at, t => moonOver(t, latitude, longitude).elevation, 0, DAY); }

/** The arch of the sky in pixels: it stands over the roof, its feet beside the house. `flip` when the east is on the right of the page. */
export interface Arch { cx: number; rx: number; base: number; ry: number; flip: boolean }
export function arch(w: number, h: number, keep: { top: number; right: number; bottom: number; left: number }, head: number, high = 1, flip = false): Arch {
  const phone = w < 760 && h > 480, low = h <= 480, left = phone ? 60 : low ? 236 : w < 1100 ? 60 : Math.max(keep.left + 52, 300), right = phone ? 78 : low ? 92 : 96, crown = phone || w < 1100 && !low ? head + 26 : low ? 24 : 40;
  const foot = crown + Math.min((h - keep.bottom - crown) * (phone ? .3 : low ? .5 : .42), phone ? 130 : 420), tall = foot - crown;
  return { cx: (left + w - right) / 2, rx: (w - right - left) / 2, base: foot, ry: low ? tall : tall * (.86 + .14 * high), flip };
}
export const onArch = (a: Arch, t: number) => { const u = Math.PI * Math.min(1.12, Math.max(-.12, t)); return { x: a.cx - Math.cos(u) * a.rx * (a.flip ? -1 : 1), y: a.base - Math.sin(u) * a.ry }; };
/** How far along the arch, from 0 to 1, a point of the page stands. */
export function alongArch(a: Arch, x: number, y: number) { let best = Infinity, found = 0; for (let i = 0; i <= 240; i++) { const p = onArch(a, i / 240), d = Math.hypot(p.x - x, p.y - y); if (d < best) { best = d; found = i / 240; } } return found; }

/** What crosses the sky at a moment: the sun, fading as it sinks, then the moon when it is really up. */
export interface Body { kind: 'sun' | 'moon'; t: number; way: Way; seen: number; elevation: number; lit: number; waxing: boolean }
export function skyBody(at: number, latitude: number, longitude: number): Body | undefined {
  const e = sunOver(at, latitude, longitude).elevation, day = sunDay(at, latitude, longitude);
  if (e > -4) return { kind: 'sun', t: (at - day.rise) / (day.set - day.rise), way: day, seen: Math.min(1, Math.max(0, 1 + (e + .8) / 3.2)), elevation: e, lit: 1, waxing: true };
  const way = moonWay(at, latitude, longitude); if (!way) return undefined; const m = moonOver(at, latitude, longitude);
  return { kind: 'moon', t: (at - way.rise) / (way.set - way.rise), way, seen: Math.min(1, (-4 - e) / 2) * Math.min(1, m.elevation / 4 + .3), elevation: m.elevation, lit: m.lit, waxing: m.waxing !== latitude < 0 };
}
const ARCH = (a: Arch) => { const p = onArch(a, 0), q = onArch(a, 1); return `M${p.x.toFixed(1)} ${p.y.toFixed(1)}A${a.rx.toFixed(1)} ${a.ry.toFixed(1)} 0 0 ${a.flip ? 0 : 1} ${q.x.toFixed(1)} ${q.y.toFixed(1)}`; };

/** The way of the sun, or of the moon, behind the house. It moves by itself; nothing here answers the finger. */
export class MPNexusCourse extends LitElement {
  static properties = { arch: { attribute: false }, body: { attribute: false }, clear: { type: Number }, still: { type: Boolean }, held: { type: Boolean } };
  static styles = css`:host{position:absolute;inset:0;pointer-events:none;overflow:hidden}svg{position:absolute;inset:0;width:100%;height:100%;transition:opacity .6s}path{fill:none;stroke-linecap:round}`;
  arch?: Arch; body?: Body; clear = 1; still = false; held = false;
  private shown = 0; private kind = ''; private frame = 0;
  disconnectedCallback() { super.disconnectedCallback(); cancelAnimationFrame(this.frame); this.frame = 0; this.kind = ''; }
  protected willUpdate() {
    const b = this.body; if (!b) { this.kind = ''; return; }
    const calm = this.still || this.held || matchMedia('(prefers-reduced-motion: reduce)').matches; if (b.kind !== this.kind) { this.kind = b.kind; this.shown = calm ? b.t : 0; }
    if (calm || Math.abs(this.shown - b.t) < .004) { cancelAnimationFrame(this.frame); this.frame = 0; this.shown = b.t; } else if (!this.frame) this.glide();
  }
  /** It climbs to its place when the house appears, and goes back to it from another hour. */
  private glide() { const from = this.shown, t0 = performance.now(), long = 700 + 1100 * Math.min(1, Math.abs((this.body?.t ?? 0) - from)); const step = (now: number) => { const k = Math.min(1, (now - t0) / long), ease = 1 - (1 - k) ** 3; this.shown = from + ((this.body?.t ?? from) - from) * ease; this.frame = k < 1 && this.isConnected ? requestAnimationFrame(step) : 0; this.requestUpdate(); }; this.frame = requestAnimationFrame(step); }
  protected render() {
    const { arch: a, body: b } = this; if (!a || !b) return nothing;
    const t = this.shown, p = onArch(a, t), sun = b.kind === 'sun', low = Math.min(1, Math.max(0, 1 - b.elevation / 14)), done = Math.min(1, Math.max(0, t)), shine = .3 + .7 * this.clear, r = innerWidth < 760 ? 11 : Math.min(26, Math.max(14, innerWidth / 120));
    const tone = sun ? `255,${Math.round(222 - 62 * low)},${Math.round(150 - 78 * low)}` : '176,200,240', x0 = a.cx - a.rx, x1 = a.cx + a.rx, at = Math.min(1, Math.max(0, (p.x - x0) / (x1 - x0)));
    return html`<svg aria-hidden="true" style=${`opacity:${(b.seen * (sun ? 1 : .92)).toFixed(3)}`}><defs>
      <linearGradient id="way" gradientUnits="userSpaceOnUse" x1=${x0} x2=${x1} y1="0" y2="0"><stop offset="0" stop-color="#dfeaf6" stop-opacity="0"/><stop offset=".1" stop-color="#dfeaf6" stop-opacity=".34"/><stop offset=".9" stop-color="#dfeaf6" stop-opacity=".34"/><stop offset="1" stop-color="#dfeaf6" stop-opacity="0"/></linearGradient>
      <linearGradient id="gone" gradientUnits="userSpaceOnUse" x1=${a.flip ? x1 : x0} x2=${a.flip ? x1 + (p.x - x1) * 1.001 - .5 : x0 + (p.x - x0) * 1.001 + .5} y1="0" y2="0"><stop offset="0" stop-color=${`rgb(${tone})`} stop-opacity="0"/><stop offset="1" stop-color=${`rgb(${tone})`} stop-opacity=${(.95 * shine).toFixed(2)}/></linearGradient>
      <radialGradient id="aura"><stop offset="0" stop-color=${`rgb(${tone})`} stop-opacity=${(.62 * shine).toFixed(2)}/><stop offset=".22" stop-color=${`rgb(${tone})`} stop-opacity=${(.3 * shine).toFixed(2)}/><stop offset=".55" stop-color=${`rgb(${tone})`} stop-opacity=${(.08 * shine).toFixed(2)}/><stop offset="1" stop-color=${`rgb(${tone})`} stop-opacity="0"/></radialGradient>
      <radialGradient id="disc" cx=".5" cy=".42"><stop offset="0" stop-color="#fffdf4"/><stop offset=".6" stop-color=${`rgb(255,${Math.round(240 - 40 * low)},${Math.round(196 - 84 * low)})`}/><stop offset="1" stop-color=${`rgb(${tone})`}/></radialGradient></defs>
      <path d=${ARCH(a)} stroke="url(#way)" stroke-width="1.2"/>
      ${done > .004 && Math.abs(at) >= 0 ? svg`<path d=${ARCH(a)} pathLength="1" stroke="url(#gone)" stroke-width="2.2" stroke-dasharray=${`${this.length(a, done).toFixed(4)} 2`}/>` : nothing}
      <circle cx=${p.x} cy=${p.y} r=${r * (sun ? 8.5 : 5.5)} fill="url(#aura)"/>
      ${sun ? svg`<circle cx=${p.x} cy=${p.y} r=${r} fill="url(#disc)" opacity=${(.5 + .5 * this.clear).toFixed(2)}/>` : this.moon(p.x, p.y, r * .92, b)}</svg>`;
  }
  /** The share of the arch, by length, that an angle covers. */
  private length(a: Arch, t: number) { let sum = 0, upTo = 0, last = onArch(a, 0); for (let i = 1; i <= 120; i++) { const p = onArch(a, i / 120); sum += Math.hypot(p.x - last.x, p.y - last.y); last = p; if (i / 120 <= t + 1e-6) upTo = sum; } return upTo / sum; }
  /** The moon as it is lit that night. */
  private moon(x: number, y: number, r: number, b: Body) {
    const side = b.waxing ? 1 : 0, k = r * Math.abs(1 - 2 * b.lit), inner = b.lit > .5 ? side : 1 - side;
    return svg`<circle cx=${x} cy=${y} r=${r} fill="#22344e" opacity=".9"/><path d=${`M${x} ${y - r}A${r} ${r} 0 0 ${side} ${x} ${y + r}A${k.toFixed(2)} ${r} 0 0 ${inner} ${x} ${y - r}Z`} style="fill:#eef4ff;stroke:none"/>`;
  }
}
defineElement('mp-nexus-course', MPNexusCourse);
declare global { interface HTMLElementTagNameMap { 'mp-nexus-course': MPNexusCourse } }
