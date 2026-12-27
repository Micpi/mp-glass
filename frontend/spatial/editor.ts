import { repeat } from 'lit/directives/repeat.js';
import { slide } from '../../shared/arrange';
import { furnishable, furnishRoom, ROOM_USES, roomUses, type RoomUse } from '../../shared/furnish';
import { keyed } from 'lit/directives/keyed.js';
import { LitElement, css, html, nothing, type PropertyValues } from 'lit';
import { available } from '../../shared/capabilities';
import type { HAArea, HAFloor, LogicalDevice, Override } from '../../shared/models';
import { areaEquipment, followsArea, matchAreas, resolvePlan, ROOM_ENTITY_LIMIT, type PlanKind } from '../../shared/rooms';
import { isSaunaRoom } from '../../shared/sauna';
import { discoverLaundryUnits } from '../../shared/laundry';
import { bent, buildingPlan, roomSize, floorBuilding, MAX_BUILDINGS, SITE_KINDS, type SiteKind, MAX_FLOORS, MAX_SITE_FLOORS, laundryPlacement, examplePlan, insideRoom, nearestSide, OPENING_SIZES, outline, parseSpatial, reattachOpenings, roomArea, roomOutline, sideLength, splitSide, wallFrame, type LaundryKind, type SpatialLaundry, FURNITURE_KINDS, FURNITURE_SIZES, MAX_FURNITURE, type FurnitureKind, type SpatialFurniture, type MediaKind, type OpeningKind, type Point, type SpatialBackdrop, type SpatialMedia, type SpatialFloor, type SpatialOpening, type SpatialPlan, type SpatialRoom } from '../../shared/spatial';
import { groupCover, roomTemperature } from '../../shared/spatial-state';
import { decodeDxf, parseDxf, type DxfDrawing } from '../../shared/dxf';
import { buildSite, guessKind, guessScale, outlineAt, SITE_UNITS, type SiteDraft } from '../../shared/site';
import { attachFixtures, type DraftFixture, type ImageFrame } from '../../shared/fixtures';
import { backdropRect, backdropWalls, fitBackdrop, levelPlan, levelWalls, openLevel, placeMarks, rebuildLevel, reframeLevel, shiftBackdrop, zoomBackdrop, type LevelDraft, type LevelZone, type PlanWalls } from '../../shared/level';
import type { Hass } from '../ha/client';
import { mpIcon, type MPIconName } from '../icons';
import { language, LanguageController, locale, tr, trPlan, trText } from '../i18n';
import type { MessageKey } from '../locales';
import { defineElement } from '../registry';
import { fillRanges, followRange } from '../range-fill';
import { studioSize, type StudioSize } from '../studio-nav';
import { studioControls } from '../studio-styles';
import { moveCorner } from '../../shared/reshape';
import { DEFAULT_PALETTE, type PlanPalette } from '../../shared/spatial-state';
import './viewer';
import { splitRef, type ArrangedList, type MPSpatialViewer } from './viewer';
import './site';
import { detectWalls, snapBox, snapOutline, type DetectionRoom, type Source, type Walls } from './zones';

/** Exhausted Gemini quota, as read by Home Assistant in Google's answer. */
interface Quota { period:'day'|'minute'|''; unit:'requests'|'tokens'; limit:number|null; model:string; retry:number|null }
interface Job { id:string; status:'running'|'done'|'error'; plan?:SpatialPlan; error?:string; detail?:string; warnings?:string[]; source?:Source; model?:string; detection?:DetectionRoom[]; quota?:Quota }
type Quality='precise'|'fast';
/** Models offered before each analysis (the integration options give the default); the other one is proposed after an overload or a quota. */
const MODELS:Record<string,{label:string;quality:Quality;hint:MessageKey}>={'gemini-3.8-flash':{label:'Gemini 3.8 Flash',quality:'precise',hint:'le plus précis'},'gemini-3.5-flash-lite':{label:'Gemini 3.5 Flash-Lite',quality:'fast',hint:'le plus rapide'}};
/** What Home Assistant analyses with: direct Gemini (model of the options, if one of those offered) or the add-on, which picks its own. */
interface ModelInfo { backend:'gemini'|'addon'; configured:boolean; model:string|null; quality:Quality|null }
/** Last model chosen in this browser. */
const QUALITY_KEY='mp-glass.spatial.quality';
/** Eight random hex digits. Not `crypto.randomUUID`: it only exists over HTTPS, and Home Assistant is often opened at http://IP:8123. */
const shortId=()=>Array.from(crypto.getRandomValues(new Uint8Array(4)),byte=>byte.toString(16).padStart(2,'0')).join('');
const KIND_ICONS:Record<PlanKind,MPIconName>={light:'bulb',cover:'shutter',climate:'flame',temperature:'thermo',humidity:'drop',media:'speaker',laundry:'washer',opening:'window',motion:'motion'};
/** Names of the uses offered for a room whose name does not tell. */
const USE_NAMES:Record<RoomUse,MessageKey>={living:'Salon',dining:'Salle à manger',kitchen:'Cuisine',bedroom:'Chambre',child:'Chambre d’enfant',bathroom:'Salle de bain',toilet:'WC',office:'Bureau',hall:'Entrée',laundry:'Buanderie',dressing:'Dressing',garage:'Garage',terrace:'Terrasse'};
/** Rooms proposed with furniture one after the other: the one on screen, its use when chosen by hand, the arrangement seen and the kinds left out. */
interface Furnishing { rooms:string[]; at:number; done:number; variant:number; use?:RoomUse; without:FurnitureKind[] }
/** The page of a room: '' its summary, a list, or the wall touched. */
type RoomTab=''|'equip'|'openings'|'media'|'furniture'|'shape'|'wall';
const FURNITURE_NAMES:Record<FurnitureKind,MessageKey>={bed:'Lit',sofa:'Canapé',armchair:'Fauteuil',chair:'Chaise',table:'Table',round_table:'Table ronde',coffee_table:'Table basse',desk:'Table de travail',wardrobe:'Armoire',shelf:'Étagère',worktop:'Plan de travail',sink:'Évier',hob:'Plaque de cuisson',fridge:'Réfrigérateur',toilet:'Toilettes',basin:'Lavabo',shower:'Douche',bath:'Baignoire',fireplace:'Cheminée',stairs:'Escalier',plant:'Plante',other:'Autre'};
type DimKey='width'|'height'|'sill'|'thickness';
const OPENING_NAMES:Record<OpeningKind,MessageKey>={door:'Porte',window:'Fenêtre',french_window:'Porte-fenêtre'};
const OPENING_ICONS:Record<OpeningKind,MPIconName>={door:'door',window:'window',french_window:'french'};
const MEDIA_NAMES:Record<MediaKind,MessageKey>={tv:'Téléviseur',speaker:'Enceinte'};
/** What each kind of cover is called, by its device class; a contact sensor tells whether a door or a window is open. */
const COVER_NAMES:Record<string,MessageKey>={shutter:'Volet',blind:'Store',shade:'Store',curtain:'Rideau',awning:'Store banne',garage:'Porte de garage',gate:'Portail',door:'Porte motorisée',window:'Fenêtre motorisée',damper:'Clapet'};
const contact=(deviceClass:unknown)=>['door','window','opening','garage_door'].includes(String(deviceClass??''));
/** Where a wall stands on the plan, seen from above as the plan is drawn: its outside faces that way. */
const DIRECTIONS:MessageKey[]=['à droite','en bas à droite','en bas','en bas à gauche','à gauche','en haut à gauche','en haut','en haut à droite'];
/** Something being placed from the Studio: the next tap on the plan puts it on a wall (door, window) or on the floor (television, speaker). */
interface Placing { what:'opening'|'media'|'laundry'|'furniture'; id:string; floorId:string; roomId:string; prompt:string }
/**
 * A saved level edited on its plan: its rooms as they are being edited, and the states before for « Annuler ». Nothing reaches
 * the plan before « Appliquer au niveau »; closed with changes, it waits in its card. `initial`: the room selected when it opens.
 */
interface LevelEdit {
  floorId:string; draft:LevelDraft; history:LevelDraft[]; open:boolean; view:'plan'|'3d'; notice:string; initial:string;
  /** The plan under the rooms, shown or not, being aligned or not, changed since the window opened or not; `page`: of a PDF chosen. */
  backdrop?:LevelBackdrop; showBackdrop:boolean; aligning:boolean; backdropChanged:boolean; working:boolean; page:number;
}
/**
 * The plan a level was drawn from, under its rooms: where it lies (`image`), the image itself, the walls seen on it, and whether
 * Home Assistant keeps it already (`id`) or it is still to be sent (`blob`).
 */
interface LevelBackdrop { image:ImageFrame; id?:string; blob?:Blob; url:string; walls?:PlanWalls; state:'loading'|'ready'|'missing' }
const backdropFrame=(backdrop:SpatialBackdrop):ImageFrame=>({width:backdrop.width,height:backdrop.height,scale:[...backdrop.scale],origin:[...backdrop.origin]});
const plain=(text:string)=>text.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
/** Centimetres are enough for a plan. */
const round=(value:number)=>Math.round(value*100)/100;
/** The errors of `parseSpatial` (shared code, which writes them in French), in the interface language. */
function planError(error:unknown){
  const message=(error as Error)?.message??String(error),room=/^Géométrie invalide : (.*)$/s.exec(message),house=/^Maison inconnue : (.*)$/s.exec(message);
  return room?tr('Géométrie invalide : {name}',{name:room[1]!}):house?tr('Maison inconnue : {name}',{name:house[1]!}):trText(message);
}
/** What each kind of layer of a site plan shows, as the Studio names it. */
const SITE_KIND_NAMES:Record<SiteKind,MessageKey>={boundary:'Limites et clôtures',path:'Allées et voiries',water:'Ruisseaux et fossés',pool:'Piscines et bassins',building:'Bâtiments',sport:'Terrains de sport',green:'Pelouses',wall:'Murs et murets',other:'Autre'};
/** Units of a drawing, by metres per unit. */
const UNIT_NAMES:Record<number,MessageKey>={1:'Mètres',.01:'Centimètres',.001:'Millimètres',.3048:'Pieds',.0254:'Pouces'};
/** Notes of Home Assistant on an analysis, written in French: those MP Nexus knows in the interface language, Gemini's as they come. */
const WARNINGS:[RegExp,MessageKey][]=[
  [/^Échelle calculée à partir des cotes de (\d+) pièces du plan\.$/,'Échelle calculée à partir des cotes de {n} pièce du plan.|Échelle calculée à partir des cotes de {n} pièces du plan.'],
  [/^Surface moyenne de ([\d,.]+) m² par pièce : l’échelle est sans doute fausse, calibrez le plan avec une cote connue\.$/,'Surface moyenne de {n} m² par pièce : l’échelle est sans doute fausse, calibrez le plan avec une cote connue.'],
  [/^Contour simplifié, à vérifier : (.*)$/s,'Contour simplifié, à vérifier : {n}'],
  [/^Contour illisible ignoré : (.*)$/s,'Contour illisible ignoré : {n}'],
];
function importWarning(text:string){
  for(const [pattern,key] of WARNINGS){const match=pattern.exec(text);if(match)return tr(key,{n:/^\d+$/.test(match[1]!)?Number(match[1]):match[1]!});}
  return trText(text);
}
const ACCEPTED=['application/pdf','image/png','image/jpeg','image/webp'];
const MAX_UPLOAD=8*1024*1024, MAX_SIDE=3072, MAX_WAIT=6*60_000;
/** Google renews daily quotas at midnight in California: that moment in the viewer's time, "demain à 9 h". */
function quotaReset(now=new Date()){
  const parts=new Intl.DateTimeFormat('en-US',{timeZone:'America/Los_Angeles',hour:'numeric',minute:'numeric',second:'numeric',hourCycle:'h23'}).formatToParts(now);
  const part=(type:string)=>Number(parts.find(p=>p.type===type)?.value??0);
  const reset=new Date(now.getTime()-((part('hour')*60+part('minute'))*60+part('second'))*1000-now.getMilliseconds()+86_400_000);
  const minutes=reset.getMinutes();
  const time=language()==='fr'?`${reset.getHours()} h${minutes?` ${String(minutes).padStart(2,'0')}`:''}`:new Intl.DateTimeFormat(locale(),{hour:'numeric',minute:'2-digit'}).format(reset);
  return reset.toDateString()===now.toDateString()?tr('aujourd’hui à {time}',{time}):tr('demain à {time}',{time});
}
const MESSAGES:Record<string,MessageKey>={
  not_configured:'Ouvrez Configurer Gemini et collez votre clé API dans les options de MP Nexus. Aucun add-on nécessaire en mode direct.',
  not_installed:'Service d’import introuvable : mettez à jour l’intégration MP Nexus, puis redémarrez Home Assistant.',
  unauthorized:'Seul un administrateur Home Assistant peut importer un plan.',
  network:'Connexion à Home Assistant interrompue pendant l’envoi. Réessayez.',
  quota:'Quota Gemini atteint. Réessayez plus tard ; aucun autre modèle n’a été appelé.',
  busy:'Une analyse est déjà en cours. Attendez sa fin.',
  invalid_file:'Format non pris en charge. Utilisez un PDF non chiffré ou une image PNG, JPEG ou WebP.',
  file_too_large:'Fichier trop volumineux (8 Mo maximum). Pour un PDF, enregistrez seulement la page du plan ; les images sont réduites automatiquement.',
  invalid_geometry:'La réponse de Gemini n’a pas pu être convertie en plan. Réessayez avec une page plus lisible ou dessinez les pièces.',
  no_rooms:'Gemini n’a reconnu aucune pièce. Vérifiez le numéro de page, recadrez le plan ou utilisez une image plus nette.',
  truncated:'La réponse de Gemini a été coupée. Importez un seul niveau à la fois.',
  provider_auth:'Clé API Gemini refusée. Vérifiez-la dans les options de MP Nexus et que l’API Gemini est activée pour ce projet Google.',
  provider_region:'Google refuse l’accès à Gemini pour ce projet (région ou facturation). Voir le détail ci-dessous.',
  provider_request:'Gemini a refusé la requête, même simplifiée : le document est sans doute en cause (PDF protégé, corrompu ou atypique). Essayez une capture PNG ou JPEG du plan. Voir le détail ci-dessous.',
  cancelled:'Analyse annulée. Le plan enregistré est conservé.',
  provider_unavailable:'Gemini est momentanément surchargé ou indisponible ; MP Nexus a déjà réessayé deux fois. Réessayez dans quelques minutes.',
  provider_unreachable:'Home Assistant n’arrive pas à joindre Google Gemini. Vérifiez sa connexion Internet et son DNS.',
  provider_blocked:'Gemini a interrompu l’analyse de ce document. Essayez une autre page ou une image du plan.',
  worker_unavailable:'Add-on inaccessible. Vérifiez son démarrage, son adresse et la clé de liaison.',
  model_unavailable:'Google refuse le modèle Gemini utilisé (retiré ou non ouvert à ce projet). Mettez à jour MP Nexus puis redémarrez Home Assistant ; en mode add-on, corrigez l’option « model » du worker. Voir le détail ci-dessous.',
  timeout:'L’analyse a dépassé le délai. Réessayez avec une page plus simple.',
  job_missing:'L’analyse a été interrompue (MP Nexus rechargé ou Home Assistant redémarré). Relancez-la.',
  pdf_protected:'PDF protégé par un mot de passe : exportez la page du plan en image (PNG ou JPEG).',
  pdf_unreadable:'Le navigateur n’a pas pu lire ce PDF : exportez la page du plan en image (PNG ou JPEG).',
};

async function encodeCanvas(canvas:HTMLCanvasElement):Promise<Blob>{
  const encode=(format:string,quality?:number)=>new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,format,quality));
  const png=await encode('image/png');
  const blob=png&&png.size<=MAX_UPLOAD?png:await encode('image/jpeg',.9);
  if(!blob||blob.size>MAX_UPLOAD)throw Error('file_too_large');
  return blob;
}
let pdfWorker:Worker|undefined;
/** Only the chosen page leaves the browser, drawn by PDF.js (loaded on demand) as an image without the file's metadata. */
async function renderPdfPage(file:File,page:number):Promise<Blob>{
  const [pdfjs,{default:PdfWorker}]=await Promise.all([import('pdfjs-dist'),import('pdfjs-dist/build/pdf.worker.min.mjs?worker')]);
  pdfWorker??=new PdfWorker();
  pdfjs.GlobalWorkerOptions.workerPort=pdfWorker;
  const task=pdfjs.getDocument({data:new Uint8Array(await file.arrayBuffer())});
  try{
    const pdf=await task.promise.catch((error:{name?:string})=>{throw Error(error?.name==='PasswordException'?'pdf_protected':'pdf_unreadable');});
    if(page>pdf.numPages)throw Error(`page_missing:${pdf.numPages}`);
    const source=await pdf.getPage(page),base=source.getViewport({scale:1});
    const viewport=source.getViewport({scale:Math.min(4,MAX_SIDE/Math.max(base.width,base.height))});
    const canvas=document.createElement('canvas');
    canvas.width=Math.round(viewport.width);canvas.height=Math.round(viewport.height);
    await source.render({canvas,viewport,background:'#ffffff'}).promise;
    return await encodeCanvas(canvas);
  }finally{await task.destroy();}
}
/** PDF page drawn in the browser; images decoded by the browser and reduced when too large or in another format. */
async function prepareUpload(file:File,page:number):Promise<Blob>{
  const type=file.type||(/\.pdf$/i.test(file.name)?'application/pdf':'');
  if(type==='application/pdf')return renderPdfPage(file,page);
  let bitmap:ImageBitmap;
  try{bitmap=await createImageBitmap(file);}
  catch{if(ACCEPTED.includes(type)&&file.size<=MAX_UPLOAD)return file;throw Error('invalid_file');}
  try{
    const side=Math.max(bitmap.width,bitmap.height);
    if(ACCEPTED.includes(type)&&file.size<=MAX_UPLOAD&&side<=MAX_SIDE)return file;
    const scale=Math.min(1,MAX_SIDE/side),canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
    const context=canvas.getContext('2d');if(!context)throw Error('invalid_file');
    context.fillStyle='#fff';context.fillRect(0,0,canvas.width,canvas.height);context.drawImage(bitmap,0,0,canvas.width,canvas.height);
    return await encodeCanvas(canvas);
  }finally{bitmap.close();}
}

