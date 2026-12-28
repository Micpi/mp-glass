import type { Sun } from './sun';
/**
 * Any photo, at any hour. The photo is read once: where its sky is, which lights are on, and at what height of the sun it
 * was taken. It is then lit again for the sun asked for: at its own hour it stays as it was taken. One draw per change, no loop.
 */
type RGB = [number, number, number];
interface Light { el: number; exposure: number; tint: RGB; zenith: RGB; horizon: RGB; lamps: number; sat: number }
export const lin = (v: number) => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
const hex = (h: string): RGB => [1, 3, 5].map(i => lin(parseInt(h.slice(i, i + 2), 16) / 255)) as RGB;
/** What the light is worth for a height of the sun, in degrees. */
const LIGHTS: Light[] = [
  { el: -18, exposure: .07, tint: [.5, .68, 1.2], zenith: hex('#040918'), horizon: hex('#0c1a34'), lamps: 1, sat: .55 },
  { el: -9, exposure: .13, tint: [.6, .74, 1.2], zenith: hex('#0a1630'), horizon: hex('#26365c'), lamps: 1, sat: .7 },
  { el: -4, exposure: .27, tint: [.86, .84, 1.08], zenith: hex('#1d3158'), horizon: hex('#c4694c'), lamps: 1, sat: .92 },
  { el: 1, exposure: .55, tint: [1.2, .95, .76], zenith: hex('#41639a'), horizon: hex('#f4a35c'), lamps: .85, sat: 1.05 },
  { el: 8, exposure: .85, tint: [1.12, .99, .86], zenith: hex('#4684c4'), horizon: hex('#e8d3b4'), lamps: .5, sat: 1.04 },
  { el: 22, exposure: 1, tint: [1.02, 1, .97], zenith: hex('#3a80cc'), horizon: hex('#c0dcf0'), lamps: .35, sat: 1 },
  { el: 60, exposure: 1.06, tint: [1, 1, 1], zenith: hex('#2b73c6'), horizon: hex('#b4d8f2'), lamps: .3, sat: 1 },
];
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export function lightAt(el: number): Light {
  const e = Math.min(60, Math.max(-18, el)), i = Math.max(1, LIGHTS.findIndex(l => l.el >= e)), a = LIGHTS[i - 1]!, b = LIGHTS[i]!, t = (e - a.el) / (b.el - a.el);
  const m = (x: RGB, y: RGB) => x.map((v, k) => mix(v, y[k]!, t)) as RGB;
  return { el: e, exposure: mix(a.exposure, b.exposure, t), tint: m(a.tint, b.tint), zenith: m(a.zenith, b.zenith), horizon: m(a.horizon, b.horizon), lamps: mix(a.lamps, b.lamps, t), sat: mix(a.sat, b.sat, t) };
}
export const lab = (r: number, g: number, b: number): RGB => {
  const x = (.4124 * r + .3576 * g + .1805 * b) / .9505, y = .2126 * r + .7152 * g + .0722 * b, z = (.0193 * r + .1192 * g + .9505 * b) / 1.089;
  const f = (t: number) => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
};
/** A skyline told by hand, points [x, y] across the photo from 0 to 1: the line is then looked for right beside it. */
export type Guide = [number, number][];
export const guideAt = (g: Guide, x: number) => { const j = Math.max(1, g.findIndex(p => p[0] >= x)), a = g[j - 1]!, b = g[j] ?? a; return b[0] === a[0] ? a[1] : a[1] + (b[1] - a[1]) * Math.min(1, Math.max(0, (x - a[0]) / (b[0] - a[0]))); };
const inside = (g: Guide, x: number, y: number) => { let odd = false; g.forEach(([ax, ay], i) => { const [bx, by] = g[(i + 1) % g.length]!; if (ay > y !== by > y && x < ax + (bx - ax) * (y - ay) / (by - ay)) odd = !odd; }); return odd; };
export interface Reading { width: number; height: number; mask: Uint8ClampedArray; sky: number; own: number; horizon: number; sunX: number; warm: boolean; cast: RGB; lit: number; line: Int32Array | undefined }

export function blur(src: Float32Array, w: number, h: number, r: number) {
  const pass = (a: Float32Array, n: number, m: number, at: (i: number, j: number) => number) => {
    const out = new Float32Array(a.length);
    for (let j = 0; j < m; j++) { let s = 0; for (let i = -r; i <= r; i++) s += a[at(Math.min(n - 1, Math.max(0, i)), j)]!;
      for (let i = 0; i < n; i++) { out[at(i, j)] = s / (2 * r + 1); s += a[at(Math.min(n - 1, i + r + 1), j)]! - a[at(Math.max(0, i - r), j)]!; } }
    return out;
  };
  return pass(pass(src, w, h, (i, j) => j * w + i), h, w, (i, j) => i * w + j);
}

