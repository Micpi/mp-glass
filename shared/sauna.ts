import type { HAState } from './models';
import type { SpatialRoom } from './spatial';
import { available } from './capabilities';
const finite=(v:unknown):number|undefined=>typeof v==='number'&&Number.isFinite(v)?v:typeof v==='string'&&v.trim()!==''&&Number.isFinite(Number(v))?Number(v):undefined;
const roomEntityIds=(room:SpatialRoom)=>[...new Set([...(room.entityIds??[]),...(room.media??[]).flatMap(m=>m.entityId?[m.entityId]:[])])];

const plain=(text:string)=>text.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
export const SAUNA_COLOR='#ff7a45';
const SAUNA_WORDS=/klafs|sauna|sanarium|hammam|infrarouge|infrared/;
const nameOf=(s:HAState)=>`${s.entity_id} ${String(s.attributes.friendly_name??'')}`;
/** A sauna is not a room to live in: Klafs and the like are recognised by name, the others by a switch in the Studio. */
export const isSaunaRoom=(room:SpatialRoom,states:Record<string,HAState>={})=>
  room.sauna===true||(room.sauna!==false&&(/sauna|sanarium|hammam/.test(plain(room.name))||(room.entityIds??[]).some(id=>/klafs/i.test(nameOf(states[id]??{entity_id:id,state:'',attributes:{}} as HAState)))));
/** Exclude sauna thermostats even when a standalone device window has no room context. */
export const isSaunaThermostat=(state:HAState,room?:SpatialRoom,states:Record<string,HAState>={})=>
  state.entity_id.startsWith('climate.')&&(room?.sauna!==false&&(/sauna|klafs|sanarium|hammam/.test(plain(nameOf(state)))||!!room&&isSaunaRoom(room,states)));
export type SaunaStatus='off'|'heating'|'ready'|'unavailable';
export interface Sauna {
  room:SpatialRoom;
  /** What starts and stops it: a thermostat, else a switch. */
  power?:string;
  light?:string;
  /** Where the temperature is read, and where the setpoint is set (a number, or the thermostat itself). */
  thermometer?:string;
  setpoint?:string;
  current?:number;
  target?:number;
  min:number;
  max:number;
  status:SaunaStatus;
  ids:string[];
}
const saunaIds=(room:SpatialRoom,states:Record<string,HAState>)=>{
  const own=roomEntityIds(room).filter(id=>states[id]);
  if(own.length)return own;
  return Object.values(states).filter(s=>SAUNA_WORDS.test(plain(nameOf(s)))).map(s=>s.entity_id);
};
/** What a sauna room holds, read from its states; undefined when the room is not a sauna or nothing in it can start it. */
export function saunaOf(room:SpatialRoom,states:Record<string,HAState>):Sauna|undefined{
  if(!isSaunaRoom(room,states))return undefined;
  const ids=saunaIds(room,states),of=(domain:string)=>ids.filter(id=>id.startsWith(`${domain}.`));
  const named=(list:string[])=>list.find(id=>/sauna|sanarium|power|marche/.test(plain(nameOf(states[id]!))))??list[0];
  const climate=of('climate')[0];
  const power=climate??named([...of('switch'),...of('input_boolean')].filter(id=>!/sunset|light|lumi|eclair/.test(plain(nameOf(states[id]!)))));
  const light=of('light')[0];
  const thermometer=climate&&finite(states[climate]?.attributes.current_temperature)!==undefined?climate:ids.find(id=>{const s=states[id]!;return id.startsWith('sensor.')&&(s.attributes.device_class==='temperature'||/^°[CF]$/.test(String(s.attributes.unit_of_measurement)));});
  const number=of('number').find(id=>/temp|consigne|target|soll/.test(plain(nameOf(states[id]!))));
  const setpoint=climate&&finite(states[climate]?.attributes.temperature)!==undefined?climate:number;
  const read=(id?:string)=>{
    const s=id?states[id]:undefined;
    if(!id||!s||!available(s))return undefined;
    return id.startsWith('climate.')?finite(s.attributes.current_temperature):finite(s.state);
  };
  const target=!setpoint?undefined:setpoint.startsWith('climate.')?finite(states[setpoint]!.attributes.temperature):finite(states[setpoint]!.state);
  const limits=setpoint?states[setpoint]?.attributes:undefined;
  const min=finite(limits?.min_temp??limits?.min)??40,max=finite(limits?.max_temp??limits?.max)??110;
  const current=read(thermometer);
  const state=power?states[power]:undefined;
  let status:SaunaStatus='off';
  if(!power||!available(state))status='unavailable';
  else if(state!.state!=='off'){
    const action=String(state!.attributes.hvac_action??'');
    const ready=[...ids].some(id=>id.startsWith('binary_sensor.')&&/ready|pret|bereit/.test(plain(nameOf(states[id]!)))&&states[id]!.state==='on');
    status=ready||action==='idle'||(action!=='heating'&&current!==undefined&&target!==undefined&&current>=target-2)?'ready':'heating';
  }
  if(!power&&!light)return undefined;
  return {room,power,light,thermometer,setpoint,current,target,min,max,status,ids};
}
export const saunas=(rooms:SpatialRoom[],states:Record<string,HAState>)=>rooms.map(r=>saunaOf(r,states)).filter((s):s is Sauna=>!!s);

/** Estimates the minutes left before the sauna reaches its setpoint, from how fast it has been warming since it started. */
export class HeatEstimate {
  private from?:{at:number;temp:number};
  update(sauna:Pick<Sauna,'status'|'current'|'target'>,now:number):number|undefined{
    if(sauna.status!=='heating'||sauna.current===undefined||sauna.target===undefined){this.from=undefined;return undefined;}
    if(!this.from||sauna.current<this.from.temp){this.from={at:now,temp:sauna.current};return undefined;}
    const minutes=(now-this.from.at)/60_000,gained=sauna.current-this.from.temp;
    if(minutes<2||gained<=0.3)return undefined;
    return Math.max(1,Math.ceil((sauna.target-sauna.current)/(gained/minutes)));
  }
  reset(){this.from=undefined;}
}
