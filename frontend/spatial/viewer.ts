import type { PlanSun } from './sunlight';
import { tally } from '../../shared/readings';
import { countText, missingText } from '../readings';
import { LitElement, css, html, nothing, type PropertyValues } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { live } from 'lit/directives/live.js';
import './room-thermostat';
import { ambientEquipmentIds, equipmentReadings, filterEquipmentIds, mergeEquipmentEntries, type EquipmentEntry } from './equipment';
import { climateAppearance, roomClimateAppearance, type ClimateAppearance } from './climate';
import type { Hass } from '../ha/client';
import { HARegistryReader } from '../ha/client';
import { discoverLaundryUnits, laundryIsRunning, laundryRemaining, type LaundryUnit } from '../../shared/laundry';
import type { HAState } from '../../shared/models';
import { available, brightnessPercent, MPCapabilityEngine } from '../../shared/capabilities';
import { MEDIA_SIZES, mediaRotation, slide, slideMedia, slideOpening, stands, turned } from '../../shared/arrange';
import type { MovableFixture } from './arrange';
import { catchWall, moveCorner } from '../../shared/reshape';
import { alignRooms, insideRoom, outline, roomSize, FURNITURE_SIZES, laundryPlacement, nearestSide, openingPlacement, roomOutline, gatherFloors, stackFloors, wallFrame, wallSegments, type OpeningKind, type SpatialLaundry, type Point, type SpatialFloor, type SpatialOpening, type SpatialPlan, type SpatialRoom } from '../../shared/spatial';
import { mpIcon, type MPIconName } from '../icons';
import { LanguageController, locale, tr, trText } from '../i18n';
import type { MessageKey } from '../locales';
import { climateActionMode, entityLabel, COVER_STATES, HVAC, hvacIcon, kindOf, KIND_ICONS, MEDIA_STATES, stateName, type Kind } from '../entities';
import '../detail';
import { defineElement } from '../registry';
import type { Arrival, CameraView, HousePerson, LaundryState, LevelProjection, MediaState, OpeningState, SceneLaundry, SceneLevel, SceneMedia, SceneOpening, SpatialScene } from './scene';
import { hasNearby, placeNearby, type NearbyKind, type PlacedDevice } from '../../shared/nearby';
import { chosenDevices, inAudience, PresenceFollower, presences, presenceSettings, type Presence, type PresenceConfig, type PresenceSettings, type ScreenPresence } from '../../shared/presence';
import { isSaunaRoom, isSaunaThermostat, saunaOf, SAUNA_COLOR } from '../../shared/sauna';
import { canCover, canMedia, coverClosed, coverPosition, coverStyle, coverTilt, groupCover, hasOpenings, hasPlayers, hasThermometer, mediaIsTv, mediaOn, mediaPlaying, mediaVolume, nowPlaying, DEFAULT_PALETTE, hologramAmbient, roomAmbient, roomFlow, roomEntityIds, roomContacts, roomOpen, roomPlayers, roomTemperature, temperatureColor, temperatureRange, type CoverAction, type CoverStyle, type PlanMode, type PlanPalette } from '../../shared/spatial-state';

interface EquipmentInfo { name:string;room:SpatialRoom;icon:MPIconName;entityIds:string[];laundry?:boolean;group?:PlanMode;items?:EquipmentEntry[];climate?:ClimateAppearance }
interface Device { id:string; kind:Kind; name:string; ready:boolean; switchable:boolean; on:boolean; detail:string; value?:string; numeric?:number; percent?:number; dimmable:boolean; mode?:string }
/** What a room holds besides its equipment list: doors and windows with their covers and sensors, televisions and speakers. */
const OPENING_NAMES:Record<OpeningKind,MessageKey>={door:'Porte',window:'Fenêtre',french_window:'Porte-fenêtre'};
const OPENING_ICONS:Record<OpeningKind,MPIconName>={door:'door',window:'window',french_window:'french'};
const COVER_ICONS:Record<CoverStyle,MPIconName>={outside:'shutter',inside:'shutter',curtain:'curtain'};
/** The ambiances of the plan, each offered once a room of the floors shown has something to show in it; the lights always. */
const MODES:{mode:PlanMode;label:MessageKey;icon:MPIconName;offered?:(room:SpatialRoom,states:Record<string,HAState>)=>boolean}[]=[
  {mode:'lights',label:'Lumières',icon:'bulb'},{mode:'climate',label:'Climat',icon:'thermo',offered:hasThermometer},
  {mode:'openings',label:'Ouvrants',icon:'window',offered:(room,states)=>hasOpenings(room,states)||!!room.openings?.length},{mode:'media',label:'Audio-vidéo',icon:'tv',offered:(room,states)=>hasPlayers(room,states)||!!room.media?.length},
];
const LAUNDRY_MODE:{mode:PlanMode;label:MessageKey;icon:MPIconName}={mode:'laundry',label:'Buanderie',icon:'washer'};
/** What the colour of a room says, in each ambiance that colours rooms otherwise than with its lights (shown through `trText`). */
const legends=(p:PlanPalette):Partial<Record<PlanMode,[string,string][]>>=>({
  climate:[[p.cold,'< 18 °C'],[p.cool,'18–21'],[p.mild,'21–24'],[p.hot,'≥ 24 °C']],
  openings:[[p.open,'Porte ou fenêtre ouverte'],[p.daylight,'Volets ouverts']],
  media:[[p.media,'En lecture'],[`${p.media}66`,'Allumé']],
  laundry:[[p.laundry,'Machine en cours'],[`${p.laundry}66`,'Machine arrêtée']],
});

const plain=(text:string)=>text.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
const ROOM_ICONS:[RegExp,MPIconName][]=[
  [/salon|sejour|living|lounge|salle a manger|dining|piece de vie/,'sofa'],[/cuisine|kitchen/,'kitchen'],[/chambre|bedroom|suite|parental/,'bed'],
  [/salle de bain|salle d.eau|\bsdb\b|bain|douche|bath|shower|\bwc\b|toilet/,'bath'],[/bureau|office|bibliotheque|library|study/,'desk'],
  [/entree|hall|couloir|degagement|corridor|palier|escalier|stair|landing/,'door'],[/garage|atelier|workshop/,'car'],
  [/jardin|terrasse|garden|terrace|balcon|balcony|piscine|pool|exterieur|outdoor|patio|veranda/,'leaf'],
];
const roomIcon=(name:string)=>ROOM_ICONS.find(([pattern])=>pattern.test(plain(name)))?.[1]??'rooms';
export { roomIcon };
/** Name and icon of each layer of the plan, for the pages that draw their own layer buttons. */
export const PLAN_LAYERS:Record<PlanMode,{label:MessageKey;icon:MPIconName}>=Object.fromEntries([...MODES,LAUNDRY_MODE].map(m=>[m.mode,{label:m.label,icon:m.icon}])) as Record<PlanMode,{label:MessageKey;icon:MPIconName}>;
/** Shutters of a floor, of the whole house or of a room: how the pair of commands names them. */
const COVER_SCOPES={
  floor:['Volets du niveau','Ouvrir tous les volets du niveau','Fermer tous les volets du niveau'],
  house:['Volets de la maison','Ouvrir tous les volets de la maison','Fermer tous les volets de la maison'],
  room:['Volets de la pièce','Ouvrir tous les volets de la pièce','Fermer tous les volets de la pièce'],
} as const satisfies Record<string,readonly [MessageKey,MessageKey,MessageKey]>;
/** Every marker looks the same once identities are masked. */
const MASKED_TONE='#a9c9df';
export const NEARBY_ICONS:Record<NearbyKind,MPIconName>={tel:'phone',montre:'watch',pc:'laptop',cle:'key',chat:'paw',sac:'bag',balise:'tag'};
const motion=():ScrollBehavior=>matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth';
/** Width of the fade at each end of the room list, where its arrows sit. */
const EDGE=40;
/** The view Recentrer brings back, per floor, kept in this browser. */
const VIEW_KEY='mp-glass.spatial.views';
/** The saved view of every floor at once, followed by the id of its house on a domain: never a floor id, which only has letters, digits, _ and -. */
const HOUSE='*';
/** Gap between a floor and its label beside it, in pixels. */
const LABEL_GAP=12;
/**
 * What the page keeps free around the house, and how the lift from floor to floor stands there: `named` with every floor written
 * beside it, `titled` with the floor shown written above the house, `bare` with its stops alone.
 * `at`: how far it stands from the left of the page, else against the house.
 */
export interface PlanStage {top:number;right:number;bottom:number;left:number;lift?:'named'|'titled'|'bare';at?:number}
/** A finger further than this from where it landed on the lift slides along it, in pixels. */
const LIFT_SLIDE=7;
/** Below this stage width, floor labels have no room beside the house unless it moves over for them. */
const NARROW=640;
type PlanView=CameraView&{top:boolean};
/** How long Recentrer is held down before it offers to save the view on screen. */
const HOLD=550;
/** A click that follows the window opening is the end of that press, not a request to recentre. */
const AFTER_HOLD=800;
const triple=(value:unknown):value is [number,number,number]=>Array.isArray(value)&&value.length===3&&value.every(n=>typeof n==='number'&&Number.isFinite(n));
/** Saved views come from storage, where anything can be written: keep only cameras that can be framed. */
function parseViews(raw:string|null):Record<string,PlanView>{
  const views:Record<string,PlanView>={};
  let stored:unknown;
  try{stored=raw?JSON.parse(raw):undefined;}catch{return views;}
  if(!stored||typeof stored!=='object')return views;
  for(const [id,value] of Object.entries(stored as Record<string,unknown>)){
    const view=value as Partial<PlanView>|null;
    if(!view||typeof view!=='object'||!triple(view.target)||!triple(view.offset)||Math.hypot(...view.offset)<.01)continue;
    if(typeof view.fov!=='number'||!(view.fov>0&&view.fov<180))continue;
    views[id]={target:view.target,offset:view.offset,fov:view.fov,top:view.top===true};
  }
  return views;
}
const readViews=()=>{try{return parseViews(localStorage.getItem(VIEW_KEY));}catch{return {};}};
const writeViews=(views:Record<string,PlanView>)=>{
  try{if(Object.keys(views).length)localStorage.setItem(VIEW_KEY,JSON.stringify(views));else localStorage.removeItem(VIEW_KEY);}
  catch{/* Storage blocked: the view holds for this page only. */}
};
const numeric=(value:unknown)=>typeof value==='number'&&Number.isFinite(value)?value:typeof value==='string'&&value.trim()!==''&&Number.isFinite(Number(value))?Number(value):undefined;
/** "Salon · Suspension" shown as "Suspension" inside the Salon. */
function shorten(name:string,room:string){
  const rest=name.slice(room.length);
  if(!room||!/^[\s·:|/–—-]/.test(rest)||name.slice(0,room.length).localeCompare(room,undefined,{sensitivity:'base'})!==0)return name;
  return rest.replace(/^[\s·:|/–—-]+/,'')||name;
}