/**
 * The line under an open sky, one height per column: the sharpest edge met first from the top, kept continuous along the
 * picture. Nothing when the top of the picture is no sky (a ceiling) or when no edge crosses it (a plain texture).
 */
export const TUNE = { pass: .35, lambda: 2, jump: 80, low: 0, grain: .1, from: 3, gain: 7 };
export function horizonLine(L: Float32Array, A: Float32Array, B: Float32Array, rough: Float32Array, w: number, h: number, hint?: Guide, near = .03): Int32Array | undefined {
  let sl = 0, sb = 0, sr = 0, m = 0; for (let y = 2; y < h * .07; y++) for (let x = 0; x < w; x++) { const i = y * w + x; sl += L[i]!; sb += B[i]!; sr += rough[i]!; m++; }
  if (hint === undefined && (sb / m > 5 && sl / m < 64 || sr / m > 9)) return undefined;
  const k = 5, y0 = 6, y1 = Math.round(h * .94), cost = new Float32Array(w * h).fill(1e9), sharp = new Float32Array(w * h);
  for (let x = 0; x < w; x++) {
    let run = 0;
    for (let y = 2; y < y1; y++) {
      const i = y * w + x, u = i - w, d = i + w, g = Math.abs(L[u]! - L[d]!) + .6 * (Math.abs(A[u]! - A[d]!) + Math.abs(B[u]! - B[d]!)); sharp[i] = g;
      if (y >= y0) {
        let al = 0, aa = 0, ab = 0, bl = 0, ba = 0, bb = 0; for (let t = 1; t <= k; t++) { const p = i - t * w, q = Math.min(h - 1, y + t) * w + x; al += L[p]!; aa += A[p]!; ab += B[p]!; bl += L[q]!; ba += A[q]!; bb += B[q]!; }
        const dl = (al - bl) / k, e = (dl > 0 ? dl : -.55 * dl) + .5 * Math.hypot((aa - ba) / k, (ab - bb) / k);
        cost[i] = run - 1.6 * Math.min(45, e) * Math.min(1, g / TUNE.gain) ** 2 - TUNE.low * y + (hint && Math.abs(y / h - guideAt(hint, x / w)) > near ? 1e6 : 0);
      }
      run += TUNE.pass * Math.max(0, g - TUNE.from) + TUNE.grain * Math.max(0, rough[i]! - 3);
    }
  }
  const from = new Int32Array(w * h), best = new Float32Array(w * h).fill(1e9), lambda = TUNE.lambda, jump = TUNE.jump;
  for (let y = y0; y < y1; y++) best[y * w] = cost[y * w]!;
  for (let x = 1; x < w; x++) {
    let any = 1e9, anyY = y0; for (let y = y0; y < y1; y++) if (best[y * w + x - 1]! < any) { any = best[y * w + x - 1]!; anyY = y; }
    const v = new Float32Array(h), f = new Int32Array(h); for (let y = y0; y < y1; y++) { v[y] = best[y * w + x - 1]!; f[y] = y; }
    for (let y = y0 + 1; y < y1; y++) if (v[y - 1]! + lambda < v[y]!) { v[y] = v[y - 1]! + lambda; f[y] = f[y - 1]!; }
    for (let y = y1 - 2; y >= y0; y--) if (v[y + 1]! + lambda < v[y]!) { v[y] = v[y + 1]! + lambda; f[y] = f[y + 1]!; }
    for (let y = y0; y < y1; y++) { const far = any + jump < v[y]!; best[y * w + x] = (far ? any + jump : v[y]!) + cost[y * w + x]!; from[y * w + x] = far ? anyY : f[y]!; }
  }
  const line = new Int32Array(w); let y = y0; for (let t = y0; t < y1; t++) if (best[t * w + w - 1]! < best[y * w + w - 1]!) y = t;
  for (let x = w - 1; x >= 0; x--) { line[x] = y; y = from[y * w + x]!; }
  let good = 0; for (let x = 0; x < w; x++) { let g = 0; for (let t = -2; t <= 2; t++) g = Math.max(g, sharp[(line[x]! + t) * w + x]!); if (g > 5) good++; }
  return hint || good > w * .55 ? line : undefined;
}
/** Branches over the sky, a roof beside it: each point goes to the side whose colours it has, then follows the edges of the photo. */
function skyColours(L: Float32Array, A: Float32Array, B: Float32Array, rough: Float32Array, line: Int32Array, w: number, h: number) {
  const n = w * h, bin = (i: number) => Math.min(24, Math.max(0, (L[i]! / 4) | 0)) * 441 + Math.min(20, Math.max(0, Math.round(A[i]! / 6) + 10)) * 21 + Math.min(20, Math.max(0, Math.round(B[i]! / 6) + 10));
  const up = new Float32Array(25 * 441), down = new Float32Array(25 * 441); let nu = 1, nd = 1;
  for (let i = 0; i < n; i++) { const x = i % w, y = (i / w) | 0; if (y < line[x]! - 2) { up[bin(i)]!++; nu++; } else if (y > line[x]! + 2) { down[bin(i)]!++; nd++; } }
  let bright = 0, bn = 1; for (let i = 0; i < n; i++) if (((i / w) | 0) < line[i % w]! - 2) { bright += L[i]!; bn++; }
  const dark = bright / bn * .42, p = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = i % w, y = (i / w) | 0, d = y - line[x]!, u = (up[bin(i)]! + .5) / nu, v = (down[bin(i)]! + .5) / nd;
    // Far above the line it is sky unless its colour says otherwise; below the line it never is.
    p[i] = d > 3 || line[x]! < 9 ? 0 : d > -1 ? .5 * u / (u + v) : Math.min(1, u / (u + v * (rough[i]! > 7 || L[i]! < dark ? 1.6 : .04)));
  }
  const f = guided(L, p, w, h, 4, 18); for (let i = 0; i < n; i++) if (((i / w) | 0) - line[i % w]! > 2) f[i] = 0;
  return f;
}
/** Guided filter: smooths `p` without crossing the edges of `g`. */
function guided(g: Float32Array, p: Float32Array, w: number, h: number, r: number, eps: number) {
  const mg = blur(g, w, h, r), mp = blur(p, w, h, r), gg = blur(g.map(v => v * v), w, h, r), gp = blur(g.map((v, i) => v * p[i]!), w, h, r), a = new Float32Array(g.length), b = new Float32Array(g.length);
  for (let i = 0; i < g.length; i++) { a[i] = (gp[i]! - mg[i]! * mp[i]!) / (gg[i]! - mg[i]! * mg[i]! + eps); b[i] = mp[i]! - a[i]! * mg[i]!; }
  const ma = blur(a, w, h, r), mb = blur(b, w, h, r); return g.map((v, i) => ma[i]! * v + mb[i]!);
}

