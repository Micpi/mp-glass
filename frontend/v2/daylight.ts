import { LitElement, css, html } from 'lit';
import { defineElement } from '../registry';
import type { Air } from './sky';
import type { Sun } from './sun';
import { Daylight, readPhoto, type Guide, type Reading } from './relight';
import PhotoWorker from './photo-worker?worker';

/** Where the sky of a library photo ends, for those where it is not found on its own. */
const GUIDES: Record<string, { near?: number; guide: Guide; also?: Guide }> = {
  villa: { near: .009, guide: [[0, .374], [.255, .374], [.27, .361], [.325, .353], [.356, .347], [.3875, .337], [.4125, .322], [.4375, .306], [.48, .303], [.53, .313], [.55, .309], [.575, .291], [.6, .2755], [.625, .267], [.65, .261], [.69, .258], [.7105, .247], [.712, .145], [1, .003]], also: [[.711, .192], [.806, .204], [.806, .226], [.75, .243], [.711, .256]] },
  dunes: { guide: [[0, .46], [.2, .407], [.4, .373], [.6, .387], [.8, .433], [1, .467]] },
  foret: { guide: [[0, .407], [.2, .367], [.38, .41], [.6, .37], [.8, .367], [1, .383]] },
  aurore: { guide: [[0, .767], [.35, .773], [.77, .81], [1, .78]] },
};
/** The last photo read: coming back to the page does not read it again. */
let last: { src: string; reading: Promise<Reading> } | undefined;
/** Reads a photo beside the page; on the page itself where a browser refuses that. */
const readAside = (...[data, w, h, hint, near, also]: Parameters<typeof readPhoto>) => new Promise<Reading>(resolve => {
  const here = () => resolve(readPhoto(data, w, h, hint, near, also));
  try {
    const worker = new PhotoWorker(), late = setTimeout(() => { worker.terminate(); here(); }, 8000);
    worker.onmessage = (e: MessageEvent<Reading>) => { clearTimeout(late); worker.terminate(); resolve(e.data); };
    worker.onerror = e => { e.preventDefault(); clearTimeout(late); worker.terminate(); here(); };
    worker.postMessage({ data, w, h, hint, near, also });
  } catch { here(); }
});
/** Only what the light of the hour changes on the photo: a quarter of a degree of sun is not seen. */
const near = (a: number, b: number) => Math.abs(a - b) < .25;

/** The photo behind the house, lit again for the sun of the hour shown. Until it is ready, or without WebGL 2, the plain photo stays. */
export class MPNexusDaylight extends LitElement {
  static properties = { src: {}, name: {}, sun: { attribute: false }, spot: { attribute: false }, air: { attribute: false }, position: {} };
  static styles = css`:host{position:absolute;inset:0;pointer-events:none;overflow:hidden}canvas{position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity .8s}canvas.on{opacity:1}@media(prefers-reduced-motion:reduce){canvas{transition:none}}`;
  src = ''; name = ''; position: 'left' | 'center' | 'right' = 'center';
  sun?: Sun; air?: Air;
  /** Where the sun is drawn on the page, from 0 to 1 each way. */
  spot?: { x: number; y: number };
  private light?: Daylight; private loaded = ''; private drawn = ''; private last?: Sun; private frame = 0; private failed = false;
  private size = new ResizeObserver(() => this.ask());
  connectedCallback() { super.connectedCallback(); this.size.observe(this); this.requestUpdate(); }
  disconnectedCallback() { super.disconnectedCallback(); this.size.disconnect(); cancelAnimationFrame(this.frame); this.frame = 0; this.light?.free(); this.light = undefined; this.loaded = this.drawn = ''; }
  protected render() { return html`<canvas aria-hidden="true"></canvas>`; }
  protected updated() { if (this.src && this.src !== this.loaded && !this.failed) void this.load(this.src); this.ask(); }
  private tell(ready: boolean) { this.dispatchEvent(new CustomEvent('mp-daylight', { detail: ready })); }
  private async load(src: string) {
    this.loaded = src;
    try {
      const image = new Image(); if (/^https?:/.test(src) && new URL(src).origin !== location.origin) image.crossOrigin = 'anonymous';
      image.src = src; await image.decode();
      if (!this.isConnected || this.src !== src) return;
      let canvas = this.renderRoot.querySelector('canvas')!;
      // A canvas whose context was given back draws no more: a new one takes its place.
      if (!this.light) { const fresh = document.createElement('canvas'); fresh.setAttribute('aria-hidden', 'true'); canvas.replaceWith(fresh); canvas = fresh; this.light = new Daylight(canvas); }
      const known = GUIDES[this.name], light = this.light;
      if (!await light.load(image, known?.guide, known?.near, known?.also, (...from) => { if (last?.src !== src) last = { src, reading: readAside(...from) }; return last.reading; })) return;
      if (this.light !== light || this.src !== src) return;
      this.drawn = ''; this.paint(); canvas.classList.add('on'); this.tell(true);
    } catch { this.failed = true; this.renderRoot.querySelector('canvas')?.classList.remove('on'); this.tell(false); }
  }
  private ask() { this.frame ||= requestAnimationFrame(() => { this.frame = 0; this.paint(); }); }
  private paint() {
    const { light, sun } = this, w = this.clientWidth, h = this.clientHeight;
    if (!light?.reading || !sun || !w || !h) return;
    // Two thousand pixels across are plenty behind a house, on an ultrawide screen too.
    const k = Math.min(devicePixelRatio || 1, 2000 / Math.max(w, h)), W = Math.round(w * k), H = Math.round(h * k), air = this.air;
    const key = JSON.stringify([W, H, this.position, air?.cover, air?.rain, air?.snow, air?.fog, this.spot && [Math.round(this.spot.x * 250), Math.round(this.spot.y * 250)]]);
    if (key === this.drawn && this.last && near(this.last.elevation, sun.elevation) && near(this.last.azimuth, sun.azimuth)) return;
    this.drawn = key; this.last = sun;
    if (light.canvas.width !== W || light.canvas.height !== H) { light.canvas.width = W; light.canvas.height = H; }
    light.draw(sun, this.position, 1 - .14 * Math.min(1, Math.max(0, (sun.elevation + 3) / 16)), air, 0, this.spot);
  }
}
defineElement('mp-nexus-daylight', MPNexusDaylight);
