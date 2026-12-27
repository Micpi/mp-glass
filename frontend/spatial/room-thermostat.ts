import { LitElement, css, html, nothing, svg, type PropertyValues } from 'lit';
import type { HAState } from '../../shared/models';
import type { ThermalCommand } from '../../shared/thermal-window';
import { nextThermalSlot, slotTime, findThermalAutomation, thermalAutomationId, thermalScheduleFrom, type ThermalWeek } from '../../shared/thermal-schedule';
import { thermalModel } from '../../shared/thermal-window';
import type { Hass } from '../ha/client';
import { HVAC, hvacIcon, stateName } from '../entities';
import { LanguageController, locale, tr } from '../i18n';
import { mpIcon } from '../icons';
import '../v2/thermal-window';
import './room-thermal-history';
import './room-thermal-schedule';

const strings = (v: unknown): string[] => Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
const modeColor = (mode: string) => mode === 'heat' ? '#ffae85' : mode === 'cool' ? '#84e7ff' : mode === 'off' ? '#cedaee' : 'var(--mp-accent,#c8b7ff)';
const fanLabels = { auto: 'Automatique', low: 'Faible', medium: 'Moyenne', high: 'Forte' } as const;
const speed = (mode: unknown) => ({low:4.7,medium:2.9,high:1.65} as Record<string,number>)[String(mode)] ?? 3.4;