/** Reads a photo once: sky, lamps, soft clouds, own hour. */
export function readPhoto(data: Uint8ClampedArray, w: number, h: number, hint?: Guide, near?: number, also?: Guide): Reading {
  const n = w * h, L = new Float32Array(n), A = new Float32Array(n), B = new Float32Array(n), R = new Float32Array(n), G = new Float32Array(n), U = new Float32Array(n);
  for (let i = 0; i < n; i++) { const r = lin(data[i * 4]! / 255), g = lin(data[i * 4 + 1]! / 255), b = lin(data[i * 4 + 2]! / 255); R[i] = r; G[i] = g; U[i] = b; const c = lab(r, g, b); L[i] = c[0]; A[i] = c[1]; B[i] = c[2]; }
  const l1 = blur(L, w, h, 1), a1 = blur(A, w, h, 1), b1 = blur(B, w, h, 1);
  const step = (i: number, j: number) => Math.abs(l1[i]! - l1[j]!) + .7 * Math.abs(a1[i]! - a1[j]!) + .7 * Math.abs(b1[i]! - b1[j]!);
  const edge = new Float32Array(n);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; edge[i] = Math.max(step(i, y * w + Math.min(w - 1, x + 2)), step(i, y * w + Math.max(0, x - 2)), step(i, Math.min(h - 1, y + 2) * w + x), step(i, Math.max(0, y - 2) * w + x)); }
  const rough = blur(edge, w, h, 3);
  const sky = new Float32Array(n); let area = 0;
  let seam = (TUNE.from = 3, horizonLine(L, A, B, rough, w, h, hint, near));
  // A sky full of clouds has edges of its own: only the strong ones count then.
  if (seam) { let sum = 0, m = 1; for (let x = 0; x < w; x += 2) for (let y = 3; y < seam[x]! - 4; y += 2) { sum += rough[y * w + x]!; m++; } if (sum / m > 2.2) { TUNE.from = 22; seam = horizonLine(L, A, B, rough, w, h, hint, near) ?? seam; } }
  if (seam) { const p = skyColours(L, A, B, rough, seam, w, h); for (let i = 0; i < n; i++) if (p[i]! > .5 || also && inside(also, (i % w + .5) / w, (((i / w) | 0) + .5) / h)) { sky[i] = 1; area++; } }
  else {
    // Indoors: the sky is in the windows, brighter than anything else up there.
    // Smooth regions: neighbours of nearly the same colour, whatever slow gradient runs across them.
    const id = new Int32Array(n).fill(-1), stack: number[] = [];
    interface Region { id: number; n: number; L: number; y: number; bottom: number; top: number; blue: number; under: number; underN: number; x0: number; x1: number; low: number; rough: number }
    const regions: Region[] = [];
    for (let s = 0; s < n; s++) {
      if (id[s] !== -1 || edge[s]! > 4.5 || rough[s]! > 6) continue;
      const reg: Region = { id: regions.length, n: 0, L: 0, y: 0, bottom: 0, top: 0, blue: 0, under: 0, underN: 0, x0: w, x1: 0, low: 0, rough: 0 };
      stack.push(s); id[s] = reg.id;
      while (stack.length) {
        const i = stack.pop()!, x = i % w, y = (i / w) | 0;
        reg.n++; reg.L += L[i]!; reg.y += y; reg.blue += B[i]!; reg.rough += rough[i]!; if (y > h - 4) reg.bottom++; if (y < 3) reg.top++; if (y > h * .62) reg.low++; if (x < reg.x0) reg.x0 = x; if (x > reg.x1) reg.x1 = x;
        for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y ? i - w : -1, y < h - 1 ? i + w : -1]) if (j >= 0 && id[j] === -1 && edge[j]! < 7.5 && step(i, j) < 2.6) { id[j] = reg.id; stack.push(j); }
      }
      regions.push(reg);
    }
    // Under its lower edge a sky has something darker, or at least rougher.
    for (let x = 0; x < w; x++) for (let y = 1; y < h - 9; y++) { const i = y * w + x, r = id[i]!; if (r >= 0 && id[i + w] !== r) { const j = i + 7 * w; if (id[j] !== r) { regions[r]!.under += L[j]!; regions[r]!.underN++; } } }
    const big = regions.filter(r => r.n > n * .006);
    const candidate = big.filter(r => r.bottom < w * .12 && r.low < r.n * .3 && r.y / r.n < h * .56 && (r.underN ? r.L / r.n > r.under / r.underN + 2 : false));
    const brightest = Math.max(0, ...candidate.filter(r => r.n > n * .012).map(r => r.L / r.n));
    // Indoors, a warm ceiling is smooth too, but the sky in the windows is far brighter and bluer.
    const skies = candidate.filter(r => { const light = r.L / r.n; return light > brightest * .74 && !(r.blue / r.n > 9 && light < 62 && r.top > 0 && brightest > 70); });
    const keep = new Set(skies.map(r => r.id));
    for (let i = 0; i < n; i++) if (keep.has(id[i]!)) { sky[i] = 1; area++; }
    if (area > n * .015) for (let round = 0; round < 3; round++) {
      const near = blur(sky, w, h, 5), nearL = blur(sky.map((v, i) => v * L[i]!), w, h, 5), nearA = blur(sky.map((v, i) => v * A[i]!), w, h, 5), nearB = blur(sky.map((v, i) => v * B[i]!), w, h, 5);
      for (let i = 0; i < n; i++) if (!sky[i] && near[i]! > .3) { const k = near[i]!, d = Math.abs(L[i]! - nearL[i]! / k) * .8 + .6 * (Math.abs(A[i]! - nearA[i]! / k) + Math.abs(B[i]! - nearB[i]! / k)); if (d < 13) sky[i] = 1; }
    }
  }
  area = 0; let bottom = 0; const rows = new Float32Array(h);
  for (let i = 0; i < n; i++) if (sky[i]) { area++; rows[(i / w) | 0]!++; }
  for (let y = h - 1; y >= 0; y--) if (rows[y]! > w * .03) { bottom = y; break; }
  const has = area > n * .02;
  // The hour of the photo: the light whose zenith and horizon look most like its own.
  let own = 8, warm = false, sunX = .5;
  if (has) {
    const top: RGB = [0, 0, 0], low: RGB = [0, 0, 0]; let tn = 0, ln = 0; const first = rows.findIndex(v => v > w * .03), a = first + (bottom - first) * .35, b = first + (bottom - first) * .72, col = new Float32Array(w), cn = new Float32Array(w);
    for (let i = 0; i < n; i++) if (sky[i]) { const y = (i / w) | 0, c = [R[i]!, G[i]!, U[i]!]; if (y < a) { tn++; c.forEach((v, k) => top[k]! += v); } if (y > b) { ln++; c.forEach((v, k) => low[k]! += v); col[i % w]! += R[i]! - U[i]! * .6; cn[i % w]!++; } }
    const t = lab(...top.map(v => v / Math.max(1, tn)) as RGB), l = lab(...low.map(v => v / Math.max(1, ln)) as RGB); let best = 1e9;
    for (let e = -18; e <= 45; e += .5) { const q = lightAt(e), z = lab(...q.zenith), o = lab(...q.horizon), d = Math.hypot(t[0] - z[0], .7 * (t[1] - z[1]), .7 * (t[2] - z[2])) + Math.hypot(l[0] - o[0], .7 * (l[1] - o[1]), .7 * (l[2] - o[2])); if (d < best) { best = d; own = e; } }
    warm = l[2] > 12 && own < 12; const smooth = blur(Float32Array.from(col, (v, x) => cn[x] ? v / cn[x]! : 0), w, 1, Math.round(w * .06)); let m = -1; smooth.forEach((v, x) => { if (v > m) { m = v; sunX = x / w; } });
  }
  // Lamps: warm, and brighter than what surrounds them. Clouds: what the sky holds beyond its slow gradient.
  const wide = blur(L, w, h, Math.round(w * .06)), skyWide = blur(sky, w, h, 14), skyL = blur(sky.map((v, i) => v * L[i]!), w, h, 14), lamps = new Float32Array(n), cloud = new Float32Array(n), soft = blur(sky, w, h, 1);
  for (let i = 0; i < n; i++) {
    if (sky[i]) cloud[i] = Math.min(1, Math.abs(L[i]! - skyL[i]! / Math.max(.05, skyWide[i]!)) / 11);
    else { const heat = Math.min(1, Math.max(0, (B[i]! - 14) / 26)), up = Math.min(1, Math.max(0, (L[i]! - wide[i]! * 1.35 - 3) / 18)), bright = Math.min(1, Math.max(0, (L[i]! - 30) / 34)); lamps[i] = heat * up * bright * Math.min(1, Math.max(0, (rough[i]! - 3) / 4)); }
  }
  const cast: RGB = [0, 0, 0]; let cw = 1e-6;
  for (let i = 0; i < n; i++) if (!sky[i] && lamps[i]! < .15) { cast[0] += R[i]!; cast[1] += G[i]!; cast[2] += U[i]!; cw += .2126 * R[i]! + .7152 * G[i]! + .0722 * U[i]!; }
  for (let k = 0; k < 3; k++) cast[k] = Math.min(2.2, Math.max(.45, cast[k]! / cw));
  const puff = blur(cloud, w, h, 2), lampSoft = blur(lamps, w, h, 2), mask = new Uint8ClampedArray(n * 4);
  for (let i = 0; i < n; i++) { mask[i * 4] = has ? soft[i]! * 255 : 0; mask[i * 4 + 1] = Math.max(lamps[i]!, lampSoft[i]!) * 255; mask[i * 4 + 2] = puff[i]! * 255; mask[i * 4 + 3] = 255; }
  return { width: w, height: h, mask, sky: has ? area / n : 0, own, horizon: has ? bottom / h : .5, sunX, warm, cast, lit: lamps.reduce((a, v) => a + v, 0) / n, line: seam };
}

