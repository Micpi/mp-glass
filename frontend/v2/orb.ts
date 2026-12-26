import { LitElement, css, html } from 'lit';
import { defineElement } from '../registry';

/** How the sphere behaves: at rest, in a conversation, red with an alarm, beating while music plays, asleep at night. */
export type OrbMood = 'calm' | 'listen' | 'think' | 'speak' | 'alert' | 'music' | 'sleep';
const MOODS: Record<OrbMood, { swell: number; speed: number; twist: number; hue: number; tint: number }> = {
  calm: { swell: .04, speed: .24, twist: 0, hue: 205, tint: 95 }, sleep: { swell: .02, speed: .1, twist: 0, hue: 228, tint: 95 },
  listen: { swell: .16, speed: .6, twist: .15, hue: 190, tint: 95 }, think: { swell: .05, speed: 1.7, twist: .9, hue: 215, tint: 95 }, speak: { swell: .12, speed: .45, twist: 0, hue: 178, tint: 95 },
  alert: { swell: .13, speed: .8, twist: .5, hue: 4, tint: 100 }, music: { swell: .06, speed: .4, twist: .12, hue: 268, tint: 90 },
};
/** The time between two beats, in seconds: Home Assistant does not tell the real one. */
const BEAT = .66;
const covers = new Map<string, Promise<{ hue: number; tint: number } | undefined>>();
/** The colour a cover leaves, vivid points first; nothing when the page may not read it. */
function coverHue(source: string) {
  const known = covers.get(source); if (known) return known;
  const read = new Promise<{ hue: number; tint: number } | undefined>(done => {
    const image = new Image(); image.crossOrigin = 'anonymous'; image.onerror = () => done(undefined);
    image.onload = () => { try {
      const canvas = document.createElement('canvas'); canvas.width = canvas.height = 12; const g = canvas.getContext('2d', { willReadFrequently: true })!; g.drawImage(image, 0, 0, 12, 12);
      const { data } = g.getImageData(0, 0, 12, 12); let x = 0, y = 0, weight = 0;
      for (let i = 0; i < data.length; i += 4) {
        const [r, gr, b] = [data[i]! / 255, data[i + 1]! / 255, data[i + 2]! / 255], top = Math.max(r, gr, b), span = top - Math.min(r, gr, b); if (span < .06) continue;
        const h = (top === r ? ((gr - b) / span + 6) % 6 : top === gr ? (b - r) / span + 2 : (r - gr) / span + 4) * Math.PI / 3; x += Math.cos(h) * span; y += Math.sin(h) * span; weight += span;
      }
      done(weight < 3 ? { hue: 205, tint: 30 } : { hue: (Math.atan2(y, x) * 180 / Math.PI + 360) % 360, tint: 92 });
    } catch { done(undefined); } };
    image.src = source;
  });
  if (covers.size > 40) covers.delete(covers.keys().next().value!);
  covers.set(source, read); return read;
}
const POINTS = Array.from({ length: 620 }, (_, i) => { const y = 1 - 2 * (i + .5) / 620, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [Math.cos(a) * r, y, Math.sin(a) * r] as const; });

