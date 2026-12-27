import { LitElement, css, html, nothing, svg, type PropertyValues } from 'lit';
import type { HAState } from '../../shared/models';
import {
  thermalAir, thermalCommand, thermalLimits, thermalModel, thermalValue, thermalX,
  THERMAL_LEFT, THERMAL_RIGHT, type ThermalCommand, type ThermalKey, type ThermalModel,
} from '../../shared/thermal-window';
import { LanguageController, locale, tr } from '../i18n';
import { mpIcon } from '../icons';

const WARM = '#ffae85', COOL = '#84e7ff', NEUTRAL = '#c9b8ff';
const KEYS = ['single', 'low', 'high'] as const;
const FIELD_MESH = [.3, 1.2, 2.2].map(phase => Array.from({length: 14}, (_, band) => {
  const d = Array.from({length: 93}, (_, i) => {
    const u = i / 92, x = THERMAL_LEFT + (THERMAL_RIGHT - THERMAL_LEFT) * u;
    const y = 135 + (band - 6.5) * 5.8 + (14 + band * 1.25) * Math.sin(u * 6.8 + phase + band * .22)
      + 11 * Math.cos(u * 14.1 + phase + band * .09);
    return `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join('');
  return {d, opacity: .14 + (band % 4) * .06, stroke: band % 4 === 0 ? 1.05 : .64};
}));
const FIELD_DUST = Array.from({length: 75}, (_, i) => ({x: 19 + (i * 103 + 17) % 362,
  y: 58 + (i * 39 + 19) % 154, r: i % 6 === 0 ? 1.25 : .65})).filter((p, i) => i % 3 === 0 || Math.abs(p.y - 135) < 15);
const heatLabel = {fr:'Air chaud', en:'WARM AIR'};
const coolLabel = {fr:'Air frais', en:'COOL AIR'};

const temperatureLabel = (k: ThermalKey) => tr(k === 'low' ? 'Minimum' : k === 'high' ? 'Maximum' : 'Consigne');
const lineTone = (k: ThermalKey, m: ThermalModel) => k === 'low' || k === 'single' && (m.mode === 'heat' || m.action === 'heat') ? WARM :
  k === 'high' || k === 'single' && (m.mode === 'cool' || m.action === 'cool') ? COOL : NEUTRAL;
const commandTargets = (c: ThermalCommand) => 'temperature' in c ? { single: c.temperature } : { low: c.target_temp_low, high: c.target_temp_high };
const matches = (m: ThermalModel, targets: ThermalModel['targets']) => KEYS.every(k => targets[k] === undefined || m.targets[k] === targets[k]);

export class MpNexusThermalWindow extends LitElement {
  static properties = { entity: { attribute: false }, unit: {}, ambientCaption: { type: Boolean }, ambientRail: { type: Boolean }, ambientFixed: { type: Boolean }, roomTone: { attribute: false }, visible: { state: true }, commit: { attribute: false } };
  static styles = css`
    :host{display:block;color:#f4f3ff;--live:#c9b8ff}
    .field-background{fill-opacity:var(--thermal-field-opacity,.92)}
    .room-glow-start{transition:stop-color .6s ease}
    @media(prefers-reduced-motion:reduce){.room-glow-start{transition:none}}
    .window{overflow:hidden;background:transparent}.plot{isolation:isolate}
    .ambient-value{fill:#fff;font-size:18px;font-weight:720;letter-spacing:-.03em;font-variant-numeric:tabular-nums;paint-order:stroke;stroke:#0c1323;stroke-opacity:.72;stroke-width:2.6px;stroke-linejoin:round}
    .ambient-caption{font-size:13px;font-weight:720;letter-spacing:.11em;text-transform:uppercase;paint-order:stroke;stroke:#0c1323;stroke-opacity:.55;stroke-width:1.6px}
    .fixed-reading{display:grid;grid-template-columns:12px auto auto minmax(0,1fr);align-items:center;gap:8px;margin:6px 4.5% 2px;color:#d9e5f5;min-height:37px;line-height:1.15}
    .fixed-reading::after{content:'';height:1px;margin-left:4px;background:linear-gradient(90deg,color-mix(in srgb,var(--live) 45%,transparent),transparent)}
    .fixed-reading .reading-point{box-sizing:border-box;width:9px;height:9px;border:1px solid var(--live);border-radius:100%;display:grid;place-items:center;box-shadow:0 0 10px color-mix(in srgb,var(--live) 43%,transparent)}
    .reading-point::after{content:'';width:3px;height:3px;border-radius:100%;background:#fff}
    .fixed-reading .reading-name{font-size:13px;font-weight:650;letter-spacing:.07em;color:#d0def0}
    .fixed-reading strong{color:#f5f8ff;font-size:26px;font-weight:680;letter-spacing:-.04em;white-space:nowrap;font-variant-numeric:tabular-nums;text-shadow:0 0 14px color-mix(in srgb,var(--live) 26%,transparent)}
    .fixed-reading .reading-unit{font-size:.52em;font-weight:650;letter-spacing:0;color:var(--live)}
    @media(max-width:360px){.fixed-reading{gap:6px}.fixed-reading .reading-name{font-size:13px}.fixed-reading strong{font-size:23px}}
    .rail-value{fill:#fff;font-size:26px;font-weight:690;letter-spacing:-.04em;font-variant-numeric:tabular-nums}
    .rail-unit{font-size:13px;font-weight:650;letter-spacing:0}
    .rail-caption{font-size:9px;font-weight:720;letter-spacing:.18em;text-transform:uppercase}
    .ambient-unit{font-size:13px;letter-spacing:0;font-weight:640}
    .ambient-core{transform-box:fill-box;transform-origin:center;animation:breathe 4s ease-in-out infinite}
    @keyframes breathe{50%{transform:scale(1.13);opacity:.78}}
    .plot{display:block;width:100%;height:auto;overflow:visible;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}
    svg text{font-family:inherit}.threshold{cursor:ew-resize;touch-action:none;-webkit-tap-highlight-color:transparent}
    .threshold .drag-light{opacity:0}.threshold[data-dragging]{cursor:grabbing}.threshold[data-dragging] .drag-light{opacity:.27}.threshold:focus-visible{outline:none}.focus{opacity:0}.threshold:focus-visible .focus{opacity:1}
    .mote{animation:drift var(--air-seconds,3s) linear infinite;stroke-dasharray:1.3 98.7;stroke-linecap:round}
    @keyframes drift{to{stroke-dashoffset:-100}}
    .window:not([data-flow]) .ambient-core,.window:not([data-visible]) .ambient-core,.window:not([data-visible]) .mote{animation-play-state:paused}
    .set-status{margin:0 4.5% 8px;color:#cbd9ef;font-size:13px;text-align:center}
    @media(prefers-reduced-motion:reduce){.mote,.ambient-core{animation:none}}
    .targets{display:grid;grid-template-columns:repeat(var(--count),minmax(0,1fr));gap:10px;padding:4px 12px 10px}
    .set{display:grid;grid-template-columns:44px minmax(0,1fr) 44px;min-width:0;align-items:center;padding:2px;border-radius:14px;border:0;background:linear-gradient(105deg,color-mix(in srgb,var(--tone) 14%,transparent),color-mix(in srgb,var(--tone) 5%,transparent))}
    .set:only-child{width:min(100%,260px);justify-self:center;box-sizing:border-box}
    .set button{display:grid;place-items:center;min-height:44px;min-width:44px;border:0;border-radius:10px;color:var(--tone);background:transparent;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
    .set button span{display:grid;place-items:center;width:34px;height:34px;border-radius:10px;border:0;background:transparent}
    .set button:active span{background:color-mix(in srgb,var(--tone) 13%,transparent)}.set button:disabled{opacity:.38;cursor:default}
    .set button:focus-visible{outline:2px solid var(--tone);outline-offset:-2px}
    .value{display:grid;gap:2px;min-width:0;text-align:center}.value small{font-size:13px;color:var(--tone);overflow:hidden;text-overflow:ellipsis}
    .value b{font-size:17px;font-variant-numeric:tabular-nums;white-space:nowrap}.notice{margin:0;padding:0 12px 10px;color:#ffbeaa;font-size:13px}
    @media(max-width:350px){.targets{gap:4px;padding-inline:5px}.value b{font-size:15px}}
  .ambient-caption,.rail-caption{font-size:calc(12px);letter-spacing:0;text-transform:none;font-weight:600}.fixed-reading .reading-name{font-size:15px;letter-spacing:0;font-weight:400}.fixed-reading strong{font-weight:350;font-size:28px}.set-status{font-size:13px}.set{background:none!important}
.plot text:not([class]){font-size:calc(11px);font-weight:400;letter-spacing:0;opacity:1}@media(max-width:600px){.plot text:not([class]){font-size:14px}}
.value small{font-size:13px}.value b{font-weight:600}
`;
  entity?: HAState;
  unit = '°C';
  ambientCaption = false;
  ambientRail = false;
  ambientFixed = false;
  roomTone?: string;
  commit?: (data: ThermalCommand) => Promise<unknown>;
  private drag?: { pointer: number; key: ThermalKey; from: number; x: number; value: number };
  private pending?: { values: ThermalModel['targets']; signature: string; token: number; attempted?: boolean };
  private signature = '';
  private token = 0;
  private inFlight: Promise<unknown> = Promise.resolve();
  private expiry?: ReturnType<typeof setTimeout>;
  private signal:'idle'|'pending'|'confirmed'|'unconfirmed'|'error'='idle';
  private visible = true;
  private observer?:IntersectionObserver;
  private feedbackExpiry?:ReturnType<typeof setTimeout>;
  private lastTick = 0;
  private updateVisibility = () => this.requestUpdate();
  connectedCallback(){
    super.connectedCallback();
    document.addEventListener('visibilitychange',this.updateVisibility);
    if(typeof IntersectionObserver!=='undefined'){
      this.observer=new IntersectionObserver(([entry])=>{if(entry)this.visible=entry.isIntersecting;});
      this.observer.observe(this);
    }
  }
  private confirm(){
    const token=this.pending?.token;
    this.clearPending();this.signal='confirmed';
    queueMicrotask(()=>{if(this.isConnected&&this.token===token)this.dispatchEvent(new CustomEvent('thermal-confirmed',{bubbles:true,composed:true}));});
    this.feedbackExpiry=setTimeout(()=>{if(this.token===token&&this.signal==='confirmed'){this.signal='idle';this.requestUpdate();}},3500);
  }
  constructor() { super(); new LanguageController(this); }

  private get base() { return this.entity ? thermalModel(this.entity, this.unit) : undefined; }
  private get model(): ThermalModel | undefined {
    const m = this.base;
    if (!m) return undefined;
    return { ...m, targets: { ...m.targets, ...this.pending?.values, ...(this.drag ? { [this.drag.key]: this.drag.value } : {}) } };
  }

  private clearPending() { clearTimeout(this.expiry); this.pending = undefined; }
  protected willUpdate(_changed: PropertyValues) {
    const base = this.base;
    const next = base ? [base.id, base.mode, base.min, base.max, base.step, ...Object.keys(base.targets)].join('|') : '';
    if (this.signature !== next) { this.signature = next; this.drag = undefined; this.clearPending(); this.signal='idle'; }
    else if (base && this.pending?.attempted && matches(base, this.pending.values)) this.confirm();
  }
  disconnectedCallback() { this.clearPending();clearTimeout(this.feedbackExpiry);this.observer?.disconnect();document.removeEventListener('visibilitychange',this.updateVisibility);this.drag=undefined;super.disconnectedCallback(); }

  private apply(key: ThermalKey, value: number) {
    const m = this.model, send = this.commit;
    if (!m || !send) return;
    const command = thermalCommand(m, key, value);
    if (!command) return;
    const token = ++this.token, signature = this.signature;
    clearTimeout(this.expiry);
    this.pending = { values: commandTargets(command), signature, token };
    clearTimeout(this.feedbackExpiry);this.signal='pending';
    this.requestUpdate();
    this.inFlight = this.inFlight.then(async () => {
      if (!this.isConnected || this.pending?.token !== token || this.signature !== signature) return;
      this.pending.attempted=true;
      this.expiry=setTimeout(()=>{
        if(this.pending?.token!==token)return;
        this.clearPending();this.signal='unconfirmed';this.requestUpdate();
      },10000);
      await send(command);
      if(this.pending?.token===token&&this.base&&matches(this.base,this.pending.values)){
        this.confirm();this.requestUpdate();
      }
    }).catch(() => {
      if (this.pending?.token !== token || this.signature !== signature) return;
      this.clearPending();this.signal='error';this.requestUpdate();
    });
  }

  private start(e: PointerEvent, key: ThermalKey) {
    const from = this.model?.targets[key];
    if (e.button !== 0 || from === undefined || !this.commit || this.drag) return;
    const plot = this.renderRoot.querySelector<SVGSVGElement>('svg.plot');
    if (!plot) return;
    e.preventDefault(); plot.setPointerCapture(e.pointerId);
    this.drag = { pointer: e.pointerId, key, from, x: e.clientX, value: from };
    this.requestUpdate();
  }
  private move(e: PointerEvent) {
    const d = this.drag, m = this.model;
    if (!d || d.pointer !== e.pointerId || !m) return;
    const width = (e.currentTarget as SVGSVGElement).getBoundingClientRect().width;
    if (!width) return;
    const delta = (e.clientX - d.x) * 400 / width / (THERMAL_RIGHT - THERMAL_LEFT) * (m.max - m.min);
    const value = thermalValue(m, d.key, d.from + delta);
    if (value !== undefined && value !== d.value) {
      d.value=value;this.requestUpdate();
      if(e.type==='pointermove'&&e.pointerType==='touch'&&typeof navigator.vibrate==='function'&&Date.now()-this.lastTick>45){
        this.lastTick=Date.now();navigator.vibrate(7);
      }
    }
  }
  private end(e: PointerEvent, apply: boolean) {
    const d = this.drag;
    if (!d || e.pointerId !== d.pointer) return;
    if (apply) this.move(e);
    this.drag = undefined;
    if (apply) this.apply(d.key, d.value);
    this.requestUpdate();
  }
  private key(e: KeyboardEvent, k: ThermalKey) {
    const m = this.model, value = m?.targets[k];
    if (!m || value === undefined || !['ArrowLeft', 'ArrowDown', 'ArrowRight', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
    const wanted = e.key === 'Home' ? thermalLimits(m, k)[0] : e.key === 'End' ? thermalLimits(m, k)[1] :
      value + m.step * (e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 1);
    e.preventDefault();
    this.apply(k, wanted);
  }
  private fmt(n: number) { return new Intl.NumberFormat(locale(), { maximumFractionDigits: 2 }).format(n); }

  protected render() {
    const m = this.model;
    if (!m) return nothing;
    const keys = KEYS.filter(k => m.targets[k] !== undefined);
    const inComfort = m.action==='idle'&&m.current!==undefined&&m.targets.low!==undefined&&m.targets.high!==undefined&&m.current>=m.targets.low&&m.current<=m.targets.high;
    const air = thermalAir(m), warm = m.action === 'heat', cool = m.action === 'cool';
    const tone = warm ? WARM : cool ? COOL : NEUTRAL;
    const ambientTone = this.roomTone ?? tone;
    const sky = this.roomTone ?? (warm ? '#50302f' : cool ? '#183952' : '#2c2650');
    const x = m.current === undefined ? undefined : thermalX(m, m.current);
    const ambientX = x === undefined ? 200 : Math.max(54, Math.min(346, x));
    const ambientValue = m.current === undefined ? undefined : this.fmt(m.current);
    const xLow = thermalX(m, m.targets.low ?? m.targets.single ?? m.min);
    const xHigh = thermalX(m, m.targets.high ?? m.targets.single ?? m.max);
    const shades = m.targets.low !== undefined || m.mode === 'heat' || warm;
    const blue = m.targets.high !== undefined || m.mode === 'cool' || cool;
    const comfortLeft = shades ? xLow : THERMAL_LEFT, comfortRight = blue ? xHigh : THERMAL_RIGHT;
    const activeX = warm ? 31 : 369, direction = warm ? 1 : -1;
    const airTip = air ? Math.max(THERMAL_LEFT, Math.min(THERMAL_RIGHT, air.end + direction * 48)) : undefined;
    const fadeAir = airTip !== undefined && airTip !== air?.end;
    const airLabel = (warm ? heatLabel : coolLabel)[locale().startsWith('fr') ? 'fr' : 'en'];
    const field = (name: string, color: string, phase: number) => svg`<g class="field-mesh" clip-path=${`url(#${name})`} stroke=${color} pointer-events="none">
      ${FIELD_MESH[phase]!.map(w => svg`<path d=${w.d} fill="none" stroke-width=${w.stroke} opacity=${w.opacity}/>`)}
      ${FIELD_DUST.map(p => svg`<circle cx=${p.x} cy=${p.y} r=${p.r} stroke="none" fill=${color} opacity=".27"/>`)}
    </g>`;
    return html`<section class="window" ?data-visible=${this.visible&&!document.hidden} ?data-flow=${!!air} style=${`--sky:${sky};--live:${ambientTone}`} aria-label=${tr('Température')}>
      ${this.ambientFixed ? html`<div class="fixed-reading"><span class="reading-point" aria-hidden="true"></span><span class="reading-name">${tr('Température ambiante')}</span><strong>${ambientValue === undefined ? '—' : html`${ambientValue} <span class="reading-unit">${this.unit}</span>`}</strong></div>` : nothing}
      <svg class="plot" viewBox=${this.ambientFixed ? "0 38 400 216" : this.ambientRail ? "0 30 400 277" : "0 30 400 224"} @pointermove=${this.move} @pointerup=${(e: PointerEvent) => this.end(e, true)}
        @pointercancel=${(e: PointerEvent) => this.end(e, false)} @lostpointercapture=${(e: PointerEvent) => this.end(e, false)}>
        <defs>
          <radialGradient id="depth" cx=".49" cy=".13" r=".92"><stop class="room-glow-start" style=${`stop-color:${sky}`}/><stop offset="1" stop-color="#081424"/></radialGradient>
          <linearGradient id="rim" x2="95%" y2="100%"><stop stop-color="#a8d7f0" stop-opacity=".47"/><stop offset=".65" stop-color="#a8bdf7" stop-opacity=".12"/><stop offset="1" stop-color=${tone} stop-opacity=".36"/></linearGradient>
          <linearGradient id="comfort" x2="0%" y2="100%"><stop stop-color="#b39bff" stop-opacity=".02"/><stop offset=".52" stop-color="#b39bff" stop-opacity=${inComfort ? ".32" : ".17"}/><stop offset="1" stop-color="#b39bff" stop-opacity=".02"/></linearGradient>
          <clipPath id="field-hot"><rect x="18" y="46" width=${xLow - THERMAL_LEFT} height="178"/></clipPath>
          <clipPath id="field-comfort"><rect x=${comfortLeft} y="46" width=${Math.max(0, comfortRight - comfortLeft)} height="178"/></clipPath>
          <clipPath id="field-cold"><rect x=${xHigh} y="46" width=${THERMAL_RIGHT - xHigh} height="178"/></clipPath>
          <clipPath id="bounds"><rect x="18" y="46" width="364" height="178" rx="14"/></clipPath>
          <linearGradient id="warm"><stop stop-color="#ff9455" stop-opacity=".04"/><stop offset="1" stop-color="#ff9455" stop-opacity=".34"/></linearGradient>
          <linearGradient id="cool"><stop stop-color="#77dcff" stop-opacity=".33"/><stop offset="1" stop-color="#77dcff" stop-opacity=".03"/></linearGradient>
          ${air && fadeAir ? svg`
            <linearGradient id="air-fade" gradientUnits="userSpaceOnUse" x1=${air.end} x2=${airTip} y1="0" y2="0">
              <stop stop-color="white"/><stop offset=".45" stop-color="white" stop-opacity=".55"/>
              <stop offset="1" stop-color="white" stop-opacity="0"/>
            </linearGradient>
            <mask id="air-mask" maskUnits="userSpaceOnUse" x="18" y="46" width="364" height="178">
              <rect x="18" y="46" width="364" height="178" fill="url(#air-fade)"/>
            </mask>` : nothing}
          <radialGradient id="orb"><stop stop-color=${ambientTone} stop-opacity=".18"/><stop offset=".34" stop-color=${ambientTone} stop-opacity=".34"/><stop offset=".59" stop-color=${ambientTone} stop-opacity=".30"/><stop offset="1" stop-color=${ambientTone} stop-opacity="0"/></radialGradient>
          <radialGradient id="reading-caption-depth"><stop stop-color="#151a30" stop-opacity=".99"/><stop offset=".58" stop-color="#151a30" stop-opacity=".90"/><stop offset=".82" stop-color=${tone} stop-opacity=".16"/><stop offset="1" stop-color=${ambientTone} stop-opacity="0"/></radialGradient>
          <radialGradient id="reading-depth"><stop stop-color="#0d1426" stop-opacity=".95"/><stop offset=".62" stop-color="#0d1426" stop-opacity=".74"/><stop offset="1" stop-color="#0d1426" stop-opacity="0"/></radialGradient>
        </defs>
        <rect class="field-background" x="18" y="46" width="364" height="178" rx="14" fill="url(#depth)"/>
        <g clip-path="url(#bounds)">
        ${m.mode!=='off'?svg`<rect x=${comfortLeft} y="46" width=${Math.max(0, comfortRight - comfortLeft)} height="178" fill="url(#comfort)"/>`:nothing}
        ${shades && xLow > THERMAL_LEFT ? svg`<rect x="18" y="47" width=${xLow - THERMAL_LEFT} height="176" fill="url(#warm)"/>` : nothing}
        ${blue && xHigh < THERMAL_RIGHT ? svg`<rect x=${xHigh} y="47" width=${THERMAL_RIGHT - xHigh} height="176" fill="url(#cool)"/>` : nothing}
        ${Array.from({length: 17}, (_, i) => {
          const gx = THERMAL_LEFT + (THERMAL_RIGHT - THERMAL_LEFT) * i / 16;
          return svg`<line x1=${gx} x2=${gx} y1="47" y2="223" stroke="#829ac8" opacity=${i % 4 ? .12 : .26}/>`;
        })}
        ${[69, 91, 113, 135, 157, 179, 201].map(y => svg`<line x1="18" x2="382" y1=${y} y2=${y} stroke="#9eacd9" opacity=".13"/>`)}
        ${shades ? field('field-hot', WARM, 0) : nothing}
        ${m.mode !== 'off' ? field('field-comfort', '#bfa9ff', 1) : nothing}
        ${blue ? field('field-cold', COOL, 2) : nothing}
        ${air && Math.abs(air.end - air.start) > 1 ? svg`<g data-air=${m.action} data-air-end=${air.end} aria-hidden="true" pointer-events="none">
          ${Math.abs(air.end-air.start) >= 92 ? svg`<path d=${`M${activeX} 61l${direction*4} 4l${-direction*4} 4m${direction*7} -8l${direction*4} 4l${-direction*4} 4`} fill="none" stroke=${tone} stroke-width="1.25"/>
            <text x=${activeX+direction*15} y="68" text-anchor=${warm ? 'start' : 'end'} fill=${tone} font-size="9" font-weight="700" letter-spacing=".55">${airLabel}</text>` : nothing}
          <g class="air-streams" mask=${fadeAir ? "url(#air-mask)" : nothing}>${[0, 1, 2, 3, 4, 5, 6].map(i => {
            const y = 78 + i * 18, spread = (i - 3) * Math.min(6, Math.abs(air.end - air.start) * .08);
            const dx = air.end - air.start;
            const tail = (airTip ?? air.end) - air.end;
            const path = `M${air.start} ${y} C${air.start + dx * .32} ${y} ${air.start + dx * .65} ${y + spread} ${air.end} ${y + spread}` +
              (fadeAir ? ` q${tail * .55} 0 ${tail} ${spread * .28}` : '');
            return svg`<path d=${path} stroke=${tone} fill="none" stroke-width="7" stroke-linecap="round" opacity=".075"/>
              <path d=${path} stroke=${tone} fill="none" stroke-width=${i % 2 ? ".7" : "1.1"} opacity=${i % 2 ? ".38" : ".62"}/>
              ${[0, 1, 2].map(n => svg`<path class="mote" pathLength="100" d=${path} style=${`animation-delay:-${n + i * .12}s`} stroke=${tone} fill="none" stroke-width="2.5"/>`)}`;
          })}</g>
        </g>` : nothing}
        <path d="M18 135H382" stroke="#b9c3e6" stroke-opacity=".27" pointer-events="none"/></g>
        <rect x="18" y="46" width="364" height="178" rx="14" fill="none" stroke="url(#rim)" pointer-events="none"/>
        ${[0, 1, 2, 3, 4].map(i => {
          const t = m.min + (m.max - m.min) * i / 4;
          return svg`<text x=${thermalX(m, t)} y="242" text-anchor="middle" fill="#c6d1e8" font-size="9" opacity=".86">${this.fmt(t)}°</text>`;
        })}
        ${keys.map(k => {
          const val = m.targets[k]!, tx = thermalX(m, val), [lo, hi] = thermalLimits(m, k);
          const near = keys.length === 2 ? Math.min(22, Math.abs(xHigh - xLow) / 2) : 22;
          const hitLeft = keys.length !== 2 ? tx - near : k === 'low' ? tx - 22 : tx - near;
          const hitRight = keys.length !== 2 ? tx + near : k === 'high' ? tx + 22 : tx + near;
          const hue = lineTone(k, m), active = !!air && tx === air.end;
          return svg`<g class="threshold" ?data-dragging=${this.drag?.key === k} role="slider" tabindex=${this.commit ? '0' : '-1'} aria-label=${temperatureLabel(k)} aria-orientation="horizontal"
            aria-valuemin=${lo} aria-valuemax=${hi} aria-valuenow=${val} aria-valuetext=${`${this.fmt(val)} ${this.unit}`}
            @pointerdown=${(e: PointerEvent) => this.start(e, k)} @keydown=${(e: KeyboardEvent) => this.key(e, k)}>
            <rect x=${Math.max(3, hitLeft)} y="46" width=${Math.min(397, hitRight) - Math.max(3, hitLeft)} height="178" fill="#fff" fill-opacity="0" pointer-events="all"/>
            ${active ? svg`<line x1=${tx} x2=${tx} y1="47" y2="223" stroke=${hue} stroke-width="9" opacity=".24" pointer-events="none"/>` : nothing}
            <line x1=${tx} x2=${tx} y1="47" y2="223" stroke=${hue} stroke-width=${active ? 2.8 : 1.6} pointer-events="none"/>
            <path d=${`M${tx} 47l3.5 3.5-3.5 3.5-3.5-3.5z M${tx} 216l3.5 3.5-3.5 3.5-3.5-3.5z`} fill=${hue} pointer-events="none"/>
            <line class="drag-light" x1=${tx} x2=${tx} y1="47" y2="223" stroke=${hue} stroke-width="12" pointer-events="none"/>
            <line class="focus" x1=${tx} x2=${tx} y1="47" y2="223" stroke="white" stroke-width="4" pointer-events="none"/>
          </g>`;
        })}
        <g class="ambient-indicator" pointer-events="none" aria-hidden=${this.ambientFixed ? 'true' : 'false'} role="img" aria-label=${`${tr('Température')} : ${ambientValue === undefined ? tr('Indisponible') : `${ambientValue} ${this.unit}`}`}>
          ${this.ambientFixed ? x === undefined ? nothing : svg`
            <line x1=${x} x2=${x} y1="53" y2="216" stroke=${ambientTone} opacity=".39" stroke-dasharray="2 4"/>
            <g class="ambient-core"><circle cx=${x} cy="135" r="20" fill="url(#orb)"/></g>
            <circle class="ambient-marker" cx=${x} cy="135" r="5.6" fill="#121a2b" stroke=${ambientTone} stroke-width="1.5"/>
            <circle cx=${x} cy="135" r="2" fill="#fff"/>
          ` : this.ambientRail ? svg`
            <line x1="18" x2="382" y1="253" y2="253" stroke="#a9bfe6" opacity=".22"/>
            ${x !== undefined ? svg`
              <path d=${`M${x} 135V253`} stroke=${ambientTone} stroke-opacity=".58" stroke-width="1" stroke-dasharray="2 4"/>
              <g class="ambient-core"><circle cx=${x} cy="135" r="19" fill="url(#orb)"/></g>
              <circle cx=${x} cy="135" r="5" fill="#101a30" stroke=${ambientTone} stroke-width="1.5"/>
              <circle cx=${x} cy="135" r="1.8" fill="#fff"/>
              <path d=${`M${x} 248l5 5-5 5-5-5z`} fill="#131d33" stroke=${ambientTone} stroke-width="1.4"/>
              <path d=${`M${x} 258 Q${x} 263 ${ambientX} 264`} fill="none" stroke=${ambientTone} stroke-opacity=".62"/>
            ` : nothing}
            <text class="rail-value" x=${ambientX} y="278" dominant-baseline="central" text-anchor="middle">${ambientValue ?? '—'}${ambientValue !== undefined ? svg`<tspan class="rail-unit" dx="4">${this.unit}</tspan>` : nothing}</text>
            <text class="rail-caption" x=${ambientX} y="298" dominant-baseline="central" text-anchor="middle" fill=${ambientTone}>${tr('Ambiante')}</text>
          ` : x !== undefined ? svg`
            <line x1=${x} x2=${x} y1="47" y2="212" stroke=${ambientTone} opacity=".53"/>
            ${ambientX !== x ? svg`<line x1=${x} x2=${ambientX} y1="135" y2="135" stroke=${ambientTone} opacity=".6"/><circle cx=${x} cy="135" r="2.8" fill=${ambientTone}/>` : nothing}
            <g class="ambient-core"><ellipse cx=${ambientX} cy="135" rx="51" ry="36" fill="url(#orb)"/></g>
            ${this.ambientCaption ? svg`
              <ellipse cx=${ambientX} cy="135" rx="50" ry="29" fill="url(#reading-caption-depth)"/>
              <text class="ambient-caption" x=${ambientX} y="125" dominant-baseline="central" text-anchor="middle" fill=${ambientTone}>${tr('Ambiante')}</text>
            ` : svg`<ellipse cx=${ambientX} cy="135" rx="43" ry="23" fill="url(#reading-depth)"/>`}
            <text class="ambient-value" x=${ambientX} y=${this.ambientCaption ? 143 : 135} dominant-baseline="central" text-anchor="middle">${ambientValue}<tspan class="ambient-unit" dx="3">${this.unit}</tspan></text>
          ` : nothing}
        </g>
      </svg>
      ${keys.length ? html`<div class="targets" style=${`--count:${keys.length}`}>
        ${keys.map(k => {
          const v = m.targets[k]!, [lo, hi] = thermalLimits(m, k), label = temperatureLabel(k);
          const btn = (up: boolean) => html`<button type="button" aria-label=${`${tr(up ? 'Monter la consigne' : 'Baisser la consigne')} · ${label}`}
            ?disabled=${!this.commit || (up ? v >= hi : v <= lo)} @click=${() => this.apply(k, v + (up ? m.step : -m.step))}>
            <span>${mpIcon(up ? 'plus' : 'minus', 16)}</span></button>`;
          return html`<div class="set" style=${`--tone:${lineTone(k, m)}`}>${btn(false)}<div class="value"><small title=${label}>${label}</small><b>${this.fmt(v)}°</b></div>${btn(true)}</div>`;
        })}
      </div>` : nothing}
      ${this.signal!=='idle'?html`<p class=${this.signal==='error'||this.signal==='unconfirmed'?'notice':'set-status'} role="status">${tr(this.signal==='pending'?'Consigne en attente de confirmation':this.signal==='confirmed'?'Consigne confirmée':this.signal==='unconfirmed'?'Pas de confirmation du thermostat':'Commande refusée')}</p>`:nothing}
    </section>`;
  }
}
if (!customElements.get('mp-nexus-thermal-window')) customElements.define('mp-nexus-thermal-window', MpNexusThermalWindow);