export class MPSpatialEditor extends LitElement {
  static properties={plan:{attribute:false},fallback:{attribute:false},hass:{attribute:false},areas:{attribute:false},floors:{attribute:false},devices:{attribute:false},draft:{state:true},usingDefault:{state:true},candidate:{state:true},message:{state:true},detail:{state:true},busy:{state:true},selected:{state:true},floorIndex:{state:true},file:{state:true},page:{state:true},confirmed:{state:true},phase:{state:true},dialogOpen:{state:true},warnings:{state:true},tick:{state:true},model:{state:true},quality:{state:true},info:{state:true},errorCode:{state:true},source:{state:true},sourceUrl:{state:true},view:{state:true},detection:{state:true},history:{state:true},walls:{state:true},recomputing:{state:true},applying:{state:true},entitySearch:{state:true},asking:{state:true},placing:{state:true},fixtures:{state:true},level:{state:true},siteImport:{state:true},siteBusy:{state:true},siting:{state:true},roomTab:{state:true},furnishing:{state:true},movable:{state:true},moves:{state:true},palette:{attribute:false},whole:{state:true},wall:{state:true},locked:{state:true},measuring:{state:true},above:{state:true},walls3d:{state:true},stage:{state:true},seating:{state:true}};
  static styles=[studioControls,css`
    :host{display:block;position:relative;height:100%;min-height:0;overflow:hidden}*{box-sizing:border-box}
    h2{font:600 28px/1.2 var(--face);letter-spacing:-.01em}h2:focus{outline:none}h3{font:600 17px/1.3 var(--face);color:var(--ice);margin-top:10px}p{font-size:15px}.muted{font-size:13px;line-height:1.5;color:var(--t2)}.warning{color:var(--gold)}
    /* The house fills the page, its settings stand beside it. */
    .workspace{height:100%;display:grid;grid-template:"house panel" minmax(0,1fr)/minmax(0,1fr) var(--panel,436px)}
    .house{grid-area:house;position:relative;min-width:0;min-height:0;overflow:hidden}.house mp-spatial-viewer{position:absolute;inset:0;margin:0;-webkit-mask:linear-gradient(90deg,#000 calc(100% - 44px),transparent);mask:linear-gradient(90deg,#000 calc(100% - 44px),transparent);--stage-top:calc(var(--bar,0px) + 58px)}
    .panel{grid-area:panel;position:relative;z-index:1;min-width:0;margin-top:var(--bar,0px);padding:10px var(--edge,28px) 48px 26px;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:rgba(191,225,255,.3) transparent}
    .panel,.panel>fieldset,.panel section,.box{display:flex;flex-direction:column;gap:14px}.panel>*,.panel>fieldset>*{flex:none;min-width:0}fieldset{margin:0;padding:0;border:0;min-width:0}
    .floors{position:absolute;left:var(--edge,28px);right:20px;top:calc(var(--bar,0px) + 6px);z-index:2}.tools{position:absolute;left:var(--edge,28px);right:20px;bottom:18px;z-index:2}
    :is(.floors,.tools) button:not(.icon-button):not(.power-button){color:var(--t1);text-shadow:0 1px 10px rgba(0,8,18,.9),0 0 2px rgba(0,8,18,.75)}.tools button:disabled{color:var(--t2)}
    .title{display:grid;gap:2px}.back:not(.icon-button):not(.power-button){justify-self:start;gap:6px;min-height:36px;padding:0}.back .mp-icon{rotate:180deg}
    /* Lines, words and fields. */
    button{cursor:pointer}button:disabled{opacity:.45;cursor:default}.lines .line>span{min-width:0}.line small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.line em{flex:none;max-width:55%;overflow:hidden;text-overflow:ellipsis}.line em.watch{color:var(--watch)}.line.still{border-bottom:1px solid var(--line)}
    label{display:flex;flex-direction:column;gap:6px;flex:1;min-width:120px;font-size:15px}label.switch{flex-direction:row;flex:none}input,select{max-width:100%;width:100%}select option{background:#0b253d;color:#eef6ff}
    .row{display:flex;flex-wrap:wrap;align-items:end;gap:10px 14px}.row>button{flex:none}.check{flex-direction:row;align-items:center;gap:12px;min-height:44px}.check input,.entity-list input{flex:none;width:20px;height:20px;min-height:20px;margin:0}
    .words .danger:not(.icon-button):not(.power-button),button.danger:not(.icon-button):not(.power-button){color:#ffbda9}
    .panel .words button:not(.primary):not(.danger):not(.icon-button):not(.power-button){color:var(--ice)}
    .kinds.words{gap:0 22px}.box{padding:14px 0;border-top:1px solid var(--line)}.box strong,.equipment-head strong{font-weight:600}.default,.note{padding:10px 0 10px 14px;border-left:2px solid #7cc4ff;font-size:13px;line-height:1.5;color:var(--t1)}.default p{margin-top:4px;font-size:13px}.note.quiet{position:absolute;width:1px;height:1px;padding:0;border:0;overflow:hidden;clip-path:inset(50%)}.note small{display:block;margin-top:6px;overflow-wrap:anywhere}
    details{margin:0}details[open]>summary~*{margin-bottom:12px}summary{cursor:pointer;list-style:none;gap:9px}summary::-webkit-details-marker{display:none}summary::before{content:"";width:7px;height:7px;border:solid currentColor;border-width:0 2px 2px 0;rotate:-45deg;transition:rotate .15s}details[open]>summary::before{rotate:45deg}
    .points{display:grid;grid-template-columns:repeat(3,minmax(0,1fr)) auto;gap:8px;margin:8px 0}.points button{width:32px;justify-content:center;font-size:20px}
    .equipment-head{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:4px 14px}
    .equipment{list-style:none;padding:0}.equipment li{display:flex;align-items:center;gap:12px;min-height:52px;padding:5px 0;border-bottom:1px solid var(--line)}.equipment .mp-icon{color:var(--ice)}.equipment li>span:not(.mp-icon){flex:1;min-width:0}.equipment small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.equipment select{flex:none;width:9.5em}.equipment button{flex:none}
    .fixture{display:grid;gap:14px}.fixture-head{display:grid;grid-template-columns:auto minmax(0,1fr) minmax(0,1fr);align-items:center;gap:10px}.fixture-head>.mp-icon{color:var(--ice)}.fixture-head>button{grid-column:2}.fixture-head>button~button{grid-column:3;grid-row:2;justify-self:end}.fixture.placing [aria-pressed=true]{color:#fff!important;font-weight:600!important}
    .dims{display:grid;gap:12px}.dims .dim{display:flex;gap:12px;align-items:center}.dims .dim input[type=range]{flex:1;min-width:0}.dims .dim input[type=number]{width:92px;flex:none}.dims label b{font-weight:600}.dims label.custom b{color:var(--ice)}
    .entity-list{display:grid;gap:0;max-height:264px;overflow:auto;overscroll-behavior:contain}.entity-list label{flex-direction:row;align-items:center;gap:12px;min-height:52px;padding:6px 0;border-bottom:1px solid var(--line)}.entity-list span{min-width:0;overflow:hidden;text-overflow:ellipsis}.entity-list small{display:block;overflow:hidden;text-overflow:ellipsis}
    .furnish .kinds{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:0 14px;padding:0;list-style:none}section.furnish{border:0;padding:0}.furnish h3{font:600 28px/1.2 var(--face);color:var(--t1);margin:0}
    .file-button,.backdrop-tools .file{position:relative;flex:none;flex-direction:row;align-items:center;gap:8px;min-width:0;min-height:44px;color:var(--ice);cursor:pointer}.file-button input{display:none}.file-button:focus-within{outline:2px solid #8fd0ff;outline-offset:3px;border-radius:8px}.site mp-site-plan{--mp-stage-height:min(56vh,360px)}
    .panel .box mp-spatial-viewer{--mp-stage-height:260px}
    .tabs{display:flex;gap:4px 22px;margin:14px 0 0}.tabs button:not(.icon-button):not(.power-button){color:var(--t2);padding:0}.tabs button[aria-selected=true]:not(.icon-button):not(.power-button){color:#fff;font-weight:600;background:linear-gradient(#7cc4ff,#7cc4ff) 0 calc(100% - 5px)/100% 2px no-repeat}
    dialog button.primary{padding:0 18px}dialog .muted{margin-top:8px}
    /* A narrow tablet lying down, then the house above its settings: upright, and on a phone. */
    :host([size=tablet]) .workspace{grid-template-columns:minmax(0,1fr) var(--panel,380px)}:host([size=tablet]) :is(h2,.furnish h3){font-size:24px}:host([size=phone]) :is(h2,.furnish h3){font-size:22px}
    :host([size=phone]) .workspace{grid-template:"house" minmax(210px,46%) "panel" minmax(0,1fr)/minmax(0,1fr)}
    :host([size=phone]) .panel{padding:8px 20px 28px;gap:12px}:host([size=phone]) .floors{left:20px;top:0}:host([size=phone]) .tools{left:0;right:0;bottom:0;padding:0 20px}
    :host([size=phone]) .fixture>.row{flex-direction:column;align-items:stretch}:host([size=phone]) .fixture>.row>*{width:100%}
    :host(:not([size=desktop])) :is(.floors,.tools){flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;overscroll-behavior-x:contain}:is(.floors,.tools) button{flex:none}:host([size=phone]) .tools{-webkit-mask:linear-gradient(90deg,transparent,#000 20px,#000 calc(100% - 34px),transparent);mask:linear-gradient(90deg,transparent,#000 20px,#000 calc(100% - 34px),transparent)}
    @media(orientation:portrait){:host([size=tablet]) .workspace{grid-template:"house" minmax(260px,46%) "panel" minmax(0,1fr)/minmax(0,1fr)}:host([size=tablet]) .panel{padding:16px var(--edge,28px) 40px}}
    @media(max-height:560px){.tools{bottom:2px}}
    @media(max-height:560px) and (orientation:landscape){:host([size=phone]) .workspace{grid-template:"house panel" minmax(0,1fr)/minmax(0,1fr) minmax(280px,44%)}:host([size=phone]) .panel{padding:4px 16px 20px}}
    @media (prefers-reduced-motion:reduce){summary::before{transition:none}}
    dialog.job{width:min(920px,calc(100vw - 24px));max-height:calc(100dvh - 24px);overflow:auto;padding:22px;border:1px solid #9fd2ff40;border-radius:calc(var(--mp-radius,22px) * 22 / 22);color:#eef6ff;background:linear-gradient(150deg,#12344ff2,#071a2cfa 70%);box-shadow:0 30px 80px #000a,inset 0 1px #ffffff1f}
    dialog.job.wide{width:min(1800px,calc(100vw - 24px));padding:18px 20px}dialog.job.wide mp-spatial-viewer{--mp-stage-height:max(42vh,min(100dvh - 330px,760px))}
    dialog.job::backdrop{background:#020a14a6;backdrop-filter:blur(6px)}
    dialog.ask{width:min(400px,calc(100vw - 24px));padding:20px;border:1px solid #9fd2ff40;border-radius:calc(var(--mp-radius,22px) * 20 / 22);color:#eef6ff;background:linear-gradient(150deg,#12344ff2,#071a2cfa 70%);box-shadow:0 30px 80px #000a,inset 0 1px #ffffff1f}
    dialog.ask::backdrop{background:#020a14a6;backdrop-filter:blur(6px)}
    dialog.ask h3{margin:0;font:600 20px/1.25 var(--face)}dialog.ask p{margin:10px 0 0;font-size:15px;color:var(--t2)}
    .ask-actions{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:9px;margin-top:18px}
    .job-head{display:flex;align-items:center;gap:14px}.job-head small{display:block;font-size:13px;color:var(--t2)}.job-head h3{margin:3px 0 0;font:600 24px/1.2 var(--face)}.job-head p{margin:5px 0 0;font-size:13px;overflow-wrap:anywhere}
    .job-orb{position:relative;display:grid;place-items:center;width:52px;height:52px;flex:0 0 auto;overflow:hidden;border-radius:calc(var(--mp-radius,22px) * 16 / 22);color:#dff0ff;background:radial-gradient(circle at 30% 25%,color-mix(in srgb,var(--mp-accent,#69b7ff) 40%,transparent),color-mix(in srgb,var(--mp-accent,#69b7ff) 8%,transparent));border:1px solid color-mix(in srgb,var(--mp-accent,#69b7ff) 33%,transparent);box-shadow:0 0 28px color-mix(in srgb,var(--mp-accent,#69b7ff) 20%,transparent)}
    .job-orb.scan::after{content:'';position:absolute;left:9px;right:9px;top:12px;height:2px;border-radius:2px;background:#a6e3ff;box-shadow:0 0 10px #a6e3ff;animation:scan 1.5s ease-in-out infinite alternate}
    .job-orb.ok{color:#caffe2;background:radial-gradient(circle at 30% 25%,#5fe0a066,#5fe0a014);border-color:#6fe3aa66;box-shadow:0 0 28px #4fd18b33}.job-orb.fail{color:#ffd0c2;background:radial-gradient(circle at 30% 25%,#ff8a6a55,#ff8a6a12);border-color:#ff9f8566;box-shadow:0 0 28px #ff8a6a26}
    .steps{list-style:none;margin:20px 0 14px;padding:0;display:grid;gap:8px}.steps li{display:flex;align-items:center;gap:11px;padding:10px 12px;border-radius:calc(var(--mp-radius,22px) * 12 / 22);background:#ffffff08;border:1px solid #d6ecff14;color:#8fa6ba}
    .steps li.current{color:#fff;border-color:color-mix(in srgb,var(--mp-accent,#69b7ff) 33%,transparent);background:color-mix(in srgb,var(--mp-accent,#69b7ff) 8%,transparent)}.steps li.done{color:#bfe9d2}.steps time{margin-left:auto;font-variant-numeric:tabular-nums;color:#cfe6ff}
    .steps .dot{display:grid;place-items:center;width:18px;height:18px;flex:0 0 auto;border-radius:50%;border:2px solid #8fa6ba66}.steps .current .dot{border-color:var(--mp-accent,#69b7ff);border-top-color:transparent;animation:spin 1s linear infinite}.steps .done .dot{border-color:#4fd18b;background:#4fd18b;color:#062a18}
    .bar{height:4px;overflow:hidden;border-radius:99px;background:#ffffff14}.bar span{display:block;width:35%;height:100%;border-radius:inherit;background:linear-gradient(90deg,transparent,var(--mp-accent,#69b7ff),transparent);animation:slide 1.4s ease-in-out infinite}
    .job-status{margin:14px 0 0;color:#dbe9f5}.job-status.failure{color:#ffd9cf}.job-status small{display:block;margin-top:8px;color:#9fb6ca;font:13px/1.4 ui-monospace,monospace;overflow-wrap:anywhere}
    .warnings{margin:12px 0 0;padding:10px 14px 10px 30px;border-radius:calc(var(--mp-radius,22px) * 12 / 22);background:#ffd36a12;border:1px solid #ffd36a33;color:#ffe3a3;font-size:13px}
    .job-actions{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px;margin-top:18px}.job.level .job-actions{position:sticky;bottom:-22px;z-index:2;margin:18px -20px -22px;padding:12px 20px 2px;background:linear-gradient(180deg,transparent,#071a2cf5 28%)}.job mp-spatial-viewer{--mp-stage-height:min(42vh,360px);margin:16px 0 0}
    .backdrop-tools{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:14px 0 0}.backdrop-tools>span{color:#9fb6ca;font-size:13px}
    .backdrop-tools button,.backdrop-tools .file{min-height:36px;padding:0 12px;border-radius:calc(var(--mp-radius,22px) * 10 / 22)}.backdrop-tools button[aria-pressed=true]{background:#2a648e;border-color:var(--mp-accent,#69b7ff)}.backdrop-tools .step{padding:0 9px;font-variant-numeric:tabular-nums}
    .backdrop-tools .file{position:relative;flex:none;flex-direction:row;align-items:center;gap:6px;min-width:0;border:1px solid #b2d7f23b;background:#0b253d;cursor:pointer}.backdrop-tools .file:focus-within{outline:2px solid var(--mp-accent,#69b7ff)}
    .backdrop-tools .file input{position:absolute;inset:0;width:100%;min-height:0;padding:0;opacity:0;cursor:pointer}
    .backdrop-tools .page{flex:none;flex-direction:row;align-items:center;gap:6px;min-width:0;margin-left:auto;color:#9fb6ca;font-size:13px}.backdrop-tools .page input{width:64px;min-height:36px;padding:4px 8px}.pending-level p{margin:6px 0 0}.pending-level .row{margin-bottom:0}
    @keyframes scan{to{top:36px}}@keyframes spin{to{transform:rotate(1turn)}}@keyframes slide{from{transform:translateX(-100%)}to{transform:translateX(300%)}}
    @media (prefers-reduced-motion:reduce){.job-orb.scan::after,.steps .current .dot,.bar span{animation:none}}
    dialog.site-import{width:min(1400px,calc(100vw - 24px));max-height:calc(100dvh - 24px);overflow:auto;padding:22px;border:1px solid #9fd2ff40;border-radius:calc(var(--mp-radius,22px) * 22 / 22);color:#eef6ff;background:linear-gradient(150deg,#12344ff2,#071a2cfa 70%);box-shadow:0 30px 80px #000a,inset 0 1px #ffffff1f}
    dialog.site-import::backdrop{background:#020a14a6;backdrop-filter:blur(6px)}dialog.site-import h3{margin:0 0 6px;font:600 19px/1.25 var(--mp-display-font,system-ui),sans-serif}
    .site-grid{display:grid;gap:16px;grid-template-columns:minmax(260px,.75fr) minmax(0,1.5fr);margin-top:12px}.site-grid input[type=search]{width:100%}
    .site-grid mp-site-plan{--mp-stage-height:min(60vh,560px)}
    .layer-list{max-height:min(56vh,560px);overflow:auto;display:grid;gap:3px;margin-top:8px;padding-right:4px}
    .layer-row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 8px;align-items:center;padding:5px 8px;border-radius:calc(var(--mp-radius,22px) * 10 / 22);background:#ffffff08}.layer-row small{color:#9fb6ca}
    .layer-row .check{min-width:0;gap:8px}.layer-row .check span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.layer-row select{grid-column:1/-1;min-height:34px;padding:4px 8px}
    @media (max-width:760px){.site-grid{grid-template-columns:1fr}}
  `];
  plan?:SpatialPlan;fallback?:SpatialPlan;hass?:Hass;areas:HAArea[]=[];floors:HAFloor[]=[];
  /** Entities as discovered, with the room chosen in MP Nexus: rooms that follow an area show its equipment. */
  devices:LogicalDevice[]=[];
  /** Colours of the plan, those of the dashboard. */
  palette:PlanPalette=DEFAULT_PALETTE;
  private entitySearch='';
  /** Every level at once, the wall touched, what the tools do, and the bands of the house kept for the words over it. */
  private whole=true;private wall?:number;private locked=false;private measuring=false;private above=false;private walls3d=true;
  private stage={top:60,right:20,bottom:70,left:20};private size:StudioSize='desktop';private synced='';
  private measure=new ResizeObserver(()=>{
    if(!this.clientWidth)return;
    this.size=studioSize(this.clientWidth);this.setAttribute('size',this.size);
    const bar=parseFloat(getComputedStyle(this).getPropertyValue('--bar'))||0,phone=this.size==='phone'||this.clientHeight<560,next={top:bar+(phone?48:64),right:phone?12:46,bottom:phone?56:76,left:phone?12:28};
    if(JSON.stringify(next)!==JSON.stringify(this.stage))this.stage=next;
  });
  private language=new LanguageController(this);
  private resolved?:{draft:SpatialPlan;devices:LogicalDevice[];plan:SpatialPlan};
  /** Draft as the dashboard will show it. */
  private get shown(){if(!this.draft)return undefined;if(this.resolved?.draft!==this.draft||this.resolved.devices!==this.devices)this.resolved={draft:this.draft,devices:this.devices,plan:resolvePlan(this.draft,this.devices)};return this.resolved.plan;}
  private draft?:SpatialPlan;private usingDefault=false;private candidate?:SpatialPlan;private message='';private detail='';private busy=false;private selected='';private floorIndex=0;private file?:File;private page=1;private confirmed=false;
  /** Door, window, television or speaker waiting for a tap on the plan. */
  private placing?:Placing;
  /** What the confirmation window is about to remove, nothing while it is closed. */
  private asking:''|'plan'|'floor'|'building'|'site'='';
  /** A site plan being read from a DXF drawing: its layers, the kind of each one drawn, and the plan they give. */
  private siteImport?:{file:string;drawing:DxfDrawing;scale:number;kinds:Map<string,SiteKind>;filter:string;draft?:SiteDraft;error?:string};
  private siteBusy=false;
  /** The house edited waits for a tap on the site plan to stand there. */
  private siting=false;
  /** A level being edited on its plan, « Modifier le plan ». */
  private level?:LevelEdit;private levelCache?:{draft:LevelDraft;backdrop?:LevelBackdrop;zones:SpatialPlan;preview:SpatialPlan;walls:Walls};
  /** Images shown while a level is edited on its plan, let go when it ends. */
  private urls=new Set<string>();
  /** The analysed plan being sent to Home Assistant, before the draft becomes the level. */
  private applying=false;
  private timer?:ReturnType<typeof setTimeout>;private disposed=false;private generation=0;private startedAt=0;
  /** Analysis window: progress while `busy`, then the draft or the failure. */
  private phase?:'preparing'|'uploading'|'analyzing'|'done'|'error';private dialogOpen=false;private jobId='';private warnings:string[]=[];private elapsed=0;private tick=0;private ticker?:ReturnType<typeof setInterval>;
  /** Model of the running or last analysis, as reported by Home Assistant (direct mode only). */
  private model='';private errorCode='';
  /** Model chosen before the analysis; none: the one in the integration options. */
  private quality?:Quality;private info?:ModelInfo;private infoLoading=false;
  /** Quota refused by Google, and when a per-minute limit lets "Réessayer" through again. */
  private quotaInfo?:Quota;private retryAt=0;
  private get modelLabel(){return MODELS[this.model]?.label??'Gemini';}
  private get alternative(){const current=MODELS[this.model];return current?Object.values(MODELS).find(m=>m.quality!==current.quality):undefined;}
  /** Image sent to Gemini and the mapping of the draft onto it, for the rooms drawn over the plan. */
  private source?:Source;private sourceUrl='';private sourceBlob?:Blob;private view:'overlay'|'3d'='overlay';
  /** Rooms as detected (0-1000 over the image), edited in the result window; undo keeps the previous states. */
  private detection?:DetectionRoom[];private walls?:Walls;private recomputing=false;
  /** Doors, windows, televisions and speakers placed on the draft's image; undo goes back through them and the rooms alike. */
  private fixtures:DraftFixture[]=[];private history:(DetectionRoom[]|{fixtures:DraftFixture[]})[]=[];
  private attached?:{candidate:SpatialPlan;fixtures:DraftFixture[];source:Source;plan:SpatialPlan};
  /** The draft as the level will get it, with the doors, windows, televisions and speakers placed on its image. */
  private get drafted(){
    const {candidate,fixtures,source}=this;
    if(!candidate||!source||!fixtures.length)return candidate;
    if(this.attached?.candidate!==candidate||this.attached.fixtures!==fixtures||this.attached.source!==source)this.attached={candidate,fixtures,source,plan:attachFixtures(candidate,fixtures,source).plan};
    return this.attached.plan;
  }
  connectedCallback(){super.connectedCallback();this.disposed=false;this.measure.observe(this);this.addEventListener('keydown',this.escaped);}
  protected firstUpdated(){this.renderRoot.addEventListener('input',followRange);}
  disconnectedCallback(){
    super.disconnectedCallback();this.disposed=true;this.measure.disconnect();this.removeEventListener('keydown',this.escaped);this.generation++;clearTimeout(this.timer);clearInterval(this.ticker);
    // Leaving the Studio: free the server for the next analysis instead of letting an orphan job run.
    if(this.jobId)void this.stopJob(this.jobId);
    this.busy=false;this.jobId='';this.phase=undefined;this.dialogOpen=false;this.setSource();
    for(const url of this.urls)URL.revokeObjectURL(url);
    this.urls.clear();
  }
  protected updated(){
    fillRanges(this.renderRoot);
    // The house shows what the settings are about, whichever of the two was touched.
    const floor=this.floor,room=this.room,all=this.whole&&this.levels.length>1,at=!floor||this.furnishing?'':room?`room:${room.id}`:all?`house:${this.house}`:`level:${floor.id}`,viewer=this.workspaceViewer;
    if(at!==this.synced&&viewer&&floor){this.synced=at;if(at)if(room)viewer.showRoom(room.id);else viewer.showLevel(all?'':floor.id);}
    const dialog=this.renderRoot.querySelector<HTMLDialogElement>('dialog.job:not(.level)');
    if(dialog&&this.dialogOpen&&!dialog.open)dialog.showModal();else if(dialog&&!this.dialogOpen&&dialog.open)dialog.close();
    // The level being edited on its plan: its window is only on the page while it is open.
    const level=this.renderRoot.querySelector<HTMLDialogElement>('dialog.level');
    if(level&&!level.open)level.showModal();
    // Closing the confirmation takes its window off the page, so it only ever has to be opened.
    const site=this.renderRoot.querySelector<HTMLDialogElement>('dialog.site-import');
    if(site&&!site.open)site.showModal();
    const ask=this.renderRoot.querySelector<HTMLDialogElement>('dialog.ask');
    if(ask&&!ask.open)ask.showModal();
  }
  /** What the viewer arranges, the same object while nothing changes. */
  private arrangingNow?:NonNullable<MPSpatialEditor['arranging']>;
  protected willUpdate(changed:PropertyValues){
    this.toggleAttribute('furnishing',!!this.furnishing);
    if(changed.has('plan')&&this.plan!==this.draft){this.draft=this.plan?structuredClone(this.plan):undefined;this.usingDefault=false;this.floorIndex=0;this.whole=true;this.selected='';}
    // Without a saved plan, start from the schematic plan of the HA areas (refreshed while untouched).
    if(!this.plan&&this.fallback&&(!this.draft||(this.usingDefault&&changed.has('fallback')))){this.draft=structuredClone(this.fallback);this.usingDefault=true;this.floorIndex=0;}
    const arranging=this.arranging;if(JSON.stringify(arranging)!==JSON.stringify(this.arrangingNow))this.arrangingNow=arranging;
    if(changed.has('hass')&&this.hass&&!this.infoLoading){this.infoLoading=true;void this.loadInfo();}
  }
  /** Models offered before the analysis: the last one chosen in this browser, else the one in the options. */
  private async loadInfo(){
    try{
      const info=await this.hass!.callWS<ModelInfo>({type:'mp_glass/spatial/info'});
      let stored:string|null=null;
      try{stored=localStorage.getItem(QUALITY_KEY);}catch{/* Storage blocked: the options decide. */}
      this.info=info;
      if(info.backend==='gemini')this.quality=stored==='precise'||stored==='fast'?stored:info.quality??undefined;
    }catch{/* Older integration or not an administrator: the options decide. */}
  }
  private choose(quality?:Quality){
    this.quality=quality;
    try{if(quality)localStorage.setItem(QUALITY_KEY,quality);else localStorage.removeItem(QUALITY_KEY);}catch{/* Kept for this page only. */}
  }
  private get floor(){return this.draft?.floors[this.floorIndex]??this.draft?.floors[0];}
  private get room(){return this.selected?this.floor?.rooms.find(r=>r.id===this.selected):undefined;}
  private get levels(){return this.draft&&this.floor?this.houseFloors(this.draft,this.house):[];}
  /** The house of the level edited, '' on a plan of a single house. */
  private get house(){return this.draft&&this.floor?floorBuilding(this.draft,this.floor):'';}
  /** Levels of a house, in the order of the plan. */
  private houseFloors(plan:SpatialPlan,house:string){return plan.floors.filter(f=>floorBuilding(plan,f)===house);}
  /** A level for `house`, with a room to start from. */
  /** The floor whose place in the house is being set is seen with the others. */
  private seating=false;
  /** How far the floor is moved across the house (`axis` 0) or along it (1), in metres. */
  private seatField(floor:SpatialFloor,axis:0|1){
    const label=axis?tr('Vers l’avant ou l’arrière (m)'):tr('Vers la gauche ou la droite (m)'),value=floor.shift?.[axis]??0;
    const set=(next:number)=>{if(!Number.isFinite(next))return;const at=round(Math.min(30,Math.max(-30,next)));this.workspaceViewer?.wholeHouse();this.mutate(p=>{const f=p.floors[this.floorIndex]!,shift:Point=[...(f.shift??[0,0])] as Point;shift[axis]=at;if(shift[0]||shift[1])f.shift=shift;else delete f.shift;});};
    return html`<div class="row"><label>${label}<input type="number" min="-30" max="30" step="0.1" .value=${String(value)} @change=${(e:Event)=>set(Number((e.target as HTMLInputElement).value))}></label><button aria-label=${`${label} −`} @click=${()=>set(value-.1)}>${mpIcon('minus',16)}</button><button aria-label=${`${label} +`} @click=${()=>set(value+.1)}>${mpIcon('plus',16)}</button></div>`;
  }
  private get workspaceViewer(){return this.renderRoot.querySelector<MPSpatialViewer>('.house mp-spatial-viewer');}
  private newFloor(house:string,name=tr('Rez-de-chaussée'),elevation=0):SpatialFloor{return {id:`floor-${shortId()}`,name,elevation,height:2.6,...(house?{buildingId:house}:{}),rooms:[{id:'room-1',name:tr('Nouvelle pièce'),polygon:[[0,0],[4,0],[4,4],[0,4]]}]};}
  /**
   * A new house of the domain, with a first level to draw. The first one added turns the plan into a domain: the levels it
   * already has become its main house.
   */
  private addHouse=()=>{
    const plan=this.draft;
    if(!plan||(plan.buildings?.length??0)>=MAX_BUILDINGS||plan.floors.length>=MAX_SITE_FLOORS)return;
    const id=`house-${shortId()}`;let index=0;
    this.mutate(p=>{
      if(!p.buildings?.length){const main=`house-${shortId()}`;p.buildings=[{id:main,name:tr('Maison principale')}];for(const f of p.floors)f.buildingId=main;}
      p.buildings.push({id,name:tr('Maison {n}',{n:p.buildings.length+1})});
      p.floors.push(this.newFloor(id));index=p.floors.length-1;
    });
    if(this.draft!==plan){this.floorIndex=index;this.whole=true;this.selected='';this.entitySearch='';this.placing=undefined;this.message=tr('Maison ajoutée avec un premier niveau. Dessinez-le ou importez son plan, puis cliquez sur Enregistrer dans le Studio.');}
  };
  /** The house chosen opens on its first level. */
  private chooseHouse(id:string){
    const index=this.draft?.floors.findIndex(f=>floorBuilding(this.draft!,f)===id)??-1;
    if(index<0||index===this.floorIndex)return;
    this.floorIndex=index;this.whole=true;this.selected='';this.entitySearch='';this.placing=undefined;
  }
  /** Houses are offered in the order of the plan: the house edited moves up or down one place. */
  private moveHouse(step:-1|1){
    const house=this.house;
    this.mutate(p=>{const list=p.buildings!,i=list.findIndex(b=>b.id===house),j=i+step;if(i<0||j<0||j>=list.length)return;[list[i],list[j]]=[list[j]!,list[i]!];});
  }
  /** The level edited goes to another house, never beyond the levels a house may hold. */
  private moveFloor(id:string){
    const plan=this.draft,floor=this.floor;
    if(!plan||!floor||id===this.house)return;
    if(this.houseFloors(plan,id).length>=MAX_FLOORS){this.message=tr('Cette maison a déjà {n} niveaux, le maximum.',{n:MAX_FLOORS});this.requestUpdate();return;}
    const index=this.floorIndex;
    this.mutate(p=>{p.floors[index]!.buildingId=id;});
  }
  /** The house edited goes away with its levels; another house with a level always remains. */
  private removeHouse=()=>{
    this.asking='';
    const plan=this.draft,house=this.house,name=plan?.buildings?.find(b=>b.id===house)?.name??'';
    if(!plan||(plan.buildings?.length??0)<=1||plan.floors.every(f=>floorBuilding(plan,f)===house))return;
    this.mutate(p=>{p.floors=p.floors.filter(f=>floorBuilding(p,f)!==house);p.buildings=p.buildings!.filter(b=>b.id!==house);});
    if(this.draft===plan)return;
    this.floorIndex=0;this.whole=true;this.selected='';this.entitySearch='';this.placing=undefined;
    this.message=tr('Maison « {name} » supprimée. Cliquez sur Enregistrer dans le Studio.',{name});
  };
  /** Reads a DXF drawing and opens the choice of its layers, those that look like a site plan already ticked. */
  private readSite=async(e:Event)=>{
    const input=e.target as HTMLInputElement,file=input.files?.[0];
    input.value='';
    if(!file)return;
    this.siteBusy=true;this.message=tr('Lecture du plan de masse…');this.detail='';
    try{
      // A large drawing takes a second or two: the message shows first.
      await new Promise(resolve=>setTimeout(resolve,30));
      const drawing=parseDxf(decodeDxf(await file.arrayBuffer())),kinds=new Map<string,SiteKind>();
      for(const layer of drawing.layers){const kind=guessKind(layer.name);if(kind)kinds.set(layer.name,kind);}
      this.siteImport={file:file.name,drawing,scale:guessScale(drawing,kinds.keys()),kinds,filter:''};
      this.buildSiteDraft();this.message='';
    }catch(error){this.message=planError(error);}
    finally{this.siteBusy=false;}
  };
  private buildSiteDraft(){
    const s=this.siteImport;
    if(!s)return;
    try{this.siteImport={...s,draft:buildSite(s.drawing,{layers:s.kinds,scale:s.scale}),error:undefined};}
    catch(error){this.siteImport={...s,draft:undefined,error:planError(error)};}
  }
  /** A layer drawn as `kind`, or left out with ''. */
  private siteLayer(name:string,kind:SiteKind|''){
    const s=this.siteImport;
    if(!s)return;
    const kinds=new Map(s.kinds);
    if(kind)kinds.set(name,kind);else kinds.delete(name);
    this.siteImport={...s,kinds};this.buildSiteDraft();
  }
  private applySite=()=>{
    const draft=this.siteImport?.draft;
    if(!draft)return;
    this.mutate(p=>{p.site=draft.site;});
    this.siteImport=undefined;
    this.message=tr('Plan de masse prêt. Placez chaque maison dessus, puis cliquez sur Enregistrer dans le Studio.');
  };
  private removeSite=()=>{
    this.asking='';this.siting=false;
    this.mutate(p=>{delete p.site;for(const b of p.buildings??[])delete b.site;});
    this.message=tr('Plan de masse supprimé. Cliquez sur Enregistrer dans le Studio.');
  };
  /** The house edited stands where the site plan was touched, with the outline of the building drawn there if any. */
  private sitePicked=(e:CustomEvent<{at:Point}>)=>{
    const site=this.draft?.site,house=this.house;
    if(!this.siting||!site||!house)return;
    const at=e.detail.at,outline=outlineAt(site,at);
    this.siting=false;
    this.mutate(p=>{const b=p.buildings?.find(x=>x.id===house);if(b)b.site={at,...(outline?{outline}:{})};});
    this.message=outline?tr('Maison placée avec le contour de ses murs. Cliquez sur Enregistrer dans le Studio.'):tr('Maison placée. Aucun contour de bâtiment n’entoure ce point : seul son repère est affiché. Cliquez sur Enregistrer dans le Studio.');
  };
  /** The site plan of the domain: imported from a DXF drawing, the house edited placed on it. */
  private siteEditor(plan:SpatialPlan){
    const site=plan.site,houses=plan.buildings??[],current=houses.find(b=>b.id===this.house),whole=new Intl.NumberFormat(locale(),{maximumFractionDigits:0});
    const input=(label:MessageKey)=>html`<label class="file-button">${mpIcon('plan',16)}<span>${tr(label)}</span><input type="file" accept=".dxf" ?disabled=${this.siteBusy} @change=${this.readSite}></label>`;
    if(!site)return html`<div class="box site"><strong>${tr('Plan de masse du domaine')}</strong><p class="muted">${tr('Importez le plan de masse depuis un fichier DXF (AutoCAD, BricsCAD…) : ses limites, allées, bâtiments et piscines deviennent le plan du domaine, sur lequel chaque maison est placée. Les équipements (éclairage, audio, caméras, arrosage) pourront être importés plus tard.')}</p><div class="row">${input('Importer un DXF')}</div></div>`;
    const placed=houses.flatMap(b=>b.site?[{id:b.id,name:b.name,at:b.site.at,...(b.site.outline?{outline:b.site.outline}:{})}]:[]);
    return html`<div class="box site"><strong>${tr('Plan de masse du domaine')}</strong>
      <p class="muted">${tr('{w} × {h} m · {n} calque|{w} × {h} m · {n} calques',{w:whole.format(site.width),h:whole.format(site.height),n:site.layers.length})}</p>
      ${current?html`<div class="row"><button class=${this.siting?'primary':''} @click=${()=>{this.siting=!this.siting;}}>${mpIcon('pin',16)}${this.siting?tr('Annuler le placement'):current.site?tr('Déplacer « {name} » sur le plan',{name:current.name}):tr('Placer « {name} » sur le plan',{name:current.name})}</button>${current.site?html`<button @click=${()=>this.mutate(p=>{const b=p.buildings?.find(x=>x.id===current.id);if(b)delete b.site;})}>${tr('Retirer du plan de masse')}</button>`:nothing}</div>`:html`<p class="muted">${tr('Ajoutez des maisons au domaine pour les placer sur le plan de masse.')}</p>`}
      <mp-site-plan .site=${site} .houses=${placed} .selected=${this.house} ?picking=${this.siting} @site-pick=${this.sitePicked} @house-select=${(e:CustomEvent<{id:string}>)=>this.chooseHouse(e.detail.id)}></mp-site-plan>
      <div class="row">${input('Remplacer par un autre DXF')}<button class="danger" @click=${()=>{this.asking='site';}}>${tr('Supprimer le plan de masse')}</button></div></div>`;
  }
  /** The layers of the drawing to tick, what each one shows, the unit of the drawing and the plan they give. */
  private siteDialog(){
    const s=this.siteImport;
    if(!s)return nothing;
    const filter=s.filter.trim().toLowerCase(),d=s.draft,whole=new Intl.NumberFormat(locale(),{maximumFractionDigits:0});
    const layers=s.drawing.layers.filter(l=>!filter||l.name.toLowerCase().includes(filter)).sort((a,b)=>Number(s.kinds.has(b.name))-Number(s.kinds.has(a.name)));
    const units:number[]=SITE_UNITS.includes(s.scale as typeof SITE_UNITS[number])?[...SITE_UNITS]:[...SITE_UNITS,s.scale];
    return html`<dialog class="site-import" aria-labelledby="site-title" @close=${()=>{this.siteImport=undefined;}}>
      <h3 id="site-title">${tr('Plan de masse · {file}',{file:s.file})}</h3>
      <p class="muted">${tr('Cochez les calques à dessiner et indiquez ce qu’ils représentent. La végétation, les cotes, les points topographiques et les équipements sont décochés : les équipements pourront être importés plus tard.')}</p>
      <div class="site-grid">
        <div><input type="search" aria-label=${tr('Filtrer les calques')} placeholder=${tr('Filtrer les calques')} .value=${s.filter} @input=${(e:Event)=>{this.siteImport={...s,filter:(e.target as HTMLInputElement).value};}}>
          <p class="muted">${tr('{n} calque dessiné|{n} calques dessinés',{n:s.kinds.size})} · ${tr('{n} calque dans le dessin|{n} calques dans le dessin',{n:s.drawing.layers.length})}</p>
          <div class="layer-list">${repeat(layers,l=>l.name,l=>{const kind=s.kinds.get(l.name);return html`<div class="layer-row"><label class="check"><input type="checkbox" .checked=${!!kind} @change=${(e:Event)=>this.siteLayer(l.name,(e.target as HTMLInputElement).checked?guessKind(l.name)??'other':'')}><span title=${l.name}>${l.name}</span></label><small>${l.count}${l.hidden?` · ${tr('masqué')}`:''}</small>${kind?html`<select aria-label=${tr('Ce que montre le calque {name}',{name:l.name})} @change=${(e:Event)=>this.siteLayer(l.name,(e.target as HTMLSelectElement).value as SiteKind)}>${SITE_KINDS.map(k=>html`<option value=${k} .selected=${k===kind}>${tr(SITE_KIND_NAMES[k])}</option>`)}</select>`:nothing}</div>`;})}</div>
        </div>
        <div>${d?html`<mp-site-plan .site=${d.site}></mp-site-plan>`:html`<p class="warning">${s.error??''}</p>`}
          <div class="row"><label>${tr('Unité du dessin')}<select @change=${(e:Event)=>{this.siteImport={...s,scale:Number((e.target as HTMLSelectElement).value)};this.buildSiteDraft();}}>${units.map(k=>html`<option value=${k} .selected=${k===s.scale}>${UNIT_NAMES[k]?tr(UNIT_NAMES[k]):tr('{n} m par unité',{n:String(k)})}</option>`)}</select></label></div>
          ${d?html`<p class="muted">${tr('{w} × {h} m · {n} points',{w:whole.format(d.site.width),h:whole.format(d.site.height),n:whole.format(d.points)})}${d.strays?` · ${tr('{n} élément éloigné ignoré|{n} éléments éloignés ignorés',{n:d.strays})}`:''}</p>`:nothing}
        </div>
      </div>
      <div class="job-actions"><button @click=${()=>{this.siteImport=undefined;}}>${tr('Annuler')}</button><button class="primary" ?disabled=${!d} @click=${this.applySite}>${tr('Utiliser ce plan de masse')}</button></div>
    </dialog>`;
  }
  /** The houses of the domain: the one of the level edited, its name, and houses added, moved or removed. */
  private housesEditor(plan:SpatialPlan){
    const houses=plan.buildings??[],full=houses.length>=MAX_BUILDINGS||plan.floors.length>=MAX_SITE_FLOORS;
    const add=html`<button ?disabled=${full} @click=${this.addHouse}>${mpIcon('home',16)}${tr('Ajouter une maison')}</button>`;
    if(!houses.length)return html`<div class="box houses"><strong>${tr('Maisons du domaine')}</strong><p class="muted">${tr('Le plan décrit une seule maison. Ajoutez une maison pour gérer plusieurs bâtiments d’un même domaine : chacune a ses niveaux et ses pièces, et l’accueil les propose l’une après l’autre.')}</p><div class="row">${add}</div></div>`;
    const current=this.house,index=houses.findIndex(b=>b.id===current),house=houses[index];
    if(!house)return nothing;
    const alone=plan.floors.every(f=>floorBuilding(plan,f)===current);
    return html`<div class="box houses"><strong>${tr('Maisons du domaine')}</strong>
      <div class="row"><label>${tr('Maison à modifier')}<select @change=${(e:Event)=>this.chooseHouse((e.target as HTMLSelectElement).value)}>${houses.map(b=>{const n=this.houseFloors(plan,b.id).length;return html`<option value=${b.id} ?disabled=${!n} .selected=${b.id===current}>${b.name} · ${tr('{n} niveau|{n} niveaux',{n})}</option>`;})}</select></label><label>${tr('Nom de cette maison')}<input maxlength="80" .value=${house.name} @change=${(e:Event)=>{const name=(e.target as HTMLInputElement).value.trim();if(name)this.mutate(p=>{p.buildings!.find(b=>b.id===current)!.name=name;});}}></label></div>
      <div class="row">${add}<button aria-label=${tr('Monter la maison')} title=${tr('Monter la maison')} ?disabled=${index<=0} @click=${()=>this.moveHouse(-1)}>↑</button><button aria-label=${tr('Descendre la maison')} title=${tr('Descendre la maison')} ?disabled=${index>=houses.length-1} @click=${()=>this.moveHouse(1)}>↓</button><button class="danger" ?disabled=${houses.length<=1||alone} @click=${()=>{this.asking='building';}}>${tr('Supprimer cette maison')}</button></div>
      <p class="muted">${tr('Chaque niveau appartient à une maison : changez-la avec « Maison du niveau », à côté du niveau à modifier.')}</p></div>`;
  }
  private commit(plan:SpatialPlan){
    try{this.draft=parseSpatial(plan);this.usingDefault=false;this.message=tr('Modifications prêtes. Cliquez sur Enregistrer dans le Studio.');this.detail='';this.dispatchEvent(new CustomEvent('spatial-change',{detail:this.draft,bubbles:true,composed:true}));}
    catch(error){this.message=planError(error);}
  }
  private mutate(edit:(plan:SpatialPlan)=>void){if(!this.draft)return;const copy=structuredClone(this.draft);edit(copy);this.commit(copy);}
  /** Edits the room shown; doors and windows follow a change of its corners (see `reattachOpenings`), those left far from every wall go. */
  private editRoom(edit:(room:SpatialRoom)=>void){
    const id=this.room?.id;let lost=0;
    const before=this.draft;
    this.mutate(plan=>{
      const room=plan.floors[this.floorIndex]?.rooms.find(r=>r.id===id);
      if(!room)return;
      const previous=structuredClone(room);edit(room);
      if(!room.openings?.length)return;
      const openings=reattachOpenings(previous,room);lost=room.openings.length-openings.length;
      if(openings.length)room.openings=openings;else delete room.openings;
    });
    if(lost&&this.draft!==before)this.message=tr('Modifications prêtes. Une porte ou une fenêtre, trop loin des murs modifiés, a été retirée : replacez-la si besoin, puis cliquez sur Enregistrer dans le Studio.|Modifications prêtes. {n} portes ou fenêtres, trop loin des murs modifiés, ont été retirées : replacez-les si besoin, puis cliquez sur Enregistrer dans le Studio.',{n:lost});
  }
  /** Bend of the side leaving a corner: 0 straightens it, ±1 is a half circle. A room with nothing curved keeps no bends at all. */
  private editBend(index:number,value:number){
    this.editRoom(room=>{
      const bend=Math.max(-1,Math.min(1,Number.isFinite(value)?value:0));
      const arcs=room.polygon.map((_,i)=>i===index?bend:room.arcs?.[i]??0);
      if(arcs.some(bent))room.arcs=arcs;else delete room.arcs;
    });
  }
  private dropVertex(index:number){
    this.editRoom(room=>{
      room.polygon.splice(index,1);
      room.arcs?.splice(index,1);
      if(!room.arcs?.some(bent))delete room.arcs;
    });
  }
  /** A corner added in the middle of the last side, on its curve when it is curved. */
  private addVertex(){
    this.editRoom(room=>{
      const shape=splitSide(room.polygon,room.arcs,room.polygon.length-1);
      room.polygon=shape.polygon;
      if(shape.arcs)room.arcs=shape.arcs;
    });
  }
  private setSource(blob?:Blob){if(this.sourceUrl)URL.revokeObjectURL(this.sourceUrl);this.sourceUrl=blob?URL.createObjectURL(blob):'';this.sourceBlob=blob;}
  /** With the model chosen in the Studio; none chosen: the one in the integration options. */
  private async analyze(){
    if(!this.file||!this.hass?.fetchWithAuth||!this.confirmed||this.busy)return;
    const quality=this.quality;this.model='';this.errorCode='';this.quotaInfo=undefined;this.retryAt=0;
    this.busy=true;this.candidate=undefined;this.source=undefined;this.setSource();this.detail='';this.warnings=[];this.jobId='';this.phase='preparing';this.dialogOpen=true;this.startedAt=Date.now();this.message=tr('Préparation du fichier…');
    clearInterval(this.ticker);this.ticker=setInterval(()=>{this.tick++;},1000);
    const generation=++this.generation;
    try{
      const body=await prepareUpload(this.file,this.page);
      if(this.disposed||generation!==this.generation)return;
      this.setSource(body);
      this.phase='uploading';this.message=tr('Envoi du plan à Home Assistant…');
      const response=await this.hass.fetchWithAuth(`/api/mp_glass/spatial/analyze?page=${this.page}${quality?`&quality=${quality}`:''}`,{method:'POST',headers:{'Content-Type':body.type},body});
      if(!response.ok){
        const answer=await response.json().catch(()=>({})) as {error?:string};
        throw Error(answer.error??(response.status===404?'not_installed':response.status===401||response.status===403?'unauthorized':`http_${response.status}`));
      }
      const job=await response.json() as Job;
      // Cancelled while uploading: the job has just started, stop it so the next analysis is not "busy".
      if(this.disposed||generation!==this.generation){void this.stopJob(job.id);return;}
      this.jobId=job.id;this.model=job.model??'';this.phase='analyzing';this.message=tr('Analyse du plan par {model}…',{model:this.modelLabel});
      await this.poll(job.id,generation);
    }catch(error){if(generation===this.generation)this.fail(error);}
  }
  private finish(phase:'done'|'error'){this.busy=false;this.phase=phase;this.jobId='';this.elapsed=Date.now()-this.startedAt;clearInterval(this.ticker);if(!this.disposed)this.dialogOpen=true;}
  private fail(error:unknown,detail='',quota?:Quota){
    const code=error instanceof TypeError?'network':error instanceof Error?error.message:String((error as {code?:string})?.code??error);
    const pages=Number(/^page_missing:(\d+)$/.exec(code)?.[1]);
    this.errorCode=code;this.quotaInfo=code==='quota'?quota:undefined;
    const overloaded=code==='provider_unavailable'&&this.alternative?tr('{model} est momentanément surchargé ; MP Nexus a déjà réessayé deux fois. Réessayez dans quelques minutes, ou tout de suite avec {other}.',{model:this.modelLabel,other:this.alternative.label}):'';
    const known=MESSAGES[code];
    this.message=pages?tr('La page {page} n’existe pas : ce PDF compte {n} page.|La page {page} n’existe pas : ce PDF compte {n} pages.',{page:this.page,n:pages}):overloaded||this.quotaMessage()||(known?tr(known):tr('Analyse impossible ({code}). Le plan enregistré est conservé.',{code}));this.detail=detail;this.finish('error');
    // A per-minute limit: "Réessayer" counts down the delay advised by Google.
    this.retryAt=this.quotaInfo?.period==='minute'?Date.now()+(this.quotaInfo.retry??60)*1000:0;
    if(this.retryAt)this.ticker=setInterval(()=>{this.tick++;if(Date.now()>=this.retryAt)clearInterval(this.ticker);},1000);
  }
  /** Which quota is exhausted, when it comes back, and that the other model has its own. */
  private quotaMessage(){
    const quota=this.quotaInfo;
    if(!quota)return '';
    const label=MODELS[quota.model]?.label??(quota.model||this.modelLabel),tokens=quota.unit==='tokens';
    const other=this.alternative?` ${tr('{model} a son propre quota : vous pouvez l’essayer tout de suite.',{model:this.alternative.label})}`:'';
    if(quota.limit===0)return `${tr('{model} n’a pas de quota gratuit dans ce projet Google (limite 0).',{model:label})}${other}`;
    if(quota.period==='day'){const limit=quota.limit?` ${tr(tokens?'({n} jeton par jour)|({n} jetons par jour)':'({n} requête par jour)|({n} requêtes par jour)',{n:quota.limit})}`:'';return `${tr('Quota gratuit du jour épuisé pour {model}{limit}. Google le renouvelle à minuit, heure de Californie, soit {reset}.',{model:label,limit,reset:quotaReset()})}${other}`;}
    if(quota.period==='minute'){const limit=quota.limit?` ${tr(tokens?'({n} jeton par minute)|({n} jetons par minute)':'({n} requête par minute)|({n} requêtes par minute)',{n:quota.limit})}`:'';return tr('Limite par minute de {model} atteinte{limit} : réessayez dans {n} seconde.|Limite par minute de {model} atteinte{limit} : réessayez dans {n} secondes.',{model:label,limit,n:quota.retry??60});}
    return '';
  }
  private async poll(id:string,generation:number){
    try{
      const job=await this.hass!.callWS<Job>({type:'mp_glass/spatial/job',job_id:id});
      if(this.disposed||generation!==this.generation)return;
      if(job.status==='running'){
        if(Date.now()-this.startedAt>MAX_WAIT)throw Error('timeout');
        this.timer=setTimeout(()=>void this.poll(id,generation),2000);return;
      }
      if(job.status==='error'){this.fail(Error(job.error??'analysis_failed'),job.detail,job.quota);return;}
      this.candidate=parseSpatial(job.plan);this.warnings=job.warnings??[];
      const source=job.source,numbers=source?[source.width,source.height,...source.scale,...source.origin]:[];
      this.source=numbers.length===6&&numbers.every(Number.isFinite)?source:undefined;
      this.detection=this.source&&Array.isArray(job.detection)?job.detection.map((room,hue)=>({...room,hue})):undefined;this.history=[];this.fixtures=[];this.walls=undefined;
      this.view=this.detection&&this.sourceUrl?'overlay':'3d';
      if(this.detection&&this.sourceBlob)void this.fitToWalls(generation);
      this.message=`${tr('Brouillon reçu : {n} pièce. Vérifiez l’échelle et les pièces avant de l’utiliser.|Brouillon reçu : {n} pièces. Vérifiez l’échelle et les pièces avant de l’utiliser.',{n:this.candidate.floors[0]!.rooms.length})} ${this.warnings.map(importWarning).join(' ')}`;
      this.finish('done');
    }catch(error){if(!this.disposed&&generation===this.generation)this.fail(error);}
  }
  private stopJob(id:string){return this.hass?.callWS({type:'mp_glass/spatial/cancel',job_id:id}).catch(()=>undefined);}
  private cancelAnalysis=()=>{
    const id=this.jobId;this.generation++;clearTimeout(this.timer);clearInterval(this.ticker);
    this.busy=false;this.phase=undefined;this.dialogOpen=false;this.jobId='';this.message=tr('Analyse annulée. Le plan enregistré est conservé.');this.detail='';
    if(id)void this.stopJob(id);
  };
  /** A plan sent to Home Assistant, to be kept under a level; its identifier. */
  private async uploadBackdrop(blob:Blob){
    const response=await this.hass!.fetchWithAuth!('/api/mp_glass/spatial/backdrop',{method:'POST',headers:{'Content-Type':blob.type||'image/png'},body:blob});
    const answer=await response.json().catch(()=>({})) as {id?:string;error?:string};
    if(!response.ok||!/^[a-f0-9]{32}$/.test(answer.id??''))throw Error(answer.error??(response.status===404?'not_installed':`http_${response.status}`));
    return answer.id!;
  }
  private async applyCandidate(){
    if(!this.candidate||this.recomputing||this.applying)return;
    // The analysed plan stays in Home Assistant, under the rooms of the level, for « Modifier le plan ».
    let backdrop:SpatialBackdrop|undefined,unkept='';
    if(this.sourceBlob&&this.source&&this.hass?.fetchWithAuth){
      const source=this.source;this.applying=true;
      try{backdrop={id:await this.uploadBackdrop(this.sourceBlob),width:Math.round(source.width),height:Math.round(source.height),scale:[...source.scale],origin:[...source.origin]};}
      catch(error){unkept=` ${tr('Le plan d’origine n’a pas pu être gardé sous le niveau ({error}) : « Modifier le plan » permettra de le choisir à nouveau.',{error:(error as Error).message})}`;}
      finally{this.applying=false;}
      if(!this.candidate||this.source!==source)return;
    }
    // The doors, windows, televisions and speakers placed on the image go to their rooms first.
    const attached=this.source&&this.fixtures.length?attachFixtures(this.candidate,this.fixtures,this.source):undefined;
    const incoming=structuredClone((attached?.plan??this.candidate).floors[0]!);
    if(!incoming.rooms.length)return;
    for(const r of incoming.rooms)r.id=`room-${shortId()}`;
    if(backdrop)incoming.backdrop=backdrop;
    let lost=0;
    if(this.floor){incoming.id=this.floor.id;incoming.name=this.floor.name;if(this.floor.buildingId)incoming.buildingId=this.floor.buildingId;incoming.elevation=this.floor.elevation;incoming.height=this.floor.height;const used=new Set<string>();for(const r of incoming.rooms){const matches=this.floor.rooms.filter(o=>o.name.trim().toLocaleLowerCase()===r.name.trim().toLocaleLowerCase());const old=matches.length===1?matches[0]:undefined;if(old&&!used.has(old.id)){used.add(old.id);r.id=old.id;r.areaId=old.areaId;r.entityIds=old.entityIds;lost+=this.carryFixtures(old,r);}}}
    const plan=this.draft?structuredClone(this.draft):{version:1 as const,enabled:true,floors:[]};
    if(plan.floors.length)plan.floors[this.floorIndex]=incoming;else plan.floors.push(incoming);
    // The other imported rooms are linked by their name ("SDB" to "Salle de bain") when that is unambiguous: they then follow their area.
    const matches=matchAreas(plan,this.areas,this.floors);let linked=0;
    for(const r of incoming.rooms){const areaId=matches.get(r.id);if(areaId){r.areaId=areaId;linked++;}}
    const links=this.linkFixtures(plan,incoming.rooms);
    const before=this.draft;this.commit(plan);this.dispatchEvent(new CustomEvent('spatial-persist',{bubbles:true,composed:true}));
    if(linked&&this.draft!==before)this.message=tr('Niveau importé · {n} pièce reliée à Home Assistant par son nom : vérifiez, puis cliquez sur Enregistrer dans le Studio.|Niveau importé · {n} pièces reliées à Home Assistant par leur nom : vérifiez, puis cliquez sur Enregistrer dans le Studio.',{n:linked});
    if(lost&&this.draft!==before)this.message=`${this.message} ${tr('Une porte ou une fenêtre ne tombe plus sur un mur de sa pièce : replacez-la.|{n} portes ou fenêtres ne tombent plus sur un mur de leur pièce : replacez-les.',{n:lost})}`;
    if(attached&&this.draft!==before){
      const kept=attached.placed.size,left=this.fixtures.length-kept;
      this.message=`${this.message} ${tr('Portes, fenêtres et appareils du brouillon : {n} repris',{n:kept})}${links?tr(', dont {n} relié d’office (seul volet, capteur ou lecteur de sa pièce)|, dont {n} reliés d’office (seul volet, capteur ou lecteur de sa pièce)',{n:links}):''}${left?tr(', {n} hors des pièces non repris',{n:left}):''}${tr('. Vérifiez-les et reliez les autres dans chaque pièce, sous le plan 3D.')}`;
    }
    if(unkept&&this.draft!==before)this.message+=unkept;
    this.candidate=undefined;this.fixtures=[];this.selected='';this.phase=undefined;this.dialogOpen=false;this.setSource();
  }
  /**
   * After an import, what is unambiguous is linked in each room: its only window or French window to its only shutter and to its
   * only window sensor, its only door to its only door sensor, its only television to its only TV and its only speaker to its
   * only other player. Nothing linked elsewhere on the plan is taken twice. Returns how many links were made.
   */
  private linkFixtures(plan:SpatialPlan,rooms:SpatialRoom[]){
    const states=this.hass?.states??{},shown=resolvePlan(plan,this.devices).floors.flatMap(f=>f.rooms);
    const taken=new Set(plan.floors.flatMap(f=>f.rooms.flatMap(r=>[...(r.openings??[]).flatMap(o=>o.entityIds??[]),...(r.media??[]).flatMap(m=>m.entityId?[m.entityId]:[])])));
    const deviceClass=(id:string)=>String(states[id]?.attributes.device_class??'');
    let links=0;
    for(const room of rooms){
      const own=(shown.find(r=>r.id===room.id)?.entityIds??[]).filter(id=>!!states[id]&&!taken.has(id));
      const pair=(items:((id:string)=>void)[],ids:string[])=>{if(items.length===1&&ids.length===1){items[0]!(ids[0]!);taken.add(ids[0]!);links++;}};
      const opening=(o:SpatialOpening)=>(id:string)=>{o.entityIds=[...(o.entityIds??[]),id];};
      const glazed=(room.openings??[]).filter(o=>o.kind!=='door'&&!o.entityIds?.length).map(opening),doors=(room.openings??[]).filter(o=>o.kind==='door'&&!o.entityIds?.length).map(opening);
      pair(glazed,own.filter(id=>id.startsWith('cover.')&&groupCover(states[id])));
      pair(glazed,own.filter(id=>id.startsWith('binary_sensor.')&&['window','opening'].includes(deviceClass(id))));
      pair(doors,own.filter(id=>id.startsWith('binary_sensor.')&&['door','garage_door'].includes(deviceClass(id))));
      for(const kind of ['tv','speaker'] as const)pair((room.media??[]).filter(m=>m.kind===kind&&!m.entityId).map(m=>(id:string)=>{m.entityId=id;}),own.filter(id=>id.startsWith('media_player.')&&(deviceClass(id)==='tv')===(kind==='tv')));
    }
    return links;
  }
  /**
   * What a room of the saved level keeps when its geometry is imported again: doors and windows on the same walls when it has as
   * many sides (the analysis numbers them the same way), televisions and speakers at the same place relative to its extent.
   * Those placed on the draft for the room replace them. Returns how many doors and windows were left behind.
   */
  private carryFixtures(old:SpatialRoom,room:SpatialRoom){
    const extent=(r:SpatialRoom)=>{const ring=roomOutline(r),xs=ring.map(p=>p[0]),ys=ring.map(p=>p[1]);return {x:Math.min(...xs),y:Math.min(...ys),w:Math.max(...xs)-Math.min(...xs)||1,h:Math.max(...ys)-Math.min(...ys)||1};};
    const [from,to]=[extent(old),extent(room)];
    if(old.media?.length&&!room.media?.length)room.media=old.media.map(m=>({...m,at:[round(to.x+(m.at[0]-from.x)/from.w*to.w),round(to.y+(m.at[1]-from.y)/from.h*to.h)] as Point}));
    if(old.laundry?.length&&!room.laundry?.length)room.laundry=old.laundry.map(m=>({...m,at:[round(to.x+(m.at[0]-from.x)/from.w*to.w),round(to.y+(m.at[1]-from.y)/from.h*to.h)] as Point}));
    if(old.furniture?.length&&!room.furniture?.length)room.furniture=old.furniture.map(m=>({...m,at:[round(to.x+(m.at[0]-from.x)/from.w*to.w),round(to.y+(m.at[1]-from.y)/from.h*to.h)] as Point}));
    if(room.openings?.length)return 0;
    const kept=old.polygon.length===room.polygon.length?old.openings??[]:[];
    if(kept.length)room.openings=kept;
    return (old.openings?.length??0)-kept.length;
  }
  /** Room of an entity for the whole of MP Nexus (dashboard pages and plan), stored with the project like the Équipements section does. */
  private assign(device:LogicalDevice,patch:Override){this.dispatchEvent(new CustomEvent('override-change',{detail:{entityKey:device.entityKey,patch},bubbles:true,composed:true}));}
  /** Linking a room makes it follow the area, unless equipment was already chosen for it. */
  private linkRoom(areaId:string){this.editRoom(r=>{if(areaId)r.areaId=areaId;else delete r.areaId;if(areaId&&!r.entityIds?.length)delete r.entityIds;});}
  /** A list chosen by hand can follow its area without losing anything when all of it is in the area. */
  private withinArea(room:SpatialRoom){const own=new Set(areaEquipment(room.areaId!,this.devices).slice(0,ROOM_ENTITY_LIMIT).map(d=>d.entityId));return (room.entityIds??[]).every(id=>own.has(id));}
  /** Links rooms by name and lets hand-made lists follow their area when nothing would disappear from them. */
  private linkAll(suggestions:Map<string,string>){
    let linked=0,automatic=0,kept=0;const pending:string[]=[];
    const before=this.draft;
    this.mutate(plan=>{for(const room of plan.floors.flatMap(f=>f.rooms)){
      const areaId=room.areaId??suggestions.get(room.id);
      if(!areaId){pending.push(room.name);continue;}
      if(!room.areaId){room.areaId=areaId;linked++;}
      if(room.entityIds&&this.withinArea(room)){delete room.entityIds;automatic++;}
      else if(room.entityIds)kept++;
    }});
    if(this.draft===before)return;
    const done=[linked?tr('{n} pièce reliée par son nom|{n} pièces reliées par leur nom',{n:linked}):'',automatic?tr('{n} pièce passée en automatique|{n} pièces passées en automatique',{n:automatic}):'',kept?tr('{n} pièce garde sa liste à la main (équipements d’autres pièces)|{n} pièces gardent leur liste à la main (équipements d’autres pièces)',{n:kept}):''].filter(Boolean).join(' · ');
    this.message=`${done||tr('Aucune nouvelle association')}${pending.length?tr('. À relier à la main : {rooms}',{rooms:pending.join(', ')}):''}${tr('. Vérifiez, puis cliquez sur Enregistrer dans le Studio.')}`;
  }
  private roomSelected=(e:CustomEvent<{floorId:string;roomId:string}>)=>{
    const index=this.draft?.floors.findIndex(f=>f.id===e.detail.floorId)??-1;
    if(index<0||this.furnishing)return;
    if(this.placing&&this.placing.roomId!==e.detail.roomId)this.placing=undefined;
    const same=this.selected===e.detail.roomId&&!this.whole;
    this.floorIndex=index;this.whole=false;this.selected=e.detail.roomId;this.synced=`room:${e.detail.roomId}`;
    if(!same){this.entitySearch='';this.open('');}
  };
  /** The room put down on the plan: its level is back in the settings. */
  private roomLeft=()=>{if(this.furnishing||!this.selected)return;this.stopPlacing();this.selected='';this.synced=this.floor?`level:${this.floor.id}`:'';this.open('');};
  /** A floor opened on the plan becomes the one edited. */
  private floorSelected=(e:CustomEvent<{floorId:string}>)=>{
    const index=this.draft?.floors.findIndex(f=>f.id===e.detail.floorId)??-1;
    if(index<0||this.furnishing||this.seating||(index===this.floorIndex&&!this.whole))return;
    this.placing=undefined;this.synced=`level:${e.detail.floorId}`;
    this.showFloor(index);
  };
  private discard=()=>{this.fixtures=[];this.candidate=undefined;this.phase=undefined;this.dialogOpen=false;this.setSource();this.message=tr('Brouillon ignoré. Le plan enregistré est conservé.');};
  /** The saved plan goes away: the schematic plan of the Home Assistant areas takes over until the Studio is saved. */
  private removePlan=()=>{
    this.asking='';
    if(!this.plan)return;
    // `draft` is left to `willUpdate`, which swaps in the schematic plan once the Studio drops the saved one.
    this.selected='';this.entitySearch='';
    this.message=tr('Plan supprimé. Cliquez sur Enregistrer dans le Studio pour le retirer pour de bon ; sans plan enregistré, MP Nexus repart de vos pièces Home Assistant.');this.detail='';
    this.dispatchEvent(new CustomEvent<SpatialPlan|undefined>('spatial-change',{detail:undefined,bubbles:true,composed:true}));
  };
  /** The level on screen goes away, never the last one: a plan always keeps a level. */
  private removeFloor=()=>{
    this.asking='';
    if((this.draft?.floors.length??0)<=1)return;
    const name=this.floor?.name??'';
    this.mutate(p=>{p.floors.splice(this.floorIndex,1);});
    this.floorIndex=Math.min(this.floorIndex,(this.draft?.floors.length??1)-1);this.whole=true;this.selected='';this.entitySearch='';
    this.message=tr('Niveau « {name} » supprimé. Cliquez sur Enregistrer dans le Studio.',{name});
  };
  /** Asks before a level or the whole saved plan goes away; both come back by leaving the Studio without saving. */
  private askDialog(){
    if(!this.asking)return nothing;
    if(this.asking==='site')return html`<dialog class="ask" aria-labelledby="ask-title" @close=${()=>{this.asking='';}}>
      <h3 id="ask-title">${tr('Supprimer le plan de masse ?')}</h3>
      <p>${tr('Le plan du domaine et l’emplacement des maisons sont retirés. Les maisons, leurs niveaux et leurs pièces ne changent pas.')}</p>
      <p>${tr('Rien n’est retiré tant que vous n’avez pas cliqué sur Enregistrer dans le Studio.')}</p>
      <div class="ask-actions"><button autofocus @click=${()=>{this.asking='';}}>${tr('Annuler')}</button><button class="danger" @click=${this.removeSite}>${tr('Supprimer')}</button></div>
    </dialog>`;
    const plan=this.asking==='plan',building=this.asking==='building';
    const house=this.draft?.buildings?.find(b=>b.id===this.house)?.name??'',levels=this.draft?this.houseFloors(this.draft,this.house).length:0;
    return html`<dialog class="ask" aria-labelledby="ask-title" @close=${()=>{this.asking='';}}>
      <h3 id="ask-title">${plan?tr('Supprimer le plan enregistré ?'):building?tr('Supprimer la maison « {name} » ?',{name:house}):tr('Supprimer le niveau « {name} » ?',{name:this.floor?.name??''})}</h3>
      <p>${plan
        ?tr('Ses niveaux, ses pièces et leurs associations aux pièces de Home Assistant sont perdus. Le dashboard repart alors du plan déduit de vos pièces Home Assistant.')
        :building?tr('Son niveau, ses pièces et leurs associations sont perdus. Les autres maisons ne changent pas.|Ses {n} niveaux, leurs pièces et leurs associations sont perdus. Les autres maisons ne changent pas.',{n:levels})
        :tr('Ses pièces et leurs associations sont perdues. Les autres niveaux ne changent pas.')}</p>
      <p>${tr('Rien n’est retiré tant que vous n’avez pas cliqué sur Enregistrer dans le Studio.')}</p>
      <div class="ask-actions"><button autofocus @click=${()=>{this.asking='';}}>${tr('Annuler')}</button><button class="danger" @click=${plan?this.removePlan:building?this.removeHouse:this.removeFloor}>${tr('Supprimer')}</button></div>
    </dialog>`;
  }
  /** Can the draft still be corrected? Only with the analysed image and its rooms at hand. */
  private get editable(){return !!(this.detection&&this.source&&this.sourceUrl);}
  /** The result window closed on a kept draft: it reopens where the rooms are corrected, without a new analysis. */
  private reopen=()=>{if(!this.candidate)return;if(this.editable)this.view='overlay';this.phase='done';this.dialogOpen=true;};
  /** Right after the analysis, the edges of Gemini's boxes are moved onto the walls drawn on the plan (undoable). */
  private async fitToWalls(generation:number){
    const original=this.detection;
    try{
      const walls=await detectWalls(this.sourceBlob!);
      if(generation!==this.generation||!this.detection)return;
      this.walls=walls;
      if(this.detection!==original||this.recomputing)return;
      let moved=0;
      const fitted=this.detection.map(room=>{
        if(room.polygon){
          // Straight sides along the axes are put on the walls; a curved or slanted side is left as it was drawn.
          const polygon=snapOutline(room.polygon,walls,20,20,room.arcs);
          moved+=polygon.filter((p,i)=>p.some((v,k)=>Math.abs(v-room.polygon![i]![k]!)>.01)).length;
          const drawn=outline(polygon.map(([y,x])=>[x!,y!] as [number,number]),room.arcs);
          const xs=drawn.map(p=>p[0]),ys=drawn.map(p=>p[1]);
          return {...room,polygon,box_2d:[Math.min(...ys),Math.min(...xs),Math.max(...ys),Math.max(...xs)]};
        }
        const box=snapBox(room.box_2d,walls,20,20).map(v=>Math.round(v*100)/100);
        moved+=box.filter((v,i)=>Math.abs(v-room.box_2d[i]!)>.01).length;
        return {...room,box_2d:box};
      });
      if(moved)await this.recompute(fitted,this.detection,tr('{n} bord de pièce ajusté aux murs du plan.|{n} bords de pièce ajustés aux murs du plan.',{n:moved}));
    }catch{/* Walls unknown: the rooms stay as detected. */}
  }
  /** Plan rebuilt by Home Assistant from edited rooms: same geometry as the analysis, no Gemini call. `previous` goes to the undo history. */
  private async recompute(detection:DetectionRoom[],previous:DetectionRoom[]|null=this.detection??null,note=''){
    if(!this.hass||!this.source||this.recomputing)return;
    this.recomputing=true;const generation=this.generation;
    try{
      // Browser-only keys stay here; the colours come back with the rooms, in the same order.
      const rooms=detection.map(room=>{const copy={...room};delete copy.id;delete copy.hue;return copy;});
      const result=await this.hass.callWS<{plan:SpatialPlan;warnings:string[];source:Source;detection:DetectionRoom[]}>({type:'mp_glass/spatial/normalize',rooms,width:this.source.width,height:this.source.height,scale:this.source.scale});
      if(!this.candidate||generation!==this.generation)return;  // Discarded or replaced in the meantime.
      this.candidate=parseSpatial(result.plan);this.source=result.source;
      this.detection=result.detection.length===detection.length?result.detection.map((room,i)=>({...room,hue:detection[i]!.hue??i})):result.detection;
      this.warnings=note?[note,...result.warnings]:result.warnings;
      if(previous)this.history=[...this.history,previous].slice(-30);
    }catch(error){this.warnings=[tr('Modification impossible : {error}',{error:(error as {message?:string})?.message??String(error)}),...this.warnings];}
    finally{this.recomputing=false;}
  }
  private zonesChanged=(e:CustomEvent<DetectionRoom[]>)=>{void this.recompute(e.detail);};
  private zonesUndo=()=>{const previous=this.history.at(-1);if(!previous)return;this.history=this.history.slice(0,-1);if(Array.isArray(previous))void this.recompute(previous,null);else this.fixtures=previous.fixtures;};
  private fixturesChanged=(e:CustomEvent<DraftFixture[]>)=>{this.history=[...this.history,{fixtures:this.fixtures}].slice(-30);this.fixtures=e.detail;};
  private addRoom=()=>{
    if(!this.draft){this.commit({version:1,enabled:true,floors:[{id:'ground',name:tr('Rez-de-chaussée'),elevation:0,height:2.6,rooms:[{id:'room-1',name:tr('Nouvelle pièce'),polygon:[[0,0],[4,0],[4,4],[0,4]]}]}]});return;}
    this.mutate(p=>{const f=p.floors[this.floorIndex]!;const x=Math.max(...f.rooms.flatMap(r=>r.polygon.map(v=>v[0])))+.3;const id=`room-${shortId()}`;f.rooms.push({id,name:tr('Nouvelle pièce'),polygon:[[x,0],[x+4,0],[x+4,4],[x,4]]});this.selected=id;});
    this.whole=false;this.open('');
  };
  /**
   * « Modifier le plan » : the level on screen in the plan editor, over the plan it was drawn from, with `room` selected.
   * Changes kept from a closed window come back; nothing reaches the plan before « Appliquer au niveau ».
   */
  private openLevel(room=''){
    const floor=this.floor;
    if(!floor)return;
    this.placing=undefined;
    if(this.level?.floorId===floor.id){this.level={...this.level,open:true,view:'plan',initial:room};return;}
    this.endLevel();
    const stored=floor.backdrop,image=stored&&backdropFrame(stored);
    this.level={floorId:floor.id,draft:openLevel(floor.rooms,image),history:[],open:true,view:'plan',notice:'',initial:room,
      ...(stored?{backdrop:{image:image!,id:stored.id,url:'',state:'loading' as const}}:{}),showBackdrop:true,aligning:false,backdropChanged:false,working:false,page:this.page};
    if(stored)void this.loadBackdrop(stored.id);
  }
  /** The plan kept for the level, from Home Assistant, with the walls seen on it for the rooms' sides to be drawn to. */
  private async loadBackdrop(id:string){
    const current=()=>{const b=this.level?.backdrop;return b?.id===id&&!b.blob?b:undefined;};
    try{
      const response=await this.hass!.fetchWithAuth!(`/api/mp_glass/spatial/backdrop/${id}`);
      if(!response.ok)throw Error(`http_${response.status}`);
      const blob=await response.blob(),b=current();
      if(!b)return;
      const url=URL.createObjectURL(blob);this.urls.add(url);
      this.level={...this.level!,backdrop:{...b,url,state:'ready'}};
      const walls=await detectWalls(blob).catch(()=>undefined),ready=current();
      if(ready&&walls)this.level={...this.level!,backdrop:{...ready,walls}};
    }catch{
      const b=current();
      if(b)this.level={...this.level!,backdrop:{...b,state:'missing'},notice:tr('Le plan de ce niveau est introuvable dans Home Assistant : choisissez à nouveau son fichier.')};
    }
  }
  /** A plan chosen for the level (an image, or a page of a PDF drawn here), laid under the rooms where its walls meet theirs. */
  private async chooseBackdrop(file:File){
    const level=this.level;
    if(!level||level.working)return;
    this.level={...level,working:true,notice:tr('Préparation du plan…')};
    try{
      const blob=await prepareUpload(file,level.page),bitmap=await createImageBitmap(blob),{width,height}=bitmap;bitmap.close();
      const walls:PlanWalls=await detectWalls(blob).catch(()=>({x:[],y:[]})),now=this.level;
      if(!now||now.floorId!==level.floorId)return;
      const {backdrop:image,score}=fitBackdrop(now.draft.rooms,walls,width,height),url=URL.createObjectURL(blob);this.urls.add(url);
      this.level={...now,working:false,draft:reframeLevel(now.draft.rooms,image),backdrop:{image,blob,url,walls,state:'ready'},showBackdrop:true,aligning:score<.5,backdropChanged:true,
        notice:score>=.5?tr('Plan calé sur les murs des pièces ({n} % de leurs côtés) : vérifiez, puis « Appliquer au niveau ».',{n:Math.round(score*100)})
          :tr('Aucun repère sûr : le plan est posé sur la maison. Glissez-le pour poser ses murs sous ceux des pièces ; − et + règlent sa taille.')};
    }catch(error){
      const code=error instanceof Error?error.message:String(error),pages=Number(/^page_missing:(\d+)$/.exec(code)?.[1]);
      const known=MESSAGES[code];
      if(this.level)this.level={...this.level,working:false,notice:pages?tr('La page {page} n’existe pas : ce PDF compte {n} page.|La page {page} n’existe pas : ce PDF compte {n} pages.',{page:level.page,n:pages}):known?tr(known):tr('Plan illisible ({code}).',{code})};
    }
  }
  /** Laid again where the walls of the plan meet the sides of the rooms. */
  private refitBackdrop=()=>{
    const level=this.level,b=level?.backdrop;
    if(!level||!b?.walls)return;
    const {backdrop:image,score}=fitBackdrop(level.draft.rooms,b.walls,b.image.width,b.image.height);
    this.level={...level,draft:reframeLevel(level.draft.rooms,image),backdrop:{...b,image},backdropChanged:true,aligning:false,
      notice:score>=.5?tr('Plan calé sur les murs des pièces ({n} % de leurs côtés).',{n:Math.round(score*100)}):tr('Aucun repère sûr sur ce plan : calez-le à la main avec « Caler le fond ».')};
  };
  private backdropShift=(e:CustomEvent<{dx:number;dy:number}>)=>{
    const level=this.level,b=level?.backdrop;
    if(!level||!b)return;
    const {frame}=level.draft,image=shiftBackdrop(b.image,e.detail.dx/1000*frame.width*frame.scale[0]!,e.detail.dy/1000*frame.height*frame.scale[1]!);
    this.level={...level,backdrop:{...b,image},backdropChanged:true};
  };
  private backdropZoom(factor:number){const level=this.level,b=level?.backdrop;if(level&&b)this.level={...level,backdrop:{...b,image:zoomBackdrop(b.image,factor)},backdropChanged:true};}
  /** Aligning by hand; once done, the level is drawn again to hold the whole plan. */
  private toggleAligning=()=>{
    const level=this.level;
    if(!level)return;
    this.level=level.aligning?{...level,aligning:false,draft:reframeLevel(level.draft.rooms,level.backdrop?.image)}:{...level,aligning:true,view:'plan'};
  };
  private removeBackdrop=()=>{const level=this.level;if(level)this.level={...level,backdrop:undefined,aligning:false,backdropChanged:true,draft:reframeLevel(level.draft.rooms),notice:tr('Plan retiré : il ne sera plus sous ce niveau une fois appliqué.')};};
  private get levelFloor(){return this.draft?.floors.find(f=>f.id===this.level?.floorId);}
  /**
   * The level as the plan editor draws it (its doors, windows and players are marks there), with the sides of its rooms and
   * the walls of its plan as the walls that attract the others, and as the 3D preview shows it.
   */
  private get levelPlans(){
    const level=this.level!,{draft}=level,backdrop=level.showBackdrop&&level.backdrop?.state==='ready'?level.backdrop:undefined,floor=this.levelFloor;
    if(this.levelCache?.draft!==draft||this.levelCache.backdrop!==backdrop){
      const {rooms,frame}=draft,own=levelWalls(rooms,frame),seen=backdrop?.walls&&backdropWalls(backdrop.walls,backdrop.image,frame);
      this.levelCache={draft,backdrop,zones:levelPlan(rooms.map(r=>{const bare={...r};delete bare.openings;delete bare.media;delete bare.laundry;delete bare.furniture;return bare;})),preview:levelPlan(rooms,floor?.name,floor?.height),
        walls:seen?{x:[...own.x,...seen.x],y:[...own.y,...seen.y],slanted:[...own.slanted,...seen.slanted??[]]}:own};
    }
    return this.levelCache;
  }
  private levelChange(next:LevelDraft,notice=''){const level=this.level!;this.level={...level,draft:next,history:[...level.history,level.draft].slice(-30),notice};}
  private levelZones=(e:CustomEvent<LevelZone[]>)=>{
    if(!this.level)return;
    const {level:next,lost,refused}=rebuildLevel(this.level.draft,e.detail,()=>`room-${shortId()}`);
    this.levelChange(next,[refused?tr('Contour trop petit : la pièce reste comme avant.'):'',lost?tr('Une porte ou une fenêtre, trop loin des murs modifiés, a été retirée.|{n} portes ou fenêtres, trop loin des murs modifiés, ont été retirées.',{n:lost}):''].filter(Boolean).join(' '));
  };
  private levelMarks=(e:CustomEvent<DraftFixture[]>)=>{
    if(!this.level)return;
    const {level:next,refused}=placeMarks(this.level.draft,e.detail);
    this.levelChange(next,refused?tr('Rien ne s’y pose : une porte ou une fenêtre va sur le mur d’une pièce, un téléviseur ou une enceinte dans sa pièce (24 ouvertures et 12 appareils au plus par pièce).'):'');
  };
  private levelUndo=()=>{const level=this.level,previous=level?.history.at(-1);if(!level||!previous)return;this.level={...level,draft:previous,history:level.history.slice(0,-1),notice:''};};
  private get levelChanged(){return !!this.level&&(this.level.history.length>0||this.level.backdropChanged);}
  /** The level edit ends: its images are let go. */
  private endLevel(){for(const url of this.urls)URL.revokeObjectURL(url);this.urls.clear();this.level=undefined;}
  /** Closed without applying: changes wait in their card, a level left as it was is simply closed. */
  private closeLevel=()=>{const level=this.level;if(!level?.open)return;if(this.levelChanged)this.level={...level,open:false,aligning:false,notice:''};else this.endLevel();};
  private dropLevel=()=>{this.endLevel();this.message=tr('Modifications du plan abandonnées. Le niveau reste comme avant.');this.detail='';};
  /**
   * The rooms edited on the plan replace those of the level, with their links, and the plan under them is sent to Home
   * Assistant when it is new; « Enregistrer » in the Studio then saves them.
   */
  private applyLevel=async()=>{
    const level=this.level,index=this.draft?.floors.findIndex(f=>f.id===level?.floorId)??-1;
    if(!level||level.working)return;
    if(index<0){this.endLevel();this.message=tr('Ce niveau n’existe plus : modifications abandonnées.');return;}
    const rooms=level.draft.rooms,refuse=(notice:string)=>{this.level={...this.level!,open:true,view:'plan',working:false,notice};};
    if(!rooms.length){refuse(tr('Un niveau garde au moins une pièce : ajoutez-en une, ou annulez.'));return;}
    if(rooms.length>60){refuse(tr('Un niveau compte 60 pièces au plus : il en a {n}.',{n:rooms.length}));return;}
    const plan=structuredClone(this.draft!),floor=plan.floors[index]!;floor.rooms=structuredClone(rooms);
    try{parseSpatial(plan);}catch(error){refuse(planError(error));return;}
    const b=level.backdrop;
    if(level.backdropChanged&&(!b||b.state==='missing'))delete floor.backdrop;
    else if(level.backdropChanged&&b){
      let id=b.id;
      if(b.blob){
        this.level={...level,working:true,notice:tr('Envoi du plan à Home Assistant…')};
        try{id=await this.uploadBackdrop(b.blob);}
        catch(error){refuse(tr('Le plan n’a pas pu être gardé dans Home Assistant ({error}). Réessayez, ou retirez-le pour appliquer les pièces seules.',{error:(error as Error).message}));return;}
        if(this.level?.floorId!==level.floorId)return;
      }
      floor.backdrop={id:id!,width:Math.round(b.image.width),height:Math.round(b.image.height),scale:[...b.image.scale],origin:[...b.image.origin]};
      try{parseSpatial(plan);}catch{refuse(tr('Ce plan ne peut pas être gardé sous le niveau : retirez-le, ou choisissez-en un autre.'));return;}
    }
    this.commit(plan);this.dispatchEvent(new CustomEvent('spatial-persist',{bubbles:true,composed:true}));
    this.endLevel();this.floorIndex=index;
    if(!rooms.some(r=>r.id===this.selected))this.selected='';
    this.message=tr('Plan du niveau « {name} » modifié. Cliquez sur Enregistrer dans le Studio.',{name:floor.name});
  };
  /** Choosing, showing, aligning and removing the plan under the level. */
  private backdropTools(level:LevelEdit){
    const b=level.backdrop,ready=b?.state==='ready';
    const file=(label:string)=>html`<label class="file">${mpIcon('plan',15)}${label}<input type="file" accept="application/pdf,image/*" ?disabled=${level.working} @change=${(e:Event)=>{const input=e.target as HTMLInputElement,chosen=input.files?.[0];input.value='';if(chosen)void this.chooseBackdrop(chosen);}}></label>`;
    return html`<div class="backdrop-tools" role="toolbar" aria-label=${tr('Fond de plan')}><span>${tr('Fond de plan :')}</span>
      ${!b?file(tr('Choisir le plan (PDF ou image)')):b.state==='missing'?html`${file(tr('Choisir à nouveau le plan'))}<button class="danger" @click=${this.removeBackdrop}>${tr('Retirer le fond')}</button>`:html`
        ${b.state==='loading'?html`<span>${tr('chargement…')}</span>`:nothing}
        <button aria-pressed=${level.showBackdrop} ?disabled=${!ready} @click=${()=>{this.level={...level,showBackdrop:!level.showBackdrop,aligning:false};}}>${tr('Afficher')}</button>
        <button aria-pressed=${level.aligning} ?disabled=${!ready||!level.showBackdrop||level.working} @click=${this.toggleAligning}>${tr('Caler le fond')}</button>
        ${level.aligning?([[1/1.05,'−5'],[1/1.01,'−1'],[1.01,'+1'],[1.05,'+5']] as [number,string][]).map(([factor,step])=>{const label=tr('{n} %',{n:step});return html`<button class="step" aria-label=${tr('Taille du fond {step}',{step:label})} @click=${()=>this.backdropZoom(factor)}>${label}</button>`;}):nothing}
        <button ?disabled=${!ready||!b.walls||level.working} @click=${this.refitBackdrop}>${tr('Recaler automatiquement')}</button>
        ${file(tr('Changer de plan'))}
        <button class="danger" ?disabled=${level.working} @click=${this.removeBackdrop}>${tr('Retirer le fond')}</button>`}
      <label class="page">${tr('Page du PDF')}<input type="number" min="1" max="100" .value=${String(level.page)} @change=${(e:Event)=>{this.level={...this.level!,page:Math.max(1,Math.min(100,Number((e.target as HTMLInputElement).value)||1))};}}></label>
    </div>`;
  }
  /** The plan editor on a saved level: its rooms over the plan they were drawn from (or a grid of metres), with the tools of a draft. */
  private renderLevel(){
    const level=this.level;
    if(!level?.open)return nothing;
    const floor=this.levelFloor,rooms=level.draft.rooms,plans=this.levelPlans,changed=this.levelChanged,b=level.backdrop;
    const shown=level.showBackdrop&&b?.state==='ready'?b:undefined;
    const area=new Intl.NumberFormat(locale(),{maximumFractionDigits:1}).format(rooms.reduce((sum,r)=>sum+roomArea(r),0)),sending=tr('Envoi du plan à Home Assistant…');
    const tab=(view:LevelEdit['view'])=>()=>{this.level={...level,view,initial:'',aligning:false};};
    // Escape ends aligning the plan first, and only then closes the window.
    return html`<dialog class="job wide level" aria-labelledby="level-title" @cancel=${(e:Event)=>{if(this.level?.aligning){e.preventDefault();this.toggleAligning();}}} @close=${this.closeLevel}>
      <header class="job-head"><span class="job-orb">${mpIcon('plan',26)}</span><div><small>${tr('Plan 3D')} · ${changed?tr('modifications non appliquées'):this.usingDefault?tr('plan par défaut'):tr('niveau enregistré')}</small><h3 id="level-title">${tr('Modifier « {name} »',{name:floor?.name??''})}</h3><p>${tr('{n} pièce|{n} pièces',{n:rooms.length})} · ${tr('{n} m²',{n:area})}</p></div></header>
      <div class="tabs" role="tablist" aria-label=${tr('Affichage du niveau')}><button role="tab" aria-selected=${level.view==='plan'} @click=${tab('plan')}>${tr('Sur le plan')}</button><button role="tab" aria-selected=${level.view==='3d'} @click=${tab('3d')}>${tr('En 3D')}</button></div>
      ${level.view==='plan'?html`${this.backdropTools(level)}<mp-plan-zones level .initial=${level.initial} .src=${shown?.url??''} .backdrop=${shown?backdropRect(shown.image,level.draft.frame):undefined} ?aligning=${level.aligning} ?busy=${level.working} .source=${level.draft.frame} .plan=${plans.zones} .walls=${plans.walls} .detection=${level.draft.zones} .fixtures=${level.draft.fixtures} ?canUndo=${level.history.length>0} @zones-change=${this.levelZones} @zones-undo=${this.levelUndo} @fixtures-change=${this.levelMarks} @backdrop-shift=${this.backdropShift} @backdrop-done=${this.toggleAligning}></mp-plan-zones>`:html`<mp-spatial-viewer preview .plan=${plans.preview}></mp-spatial-viewer>`}
      ${level.notice?html`<ul class="warnings"><li>${level.notice}</li></ul>`:nothing}
      <p role="status" class="job-status">${tr('Chaque pièce garde sa pièce Home Assistant et ses équipements ; portes et fenêtres suivent leurs murs, téléviseurs et enceintes leur pièce. Le plan sous les pièces est gardé dans Home Assistant, visible des seuls administrateurs. Rien n’est enregistré avant « Enregistrer » dans le Studio.')}</p>
      <div class="job-actions">${changed?html`<button ?disabled=${level.working} @click=${this.dropLevel}>${tr('Abandonner les modifications')}</button>`:nothing}<button @click=${()=>this.renderRoot.querySelector<HTMLDialogElement>('dialog.level')?.close()}>${tr('Fermer')}</button><button class="primary" ?disabled=${!changed||level.working} @click=${this.applyLevel}>${level.working&&level.notice===sending?tr('Envoi du plan…'):tr('Appliquer au niveau')}</button></div>
    </dialog>`;
  }
  /** Modal window: steps and elapsed time during the analysis, then the draft with its 3D preview, or the failure. */
  private renderJob(floorName?:string){
    if(!this.phase)return nothing;
    const seconds=Math.round((this.busy?Date.now()-this.startedAt:this.elapsed)/1000),time=`${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`;
    let body;
    if(this.busy){
      const steps:[string,string][]=[['preparing',tr('Préparation du fichier')],['uploading',tr('Envoi à Home Assistant')],['analyzing',tr('Analyse du plan par {model}',{model:this.modelLabel})]];
      const current=steps.findIndex(([id])=>id===this.phase),pdf=this.file?.type==='application/pdf'||/\.pdf$/i.test(this.file?.name??'');
      body=html`<header class="job-head"><span class="job-orb scan">${mpIcon('scan',26)}</span><div><small>${tr('Plan 3D')} · Gemini</small><h3 id="job-title">${tr('Analyse du plan en cours')}</h3><p>${this.file?.name??''}${pdf?` · ${tr('page {page}',{page:this.page})}`:''}</p></div></header>
        <ol class="steps">${steps.map(([id,label],i)=>html`<li class=${i<current?'done':i===current?'current':''}><span class="dot">${i<current?mpIcon('check',12):nothing}</span><span>${label}</span>${id==='analyzing'&&i===current?html`<time>${time}</time>`:nothing}</li>`)}</ol>
        <div class="bar" aria-hidden="true"><span></span></div>
        <p role="status" class="job-status">${this.message}</p>
        <p class="muted">${tr('Généralement moins d’une minute, jusqu’à quelques minutes pour un grand plan. Le plan enregistré n’est pas modifié.')}</p>
        <div class="job-actions"><button @click=${this.cancelAnalysis}>${tr('Annuler l’analyse')}</button></div>`;
    }else if(this.phase==='done'&&this.candidate){
      const rooms=this.candidate.floors[0]!.rooms,area=rooms.reduce((sum,r)=>sum+roomArea(r),0);
      const drawn=rooms.flatMap(r=>roomOutline(r)),xs=drawn.map(p=>p[0]),ys=drawn.map(p=>p[1]);
      const metres=(value:number)=>new Intl.NumberFormat(locale(),{maximumFractionDigits:1}).format(value);
      body=html`<header class="job-head"><span class="job-orb ok">${mpIcon('check',26)}</span><div><small>${tr('Brouillon IA · non enregistré')}</small><h3 id="job-title">${tr('{n} pièce reconnue|{n} pièces reconnues',{n:rooms.length})}</h3><p>${tr('{n} m²',{n:metres(area)})} · ${tr('{width} × {depth} m',{width:metres(Math.max(...xs)-Math.min(...xs)),depth:metres(Math.max(...ys)-Math.min(...ys))})} · ${tr('analysé en {time}',{time})}</p></div></header>
        ${this.detection&&this.source&&this.sourceUrl?html`<div class="tabs" role="tablist" aria-label=${tr('Affichage du brouillon')}><button role="tab" aria-selected=${this.view==='overlay'} @click=${()=>{this.view='overlay';}}>${tr('Sur le plan d’origine')}</button><button role="tab" aria-selected=${this.view==='3d'} @click=${()=>{this.view='3d';}}>${tr('En 3D')}</button></div>`:nothing}
        ${this.view==='overlay'&&this.detection&&this.source&&this.sourceUrl?html`<mp-plan-zones .src=${this.sourceUrl} .source=${this.source} .plan=${this.candidate} .detection=${this.detection} .walls=${this.walls} .fixtures=${this.fixtures} ?busy=${this.recomputing} ?canUndo=${this.history.length>0} @zones-change=${this.zonesChanged} @zones-undo=${this.zonesUndo} @fixtures-change=${this.fixturesChanged}></mp-plan-zones>`:html`<mp-spatial-viewer preview .plan=${this.drafted}></mp-spatial-viewer>`}
        ${this.warnings.length?html`<ul class="warnings">${this.warnings.map(w=>html`<li>${importWarning(w)}</li>`)}</ul>`:nothing}
        <p role="status" class="job-status">${floorName?tr('Vérifiez les pièces et l’échelle. Le brouillon remplacera la géométrie du niveau « {name} » ; les associations des pièces de même nom sont reprises. « Placer » pose portes, fenêtres, téléviseurs et enceintes sur le plan ; leurs volets, capteurs et lecteurs se relient ensuite, pièce par pièce, dans le Studio.',{name:floorName}):tr('Vérifiez les pièces et l’échelle. Le brouillon remplacera la géométrie du niveau sélectionné ; les associations des pièces de même nom sont reprises. « Placer » pose portes, fenêtres, téléviseurs et enceintes sur le plan ; leurs volets, capteurs et lecteurs se relient ensuite, pièce par pièce, dans le Studio.')}</p>
        <div class="job-actions"><button @click=${this.discard}>${tr('Ignorer')}</button><button class="primary" ?disabled=${!this.hass?.user?.is_admin||this.recomputing||this.applying||!rooms.length} @click=${this.applyCandidate}>${this.applying?tr('Envoi du plan…'):tr('Utiliser pour ce niveau')}</button></div>`;
    }else{
      const quota=this.errorCode==='quota',daily=quota&&(this.quotaInfo?.period==='day'||this.quotaInfo?.limit===0);
      // The other model on a click, never on its own: after an overload, or a quota that is not a matter of seconds (each model has its own).
      const other=this.file&&this.confirmed&&(this.errorCode==='provider_unavailable'||(quota&&this.quotaInfo?.period!=='minute'))?this.alternative:undefined;
      const wait=Math.ceil((this.retryAt-Date.now())/1000);
      body=html`<header class="job-head"><span class="job-orb fail">${mpIcon('close',24)}</span><div><small>${tr('Plan 3D')} · Gemini</small><h3 id="job-title">${tr('Analyse impossible')}</h3><p>${tr('Le plan enregistré est conservé.')}</p></div></header>
        <p role="status" class="job-status failure">${this.message}${this.detail?html`<small>${tr('Détail technique : {detail}',{detail:this.detail})}</small>`:nothing}</p>
        ${quota?html`<p class="muted"><a href="https://ai.dev/rate-limit" target="_blank" rel="noopener noreferrer">${tr('Voir vos quotas Gemini')}</a> · ${tr('MP Nexus ne relance jamais de lui-même une analyse refusée pour quota.')}</p>`:nothing}
        <div class="job-actions"><button @click=${()=>{this.dialogOpen=false;}}>${tr('Fermer')}</button>${other?html`<button class=${daily?'primary':''} @click=${()=>{this.choose(other.quality);void this.analyze();}}>${tr('Réessayer avec {model}',{model:other.label})}</button>`:nothing}${this.file&&this.confirmed?html`<button class=${daily?'':'primary'} ?disabled=${wait>0} @click=${()=>this.analyze()}>${wait>0?tr('Réessayer dans {n} s',{n:wait}):tr('Réessayer')}</button>`:nothing}</div>`;
    }
    // Escape does not interrupt a running analysis: only "Annuler l’analyse" does.
    // A draft to correct on its plan takes the whole screen: the larger the plan, the easier its rooms are to adjust.
    return html`<dialog class=${`job${this.phase==='done'&&this.candidate&&this.editable?' wide':''}`} aria-labelledby="job-title" @cancel=${(e:Event)=>{if(this.busy)e.preventDefault();}} @close=${()=>{this.dialogOpen=false;}}>${body}</dialog>`;
  }
  /** Model for the next analysis, in direct mode: the default one (integration options) is marked. */
  private renderModelChoice(){
    const info=this.info;
    if(info?.backend!=='gemini')return nothing;
    return html`<label>${tr('Modèle d’analyse')}<select @change=${(e:Event)=>this.choose(((e.target as HTMLSelectElement).value||undefined) as Quality|undefined)}>
      ${info.quality||!info.model?nothing:html`<option value="" .selected=${!this.quality}>${tr('Modèle des options ({model})',{model:info.model})}</option>`}
      ${Object.entries(MODELS).map(([id,m])=>html`<option value=${m.quality} .selected=${this.quality===m.quality}>${m.label} — ${tr(m.hint)}${info.model===id?` · ${tr('réglage par défaut')}`:''}</option>`)}
    </select></label>`;
  }
  private entityPicker(room:SpatialRoom){
    const ids=room.entityIds??[],states=this.hass?.states??{},query=this.entitySearch.trim().toLocaleLowerCase();
    const candidates=[...new Set([...ids,...Object.keys(states).filter(id=>/^(light|cover|sensor|binary_sensor|climate|media_player)\./.test(id))])]
      .filter(id=>`${id} ${states[id]?.attributes.friendly_name??''}`.toLocaleLowerCase().includes(query))
      .sort((a,b)=>Number(ids.includes(b))-Number(ids.includes(a))||String(states[a]?.attributes.friendly_name??a).localeCompare(String(states[b]?.attributes.friendly_name??b)));
    const temperatures=ids.filter(id=>id.startsWith('sensor.')&&roomTemperature({...room,entityIds:[id]},states));
    return html`<div class="equipment-head"><strong>${tr('Équipements choisis à la main · {n} / 12',{n:ids.length})}</strong>${room.areaId?html`<button @click=${()=>this.editRoom(r=>{delete r.entityIds;})}>${tr('Suivre la pièce Home Assistant')}</button>`:nothing}</div><p class="muted">${room.areaId?tr('Cette pièce garde sa propre liste : un équipement ajouté à sa pièce Home Assistant ne s’y ajoute pas.'):tr('Reliez cette pièce à une pièce Home Assistant : ses lumières, volets, thermostats, capteurs, téléviseurs et enceintes s’afficheront d’eux-mêmes. Sinon, cochez-les ici.')}</p>
      <label>${tr('Rechercher un équipement')}<input type="search" .value=${this.entitySearch} @input=${(e:Event)=>{this.entitySearch=(e.target as HTMLInputElement).value;}}></label>
      <div class="entity-list" role="group" aria-label=${tr('Équipements de la pièce')}>${repeat(candidates,id=>id,id=>html`<label><input type="checkbox" .checked=${ids.includes(id)} ?disabled=${!ids.includes(id)&&ids.length>=12} @change=${(e:Event)=>{const checked=(e.target as HTMLInputElement).checked;if(checked&&ids.length>=12)return;this.editRoom(r=>{r.entityIds=checked?[...(r.entityIds??[]),id]:(r.entityIds??[]).filter(v=>v!==id);});}}><span>${String(states[id]?.attributes.friendly_name??id)}<small>${id}${!states[id]||['unknown','unavailable'].includes(states[id]!.state)?` · ${tr('indisponible')}`:''}</small></span></label>`)}</div>
      ${!candidates.length?html`<p class="muted">${tr('Aucun équipement correspondant.')}</p>`:nothing}
      ${temperatures.length>1?html`<label>${tr('Température principale')}<select .value=${temperatures[0]!} @change=${(e:Event)=>{const id=(e.target as HTMLSelectElement).value;this.editRoom(r=>{r.entityIds=[id,...(r.entityIds??[]).filter(v=>v!==id)];});}}>${temperatures.map(id=>html`<option value=${id}>${String(states[id]?.attributes.friendly_name??id)}</option>`)}</select></label>`:nothing}`;
  }
  /** Equipment of the linked area, kept up to date; moving or hiding one changes it for the dashboard too. */
  private automatic(room:SpatialRoom){
    const areaId=room.areaId!,areaName=this.areas.find(a=>a.area_id===areaId)?.name??areaId,states=this.hass?.states??{};
    const all=areaEquipment(areaId,this.devices),list=all.slice(0,ROOM_ENTITY_LIMIT);
    return html`<div class="equipment-head"><strong>${tr('Équipements automatiques · {n}',{n:list.length})}</strong><button ?disabled=${!list.length} @click=${()=>this.editRoom(r=>{r.entityIds=list.map(d=>d.entityId);})}>${tr('Choisir à la main')}</button></div>
      <p class="muted">${tr('Ceux de la pièce Home Assistant « {area} », tenus à jour : un équipement placé dans cette pièce apparaît ici, sur le plan comme sur le dashboard.',{area:areaName})}${all.length>list.length?` ${tr('{n} affichés sur {total}.',{n:list.length,total:all.length})}`:''}</p>
      ${list.length?html`<ul class="equipment" aria-label=${tr('Équipements de la pièce')}>${repeat(list,d=>d.entityId,d=>html`<li>${mpIcon(KIND_ICONS[d.planKind!],18)}<span>${d.name}<small>${d.entityId}${available(states[d.entityId])?'':` · ${tr('indisponible')}`}</small></span><select aria-label=${tr('Pièce de {name}',{name:d.name})} title=${tr('Changer de pièce ou masquer')} @change=${(e:Event)=>{const value=(e.target as HTMLSelectElement).value;this.assign(d,value==='hide'?{hidden:true}:{areaId:value});}}><option value=${areaId} selected>${areaName}</option>${this.areas.filter(a=>a.area_id!==areaId).map(a=>html`<option value=${a.area_id}>${tr('Déplacer vers {name}',{name:a.name})}</option>`)}<option value="hide">${tr('Masquer (plan et dashboard)')}</option></select></li>`)}</ul>`:html`<p class="muted">${tr('Aucune lumière, aucun volet, thermostat, capteur ou lecteur dans « {area} » pour l’instant.',{area:areaName})}</p>`}
      ${this.addEquipment(room)}`;
  }
  /** A wall of the room for the list of walls: its number, where it faces on the plan seen from above, and its length. */
  private sideLabel(room:SpatialRoom,index:number){
    const {inward}=wallFrame(room,index,.5),angle=Math.atan2(-inward[1],-inward[0]);
    const facing=tr(DIRECTIONS[((Math.round(angle/(Math.PI/4))%8)+8)%8]!),length=new Intl.NumberFormat(locale(),{maximumFractionDigits:2}).format(sideLength(room,index));
    return `${tr('Mur {n} · {facing} · {length} m',{n:index+1,facing,length})}${bent(room.arcs?.[index])?` · ${tr('courbe')}`:''}`;
  }
  private openingName(room:SpatialRoom,opening:SpatialOpening){
    if(opening.name)return opening.name;
    const same=(room.openings??[]).filter(o=>o.kind===opening.kind);
    return same.length>1?`${tr(OPENING_NAMES[opening.kind])} ${same.indexOf(opening)+1}`:tr(OPENING_NAMES[opening.kind]);
  }
  private mediaName(room:SpatialRoom,item:SpatialMedia){
    if(item.name)return item.name;
    const same=(room.media??[]).filter(m=>m.kind===item.kind);
    return same.length>1?`${tr(MEDIA_NAMES[item.kind])} ${same.indexOf(item)+1}`:tr(MEDIA_NAMES[item.kind]);
  }
  private roomTab:RoomTab='';
  private editOpening(id:string,edit:(opening:SpatialOpening)=>void){this.editRoom(r=>{const opening=r.openings?.find(o=>o.id===id);if(opening)edit(opening);});}
  private editMedia(id:string,edit:(item:SpatialMedia)=>void){this.editRoom(r=>{const item=r.media?.find(m=>m.id===id);if(item)edit(item);});}
  /** The next tap on the plan places this door, window, television or speaker; the plan comes into view to be touched. */
  private startPlacing(what:Placing['what'],id:string,name:string){
    const room=this.room,floor=this.floor;
    if(!room||!floor)return;
    this.placing={what,id,floorId:floor.id,roomId:room.id,prompt:what==='opening'?tr('Touchez sur le plan le mur de « {room} » qui reçoit « {name} »',{room:room.name,name}):tr('Touchez sur le plan l’endroit de « {room} » où placer « {name} »',{room:room.name,name})};
    this.measuring=false;this.open(what==='opening'?'openings':what==='furniture'?'furniture':'media',`${what==='opening'?'openings':what}:${id}`);
  }
  private stopPlacing=()=>{this.placing=undefined;};
  /** A tap while placing: a door or a window goes on the wall nearest to it, a television or a speaker where the floor was touched. */
  private picked=(e:CustomEvent<{floorId:string;roomId:string;point:Point}>)=>{
    const placing=this.placing,floor=this.draft?.floors.find(f=>f.id===placing?.floorId),room=floor?.rooms.find(r=>r.id===placing?.roomId);
    if(!placing||!room||e.detail.roomId!==placing.roomId)return;
    const point=e.detail.point,near=nearestSide(room,point);
    if(placing.what==='opening'){
      if(near.distance>1){this.message=tr('Touchez un mur de « {room} » pour y placer l’ouverture, ou Annuler.',{room:room.name});return;}
      this.editOpening(placing.id,o=>{o.side=near.side;o.at=Math.round(near.t*1e4)/1e4;});
    }else{
      if(!insideRoom(room,point)&&(placing.what!=='media'||near.distance>.3)){this.message=tr('Touchez le sol de « {room} », ou Annuler.',{room:room.name});return;}
      if(placing.what==='laundry')this.editLaundry(placing.id,m=>{m.at=[round(point[0]),round(point[1])];});
      else if(placing.what==='furniture')this.editFurniture(placing.id,m=>{m.at=[round(point[0]),round(point[1])];});
      else this.editMedia(placing.id,m=>{m.at=[round(point[0]),round(point[1])];});
    }
    this.movable=`${placing.what==='opening'?'openings':placing.what}:${placing.id}`;this.placing=undefined;
  };
  /** A door or a window on the wall touched, or on the longest one of the room, in its middle, then placed with a tap on the plan. */
  private addOpening(kind:OpeningKind,wall?:number){
    const room=this.room;
    if(!room||(room.openings?.length??0)>=24)return;
    const side=wall??room.polygon.map((_,i)=>i).reduce((best,i)=>sideLength(room,i)>sideLength(room,best)?i:best,0),id=`opening-${shortId()}`;
    const opening:SpatialOpening={id,kind,side,at:.5,width:Math.max(.3,round(Math.min(OPENING_SIZES[kind].width,sideLength(room,side)*.8)))};
    this.editRoom(r=>{r.openings=[...(r.openings??[]),opening];});
    const added=this.room?.openings?.find(o=>o.id===id);
    if(added&&wall!==undefined)this.open('openings',`openings:${id}`);else if(added)this.startPlacing('opening',id,this.openingName(this.room!,added));
  }
  /**
   * A television or a speaker in the middle of the room, linked to the first player of the room of its kind not placed yet
   * (a television to a TV, a speaker to anything else), then placed with a tap on the plan.
   */
  private addMedia(kind:MediaKind){
    const room=this.room;
    if(!room||(room.media?.length??0)>=12)return;
    const states=this.hass?.states??{},placed=new Set((this.draft?.floors??[]).flatMap(f=>f.rooms.flatMap(r=>(r.media??[]).flatMap(m=>m.entityId?[m.entityId]:[]))));
    const own=[...(this.shownRoom(room)?.entityIds??[])].filter(id=>id.startsWith('media_player.')&&!placed.has(id)&&(states[id]?.attributes.device_class==='tv')===(kind==='tv'));
    const ring=roomOutline(room),xs=ring.map(p=>p[0]),ys=ring.map(p=>p[1]),middle:Point=[round((Math.min(...xs)+Math.max(...xs))/2),round((Math.min(...ys)+Math.max(...ys))/2)];
    const id=`media-${shortId()}`,item:SpatialMedia={id,kind,at:insideRoom(room,middle)?middle:[round(ring[0]![0]),round(ring[0]![1])],...(own[0]?{entityId:own[0]}:{})};
    this.editRoom(r=>{r.media=[...(r.media??[]),item];});
    const added=this.room?.media?.find(m=>m.id===id);
    if(added)this.startPlacing('media',id,this.mediaName(this.room!,added));
  }
  /** The room as the dashboard shows it: a room that follows its area lists its equipment. */
  private shownRoom(room:SpatialRoom){return this.shown?.floors.flatMap(f=>f.rooms).find(r=>r.id===room.id);}
  /** Where else on the plan each entity is linked to a door or a window, to tell before linking it twice. */
  private openingLinks(){
    const links=new Map<string,string>();
    for(const floor of this.draft?.floors??[])for(const room of floor.rooms)for(const opening of room.openings??[])for(const id of opening.entityIds??[])links.set(id,`${room.name} · ${this.openingName(room,opening)}`);
    return links;
  }
  /** Doors and windows of the room: their kind and name, their wall and place on it, their size, and their covers and sensors. */
  private openingsEditor(room:SpatialRoom){
    const openings=room.openings??[],chosen=openings.find(o=>`openings:${o.id}`===this.movable);
    if(chosen)return html`${this.heading(this.openingName(room,chosen),room.name)}${keyed(chosen.id,this.openingEditor(room,chosen))}`;
    return html`<section class="fixtures" aria-label=${tr('Portes et fenêtres de la pièce')}>${this.heading(tr('Portes et fenêtres'),room.name)}
      <p>${tr('Placez-les sur les murs de la pièce puis reliez-y leurs volets roulants, stores, rideaux et capteurs d’ouverture : le plan les montre ouverts ou fermés et les commande.')}${openings.length?` ${tr('Glissez-les le long des murs pour les déplacer.')}`:''}</p>
      ${this.pieces(openings.map(o=>[`openings:${o.id}`,this.openingName(room,o),`${Math.round(o.width*100)} cm`]),'openings')}
      <h3>${tr('Ajouter')}</h3><div class="words">${(['door','window','french_window'] as const).map(kind=>html`<button ?disabled=${openings.length>=24} @click=${()=>this.addOpening(kind)}>${tr(OPENING_NAMES[kind])}</button>`)}</div></section>`;
  }
  /** What a list holds, a line for each, opened by a touch. */
  private pieces(items:[string,string,unknown][],tab:RoomTab){
    return items.length?html`<div class="lines">${repeat(items,([id])=>id,([id,name,value])=>this.line(name,value,()=>this.open(tab,id)))}</div>`:nothing;
  }
  /** Televisions, speakers and laundry machines: their list, or the one chosen. */
  private devicesPage(room:SpatialRoom){
    const media=room.media??[],laundry=room.laundry??[],[list,id]=splitRef(this.movable),item=list==='media'?media.find(m=>m.id===id):undefined,machine=list==='laundry'?laundry.find(m=>m.id===id):undefined;
    if(item)return html`${this.heading(this.mediaName(room,item),room.name)}${keyed(id,this.mediaEditor(room,item))}`;
    if(machine)return html`${this.heading(this.laundryName(room,machine),room.name)}${keyed(id,this.laundryEditor(room,machine))}`;
    const states=this.hass?.states??{},player=(entity?:string)=>entity?String(states[entity]?.attributes.friendly_name??entity):tr('à relier');
    return html`<section class="fixtures" aria-label=${tr('Appareils de la pièce')}>${this.heading(tr('Appareils placés'),room.name)}
      <p>${tr('Placez téléviseurs et enceintes dans la pièce et reliez-les à leur lecteur Home Assistant : le plan les montre allumés ou en lecture, et la fiche de la pièce les commande.')}${media.length||laundry.length?` ${tr('Glissez-les sur le plan pour les déplacer.')}`:''}</p>
      ${this.pieces([...media.map(m=>[`media:${m.id}`,this.mediaName(room,m),player(m.entityId)] as [string,string,unknown]),...laundry.map(m=>[`laundry:${m.id}`,this.laundryName(room,m),player(m.entityId)] as [string,string,unknown])],'media')}
      <h3>${tr('Ajouter')}</h3><div class="words">${(['tv','speaker'] as const).map(kind=>html`<button ?disabled=${media.length>=12} @click=${()=>this.addMedia(kind)}>${tr(MEDIA_NAMES[kind])}</button>`)}${(['washer','dryer'] as const).map(kind=>html`<button ?disabled=${laundry.length>=12} @click=${()=>this.addLaundry(kind)}>${tr(kind==='dryer'?'Sèche-linge':'Lave-linge')}</button>`)}</div></section>`;
  }
  private openingEditor(room:SpatialRoom,opening:SpatialOpening){
    const name=this.openingName(room,opening),size=OPENING_SIZES[opening.kind],placing=this.placing?.id===opening.id;
    const states=this.hass?.states??{},linked=opening.entityIds??[],links=this.openingLinks(),own=new Set(this.shownRoom(room)?.entityIds??[]);
    const area=room.areaId?new Set(this.devices.filter(d=>d.areaId===room.areaId).map(d=>d.entityId)):new Set<string>();
    const label=(id:string)=>String(states[id]?.attributes.friendly_name??id);
    const kind=(id:string)=>tr(id.startsWith('cover.')?COVER_NAMES[String(states[id]?.attributes.device_class??'')]??'Volet':'Capteur d’ouverture');
    const candidates=[...new Set([...linked,...Object.keys(states).filter(id=>id.startsWith('cover.')||(id.startsWith('binary_sensor.')&&contact(states[id]?.attributes.device_class)))])]
      .sort((a,b)=>Number(linked.includes(b))-Number(linked.includes(a))||Number(own.has(b)||area.has(b))-Number(own.has(a)||area.has(a))||label(a).localeCompare(label(b)));
    return html`<div class=${`fixture${placing?' placing':''}`} role="group" aria-label=${name}>
      <div class="fixture-head">${mpIcon(OPENING_ICONS[opening.kind],18)}
        <select aria-label=${tr('Type de {name}',{name})} @change=${(e:Event)=>{const next=(e.target as HTMLSelectElement).value as OpeningKind;this.editOpening(opening.id,o=>{if(o.width===size.width)o.width=OPENING_SIZES[next].width;o.kind=next;delete o.height;delete o.sill;});}}>${(['door','window','french_window'] as const).map(k=>html`<option value=${k} .selected=${k===opening.kind}>${tr(OPENING_NAMES[k])}</option>`)}</select>
        <input aria-label=${tr('Nom de {name}',{name})} maxlength="80" placeholder=${name} .value=${opening.name??''} @change=${(e:Event)=>{const value=(e.target as HTMLInputElement).value.trim();this.editOpening(opening.id,o=>{if(value)o.name=value;else delete o.name;});}}>
        <button aria-pressed=${placing} @click=${()=>placing?this.stopPlacing():this.startPlacing('opening',opening.id,name)}>${mpIcon('pin',15)}${placing?tr('Touchez le plan…'):tr('Placer sur le plan')}</button>
        <button class="danger" aria-label=${tr('Supprimer {name}',{name})} title=${tr('Supprimer')} @click=${()=>{if(placing)this.stopPlacing();this.removeMovable(room,'openings',opening.id);}}>${tr('Supprimer')}</button></div>
      <div class="row"><label>${tr('Mur')}<select aria-label=${tr('Mur de {name}',{name})} @change=${(e:Event)=>{const side=Number((e.target as HTMLSelectElement).value);this.editOpening(opening.id,o=>{o.side=side;});}}>${room.polygon.map((_,i)=>html`<option value=${i} .selected=${i===opening.side}>${this.sideLabel(room,i)}</option>`)}</select></label>
        <label>${tr('Position le long du mur · {n} %',{n:Math.round(opening.at*100)})}<input type="range" min="0" max="100" step="1" aria-label=${tr('Position de {name} le long du mur',{name})} .value=${String(Math.round(opening.at*100))} @change=${(e:Event)=>{const at=Number((e.target as HTMLInputElement).value)/100;this.editOpening(opening.id,o=>{o.at=at;});}}></label></div>
      <div class="dims" role="group" aria-label=${tr('Dimensions de {name}',{name})}>
        ${([['width','Largeur',.3,4,.01,size.width],['height','Hauteur',.3,3.5,.01,size.height],...(opening.kind==='window'?[['sill','Allège',0,2,.01,size.sill]]:[]),['thickness','Épaisseur',.02,.4,.01,size.thickness]] as [DimKey,'Largeur'|'Hauteur'|'Allège'|'Épaisseur',number,number,number,number][]).map(([key,label,min,max,step,usual])=>{
          const aria={width:'Largeur de {name}',height:'Hauteur de {name}',sill:'Allège de {name}',thickness:'Épaisseur de {name}'}[key] as MessageKey;
          const value=opening[key]??usual,custom=opening[key]!==undefined&&opening[key]!==usual;
          const set=(raw:string)=>{const n=Number(raw);if(Number.isFinite(n)&&n>=min&&n<=(key==='width'?12:key==='height'?8:key==='sill'?6:.6))this.editOpening(opening.id,o=>{o[key]=round(n);});};
          return html`<label class=${custom?'custom':''}><span class="range-head"><span>${tr(label)}</span><b>${Math.round(value*100)} cm</b></span>
            <span class="dim"><input type="range" min=${min} max=${max} step=${step} aria-label=${tr(aria,{name})} .value=${String(Math.min(max,value))} @change=${(e:Event)=>set((e.target as HTMLInputElement).value)}>
            <input type="number" min=${min} max=${max} step="0.01" aria-label=${tr(aria,{name})} .value=${String(value)} @change=${(e:Event)=>set((e.target as HTMLInputElement).value)}></span></label>`;
        })}
        <button ?disabled=${opening.width===size.width&&opening.height===undefined&&opening.sill===undefined&&opening.thickness===undefined} @click=${()=>this.editOpening(opening.id,o=>{o.width=size.width;delete o.height;delete o.sill;delete o.thickness;})}>${tr('Rétablir les dimensions usuelles')}</button>
      </div>
      <div class="equipment-head"><strong>${tr('Volets, stores, rideaux et capteurs · {n} / 4',{n:linked.length})}</strong></div>
      ${candidates.length?html`<div class="entity-list" role="group" aria-label=${tr('Équipements de {name}',{name})}>${repeat(candidates,id=>id,id=>{const elsewhere=links.get(id),here=linked.includes(id);return html`<label><input type="checkbox" .checked=${here} ?disabled=${!here&&linked.length>=4} @change=${(e:Event)=>{const checked=(e.target as HTMLInputElement).checked;this.editOpening(opening.id,o=>{const ids=(o.entityIds??[]).filter(v=>v!==id);if(checked&&ids.length<4)ids.push(id);if(ids.length)o.entityIds=ids;else delete o.entityIds;});}}><span>${label(id)}<small>${kind(id)} · ${id}${!here&&elsewhere?` · ${tr('déjà sur {place}',{place:elsewhere})}`:''}${!states[id]||['unknown','unavailable'].includes(states[id]!.state)?` · ${tr('indisponible')}`:''}</small></span></label>`;})}</div>`:html`<p class="muted">${tr('Aucun volet, store, rideau ou capteur d’ouverture dans Home Assistant.')}</p>`}
    </div>`;
  }
  /** A television or a speaker: its kind and name, its player, and where it stands. */
  private mediaEditor(room:SpatialRoom,item:SpatialMedia){
    const states=this.hass?.states??{},own=new Set(this.shownRoom(room)?.entityIds??[]);
    const players=Object.keys(states).filter(id=>id.startsWith('media_player.')).sort((a,b)=>Number(own.has(b))-Number(own.has(a))||String(states[a]?.attributes.friendly_name??a).localeCompare(String(states[b]?.attributes.friendly_name??b)));
        const name=this.mediaName(room,item),placing=this.placing?.id===item.id;
        return html`<div class=${`fixture${placing?' placing':''}`} role="group" aria-label=${name}>
          <div class="fixture-head">${mpIcon(item.kind,18)}
            <select aria-label=${tr('Type de {name}',{name})} @change=${(e:Event)=>{const kind=(e.target as HTMLSelectElement).value as MediaKind;this.editMedia(item.id,m=>{m.kind=kind;});}}>${(['tv','speaker'] as const).map(k=>html`<option value=${k} .selected=${k===item.kind}>${tr(MEDIA_NAMES[k])}</option>`)}</select>
            <input aria-label=${tr('Nom de {name}',{name})} maxlength="80" placeholder=${name} .value=${item.name??''} @change=${(e:Event)=>{const value=(e.target as HTMLInputElement).value.trim();this.editMedia(item.id,m=>{if(value)m.name=value;else delete m.name;});}}>
            <button aria-pressed=${placing} @click=${()=>placing?this.stopPlacing():this.startPlacing('media',item.id,name)}>${mpIcon('pin',15)}${placing?tr('Touchez le plan…'):tr('Placer sur le plan')}</button>
            <button class="danger" aria-label=${tr('Supprimer {name}',{name})} title=${tr('Supprimer')} @click=${()=>{if(placing)this.stopPlacing();this.removeMovable(room,'media',item.id);}}>${tr('Supprimer')}</button></div>
          <div class="row"><label>${tr('Lecteur Home Assistant')}<select aria-label=${tr('Lecteur de {name}',{name})} @change=${(e:Event)=>{const id=(e.target as HTMLSelectElement).value;this.editMedia(item.id,m=>{if(id)m.entityId=id;else delete m.entityId;});}}><option value="" .selected=${!item.entityId}>${tr('Aucun')}</option>${[...new Set([...(item.entityId?[item.entityId]:[]),...players])].map(id=>html`<option value=${id} .selected=${id===item.entityId}>${String(states[id]?.attributes.friendly_name??id)}${states[id]?'':` · ${tr('indisponible')}`}</option>`)}</select></label></div>
          <details><summary>${tr('Position (X / Y en mètres)')}</summary><div class="row">${([0,1] as const).map(axis=>html`<label>${axis?'Y':'X'}<input type="number" step="0.05" min="-200" max="200" aria-label=${tr('{axis} de {name}',{axis:axis?'Y':'X',name})} .value=${String(item.at[axis])} @change=${(e:Event)=>{const value=Number((e.target as HTMLInputElement).value);if(Number.isFinite(value))this.editMedia(item.id,m=>{const at=[...m.at] as Point;at[axis]=round(value);m.at=at;});}}></label>`)}</div></details>
        </div>`;
  }
  private editLaundry(id:string,edit:(item:SpatialLaundry)=>void){this.editRoom(r=>{const item=r.laundry?.find(m=>m.id===id);if(item)edit(item);});}
  private addLaundry(kind:LaundryKind){
    const room=this.room;if(!room||(room.laundry?.length??0)>=12)return;
    const ring=roomOutline(room),xs=ring.map(p=>p[0]),ys=ring.map(p=>p[1]),middle:Point=[round((Math.min(...xs)+Math.max(...xs))/2),round((Math.min(...ys)+Math.max(...ys))/2)];
    const units=discoverLaundryUnits(this.hass?.states??{}),own=new Set(this.shownRoom(room)?.entityIds??[]),used=new Set((this.draft?.floors??[]).flatMap(f=>f.rooms.flatMap(r=>(r.laundry??[]).flatMap(m=>m.entityId?[m.entityId]:[]))));
    const unit=units.find(u=>u.kind===kind&&u.entityIds.some(id=>own.has(id))&&!u.entityIds.some(id=>used.has(id)));
    const id='laundry-'+shortId(),item:SpatialLaundry={id,kind,at:insideRoom(room,middle)?middle:[...ring[0]!] as Point,...(unit?.entityIds[0]?{entityId:unit.entityIds[0]}:{})};
    this.editRoom(r=>{r.laundry=[...(r.laundry??[]),item];});
    this.startPlacing('laundry',id,tr(kind==='dryer'?'Sèche-linge':'Lave-linge'));
  }
  private furnishing?:Furnishing;private arranged?:{room:SpatialRoom;use?:RoomUse;layouts:SpatialFurniture[][]};private dressed?:{plan:SpatialPlan;items:SpatialFurniture[];shown:SpatialPlan};
  private findRoom(id?:string){for(const floor of this.draft?.floors??[]){const room=floor.rooms.find(r=>r.id===id);if(room)return {floor,room};}return undefined;}
  /** Rooms without furniture, level by level. */
  private get bare(){return (this.draft?.floors??[]).flatMap(f=>f.rooms.filter(furnishable)).map(r=>r.id);}
  private usesOf(room:SpatialRoom,floor:SpatialFloor){
    const uses=roomUses(room.name,floor.rooms.filter(r=>r!==room).map(r=>r.name)),area=uses.length?undefined:this.areas.find(a=>a.area_id===room.areaId);
    return area?roomUses(area.name):uses;
  }
  private layoutsFor(room:SpatialRoom,floor:SpatialFloor,use?:RoomUse){
    if(this.arranged?.room!==room||this.arranged.use!==use)this.arranged={room,use,layouts:furnishRoom(room,floor.rooms,use?[use]:this.usesOf(room,floor))};
    return this.arranged.layouts;
  }
  /** The furniture proposed for the room on screen, without the kinds left out. */
  private get proposal(){
    const f=this.furnishing,found=f&&this.findRoom(f.rooms[f.at]);
    if(!f||!found)return undefined;
    const layouts=this.layoutsFor(found.room,found.floor,f.use),layout=layouts[f.variant%(layouts.length||1)]??[];
    return {...found,layouts,layout,items:layout.filter(item=>!f.without.includes(item.kind))};
  }
  /** The plan on screen, with the furniture proposed standing in its room. */
  private get furnished(){
    const plan=this.shown,proposal=this.proposal;
    if(!plan||!proposal?.layout.length)return plan;
    const key=proposal.items.map(i=>`${i.id} ${i.at} ${i.rotation} ${i.width}`).join('|');
    if(this.dressed?.plan!==plan||this.dressed.items.map(i=>`${i.id} ${i.at} ${i.rotation} ${i.width}`).join('|')!==key||!this.dressed.shown.floors.some(f=>f.rooms.some(r=>r.id===proposal.room.id&&r.furniture)))
      this.dressed={plan,items:proposal.items,shown:{...plan,floors:plan.floors.map(f=>f.id!==proposal.floor.id?f:{...f,rooms:f.rooms.map(r=>r.id===proposal.room.id?{...r,furniture:proposal.items}:r)})}};
    return this.dressed.shown;
  }
  private dressedHouse?:{plan:SpatialPlan;house:string;shown:SpatialPlan};
  /** The house of the level edited, as the viewer gets it: the same object while nothing changes. */
  private get viewed(){
    const plan=this.furnished;if(!plan)return undefined;
    if(this.dressedHouse?.plan!==plan||this.dressedHouse.house!==this.house)this.dressedHouse={plan,house:this.house,shown:buildingPlan(plan,this.house)};
    return this.dressedHouse.shown;
  }
  private startFurnishing(rooms:string[]){
    if(!rooms.length)return;
    this.stopPlacing();this.measuring=false;this.movable='';this.roomTab='';this.furnishing={rooms,at:0,done:0,variant:0,without:[]};this.showFurnished();this.turnPage();
  }
  /** The room proposed becomes the one edited, on its own level. */
  private showFurnished(){
    const id=this.furnishing?.rooms[this.furnishing.at],index=this.draft?.floors.findIndex(f=>f.rooms.some(r=>r.id===id))??-1;
    if(id&&index>=0){this.floorIndex=index;this.whole=false;this.selected=id;}
  }
  private nextFurnished(done:number){
    const f=this.furnishing;if(!f)return;
    if(f.at+1<f.rooms.length){this.furnishing={rooms:f.rooms,at:f.at+1,done:f.done+done,variant:0,without:[]};this.showFurnished();}
    else this.endFurnishing(f.done+done);
  }
  private endFurnishing=(done=this.furnishing?.done??0)=>{
    // Several rooms furnished in a row: back to the list they came from.
    if((this.furnishing?.rooms.length??0)>1){this.selected='';this.roomTab='';this.movable='';}
    this.furnishing=undefined;
    if(done)this.message=tr('{n} pièce meublée. Cliquez sur Enregistrer dans le Studio.|{n} pièces meublées. Cliquez sur Enregistrer dans le Studio.',{n:done});
    this.turnPage();
  };
  private putFurniture(put:Map<string,SpatialFurniture[]>){this.mutate(p=>{for(const f of p.floors)for(const r of f.rooms){const items=put.get(r.id);if(items?.length)r.furniture=structuredClone(items);}});}
  private acceptFurniture=()=>{const p=this.proposal;if(!p?.items.length)return;this.putFurniture(new Map([[p.room.id,p.items]]));this.nextFurnished(1);};
  /** The room on screen as it is, and the best arrangement of each of those left. */
  private acceptAll=()=>{
    const f=this.furnishing,p=this.proposal;if(!f||!p)return;
    const put=new Map<string,SpatialFurniture[]>(p.items.length?[[p.room.id,p.items]]:[]);
    for(const id of f.rooms.slice(f.at+1)){const found=this.findRoom(id),items=found&&furnishRoom(found.room,found.floor.rooms,this.usesOf(found.room,found.floor))[0];if(items?.length)put.set(id,items);}
    this.putFurniture(put);this.endFurnishing(f.done+put.size);
  };
  private furnishOffer(){
    const bare=this.bare;
    if(!bare.length||this.furnishing)return nothing;
    return html`<div class="box furnish"><div class="equipment-head"><strong>${tr('Meubler la maison')}</strong><button class="primary" @click=${()=>this.startFurnishing(bare)}>${mpIcon('sofa',16)}${tr('Proposer des meubles')}</button></div>
      <p class="muted">${tr('{n} pièce sans meubles. MP Nexus en propose selon son nom, sa taille, ses portes et ses fenêtres ; vous acceptez ou refusez.|{n} pièces sans meubles. MP Nexus en propose selon leur nom, leur taille, leurs portes et leurs fenêtres ; vous acceptez ou refusez pièce par pièce.',{n:bare.length})}</p></div>`;
  }
  /** The proposal for one room, beside the plan that shows it. */
  private furnishCard(){
    const f=this.furnishing!,p=this.proposal;
    if(!p)return html`<div class="box furnish"><p>${tr('Cette pièce n’existe plus.')}</p><button @click=${()=>this.nextFurnished(0)}>${tr('Continuer')}</button></div>`;
    const {room,floor,layouts,layout,items}=p,uses=this.usesOf(room,floor),kinds=[...new Set(layout.map(i=>i.kind))],left=f.rooms.length-f.at-1;
    const doors=floor.rooms.some(r=>r.openings?.some(o=>o.kind!=='window'));
    return html`<section class="box furnish" aria-label=${tr('Meubles proposés')}><p class="muted">${tr('Pièce {n} sur {total}',{n:f.at+1,total:f.rooms.length})}${(this.draft?.floors.length??0)>1?` · ${floor.name}`:''}</p><h3 aria-live="polite">${room.name}</h3>
      <label>${uses.length||f.use?tr('Type de pièce'):tr('À quoi sert cette pièce ?')}<select @change=${(e:Event)=>{const use=(e.target as HTMLSelectElement).value as RoomUse|'';this.furnishing={rooms:f.rooms,at:f.at,done:f.done,variant:0,without:[],...(use?{use}:{})};}}><option value="" .selected=${!f.use}>${uses.length?tr('D’après son nom : {use}',{use:uses.map(u=>tr(USE_NAMES[u])).join(' + ')}):tr('Choisir…')}</option>${ROOM_USES.map(u=>html`<option value=${u} .selected=${u===f.use}>${tr(USE_NAMES[u])}</option>`)}</select></label>
      ${layout.length?html`<ul class="kinds" aria-label=${tr('Meubles proposés')}>${kinds.map(kind=>{const n=layout.filter(i=>i.kind===kind).length;return html`<li><label class="check"><input type="checkbox" .checked=${!f.without.includes(kind)} @change=${(e:Event)=>{const keep=(e.target as HTMLInputElement).checked;this.furnishing={...f,without:keep?f.without.filter(k=>k!==kind):[...f.without,kind]};}}>${tr(FURNITURE_NAMES[kind])}${n>1?` × ${n}`:''}</label></li>`;})}</ul>`:html`<p>${uses.length||f.use?tr('Rien ne tient ici sans gêner le passage. Changez le type de pièce, ou passez à la suivante.'):tr('Le nom de cette pièce ne dit pas à quoi elle sert. Choisissez son type, ou passez à la suivante.')}</p>`}
      ${layout.length&&!doors?html`<p class="muted">${tr('Aucune porte n’est placée sur ce niveau : vérifiez que les meubles ne gênent pas le passage.')}</p>`:nothing}
      <div class="row"><button class="primary" ?disabled=${!items.length} @click=${this.acceptFurniture}>${tr('Accepter')}</button>${layouts.length>1?html`<button @click=${()=>{this.furnishing={...f,variant:(f.variant+1)%layouts.length};}}>${tr('Autre disposition')} <small>${f.variant%layouts.length+1} / ${layouts.length}</small></button>`:nothing}<button @click=${()=>this.nextFurnished(0)}>${tr('Refuser')}</button></div>
      <div class="row">${left?html`<button @click=${this.acceptAll}>${tr('Accepter celle-ci et la suivante|Accepter celle-ci et les {n} suivantes',{n:left})}</button>`:nothing}<button @click=${()=>this.endFurnishing()}>${tr('Arrêter')}</button></div>
      <p class="muted">${tr('Chaque meuble se déplace, se tourne ou se retire ensuite dans « Mobilier ».')}</p></section>`;
  }
  /** What was chosen on the plan, as `list:id`, and how to undo each change made there. */
  private movable='';private moves:{room:string;undo:(room:SpatialRoom)=>void;shapes?:Map<string,Point[]>}[]=[];
  /** All that a room holds is moved on the plan while the room is open. */
  private get arranging(){
    const room=this.room,floor=this.floor;
    if(this.furnishing||this.placing||this.measuring||this.busy||!this.hass?.user?.is_admin||!room||!floor)return undefined;
    const [list,id]=splitRef(this.movable),item=this.movable?this.movableItem(room,list,id):undefined;
    return {what:'room' as const,...(this.roomTab==='wall'&&this.wall!==undefined?{wall:this.wall}:{}),floorId:floor.id,roomId:room.id,selected:item?this.movable:'',name:item?this.movableName(room,list,id):'',turns:list==='furniture'||list==='laundry',undo:this.moves.at(-1)?.room===room.id};
  }
  private movableItem(room:SpatialRoom,list:ArrangedList,id:string){return (room[list] as {id:string}[]|undefined)?.find(i=>i.id===id);}
  private movableName(room:SpatialRoom,list:ArrangedList,id:string){
    const by=<T extends {id:string}>(items:T[]|undefined)=>items!.find(i=>i.id===id)!;
    return list==='openings'?this.openingName(room,by(room.openings)):list==='media'?this.mediaName(room,by(room.media)):list==='laundry'?this.laundryName(room,by(room.laundry)):this.furnitureName(room,by(room.furniture));
  }
  private furnitureName(room:SpatialRoom,item:SpatialFurniture){const same=(room.furniture??[]).filter(i=>i.kind===item.kind),name=tr(FURNITURE_NAMES[item.kind]);return item.name??(same.length>1?`${name} ${same.indexOf(item)+1}`:name);}
  private laundryName(room:SpatialRoom,item:SpatialLaundry){const same=(room.laundry??[]).filter(i=>i.kind===item.kind),name=item.kind==='dryer'?tr('Sèche-linge'):tr('Lave-linge');return item.name??(same.length>1?`${name} ${same.indexOf(item)+1}`:name);}
  /** Moves or turns something on the plan. Undoing puts it back there, whatever else was edited since. */
  private replace(list:ArrangedList,id:string,place:{at:Point|number;side?:number;rotation?:number}){
    const room=this.room,item=room&&this.movableItem(room,list,id) as {at:Point|number;side?:number;rotation?:number}|undefined;if(!room||!item)return;
    const put=(from:{at:Point|number;side?:number;rotation?:number})=>(r:SpatialRoom)=>{
      const target=this.movableItem(r,list,id) as typeof item|undefined;if(!target)return;
      target.at=structuredClone(from.at);if(from.side!==undefined)target.side=from.side;
      if(from.rotation)target.rotation=from.rotation;else delete target.rotation;
    };
    this.remember(room,put({at:item.at,side:item.side,rotation:item.rotation}));this.editRoom(put(place));
  }
  /** `shapes`: the outlines of the rooms a corner changed, as they were. */
  private remember(room:SpatialRoom,undo:(room:SpatialRoom)=>void,shapes?:Map<string,Point[]>){this.moves=[...this.moves.filter(m=>m.room===room.id).slice(-29),{room:room.id,undo,...(shapes?{shapes}:{})}];}
  private furnitureChosen=(e:CustomEvent<{id:string}>)=>{
    const [list]=splitRef(e.detail.id);
    if(e.detail.id===this.movable)return;
    if(e.detail.id)this.open(list==='openings'||list==='furniture'?list:'media',e.detail.id);else if(this.movable||this.roomTab==='wall')this.open('');
  };
  private furnitureDropped=(e:CustomEvent<{roomId:string;id:string;at:Point;rotation:number;wall?:{side:number;at:number}}>)=>{
    const {roomId,at,rotation,wall}=e.detail,[list,id]=splitRef(e.detail.id);if(roomId!==this.room?.id)return;
    if(list==='openings'){if(wall)this.replace(list,id,wall);}
    else this.replace(list,id,{at:[at[0],at[1]],...(list==='media'?{}:{rotation:list==='laundry'?(360-rotation)%360:rotation})});
  };
  private furnitureAct=(e:CustomEvent<{what:string}>)=>{
    const room=this.room,[list,id]=splitRef(this.movable);if(!room)return;
    if(e.detail.what==='undo'){
      const last=this.moves.at(-1);if(last?.room!==room.id)return;
      this.moves=this.moves.slice(0,-1);
      if(last.shapes)this.reshape(last.shapes);else this.editRoom(last.undo);
      return;
    }
    if(!this.movableItem(room,list,id))return;
    if(e.detail.what==='remove'){this.removeMovable(room,list,id);return;}
    if(list==='furniture'){
      const item=room.furniture!.find(i=>i.id===id)!,rotation=((item.rotation??0)+90)%360;this.replace(list,id,{at:slide(room,{...item,rotation},item.at)??item.at,rotation});
    }else if(list==='laundry'){
      const item=room.laundry!.find(i=>i.id===id)!,rotation=((item.rotation??0)+270)%360;this.replace(list,id,{at:slide(room,{id,kind:'other',at:item.at,rotation:-rotation,width:item.width??.6,depth:item.depth??.65},item.at)??item.at,rotation});
    }
  };
  /** Takes something off the plan; undoing brings it back where it was in its list, and what stood on it. */
  private removeMovable(room:SpatialRoom,list:ArrangedList,id:string){
    const items=room[list] as {id:string}[],index=items.findIndex(i=>i.id===id),item=structuredClone(items[index]!),upon=list==='laundry'?structuredClone(room.laundry!.filter(i=>i.stackedOn===id)):[];
    this.remember(room,r=>{
      const now=[...((r[list] as {id:string}[]|undefined)??[])];now.splice(index,0,structuredClone(item));Object.assign(r,{[list]:now});
      for(const child of upon){const back=r.laundry?.find(i=>i.id===child.id);if(back){back.stackedOn=id;back.at=child.at;for(const key of ['rotation','elevation'] as const)if(child[key]===undefined)delete back[key];else back[key]=child[key];}}
    });
    this.editRoom(r=>{if(list==='laundry')this.unstack(r,id);const left=(r[list] as {id:string}[]).filter(i=>i.id!==id);if(left.length)Object.assign(r,{[list]:left});else delete r[list];});
    this.open(this.roomTab);
  }
  /** What stood on a machine about to go comes down in its place. */
  private unstack(room:SpatialRoom,id:string){for(const child of room.laundry??[])if(child.stackedOn===id){const position=laundryPlacement(room,child);child.at=position.at;child.rotation=position.rotation;delete child.stackedOn;child.elevation=0;}}
  private editFurniture(id:string,edit:(item:SpatialFurniture)=>void){this.editRoom(r=>{const item=r.furniture?.find(m=>m.id===id);if(item)edit(item);});}
  private addFurniture(kind:FurnitureKind){
    const room=this.room;if(!room||(room.furniture?.length??0)>=MAX_FURNITURE)return;
    const ring=roomOutline(room),xs=ring.map(p=>p[0]),ys=ring.map(p=>p[1]),middle:Point=[round((Math.min(...xs)+Math.max(...xs))/2),round((Math.min(...ys)+Math.max(...ys))/2)];
    const id='furniture-'+shortId(),item:SpatialFurniture={id,kind,at:insideRoom(room,middle)?middle:[...ring[0]!] as Point};
    this.editRoom(r=>{r.furniture=[...(r.furniture??[]),item];});
    this.startPlacing('furniture',id,tr(FURNITURE_NAMES[kind]));
  }
  /** Furniture and sanitary fittings of the room: their kind, their size, and where and which way they stand. */
  private furnitureEditor(room:SpatialRoom){
    const items=room.furniture??[],item=items.find(i=>`furniture:${i.id}`===this.movable),full=items.length>=MAX_FURNITURE;
    if(!item)return html`<section class="fixtures" aria-label=${tr('Mobilier de la pièce')}>${this.heading(tr('Meubles'),room.name)}
      <p>${tr('Le mobilier habille le plan 3D ; il n’est relié à aucun appareil.')}${items.length?` ${tr('Glissez un meuble sur le plan pour le déplacer, et le point de son anneau pour le tourner.')}`:''}</p>
      ${items.length?this.pieces(items.map(i=>[`furniture:${i.id}`,this.furnitureName(room,i),`${Math.round((i.width??FURNITURE_SIZES[i.kind].width)*100)} × ${Math.round((i.depth??FURNITURE_SIZES[i.kind].depth)*100)} cm`]),'furniture'):html`<div class="words"><button class="suggest" @click=${()=>this.startFurnishing([room.id])}>${tr('Proposer des meubles')}</button></div>`}
      <h3>${tr('Ajouter un meuble')}</h3><div class="words kinds" role="group" aria-label=${tr('Ajouter un meuble')}>${FURNITURE_KINDS.map(k=>html`<button ?disabled=${full} @click=${()=>this.addFurniture(k)}>${tr(FURNITURE_NAMES[k])}</button>`)}</div></section>`;
    const number=(e:Event,min:number,max:number,set:(value:number)=>void)=>{const value=Number((e.target as HTMLInputElement).value);if(Number.isFinite(value)&&value>=min&&value<=max)set(value);};
        const name=this.furnitureName(room,item),placing=this.placing?.id===item.id,size=FURNITURE_SIZES[item.kind];
        return html`${this.heading(name,room.name)}<div class=${`fixture${placing?' placing':''}`} role="group" aria-label=${name}>
          <div class="fixture-head">${mpIcon('sofa',18)}<select aria-label=${tr('Type de {name}',{name})} @change=${(e:Event)=>{const kind=(e.target as HTMLSelectElement).value as FurnitureKind;this.editFurniture(item.id,m=>{m.kind=kind;delete m.width;delete m.depth;delete m.height;});}}>${FURNITURE_KINDS.map(k=>html`<option value=${k} .selected=${k===item.kind}>${tr(FURNITURE_NAMES[k])}</option>`)}</select>
          <input aria-label=${tr('Nom de {name}',{name})} maxlength="80" placeholder=${name} .value=${item.name??''} @change=${(e:Event)=>{const value=(e.target as HTMLInputElement).value.trim();this.editFurniture(item.id,m=>{if(value)m.name=value;else delete m.name;});}}>
          <button aria-pressed=${placing} @click=${()=>placing?this.stopPlacing():this.startPlacing('furniture',item.id,name)}>${mpIcon('pin',15)}${placing?tr('Touchez le plan…'):tr('Placer sur le plan')}</button>
          <button class="danger" aria-label=${tr('Supprimer {name}',{name})} title=${tr('Supprimer')} @click=${()=>{if(placing)this.stopPlacing();this.removeMovable(room,'furniture',item.id);}}>${tr('Supprimer')}</button></div>
          <div class="row"><label>${tr('Orientation (°)')}<input type="number" min="0" max="360" step="15" .value=${String(item.rotation??0)} @change=${(e:Event)=>number(e,0,360,value=>this.editFurniture(item.id,m=>{m.rotation=value;}))}></label>
          ${([['width','Largeur (m)',.1,12],['depth','Profondeur (m)',.1,12],['height','Hauteur (m)',.05,6]] as const).map(([key,text,min,max])=>html`<label>${tr(text)}<input type="number" min=${min} max=${max} step="0.05" .value=${String(item[key]??size[key])} @change=${(e:Event)=>number(e,min,max,value=>this.editFurniture(item.id,m=>{m[key]=round(value);}))}></label>`)}</div>
          <details><summary>${tr('Position (X / Y en mètres)')}</summary><div class="row">${([0,1] as const).map(axis=>html`<label>${axis?'Y':'X'}<input type="number" step="0.05" min="-200" max="200" aria-label=${tr('{axis} de {name}',{axis:axis?'Y':'X',name})} .value=${String(item.at[axis])} @change=${(e:Event)=>number(e,-200,200,value=>this.editFurniture(item.id,m=>{const at=[...m.at] as Point;at[axis]=round(value);m.at=at;}))}></label>`)}</div></details>
        </div>`;
  }
  private laundryEditor(room:SpatialRoom,item:SpatialLaundry){
    const items=room.laundry??[],states=this.hass?.states??{},units=discoverLaundryUnits(states),own=new Set(this.shownRoom(room)?.entityIds??[]);
    const ids=Object.keys(states).filter(id=>/^(sensor|binary_sensor|switch|select|number|button)\./.test(id)).sort((a,b)=>Number(own.has(b))-Number(own.has(a))||a.localeCompare(b));
    const label=(item:SpatialLaundry)=>this.laundryName(room,item);
        const name=label(item),placing=this.placing?.id===item.id,position=laundryPlacement(room,item);
        const supports=items.filter(parent=>{const seen=new Set([item.id]);let p:SpatialLaundry|undefined=parent;while(p){if(seen.has(p.id))return false;seen.add(p.id);p=items.find(i=>i.id===p!.stackedOn);}return true;});
        return html`<div class=${`fixture${placing?' placing':''}`} role="group" aria-label=${name}>
          <div class="fixture-head">${mpIcon('washer',18)}<select aria-label=${tr('Type de {name}',{name})} @change=${(e:Event)=>this.editLaundry(item.id,m=>{m.kind=(e.target as HTMLSelectElement).value as LaundryKind;})}>${(['washer','dryer'] as const).map(k=>html`<option value=${k} .selected=${k===item.kind}>${tr(k==='dryer'?'Sèche-linge':'Lave-linge')}</option>`)}</select>
          <input aria-label=${tr('Nom de {name}',{name})} maxlength="80" placeholder=${name} .value=${item.name??''} @change=${(e:Event)=>this.editLaundry(item.id,m=>{const value=(e.target as HTMLInputElement).value.trim();if(value)m.name=value;else delete m.name;})}>
          <button ?disabled=${!!item.stackedOn} aria-pressed=${placing} @click=${()=>placing?this.stopPlacing():this.startPlacing('laundry',item.id,name)}>${mpIcon('pin',15)}${placing?tr('Touchez le plan…'):tr('Placer sur le plan')}</button>
          <button class="danger" aria-label=${tr('Supprimer {name}',{name})} @click=${()=>{if(placing)this.stopPlacing();this.removeMovable(room,'laundry',item.id);}}>${tr('Supprimer')}</button></div>
          <div class="row"><label>${tr('Appareil Home Assistant')}<select .value=${item.entityId??''} @change=${(e:Event)=>this.editLaundry(item.id,m=>{const value=(e.target as HTMLSelectElement).value;if(value)m.entityId=value;else delete m.entityId;})}><option value="">${tr('Aucun')}</option>${[...new Set([...(item.entityId?[item.entityId]:[]),...units.flatMap(u=>u.entityIds),...ids])].map(id=>html`<option value=${id} .selected=${id===item.entityId}>${String(states[id]?.attributes.friendly_name??id)} · ${id}</option>`)}</select></label>
          <label>${tr('Superposer sur')}<select .value=${item.stackedOn??''} @change=${(e:Event)=>{this.stopPlacing();this.editLaundry(item.id,m=>{const value=(e.target as HTMLSelectElement).value;if(value)m.stackedOn=value;else {m.at=[...position.at];m.rotation=position.rotation;m.elevation=0;delete m.stackedOn;}});}}><option value="">${tr('Au sol')}</option>${supports.map(parent=>html`<option value=${parent.id} .selected=${parent.id===item.stackedOn}>${label(parent)}</option>`)}</select></label></div>
          ${item.stackedOn?html`<p class="muted">${tr('Suit la position et l’orientation de l’appareil du dessous.')}</p>`:html`<div class="row"><label>${tr('Orientation (°)')}<input type="number" min="0" max="360" step="15" .value=${String(item.rotation??0)} @change=${(e:Event)=>{const value=Number((e.target as HTMLInputElement).value);if(Number.isFinite(value)&&value>=0&&value<=360)this.editLaundry(item.id,m=>{m.rotation=value;});}}></label><label>${tr('Hauteur au-dessus du sol (m)')}<input type="number" min="0" max="3" step="0.05" .value=${String(item.elevation??0)} @change=${(e:Event)=>{const value=Number((e.target as HTMLInputElement).value);if(Number.isFinite(value)&&value>=0&&value<=3)this.editLaundry(item.id,m=>{m.elevation=value;});}}></label></div>`}
          <div class="row">${(['width','height','depth'] as const).map((dimension,i)=>html`<label>${tr((['Largeur (m)','Hauteur (m)','Profondeur (m)'] as const)[i]!)}<input type="number" min="0.3" max="1.5" step="0.01" .value=${String(item[dimension]??({width:.6,height:.85,depth:.65}[dimension]))} @change=${(e:Event)=>{const value=Number((e.target as HTMLInputElement).value);if(Number.isFinite(value)&&value>=.3&&value<=1.5)this.editLaundry(item.id,m=>{m[dimension]=round(value);});}}></label>`)}</div>
          ${item.stackedOn?nothing:html`<details><summary>${tr('Position (X / Y en mètres)')}</summary><div class="row">${([0,1] as const).map(axis=>html`<label>${axis?'Y':'X'}<input type="number" min="-200" max="200" step="0.05" .value=${String(item.at[axis])} @change=${(e:Event)=>{const at=[...item.at] as Point;at[axis]=round(Number((e.target as HTMLInputElement).value));if(insideRoom(room,at))this.editLaundry(item.id,m=>{m.at=at;});}}></label>`)}</div></details>`}
        </div>`;
  }
  /** Without a search: equipment that has no room yet, and the hidden equipment of this one. */
  private addEquipment(room:SpatialRoom){
    const areaId=room.areaId!,query=plain(this.entitySearch.trim()),known=new Map(this.areas.map(a=>[a.area_id,a.name]));
    const homeless=(d:LogicalDevice)=>!d.areaId||!known.has(d.areaId);
    const candidates=this.devices.filter(d=>d.planKind&&!d.disabled&&(d.hidden||d.areaId!==areaId)&&(query?plain(`${d.name} ${d.entityId}`).includes(query):homeless(d)||d.areaId===areaId))
      .sort((a,b)=>Number(homeless(b))-Number(homeless(a))||a.name.localeCompare(b.name,undefined,{numeric:true}));
    const where=(d:LogicalDevice)=>d.hidden?tr('masqué'):homeless(d)?tr('sans pièce'):tr('dans {area}',{area:known.get(d.areaId!)??''});
    return html`<label>${tr('Ajouter un équipement')}<input type="search" placeholder=${tr('Nom ou identifiant')} .value=${this.entitySearch} @input=${(e:Event)=>{this.entitySearch=(e.target as HTMLInputElement).value;}}></label>
      ${candidates.length?html`${query?nothing:html`<p class="muted">${tr('Sans pièce ou masqués : {n}',{n:candidates.length})}</p>`}<ul class="equipment" aria-label=${tr('Équipements à ajouter')}>${repeat(candidates.slice(0,8),d=>d.entityId,d=>html`<li>${mpIcon(KIND_ICONS[d.planKind!],18)}<span>${d.name}<small>${d.entityId} · ${where(d)}</small></span><button aria-label=${tr('Ajouter {name}',{name:d.name})} @click=${()=>this.assign(d,{areaId,hidden:false})}>${tr('Ajouter')}</button></li>`)}</ul>${candidates.length>8?html`<p class="muted">${tr('Et {n} autres : précisez la recherche.',{n:candidates.length-8})}</p>`:nothing}`:query?html`<p class="muted">${tr('Aucun équipement correspondant.')}</p>`:nothing}`;
  }
  /** Plan-wide state of the links, with the one-click association. */
  private renderLinks(suggestions:Map<string,string>){
    const rooms=this.draft!.floors.flatMap(f=>f.rooms),linked=rooms.filter(r=>r.areaId).length,manual=rooms.filter(r=>r.areaId&&r.entityIds&&this.withinArea(r)).length;
    const proposal=[suggestions.size?tr('{n} pièce à relier par son nom|{n} pièces à relier par leur nom',{n:suggestions.size}):'',manual?tr('{n} liste à passer en automatique|{n} listes à passer en automatique',{n:manual}):''].filter(Boolean).join(', ');
    return html`<div class="box links"><div class="equipment-head"><strong>${tr('Pièces Home Assistant · {linked} / {total} reliées',{linked,total:rooms.length})}</strong>${proposal?html`<button class="primary" @click=${()=>this.linkAll(suggestions)}>${tr('Associer automatiquement')}</button>`:nothing}</div>
      <p class="muted">${tr('Une pièce reliée affiche d’elle-même les lumières, volets, thermostats, capteurs, téléviseurs et enceintes de sa pièce Home Assistant, sur le plan comme sur le dashboard.')}${proposal?` ${tr('Proposition : {proposal}.',{proposal})}`:linked<rooms.length?` ${tr('Reliez les pièces restantes avec le menu « Pièce Home Assistant ».')}`:''}</p></div>`;
  }
  /** One page of the panel at a time: the whole house, a level, a room, then what was touched in it. */
  private open(tab:RoomTab,movable='',wall?:number){this.roomTab=tab;this.movable=movable;this.wall=wall;this.turnPage();}
  private turnPage(){
    void this.updateComplete.then(()=>{
      const panel=this.renderRoot.querySelector('.panel');if(panel)panel.scrollTop=0;
      if(this.renderRoot instanceof ShadowRoot&&!this.renderRoot.activeElement?.closest('.house'))this.renderRoot.querySelector<HTMLElement>('.panel h2')?.focus({preventScroll:true});
    });
  }
  /** One step back: from a piece to its list or its room, from the room to its level, from the level to the house. */
  private back=()=>{
    if(this.placing)this.stopPlacing();
    if(this.room){if(this.movable||this.roomTab)this.open('');else{this.selected='';this.turnPage();}}
    else if(!this.whole&&this.levels.length>1){this.whole=true;this.turnPage();}
  };
  private escaped=(e:KeyboardEvent)=>{
    if(e.key!=='Escape'||e.defaultPrevented||this.placing||this.furnishing||e.composedPath().some(el=>el instanceof HTMLDialogElement||el instanceof HTMLSelectElement))return;
    if(this.measuring){this.measuring=false;return;}
    this.back();
  };
  private showFloor(index:number){this.floorIndex=index;this.whole=false;this.selected='';this.entitySearch='';this.open('');}
  private showRoom(id:string){this.selected=id;this.whole=false;this.entitySearch='';this.open('');}
  private wallChosen=(e:CustomEvent<{roomId:string;side:number}>)=>{if(e.detail.roomId===this.room?.id)this.open('wall','',e.detail.side);};
  /** A corner let go: the room takes its new shape, and the neighbours the wall they share. */
  private cornerDropped=(e:CustomEvent<{roomId:string;index:number;to:Point;exact?:boolean}>)=>{if(e.detail.roomId===this.room?.id)this.pullCorner(e.detail.index,e.detail.to,e.detail.exact?0:undefined);};
  private pullCorner(index:number,to:Point,magnet?:number){
    const room=this.room,floor=this.floor,outlines=room&&floor&&moveCorner(floor.rooms,room.id,index,to,magnet);
    if(!room||!floor||!outlines){this.message=tr('Cette pièce ne peut pas prendre cette forme.');return;}
    const before=new Map(floor.rooms.filter(r=>outlines.has(r.id)).map(r=>[r.id,structuredClone(r.polygon)])),draft=this.draft;
    this.reshape(outlines);
    if(this.draft!==draft)this.remember(room,()=>undefined,before);
  }
  /** Rooms of the level take these outlines; what hangs on their walls follows. */
  private reshape(outlines:Map<string,Point[]>){
    let lost=0;const before=this.draft;
    this.mutate(p=>{for(const room of p.floors[this.floorIndex]!.rooms){
      const polygon=outlines.get(room.id);if(!polygon)continue;
      const previous=structuredClone(room);room.polygon=structuredClone(polygon);
      if(!room.openings?.length)continue;
      const kept=reattachOpenings(previous,room);lost+=room.openings.length-kept.length;
      if(kept.length)room.openings=kept;else delete room.openings;
    }});
    if(lost&&this.draft!==before)this.message=tr('Modifications prêtes. Une porte ou une fenêtre, trop loin des murs modifiés, a été retirée : replacez-la si besoin, puis cliquez sur Enregistrer dans le Studio.|Modifications prêtes. {n} portes ou fenêtres, trop loin des murs modifiés, ont été retirées : replacez-les si besoin, puis cliquez sur Enregistrer dans le Studio.',{n:lost});
  }
  private heading(name:string,back?:string){
    return html`<div class="title">${back?html`<button class="back" @click=${this.back}>${mpIcon('arrow',16)}${back}</button>`:nothing}<h2 tabindex="-1">${name}</h2></div>`;
  }
  private line(label:unknown,value:unknown,act:()=>void,watch=false){return html`<button class="line" @click=${act}><span>${label}</span><em class=${watch?'watch':''}>${value}</em></button>`;}
  /** Settings of the whole plan: under the houses, and under the level of a house that has only one. */
  private wholePlan(plan:SpatialPlan,suggestions:Map<string,string>){
    return html`${this.renderLinks(suggestions)}${this.furnishOffer()}
      <label class="switch"><span>${tr('Afficher le plan sur l’accueil')}</span><input type="checkbox" .checked=${plan.enabled} @change=${(e:Event)=>this.mutate(p=>{p.enabled=(e.target as HTMLInputElement).checked;})}></label>
      <details class="advanced" ?open=${(plan.buildings?.length??0)>1}><summary>${tr('Maisons et plan de masse')}</summary>${this.housesEditor(plan)}${this.siteEditor(plan)}</details>`;
  }
  private planActions(){
    return html`<div class="words">${!this.draft?html`<button @click=${this.addRoom}>${tr('Ajouter une pièce')}</button><button @click=${()=>this.commit(trPlan(examplePlan(),true))}>${tr('Charger un exemple')}</button>`:nothing}${this.plan&&this.fallback?html`<button @click=${()=>{this.commit(structuredClone(this.fallback!));this.showFloor(0);this.whole=true;}}>${tr('Repartir du plan par défaut')}</button>`:nothing}${this.plan?html`<button class="danger" @click=${()=>{this.asking='plan';}}>${tr('Supprimer le plan')}</button>`:nothing}</div>`;
  }
  private importer(){
    return html`<details class="gemini" ?open=${!this.draft||!!this.file||this.busy}><summary>${tr('À partir d’un plan')}</summary><p>${tr('Photo ou PDF : le plan est lu, vous corrigez, puis vous validez.')}</p>
      <label>${tr('Plan à importer')}<input type="file" accept="application/pdf,image/*" @change=${(e:Event)=>{this.file=(e.target as HTMLInputElement).files?.[0];this.confirmed=false;}}></label>
      <div class="row"><label>${tr('Page du PDF')}<input type="number" min="1" max="100" .value=${String(this.page)} @change=${(e:Event)=>{this.page=Math.max(1,Math.min(100,Number((e.target as HTMLInputElement).value)||1));}}></label>${this.renderModelChoice()}</div>
      ${this.info?.backend==='addon'?html`<p class="muted">${tr('Mode add-on : le modèle est celui de l’option « model » de l’add-on.')}</p>`:nothing}
      <label class="check"><input type="checkbox" .checked=${this.confirmed} @change=${(e:Event)=>{this.confirmed=(e.target as HTMLInputElement).checked;}}>${tr('Envoyer ce plan à Google pour l’analyser')}</label>
      <button class="primary" ?disabled=${!this.file||!this.confirmed||!this.hass?.fetchWithAuth} @click=${()=>this.analyze()}>${tr('Générer le brouillon 3D')}</button>
      <details class="fine"><summary>${tr('Clé Gemini, formats et confidentialité')}</summary><div class="words"><a href="https://my.home-assistant.io/redirect/integration/?domain=mp_glass" target="_blank" rel="noopener noreferrer">${tr('Configurer Gemini')}</a><a href="https://aistudio.google.com/api-keys" target="_blank" rel="noopener noreferrer">${tr('Obtenir une clé API')}</a></div><p class="muted">${tr('PDF (8 Mo maximum), ou image PNG, JPEG, WebP ; les grandes images sont réduites avant l’envoi.')}</p><p class="muted">${tr('En mode direct, une clé API dans MP Nexus suffit. Seule la page choisie est envoyée à Google, en image, sans les métadonnées du fichier : un PDF est dessiné dans votre navigateur. Utilisez un projet Google sans facturation pour rester sur le palier gratuit, soumis aux quotas ; chaque modèle a son propre quota : si l’un est épuisé, choisissez l’autre. Les données du palier gratuit peuvent servir à améliorer les produits Google. Aucun basculement automatique vers un autre modèle.')}</p></details></details>`;
  }
  private addLevel=()=>{
    const levels=this.levels,floor=this.floor;if(!floor)return;
    this.mutate(p=>{const top=levels.reduce((best,f)=>f.elevation>best.elevation?f:best,floor);p.floors.push(this.newFloor(this.house,tr('Niveau {n}',{n:levels.length}),top.elevation+top.height));});
    this.showFloor(this.draft!.floors.length-1);
  };
  /** Every level of the house at once. */
  private housePage(plan:SpatialPlan,suggestions:Map<string,string>){
    const levels=this.levels,full=levels.length>=MAX_FLOORS||plan.floors.length>=MAX_SITE_FLOORS,name=plan.buildings?.find(b=>b.id===this.house)?.name;
    return html`${this.heading(name??tr('Toute la maison'))}<p>${tr('Touchez un niveau pour l’ouvrir, puis une pièce, un mur ou un meuble pour le régler.')}</p>
      <div class="lines" role="group" aria-label=${tr('Niveaux')}>${levels.map(f=>this.line(f.name,tr('{n} pièce|{n} pièces',{n:f.rooms.length}),()=>this.showFloor(plan.floors.indexOf(f))))}</div>
      <div class="words"><button ?disabled=${full} @click=${this.addLevel}>${tr('Ajouter un niveau')}</button></div>
      ${this.wholePlan(plan,suggestions)}${this.importer()}${this.planActions()}`;
  }
  private scaleLevel=()=>{
    const factor=Number(this.renderRoot.querySelector<HTMLInputElement>('#scale')!.value);if(!(factor>0)||!Number.isFinite(factor))return;
    const scaled=<T extends {at:Point}>(items:T[])=>items.map(m=>({...m,at:[round(m.at[0]*factor),round(m.at[1]*factor)] as Point}));
    this.mutate(p=>{
      const f=p.floors[this.floorIndex]!;
      for(const r of f.rooms){r.polygon=r.polygon.map(([x,z])=>[x*factor,z*factor]);if(r.laundry)r.laundry=scaled(r.laundry);if(r.furniture)r.furniture=scaled(r.furniture);if(r.media)r.media=scaled(r.media);}
      if(f.backdrop)f.backdrop={...f.backdrop,scale:f.backdrop.scale.map(k=>k*factor)};
      if(f.shift)f.shift=[round(f.shift[0]*factor),round(f.shift[1]*factor)];
    });
  };
  private wallHeight(floor:SpatialFloor){
    const metres=new Intl.NumberFormat(locale(),{minimumFractionDigits:2,maximumFractionDigits:2}).format(floor.height);
    return html`<label class="range"><span class="range-head"><span>${tr('Hauteur des murs')}</span><strong>${tr('{n} m',{n:metres})}</strong></span><input type="range" min="1" max="8" step="0.05" aria-label=${tr('Hauteur des murs (m)')} style=${`--v:${(floor.height-1)/7}`} .value=${String(floor.height)} @input=${(e:Event)=>{const input=e.target as HTMLInputElement;input.style.setProperty('--v',String((Number(input.value)-1)/7));}} @change=${(e:Event)=>this.mutate(p=>{p.floors[this.floorIndex]!.height=round(Number((e.target as HTMLInputElement).value));})}></label>`;
  }
  private levelPage(plan:SpatialPlan,floor:SpatialFloor,suggestions:Map<string,string>){
    const levels=this.levels,houses=plan.buildings??[],alone=levels.length<2,area=new Intl.NumberFormat(locale(),{maximumFractionDigits:0}).format(floor.rooms.reduce((sum,r)=>sum+roomArea(r),0));
    return html`${this.heading(floor.name,alone?undefined:tr('Toute la maison'))}<p>${tr('Touchez une pièce, un mur ou un meuble pour le régler.')}</p>
      <div class="lines" role="group" aria-label=${tr('Pièces du niveau')}>${floor.rooms.map(r=>this.line(r.name,r.areaId?this.areas.find(a=>a.area_id===r.areaId)?.name??tr('reliée'):tr('à relier'),()=>this.showRoom(r.id),!r.areaId))}</div>
      <div class="words"><button @click=${this.addRoom}>${tr('Ajouter une pièce')}</button><button class="edit-plan" @click=${()=>this.openLevel()}>${tr('Modifier le plan')}</button></div>
      ${alone?this.wholePlan(plan,suggestions):nothing}
      <h3>${tr('Le niveau')}</h3>
      <label>${tr('Nom du niveau')}<input maxlength="80" .value=${floor.name} @change=${(e:Event)=>this.mutate(p=>{p.floors[this.floorIndex]!.name=(e.target as HTMLInputElement).value;})}></label>
      ${houses.length>1?html`<label>${tr('Maison du niveau')}<select @change=${(e:Event)=>this.moveFloor((e.target as HTMLSelectElement).value)}>${houses.map(b=>html`<option value=${b.id} .selected=${b.id===this.house}>${b.name}</option>`)}</select></label>`:nothing}
      ${this.wallHeight(floor)}
      <div class="line still"><span>${tr('Surface')}</span><b>${tr('{n} m²',{n:area})}</b></div>
      ${alone?nothing:html`<details class="scale-tools seat" ?open=${this.seating} @toggle=${(e:Event)=>{this.seating=(e.target as HTMLDetailsElement).open;}}><summary>${tr('Placer le niveau dans la maison')}</summary><p class="muted">${tr('Les étages sont posés les uns sur les autres. Si « {name} » n’est pas au bon endroit au-dessus ou en dessous des autres, décalez-le ici.',{name:floor.name})}</p>${this.seatField(floor,0)}${this.seatField(floor,1)}<div class="words"><button ?disabled=${!floor.shift} @click=${()=>this.mutate(p=>{delete p.floors[this.floorIndex]!.shift;})}>${tr('Remettre à sa place d’origine')}</button></div></details>`}
      <details class="scale-tools"><summary>${tr('Changer l’échelle du niveau')}</summary><div class="row"><label>${tr('Multiplier l’échelle du niveau')}<input id="scale" type="number" min="0.01" max="100" step="0.01" value="1"></label><button @click=${this.scaleLevel}>${tr('Appliquer l’échelle')}</button></div></details>
      <div class="words">${alone?html`<button ?disabled=${plan.floors.length>=MAX_SITE_FLOORS} @click=${this.addLevel}>${tr('Ajouter un niveau')}</button>`:nothing}<button class="danger" ?disabled=${plan.floors.length<=1} @click=${()=>{this.asking='floor';}}>${tr('Supprimer ce niveau')}</button></div>
      ${this.importer()}${alone?this.planActions():nothing}`;
  }
  /** What the room holds, a line for each kind of thing. */
  private contents(room:SpatialRoom){
    const states=this.hass?.states??{},ids=this.shownRoom(room)?.entityIds??[],count=(test:(id:string)=>boolean)=>ids.filter(test).length;
    const kinds:[string,number][]=[[tr('Lampes'),count(id=>id.startsWith('light.'))],[tr('Volets et rideaux'),count(id=>id.startsWith('cover.'))],[tr('Chauffage et climatisation'),count(id=>id.startsWith('climate.'))],[tr('Télévision et musique'),count(id=>id.startsWith('media_player.'))],[tr('Capteurs'),count(id=>/^(binary_)?sensor\./.test(id)&&!!states[id])]];
    const names=(list:string[])=>{const all=[...new Set(list)];return all.length?html`<small>${all.slice(0,4).join(', ')}${all.length>4?'…':''}</small>`:nothing;};
    const placed=[...(room.media??[]).map(m=>this.mediaName(room,m)),...(room.laundry??[]).map(m=>this.laundryName(room,m))],furniture=room.furniture??[],openings=room.openings??[];
    return html`<h3>${tr('Dans la pièce')}</h3><div class="lines" role="group" aria-label=${tr('Éléments de la pièce')}>
      ${kinds.some(([,n])=>n)?kinds.filter(([,n])=>n).map(([label,n])=>this.line(label,n,()=>this.open('equip'))):this.line(tr('Équipements'),tr('aucun'),()=>this.open('equip'))}
      ${this.line(html`${tr('Portes et fenêtres')}${names(openings.map(o=>this.openingName(room,o)))}`,openings.length||tr('aucune'),()=>this.open('openings'))}
      ${this.line(html`${tr('Appareils placés')}${names(placed)}`,placed.length||tr('aucun'),()=>this.open('media'))}
      ${this.line(html`${tr('Meubles')}${names(furniture.map(i=>i.name??tr(FURNITURE_NAMES[i.kind])))}`,furniture.length||tr('aucun'),()=>this.open('furniture'))}</div>`;
  }
  private roomPage(floor:SpatialFloor,room:SpatialRoom,suggested?:HAArea){
    const {width,depth}=roomSize(room),n=(value:number)=>new Intl.NumberFormat(locale(),{maximumFractionDigits:1}).format(value),openings=room.openings??[],media=room.media??[],laundry=room.laundry??[];
    return html`${this.heading(room.name,floor.name)}<p>${tr('Touchez un mur, une porte ou un meuble pour le régler. Glissez un coin pour agrandir la pièce.')}</p>
      <label>${tr('Nom de la pièce')}<input maxlength="80" .value=${room.name} @change=${(e:Event)=>this.editRoom(r=>{r.name=(e.target as HTMLInputElement).value;})}></label>
      <label>${tr('Pièce Home Assistant')}<select .value=${room.areaId??''} @change=${(e:Event)=>this.linkRoom((e.target as HTMLSelectElement).value)}><option value="" .selected=${!room.areaId}>${tr('Non associée')}</option>${this.areas.map(a=>html`<option value=${a.area_id} .selected=${a.area_id===room.areaId}>${a.name}</option>`)}</select></label>
      ${suggested?html`<div class="words"><button @click=${()=>this.linkRoom(suggested.area_id)}>${tr('Relier à « {name} »',{name:suggested.name})}</button></div>`:nothing}
      <div class="line still"><span>${tr('Surface')}</span><b>${n(width)} × ${n(depth)} m · ${tr('{n} m²',{n:n(roomArea(room))})}</b></div>
      ${this.wallHeight(floor)}
      ${this.contents(room)}
      <h3>${tr('Ajouter')}</h3><div class="words" role="group" aria-label=${tr('Ajouter à la pièce')}><button @click=${()=>this.open('furniture')}>${tr('Meuble')}</button>${(['door','window','french_window'] as const).map(kind=>html`<button ?disabled=${openings.length>=24} @click=${()=>this.addOpening(kind)}>${tr(OPENING_NAMES[kind])}</button>`)}${(['tv','speaker'] as const).map(kind=>html`<button ?disabled=${media.length>=12} @click=${()=>this.addMedia(kind)}>${tr(MEDIA_NAMES[kind])}</button>`)}${(['washer','dryer'] as const).map(kind=>html`<button ?disabled=${laundry.length>=12} @click=${()=>this.addLaundry(kind)}>${tr(kind==='dryer'?'Sèche-linge':'Lave-linge')}</button>`)}</div>
      <h3>${tr('La pièce')}</h3><div class="lines">${this.line(tr('Forme, coins et courbes'),tr('{n} coin|{n} coins',{n:room.polygon.length}),()=>this.open('shape'))}</div>
      <div class="words"><button class="edit-plan" @click=${()=>this.openLevel(room.id)}>${tr('Modifier sa forme sur le plan')}</button>${furnishable(room)?html`<button @click=${()=>this.startFurnishing([room.id])}>${tr('Proposer des meubles')}</button>`:nothing}<button class="danger" ?disabled=${floor.rooms.length<=1} @click=${()=>{this.mutate(p=>{p.floors[this.floorIndex]!.rooms=p.floors[this.floorIndex]!.rooms.filter(r=>r.id!==room.id);});this.selected='';this.open('');}}>${tr('Supprimer cette pièce')}</button></div>`;
  }
  /** A wall touched on the plan: its length, its curve, and what opens in it. */
  private wallPage(room:SpatialRoom,side:number){
    const length=sideLength(room,side),bend=room.arcs?.[side]??0,openings=(room.openings??[]).filter(o=>o.side===side),a=room.polygon[side]!,b=room.polygon[(side+1)%room.polygon.length]!;
    const stretch=(value:number)=>{const now=Math.hypot(b[0]-a[0],b[1]-a[1]);if(!(value>=.3&&value<=100)||!now)return;const k=value/now;this.pullCorner((side+1)%room.polygon.length,[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k],0);};
    return html`${this.heading(this.sideLabel(room,side),room.name)}
      ${bent(bend)?nothing:html`<label>${tr('Longueur du mur (m)')}<input type="number" min="0.3" max="100" step="0.05" .value=${String(round(length))} @change=${(e:Event)=>stretch(Number((e.target as HTMLInputElement).value))}></label>`}
      <label class="range"><span class="range-head"><span>${tr('Courbure')}</span><strong>${bent(bend)?`${Math.round(bend*100)} %`:tr('mur droit')}</strong></span><input type="range" min="-1" max="1" step="0.05" aria-label=${tr('Courbure du côté {n}',{n:side+1})} style=${`--v:${(bend+1)/2}`} .value=${String(bend)} @change=${(e:Event)=>this.editBend(side,Number((e.target as HTMLInputElement).value))}></label>
      <h3>${tr('Sur ce mur')}</h3>${openings.length?html`<div class="lines">${openings.map(o=>this.line(this.openingName(room,o),`${Math.round(o.width*100)} cm`,()=>this.open('openings',`openings:${o.id}`)))}</div>`:html`<p class="muted">${tr('Aucune porte, aucune fenêtre.')}</p>`}
      <h3>${tr('Ajouter')}</h3><div class="words">${(['door','window','french_window'] as const).map(kind=>html`<button ?disabled=${(room.openings?.length??0)>=24} @click=${()=>this.addOpening(kind,side)}>${tr(OPENING_NAMES[kind])}</button>`)}</div>`;
  }
  private shapePage(room:SpatialRoom){
    return html`${this.heading(tr('Forme de la pièce'),room.name)}<p>${tr('Glissez un coin sur le plan, touchez un mur pour sa longueur et sa courbe, ou corrigez les valeurs ici.')}</p>
      <div class="words"><button class="edit-plan" @click=${()=>this.openLevel(room.id)}>${tr('Modifier sa forme sur le plan')}</button></div>
      <label class="switch"><span>${tr('Pièce de sauna')}<small>${tr('Hors de l’échelle des températures du plan, avec son propre badge.')}</small></span><input type="checkbox" aria-label=${tr('Pièce de sauna')} .checked=${isSaunaRoom(room,this.hass?.states??{})} @change=${(e:Event)=>this.editRoom(r=>{r.sauna=(e.target as HTMLInputElement).checked;})}></label>
      <details open><summary>${tr('Corriger les sommets (X / Y en mètres) et les courbes')}</summary><p class="muted">${tr('Courbure du côté qui part du sommet : 0 pour un mur droit, 1 pour un demi-cercle, négatif pour courber de l’autre côté.')}</p>${room.polygon.map((p,i)=>html`<div class="points"><input aria-label=${tr('Sommet {n} X',{n:i+1})} type="number" step="0.01" .value=${String(p[0])} @change=${(e:Event)=>this.editRoom(r=>{r.polygon[i]![0]=Number((e.target as HTMLInputElement).value);})}><input aria-label=${tr('Sommet {n} Y',{n:i+1})} type="number" step="0.01" .value=${String(p[1])} @change=${(e:Event)=>this.editRoom(r=>{r.polygon[i]![1]=Number((e.target as HTMLInputElement).value);})}><input aria-label=${tr('Courbure du côté {n}',{n:i+1})} type="number" min="-1" max="1" step="0.05" .value=${String(room.arcs?.[i]??0)} @change=${(e:Event)=>this.editBend(i,Number((e.target as HTMLInputElement).value))}><button aria-label=${tr('Supprimer sommet {n}',{n:i+1})} ?disabled=${room.polygon.length<=3} @click=${()=>this.dropVertex(i)}>×</button></div>`)}<div class="words"><button ?disabled=${room.polygon.length>=40} @click=${()=>this.addVertex()}>${tr('Ajouter un sommet')}</button></div></details>`;
  }
  /** The panel for what is chosen. */
  private panelPage(plan:SpatialPlan,floor:SpatialFloor){
    const suggestions=matchAreas(plan,this.areas,this.floors),room=this.room;
    if(this.furnishing)return this.furnishCard();
    if(!room)return this.whole&&this.levels.length>1?this.housePage(plan,suggestions):this.levelPage(plan,floor,suggestions);
    if(this.roomTab==='equip')return html`${this.heading(tr('Équipements'),room.name)}${followsArea(room)?this.automatic(room):this.entityPicker(room)}`;
    if(this.roomTab==='openings')return this.openingsEditor(room);
    if(this.roomTab==='media')return this.devicesPage(room);
    if(this.roomTab==='furniture')return this.furnitureEditor(room);
    if(this.roomTab==='shape')return this.shapePage(room);
    if(this.roomTab==='wall'&&room.polygon[this.wall??-1])return this.wallPage(room,this.wall!);
    return this.roomPage(floor,room,room.areaId?undefined:this.areas.find(a=>a.area_id===suggestions.get(room.id)));
  }
  /** The levels as words above the house, the lowest first. */
  private levelWords(floor:SpatialFloor){
    const levels=[...this.levels].sort((a,b)=>a.elevation-b.elevation);
    if(levels.length<2)return nothing;
    return html`<nav class="floors words" aria-label=${tr('Niveau à modifier')}><button aria-pressed=${this.whole} @click=${()=>{this.whole=true;this.selected='';this.open('');}}>${tr('Tous')}</button>${levels.map(f=>html`<button aria-pressed=${!this.whole&&f.id===floor.id} @click=${()=>this.showFloor(this.draft!.floors.indexOf(f))}>${f.name}</button>`)}</nav>`;
  }
  /** What can be done on the house itself. */
  private tools(admin:boolean){
    const whole=this.whole&&this.levels.length>1,viewer=()=>this.workspaceViewer;
    return html`<div class="tools words" role="toolbar" aria-label=${tr('Outils du plan')}>
      ${whole?nothing:html`<button aria-pressed=${!this.locked} title=${tr('Déplacer les meubles, les portes, les appareils et les coins au doigt')} @click=${()=>{this.locked=!this.locked;}}>${tr('Déplacer')}</button><button aria-pressed=${this.measuring} @click=${()=>{this.stopPlacing();this.measuring=!this.measuring;}}>${tr('Mesurer')}</button><button aria-pressed=${this.above} @click=${()=>viewer()?.seenFromAbove()}>${tr('Vue de dessus')}</button>`}
      <button aria-pressed=${this.walls3d} @click=${()=>viewer()?.showWalls(!this.walls3d)}>${tr('Murs')}</button><button @click=${()=>viewer()?.recentre()}>${tr('Recentrer')}</button>
      ${whole?nothing:html`<button ?disabled=${!admin||this.busy} @click=${this.addRoom}>${tr('Ajouter une pièce')}</button>`}</div>`;
  }
  render(){
    const floor=this.floor,plan=this.draft,admin=!!this.hass?.user?.is_admin;
    return html`<div class="workspace">
      ${plan&&floor?html`<section class="house" aria-label=${tr('Plan 3D')}>${keyed(this.house,html`<mp-spatial-viewer bare workshop hologram .stage=${this.stage} ?furnishing=${!!this.furnishing} .plan=${this.viewed} .scope=${this.house} .hass=${this.hass} .palette=${this.palette} .placing=${this.placing} .focusRoom=${this.furnishing?.rooms[this.furnishing.at]??this.room?.id??''} .arranging=${this.arrangingNow} ?locked=${this.locked} ?measuring=${this.measuring}
          @room-select=${this.roomSelected} @room-deselect=${this.roomLeft} @floor-select=${this.floorSelected} @furniture-select=${this.furnitureChosen} @furniture-drop=${this.furnitureDropped} @furniture-act=${this.furnitureAct} @wall-select=${this.wallChosen} @corner-drop=${this.cornerDropped} @measure-end=${()=>{this.measuring=false;}} @view-change=${(e:CustomEvent<{above:boolean;walls:boolean}>)=>{this.above=e.detail.above;this.walls3d=e.detail.walls;}} @plan-pick=${this.picked} @plan-pick-cancel=${this.stopPlacing}></mp-spatial-viewer>`)}
        ${this.furnishing?nothing:html`${this.levelWords(floor)}${this.tools(admin)}`}</section>`:nothing}
      <div class="panel"><slot name="notices"></slot>
        ${this.furnishing?nothing:html`${this.usingDefault&&!this.room?html`<div class="default" role="note"><strong>${tr('Plan par défaut')}</strong><p>${tr('Créé à partir de vos pièces Home Assistant. Corrigez-le, ou partez de votre vrai plan, puis cliquez sur Enregistrer.')}</p></div>`:nothing}
        ${this.message&&!this.dialogOpen?html`<p role="status" class=${`note ${this.message===tr('Modifications prêtes. Cliquez sur Enregistrer dans le Studio.')?'quiet':''}`}>${this.message}${this.detail?html`<small>${tr('Détail technique : {detail}',{detail:this.detail})}</small>`:nothing}</p>`:nothing}
        ${this.level&&!this.level.open?html`<div class="box pending-level"><strong>${tr('Plan de « {name} » · modifications non appliquées',{name:this.levelFloor?.name??''})}</strong><p>${tr('Appliquer remplace les pièces de ce niveau par celles modifiées sur le plan, avec leurs associations.')}</p><div class="words"><button class="edit-plan" ?disabled=${!admin} @click=${()=>{this.level={...this.level!,open:true};}}>${tr('Reprendre')}</button><button class="primary" ?disabled=${!admin} @click=${this.applyLevel}>${tr('Appliquer au niveau')}</button><button @click=${this.dropLevel}>${tr('Abandonner')}</button></div></div>`:nothing}
        ${this.candidate&&!this.dialogOpen?html`<div class="box"><strong>${tr('Brouillon IA · non enregistré')}</strong><mp-spatial-viewer preview .plan=${this.drafted}></mp-spatial-viewer><div class="words"><button ?disabled=${!admin} @click=${this.reopen}>${this.editable?tr('Modifier le brouillon'):tr('Revoir le brouillon')}</button><button class="primary" ?disabled=${!admin||this.applying} @click=${this.applyCandidate}>${tr('Utiliser pour ce niveau')}</button><button @click=${this.discard}>${tr('Ignorer')}</button></div><p>${this.editable?`${tr('Modifier le brouillon rouvre la fenêtre de résultat, sur le plan d’origine, pour corriger les pièces sans relancer d’analyse.')} `:''}${tr('Remplace la géométrie du niveau sélectionné. Les associations des pièces de même nom sont reprises, les autres pièces sont reliées par leur nom quand c’est sans ambiguïté ; vérifiez-les.')}</p></div>`:nothing}`}
        <fieldset ?disabled=${!admin||this.busy}>${plan&&floor?this.panelPage(plan,floor):html`${this.heading(tr('Plan 3D'))}<p>${tr('Votre maison en volume, reliée à vos équipements.')}</p>${this.importer()}${this.planActions()}`}</fieldset>
      </div></div>
    ${this.renderJob(floor?.name)}${this.askDialog()}${this.siteDialog()}${this.renderLevel()}`;
  }
}
defineElement('mp-spatial-editor',MPSpatialEditor);
