import { LitElement, css, html } from 'lit';
import { defineElement } from '../registry';

/** The hour of the resting screen: stars gather into its figures, which then stand plain and crisp; when the minute changes, only the figures that change come apart. */
interface Star { x: number; y: number; fx: number; fy: number; tx: number; ty: number; at: number; s: number; a: number }
interface Cell { char: string; stars: Star[]; x: number; at: number; before?: string }
const SETTLE = 2200, clamp = (x: number) => Math.min(1, Math.max(0, x)), ease = (x: number) => { x = clamp(x); return x * x * (3 - 2 * x); };

export class MPNexusStarClock extends LitElement {
  static properties = { text: {} };
  static styles = css`:host{display:block;position:relative}:host([drawn]) span{opacity:0}canvas{position:absolute;left:0;top:0;pointer-events:none}`;
  text = '';
  private frame = 0; private last = 0; private began = 0; private key = ''; private done = false; private cells: Cell[] = []; private sheet?: ImageData;
  private paper = document.createElement('canvas'); private pen = this.paper.getContext('2d', { willReadFrequently: true });
  connectedCallback() { super.connectedCallback(); this.frame = requestAnimationFrame(this.step); }
  disconnectedCallback() { super.disconnectedCallback(); cancelAnimationFrame(this.frame); this.cells = []; this.key = ''; this.began = 0; this.done = false; this.removeAttribute('drawn'); }
  protected render() { return html`<span>${this.text}</span><canvas aria-hidden="true"></canvas>`; }
  /** Where the ink of a figure stands, `n` places drawn at random in it; its edge denser than its body, so that it reads from afar. */
  private ink(char: string, font: string, size: number, n: number) {
    const w = Math.ceil(size * .9), h = Math.ceil(size * 1.5), pen = this.pen!; this.paper.width = w; this.paper.height = h;
    pen.font = font; pen.textBaseline = 'alphabetic'; pen.fillStyle = '#fff'; pen.fillText(char, size * .08, size * 1.05);
    const data = pen.getImageData(0, 0, w, h).data, spots: number[] = [], rim: number[] = [], on = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && data[(y * w + x) * 4 + 3]! > 120;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on(x, y)) { spots.push(x, y); if (!on(x - 2, y) || !on(x + 2, y) || !on(x, y - 2) || !on(x, y + 2)) rim.push(x, y); }
    return Array.from({ length: n }, (_, i) => { const from = i % 2 && rim.length ? rim : spots, k = Math.floor(Math.random() * from.length / 2) * 2; return [(from[k] ?? 0) - size * .08 + Math.random() - .5, (from[k + 1] ?? 0) - size * 1.05 + Math.random() - .5] as const; });
  }
  private step = (now: number) => {
    this.frame = requestAnimationFrame(this.step);
    if (now - this.last < 30 || document.hidden) return;
    this.last = now;
    const canvas = this.renderRoot.querySelector('canvas'), ctx = canvas?.getContext('2d'), pen = this.pen, text = this.text.trim();
    if (!canvas || !ctx || !pen || !text) return;
    this.began ||= now;
    const look = getComputedStyle(this), size = parseFloat(look.fontSize), font = `${look.fontWeight} ${size}px ${look.fontFamily}`, dpr = Math.min(2, devicePixelRatio), pad = size * .7, gap = parseFloat(look.letterSpacing) || 0;
    const W = Math.ceil(this.offsetWidth + pad * 2), H = Math.ceil(this.offsetHeight + pad * 2), key = `${text} ${font} ${W} ${H}`;
    // Settled, the picture stays as it is until the next minute.
    if (this.done && this.key === key) return;
    this.done = false;
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); canvas.style.width = `${W}px`; canvas.style.height = `${H}px`; }
    canvas.style.transform = `translate(${-pad - size * .04}px,${-pad}px)`;
    if (this.key !== key) {
      const fresh = !this.cells.length || !this.key.includes(font); this.key = key; pen.font = font;
      let x = pad; const base = pad + size * .78, count = Math.round(Math.min(3600, 500 + size * 24));
      this.cells = [...text].map((char, i) => {
        const old = fresh ? undefined : this.cells[i], place = x; pen.font = font; x += pen.measureText(char).width + gap;
        if (old && old.char === char && Math.abs(old.x - place) < 1) return old;
        const spots = this.ink(char, font, size, char === ':' ? Math.round(count * .22) : count);
        return { char, x: place, at: now + (fresh ? 1700 : 0), before: old?.char, stars: spots.map(([sx, sy], n) => { const was = old?.stars[n], a = Math.random() * 6.283, r = size * (.5 + Math.random() * 1.1), tx = place + sx, ty = base + sy; return { tx, ty, fx: was ? was.x : tx + Math.cos(a) * r, fy: was ? was.y : ty + Math.sin(a) * r * .6, x: was?.x ?? tx, y: was?.y ?? ty, at: now + (fresh ? 1700 : 0) + Math.random() * 900, s: Math.random(), a: Math.random() * 6.283 }; }) };
      });
    }
    // The stars are written straight into the picture: thousands of them cost less than a line of text.
    const wide = canvas.width, tall = canvas.height; let sheet = this.sheet;
    if (!sheet || sheet.width !== wide || sheet.height !== tall) sheet = this.sheet = ctx.createImageData(wide, tall); else sheet.data.fill(0);
    const data = sheet.data, dot = Math.max(.8, size / 125) * dpr; let busy = false;
    for (const cell of this.cells) {
      const age = now - cell.at, fade = 1 - ease((age - SETTLE + 300) / 800); if (fade <= 0) continue; busy = true;
      for (const p of cell.stars) {
        const t = clamp((now - p.at) / 1300), g = t * t * (3 - 2 * t), bend = t < 1 ? Math.sin(g * Math.PI) * size * .22 : 0; p.x = p.fx + (p.tx - p.fx) * g + (bend && Math.cos(p.a + g * 3) * bend); p.y = p.fy + (p.ty - p.fy) * g + (bend && Math.sin(p.a + g * 3) * bend);
        const shine = 255 * fade * (now < p.at ? cell.before ? ease(age / 300) : clamp(1 - (p.at - now) / 900) * .5 : 1), side = Math.max(1, Math.round(dot * (.75 + p.s * .55))), x0 = Math.round(p.x * dpr - side / 2), y0 = Math.round(p.y * dpr - side / 2);
        if (x0 < 0 || y0 < 0 || x0 + side >= wide || y0 + side >= tall) continue;
        for (let y = y0; y < y0 + side; y++) for (let x = x0; x < x0 + side; x++) { const i = (y * wide + x) * 4; data[i] = 226; data[i + 1] = 240; data[i + 2] = 255; data[i + 3] = Math.min(255, data[i + 3]! + shine); }
      }
    }
    ctx.putImageData(sheet, 0, 0);
    // The figure itself comes as its stars go; the one it replaces has left when they set off.
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalCompositeOperation = 'destination-over'; ctx.font = font; ctx.textBaseline = 'alphabetic'; ctx.shadowColor = 'rgba(0,8,18,.8)'; ctx.shadowBlur = size * .12 * dpr;
    for (const cell of this.cells) {
      const age = now - cell.at, come = ease((age - SETTLE + 500) / 700), leave = cell.before ? 1 - ease(age / 320) : 0;
      if (leave > 0) { ctx.fillStyle = `rgba(244,249,255,${leave})`; ctx.fillText(cell.before!, cell.x, pad + size * .78); }
      if (come > 0) { ctx.fillStyle = `rgba(244,249,255,${come})`; ctx.fillText(cell.char, cell.x, pad + size * .78); }
    }
    ctx.shadowBlur = 0; ctx.globalCompositeOperation = 'source-over'; ctx.setTransform(1, 0, 0, 1, 0, 0); this.done = !busy;
    this.setAttribute('drawn', '');
  };
}
defineElement('mp-nexus-star-clock', MPNexusStarClock);
