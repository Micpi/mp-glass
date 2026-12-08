import { LitElement, css, html, nothing, svg, type PropertyValues } from 'lit';
import type { Hass } from '../ha/client';
import { historyRows, type HistoryRow } from '../history';
import { locale, tr } from '../i18n';
import { finite } from '../../shared/spatial-state';
import { mpIcon } from '../icons';

const DAY=86_400_000, MIN=60_000, LEFT=28, RIGHT=368;
const intervals={recent:.25,day:1,week:7,month:30,half:183,year:365,all:0} as const;
type Period=keyof typeof intervals;
type Layer='room'|'target'|'running';
const phases={heating:'#ffae85',cooling:'#84e7ff'} as const;
const bound=(n:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,n));
const point=(r:HistoryRow,k:string)=>r.state==='unavailable'||r.state==='unknown'?undefined:finite(r.attributes[k]);
const MODE_COLORS=['#d9bfff','#ffae85','#84e7ff'];
const KEYS=['current_temperature','temperature','target_temp_low','target_temp_high'] as const;
const tint=(k:typeof KEYS[number])=>k==='current_temperature'?MODE_COLORS[0]:k==='target_temp_high'?MODE_COLORS[2]:MODE_COLORS[1];
const nearest=(rows:HistoryRow[],at:number)=>{
  let l=0,h=rows.length;
  while(l<h){const mid=(l+h)>>>1;if(rows[mid]!.at<=at)l=mid+1;else h=mid;}
  return l-1;
};