const VERT = '#version 300 es\nin vec2 p;out vec2 uv;void main(){uv=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
const FRAG = `#version 300 es
precision highp float;in vec2 uv;out vec4 o;
uniform sampler2D photo,mask;uniform vec2 size,crop,pos,msize;uniform vec3 tintR,zen,hor,sunCol;uniform vec2 sun;
uniform float dusk,puffs,gain,sat,lampOn,lampOwn,horizon,hasSky,same,elev,night,dim,aspect,cover,rain,snow,drift,fog;
vec3 L(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}
vec3 S(vec3 c){c=clamp(c,0.,1.);return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
float rnd(vec2 q){q=fract(q*vec2(123.34,456.21));q+=dot(q,q+45.32);return fract(q.x*q.y);}
float vn(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(rnd(i),rnd(i+vec2(1,0)),f.x),mix(rnd(i+vec2(0,1)),rnd(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 q){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(q);q=q*2.03+vec2(17.3,9.1);a*=.5;}return s;}
void main(){
  vec2 q=pos+(uv-.5)*crop;vec3 raw=texture(photo,q).rgb,c=L(raw);
  vec3 m=texture(mask,q).rgb;float sky=smoothstep(.36,.72,m.r)*hasSky,lamp=m.g,cloud=m.b*puffs;
  // The ground, lit again.
  if(dusk>0.){ // By day the small lights go out: a warm point brighter than all around it takes the colour of its surroundings.
    vec3 ring=vec3(0.);for(int i=0;i<16;i++){float t=float(i)*.3927,k=i%2==0?.006:.0125;ring+=log(L(texture(photo,q+vec2(cos(t),sin(t)*aspect)*k).rgb)+.0015);}ring=exp(ring/16.)-.0015;
    // Its excess of light is pressed down, never cut: a brighter point stays a little brighter, so that no rim is drawn around it.
    float b=lum(ring)+.0015,l=lum(c)+.0001,want=l>1.12*b?(1.12*b+.1*(l-1.12*b))/l:1.,spot=smoothstep(.95,1.3,c.r/(c.b+.004))*(1.-smoothstep(.028,.06,b))*dusk;
    c=mix(c,mix(c,ring*vec3(.8,.9,1.05)*(l/b),1.-want)*want,spot);}
  float hot=smoothstep(.35,1.3,(c.r-c.b*1.25)/(lum(c)+.004))*dusk;vec3 g=mix(mix(vec3(lum(c)),c,sat)*tintR,vec3(lum(c)*.8),hot*.85);
  float keep=lamp*lampOwn*(1.-dusk);
  vec3 lit=gain>1.?g*gain/(1.+lum(g)*(gain-1.)*1.15):g*gain;
  // The shadows of a dusk photo open up; a little air for the others, never a veil.
  float l0=lum(lit);lit*=1.+1.1*dusk*exp(-l0*5.)*smoothstep(.0,.035,l0);
  if(gain>1.)lit+=vec3(.006,.007,.009)*min(gain-1.,2.5)*(1.-.8*dusk);
  vec3 lampDay=mix(c,vec3(lum(c))*1.1,.35);
  lit=mix(lit,mix(lampDay*min(gain,1.25),c*1.06,lampOn),keep);
  // Low sun: warm on its side of the picture.
  float low=smoothstep(-3.,3.,elev)*(1.-smoothstep(10.,24.,elev));
  float side=exp(-pow(abs(q.x-clamp(sun.x,-.2,1.2)),1.5)*2.6);
  lit*=1.+low*side*vec3(.5,.24,.02)*(1.-cover);
  // Its sky, painted for the hour, with its own clouds in it.
  float h=clamp((horizon-q.y)/max(horizon,.12),0.,1.);
  vec3 s=mix(hor,zen,pow(h,.62));
  vec2 v=(q-sun)*vec2(aspect,1.);float d=length(v);
  float halo=exp(-d*3.4)*.75+exp(-d*13.)*.9;
  s+=sunCol*halo*smoothstep(-7.,0.,elev)*(1.-.62*smoothstep(8.,40.,elev))*(1.-.85*cover);
  // The clouds of the hour's weather, smaller towards the horizon, drifting with the wind.
  vec3 grey=lum(mix(hor,zen,.42))*vec3(.94,1.,1.07)*(1.-.32*rain+.16*snow);float deck=0.,puff=0.;
  if(cover>0.&&sky>.004){vec2 k=vec2((q.x-.5)*aspect,1.)*(.95/(h*.9+.24));puff=fbm(k*vec2(1.25,1.5)+vec2(-drift,drift*.12));float low0=mix(.74,.29,smoothstep(0.,.74,cover))-smoothstep(.74,1.,cover)*.62;deck=smoothstep(low0,low0+.33,puff);}
  
  float dens=smoothstep(.1,.85,cloud);
  vec3 cl=mix(mix(hor*.62+zen*.25,sunCol*.72,.35*exp(-d*2.)),vec3(.93,.95,.98),smoothstep(3.,18.,elev));
  cl=mix(cl,zen*1.5+vec3(.004,.006,.01),night);
  s=mix(s,cl,dens*mix(.62,.5,night)*(1.-cover));
  s=mix(s,mix(cl,grey,smoothstep(.4,1.,cover))*(1.24-.52*puff),deck*mix(.94,.8,night*(1.-cover)));
  s=mix(s,vec3(1.35,1.12,.8),smoothstep(.029,.022,d)*smoothstep(-1.5,.2,elev)*(1.-dens*.6)*(1.-deck));
  vec2 cell=floor(q*vec2(aspect,1.)*170.);float r=rnd(cell);vec2 f=fract(q*vec2(aspect,1.)*170.)-.5;
  s+=night*step(.9925,r)*smoothstep(.42,.05,length(f))*(.25+.75*rnd(cell+7.))*(.35+.65*h)*(1.-dens)*(1.-deck)*(1.-.7*cover)*vec3(.8,.88,1.);
  vec3 paint=mix(s,c,same*(1.-cover)),land=mix(lit,c,same);
  // Under the clouds the ground loses its colour and its contrast; the lamps keep theirs. The distance goes into the haze.
  float open=1.-keep,by=smoothstep(-6.,10.,elev);land=mix(land,vec3(lum(land))*vec3(.93,1.,1.09),cover*.32*open);land*=1.-cover*(.1+.16*rain)*by*open;
  // What is dark or warm is near: it keeps its blacks and its colours, the haze is for the distance.
  float far=smoothstep(.015,.16,lum(land))*(1.-.78*smoothstep(1.,1.45,(c.r+.01)/(c.b+.01)));
  land=mix(land,grey*.92,hasSky*open*cover*(.1+.3*rain+.42*snow)*exp(-abs(q.y-horizon)*8.)*far);
  // Fog lies in the distance, in banks along the horizon.
  if(fog>0.){float bank=.72+.56*fbm(vec2(q.x*aspect*1.7+3.,q.y*7.)),below=max(q.y-horizon,0.),above=max(horizon-q.y,0.);vec3 mist=mix(grey,hor,.3)*vec3(.91,1.,1.11);
    land=mix(land,mist*.92,hasSky*fog*open*min(.8,.86*bank*exp(-below*7.5-above*5.))*far);
    paint=mix(paint,mist,fog*min(.92,bank*exp(-above*4.5)));}
  vec3 outc=mix(land,paint,sky);
  outc*=dim;
  // The print: true blacks, some depth and the colours back, by day only. A photo shown at its own hour stays as it was taken.
  float print=smoothstep(-5.,3.,elev)*(1.-.8*same);vec3 e=S(outc);e=mix(e,max(e-.035,0.)/.965,print);e=mix(e,e*e*(3.-2.*e),.3*print);
  float y=dot(e,vec3(.2126,.7152,.0722)),ch=max(e.r,max(e.g,e.b))-min(e.r,min(e.g,e.b));e=max(y+(e-y)*(1.+mix(.26,.42,hasSky)*print*(1.-ch)),0.);
  o=vec4(e+(rnd(gl_FragCoord.xy*.013)-.5)/255.,1.);
}`;

