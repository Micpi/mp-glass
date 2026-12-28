import { examplePlan, parseSpatial, type FurnitureKind } from '../shared/spatial';
import '../frontend/studio';
import { home } from '../tests/fixtures';
import { MPDiscoveryEngine } from '../shared/discovery';
import { MPDashboardComposer } from '../shared/presentation';
import { defaultProject } from '../shared/project';
import type { Hass } from '../frontend/ha/client';
import type { CardConfig, HAState } from '../shared/models';
import type { MPGlassLight } from '../frontend/cards/light';
import type { MPSpatialEditor } from '../frontend/spatial/editor';
import type { MPGlassLaundry } from '../frontend/cards/laundry';
import type { MPGlassView } from '../frontend/view';
import type { MPNexusView } from '../frontend/v2/view';
import { exampleForecast } from './forecast';
import { officeDemoPlan, officeShadeFixtures, yachtDemoPlan } from './scenarios';
import officeBackground from './assets/backgrounds/office.webp';
import yachtBackground from './assets/backgrounds/yacht.webp';
import { installHabitsDemo } from './habits';
import { installScenesDemo } from './scenes';
const snapshot = home();
// The first light of the fixture also tunes its white and its colour, so the detail window shows what such a light offers.
const suspension = snapshot.states['light.circuit_0']!;
snapshot.states['light.circuit_0'] = { ...suspension, attributes: { ...suspension.attributes, supported_color_modes: ['color_temp', 'hs'], color_temp_kelvin: 2700, min_color_temp_kelvin: 2000, max_color_temp_kelvin: 6500, rgb_color: [255, 190, 120] } };
// The demo keeps its scenario from one page to the next, as Home Assistant keeps its dashboard: a link followed from a page with a scenario opens with it.
if(!location.search&&document.referrer){
  const from=new URL(document.referrer);
  if(from.origin===location.origin&&from.search&&!location.pathname.startsWith('/mp-glass-settings'))location.replace(`${location.pathname}${from.search}`);
}
const params = new URLSearchParams(location.search);
const spatial = params.has('spatial');
const scenario = params.get('scenario') ?? 'residential';
const project = defaultProject(scenario === 'office' ? 'Bureau et magasin de démonstration' : scenario === 'yacht' ? 'Yacht de démonstration' : 'Maison de démonstration');
/** With ?v2, the MP Nexus v2 interface. */
if (params.has('v2')) project.interface = { version: 2 };
const laundryDemoEntities=['sensor.buanderie_washing_machine_cycle','sensor.buanderie_washing_machine_remaining_time','sensor.buanderie_washing_machine_program','sensor.buanderie_washing_machine_progress','sensor.buanderie_washing_machine_power','sensor.buanderie_washing_machine_energy','binary_sensor.buanderie_washing_machine_door'];
/** With ?spatial&floors, a house of three floors: a basement below the example floor and an upstairs above it. */
const floors = spatial && params.has('floors');
if(spatial && scenario==='office') project.spatial=officeDemoPlan();
else if(spatial && scenario==='yacht') project.spatial=yachtDemoPlan();
else if(spatial) {
  project.spatial=examplePlan();
  const rooms=project.spatial.floors[0]!.rooms;
  rooms[0]!.areaId='salon';
  rooms[0]!.entityIds=['light.circuit_0','sensor.salon_temperature','sensor.salon_humidity','cover.salon','binary_sensor.salon_presence'];
  rooms[2]!.entityIds=['light.circuit_1','light.circuit_2','climate.cuisine'];
  rooms[3]!.entityIds=['climate.chambre','binary_sensor.chambre_fenetre'];
  // Doors and windows with their shutters, blinds, curtains and sensors; a television and a speaker.
  rooms[0]!.openings=[{id:'baie',kind:'french_window',name:'Baie vitrée',side:0,at:.5,width:2.4,entityIds:['cover.salon','cover.salon_rideau']}];
  rooms[0]!.media=[{id:'tv',kind:'tv',at:[2.5,3.6],entityId:'media_player.salon_tv'}];
  rooms[2]!.openings=[{id:'fenetre',kind:'window',side:0,at:.5,width:1.2,entityIds:['cover.cuisine_store']}];
  rooms[2]!.media=[{id:'enceinte',kind:'speaker',at:[12.3,3.3],entityId:'media_player.cuisine'}];
  rooms[3]!.openings=[{id:'fenetre',kind:'window',side:2,at:.5,width:1.4,entityIds:['binary_sensor.chambre_fenetre','cover.chambre']}];
  rooms[4]!.openings=[{id:'porte',kind:'door',name:'Porte d’entrée',side:2,at:.5,width:1,entityIds:['binary_sensor.entree_porte']}];
  // With ?spatial&furnished, the example floor has its furniture.
  if(params.has('furnished')){
    const put=(room:number,...items:[string,number,number,number?,object?][])=>{rooms[room]!.furniture=items.map(([kind,x,z,rotation=0,size={}],i)=>({id:`${kind}-${i}`,kind:kind as FurnitureKind,at:[x,z] as [number,number],...(rotation?{rotation}:{}),...size}));};
    put(0,['sofa',2.5,1.35,0,{width:2.4}],['armchair',4.2,2.1,75],['coffee_table',2.5,2.45],['shelf',.3,2.6,270],['plant',.5,.5]);
    put(1,['table',7,2,0,{width:2}],...[-.6,0,.6].flatMap((x):[string,number,number,number?][]=>[['chair',7+x,1.35,0],['chair',7+x,2.65,180]]));
    put(2,['worktop',10.6,.35,0,{width:2.2}],['sink',12.1,.35],['fridge',12.65,1.1,90],['round_table',11,2.6,0,{width:1.1,depth:1.1}]);
    put(3,['bed',2,5.1],['wardrobe',3.65,6.6,90],['armchair',.7,7.3,225]);
    put(5,['desk',8.5,4.5],['chair',8.5,5.1,180],['shelf',9.75,6.5,90]);
    put(6,['bath',11.9,7.5,180],['basin',10.8,4.3],['toilet',12.6,4.4]);
  }
  if(floors){
    const room=(id:string,name:string,x:number,z:number,w:number,d:number,entityIds?:string[])=>({id,name,polygon:[[x,z],[x+w,z],[x+w,z+d],[x,z+d]] as [number,number][],...(entityIds?{entityIds}:{})});
    project.spatial.floors.unshift({id:'basement',name:'Sous-sol',elevation:-2.4,height:2.2,rooms:[room('garage','Garage',0,0,7,8,['light.garage']),room('cellar','Cave',7,0,6,4),room('laundry','Buanderie',7,4,6,4,['light.buanderie',...(params.has('laundry')?laundryDemoEntities:[])])]});
    if(params.has('laundry'))project.spatial.floors[0]!.rooms[2]!.laundry=[
      {id:'washer',kind:'washer',name:'Lave-linge',at:[8.2,6.3],entityId:'sensor.buanderie_washing_machine_cycle'},
      {id:'dryer',kind:'dryer',name:'Sèche-linge',at:[8.2,6.3],stackedOn:'washer',entityId:'sensor.buanderie_dryer_cycle'},
    ];
    project.spatial.floors.push({id:'upstairs',name:'Étage',elevation:2.6,height:2.5,rooms:[
      room('room-1','Suite parentale',0,0,6,4,['light.suite','sensor.suite_temperature']),room('room-2','Chambre Léo',6,0,4,4,['light.leo','sensor.leo_temperature']),
      room('room-3','Salle d’eau',10,0,3,4),room('room-4','Palier',0,4,6,4,['light.palier']),room('room-5','Bureau',6,4,7,4),
    ]});
    // ?floors=uneven: a long basement and a small top floor, drawn each on its own sheet.
    if(params.get('floors')==='uneven'){
      project.spatial.floors[0]!.rooms=[room('garage','Garage',30,0,8,9,['light.garage']),room('cellar','Cave',38,0,7,4),room('laundry','Buanderie',38,4,7,5,['light.buanderie']),room('spa','Spa',45,1,6,6)];
      project.spatial.floors[2]!.rooms=[room('room-1','Suite parentale',-20,0,5,4,['light.suite','sensor.suite_temperature']),room('room-2','Chambre Léo',-15,0,3.5,4,['light.leo','sensor.leo_temperature']),room('room-4','Palier',-20,4,8.5,2.5,['light.palier'])];
    }
  }
  // With ?plan, the plan this tab keeps under that key: what the MCP tool built, drawn by the real 3D plan.
  if(params.has('plan')){const kept=sessionStorage.getItem('mp-glass-demo-plan');if(kept)project.spatial=parseSpatial(JSON.parse(kept));}
  // With ?spatial&houses, a domain: the house above becomes the main house, beside a guest house of one floor.
  if(params.has('houses')){
    const room=(id:string,name:string,x:number,z:number,w:number,d:number)=>({id,name,polygon:[[x,z],[x+w,z],[x+w,z+d],[x,z+d]] as [number,number][]});
    project.spatial.buildings=[{id:'main',name:'Maison principale'},{id:'guest',name:'Maison d’amis'}];
    for(const floor of project.spatial.floors)floor.buildingId='main';
    project.spatial.floors.push({id:'guest-ground',name:'Rez-de-chaussée',elevation:0,height:2.5,buildingId:'guest',rooms:[room('guest-living','Séjour',0,0,6,5),room('guest-room','Chambre',6,0,4,5),room('guest-bath','Salle d’eau',6,5,4,2.5)]});
  }
}
const calls: unknown[] = [];
/** History requests the window made, so the browser tests can check the period asked for. */
const historyCalls: Record<string, unknown>[] = [];
const cards: Array<MPGlassLight | MPGlassLaundry> = [];
/** What Home Assistant would report once a command is done, roughly: enough for the fixture to follow its own commands. */
function commanded(domain:string,service:string,data:Record<string,unknown>,old:HAState):HAState{
  const attributes={...old.attributes};
  if(domain==='cover'){
    if(service==='set_cover_tilt_position'){attributes.current_tilt_position=Number(data.tilt_position);return {...old,attributes};}
    if(service==='stop_cover')return old;
    attributes.current_position=service==='close_cover'?0:service==='open_cover'?100:Number(data.position);
    return {...old,state:attributes.current_position===0?'closed':'open',attributes};
  }
  if(domain==='media_player'){
    if(service==='volume_set')attributes.volume_level=Number(data.volume_level);
    if(service==='volume_mute')attributes.is_volume_muted=data.is_volume_muted===true;
    if(service==='select_source')attributes.source=String(data.source);
    if(service==='shuffle_set')attributes.shuffle=data.shuffle===true;
    if(service==='repeat_set')attributes.repeat=String(data.repeat);
    if(service==='media_play_pause')return {...old,state:old.state==='playing'?'paused':'playing',attributes};
    const state=({turn_off:'off',turn_on:'idle',media_play:'playing',media_pause:'paused'} as Record<string,string>)[service]??old.state;
    return {...old,state,attributes};
  }
  if(domain==='climate'){
    if(service==='set_temperature'){
      if(typeof data.temperature==='number')attributes.temperature=data.temperature;
      if(typeof data.target_temp_low==='number')attributes.target_temp_low=data.target_temp_low;
      if(typeof data.target_temp_high==='number')attributes.target_temp_high=data.target_temp_high;
    }
    if(service==='set_preset_mode')attributes.preset_mode=String(data.preset_mode);
    if(service==='set_fan_mode')attributes.fan_mode=String(data.fan_mode);
    if(service==='set_hvac_mode')return {...old,state:String(data.hvac_mode),attributes:{...attributes,hvac_action:({heat:'heating',cool:'cooling',dry:'drying',fan_only:'fan'} as Record<string,string>)[String(data.hvac_mode)]??'idle'}};
    return {...old,attributes};
  }
  if(domain==='alarm_control_panel')return {...old,state:service==='alarm_disarm'?'disarmed':service.replace('alarm_arm_','armed_')};
  if(domain==='lock')return {...old,state:service==='lock'?'locked':'unlocked'};
  if('brightness_pct' in data)attributes.brightness=Number(data.brightness_pct)*255/100;
  if('color_temp_kelvin' in data)attributes.color_temp_kelvin=Number(data.color_temp_kelvin);
  if('rgb_color' in data)attributes.rgb_color=data.rgb_color;
  return {...old,state:service==='turn_off'?'off':'on',attributes};
}
/** What a recorder would have kept over the period asked, compressed as Home Assistant compresses it (`s`, `a`, `lu`). */
function history(entityId:string,start:number,end:number){
  const state=hass.states[entityId];
  if(!state)return [];
  const span=Math.max(end-start,1),rows:Record<string,unknown>[]=[];
  const reading=Number(state.state),domain=entityId.split('.')[0];
  if(domain==='climate'){
    const current=Number(state.attributes.current_temperature)||20,target=Number(state.attributes.temperature)||20;
    for(let i=0;i<40;i++)rows.push({s:state.state,lu:(start+span*i/39)/1000,a:{current_temperature:Number((current+Math.sin(i/3)*.9).toFixed(1)),temperature:target}});
    return rows;
  }
  if(Number.isFinite(reading)&&domain==='sensor'){
    for(let i=0;i<48;i++)rows.push({s:(reading+Math.sin(i/4)*1.6+Math.cos(i/9)).toFixed(1),lu:(start+span*i/47)/1000});
    return [...rows,{s:state.state,lu:end/1000}];
  }
  const at=(share:number)=>(start+span*share)/1000;
  // A day the replay can tell: the sun, the weather turning, people coming and going, one scene in the evening.
  if(entityId==='sun.sun')return [[0,'below_horizon'],[.3,'above_horizon'],[.82,'below_horizon']].map(([share,s])=>({s,lu:at(share as number)}));
  if(domain==='weather')return [[0,'clear-night'],[.3,'sunny'],[.45,'cloudy'],[.55,'rainy'],[.7,'partlycloudy'],[.82,'clear-night']].map(([share,s])=>({s,lu:at(share as number),a:state.attributes}));
  if(domain==='person'){const late=entityId.length%3*.05;return [[0,'home'],[.33+late,'not_home'],[.7+late,'home']].map(([share,s])=>({s,lu:at(share as number)}));}
  if(domain==='scene')return [{s:'unknown',lu:at(0)},{s:new Date(at(.86)*1000).toISOString(),lu:at(.86)}];
  const held=domain==='cover'?['open','closed']:domain==='media_player'?['playing','paused','off']:['on','off'];
  for(let i=0;i<9;i++)rows.push({s:held[i%held.length],lu:(start+span*i/9)/1000});
  return [...rows,{s:state.state,lu:(end-span/12)/1000}];
}
const hass: Hass = { connection:{},states:snapshot.states,language:'fr',config:{latitude:43.6,longitude:1.44},user:{id:'demo',is_admin:true},callWS:async<T>(message:Record<string,unknown>)=>{
  if(message.service==='get_forecasts')return {response:{'weather.maison':{forecast:params.has('no-forecast')?[]:exampleForecast(hass.states['weather.maison'])}}} as T;
  if(message.type!=='history/history_during_period')return [] as T;
  historyCalls.push(message);
  const ids=Array.isArray(message.entity_ids)?message.entity_ids.map(entityId=>String(entityId)):[];
  const start=Date.parse(String(message.start_time)),end=Date.parse(String(message.end_time??''))||Date.now();
  return Object.fromEntries(ids.map(id=>[id,history(id,start,end)])) as T;
},callService:async(domain,service,data)=>{
  calls.push({domain,service,data});const states={...hass.states};
  for(const entityId of ([] as unknown[]).concat(data.entity_id).map(String))states[entityId]=commanded(domain,service,data,states[entityId]!);
  hass.states=states;
  for(const card of cards) card.hass={...hass};
  view.hass={...hass};
} };
if (params.has('laundry')) hass.states = { ...hass.states,
  'sensor.buanderie_dryer_cycle':{entity_id:'sensor.buanderie_dryer_cycle',state:'idle',attributes:{friendly_name:'Buanderie · Sèche-linge · Cycle'}},
  'sensor.buanderie_washing_machine_cycle':{entity_id:'sensor.buanderie_washing_machine_cycle',state:'rinse',attributes:{friendly_name:'Buanderie · Lave-linge · Cycle'}},
  'sensor.buanderie_washing_machine_remaining_time':{entity_id:'sensor.buanderie_washing_machine_remaining_time',state:'00:38:00',attributes:{friendly_name:'Buanderie · Lave-linge · Temps restant',device_class:'duration',unit_of_measurement:'s'}},
  'sensor.buanderie_washing_machine_program':{entity_id:'sensor.buanderie_washing_machine_program',state:'Coton · couleurs',attributes:{friendly_name:'Buanderie · Lave-linge · Programme'}},
  'sensor.buanderie_washing_machine_progress':{entity_id:'sensor.buanderie_washing_machine_progress',state:'62',attributes:{friendly_name:'Buanderie · Lave-linge · Progression',unit_of_measurement:'%'}},
  'sensor.buanderie_washing_machine_power':{entity_id:'sensor.buanderie_washing_machine_power',state:'438',attributes:{friendly_name:'Buanderie · Lave-linge · Puissance',device_class:'power',unit_of_measurement:'W'}},
  'sensor.buanderie_washing_machine_energy':{entity_id:'sensor.buanderie_washing_machine_energy',state:'0.74',attributes:{friendly_name:'Buanderie · Lave-linge · Énergie',device_class:'energy',unit_of_measurement:'kWh'}},
  'binary_sensor.buanderie_washing_machine_door':{entity_id:'binary_sensor.buanderie_washing_machine_door',state:'off',attributes:{friendly_name:'Buanderie · Lave-linge · Hublot'}},
  'sensor.cellier_washing_machine_cycle':{entity_id:'sensor.cellier_washing_machine_cycle',state:'idle',attributes:{friendly_name:'Cellier · Lave-linge · Cycle'}},
  'sensor.cellier_washing_machine_program':{entity_id:'sensor.cellier_washing_machine_program',state:'Délicat',attributes:{friendly_name:'Cellier · Lave-linge · Programme'}},
};
const dashboard = MPDashboardComposer.compose(MPDiscoveryEngine.discover(snapshot,project),project, false, undefined, undefined, __MP_GLASS_VERSION__);
// With ?security, what a house keeps watch with: an alarm, a camera, a lock and a gate.
if(params.has('security')) hass.states={...hass.states,
  'alarm_control_panel.maison':{entity_id:'alarm_control_panel.maison',state:'disarmed',attributes:{friendly_name:'Alarme de la maison',supported_features:1|2|4,code_arm_required:false}},
  'camera.entree':{entity_id:'camera.entree',state:'idle',attributes:{friendly_name:'Entrée · Caméra',entity_picture:'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 9"><rect width="16" height="9" fill="#1c3a52"/><rect y="6" width="16" height="3" fill="#2f5a3a"/><rect x="6" y="3" width="4" height="4" fill="#c9b08a"/></svg>')}},
  'lock.entree':{entity_id:'lock.entree',state:'locked',attributes:{friendly_name:'Entrée · Serrure'}},
  'cover.portail':{entity_id:'cover.portail',state:'closed',attributes:{friendly_name:'Portail',device_class:'gate',supported_features:3}},
};
// With ?spatial&nearby, a phone, a watch and a set of keys heard by the receivers of the À proximité integration.
if(spatial&&params.has('nearby')) hass.states={...hass.states,...Object.fromEntries([
  ['camille_telephone','Téléphone','Salon','salon',1.5,'tel','person.camille'],['camille_montre','Montre','Salon','salon',2,'montre',null],['cles','Clés','Cuisine',null,.5,'cle',null],['sac','Sac','Absent',null,null,'sac',null],
].map(([id,name,zone,area,distance,type,person])=>[`sensor.${id}_zone`,{entity_id:`sensor.${id}_zone`,state:zone,attributes:{friendly_name:`${name} Zone`,suivi:'a_proximite',appareil:name,area_id:area,distance,type,personne:person}} as HAState]))};
// Room sensors only exist on the plan demo, after composition, so the dashboard cards stay the same.
if(spatial) hass.states={...hass.states,
  'cover.salon':{entity_id:'cover.salon',state:'open',attributes:{friendly_name:'Salon · Volet baie',device_class:'shutter',current_position:65,supported_features:15}},
  'sensor.salon_temperature':{entity_id:'sensor.salon_temperature',state:'21.5',last_changed:new Date(Date.now()-4*60_000).toISOString(),attributes:{friendly_name:'Salon · Température',device_class:'temperature',unit_of_measurement:'°C'}},
  'sensor.salon_humidity':{entity_id:'sensor.salon_humidity',state:'46',last_changed:new Date(Date.now()-18*60_000).toISOString(),attributes:{friendly_name:'Salon · Humidité',device_class:'humidity',unit_of_measurement:'%'}},
  'climate.chambre':{entity_id:'climate.chambre',state:'heat',attributes:{friendly_name:'Chambre · Radiateur',current_temperature:19.5,temperature:20,hvac_action:'heating',hvac_modes:['off','heat','auto'],min_temp:7,max_temp:30,target_temp_step:.5,preset_modes:['comfort','eco'],preset_mode:'comfort'}},
  'climate.cuisine':{entity_id:'climate.cuisine',state:'cool',attributes:{friendly_name:'Cuisine · Climatisation',current_temperature:26.8,temperature:24,hvac_action:'cooling',hvac_modes:['off','heat','cool','auto','fan_only'],fan_modes:['auto','low','medium','high'],fan_mode:'medium',preset_modes:['none','eco','schedule'],preset_mode:'none',min_temp:16,max_temp:32,target_temp_step:1}},
  'binary_sensor.chambre_fenetre':{entity_id:'binary_sensor.chambre_fenetre',state:'off',attributes:{friendly_name:'Chambre · Fenêtre',device_class:'window'}},
  'cover.salon_rideau':{entity_id:'cover.salon_rideau',state:'open',attributes:{friendly_name:'Salon · Rideau',device_class:'curtain',current_position:35,supported_features:15}},
  'cover.cuisine_store':{entity_id:'cover.cuisine_store',state:'open',attributes:{friendly_name:'Cuisine · Store',device_class:'blind',current_position:100,current_tilt_position:60,supported_features:15|128}},
  'cover.chambre':{entity_id:'cover.chambre',state:'closed',attributes:{friendly_name:'Chambre · Volet',device_class:'shutter',current_position:0,supported_features:15}},
  'binary_sensor.entree_porte':{entity_id:'binary_sensor.entree_porte',state:'off',attributes:{friendly_name:'Entrée · Porte',device_class:'door'}},
  'binary_sensor.salon_presence':{entity_id:'binary_sensor.salon_presence',state:'on',attributes:{friendly_name:'Salon · Présence',device_class:'occupancy'}},
  // Play, pause, volume, mute, previous and next, on and off, source.
  'media_player.salon_tv':{entity_id:'media_player.salon_tv',state:'playing',attributes:{friendly_name:'Salon · Téléviseur',device_class:'tv',media_title:'Le Grand Bleu',app_name:'Netflix',volume_level:.32,is_volume_muted:false,source:'Netflix',source_list:['TV','HDMI 1','Netflix','YouTube'],supported_features:1|4|8|16|32|128|256|2048|16384}},
  'media_player.cuisine':{entity_id:'media_player.cuisine',state:'paused',attributes:{friendly_name:'Cuisine · Enceinte',device_class:'speaker',media_title:'So What',media_artist:'Miles Davis',volume_level:.2,is_volume_muted:false,supported_features:1|4|8|16|32|128|256|16384}},
};
const light=(id:string,name:string,on=false)=>({entity_id:id,state:on?'on':'off',attributes:{friendly_name:name,supported_color_modes:['brightness'],brightness:200}});
const temperature=(id:string,name:string,value:string)=>({entity_id:id,state:value,attributes:{friendly_name:name,device_class:'temperature',unit_of_measurement:'°C'}});
if(spatial&&(scenario==='office'||scenario==='yacht')) hass.states={...hass.states,
  'light.demo_shop':light('light.demo_shop','Boutique · Éclairage',true),'light.demo_lobby':light('light.demo_lobby',scenario==='yacht'?'Timonerie · Éclairage':'Accueil · Éclairage',true),'light.demo_laundry':light('light.demo_laundry','Lingerie · Éclairage'),'light.demo_office':light('light.demo_office','Bureau · Éclairage',true),'light.demo_meeting':light('light.demo_meeting','Réunion · Éclairage'),'light.demo_saloon':light('light.demo_saloon','Carré · Éclairage',true),'light.demo_galley':light('light.demo_galley',scenario==='yacht'?'Office · Éclairage':'Cuisine · Éclairage',true),'light.demo_cockpit':light('light.demo_cockpit','Cockpit · Éclairage'),'light.demo_owner':light('light.demo_owner',scenario==='yacht'?'Cabine armateur · Éclairage':'Cabine propriétaire · Éclairage',true),'light.demo_guest':light('light.demo_guest','Cabine invités bâbord · Éclairage'),'light.demo_yacht_laundry':light('light.demo_yacht_laundry','Local technique · Éclairage'),
  'cover.demo_shop':{entity_id:'cover.demo_shop',state:'open',attributes:{friendly_name:'Boutique · Store de vitrine',device_class:'blind',current_position:68,supported_features:15}},'cover.demo_saloon':{entity_id:'cover.demo_saloon',state:'closed',attributes:{friendly_name:'Carré · Stores',device_class:'curtain',current_position:25,supported_features:15}},'cover.demo_cockpit':{entity_id:'cover.demo_cockpit',state:'open',attributes:{friendly_name:'Cockpit · Taud',device_class:'awning',current_position:78,supported_features:15}},
  'climate.demo_shop':{entity_id:'climate.demo_shop',state:'cool',attributes:{friendly_name:'Boutique · Climatisation',current_temperature:24.7,temperature:22,hvac_action:'cooling',hvac_modes:['off','heat','cool','auto'],fan_modes:['auto','low','medium','high'],fan_mode:'auto',min_temp:16,max_temp:30,target_temp_step:1}},'climate.demo_office':{entity_id:'climate.demo_office',state:'heat',attributes:{friendly_name:scenario==='yacht'?'Timonerie · Chauffage':'Bureau · Chauffage',current_temperature:20.1,temperature:21,hvac_action:'heating',hvac_modes:['off','heat','auto'],min_temp:7,max_temp:30,target_temp_step:.5}},'climate.demo_meeting':{entity_id:'climate.demo_meeting',state:'off',attributes:{friendly_name:'Réunion · Climatisation',current_temperature:21.8,temperature:22,hvac_action:'idle',hvac_modes:['off','heat','cool','auto'],min_temp:16,max_temp:30,target_temp_step:1}},'climate.demo_saloon':{entity_id:'climate.demo_saloon',state:'cool',attributes:{friendly_name:'Carré · Climatisation',current_temperature:27.2,temperature:23,hvac_action:'cooling',hvac_modes:['off','heat','cool','auto'],fan_modes:['auto','low','high'],fan_mode:'low',min_temp:16,max_temp:30,target_temp_step:1}},'climate.demo_galley':{entity_id:'climate.demo_galley',state:'heat',attributes:{friendly_name:scenario==='yacht'?'Office · Chauffage':'Cuisine · Chauffage',current_temperature:19.4,temperature:20,hvac_action:'heating',hvac_modes:['off','heat','cool','auto'],min_temp:16,max_temp:30,target_temp_step:1}},'climate.demo_owner':{entity_id:'climate.demo_owner',state:'auto',attributes:{friendly_name:scenario==='yacht'?'Cabine armateur · Climatisation':'Cabine propriétaire · Climatisation',current_temperature:22.3,temperature:22,hvac_action:'idle',hvac_modes:['off','heat','cool','auto'],min_temp:16,max_temp:30,target_temp_step:1}},'climate.demo_guest':{entity_id:'climate.demo_guest',state:'off',attributes:{friendly_name:'Cabine invités bâbord · Climatisation',current_temperature:21,temperature:22,hvac_action:'idle',hvac_modes:['off','heat','cool','auto'],min_temp:16,max_temp:30,target_temp_step:1}},
  'sensor.demo_shop_temperature':temperature('sensor.demo_shop_temperature','Boutique · Température','24.7'),'sensor.demo_shop_humidity':{entity_id:'sensor.demo_shop_humidity',state:'42',attributes:{friendly_name:'Boutique · Humidité',device_class:'humidity',unit_of_measurement:'%'}},'sensor.demo_office_temperature':temperature('sensor.demo_office_temperature',scenario==='yacht'?'Timonerie · Température':'Bureau · Température','20.1'),'sensor.demo_saloon_temperature':temperature('sensor.demo_saloon_temperature','Carré · Température','27.2'),'sensor.demo_saloon_humidity':{entity_id:'sensor.demo_saloon_humidity',state:'63',attributes:{friendly_name:'Carré · Hygrométrie',device_class:'humidity',unit_of_measurement:'%'}},'sensor.demo_galley_temperature':temperature('sensor.demo_galley_temperature',scenario==='yacht'?'Office · Température':'Cuisine · Température','19.4'),'sensor.demo_owner_temperature':temperature('sensor.demo_owner_temperature',scenario==='yacht'?'Cabine armateur · Température':'Cabine propriétaire · Température','22.3'),'sensor.demo_guest_temperature':temperature('sensor.demo_guest_temperature','Cabine invités bâbord · Température','21.0'),
  'binary_sensor.demo_shop_presence':{entity_id:'binary_sensor.demo_shop_presence',state:'on',attributes:{friendly_name:'Boutique · Présence',device_class:'occupancy'}},'binary_sensor.demo_lobby_presence':{entity_id:'binary_sensor.demo_lobby_presence',state:'off',attributes:{friendly_name:'Accueil · Présence',device_class:'motion'}},'binary_sensor.demo_laundry_presence':{entity_id:'binary_sensor.demo_laundry_presence',state:'off',attributes:{friendly_name:'Lingerie · Présence',device_class:'motion'}},'binary_sensor.demo_meeting_presence':{entity_id:'binary_sensor.demo_meeting_presence',state:'on',attributes:{friendly_name:'Réunion · Présence',device_class:'occupancy'}},'binary_sensor.demo_entry_door':{entity_id:'binary_sensor.demo_entry_door',state:'off',attributes:{friendly_name:'Entrée · Porte',device_class:'door'}},'binary_sensor.demo_shop_door':{entity_id:'binary_sensor.demo_shop_door',state:'off',attributes:{friendly_name:'Vitrine · Porte',device_class:'door'}},
  'binary_sensor.demo_saloon_hatch':{entity_id:'binary_sensor.demo_saloon_hatch',state:'off',attributes:{friendly_name:'Carré · Accès au cockpit',device_class:'opening'}},'binary_sensor.demo_galley_hatch':{entity_id:'binary_sensor.demo_galley_hatch',state:'off',attributes:{friendly_name:scenario==='yacht'?'Office · Hublot':'Cuisine · Hublot',device_class:'window'}},'binary_sensor.demo_cockpit_presence':{entity_id:'binary_sensor.demo_cockpit_presence',state:'on',attributes:{friendly_name:'Cockpit · Présence',device_class:'presence'}},'binary_sensor.demo_cockpit_door':{entity_id:'binary_sensor.demo_cockpit_door',state:'off',attributes:{friendly_name:'Cockpit · Accès à la plage arrière',device_class:'door'}},'binary_sensor.demo_owner_hatch':{entity_id:'binary_sensor.demo_owner_hatch',state:'off',attributes:{friendly_name:scenario==='yacht'?'Cabine armateur · Hublot':'Cabine propriétaire · Hublot',device_class:'window'}},'binary_sensor.demo_guest_hatch':{entity_id:'binary_sensor.demo_guest_hatch',state:'off',attributes:{friendly_name:'Cabine invités bâbord · Hublot',device_class:'window'}},
  'media_player.demo_signage':{entity_id:'media_player.demo_signage',state:'playing',attributes:{friendly_name:'Vitrine · Écran',device_class:'tv',media_title:'Bienvenue',volume_level:0,supported_features:1|4|8|16|32}},'media_player.demo_meeting_screen':{entity_id:'media_player.demo_meeting_screen',state:'paused',attributes:{friendly_name:'Réunion · Écran',device_class:'tv',media_title:'Présentation trimestrielle',volume_level:.15,is_volume_muted:false,supported_features:1|4|8|16|32|128}},'media_player.demo_saloon':{entity_id:'media_player.demo_saloon',state:'playing',attributes:{friendly_name:'Carré · Téléviseur',device_class:'tv',media_title:'Documentaire océan',volume_level:.24,is_volume_muted:false,supported_features:1|4|8|16|32|128}},'media_player.demo_galley':{entity_id:'media_player.demo_galley',state:'paused',attributes:{friendly_name:scenario==='yacht'?'Office · Enceinte':'Cuisine · Enceinte',device_class:'speaker',media_title:'Jazz à bord',media_artist:'Miles Davis',volume_level:.18,is_volume_muted:false,supported_features:1|4|8|16|32|128}},
  'sensor.buanderie_washing_machine_cycle':{entity_id:'sensor.buanderie_washing_machine_cycle',state:'rinse',attributes:{friendly_name:`${scenario==='office'?'Réserve et lingerie':'Buanderie'} · Lave-linge · Cycle`}},'sensor.demo_dryer_cycle':{entity_id:'sensor.demo_dryer_cycle',state:'drying',attributes:{friendly_name:`${scenario==='office'?'Réserve et lingerie':'Buanderie'} · Sèche-linge · Cycle`}},
};
if(spatial&&scenario==='office'&&project.spatial){
  const states:Record<string,HAState>={...hass.states};
  const rooms=project.spatial.floors.flatMap(level=>level.rooms),roomNames=new Map(rooms.map(space=>[space.id,space.name]));
  const entityRooms=new Map(rooms.flatMap(space=>(space.entityIds??[]).map(id=>[id,space.name] as const)));
  for(const shade of officeShadeFixtures){
    const state=shade.position===0?'closed':shade.position===100?'open':'open';
    states[shade.id]={entity_id:shade.id,state,attributes:{friendly_name:`${roomNames.get(shade.roomId)} · ${shade.name}`,device_class:shade.deviceClass,current_position:shade.position,supported_features:shade.deviceClass==='blind'?15|128:15,...(shade.tilt===undefined?{}:{current_tilt_position:shade.tilt})}};
  }
  for(const [id,roomName] of entityRooms){
    if(states[id])continue;
    if(id.startsWith('light.'))states[id]=light(id,`${roomName} · Éclairage`,id.endsWith('open_space')||id.endsWith('board'));
    else if(id.startsWith('climate.'))states[id]={entity_id:id,state:'heat',attributes:{friendly_name:`${roomName} · Climatisation`,current_temperature:21.4,temperature:21,hvac_action:'heating',hvac_modes:['off','heat','cool','auto'],min_temp:16,max_temp:30,target_temp_step:.5}};
    else if(id.startsWith('sensor.')&&id.endsWith('_humidity'))states[id]={entity_id:id,state:'46',attributes:{friendly_name:`${roomName} · Humidité`,device_class:'humidity',unit_of_measurement:'%'}};
    else if(id.startsWith('sensor.')&&id.endsWith('_temperature'))states[id]=temperature(id,`${roomName} · Température`,'21.4');
    else if(id.startsWith('media_player.'))states[id]={entity_id:id,state:'paused',attributes:{friendly_name:`${roomName} · Écran`,device_class:'tv',media_title:'Présentation commerciale',volume_level:.12,supported_features:1|4|8|16|32|128}};
  }
  hass.states=states;
}
if(spatial&&scenario==='yacht') hass.states={...hass.states,
  'light.demo_guest_starboard':light('light.demo_guest_starboard','Cabine invités tribord · Éclairage',true),
  'climate.demo_guest_starboard':{entity_id:'climate.demo_guest_starboard',state:'auto',attributes:{friendly_name:'Cabine invités tribord · Climatisation',current_temperature:21.6,temperature:22,hvac_action:'idle',hvac_modes:['off','heat','cool','auto'],min_temp:16,max_temp:30,target_temp_step:1}},
  'sensor.demo_guest_starboard_temperature':temperature('sensor.demo_guest_starboard_temperature','Cabine invités tribord · Température','21.6'),
  'binary_sensor.demo_guest_starboard_hatch':{entity_id:'binary_sensor.demo_guest_starboard_hatch',state:'off',attributes:{friendly_name:'Cabine invités tribord · Hublot',device_class:'window'}},
  'light.demo_sundeck':light('light.demo_sundeck','Pont soleil · Éclairage',true),
  'climate.demo_sundeck':{entity_id:'climate.demo_sundeck',state:'cool',attributes:{friendly_name:'Salon extérieur · Climatisation',current_temperature:25.6,temperature:23,hvac_action:'cooling',hvac_modes:['off','cool','auto'],min_temp:18,max_temp:30,target_temp_step:1}},
  'cover.demo_sundeck':{entity_id:'cover.demo_sundeck',state:'open',attributes:{friendly_name:'Salon extérieur · Bimini',device_class:'awning',current_position:72,supported_features:15}},
  'binary_sensor.demo_sundeck_presence':{entity_id:'binary_sensor.demo_sundeck_presence',state:'on',attributes:{friendly_name:'Pont soleil · Présence',device_class:'occupancy'}},
  'media_player.demo_sundeck':{entity_id:'media_player.demo_sundeck',state:'paused',attributes:{friendly_name:'Salon extérieur · Enceinte',device_class:'speaker',media_title:'Ambiance au mouillage',volume_level:.18,is_volume_muted:false,supported_features:1|4|8|16|32|128}},
  'switch.demo_jacuzzi':{entity_id:'switch.demo_jacuzzi',state:'on',attributes:{friendly_name:'Jacuzzi · Chauffage'}},
  'sensor.demo_jacuzzi_temperature':{entity_id:'sensor.demo_jacuzzi_temperature',state:'37.5',attributes:{friendly_name:'Jacuzzi · Température',device_class:'temperature',unit_of_measurement:'°C'}},
  'light.demo_garage':light('light.demo_garage','Garage à annexe · Éclairage'),
  'cover.demo_garage':{entity_id:'cover.demo_garage',state:'closed',attributes:{friendly_name:'Garage à annexe · Porte',device_class:'garage',current_position:0,supported_features:15}},
  'light.demo_engine_room':light('light.demo_engine_room','Salle des machines · Éclairage',true),
  'sensor.demo_engine_room_temperature':temperature('sensor.demo_engine_room_temperature','Salle des machines · Température','31.4'),
  'binary_sensor.demo_engine_alarm':{entity_id:'binary_sensor.demo_engine_alarm',state:'off',attributes:{friendly_name:'Salle des machines · Alarme',device_class:'problem'}},
};
if(floors) hass.states={...hass.states,
  'light.garage':light('light.garage','Garage · Néon'),'light.buanderie':light('light.buanderie','Buanderie · Plafonnier',true),
  'light.suite':light('light.suite','Suite parentale · Plafonnier',true),'light.leo':light('light.leo','Chambre Léo · Veilleuse'),'light.palier':light('light.palier','Palier · Applique',true),
  'sensor.suite_temperature':temperature('sensor.suite_temperature','Suite parentale · Température','19.2'),'sensor.leo_temperature':temperature('sensor.leo_temperature','Chambre Léo · Température','22.6'),
};
const selectedView = dashboard.views.find(candidate => candidate.path === location.pathname.split('/').filter(Boolean).at(-1)) ?? dashboard.views[0]!;
if(scenario==='yacht'){
  const vocabulary:Record<string,string>={
    'Boutique':'Shop','Timonerie':'Bridge','Accueil':'Lobby','Lingerie':'Laundry','Local technique':'Laundry','Bureau':'Ship’s office','Réunion':'Dining Room','Carré':'Main Salon','Office':'Galley','Cockpit':'Aft Deck','Cabine armateur':'Owner’s Suite','Cabine invités bâbord':'Port Guest Suite','Cabine invités tribord':'Starboard Guest Suite','Pont soleil':'Sun Deck','Salon extérieur':'Sun Lounge','Garage à annexe':'Tender Garage','Salle des machines':'Engine Room','Buanderie':'Laundry','Entrée':'Main Lobby','Vitrine':'Shop',
    'Éclairage':'Lighting','Chauffage':'Heating','Climatisation':'Air conditioning','Température':'Temperature','Hygrométrie':'Humidity','Humidité':'Humidity','Stores':'Shades','Taud':'Awning','Présence':'Occupancy','Porte':'Door','Hublot':'Porthole','Téléviseur':'Television','Enceinte':'Speaker','Écran':'Display','Accès au cockpit':'Aft deck access','Accès à la plage arrière':'Swim platform access','Lave-linge':'Washing machine','Sèche-linge':'Dryer','Cycle':'Cycle','Alarme':'Alarm',
  };
  hass.states=Object.fromEntries(Object.entries(hass.states).map(([id,state])=>[id,{...state,attributes:{...state.attributes,friendly_name:String(state.attributes.friendly_name??id).split(' · ').map(part=>vocabulary[part]??part).join(' · ')}}]));
}
const viewCards: Array<{ type:string; entity?:string; name?:string }> = params.has('laundry')&&!spatial ? [{ type:'custom:mp-glass-laundry', name:'Buanderie' }] : selectedView.cards;
for(const config of viewCards) {
  if (config.type === 'custom:mp-glass-laundry') {
    const card=document.createElement('mp-glass-laundry') as MPGlassLaundry;card.setConfig(config);card.hass={...hass};cards.push(card);
  } else {
    const card=document.createElement(config.type.replace('custom:','')) as MPGlassLight;card.setConfig(config as CardConfig);card.hass={...hass};cards.push(card);
  }
}
let view = document.querySelector('mp-glass-view-v4') as MPGlassView | MPNexusView;
if (params.has('v2')) { const nexus = document.createElement('mp-nexus-view-v2') as MPNexusView; view.replaceWith(nexus); view = nexus; }
// MP Nexus v2 shows what the players of a real house offer: a speaker grouped with the kitchen, a library to browse, the TV's remote.
if (params.has('v2') && spatial) {
  const art=(a:string,b:string)=>`data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><defs><linearGradient id="g" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="10" height="10" fill="url(#g)"/><circle cx="3" cy="3" r="2.4" fill="#fff" opacity=".18"/></svg>`)}`;
  const all=1|2|4|8|16|32|128|256|512|2048|16384|32768|131072|262144|524288;
  hass.states={...hass.states,
    'media_player.salon_sonos':{entity_id:'media_player.salon_sonos',state:'playing',attributes:{friendly_name:'Salon · Sonos Arc',device_class:'speaker',media_title:'Nuits d’été',media_artist:'Lumen Drift',app_name:'Spotify',source:'Spotify',source_list:['Spotify','Radio France','TV','Ligne'],entity_picture:art('#ffb46b','#c14d7a'),media_duration:214,media_position:64,media_position_updated_at:new Date().toISOString(),shuffle:false,repeat:'all',volume_level:.32,is_volume_muted:false,group_members:['media_player.salon_sonos','media_player.cuisine'],supported_features:all}},
    'media_player.cuisine':{...hass.states['media_player.cuisine']!,state:'playing',attributes:{...hass.states['media_player.cuisine']!.attributes,friendly_name:'Cuisine · Era 100',media_title:'Nuits d’été',media_artist:'Lumen Drift',volume_level:.24,group_members:['media_player.salon_sonos','media_player.cuisine'],supported_features:all}},
    'media_player.terrasse':{entity_id:'media_player.terrasse',state:'idle',attributes:{friendly_name:'Terrasse · Enceinte',device_class:'speaker',volume_level:.4,supported_features:all}},
    'remote.salon_tv':{entity_id:'remote.salon_tv',state:'on',attributes:{friendly_name:'Salon · Téléviseur'}},
    // Who is home, and what the alerts centre has to say: a window open while the bedroom heats, a tired battery, an update.
    'person.mickael':{entity_id:'person.mickael',state:'home',attributes:{friendly_name:'Mickael'}},
    'person.claire':{entity_id:'person.claire',state:'home',attributes:{friendly_name:'Claire'}},
    'person.leo':{entity_id:'person.leo',state:'home',attributes:{friendly_name:'Léo'}},
    'person.jo':{entity_id:'person.jo',state:'not_home',attributes:{friendly_name:'Mamie Jo'}},
    'binary_sensor.chambre_fenetre':{...hass.states['binary_sensor.chambre_fenetre']!,state:'on',last_changed:new Date(Date.now()-6*60_000).toISOString()},
    'sensor.entree_detecteur_batterie':{entity_id:'sensor.entree_detecteur_batterie',state:'8',attributes:{friendly_name:'Entrée · Détecteur · Batterie',device_class:'battery',unit_of_measurement:'%'}},
    'sensor.maison_puissance':{entity_id:'sensor.maison_puissance',state:'1840',attributes:{friendly_name:'Maison · Puissance',device_class:'power',unit_of_measurement:'W'}},
    'sensor.cuisine_clim_puissance':{entity_id:'sensor.cuisine_clim_puissance',state:'920',attributes:{friendly_name:'Cuisine · Climatisation · Puissance',device_class:'power',unit_of_measurement:'W'}},
    'sensor.maison_energie_jour':{entity_id:'sensor.maison_energie_jour',state:'12.4',attributes:{friendly_name:'Maison · Énergie aujourd’hui',device_class:'energy',unit_of_measurement:'kWh'}},
    'automation.volets_coucher':{entity_id:'automation.volets_coucher',state:'on',attributes:{friendly_name:'Volets au coucher du soleil',last_triggered:new Date(Date.now()-3*3600_000).toISOString()}},
    'automation.arrosage_pluie':{entity_id:'automation.arrosage_pluie',state:'on',attributes:{friendly_name:'Pas d’arrosage s’il pleut',last_triggered:null}},
    'weather.maison':{entity_id:'weather.maison',state:'sunny',attributes:{friendly_name:'Maison',supported_features:3,precipitation_unit:'mm',temperature:17,temperature_unit:'°C',humidity:62,wind_speed:12,wind_speed_unit:'km/h'}},
    'sun.sun':{entity_id:'sun.sun',state:'below_horizon',attributes:{friendly_name:'Soleil',next_rising:new Date(Date.now()+9*3600_000).toISOString(),next_setting:new Date(Date.now()+20*3600_000).toISOString()}},
    'valve.jardin_pelouse':{entity_id:'valve.jardin_pelouse',state:'open',attributes:{friendly_name:'Jardin · Pelouse'}},
    'valve.jardin_potager':{entity_id:'valve.jardin_potager',state:'closed',attributes:{friendly_name:'Jardin · Potager'}},
    'lock.entree':{entity_id:'lock.entree',state:'locked',attributes:{friendly_name:'Entrée · Serrure'}},
    'cover.garage':{entity_id:'cover.garage',state:'closed',attributes:{friendly_name:'Garage · Porte',device_class:'garage',supported_features:3}},
    'timer.cuisine':{entity_id:'timer.cuisine',state:'active',attributes:{friendly_name:'Pâtes · cuisine',finishes_at:new Date(Date.now()+10*60_000).toISOString()}},
    'update.mp_nexus':{entity_id:'update.mp_nexus',state:'on',attributes:{friendly_name:'MP Nexus',installed_version:'0.17.0',latest_version:'0.18.0'}},
  };
  hass.entities={'media_player.salon_tv':{entity_id:'media_player.salon_tv',device_id:'tv',platform:'apple_tv'},'remote.salon_tv':{entity_id:'remote.salon_tv',device_id:'tv',platform:'apple_tv'},'media_player.salon_sonos':{entity_id:'media_player.salon_sonos',device_id:'ma_sonos',platform:'mass'},'button.salon_sonos_favorite':{entity_id:'button.salon_sonos_favorite',device_id:'ma_sonos',platform:'mass'}};
  // `?tv=samsungtv:Samsung` shows the remote another brand and integration would get.
  const [tvPlatform='apple_tv',tvMaker='Apple']=(params.get('tv')??'').split(':').filter(Boolean);
  for(const id of ['media_player.salon_tv','remote.salon_tv'])hass.entities[id]!.platform=tvPlatform;
  // `?tv-sources` gives the television several inputs, each with its own box and remote.
  if(params.has('tv-sources')){
    const box=(id:string,name:string,platform:string,device:string,extra:Record<string,unknown>={})=>{hass.states[id]={entity_id:id,state:'on',attributes:{friendly_name:name,supported_features:all,...extra}};hass.entities![id]={entity_id:id,device_id:device,platform};};
    hass.states['media_player.salon_tv']!.attributes={...hass.states['media_player.salon_tv']!.attributes,source:'Canal+',source_list:['Canal+','Apple TV','Kaleidescape','Blu-ray']};
    box('media_player.salon_apple_tv','Salon · Apple TV','apple_tv','atv');
    hass.states['remote.salon_apple_tv']={entity_id:'remote.salon_apple_tv',state:'on',attributes:{friendly_name:'Salon · Apple TV'}};hass.entities['remote.salon_apple_tv']={entity_id:'remote.salon_apple_tv',device_id:'atv',platform:'apple_tv'};
    hass.devices={...hass.devices,atv:{id:'atv',manufacturer:'Apple',model:'Apple TV 4K',config_entries:['demo_atv'],primary_config_entry:'demo_atv'}};
    box('media_player.salon_kaleidescape','Salon · Kaleidescape','kaleidescape','kal',{media_title:'Dune'});
  }
  // `?tv-focus` plays a TV that waits for text, as Apple TV reports with its keyboard sensor.
  hass.states['binary_sensor.salon_tv_keyboard_focused']={entity_id:'binary_sensor.salon_tv_keyboard_focused',state:params.has('tv-focus')?'on':'off',attributes:{friendly_name:'Salon · Clavier actif'}};
  hass.entities['binary_sensor.salon_tv_keyboard_focused']={entity_id:'binary_sensor.salon_tv_keyboard_focused',device_id:'tv',platform:tvPlatform};
  hass.devices={tv:{id:'tv',manufacturer:tvMaker,model:'Salon',config_entries:['demo_tv'],primary_config_entry:'demo_tv'}};
  if(params.has('proxy-cover'))hass.states['media_player.salon_sonos']!.attributes.entity_picture='/api/media_player_proxy/media_player.salon_sonos?token=temporary-demo-token';
  if(params.has('sonos-tv'))hass.states['media_player.salon_sonos']!.attributes={...hass.states['media_player.salon_sonos']!.attributes,source:'TV',app_name:undefined,media_title:undefined,media_artist:undefined,entity_picture:undefined,media_duration:undefined,media_position:undefined};
  hass.states={...hass.states,'button.salon_sonos_favorite':{entity_id:'button.salon_sonos_favorite',state:'unknown',attributes:{friendly_name:'Salon · Favoriser le titre actuel'}}};
  const item=(title:string,id:string,colors:[string,string],play=true)=>({title,media_content_id:id,media_content_type:play?'music':'directory',can_play:play,can_expand:!play,thumbnail:art(...colors)});
  const library:Record<string,unknown>={
    '':{title:'Bibliothèque',media_content_id:'',media_content_type:'',can_play:false,can_expand:true,children:[item('Favoris','fav',['#65b5ff','#327ccd'],false),item('Radios','radio',['#ffe481','#ff9f40'],false),item('Golden Hour','p1',['#ff9fb6','#c14d7a']),item('Slow Tide','p2',['#7be0c4','#2c7f8f']),item('Paper Lights','p3',['#b9a4ff','#5a3fb0']),item('Riviera','p4',['#ffd38a','#d9734a'])]},
    fav:{title:'Favoris',media_content_id:'fav',media_content_type:'directory',can_play:false,can_expand:true,children:[item('Jazz du soir','f1',['#3a1c5c','#14284f']),item('Dîner','f2',['#ffb46b','#d4417a']),item('Focus','f3',['#65b5ff','#1d3f73'])]},
    radio:{title:'Radios',media_content_id:'radio',media_content_type:'directory',can_play:false,can_expand:true,children:[item('France Inter','r1',['#ff6b6b','#8a1d3a']),item('FIP','r2',['#ff9fd0','#7a2f8f']),item('TSF Jazz','r3',['#ffe481','#a86a1a'])]},
  };
  hass.fetchWithAuth=async(path:string,init?:RequestInit)=>{calls.push({fetch:path,body:init?.body});return new Response('{"result":"ok"}',{status:200});};
  const callService=hass.callService;
  hass.callService=async(domain,service,data)=>{
    if(domain!=='media_player'||(service!=='join'&&service!=='unjoin'))return callService(domain,service,data);
    const leader=String(data.entity_id),moved=service==='join'?(data.group_members as string[]):[leader],states={...hass.states};
    const group=(id:string)=>(states[id]?.attributes.group_members as string[]|undefined)??[];
    const next=service==='join'?[...new Set([leader,...group(leader),...moved])]:group(Object.keys(states).find(id=>group(id).includes(leader)&&id!==leader)??leader).filter(id=>id!==leader);
    for(const id of next)states[id]={...states[id]!,attributes:{...states[id]!.attributes,group_members:next}};
    if(service==='unjoin')states[leader]={...states[leader]!,attributes:{...states[leader]!.attributes,group_members:[]}};
    hass.states=states;view.hass={...hass};
  };
  // Guests invited by a link or a QR code, kept in this page only.
  const now=Date.now()/1000;
  const guests:Record<string,unknown>[]=[
    {id:'g1',name:'Marie',kind:'temporary',profile:'read',local_only:true,until:now+2*86400,created:now-86400,ended:null,exists:true,sessions:1,last_used:now-3600,username:null,invite:null},
    {id:'g2',name:'Paul',kind:'permanent',profile:'user',local_only:false,until:null,created:now-600,ended:null,exists:true,sessions:0,last_used:null,username:null,invite:{mode:'link',expires:now+23*3600}},
    {id:'g3',name:'Baby-sitter',kind:'temporary',profile:'read',local_only:true,until:now-86400,created:now-5*86400,ended:now-86400,exists:true,sessions:0,last_used:now-2*86400,username:null,invite:null},
  ];
  const guestWS=(message:Record<string,unknown>)=>{
    const id=String(message.user_id??''),guest=guests.find(g=>g.id===id);
    if(message.type==='mp_glass/guests/list')return {guests:[...guests]};
    if(message.type==='mp_glass/guests/create'){const created={id:`g${guests.length+1}`,name:message.name,kind:message.kind,profile:message.profile,local_only:message.local_only,until:message.until??null,created:Date.now()/1000,ended:null,exists:true,sessions:0,last_used:null,username:null,invite:null};guests.unshift(created);return created;}
    if(message.type==='mp_glass/guests/invite'){const expires=Date.now()/1000+(message.mode==='qr'?900:86400);if(guest)guest.invite={mode:message.mode,expires};return {path:'/mp-nexus-invite',secret:'Q3x9-demo-invitation-pas-une-vraie-cle-7Kd2',expires};}
    if(message.type==='mp_glass/guests/password'){if(guest)guest.username=`${String(guest.name).toLowerCase()}.4821`;return {username:guest?.username,password:'k7mp-x2qd-9fha-t4wn'};}
    if(message.type==='mp_glass/guests/end'){if(guest){guest.ended=Date.now()/1000;guest.invite=null;guest.sessions=0;}return null;}
    if(message.type==='mp_glass/guests/remove'){guests.splice(guests.indexOf(guest!),1);return null;}
    return undefined;
  };
  const fetchDemo=hass.fetchWithAuth;
  hass.fetchWithAuth=async(path:string,init?:RequestInit)=>path==='/api/mp_glass/guests/probe'?new Response('{"local":true,"secure":false}',{status:200}):params.has('proxy-cover')&&path==='/api/media_player_proxy/media_player.salon_sonos'?new Response('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#cc4f76"/><circle cx="32" cy="32" r="18" fill="#ffd2a6"/></svg>',{status:200,headers:{'content-type':'image/svg+xml'}}):fetchDemo!(path,init);
  const callWS=hass.callWS;
  hass.callWS=async<T>(message:Record<string,unknown>)=>String(message.type).startsWith('mp_glass/guests/')?guestWS(message) as T:message.type==='media_player/browse_media'?library[String(message.media_content_id??'')] as T
    :message.type==='call_service'&&message.domain==='media_player'&&message.service==='search_media'?{response:{'media_player.salon_sonos':{title:'Résultats',media_content_id:'search',media_content_type:'music',can_play:false,can_expand:true,children:[item('Moon Song','search-moon',['#a476d8','#345d9b'])]}}} as T
    :message.type==='call_service'&&message.domain==='mass'&&message.service==='get_queue'?{response:{'media_player.salon_sonos':{next_item:{name:'Moon Song',media_item:{name:'Moon Song',artists:[{name:'Lumen Drift'}],image:art('#a476d8','#345d9b')}}}}} as T
    :message.type==='logbook/get_events'?[{when:Date.now()/1000-3600,entity_id:'light.circuit_0',state:'on'},{when:Date.now()/1000-1800,entity_id:'cover.salon',state:'open'},{when:Date.now()/1000-600,entity_id:'binary_sensor.chambre_fenetre',state:'on'}] as T
    :message.type==='mp_glass/project/get'?{revision:1,project} as T
    :message.type==='conversation/process'?{response:{response_type:'action_done',speech:{plain:{speech:`Il fait 21,5 °C au salon et 26,8 °C dans la cuisine.`}}}} as T:callWS<T>(message);
  for(const entityId of ['media_player.salon_sonos','media_player.terrasse','media_player.salon_tv'])selectedView.mp_media=[...(selectedView.mp_media??[]),entityId];
  const salon=(selectedView.mp_spatial as {floors?:{rooms:{entityIds?:string[];media?:{entityId?:string}[]}[]}[]}|undefined)?.floors?.flatMap(f=>f.rooms).find(r=>r.media?.some(m=>m.entityId==='media_player.salon_tv'));
  if(salon)salon.entityIds=[...(salon.entityIds??[]),'media_player.salon_sonos'];
}
if (params.has('v2') && params.has('music')) {
  // The music engine as an administrator meets it: off, prepared in a few seconds, then services connected through a fake Music Assistant.
  let phase=params.get('music')==='ready'?'ready':'off',started=0;const providers:{instance_id:string;domain:string;type:string;name:string;status:string}[]=[];
  const engine=()=>{if(phase==='preparing'){const at=Math.floor((Date.now()-started)/1200);if(at>=4)phase='ready';else return {supervisor:true,phase,step:['repository','install','start','link'][at],error:null,ingress_entry:null,version:null};}
    return {supervisor:true,phase,step:null,error:null,ingress_entry:phase==='ready'?'/api/hassio_ingress/demo':null,version:phase==='ready'?'2.10.8':null};};
  const wrapped=hass.callWS;
  hass.callWS=async<T>(message:Record<string,unknown>)=>message.type==='mp_glass/music/engine'?engine() as T:message.type==='mp_glass/music/engine/setup'?(phase='preparing',started=Date.now(),engine()) as T
    :message.type==='supervisor/api'?{session:'demo'} as T:wrapped<T>(message);
  // `?music=ready` is a house whose music already works: two services connected, a library on every shelf, a search across services.
  if(phase==='ready'){
    providers.push({instance_id:'spotify--1',domain:'spotify',type:'music',name:'Spotify',status:'loaded'},{instance_id:'deezer--1',domain:'deezer',type:'music',name:'Deezer',status:'loaded'},{instance_id:'radiobrowser--1',domain:'radiobrowser',type:'music',name:'Radios',status:'loaded'});
    const cover=(a:string,b:string)=>`data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><defs><linearGradient id="g" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="10" height="10" fill="url(#g)"/><circle cx="6.8" cy="3.4" r="2.2" fill="#fff" opacity=".2"/><path d="M0 8c3-2 6-1 10-3v5H0z" fill="#000" opacity=".18"/></svg>`)}`;
    const tones:[string,string][]=[['#ffb46b','#c14d7a'],['#7be0c4','#2c7f8f'],['#b9a4ff','#5a3fb0'],['#ffd38a','#d9734a'],['#65b5ff','#1d3f73'],['#ff9fb6','#7a2f8f'],['#ffe481','#a86a1a'],['#8fe3a1','#2d6e4f']];
    const media=(type:string,uri:string,title:string,artist='',album='',duration?:number,index=0)=>({title,artist,album,media_content_id:uri,media_content_type:type,thumbnail:cover(...tones[index%tones.length]!),favorite:false,queue_item_id:'',duration,can_play:true,can_expand:false});
    const shelves:Record<string,unknown[]>={
      playlists:['Dîner entre amis','Réveil en douceur','Jazz du soir','Sport','Focus','Dimanche matin','Road trip','Soirée d’été'].map((t,i)=>media('playlist',`library://playlist/${i}`,t,['Spotify','Deezer','MP Nexus'][i%3],'',undefined,i)),
      albums:[['Nuits d’été','Lumen Drift'],['Slow Tide','Maré'],['Paper Lights','Oslo Club'],['Riviera','Les Vagues'],['Golden Hour','Ada Stone'],['Atlas','Nord'],['Verre fumé','Cléo M.'],['Minuit','Lumen Drift']].map(([t,a],i)=>media('album',`library://album/${i}`,t!,a,'',undefined,i+1)),
      artists:['Lumen Drift','Maré','Oslo Club','Ada Stone','Les Vagues','Nord','Cléo M.','Tapis Volant'].map((t,i)=>media('artist',`library://artist/${i}`,t,'','',undefined,i+2)),
      tracks:[['Nuits d’été','Lumen Drift','Nuits d’été',214],['Moon Song','Lumen Drift','Minuit',187],['Slow Tide','Maré','Slow Tide',241],['Riviera','Les Vagues','Riviera',203],['Paper Lights','Oslo Club','Paper Lights',226],['Golden Hour','Ada Stone','Golden Hour',198],['Atlas','Nord','Atlas',262],['Verre fumé','Cléo M.','Verre fumé',175]].map(([t,a,al,d],i)=>media('track',`library://track/${i}`,String(t),String(a),String(al),Number(d),i+3)),
      radio:['France Inter','FIP','TSF Jazz','Radio Nova','France Musique','Radio Meuh'].map((t,i)=>media('radio',`library://radio/${i}`,t,'','',undefined,i+4)),
      podcasts:['Les Pieds sur terre','La Méthode scientifique','Transfert','Affaires sensibles'].map((t,i)=>media('podcast',`library://podcast/${i}`,t,'','',undefined,i+5)),
    };
    const found=(query:string)=>[media('track','spotify://track/moon','Moon Song','Lumen Drift','Minuit',187,1),media('track','deezer://track/moonlight','Moonlight Drive','Maré','Slow Tide',233,2),media('track','spotify://track/moonrise',`${query} (live)`,'Oslo Club','Paper Lights',251,3),
      media('artist','spotify://artist/lumen','Lumen Drift','','',undefined,4),media('artist','deezer://artist/moon','Moon Hotel','','',undefined,5),
      media('album','spotify://album/minuit','Minuit','Lumen Drift','',undefined,6),media('album','deezer://album/moon','Moonlight Sessions','Maré','',undefined,7),media('album','library://album/9','Clair de lune','Cléo M.','',undefined,0),
      media('playlist','spotify://playlist/moon','Nuit étoilée','Spotify','',undefined,2),media('radio','radiobrowser://radio/fip','FIP','','',undefined,5)];
    const bridged=hass.callWS;
    hass.callWS=async<T>(message:Record<string,unknown>)=>message.type==='mp_glass/music/status'?{configured:true,connected:true,player_count:1} as T
      :message.type==='mp_glass/music/library'?{kind:message.kind,offset:0,items:shelves[String(message.kind)]??[]} as T
      :message.type==='mp_glass/music/search'?{items:found(String(message.query))} as T
      :message.type==='mp_glass/music/queue'?{queue_id:'demo',current_index:0,items:[]} as T
      :message.type==='mp_glass/music/action'?(calls.push({music:message.action,data:message.data}),{ok:true}) as T:bridged<T>(message);
  }
  const flows=new Map<string,{domain:string;step:number}>();
  const step=(id:string)=>{const flow=flows.get(id)!;const name=flow.domain==='deezer'?'Deezer':'Spotify';
    if(flow.domain==='deezer')return flow.step?{flow_id:id,step_id:'finish',type:'finish',result:{instance_id:'deezer--1'}}:{flow_id:id,step_id:'user',type:'form',title:name,entries:[{key:'arl_token',type:'secure_string',label:'Clé ARL',required:true}],last_step:true};
    return flow.step?{flow_id:id,step_id:'finish',type:'finish',result:{instance_id:'spotify--1'}}:{flow_id:id,step_id:'authenticate',type:'external',url:'https://accounts.spotify.com/authorize?demo'};};
  class FakeMusicAssistant extends EventTarget{readyState=0;constructor(){super();setTimeout(()=>{this.readyState=1;this.dispatchEvent(new MessageEvent('message',{data:JSON.stringify({server_version:'2.10.8'})}));},50);}
    send(text:string){const {message_id,command,args}=JSON.parse(text) as {message_id:string;command:string;args:Record<string,string>};let result:unknown=null;
      if(command==='config/providers')result=providers;else if(command==='providers/manifests')result=[{domain:'spotify',name:'Spotify',type:'music'},{domain:'deezer',name:'Deezer',type:'music'},{domain:'builtin',name:'Music Assistant',type:'music',builtin:true}];
      else if(command==='config/providers/setup'){const id=`flow-${flows.size+1}`;flows.set(id,{domain:args.provider_domain!,step:0});if(args.provider_domain==='spotify')setTimeout(()=>{flows.get(id)!.step=1;providers.push({instance_id:'spotify--1',domain:'spotify',type:'music',name:'Spotify',status:'loaded'});},4000);result=step(id);}
      else if(command==='config/flows/get')result=step(args.flow_id!);
      else if(command==='config/flows/submit'){flows.get(args.flow_id!)!.step=1;providers.push({instance_id:'deezer--1',domain:'deezer',type:'music',name:'Deezer',status:'loaded'});result=step(args.flow_id!);}
      setTimeout(()=>this.dispatchEvent(new MessageEvent('message',{data:JSON.stringify({message_id,result})})),120);}
    close(){this.readyState=3;}}
  Object.assign(FakeMusicAssistant,{OPEN:1});
  (window as unknown as {WebSocket:unknown}).WebSocket=FakeMusicAssistant;
}
if(spatial&&params.has('studio')){
  const editor=document.createElement('mp-spatial-editor') as MPSpatialEditor;
  editor.plan=project.spatial;editor.hass=hass;editor.areas=snapshot.areas;editor.floors=snapshot.floors;
  editor.devices=MPDiscoveryEngine.discover({...snapshot,states:hass.states},project).devices;
  editor.style.cssText='height:100dvh;background:radial-gradient(ellipse at 30% 30%,#17324a,#061523 70%)';
  document.body.replaceChildren(editor);
} else if (params.has('laundry')&&!spatial) {
  const shell=document.createElement('main');
  shell.style.cssText='min-height:100vh;padding:clamp(20px,5vw,64px);display:grid;align-content:center;justify-items:center;gap:22px;background:radial-gradient(ellipse at 15% 10%,#29483f88,transparent 48%),radial-gradient(ellipse at 88% 80%,#28526966,transparent 44%),#10191b;color:#f2f5f1;font-family:Inter,system-ui,sans-serif';
  const heading=document.createElement('header');heading.style.cssText='width:min(100%,1100px);display:flex;align-items:end;justify-content:space-between;gap:20px';
  const title=document.createElement('div');title.innerHTML='<div style="font-size:10px;letter-spacing:.24em;text-transform:uppercase;color:#a9c0b6">MP NEXUS · DÉMONSTRATION</div><h1 style="margin:9px 0 0;font:clamp(32px,5vw,52px)/1 Georgia,serif;font-weight:400">Buanderie</h1><p style="margin:10px 0 0;color:#b7c5c0;font-size:14px">Deux machines fictives · un cycle en cours · détection automatique</p>';
  heading.append(title);for(const card of cards) card.style.width='min(100%,1100px)';shell.append(heading,...cards);document.body.replaceChildren(shell);
} else {
  const demoBackground=scenario==='office'?officeBackground:scenario==='yacht'?yachtBackground:undefined;
  view.setConfig((demoBackground?{...selectedView,mp_appearance:{...selectedView.mp_appearance,backgroundUrl:demoBackground}}:selectedView) as Parameters<MPGlassView['setConfig']>[0] & Parameters<MPNexusView['setConfig']>[0]);
  view.cards=cards;
  view.hass=hass;
}
// Before the scenes, which hand the page its own copy of what answers.
const habitRequests = params.has('habits') ? installHabitsDemo(hass, () => { view.hass = { ...hass }; }) : [];
const sceneRequests = params.has('v2') ? installScenesDemo(hass, () => { view.hass = { ...hass }; for (const card of cards) card.hass = { ...hass }; }, params.has('scenes'), params.has('readonly')) : [];
Object.assign(window,{demo:{hass,cards,calls,history:historyCalls,sceneRequests,habitRequests}});