export class MPRoomThermostat extends LitElement {
  static properties = { hass: { attribute: false }, entity: { attribute: false }, title: { attribute: false }, ambientCaption: { type: Boolean }, ambientRail: { type: Boolean }, ambientFixed: { type: Boolean }, roomTone: { attribute: false }, pane: { state: true }, error: { state: true }, agenda: { state: true }, manual: { state: true } };
  static styles = css`
    :host{display:block;color:var(--mp-text-primary,#f0f7ff)}
    .top{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 1px 5px}
    .top .identity strong{font-size:13px;font-weight:620;overflow-wrap:anywhere}.top .identity{display:flex;align-items:center;min-width:0;gap:8px;flex-wrap:wrap}.activity{display:inline-flex;align-items:center;gap:5px;font-size:13px;color:var(--status,#c9b8ff)}.activity::before{content:"";width:5px;height:5px;border-radius:50%;background:currentColor;box-shadow:0 0 7px currentColor}
    button{color:inherit;font:inherit;min-height:44px;background:transparent;border:0;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
    button:focus-visible,summary:focus-visible{outline:1.5px solid var(--mp-accent,#9bcfff);outline-offset:-2px;border-radius:8px}
    .links{display:flex;gap:0;align-items:center;flex:none}.links button+button{position:relative}.links button+button::before{content:"";position:absolute;left:0;top:50%;transform:translateY(-50%);height:18px;width:1px;background:var(--mp-control-border,#91a8cc32)}.links button[aria-expanded=true]{filter:drop-shadow(0 0 7px var(--mp-accent,#a8d7ff))}
    .history{width:50px;min-width:50px;min-height:48px;display:grid;place-items:center;padding:0;color:var(--mp-accent,#a8d7ff)}
    .modes{display:flex;justify-content:space-around;gap:4px;padding:5px 0 2px}
    .modes button{min-width:0;flex:1;display:grid;place-content:center;justify-items:center;gap:4px;padding:4px 1px 7px;position:relative;font-size:13px;color:var(--mp-text-secondary,#bacce2)}
    .modes button[aria-pressed=true]{color:var(--mode)}
     .mode-symbol{position:relative;display:grid;place-items:center;width:20px;height:20px;isolation:isolate}
    .mode-symbol::before{content:'';position:absolute;inset:auto;width:62px;height:42px;z-index:-1;pointer-events:none;opacity:0;background:radial-gradient(ellipse at center,color-mix(in srgb,var(--mode) 46%,transparent),color-mix(in srgb,var(--mode) 17%,transparent) 48%,transparent 73%);}
    .modes button[aria-pressed=true] .mode-symbol::before{opacity:1}
    .modes button[aria-pressed=true] .mode-symbol svg{filter:drop-shadow(0 0 3px var(--mode))}
    .modes button[aria-pressed=true]::after,.fan button[aria-pressed=true]::after{content:'';position:absolute;bottom:2px;left:calc(50% - 8px);width:16px;height:1.5px;border-radius:2px;background:currentColor}
    details{margin-top:5px;border-top:1px solid var(--mp-control-border,#91a8cc32)}
    summary{list-style:none;min-height:45px;display:flex;align-items:center;gap:7px;cursor:pointer;font-size:13px}
    summary::-webkit-details-marker{display:none}summary small{margin-left:auto;color:var(--mp-text-secondary,#a9c2de)}
    details[open] summary .drop{transform:rotate(180deg)}
    .fan-disclosure summary{padding:0 6px;font-weight:630;touch-action:manipulation;-webkit-tap-highlight-color:transparent}.fan-disclosure summary .air-icon,.fan-disclosure summary .drop{color:#a7d7ef;display:grid;place-items:center}
    .fan-shell{position:relative;isolation:isolate;overflow:hidden;padding:14px 14px 11px;margin:0 0 5px;border:1px solid var(--mp-control-border,#58779b);border-radius:16px;background:var(--mp-control-background,#182843)}
    .fan-art{position:absolute;z-index:-1;pointer-events:none;width:222px;height:222px;right:-27px;top:-42px;opacity:.76;filter:drop-shadow(0 0 9px #79d4ff40)}
    .fan-art .rotor{transform-box:view-box;transform-origin:center;animation:rotate var(--spin,3.4s) linear infinite;animation-play-state:paused}
    .fan-disclosure[open] .fan-shell[data-running] .rotor{animation-play-state:running}
    @keyframes rotate{to{transform:rotate(360deg)}}@media(prefers-reduced-motion:reduce){.fan-art .rotor{animation:none}}
    .fan-kicker{display:flex;align-items:center;gap:7px;color:#a6d9fc;letter-spacing:.13em;font-weight:720;font-size:13px;text-transform:uppercase}
    .fan-kicker::before{content:'';width:7px;height:7px;background:#8195aa;border-radius:50%}
    .fan-shell[data-running] .fan-kicker::before{background:#a0e9ff;box-shadow:0 0 9px #75e1ff}
    .fan-copy{text-shadow:0 1px 5px #0e1a31aa}
    .fan-value{font-size:clamp(20px,5.6vw,27px);font-weight:720;letter-spacing:-.04em;line-height:1.15;margin:7px 0 2px;overflow-wrap:anywhere}
    .fan-note{display:block;color:#cadbef;font-size:13px;line-height:1.35}
    .fan{display:flex;flex-wrap:wrap;gap:2px;background:rgba(127,196,226,.09);border-radius:11px;margin:0 0 4px}
    .fan-shell .fan{margin:16px 0 0;background:var(--mp-control-background,#142a42ed);backdrop-filter:blur(8px)}
    .fan button{position:relative;flex:1 1 56px;font-size:13px;padding:0 5px;color:#c4d7e9;overflow-wrap:anywhere}
    .fan-shell .fan button{font-weight:610}
    .fan button[aria-pressed=true]{color:#e2f6ff}.fan button[aria-pressed=true]::after{color:#9fe8ff;box-shadow:0 0 7px #8ee6ffa0;bottom:7px}
    @media(max-width:390px){.fan-shell{padding-inline:10px}.fan-art{width:190px;height:190px;right:-25px;top:-28px}.fan-shell .fan button{padding-inline:2px;font-size:13px;flex-basis:50px}}
    .heading-details{flex:1;min-width:0;display:grid;align-content:center;padding-block:5px}
    .schedule-preview{display:grid;justify-items:start;gap:2px;margin:2px 0 0;color:#d4e5f7;font-size:13px;line-height:1.35}
    .schedule-preview button{min-height:26px;max-width:100%;display:flex;align-items:baseline;gap:4px;flex-wrap:wrap;text-align:left;color:inherit;padding:0 2px 0 0}
    .schedule-preview button:hover strong{color:#eafaff}.schedule-preview button strong{color:#c6e7ff;font-variant-numeric:tabular-nums}.schedule-preview button span:last-child{white-space:nowrap}
    .schedule-preview .schedule-label{position:relative;padding-inline-start:19px;white-space:nowrap}
    .schedule-preview .schedule-info{position:absolute;inset-inline-start:0;top:50%;transform:translateY(-50%);color:#abd9f3;display:grid;place-items:center;width:13px;height:13px}
    .schedule-preview .schedule-info svg{display:block}
    .schedule-preview small{color:#c6d6e8;font-size:13px}
    .pane{padding:10px 0 2px}.soon{font-size:13px;color:#aabed2}
    .notice{font-size:13px;color:#ffc3b1}
  .top .identity strong{display:var(--thermo-name,inline);font-size:15px;font-weight:600}.fan-disclosure summary{padding:0}details{border-color:rgba(191,225,255,.14)}.activity,.modes button,.fan button,.fan-note,.schedule-preview,.schedule-preview small,.soon,.notice{font-size:13px}summary{font-size:15px}summary small{font-size:13px}.fan-kicker{font-size:13px;letter-spacing:0;text-transform:none;font-weight:600}.fan-value{font-weight:600}
.fan-shell{border:0;background:rgba(150,196,236,.085)}.fan,.fan-shell .fan{background:none}
@media(max-width:430px){.modes{display:flex;justify-content:space-between;gap:0}.modes button{flex:0 0 auto;width:auto;min-width:44px;font-size:min(13px,3.35vw);letter-spacing:-.01em;padding-inline:0}}
`;
  hass?: Hass;
  entity?: HAState;
  title = '';
  ambientCaption = false;
  ambientRail = false;
  ambientFixed = false;
  roomTone?: string;
  private pane: 'history' | 'calendar' | undefined;
  private error = false;
  private agenda?:ThermalWeek;
  private manual?:{key?:string;when:number};
  private request = 0;
  private clock?:ReturnType<typeof setInterval>;
  private get automation(){
    return this.entity&&findThermalAutomation(this.entity.entity_id,this.hass?.states??{});
  }
  private get next(){
    const zone=(this.hass?.config as {time_zone?:string}|undefined)?.time_zone;
    return this.agenda? nextThermalSlot(this.agenda,new Date(),zone):undefined;
  }
  connectedCallback(){super.connectedCallback();this.clock=setInterval(()=>this.requestUpdate(),30_000);}
  disconnectedCallback(){clearInterval(this.clock);this.request++;super.disconnectedCallback();}
  protected updated(p:PropertyValues){
    if((p.has('entity')&&(p.get('entity') as HAState|undefined)?.entity_id!==this.entity?.entity_id)||(p.has('hass')&&!p.get('hass'))){
      this.manual=undefined;
      void this.readAgenda();
    }
  }
  private readAgenda=async()=>{
    const n=++this.request,h=this.hass,e=this.entity;
    const id=e&&thermalAutomationId(e.entity_id);
    if(!h?.user?.is_admin||!h.fetchWithAuth||!id||!e){this.agenda=undefined;return;}
    const m=thermalModel(e,h.config?.unit_system?.temperature);
    try{
      const r=await h.fetchWithAuth(`/api/config/automation/config/${id}`);
      const week=r.ok?thermalScheduleFrom(await r.json(),m.min,m.max):undefined;
      if(n===this.request&&this.isConnected)this.agenda=week;
    }catch{if(n===this.request)this.agenda=undefined;}
  };
  private manualConfirmed=()=>{
    const next=this.next;
    this.manual={key:next?.key,when:Date.now()};
  };

