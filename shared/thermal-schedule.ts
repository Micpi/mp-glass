export interface ThermalSlot { start:number; end:number; temperature:number }
export type ThermalWeek=ThermalSlot[][];
const days=['mon','tue','wed','thu','fri','sat','sun'] as const;
const PREFIX='MP_NEXUS_THERMAL_V1:';
export const thermalAutomationId=(id:string)=>/^climate\.[a-z0-9_]+$/.test(id)?'mp_nexus_thermal_'+id.slice(8):undefined;
export function findThermalAutomation(entity:string,states:Record<string,{entity_id:string;state:string;attributes:Record<string,unknown>}>){
  const id=thermalAutomationId(entity);
  return id?Object.values(states).find(s=>s.entity_id.startsWith('automation.')&&s.attributes.id===id):undefined;
}
export const emptyThermalWeek=():ThermalWeek=>days.map(()=>[]);
export const slotTime=(n:number)=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
export function validateThermalWeek(value:unknown,min:number,max:number):ThermalWeek|undefined{
  if(!Array.isArray(value)||value.length!==7)return undefined;
  const week:ThermalWeek=[];
  for(const raw of value){
    if(!Array.isArray(raw)||raw.length>32)return undefined;
    const day:ThermalSlot[]=[];
    for(const slot of raw){
      if(!slot||typeof slot!=='object')return undefined;
      const {start,end,temperature}=slot as ThermalSlot;
      if(!Number.isInteger(start)||!Number.isInteger(end)||start<0||end>1440||end-start<15||!Number.isFinite(temperature)||temperature<min||temperature>max)return undefined;
      day.push({start,end,temperature});
    }
    day.sort((a,b)=>a.start-b.start);
    if(day.some((slot,i)=>i>0&&day[i-1]!.end>slot.start))return undefined;
    week.push(day);
  }
  return week;
}
export function thermalScheduleFrom(value:unknown,min:number,max:number){
  const cfg=(value??{}) as {description?:unknown};
  if(typeof cfg.description!=='string'||!cfg.description.startsWith(PREFIX))return undefined;
  try{return validateThermalWeek(JSON.parse(cfg.description.slice(PREFIX.length)),min,max)}catch{return undefined}
}
export function thermalAutomation(entity:string,week:ThermalWeek,min:number,max:number){
  const id=thermalAutomationId(entity), parsed=validateThermalWeek(week,min,max);
  if(!id||!parsed)return undefined;
  const entries=parsed.flatMap((day,i)=>day.map(slot=>({slot,day:days[i]!})));
  if(!entries.length)return undefined;
  return {id,alias:'MP Nexus · '+entity,description:PREFIX+JSON.stringify(parsed),mode:'queued',
    triggers:entries.map(({slot,day},i)=>({trigger:'time',at:slotTime(slot.start)+':00',weekday:[day],id:String(i)})),
    conditions:[{condition:'state',entity_id:entity,state:['heat','cool']}],
    actions:[{choose:entries.map(({slot},i)=>({conditions:[{condition:'trigger',id:String(i)}],sequence:[{action:'climate.set_temperature',target:{entity_id:entity},data:{temperature:slot.temperature}}]}))}],
  };
}

/** Find the next start against the same local clock Home Assistant uses. */
export function nextThermalSlot(week:ThermalWeek,now:Date,timeZone?:string){
  const parts=(zone?:string)=>new Intl.DateTimeFormat('en-GB',{timeZone:zone,weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now);
  let local:ReturnType<typeof parts>;
  try{local=parts(timeZone)}catch{local=parts()}
  const read=(key:string)=>local.find(p=>p.type===key)?.value;
  const today=days.findIndex(d=>d===read('weekday')?.toLowerCase());
  const minute=Number(read('hour'))*60+Number(read('minute'));
  if(today<0||!Number.isFinite(minute))return undefined;
  for(let offset=0;offset<=7;offset++){
    const day=(today+offset)%7;
    const slot=week[day]?.find(s=>offset>0||s.start>minute);
    if(slot)return {slot,day,offset,key:`${day}:${slot.start}:${slot.temperature}`};
  }
  return undefined;
}