/** The mask is small: it is drawn once at the size of the photo, following the photo's own edges. */
const REFINE = `#version 300 es
precision highp float;in vec2 uv;out vec4 o;uniform sampler2D photo,mask;uniform vec2 msize;
void main(){vec2 q=vec2(uv.x,1.-uv.y);vec3 raw=texture(photo,q).rgb,m=vec3(0.);float ws=0.;
  for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec2 t=q+vec2(x,y)*1.1/msize;vec3 d=texture(photo,t).rgb-raw;float w=exp(-dot(d,d)*90.-float(x*x+y*y)*.18);m+=texture(mask,t).rgb*w;ws+=w;}
  o=vec4(m/ws,1.);}`;

/** The weather, each from 0 to 1, as a Home Assistant weather entity tells it. */
export interface Air { cover: number; rain: number; snow: number; wind: number; fog?: number }

export class Daylight {
  private gl: WebGL2RenderingContext; private prog: WebGLProgram; private refine: WebGLProgram; private tex: WebGLTexture[] = []; private image = [1, 1]; reading?: Reading;
  /** The bearing the photo looks towards. */
  facing = 180;
  constructor(readonly canvas: HTMLCanvasElement) {
    const gl = this.gl = canvas.getContext('webgl2', { antialias: false, powerPreference: 'low-power', preserveDrawingBuffer: true })!;
    if (!gl) throw new Error('webgl2');
    const make = (type: number, text: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? ''); return s; };
    const link = (text: string) => { const p = gl.createProgram()!; gl.attachShader(p, make(gl.VERTEX_SHADER, VERT)); gl.attachShader(p, make(gl.FRAGMENT_SHADER, text)); gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); return p; };
    this.prog = link(FRAG); this.refine = link(REFINE);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  }
  /** `read` may do its part elsewhere than on the page. Nothing when the canvas was given back meanwhile. */
  async load(image: HTMLImageElement | ImageBitmap, hint?: Guide, near?: number, also?: Guide, read: (...from: Parameters<typeof readPhoto>) => Reading | Promise<Reading> = readPhoto) {
    const gl = this.gl, iw = image instanceof HTMLImageElement ? image.naturalWidth : image.width, ih = image instanceof HTMLImageElement ? image.naturalHeight : image.height;
    const draw = (max: number) => { const k = Math.min(1, max / Math.max(iw, ih)), c = document.createElement('canvas'); c.width = Math.round(iw * k); c.height = Math.round(ih * k); const x = c.getContext('2d', { willReadFrequently: true })!; x.drawImage(image, 0, 0, c.width, c.height); return { c, x }; };
    const small = draw(480), r = await read(small.x.getImageData(0, 0, small.c.width, small.c.height).data, small.c.width, small.c.height, hint, near, also);
    if (gl.isContextLost()) return undefined;
    this.reading = r;
    this.image = [iw, ih]; this.tex.forEach(t => gl.deleteTexture(t));
    const texture = (unit: number, put: () => void) => { const t = gl.createTexture()!; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); put(); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); return t; };
    const full = draw(2048).c;
    this.tex = [texture(0, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, full)), texture(1, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, r.width, r.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, r.mask))];
    const fine = texture(2, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, full.width, full.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)), frame = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, fine, 0); gl.viewport(0, 0, full.width, full.height); gl.useProgram(this.refine);
    gl.uniform1i(gl.getUniformLocation(this.refine, 'photo'), 0); gl.uniform1i(gl.getUniformLocation(this.refine, 'mask'), 1); gl.uniform2f(gl.getUniformLocation(this.refine, 'msize'), r.width, r.height); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(frame); this.tex.push(fine);
    // A sunset photo looks west, its sun where its sky burns; the others look south.
    this.facing = r.warm ? 285 - (r.sunX - .5) * 65 : 180;
    return r;
  }
  draw(sun: Sun, position: 'left' | 'center' | 'right' = 'center', dim = 1, air?: Air, drift = 0, spot?: { x: number; y: number }) {
    const gl = this.gl, r = this.reading; if (!r) return;
    const { width: w, height: h } = this.canvas, [iw, ih] = this.image as [number, number]; gl.viewport(0, 0, w, h); gl.useProgram(this.prog);
    const u = (n: string) => gl.getUniformLocation(this.prog, n), now = lightAt(sun.elevation), own = lightAt(r.own), k = Math.max(w / iw, h / ih), crop = [w / k / iw, h / k / ih] as const;
    const has = r.sky > 0, same = has ? Math.exp(-(((Math.max(-14, sun.elevation) - Math.max(-14, r.own)) / (r.own > 15 ? 14 : 2.6)) ** 2)) : 0;
    // A drawing without sky keeps its own colours: the hour only dims it and leans it a little.
    const soft = has ? 1 : .5, up = has ? Math.min(1, Math.max(0, (sun.elevation - r.own - 2) / 16)) * Math.min(1, Math.max(0, (14 - r.own) / 12)) : 0,
      tint = now.tint.map((v, i) => mix(mix(1, v / own.tint[i]!, has ? .85 : .55), v / r.cast[i]! ** .5, up)), gain = Math.min(6.5, (now.exposure / own.exposure) ** (has ? .92 : soft));
    gl.uniform1i(u('photo'), 0); gl.uniform1i(u('mask'), 2); gl.uniform2f(u('crop'), crop[0], crop[1]); 
    gl.uniform2f(u('pos'), position === 'left' ? crop[0] / 2 : position === 'right' ? 1 - crop[0] / 2 : .5, .5);
    gl.uniform3f(u('tintR'), tint[0]!, tint[1]!, tint[2]!); gl.uniform3f(u('zen'), ...now.zenith); gl.uniform3f(u('hor'), ...now.horizon);
    const e = sun.elevation, high = Math.min(1, Math.max(0, e / 20)); gl.uniform3f(u('sunCol'), 1, mix(.42, .93, high), mix(.13, .78, high));
    const turn = ((sun.azimuth - this.facing + 540) % 360) - 180; 
    // The light comes from where the sun is drawn, when it is.
    const across = position === 'left' ? crop[0] / 2 : position === 'right' ? 1 - crop[0] / 2 : .5;
    if (spot) gl.uniform2f(u('sun'), across + (spot.x - .5) / 1.02 * crop[0], .5 + (spot.y - .5) / 1.02 * crop[1]); else gl.uniform2f(u('sun'), .5 + turn / 65, r.horizon - e / 42);
    gl.uniform1f(u('gain'), gain); gl.uniform1f(u('sat'), mix(now.sat / Math.max(.8, own.sat), .74, up)); gl.uniform1f(u('lampOn'), Math.min(1, now.lamps + (air?.cover ?? 0) * .35)); gl.uniform1f(u('cover'), air?.cover ?? 0); gl.uniform1f(u('rain'), air?.rain ?? 0); gl.uniform1f(u('snow'), air?.snow ?? 0); gl.uniform1f(u('drift'), drift); gl.uniform1f(u('fog'), air?.fog ?? 0); gl.uniform1f(u('lampOwn'), own.el < 14 || now.el < 0 ? 1 : 0);
    gl.uniform1f(u('horizon'), r.horizon); gl.uniform1f(u('hasSky'), has ? 1 : 0); gl.uniform1f(u('same'), same); gl.uniform1f(u('elev'), e); gl.uniform1f(u('night'), Math.min(1, Math.max(0, (-5 - e) / 7))); gl.uniform1f(u('dim'), dim); gl.uniform1f(u('dusk'), up * Math.min(1, r.lit / .004)); gl.uniform1f(u('puffs'), r.own < -12 ? 0 : 1); gl.uniform1f(u('aspect'), iw / ih);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  /** Gives the graphics memory back at once. */
  free() { this.gl.getExtension('WEBGL_lose_context')?.loseContext(); }
}
