import { LitElement, css, html, nothing } from 'lit';
import type { HAState } from '../../shared/models';
import { finite } from '../../shared/spatial-state';
import { defineElement } from '../registry';

/** What the sky does in front of the photo, each from 0 to 1. */
export interface Air { cover: number; rain: number; snow: number; wind: number; fog: number; storm?: number }
const CLEAR: Air = { cover: 0, rain: 0, snow: 0, wind: 0, fog: 0 };
/** The conditions Home Assistant names. A condition left out, « exceptional » among them, shows a clear photo. */
const SKIES: Record<string, Partial<Air>> = {
  partlycloudy: { cover: .3 }, cloudy: { cover: .75 }, fog: { cover: .5, fog: 1 }, hail: { cover: 1, rain: .7, snow: .3 }, lightning: { cover: 1, storm: 1 },
  'lightning-rainy': { cover: 1, rain: 1, storm: 1 }, pouring: { cover: 1, rain: 1 }, rainy: { cover: .9, rain: .55 }, snowy: { cover: .9, snow: 1 },
  'snowy-rainy': { cover: 1, rain: .4, snow: .5 }, windy: { cover: .2, wind: .85 }, 'windy-variant': { cover: .6, wind: .85 },
};
const TO_KMH: Record<string, number> = { 'km/h': 1, 'm/s': 3.6, mph: 1.609, kn: 1.852, 'ft/s': 1.097 };
/** The sky of a weather entity; the wind measured leans the rain and, from a strong breeze, shows by itself. */
export function skyAir(weather?: Pick<HAState, 'state' | 'attributes'>): Air {
  if (!weather) return CLEAR;
  const speed = finite(weather.attributes.wind_speed), unit = TO_KMH[String(weather.attributes.wind_speed_unit ?? 'km/h')];
  const air = { ...CLEAR, ...SKIES[weather.state] };
  return { ...air, wind: Math.max(air.wind, speed === undefined || !unit ? 0 : Math.min(1, Math.max(0, speed * unit / 80))) };
}
const falling = (air: Air) => air.rain > .02 || air.snow > .02 || air.wind > .5;

interface Bit { x: number; y: number; z: number; p: number }
const bits = (n: number, seed: number): Bit[] => { let s = seed; const r = () => (s = s * 16807 % 2147483647) / 2147483647; return Array.from({ length: n }, () => ({ x: r(), y: r(), z: r(), p: r() })); };
/** Rain, snow and gusts, at three depths, each depth drawn in one stroke. */
class Fall {
  private g: CanvasRenderingContext2D | null;
  private drops = bits(440, 11); private flakes = bits(460, 23); private gusts = bits(48, 41);
  private clock = 0; private w = 0; private h = 0;
  constructor(readonly canvas: HTMLCanvasElement) { this.g = canvas.getContext('2d'); }
  size(w: number, h: number) {
    if (w === this.w && h === this.h) return;
    // No finer than 1280 pixels across: the streaks are soft, and an ultrawide screen stays light.
    const k = Math.min(1, 1280 / Math.max(w, 1));
    this.canvas.width = Math.round(w * k); this.canvas.height = Math.round(h * k); this.w = w; this.h = h; this.g?.setTransform(k, 0, 0, k, 0, 0);
  }
  /** One picture, `dt` seconds after the last one. */
  draw(air: Air, dt: number, night: number) {
    const { g, w, h } = this;
    if (!g || !w || !h) return;
    g.clearRect(0, 0, w, h); this.clock += dt;
    const t = this.clock, few = Math.min(1, w * h / 1e6 + .1), gust = .75 + .25 * Math.sin(t * .7) * Math.sin(t * .31 + 1), pale = 1 - night * .45;
    if (air.rain > .02) {
      const n = this.drops.length * air.rain * few, lean = .05 + air.wind * .3 * gust; g.lineCap = 'round';
      for (let k = 0; k < 3; k++) {
        g.beginPath();
        for (let i = k; i < n; i += 3) {
          const b = this.drops[i]!, z = (k + b.z) / 3, v = dt * (1.15 + z * 1.25); b.y += v; b.x += v * lean * h / w;
          if (b.y > 1.06) { b.y -= 1.14; b.x = (b.x * 7.13 + b.p) % 1; }
          const x = ((b.x + 1) % 1.1 - .05) * w, y = b.y * h, l = 13 + z * 30; g.moveTo(x, y); g.lineTo(x - l * lean, y - l);
        }
        g.lineWidth = .7 + k * .4; g.strokeStyle = `rgba(206,224,242,${((.2 + k * .09) * pale).toFixed(3)})`; g.stroke();
      }
    }
    if (air.snow > .02) {
      const n = this.flakes.length * air.snow * few;
      for (let k = 0; k < 3; k++) {
        g.beginPath();
        for (let i = k; i < n; i += 3) {
          const b = this.flakes[i]!, z = (k + b.z) / 3; b.y += dt * (.045 + z * .1); b.x += dt * (air.wind * .09 * gust * (.4 + z) + Math.sin(t * (.6 + b.p) + b.p * 40) * .008);
          if (b.y > 1.03) { b.y -= 1.06; b.x = (b.x * 5.31 + b.p) % 1; }
          const x = ((b.x % 1.06 + 1.06) % 1.06 - .03) * w, y = b.y * h, r = .9 + z * 2.5; g.moveTo(x + r, y); g.arc(x, y, r, 0, 7);
        }
        g.fillStyle = `rgba(244,249,255,${((.5 + k * .16) * (1 - night * .3)).toFixed(3)})`; g.fill();
      }
    }
    if (air.wind > .5) {
      const k = (air.wind - .5) * 2;
      for (const b of this.gusts) {
        b.x += dt * (.2 + b.z * .22) * gust; if (b.x > 1.35) { b.x = -.3; b.y = (b.y * 3.7 + b.p) % 1; }
        const life = Math.max(0, Math.sin(Math.min(1, Math.max(0, (b.x + .3) / 1.6)) * Math.PI)), l = 130 + b.z * 250, x = b.x * w, y = (.06 + b.y * .8) * h;
        g.beginPath(); for (let i = 0; i <= 10; i++) { const u = i / 10, X = x - l + u * l, Y = y + Math.sin(u * 3 + b.p * 9 + t * .8) * (5 + b.z * 9); if (i) g.lineTo(X, Y); else g.moveTo(X, Y); }
        const c = g.createLinearGradient(x - l, 0, x, 0); c.addColorStop(0, 'rgba(226,238,250,0)'); c.addColorStop(.6, `rgba(226,238,250,${(.9 * life * k * pale).toFixed(3)})`); c.addColorStop(1, 'rgba(226,238,250,0)');
        g.strokeStyle = c; g.lineWidth = .9 + b.z * 1.1; g.stroke();
      }
    }
  }
}