/** How many times the plan was handled on this screen before its hint stops showing. */
export const PLAN_HINT_USES=3;
const PLAN_HINT_KEY='mp-glass.plan-hint';
export function planHintUses(){try{const n=Number(localStorage.getItem(PLAN_HINT_KEY)??0);return Number.isFinite(n)&&n>0?n:0;}catch{return 0;}}
function countPlanHintUse(){try{localStorage.setItem(PLAN_HINT_KEY,String(planHintUses()+1));}catch{/* The hint simply shows again. */}}
/** What of a room is arranged by hand; each piece is known as `list:id`. */
export type ArrangedList='furniture'|'openings'|'media'|'laundry';
export const splitRef=(ref:string)=>{const cut=ref.indexOf(':');return [ref.slice(0,cut) as ArrangedList,ref.slice(cut+1)] as const;};
export class MPSpatialViewer extends LitElement {
  static properties = { people:{attribute:false,hasChanged:(a:unknown,b:unknown)=>JSON.stringify(a)!==JSON.stringify(b)}, asleep:{type:Boolean}, carrying:{type:Boolean,reflect:true}, floorNotes:{attribute:false,hasChanged:(a:unknown,b:unknown)=>JSON.stringify(a)!==JSON.stringify(b)}, gathered:{type:Boolean}, birth:{attribute:false}, arrival:{attribute:false}, dream:{attribute:false}, air:{attribute:false,hasChanged:(a:unknown,b:unknown)=>JSON.stringify(a)!==JSON.stringify(b)}, art:{attribute:false}, artwork:{attribute:false}, sunHour:{attribute:false}, plan:{attribute:false}, scope:{attribute:false}, hass:{attribute:false}, areaHref:{attribute:false}, preview:{type:Boolean,reflect:true}, bare:{type:Boolean,reflect:true}, layer:{attribute:false}, focusRoom:{attribute:false}, expandable:{type:Boolean}, quiet:{type:Boolean,reflect:true}, spin:{type:Number}, palette:{attribute:false}, hologram:{type:Boolean,reflect:true}, stage:{attribute:false}, sun:{attribute:false}, calm:{type:Boolean}, lampDrafts:{state:true}, hiddenLayers:{attribute:false}, hiddenEntities:{attribute:false}, presence:{attribute:false}, screenPresence:{attribute:false}, floor:{state:true}, selected:{state:true}, error:{state:true}, walls:{state:true}, hand:{state:true}, nearby:{state:true}, topView:{state:true}, engaged:{state:true}, busy:{state:true}, mode:{state:true}, views:{state:true}, asking:{state:true}, pointed:{state:true}, opening:{state:true}, detail:{state:true}, equipment:{state:true}, equipmentFilter:{state:true}, placing:{attribute:false}, arranging:{attribute:false}, workshop:{type:Boolean,reflect:true}, locked:{type:Boolean}, measuring:{type:Boolean,reflect:true}, taped:{state:true} };
  static styles = css`
    :host{display:block;position:relative;container-type:inline-size;min-width:0;color:#eff7ff;font:13px/1.5 var(--mp-body-font,Inter,system-ui,sans-serif);--accent:var(--mp-accent,#69b7ff);--warm:#ffd35a;--line:var(--mp-control-border,rgba(213,234,255,.12))}
    *{box-sizing:border-box}button{font:inherit;color:inherit;cursor:pointer}button:disabled{opacity:.45;cursor:default}
    button:focus-visible,a:focus-visible,input:focus-visible{outline:2px solid var(--mp-accent,#69b7ff);outline-offset:2px}
    .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
    .layout{display:grid;gap:12px;align-items:start}.stage-col,.side{display:grid;gap:12px;min-width:0;align-content:start}
    .stage{position:relative;height:var(--mp-stage-height,clamp(300px,min(62cqw,72vh),620px));overflow:hidden;border-radius:var(--mp-radius,22px);background:radial-gradient(ellipse 65% 55% at 50% 60%,color-mix(in srgb,var(--accent) 14%,transparent),transparent 72%),linear-gradient(180deg,rgba(3,16,29,.58),rgba(3,16,29,.82));border:1px solid var(--mp-control-border,rgba(213,234,255,.12));box-shadow:inset 0 1px rgba(255,255,255,.07),0 24px 60px rgba(0,8,18,.18)}
    /* Every floor at once needs more height on a phone. */
    :host([stacked]) .stage{height:var(--mp-stage-height,max(clamp(360px,min(62cqw,72vh),620px),min(calc(var(--floors,3) * 60px + 150px),80vh)))}
    /* The hologram's glass: as large as the plan, it fades out before the edge of the stage, so no border ever shows. */
    .mist{position:absolute;top:0;left:50%;height:100%;aspect-ratio:1.5;max-width:100%;transform:translateX(-50%);pointer-events:none;background:color-mix(in srgb,color-mix(in srgb,var(--mp-tint,#12344f) 45%,#030c16) clamp(25%,calc(var(--mp-opacity,.62) * 85%),80%),transparent);backdrop-filter:blur(var(--mp-blur,22px));-webkit-backdrop-filter:blur(var(--mp-blur,22px));--fade:radial-gradient(closest-side,#000 40%,rgba(0,0,0,.92) 52%,rgba(0,0,0,.7) 66%,rgba(0,0,0,.4) 79%,rgba(0,0,0,.13) 91%,transparent);-webkit-mask-image:var(--fade);mask-image:var(--fade)}
    .sun{position:absolute;left:0;top:0;width:64px;height:64px;margin:-32px 0 0 -32px;padding:0;border:0;border-radius:50%;background:none;color:#fff3d6;pointer-events:none;--glow:255,214,140}
    .sun i{position:absolute;inset:20px;border-radius:50%;background:radial-gradient(circle at 40% 36%,#fffbe8,#ffd36b 60%,#ffab3d);opacity:var(--clear,1);box-shadow:0 0 0 1px rgba(255,240,200,.6),0 0 22px 5px rgba(var(--glow),.6)}
    .sun::before{content:"";position:absolute;inset:-68px;border-radius:50%;pointer-events:none;opacity:var(--shine,1);background:radial-gradient(closest-side,rgba(var(--glow),.75) 12%,rgba(var(--glow),.42) 24%,rgba(var(--glow),.17) 46%,rgba(var(--glow),.05) 70%,transparent)}
    .sun.low{--glow:255,158,84}.sun.moon{--glow:140,168,226}.sun.moon::before{opacity:.45}
    .sun.moon i{background:radial-gradient(circle at 36% 34%,#fff,#c9d8f0 60%,#8ea6cf);box-shadow:0 0 0 1px rgba(220,232,255,.5),0 0 20px 3px rgba(150,180,240,.4)}
    button.sun{pointer-events:auto;cursor:grab;touch-action:none}button.sun:active{cursor:grabbing}button.sun:focus-visible{outline:2px solid var(--mp-accent,#69b7ff);outline-offset:-8px}
    button.sun::after{content:"";position:absolute;inset:11px;border-radius:50%;border:1px solid rgba(255,232,180,.75);opacity:.5;transition:inset .3s,opacity .3s}button.sun:is(:hover,:active)::after{inset:5px;opacity:1}
    .sun span{position:absolute;left:50%;top:56px;transform:translateX(-50%);white-space:nowrap;font-size:14px;text-shadow:0 1px 8px rgba(0,8,18,.95),0 0 2px rgba(0,8,18,.85);opacity:0;transition:opacity .3s;pointer-events:none}.sun[data-up] span{top:-14px}.sun:is(:hover,:focus-visible,[data-hint]) span{opacity:1}.sun[hidden]{display:none}
    /* Alone on the page: bare names on the house, and no tool but the floors. */
    :host([bare][stage]) :is(.rail,.floor-tag,.hint){display:none}
    :host([bare][stage]) .stage{overflow:visible}
    /* The glass is as large as the house and blurs with the size of the screen: the photo behind the lines is never sharp, whatever the blur chosen for the other panes. */
    :host([bare][stage]) .mist{top:calc(var(--stage-top,0px) - 12vh);height:calc(100% - var(--stage-top,0px) - var(--stage-bottom,0px) + 24vh);aspect-ratio:auto;width:min(185vh,140vw);max-width:none;--mist-blur:max(var(--mp-blur,22px),14px,1.25vw);backdrop-filter:blur(var(--mist-blur));-webkit-backdrop-filter:blur(var(--mist-blur));--fade:radial-gradient(closest-side,#000 52%,rgba(0,0,0,.93) 62%,rgba(0,0,0,.72) 73%,rgba(0,0,0,.4) 84%,rgba(0,0,0,.13) 93%,transparent);background:color-mix(in srgb,color-mix(in srgb,var(--mp-tint,#12344f) 34%,#030c16) clamp(38%,calc(var(--mp-opacity,.62) * 108%),86%),transparent)}
    /* The lift from floor to floor: a thread of light, a stop for each, and a bead that follows the finger. */
    .lift{position:absolute;z-index:3;top:var(--stage-top,0px);bottom:var(--stage-bottom,0px);left:max(4px,var(--lift-at,calc(var(--stage-left,0px) - 38px)));width:44px;display:grid;align-items:center;pointer-events:none;color:#fff;text-shadow:0 1px 8px rgba(0,8,18,.95),0 0 2px rgba(0,8,18,.85)}
    /* On a phone held sideways, under the sentence of the house and beside the ring of the buttons. */
    @media (max-height:619px){.lift[data-way=bare]{top:126px;bottom:12px}}
    .lift .way{position:relative;height:min(100%,calc(var(--stops,3) * 60px));display:grid;grid-auto-rows:minmax(0,1fr);pointer-events:auto;touch-action:none;cursor:pointer;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}
    .lift .way::before{content:"";position:absolute;left:21px;width:1.5px;top:calc(50% / var(--stops,3) - 26px);bottom:calc(50% / var(--stops,3) - 26px);background:linear-gradient(transparent,rgba(191,227,255,.62) 26px,rgba(191,227,255,.62) calc(100% - 26px),transparent);pointer-events:none}
    .lift .stop{position:relative;width:44px;min-height:0;padding:0;border:0;background:none;color:inherit;text-shadow:inherit;cursor:pointer;touch-action:none}
    .lift .stop::before{content:"";position:absolute;left:18px;top:calc(50% - 4px);width:8px;height:8px;border-radius:50%;background:#9fd6ff;box-shadow:0 0 7px rgba(105,183,255,.7);transition:transform .2s}.lift .stop:hover::before{transform:scale(1.35)}
    .lift .stop:focus-visible{outline:none}.lift .stop:focus-visible::before{outline:2px solid #fff;outline-offset:5px}
    .lift .bead{position:absolute;left:15px;top:calc(var(--at) * 100% - 7px);width:14px;height:14px;border-radius:50%;background:#fff;box-shadow:0 0 9px 3px var(--accent,#69b7ff),0 0 26px 9px color-mix(in srgb,var(--accent,#69b7ff) 50%,transparent);pointer-events:none;transition:top .45s cubic-bezier(.3,.8,.3,1)}.lift[data-held] .bead{transition-duration:.08s}
    .lift .tell{position:absolute;left:44px;top:50%;transform:translateY(-50%);width:max-content;max-width:min(168px,60vw);text-align:left;color:#c8dae9;opacity:0;pointer-events:none;transition:opacity .2s,color .2s}
    .lift .tell b,.deck b{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:15.5px;font-weight:550;line-height:1.3}.lift .stop[aria-pressed=true] .tell{color:#fff}.lift .stop[aria-pressed=true] .tell b{font-size:18px;font-weight:650}
    .lift small,.deck small{display:flex;flex-wrap:wrap;column-gap:7px;font-size:13px;line-height:1.35;color:#c8dae9}.lift small .mp-icon,.deck small .mp-icon,.lift small svg,.deck small svg{display:none}.lift small i,.deck small i{display:inline-block;width:7px;height:7px;margin-right:5px;border-radius:50%;background:#ffd45c;box-shadow:0 0 7px #ffd45c}
    .lift small .note,.deck small .note{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%;color:#ffd98a}
    .lift[data-way=named] .tell{opacity:1;pointer-events:auto}
    .lift:not([data-way=named]) .stop:is(:hover,:focus-visible) .tell,.lift[data-held] .tell{opacity:1}
    @media (hover:none){.lift:not([data-way=named],[data-held]) .stop:hover:not(:focus-visible) .tell{opacity:0}}
    /* Under the finger, the names stand on a veil that melts into the house. */
    .lift:not([data-way=named])::before{content:"";position:absolute;left:-30px;width:270px;top:50%;height:min(120%,calc(var(--stops,3) * 60px + 110px));transform:translateY(-50%);background:radial-gradient(farthest-side at 0 50%,rgba(3,13,24,.93),rgba(3,13,24,.74) 55%,transparent);opacity:0;transition:opacity .2s}.lift[data-held]:not([data-way=named])::before{opacity:1}
    .deck{position:absolute;z-index:2;left:20px;top:calc(var(--stage-top,0px) - 56px);max-width:min(300px,64vw);pointer-events:none;color:#fff;text-shadow:0 1px 8px rgba(0,8,18,.95),0 0 2px rgba(0,8,18,.85)}.deck b{font-size:19px}
    :host([riding]) .labels{opacity:0!important;transition-duration:.15s}
    :host([bare][stage][titled]) .legend{top:auto;bottom:calc(var(--stage-bottom,0px) - 8px)}
    :host([bare][stage]) .legend{top:calc(var(--stage-top,0px) - 30px);bottom:auto;left:50%;right:auto;transform:translateX(-50%);width:max-content;max-width:92vw;text-align:center;font-size:13px;text-shadow:0 1px 8px rgba(0,8,18,.9)}
    :host([bare][stage]) .labels :is(.room-marker,button:not(.beacon,[aria-pressed=true],[data-floor])){background:none;border-color:transparent;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;text-shadow:0 1px 8px rgba(0,8,18,.95),0 0 2px rgba(0,8,18,.8)}
    :host([bare][stage]) .labels button{font-size:14px}
    :host([bare][stage]) .labels .reading.temp{font-size:17px;font-weight:600;color:#fff;text-shadow:0 0 10px var(--tone),0 1px 6px rgba(0,8,18,.95),0 0 2px rgba(0,8,18,.9)}:host([bare][stage]) .labels button[aria-pressed=true] .reading.temp{background:none}
    /* A person is a face and a name over their ring of light, without a box. */
    :host([bare][stage]) .labels button.beacon{background:none;border-color:transparent;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;font-weight:600;text-shadow:0 1px 8px rgba(0,8,18,.95),0 0 2px rgba(0,8,18,.85)}:host([bare][stage]) .labels button.beacon .face{background:color-mix(in srgb,var(--tone) 30%,#06182a);box-shadow:0 0 16px color-mix(in srgb,var(--tone) 55%,transparent)}
    :host([bare][stage]) .labels .room-marker{transition:opacity .35s}:host([bare][stage][inside]) .labels .room-marker{opacity:0;pointer-events:none}:host([bare][stage][inside]) .labels .room-marker:has(>button[aria-pressed=false]:focus-visible){opacity:1}:host([bare][stage][inside]) .labels .room-marker:has(>button[aria-pressed=true]){opacity:0}
    :host([bare][stage]) :is(.labels,.lift,.deck,.legend){transition:opacity .9s}:host([dreaming]) :is(.labels,.lift,.deck,.legend){opacity:0;pointer-events:none}
    :host([furnishing]) .labels,:host([arranging]:not([workshop])) .labels,:host([arranging]) .modes{display:none}
    :host([arriving]) :is(.labels,.lift,.deck,.legend,.sun),:host([data-aside]) :is(.labels,.lift,.deck,.legend,.sun){opacity:0;pointer-events:none}:host([data-aside=shown]) .labels{opacity:1}:host([data-aside]) .sun{transition:opacity .3s}
    :host([bare][stage][inside]) .sun span,:host([dreaming]) .sun span{display:none}
    :host([bare][stage][inside]) :is(.lift,.deck,.legend){display:none}
    .canvas{position:absolute;inset:0}.canvas canvas{display:block;width:100%;height:100%;touch-action:pan-y;outline-offset:-4px}
    .glass{background:rgba(5,20,34,.58);border:1px solid var(--line);backdrop-filter:blur(16px) saturate(140%);box-shadow:0 10px 28px rgba(0,8,18,.28)}
    .floor-tag{position:absolute;top:12px;left:12px;z-index:2;display:inline-flex;align-items:center;gap:7px;max-width:calc(100% - 84px);min-height:32px;padding:0 12px;border-radius:999px;font-size:13px;letter-spacing:.12em;text-transform:uppercase;color:#cfe0ef;pointer-events:none;white-space:nowrap;overflow:hidden}
    .floors{position:absolute;top:12px;left:12px;z-index:2;display:flex;gap:2px;max-width:calc(100% - 84px);padding:3px;border-radius:calc(var(--mp-radius,22px) * 14 / 22);overflow-x:auto;scrollbar-width:none}.floors::-webkit-scrollbar{display:none}
    .floors button{flex:0 0 auto;display:inline-flex;align-items:center;gap:6px;min-height:32px;padding:0 12px;border:0;border-radius:calc(var(--mp-radius,22px) * 11 / 22);background:transparent;font-size:13px;white-space:nowrap;color:#cfe0ef}
    .floors button[aria-pressed=true]{color:#fff;background:linear-gradient(145deg,color-mix(in srgb,var(--accent) 75%,transparent),rgba(38,94,149,.7));box-shadow:inset 0 1px rgba(255,255,255,.2)}
    .rail{position:absolute;top:12px;right:12px;z-index:2;display:flex;flex-direction:column;align-items:center;gap:2px;padding:4px;border-radius:calc(var(--mp-radius,22px) * 16 / 22)}
    .rail button{position:relative;display:grid;place-items:center;width:36px;height:36px;padding:0;border:1px solid transparent;border-radius:calc(var(--mp-radius,22px) * 12 / 22);background:transparent;color:#d6e6f5;touch-action:manipulation;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;transition:background .15s,color .15s}
    .rail button:hover{background:rgba(255,255,255,.09);color:#fff}
    /* A saved view of its own: the dot says Recentrer brings that one back. */
    .rail button.saved::after{content:'';position:absolute;top:4px;right:4px;width:6px;height:6px;border-radius:50%;background:var(--accent);box-shadow:0 0 6px var(--accent)}
    .rail button[aria-pressed=true]{color:#fff;background:color-mix(in srgb,var(--accent) 30%,transparent);border-color:color-mix(in srgb,var(--accent) 55%,transparent)}
    .rail .sep{width:18px;height:1px;margin:3px 0;background:var(--line)}
    /* On the shortest stage (300 px: a narrow or a low window), every tool stays within the plan. */
    .rail{max-height:calc(100% - 24px);box-sizing:border-box;overflow-y:auto;scrollbar-width:thin}.rail>*{flex-shrink:0}
    @media not all and (pointer:coarse){
      @container (max-width:510px){:host(:not([bare],[stacked])) .rail{gap:1px}:host(:not([bare],[stacked])) .rail button{width:30px;height:30px}}
      @media (max-height:440px){:host(:not([bare],[stacked])) .rail{gap:1px}:host(:not([bare],[stacked])) .rail button{width:30px;height:30px}}
    }
    .hint{position:absolute;left:50%;bottom:12px;z-index:1;max-width:calc(100% - 24px);margin:0;padding:6px 13px;transform:translateX(-50%);border-radius:999px;font-size:13px;color:#cbdced;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:none}
    .hint[hidden]{display:none}.hint .touch{display:none}
    .labels{position:absolute;inset:0;z-index:1;pointer-events:none}
    /* A room's name on the plan: a one-line capsule, its readings on a second line when it has some. Its own width, even near the edge of the plan. */
    .labels button{position:absolute;transform:translate(-50%,-50%);pointer-events:auto;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;width:max-content;max-width:160px;min-height:26px;padding:3px 12px;border-radius:999px;border:1px solid var(--mp-control-border,rgba(213,234,255,.12));background:rgba(6,22,38,.62);box-shadow:inset 0 1px rgba(255,255,255,.08),0 6px 18px rgba(0,8,18,.36);backdrop-filter:blur(12px) saturate(140%);font-size:13px;font-weight:600;line-height:1.3;letter-spacing:.01em;color:#f2f8ff;text-shadow:0 1px 2px rgba(0,8,18,.45);transition:background .2s,border-color .2s,box-shadow .2s}
    .labels .room-marker{position:absolute;transform:translate(-50%,-50%);width:max-content;max-width:190px;display:flex;align-items:center;gap:2px;padding:2px;border-radius:calc(var(--mp-radius,22px) * 16 / 22);border:1px solid #cee6ff26;background:#06162680;backdrop-filter:blur(12px)}
    .labels .room-marker>button{position:relative;transform:none;border:0;background:transparent;box-shadow:none;backdrop-filter:none}
    .labels .room-marker .ambient-peek{display:grid;place-items:center;box-sizing:border-box;line-height:0;flex:none;width:32px;height:32px;min-height:32px;padding:0;border-radius:50%;color:var(--equipment-tone,#a9bfce);transition:background .15s,color .15s}
    .labels .room-marker .ambient-peek[data-active=true]{color:#f1ca83}
    .labels .room-marker .ambient-peek:hover,.labels .room-marker .ambient-peek:focus-visible{background:#b8d8ef20}
    .equipment-hvac-icon{display:inline-flex;align-items:center;flex:none;color:var(--equipment-tone,#a9bfce);transition:color .15s}
    /* A tracked phone, watch or tag: the face of its owner or its icon, then its name, at the top of its beacon. */
    .labels button.beacon{z-index:2;flex-direction:row;gap:6px;max-width:calc(150px * var(--size,1));min-height:calc(36px * var(--size,1));padding:3px 10px 3px 3px;opacity:var(--strength,1);border-color:color-mix(in srgb,var(--tone) 60%,transparent);background:rgba(5,34,42,.78);box-shadow:0 0 18px color-mix(in srgb,var(--tone) 30%,transparent),0 6px 18px rgba(0,8,18,.4);color:#eafffa;font-size:calc(11.5px * var(--size,1));animation:beacon-in .45s ease-out}
    .labels button.beacon:hover,.labels button.beacon:focus-visible{border-color:var(--tone);background:rgba(9,58,66,.9)}
    .beacon .face{position:relative;display:grid;place-items:center;flex:none;width:calc(28px * var(--size,1));height:calc(28px * var(--size,1));border-radius:50%;background:color-mix(in srgb,var(--tone) 22%,transparent);color:var(--tone)}
    .beacon .face::after{content:'';position:absolute;inset:-1px;border:2px solid var(--tone);border-radius:50%}
    .beacon .face img{width:100%;height:100%;border-radius:50%;object-fit:cover}
    .beacon[data-stale] .face::after{border-style:dashed}.labels button.beacon.bare{padding:3px}.beacon .far{color:#a9cfd0;font-variant-numeric:tabular-nums}
    .beacon .kind{position:absolute;left:calc(28px * var(--size,1) - 7px);bottom:1px;display:grid;place-items:center;width:15px;height:15px;border-radius:50%;background:#0b3c44;color:var(--tone)}
    .beacon .who{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    :host([stacked]) .labels button.beacon{padding:3px}:host([stacked]) :is(.beacon .who,.beacon .far){display:none}
    @container (max-width:430px){.labels button.beacon{padding:3px}.beacon .who,.beacon .far{display:none}}
    @keyframes beacon-in{from{opacity:0}}
    @media (prefers-reduced-motion:reduce){.labels button.beacon{animation:none}}
    .labels button.rich{padding:4px 12px 5px;border-radius:calc(var(--mp-radius,22px) * 14 / 22)}
    .labels .name{display:flex;align-items:center;gap:6px;min-width:0;max-width:100%}.labels .name span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .readings{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:1px 8px;font-size:13px;font-weight:600;color:#cce3f2;font-variant-numeric:tabular-nums}
    .reading{display:inline-flex;align-items:center;gap:4px;white-space:nowrap}.reading.temp{color:var(--tone)}
    .reading.hvac{padding:1px 6px;border-radius:99px;font-size:13px;letter-spacing:.02em}
    .reading.hvac.heat{color:#ffb27d;background:rgba(255,146,92,.16);border:1px solid rgba(255,174,112,.38)}
    .reading.hvac.cool{color:#9df1ff;background:rgba(56,208,240,.26);border:1px solid rgba(125,232,255,.55)}
    .reading.hvac.fan_only{color:#8ce5d2;background:rgba(113,215,192,.15);border:1px solid rgba(113,215,192,.36)}
    .reading.hvac.dry{color:#d0baff;background:rgba(195,166,255,.15);border:1px solid rgba(195,166,255,.36)}
    .reading.hvac.heat_cool,.reading.hvac.auto{color:#ffd28e;background:rgba(255,197,116,.15);border:1px solid rgba(255,197,116,.36)}
    /* On the selected label's blue, every temperature colour keeps a dark ground. */
    .labels button[aria-pressed=true] .reading.temp{margin:0 -2px;padding:0 6px;border-radius:99px;background:rgba(3,16,29,.5)}
    .shutter{display:inline-block;position:relative;width:12px;height:13px;border:1px solid currentColor;border-radius:2px;background:transparent;overflow:hidden;flex:none}
    .shutter::before{content:'';position:absolute;inset:0 0 auto;height:var(--closed,100%);background:repeating-linear-gradient(0deg,currentColor 0 1px,transparent 1px 3px);transition:height .3s}
    .shutter.unknown{opacity:.45}.shutter.unknown::before{background:none}.shutter.unknown::after{content:'?';position:absolute;inset:0;text-align:center;font:9px/11px system-ui}
    /* The plan opens the same viewport-sized glass panel as Alerts and Search, outside the clipped canvas. */
    .equipment-popup{position:fixed;inset:9dvh 0 auto;width:min(560px,calc(100vw - 32px));max-width:none;max-height:min(82dvh,720px);margin:0 auto;padding:0;overflow:hidden;border:1px solid var(--nx-edge,rgba(191,225,255,.18));border-radius:calc(var(--mp-radius,22px) * 24 / 22);background:var(--nx-glass,#102f49);box-shadow:0 20px 50px rgba(0,8,18,var(--mp-shadow,.35)),inset 0 1px rgba(255,255,255,.12);backdrop-filter:blur(var(--mp-blur,22px)) saturate(145%);-webkit-backdrop-filter:blur(var(--mp-blur,22px)) saturate(145%);color:#f7fbff;font:14px/1.4 var(--mp-body-font,Inter,system-ui,sans-serif);cursor:auto}
    .equipment-popup.thermal-popup{--thermal-field-opacity:.43;text-shadow:0 1px 5px #071222a0}
    @media(prefers-contrast:more){.equipment-popup.thermal-popup{--thermal-field-opacity:.70}}
    .thermal-popup .equipment-body{padding-bottom:12px}.thermal-popup header{padding-bottom:5px}
    .equipment-popup.thermal-popup header .close{background:transparent;border-color:transparent}.equipment-popup.thermal-popup header .close:hover{background:rgba(197,220,243,.12)}.thermal-popup header .close:focus-visible{outline:2px solid var(--mp-accent,#9bcfff);outline-offset:-2px}
    .equipment-popup[open]{display:flex;flex-direction:column}.equipment-popup::backdrop{background:rgba(2,8,16,.45)}
    .equipment-popup header{display:flex;align-items:center;gap:10px;flex:none;padding:16px 20px 12px}.equipment-popup header>div{flex:1;min-width:0}.equipment-popup h3{font:400 24px/1.15 var(--mp-display-font,Georgia,serif);margin:2px 0 0;overflow-wrap:anywhere}.equipment-popup h3[tabindex]:focus{outline:none}.equipment-popup small{color:var(--mp-text-secondary,#aebfd0);font-size:13px;line-height:1.4}.equipment-popup header small{display:block;font-size:13px;letter-spacing:.22em;text-transform:uppercase}
    .equipment-popup .equipment-heading-icon,.equipment-popup .equipment-item-icon{display:grid;place-items:center;flex:none;width:38px;height:38px;border-radius:calc(var(--mp-radius,22px) * 14 / 22);background:rgba(197,220,243,.1);border:1px solid var(--mp-control-border,rgba(213,234,255,.12));color:var(--mp-accent,#69b7ff)}
    .equipment-popup .equipment-hvac-icon{color:var(--equipment-tone,#a9bfce)}
    .equipment-popup .equipment-body{flex:1 1 auto;min-height:0;padding:0 20px 18px;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:rgba(213,234,255,.2) transparent}
    .equipment-popup button{font:inherit;cursor:pointer;color:inherit}.equipment-popup header .close{display:grid;place-items:center;flex:none;width:38px;height:38px;min-height:38px;padding:0;border-radius:calc(var(--mp-radius,22px) * 14 / 22);border:1px solid var(--mp-control-border,rgba(213,234,255,.14));background:rgba(197,220,243,.1);color:#dbe8f5}.equipment-popup header .close:hover{background:rgba(197,220,243,.16)}
    .equipment-popup .ambient-summary{margin:0 0 12px;color:var(--mp-text-secondary,#aebfd0);font-size:13px}.equipment-popup .ambient-list{border:1px solid var(--mp-control-border,rgba(213,234,255,.12));border-radius:calc(var(--mp-radius,22px) * 18 / 22);background:var(--mp-control-background,rgba(8,28,48,.42));padding:0 12px}
    .equipment-popup .ambient-item{display:flex;align-items:center;gap:10px;width:100%;min-height:60px;padding:10px 0;border:0;border-bottom:1px solid var(--mp-control-border,rgba(213,234,255,.12));background:transparent;text-align:left}.equipment-popup .ambient-item:last-of-type{border-bottom:0}.equipment-popup .ambient-item:hover,.equipment-popup .ambient-item:focus-visible{background:var(--mp-control-hover,rgba(255,255,255,.05))}.equipment-popup .equipment-copy{flex:1;min-width:0;display:grid;gap:4px}.equipment-popup .ambient-item strong{font-size:13px;font-weight:600;overflow-wrap:anywhere}
    /* A lamp in the list: what it is, its switch, then its brightness on the whole width. */
    .equipment-popup .lamp{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;border-bottom:1px solid var(--mp-control-border,rgba(213,234,255,.12))}.equipment-popup .lamp:last-of-type{border-bottom:0}.equipment-popup .lamp .ambient-item{border:0}
    .equipment-popup .lamp .dim,.equipment-popup .lamp-room{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:12px;color:#ffe08a;font-size:13px}.equipment-popup .lamp .dim{grid-column:1/-1;margin:0 0 6px 11px}.equipment-popup .lamp-room{margin:0 0 14px;padding:0 12px}
    .equipment-popup :is(.lamp,.lamp-room) input{width:100%;min-width:0;height:40px;margin:0;accent-color:#ffc95c;cursor:pointer;touch-action:pan-y}.equipment-popup :is(.lamp,.lamp-room) output{min-width:46px;text-align:right;color:#dfe9f3;font-variant-numeric:tabular-nums}
    .equipment-popup .lamp-room b{color:#f7fbff;font-weight:600}
    .equipment-popup .equipment-search{width:100%;box-sizing:border-box;min-height:44px;margin:0 0 12px;padding:0 14px;border:1px solid var(--mp-control-border,rgba(213,234,255,.12));border-radius:calc(var(--mp-radius,22px) * 14 / 22);background:var(--mp-control-background,rgba(8,28,48,.42));color:inherit;font:inherit}.equipment-popup .equipment-search::placeholder{color:var(--mp-text-secondary,#aebfd0)}
    .equipment-popup .equipment-back{display:flex;align-items:center;gap:8px;min-height:42px;margin:0 0 10px;padding:0;border:0;background:transparent;color:var(--mp-accent,#69b7ff);font-size:13px}
    .equipment-popup .equipment-summary{margin:12px 0 18px;font-size:13px}.equipment-popup .equipment-summary>div{display:flex;justify-content:space-between;gap:16px;padding:8px 0;border-bottom:1px solid var(--mp-control-border,rgba(213,234,255,.12))}.equipment-popup dt{color:var(--mp-text-secondary,#aebfd0)}.equipment-popup dd{margin:0;text-align:right;overflow-wrap:anywhere;font-weight:600}
    .equipment-popup .equipment-details{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:44px;border:1px solid var(--mp-control-border,rgba(213,234,255,.12));border-radius:calc(var(--mp-radius,22px) * 14 / 22);background:var(--mp-control-background,rgba(8,28,48,.42));font-weight:600}
    @media(min-width:700px) and (min-height:520px){.equipment-popup.thermal-popup{width:min(540px,calc(100vw - 32px));max-height:89dvh}}
    @media(max-width:699px),(max-height:519px) and (max-width:999px){.equipment-popup{inset:auto 0 0;width:100%;max-height:88dvh;border-radius:28px 28px 0 0;padding-bottom:max(10px,env(safe-area-inset-bottom))}.equipment-popup header{padding:16px 16px 12px}.equipment-popup .equipment-body{padding:0 16px 18px}}

    .modes{position:absolute;left:12px;bottom:12px;z-index:2;display:flex;gap:3px;padding:3px;border-radius:calc(var(--mp-radius,22px) * 13 / 22)}
    .modes button{display:flex;align-items:center;gap:6px;border:0;border-radius:calc(var(--mp-radius,22px) * 10 / 22);background:transparent;padding:7px 10px;min-height:34px;color:#bed4e4;font-size:13px}
    .modes button[aria-pressed=true]{background:#74b9eb30;color:#fff}
    /* Three ambiances or more on a phone: the one shown keeps its name, the others their icon. */
    @container (max-width:479px){.modes.many button:not([aria-pressed=true]){padding:7px 9px}.modes.many button:not([aria-pressed=true]) .label{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}}
    .legend{position:absolute;bottom:62px;left:12px;right:62px;color:#cde0eb;font-size:13px;pointer-events:none}
    .legend b{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:3px}.legend b.ring{box-sizing:border-box;border:2px solid}.legend span{margin-right:8px;white-space:nowrap}
    .cover-controls{grid-column:1/-1;display:flex;gap:6px;align-items:center;padding:4px 8px 8px}.cover-controls button{border:1px solid var(--line);border-radius:calc(var(--mp-radius,22px) * 9 / 22);background:#14354d;min-width:38px;min-height:36px}
    .cover-controls label{flex:1;min-width:0;display:flex;align-items:center;gap:8px}.cover-controls output{font-size:13px;white-space:nowrap}
    .labels i{width:7px;height:7px;flex:0 0 auto;border-radius:50%;background:var(--warm);box-shadow:0 0 10px #ffc53d}
    /* A door or a window open, and what plays in the room. */
    .reading.ajar{color:#8ff0c8}.reading.media,.reading.player{max-width:124px;color:#dccfff}.reading.player{color:#b9c8d8}.reading.media span,.reading.player span{overflow:hidden;text-overflow:ellipsis}
    /* Studio: the next tap on the plan places a door, a window, a television or a speaker. */
    .picking{position:absolute;left:50%;bottom:12px;z-index:3;display:flex;align-items:center;gap:10px;max-width:calc(100% - 24px);padding:5px 5px 5px 14px;transform:translateX(-50%);border-radius:999px;font-size:13px;color:#eef7ff;border-color:color-mix(in srgb,var(--accent) 60%,transparent);box-shadow:0 0 0 3px color-mix(in srgb,var(--accent) 18%,transparent),0 10px 28px rgba(0,8,18,.35)}
    .picking span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.picking button{flex:none;min-height:32px;padding:0 13px;border-radius:999px;border:1px solid var(--line);background:rgba(11,37,61,.85)}
    /* A floor of the whole house, labelled beside it with its state: pointing at the label or at the floor lights that floor up. */
    .labels button[data-floor]{min-height:30px;padding:4px 14px;font-size:13px}.labels button[data-floor].rich{padding:5px 14px 6px}
    .labels button[data-floor]:hover,.labels button[data-floor].pointed{z-index:1;border-color:color-mix(in srgb,var(--accent) 75%,white);background:rgba(12,44,72,.82);box-shadow:0 0 0 3px color-mix(in srgb,var(--accent) 20%,transparent),0 8px 22px rgba(0,8,18,.4)}
    .labels button[aria-pressed=true]{z-index:1;background:linear-gradient(145deg,color-mix(in srgb,var(--accent) 80%,transparent),rgba(38,94,149,.78));border-color:color-mix(in srgb,var(--accent) 70%,white);box-shadow:0 0 0 4px color-mix(in srgb,var(--accent) 22%,transparent),0 10px 24px rgba(0,8,18,.45)}
    .rooms{position:relative;min-width:0}
    .strip{display:flex;gap:8px;overflow-x:auto;padding:2px 2px 4px;scrollbar-width:none;scroll-snap-type:x proximity;scroll-padding-inline:40px}.strip::-webkit-scrollbar{display:none}
    .rooms[data-after] .strip{-webkit-mask-image:linear-gradient(90deg,#000 calc(100% - 40px),transparent);mask-image:linear-gradient(90deg,#000 calc(100% - 40px),transparent)}
    .rooms[data-before] .strip{-webkit-mask-image:linear-gradient(90deg,transparent,#000 40px);mask-image:linear-gradient(90deg,transparent,#000 40px)}
    .rooms[data-before][data-after] .strip{-webkit-mask-image:linear-gradient(90deg,transparent,#000 40px,#000 calc(100% - 40px),transparent);mask-image:linear-gradient(90deg,transparent,#000 40px,#000 calc(100% - 40px),transparent)}
    .more{position:absolute;top:6px;z-index:1;display:none;place-items:center;width:32px;height:32px;padding:0;border-radius:50%;border:1px solid var(--mp-control-border,rgba(213,234,255,.12));background:rgba(6,22,38,.82);backdrop-filter:blur(10px);box-shadow:0 4px 14px rgba(0,8,18,.4);color:#eef7ff}
    .more:hover{border-color:color-mix(in srgb,var(--accent) 60%,transparent)}.more.before{left:0}.more.before .mp-icon{transform:scaleX(-1)}.more.after{right:0}
    .rooms[data-before] .more.before,.rooms[data-after] .more.after{display:grid}
    .chip{flex:0 0 auto;scroll-snap-align:start;display:inline-flex;align-items:center;gap:8px;min-height:40px;padding:0 14px 0 11px;border-radius:999px;border:1px solid var(--mp-control-border,rgba(213,234,255,.12));background:rgba(6,24,40,.5);backdrop-filter:blur(14px);font-size:13px;color:#dce9f5;transition:background .2s,border-color .2s}
    .chip:hover,.chip.pointed{border-color:color-mix(in srgb,var(--accent) 55%,transparent)}
    .chip[aria-pressed=true]{color:#fff;background:linear-gradient(145deg,color-mix(in srgb,var(--accent) 72%,transparent),rgba(38,94,149,.66));border-color:color-mix(in srgb,var(--accent) 78%,white);box-shadow:0 6px 20px color-mix(in srgb,var(--accent) 22%,transparent)}
    .chip .glow{width:7px;height:7px;border-radius:50%;background:var(--warm);box-shadow:0 0 10px #ffc53d}
    .card{position:relative;overflow:hidden;padding:18px;border-radius:var(--mp-radius,22px);background:linear-gradient(150deg,color-mix(in srgb,var(--mp-tint,#12344f) 74%,transparent),rgba(6,22,38,.82) 70%);border:1px solid color-mix(in srgb,var(--accent) 22%,rgba(224,239,255,.22));box-shadow:0 22px 50px rgba(0,8,18,.34),inset 0 1px rgba(255,255,255,.1);backdrop-filter:blur(var(--mp-blur,24px)) saturate(140%);animation:rise .32s ease both}
    .card::before{content:'';position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle at 0 0,color-mix(in srgb,var(--accent) 16%,transparent),transparent 46%)}
    .card.lit::before{background:radial-gradient(circle at 0 0,rgba(255,200,80,.2),transparent 48%)}.card>*{position:relative}
    .card header{display:flex;align-items:center;gap:13px}
    .orb{display:grid;place-items:center;width:50px;height:50px;flex:0 0 auto;border-radius:var(--mp-icon-radius,16px);color:#e3f2ff;background:radial-gradient(circle at 30% 25%,color-mix(in srgb,var(--accent) 42%,transparent),color-mix(in srgb,var(--accent) 8%,transparent));border:1px solid color-mix(in srgb,var(--accent) 34%,transparent);box-shadow:0 0 28px color-mix(in srgb,var(--accent) 20%,transparent),inset 0 1px rgba(255,255,255,.16)}
    .card.lit .orb{color:#ffe7a0;background:radial-gradient(circle at 30% 25%,rgba(255,214,102,.42),rgba(255,180,40,.08));border-color:rgba(255,225,140,.34);box-shadow:0 0 30px rgba(255,192,45,.24),inset 0 1px rgba(255,255,255,.18)}
    .title{flex:1;min-width:0}.title small{display:block;font-size:13px;letter-spacing:.2em;text-transform:uppercase;color:#a9c0d6}
    .title h3{margin:3px 0 0;font:26px/1.05 var(--mp-display-font,Georgia,serif);font-weight:400;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .close{display:grid;place-items:center;width:40px;height:40px;flex:0 0 auto;padding:0;border-radius:calc(var(--mp-radius,22px) * 13 / 22);border:1px solid var(--line);background:color-mix(in srgb,var(--mp-tint,#12344f) clamp(0%,calc(var(--mp-opacity,.62) * 56.45%),100%),transparent);color:#c7d8e8}.close:hover{background:rgba(81,132,179,.25);color:#fff}
    .stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:16px}.stat:last-child:nth-child(odd){grid-column:1/-1}
    .stat{min-width:0;padding:10px 12px;border-radius:calc(var(--mp-radius,22px) * 14 / 22);background:rgba(255,255,255,.045);border:1px solid var(--mp-control-border,rgba(213,234,255,.12))}
    .stat small{display:block;font-size:9.5px;letter-spacing:.14em;text-transform:uppercase;color:#9fb6cb}
    .stat strong{display:block;margin-top:5px;font:21px/1 var(--mp-display-font,Georgia,serif);font-weight:400;white-space:nowrap}.stat strong em{font-style:normal;font-size:14px;color:#a9bdd0}
    .stat span{display:block;margin-top:4px;font-size:13px;color:#a9bdd0}
    .stat.warm{border-color:rgba(255,214,110,.26);background:linear-gradient(145deg,rgba(255,205,80,.12),rgba(255,255,255,.03))}.stat.warm strong{color:#ffe08a}
    .master{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:44px;margin-top:12px;border-radius:calc(var(--mp-radius,22px) * 14 / 22);border:1px solid var(--mp-control-border,rgba(213,234,255,.12));background:color-mix(in srgb,var(--mp-tint,#12344f) clamp(0%,calc(var(--mp-opacity,.62) * 72.58%),100%),transparent);font-weight:650;color:#dae7f3}
    .master.on{color:#0a2338;background:linear-gradient(135deg,#ffe481,#ffc540);border-color:#ffea9d;box-shadow:0 8px 22px rgba(255,192,45,.2),inset 0 1px rgba(255,255,255,.55)}
    .devices{list-style:none;margin:14px 0 0;padding:0;display:grid;grid-template-columns:minmax(0,1fr);gap:8px}
    .device{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;column-gap:8px;padding:4px 6px 4px 4px;border-radius:calc(var(--mp-radius,22px) * 16 / 22);background:rgba(255,255,255,.035);border:1px solid var(--mp-control-border,rgba(213,234,255,.12));transition:background .25s,border-color .25s}
    .device.on{background:linear-gradient(145deg,rgba(255,205,80,.1),rgba(255,255,255,.03));border-color:rgba(255,220,130,.22)}.device.offline{opacity:.6}
    .device[data-kind=climate][data-hvac=heat]{background:linear-gradient(145deg,rgba(255,146,92,.15),rgba(255,255,255,.03));border-color:rgba(255,174,112,.38)}
    .device[data-kind=climate][data-hvac=cool]{background:linear-gradient(145deg,rgba(56,208,240,.22),rgba(255,255,255,.03));border-color:rgba(125,232,255,.5)}
    .device[data-kind=climate][data-hvac=fan_only]{background:linear-gradient(145deg,rgba(113,215,192,.14),rgba(255,255,255,.03));border-color:rgba(113,215,192,.38)}
    .device[data-kind=climate][data-hvac=dry]{background:linear-gradient(145deg,rgba(195,166,255,.14),rgba(255,255,255,.03));border-color:rgba(195,166,255,.38)}
    .device[data-kind=climate][data-hvac=heat_cool],.device[data-kind=climate][data-hvac=auto]{background:linear-gradient(145deg,rgba(255,197,116,.13),rgba(255,255,255,.03));border-color:rgba(255,197,116,.38)}
    .main{display:flex;align-items:center;gap:11px;min-width:0;min-height:50px;padding:4px 6px;border:0;border-radius:calc(var(--mp-radius,22px) * 12 / 22);background:transparent;text-align:left}.main:hover{background:rgba(255,255,255,.045)}
    .dev-icon{display:grid;place-items:center;width:38px;height:38px;flex:0 0 auto;border-radius:calc(var(--mp-radius,22px) * 12 / 22);color:#cfe0f0;background:rgba(197,220,243,.08);border:1px solid var(--mp-control-border,rgba(213,234,255,.12));transition:.25s ease}
    /* One column as wide as the card: a long floor name or reading is cut short rather than widening the list past the card. */
    .levels{list-style:none;margin:14px 0 0;padding:0;display:grid;grid-template-columns:minmax(0,1fr);gap:8px}
    .level{display:flex;align-items:center;gap:11px;width:100%;min-height:56px;padding:6px 12px 6px 6px;border-radius:calc(var(--mp-radius,22px) * 16 / 22);background:rgba(255,255,255,.035);border:1px solid var(--mp-control-border,rgba(213,234,255,.12));text-align:left;transition:background .25s,border-color .25s}
    .level:hover,.level.pointed{background:rgba(255,255,255,.07);border-color:color-mix(in srgb,var(--accent) 50%,transparent)}
    .level.on{background:linear-gradient(145deg,rgba(255,205,80,.1),rgba(255,255,255,.03));border-color:rgba(255,220,130,.22)}
    .level .text{flex:1}.level .text small{white-space:normal}.level>.mp-icon{color:#9fb6cb}
    .temps{display:inline-flex;align-items:center;gap:3px;font-size:13px;font-weight:600;white-space:nowrap;font-variant-numeric:tabular-nums;color:#cce3f2}.readings .temps{font-size:inherit}
    .device.on .dev-icon,.level.on .dev-icon{color:#ffe175;background:radial-gradient(circle,rgba(255,216,89,.3),rgba(255,180,29,.08));border-color:rgba(255,225,138,.3);box-shadow:0 0 22px rgba(255,192,45,.26)}
    .device[data-kind=temperature] .dev-icon,.device[data-kind=climate] .dev-icon{color:#ffbf96}.device[data-kind=humidity] .dev-icon{color:#8fd3ff}
    .device[data-kind=climate][data-hvac=cool] .dev-icon{color:#7ce8ff;background:rgba(56,208,240,.18);border-color:rgba(125,232,255,.45);box-shadow:0 0 18px rgba(56,208,240,.28)}
    .device[data-kind=climate][data-hvac=fan_only] .dev-icon{color:#71d7c0;background:rgba(113,215,192,.13);border-color:rgba(113,215,192,.34);box-shadow:0 0 18px rgba(113,215,192,.18)}
    .device[data-kind=climate][data-hvac=dry] .dev-icon{color:#c3a6ff;background:rgba(195,166,255,.13);border-color:rgba(195,166,255,.34);box-shadow:0 0 18px rgba(195,166,255,.18)}
    .device[data-kind=climate][data-hvac=heat_cool] .dev-icon,.device[data-kind=climate][data-hvac=auto] .dev-icon{color:#ffc574;background:rgba(255,197,116,.13);border-color:rgba(255,197,116,.34);box-shadow:0 0 18px rgba(255,197,116,.18)}
    .device[data-kind=opening].on .dev-icon,.device[data-kind=motion].on .dev-icon{color:#fff;background:color-mix(in srgb,var(--accent) 30%,transparent);border-color:color-mix(in srgb,var(--accent) 50%,transparent);box-shadow:0 0 18px color-mix(in srgb,var(--accent) 30%,transparent)}
    .text{min-width:0}.text strong{display:block;font-size:13.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .text small{display:block;margin-top:1px;font-size:13px;color:#a9bdd0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .value{padding-right:8px;font:20px/1 var(--mp-display-font,Georgia,serif);font-weight:400;white-space:nowrap}
    .switch{display:grid;place-items:center;width:58px;height:46px;padding:0;border:0;background:transparent}
    .switch span{position:relative;width:46px;height:26px;border-radius:99px;background:color-mix(in srgb,var(--mp-tint,#12344f) clamp(0%,calc(var(--mp-opacity,.62) * 96.77%),100%),transparent);border:1px solid var(--mp-control-border,rgba(213,234,255,.12));transition:background .2s,border-color .2s,box-shadow .2s}
    .switch span::after{content:'';position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:#d7e5f2;box-shadow:0 2px 6px rgba(0,8,18,.4);transition:transform .22s cubic-bezier(.3,.7,.4,1)}
    .switch.on span{background:linear-gradient(135deg,#ffe481,#ffc540);border-color:#ffea9d;box-shadow:0 0 16px rgba(255,192,45,.35)}.switch.on span::after{transform:translateX(20px);background:#fff}
    .dim{grid-column:1/-1;display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:10px;margin:0 8px 8px 14px;color:#ffe08a;font-size:13px}.dim output{min-width:38px;text-align:right;color:#dfe9f3}
    input[type=range]{appearance:none;width:100%;height:22px;margin:0;background:transparent;cursor:pointer}
    input[type=range]::-webkit-slider-runnable-track{height:4px;border-radius:99px;background:linear-gradient(90deg,var(--warm),rgba(206,226,246,.2))}
    input[type=range]::-webkit-slider-thumb{appearance:none;width:16px;height:16px;margin-top:-6px;border-radius:50%;background:#fff;border:3px solid #ffc540;box-shadow:0 2px 8px rgba(0,8,18,.5)}
    input[type=range]::-moz-range-track{height:4px;border-radius:99px;background:rgba(206,226,246,.25)}input[type=range]::-moz-range-progress{height:4px;border-radius:99px;background:var(--warm)}
    input[type=range]::-moz-range-thumb{width:12px;height:12px;border-radius:50%;background:#fff;border:3px solid #ffc540}
    .lead{margin:14px 0 0;color:#aec3d6;font-size:13px}
    .section-title{margin:18px 2px 0;padding:9px 4px 4px;border-top:1px solid rgba(157,205,240,.26);font-size:13px;font-weight:700;letter-spacing:.16em;line-height:1.2;text-transform:uppercase;color:#d7eaff}.section-title+.devices{margin-top:7px}
    .pair{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}
    .pair button{display:flex;align-items:center;justify-content:center;gap:7px;min-height:42px;border-radius:calc(var(--mp-radius,22px) * 14 / 22);border:1px solid var(--mp-control-border,rgba(213,234,255,.12));background:color-mix(in srgb,var(--mp-tint,#12344f) clamp(0%,calc(var(--mp-opacity,.62) * 72.58%),100%),transparent);font-weight:600;color:#dae7f3}.pair button:hover:not(:disabled){border-color:color-mix(in srgb,var(--accent) 55%,transparent);background:color-mix(in srgb,var(--mp-tint,#12344f) clamp(0%,calc(var(--mp-opacity,.62) * 96.77%),100%),transparent)}
    /* A door or a window: open in green, its shutters, blinds and curtains below it, each with its commands. */
    .state{flex:none;margin-right:6px;padding:3px 10px;border-radius:99px;border:1px solid var(--mp-control-border,rgba(213,234,255,.12));font-size:13px;font-weight:600;color:#cfe0ef;white-space:nowrap}
    .state.ajar{color:#8ff0c8;border-color:rgba(143,240,200,.4);background:rgba(143,240,200,.08)}
    .device.opening.ajar{background:linear-gradient(145deg,rgba(143,240,200,.08),rgba(255,255,255,.03));border-color:rgba(143,240,200,.3)}
    .device.opening.ajar .dev-icon{color:#8ff0c8;background:rgba(143,240,200,.1);border-color:rgba(143,240,200,.35);box-shadow:0 0 18px rgba(143,240,200,.18)}
    .cover-line{grid-column:1/-1;display:flex;align-items:center;gap:7px;min-width:0;margin:2px 8px 0 14px;font-size:13px;color:#cfe0ef}
    .cover-line span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cover-line small{margin-left:auto;padding-left:6px;color:#a9bdd0;white-space:nowrap}
    /* A television or a speaker: its commands under it while it is on. */
    .device[data-kind=media].on{background:linear-gradient(145deg,color-mix(in srgb,var(--accent) 12%,transparent),rgba(255,255,255,.03));border-color:color-mix(in srgb,var(--accent) 30%,transparent)}
    .device[data-kind=media].on .dev-icon{color:#fff;background:color-mix(in srgb,var(--accent) 28%,transparent);border-color:color-mix(in srgb,var(--accent) 50%,transparent);box-shadow:0 0 18px color-mix(in srgb,var(--accent) 28%,transparent)}
    .switch.media.on span{background:linear-gradient(135deg,color-mix(in srgb,var(--accent) 70%,white),var(--accent));border-color:color-mix(in srgb,var(--accent) 60%,white);box-shadow:0 0 16px color-mix(in srgb,var(--accent) 45%,transparent)}
    .media-controls{grid-column:1/-1;display:grid;gap:8px;padding:2px 8px 8px 14px}
    .transport{display:flex;align-items:center;gap:6px}.transport button{display:grid;place-items:center;min-width:42px;min-height:38px;padding:0;border-radius:calc(var(--mp-radius,22px) * 11 / 22);border:1px solid var(--line);background:#14354d}
    .transport button.play{min-width:52px;background:color-mix(in srgb,var(--accent) 38%,#14354d);border-color:color-mix(in srgb,var(--accent) 55%,transparent)}
    .volume{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:8px;font-size:13px;color:#dfe9f3}.volume output{min-width:36px;text-align:right}
    .volume button{display:grid;place-items:center;width:36px;height:36px;padding:0;border-radius:calc(var(--mp-radius,22px) * 10 / 22);border:1px solid var(--line);background:transparent}.volume button[aria-pressed=true]{color:#ffbda9;border-color:#ffbda966}
    .volume input[type=range]::-webkit-slider-runnable-track{background:linear-gradient(90deg,var(--accent),rgba(206,226,246,.2))}.volume input[type=range]::-webkit-slider-thumb{border-color:var(--accent)}
    .volume input[type=range]::-moz-range-progress{background:var(--accent)}.volume input[type=range]::-moz-range-thumb{border-color:var(--accent)}
    .media-controls label.source{display:grid;grid-template-columns:auto minmax(0,1fr);align-items:center;gap:8px;font-size:13px;color:#a9bdd0}
    .media-controls select{min-width:0;min-height:36px;padding:0 10px;border-radius:calc(var(--mp-radius,22px) * 10 / 22);border:1px solid var(--line);background:#0e2a42;color:#eef7ff;font:inherit}
    .open{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:44px;margin-top:14px;padding:0 14px;border-radius:calc(var(--mp-radius,22px) * 14 / 22);color:#eef7ff;text-decoration:none;border:1px solid color-mix(in srgb,var(--accent) 40%,transparent);background:color-mix(in srgb,var(--accent) 12%,transparent)}.open:hover{background:color-mix(in srgb,var(--accent) 22%,transparent)}
    .error{margin:0;padding:10px 14px;border-radius:calc(var(--mp-radius,22px) * 14 / 22);color:#ffc3ad;background:rgba(80,20,10,.35);border:1px solid rgba(255,170,140,.25)}.empty{padding:60px 24px;text-align:center}
    @container (min-width:560px) and (max-width:899px){.stats{grid-template-columns:repeat(auto-fit,minmax(120px,1fr))}.stat:last-child:nth-child(odd){grid-column:auto}}
    @container (min-width:900px){.layout{grid-template-columns:minmax(0,1fr) minmax(300px,360px);gap:16px}}
    :host([preview]) .side,:host([preview]) .rooms{display:none}:host([preview]) .layout{grid-template-columns:1fr}
    /* MP Nexus v2: the house floats on the page's photo, filling the panel around it; the page draws the layers and the room card. */
    :host([bare]){height:100%}:host([bare]) .layout,:host([bare]) .stage-col{height:100%;grid-template-columns:1fr;grid-template-rows:minmax(0,1fr)}
    :host([bare]) .side,:host([bare]) .rooms,:host([bare]) .modes{display:none}
    :host([bare]) .stage,:host([bare][stacked]) .stage{height:var(--mp-stage-height,100%);min-height:180px;background:none;border:0;box-shadow:none;border-radius:0;overflow:visible}
    /* The plan may be only 278px tall above the home controls. Keep the toolbar inside it. */
    :host([bare][expandable]) .stage{container-type:size}
    :host([bare][expandable]) .labels{overflow:clip}
    :host([bare][expandable]) .rail{max-height:calc(100% - 24px);box-sizing:border-box;overflow-y:auto;scrollbar-width:thin}
    :host([bare][expandable]) .rail>*{flex-shrink:0}
    @container (max-height:374px){:host([bare][expandable]) .rail .zoom{display:none}}
    @container (max-height:301px){:host([bare][expandable]) .rail .sep{display:none}}
    @container (max-width:480px){:host([bare][expandable]) .floors button{padding:0 6px;gap:3px;font-size:13px}}
    :host([bare]) .legend{bottom:12px;right:62px}
    :host([quiet]) :is(.lift,.deck),:host([quiet]) .floors,:host([quiet]) .floor-tag,:host([quiet]) .rail,:host([quiet]) .hint,:host([quiet]) .legend,:host([sketch]) :is(.rail,.hint,.floor-tag){display:none}
    @media (pointer:coarse){.rail .zoom{display:none}.rail button{width:40px;height:40px}.hint .touch{display:inline}.hint .fine{display:none}.more{display:none!important}}
    dialog.ask{width:min(380px,calc(100vw - 32px));padding:20px;border:1px solid rgba(159,210,255,.25);border-radius:calc(var(--mp-radius,22px) * 20 / 22);color:#eef6ff;background:linear-gradient(150deg,rgba(18,52,79,.96),rgba(7,26,44,.98) 70%);box-shadow:0 30px 80px rgba(0,0,0,.6),inset 0 1px rgba(255,255,255,.12)}
    dialog.ask::backdrop{background:rgba(2,10,20,.6);backdrop-filter:blur(6px)}
    dialog.ask h3{margin:0;font:22px/1.15 var(--mp-display-font,Georgia,serif);font-weight:400}
    dialog.ask p{margin:10px 0 0;font-size:13px;color:#b7ccdf}
    .ask-actions{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px;margin-top:18px}
    .ask-actions button{min-height:42px;padding:0 14px;border-radius:calc(var(--mp-radius,22px) * 12 / 22);border:1px solid var(--line);background:rgba(11,37,61,.8);color:#dbe9f5}
    .ask-actions .primary{background:#2a648e;border-color:#8acbff;color:#fff}
    dialog.ask .forget{margin-top:12px;min-height:38px;padding:0;border:0;background:transparent;color:#ffbda9;text-decoration:underline;text-underline-offset:3px}
    @keyframes rise{from{opacity:0;transform:translateY(8px)}}
    @media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
  /* The house and its words: the names stand out of the drawing, the threads are fine, a colour says one thing. */
:host([bare][stage]){--watch:#ffa3a0;--t2:#c9dbeb;--ink:0 1px 10px rgba(0,8,18,.9),0 0 2px rgba(0,8,18,.75)}
.lift .way::before{width:1px;left:21.5px;background:linear-gradient(transparent,rgba(191,227,255,.5) 26px,rgba(191,227,255,.5) calc(100% - 26px),transparent)}
.lift .stop::before{left:19px;top:calc(50% - 3px);width:6px;height:6px;box-shadow:none;background:#9fd2ff}
.lift .bead{left:16px;top:calc(var(--at) * 100% - 6px);width:12px;height:12px;box-shadow:0 0 0 4px rgba(112,185,255,.28),0 0 14px 2px rgba(112,185,255,.55)}
.lift .tell b{font-size:15px;font-weight:500;color:var(--t2)}.lift .stop[aria-pressed=true] .tell b{font-size:17px;font-weight:600;color:#fff}.deck b{font-size:17px;font-weight:600}
.lift small,.deck small{font-size:13px;line-height:1.45;color:var(--t2)}.lift small i,.deck small i{width:6px;height:6px;margin-right:7px;vertical-align:1.5px;background:#ffd080;box-shadow:none}
.lift small .note,.deck small .note{color:var(--watch);display:block;flex-basis:100%}.lift small .note::before,.deck small .note::before{content:"";display:inline-block;width:6px;height:6px;margin-right:11px;border-radius:50%;background:currentColor;vertical-align:1.5px}
:host([bare][stage]) .legend{display:flex;flex-wrap:wrap;justify-content:center;gap:4px 20px;font-size:13px;color:var(--t2);text-shadow:var(--ink)}:host([bare][stage]) .legend span{display:inline-flex;align-items:center;gap:7px;margin:0}:host([bare][stage]) .legend b{width:7px;height:7px;margin:0;flex:none}
:host([bare][stage]) .labels button{font-size:15px;font-weight:600}:host([bare][stage]) .labels .reading.temp{font-size:17px}
:host([bare][stage]) .labels .room-marker::before{content:"";position:absolute;z-index:-1;inset:-16px -30px;background:radial-gradient(closest-side,rgba(5,18,34,.74),rgba(5,18,34,.44) 50%,rgba(5,18,34,.13) 78%,transparent);pointer-events:none}
.sun span{font-size:13px;color:#f4f9ff}/* What the sun says stands where nothing else is, beside the house; without such a place it keeps quiet. */
.sun span{transform:none}.sun:is([data-at=ne],[data-at=nw]) span{top:-14px}.sun:is([data-at=se],[data-at=sw]) span{top:56px}.sun:is([data-at=ne],[data-at=se]) span{left:24px;right:auto}.sun:is([data-at=nw],[data-at=sw]) span{left:auto;right:24px}:is(.sun[data-at=""],:host([riding]) .sun) span{opacity:0!important}
:host([inside]) .sun{display:none}
.deck{left:24px}
/* In the Studio: the room chosen is outlined, each of its corners has a handle, and the names of the others stay. */
:host([workshop]) :is(.floors,.lift,.deck,.legend,.ambient-peek){display:none!important}
:host([workshop][bare][stage][inside]:not([furnishing])) .labels .room-marker:has(>button[aria-pressed=false]){opacity:1;pointer-events:auto}
:host([workshop]) .labels button{min-height:32px}
/* The room chosen says its name in the panel: nothing unseen stands between the finger and what it holds. */
:host([workshop][bare][stage][inside]) .labels button[aria-pressed=true]{pointer-events:none}
.ink{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible}.ink path{fill:none;stroke:#f4faff;stroke-width:2.5;stroke-linejoin:round;stroke-linecap:round}.ink .room{filter:drop-shadow(0 0 5px rgba(143,208,255,.5))}.ink .near{stroke:#9fd2ff;stroke-width:1.5;stroke-dasharray:5 6}.ink .wall{stroke:#7cc4ff;stroke-width:6}.ink .tape{stroke-dasharray:2 7;stroke-width:3}
.corner{position:absolute;left:0;top:0;width:40px;height:40px;margin:-20px 0 0 -20px;padding:0;border:0;border-radius:50%;background:none;touch-action:none;cursor:grab;visibility:hidden}.corner::before{content:"";position:absolute;inset:12.5px;border-radius:50%;background:#fff;box-shadow:0 0 0 3.5px #3f9ee8,0 1px 7px rgba(0,8,18,.7)}.corner:active{cursor:grabbing}.corner:active::before{inset:10.5px}
.reading-tape{position:absolute;left:0;top:0;padding:5px 12px;border-radius:99px;background:rgba(5,18,34,.82);color:#fff;font-size:15px;font-weight:600;white-space:nowrap;pointer-events:none;visibility:hidden}
:host([workshop]) .picking{width:max-content;max-width:calc(100% - 24px);top:max(var(--stage-top,0px),12px);bottom:auto;background:rgba(5,18,34,.82);border:0;border-radius:22px;padding:4px 18px;font-size:15px;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none}:host([workshop]) .picking span{white-space:normal;line-height:1.3;padding:6px 0}:host([workshop]) .picking button{min-height:44px;padding:0 4px;border:0;background:none;color:#9fd2ff;font-size:15px}
@media(max-width:700px){:host([bare][stage]) .labels button{font-size:13px}:host([bare][stage]) .labels .reading.temp{font-size:15px}.deck{left:16px}}
/* The plan beside a page: its floors and tools are words and signs too. */
:host(:not([stage])) :is(.floors,.rail,.hint).glass{border:0;background:none;box-shadow:none;backdrop-filter:none}:host(:not([stage])) .floors{gap:16px;padding:0;border-radius:0;left:var(--tabs,8px)}:host(:not([stage])) .floors button{min-height:40px;padding:0 1px;border-radius:0;font-size:15px;color:#c9dbeb}:host(:not([stage])) .floors button[aria-pressed=true]{background:linear-gradient(#7cc4ff,#7cc4ff) 0 100%/100% 2px no-repeat;font-weight:600;box-shadow:none}
:host(:not([stage])) .rail button[aria-pressed=true]{background:none;border-color:transparent;color:#7cc4ff}:host(:not([stage])) .hint{font-size:13px;color:#c9dbeb;text-shadow:0 1px 8px rgba(0,8,18,.9)}
:host(:not([stage])) .labels :is(.room-marker,button:not(.beacon)){border-color:transparent;background:none;box-shadow:none;backdrop-filter:none;font-size:13px;font-weight:600;text-shadow:0 1px 10px rgba(0,8,18,.95),0 0 2px rgba(0,8,18,.85)}:host(:not([stage])) .readings{font-size:13px;font-weight:400;color:#c9dbeb}:host(:not([stage])) .legend{font-size:13px;color:#c9dbeb}
:host([gathered]) .labels button[data-floor]{align-items:flex-start;padding:4px 0;text-align:left}:host([gathered]) .labels button[data-floor] .name{font-size:15px}:host([gathered]) .labels button[data-floor] .name i{display:none}:host([gathered]) .labels button[data-floor]:has(.name i) .readings::before{content:"";width:6px;height:6px;border-radius:50%;background:#ffd080}
/* A room seen from close by in a page: the plan melts into the page instead of being cut by its frame. */
:host([bare]:not([stage])) .canvas canvas{--side:linear-gradient(90deg,transparent,#000 9%,#000 91%,transparent);--ends:linear-gradient(transparent,#000 7%,#000 88%,transparent);-webkit-mask-image:var(--side),var(--ends);-webkit-mask-composite:source-in;mask-image:var(--side),var(--ends);mask-composite:intersect}
/* The names of the floors, held on a phone, stand on a shade that hides the lines of the house behind them. */
.lift:not([data-way=named])::before{background:radial-gradient(farthest-side at 0 50%,rgba(3,13,24,.95),rgba(3,13,24,.9) 66%,transparent)}
/* While music is carried, the rooms that can take it are named by their rings alone. */
.labels :is(.room-marker,button:not(.beacon)){transition:opacity .2s}:host([carrying]) .labels :is(.room-marker,button:not(.beacon)){opacity:0!important}
/* On the plan of a page: a room is named over a soft shade, as on the first screen, and the walls fade before the signs on the right. */
:host([bare]:not([stage])) .labels .room-marker::before{content:"";position:absolute;z-index:-1;inset:-12px -22px;background:radial-gradient(closest-side,rgba(5,18,34,.78),rgba(5,18,34,.5) 50%,rgba(5,18,34,.14) 78%,transparent);pointer-events:none}
:host([bare]:not([stage])) .labels .room-marker>button{color:#fff}
:host([bare]:not([stage],[stacked])) .canvas canvas{--side:linear-gradient(90deg,transparent,#000 9%,#000 calc(100% - 104px),rgba(0,0,0,.25) calc(100% - 60px),transparent)}
@media(max-width:700px){:host([bare][stacked]:not([stage])) .canvas canvas{--side:linear-gradient(90deg,transparent,#000 10px,#000 calc(100% - 10px),transparent);--ends:linear-gradient(transparent,#000 8px,#000 calc(100% - 8px),transparent)}}
@media(max-width:700px){:host([bare]:not([stage])) .floors{left:16px;max-width:calc(100% - 78px);padding-right:32px;-webkit-mask-image:linear-gradient(90deg,#000 calc(100% - 32px),transparent);mask-image:linear-gradient(90deg,#000 calc(100% - 32px),transparent)}}
/* The past of the plan is only looked at: its tools step aside and leave their place to the house. */
@container style(--tools: none){:host([bare]:not([stage])) :is(.floors,.rail,.hint){display:none}}
/* The names of the floors begin under the summary, however long it is. */
:host([bare][stage]:not([titled])) .lift{top:max(var(--stage-top,0px),calc(var(--head,0px) + 52px))}
@media(max-height:619px) and (orientation:portrait){:host([bare][stage]:not([titled])) .lift{top:var(--stage-top,0px);bottom:var(--stage-bottom,0px)}}
`;
  plan?: SpatialPlan;
  hass?: Hass;
  /** Dashboard view of a Home Assistant area, when one exists. */
  areaHref?: (areaId: string) => string | undefined;
  /** Plan only, without the room list and card (import draft). */
  preview = false;
  /** MP Nexus v2: the plan without its frame, its layer buttons, room list and room card, which the page draws. */
  bare = false;
  /** The layer the page asks for, from its own buttons. */
  layer?: PlanMode;
  /** The colours of the halos and of the rooms, as the person chose them. */
  palette: PlanPalette = DEFAULT_PALETTE;
  /** The house as a hologram: light added to the photo, a graduated disc under it, and glass without an edge behind it. */
  hologram = false;
  /** Alone on the page: pixels the page keeps for its own controls on each side. The tools of the plan give way to the page's. */
  sun?: PlanSun;
  /** The hour the sun is shown at, once it can be moved: from 0 to 24, how it reads, and whether to say it moves. */
  /** The picture of what a player plays, when the page has one; `artwork` changes as they arrive. */
  art?: (id:string)=>string|undefined;
  artwork = 0;
  sunHour?: { hour:number; text:string; hint:boolean };
  stage?: PlanStage;
  /** What deserves a look on a floor, by its id: said beside its stop on the lift. */
  floorNotes: Readonly<Record<string,string>> = {};
  /** Every floor at its true place in the house instead of apart (the Studio, where floors are placed). */
  gathered = false;
  /** Without animated effects, as the person chose. */
  calm = false;
  /** Levels asked for on the sliders of the lamps, kept until Home Assistant reports them. */
  private lampDrafts:ReadonlyMap<string,number> = new Map();
  /** Ambiances the person keeps off the plan; the lights are always offered. */
  hiddenLayers: readonly PlanMode[] = [];
  /** Entities the person keeps out of MP Nexus: a washing machine among them is neither drawn nor counted. */
  hiddenEntities: ReadonlySet<string> = new Set();
  /** The room the page brings into view, '' for none: opened on its floor and framed by the camera. */
  /** The house rests alone on the screen, turning by so many degrees a second. */
  dream?: number;
  /** The people of the house, each a star above the whole house while at home. */
  people: HousePerson[] = [];
  /** Night, every lamp out: the whole house sleeps. */
  asleep = false;
  /** Music is being carried over the plan: the names of the rooms step aside. */
  carrying = false;
  /** Set once to have the house draw itself in light, as soon as it is there; told by `plan-birth` when it starts. */
  birth?: string;
  /** How the points of the house come together; another choice is shown at once. */
  arrival:Arrival='stars';
  /** What falls and blows on the house of the hologram. */
  air?: { rain:number; snow:number; wind:number };
  focusRoom = '';
  /** A button of the rail asks the page to show the plan on the whole screen. */
  expandable = false;
  /** A small banner of the plan: the house alone, without its floor tabs, controls and hints. */
  quiet = false;
  /** Degrees a second the camera turns round the house by itself, 0 for none: the screensaver's slow turn. */
  spin = 0;
  /** The floor shown; '' shows every floor of a house that has several, one above the other. */
  private floor = '';
  /** The house of the domain the plan shows, '' on a single house: each house keeps its own view of all its floors. */
  scope = '';
  /** Floor of the stack under the pointer, and the one the camera is flying into. */
  private pointed = '';
  private opening = '';
  private flight = 0;
  private selected = '';
  private error = '';
  /** Entity whose MP Nexus detail window is open, none when empty. */
  private detail = '';
  private equipmentReturn?:PlanMode;
  private equipmentFilter='';
  private equipment?:{key:string;entityId?:string};
  private walls = true;
  /** One finger or the left button moves the house instead of turning it. Remembered on this screen. */
  private hand = (()=>{try{return localStorage.getItem('mp-glass.plan-hand')==='1';}catch{return false;}})();
  /** Tracked phones, watches and tags on the plan. Remembered on this screen. */
  private nearby = (()=>{try{return localStorage.getItem('mp-glass.plan-nearby')!=='0';}catch{return true;}})();
  /** What the Studio saved for the home, and what the profile of this screen changes. */
  presence?: PresenceConfig;
  screenPresence?: ScreenPresence;
  private presenceLook: PresenceSettings = presenceSettings();
  private follower = new PresenceFollower();
  private followTimer?: number;
  /** Worked out once per update, for the labels as for the scene. */
  private placedDevices: (Presence & PlacedDevice)[] = [];
  /** The same on every floor of the house, shown or not. */
  private everyDevice: (Presence & PlacedDevice)[] = [];
  private trackable = false;
  private topView = false;
  private engaged = false;
  /** The hint on how to move the house is for newcomers: once the plan has been handled a few times on this screen, it stays away. */
  private hintSpent = planHintUses() >= PLAN_HINT_USES;
  private hintCounted = false;
  private busy = false;
  private mode:PlanMode='lights';
  /** View saved by the user for each floor, and the window that asks before replacing it. */
  private views:Record<string,PlanView>={};
  private asking = false;
  private hold = 0;
  private asked = 0;
  /** Studio: while set, the next tap on the plan places a door, a window, a television or a speaker in this room. */
  placing?: {floorId:string;roomId:string;prompt:string;what?:string};
  /** The Studio, and it alone, arranges a room by hand: its furniture, its doors and windows, or its players and laundry. `selected` is the piece chosen, as `list:id`, `name` what it is called. */
  arranging?: {what:ArrangedList|'room';wall?:number;floorId:string;roomId:string;selected:string;name:string;turns:boolean;undo:boolean};
  /** The Studio, where a room is shaped and arranged with the whole house in sight; `locked`: what it holds stays where it is. */
  workshop = false;
  locked = false;
  /** The Studio's tape measure: two points touched give the distance between them. */
  measuring = false;
  private taped: Point[] = [];
  /** A corner under the finger: the rooms as they would be, and where it is pulled. */
  private pulled?: {index:number;pointer:number;from:Point;grab:Point;to?:Point;rooms?:SpatialRoom[]};
  /** Room to bring into view once the plan is drawn. */
  private focusAfter = '';
  /** What the scene draws: its floors and their walls (a change frames the house again), and what stands in its walls and rooms. */
  private drawnGeometry = '';
  private drawnContent = '';
  /** The rooms drawn: in the Studio, one that changes shape leaves the camera where it is. */
  private drawnRooms = '';
  private roomNames(){return this.shownFloors.map(f=>`${f.id}:${f.rooms.map(r=>r.id).join()}`).join('|');}
  /** Ambiance and floors last told to the page, so the section below the plan follows them. */
  private announced = '';
  private laundryUnits:LaundryUnit[]=[];
  private laundrySignature='';
  private laundryRequest=0;
  private get temperatureUnit(){return this.hass?.config?.unit_system?.temperature??'°C';}
  private temperature(room:SpatialRoom){if(isSaunaRoom(room,this.hass?.states??{}))return undefined;return roomTemperature(room,this.hass?.states??{},this.temperatureUnit);}
  /** The ambiances the floors shown can offer: no climate without a room that measures its temperature, and so on. */
  private modes(floors:SpatialFloor[]){const states=this.hass?.states??{},off=new Set<PlanMode>(this.hiddenLayers.filter(m=>m!=='lights')),modes=MODES.filter(m=>!off.has(m.mode)&&(!m.offered||floors.some(f=>f.rooms.some(r=>m.offered!(r,states)))));if(!off.has('laundry')&&floors.some(f=>f.rooms.some(r=>this.laundryForRoom(r).length)))modes.push(LAUNDRY_MODE);return modes;}
  private planMode(floors:SpatialFloor[]):PlanMode{return this.modes(floors).some(m=>m.mode===this.mode)?this.mode:'lights';}
  private updateLaundry(hass=this.hass){
    if(!hass)return;
    const request=++this.laundryRequest;
    void HARegistryReader.read(hass).catch(()=>({entities:[],devices:[],states:hass.states,floors:[],areas:[],warnings:[]})).then(snapshot=>{
      if(request!==this.laundryRequest||hass!==this.hass)return;
      const units=discoverLaundryUnits(hass.states,snapshot.entities,snapshot.devices),signature=JSON.stringify(units);
      if(signature!==this.laundrySignature){this.laundrySignature=signature;this.laundryUnits=units;this.requestUpdate();}
    });
  }
  private laundryForRoom(room:SpatialRoom){
    const linked=new Set(roomEntityIds(room)),roomName=plain(room.name).replace(/[^a-z0-9]+/g,' ').trim();
    const saved=(this.plan?.floors??[]).flatMap(f=>f.rooms.flatMap(r=>r.laundry??[]));
    const placed: LaundryUnit[]=(room.laundry??[]).map(item=>{
      const unit=this.laundryUnits.find(u=>!!item.entityId&&u.entityIds.includes(item.entityId));
      return {key:'placed:'+item.id,kind:item.kind,name:item.name??unit?.name??(item.kind==='dryer'?tr('Sèche-linge'):tr('Lave-linge')),entityIds:unit?.entityIds??(item.entityId?[item.entityId]:[])};
    });
    return [...placed.filter(unit=>!unit.entityIds.some(id=>this.hiddenEntities.has(id))),...this.laundryUnits.filter(unit=>!unit.entityIds.some(id=>this.hiddenEntities.has(id))).filter(unit=>!saved.some(item=>!!item.entityId&&unit.entityIds.includes(item.entityId))).filter(unit=>(!!room.areaId&&unit.areaId===room.areaId)||unit.entityIds.some(id=>linked.has(id))||(!unit.areaId&&unit.entityIds.some(id=>{
      const name=plain(String(this.hass?.states[id]?.attributes.friendly_name??''));return !!roomName&&name.includes(roomName);
    })))];
  }
  private laundryInfo(unit:LaundryUnit){
    const states=this.hass?.states??{},running=laundryIsRunning(states,unit.entityIds),remaining=laundryRemaining(states,unit.entityIds);
    const programState=unit.entityIds.map(id=>states[id]).find(state=>state&&/program(?:me)?/i.test(`${state.entity_id} ${String(state.attributes.friendly_name??'')}`));
    const program=programState?.state&& !['unknown','unavailable','none'].includes(programState.state.toLowerCase())?programState.state:undefined;
    return {running,remaining,program};
  }
  private sceneLaundry(floor:SpatialFloor,room:SpatialRoom):SceneLaundry[]{
    const machines=this.laundryForRoom(room);if(!machines.length)return [];
    const xs=room.polygon.map(point=>point[0]),zs=room.polygon.map(point=>point[1]),left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...zs),bottom=Math.max(...zs);
    const width=Math.max(right-left,.9),depth=Math.max(bottom-top,.9),columns=Math.max(1,Math.floor(width/.88)),rows=Math.ceil(machines.length/columns);
    return machines.map((machine,index)=>{const column=index%columns,row=Math.floor(index/columns),item=room.laundry?.find(item=>'placed:'+item.id===machine.key),position=item?laundryPlacement(room,item):undefined;return {kind:machine.kind,elevation:position?.elevation??0,rotation:position?.rotation??0,width:item?.width??.6,height:item?.height??.85,depth:item?.depth??.65,key:`${this.roomKey(floor,room)}|laundry|${machine.key}`,room:this.roomKey(floor,room),at:position?.at??[left+width*(column+.5)/columns,top+depth*(row+.5)/rows] as [number,number],running:this.laundryInfo(machine).running};});
  }
  private scene?: SpatialScene;
  private loading = false;
  private resize = new ResizeObserver(()=>this.edges());
  /** Every floor at once, until one is chosen: the state of the whole house at a glance. */
  private get stacked() { return !this.preview && !this.floor && (this.plan?.floors.length ?? 0) > 1; }
  /** Alone on the page, the floors stand on one another and a lift goes from one to the next. */
  private get lifted() { return !!this.stage && !this.preview && !(this.workshop && !this.stacked) && (this.plan?.floors.length ?? 0) > 1; }
  private get shownFloors() { return this.stacked ? this.plan!.floors : this.currentFloor ? [this.currentFloor] : []; }
  /** The floors whose equipment gives the ambiances to choose from: going down the lift never changes the ambiance chosen. */
  private get layeredFloors() { return this.lifted ? this.plan!.floors : this.shownFloors; }
  /** Rooms of the stack are told apart by their floor: two floors can each have a "room-1". */
  private roomKey(floor: SpatialFloor, room: SpatialRoom) { return this.stacked ? `${floor.id}/${room.id}` : room.id; }
  private get currentFloor() { return this.plan?.floors.find(f=>f.id===this.floor) ?? this.plan?.floors[0]; }
  private get room() { return this.currentFloor?.rooms.find(r=>r.id===this.selected); }
  private language = new LanguageController(this);
  connectedCallback() { super.connectedCallback(); this.resize.observe(this); this.views=readViews(); addEventListener('keydown',this.escape); this.requestUpdate(); }
  disconnectedCallback() { super.disconnectedCallback(); this.resize.disconnect(); removeEventListener('keydown',this.escape); clearTimeout(this.hold); clearTimeout(this.followTimer); this.follower=new PresenceFollower(); this.asking=false; this.scene?.dispose(); this.scene=undefined; }
  protected willUpdate(changed: PropertyValues) {
    // Placing something in a room: that room, on its own floor, comes into view.
    const placing=this.placing;
    if(changed.has('placing')&&placing&&this.plan?.floors.find(f=>f.id===placing.floorId)?.rooms.some(r=>r.id===placing.roomId)){
      if(this.stacked||this.currentFloor?.id!==placing.floorId){this.flight++;this.floor=placing.floorId;this.opening='';this.pointed='';this.topView=false;}
      if(placing.what==='laundry')this.mode='laundry';
      this.selected=placing.roomId;this.focusAfter=placing.roomId;this.engaged=true;
    }
    if(changed.has('measuring'))this.taped=[];
    if(changed.has('layer')&&this.layer)this.mode=this.layer;
    if(changed.has('stage')){if(this.stage?.at===undefined)this.style.removeProperty('--lift-at');else this.style.setProperty('--lift-at',`${this.stage.at}px`);this.toggleAttribute('stage',!!this.stage);this.style.setProperty('--stage-top',`${this.stage?.top??0}px`);this.style.setProperty('--stage-left',`${this.stage?.left??0}px`);this.style.setProperty('--stage-bottom',`${this.stage?.bottom??0}px`);}
    if(changed.has('focusRoom'))this.focusOn(this.focusRoom);
    this.toggleAttribute('inside',!!this.stage&&!!this.selected);this.toggleAttribute('dreaming',this.dream!==undefined);
    if(changed.has('plan')||changed.has('floor')||changed.has('mode')||changed.has('walls')||placing)this.closeEquipment();
    this.toggleAttribute('stacked', this.stacked);
    this.toggleAttribute('titled', this.lifted && this.stage?.lift === 'titled');
    this.toggleAttribute('riding', !!this.liftHeld && this.stage?.lift !== 'named');
    // Every floor at once needs room for each label beside it, one above the other.
    this.style.setProperty('--floors', String(this.plan?.floors.length ?? 1));
    this.locate();
  }
  /** The page's choice of room: its floor opened, the room selected and framed; '' goes back to the whole floor. */
  private focusOn(id:string){
    if(!id){if(this.selected){this.selected='';this.scene?.overview();}return;}
    const floor=this.plan?.floors.find(f=>f.rooms.some(r=>r.id===id));
    if(!floor||(this.selected===id&&!this.stacked&&this.currentFloor?.id===floor.id))return;
    if(this.stacked||this.currentFloor?.id!==floor.id){this.flight++;this.floor=floor.id;this.opening='';this.pointed='';this.topView=false;}
    this.closeEquipment();this.selected=id;this.focusAfter=id;this.engaged=true;
  }
  private escape=(e:KeyboardEvent)=>{if(e.key!=='Escape')return;if(this.placing){e.preventDefault();this.cancelPick();}else if(this.equipment&&!this.detail){e.preventDefault();this.closeEquipment();}};
  /** The point touched while placing, told to the Studio with the room it is for. */
  private picked=(point:Point,room:string)=>{
    const placing=this.placing;
    if(placing) this.dispatchEvent(new CustomEvent('plan-pick',{detail:{floorId:placing.floorId,roomId:placing.roomId,point,room}}));
  };
  /** The walls are glass: what is placed goes on the floor seen behind them, a door or a window on a wall of its room. */
  private aimed=(point:Point,ground:boolean)=>{
    const placing=this.placing;if(!placing)return ground?0:1;
    const room=this.plan?.floors.find(f=>f.id===placing.floorId)?.rooms.find(r=>r.id===placing.roomId);if(!room)return 0;
    const inside=ground&&insideRoom(room,point),wall=!ground&&nearestSide(room,point).distance<.3;
    return placing.what==='opening'?wall?0:inside?1:2:inside?0:wall?1:2;
  };
  private cancelPick=()=>{ this.dispatchEvent(new CustomEvent('plan-pick-cancel')); };
  /** The floors on screen and the outlines of their rooms: when these change, the house is framed again. */
  private geometry() {
    return JSON.stringify([this.stacked?'':this.currentFloor?.id,this.lifted,this.gathered,(this.lifted?this.plan!.floors:this.shownFloors).map(f=>[f.id,f.elevation,f.height,f.shift,f.rooms.map(r=>[r.id,r.polygon,r.arcs])])]);
  }
  /** Doors, windows and players of the floors on screen, and how their covers hang: a change draws them again, the camera staying put. */
  private content() {
    const states=this.hass?.states??{};
    return JSON.stringify(this.shownFloors.map(f=>f.rooms.map(r=>[r.openings,r.media,r.laundry,r.furniture,this.laundryForRoom(r).map(unit=>unit.key),(r.openings??[]).flatMap(o=>o.entityIds??[]).map(id=>states[id]?.attributes.device_class)])));
  }
  protected async updated(changed: PropertyValues) {
    if(this.engaged&&!this.hintCounted){this.hintCounted=true;countPlanHintUse();}
    this.edges();
    if(changed.has('hass')&&this.hass)this.updateLaundry(this.hass);
    const ask=this.renderRoot.querySelector<HTMLDialogElement>('dialog.ask');
    if(ask&&this.asking&&!ask.open)ask.showModal();else if(ask&&!this.asking&&ask.open)ask.close();
    const equipmentDialog=this.renderRoot.querySelector<HTMLDialogElement>('dialog.equipment-popup');
    if(equipmentDialog&&this.isConnected&&!equipmentDialog.open){
      equipmentDialog.showModal();
      equipmentDialog.querySelector<HTMLElement>('h3[tabindex="-1"]')?.focus({preventScroll:true});
    }
    if (!this.plan || !this.currentFloor) return;
    // The ambiance chosen and the floors on screen, told to the page: the section below the plan arranges itself on them.
    if(!this.preview){
      const detail={mode:this.planMode(this.layeredFloors),floorIds:this.shownFloors.map(f=>f.id),modes:this.modes(this.layeredFloors).map(m=>m.mode)};
      const key=JSON.stringify([detail.mode,detail.floorIds,detail.modes]);
      if(key!==this.announced){this.announced=key;this.dispatchEvent(new CustomEvent('plan-ambiance',{detail}));}
    }
    if (!this.scene && !this.loading && !this.error) {
      this.loading=true;
      try {
        const {SpatialScene}=await import('./scene');
        const host=this.renderRoot.querySelector<HTMLElement>('.canvas');
        if (!this.isConnected || !host || !this.currentFloor) return;
        this.scene=new SpatialScene(host, (room,floor)=>this.touch(room,floor), (rooms,levels,_fixture,beacons)=>{this.place(rooms,levels);this.placeBeacons(beacons??new Map(),rooms);}, ()=>{this.engaged=true;}, floor=>{this.pointed=floor;},this.bare);
        this.scene.setHand(this.hand);this.scene.steady=this.workshop;this.scene.filling=!!this.stage;this.scene.setAir(this.air);this.scene.setSun(this.sun);this.scene.setPeople(this.people);this.scene.setAsleep(this.asleep);
        if(this.stage)this.scene.reserve(this.stage.left,this.stage.right,this.stage.top,this.stage.bottom);
        this.scene.arrival=this.arrival;this.draw();this.arrive();
      } catch { this.error=tr('La 3D nécessite WebGL 2. Les pièces et leurs équipements restent accessibles dans la liste.'); }
      finally { this.loading=false; }
    } else if (this.scene && (changed.has('plan') || changed.has('floor') || changed.has('walls') || changed.has('hologram') || this.geometry()!==this.drawnGeometry || this.content()!==this.drawnContent)) {
      // An edit that leaves the outlines as they were (a name, a link, a window placed) keeps the camera where it is.
      this.draw(!changed.has('walls')&&(changed.has('floor')||this.geometry()!==this.drawnGeometry&&!(this.workshop&&this.drawnRooms===this.roomNames())), changed.get('floor') as string|undefined);
    }
    if(this.scene){
      const before=this.scene.arrival;this.scene.arrival=this.arrival;
      if(changed.has('birth')&&!this.loading)this.arrive();
      else if(before!==this.arrival&&!this.loading&&!this.scene.arriving)this.comeAgain();
    }
    if(this.scene&&changed.has('sun'))this.scene.setSun(this.sun);
    if(this.scene&&changed.has('air'))this.scene.setAir(this.air);
    if(this.scene&&changed.has('people'))this.scene.setPeople(this.people);
    if(this.scene&&changed.has('asleep'))this.scene.setAsleep(this.asleep);
    if(this.scene&&this.stage&&changed.has('stage'))this.scene.reserve(this.stage.left,this.stage.right,this.stage.top,this.stage.bottom);
    // Before a room is framed: waking up inside one flies there.
    if(this.scene&&(changed.has('dream')||this.dream!==undefined))this.scene.setDream(this.dream);
    if(this.scene){this.scene.picking=this.placing?this.picked:this.measuring&&!this.stacked?this.tape:undefined;this.scene.aimed=this.scene.picking&&this.workshop?this.aimed:undefined;this.scene.equipment=this.equipmentPicked;}
    this.arrangeRoom();
    if(this.workshop){this.ink();if(changed.has('topView')||changed.has('walls'))this.dispatchEvent(new CustomEvent('view-change',{detail:{above:this.topView,walls:this.walls}}));}
    this.scene?.autoSpin(this.spin);
    if(this.scene&&this.focusAfter&&this.currentFloor){ this.scene.focus(this.focusAfter); this.focusAfter=''; }
    if(this.scene&&this.currentFloor){
      const floors=this.shownFloors,mode=this.planMode(this.layeredFloors),states=this.hass?.states??{};
      const rooms=floors.flatMap(f=>f.rooms.map(r=>[this.roomKey(f,r),r] as const));
      const recoloured=this.scene.setColors({selected:this.palette.selected,room:this.palette.room,house:this.palette.house});
      this.scene.setFlowMotion(!this.calm);
      const styled=this.scene.highlight(this.room?.id??'',new Map(rooms.map(([key,r])=>{const laundry=this.laundryForRoom(r);return [key,(this.hologram?hologramAmbient:roomAmbient)(r,states,mode,this.temperatureUnit,laundry.length?laundry.some(unit=>this.laundryInfo(unit).running):undefined,this.palette)];})),this.stacked?this.opening||this.pointed:'');
      this.scene.setLaundryMode(mode==='laundry'||this.arranging?.what==='media'&&!!this.arrangedRoom?.laundry?.length);
      const devices=this.placedDevices,held=new Map<string,number>(),look=this.presenceLook;
      const beacons=this.scene.setBeacons(devices.map(d=>{const room=this.roomKey(d.floor,d.room),slot=held.get(room)??0;held.set(room,slot+1);return {key:look.masked?this.maskedKey(d.key):d.key,room,slot,count:devices.filter(o=>o.room===d.room).length,color:look.masked?MASKED_TONE:d.tone,opacity:look.opacity*(d.stale?.5:1)};}),look.motion);
      const fixtures=this.scene.fixtures(...this.fixtureStates(floors));
      // Labels change size when sensor values or the mode changes, even if the camera stays still.
      const previous=changed.get('hass') as Hass|undefined;
      const readings=changed.has('hass')&&rooms.some(([,r])=>r.entityIds?.some(id=>previous?.states[id]!==this.hass?.states[id]));
      if(recoloured||styled||fixtures||beacons||readings||changed.has('nearby')||changed.has('mode')||changed.has('plan')||changed.has('floor')||changed.has('equipment')||changed.has('equipmentFilter')||changed.has('hass'))this.scene.render();
    }
  }
  /** The Studio brings a room into view, as if it had been touched on the plan. */
  showRoom(id:string){this.focusOn(id);}
  /** The Studio opens a floor, or shows them all for ''. */
  showLevel(id:string){if(id?this.stacked||this.currentFloor?.id!==id:!this.stacked)if(id)void this.openFloor(id);else this.showHouse();else if(this.selected)this.close();}
  showWalls(walls:boolean){this.walls=walls;}
  /** Whether the floors are seen together. */
  get whole(){return this.stacked;}
  /** The floor shown alone; empty when the whole house is. */
  get level(){return this.stacked?'':this.currentFloor?.id??'';}
  /** The outline of the room chosen, the handles of its corners and the tape measure, over the picture: they follow the camera. */
  private ink(){
    const floor=this.currentFloor,scene=this.scene,svg=this.renderRoot.querySelector('.ink');if(!floor||!scene||!svg)return;
    const y=floor.elevation+.02,at=(points:readonly Point[])=>scene.screen(points.map(([x,z])=>[x,y,z] as const));
    const line=(points:readonly Point[],closed=true)=>{const seen=at(points);return seen.length&&seen.every(p=>p.visible)?`M${seen.map(p=>`${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L')}${closed?'Z':''}`:'';};
    const rooms=this.pulled?.rooms??floor.rooms,index=this.stacked?-1:rooms.findIndex(r=>r.id===this.selected),aligned=index<0?[]:alignRooms(rooms),room=aligned[index],set=(name:string,d:string)=>svg.querySelector(`.${name}`)!.setAttribute('d',d);
    const wall=this.arranging?.wall,side=room&&wall!==undefined&&room.polygon[wall]?outline([room.polygon[wall]!,room.polygon[(wall+1)%room.polygon.length]!],room.arcs?[room.arcs[wall]??0,0]:undefined):[];
    set('room',room?line(roomOutline(room)):'');set('wall',line(side,false));
    set('near',this.pulled?.rooms?aligned.filter((r,i)=>i!==index&&rooms[i]!==floor.rooms[i]).map(r=>line(roomOutline(r))).join(''):'');
    set('tape',this.taped.length>1?line(this.taped,false):'');
    const seen=room?at(room.polygon):[];
    this.renderRoot.querySelectorAll<HTMLElement>('.corner').forEach((handle,i)=>{const p=seen[i];handle.style.visibility=p?.visible?'visible':'hidden';if(p)handle.style.transform=`translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`;});
    const reading=this.renderRoot.querySelector<HTMLElement>('.reading-tape');if(!reading)return;
    const metres=(n:number)=>tr('{n} m',{n:new Intl.NumberFormat(locale(),{minimumFractionDigits:2,maximumFractionDigits:2}).format(n)});
    const pulled=this.pulled?.to&&room?room:undefined,size=pulled&&roomSize(pulled),[a,b]=this.taped,spot=pulled?seen[this.pulled!.index]:a&&at([b?[(a[0]+b[0])/2,(a[1]+b[1])/2]:a])[0];
    reading.style.visibility=spot?.visible&&(size||b)?'visible':'hidden';
    if(!spot)return;
    reading.textContent=size?`${metres(size.width)} × ${metres(size.depth)}`:a&&b?metres(Math.hypot(a[0]-b[0],a[1]-b[1])):'';
    const {width,height}=this.renderRoot.querySelector('.stage')!.getBoundingClientRect(),half=reading.offsetWidth/2+8;
    reading.style.transform=`translate(${Math.min(width-half,Math.max(half,spot.x)).toFixed(1)}px,${Math.min(height-20,Math.max(24,spot.y-34)).toFixed(1)}px) translate(-50%,-50%)`;
  }
  private tape=(point:Point)=>{const floor=this.currentFloor;if(!floor)return;const at=catchWall(floor.rooms,point);this.taped=this.taped.length===1?[...this.taped,at]:[at];};
  private pull=(e:PointerEvent,index:number)=>{
    const floor=this.currentFloor,room=this.room,grab=floor&&this.scene?.ground(e.clientX,e.clientY,floor.elevation);
    if(e.button||!floor||!room||!grab||this.pulled)return;
    e.preventDefault();(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    this.pulled={index,pointer:e.pointerId,from:room.polygon[index]!,grab};
  };
  private pulling=(e:PointerEvent)=>{
    const held=this.pulled,floor=this.currentFloor,at=held?.pointer===e.pointerId&&floor?this.scene?.ground(e.clientX,e.clientY,floor.elevation):undefined;
    if(!held||!at||!floor)return;
    const to:Point=[held.from[0]+at[0]-held.grab[0],held.from[1]+at[1]-held.grab[1]],outlines=moveCorner(floor.rooms,this.selected,held.index,to);
    // Where the room would lose its shape, the corner waits at the last place it could go.
    if(outlines){held.to=to;held.rooms=floor.rooms.map(r=>outlines.has(r.id)?{...r,polygon:outlines.get(r.id)!}:r);this.ink();}
  };
  private letGo=(e:PointerEvent)=>{
    const held=this.pulled;if(held?.pointer!==e.pointerId)return;
    this.pulled=undefined;
    if(held.to&&e.type==='pointerup')this.dispatchEvent(new CustomEvent('corner-drop',{detail:{roomId:this.selected,index:held.index,to:held.to}}));
    this.ink();
  };
  private nudge(e:KeyboardEvent,index:number){
    const step=({ArrowLeft:[-.05,0],ArrowRight:[.05,0],ArrowUp:[0,-.05],ArrowDown:[0,.05]} as Record<string,Point>)[e.key],from=this.room?.polygon[index];if(!step||!from)return;
    e.preventDefault();e.stopPropagation();this.dispatchEvent(new CustomEvent('corner-drop',{detail:{roomId:this.selected,index,to:[from[0]+step[0],from[1]+step[1]],exact:true}}));
  }
  private inkLayer(){
    const room=this.stacked||this.locked||this.measuring||this.placing||this.arranging?.what!=='room'?undefined:this.room;
    return html`<svg class="ink" aria-hidden="true"><path class="near"/><path class="room"/><path class="wall"/><path class="tape"/></svg>
      ${room?.polygon.map((_,i)=>html`<button class="corner" aria-label=${tr('Coin {n} de {name}',{n:i+1,name:room.name})} title=${tr('Glissez ce coin pour agrandir ou réduire la pièce')} @pointerdown=${(e:PointerEvent)=>this.pull(e,i)} @pointermove=${this.pulling} @pointerup=${this.letGo} @pointercancel=${this.letGo} @keydown=${(e:KeyboardEvent)=>this.nudge(e,i)}></button>`)}
      <output class="reading-tape"></output>
      ${this.measuring?html`<div class="picking glass" role="status"><span>${this.stacked?tr('Ouvrez un niveau pour mesurer'):this.taped.length>1?tr('Touchez un autre point pour recommencer'):tr('Touchez deux points du plan')}</span><button @click=${()=>this.dispatchEvent(new CustomEvent('measure-end'))}>${tr('Terminer')}</button></div>`:nothing}`;
  }
  /** The room arranged, while it is on screen. */
  private get arrangedRoom(){const a=this.placing?undefined:this.arranging;return a&&!this.stacked&&this.currentFloor?.id===a.floorId?this.currentFloor.rooms.find(r=>r.id===a.roomId):undefined;}
  /** Hands what is arranged in the room to the scene, which moves it and gives back where it is let go. */
  private arrangeRoom(){
    const wanted=this.arranging,floor=this.currentFloor,room=this.arrangedRoom;
    this.toggleAttribute('arranging',!!room);
    if(!this.scene)return;
    if(!wanted||!floor||!room){this.scene.arrange();return;}
    const tell=(type:string,detail:object)=>this.dispatchEvent(new CustomEvent(type,{detail:{roomId:room.id,...detail}}));
    const index=floor.rooms.indexOf(room),all=wanted.what==='room',ring=all||wanted.what==='openings'?roomOutline(alignRooms(floor.rooms)[index]!):[];
    this.scene.arrange({room:this.roomKey(floor,room),selected:wanted.selected,turn:degrees=>turned(room,degrees),
      ...(wanted.what==='furniture'?{}:{fixtures:all?[...this.movableFixtures(floor,room,'openings',ring),...this.movableFixtures(floor,room,'media',ring)]:this.movableFixtures(floor,room,wanted.what as ArrangedList,ring)}),
      ...(all?{furniture:true,locked:this.locked,wall:(at:Point)=>{const near=nearestSide(room,at);if(near.distance>.32)return false;tell('wall-select',{side:near.side});return true;}}:{}),
      slide:(piece,to)=>{
        const [list,id]=splitRef(piece.id);
        if(list==='openings'){
          const opening=room.openings?.find(o=>o.id===id),wall=opening&&slideOpening(room,opening,to),shown=wall&&this.sceneOpenings(floor,{...room,openings:[{...opening,...wall}]},ring)[0];
          if(!shown)return undefined;
          this.slid=wall;return {at:shown.center,rotation:Math.atan2(shown.tangent[1],shown.tangent[0])*180/Math.PI};
        }
        if(list==='media'){const at=slideMedia(room,room.media?.find(m=>m.id===id)?.kind??'speaker',to);return at&&{at,rotation:mediaRotation(room,at)};}
        const {width,depth,rotation}=piece,item={id,kind:'other' as const,width,depth,rotation,at:piece.at},at=slide(room,item,to)??(stands(room,item)||!insideRoom(room,to)?undefined:to);
        return at&&{at};
      },
      select:id=>tell('furniture-select',{id}),drop:(id,at,rotation)=>tell('furniture-drop',{id,at,rotation,wall:this.slid})});
  }
  /** Where on its wall the door or the window being slid now is. */
  private slid?:{side:number;at:number};
  /** The doors and windows of a room, or its players and laundry, as they can be moved; stacked machines go together. */
  private movableFixtures(floor:SpatialFloor,room:SpatialRoom,what:ArrangedList,ring:Point[]):MovableFixture[]{
    if(what==='openings')return (room.openings??[]).flatMap(opening=>this.sceneOpenings(floor,{...room,openings:[opening]},ring).map(o=>({id:`openings:${opening.id}`,keys:[o.key],at:o.center,rotation:Math.atan2(o.tangent[1],o.tangent[0])*180/Math.PI,elevation:o.sill,width:o.width,depth:.2,height:o.height,turns:false,bar:true})));
    const media=(room.media??[]).map(item=>{const [width,depth]=MEDIA_SIZES[item.kind];return {id:`media:${item.id}`,keys:[this.mediaKey(floor,room,item.id)],at:item.at,rotation:mediaRotation(room,item.at),elevation:0,width,depth,height:item.kind==='tv'?1.45:.95,turns:false};});
    const machines=room.laundry??[],under=(item:SpatialLaundry)=>{let base=item;for(let i=0;i<machines.length;i++)base=machines.find(m=>m.id===base.stackedOn)??base;return base;};
    return [...media,...machines.filter(item=>under(item)===item).map(item=>{
      const pile=machines.filter(m=>under(m)===item).sort((a,b)=>Number(b===item)-Number(a===item)),{elevation}=laundryPlacement(room,item);
      return {id:`laundry:${item.id}`,keys:pile.map(m=>`${this.roomKey(floor,room)}|laundry|placed:${m.id}`),at:item.at,rotation:-(item.rotation??0),elevation,width:item.width??.6,depth:item.depth??.65,height:Math.max(...pile.map(m=>laundryPlacement(room,m).elevation+(m.height??.85)))-elevation};
    })];
  }
  /** What can be done with the piece chosen, over the plan. */
  private arrangeBar(){
    const a=this.arranging;if(!a||!this.arrangedRoom)return nothing;
    if(a.what==='room'&&!a.selected&&!a.undo)return nothing;
    const act=(what:string)=>this.dispatchEvent(new CustomEvent('furniture-act',{detail:{what}}));
    return html`<div class="picking arrange glass" role="toolbar" aria-label=${tr(a.what==='furniture'?'Ranger les meubles':'Déplacer au doigt')}><span role="status">${a.selected?a.name:tr(a.what==='room'?'Déplacé':a.what==='furniture'?'Glissez un meuble pour le déplacer':a.what==='openings'?'Glissez une porte ou une fenêtre le long des murs':'Glissez un appareil pour le déplacer')}</span>
      ${a.selected&&a.turns?html`<button aria-label=${tr('Tourner {name}',{name:a.name})} title=${tr('Tourner d’un quart de tour · ou glissez le point de l’anneau')} @click=${()=>act('turn')}>${tr('Tourner')}</button>`:nothing}
      ${a.selected?html`<button aria-label=${tr('Retirer {name}',{name:a.name})} @click=${()=>act('remove')}>${tr('Retirer')}</button>`:nothing}
      ${a.undo?html`<button @click=${()=>act('undo')}>${tr('Annuler#undo')}</button>`:nothing}</div>`;
  }
  private arrive(){
    if(!this.birth||!this.scene)return;
    this.scene.setFlowMotion(!this.calm);
    // Once only, even when the plan is drawn again meanwhile.
    this.birth='';this.comeAgain();
    this.dispatchEvent(new CustomEvent('plan-birth',{bubbles:true,composed:true}));
  }
  private comeAgain(){if(this.scene?.birth(()=>this.removeAttribute('arriving')))this.setAttribute('arriving','');}
  /** Lets a scene that just ran pass through the hologram, over the rooms of the devices it set. */
  playScene(entities:readonly string[],color:string){
    const ids=new Set(entities);
    return this.scene?.playWave(this.shownFloors.flatMap(f=>f.rooms.filter(r=>roomEntityIds(r).some(id=>ids.has(id))).map(r=>this.roomKey(f,r))),color)??false;
  }
  /**
   * The floor as drawn: neighbouring rooms brought onto the wall they share (the saved plan is unchanged). Every floor of the
   * house when none is chosen, apart from each other; coming back from the floor `from`, the camera draws back from it.
   */
  private draw(reset=true, from?: string) {
    // Curved walls are drawn as the walls follow them; the floors and their halos take the same outline, kept short enough for the GPU.
    const level=(floor:SpatialFloor):SceneLevel=>{
      const aligned=alignRooms(floor.rooms),rooms=aligned.map(r=>({...r,id:this.roomKey(floor,r)}));
      const drawn=rooms.map(({arcs:_,...room})=>({...room,polygon:roomOutline(rooms.find(r=>r.id===room.id)!,64)}));
      // Doors and windows are placed on the room as saved, then onto its wall as drawn.
      const openings=floor.rooms.flatMap((room,i)=>this.sceneOpenings(floor,room,roomOutline(aligned[i]!)));
      const media=floor.rooms.flatMap(room=>this.sceneMedia(floor,room));
      const laundry=floor.rooms.flatMap(room=>this.sceneLaundry(floor,room));
      const furniture=floor.rooms.flatMap(room=>(room.furniture??[]).map(({id,kind,at,rotation=0,elevation=0,...size})=>({id:`furniture:${id}`,room:this.roomKey(floor,room),kind,at,rotation,elevation,width:size.width??FURNITURE_SIZES[kind].width,depth:size.depth??FURNITURE_SIZES[kind].depth,height:size.height??FURNITURE_SIZES[kind].height})));
      return {floor:{...floor,rooms:drawn},segments:wallSegments(rooms),openings,media,laundry,furniture};
    };
    if(!this.scene||!this.currentFloor) return;
    this.drawnGeometry=this.geometry();this.drawnContent=this.content();this.drawnRooms=this.roomNames();
    const open=this.stacked?'':this.currentFloor.id,placed=this.lifted||this.gathered&&this.stacked?gatherFloors(this.plan!.floors):this.stacked?stackFloors(this.plan!.floors):[this.currentFloor];
    this.scene.setFloors(placed.filter(f=>!open||f.id===open).map(level), this.walls, reset, this.topView, this.hologram);
    // The plan opens on the view saved for this floor, the one Recentrer brings back.
    const view=reset?this.savedView:undefined;
    if(view){this.topView=view.top;this.scene.show(view);}
    else if(reset&&from&&this.stacked&&!this.lifted)this.scene.rise(from);
  }
  private openingKey(floor: SpatialFloor, room: SpatialRoom, opening: SpatialOpening) { return `${this.roomKey(floor,room)}|opening|${opening.id}`; }
  private mediaKey(floor: SpatialFloor, room: SpatialRoom, id: string) { return `${this.roomKey(floor,room)}|media|${id}`; }
  /** The doors and windows of a room, on the walls of `ring`, its outline as drawn; its covers with the way each one hangs. */
  private sceneOpenings(floor: SpatialFloor, room: SpatialRoom, ring: Point[]): SceneOpening[] {
    const states=this.hass?.states??{};
    return (room.openings??[]).flatMap(opening=>{
      const placed=openingPlacement(room,opening);
      if(!placed) return [];
      const near=nearestSide({polygon:ring},placed.center),a=ring[near.side]!,b=ring[(near.side+1)%ring.length]!;
      const center:Point=near.distance<.35?[a[0]+(b[0]-a[0])*near.t,a[1]+(b[1]-a[1])*near.t]:placed.center;
      const covers=(opening.entityIds??[]).filter(id=>id.startsWith('cover.')).map(id=>({id,style:coverStyle(states[id])}));
      return [{key:this.openingKey(floor,room,opening),room:this.roomKey(floor,room),kind:opening.kind,center,tangent:placed.tangent,inward:placed.inward,width:placed.width,height:placed.height,sill:placed.sill,thickness:placed.thickness,covers}];
    });
  }
  /** Televisions and speakers of a room; a television faces the room from its nearest wall. */
  private sceneMedia(floor: SpatialFloor, room: SpatialRoom): SceneMedia[] {
    return (room.media??[]).map(item=>{
      const near=nearestSide(room,item.at);
      return {key:this.mediaKey(floor,room,item.id),room:this.roomKey(floor,room),kind:item.kind,at:item.at,facing:wallFrame(room,near.side,near.t).inward};
    });
  }
  /** How the doors, windows and players of `floors` are now: open or closed, covers up or down, players off, on or playing. */
  private fixtureStates(floors: SpatialFloor[]): [Map<string,OpeningState>,Map<string,MediaState>,Map<string,LaundryState>] {
    const states=this.hass?.states??{},openings=new Map<string,OpeningState>(),media=new Map<string,MediaState>(),laundry=new Map<string,LaundryState>();
    for(const floor of floors)for(const room of floor.rooms){
      for(const opening of room.openings??[]){
        const ids=opening.entityIds??[];
        openings.set(this.openingKey(floor,room,opening),{open:this.isOpen(opening),covers:Object.fromEntries(ids.filter(id=>id.startsWith('cover.')).map(id=>[id,coverClosed(states[id])]))});
      }
      for(const item of room.media??[]){
        const state=item.entityId?states[item.entityId]:undefined;
        media.set(this.mediaKey(floor,room,item.id),{on:mediaOn(state),playing:mediaPlaying(state),...(this.hologram&&item.entityId&&mediaPlaying(state)?{art:this.art?.(item.entityId)}:{})});
      }
      for(const unit of this.laundryForRoom(room))laundry.set(`${this.roomKey(floor,room)}|laundry|${unit.key}`,{running:this.laundryInfo(unit).running});
    }
    return [openings,media,laundry];
  }
  /** A door or a window is open when one of its contact sensors says so. */
  private isOpen(opening: SpatialOpening) {
    return (opening.entityIds??[]).some(id=>id.startsWith('binary_sensor.')&&this.hass?.states[id]?.state==='on');
  }
  private handTool(hand:boolean){
    this.hand=hand;this.scene?.setHand(hand);
    try{localStorage.setItem('mp-glass.plan-hand',hand?'1':'0');}catch{/* Storage blocked: for this page only. */}
  }
  /** The sun on its way over the house. Alone on the page it can be taken by hand, to see the light of another hour. */
  private sunHandle(sun: PlanSun){
    const kind=`sun ${sun.now.elevation<-.8?'moon':sun.now.elevation<9?'low':''}`,style=`--clear:${(.45+.55*sun.clear).toFixed(2)};--shine:${(.2+.8*sun.clear).toFixed(2)}`;
    if(!this.stage||!this.sunHour)return html`<i class=${kind} style=${style}><i></i></i>`;
    const {hour,hint,text}=this.sunHour,tell=(value:number,done=false)=>this.dispatchEvent(new CustomEvent('sun-hour',{detail:{hour:value,done}}));
    return html`<button class=${kind} style=${style} role="slider" aria-label=${tr('Position du soleil')} aria-valuemin="0" aria-valuemax="24" aria-valuenow=${hour.toFixed(2)} aria-valuetext=${text} ?data-hint=${hint}
      @pointerdown=${(e:PointerEvent)=>{const el=e.currentTarget as HTMLElement,box=el.getBoundingClientRect();el.setPointerCapture(e.pointerId);this.sunHeld=[box.left+box.width/2-e.clientX,box.top+box.height/2-e.clientY];}}
      @pointermove=${(e:PointerEvent)=>{if(!this.sunHeld)return;const frame=this.renderRoot.querySelector('.stage')!.getBoundingClientRect(),at=this.scene?.sunNear(e.clientX+this.sunHeld[0]-frame.left,e.clientY+this.sunHeld[1]-frame.top);if(at!==undefined)tell(at/4);}}
      @pointerup=${()=>{this.sunHeld=undefined;tell(hour,true);}} @pointercancel=${()=>{this.sunHeld=undefined;tell(hour,true);}}
      @keydown=${(e:KeyboardEvent)=>{const d=e.key==='ArrowRight'||e.key==='ArrowUp'?.25:e.key==='ArrowLeft'||e.key==='ArrowDown'?-.25:0;if(!d)return;e.preventDefault();tell((hour+d+24)%24,true);}}><i></i><span>${tr('Déplace le soleil')}</span></button>`;
  }
  private sunHeld?:[number,number];
  /** Touching the plan selects a room, or on the whole house opens the floor touched. */
  private touch(room: string, floor: string) {
    if(this.stacked) void this.openFloor(floor); else this.select(room);
  }
  /** Boxes the floating controls take up on the stage, which labels keep clear of. */
  private occupied(frame: DOMRect) {
    // In the Studio, the levels stand over the house and its tools under it.
    const bands=this.workshop&&this.stage?[{left:0,right:frame.width,top:0,bottom:this.stage.top-14},{left:0,right:frame.width,top:frame.height-this.stage.bottom+12,bottom:frame.height}]:[];
    return bands.concat(Array.from(this.renderRoot.querySelectorAll<HTMLElement>(`.rail,.floor-tag,.floors,.modes,.legend,.hint:not([hidden]),.deck,.lift .way${this.stage?.lift==='named'?',.lift .tell':''}`)).map(el=>{
      const r=el.getBoundingClientRect();return {left:r.left-frame.left-3,right:r.right-frame.left+3,top:r.top-frame.top-3,bottom:r.bottom-frame.top+3};
    }));
  }
  /** Room labels follow the camera; the selected one first, overlapping ones hidden. On the whole house, floor labels instead. */
  private place(positions: Map<string,{x:number;y:number;visible:boolean}>, levels: LevelProjection) {
    const stage=this.renderRoot.querySelector<HTMLElement>('.stage')!,frame=stage.getBoundingClientRect(),resting=this.dream!==undefined,occupied=resting?[]:this.occupied(frame);
    // On a narrow stage the floors of the house stand between their labels and the controls; the plan then comes back here, drawn again.
    const aside=this.stacked&&frame.width<(this.gathered?1000:NARROW)?Array.from(this.renderRoot.querySelectorAll<HTMLElement>('[data-floor]'),l=>l.offsetWidth):[];
    const rail=this.renderRoot.querySelector<HTMLElement>('.rail')?.offsetWidth??0;
    // There, the floors stand between the tabs of the floors (and the hint) above and the ambiances below, where their labels can be read.
    const [top,bottom]=aside.length?this.bands(frame).map(v=>Math.max(v,this.gathered?12:0)) as [number,number]:[0,0];
    const kept=this.stage;
    if(kept?this.scene?.reserve(kept.left,kept.right,kept.top,kept.bottom):this.scene?.reserve(aside.length?Math.max(...aside)+(this.gathered?3.2:2)*LABEL_GAP:0,aside.length?(this.gathered&&frame.width<700&&(frame.height>520||!rail)?28:rail+LABEL_GAP):0,top,bottom)) return;
    if(this.workshop)this.ink();
    const sunEl=this.renderRoot.querySelector<HTMLElement>('.sun'),at=sunEl&&this.scene?.sunAt();
    if(sunEl&&!at)sunEl.toggleAttribute('hidden',true);
    if(sunEl&&at){
      // Around the whole house it always shows, at the edge of the page if need be; beside a room only where it is.
      const out=at.x<0||at.x>frame.width||at.y<0||at.y>frame.height;
      sunEl.style.transform=`translate(${Math.min(frame.width-34,Math.max(34,at.x)).toFixed(1)}px,${Math.min(frame.height-34,Math.max(34,at.y)).toFixed(1)}px)`;
      {const W=100,slim=frame.width<700,free=([['ne',-8,-46],['nw',8-W,-46],['se',-8,24],['sw',8-W,24]] as const).find(([,dx,dy])=>{const x=at.x+dx,y=at.y+dy;return x>8&&x+W<frame.width-(slim?6:64)&&y>8&&!(x<370&&y<(slim?290:215))&&!this.scene!.hides(x-4,y-3,W+8,24)&&![...positions.values()].some(p=>p.visible&&Math.abs(p.x-x-W/2)<W/2+60&&Math.abs(p.y-y-9)<28);});sunEl.dataset.at=free?.[0]??'';}
      sunEl.toggleAttribute('hidden',out&&(!!this.selected||!at.near));
    }
    // No name shows while the house rests.
    if(resting)return;
    if(this.stage)this.dispatchEvent(new CustomEvent('plan-drawn',{bubbles:true,composed:true}));
    if(this.lifted&&this.stacked)return;
    if(this.stacked){this.placeLevels(levels,frame,occupied);return;}
    const labels=new Map(Array.from(this.renderRoot.querySelectorAll<HTMLElement>('[data-room]')).map(el=>[el.dataset.room!,el]));
    const ordered=[...positions].sort(([a],[b])=>a===this.selected?-1:b===this.selected?1:0);
    for (const [id, position] of ordered) {
      const label=labels.get(id);
      if(!label) continue;
      const box={left:position.x-label.offsetWidth/2-1,right:position.x+label.offsetWidth/2+1,top:position.y-label.offsetHeight/2-1,bottom:position.y+label.offsetHeight/2+1};
      const visible=position.visible&&box.left>=0&&box.right<=frame.width&&box.top>=0&&box.bottom<=frame.height&&!occupied.some(b=>box.left<b.right&&box.right>b.left&&box.top<b.bottom&&box.bottom>b.top);
      if(visible)occupied.push(box);
      label.style.left=`${position.x}px`;label.style.top=`${position.y}px`;label.style.visibility=visible?'visible':'hidden';
    }
  }
  /** Height the controls take at the top of the stage (tabs of the floors, hint) and at its bottom (ambiances and their legend). */
  private bands(frame: DOMRect): [number,number] {
    // Alone on the page, the page says what it keeps.
    if(this.stage)return [this.stage.top,this.stage.bottom] as const;
    const boxes=(selector:string)=>Array.from(this.renderRoot.querySelectorAll<HTMLElement>(selector)).filter(el=>!el.hidden&&el.offsetParent).map(el=>el.getBoundingClientRect());
    const top=Math.max(0,...boxes('.floors,.hint').map(r=>r.bottom-frame.top+LABEL_GAP));
    const bottom=Math.max(0,...boxes('.modes,.legend').map(r=>frame.bottom-r.top+LABEL_GAP));
    return [top,bottom];
  }
  /**
   * A floor's label stands beside the floor, on its left, else on its right. When neither side has room (a phone), it keeps to
   * the edge with more room, over the floor. Labels never cover one another nor the controls above and below the house.
   */
  private placeLevels(levels: LevelProjection, frame: DOMRect, occupied: {left:number;right:number;top:number;bottom:number}[]) {
    type Box=(typeof occupied)[number];
    const overlap=(a:Box,b:Box)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
    const labels=Array.from(this.renderRoot.querySelectorAll<HTMLButtonElement>('[data-floor]')).flatMap(label=>{
      const position=levels.get(label.dataset.floor!);
      return position?[{label,position,width:label.offsetWidth,height:label.offsetHeight,x:0,y:position.y}]:[];
    }).sort((a,b)=>a.position.y-b.position.y);
    for(const l of labels){
      const half=l.width/2+3,box=(x:number):Box=>({left:x-half,right:x+half,top:l.y-l.height/2-3,bottom:l.y+l.height/2+3});
      const left=this.gathered?Math.min(...labels.map(o=>o.position.left))-LABEL_GAP-Math.max(...labels.map(o=>o.width))+l.width/2:l.position.left-LABEL_GAP-l.width/2,right=l.position.right+LABEL_GAP+l.width/2;
      l.x=[left,right].find(x=>x-half>=0&&x+half<=frame.width&&!occupied.some(o=>overlap(box(x),o)))
        ??Math.min(Math.max(l.position.left>frame.width-l.position.right?left:right,half),frame.width-half);
    }
    // One above the other in the order of the floors, each as near its floor as the others let it, between the controls above and below.
    const [top,bottom]=this.bands(frame),space=6,gap=(a:typeof labels[number],b:typeof labels[number])=>(a.height+b.height)/2+space;
    const down=()=>{for(let i=1;i<labels.length;i++)labels[i]!.y=Math.max(labels[i]!.y,labels[i-1]!.y+gap(labels[i-1]!,labels[i]!));};
    const up=()=>{for(let i=labels.length-2;i>=0;i--)labels[i]!.y=Math.min(labels[i]!.y,labels[i+1]!.y-gap(labels[i]!,labels[i+1]!));};
    const first=labels[0],last=labels.at(-1);
    if(first)first.y=Math.max(first.y,top+first.height/2);
    down();
    if(last&&last.y+last.height/2>frame.height-bottom){last.y=frame.height-bottom-last.height/2;up();}
    // Too many to fit between the controls: the top one stays under those above, the others follow it down.
    if(first&&first.y-first.height/2<top){first.y=top+first.height/2;down();}
    for(const l of labels){
      l.label.style.left=`${l.x}px`;l.label.style.top=`${l.y}px`;
      l.label.style.visibility=l.position.visible&&l.y-l.height/2>=0&&l.y+l.height/2<=frame.height?'visible':'hidden';
    }
  }
  /** The tracked devices of the floors shown, each in the room of its receiver. A preview, a banner and the screensaver keep them off. */
  private locate() {
    clearTimeout(this.followTimer);
    const states=this.hass?.states??{},off=this.preview||this.quiet;
    // Home Assistant drops the attributes of an unavailable entity: what is still held keeps the devices on the plan meanwhile.
    const known=!off&&(hasNearby(states,this.hiddenEntities)||this.follower.holding);
    const look=this.presenceLook=presenceSettings(this.presence,this.screenPresence,known&&inAudience(this.presence?.audience??'all',this.hass?.user,states));
    this.trackable=known&&look.enabled;
    // An open history would still say whose device it is.
    if((look.masked||!look.enabled)&&this.detail&&states[this.detail]?.attributes.suivi==='a_proximite')this.detail='';
    // The Studio's preview (`sketch`) shows what the home gets, whatever this browser hides on its own plan.
    if(!this.trackable||!(this.nearby||this.hasAttribute('sketch'))||this.placing||this.workshop){this.placedDevices=[];this.everyDevice=[];return;}
    const followed=this.follower.follow(chosenDevices(states,look,this.hiddenEntities),states,look.settle,Date.now());
    if(this.follower.wake!==undefined&&this.isConnected)this.followTimer=window.setTimeout(()=>this.requestUpdate(),Math.max(50,this.follower.wake-Date.now()));
    // Rooms are looked up in the whole house: a name found on two floors stays ambiguous when one of them is shown alone.
    const shown=new Set(this.shownFloors);
    this.everyDevice=placeNearby(this.plan?.floors??[],presences(followed,look,states),look.receivers);
    this.placedDevices=this.everyDevice.filter(d=>shown.has(d.floor));
  }
  /** Bubbles follow the tips of their beacons, apart when they meet, and above the name of the room they stand in. */
  private placeBeacons(tips: Map<string,{x:number;y:number;visible:boolean}>, rooms: Map<string,{x:number;y:number;visible:boolean}>) {
    const stage=this.renderRoot.querySelector<HTMLElement>('.stage'),bubbles=Array.from(this.renderRoot.querySelectorAll<HTMLElement>('[data-beacon]'));
    if(!stage||!bubbles.length)return;
    const width=stage.clientWidth,height=stage.clientHeight,placed:{bubble:HTMLElement;x:number;y:number;w:number;h:number}[]=[];
    const names=this.stacked?new Map<string,HTMLElement>():new Map(Array.from(this.renderRoot.querySelectorAll<HTMLElement>('[data-room]')).map(el=>[el.dataset.room!,el]));
    for(const bubble of bubbles){
      const tip=tips.get(bubble.dataset.beacon!),w=bubble.offsetWidth,h=bubble.offsetHeight;
      if(!tip?.visible){bubble.style.visibility='hidden';continue;}
      const {x}=tip;let {y}=tip;
      // The camera above the house brings a beacon and the name of its room to the same place.
      for(const [id,at] of rooms){
        const name=names.get(id);
        if(name&&name.style.visibility!=='hidden'&&Math.abs(at.x-x)<(name.offsetWidth+w)/2&&Math.abs(at.y-y)<(name.offsetHeight+h)/2+2)y=at.y-(name.offsetHeight+h)/2-2;
      }
      placed.push({bubble,x,y,w,h});
    }
    // Two that meet part by as little as they can, each on its own side, so neither ends up over another room.
    for(let round=0;round<4;round++)for(const [i,a] of placed.entries())for(const b of placed.slice(i+1)){
      const dx=(a.w+b.w)/2+4-Math.abs(a.x-b.x),dy=(a.h+b.h)/2+4-Math.abs(a.y-b.y);
      if(dx<=0||dy<=0)continue;
      if(dx<dy){const push=dx/2*(a.x<=b.x?1:-1);a.x-=push;b.x+=push;}else{const push=dy/2*(a.y<=b.y?1:-1);a.y-=push;b.y+=push;}
    }
    for(const {bubble,x,y,w,h} of placed){
      bubble.style.left=`${x}px`;bubble.style.top=`${y}px`;
      bubble.style.visibility=x-w/2>=0&&x+w/2<=width&&y-h/2>=0&&y+h/2<=height?'visible':'hidden';
    }
  }
  private beaconBubble(device: Presence & PlacedDevice) {
    const {room,distance:measured,of,stale}=device,look=this.presenceLook,masked=look.masked,distance=look.distance==='hidden'?undefined:measured;
    const name=masked?tr(of?'Occupant':'Appareil suivi'):device.name,picture=look.showPhotos?device.picture:undefined,kind=masked?of?'user':'radar':NEARBY_ICONS[device.kind];
    const place=distance===undefined?tr('{name} · {room}',{name,room:room.name}):tr('{name} · {room} · à environ {n} m du récepteur',{name,room:room.name,n:this.format(distance)});
    const label=[place,of&&!masked?tr('d’après l’appareil « {name} »',{name:of}):'',stale?tr('signal ancien, dernière pièce connue'):''].filter(Boolean).join(' · ');
    const far=look.distance==='marker'&&distance!==undefined?html`<span class="far">${tr('≈ {n} m',{n:this.format(distance)})}</span>`:nothing;
    return keyed(device.key,html`<button class=${`beacon ${look.showNames||far!==nothing?'':'bare'}`} style=${`visibility:hidden;--tone:${masked?MASKED_TONE:device.tone};--size:${look.size};--strength:${look.opacity*(stale?.6:1)}`} data-beacon=${masked?this.maskedKey(device.key):device.key} ?data-stale=${!!stale} aria-label=${label} title=${label} aria-disabled=${masked} @click=${()=>{if(!masked)this.moreInfo(device.id);}}>
      <span class="face">${picture?html`<img src=${picture} alt="">`:mpIcon(kind,Math.round(17*look.size))}</span>${picture?html`<span class="kind">${mpIcon(kind,10)}</span>`:nothing}${look.showNames?html`<span class="who">${name}</span>`:nothing}${far}</button>`);
  }
  /** A marker's name in the page, telling nothing of whose it is. */
  private maskedKeys=new Map<string,string>();
  private maskedKey(key:string){let id=this.maskedKeys.get(key);if(!id)this.maskedKeys.set(key,id=`masked-${this.maskedKeys.size+1}`);return id;}
  private toggleNearby=()=>{
    this.nearby=!this.nearby;
    try{localStorage.setItem('mp-glass.plan-nearby',this.nearby?'1':'0');}catch{/* Storage blocked: for this page only. */}
  };
  private litRooms(floor: SpatialFloor) {
    return new Set(floor.rooms.filter(r=>r.entityIds?.some(id=>id.startsWith('light.')&&this.hass?.states[id]?.state==='on')).map(r=>r.id));
  }
  private select(id: string) {
    if(!this.currentFloor?.rooms.some(r=>r.id===id)) return;
    this.closeEquipment();this.selected=id; this.error=''; this.engaged=true;
    this.scene?.focus(id);
    // The Studio edits the room touched on the plan.
    this.dispatchEvent(new CustomEvent('room-select',{detail:{floorId:this.currentFloor.id,roomId:id}}));
    void this.updateComplete.then(()=>this.reveal());
  }
  /** The room list scrolls sideways under the plan, and on a phone the room card sits below it: show both for the selected room. */
  private reveal() {
    const behavior=motion();
    const strip=this.renderRoot.querySelector<HTMLElement>('.strip'),chip=strip?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if(strip && chip && strip.scrollWidth>strip.clientWidth){const s=strip.getBoundingClientRect(),c=chip.getBoundingClientRect();if(c.left<s.left+EDGE||c.right>s.right-EDGE)strip.scrollBy({left:c.left-s.left-(s.width-c.width)/2,behavior});}
    const card=this.renderRoot.querySelector<HTMLElement>('.card');
    if(card && card.getBoundingClientRect().top>innerHeight-96) card.scrollIntoView({behavior,block:'nearest'});
  }
  /** The room list stays on one line: fade and arrows mark the ends that hide more rooms. */
  private edges=()=>{
    const rooms=this.renderRoot.querySelector<HTMLElement>('.rooms'),strip=rooms?.querySelector<HTMLElement>('.strip');
    if(!rooms||!strip) return;
    rooms.toggleAttribute('data-before',strip.scrollLeft>1);
    rooms.toggleAttribute('data-after',strip.scrollLeft+strip.clientWidth<strip.scrollWidth-1);
  };
  private scrollRooms(direction: 1|-1) {
    const strip=this.renderRoot.querySelector<HTMLElement>('.strip');
    strip?.scrollBy({left:direction*(strip.clientWidth-2*EDGE),behavior:motion()});
  }
  private close=()=>{ this.selected=''; this.scene?.overview(); this.dispatchEvent(new CustomEvent('room-deselect')); };
  private showFloor(id: string) {
    if(this.selected)this.dispatchEvent(new CustomEvent('room-deselect'));
    this.flight++; this.floor=id; this.selected=''; this.topView=false; this.pointed=''; this.opening='';
    // The Studio edits the floor opened on the plan.
    if(id) this.dispatchEvent(new CustomEvent('floor-select',{detail:{floorId:id}}));
  }
  /** The Studio shows the floors on one another while one of them is being placed. */
  wholeHouse(){if(!this.stacked)this.showHouse();}
  private showHouse=()=>{
    // Already on the whole house, flying into a floor: the flight is called off.
    if(this.stacked&&this.opening) this.recenter();
    this.showFloor(''); this.engaged=true;
  };
  /** Opens a floor; from the whole house, the camera first flies into it. */
  private async openFloor(id: string) {
    if(!this.plan?.floors.some(f=>f.id===id)) return;
    this.engaged=true;
    if(this.stacked&&this.scene&&!this.lifted){
      const flight=++this.flight;
      this.opening=id;
      await this.scene.dive(id);
      if(flight!==this.flight) return;
    }
    this.showFloor(id);
  }
  /** Standard framing of the floor, the one a level without a saved view opens on. */
  private frame() { if(this.topView) this.scene?.top(); else this.scene?.reset(); }
  /** Each floor keeps its own saved view, and the whole house its own. */
  private get viewKey() { return this.stacked ? HOUSE + this.scope : this.currentFloor?.id ?? ''; }
  private get savedView() { return this.preview||this.stage||!this.currentFloor?undefined:this.views[this.viewKey]; }
  private recenter=()=>{
    const view=this.savedView;
    if(!view||!this.scene) { this.frame(); return; }
    this.topView=view.top; this.scene.show(view);
  };
  /** The page's own buttons, when the plan stands alone on it. */
  recentre(){this.topView=false;this.recenter();}
  /** Where the settings of a room act on the stage, in pixels. */
  spots(room:string){
    const at=this.scene?.spots(room);if(!at)return undefined;
    for(const floor of this.shownFloors)for(const r of floor.rooms)if(r.id===room)for(const item of r.media??[]){const p=item.entityId&&this.scene?.mediaAt(this.mediaKey(floor,r,item.id));if(p)at.things[item.entityId!]=p;}
    return at;
  }
  /** Where each room stands in the window, by floor and room; on one floor just above its name, so that both can be read. The page may show the house smaller than it is drawn. */
  anchors(above=42){
    const out=new Map<string,{x:number;y:number}>(),canvas=this.renderRoot.querySelector<HTMLElement>('.canvas'),box=canvas?.getBoundingClientRect(),at=box&&this.scene?.anchors();if(!box||!at)return out;
    const scale=box.width/(canvas!.clientWidth||box.width||1);
    for(const floor of this.shownFloors)for(const room of floor.rooms){const p=at.get(this.roomKey(floor,room));if(p)out.set(`${floor.id}/${room.id}`,{x:box.left+p.x*scale,y:box.top+p.y*scale-(this.stacked?0:above)});}
    return out;
  }
  /** Who the tracked devices place in a room, by name; nothing while names are hidden on this screen. */
  whoIn(room:string){
    return this.peopleOn(d=>d.room.id===room,this.placedDevices);
  }
  /** Who is on a floor, by name, wherever they are on it. */
  private whoOn(floors:SpatialFloor[]){return this.peopleOn(d=>floors.some(f=>f.id===d.floor.id),this.everyDevice);}
  private peopleOn(here:(d:Presence&PlacedDevice)=>boolean,devices:(Presence&PlacedDevice)[]){
    if(this.presenceLook.masked||!this.presenceLook.showNames)return [];
    return [...new Set(devices.filter(d=>here(d)&&!d.stale&&d.person).map(d=>String(this.hass?.states[d.person!]?.attributes.friendly_name??'')).filter(Boolean))];
  }
  seenFromAbove(){this.toggleTop();return this.topView;}
  private toggleTop=()=>{ this.topView=!this.topView; this.frame(); };
  /** Hold Recentrer down (or right-click it) to make the view on screen the one it brings back. */
  private startHold=(e:PointerEvent)=>{
    if(e.button) return;
    clearTimeout(this.hold);
    this.hold=setTimeout(()=>{ this.hold=0; this.ask(); },HOLD) as unknown as number;
  };
  private endHold=()=>{ clearTimeout(this.hold); this.hold=0; };
  private ask=()=>{
    if(this.preview||!this.currentFloor||!this.scene) return;
    this.asked=performance.now(); this.asking=true;
  };
  /** The press that opened the window ends in a click: it must not recentre on its way out. */
  private tapRecenter=()=>{ if(performance.now()-this.asked>AFTER_HOLD) this.recenter(); };
  private saveView=()=>{
    const key=this.viewKey,view=this.scene?.view();
    if(key&&view){ this.views={...this.views,[key]:{...view,top:this.topView}}; writeViews(this.views); }
    this.asking=false;
  };
  private forgetView=()=>{
    const key=this.viewKey;
    if(key){ const rest={...this.views}; delete rest[key]; this.views=rest; writeViews(rest); }
    this.asking=false;
  };
  /** Asks before the view on screen becomes the one this floor, or the whole house, opens on. */
  private askDialog() {
    const saved=!!this.savedView;
    return html`<dialog class="ask" aria-labelledby="ask-title" @close=${()=>{this.asking=false;}}>
      <h3 id="ask-title">${tr('Enregistrer cette vue ?')}</h3>
      <p>${this.stacked?tr('La maison telle qu’elle est cadrée en ce moment — angle, zoom, position — devient la vue de tous les niveaux : le plan s’ouvrira dessus et le bouton Recentrer la rappellera.'):tr('La maison telle qu’elle est cadrée en ce moment — angle, zoom, position — devient la vue de ce niveau : le plan s’ouvrira dessus et le bouton Recentrer la rappellera.')}</p>
      <p>${saved?`${tr('Elle remplace la vue déjà enregistrée.')} `:''}${tr('Cette vue n’est gardée que dans ce navigateur.')}</p>
      ${saved?html`<button class="forget" @click=${this.forgetView}>${tr('Oublier la vue enregistrée')}</button>`:nothing}
      <div class="ask-actions">
        <button @click=${()=>{this.asking=false;}}>${tr('Annuler')}</button>
        <button class="primary" autofocus @click=${this.saveView}>${tr('Enregistrer')}</button>
      </div>
    </dialog>`;
  }
  private format(value: number, digits=1) { return new Intl.NumberFormat(locale(),{maximumFractionDigits:digits}).format(value); }
  private device(id: string, room: SpatialRoom): Device {
    const state=this.hass?.states[id],kind=kindOf(id,state),ready=available(state),on=ready&&state!.state==='on';
    const name=shorten(String(state?.attributes.friendly_name??id),room.name),unit=String(state?.attributes.unit_of_measurement??'');
    const base={id,kind,name,ready,switchable:false,on,dimmable:false};
    if(!ready) return {...base,detail:tr('Indisponible')};
    switch(kind){
      case 'light': return {...base,switchable:['on','off'].includes(state!.state),detail:on?tr('Allumée'):tr('Éteinte'),percent:brightnessPercent(state!.attributes.brightness),dimmable:MPCapabilityEngine.detect(id,state).some(b=>b.capability==='DIM')};
      case 'cover': {
        const percent=coverPosition(state),detail=stateName(COVER_STATES,state!.state);
        return {...base,on:false,percent,value:percent===undefined?undefined:tr('{n} %',{n:this.format(percent,0)}),detail:percent===undefined?tr('{state} · position inconnue',{state:detail}):tr('{state} · {n} % ouvert',{state:detail,n:this.format(percent,0)})};
      }
      case 'climate': {
        const current=numeric(state!.attributes.current_temperature),target=numeric(state!.attributes.temperature);
        return {...base,on:state!.state!=='off',mode:climateActionMode(state)??state!.state,numeric:current,value:current===undefined?undefined:`${this.format(current)} °`,detail:target===undefined?stateName(HVAC,state!.state):tr('{mode} · consigne {n} °',{mode:stateName(HVAC,state!.state),n:this.format(target)})};
      }
      case 'media': {
        const label=stateName(MEDIA_STATES,state!.state),playing=nowPlaying(state);
        return {...base,on:mediaOn(state),switchable:canMedia(state,'turn_on')||canMedia(state,'turn_off'),percent:mediaVolume(state),detail:playing&&['playing','paused'].includes(state!.state)?`${label} · ${playing}`:label};
      }
      case 'opening': return {...base,detail:on?tr('Ouvert'):tr('Fermé')};
      case 'motion': return {...base,detail:on?tr('Présence détectée'):tr('Aucune présence')};
      case 'binary': return {...base,detail:on?tr('Actif'):tr('Inactif')};
      default: {
        const value=numeric(state!.state),label=kind==='temperature'?tr('Température'):kind==='humidity'?tr('Humidité'):tr('Capteur');
        return {...base,on:false,numeric:value,value:value===undefined?state!.state:`${this.format(value)}${unit?` ${unit}`:''}`,detail:this.since(state!)??(plain(name).includes(plain(label))?tr('Capteur'):label)};
      }
    }
  }
  private since(state: HAState) {
    const at=Date.parse(state.last_changed??''),minutes=Math.round((Date.now()-at)/60_000);
    if(!Number.isFinite(minutes)||minutes<0) return undefined;
    if(minutes<1) return tr('Mis à jour à l’instant');
    const relative=new Intl.RelativeTimeFormat(locale(),{numeric:'auto'});
    return tr('Mis à jour {when}',{when:minutes<60?relative.format(-minutes,'minute'):minutes<1440?relative.format(-Math.round(minutes/60),'hour'):relative.format(-Math.round(minutes/1440),'day')});
  }
  /** Only lights placed in the rooms given (one room, or every room of a floor) can be switched from the plan. */
  private async lights(rooms: SpatialRoom[], service: 'turn_on'|'turn_off', ids: string[], data: Record<string,unknown> = {}) {
    const allowed=[...new Set(ids)].filter(id=>id.startsWith('light.')&&rooms.some(r=>r.entityIds?.includes(id))&&available(this.hass?.states[id]));
    if(!this.hass || this.busy || !allowed.length) return;
    this.busy=true; this.error='';
    try { await this.hass.callService('light',service,{...data,entity_id:allowed.length===1?allowed[0]:allowed}); }
    catch { this.error=tr('Commande refusée ou équipement indisponible.'); }
    finally { this.busy=false; }
  }
  private toggle(room: SpatialRoom, id: string) {
    const state=this.hass?.states[id]?.state;
    if(state==='on'||state==='off') void this.lights([room],state==='on'?'turn_off':'turn_on',[id]);
  }
  /** The MP Nexus window of the device, in place of the Home Assistant dialog; the plan keeps the room card open behind it. */
  private moreInfo(entityId: string) { this.detail=entityId; }
  /** Everything a room lets the plan command: its equipment, what is linked to its doors and windows, its televisions and speakers. */
  private roomEntities(room: SpatialRoom) { return new Set(roomEntityIds(room)); }
  private async cover(room:SpatialRoom,id:string,action:CoverAction,position?:number){
    if(!this.hass||this.busy||!id.startsWith('cover.')||!this.roomEntities(room).has(id)||!canCover(this.hass.states[id],action))return;
    const positioned=action==='set_cover_position'||action==='set_cover_tilt_position';
    if(positioned&&(position===undefined||!Number.isFinite(position)||position<0||position>100))return;
    this.busy=true;this.error='';
    try{await this.hass.callService('cover',action,{entity_id:id,...(action==='set_cover_position'?{position}:action==='set_cover_tilt_position'?{tilt_position:position}:{})});}
    catch{this.error=tr('Commande du volet refusée ou équipement indisponible.');}
    finally{this.busy=false;}
  }
  /** Shutters, blinds and curtains of `rooms`, each once: those that move together, never a garage door or a gate. */
  private groupCovers(rooms: SpatialRoom[]) {
    const states=this.hass?.states??{};
    return [...new Set(rooms.flatMap(r=>[...this.roomEntities(r)].filter(id=>id.startsWith('cover.'))))].filter(id=>groupCover(states[id]));
  }
  /** Opens or closes the covers `ids` of `rooms` in one command. */
  private async covers(rooms: SpatialRoom[], action: 'open_cover'|'close_cover', ids: string[]) {
    const allowed=ids.filter(id=>rooms.some(r=>this.roomEntities(r).has(id))&&canCover(this.hass?.states[id],action));
    if(!this.hass||this.busy||!allowed.length) return;
    this.busy=true;this.error='';
    try{await this.hass.callService('cover',action,{entity_id:allowed.length===1?allowed[0]:allowed});}
    catch{this.error=tr('Commande des volets refusée ou équipement indisponible.');}
    finally{this.busy=false;}
  }
  /** Home Assistant feature each media command needs. */
  private static MEDIA_SERVICES:Record<string,Parameters<typeof canMedia>[1]>={turn_on:'turn_on',turn_off:'turn_off',media_play:'play',media_pause:'pause',media_previous_track:'previous_track',media_next_track:'next_track',volume_set:'volume_set',volume_mute:'volume_mute',select_source:'select_source'};
  private async media(room: SpatialRoom, id: string, service: string, data: Record<string,unknown> = {}) {
    const feature=MPSpatialViewer.MEDIA_SERVICES[service];
    if(!this.hass||this.busy||!feature||!id.startsWith('media_player.')||!this.roomEntities(room).has(id)||!canMedia(this.hass.states[id],feature))return;
    this.busy=true;this.error='';
    try{await this.hass.callService('media_player',service,{entity_id:id,...data});}
    catch{this.error=tr('Commande refusée ou lecteur indisponible.');}
    finally{this.busy=false;}
  }
  /**
   * Under a room's name, what its ambiance reads. Climat: its temperature, only when it has a thermometer (— while it is offline).
   * Ouvrants: a door or a window open, and its shutters, those of its doors and windows included. Audio-vidéo: what its television
   * or its speakers play, else whether one is on. Lumières reads nothing: a warm dot beside the name says a light is on.
   */
  private planReadings(room:SpatialRoom,mode:PlanMode){
    const states=this.hass?.states??{};
    if(mode==='climate'){
      const sauna=saunaOf(room,states);
      if(sauna){
        const label=sauna.status==='heating'?tr('En chauffe'):sauna.status==='ready'?tr('Prêt'):tr('À l’arrêt'),live=sauna.status==='heating'||sauna.status==='ready';
        return html`<span class="readings"><span class="reading temp" style=${`--tone:${live?SAUNA_COLOR:'#a8bdca'}`}>${mpIcon('flame',12)}${label}${live&&sauna.current!==undefined?` · ${this.format(sauna.current)} °C`:''}</span></span>`;
      }
      const temperature=this.temperature(room);
      if(!temperature&&!hasThermometer(room,states))return nothing;
      return html`<span class="readings"><span class="reading temp" style=${`--tone:${temperature?temperatureColor(temperature.celsius,this.palette):'#a8bdca'}`} title=${temperature?tr('Température · {id}',{id:temperature.id}):tr('Température indisponible')}>${mpIcon('thermo',12)}${temperature?`${this.format(temperature.value)} ${temperature.unit}`:'—'}</span></span>`;
    }
    if(mode==='openings'){
      const open=roomOpen(room,states),covers=[...this.roomEntities(room)].filter(id=>id.startsWith('cover.'));
      if(!open.length&&!covers.length)return nothing;
      return html`<span class="readings">
        ${open.length?html`<span class="reading ajar" title=${open.map(id=>String(states[id]?.attributes.friendly_name??id)).join(', ')}>${mpIcon('window',12)}<span>${open.length>1?tr('{n} ouvertes',{n:open.length}):tr('Ouverte')}</span></span>`:nothing}
        ${covers.map(id=>{const state=states[id],position=coverPosition(state),name=String(state?.attributes.friendly_name??id);return html`<span class="reading" title=${`${name} · ${!available(state)?tr('Indisponible'):position===undefined?tr('Position inconnue'):tr('{n} % ouvert',{n:this.format(position,0)})}`}><span class="shutter ${position===undefined?'unknown':''}" style=${`--closed:${100-(position??0)}%`} aria-hidden="true"></span><span>${position===undefined?'—':tr('{n} %',{n:this.format(position,0)})}</span></span>`;})}
      </span>`;
    }
    if(mode==='media'){
      const players=roomPlayers(room,states),player=players.find(id=>mediaPlaying(states[id]))??players.find(id=>mediaOn(states[id]));
      if(!player)return nothing;
      const state=states[player]!,playing=mediaPlaying(state),what=nowPlaying(state),text=playing?what??tr('Lecture'):stateName(MEDIA_STATES,state.state);
      return html`<span class="readings"><span class=${`reading ${playing?'media':'player'}`} title=${`${String(state.attributes.friendly_name??player)} · ${playing?text:what?`${text} · ${what}`:text}`}>${mpIcon(mediaIsTv(state)?'tv':'speaker',12)}<span>${text}</span></span></span>`;
    }
    if(mode==='laundry'){
      const units=this.laundryForRoom(room);if(!units.length)return nothing;
      const active=units.map(unit=>({unit,...this.laundryInfo(unit)})).filter(item=>item.running),times=active.map(item=>item.remaining).filter((value):value is string=>!!value);
      const summary=active.length?`${tr('{n} en cours',{n:active.length})}${times.length?` · ${times.join(' · ')}`:''}`:tr('Machine arrêtée');
      const title=units.map(unit=>`${unit.name}${this.laundryInfo(unit).program?` · ${this.laundryInfo(unit).program}`:''}`).join(', ');
      return html`<span class="readings"><span class="reading laundry" title=${title}>${mpIcon('washer',13)}<span>${summary}</span></span></span>`;
    }
    return nothing;
  }
  /**
   * A room on the plan: its name, a warm dot while a light is on, and its readings. The heating or the air conditioning
   * running is part of the Climat ambiance alone: Lumières, Ouvrants and Audio-vidéo say nothing of it.
   */
  private planLabel(room:SpatialRoom,lit:boolean,mode:PlanMode){
    const readings=this.preview||mode!=='climate'?nothing:this.planReadings(room,mode);
    const items=this.preview||!this.currentFloor?[]:this.roomEquipment(this.currentFloor,room,mode),active=mode==='lights'&&items.some(item=>item.entityIds.some(id=>this.hass?.states[id]?.state==='on'));
    const category=this.equipmentCategory(mode),climate=mode==='climate'?roomClimateAppearance(roomEntityIds(room),this.hass?.states??{}):undefined;
    const activity=climate?climate.mode==='mixed'?tr('Plusieurs modes actifs'):stateName(HVAC,climate.mode):undefined;
    const label=tr(category.label)+' · '+room.name+' · '+items.length+(activity?' · '+activity:'');
    return html`<div class="room-marker" style="visibility:hidden" data-room=${room.id}><button class=${readings===nothing?'':'rich'} aria-pressed=${this.selected===room.id} @click=${()=>this.select(room.id)}><span class="name">${lit?html`<i></i>`:nothing}<span title=${room.name}>${room.name}</span></span>${readings}</button>${items.length?html`<button class="ambient-peek" style=${climate?'--equipment-tone:'+climate.color:''} data-active=${active} aria-label=${label} title=${label} aria-haspopup="dialog" @click=${()=>this.pickRoomAmbient(room,mode)}>${mpIcon(climate?.icon??category.icon,15)}</button>`:nothing}</div>`;

  }
  /** The lights of `rooms` (a floor, or the whole house), each once, and those on. */
  private lightsOf(rooms: SpatialRoom[]) {
    const all=[...new Set(rooms.flatMap(r=>(r.entityIds??[]).filter(id=>id.startsWith('light.'))))];
    return {all,on:all.filter(id=>this.hass?.states[id]?.state==='on')};
  }
  /** The coldest and warmest rooms of a floor, each value in its colour on the scale; one value when they agree. */
  private temperatures(floor: SpatialFloor) {
    const range=temperatureRange(floor.rooms,this.hass?.states??{},this.temperatureUnit);
    if(!range) return floor.rooms.some(r=>hasThermometer(r,this.hass?.states??{}))?html`<span class="temps" title=${tr('Température indisponible')}>${mpIcon('thermo',12)}—</span>`:nothing;
    const {low,high}=range,value=(t:typeof low)=>html`<span style=${`color:${temperatureColor(t.celsius,this.palette)}`}>${this.format(t.value)}</span>`;
    return html`<span class="temps" title=${tr('Température des pièces du niveau')}>${mpIcon('thermo',12)}<span>${value(low)}${this.format(low.value)===this.format(high.value)&&low.unit===high.unit?nothing:html`–${value(high)}`} ${high.unit}</span></span>`;
  }
  /** Doors and windows of a floor standing open, and how many of its shutters let daylight in; everything closed said once. */
  private levelOpenings(floor: SpatialFloor) {
    const states=this.hass?.states??{},rooms=floor.rooms;
    const open=[...new Set(rooms.flatMap(r=>roomOpen(r,states)))].length,covers=this.groupCovers(rooms),up=tally(covers,states).active;
    if(!rooms.some(r=>hasOpenings(r,states))) return nothing;
    const ids=rooms.flatMap(r=>[...roomContacts(r,states),...roomEntityIds(r).filter(id=>id.startsWith('cover.')),...(r.openings??[]).flatMap(o=>o.entityIds??[]).filter(id=>id.startsWith('binary_sensor.'))]);
    const unknown=tally(ids,states).unknown;
    if(!open&&!up&&!unknown) return html`<span class="reading">${tr('Tout est fermé')}</span>`;
    return html`${open?html`<span class="reading ajar">${mpIcon('window',12)}<span>${tr('{n} ouverte|{n} ouvertes',{n:open})}</span></span>`:nothing}${up?html`<span class="reading" title=${tr('Volets ouverts')}>${mpIcon('shutter',12)}<span>${up} / ${covers.length}</span></span>`:nothing}${unknown?html`<span class="reading">${missingText(unknown)}</span>`:nothing}`;
  }
  /** Televisions and speakers of a floor playing, else those on. */
  private levelMedia(floor: SpatialFloor) {
    const states=this.hass?.states??{},players=[...new Set(floor.rooms.flatMap(r=>roomPlayers(r,states)))].map(id=>states[id]);
    if(!players.length) return nothing;
    const playing=players.filter(mediaPlaying).length,on=players.filter(mediaOn).length,unknown=players.filter(p=>!available(p)).length;
    return html`<span class=${`reading ${playing?'media':''}`}>${playing?html`${mpIcon('play',12)}<span>${tr('{n} en lecture',{n:playing})}</span>`:on?tr('{n} allumé|{n} allumés',{n:on}):unknown?nothing:tr('Tout est éteint')}${unknown?(on||playing?' · ':'')+missingText(unknown):nothing}</span>`;
  }
  private levelLaundry(floor:SpatialFloor){
    const units=[...new Map(floor.rooms.flatMap(room=>this.laundryForRoom(room)).map(unit=>[unit.key,unit])).values()];
    if(!units.length)return nothing;
    const active=units.filter(unit=>this.laundryInfo(unit).running),time=active.map(unit=>this.laundryInfo(unit).remaining).find(Boolean);
    return html`<span class=${`reading ${active.length?'laundry':''}`}>${mpIcon('washer',12)}<span>${active.length?`${tr('{n} en cours',{n:active.length})}${time?` · ${time}`:''}`:tr('{n} machines détectées',{n:units.length})}</span></span>`;
  }
  private lightsText(ids: string[], empty = tr('Tout est éteint')) {
    const counts=tally(ids,this.hass?.states??{});
    if(counts.unknown) return countText(counts,'lights');
    return counts.active?tr('{n} lumière allumée|{n} lumières allumées',{n:counts.active}):empty;
  }
  /** A floor of the whole house on the plan: its name, a warm dot while a light is on, and what its ambiance reads. */
  private levelLabel(floor: SpatialFloor, mode: PlanMode) {
    const {all,on}=this.lightsOf(floor.rooms);
    const readings=mode==='climate'?this.temperatures(floor):mode==='openings'?this.levelOpenings(floor):mode==='media'?this.levelMedia(floor):mode==='laundry'?this.levelLaundry(floor)
      :all.length?html`<span class="reading">${this.lightsText(all,tr('Tout est éteint'))}</span>`:nothing;
    return html`<button class="${readings===nothing?'':'rich'} ${this.pointed===floor.id||this.opening===floor.id?'pointed':''}" style="visibility:hidden" data-floor=${floor.id} title=${tr('Ouvrir ce niveau')}
      @click=${()=>this.openFloor(floor.id)} @pointerenter=${()=>{this.pointed=floor.id;}} @pointerleave=${()=>{if(this.pointed===floor.id)this.pointed='';}}>
      <span class="name">${on.length&&mode==='lights'?html`<i></i>`:nothing}<span>${floor.name}</span></span>${readings===nothing?nothing:html`<span class="readings">${readings}</span>`}</button>`;
  }
  /** What a floor, or the whole house, reads in the ambiance shown, who is there, and what deserves a look. */
  private floorReading(floors: SpatialFloor[], mode: PlanMode) {
    const all={...floors[0]!,rooms:floors.flatMap(f=>f.rooms)},{all:lights,on}=this.lightsOf(all.rooms);
    const reading=mode==='climate'?this.temperatures(all):mode==='openings'?this.levelOpenings(all):mode==='media'?this.levelMedia(all):mode==='laundry'?this.levelLaundry(all)
      :lights.length?html`<span class="reading">${on.length?html`<i></i>`:nothing}${this.lightsText(lights,tr('Tout est éteint'))}</span>`:nothing;
    const people=this.whoOn(floors),note=floors.length===1?this.floorNotes[floors[0]!.id]:undefined;
    return html`${reading}${people.length?html`<span class="who">${people.join(', ')}</span>`:nothing}${note?html`<span class="note">${note}</span>`:nothing}`;
  }
  /**
   * The lift: a thread of light with a stop for the whole house and one for each floor, the highest on top. A stop is touched, or
   * the finger slides along the thread and the house changes floor under it.
   */
  private lift(floors: SpatialFloor[], mode: PlanMode) {
    const order=[...floors].sort((a,b)=>b.elevation-a.elevation),stops:(SpatialFloor|undefined)[]=[undefined,...order],shown=this.stacked?0:Math.max(1,stops.indexOf(this.currentFloor));
    const at=this.riding??(shown+.5)/stops.length,here=stops[shown];
    const go=(i:number)=>{const to=stops[Math.min(stops.length-1,Math.max(0,i))];if(to?this.stacked||to.id!==this.currentFloor?.id:!this.stacked){if(to)void this.openFloor(to.id);else this.showHouse();}};
    const move=(e:PointerEvent)=>{
      const held=this.liftHeld;if(!held||held.pointer!==e.pointerId)return;
      const way=e.currentTarget as HTMLElement;
      if(!held.slid){if(Math.abs(e.clientY-held.y)<LIFT_SLIDE)return;held.slid=true;way.setPointerCapture(e.pointerId);}
      const box=way.getBoundingClientRect(),k=Math.min(1,Math.max(0,(e.clientY-box.top)/box.height));
      this.riding=Math.min(1-.5/stops.length,Math.max(.5/stops.length,k));go(Math.floor(Math.min(.999,k)*stops.length));this.requestUpdate();
    };
    const end=(e:PointerEvent)=>{const held=this.liftHeld;if(held?.pointer!==e.pointerId)return;this.liftHeld=undefined;this.riding=undefined;if(held.slid)this.liftSlid=performance.now();this.requestUpdate();};
    return html`<div class="lift" role="group" aria-label=${tr('Niveau affiché')} data-way=${this.stage?.lift??'bare'} ?data-held=${!!this.liftHeld} style=${`--stops:${stops.length};--at:${at.toFixed(4)}`}>
      <div class="way" @pointerdown=${(e:PointerEvent)=>{if(e.button||this.liftHeld)return;this.liftHeld={pointer:e.pointerId,y:e.clientY,slid:false};this.requestUpdate();}} @pointermove=${move} @pointerup=${end} @pointercancel=${end} @lostpointercapture=${(e:PointerEvent)=>{/* The stop touched hands the finger over to the thread. */if(e.target===e.currentTarget)end(e);}} @pointerleave=${(e:PointerEvent)=>{if(!this.liftHeld?.slid)end(e);}}
        @click=${{handleEvent:(e:Event)=>{if(performance.now()-this.liftSlid<350){e.stopPropagation();e.preventDefault();}},capture:true}}>
        ${stops.map((f,i)=>html`<button class="stop" data-floor=${f?.id??nothing} aria-pressed=${i===shown} @click=${()=>go(i)} @pointerenter=${()=>{if(f&&this.stacked)this.pointed=f.id;}} @pointerleave=${()=>{if(f&&this.pointed===f.id)this.pointed='';}}><span class="tell"><b>${f?.name??tr('Toute la maison')}</b><small>${f?this.floorReading([f],mode):this.floorReading(floors,mode)}</small></span></button>`)}
        <i class="bead"></i>
      </div></div>
      ${this.stage?.lift==='titled'?html`<div class="deck" aria-hidden="true"><b>${here?.name??tr('Toute la maison')}</b><small>${this.floorReading(here?[here]:floors,mode)}</small></div>`:nothing}`;
  }
  private liftHeld?:{pointer:number;y:number;slid:boolean};
  /** Where the finger is along the lift while it slides, from 0 at the top to 1. */
  private riding?:number;
  private liftSlid=-1e9;
  render() {
    const floor=this.currentFloor,room=this.room,plan=this.plan;
    if(!floor||!plan) return html`<div class="empty">${tr('Ajoutez votre plan dans Studio → Plan 3D.')}</div>`;
    const stacked=this.stacked,floors=this.shownFloors,lit=this.litRooms(floor),modes=this.modes(this.layeredFloors),mode=this.planMode(this.layeredFloors),flows=this.hologram&&mode==='climate'?new Set(floors.flatMap(f=>f.rooms).map(r=>roomFlow(r,this.hass?.states??{}))):undefined,
      legend=flows?[...legends(this.palette).climate!,...flows.has(1)?[[this.palette.hot,'Chauffage']]:[],...flows.has(-1)?[[this.palette.cold,'Climatisation']]:[]] as [string,string][]:legends(this.palette)[mode];
    // From above, the floors of the whole house would hide one another.
    const top=stacked?nothing:html`<button aria-label=${tr('Vue de dessus')} title=${tr('Vue de dessus')} aria-pressed=${this.topView} @click=${this.toggleTop}>${mpIcon('plan',18)}</button>`;
    return html`<div class="layout">
      <div class="stage-col">
      <div class="stage">
        ${this.hologram&&this.bare&&!this.quiet?html`<div class="mist"></div>`:nothing}
        <div class="canvas"></div>${this.sun?this.sunHandle(this.sun):nothing}
        ${this.equipmentPopup()}
        <div class="labels">${stacked?this.lifted?nothing:plan.floors.map(f=>this.levelLabel(f,mode)):floor.rooms.map(r=>this.planLabel(r,lit.has(r.id)&&mode==='lights',mode))}${this.placedDevices.map(d=>this.beaconBubble(d))}</div>
        ${this.preview||modes.length<2?nothing:html`<div class=${`modes glass ${modes.length>2?'many':''}`} role="group" aria-label=${tr('Ambiance du plan')}>${modes.map(m=>html`<button aria-pressed=${m.mode===mode} title=${tr(m.label)} @click=${()=>{this.mode=m.mode;this.engaged=true;}}>${mpIcon(m.icon,14)}<span class="label">${tr(m.label)}</span></button>`)}</div>
          ${legend?html`<div class="legend">${legend.map(([color,text],i)=>html`<span><b class=${flows&&i>3?'ring':''} style=${flows&&i>3?`border-color:${color}`:`background:${color}`}></b>${trText(text)}</span>`)}</div>`:nothing}`}
        ${this.lifted?this.lift(plan.floors,mode):plan.floors.length>1
          ? html`<div class="floors glass" role="group" aria-label=${tr('Niveau affiché')}>${this.preview?nothing:html`<button aria-pressed=${stacked} aria-label=${tr('Tous les niveaux')} title=${tr('Tous les niveaux')} @click=${this.showHouse}>${mpIcon('layers',14)}${tr('Tous')}</button>`}${plan.floors.map(f=>html`<button aria-pressed=${!stacked&&f.id===floor.id} @click=${()=>this.openFloor(f.id)}>${f.name}</button>`)}</div>`
          : html`<div class="floor-tag glass">${mpIcon('rooms',13)}<span>${floor.name}</span></div>`}
        <div class="rail glass" role="toolbar" aria-label=${tr('Commandes du plan')} aria-orientation="vertical">
          <button class="zoom" aria-label=${tr('Zoom avant')} title=${tr('Zoom avant')} @click=${()=>this.scene?.zoom(.8)}>${mpIcon('plus',18)}</button>
          <button class="zoom" aria-label=${tr('Zoom arrière')} title=${tr('Zoom arrière')} @click=${()=>this.scene?.zoom(1.25)}>${mpIcon('minus',18)}</button>
          <span class="sep zoom"></span>
          <button aria-label=${tr('Orbite')} title=${tr('Orbite · un doigt tourne la maison, deux doigts la déplacent')} aria-pressed=${!this.hand} @click=${()=>this.handTool(false)}>${mpIcon('orbit',18)}</button>
          <button aria-label=${tr('Main')} title=${tr('Main · un doigt déplace la maison, deux doigts la tournent')} aria-pressed=${this.hand} @click=${()=>this.handTool(true)}>${mpIcon('hand',18)}</button>
          <span class="sep"></span>
          <button class=${this.savedView?'saved':''} aria-label=${this.savedView?tr('Revenir à la vue enregistrée'):tr('Recentrer')}
            title=${this.savedView?tr('Revenir à la vue enregistrée · appui long pour la remplacer'):tr('Recentrer · appui long pour enregistrer la vue')}
            @click=${this.tapRecenter} @pointerdown=${this.startHold} @pointerup=${this.endHold} @pointerleave=${this.endHold} @pointercancel=${this.endHold}
            @contextmenu=${(e:Event)=>{e.preventDefault();this.ask();}}>${mpIcon('target',18)}</button>
          ${top}
          <button aria-label=${tr('Murs')} title=${tr('Afficher les murs')} aria-pressed=${this.walls} @click=${()=>{this.walls=!this.walls;}}>${mpIcon('walls',18)}</button>
          ${this.trackable?html`<button aria-label=${tr('Appareils à proximité')} title=${tr('Afficher les téléphones, montres et balises suivis')} aria-pressed=${this.nearby} @click=${this.toggleNearby}>${mpIcon('radar',18)}</button>`:nothing}
          ${this.expandable?html`<span class="sep"></span><button aria-label=${tr('Plan en plein écran')} title=${tr('Plan en plein écran')} @click=${()=>this.dispatchEvent(new CustomEvent('plan-expand'))}>${mpIcon('expand',18)}</button>`:nothing}
        </div>
        ${this.workshop?this.inkLayer():nothing}
        ${this.placing?html`<div class="picking glass" role="status"><span>${this.placing.prompt}</span><button @click=${this.cancelPick}>${tr('Annuler')}</button></div>`:nothing}
        ${this.arrangeBar()}
        <p class="hint glass" style=${this.preview?'':'top:56px;bottom:auto;max-width:calc(100% - 100px)'} aria-hidden="true" ?hidden=${this.engaged||this.hintSpent||!!this.error||!!this.placing||!!this.arranging}><span class="touch">${tr('Touchez la maison pour la manipuler')}</span><span class="fine">${tr('Glissez la maison pour la tourner · molette pour zoomer')}</span></p>
      </div>
      <div class="rooms">
        <button class="more before" tabindex="-1" aria-hidden="true" title=${stacked?tr('Niveaux précédents'):tr('Pièces précédentes')} @click=${()=>this.scrollRooms(-1)}>${mpIcon('arrow',16)}</button>
        ${stacked
          ? html`<nav class="strip" aria-label=${tr('Niveaux de la maison')} @scroll=${this.edges}>${plan.floors.map(f=>html`<button class=${`chip ${this.pointed===f.id?'pointed':''}`} @click=${()=>this.openFloor(f.id)} @pointerenter=${()=>{this.pointed=f.id;}} @pointerleave=${()=>{if(this.pointed===f.id)this.pointed='';}}>${mpIcon('layers',16)}<span>${f.name}</span>${this.lightsOf(f.rooms).on.length?html`<i class="glow"></i><span class="sr">${tr('(lumière allumée)')}</span>`:nothing}</button>`)}</nav>`
          : html`<nav class="strip" aria-label=${tr('Pièces du niveau')} @scroll=${this.edges}>${floor.rooms.map(r=>html`<button class="chip" aria-pressed=${this.selected===r.id} @click=${()=>this.select(r.id)}>${mpIcon(roomIcon(r.name),16)}<span>${r.name}</span>${lit.has(r.id)?html`<i class="glow"></i><span class="sr">${tr('(lumière allumée)')}</span>`:nothing}</button>`)}</nav>`}
        <button class="more after" tabindex="-1" aria-hidden="true" title=${stacked?tr('Niveaux suivants'):tr('Pièces suivantes')} @click=${()=>this.scrollRooms(1)}>${mpIcon('arrow',16)}</button>
      </div>
      </div>
      <p class="sr">${tr('Cliquer sur un équipement affiche ses états et informations.')} ${tr('Sur la maison : glisser pour tourner, pincer ou molette pour zoomer, deux doigts ou clic droit pour déplacer. À côté de la maison, la page défile normalement. Clavier : flèches pour déplacer, + et − pour zoomer.')}</p>
      <div class="side">
        ${this.error?html`<p role="alert" class="error">${this.error}</p>`:nothing}
        ${stacked?this.houseCard(plan.floors):room?this.roomCard(room,floor,lit.has(room.id)):this.overviewCard(floor)}
      </div>
      ${this.preview?nothing:this.askDialog()}
    </div>
    ${this.detailWindow()}`;
  }
  private closeEquipment=()=>{this.renderRoot.querySelector<HTMLDialogElement>('dialog.equipment-popup')?.close();this.equipment=undefined;this.equipmentReturn=undefined;this.equipmentFilter='';this.lampDrafts=new Map();this.scene?.dismissEquipment();};
  private equipmentPicked=(key:string,entityId?:string,keepFilter=false)=>{
    if(!key){this.closeEquipment();return;}
    if(this.workshop){
      // Nothing is commanded from the Studio: what is touched is what gets edited.
      const [place='',kind,id='']=key.split('|'),[floor,room]=place.split('/'),list=({opening:'openings',media:'media',laundry:'laundry'} as Record<string,ArrangedList>)[kind??''];
      if(room!==undefined){void this.openFloor(floor!);return;}
      this.select(place);
      if(list&&id)this.dispatchEvent(new CustomEvent('furniture-select',{detail:{roomId:place,id:`${list}:${id.replace(/^placed:/,'')}`}}));
      return;
    }
    const previous=this.equipment;
    this.equipment={key,entityId};this.engaged=true;
    // A single device opens its detail window at once, rather than a bubble of one summary and a Détails button: a list
    // it was picked from stays open behind the window, a device touched on the plan leaves no bubble.
    const direct=this.directDetail();
    if(direct){this.moreInfo(direct);if(keepFilter)this.equipment=previous;else this.closeEquipment();return;}
    if(!keepFilter){this.equipmentFilter='';this.equipmentReturn=undefined;}
  };
  /**
   * The entity whose detail window a single device opens directly: the one its readings come from, else its first available
   * one. None for a list of a room's equipment, and none for a washer or dryer, whose bubble follows its cycle.
   */
  private directDetail(){
    const info=this.equipmentInfo();
    if(!info||info.group||info.laundry)return undefined;
    const states=this.hass?.states??{};
    const id=equipmentReadings(info.entityIds,states,info.laundry,this.temperatureUnit).find(row=>row.entityId)?.entityId??info.entityIds.find(id=>available(states[id]));
    return id&&this.thermostatIds(info).includes(id)?undefined:id;
  }
  /** Resolve the clicked model against the saved plan and current HA discovery, never a cached state. */
  private equipmentInfo():EquipmentInfo|undefined{
    const picked=this.equipment;if(!picked)return undefined;
    for(const floor of this.shownFloors)for(const room of floor.rooms){
      for(const {mode:group} of [...MODES,LAUNDRY_MODE])if(picked.key===this.roomKey(floor,room)+'|ambient|'+group){
        const items=this.roomEquipment(floor,room,group),category=this.equipmentCategory(group);
        return {room,name:tr(category.label),icon:category.icon,entityIds:[...new Set(items.flatMap(item=>item.entityIds))],items,group,climate:group==='climate'?roomClimateAppearance(roomEntityIds(room),this.hass?.states??{}):undefined};
      }
      if(picked.entityId&&picked.key===this.roomKey(floor,room)+'|entity|'+picked.entityId&&roomEntityIds(room).includes(picked.entityId)){
        const device=this.device(picked.entityId,room),climate=device.kind==='climate'?climateAppearance(this.hass?.states[picked.entityId]):undefined;return {room,name:this.equipmentName(picked.entityId,room),icon:device.kind==='climate'?climate?.icon??'thermo':KIND_ICONS[device.kind],entityIds:[picked.entityId],climate};
      }
      for(const item of room.openings??[])if(this.openingKey(floor,room,item)===picked.key){
        const linked=item.entityIds??[],entityId=picked.entityId&&linked.includes(picked.entityId)?picked.entityId:undefined;
        return {room,name:entityId?this.device(entityId,room).name:this.openingName(room,item),icon:entityId?COVER_ICONS[coverStyle(this.hass?.states[entityId])]:OPENING_ICONS[item.kind],entityIds:entityId?[entityId]:linked};
      }
      for(const item of room.media??[])if(this.mediaKey(floor,room,item.id)===picked.key){
        return {room,name:item.name??(item.entityId?this.device(item.entityId,room).name:tr(item.kind==='tv'?'Téléviseur':'Enceinte')),icon:item.kind,entityIds:item.entityId?[item.entityId]:[]};
      }
      for(const unit of this.laundryForRoom(room))if(this.roomKey(floor,room)+'|laundry|'+unit.key===picked.key){
        return {room,name:unit.name,icon:'washer',entityIds:unit.entityIds,laundry:true};
      }
    }
    return undefined;
  }
  private equipmentName(id:string,room:SpatialRoom){return this.hass?.states[id]?.attributes.friendly_name?this.device(id,room).name:entityLabel(id);}
  private equipmentCategory(mode:PlanMode){return MODES.find(item=>item.mode===mode)??LAUNDRY_MODE;}
  private roomEquipment(floor:SpatialFloor,room:SpatialRoom,mode:PlanMode):EquipmentEntry[]{
    const prefix=this.roomKey(floor,room),states=this.hass?.states??{};
    if(mode==='laundry')return this.laundryForRoom(room).map(unit=>({key:prefix+'|laundry|'+unit.key,name:unit.name,icon:'washer',entityIds:unit.entityIds,laundry:true}));
    const placed:EquipmentEntry[]=mode==='openings'?(room.openings??[]).map(item=>({key:this.openingKey(floor,room,item),name:this.openingName(room,item),icon:OPENING_ICONS[item.kind],entityIds:item.entityIds??[]})):mode==='media'?(room.media??[]).map(item=>({key:this.mediaKey(floor,room,item.id),name:item.name??(item.entityId?this.equipmentName(item.entityId,room):tr(item.kind==='tv'?'Téléviseur':'Enceinte')),icon:item.kind,entityIds:item.entityId?[item.entityId]:[]})):[];
    const entities=ambientEquipmentIds(roomEntityIds(room),states,mode).map(id=>{const device=this.device(id,room),climate=device.kind==='climate'?climateAppearance(states[id]):undefined;return {key:prefix+'|entity|'+id,name:this.equipmentName(id,room),icon:device.kind==='climate'?climate?.icon??'thermo' as const:device.kind==='cover'?COVER_ICONS[coverStyle(states[id])]:device.kind==='media'&&mediaIsTv(states[id])?'tv' as const:KIND_ICONS[device.kind],entityIds:[id]};});
    return mergeEquipmentEntries(placed,entities);
  }
  private pickRoomAmbient(room:SpatialRoom,mode:PlanMode){
    const floor=this.currentFloor;if(!floor||this.placing)return;
    this.equipmentPicked(this.roomKey(floor,room)+'|ambient|'+mode,undefined,!!this.equipment?.key.startsWith(this.roomKey(floor,room)+'|'));
    this.equipmentReturn=mode;
    this.scene?.anchorEquipment(this.roomKey(floor,room));
  }
  private pickAmbient(room:SpatialRoom,item:EquipmentEntry){
    const floor=this.currentFloor;if(!floor||this.placing)return;
    this.equipmentPicked(item.key,item.key.includes('|entity|')?item.entityIds[0]:undefined,true);
    this.scene?.anchorEquipment(this.roomKey(floor,room));
  }
  private ambientList(info:EquipmentInfo){
    const items=info.items??[],byKey=new Map(items.map(item=>[item.key,item]));
    const keys=filterEquipmentIds(items.map(item=>item.key),this.equipmentFilter,key=>byKey.get(key)!.name);
    const on=info.entityIds.filter(id=>this.hass?.states[id]?.state==='on').length;
    return html`${info.group==='lights'?html`<p class="ambient-summary">${tr('{on} sur {total} allumées',{on,total:items.length})}</p>`:nothing}
      ${items.length>6?html`<input class="equipment-search" type="search" .value=${this.equipmentFilter} aria-label=${tr('Rechercher un équipement')} placeholder=${tr('Rechercher')} @input=${(e:Event)=>{this.equipmentFilter=(e.target as HTMLInputElement).value;}}>`:nothing}
      ${info.group==='lights'?this.lampRoom(info):nothing}
      <div class=${items.length>6?'ambient-list many':'ambient-list'}>${keys.map(key=>{
        const item=byKey.get(key)!,readings=equipmentReadings(item.entityIds,this.hass?.states??{},item.laundry,this.temperatureUnit);
        const value=readings.map(row=>item.entityIds.length>1&&!item.laundry?shorten(row.label,info.room.name)+' : '+row.value:row.value).join(' · ')||tr('Aucune information disponible.');
        const row=html`<button class="ambient-item" aria-label=${tr('Informations de {name}',{name:item.name})} @click=${()=>this.pickAmbient(info.room,item)}>${item.entityIds.length===1&&item.entityIds[0]?.startsWith('climate.')?html`<span class="equipment-item-icon equipment-hvac-icon" style=${'--equipment-tone:'+(climateAppearance(this.hass?.states[item.entityIds[0]])?.color??'#a9bfce')}>${mpIcon(item.icon,17)}</span>`:html`<span class="equipment-item-icon">${mpIcon(item.icon,20)}</span>`}<span class="equipment-copy"><strong>${item.name}</strong><small>${value}</small></span>${mpIcon('arrow',12)}</button>`;
        return info.group==='lights'&&item.entityIds.length===1?this.lampRow(info.room,item.entityIds[0]!,item.name,row):row;
      })}${keys.length?nothing:html`<p role="status">${tr('Aucun équipement trouvé.')}</p>`}</div>`;
  }
  /** The level of a lamp as asked for just now, else as Home Assistant reports it. */
  private lampLevel(id:string){const state=this.hass?.states[id];return this.lampDrafts.get(id)??(state?.state==='on'?brightnessPercent(state.attributes.brightness)??100:0);}
  private lampDims(id:string){const state=this.hass?.states[id];return available(state)&&MPCapabilityEngine.detect(id,state!).some(b=>b.capability==='DIM');}
  private draftLamps(levels:ReadonlyMap<string,number>){this.lampDrafts=new Map([...this.lampDrafts,...levels]);}
  /** Sends each lamp its level, those that share one together; what was asked stays shown while Home Assistant follows. */
  private async sendLamps(room:SpatialRoom,levels:ReadonlyMap<string,number>){
    const groups=new Map<number,string[]>();
    for(const [id,level] of levels)if(id&&room.entityIds?.includes(id)&&available(this.hass?.states[id]))groups.set(level,[...groups.get(level)??[],id]);
    if(!this.hass||!groups.size){this.lampDrafts=new Map();return;}
    this.draftLamps(levels);this.error='';const hass=this.hass;
    let kept=2500;
    try{await Promise.all([...groups].map(([level,ids])=>{const entity_id=ids.length===1?ids[0]:ids;return hass.callService('light',level?'turn_on':'turn_off',level?{brightness_pct:level,entity_id}:{entity_id});}));}
    catch{this.error=tr('Commande refusée ou équipement indisponible.');kept=0;}
    // A newer gesture on the same lamp keeps its own level.
    window.setTimeout(()=>{const next=new Map(this.lampDrafts);for(const [id,level] of levels)if(next.get(id)===level)next.delete(id);this.lampDrafts=next;},kept);
  }
  private lampSlider(name:string,level:number,input:(level:number)=>void,change:(level:number)=>void){
    const read=(e:Event)=>Number((e.target as HTMLInputElement).value);
    return html`<input type="range" min="0" max="100" .value=${live(String(level))} aria-label=${name} aria-valuetext=${level?tr('{n} %',{n:level}):tr('Éteinte')} @input=${(e:Event)=>input(read(e))} @change=${(e:Event)=>change(read(e))}><output>${level?tr('{n} %',{n:level}):tr('Éteinte')}</output>`;
  }
  private lampRow(room:SpatialRoom,id:string,name:string,row:unknown){
    const state=this.hass?.states[id],on=state?.state==='on',level=this.lampLevel(id);
    return html`<div class="lamp">${row}<button class="switch ${on?'on':''}" role="switch" aria-checked=${on} aria-label=${on?tr('Éteindre {name}',{name}):tr('Allumer {name}',{name})} ?disabled=${this.busy||!['on','off'].includes(state?.state??'')} @click=${()=>{this.lampDrafts=new Map();this.toggle(room,id);}}><span></span></button>
      ${this.lampDims(id)?html`<label class="dim">${mpIcon('sun',15)}${this.lampSlider(tr('Luminosité {name}',{name}),level,value=>this.draftLamps(new Map([[id,value]])),value=>void this.sendLamps(room,new Map([[id,value]])))}</label>`:nothing}</div>`;
  }
  /** Every lamp of the room at once: those lit keep their differences, and a dark room lights up evenly. */
  private lampRoom(info:EquipmentInfo){
    const ids=info.entityIds.filter(id=>this.lampDims(id));
    if(ids.length<2)return nothing;
    const from=(id:string)=>{const state=this.hass?.states[id];return state?.state==='on'?brightnessPercent(state.attributes.brightness)??100:0;};
    const top=Math.max(...ids.map(from));
    const share=(value:number)=>new Map(ids.filter(id=>!top||from(id)>0).map(id=>[id,!value?0:top?Math.max(1,Math.min(100,Math.round(from(id)*value/top))):value]));
    return html`<label class="lamp-room"><b>${tr('Toute la pièce')}</b>${this.lampSlider(tr('Luminosité {name}',{name:info.room.name}),Math.max(...ids.map(id=>this.lampLevel(id))),value=>this.draftLamps(share(value)),value=>void this.sendLamps(info.room,share(value)))}</label>`;
  }
  private thermostatIds(info:EquipmentInfo):string[]{
    const states=this.hass?.states??{};
    if((info.group??this.equipmentReturn)!=='climate'||isSaunaRoom(info.room,states))return [];
    return info.entityIds.filter(id=>id.startsWith('climate.')&&!!states[id]&&!isSaunaThermostat(states[id]!,info.room,states));
  }
  private equipmentPopup(){
    const info=this.equipmentInfo();if(!info)return nothing;
    const states=this.hass?.states??{},rows=info.group?[]:equipmentReadings(info.entityIds,states,info.laundry,this.temperatureUnit);
    const ambient=info.group?undefined:this.equipmentReturn;
    const detailId=rows.find(row=>row.entityId)?.entityId??info.entityIds.find(id=>available(states[id]));
    const thermostats=this.thermostatIds(info), thermostat=thermostats.length===1?thermostats[0]:undefined;
    const showThermostat=!!thermostat&&(!info.group||info.items?.length===1);
    const thermalReading=showThermostat?roomTemperature(info.room,states,this.temperatureUnit):undefined;
    const roomTone=thermalReading?temperatureColor(thermalReading.celsius,this.palette):undefined;
    return html`<dialog class=${showThermostat?'equipment-popup thermal-popup':'equipment-popup'} aria-modal="true" @close=${()=>{if(this.equipment)this.closeEquipment();}} @cancel=${(e:Event)=>{e.preventDefault();this.closeEquipment();}} @keydown=${(e:KeyboardEvent)=>{if(e.key==='Escape')e.stopPropagation();}} @click=${(e:MouseEvent)=>{const d=e.currentTarget as HTMLDialogElement,r=d.getBoundingClientRect();if(e.target===d&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))this.closeEquipment();}} aria-label=${tr('Informations de {name}',{name:info.name})}>
      <header><span class="equipment-heading-icon">${info.group==='climate'||info.entityIds[0]?.startsWith('climate.')?html`<span class="equipment-hvac-icon" style=${'--equipment-tone:'+(info.climate?.color??'#a9bfce')}>${mpIcon(info.climate?.icon??info.icon,20)}</span>`:mpIcon(info.icon,20)}</span><div><small>${info.room.name}</small><h3 tabindex=${showThermostat?-1:nothing}>${info.name}</h3></div><button class="close" aria-label=${tr('Fermer')} title=${tr('Fermer')} @click=${this.closeEquipment}>${mpIcon('close',15)}</button></header>
      <div class="equipment-body">${ambient?html`<button class="equipment-back" @click=${()=>this.pickRoomAmbient(info.room,ambient)}>${mpIcon('back',16)} ${tr(this.equipmentCategory(ambient).label)}</button>`:nothing}
      ${showThermostat ? keyed(thermostat,html`<mp-room-thermostat .ambientFixed=${true} .roomTone=${roomTone} .hass=${this.hass} .entity=${states[thermostat!]} .title=${this.equipmentName(thermostat!,info.room)}></mp-room-thermostat>`) : info.group?this.ambientList(info):html`${rows.length?html`<dl class="equipment-summary">${rows.map(row=>html`<div><dt>${row.label}</dt><dd>${row.value}</dd></div>`)}</dl>`:html`<p>${tr('Aucune information disponible.')}</p>`}`}
      ${!showThermostat&&!info.group&&detailId?html`<button class="equipment-details" @click=${()=>this.moreInfo(detailId)}>${tr('Détails')} ${mpIcon('arrow',12)}</button>`:nothing}
      </div>
    </dialog>`;
  }
  /** The detail window of the device touched, drawn again on every state Home Assistant sends while it stays open. */
  private detailWindow() {
    if(!this.detail||!this.hass) return nothing;
    const room=this.plan?.floors.flatMap(floor=>floor.rooms).find(room=>roomEntityIds(room).includes(this.detail));
    return html`<mp-glass-detail .room=${room} .palette=${this.palette} .hass=${this.hass} .entity=${this.detail} @mp-glass-detail-close=${()=>{this.detail='';}}></mp-glass-detail>`;
  }
  private lightsStat(ids: string[]) {
    const counts=tally(ids,this.hass?.states??{}),{total,active:on}=counts;
    if(counts.unknown) return html`<div class="stat"><small>${tr('Lumières')}</small><span>${countText(counts,'lights')}</span></div>`;
    return html`<div class="stat ${on?'warm':''}"><small>${tr('Lumières')}</small><strong>${on}<em> / ${total}</em></strong><span>${tr('allumée|allumées',{n:on})}</span></div>`;
  }
  /** Shutters, blinds and curtains of `rooms` letting daylight in, out of all of them. */
  private coversStat(rooms: SpatialRoom[]) {
    const ids=this.groupCovers(rooms);
    if(!ids.length) return nothing;
    const counts=tally(ids,this.hass?.states??{}),open=counts.active;
    if(counts.unknown) return html`<div class="stat"><small>${tr('Volets')}</small><span>${countText(counts,'covers')}</span></div>`;
    return html`<div class="stat"><small>${tr('Volets')}</small><strong>${open}<em> / ${ids.length}</em></strong><span>${tr('ouvert|ouverts',{n:open})}</span></div>`;
  }
  /** Opens or closes every shutter, blind and curtain of `rooms` in one command; a single one is commanded on its own row. */
  private coverPair(rooms: SpatialRoom[], scope: keyof typeof COVER_SCOPES, least=1) {
    const states=this.hass?.states??{},ids=this.groupCovers(rooms);
    if(ids.length<least) return nothing;
    const shut=ids.every(id=>coverClosed(states[id])===1),open=ids.every(id=>coverClosed(states[id])===0),[group,openAll,closeAll]=COVER_SCOPES[scope];
    return html`<div class="pair" role="group" aria-label=${tr(group)}>
      <button aria-label=${tr(openAll)} ?disabled=${this.busy||open||!ids.some(id=>canCover(states[id],'open_cover'))} @click=${()=>this.covers(rooms,'open_cover',ids)}>${mpIcon('shutter',16)}<span>${tr('Tout ouvrir')}</span></button>
      <button aria-label=${tr(closeAll)} ?disabled=${this.busy||shut||!ids.some(id=>canCover(states[id],'close_cover'))} @click=${()=>this.covers(rooms,'close_cover',ids)}>${mpIcon('shutter',16)}<span>${tr('Tout fermer')}</span></button>
    </div>`;
  }
  private overviewCard(floor: SpatialFloor) {
    const {all:lights,on:lit}=this.lightsOf(floor.rooms),on=lit.length;
    return html`<section class="card ${on?'lit':''}" aria-label=${tr('Vue d’ensemble du niveau')}>
      <header><span class="orb">${mpIcon('home',24)}</span><div class="title"><small>${tr('Vue d’ensemble')}</small><h3>${floor.name}</h3></div></header>
      <div class="stats"><div class="stat"><small>${tr('Pièces')}</small><strong>${floor.rooms.length}</strong></div>${lights.length?this.lightsStat(lights):nothing}${this.coversStat(floor.rooms)}</div>
      ${lights.length?html`<button class="master ${on?'on':''}" ?disabled=${this.busy||!on} @click=${()=>this.lights(floor.rooms,'turn_off',lit)}>${mpIcon('power',16)}<span>${on?tr('Éteindre tout le niveau'):this.lightsText(lights)}</span></button>`:nothing}
      ${this.coverPair(floor.rooms,'floor')}
      <p class="lead">${tr('Touchez une pièce sur le plan ou dans la liste pour afficher ses équipements.')}</p>
    </section>`;
  }
  /** Every floor at a glance: the house in figures, a command for all its lights, then each floor from the top one down. */
  private houseCard(floors: SpatialFloor[]) {
    const rooms=floors.flatMap(f=>f.rooms),{all,on}=this.lightsOf(rooms);
    const order=floors.map((floor,index)=>({floor,index})).sort((a,b)=>b.floor.elevation-a.floor.elevation||b.index-a.index).map(({floor})=>floor);
    return html`<section class="card ${on.length?'lit':''}" aria-label=${tr('Vue d’ensemble de la maison')}>
      <header><span class="orb">${mpIcon('layers',24)}</span><div class="title"><small>${tr('Vue d’ensemble')}</small><h3>${tr('Toute la maison')}</h3></div></header>
      <div class="stats"><div class="stat"><small>${tr('Niveaux')}</small><strong>${floors.length}</strong></div><div class="stat"><small>${tr('Pièces')}</small><strong>${rooms.length}</strong></div>${all.length?this.lightsStat(all):nothing}${this.coversStat(rooms)}</div>
      ${all.length?html`<button class="master ${on.length?'on':''}" ?disabled=${this.busy||!on.length} @click=${()=>this.lights(rooms,'turn_off',on)}>${mpIcon('power',16)}<span>${on.length?tr('Éteindre toute la maison'):this.lightsText(all)}</span></button>`:nothing}
      ${this.coverPair(rooms,'house')}
      <ul class="levels" aria-label=${tr('Niveaux')}>${order.map(f=>this.levelRow(f))}</ul>
      <p class="lead">${tr('Touchez un niveau sur le plan ou dans la liste pour l’ouvrir.')}</p>
    </section>`;
  }
  private levelRow(floor: SpatialFloor) {
    const {all,on}=this.lightsOf(floor.rooms),count=floor.rooms.length;
    const lights=!all.length?'':` · ${this.lightsText(all,tr('lumières éteintes'))}`;
    return html`<li><button class="level ${on.length?'on':''} ${this.pointed===floor.id?'pointed':''}" title=${tr('Ouvrir ce niveau')} @click=${()=>this.openFloor(floor.id)} @pointerenter=${()=>{this.pointed=floor.id;}} @pointerleave=${()=>{if(this.pointed===floor.id)this.pointed='';}}>
      <span class="dev-icon">${mpIcon(on.length?'bulb':'layers',20)}</span>
      <span class="text"><strong>${floor.name}</strong><small>${tr('{n} pièce|{n} pièces',{n:count})}${lights}</small></span>
      ${this.temperatures(floor)}${mpIcon('arrow',16)}
    </button></li>`;
  }
  private roomCard(room: SpatialRoom, floor: SpatialFloor, lit: boolean) {
    // What a door or a window shows (its covers and sensors) is not listed again; televisions and speakers placed in the room are.
    const linked=new Set((room.openings??[]).flatMap(o=>o.entityIds??[]));
    const devices=[...new Set([...(room.entityIds??[]),...(room.media??[]).flatMap(m=>m.entityId?[m.entityId]:[])])].filter(id=>!linked.has(id)).map(id=>this.device(id,room));
    const openings=room.openings??[];
    const lights=devices.filter(d=>d.kind==='light'),on=lights.filter(d=>d.on);
    const temperature=this.temperature(room);
    const humidity=devices.find(d=>d.kind==='humidity'&&d.numeric!==undefined)?.numeric;
    const href=room.areaId?this.areaHref?.(room.areaId):undefined;
    const group=lights.filter(d=>d.switchable);
    const climate=devices.filter(d=>['climate','temperature','humidity'].includes(d.kind));
    const media=devices.filter(d=>d.kind==='media');
    const other=devices.filter(d=>!lights.includes(d)&&!climate.includes(d)&&!media.includes(d));
    const deviceGroup=(title:MessageKey,items:Device[])=>items.length?html`<p class="section-title">${tr(title)}</p><ul class="devices" aria-label=${tr(title)}>${items.map(d=>this.deviceRow(room,d))}</ul>`:nothing;
    return html`<section class="card ${lit?'lit':''}" aria-labelledby="room-title">
      <header><span class="orb">${mpIcon(roomIcon(room.name),26)}</span><div class="title"><small>${floor.name}</small><h3 id="room-title">${room.name}</h3></div><button class="close" aria-label=${tr('Fermer la pièce')} title=${tr('Fermer')} @click=${this.close}>${mpIcon('close',18)}</button></header>
      <div class="stats">
        ${lights.length?this.lightsStat(lights.map(d=>d.id)):nothing}
        ${temperature===undefined?nothing:html`<div class="stat"><small>${tr('Température')}</small><strong title=${temperature.id}>${this.format(temperature.value)}${temperature.unit==='°C'?'°':temperature.unit}</strong></div>`}
        ${humidity===undefined?nothing:html`<div class="stat"><small>${tr('Humidité')}</small><strong>${tr('{n} %',{n:this.format(humidity,0)})}</strong></div>`}
      </div>
      ${group.length>1?html`<button class="master ${on.length?'on':''}" ?disabled=${this.busy} @click=${()=>this.lights([room],on.length?'turn_off':'turn_on',(on.length?on:group).map(d=>d.id))}>${mpIcon('power',16)}<span>${on.length?tr('Tout éteindre'):tr('Tout allumer')}</span></button>`:nothing}
      ${this.coverPair([room],'room',2)}
      ${openings.length?html`<p class="section-title">${tr('Portes et fenêtres')}</p><ul class="devices" aria-label=${tr('Portes et fenêtres')}>${openings.map(o=>this.openingRow(room,o))}</ul>`:nothing}
      ${deviceGroup('Lumières',lights)}
      ${deviceGroup('Climat',climate)}
      ${deviceGroup('Audio-vidéo',media)}
      ${deviceGroup('Équipements',other)}
      ${!devices.length&&!openings.length?html`<p class="lead">${tr('Aucun équipement associé à cette pièce. Choisissez-les dans Studio → Plan 3D.')}</p>`:nothing}
      ${href?html`<a class="open" href=${href}><span>${tr('Ouvrir la pièce')}</span>${mpIcon('arrow',16)}</a>`:nothing}
    </section>`;
  }
  /** A door or a window named by its kind, numbered when the room has several of that kind. */
  private openingName(room: SpatialRoom, opening: SpatialOpening) {
    if(opening.name) return opening.name;
    const same=(room.openings??[]).filter(o=>o.kind===opening.kind);
    return same.length>1?`${tr(OPENING_NAMES[opening.kind])} ${same.indexOf(opening)+1}`:tr(OPENING_NAMES[opening.kind]);
  }
  /** A door or a window: open or closed by its contact sensors, its size, then each of its covers with its commands. */
  private openingRow(room: SpatialRoom, opening: SpatialOpening) {
    const states=this.hass?.states??{},ids=opening.entityIds??[],name=this.openingName(room,opening);
    const sensors=ids.filter(id=>id.startsWith('binary_sensor.')),covers=ids.filter(id=>id.startsWith('cover.')).map(id=>this.device(id,room));
    const open=this.isOpen(opening),known=sensors.some(id=>available(states[id]));
    const placed=openingPlacement(room,opening),size=placed?tr('{width} × {depth} m',{width:this.format(placed.width,2),depth:this.format(placed.height,2)}):'';
    const target=sensors[0]??covers[0]?.id,body=html`<span class="dev-icon">${mpIcon(OPENING_ICONS[opening.kind],20)}</span><span class="text"><strong>${name}</strong><small>${size}${sensors.length||covers.length?'':`${size?' · ':''}${tr('sans équipement relié')}`}</small></span>`;
    return html`<li class="device opening ${open?'ajar':''}" data-kind="opening">
      ${target?html`<button class="main" aria-label=${tr('Détails {name}',{name})} @click=${()=>this.moreInfo(target)}>${body}</button>`:html`<div class="main">${body}</div>`}
      ${sensors.length?html`<span class=${`state ${open?'ajar':''}`}>${known?open?tr('Ouverte'):tr('Fermée'):tr('Indisponible')}</span>`:nothing}
      ${covers.map(d=>html`<div class="cover-line">${mpIcon(COVER_ICONS[coverStyle(states[d.id])],14)}<span>${d.name}</span><small>${d.detail}</small></div>${this.coverControls(room,d)}`)}
    </li>`;
  }
  /** Open, stop and close, the position when the cover takes one, and the angle of the slats of a blind that tilts. */
  private coverControls(room: SpatialRoom, d: Device) {
    const state=this.hass?.states[d.id],tilt=coverTilt(state);
    return html`<div class="cover-controls">
        ${([['open_cover','Ouvrir le volet {name}','↑'],['stop_cover','Arrêter le volet {name}','■'],['close_cover','Fermer le volet {name}','↓']] as const).map(([action,label,icon])=>html`<button aria-label=${tr(label,{name:d.name})} ?disabled=${this.busy||!canCover(state,action)} @click=${()=>this.cover(room,d.id,action)}>${icon}</button>`)}
        ${canCover(state,'set_cover_position')?html`<label><input type="range" min="0" max="100" .value=${String(d.percent??50)} aria-label=${tr('Ouverture {name}',{name:d.name})} aria-valuetext=${d.percent===undefined?tr('Position actuelle inconnue'):tr('{n} % ouvert',{n:this.format(d.percent,0)})} ?disabled=${this.busy} @change=${(e:Event)=>this.cover(room,d.id,'set_cover_position',Number((e.target as HTMLInputElement).value))}><output>${d.percent===undefined?'—':tr('{n} %',{n:this.format(d.percent,0)})}</output></label>`:nothing}
      </div>
      ${canCover(state,'set_cover_tilt_position')?html`<div class="cover-controls"><label title=${tr('Inclinaison des lames')}>${mpIcon('sliders',14)}<input type="range" min="0" max="100" .value=${String(tilt??50)} aria-label=${tr('Inclinaison {name}',{name:d.name})} ?disabled=${this.busy} @change=${(e:Event)=>this.cover(room,d.id,'set_cover_tilt_position',Number((e.target as HTMLInputElement).value))}><output>${tilt===undefined?'—':tr('{n} %',{n:this.format(tilt,0)})}</output></label></div>`:nothing}`;
  }
  /** Previous, play or pause and next, the volume and its mute, and the source, each as far as the player offers it. */
  private mediaControls(room: SpatialRoom, d: Device) {
    const state=this.hass?.states[d.id];
    if(!state||!d.on) return nothing;
    const playing=state.state==='playing',muted=state.attributes.is_volume_muted===true,sources=Array.isArray(state.attributes.source_list)?state.attributes.source_list.filter((s):s is string=>typeof s==='string'):[];
    const toggle=playing?canMedia(state,'pause')?'media_pause':undefined:canMedia(state,'play')?'media_play':undefined;
    const transport=canMedia(state,'previous_track')||toggle||canMedia(state,'next_track');
    const volume=canMedia(state,'volume_set'),mute=canMedia(state,'volume_mute'),source=canMedia(state,'select_source')&&sources.length>0;
    if(!transport&&!volume&&!mute&&!source) return nothing;
    return html`<div class="media-controls">
      ${transport?html`<div class="transport">
        ${canMedia(state,'previous_track')?html`<button aria-label=${tr('Piste précédente {name}',{name:d.name})} ?disabled=${this.busy} @click=${()=>this.media(room,d.id,'media_previous_track')}>${mpIcon('previous',16)}</button>`:nothing}
        ${toggle?html`<button class="play" aria-label=${playing?tr('Pause {name}',{name:d.name}):tr('Lecture {name}',{name:d.name})} ?disabled=${this.busy} @click=${()=>this.media(room,d.id,toggle)}>${mpIcon(playing?'pause':'play',17)}</button>`:nothing}
        ${canMedia(state,'next_track')?html`<button aria-label=${tr('Piste suivante {name}',{name:d.name})} ?disabled=${this.busy} @click=${()=>this.media(room,d.id,'media_next_track')}>${mpIcon('next',16)}</button>`:nothing}
      </div>`:nothing}
      ${volume||mute?html`<div class="volume">
        ${mute?html`<button aria-label=${muted?tr('Rétablir le son {name}',{name:d.name}):tr('Couper le son {name}',{name:d.name})} aria-pressed=${muted} ?disabled=${this.busy} @click=${()=>this.media(room,d.id,'volume_mute',{is_volume_muted:!muted})}>${mpIcon(muted?'mute':'volume',16)}</button>`:mpIcon('volume',16)}
        ${volume?html`<input type="range" min="0" max="100" .value=${String(d.percent??0)} aria-label=${tr('Volume {name}',{name:d.name})} ?disabled=${this.busy} @change=${(e:Event)=>this.media(room,d.id,'volume_set',{volume_level:Number((e.target as HTMLInputElement).value)/100})}>`:html`<span></span>`}
        <output>${muted?tr('Muet'):d.percent===undefined?'—':tr('{n} %',{n:d.percent})}</output>
      </div>`:nothing}
      ${source?html`<label class="source">${tr('Source')}<select aria-label=${tr('Source {name}',{name:d.name})} ?disabled=${this.busy} @change=${(e:Event)=>this.media(room,d.id,'select_source',{source:(e.target as HTMLSelectElement).value})}>
        ${state.attributes.source&&sources.includes(String(state.attributes.source))?nothing:html`<option value="" selected disabled>—</option>`}
        ${sources.map(s=>html`<option value=${s} .selected=${s===state.attributes.source}>${s}</option>`)}
      </select></label>`:nothing}
    </div>`;
  }
  private deviceRow(room: SpatialRoom, d: Device) {
    const action=d.on?tr('Éteindre {name}',{name:d.name}):tr('Allumer {name}',{name:d.name});
    const state=this.hass?.states[d.id],icon=d.kind==='media'?mediaIsTv(state)?'tv':'speaker':d.kind==='cover'?COVER_ICONS[coverStyle(state)]:d.kind==='climate'?hvacIcon(d.mode):KIND_ICONS[d.kind];
    return html`<li class="device ${d.on?'on':''} ${d.ready?'':'offline'}" data-kind=${d.kind} data-hvac=${d.mode??''}>
      <button class="main" aria-label=${tr('Détails {name}',{name:d.name})} @click=${()=>this.moreInfo(d.id)}><span class="dev-icon">${mpIcon(icon,20)}</span><span class="text"><strong>${d.name}</strong><small>${d.detail}</small></span></button>
      ${d.kind==='light'
        ? html`<button class="switch ${d.on?'on':''}" aria-label=${d.on?tr('Éteindre'):tr('Allumer')} title=${action} ?disabled=${this.busy||!d.switchable} @click=${()=>this.toggle(room,d.id)}><span></span></button>`
        : d.kind==='media'?d.switchable?html`<button class="switch media ${d.on?'on':''}" aria-label=${action} title=${action} ?disabled=${this.busy||!canMedia(state,d.on?'turn_off':'turn_on')} @click=${()=>this.media(room,d.id,d.on?'turn_off':'turn_on')}><span></span></button>`:nothing
        : d.value?html`<strong class="value">${d.value}</strong>`:nothing}
      ${d.kind==='media'?this.mediaControls(room,d):nothing}
      ${d.on&&d.dimmable?html`<label class="dim">${mpIcon('sun',14)}<input type="range" min="1" max="100" .value=${String(d.percent??1)} aria-label=${tr('Luminosité {name}',{name:d.name})} ?disabled=${this.busy} @change=${(e:Event)=>this.lights([room],'turn_on',[d.id],{brightness_pct:Number((e.target as HTMLInputElement).value)})}><output>${d.percent===undefined?'—':tr('{n} %',{n:d.percent})}</output></label>`:nothing}
      ${d.kind==='cover'?this.coverControls(room,d):nothing}
    </li>`;
  }
}
defineElement('mp-spatial-viewer',MPSpatialViewer);
