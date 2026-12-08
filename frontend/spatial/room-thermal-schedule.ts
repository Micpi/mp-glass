import { LitElement, css, html, nothing, type PropertyValues } from 'lit';
import type { HAState } from '../../shared/models';
import { thermalModel } from '../../shared/thermal-window';
import { emptyThermalWeek, findThermalAutomation, slotTime, thermalAutomation, thermalAutomationId, thermalScheduleFrom, validateThermalWeek, type ThermalSlot, type ThermalWeek } from '../../shared/thermal-schedule';
import type { Hass } from '../ha/client';
import { mpIcon } from '../icons';

const days=['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'], full=['Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi','Dimanche'];
const clamp=(v:number,a:number,b:number)=>Math.min(b,Math.max(a,v));
const minutes=(t:string)=>{const [h,m]=t.split(':').map(Number);return h===undefined||m===undefined?NaN:h*60+m};

export class MPRoomThermalSchedule extends LitElement {
 static properties={hass:{attribute:false},entity:{attribute:false},agenda:{state:true},selectedDay:{state:true},selected:{state:true},status:{state:true},notice:{state:true},dirty:{state:true},drag:{state:true}};
 static styles=css`
  :host{display:block;color:#edf4ff}.title{margin:0 0 2px;font-size:17px}
  .days{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:2px;background:#a5b4df14;border-radius:11px;margin:9px 0}
  button,input,select{font:inherit;color:inherit}button{border:0;background:transparent;min-height:44px;padding:0 5px;cursor:pointer;touch-action:manipulation}
  button:focus-visible,input:focus-visible,select:focus-visible{outline:2px solid #d5c7ff;outline-offset:-2px;border-radius:7px}.days button{position:relative;font-size:11px}
  .days button[aria-pressed=true]:after{content:'';position:absolute;bottom:7px;left:calc(50% - 7px);width:14px;height:2px;background:#bfa6ff}
  .hours{display:flex;justify-content:space-between;font-size:10px;color:#b9c9e6}
  .rail{position:relative;touch-action:none;height:48px;overflow:hidden;border-radius:9px;background:repeating-linear-gradient(90deg,#ffffff15 0 1px,transparent 1px 25%),#131f36}
  .slot{position:absolute;height:100%;top:0;display:grid;place-items:center;isolation:isolate;color:#f2efff;font-size:10px;overflow:hidden;cursor:grab}
  .slot:before{content:'';position:absolute;inset:10px 1px;z-index:-1;background:#3e5880;border-radius:6px}
  .slot[data-selected]:before{outline:1px solid #d5beff}.edge{position:absolute;top:0;height:100%;width:min(12px,33%);cursor:ew-resize}.edge:first-child{left:0}.edge:last-child{right:0}
  .rows button{width:100%;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #aebede22;font-size:12px}
  .rows button[aria-pressed=true]{color:#e1cfff}.rows .pill{color:#abd9fa;padding:1px 6px}
  .editor{display:grid;grid-template-columns:1fr 1fr 1fr 36px;gap:6px;padding:7px 0 0;font-size:11px}
  label{display:grid;min-width:0;color:#aabed2}input,select{height:40px;min-width:0;box-sizing:border-box;border:0;background:transparent;color:#f4efff}
  select option{background:#121f37}.editor button{color:#ffb8cb}
  .tools{display:flex;align-items:center;justify-content:space-between;gap:5px;flex-wrap:wrap}
  .tools .primary{padding:0 12px;border-radius:9px;background:#ad8ee22a}
  .program-control{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:9px 0 6px;padding:0 8px;border-radius:9px;background:#a5b4df14;font-size:12px}
  .program-control .program-status{display:inline-flex;align-items:center;gap:7px;color:#d2e9fb}.program-status .mp-icon{color:#b6e4ff}.program-control button{color:#b6e4ff;flex:none}
  button:disabled{opacity:.42;cursor:default}
  p{color:#b4c6de;font-size:11px;margin:4px 0}.notice{color:#e6d4ff}
 `;
 hass?:Hass;
 entity?:HAState;
 private agenda:ThermalWeek=emptyThermalWeek();
 private selectedDay=0;
 private selected=-1;
 private status:'loading'|'ready'|'locked'='loading';
 private notice='';
 private dirty=false;
 private exists=false;
 private serial=0;
 private copying=false;
 private editing=false;
 private pending?:'on'|'off';
 private timer?:ReturnType<typeof setTimeout>;
 private get automation(){return this.entity&&findThermalAutomation(this.entity.entity_id,this.hass?.states??{});}
 private clearPending(){clearTimeout(this.timer);this.pending=undefined;}
 disconnectedCallback(){this.clearPending();this.serial++;super.disconnectedCallback();}
 private async setProgram(enabled:boolean){
   const h=this.hass,a=this.automation, desired=enabled?'on':'off';
   if(!h?.user?.is_admin||!this.exists||!a||!['on','off'].includes(a.state)||a.state===desired||this.pending||this.editing)return;
   this.pending=desired;this.notice='';this.requestUpdate();
   const request=this.serial;
   this.timer=setTimeout(()=>{
     if(this.pending!==desired||request!==this.serial)return;
     this.clearPending();this.notice='Home Assistant n’a pas confirmé le changement.';this.requestUpdate();
   },6000);
   try{
     await h.callService('automation',enabled?'turn_on':'turn_off',{entity_id:a.entity_id,...(enabled?{}:{stop_actions:true})});
   }catch{
     if(request===this.serial&&this.pending===desired){this.clearPending();this.notice='Home Assistant a refusé le changement.';this.requestUpdate();}
   }
 }
 private drag?:{id:number;index:number;start:number;slot?:ThermalSlot;side?:string;zone?:[number,number];draft?:ThermalSlot};
 private get model(){return this.entity?thermalModel(this.entity,this.hass?.config?.unit_system?.temperature):undefined}
 private get slots(){return this.agenda[this.selectedDay]!}
 private get endpoint(){const id=this.entity&&thermalAutomationId(this.entity.entity_id);return id?`/api/config/automation/config/${id}`:undefined}
 protected updated(p:PropertyValues){
   if(p.has('entity')&&(p.get('entity') as HAState|undefined)?.entity_id!==this.entity?.entity_id)void this.load();
   if(this.pending&&this.automation?.state===this.pending){this.clearPending();this.requestUpdate();}
 }
 private async load(){
   const request=++this.serial, hass=this.hass, url=this.endpoint, model=this.model;
   this.clearPending();this.exists=false;this.status='loading';this.notice='';this.dirty=false;this.selected=-1;this.agenda=emptyThermalWeek();
   if(!hass?.user?.is_admin||!hass.fetchWithAuth||!url||!model){this.status='locked';this.notice='Modification réservée à un administrateur Home Assistant.';return}
   try{
    const reply=await hass.fetchWithAuth(url);
    if(request!==this.serial)return;
    if(reply.status===404){this.exists=false;this.status='ready';return}
    if(!reply.ok)throw new Error('read');
    const saved=thermalScheduleFrom(await reply.json(),model.min,model.max);
    if(request!==this.serial)return;
    if(!saved){this.status='locked';this.notice='Ce programme ne peut pas être modifié ici.';return}
    this.agenda=saved;this.exists=true;this.status='ready';
   }catch{if(request===this.serial){this.status='locked';this.notice='Impossible de lire le programme Home Assistant.'}}
 }
 private async save(){
   const m=this.model,h=this.hass,u=this.endpoint;
   if(!m||!this.entity||!h?.user?.is_admin||!h.fetchWithAuth||!u||this.status!=='ready'||this.editing||this.pending)return;
   const body=thermalAutomation(this.entity.entity_id,this.agenda,m.min,m.max);
   if(!body&&!this.exists){this.dirty=false;return}
   if(!body&&this.agenda.some(d=>d.length)){this.notice='Vérifie les plages et les consignes.';return}
   const request=this.serial;this.editing=true;this.requestUpdate();
   try{
    const result=await h.fetchWithAuth(u,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{method:'DELETE'});
    if(!result.ok)throw new Error('save');
    if(request!==this.serial)return;
    this.exists=!!body;this.dirty=false;this.notice=body?'Programme enregistré dans Home Assistant.':'Programme supprimé.';
    this.dispatchEvent(new CustomEvent('thermal-schedule-saved',{bubbles:true,composed:true}));
   }catch{if(request===this.serial)this.notice='Enregistrement refusé par Home Assistant.'}finally{this.editing=false;this.requestUpdate()}
 }
 private setDay(slots:ThermalSlot[],day=this.selectedDay){
   const model=this.model;if(!model)return false;
   const next=this.agenda.map((d,i)=>i===day?slots:d);
   if(!validateThermalWeek(next,model.min,model.max)){this.notice='Plage invalide ou chevauchement.';return false}
   this.agenda=next;this.dirty=true;this.notice='';return true;
 }
 private get gaps(){
   const g:[number,number][]=[], sorted=[...this.slots].sort((a,b)=>a.start-b.start);let at=0;
   for(const s of sorted){if(s.start>at)g.push([at,s.start]);at=s.end}
   if(at<1440)g.push([at,1440]);return g;
 }
 private fallback(){
   const m=this.model;return m?clamp(m.targets.single??m.current??m.min,m.min,m.max):20;
 }
 private add(){
   const gap=this.gaps.find(([a,b])=>b-a>=15);
   if(!gap){this.notice='Aucune plage libre.';return}
   const [start,end]=gap;
   if(this.setDay([...this.slots,{start,end:Math.min(start+60,end),temperature:this.fallback()}]))this.selected=this.slots.length-1;
 }
 private updateSlot(key:keyof ThermalSlot,v:number){
   const slot=this.slots[this.selected];if(!slot)return;
   const next={...slot,[key]:key==='end'&&v===0?1440:v};
   if(!this.setDay(this.slots.map((s,i)=>i===this.selected?next:s)))this.requestUpdate();
 }
 private timeAt(e:PointerEvent){const r=(e.currentTarget as HTMLElement).getBoundingClientRect();return clamp(Math.round((e.clientX-r.left)/r.width*96)*15,0,1440)}
 private down(e:PointerEvent){
   if(e.button!==0||this.drag)return;const t=e.target as HTMLElement,block=t.closest<HTMLElement>('[data-slot]');
   const index=block?Number(block.dataset.slot):-1,start=this.timeAt(e),slot=this.slots[index];
   const zone=slot?undefined:this.gaps.find(([a,b])=>start>=a&&start<b&&b-a>=15);
   if(!slot&&!zone)return;
   this.drag={id:e.pointerId,index,start,slot,zone,side:t.dataset.edge};
   (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);e.preventDefault();
 }
 private move(e:PointerEvent){
   const d=this.drag;if(!d||d.id!==e.pointerId)return;const at=this.timeAt(e), delta=at-d.start;
   if(d.slot){
    const b=d.slot,others=this.slots.filter((_,i)=>i!==d.index);
    const prev=Math.max(0,...others.filter(s=>s.end<=b.start).map(s=>s.end)),next=Math.min(1440,...others.filter(s=>s.start>=b.end).map(s=>s.start));
    if(d.side==='start')d.draft={...b,start:clamp(b.start+delta,prev,b.end-15)};
    else if(d.side==='end')d.draft={...b,end:clamp(b.end+delta,b.start+15,next)};
    else{const len=b.end-b.start,start=clamp(b.start+delta,prev,next-len);d.draft={...b,start,end:start+len}}
   }else if(d.zone){
    const end=clamp(at,...d.zone), start=Math.min(end,d.start);
    d.draft=Math.abs(end-d.start)>=15?{start,end:Math.max(end,d.start),temperature:this.fallback()}:undefined;
   }
   this.requestUpdate();
 }
 private up(e:PointerEvent,apply:boolean){
   const d=this.drag;if(!d||d.id!==e.pointerId)return;this.drag=undefined;
   if(!apply)return;
   if(d.index<0&&d.draft&&this.setDay([...this.slots,d.draft]))this.selected=this.slots.length-1;
   else if(d.index>=0){
    const draft=d.draft;this.selected=d.index;
    if(draft)this.setDay(this.slots.map((s,i)=>i===d.index?draft:s));
   }
 }
 protected render(){
   const m=this.model;
   if(this.status!=='ready'||!m)return html`<p role="status">${this.status==='loading'?'Chargement du programme…':this.notice}</p>`;
   const draft=this.drag?.draft;
   const blocks=this.slots.map((s,i)=>i===this.drag?.index&&draft?draft:s);
   if(this.drag?.index===-1&&draft)blocks.push(draft);
   const item=this.slots[this.selected], active=this.automation?.state;
   const canToggle=this.exists&&(active==='on'||active==='off');
   return html`<h4 class="title">${full[this.selectedDay]}</h4><p>Programme hebdomadaire · Consignes de température</p>
   <div class="program-control"><span class="program-status" role="status">${canToggle?mpIcon(active==='off'?'hand':'play',15):nothing}${!this.exists?'Aucun programme enregistré':active==='off'?'Mode manuel':active==='on'?'Programme actif':'État du programme indisponible'}</span>
   ${canToggle?html`<button type="button" ?disabled=${!!this.pending||this.editing} @click=${()=>void this.setProgram(active==='off')}>${this.pending?'En cours…':active==='on'?'Mettre en pause':'Réactiver le programme'}</button>`:nothing}</div>
   <div class="days" role="group" aria-label="Jour">${days.map((d,i)=>html`<button aria-label=${full[i]} aria-pressed=${this.selectedDay===i} @click=${()=>{this.selectedDay=i;this.selected=-1;this.notice='';}}>${d}</button>`)}</div>
   <div class="hours"><span>00 h</span><span>06 h</span><span>12 h</span><span>18 h</span><span>24 h</span></div>
   <div class="rail" aria-label="Plages du jour" @pointerdown=${this.down} @pointermove=${this.move} @pointerup=${(e:PointerEvent)=>this.up(e,true)} @pointercancel=${(e:PointerEvent)=>this.up(e,false)}>
   ${blocks.map((s,i)=>html`<div class="slot" data-slot=${i} ?data-selected=${this.selected===i} style=${`left:${s.start/14.4}%;width:${(s.end-s.start)/14.4}%`}><i class="edge" data-edge="start"></i>${s.end-s.start>=110?`${s.temperature}°`:''}<i class="edge" data-edge="end"></i></div>`)}</div>
   <p>Trace une plage ou glisse ses bords.</p>
   <div class="rows">${[...this.slots].sort((a,b)=>a.start-b.start).map(s=>{const i=this.slots.indexOf(s);return html`<button aria-pressed=${i===this.selected} @click=${()=>{this.selected=i;}}><span>${slotTime(s.start)}–${slotTime(s.end)}</span><span class="pill">${s.temperature}°</span></button>`})}</div>
   <div class="tools"><button aria-label="Ajouter une plage" title="Ajouter une plage" @click=${this.add}>${mpIcon('plus',17)}</button><button aria-expanded=${this.copying} @click=${()=>{this.copying=!this.copying;this.requestUpdate();}}>Copier le jour</button><button class="primary" ?disabled=${!this.dirty||this.editing||!!this.pending} @click=${()=>void this.save()}>Enregistrer</button></div>
   ${this.copying?html`<label>Copier vers<select @change=${(e:Event)=>{const el=e.target as HTMLSelectElement, target=Number(el.value);if(el.value&&target!==this.selectedDay&&this.setDay(this.slots.map(s=>({...s})),target)){this.copying=false;this.notice='Journée copiée.';}}}><option value="">Choisir un jour</option>${full.map((d,i)=>html`<option value=${i} ?disabled=${i===this.selectedDay}>${d}</option>`)}</select></label>`:nothing}
   ${item?html`<div class="editor"><label>Début<input type="time" step="900" .value=${slotTime(item.start)} @change=${(e:Event)=>this.updateSlot('start',minutes((e.target as HTMLInputElement).value))}></label><label>Fin<input type="time" step="900" .value=${slotTime(item.end%1440)} @change=${(e:Event)=>this.updateSlot('end',minutes((e.target as HTMLInputElement).value))}></label><label>Consigne<input type="number" .value=${String(item.temperature)} min=${m.min} max=${m.max} step=${m.step} @change=${(e:Event)=>this.updateSlot('temperature',(e.target as HTMLInputElement).valueAsNumber)}></label><button aria-label="Supprimer la plage" @click=${()=>{if(this.setDay(this.slots.filter((_,i)=>i!==this.selected)))this.selected=-1;}}>${mpIcon('trash',15)}</button></div>`:nothing}
   <p>Le programme change la consigne au début de la plage, uniquement en mode Chauffage ou Clim. Entre deux plages, la dernière consigne reste en place.</p>
   ${this.notice?html`<p class="notice" role="status">${this.notice}</p>`:nothing}`;
 }
}
if(!customElements.get('mp-room-thermal-schedule'))customElements.define('mp-room-thermal-schedule',MPRoomThermalSchedule);