export class MPRoomThermalHistory extends LitElement {
  static properties={hass:{attribute:false},entity:{},unit:{},period:{state:true},rows:{state:true},status:{state:true},layers:{state:true},from:{state:true},to:{state:true},cursor:{state:true}};
  static styles=css`
    :host{display:block;color:#edf5ff}.toolbar,.legend,.minute,.summary{display:flex;align-items:center;gap:4px;flex-wrap:wrap}
    .toolbar{justify-content:space-between;margin-bottom:8px}.group{display:flex;align-items:center;background:var(--mp-control-background,#142643);border-radius:11px;padding:0 3px}
    button,select,input{font:inherit;color:inherit}button{border:0;background:transparent;min-height:44px;padding:0 8px;cursor:pointer;touch-action:manipulation}
    button:disabled{opacity:.42;cursor:default}button:focus-visible,svg:focus-visible,select:focus-visible,input:focus-visible{outline:2px solid #d5c7ff;outline-offset:-2px;border-radius:8px}
    select{height:44px;max-width:118px;background:transparent;border:0;color:inherit;padding:0 4px}select option{background:#122139;color:#eef6ff}
    .group button[aria-pressed=true]{color:#e4caff}.zoom button{font-size:17px;width:40px}
    .glass{overflow:hidden;border:1px solid var(--mp-control-border,#7183ad50);border-radius:var(--mp-radius,16px);background:var(--mp-control-background,#132744)}
    .summary{padding:9px 10px 0;justify-content:space-between}.summary small{display:block;color:#b9c9e5;font-size:10px}.summary strong{font-size:16px;font-variant-numeric:tabular-nums}
    .runtime{display:flex;gap:12px;padding:8px 10px 0;color:#ccdef4;font-size:11px;flex-wrap:wrap}
    .runtime span{display:inline-flex;align-items:center;gap:5px}.runtime i{width:7px;height:7px;border-radius:50%;background:var(--phase)}
    .stamp{color:#d8bfff;width:100%;font-size:11px;margin:0 0 2px}
    svg{width:100%;height:auto;display:block;touch-action:none;cursor:ew-resize}
    .legend{justify-content:center}.legend button{position:relative;font-size:11px;min-height:40px;color:#b8c5e1}
    .legend button[aria-pressed=true]{color:#f2eaff}.legend button[aria-pressed=true]::after{content:'';position:absolute;bottom:6px;left:calc(50% - 8px);width:16px;height:1.5px;border-radius:3px;background:var(--line)}
    .minute{justify-content:space-between;font-size:11px}.minute input{width:100%;accent-color:#bca2ff;margin:0;min-height:36px}
    p{margin:5px 0;color:#aabed2;font-size:11px}.notice{padding:10px 4px}
  `;
  hass?:Hass;
  entity='';
  unit='°C';
  private period:Period='recent';
  private rows:HistoryRow[]=[];
  private status:'loading'|'ready'|'error'='loading';
  private layers:Record<Layer,boolean>={room:true,target:true,running:true};
  private request=0;
  private first=0;
  private last=0;
  private from=0;
  private to=0;
  private cursor=0;
  private pointers=new Map<number,{x:number;y:number}>();
  private pinch?:{distance:number;span:number;phase:number};
  protected updated(changed:PropertyValues){
    if(changed.has('entity')||changed.has('period')||changed.has('hass')&&!changed.get('hass'))void this.load();
  }
  disconnectedCallback(){this.request++;this.pointers.clear();this.pinch=undefined;super.disconnectedCallback()}
  private async load(){
    if(!this.hass||!this.entity)return;
    const id=++this.request, now=Date.now(), days=intervals[this.period];
    const start=days?now-days*DAY:0;
    this.status='loading';this.rows=[];
    try{
      const data=await this.hass.callWS<unknown>({type:'history/history_during_period',start_time:new Date(start).toISOString(),end_time:new Date(now).toISOString(),entity_ids:[this.entity],include_start_time_state:!!days,minimal_response:false,no_attributes:false,significant_changes_only:false});
      if(id!==this.request)return;
      const rows=historyRows(data,this.entity);
      this.rows=rows;this.first=start||rows[0]?.at||now-DAY;this.last=now;this.from=this.first;this.to=now;
      this.cursor=rows.at(-1)?.at??now;this.status='ready';
    }catch{if(id===this.request)this.status='error'}
  }
  private get span(){return this.to-this.from}
  private get full(){return this.span>=this.last-this.first-MIN/2}
  private position(x:number){this.cursor=bound(Math.round(x/MIN)*MIN,this.from,this.to)}
  private window(span:number,anchor:number,ratio:number){
    const len=bound(span,Math.min(20*MIN,this.last-this.first),this.last-this.first);
    this.from=bound(anchor-ratio*len,this.first,this.last-len);this.to=this.from+len;this.position(this.cursor);
  }
  private zoom(dir:number){
    if(dir===0){this.window(this.last-this.first,this.first,0);return}
    const anchor=bound(this.cursor,this.from,this.to);this.window(this.span*(dir>0?.55:1/.55),anchor,(anchor-this.from)/this.span);
  }
  private ratio(x:number,plot:SVGSVGElement){
    const r=plot.getBoundingClientRect();return bound(((x-r.x)/r.width*380-LEFT)/(RIGHT-LEFT),0,1);
  }
  private down(e:PointerEvent){
    if(e.button!==0||this.pointers.size>=2)return;
    const plot=e.currentTarget as SVGSVGElement;
    this.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});plot.setPointerCapture(e.pointerId);e.preventDefault();
    if(this.pointers.size===1){this.pinch=undefined;this.position(this.from+this.ratio(e.clientX,plot)*this.span);return}
    const [a,b]=[...this.pointers.values()];if(!a||!b)return;
    this.pinch={distance:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)),span:this.span,phase:this.from+this.ratio((a.x+b.x)/2,plot)*this.span};
  }
  private move(e:PointerEvent){
    if(!this.pointers.has(e.pointerId))return;this.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    const plot=e.currentTarget as SVGSVGElement;
    if(this.pinch){
      const [a,b]=[...this.pointers.values()];if(!a||!b)return;
      const gap=Math.max(1,Math.hypot(a.x-b.x,a.y-b.y));
      this.window(this.pinch.span*this.pinch.distance/gap,this.pinch.phase,this.ratio((a.x+b.x)/2,plot));
    }else this.position(this.from+this.ratio(e.clientX,plot)*this.span);
  }
  private up(e:PointerEvent){this.pointers.delete(e.pointerId);if(!this.pointers.size)this.pinch=undefined}
  private key(e:KeyboardEvent){
    if(!['ArrowLeft','ArrowRight','Home','End','+','-','0'].includes(e.key))return;
    e.preventDefault();
    if(['+','-','0'].includes(e.key)){this.zoom(e.key==='+'?1:e.key==='-'?-1:0);return}
    this.position(e.key==='Home'?this.from:e.key==='End'?this.to:this.cursor+(e.key==='ArrowLeft'?-1:1)*MIN*(this.full?30:1));
  }
  private format(n:number){return new Intl.NumberFormat(locale(),{maximumFractionDigits:1}).format(n)}
  private time(n:number,long=false){return new Intl.DateTimeFormat(locale(),long?{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}:this.span>2*DAY?{day:'numeric',month:'short'}:{hour:'2-digit',minute:'2-digit'}).format(n)}
  protected render(){
    const data=this.rows, idx=nearest(data,this.cursor), active=data[idx], next=data[idx+1];
    const current=active&&point(active,'current_temperature'), following=next&&point(next,'current_temperature');
    const interpolated=current!==undefined&&following!==undefined&&active&&next&&this.cursor>active.at&&next.at-active.at<=2*60*MIN;
    const shown=interpolated?current+(following-current)*(this.cursor-active.at)/(next.at-active.at):current;
    const estimated=!!interpolated;
    const low=active&&point(active,'target_temp_low'), high=active&&point(active,'target_temp_high'), target=active&&point(active,'temperature');
    const targetText=low!==undefined&&high!==undefined?`${this.format(low)}–${this.format(high)}`:target!==undefined?this.format(target):'—';
    const start=Math.max(0,nearest(data,this.from)), end=Math.min(data.length-1,nearest(data,this.to)+1);
    const activeTime={heating:0,cooling:0};
    for(let i=start;i<=end;i++){
      const row=data[i];if(!row)continue;
      const phase=row.attributes.hvac_action;
      if(row.state!=='unknown'&&row.state!=='unavailable'&&(phase==='heating'||phase==='cooling'))activeTime[phase]+=Math.max(0,Math.min(this.to,data[i+1]?.at??this.last)-Math.max(this.from,row.at));
    }
    const duration=(n:number)=>{const a=Math.round(n/MIN), h=Math.floor(a/60);return h?`${h} h ${String(a%60).padStart(2,'0')}`:`${a} min`;};
    const stride=Math.max(1,Math.ceil((end-start)/250));
    const display:HistoryRow[]=[];let min=Infinity,max=-Infinity;
    for(let i=start;i<=end;i++){
      const row=data[i];if(!row)continue;
      for(const key of KEYS){const v=point(row,key);if(v!==undefined){min=Math.min(min,v);max=Math.max(max,v)}}
      if((i-start)%stride===0||i===end)display.push(row);
    }
    const y0=Number.isFinite(min)?Math.floor(min-1):0,y1=Number.isFinite(max)?Math.ceil(max+1):10;
    const x=(t:number)=>LEFT+(t-this.from)/Math.max(1,this.span)*(RIGHT-LEFT),y=(t:number)=>145-(t-y0)/Math.max(1,y1-y0)*115;
    const path=(k:typeof KEYS[number])=>{
      let d='',prev:number|undefined;
      for(const row of display){
        const v=point(row,k);
        if(v===undefined){prev=undefined;continue}
        d+=prev===undefined?`M${x(row.at)} ${y(v)}`:k===KEYS[0]?`L${x(row.at)} ${y(v)}`:`H${x(row.at)}V${y(v)}`;prev=v;
      }
      return d;
    };
    const layer=(k:Layer,label:string,color:string)=>html`<button style=${`--line:${color}`} aria-pressed=${this.layers[k]} @click=${() => {this.layers={...this.layers,[k]:!this.layers[k]}}}>${label}</button>`;
    return html`<div class="toolbar"><div class="group" role="group" aria-label="Période">
      <button aria-pressed=${this.period==='recent'} @click=${()=>{this.period='recent'}}>6 h</button><button aria-pressed=${this.period==='day'} @click=${()=>{this.period='day'}}>24 h</button><button aria-pressed=${this.period==='week'} @click=${()=>{this.period='week'}}>7 j</button>
      <select aria-label="Autres périodes" .value=${this.period==='recent'||this.period==='day'||this.period==='week'?'':this.period} @change=${(e:Event)=>{const v=(e.target as HTMLSelectElement).value;if(v&&Object.hasOwn(intervals,v))this.period=v as Period}}>
       <option value="">Plus</option><option value="month">1 mois</option><option value="half">6 mois</option><option value="year">1 an</option><option value="all">Tout</option>
      </select></div><div class="group zoom" aria-label="Zoom temporel"><button aria-label="Dézoomer" ?disabled=${this.full||this.status!=='ready'} @click=${()=>this.zoom(-1)}>−</button><button aria-label="Zoomer" ?disabled=${this.span<=20*MIN||this.status!=='ready'} @click=${()=>this.zoom(1)}>+</button><button aria-label="Vue complète" ?disabled=${this.full||this.status!=='ready'} @click=${()=>this.zoom(0)}>${mpIcon('expand',15)}</button></div></div>
      ${this.status!=='ready'||!data.length?html`<p class="notice" role="status">${this.status==='loading'?tr('Chargement…'):this.status==='error'?tr('Indisponible'):tr('Aucune information disponible.')}</p>`:html`
      <div class="glass"><div class="summary"><p class="stamp">${this.time(this.cursor,true)}</p><div><small>${tr('Température')}</small><strong>${shown===undefined?'—':`${estimated?'≈ ':''}${this.format(shown)} ${this.unit}`}</strong></div><div><small>${tr('Consigne')}</small><strong>${targetText==='—'?targetText:`${targetText} ${this.unit}`}</strong></div></div>
      <div class="runtime" aria-label="Durée d’activité enregistrée"><span><i style="--phase:#ffae85"></i>${tr('Chauffage')} · ${duration(activeTime.heating)}</span><span><i style="--phase:#84e7ff"></i>${tr('Climatisation')} · ${duration(activeTime.cooling)}</span></div>
      <svg viewBox="0 0 380 194" role="slider" tabindex="0" aria-label="Explorer l’historique" aria-valuemin=${Math.round(this.from/MIN)} aria-valuemax=${Math.round(this.to/MIN)} aria-valuenow=${Math.round(this.cursor/MIN)} aria-valuetext=${this.time(this.cursor,true)}
        @pointerdown=${this.down} @pointermove=${this.move} @pointerup=${this.up} @pointercancel=${this.up} @lostpointercapture=${this.up} @keydown=${this.key}>
        <defs><clipPath id="thermal-history-clip"><rect x=${LEFT} y="14" width=${RIGHT-LEFT} height="151"/></clipPath></defs>
        ${[0,1,2,3,4].map(i=>{const t=this.from+i*this.span/4,v=y0+i*(y1-y0)/4;return svg`<line x1=${x(t)} x2=${x(t)} y1="18" y2="158" stroke="#859ac64a"/><text x=${x(t)} y="182" text-anchor=${i===0?'start':i===4?'end':'middle'} fill="#bac8e3" font-size="9">${this.time(t)}</text><line x1=${LEFT} x2=${RIGHT} y1=${y(v)} y2=${y(v)} stroke="#859ac64a"/><text x="23" y=${y(v)+3} text-anchor="end" fill="#bac8e3" font-size="9">${this.format(v)}°</text>`})}
        <g clip-path="url(#thermal-history-clip)">
        ${this.layers.running?display.map((row,i)=>{const phase=String(row.attributes.hvac_action) as keyof typeof phases,color=row.state==='unknown'||row.state==='unavailable'?undefined:phases[phase],after=display[i+1]?.at??this.last;return color?svg`<rect x=${x(Math.max(this.from,row.at))} y="156" width=${Math.max(0,x(Math.min(this.to,after))-x(Math.max(this.from,row.at)))} height="5" fill=${color}/>`:nothing}):nothing}
        ${KEYS.filter(k=>k===KEYS[0]?this.layers.room:this.layers.target).map(k=>svg`<path d=${path(k)} fill="none" stroke=${tint(k)??'#d9bfff'} stroke-width=${k===KEYS[0]?2.1:1.15} stroke-dasharray=${k===KEYS[0]?'none':'3 4'}/>`)}
        <line x1=${x(this.cursor)} x2=${x(this.cursor)} y1="17" y2="162" stroke="#e1d1ff9f"/>
        ${this.layers.room&&shown!==undefined?svg`<circle cx=${x(this.cursor)} cy=${y(shown)} r="8" fill="#b68efa66"/><circle cx=${x(this.cursor)} cy=${y(shown)} r="3.5" fill="#fff"/>`:nothing}
        </g>
      </svg></div>
      ${this.full?nothing:html`<div class="minute"><span>Lecture à la minute</span><button aria-label="Reculer d’une minute" @click=${()=>this.position(this.cursor-MIN)}>−1 min</button><button aria-label="Avancer d’une minute" @click=${()=>this.position(this.cursor+MIN)}>+1 min</button><input type="range" min="0" max=${Math.max(0,Math.floor((this.last-this.first-this.span)/MIN))} step="1" .value=${String(Math.floor((this.from-this.first)/MIN))} aria-label="Déplacer la période affichée" @input=${(e:Event)=>this.window(this.span,this.first+Number((e.target as HTMLInputElement).value)*MIN,0)}></div>`}
      <div class="legend">${layer('room','Ambiante','#d9bfff')}${layer('target','Consignes','#ffae85')}${layer('running','Chauffage / Clim','#84e7ff')}</div>
      <p>${stride>1?'Courbes regroupées à cette échelle. ':''}${estimated?'≈ Température estimée entre deux mesures.':'Historique enregistré par Home Assistant.'}</p>`}`;
  }
}
if(!customElements.get('mp-room-thermal-history'))customElements.define('mp-room-thermal-history',MPRoomThermalHistory);