/** The Nexus: a sphere of light points. Some twenty-five pictures a second while it is in sight, a single one with effects off. */
export class MPNexusOrb extends LitElement {
  static properties = { mood: {}, art: {}, tint: { attribute: false }, still: { type: Boolean } };
  static styles = css`:host{display:block;position:relative;pointer-events:none}canvas{position:absolute;inset:0;width:100%;height:100%}`;
  mood: OrbMood = 'calm';
  /** The picture of what plays: the sphere takes its colour. */
  art = '';
  /** The colour of the scene shown or just run, whatever the mood; an alarm keeps its red. */
  tint?: number;
  still = false;
  private cover?: { hue: number; tint: number };
  private now = { ...MOODS.calm };
  private turn = 0; private frame = 0; private last = 0;
  private quiet = matchMedia('(prefers-reduced-motion: reduce)');
  private watch = () => this.requestUpdate();
  connectedCallback() { super.connectedCallback(); document.addEventListener('visibilitychange', this.watch); this.quiet.addEventListener('change', this.watch); this.requestUpdate(); }
  disconnectedCallback() { super.disconnectedCallback(); document.removeEventListener('visibilitychange', this.watch); this.quiet.removeEventListener('change', this.watch); cancelAnimationFrame(this.frame); this.frame = 0; }
  private get moving() { return this.isConnected && !this.still && !this.quiet.matches && !document.hidden; }
  protected render() { return html`<canvas aria-hidden="true"></canvas>`; }
  private get goal() { return { ...MOODS[this.mood], ...this.mood === 'music' ? this.cover : undefined, ...this.tint !== undefined && this.mood !== 'alert' ? { hue: this.tint, tint: 95 } : undefined }; }
  protected willUpdate(changed: Map<string, unknown>) {
    if (!changed.has('art')) return;
    const art = this.art; if (!art) { this.cover = undefined; return; }
    // The colour of the last cover stays until the next one is read.
    void coverHue(art).then(cover => { if (art !== this.art) return; this.cover = cover; this.requestUpdate(); });
  }
  protected updated() {
    if (!this.moving) { cancelAnimationFrame(this.frame); this.frame = requestAnimationFrame(() => { this.frame = 0; this.now = this.goal; this.draw(0, 0); }); return; }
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
    const scale = Math.min(devicePixelRatio || 1, 2), size = Math.round(w * scale), goal = this.goal, m = this.now, k = Math.min(1, dt * 3.4);
    if (canvas.width !== size) canvas.width = canvas.height = size;
    for (const p of ['swell', 'speed', 'twist', 'tint'] as const) m[p] += (goal[p] - m[p]) * k;
    // By the shortest way around the circle of colours.
    m.hue = (m.hue + (((goal.hue - m.hue) % 360 + 540) % 360 - 180) * k + 360) % 360;
    this.turn += dt * m.speed;
    const beat = t / BEAT, since = beat % 1, strong = Math.floor(beat) % 2 ? .6 : 1, pulse = this.mood === 'music' && dt ? Math.exp(-4.2 * since) * strong : this.mood === 'alert' && dt ? .5 + .5 * Math.sin(t * 4) : 0;
    const c = w / 2, R = w * .29 * (1 + pulse * .07), voice = this.mood === 'listen' || this.mood === 'speak' ? .35 + .65 * Math.abs(Math.sin(t * 7.1) * Math.sin(t * 2.3 + 1)) : 1;
    g.setTransform(scale, 0, 0, scale, 0, 0); g.clearRect(0, 0, w, w); g.globalAlpha = this.mood === 'sleep' ? .62 : 1; g.globalCompositeOperation = 'lighter';
    const halo = g.createRadialGradient(c, c, 0, c, c, c); halo.addColorStop(0, `hsla(${m.hue},${m.tint}%,72%,.5)`); halo.addColorStop(.55, `hsla(${m.hue},${m.tint}%,62%,.14)`); halo.addColorStop(1, `hsla(${m.hue},${m.tint}%,60%,0)`); g.fillStyle = halo; g.fillRect(0, 0, w, w);
    // Each beat lets a ring go, which fades before the edge.
    if (this.mood === 'music' && dt) for (const age of [since, since + 1]) { const far = age / 2, force = (Math.floor(beat) - Math.floor(age)) % 2 ? .6 : 1; g.strokeStyle = `hsla(${m.hue},${m.tint}%,78%,${(.42 * (1 - far) ** 2 * force).toFixed(3)})`; g.lineWidth = 1.2; g.beginPath(); g.arc(c, c, w * (.3 + .19 * far), 0, 7); g.stroke(); }
    const bins = Array.from({ length: 10 }, () => new Path2D());
    for (const [x, y, z] of POINTS) {
      const n = Math.sin(x * 3.1 + t * 1.7) + Math.sin(y * 4.3 - t * 2.1) + Math.sin(z * 3.7 + t * 1.3), q = 1 + m.swell * voice * n * .55, a = this.turn + m.twist * y * 2;
      const X = (x * Math.cos(a) - z * Math.sin(a)) * q, Z = (x * Math.sin(a) + z * Math.cos(a)) * q, f = 1.5 / (1.55 - Z * .5), e = Math.min(1, Math.max(0, (Z + 1.2) / 2.4)), s = .7 + e * 1.7;
      bins[(y > 0 ? 5 : 0) + Math.min(4, Math.floor(e * 5))]!.rect(c + X * R * f - s / 2, c + y * q * R * f - s / 2, s, s);
    }
    bins.forEach((bin, i) => { const e = (i % 5 + .5) / 5; g.fillStyle = `hsla(${Math.round(m.hue + (i > 4 ? 13 : -13))},${Math.round(m.tint)}%,${Math.round(70 + e * 20)}%,${(.2 + e * .8).toFixed(2)})`; g.fill(bin); });
  }
}
defineElement('mp-nexus-orb', MPNexusOrb);
