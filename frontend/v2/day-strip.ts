import { LitElement, css, html, nothing, svg } from 'lit';
import { locale, LanguageController, tr } from '../i18n';
import { mpIcon } from '../icons';
import { defineElement } from '../registry';
import { SLICES, type Day, type DayMark } from './replay';

const TONES = ['#ff9ac8', '#7fd4ff', '#a5efb4', '#d3b8ff'];
const MARKS: Record<DayMark['kind'], string> = { home: '#8ff0c8', away: '#9fb4c8', scene: '#c9a6ff', sunrise: '#ffd36b', sunset: '#ff9d78' };
/** The whole day passes in some thirty seconds. */
const LENGTH = 30_000, STEP = 100;
const RISE = 18;

/** The last 24 hours as one strip to run a finger along: sky, people, lights, warmth and openings. Sends `mp-day-at`. */
export class MPNexusDay extends LitElement {
  static properties = { day: { attribute: false }, at: { type: Number }, names: { attribute: false }, playing: { state: true } };
  static styles = css`
    :host{display:grid;grid-template-columns:44px minmax(0,1fr);gap:12px;align-items:center;container-type:inline-size;color:var(--t1,#eff7ff)}
    button{width:44px;height:56px;display:grid;place-items:center;border-radius:14px;border:1px solid var(--mp-control-border,rgba(213,234,255,.16));background:rgba(255,255,255,.07);color:inherit;cursor:pointer;padding:0}
    button:focus-visible{outline:2px solid var(--mp-accent,#69b7ff);outline-offset:2px}
    .wide{display:grid;grid-template-columns:minmax(0,1fr);gap:10px}
    .names{display:none;position:relative;height:66px;font-size:13px;line-height:1}
    .names span{position:absolute;left:0}
    .lane{position:relative;height:66px;border-radius:6px}
    svg{position:absolute;inset:0;width:100%;height:66px;overflow:visible}
    .dot{position:absolute;top:13px;width:8px;height:8px;margin:-4px 0 0 -4px;border-radius:50%;border:2px solid rgba(4,12,22,.8);box-sizing:content-box}
    .now{position:absolute;top:0;bottom:0;width:2px;margin-left:-1px;background:#fff;border-radius:2px;pointer-events:none}
    .now i{position:absolute;left:50%;top:-4px;width:13px;height:13px;margin-left:-8.5px;border-radius:50%;border:2px solid #fff;background:#ffd36b}
    .now i.moon{background:#dfe9fa}
    .hours{position:relative;height:14px;margin-top:4px;font-size:13px;color:var(--t2,#bcd)}
    .hours span{position:absolute;transform:translateX(-50%);white-space:nowrap}
    .tip{position:absolute;bottom:calc(100% + 8px);transform:translateX(-50%);padding:5px 11px;border-radius:10px;background:rgba(6,18,32,.86);border:1px solid var(--mp-control-border,rgba(213,234,255,.16));font-size:13px;white-space:nowrap;pointer-events:none}
    /* The real slider lies over the drawing: fingers, keyboard and screen readers all use it. */
    input{position:absolute;left:-10px;right:-10px;top:-6px;width:calc(100% + 20px);height:calc(100% + 12px);margin:0;opacity:0;cursor:ew-resize;touch-action:none}
    .lane:has(input:focus-visible){outline:2px solid var(--mp-accent,#69b7ff);outline-offset:5px}
    @container(min-width:720px){.wide{grid-template-columns:78px minmax(0,1fr)}.names{display:block}}
    @container(max-width:719px){.hours span.odd{display:none}}
  .names,.hours,.tip{font-size:13px}.hours{color:#c9dbeb}
button{border:0;background:none}
@container(min-width:720px){.wide{grid-template-columns:92px minmax(0,1fr)}.names{display:flex;flex-direction:column;justify-content:space-between;height:80px;margin-top:4px;line-height:1.2}.names span{position:static}}
`;
  day?: Day;
  at = 0;
  /** Names of the people and scenes the marks speak of. */
  names: (id: string) => string = id => id;
  private playing = false;
  private timer = 0;
  private language = new LanguageController(this);
  disconnectedCallback() { super.disconnectedCallback(); this.stop(); }
  private send(at: number) { this.at = at; this.dispatchEvent(new CustomEvent('mp-day-at', { detail: at })); }
  private stop() { clearInterval(this.timer); this.timer = 0; this.playing = false; }
  private toggle = () => {
    const day = this.day;
    if (!day) return;
    if (this.playing) { this.stop(); return; }
    if (this.at >= day.until - 60_000) this.send(day.from);
    this.playing = true;
    this.timer = window.setInterval(() => {
      if (document.hidden) return;
      const next = this.at + (day.until - day.from) * STEP / LENGTH;
      this.send(Math.min(next, day.until));
      if (next >= day.until) this.stop();
    }, STEP);
  };
  private says(mark: DayMark) {
    const name = this.names(mark.id);
    return mark.kind === 'home' ? tr('{name} rentre', { name }) : mark.kind === 'away' ? tr('{name} s’en va', { name }) : mark.kind === 'scene' ? tr('Scène « {name} »', { name }) : mark.kind === 'sunrise' ? tr('Lever du soleil') : tr('Coucher du soleil');
  }
  render() {
    void this.language;
    const day = this.day;
    if (!day) return nothing;
    const length = day.until - day.from, x = (at: number) => (at - day.from) / length * 1000, percent = (at: number) => `${((at - day.from) / length * 100).toFixed(3)}%`;
    const clock = new Intl.DateTimeFormat(locale(), { hour: '2-digit', minute: '2-digit' });
    const width = 1000 / SLICES, known = day.warmth.filter((v): v is number => v !== undefined), low = Math.min(...known), high = Math.max(low + 2, ...known);
    let pen = false;
    const curve = day.warmth.map((v, i) => { if (v === undefined) { pen = false; return ''; } const step = `${pen ? 'L' : 'M'}${((i + .5) * width).toFixed(1)} ${(56 - (v - low) / (high - low) * 14).toFixed(1)}`; pen = true; return step; }).join('');
    // One outline for all the slices, so that no seam shows between two of them.
    const bars = day.lights.some(v => v > 0) ? `M0 58${day.lights.map((v, i) => { const y = (58 - (v > 0 ? Math.max(2, v * 20) : 0)).toFixed(1); return `L${(i * width).toFixed(2)} ${y}L${((i + 1) * width).toFixed(2)} ${y}`; }).join('')}L1000 58Z` : '';
    // Whole hours of the clock, whatever the minute the replay was opened at.
    const hours: Date[] = []; const first = new Date(day.from); first.setMinutes(0, 0, 0); first.setHours(first.getHours() + 1);
    for (let t = first; t.getTime() < day.until; t = new Date(t.getTime() + 3_600_000)) if (t.getHours() % 3 === 0) hours.push(t);
    const near = day.marks.reduce<DayMark | undefined>((a, b) => Math.abs(b.at - this.at) < 15 * 60_000 && (!a || Math.abs(b.at - this.at) < Math.abs(a.at - this.at)) ? b : a, undefined);
    const dark = day.sky[Math.min(SLICES - 1, Math.max(0, Math.floor((this.at - day.from) / length * SLICES)))] ?? 0, place = (this.at - day.from) / length;
    const people = day.people.slice(0, TONES.length);
    return html`<button aria-label=${this.playing ? tr('Arrêter le défilement') : tr('Faire défiler la journée')} title=${this.playing ? tr('Arrêter le défilement') : tr('Faire défiler la journée')} @click=${this.toggle}>${mpIcon(this.playing ? 'pause' : 'play', 20)}</button>
      <div class="wide">
        <div class="names" aria-hidden="true">${people.length ? html`<span style="top:21px">${tr('Présence')}</span>` : nothing}${day.lights.length ? html`<span style="top:37px;color:#ffcf7d">${tr('Lumières')}</span>` : nothing}${known.length ? html`<span style="top:50px;color:#ffb296">${tr('Température')}</span>` : nothing}${day.open.length ? html`<span style="top:63px;color:#8ff0c8">${tr('Ouvertures')}</span>` : nothing}</div>
        <div><div class="lane">
          <svg viewBox="0 0 1000 66" preserveAspectRatio="none" aria-hidden="true">
            ${day.sky.map((v, i) => svg`<rect x=${(i * width).toFixed(2)} y="0" width=${(width + .5).toFixed(2)} height="7" fill=${v > .5 ? `color-mix(in srgb,#101f42 ${Math.round((v - .5) * 200)}%,#e08a5c)` : `color-mix(in srgb,#e08a5c ${Math.round(v * 200)}%,#8fc4f4)`}></rect>`)}
            ${people.map((p, i) => p.home.map(s => svg`<rect x=${x(s.start).toFixed(1)} y=${RISE + 2 + i * 4} width=${Math.max(1.5, x(s.end) - x(s.start)).toFixed(1)} height="2.4" rx="1" fill=${TONES[i]!}></rect>`))}
            ${bars ? svg`<path d=${bars} fill="#ffc865" opacity=".6"></path>` : nothing}
            ${curve ? svg`<path d=${curve} fill="none" stroke="#ff9d78" stroke-width="1.6" vector-effect="non-scaling-stroke"></path>` : nothing}
            ${day.open.map(s => svg`<rect x=${x(s.start).toFixed(1)} y="62" width=${Math.max(2, x(s.end) - x(s.start)).toFixed(1)} height="3" rx="1.5" fill="#8ff0c8"></rect>`)}
          </svg>
          ${day.marks.map(m => html`<i class="dot" style=${`left:${percent(m.at)};background:${MARKS[m.kind]}`}></i>`)}
          <div class="now" style=${`left:${percent(this.at)}`}><i class=${dark > .5 ? 'moon' : ''}></i></div>
          ${near ? html`<div class="tip" style=${`left:clamp(90px,${(place * 100).toFixed(2)}%,calc(100% - 90px))`}>${clock.format(near.at)} · ${this.says(near)}</div>` : nothing}
          <input type="range" min=${day.from} max=${day.until} step="60000" .value=${String(this.at)} aria-label=${tr('Moment affiché')} aria-valuetext=${`${clock.format(this.at)}${near ? `, ${this.says(near)}` : ''}`} @input=${(e: Event) => { this.stop(); this.send(Number((e.target as HTMLInputElement).value)); }}>
        </div>
        <div class="hours" aria-hidden="true">${hours.map(h => html`<span class=${h.getHours() % 6 ? 'odd' : ''} style=${`left:clamp(12px,${percent(h.getTime())},calc(100% - 12px))`}>${new Intl.DateTimeFormat(locale(), { hour: 'numeric' }).format(h)}</span>`)}</div></div>
      </div>`;
  }
}
defineElement('mp-nexus-day', MPNexusDay);
