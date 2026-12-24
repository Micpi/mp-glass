import { LitElement, css, html } from 'lit';
import { defineElement } from '../registry';

/** How the sphere behaves: at rest, listening, worried by an alert, asleep at night. */
export type OrbMood = 'calm' | 'listen' | 'alert' | 'sleep';
const MOODS: Record<OrbMood, { swell: number; speed: number; twist: number; hue: number }> = {
  calm: { swell: .04, speed: .24, twist: 0, hue: 205 }, listen: { swell: .16, speed: .6, twist: .15, hue: 190 },
  alert: { swell: .15, speed: .8, twist: .5, hue: 34 }, sleep: { swell: .02, speed: .1, twist: 0, hue: 228 },
};
const POINTS = Array.from({ length: 620 }, (_, i) => { const y = 1 - 2 * (i + .5) / 620, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [Math.cos(a) * r, y, Math.sin(a) * r] as const; });

/** The Nexus: a sphere of light points. Some twenty-five pictures a second while it is in sight, a single one with effects off. */
export class MPNexusOrb extends LitElement {
  static properties = { mood: {}, still: { type: Boolean } };
  static styles = css`:host{display:block;position:relative;pointer-events:none}canvas{position:absolute;inset:0;width:100%;height:100%}`;
  mood: OrbMood = 'calm';
  still = false;
  private now = { ...MOODS.calm };
  private turn = 0; private frame = 0; private last = 0;
  private quiet = matchMedia('(prefers-reduced-motion: reduce)');
  private watch = () => this.requestUpdate();
  connectedCallback() { super.connectedCallback(); document.addEventListener('visibilitychange', this.watch); this.quiet.addEventListener('change', this.watch); this.requestUpdate(); }
  disconnectedCallback() { super.disconnectedCallback(); document.removeEventListener('visibilitychange', this.watch); this.quiet.removeEventListener('change', this.watch); cancelAnimationFrame(this.frame); this.frame = 0; }
  private get moving() { return this.isConnected && !this.still && !this.quiet.matches && !document.hidden; }
  protected render() { return html`<canvas aria-hidden="true"></canvas>`; }
  protected updated() {
    if (!this.moving) { cancelAnimationFrame(this.frame); this.frame = requestAnimationFrame(() => { this.frame = 0; this.now = { ...MOODS[this.mood] }; this.draw(0, 0); }); return; }
    if (!this.last || !this.frame) this.frame = requestAnimationFrame(this.step);
  }
  private step = (at: number) => {
    this.frame = 0;
    if (!this.moving) return;
    if (at - this.last >= 38) { this.draw(at / 1000, Math.min(.1, (at - this.last) / 1000)); this.last = at; }
    this.frame = requestAnimationFrame(this.step);
  };
  private draw(t: number, dt: number) {
    const canvas = this.renderRoot.querySelector('canvas'), g = canvas?.getContext('2d'), w = canvas?.clientWidth ?? 0;
    if (!canvas || !g || !w) return;
    const scale = Math.min(devicePixelRatio || 1, 2), size = Math.round(w * scale), goal = MOODS[this.mood], m = this.now, k = Math.min(1, dt * 3.4);
    if (canvas.width !== size) canvas.width = canvas.height = size;
    for (const p of ['swell', 'speed', 'twist', 'hue'] as const) m[p] += (goal[p] - m[p]) * k;
    this.turn += dt * m.speed;
    const c = w / 2, R = w * .29, voice = this.mood === 'listen' ? .35 + .65 * Math.abs(Math.sin(t * 7.1) * Math.sin(t * 2.3 + 1)) : 1;
    g.setTransform(scale, 0, 0, scale, 0, 0); g.clearRect(0, 0, w, w); g.globalAlpha = this.mood === 'sleep' ? .62 : 1; g.globalCompositeOperation = 'lighter';
    const halo = g.createRadialGradient(c, c, 0, c, c, c); halo.addColorStop(0, `hsla(${m.hue},95%,72%,.5)`); halo.addColorStop(.55, `hsla(${m.hue},95%,62%,.14)`); halo.addColorStop(1, `hsla(${m.hue},95%,60%,0)`); g.fillStyle = halo; g.fillRect(0, 0, w, w);
    const bins = Array.from({ length: 10 }, () => new Path2D());
    for (const [x, y, z] of POINTS) {
      const n = Math.sin(x * 3.1 + t * 1.7) + Math.sin(y * 4.3 - t * 2.1) + Math.sin(z * 3.7 + t * 1.3), q = 1 + m.swell * voice * n * .55, a = this.turn + m.twist * y * 2;
      const X = (x * Math.cos(a) - z * Math.sin(a)) * q, Z = (x * Math.sin(a) + z * Math.cos(a)) * q, f = 1.5 / (1.55 - Z * .5), e = Math.min(1, Math.max(0, (Z + 1.2) / 2.4)), s = .7 + e * 1.7;
      bins[(y > 0 ? 5 : 0) + Math.min(4, Math.floor(e * 5))]!.rect(c + X * R * f - s / 2, c + y * q * R * f - s / 2, s, s);
    }
    bins.forEach((bin, i) => { const e = (i % 5 + .5) / 5; g.fillStyle = `hsla(${Math.round(m.hue + (i > 4 ? 13 : -13))},95%,${Math.round(70 + e * 20)}%,${(.2 + e * .8).toFixed(2)})`; g.fill(bin); });
  }
}
defineElement('mp-nexus-orb', MPNexusOrb);
