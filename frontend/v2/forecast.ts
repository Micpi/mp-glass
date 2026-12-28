import { LitElement, css, html, nothing, svg } from 'lit';
import { tr, locale } from '../i18n';
import { defineElement } from '../registry';
/** One hour of the forecast of a weather entity. */
export interface Hour { at: number; state: string; temperature: number; rain: number; chance: number; wind: number }
const num = (v: unknown) => { const n = Number(v); return v === null || v === undefined || v === '' || !Number.isFinite(n) ? undefined : n; };
/** What `weather.get_forecasts` answers, in order, without what has no hour or no temperature. */
export function readHours(list: unknown): Hour[] {
  return (Array.isArray(list) ? list : []).flatMap(h => { const at = Date.parse(String(h?.datetime ?? '')), temperature = num(h?.temperature); return Number.isFinite(at) && temperature !== undefined ? [{ at, state: String(h.condition ?? ''), temperature, rain: Math.max(0, num(h.precipitation) ?? 0), chance: Math.min(100, Math.max(0, num(h.precipitation_probability) ?? (num(h.precipitation) ? 100 : 0))), wind: Math.max(0, num(h.wind_speed) ?? 0) }] : []; }).sort((a, b) => a.at - b.at);
}
/** The weather at any minute: the sky of the hour, the figures slid between two hours. */
export function hourAt(hours: Hour[], at: number): Hour | undefined {
  if (!hours.length) return undefined; let i = hours.findIndex(h => h.at > at); if (i < 0) i = hours.length; const a = hours[Math.max(0, i - 1)]!, b = hours[Math.min(hours.length - 1, i)]!, k = b.at > a.at ? Math.min(1, Math.max(0, (at - a.at) / (b.at - a.at))) : 0, m = (x: number, y: number) => x + (y - x) * k;
  return { at, state: a.state, temperature: m(a.temperature, b.temperature), rain: a.rain, chance: a.chance, wind: m(a.wind, b.wind) };
}
export const deg = (v: number) => `${Math.round(v) || 0}°`.replace('-', '−');
/** Rain drawn from drizzle to a downpour, whatever the unit it is told in. */
const INCH = 25.4;
export const dayStart = (at: number) => new Date(at).setHours(0, 0, 0, 0);
const RANK = ['lightning-rainy', 'lightning', 'hail', 'snowy', 'snowy-rainy', 'pouring', 'rainy', 'fog', 'windy', 'windy-variant', 'cloudy', 'partlycloudy', 'sunny', 'clear-night'];
/** The days a forecast covers, each with its sky, its lowest and its highest. */
export function daysOf(hours: Hour[]) {
  const days = new Map<number, Hour[]>(); for (const h of hours) { const d = dayStart(h.at); days.set(d, [...days.get(d) ?? [], h]); }
  return [...days].filter(([, list], i) => i === 0 || list.length >= 8).map(([start, list]) => { const light = list.filter(h => { const x = new Date(h.at).getHours(); return x >= 8 && x <= 20; }), seen = light.length ? light : list, count = (s: string) => seen.filter(h => h.state === s).length; const states = [...new Set(seen.map(h => h.state))], wet = states.filter(s => RANK.indexOf(s) >= 0 && RANK.indexOf(s) < 7 && count(s) >= 2).sort((a, b) => RANK.indexOf(a) - RANK.indexOf(b))[0]; return { start, low: Math.min(...list.map(h => h.temperature)), high: Math.max(...list.map(h => h.temperature)), state: wet ?? states.sort((a, b) => count(b) - count(a))[0]! }; });
}
const CLOUD = 'M7.5 17.5h9a3.6 3.6 0 0 0 .5-7.15A5.2 5.2 0 0 0 7 9.4a4.1 4.1 0 0 0 .5 8.1Z', RAYS = 'M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4', UP = 'translate(0 -3)';
/** The sign of a sky, drawn as the others of Nexus. */
export function skySign(state: string, size = 24) {
  const cloud = svg`<path d=${CLOUD} transform=${UP}/>`, draw = /lightning/.test(state) ? svg`${cloud}<path d="m12.5 15.5-2.5 3.500h3.500L11.5 22.5"/>` : state === 'rainy' || state === 'pouring' || state === 'hail' ? svg`${cloud}<path d="m9 17.5-1 3M12.700 17.500l-1 3M16.400 17.500l-1 3"/>` : /snowy/.test(state) ? svg`${cloud}<path d="M8.5 18.500h.01M12 18.500h.01M15.5 18.500h.01M10.200 21.500h.01M13.800 21.500h.01" stroke-width="2.600"/>`
    : state === 'fog' ? svg`<path d="M4 9h16M6 13h12M4 17h16"/>` : /windy/.test(state) ? svg`<path d="M3 9h11a2.700 2.700 0 1 0-2.700-2.700M3 13h15a2.700 2.700 0 1 1-2.700 2.700M3 17h7"/>` : state === 'cloudy' ? svg`<path d=${CLOUD}/>` : state === 'partlycloudy' ? svg`<path d="M8.200 8.600A3.800 3.800 0 0 1 15 6.200M10.5 1.500v1.700M4.600 4l1.200 1.200M16.400 4l-1.200 1.200M2.5 9.500h1.700"/><path d=${CLOUD} transform="translate(1.5 2.5)"/>` : state === 'clear-night' ? svg`<path d="M19.5 14.500A8 8 0 0 1 9.5 4.500a8 8 0 1 0 10 10Z"/>` : svg`<circle cx="12" cy="12" r="4"/><path d=${RAYS}/>`;
  return html`<svg class="sign" viewBox="0 0 24 24" width=${size} height=${size} fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${draw}</svg>`;
}
/** The days to come: one is chosen, then a finger runs along its hours. Sends `mp-forecast-at`. */
export class MPNexusForecast extends LitElement {
  static properties = { hours: { attribute: false }, at: { type: Number }, up: { attribute: false }, words: {}, phone: { type: Boolean }, inches: { type: Boolean }, wide: { state: true } };
  static styles = css`
    :host{display:grid;grid-template-columns:minmax(0,1fr);gap:4px;color:#f4f9ff;touch-action:none;user-select:none;-webkit-user-select:none}
    .days{display:flex;gap:2px}.days button{flex:1 1 0;min-width:0;min-height:48px;border:0;background:none;color:#dbe7f2;font:inherit;font-size:15px;display:flex;align-items:center;justify-content:center;gap:9px;cursor:pointer;border-radius:12px;padding:0 4px;white-space:nowrap}.days b{font-weight:600}.days small{font-size:14px;color:#c3d3e2}.days button[aria-pressed=true]{color:#8fcaff}.days em{font-style:normal;color:#fff;margin-right:2px}button:focus-visible,.lane:focus-visible{outline:2px solid #8fcaff;outline-offset:1px;border-radius:10px}
    .sign{flex:none}.lane{position:relative;height:92px;cursor:pointer;touch-action:none}.lane svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}.lane text{font-size:13px;fill:#dbe7f2;text-anchor:middle}.lane .deg{fill:#fff;font-weight:600}
    :host([phone]) .days button{flex-direction:column;gap:1px;min-height:62px;font-size:13px}:host([phone]) .days small{font-size:13px}
    @media(max-height:480px){.lane{height:64px}:host([phone]) .days button{flex-direction:row;min-height:44px;gap:6px}}
  `;
  hours: Hour[] = []; at = Date.now(); up: (at: number) => number = () => 0; words = ''; phone = false; inches = false; private wide = 0;
  private size = new ResizeObserver(() => { const w = this.clientWidth; if (w !== this.wide) this.wide = w; });
  connectedCallback() { super.connectedCallback(); this.size.observe(this); } disconnectedCallback() { super.disconnectedCallback(); this.size.disconnect(); }
  private get first() { return this.hours[0]!.at; } private get last() { return this.hours.at(-1)!.at; }
  private tell(at: number) { this.dispatchEvent(new CustomEvent('mp-forecast-at', { detail: Math.min(this.last, Math.max(Math.max(this.first, Date.now() - 3_600_000), at)) })); }
  private slide = (e: PointerEvent) => { const el = e.currentTarget as HTMLElement; if (e.type === 'pointerdown') { if (e.button) return; el.setPointerCapture(e.pointerId); } else if (!el.hasPointerCapture(e.pointerId)) return; const r = el.getBoundingClientRect(), k = Math.min(1, Math.max(0, (e.clientX - r.left - 10) / (r.width - 20))); this.tell(dayStart(this.at) + k * 86_340_000); };
  private keys = (e: KeyboardEvent) => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 6, PageDown: -6 }[e.key]; if (!d) return; e.preventDefault(); this.tell(this.at + d * 3_600_000); };
  protected render() {
    if (!this.hours.length) return nothing;
    const short = this.phone || this.wide < 860, days = daysOf(this.hours), day = dayStart(this.at), name = (t: number) => { const n = Math.round((t - dayStart(Date.now())) / 86_400_000); return n === 0 ? short ? tr('Auj.') : tr('Aujourd’hui') : n === 1 ? tr('Demain') : new Intl.DateTimeFormat(locale(), { weekday: short ? 'short' : 'long' }).format(t).replace(/^./, c => c.toUpperCase()); };
    return html`<div class="days" role="group" aria-label=${tr('Jour')}>${days.slice(0, 5).map(d => html`<button aria-pressed=${d.start === day} @click=${() => this.tell(d.start + (this.at - day))}><b>${name(d.start)}</b>${skySign(d.state, this.phone ? 20 : 22)}<small><em>${deg(d.high)}</em> ${deg(d.low)}</small></button>`)}</div>
      <div class="lane" role="slider" tabindex="0" aria-label=${tr('Heure des prévisions')} aria-valuemin="0" aria-valuemax="24" aria-valuenow=${((this.at - day) / 3_600_000).toFixed(1)} aria-valuetext=${this.words} @pointerdown=${this.slide} @pointermove=${this.slide} @keydown=${this.keys}>${this.wide ? this.curve(day) : nothing}</div>`;
  }
  private curve(day: number) {
    const W = this.wide, H = innerHeight <= 480 ? 64 : 92, foot = H - 20, top = 24, X = (t: number) => 10 + (t - day) / 86_400_000 * (W - 20), list = this.hours.filter(h => h.at >= day - 3_600_000 && h.at <= day + 90_000_000), inner = list.filter(h => h.at >= day && h.at <= day + 86_400_000), lo = Math.min(...inner.map(h => h.temperature)), hi = Math.max(...inner.map(h => h.temperature)), span = Math.max(4, hi - lo), Y = (v: number) => foot - 8 - (v - lo) / span * (foot - 8 - top);
    const pts = inner.map(h => [X(h.at), Y(h.temperature)] as const), line = pts.map(([x, y], i) => { if (!i) return `M${x.toFixed(1)} ${y.toFixed(1)}`; const [a, b] = pts[i - 1]!, m = (a + x) / 2; return `C${m.toFixed(1)} ${b.toFixed(1)} ${m.toFixed(1)} ${y.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`; }).join('');
    const light = Array.from({ length: 49 }, (_, i) => { const t = day + i * 1_800_000; return Math.min(1, Math.max(0, (this.up(t) + 6) / 9)); }), now = hourAt(this.hours, this.at)!, x = X(this.at), y = Y(now.temperature), step = W < 520 ? 6 : 3;
    const clock = new Intl.DateTimeFormat(locale(), { hour: 'numeric' });
    const top1 = inner.find(h => h.temperature === hi)!, away = (h: Hour) => Math.abs(X(h.at) - x) > 64;
    return svg`<svg aria-hidden="true"><defs><linearGradient id="sky">${light.map((v, i) => svg`<stop offset=${(i / 48).toFixed(4)} stop-color="#ffd98a" stop-opacity=${(v * .13).toFixed(3)}/>`)}</linearGradient><linearGradient id="heat" x1="0" x2="0" y1=${foot} y2=${top} gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#8fcaff"/><stop offset="1" stop-color="#ffb27a"/></linearGradient></defs>
      <rect x="10" y=${top - 14} width=${W - 20} height=${foot - top + 14} rx="6" fill="url(#sky)"/>
      ${inner.filter(h => h.chance >= 20 && h.at < day + 86_400_000).map(h => { const tall = Math.min(1, .18 + h.rain * (this.inches ? INCH : 1) / 4) * (foot - top) * .8, one = (W - 20) / 24; return svg`<rect x=${(X(h.at) + one * .18).toFixed(1)} y=${(foot - tall).toFixed(1)} width=${(one * .64).toFixed(1)} height=${tall.toFixed(1)} rx="2" fill="#6fc4ee" opacity=${(.2 + h.chance / 100 * .42).toFixed(2)}/>`; })}
      <path d=${`M10 ${foot}H${W - 10}`} stroke="#dfeaf6" stroke-opacity=".28"/><path d=${line} fill="none" stroke="url(#heat)" stroke-width="2.4" stroke-linecap="round"/>
      ${Array.from({ length: 24 / step + 1 }, (_, i) => i * step).map(h => svg`<text x=${Math.min(W - 16, Math.max(16, X(day + h * 3_600_000)))} y=${H - 4}>${h === 24 ? '' : clock.format(new Date(day).setHours(h))}</text>`)}
      ${[top1].filter(away).map(h => svg`<text class="deg" x=${Math.min(W - 18, Math.max(18, X(h.at)))} y=${Y(h.temperature) - 8}>${deg(h.temperature)}</text>`)}
      <path d=${`M${x.toFixed(1)} ${top - 14}V${foot}`} stroke="#fff" stroke-opacity=".75" stroke-width="1.5"/><circle cx=${x} cy=${y} r="7" fill="#fff"/><circle cx=${x} cy=${y} r="13" fill="#fff" opacity=".2"/>
      <text class="deg" x=${x + (x > W - 60 ? -14 : 14)} y=${Math.max(top - 2, y - 10)} style=${`text-anchor:${x > W - 60 ? 'end' : 'start'}`}>${deg(now.temperature)}</text></svg>`;
  }
}
defineElement('mp-nexus-forecast', MPNexusForecast);
declare global { interface HTMLElementTagNameMap { 'mp-nexus-forecast': MPNexusForecast } }