/** The weather over the photo, behind the house and the panels: a veil for the clouds and the night, and what falls or blows. */
export class MPNexusSky extends LitElement {
  static properties = { weather: { attribute: false }, dusk: { type: Number }, still: { type: Boolean }, lit: { type: Boolean } };
  static styles = css`
    :host{position:absolute;inset:0;pointer-events:none;overflow:hidden}
    div,canvas{position:absolute;inset:0;width:100%;height:100%}
    div{transition:opacity 1.2s}
    .cloud{background:linear-gradient(180deg,#39485a,#26323f 60%,#1a242f)}
    .fog{background:linear-gradient(180deg,rgba(150,166,182,.35),rgba(168,182,196,.75) 45%,rgba(120,134,148,.4))}
    .night{background:linear-gradient(180deg,#020815,#071428)}
    @media(prefers-reduced-motion:reduce){div{transition:none}}
  `;
  weather?: HAState;
  /** How dark the hour shown is, from 0 to 1; the live photo follows its own day and night pictures. */
  dusk = 0;
  /** « Effets animés » off: the sky is veiled, nothing falls. */
  still = false;
  /** The photo itself is lit for the hour and its clouds: nothing left to veil, the fog lies in its distance. */
  lit = false;
  private fall?: Fall;
  private frame = 0;
  private last = 0;
  private quiet = matchMedia('(prefers-reduced-motion: reduce)');
  private watch = () => this.requestUpdate();
  connectedCallback() { super.connectedCallback(); document.addEventListener('visibilitychange', this.watch); this.quiet.addEventListener('change', this.watch); this.requestUpdate(); }
  disconnectedCallback() { super.disconnectedCallback(); document.removeEventListener('visibilitychange', this.watch); this.quiet.removeEventListener('change', this.watch); cancelAnimationFrame(this.frame); this.frame = 0; }
  private get moving() { return this.isConnected && !this.still && !this.quiet.matches && !document.hidden && falling(skyAir(this.weather)); }
  protected render() {
    const air = skyAir(this.weather), animated = !this.still && !this.quiet.matches && falling(air);
    return html`<div class="cloud" style=${`opacity:${(this.lit ? 0 : air.cover * .46).toFixed(3)}`}></div><div class="fog" style=${`opacity:${(this.lit ? 0 : air.fog * .32).toFixed(3)}`}></div>
      <div class="night" style=${`opacity:${(this.lit ? 0 : this.dusk * .62).toFixed(3)}`}></div>${animated ? html`<canvas aria-hidden="true"></canvas>` : nothing}`;
  }
  protected updated() {
    const canvas = this.renderRoot.querySelector('canvas');
    if (!canvas) this.fall = undefined; else if (this.fall?.canvas !== canvas) this.fall = new Fall(canvas);
    if (this.moving) { if (!this.frame) this.frame = requestAnimationFrame(this.step); } else { cancelAnimationFrame(this.frame); this.frame = 0; }
  }
  /** Some thirty pictures a second, only while something falls or blows and the page is in sight. */
  private step = (now: number) => {
    this.frame = 0;
    if (!this.moving || !this.fall) return;
    if (now - this.last >= 31) { this.fall.size(this.clientWidth, this.clientHeight); this.fall.draw(skyAir(this.weather), Math.min(.08, (now - this.last) / 1000), this.dusk); this.last = now; }
    this.frame = requestAnimationFrame(this.step);
  };
}
defineElement('mp-nexus-sky', MPNexusSky);