  constructor() { super(); new LanguageController(this); }
  private command(service: string, data: Record<string, unknown>) {
    const hass = this.hass, entity = this.entity;
    if (!hass || !entity || ['unknown','unavailable'].includes(entity.state)) return Promise.reject(new Error('Unavailable thermostat'));
    return hass.callService('climate', service, { entity_id: entity.entity_id, ...data });
  }
  private change(service: string, data: Record<string, unknown>) {
    this.error = false;
    void this.command(service, data).catch(() => { this.error = true; });
  }
  private setTemp = (data: ThermalCommand) => this.command('set_temperature', data);
  protected render() {
    const state = this.entity;
    if (!state || !this.hass) return nothing;
    const unit = this.hass.config?.unit_system?.temperature ?? '°C', model = thermalModel(state, unit);
    const modes = strings(state.attributes.hvac_modes), fanModes = strings(state.attributes.fan_modes), presets = strings(state.attributes.preset_modes);
    const unavailable = ['unknown','unavailable'].includes(state.state);
    const inComfort = !unavailable && model.action === 'idle' && model.current !== undefined && model.targets.low !== undefined && model.targets.high !== undefined && model.current >= model.targets.low && model.current <= model.targets.high;
    const activity = model.inferredAction ? '' : inComfort ? tr('Dans la zone de confort') : model.action === 'heat' ? tr('En chauffe') : model.action === 'cool' ? tr('Refroidit') :
      model.action === 'idle' ? tr('En veille') : model.action === 'off' ? tr('À l’arrêt') : unavailable ? tr('Indisponible') : '';
    const display = (x: string) => x in fanLabels ? tr(fanLabels[x as keyof typeof fanLabels]) : x;
    const activeFan = !unavailable && state.state !== 'off' && (model.action === 'heat' || model.action === 'cool' || state.attributes.hvac_action === 'fan');
    const fanMode = String(state.attributes.fan_mode ?? '');
    const activeSpeed = display(fanMode) || '—';
    const fanStatus = activeFan ? tr(model.inferredAction ? 'Souffle estimé' : 'Souffle en cours') : unavailable ? tr('Indisponible') : model.action === 'off' ? tr('À l’arrêt') : tr('En veille');
    const toggle=(pane:'history'|'calendar')=>{this.pane=this.pane===pane?undefined:pane;};
    const next=this.next, programState=this.automation?.state;
    const showScheduleSummary=!['off','auto','heat_cool'].includes(model.mode);
    const programApplies=programState==='on'&&!unavailable&&(model.mode==='heat'||model.mode==='cool');
    const scheduleNotice=programState==='off' ? tr('Programme en pause')
      : unavailable ? tr('Indisponible')
      : model.mode==='heat'||model.mode==='cool' ? tr('Activation du programme non confirmée')
      : tr('Ce mode ne suit pas le programme.');
    const manual=this.manual&&Date.now()-this.manual.when<7*864e5&&(this.manual.key===undefined||this.manual.key===next?.key);
    const dayName=next?(next.offset===0?'':next.offset===1?tr('Demain')+' ':new Intl.DateTimeFormat(locale(),{weekday:'short',timeZone:'UTC'}).format(new Date(Date.UTC(2024,0,1+next.day)))+' '):'';
    const nextWhen=next?dayName+slotTime(next.slot.start):'';
    return html`<header class="top"><div class="heading-details"><div class="identity"><strong>${this.title}</strong>${activity ? html`<span class="activity" style=${`--status:${modeColor(model.action)}`}>${activity}</span>` : nothing}</div>
      ${!this.pane&&showScheduleSummary&&(next||manual)?html`<div class="schedule-preview">
        ${next&&programState==='off'?html`<button type="button" title=${tr('Ouvrir le programme')} @click=${()=>toggle('calendar')}><span class="schedule-label"><span class="schedule-info" aria-hidden="true">${mpIcon('hand',13)}</span>${tr('Mode manuel · Programme en pause')}</span></button>`:next?html`<button type="button" title=${tr('Ouvrir le programme')} @click=${()=>toggle('calendar')}><span class="schedule-label"><span class="schedule-info" aria-hidden="true">${mpIcon('info',13)}</span>${tr('Prochain créneau')}</span><span aria-hidden="true">·</span><strong>${nextWhen}</strong><span aria-hidden="true">·</span><span>${new Intl.NumberFormat(locale(),{maximumFractionDigits:2}).format(next.slot.temperature)} ${unit}</span></button>`:nothing}
        ${next&&programState!=='off'&&!programApplies?html`<small>${scheduleNotice}</small>`:nothing}
        ${manual&&programState!=='off'?html`<small>${programApplies&&next?tr('Réglage manuel jusqu’au prochain créneau Nexus'):tr('Réglage manuel sans fin programmée dans Nexus')}</small>`:nothing}
      </div>`:nothing}</div><div class="links"><button class="history" type="button" aria-label="Programme hebdomadaire" aria-expanded=${this.pane==='calendar'} @click=${()=>toggle('calendar')}>${mpIcon('calendar',24)}</button><button class="history" type="button" aria-label=${tr('Historique')} title=${tr('Historique')} aria-expanded=${this.pane==='history'} @click=${()=>toggle('history')}>${mpIcon('thermalGraph',25)}</button></div></header>
      ${this.pane==='history' ? html`<div class="pane"><mp-room-thermal-history .hass=${this.hass} .entity=${state.entity_id} .unit=${unit}></mp-room-thermal-history></div>` : this.pane==='calendar' ? html`<div class="pane"><mp-room-thermal-schedule @thermal-schedule-saved=${this.readAgenda} .hass=${this.hass} .entity=${state}></mp-room-thermal-schedule></div>` : html`
        <mp-nexus-thermal-window @thermal-confirmed=${this.manualConfirmed} .ambientCaption=${this.ambientCaption} .ambientRail=${this.ambientRail} .ambientFixed=${this.ambientFixed} .roomTone=${this.roomTone} style=${`--air-seconds:${speed(state.attributes.fan_mode)}s`} .entity=${state} .unit=${unit} .commit=${unavailable ? undefined : this.setTemp}></mp-nexus-thermal-window>
        ${modes.length ? html`<div class="modes" role="group" aria-label=${tr('Mode')}>${modes.map(m => html`<button style=${`--mode:${modeColor(m)}`} type="button" aria-pressed=${state.state === m} ?disabled=${unavailable} @click=${() => this.change('set_hvac_mode', { hvac_mode: m })}><span class="mode-symbol" aria-hidden="true">${mpIcon(m === 'off' ? 'power' : hvacIcon(m), 16)}</span><span>${stateName(HVAC, m)}</span></button>`)}</div>` : nothing}
        ${fanModes.length ? html`<details class="fan-disclosure"><summary><span class="air-icon" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M3 8h12c2 0 3-3 1-4s-3 0-3 1M3 12h16c3 0 3 4 0 4h-1M3 16h9c2 0 2 4 0 4h-1"/></svg></span>${tr('Ventilation')} <small>${fanMode === 'auto' ? tr('Auto') : activeSpeed}</small><span class="drop">${mpIcon('down', 12)}</span></summary>
        <div class="fan-shell" ?data-running=${activeFan} style=${`--spin:${speed(fanMode)}s`}>
          <svg class="fan-art" viewBox="0 0 180 180" aria-hidden="true">
            <defs><radialGradient id="turbine-halo"><stop stop-color="#b9f1ff" stop-opacity=".33"/><stop offset="1" stop-color="#567bb8" stop-opacity="0"/></radialGradient>
              <linearGradient id="fan-blade" x2="100%" y2="100%"><stop stop-color="#d0f7ff"/><stop offset=".44" stop-color="#71c0e8"/><stop offset="1" stop-color="#395788"/></linearGradient></defs>
            <circle cx="90" cy="90" r="87" fill="url(#turbine-halo)"/><circle cx="90" cy="90" r="79" fill="none" stroke="#9cdfff" stroke-opacity=".46"/><circle cx="90" cy="90" r="74" fill="none" stroke="#a9dbff" stroke-opacity=".3" stroke-dasharray="1 3"/><circle cx="90" cy="90" r="65" fill="#132841" fill-opacity=".72" stroke="#8bdcff" stroke-opacity=".3"/>
            <g class="rotor">${[0,120,240].map(angle => svg`<path transform=${`rotate(${angle} 90 90)`} d="M87 85 C68 77 52 62 56 48 C61 30 83 28 101 34 C127 44 131 61 118 68 C108 74 96 73 91 86 Z" fill="url(#fan-blade)" stroke="#d4f5ff" stroke-opacity=".4"/>`)}
              <circle cx="90" cy="90" r="13" fill="#193953" stroke="#bceeff"/><circle cx="90" cy="90" r="4" fill="#aeeeff"/>
            </g>
          </svg>
          <div class="fan-copy"><small class="fan-kicker">${tr('Ventilation')}</small><div class="fan-value">${activeSpeed}</div><small class="fan-note">${fanStatus}</small></div>
          <div class="fan" role="group" aria-label=${tr('Vitesse de ventilation')}>${fanModes.map(mode => html`<button type="button" aria-pressed=${fanMode === mode} ?disabled=${unavailable} @click=${() => this.change('set_fan_mode', { fan_mode: mode })}>${mode === 'auto' ? tr('Auto') : display(mode)}</button>`)}</div>
        </div></details>` : nothing}
        ${presets.length ? html`<details><summary>${mpIcon('sparkle', 15)} ${tr('Préréglage')} <small>${state.attributes.preset_mode === 'none' ? tr('Aucun') : String(state.attributes.preset_mode ?? '')}</small><span class="drop">${mpIcon('down', 12)}</span></summary><div class="fan" role="group" aria-label=${tr('Préréglage')}>${presets.map(preset => html`<button type="button" aria-pressed=${state.attributes.preset_mode === preset} ?disabled=${unavailable} @click=${() => this.change('set_preset_mode', { preset_mode: preset })}>${preset === 'none' ? tr('Aucun') : preset}</button>`)}</div></details>` : nothing}
      `}
      ${this.error ? html`<p class="notice" role="alert">${tr('Indisponible pour le moment')}</p>` : nothing}`;
  }
}
if (!customElements.get('mp-room-thermostat')) customElements.define('mp-room-thermostat', MPRoomThermostat);
