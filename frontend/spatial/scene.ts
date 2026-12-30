import * as T from 'three';
import { HouseWeather, type HouseAir } from './weather';
import { BIRTH, COMING, HouseBirth, smooth } from './birth';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { insideRoom } from '../../shared/spatial';
import { outerRuns, outerWalls } from '../../shared/outer-walls';
import type { FurnitureKind, MediaKind, OpeningKind, Point, SpatialFloor, WallSegment } from '../../shared/spatial';
import { glassFurniture } from './furniture';
import { FurnitureArranger, type Arranging, type MovablePiece } from './arrange';
import type { CoverStyle, RoomAmbient } from '../../shared/spatial-state';
import { lampSpots, MAX_LAMPS } from './lamps';
import { compass, sunBeam, type PlanSun } from './sunlight';

/**
 * A wall following `points` on the floor, `thickness` thick and `height` tall, built as one piece so that a curved wall
 * shows no facets: its two faces, its top, its foot and its two ends, each wound outwards as a box's are. Its own frame
 * stands on the floor: y goes from 0 to `height`.
 */
function wallGeometry(points:readonly Point[],thickness:number,height:number){
  const half=thickness/2;
  const sides=points.map((p,i)=>{
    const before=points[i-1]??p,after=points[i+1]??p;
    const dx=after[0]-before[0],dz=after[1]-before[1],length=Math.hypot(dx,dz)||1;
    return {p,offset:[-dz/length*half,dx/length*half]};
  });
  const position:number[]=[];
  const quad=(a:number[],b:number[],c:number[],d:number[])=>{position.push(...a,...b,...c,...a,...c,...d);};
  const at=(p:number[],y:number)=>[p[0]!,y,p[1]!];
  const face=(p:{p:Point;offset:number[]},sign:number)=>[p.p[0]+sign*p.offset[0]!,p.p[1]+sign*p.offset[1]!];
  for(let i=1;i<sides.length;i++){
    const [outer0,outer1]=[face(sides[i-1]!,1),face(sides[i]!,1)],[inner0,inner1]=[face(sides[i-1]!,-1),face(sides[i]!,-1)];
    quad(at(outer0,0),at(outer1,0),at(outer1,height),at(outer0,height));
    quad(at(inner1,0),at(inner0,0),at(inner0,height),at(inner1,height));
    quad(at(outer0,height),at(outer1,height),at(inner1,height),at(inner0,height));
    quad(at(inner0,0),at(inner1,0),at(outer1,0),at(outer0,0));
  }
  for(const [side,first] of [[sides[0]!,true],[sides.at(-1)!,false]] as const){
    const [outer,inner]=[face(side,1),face(side,-1)];
    if(first)quad(at(inner,0),at(outer,0),at(outer,height),at(inner,height));
    else quad(at(outer,0),at(inner,0),at(inner,height),at(outer,height));
  }
  return new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(position,3));
}

type Projection = Map<string,{x:number;y:number;visible:boolean}>;
/** The equipment information bubble follows the point selected on the model. */
export interface FixtureProjection { x:number; y:number; visible:boolean }
/** Where each floor of a stack stands on screen: the middle of the floor, and the left and right ends of its footprint. */
export type LevelProjection = Map<string,{x:number;y:number;left:number;right:number;visible:boolean}>;
/** A camera kept as the user left it, told relative to the house so a redrawn or edited plan keeps the same view. */
export interface CameraView { target:[number,number,number]; offset:[number,number,number]; fov:number }
/**
 * A door or a window as drawn: its middle on its wall, `tangent` along the wall and `inward` into its room, its width and,
 * from the floor, its sill and its height. `covers`: its shutters, blinds and curtains, and how each hangs.
 */
export interface SceneOpening { key:string; room:string; kind:OpeningKind; center:Point; tangent:Point; inward:Point; width:number; height:number; sill:number; thickness?:number; covers:{id:string;style:CoverStyle}[] }
/** A television or a speaker standing at `at`, a television turned towards `facing`. */
export interface SceneMedia { key:string; room:string; kind:MediaKind; at:Point; facing:Point }
/** A washing machine, positioned automatically in its room and shown when the laundry ambiance is selected. */
export interface SceneLaundry { key:string; room:string; at:Point; running:boolean; kind:'washer'|'dryer'; rotation:number; elevation:number; width:number; height:number; depth:number }
/** A piece of furniture, its sizes known; it answers to touch only while its room is being arranged. */
export interface SceneFurniture { id:string; room:string; kind:FurnitureKind; at:Point; rotation:number; elevation:number; width:number; depth:number; height:number }
/** A floor to draw at its elevation, with its walls, doors and windows, televisions, speakers and laundry appliances. Room ids must be unique across the floors drawn together. */
/** Somebody of the house, at home or not. */
export interface HousePerson { id:string; name:string; home:boolean }
export interface SceneLevel { floor:SpatialFloor; segments:WallSegment[]; openings?:SceneOpening[]; media?:SceneMedia[]; laundry?:SceneLaundry[]; furniture?:SceneFurniture[] }
/** A door or window open (its contact sensor says so), and how much of it each cover hides, 0 open to 1 closed, undefined unknown. */
export interface OpeningState { open:boolean; covers:Record<string,number|undefined> }
export interface MediaState { on:boolean; playing:boolean; /** The picture of what plays, one a canvas may read. */ art?:string }
export interface LaundryState { running:boolean }
interface RoomParts { floor:string; surface:T.Mesh<T.ShapeGeometry,T.MeshBasicMaterial>; glow:T.Mesh<T.ShapeGeometry,T.ShaderMaterial>; anchor:T.Vector3; radius:number; outline:SpatialFloor['rooms'][number]; ceiling:number; bulbs:T.Sprite[]; light?:RoomLight }
/** A device tracked near a receiver, and the room it stands in; `slot` of `count` devices sharing that room. */
export interface SceneBeacon { key:string; room:string; slot:number; count:number; color:string; opacity?:number }
interface BeaconParts { look:string; opacity:number; room:string; root:T.Group; tip:T.Vector3; from:T.Vector3; to:T.Vector3; began:number; height:number; wave:T.Mesh<T.RingGeometry,T.MeshBasicMaterial> }
interface WallParts { floor:string; rooms:string[]; mesh:T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>; lines:T.LineBasicMaterial; exterior:boolean }
/** Leaves turn about their hinge: `sign` is the way that swings them into the room. */
interface Leaf { pivot:T.Group; sign:number }
interface CoverParts { group:T.Group; style:CoverStyle; fill:T.MeshBasicMaterial; lines:T.LineBasicMaterial }
interface OpeningParts { room:string; opening:SceneOpening; frame:T.LineBasicMaterial; leaves:Leaf[]; covers:Map<string,CoverParts>; bottom:number; top:number; swing:number }
interface MediaParts { room:string; kind:MediaKind; screen:T.MeshBasicMaterial; frame:T.LineBasicMaterial; glow?:T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>; rings?:T.Group; /** What it plays, in the hologram: its picture and the colour it gives the room. */ art?:string; picture?:T.CanvasTexture; tint?:T.Color; playing?:boolean }
interface LaundryParts { room:string; root:T.Group; drum:T.Group; lamp:T.MeshBasicMaterial; running:boolean }
/** Colours of what the walls hold: frames, glass, door leaves, and each kind of cover. */
/** The furniture that tells a room from afar. */
const LARGE=new Set<FurnitureKind>(['bed','sofa','table','round_table','bath','worktop','stairs']);
const FRAME=0xe3f3ff,OPEN_FRAME=0x8ff0c8,GLASS=0xaee2ff,LEAF=0x8fb8d8,SHUTTER=0xd4e6f6,BLIND=0xe8eef4,CURTAIN=0xf3dcc0,PLAYING=0x7fd0ff,MUSIC=0xc3a6ff;
/** How far each kind of leaf turns when its contact sensor says it is open. */
const SWING:Record<OpeningKind,number>={door:Math.PI*.38,french_window:Math.PI*.3,window:Math.PI*.2};
/** Line segments from pairs of points, each [x, y, z]. */
const strokes=(points:number[][],material:T.LineBasicMaterial)=>new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(points.flat(),3)),material);
/** A floor of a stack: the middle of its box, its size, and the corners of its footprint halfway up. */
interface LevelParts { center:T.Vector3; radius:number; corners:T.Vector3[] }
/** Extra pixels around the house still counted as "on the plan" for a finger. */
const SLOP=14;
/** From how high the resting house is seen, from the vertical, and how far it rises and sinks around that. */
const DREAM_PHI=.98,DREAM_SWAY=.07;
/** People shown above the roof, at most. */
const STARS=6;
/** The ways the points of the house come together, by their number in the shader. */
const WAYS=['stars','rise','sweep','mist'] as const;
export type Arrival=typeof WAYS[number];
/** On its way to rest the house comes apart for this many seconds, then takes its place again. */
const PASSAGE=2.7;
/** The walls in straight pieces, those of the outside alone unless `all`, each with a room it belongs to. */
const wallPieces=(segments:readonly WallSegment[],all=false)=>segments.filter(s=>all||s.rooms.length===1).map(s=>{const along=[s.a,...s.path??[],s.b];return {room:s.rooms[0]!,pieces:along.slice(1).map((q,i)=>({a:along[i]!,b:q}))};});
/** Chance that falls the same way each time for a floor. */
const scatterer=(floor:SpatialFloor)=>{let s=floor.id.length*7919+floor.rooms.length*31+1;return()=>{s=(s*16807)%2147483647;return s/2147483647;};};
/** `step` nearer to `goal`, never past it. */
const to=(from:number,goal:number,step:number)=>goal>from?Math.min(goal,from+step):Math.max(goal,from-step);
const lightMaterial=(vertexShader:string,fragmentShader:string,uniforms:Record<string,T.IUniform>)=>new T.ShaderMaterial({...LIGHT,side:T.DoubleSide,forceSinglePass:true,uniforms,vertexShader,fragmentShader});
/** Field of view of the house in perspective; from above almost none, so that walls stand straight instead of leaning outwards. */
/** Alone on the page the house is seen from a little farther with a longer lens: large, its lines stay calm. */
const FOV=38,TOP_FOV=5,FILL_FOV=26;
/** A wheel gesture keeps its first target (plan or page) while its events follow each other. */
const WHEEL_GAP=300;
const UP=new T.Vector3(0,1,0);
/** Light of the hologram: it only adds to the photo behind the plan, never veils it. */
const WHITE=new T.Color('#fff');
/** The time the light of a lamp takes to reach the walls, in seconds. */
const SPREAD=1.05;
/** A picture fitted on a screen, over its own blur, and the colour it gives around it; nothing when the page may not read it. */
function pictureOf(image:HTMLImageElement):{texture:T.CanvasTexture;tint:T.Color}|undefined{
  try{
    const canvas=document.createElement('canvas');canvas.width=448;canvas.height=256;
    const context=canvas.getContext('2d',{willReadFrequently:true}),w=image.naturalWidth||1,h=image.naturalHeight||1;if(!context)return undefined;
    const lay=(scale:number)=>context.drawImage(image,(448-w*scale)/2,(256-h*scale)/2,w*scale,h*scale);
    const tiny=document.createElement('canvas');tiny.width=16;tiny.height=9;tiny.getContext('2d')!.drawImage(image,0,h*.22,w,h*.56,0,0,16,9);
    const {data}=tiny.getContext('2d')!.getImageData(0,0,16,9),sum=[0,0,0];let weight=.001;
    // Vivid points count more than grey ones, so the light of a dark cover still has a colour.
    for(let i=0;i<data.length;i+=4){const [r,g,b]=[data[i]!,data[i+1]!,data[i+2]!],top=Math.max(r,g,b),k=.05+(top-Math.min(r,g,b))/255;sum[0]!+=r*k;sum[1]!+=g*k;sum[2]!+=b*k;weight+=k;}
    const [r,g,b]=sum.map(v=>v/weight) as [number,number,number],lift=235/Math.max(40,r,g,b),tint=new T.Color().setRGB(Math.min(1,r*lift/255),Math.min(1,g*lift/255),Math.min(1,b*lift/255),T.SRGBColorSpace);
    context.imageSmoothingQuality='high';context.drawImage(tiny,0,0,448,256);context.fillStyle='rgba(4,12,22,.35)';context.fillRect(0,0,448,256);
    lay(w/h>1.4?Math.max(448/w,256/h):Math.min(448/w,256/h));
    const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;return {texture,tint};
  }catch{return undefined;}
}
/** The light of a room as it is drawn, on its way to what is asked. */
interface RoomLight {color:string;strength:number;on:number;lamps:{level:number;on:number;spread:number;color:T.Color}[]}
const LIGHT={transparent:true,depthWrite:false,blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.SrcAlphaFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor} as const;
/** Light laid over light without ever burning out: a lamp behind a lit window stays warm, not yellow. */
const SOFT={...LIGHT,premultipliedAlpha:true,blendSrc:T.OneMinusDstColorFactor} as const;

/** How long the ring of a scene takes to cross the house, then how long a room it reached stays lit. */
const WAVE_MS=1100,WAVE_GLOW=1500;
/** Whether furniture is among what is arranged. */
const dresses=(a:Arranging)=>!a.fixtures||!!a.furniture;
/**
 * Three.js floor renderer. A gesture only drives the camera when it starts on the house (rooms or walls);
 * started beside it, it is left to the page so a phone can scroll past the plan.
 */
export class SpatialScene {
  private renderer: T.WebGLRenderer;
  private camera = new T.PerspectiveCamera(FOV,1,.05,2000);
  private scene = new T.Scene();
  private group = new T.Group();
  private controls: OrbitControls;
  private observer: ResizeObserver;
  private rooms = new Map<string,RoomParts>();
  /** The room the stage frames instead of the whole house. */
  private framed='';
  private surfaces: T.Object3D[] = [];
  private solids: T.Object3D[] = [];
  private wallParts: WallParts[] = [];
  /** What of the walls of the floor drawn faces the outside; unknown outside the hologram and over several floors. */
  private outer?:ReturnType<typeof outerWalls>;
  private openingParts = new Map<string,OpeningParts>();
  private mediaParts = new Map<string,MediaParts>();
  private laundryParts = new Map<string,LaundryParts>();
  /** States last drawn on doors, windows and players, kept to draw them again on a plan drawn anew. */
  private openingStates: ReadonlyMap<string,OpeningState> = new Map();
  private mediaStates: ReadonlyMap<string,MediaState> = new Map();
  private laundryStates: ReadonlyMap<string,LaundryState> = new Map();
  private laundryMode=false;
  private laundryFrame=0;
  private laundryAt=0;
  private fixtureKey = '';
  /** While set, the next tap on the house gives the point touched on the plan, and the room under it, instead of selecting a room. */
  picking?: (point:Point,room:string)=>void;
  /** Among a wall and what is seen through it, which one a tap means: the lowest rank, the nearest first. */
  aimed?: (point:Point,floor:boolean)=>number;
  equipment?: (key:string,entityId?:string)=>void;
  private fixtureAnchor?:T.Vector3;
  /** Ambient equipment has no saved physical position; its bubble follows the room marker. */
  anchorEquipment(room:string){this.fixtureAnchor=this.rooms.get(room)?.anchor.clone();this.render();}
  dismissEquipment(){this.fixtureAnchor=undefined;}
  /** Beacons stand outside the group of the house, so one still glides when its floors are drawn again. */
  private beacons = new Map<string,BeaconParts>();
  private beaconList: readonly SceneBeacon[] = [];
  private beaconFrame = 0;
  private beaconAt = 0;
  private beaconGlide = false;
  private beaconMotion = true;
  private levels = new Map<string,LevelParts>();
  private ray = new T.Raycaster();
  private halo?: T.CanvasTexture;
  private houseHalo?: T.MeshBasicMaterial;
  /** The room picked, the rooms at rest and the pool of light under the house, as the palette of the plan sets them. */
  private colors={selected:'#8fd8ff',room:'#3496d1',house:'#2f8fe0'};
  private center = new T.Vector3();
  private radius = 10;
  /** Farther back for a stack of floors, as tall on screen as it is wide, where one floor lies flat. */
  private depth = 1;
  private walls = true;
  private hologram = false;
  /** Heat and cool air move in the hologram, unless animations are off. */
  private flowMotion = true;
  private air?:HouseAir;
  private weather?:HouseWeather;
  private airBefore?:HouseAir;
  private flowFrame = 0;
  private flowAt = 0;
  private wave?: { began:number; from:T.Vector3; reach:number; rooms:Map<string,number>; ring:T.Mesh<T.RingGeometry,T.MeshBasicMaterial> };
  private waveFrame = 0;
  private stacked = false;
  /** The floors of a house gathered on one another: where each stands, how high it is, and what draws it. */
  private styled = '';
  private down = {x:0,y:0};
  private mode?: 'plan'|'page';
  private pointers = new Map<number,boolean>();
  private touches = 0;
  /** Two fingers that started beside the house: they still pinch to zoom, without turning or moving it. */
  private pinch = new Map<number,{x:number;y:number}>();
  /** A finger on what lies over the house (the name of a room, a cover): a second one makes them pinch the house together. */
  private resting?:PointerEvent;
  private restingOn?:EventTarget;
  /** Fingers taken over from what lies over the house, until they are lifted. */
  private adopted = new Set<number>();
  private adoptedUntil = -1e9;
  private adopting = false;
  private wheelMode?: 'plan'|'page';
  private wheelAt = 0;
  private hover = 0;
  private tween = 0;
  /** Pixels kept free on the left of the stage for labels beside the house, less those the controls take on its right. */
  private margin = 0;
  private taken = 0;
  /** The house fills the room left to it on the stage, instead of standing in a sphere of its size. */
  filling = false;
  /** Nobody moved the camera since the house was framed: it is framed again when the stage changes. */
  private settled = false;
  private pressed?:T.Vector3;
  private outline: T.Vector3[] = [];
  private shownLevels: SceneLevel[] = [];
  private sun?: PlanSun;
  private sunKey = '';
  /** The way of the sun and its light in the rooms, apart from the house. */
  private sunlit = new T.Group();
  private platform = { radius:0, ground:0 };
  /** Pixels kept free above and below the house, under the controls at the top and bottom of the stage. */
  private band = { top: 0, bottom: 0 };
  /** Where the picture stands on its way to the room kept free: it slides there instead of jumping. */
  private shown?: { margin:number; top:number; bottom:number };
  /** How far each room has faded while another one is looked at from inside, from 0 to 1, and all that surrounds the house under ''. */
  private fades = new Map<string,number>();
  private glideFrame = 0;
  private glideAt = 0;
  /** Where the camera is flying to; kept up to date when the stage changes on the way. */
  private aim?: { target:T.Vector3; distance:number; theta:number; phi:number };
  /** The side the house was seen from before entering a room. */
  private home?: { theta:number; phi:number };
  /** Called once the camera flight ends, or when a gesture cuts it short. */
  private landing?: ()=>void;
  /**
   * `select` receives the room touched and its floor; `project` the rooms on screen, or the floors when several are drawn;
   * `point` the floor under the mouse when several are drawn ('' beside them).
   */
  constructor(private host: HTMLElement, private select: (room:string,floor:string)=>void, private project: (rooms:Projection,levels:LevelProjection,fixture?:FixtureProjection,beacons?:Projection)=>void, private engage: ()=>void = ()=>{}, private point: (floor:string)=>void = ()=>{}, alone = false) {
    this.renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
    this.renderer.setPixelRatio(Math.min(devicePixelRatio,2));
    this.renderer.setClearColor(0x000000,0);
    this.host.append(this.renderer.domElement);
    const canvas=this.renderer.domElement;
    canvas.tabIndex=0; canvas.setAttribute('aria-label','Plan 3D interactif');canvas.setAttribute('role','img');
    const draw=this.renderer.render.bind(this.renderer);
    this.renderer.render=(scene,camera)=>{const r=this.pouring?this.veil:1;if(r>=1){draw(scene,camera);return;}const kept=new Map<T.Material,number>();this.group.traverse(o=>{const m=(o as T.Mesh).material;for(const x of Array.isArray(m)?m:m?[m]:[])if(x.transparent&&!kept.has(x)){kept.set(x,x.opacity);x.opacity*=r;}});draw(scene,camera);for(const [m,k] of kept)m.opacity=k;};
    this.controls=new OrbitControls(this.camera,canvas);
    this.controls.enableDamping=false;this.controls.minDistance=1;this.controls.maxDistance=1000;this.controls.maxPolarAngle=Math.PI*.49;
    // OrbitControls listens to the whole page while a finger holds the house, and would turn it by any other finger too: from one to the other, it spun.
    const inner=this.controls as unknown as Record<'_onPointerMove'|'_onPointerUp',(e:PointerEvent)=>void>&{_pointers:number[]};
    for(const name of ['_onPointerMove','_onPointerUp'] as const){const heard=inner[name];inner[name]=e=>{if(inner._pointers.includes(e.pointerId))heard(e);};}
    // OrbitControls blocks every touch scroll; vertical scrolling stays native and is cancelled only for gestures on the house.
    canvas.style.touchAction='pan-y';
    this.controls.addEventListener('change',this.render);
    this.controls.addEventListener('start',this.stopTween);
    // A finger that only pressed has not turned the house: it goes on standing where the page puts it.
    this.controls.addEventListener('start',()=>{this.pressed??=this.settled?this.camera.position.clone():undefined;this.settled=false;});
    this.controls.addEventListener('end',()=>{const from=this.pressed;this.pressed=undefined;if(from&&from.distanceTo(this.camera.position)<this.radius*.002){this.settled=true;if(this.filling&&!this.framed)this.reframe();}});
    this.controls.listenToKeyEvents(canvas);
    for(const type of ['pointerdown','pointermove','pointerup','pointercancel'])host.addEventListener(type,this.gate as EventListener,true);
    host.addEventListener('wheel',this.wheelGate,{capture:true,passive:true});
    window.addEventListener('pointerup',this.release);window.addEventListener('pointercancel',this.release);
    window.addEventListener('pointerdown',this.above);window.addEventListener('pointermove',this.track,true);window.addEventListener('click',this.afterPinch,true);
    for(const type of ['pointerup','pointercancel'] as const)window.addEventListener(type,this.unrest,true);
    for(const type of ['touchstart','touchmove'] as const)host.parentElement?.addEventListener(type,this.hold,{passive:false});
    canvas.addEventListener('touchstart',this.touch,{passive:false});canvas.addEventListener('touchmove',this.touch,{passive:false});
    canvas.addEventListener('touchend',this.touch);canvas.addEventListener('touchcancel',this.touch);
    canvas.addEventListener('keydown',this.key);
    canvas.addEventListener('pointerdown',this.pointerDown);
    canvas.addEventListener('pointerup',this.pointerUp);
    canvas.addEventListener('pointermove',this.hoverCursor);
    canvas.addEventListener('pointerleave',this.leave);
    this.scene.add(this.group);this.arranger=new FurnitureArranger(this.camera,canvas,()=>this.render());
    // Alone in a wide frame, without tools around it, the house is framed at once for the width it really has.
    if(alone){const {width,height}=host.getBoundingClientRect();if(width>height*1.4)this.camera.aspect=width/height;}
    this.observer=new ResizeObserver(()=>{const {width,height}=this.host.getBoundingClientRect();if(!width||!height)return;this.renderer.setSize(width,height,false);this.camera.aspect=width/height;this.shift();this.reframe();this.render();});
    this.observer.observe(this.host);
  }
  /**
   * Moves the picture, not the camera, so that the house stands in the middle of the room left to it, and shrinks it to the height
   * left between the band kept at the top and the one at the bottom; rays and projections follow.
   */
  private shift(){
    const {clientWidth:w,clientHeight:h}=this.host,{top,bottom,margin}=this.shown??{...this.band,margin:this.margin};
    if(!w||!h||(!margin&&!top&&!bottom)){this.camera.clearViewOffset();return;}
    const k=Math.max(.15,(h-top-bottom)/h),full=[w*k,h*k] as const;
    // The middle of the picture, `full` pixels wide, falls on the middle of the room left: (w + margin) / 2 across, between the bands down.
    this.camera.setViewOffset(full[0],full[1],full[0]/2-(w+margin)/2,full[1]/2-(top+(h-top-bottom)/2),w,h);
  }
  /**
   * Keeps `left` pixels free on the left of the stage and `right` on its right, `top` above the house and `bottom` below it;
   * whether that changed anything (the plan is then drawn again).
   */
  reserve(left:number,right=0,top=0,bottom=0){
    if(Math.abs(left-right-this.margin)<2&&Math.abs(top-this.band.top)<2&&Math.abs(bottom-this.band.bottom)<2)return false;
    const slide=this.filling&&this.shown&&!this.still;
    this.margin=left-right;this.taken=left+right;this.band={top,bottom};
    if(slide){if(this.settled)this.flyToFrame(this.aim,900);this.glide();}
    else{this.shown=this.filling?{margin:this.margin,top,bottom}:undefined;this.shift();this.reframe();}
    this.render();
    return true;
  }
  /** How the points come together, chosen in the look. */
  arrival:Arrival='stars';
  private born?:HouseBirth;
  private bornFrame=0;
  private bornAt=0;
  /**
   * The house comes out of points of light: they find their places, the glass appears where they settle, then its lit rooms
   * light up one after the other. The same for one floor or several. `done` once the page may show its names. False when nothing may move.
   */
  birth(done:()=>void){
    if(this.still||!this.hologram||this.dreaming||!this.outline.length)return false;
    this.endBirth();
    const eye=this.camera.position,end=this.solid?BIRTH.whole:BIRTH.floor;
    this.born=new HouseBirth(end,done);
    if(!this.solid){this.gather();this.formed=this.dawn=0;}
    // Already standing, the whole house comes together once more.
    else if(this.formed===1){cancelAnimationFrame(this.formFrame);this.formFrame=0;this.assemble();}
    for(const parts of this.rooms.values())parts.light=undefined;
    this.paint(0);
    // It comes round to the side it is seen from while it is drawn.
    if(this.filling&&this.settled&&!this.framed&&!this.aim){
      const side=new T.Spherical().setFromVector3(eye.clone().sub(this.controls.target));
      if(side.phi>=.2){
        const aim=this.framing({theta:side.theta,phi:side.phi});
        this.camera.position.copy(aim.target).add(new T.Vector3().setFromSpherical(new T.Spherical(aim.distance*1.1,side.phi+.1,side.theta-.5)));this.controls.target.copy(aim.target);this.controls.update();
        this.swing(aim,(end+.9)*1000);
      }
    }
    this.bornAt=0;this.moveBirth(performance.now());
    return true;
  }
  get arriving(){return !!this.born;}
  /** Somebody wants the house now: what is left of its drawing goes by at once. */
  private hurry(){if(this.born)this.born.rush=true;}
  private moveBirth=(now:number)=>{
    this.bornFrame=0;const born=this.born;if(!born)return;
    const dt=this.bornAt?Math.min(.1,Math.max(0,now-this.bornAt)/1000):0;this.bornAt=now;
    const waiting=[...this.rooms].filter(([id])=>{const state=this.look?.ambient.get(id);return !born.lit.has(id)&&!!(state?.strength||state?.flow);})
      .map(([id,{anchor}])=>[id,anchor.x+anchor.z] as const).sort((a,b)=>a[1]-b[1]).map(([id])=>id);
    if(born.step(dt,waiting)){this.paint(0);this.glide();this.scheduleFlow();}
    for(const {root} of this.beacons.values())root.visible=born.seen>.5;
    if(!this.solid){this.breathe(now);this.dawn=born.dawned;this.formed=born.formed;}
    if(born.over&&!waiting.length){this.endBirth();this.render();return;}
    // The flight around the house and the lamps on their way draw the picture themselves.
    if(!this.tween&&!this.glideFrame)this.renderer.render(this.scene,this.camera);
    this.bornFrame=requestAnimationFrame(this.moveBirth);
  };
  private endBirth(){
    cancelAnimationFrame(this.bornFrame);this.bornFrame=0;const born=this.born;if(!born)return;
    this.born=undefined;born.tell();if(!this.solid){this.formed=this.dawn=1;this.ungather();}for(const {root} of this.beacons.values())root.visible=true;
    if(this.paint(0))this.glide();this.scheduleFlow();
  }
  private get still(){return !this.flowMotion||matchMedia('(prefers-reduced-motion: reduce)').matches;}
  /** Frames again what was framed, at once; a flight under way only changes its end. */
  private reframe(){if(this.dreaming){if(!this.dreamFrame)this.placeDream();return;}if(!this.settled)return;if(this.aim)Object.assign(this.aim,this.framing(this.aim));else this.fillStage();}
  /** The picture slides into the room kept free, and the rooms fade in or out, together with the flight of the camera. */
  private glide(){if(!this.glideFrame){this.glideAt=0;this.glideFrame=requestAnimationFrame(this.glideStep);}}
  private glideStep=(now:number)=>{
    this.glideFrame=0;
    const dt=this.glideAt?Math.min(.05,(now-this.glideAt)/1000):.016,k=this.still?1:1-Math.exp(-dt*7);this.glideAt=now;let moving=false;
    const ease=(from:number,to:number,near:number)=>{if(Math.abs(to-from)<=near)return to;const next=from+(to-from)*k;if(Math.abs(to-next)<=near)return to;moving=true;return next;};
    if(this.shown){this.shown={margin:ease(this.shown.margin,this.margin,.5),top:ease(this.shown.top,this.band.top,.5),bottom:ease(this.shown.bottom,this.band.bottom,.5)};this.shift();}
    for(const [id,value] of this.fades)this.fades.set(id,ease(value,this.faded(id),.01));
    if(this.paint(dt))moving=true;
    if(moving)this.glideFrame=requestAnimationFrame(this.glideStep);
    // The flight draws the picture itself.
    if(!this.tween)this.render();
  };
  /** Inside a room of the full-page hologram the rest of the house is only a trace. */
  private faded(id:string){return this.inner&&id!==this.inner?1:0;}
  private inner = '';
  /** 1 while the whole floor is seen at once, 0 inside one of its rooms: from afar, what a room holds steps back behind its walls. */
  private get afar(){return this.hologram&&this.walls&&!this.stacked&&!this.steady&&this.filling&&!this.arranging?1-(this.fades.get('')??0):0;}
  /** What is left from afar of an outside wall, `at` its middle and `out` the way out of it: all of it seen from outside, half from inside. */
  private ahead(at:Point,out:number[]){
    const length=Math.hypot(out[0]!,out[1]!)||1;
    return ()=>{const x=this.camera.position.x-at[0],z=this.camera.position.z-at[1];return T.MathUtils.lerp(.42,1,T.MathUtils.smoothstep((x*out[0]!+z*out[1]!)/length/(Math.hypot(x,z)||1),-.12,.12));};
  }
  /** What is left of a detail seen from afar: `userData.hush`, its share, or a function giving it. */
  private hushed(part:T.Object3D){
    let from:T.Object3D|null=part;while(from&&from.userData.hush===undefined)from=from.parent;
    if(!from)return 1;
    const share=from.userData.hush as number|(()=>number);return 1-this.afar*(1-(typeof share==='function'?share():share));
  }
  /** Draws an object fainter as every room it belongs to fades, without touching what its state gives it. */
  private fading(object:T.Object3D,rooms:readonly string[],most=.97){
    object.traverse(part=>{
      const material=(part as T.Mesh).material as T.Material|undefined;if(!material||Array.isArray(material))return;
      const uniforms=(material as T.ShaderMaterial).uniforms;let kept:number[]|undefined;
      const seen=()=>(rooms.length?1-most*Math.min(...rooms.map(id=>this.fades.get(id)??0)):1)*this.shine*this.hushed(part);
      part.onBeforeRender=()=>{
        const k=seen();kept=undefined;if(k>=1)return;
        if(uniforms?.strength){kept=[Number(uniforms.strength.value),Number(uniforms.flow?.value??0)];uniforms.strength.value=kept[0]!*k;if(uniforms.flow)uniforms.flow.value=kept[1]!*k;(material as T.ShaderMaterial).uniformsNeedUpdate=true;}
        else{kept=[material.opacity];material.opacity*=k;}
      };
      part.onAfterRender=()=>{
        if(!kept)return;
        if(uniforms?.strength){uniforms.strength.value=kept[0];if(uniforms.flow)uniforms.flow.value=kept[1];}else material.opacity=kept[0]!;
        kept=undefined;
      };
    });
  }
  /** First object hit at (x, y), trying a few neighbouring points when `slop` is set. */
  private cast(x:number,y:number,slop:number,targets:T.Object3D[]) {return this.hit(x,y,slop,targets)?.object;}
  private hit(x:number,y:number,slop:number,targets:T.Object3D[],rank?:(hit:T.Intersection)=>number) {
    const rect=this.renderer.domElement.getBoundingClientRect();
    if(!rect.width||!rect.height||!targets.length)return undefined;
    targets=targets.filter(object=>{let current:T.Object3D|null=object;while(current){if(!current.visible)return false;current=current.parent;}return true;});
    const offsets:[number,number][]=slop?[[0,0],[slop,0],[-slop,0],[0,slop],[0,-slop]]:[[0,0]];
    for(const [dx,dy] of offsets){
      this.ray.setFromCamera(new T.Vector2((x+dx-rect.left)/rect.width*2-1,-(y+dy-rect.top)/rect.height*2+1),this.camera);
      const hits=this.ray.intersectObjects(targets,false),hit=rank?hits.reduce<T.Intersection|undefined>((best,next)=>!best||rank(next)<rank(best)?next:best,undefined):hits[0];
      if(hit)return hit;
    }
    return undefined;
  }
  private onPlan(x:number,y:number,slop:number){return !!this.cast(x,y,slop,this.solids);}
  private decide(x:number,y:number,slop:number){this.mode??=this.onPlan(x,y,slop)?'plan':'page';return this.mode;}
  private settle(){if(!this.pointers.size&&!this.touches)this.mode=undefined;}
  private arranger:FurnitureArranger;
  private arranging?:Arranging;
  /** The furniture of each room as drawn, to draw one room again without the rest of the house. */
  private furnished=new Map<string,{group:T.Group;floor:SpatialFloor;items:SceneFurniture[];objects:T.Object3D[]}>();
  /** The room whose furniture is arranged by hand, with the piece chosen in it; undefined to leave the furniture alone. */
  arrange(next?:Arranging){
    const before=this.arranging;this.arranging=next;
    // With everything of the room within reach, choosing a door leaves the furniture as drawn.
    const seat=(a?:Arranging)=>a&&dresses(a)?`${a.room}|${a.fixtures?.some(f=>f.id===a.selected)?'':a.selected}`:'',seated=seat(before)!==seat(next),moved=seated||before?.room!==next?.room||before?.selected!==next?.selected;
    if(moved){
      this.arranger.clear();this.unmark();
      if(seated)for(const room of new Set([before,next].flatMap(a=>a&&dresses(a)?[a.room]:[])))this.furnishAgain(room);
    }
    if(this.markFixture()||moved)this.render();
  }
  /** Doors, windows and devices as drawn, by their key, to move them without drawing the floor again. */
  private holders=new Map<string,{object:T.Object3D;group:T.Group;floor:SpatialFloor}>();
  private marked?:{key:string;mark:T.Group};
  private unmark(){
    if(!this.marked)return;
    const {mark}=this.marked;this.marked=undefined;mark.removeFromParent();
    for(const part of mark.children as T.Mesh[]){part.geometry.dispose();(part.material as T.Material).dispose();}
  }
  /** Marks the door, the window or the device chosen, which then follows the finger. */
  private markFixture(){
    const chosen=this.arranging?.fixtures?.find(piece=>piece.id===this.arranging!.selected),held=chosen?.keys.flatMap(key=>this.holders.get(key)??[])??[],key=chosen&&held.length?JSON.stringify(chosen):'';
    if(key===(this.marked?.key??''))return false;
    this.unmark();if(!chosen||!held.length){this.arranger.clear();return true;}
    const {group,floor}=held[0]!,mark=this.arranger.seat(chosen,[],floor.elevation,this.colors.selected,held.map(h=>h.object));
    group.add(mark);this.marked={key,mark};return true;
  }
  /** What a gesture can take in the room arranged, and the height of its floor. Lowered walls leave only the foot of a door or a window. */
  private get movables(){
    const arranging=this.arranging;if(!arranging)return undefined;
    const drawn=dresses(arranging)?this.furnished.get(arranging.room):undefined,fixtures=arranging.fixtures??[],held=fixtures.flatMap(piece=>this.holders.get(piece.keys[0]!)??[])[0],floor=drawn?.floor??held?.floor;
    return floor&&{items:[...(drawn?.items??[]) as MovablePiece[],...(held?fixtures.map(piece=>piece.bar&&!this.walls?{...piece,elevation:0,height:0}:piece):[]) as MovablePiece[]],ground:floor.elevation};
  }
  private furnishAgain(room:string){
    const drawn=this.furnished.get(room);if(!drawn)return;
    const {group,floor,items,objects}=drawn;
    this.addFurniture(group,floor,items);
    for(const object of this.furnished.get(room)!.objects)this.fading(object,[room],1);
    // Drawn once with the new ones before the old ones go, so that their shaders are kept.
    group.remove(...objects);this.render();
    for(const object of objects)object.traverse(part=>{const {geometry,material}=part as T.Mesh;geometry?.dispose();if(material&&!Array.isArray(material))material.dispose();});
  }
  /** Whether a gesture belongs to a piece of furniture rather than to the house. */
  private arrangeGate(e:PointerEvent){
    const arranging=this.arranging,drawn=this.movables;
    if(e.type==='pointerdown'){
      if(!arranging||!drawn||e.target!==this.renderer.domElement||(!this.arranger.holding&&this.pointers.size))return false;
      if(arranging.locked||!this.arranger.down(e,arranging,drawn.items,drawn.ground))return false;
      this.stopTween();this.engage();if(e.pointerType==='mouse')this.renderer.domElement.style.cursor='grabbing';
      return true;
    }
    if(!this.arranger.holding)return false;
    if(e.type==='pointermove'){if(arranging)this.arranger.move(e,arranging);}
    else{this.arranger.up(e,arranging);this.renderer.domElement.style.cursor='';}
    return true;
  }
  /** Capture phase, before OrbitControls: pointers of a gesture started beside the house never reach it. */
  private gate=(e:PointerEvent)=>{
    if(this.adopting)return;
    if(this.arrangeGate(e)){e.stopImmediatePropagation();return;}
    if(e.type==='pointerdown'){
      if(!this.pointers.size&&!this.touches)this.mode=undefined;
      if(e.pointerType==='touch'&&!e.isPrimary)this.join();
      const plan=this.decide(e.clientX,e.clientY,e.pointerType==='mouse'?0:SLOP)==='plan';
      this.pointers.set(e.pointerId,plan);this.hurry();
      if(!plan){
        e.stopImmediatePropagation();
        if(e.pointerType==='touch'){this.pinch.set(e.pointerId,{x:e.clientX,y:e.clientY});if(this.pinch.size===2)this.engage();}
        return;
      }
      if(e.pointerType==='mouse')this.renderer.domElement.style.cursor='grabbing';
      this.engage();
      return;
    }
    const forwarded=this.pointers.get(e.pointerId);
    if(forwarded===false)e.stopImmediatePropagation();
    if(e.type==='pointermove'&&this.pinch.has(e.pointerId))this.pinchMove(e);
    if(e.type==='pointerup'||e.type==='pointercancel')this.release(e);
  };
  /** Whether a finger is on something that lies over the house and moves with it, rather than on a window or a button of the page. */
  private isAbove(e:PointerEvent){
    const box=this.host.getBoundingClientRect(),stage=this.host.parentElement;
    if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)return false;
    const path=e.composedPath();
    return path.some(el=>el instanceof HTMLElement&&(this.filling&&el.hasAttribute('data-on-house')||path.includes(stage!)&&el.matches('.labels,.lift')));
  }
  /** After what lies over the house has heard the finger: alone it is left to it, with another one they pinch the house. */
  private above=(e:PointerEvent)=>{
    if(e.pointerType!=='touch'||e.composedPath().includes(this.host))return;
    if(e.isPrimary)this.resting=undefined;
    if(this.arranger.holding||!this.isAbove(e))return;
    if(this.pointers.size+(this.resting?1:0)===1&&!e.isPrimary){this.join();this.adopt(e,e.composedPath()[0]!);}
    else if(!this.pointers.size&&!this.resting){this.resting=e;this.restingOn=e.composedPath()[0];}
  };
  private track=(e:PointerEvent)=>{if(this.resting?.pointerId===e.pointerId)this.resting=e;};
  private unrest=(e:PointerEvent)=>{if(!this.adopting&&this.resting?.pointerId===e.pointerId)this.resting=undefined;};
  /** The finger that rested over the house, now that there are two. */
  private join(){const e=this.resting,on=this.restingOn;this.resting=undefined;if(e&&on&&!this.pointers.size)this.adopt(e,on);}
  /** Takes a finger from what it is `on`, which lets go of it, and gives it to the gesture on the house. */
  private adopt(e:PointerEvent,on:EventTarget){
    const canvas=this.renderer.domElement,{pointerId,clientX,clientY}=e;
    this.adopting=true;
    try{
      on.dispatchEvent(new PointerEvent('pointercancel',{pointerId,pointerType:'touch',clientX,clientY,bubbles:true,composed:true}));
      canvas.setPointerCapture(pointerId);
    }catch{return;/* The finger has already gone. */}finally{this.adopting=false;}
    const plan=(this.mode??='plan')==='plan';
    this.pointers.set(pointerId,plan);this.adopted.add(pointerId);this.down={x:Infinity,y:Infinity};this.hurry();this.engage();
    if(plan)(this.controls as unknown as {_onPointerDown(e:PointerEvent):void})._onPointerDown(e);
    else this.pinch.set(pointerId,{x:clientX,y:clientY});
  }
  /** The page neither scrolls nor grows under a finger taken for the house. */
  private hold=(e:Event)=>{if(this.adopted.size&&e.cancelable)e.preventDefault();};
  /** Two fingers lifted from the names of rooms have not touched them. */
  private afterPinch=(e:MouseEvent)=>{if(e.detail&&performance.now()<this.adoptedUntil){e.stopImmediatePropagation();e.preventDefault();}};
  /** Pointers can be released outside the canvas (mouse); forget them wherever they end. */
  private release=(e:PointerEvent)=>{
    if(this.adopting)return;
    if(this.adopted.delete(e.pointerId))this.adoptedUntil=performance.now()+350;
    this.pinch.delete(e.pointerId);
    if(!this.pointers.delete(e.pointerId))return;
    if(e.pointerType==='mouse')this.renderer.domElement.style.cursor=this.onPlan(e.clientX,e.clientY,0)?'grab':'';
    this.settle();
  };
  /** Zooms by the change in distance between the two fingers of a pinch started beside the house. */
  private pinchMove(e:PointerEvent){
    if(this.pinch.size!==2)return void this.pinch.set(e.pointerId,{x:e.clientX,y:e.clientY});
    const gap=()=>{const [a,b]=[...this.pinch.values()];return Math.hypot(a!.x-b!.x,a!.y-b!.y);};
    const before=gap();
    this.pinch.set(e.pointerId,{x:e.clientX,y:e.clientY});
    const after=gap();
    if(before>10&&after>10)this.zoom(before/after);
  }
  private touch=(e:TouchEvent)=>{
    if(e.type==='touchstart'){
      if(!this.pointers.size&&!this.touches)this.mode=undefined;
      const first=e.changedTouches[0];if(first)this.decide(first.clientX,first.clientY,SLOP);
    }
    this.touches=e.targetTouches.length;
    // Two fingers pinch the plan wherever they are in its window, never the page.
    if((e.type==='touchstart'||e.type==='touchmove')&&(this.arranger.holding||this.mode==='plan'||e.targetTouches.length>1)&&e.cancelable)e.preventDefault();
    if(e.type==='touchend'||e.type==='touchcancel')this.settle();
  };
  private wheelGate=(e:WheelEvent)=>{
    const now=performance.now();
    // A trackpad pinch comes as a wheel with Ctrl: it zooms the plan wherever it is in its window.
    if(!this.wheelMode||now-this.wheelAt>WHEEL_GAP)this.wheelMode=e.ctrlKey||this.onPlan(e.clientX,e.clientY,0)?'plan':'page';
    this.wheelAt=now;
    if(this.wheelMode==='page')e.stopImmediatePropagation();else this.engage();
  };
  private hoverCursor=(e:PointerEvent)=>{
    if(e.pointerType!=='mouse'||e.buttons||this.hover)return;
    const {clientX:x,clientY:y}=e;
    this.hover=requestAnimationFrame(()=>{
      this.hover=0;const hit=this.cast(x,y,0,this.solids);
      const surface=this.cast(x,y,0,this.surfaces),drawn=this.movables;
      if(drawn&&this.arranger.find(drawn.items,drawn.ground,x,y,false)){this.renderer.domElement.style.cursor=this.arranging?.locked?'pointer':'move';return;}
      this.renderer.domElement.style.cursor=hit?this.picking?'crosshair':surface?.userData.fixtureKey?'pointer':'grab':'';
      if(this.levels.size)this.point(String(hit?.userData.floorId??''));
    });
  };
  private leave=()=>{cancelAnimationFrame(this.hover);this.hover=0;if(this.levels.size)this.point('');};
  private key=(e:KeyboardEvent)=>{if(['+','=','-'].includes(e.key)){e.preventDefault();this.zoom(e.key==='-'?1.2:.8);}};
  /** A finger of a pinch that stays where it landed does not touch the room under it. */
  private pointerDown=(e:PointerEvent)=>{this.down=this.pointers.size>1?{x:Infinity,y:Infinity}:{x:e.clientX,y:e.clientY};};
  private pointerUp=(e:PointerEvent)=>this.pick(e);
  private pick(e:PointerEvent){
    if(e.button!==0 || Math.hypot(e.clientX-this.down.x,e.clientY-this.down.y)>5)return;
    if(this.picking){
      // A wall or a floor: the point touched, as a point of the plan; the room is known on its floor only.
      const aimed=this.aimed,hit=this.hit(e.clientX,e.clientY,e.pointerType==='mouse'?0:SLOP,this.solids,aimed&&(h=>aimed([h.point.x,h.point.z],!!h.object.userData.roomId)));
      if(hit)this.picking([hit.point.x,hit.point.z],String(hit.object.userData.roomId??''));
      return;
    }
    if(this.arranging){
      // Held in place, a piece is still chosen by a tap; so is a wall, at its foot or where nothing stands behind it.
      const drawn=this.movables,found=drawn&&this.arranger.find(drawn.items,drawn.ground,e.clientX,e.clientY,e.pointerType!=='mouse');
      if(found){this.arranging.select(found.piece.id);return;}
      const floor=this.hit(e.clientX,e.clientY,0,this.surfaces.filter(object=>!object.userData.fixtureKey)),own=!floor||floor.object.userData.roomId===this.arranging.room,at=own?floor??this.hit(e.clientX,e.clientY,e.pointerType==='mouse'?0:SLOP,this.solids):undefined;
      if(at&&this.arranging.wall?.([at.point.x,at.point.z],!floor))return;
    }
    const nearby=e.pointerType!=='mouse'?this.hit(e.clientX,e.clientY,SLOP,this.surfaces.filter(object=>object.userData.fixtureKey)):undefined;
    const hit=nearby??this.hit(e.clientX,e.clientY,0,this.surfaces);
    if(!hit){this.dismissEquipment();this.equipment?.('');return;}
    const object=hit.object;
    if(object.userData.fixtureKey&&this.equipment){
      this.fixtureAnchor=hit.point.clone();this.equipment(String(object.userData.fixtureKey),object.userData.entityId as string|undefined);this.render();return;
    }
    this.dismissEquipment();this.equipment?.('');this.select(String(object.userData.roomId),String(object.userData.floorId));
  }
  private stopTween=()=>{cancelAnimationFrame(this.tween);this.tween=0;this.aim=undefined;const land=this.landing;this.landing=undefined;land?.();};
  /** Moves the orbit target and distance while keeping the current viewing angle; `done` once there, or once interrupted. */
  private fly(target:T.Vector3,distance:number,done?:()=>void) {
    this.stopTween();this.landing=done;
    const from=this.controls.target.clone(),offset=this.camera.position.clone().sub(from),start=offset.length(),direction=offset.normalize();
    const duration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:520,began=performance.now();
    const step=(now:number)=>{
      const t=duration?Math.min(1,(now-began)/duration):1,k=1-(1-t)**3;
      this.controls.target.lerpVectors(from,target,k);
      this.camera.position.copy(this.controls.target).addScaledVector(direction,start+(distance-start)*k);
      this.controls.update();
      if(t<1){this.tween=requestAnimationFrame(step);return;}
      this.tween=0;const land=this.landing;this.landing=undefined;land?.();
    };
    step(began);
  }
  /** Turns around the house while going to `aim`, slowly at first and at the end. */
  private swing(aim:NonNullable<SpatialScene['aim']>,ms:number){
    this.stopTween();this.aim=aim;
    const from=this.controls.target.clone(),start=new T.Spherical().setFromVector3(this.camera.position.clone().sub(from)),began=performance.now(),duration=this.still?0:ms;
    const step=(now:number)=>{
      const t=duration?Math.min(1,Math.max(0,(now-began)/duration)):1,k=t<.5?4*t**3:1-(-2*t+2)**3/2,turn=Math.atan2(Math.sin(aim.theta-start.theta),Math.cos(aim.theta-start.theta));
      this.controls.target.lerpVectors(from,aim.target,k);
      this.camera.position.copy(this.controls.target).add(new T.Vector3().setFromSpherical(new T.Spherical(start.radius+(aim.distance-start.radius)*k,start.phi+(aim.phi-start.phi)*k,start.theta+turn*k)));
      this.controls.update();
      if(t<1){this.tween=requestAnimationFrame(step);return;}
      this.tween=0;this.aim=undefined;this.render();
    };
    step(began);
  }
  /** How much farther the camera stands than with the perspective lens, to frame the same. */
  private get reach(){return Math.tan(T.MathUtils.degToRad(FOV/2))/Math.tan(T.MathUtils.degToRad(this.camera.fov/2));}
  /** Another field of view, framing the same: the camera moves back as the lens narrows, and its limits with it. */
  private lens(fov:number){
    if(this.camera.fov===fov)return;
    const ratio=Math.tan(T.MathUtils.degToRad(this.camera.fov/2))/Math.tan(T.MathUtils.degToRad(fov/2));
    this.camera.position.sub(this.controls.target).multiplyScalar(ratio).add(this.controls.target);
    this.camera.fov=fov;
    const reach=this.reach;
    this.camera.near=.05*reach;this.camera.far=2000*reach;this.camera.updateProjectionMatrix();
    this.controls.minDistance=reach;this.controls.maxDistance=1000*reach;
  }
  /** Leaves a margin around what is `radius` wide: room for the floating controls and for scrolling the page beside it. */
  private span(radius:number){return radius*(!this.filling&&this.camera.aspect>1.4?1.95:3)/Math.min(this.camera.aspect,1)*this.reach;}
  private fit(){return this.span(this.radius)*this.depth;}
  private clear() {
    cancelAnimationFrame(this.laundryFrame);this.laundryFrame=0;
    this.group.traverse(object=>{if(object instanceof T.Mesh || object instanceof T.LineSegments || object instanceof T.Points){object.geometry.dispose();for(const material of Array.isArray(object.material)?object.material:[object.material])material.dispose();}});
    for(const parts of this.mediaParts.values()){parts.art=undefined;parts.picture?.dispose();}
    if(this.weather)this.airBefore=this.weather.now;this.weather=undefined;this.group.clear();this.rooms.clear();this.levels.clear();this.openingParts.clear();this.mediaParts.clear();this.laundryParts.clear();this.furnished.clear();this.holders.clear();this.unmark();this.arranger?.clear();this.surfaces=[];this.solids=[];this.wallParts=[];this.fades.clear();this.inner='';this.styled='';this.look=undefined;this.fixtureKey='';
  }
  /** Soft light pool under the house so it does not float over the background. */
  /** A white spot fading to nothing, tinted by each material that uses it. */
  private haloTexture() {
    if(!this.halo){
      const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
      const context=canvas.getContext('2d');if(!context)return undefined;
      const gradient=context.createRadialGradient(64,64,0,64,64,64);
      gradient.addColorStop(0,'rgba(255,255,255,1)');gradient.addColorStop(.5,'rgba(255,255,255,.34)');gradient.addColorStop(1,'rgba(255,255,255,0)');
      context.fillStyle=gradient;context.fillRect(0,0,128,128);this.halo=new T.CanvasTexture(canvas);
    }
    return this.halo;
  }
  private addHalo(box:T.Box3,elevation:number) {
    const halo=this.haloTexture();if(!halo)return;
    const size=box.getSize(new T.Vector3());
    // Nothing frames the hologram: its light ends before the edge of the picture, which would show as a cut.
    const [spread,margin]=this.hologram?[1.3,0]:[1.9,2];
    const plane=new T.Mesh(new T.PlaneGeometry(size.x*spread+margin,size.z*spread+margin),new T.MeshBasicMaterial({map:halo,color:this.colors.house,transparent:true,opacity:this.filling?.14:.3,depthWrite:false}));this.houseHalo=plane.material;
    plane.rotation.x=-Math.PI/2;plane.position.set(this.center.x,elevation-.02,this.center.z);plane.renderOrder=-1;this.group.add(plane);this.fading(plane,[]);
  }
  /**
   * `levels`: the floors to draw at their elevations, one for a floor on its own, several for the whole house (each with its walls
   * once, from wallSegments, computed by the caller to keep this lazy chunk free of app code).
   * `reset` frames the house again, from above when `top` is set.
   */
  setFloors(levels:SceneLevel[],walls:boolean,reset=true,top=false,hologram=false) {
    // Another floor, or other walls: the lines under way are no longer those of the house.
    if(reset){this.endBirth();this.ungather();}
    const loose=this.clouds.splice(0);for(const m of loose)m.removeFromParent();
    this.clear();this.sunKey='';this.shownLevels=levels;this.walls=walls;this.hologram=hologram;this.stacked=levels.length>1;this.depth=this.stacked?1.25:hologram?1.08:1;
    this.controls.maxPolarAngle=Math.PI*(hologram?.44:.49);
    for(const level of levels)this.addLevel(level,levels.length>1);
    if(loose.length&&!this.solid&&!this.still)this.lastSpots=this.spotsOf(loose);
    if(loose.length){if(!this.solid)this.scatter(loose);else for(const m of loose){m.geometry.dispose();(m.material as T.Material).dispose();}}
    const box=new T.Box3().setFromObject(this.group);box.getCenter(this.center);this.radius=Math.max(box.getSize(new T.Vector3()).length()/2,2);
    this.outline=levels.flatMap(({floor})=>floor.rooms.flatMap(room=>room.polygon.flatMap(([x,z])=>[new T.Vector3(x,floor.elevation,z),new T.Vector3(x,floor.elevation+(walls?floor.height:.1),z)])));
    const ground=Math.min(...levels.map(l=>l.floor.elevation));
    this.addHalo(box,ground);
    if(hologram)this.addPlatform(box,ground);
    this.addWeather();
    this.applyFixtures();this.seatBeacons(false);
    this.lightSun();
    if(loose.length&&!this.solid&&this.lastSpots)this.pour('',1700,true);
    if(!reset)this.render();else if(top)this.top();else this.reset();
  }
  /** The weather comes on one floor seen with its walls, and only once there is some. */
  private addWeather(){
    const level=this.shownLevels[0];
    if(this.weather||!level||this.stacked||!this.hologram||!this.walls||!this.air||Math.max(this.air.rain,this.air.snow,this.air.wind)<=.02)return;
    this.weather=new HouseWeather(level.floor,level.segments,this.center,this.platform.radius||this.radius,(object,room)=>this.fading(object,[room],room?1:.75));
    this.group.add(this.weather.group);if(this.airBefore)this.weather.resume(this.airBefore);this.weather.set(this.air,this.still);
  }
  /** What falls and blows on the house; undefined for none. */
  setAir(air?:HouseAir){
    if(JSON.stringify(air)===JSON.stringify(this.air))return;
    this.air=air;if(!this.weather)this.addWeather();else this.weather.set(air,this.still);
    this.scheduleFlow();this.render();
  }
  /** Curtains lean into their room with the wind: widely when their window is open, barely when it is closed. */
  private drapesMove(t:number,wind:number){
    const gust=.7+.3*Math.sin(t*.7)*Math.sin(t*.31+1);
    for(const [key,parts] of this.openingParts)for(const {group,style} of parts.covers.values()){
      if(style!=='curtain')continue;
      const force=Math.min(.6,wind*(this.openingStates.get(key)?.open?1.1:.17))*gust,into=Math.sign(group.position.z)||1;
      for(const child of group.children){
        const drape=child.userData.drape as {rest:Float32Array;high:number;low:number;x:number;y:number}|undefined;if(!drape)continue;
        const at=(child as T.Mesh).geometry.getAttribute('position') as T.BufferAttribute;
        for(let i=0;i<at.count;i++){
          const x=drape.rest[i*3]!+drape.x,hang=Math.max(0,drape.high-(drape.rest[i*3+1]!+drape.y))/(drape.high-drape.low);
          at.setZ(i,drape.rest[i*3+2]!+into*force*hang**1.3*(.6+.4*Math.sin(t*1.7+x*2.2))+force*.22*hang*Math.sin(t*3.3+x*7));
        }
        at.needsUpdate=true;
      }
    }
  }
  private get draped(){return [...this.openingParts.values()].some(parts=>[...parts.covers.values()].some(cover=>cover.style==='curtain'));}
  /** The disc a hologram stands on: two fine circles as wide as the house, and their graduations. */
  private addPlatform(box:T.Box3,elevation:number){
    const size=box.getSize(new T.Vector3()),r=Math.hypot(size.x,size.z)/2*1.04,y=elevation-.03,steps=144;
    this.platform={radius:r,ground:y};
    const at=(k:number,radius:number)=>{const angle=k/steps*Math.PI*2;return [this.center.x+Math.cos(angle)*radius,y,this.center.z+Math.sin(angle)*radius];};
    const line=(points:number[][],opacity:number)=>{const drawn=strokes(points,new T.LineBasicMaterial({color:0x8fd0ff,transparent:true,opacity,depthWrite:false}));drawn.renderOrder=this.solid?5.6:-1;this.group.add(drawn);this.fading(drawn,[''],1);};
    const circle=(radius:number)=>Array.from({length:steps},(_,k)=>[at(k,radius),at(k+1,radius)]).flat();
    line(circle(r),.24);
  }
  /** A soft pool of light on the floor, reusing the halo under the house. */
  private pool(width:number,depth:number,color:number,opacity:number){
    const mesh=new T.Mesh(new T.PlaneGeometry(width,depth),new T.MeshBasicMaterial({map:this.haloTexture()??null,color,transparent:true,opacity,depthWrite:false}));
    mesh.rotation.x=-Math.PI/2;return mesh;
  }
  /**
   * A door or a window in its wall: its frame, its leaves (glass, or a panel for a door) turning about their hinges when it is
   * open, and each of its covers, drawn at their positions by `applyFixtures`. With the walls lowered, a mark on the floor
   * instead, and for a door the arc its leaf sweeps.
   */
  /** A visible equipment surface carries its own identity rather than selecting the floor behind it. */
  private fixture(mesh:T.Mesh,key:string,room:string,floor:string,entityId?:string){
    Object.assign(mesh.userData,{fixtureKey:key,roomId:room,floorId:floor,entityId});
    this.surfaces.push(mesh);this.solids.push(mesh);return mesh;
  }
  private addOpening(group:T.Group,floor:SpatialFloor,opening:SceneOpening){
    const {center,tangent,inward,width,kind}=opening,half=width/2;
    const holder=new T.Group();holder.position.set(center[0],floor.elevation,center[1]);holder.rotation.y=-Math.atan2(tangent[1],tangent[0]);
    // The holder's z axis points to the left of the wall's direction: `into` is +1 when that is the inside of the room.
    const into=inward[0]*-tangent[1]+inward[1]*tangent[0]>=0?1:-1;
    group.add(holder);this.holders.set(opening.key,{object:holder,group,floor});
    // From afar only what stands open calls the eye, unless doors, windows and blinds are what is looked at.
    const least=!this.outer||this.outer(center,tangent)?.36:0;
    holder.userData.hush=()=>this.openingStates.get(opening.key)?.open||this.look?.openings?1:least;
    const frame=new T.LineBasicMaterial({color:FRAME,transparent:true,opacity:.95});
    const parts:OpeningParts={room:opening.room,opening,frame,leaves:[],covers:new Map(),bottom:0,top:0,swing:SWING[kind]};
    this.openingParts.set(opening.key,parts);
    // A door has one leaf, a window or a French window two when it is wide enough.
    const hinges=kind==='door'||width<.75?[-half]:[-half,half],leafWidth=width/hinges.length;
    if(!this.walls){
      // Lowered walls: a bright mark across the wall, and the quarter circle each leaf of a door or a French window sweeps.
      const y=.045,mark=new T.Mesh(new T.BoxGeometry(width,.012,.16),new T.MeshBasicMaterial({color:kind==='door'?LEAF:GLASS,transparent:true,opacity:.75,depthWrite:false}));
      mark.position.y=y;holder.add(mark);this.fixture(mark,opening.key,opening.room,floor.id);
      if(kind!=='window')for(const hinge of hinges){
        const toward=hinge<0?1:-1,swing:number[][]=[[hinge,y,0],[hinge,y,into*leafWidth]];
        for(let k=0;k<12;k++)for(const angle of [k,k+1].map(n=>n/12*Math.PI/2))swing.push([hinge+toward*leafWidth*Math.cos(angle),y,into*leafWidth*Math.sin(angle)]);
        holder.add(strokes(swing,frame));
      }
      return;
    }
    const top=Math.max(.3,Math.min(opening.sill+opening.height,floor.height-.04)),bottom=Math.min(opening.sill,top-.25),height=top-bottom;
    parts.top=top;parts.bottom=bottom;
    // The frame has the thickness of its wall: drawn on both faces and joined by its reveals, so it reads as a solid opening.
    const depth=Math.min(.6,Math.max(.02,opening.thickness??(kind==='door'?.12:.1))),d=depth/2;
    const outline:number[][]=kind==='window'?[[-half,bottom],[half,bottom],[half,top],[-half,top],[-half,bottom]]:[[-half,0],[-half,top],[half,top],[half,0]];
    for(const z of [-d,d])holder.add(strokes(outline.flatMap((p,i)=>i?[[outline[i-1]![0]!,outline[i-1]![1]!,z],[p[0]!,p[1]!,z]]:[]),frame));
    holder.add(strokes(outline.flatMap(p=>[[p[0]!,p[1]!,-d],[p[0]!,p[1]!,d]]),frame));
    for(const hinge of hinges){
      const toward=hinge<0?1:-1,pivot=new T.Group();
      pivot.position.set(hinge,bottom,0);holder.add(pivot);
      const pane=new T.Mesh(new T.PlaneGeometry(leafWidth,height),new T.MeshBasicMaterial({color:kind==='door'?LEAF:GLASS,transparent:true,opacity:kind==='door'?.38:.15,side:T.DoubleSide,depthWrite:false}));
      pane.position.set(toward*leafWidth/2,height/2,0);pivot.add(pane);this.fixture(pane,opening.key,opening.room,floor.id);
      const x=toward*leafWidth;
      pivot.add(strokes([[0,0,0],[x,0,0],[x,0,0],[x,height,0],[x,height,0],[0,height,0],[0,height,0],[0,0,0]],new T.LineBasicMaterial({color:FRAME,transparent:true,opacity:.45})));
      // Turning by `sign` times its swing brings the leaf into the room, whichever side its hinge is on.
      parts.leaves.push({pivot,sign:-into*toward});
    }
    for(const {id,style} of opening.covers){
      const group=new T.Group();Object.assign(group.userData,{fixtureKey:opening.key,roomId:opening.room,floorId:floor.id,entityId:id});group.position.z=style==='outside'?-into*.1:style==='curtain'?into*.14:into*.1;holder.add(group);
      const color=style==='curtain'?CURTAIN:style==='inside'?BLIND:SHUTTER;
      parts.covers.set(id,{group,style,fill:new T.MeshBasicMaterial({color,transparent:true,opacity:style==='curtain'?.42:.4,side:T.DoubleSide,depthWrite:false}),lines:new T.LineBasicMaterial({color:style==='curtain'?0xfff1e0:0xf1f8ff,transparent:true,opacity:.55})});
    }
  }
  /** Redraws a cover hiding `closed` of its opening: a shutter or a blind comes down from the top, curtains close in from both sides. */
  private drawCover(parts:OpeningParts,cover:CoverParts,closed:number|undefined){this.hangCover(parts,cover,closed);this.fading(cover.group,[parts.room],1);}
  private hangCover(parts:OpeningParts,cover:CoverParts,closed:number|undefined){
    const old=new Set(cover.group.children);this.surfaces=this.surfaces.filter(object=>!old.has(object));this.solids=this.solids.filter(object=>!old.has(object));
    const register=(mesh:T.Mesh)=>this.fixture(mesh,String(cover.group.userData.fixtureKey),String(cover.group.userData.roomId),String(cover.group.userData.floorId),cover.group.userData.entityId as string|undefined);
    for(const child of [...cover.group.children]){if(child instanceof T.Mesh||child instanceof T.LineSegments)child.geometry.dispose();cover.group.remove(child);}
    if(closed===undefined||!this.walls)return;
    const {width}=parts.opening,{top,bottom}=parts;
    if(cover.style==='curtain'){
      // Gathered at the sides when open, meeting in the middle when closed; from above the opening to near the floor.
      const high=top+.08,low=Math.max(0,bottom-.15),each=.12+(width/2-.04)*closed,x0=width/2+.08,bends=this.hologram?8:1;
      // Kept as they hang without wind, to be moved from there.
      const hang=(object:T.Mesh|T.LineSegments,x:number,y:number)=>{if(this.hologram)object.userData.drape={rest:Float32Array.from(object.geometry.getAttribute('position').array),high,low,x,y};};
      for(const side of [-1,1]){
        const panel=new T.Mesh(new T.PlaneGeometry(each,high-low,this.hologram?6:1,this.hologram?8:1),cover.fill);
        panel.position.set(side*(x0-each/2),(high+low)/2,0);hang(panel,panel.position.x,panel.position.y);cover.group.add(panel);register(panel);
        const folds:number[][]=[];for(let x=.06;x<each;x+=.12)for(let k=0;k<bends;k++)folds.push([side*(x0-x),low+(high-low)*k/bends,0],[side*(x0-x),low+(high-low)*(k+1)/bends,0]);
        if(folds.length){const lines=strokes(folds,cover.lines);hang(lines,0,0);cover.group.add(lines);}
      }
      cover.group.add(strokes([[-x0-.04,high+.02,0],[x0+.04,high+.02,0]],cover.lines));
      return;
    }
    // A box at the top, then the apron coming down, its slats every 9 cm, and its bottom bar.
    const x=width/2+.03,drop=(top-bottom)*closed,low=top-drop;
    cover.group.add(strokes([[-x,top+.07,0],[x,top+.07,0],[-x,top+.07,0],[-x,top,0],[x,top+.07,0],[x,top,0]],cover.lines));
    if(drop<.01)return;
    const apron=new T.Mesh(new T.PlaneGeometry(2*x,drop),cover.fill);apron.position.set(0,top-drop/2,0);cover.group.add(apron);register(apron);
    const slats:number[][]=[];for(let y=top-.09;y>low+.02;y-=.09)slats.push([-x,y,0],[x,y,0]);
    slats.push([-x,low,0],[x,low,0],[-x,low,0],[-x,top,0],[x,low,0],[x,top,0]);
    cover.group.add(strokes(slats,cover.lines));
  }
  /** The light of the lamps on the walls of their room, brightest where a bulb hangs near. It follows the glow of the floor, whose uniforms it shares. */
  private addWash(group:T.Group,floor:SpatialFloor,room:SpatialFloor['rooms'][number],glow:RoomParts['glow']){
    const points=room.polygon,height=floor.height,at:number[]=[];
    points.forEach((a,i)=>{const b=points[(i+1)%points.length]!;at.push(a[0],0,a[1],b[0],0,b[1],b[0],height,b[1],a[0],0,a[1],b[0],height,b[1],a[0],height,a[1]);});
    const {strength,lampCount,lamps,levels,spreads,reach,tints}=glow.material.uniforms;
    const wash=new T.Mesh(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(at,3)),new T.ShaderMaterial({
      ...LIGHT,side:T.DoubleSide,forceSinglePass:true,defines:{MAX_LAMPS},
      uniforms:{strength:strength!,lampCount:lampCount!,lamps:lamps!,levels:levels!,spreads:spreads!,reach:reach!,tints:tints!,top:{value:height*.9}},
      vertexShader:'varying vec3 spot;void main(){spot=vec3(position.x,position.y,-position.z);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec3 spot;uniform float strength,reach,top;uniform int lampCount;uniform vec2 lamps[MAX_LAMPS];uniform float levels[MAX_LAMPS];uniform float spreads[MAX_LAMPS];uniform vec3 tints[MAX_LAMPS];
        void main(){vec3 c=vec3(0.);
          for(int i=0;i<MAX_LAMPS;i++){if(i>=lampCount)break;float flat_=length(spot.xz-lamps[i]),drop=spot.y-top,d2=flat_*flat_+drop*drop;
            c+=tints[i]*levels[i]*(1.-smoothstep(spreads[i]*reach-1.3,spreads[i]*reach,flat_))*(.34*exp(-d2*.42)+.3*exp(-d2*1.7));}
          gl_FragColor=vec4(c*min(1.,strength*1.5),1.);}`,
    }));
    wash.position.y=floor.elevation;wash.renderOrder=2;wash.raycast=()=>undefined;
    // Without a lamp lit there is nothing to draw.
    group.add(wash);glow.userData.wash=wash;this.fading(wash,[room.id]);
  }
  /** A television on its foot, turned towards the room, or a speaker standing on the floor; lit while on, glowing while playing. */
  private addMedia(group:T.Group,floor:SpatialFloor,media:SceneMedia){
    const holder=new T.Group();holder.position.set(media.at[0],floor.elevation,media.at[1]);holder.rotation.y=Math.atan2(media.facing[0],media.facing[1]);group.add(holder);this.holders.set(media.key,{object:holder,group,floor});
    const screen=new T.MeshBasicMaterial({color:0x08131f,transparent:true,opacity:.9,side:T.DoubleSide,depthWrite:false});
    const frame=new T.LineBasicMaterial({color:FRAME,transparent:true,opacity:.7});
    const parts:MediaParts={room:media.room,kind:media.kind,screen,frame};
    const body=(mesh:T.Mesh)=>this.fixture(mesh,media.key,media.room,floor.id);
    if(media.kind==='tv'){
      const [w,h,y]=[1.12,.64,1.12];
      const panel=body(new T.Mesh(new T.PlaneGeometry(w,h),screen));panel.position.set(0,y,0);holder.add(panel);
      holder.add(strokes([[-w/2,y-h/2,0],[w/2,y-h/2,0],[w/2,y-h/2,0],[w/2,y+h/2,0],[w/2,y+h/2,0],[-w/2,y+h/2,0],[-w/2,y+h/2,0],[-w/2,y-h/2,0],[0,0,-.05],[0,y-h/2,-.05],[-.22,0,-.05],[.22,0,-.05]],frame));
      const glow=this.pool(1.9,1.5,PLAYING,0);glow.position.set(0,.012,.75);holder.add(glow);parts.glow=glow;
    }else{
      const speaker=body(new T.Mesh(new T.CylinderGeometry(.12,.14,.95,24),screen));speaker.position.y=.475;holder.add(speaker);
      const rim:number[][]=[];for(let k=0;k<24;k++){const [a,b]=[k/24*2*Math.PI,(k+1)/24*2*Math.PI];for(const [r,y] of [[.12,.95],[.14,.004],[.124,.78]] as const)rim.push([r*Math.cos(a),y,r*Math.sin(a)],[r*Math.cos(b),y,r*Math.sin(b)]);if(k%4===0)rim.push([.12*Math.cos(a),.95,.12*Math.sin(a)],[.14*Math.cos(a),.004,.14*Math.sin(a)]);}
      holder.add(strokes(rim,frame));
      const rings=new T.Group();rings.position.y=.012;rings.visible=false;holder.add(rings);
      for(const [inner,opacity] of [[.3,.5],[.55,.28]] as const){const ring=new T.Mesh(new T.RingGeometry(inner,inner+.035,40),new T.MeshBasicMaterial({color:PLAYING,transparent:true,opacity,side:T.DoubleSide,depthWrite:false}));ring.rotation.x=-Math.PI/2;rings.add(ring);}
      parts.rings=rings;
    }
    // In the hologram the light of the floor stays behind the player instead of washing its picture out.
    if(this.hologram)holder.traverse(object=>{if(object!==parts.glow&&object.parent!==parts.rings)object.renderOrder=3;});
    this.mediaParts.set(media.key,parts);
  }
  /** A compact front-loading washer: enamel cabinet, dark porthole and a fabric marker rotating inside its drum. */
  private addLaundry(group:T.Group,floor:SpatialFloor,item:SceneLaundry){
    const root=new T.Group();root.position.set(item.at[0],floor.elevation+item.elevation,item.at[1]);root.rotation.y=item.rotation*Math.PI/180;root.scale.set(item.width/.62,item.height/.85,item.depth/.57);root.visible=this.laundryMode;group.add(root);this.holders.set(item.key,{object:root,group,floor});
    const enamel=new T.MeshBasicMaterial({color:item.kind==='dryer'?0xf0d8ac:0xd9e4e2,transparent:true,opacity:.98});
    const edge=new T.LineBasicMaterial({color:0xf0f7f4,transparent:true,opacity:.72});
    const cabinet=new T.Mesh(new T.BoxGeometry(.62,.82,.54),enamel);cabinet.position.y=.42;root.add(cabinet);this.fixture(cabinet,item.key,item.room,floor.id);
    const outline=new T.LineSegments(new T.EdgesGeometry(cabinet.geometry),edge);outline.position.copy(cabinet.position);root.add(outline);
    const panel=new T.Mesh(new T.BoxGeometry(.49,.1,.018),new T.MeshBasicMaterial({color:0x45595a}));panel.position.set(0,.73,.281);root.add(panel);
    const knob=new T.Mesh(new T.CylinderGeometry(.035,.035,.025,20),new T.MeshBasicMaterial({color:0xe9efec}));knob.rotation.x=Math.PI/2;knob.position.set(.18,.73,.306);root.add(knob);
    const lamp=new T.MeshBasicMaterial({color:item.running?0x7aefd0:0x8aa5a3});
    const indicator=new T.Mesh(new T.BoxGeometry(.12,.035,.02),lamp);indicator.position.set(-.12,.73,.305);root.add(indicator);
    const doorY=.43,doorZ=.286;
    const ring=new T.Mesh(new T.TorusGeometry(.21,.033,9,32),new T.MeshBasicMaterial({color:0xf3f7f4}));ring.position.set(0,doorY,doorZ);root.add(ring);
    const glass=new T.Mesh(new T.CircleGeometry(.184,32),new T.MeshBasicMaterial({color:0x17353e,transparent:true,opacity:.94,side:T.DoubleSide}));glass.position.set(0,doorY,doorZ-.01);root.add(glass);
    const drum=new T.Group();drum.position.set(0,doorY,doorZ+.006);root.add(drum);
    const disk=new T.Mesh(new T.CircleGeometry(.145,28),new T.MeshBasicMaterial({color:0x316d72,transparent:true,opacity:.82,side:T.DoubleSide}));drum.add(disk);
    const cloth=new T.Mesh(new T.CircleGeometry(.078,20),new T.MeshBasicMaterial({color:0xe7e1d1,side:T.DoubleSide}));cloth.position.set(.035,.035,.003);drum.add(cloth);
    const cloth2=new T.Mesh(new T.CircleGeometry(.055,20),new T.MeshBasicMaterial({color:0x9fcfc0,side:T.DoubleSide}));cloth2.position.set(-.065,-.045,.004);drum.add(cloth2);
    const spokes=new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([-.12,0,.005,.12,0,.005,0,-.12,.005,0,.12,.005],3)),edge);drum.add(spokes);
    for(const x of [-.2,.2]){const foot=new T.Mesh(new T.BoxGeometry(.08,.06,.1),new T.MeshBasicMaterial({color:0x607271}));foot.position.set(x,.02,0);root.add(foot);}
    this.laundryParts.set(item.key,{room:item.room,root,drum,lamp,running:item.running});
  }
  /** Furniture as quiet volumes of tinted glass with a fine edge: it tells the use of a room and lets its light come through. */
  private addFurniture(group:T.Group,floor:SpatialFloor,items:SceneFurniture[]){
    if(!items.length)return;
    const room=items[0]!.room,glow=this.rooms.get(room)?.glow.material.uniforms,ceiling=floor.elevation+(this.walls?floor.height*.9:2.2);
    const glass=(pieces:SceneFurniture[],ground:number)=>pieces.length?glassFurniture(pieces,ground,ceiling,this.hologram&&glow?glow as Parameters<typeof glassFurniture>[3]:undefined):[];
    const mine=this.arranging?.room===room&&dresses(this.arranging),chosen=mine?items.find(item=>item.id===this.arranging!.selected):undefined;
    if(chosen)this.arranger.clear();
    // The piece chosen stands apart, to move without drawing the others again.
    const others=items.filter(item=>item!==chosen),share=(pieces:SceneFurniture[],hush:number)=>glass(pieces,floor.elevation).map(object=>{object.userData.hush=hush;return object;});
    // From afar, a room is told by its large pieces; the others come as one enters it.
    const objects=[...share(others.filter(item=>LARGE.has(item.kind)),.34),...share(others.filter(item=>!LARGE.has(item.kind)),0),...(chosen?[this.arranger.seat(chosen,glass([{...chosen,at:[0,0],rotation:0}],0),floor.elevation,this.colors.selected)]:[])];
    group.add(...objects);this.furnished.set(room,{group,floor,items,objects});
  }
  /** The drum is the only continuously animated part, and runs only while a visible machine is active. */
  private spinLaundry=(time:number)=>{
    this.laundryFrame=0;
    if(!this.laundryMode||![...this.laundryParts.values()].some(part=>part.running))return;
    const delta=this.laundryAt?Math.min(48,time-this.laundryAt):16;this.laundryAt=time;
    for(const part of this.laundryParts.values())if(part.running)part.drum.rotation.z-=delta*.0022;
    this.renderer.render(this.scene,this.camera);
    this.laundryFrame=requestAnimationFrame(this.spinLaundry);
  };
  private scheduleLaundry(){
    if(this.laundryMode&&[...this.laundryParts.values()].some(part=>part.running)&&!this.laundryFrame)this.laundryFrame=requestAnimationFrame(this.spinLaundry);
    if((!this.laundryMode||![...this.laundryParts.values()].some(part=>part.running))&&this.laundryFrame){cancelAnimationFrame(this.laundryFrame);this.laundryFrame=0;this.laundryAt=0;}
  }
  /** The devices tracked in the rooms: a ring on the floor, and a stem up to the bubble the page draws. Whether any came, left or moved. */
  setBeacons(list:readonly SceneBeacon[],motion=true){
    if(motion===this.beaconMotion&&JSON.stringify(list)===JSON.stringify(this.beaconList))return false;
    this.beaconList=list;this.beaconMotion=motion;this.seatBeacons(true);return true;
  }
  /** Each beacon on its spot; one already on the plan glides there from the room it was in. */
  private seatBeacons(glide:boolean){
    const kept=new Set(this.beaconList.filter(b=>this.rooms.has(b.room)).map(b=>b.key)),calm=!this.beaconMotion||matchMedia('(prefers-reduced-motion: reduce)').matches,still=!glide||calm;
    for(const [key,{root}] of this.beacons)if(!kept.has(key)){this.dropBeacon(root);this.beacons.delete(key);}
    for(const {key,room,slot,count,color,opacity=1} of this.beaconList){
      const home=this.rooms.get(room);if(!home)continue;
      // Behind the name of the room as the plan opens, so its ring stays in sight; several stand in a row.
      const back=Math.min(home.radius*.42,1.2),side=(slot-(count-1)/2)*Math.min(home.radius/count,1.8);
      const to=home.anchor.clone().add(new T.Vector3(side-back,-.17,-side-back)),height=this.stacked?1:2.3,look=`${color} ${opacity} ${height}`,known=this.beacons.get(key);
      if(known&&known.look!==look){
        const {root,wave}=this.beaconBody(height,color,opacity);
        root.position.copy(known.root.position);this.dropBeacon(known.root);this.scene.add(root);Object.assign(known,{look,opacity,height,root,wave});
      }
      if(!known){
        const {root,wave}=this.beaconBody(height,color,opacity);
        root.position.copy(to);this.scene.add(root);this.beacons.set(key,{look,opacity,room,root,tip:new T.Vector3(),from:to.clone(),to,began:0,height,wave});
      }else{
        // Another change while it glides leaves it on its way.
        if(known.to.equals(to)&&!still)continue;
        known.from.copy(known.root.position);known.to=to;known.room=room;known.began=still?0:performance.now();
        if(still)known.root.position.copy(to);
      }
    }
    if(calm)for(const {wave} of this.beacons.values())wave.material.opacity=0;
    if(!this.beacons.size||calm){cancelAnimationFrame(this.beaconFrame);this.beaconFrame=0;}
    else if(!this.beaconFrame)this.beaconFrame=requestAnimationFrame(this.moveBeacons);
  }
  private beaconBody(height:number,tone:string,strength:number){
    const root=new T.Group(),color=new T.Color(tone).getHex();
    const ring=(inner:number,outer:number,opacity:number)=>{
      const mesh=new T.Mesh(new T.RingGeometry(inner,outer,40),new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,side:T.DoubleSide}));
      mesh.rotation.x=-Math.PI/2;mesh.position.y=.012;mesh.renderOrder=4;return mesh;
    };
    const pool=this.pool(1.9,1.9,color,.55*strength);pool.position.y=.01;pool.renderOrder=3;
    const stem=new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([0,0,0,0,height,0],3)),new T.LineBasicMaterial({color,transparent:true,opacity:.75*strength,depthWrite:false}));
    const wave=ring(.96,1,0);stem.renderOrder=4;root.add(pool,ring(.13,.18,.95*strength),wave,stem);
    return {root,wave};
  }
  private dropBeacon(root:T.Group){
    this.scene.remove(root);
    root.traverse(object=>{if(object instanceof T.Mesh||object instanceof T.LineSegments){object.geometry.dispose();(object.material as T.Material).dispose();}});
  }
  /** A slow wave on the floor round each device, drawn some twenty times a second; every frame while one goes to another room. */
  private moveBeacons=(now:number)=>{
    this.beaconFrame=0;let moving=false;
    if(!this.beacons.size)return;
    for(const beacon of this.beacons.values()){
      if(!beacon.began)continue;
      const t=Math.min(1,Math.max(0,(now-beacon.began)/1300)),k=t*t*(3-2*t);
      beacon.root.position.lerpVectors(beacon.from,beacon.to,k);
      if(t<1)moving=true;else beacon.began=0;
    }
    if(moving||now-this.beaconAt>=48){
      this.beaconAt=now;const t=now/2400%1;
      for(const {wave,opacity} of this.beacons.values()){wave.scale.setScalar(.2+t*.85);wave.material.opacity=.85*(1-t)*opacity;}
      // The bubbles only follow while something moves; the waves alone just draw the scene.
      if(moving||this.beaconGlide)this.render();else this.renderer.render(this.scene,this.camera);
      this.beaconGlide=moving;
    }
    this.beaconFrame=requestAnimationFrame(this.moveBeacons);
  };
  /**
   * The house alone on a resting screen: it draws back to where every side of it fits, and turns there, `speed` degrees a second,
   * rising and sinking a little. Undefined gives it back as it stood.
   */
  setDream(speed?:number){
    if(speed===undefined){
      const dream=this.dreaming;if(!dream)return;
      cancelAnimationFrame(this.dreamFrame);this.dreamFrame=0;this.dreaming=undefined;this.letters(true);this.flyToFrame(dream.home,1400);return;
    }
    this.hurry();
    if(this.dreaming){if(this.dreaming.speed!==speed){this.dreaming.speed=speed;this.wakeDream();}return;}
    if(this.camera.fov!==FILL_FOV)this.lens(FILL_FOV);
    const seen=new T.Spherical().setFromVector3(this.camera.position.clone().sub(this.controls.target)),back=this.aim??seen;
    this.stopTween();this.framed='';this.home=undefined;this.settled=false;
    this.dreaming={speed,home:back.phi<.2?{theta:.5,phi:.96}:{theta:back.theta,phi:back.phi},from:{target:this.controls.target.clone(),distance:seen.radius,phi:seen.phi},theta:seen.phi<.2?.5:seen.theta,age:0,passes:this.hologram&&this.walls&&!this.still&&this.formed===1};
    if(this.dreaming.passes&&!this.solid)this.pass();
    this.wakeDream();
  }
  private dreaming?:{speed:number;home:{theta:number;phi:number};from:{target:T.Vector3;distance:number;phi:number};theta:number;age:number;passes:boolean};
  private dreamFrame=0;
  private dreamAt=0;
  private orbitKey='';
  private orbit={y:0,distance:1};
  private wakeDream(){
    if(!this.dreaming)return;
    if(this.still){cancelAnimationFrame(this.dreamFrame);this.dreamFrame=0;this.dreaming.age=60;this.placeDream();return;}
    if(!this.dreamFrame){this.dreamAt=0;this.dreamFrame=requestAnimationFrame(this.dreamStep);}
  }
  /** Some thirty pictures a second: at this pace nobody sees more, and a screen on a wall stays cool. */
  private dreamStep=(now:number)=>{
    this.dreamFrame=0;const dream=this.dreaming;if(!dream)return;
    if(!this.dreamAt||now-this.dreamAt>=30){
      const dt=this.dreamAt?Math.min(.1,(now-this.dreamAt)/1000):.016;this.dreamAt=now;dream.age+=dt;
      dream.theta+=dream.speed*Math.PI/180*Math.min(1,dream.age/4)*dt;
      this.placeDream();
      if(!dream.speed&&dream.age>4)return;
    }
    this.dreamFrame=requestAnimationFrame(this.dreamStep);
  };
  private placeDream(){
    const dream=this.dreaming;if(!dream)return;
    // A flight started before the page fell asleep ends here.
    if(this.tween){const {theta}=dream;this.stopTween();dream.theta=theta;}
    const {y,distance}=this.turntable(),t=Math.min(1,dream.age/3.4),k=t*t*(3-2*t),{from}=dream,phi=DREAM_PHI+(dream.speed?DREAM_SWAY*Math.sin(dream.age*.09):0);
    this.controls.target.lerpVectors(from.target,this.center.clone().setY(this.center.y+y),k);
    this.camera.position.copy(this.controls.target).add(new T.Vector3().setFromSpherical(new T.Spherical(from.distance+(distance-from.distance)*k,from.phi+(phi-from.phi)*k,dream.theta)));
    this.letters(false);
    // Moving the camera draws the picture already.
    if(!this.controls.update())this.render();
  }
  /** The letters of the compass, away while the house rests: they would pass under the hour. */
  private letters(shown:boolean){for(const child of this.sunlit.children)if(child instanceof T.Sprite)child.visible=shown;}
  /** How near the camera may stand for the house to fit the room left to it from every side, and how high it looks. */
  private turntable(){
    const w=this.host.clientWidth,h=this.host.clientHeight,key=[w,h,this.taken,this.band.top,this.band.bottom,this.radius,this.center.toArray(),this.outline.length].join();
    if(key===this.orbitKey||!w||!h||!this.outline.length)return this.orbit;
    const k=Math.max(.15,(h-this.band.top-this.band.bottom)/h),wide=Math.max(.3,(w-this.taken)/(w*k)),slope=Math.tan(T.MathUtils.degToRad(FILL_FOV/2)),across=slope*(w/h)*wide;
    let best=Infinity,at=0;
    for(let step=-8;step<=8;step++){
      const y=step/20*this.radius;let need=0;
      for(const phi of [DREAM_PHI-DREAM_SWAY,DREAM_PHI+DREAM_SWAY])for(let turn=0;turn<36;turn++){
        const theta=turn/36*Math.PI*2,[st,ct,sp,cp]=[Math.sin(theta),Math.cos(theta),Math.sin(phi),Math.cos(phi)];
        for(const corner of this.outline){
          const dx=corner.x-this.center.x,dy=corner.y-this.center.y-y,dz=corner.z-this.center.z,flat=dx*st+dz*ct;
          need=Math.max(need,flat*sp+dy*cp+Math.max(Math.abs(dx*ct-dz*st)/across,Math.abs(dy*sp-flat*cp)/slope));
        }
      }
      // Where several heights do as well, the middle of the house stays in the middle of the room.
      if(need+Math.abs(y)*.01<best+Math.abs(at)*.01){best=need;at=y;}
    }
    this.orbitKey=key;this.orbit={y:at,distance:T.MathUtils.clamp(best*1.02,this.controls.minDistance,this.controls.maxDistance)};return this.orbit;
  }
  private spinFrame=0;
  private spinAt=0;
  private spinSpeed=0;
  /** Turns the camera round the house, `degrees` a second, until 0 stops it: the slow turn of a screensaver. */
  autoSpin(degrees:number){
    this.spinSpeed=degrees;
    if(degrees&&!this.spinFrame){this.spinAt=0;this.spinFrame=requestAnimationFrame(this.spinStep);}
    else if(!degrees&&this.spinFrame){cancelAnimationFrame(this.spinFrame);this.spinFrame=0;}
  }
  private spinStep=(time:number)=>{
    this.spinFrame=0;
    if(!this.spinSpeed)return;
    const delta=this.spinAt?Math.min(100,time-this.spinAt):16;this.spinAt=time;
    if(!this.tween&&!this.pointers.size){
      const offset=this.camera.position.clone().sub(this.controls.target).applyAxisAngle(UP,this.spinSpeed*Math.PI/180*delta/1000);
      this.camera.position.copy(this.controls.target).add(offset);this.controls.update();
    }
    this.spinFrame=requestAnimationFrame(this.spinStep);
  };
  setLaundryMode(enabled:boolean){
    if(this.laundryMode===enabled)return false;
    this.laundryMode=enabled;for(const part of this.laundryParts.values())part.root.visible=enabled;this.scheduleLaundry();this.render();return true;
  }
  /**
   * Doors and windows opened or closed and their covers drawn at their positions, players off, on or playing; whether that
   * changed anything (the plan is then drawn again).
   */
  fixtures(openings:ReadonlyMap<string,OpeningState>,media:ReadonlyMap<string,MediaState>,laundry:ReadonlyMap<string,LaundryState>=new Map()){
    this.openingStates=openings;this.mediaStates=media;this.laundryStates=laundry;
    const key=JSON.stringify([[...openings],[...media],[...laundry]]);
    if(key===this.fixtureKey)return false;
    this.applyFixtures();this.lightSun();
    return true;
  }
  private applyFixtures(){
    this.fixtureKey=JSON.stringify([[...this.openingStates],[...this.mediaStates],[...this.laundryStates]]);
    for(const [key,parts] of this.openingParts){
      const state=this.openingStates.get(key),open=!!state?.open;
      parts.frame.color.setHex(open?OPEN_FRAME:FRAME);
      for(const {pivot,sign} of parts.leaves)pivot.rotation.y=open?sign*parts.swing:0;
      for(const [id,cover] of parts.covers)this.drawCover(parts,cover,state?.covers[id]);
    }
    for(const [key,parts] of this.mediaParts){
      const state=this.mediaStates.get(key),playing=!!state?.playing,on=!!state?.on;
      const box=parts.kind!=='tv';parts.screen.color.setHex(playing?PLAYING:on?(box?0x8fd0ff:0x2f6d9c):box?0x6fb4e6:0x08131f);
      parts.screen.opacity=box?playing?.42:on?.24:.14:playing?.92:on?.85:.72;
      parts.frame.color.setHex(playing?0xf1fbff:FRAME);parts.frame.opacity=on?.95:.55;
      if(parts.glow)parts.glow.material.opacity=playing?.4:0;
      if(parts.rings)parts.rings.visible=playing;
      parts.playing=playing;if(this.hologram)this.showPicture(parts,playing?state?.art:undefined);
    }
    for(const [key,parts] of this.laundryParts){parts.running=!!this.laundryStates.get(key)?.running;parts.lamp.color.setHex(parts.running?0x7aefd0:0x8aa5a3);}
    this.scheduleLaundry();this.scheduleFlow();
  }
  /** The picture of what plays stands on the screen, and its colour lights the floor around the player. */
  private showPicture(parts:MediaParts,art?:string){
    const {screen}=parts;
    const dress=()=>{
      const tint=parts.tint??new T.Color(PLAYING);
      if(parts.kind==='tv'){
        const map=parts.playing?parts.picture??this.idlePicture():null;if(screen.map!==map){screen.map=map??null;screen.needsUpdate=true;}
        if(map){screen.color.setHex(0xffffff);screen.opacity=1;}
        if(parts.glow){parts.glow.material.setValues(LIGHT);parts.glow.material.color.copy(tint);parts.glow.material.opacity=parts.playing?.55:0;}
      }else if(parts.playing)screen.color.setHex(MUSIC);
      parts.rings?.children.forEach((ring,i)=>{const material=(ring as T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>).material;if(parts.kind==='tv')material.color.copy(tint).lerp(WHITE,.25);else material.color.setHex(MUSIC);material.opacity=i?.28:.5;ring.scale.setScalar(1);});
    };
    if(parts.art!==art){
      parts.art=art;
      const drop=()=>{const old=parts.picture;parts.picture=undefined;parts.tint=undefined;return old;};
      if(!art)drop()?.dispose();
      else{
        const image=new Image();if(/^https?:/.test(art))image.crossOrigin='anonymous';
        image.onload=()=>{
          if(parts.art!==art||![...this.mediaParts.values()].includes(parts))return;
          const read=pictureOf(image);drop()?.dispose();if(read){parts.picture=read.texture;parts.tint=read.tint;}
          dress();this.render();
        };
        // A picture this page may not read: the player keeps its own light.
        image.onerror=()=>{if(parts.art!==art)return;drop()?.dispose();dress();this.render();};
        image.src=art;
      }
    }
    dress();
  }
  /** What a screen shows while it plays something without a picture. */
  private idlePicture(){
    if(!this.idle){
      const canvas=document.createElement('canvas');canvas.width=64;canvas.height=36;const context=canvas.getContext('2d');if(!context)return undefined;
      const sky=context.createLinearGradient(0,0,64,36);sky.addColorStop(0,'#7fd0ff');sky.addColorStop(.55,'#3f63d8');sky.addColorStop(1,'#7a4bd0');context.fillStyle=sky;context.fillRect(0,0,64,36);
      this.idle=new T.CanvasTexture(canvas);this.idle.colorSpace=T.SRGBColorSpace;
    }
    return this.idle;
  }
  private idle?:T.CanvasTexture;
  /** The players of the room looked at from inside live: the light of the screen wavers, waves leave the speaker. */
  private playersMove(now:number){
    const t=now/1000;
    for(const parts of this.mediaParts.values()){
      if(!parts.playing||parts.room!==this.inner)continue;
      if(parts.glow)parts.glow.material.opacity=.5+.08*Math.sin(t*1.7)+.06*Math.sin(t*4.3+1)+.03*Math.sin(t*9.1);
      parts.rings?.children.forEach((ring,i)=>{const u=(t*.38+i*.5)%1;ring.scale.setScalar(.6+u*(i?1.6:2.9));(ring as T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>).material.opacity=.6*Math.min(1,u*6)*(1-u)**1.4;});
    }
  }
  /** The whole house of the hologram: drawn in points of light, its floors hiding what stands behind them. */
  private get solid(){return this.stacked&&this.hologram&&this.walls;}
  private addLevel({floor,segments:walls,openings=[],media=[],laundry=[],furniture=[]}:SceneLevel,stacked:boolean) {
    const group=new T.Group();this.group.add(group);
    this.addWalls(group,floor,walls);
    // The house overview keeps only the floor plates and shallow walls. Fixtures return inside a floor.
    if(!stacked){
      // Fixtures share the plan's metre scale and floor elevation; compressing their height distorts every proportion.
      // What stands in a room is known by it, to be put away while another one is looked at from inside.
      const within=(room:string,add:()=>void)=>{const from=group.children.length;add();for(const object of group.children.slice(from))this.fading(object,[room],1);};
      for(const opening of openings)within(opening.room,()=>this.addOpening(group,floor,opening));
      for(const item of media)within(item.room,()=>this.addMedia(group,floor,item));
      for(const item of laundry)within(item.room,()=>this.addLaundry(group,floor,item));
      for(const room of new Set(furniture.map(item=>item.room)))within(room,()=>this.addFurniture(group,floor,furniture.filter(item=>item.room===room)));
    }
    if(stacked)this.addStack(group,floor);
    if(this.solid)this.addStars(group,floor,walls,openings);
    return group;
  }
  private addWalls(group:T.Group,floor:SpatialFloor,segments:WallSegment[]) {
    const walls=this.walls;
    for(const room of floor.rooms) {
      const shape=new T.Shape(room.polygon.map(p=>new T.Vector2(p[0],-p[1])));
      const surface=new T.Mesh(new T.ShapeGeometry(shape),new T.MeshBasicMaterial({color:0x3496d1,transparent:true,opacity:.22,side:T.DoubleSide,depthWrite:false}));
      surface.rotation.x=-Math.PI/2;surface.position.y=floor.elevation;surface.userData.roomId=room.id;surface.userData.floorId=floor.id;group.add(surface);
      const bounds=new T.Box2().setFromPoints(room.polygon.map(p=>new T.Vector2(...p)));
      const center=bounds.getCenter(new T.Vector2());
      const size=bounds.getSize(new T.Vector2());
      // Keep the label and light source inside concave rooms, on the widest centre slice.
      const crossings:number[]=[];const y=center.y;
      room.polygon.forEach((a,i)=>{const b=room.polygon[(i+1)%room.polygon.length]!;if((a[1]>y)!==(b[1]>y))crossings.push(a[0]+(y-a[1])*(b[0]-a[0])/(b[1]-a[1]));});
      crossings.sort((a,b)=>a-b);let widest=0;
      for(let i=0;i+1<crossings.length;i+=2){const width=crossings[i+1]!-crossings[i]!;if(width>widest){widest=width;center.x=(crossings[i]!+crossings[i+1]!)/2;}}
      // Fade at every wall, including concave corners, within the exact floor polygon.
      const glow=new T.Mesh(surface.geometry.clone(),new T.ShaderMaterial({
        transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
        defines:{POINT_COUNT:room.polygon.length,...(this.hologram?{HOLOGRAM:1,MAX_LAMPS}:{})},
        uniforms:{tint:{value:new T.Color('#ffd080')},strength:{value:0},center:{value:new T.Vector2(center.x,-center.y)},extent:{value:new T.Vector2(Math.max(size.x,.01),Math.max(size.y,.01))},boundary:{value:room.polygon.map(p=>new T.Vector2(p[0],-p[1]))},feather:{value:Math.max(.01,Math.min(size.x,size.y)*.16)},...(this.hologram?{tints:{value:Array.from({length:MAX_LAMPS},()=>new T.Color('#ffd080'))},reach:{value:1},spreads:{value:new Array<number>(MAX_LAMPS).fill(1)},flow:{value:0},flowTint:{value:new T.Color('#ff8b5f')},clock:{value:0},wave:{value:0},waveTint:{value:new T.Color('#ffd9a0')},lampCount:{value:0},lamps:{value:Array.from({length:MAX_LAMPS},()=>new T.Vector2())},levels:{value:new Array<number>(MAX_LAMPS).fill(0)}}:{})},
        vertexShader:'varying vec2 spot; void main(){spot=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:`
          varying vec2 spot;
          uniform vec3 tint;
          uniform float strength;
          uniform vec2 center;
          uniform vec2 extent;
          uniform vec2 boundary[POINT_COUNT];
          uniform float feather;
          #ifdef HOLOGRAM
          uniform float flow;
          uniform vec3 flowTint;
          uniform float clock;
          uniform float wave;
          uniform vec3 waveTint;
          uniform int lampCount;
          uniform vec2 lamps[MAX_LAMPS];
          uniform float levels[MAX_LAMPS];
          uniform float spreads[MAX_LAMPS];
          uniform float reach;
          uniform vec3 tints[MAX_LAMPS];
          #endif
          void main(){
            float wallDistance=1000.;
            for(int i=0;i<POINT_COUNT;i++){
              vec2 a=boundary[i];
              vec2 b=boundary[(i+1)%POINT_COUNT];
              vec2 edge=b-a;
              float t=clamp(dot(spot-a,edge)/max(dot(edge,edge),.000001),0.,1.);
              wallDistance=min(wallDistance,length(spot-a-t*edge));
            }
            vec2 offset=(spot-center)/extent;
            float radius2=dot(offset,offset);
            float diffusion=exp(-5.*radius2);
            float core=exp(-22.*radius2);
            float edgeFade=smoothstep(0.,feather,wallDistance);
            float alpha=(.58*diffusion+.36*core)*edgeFade*strength;
            vec3 lightColor=mix(tint,vec3(1.),.08*core);
            #ifdef HOLOGRAM
            float front=0.;
            if(lampCount>0){
              // Each lamp lights around itself in its own colour: a clear heart, a pool, and what is left up to the walls.
              float sum=0.,heart=0.;vec3 mixed=vec3(0.);
              for(int i=0;i<MAX_LAMPS;i++){if(i>=lampCount)break;float d=length(spot-lamps[i]),far=spreads[i]*reach,edge=(d-far+.25)/.2;
                float reached=levels[i]*(1.-smoothstep(far-1.3,far,d)),near=exp(-d*d*5.),part=(.2*exp(-d*d*.22)+.46*exp(-d*d*1.1)+.55*near)*reached;
                sum+=part;mixed+=tints[i]*part;heart+=near*reached;
                // The bright line of the light on its way to the walls.
                front=max(front,levels[i]*(1.-spreads[i])*exp(-edge*edge));
              }
              alpha=(1.-exp(-sum*1.25))*mix(.35,1.,smoothstep(0.,.5,wallDistance))*min(1.,strength*1.5);
              vec3 own=mixed/max(sum,.0001);
              lightColor=mix(mix(own*own,own,.4),mix(own,vec3(1.),.5),min(1.,heart*.6));
            }
            // Heat and cool air come in along the walls, in slow bands that thin out towards the middle.
            float along=abs(flow);
            float bands=pow(.5+.5*sin(wallDistance*6.2-clock*1.6),3.);
            float breath=.86+.14*sin(clock*1.6);
            float air=along*smoothstep(0.,.3,wallDistance)*exp(-wallDistance*1.5)*(.42*breath+.34*bands);
            // A scene passing through: the room lights up as a whole, a little more along its walls.
            float passing=wave*(.16+.34*exp(-wallDistance*2.2));
            gl_FragColor=vec4(lightColor*alpha+tint*front*min(1.,strength*1.5)*1.1+mix(flowTint*flowTint,flowTint,.45)*air+waveTint*passing,1.);
            #else
            gl_FragColor=vec4(lightColor,alpha);
            #endif
          }
        `,
      }));
      if(this.hologram)glow.material.setValues(this.solid?SOFT:LIGHT);
      if(this.hologram&&this.walls&&!this.stacked)this.addWash(group,floor,room,glow);
      glow.rotation.x=-Math.PI/2;glow.position.y=floor.elevation+.008;glow.renderOrder=1;group.add(glow);
      this.rooms.set(room.id,{floor:floor.id,surface,glow,anchor:new T.Vector3(center.x,floor.elevation+.2,center.y),radius:Math.max(size.length()/2,1),outline:room,ceiling:floor.elevation+(this.walls?floor.height*.9:.35),bulbs:[]});
      this.fading(surface,[room.id],.97);this.fading(glow,[room.id],.97);
      this.surfaces.push(surface);this.solids.push(surface);
    }
    // Each wall once (a shared partition is not drawn twice), a pane of glass lit along its top and at its foot. No box outline:
    // the pieces of a wall, and walls meeting at a corner, join without seams. A curved wall is one piece following its curve,
    // so it has no facets either. Exterior walls are thicker and brighter, and the corners of the house stand out with a vertical line.
    const ends=new Map<string,{lines:T.LineBasicMaterial;rooms:string[];ahead?:()=>number;at:[number,number];direction:number}[]>();
    // In the hologram, rooms drawn with the thickness of their walls between them still have partitions, not outside walls.
    const outer=this.hologram&&walls&&!this.stacked?outerWalls(floor.rooms):undefined;this.outer=outer;
    const pieces=segments.flatMap(s=>{
      if(!outer||s.rooms.length>1)return [{...s,exterior:s.rooms.length===1,side:0}];
      if(s.path?.length){const k=Math.floor(s.path.length/2),line=[s.a,...s.path,s.b],from=line[k]!,to=line[k+2]!;const side=outer(line[k+1]!,[to[0]-from[0],to[1]-from[1]]);return [{...s,exterior:!!side,side}];}
      return outerRuns(s.a,s.b,outer).map(run=>({a:run.a,b:run.b,rooms:s.rooms,path:undefined,exterior:!!run.outer,side:run.outer}));
    });
    for(const {a,b,rooms,path,exterior,side} of pieces){
      const height=walls?floor.height:.035,thickness=exterior?.14:.07;
      const points=[a,...path??[],b],curved=points.length>2;
      const material=new T.MeshBasicMaterial({color:exterior?0x7cc4ff:0x6abaff,transparent:true,opacity:walls?(exterior?.1:.06):(exterior?.35:.2),depthWrite:false});
      const lines=new T.LineBasicMaterial({color:exterior?0xb5e2ff:0x94d5ff,transparent:true,depthWrite:false,opacity:exterior?.95:.6});
      let mesh:T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>;
      if(curved){
        mesh=new T.Mesh(wallGeometry(points,thickness,height),material);
        mesh.position.y=floor.elevation;
        // Along the middle of the wall, at its top and at its foot: the curve is drawn, not its chord.
        const rail=(y:number)=>points.flatMap((p,i)=>i?[points[i-1]![0],y,points[i-1]![1],p[0],y,p[1]]:[]);
        mesh.add(new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(walls?[...rail(height),...rail(0)]:rail(height),3)),lines));
      }else{
        const length=Math.hypot(b[0]-a[0],b[1]-a[1]),direction=Math.atan2(b[1]-a[1],b[0]-a[0]),x=length/2,y=height/2;
        mesh=new T.Mesh(new T.BoxGeometry(length,height,thickness),material);
        mesh.position.set((a[0]+b[0])/2,floor.elevation+height/2,(a[1]+b[1])/2);mesh.rotation.y=-direction;
        // In the wall's frame (x from a to b, y up), along its middle.
        mesh.add(new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(walls?[-x,y,0,x,y,0,-x,-y,0,x,-y,0]:[-x,y,0,x,y,0],3)),lines));
      }
      // From afar a partition is told by its line on the floor; its top and its pane, which would cross those of the others, go.
      if(outer&&!exterior){
        const drawn=mesh.children[0] as T.LineSegments,at=drawn.geometry.getAttribute('position'),half=at.count/2,cut=(from:number)=>new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(at.array.slice(from*3,(from+half)*3),3));
        const high=new T.LineSegments(cut(0),lines),low=new T.LineSegments(cut(half),lines),hush=(least:number)=>()=>least+(1-least)*Number(mesh.userData.lit??0);
        drawn.geometry.dispose();mesh.remove(drawn);mesh.add(high,low);mesh.userData.hush=hush(.1);high.userData.hush=hush(0);low.userData.hush=1;
      }
      // The walls behind the house, seen from inside, stand back from those in front.
      const ahead=side?this.ahead([(a[0]+b[0])/2,(a[1]+b[1])/2],[-(b[1]-a[1])*side,(b[0]-a[0])*side]):undefined;
      if(ahead)mesh.userData.hush=ahead;
      mesh.userData.floorId=floor.id;
      group.add(mesh);this.fading(mesh,rooms);this.wallParts.push({floor:floor.id,rooms,mesh,lines,exterior});this.solids.push(mesh);
      if(exterior&&walls)for(const [end,near] of [[a,points[1]!],[b,points.at(-2)!]] as const){
        const key=`${Math.round(end[0]*1000)},${Math.round(end[1]*1000)}`;
        // Where the wall leaves this end, so that a smooth join between two pieces gets no line.
        ends.set(key,[...ends.get(key)??[],{lines,rooms,ahead,at:[end[0],end[1]],direction:Math.atan2(near[1]-end[1],near[0]-end[0])}]);
      }
    }
    for(const meeting of ends.values()){
      const corner=meeting.find(w=>meeting.some(o=>Math.abs(Math.sin(o.direction-w.direction))>.17));
      if(!corner)continue;
      const [x,z]=corner.at,y=floor.elevation;
      const post=new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([x,y,z,x,y+floor.height,z],3)),corner.lines);
      if(corner.ahead)post.userData.hush=()=>Math.max(...meeting.map(w=>w.ahead?.()??1));
      this.fading(post,corner.rooms);group.add(post);
    }
  }
  /** A window of the whole house: a pane barely lit, and the light of its room at the windows once it is on. */
  private addPane(group:T.Group,floor:SpatialFloor,{key,center,tangent,width,sill,height,kind,room}:SceneOpening){
    const top=floor.elevation+Math.max(.3,Math.min(sill+height,floor.height-.04)),foot=floor.elevation+(kind==='window'?Math.min(sill,floor.height-.6):.02),half=width/2;
    const at=(x:number,y:number)=>[center[0]+tangent[0]*x,y,center[1]+tangent[1]*x],[a,b,c,d]=[at(-half,foot),at(half,foot),at(half,top),at(-half,top)] as [number[],number[],number[],number[]];
    const uniforms={tint:{value:new T.Color('#9fd2ff')},k:{value:.1}},pale=new T.Color('#9fd2ff');
    const pane=new T.Mesh(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([...a,...b,...c,...a,...c,...d],3)).setAttribute('up',new T.Float32BufferAttribute([0,0,1,0,1,1],1)),
      new T.ShaderMaterial({...SOFT,side:T.DoubleSide,forceSinglePass:true,uniforms,vertexShader:'attribute float up;varying float u;void main(){u=up;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float u;uniform vec3 tint;uniform float k;void main(){gl_FragColor=vec4(tint*k*(.65+.35*u),1.);}'}));
    const bars=kind!=='door'&&width>=.75?[...at(0,foot),...at(0,top)]:[],lines=new T.LineBasicMaterial({color:0xb5e2ff,transparent:true,opacity:.42,depthWrite:false});
    const frame=new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([...a,...b,...b,...c,...c,...d,...d,...a,...bars],3)),lines);
    pane.renderOrder=5.6;frame.renderOrder=6;pane.raycast=frame.raycast=()=>undefined;
    const opened=new T.Color(OPEN_FRAME);
    pane.onBeforeRender=()=>{
      const light=this.rooms.get(room)?.light,on=light?.on??0,open=!!this.openingStates.get(key)?.open;uniforms.tint.value.copy(pale);if(light)uniforms.tint.value.lerp(new T.Color(light.color),on);if(open)uniforms.tint.value.copy(opened);
      uniforms.k.value=this.shine*(open?.42:.1+(kind==='door'?.06:.44)*on);
      lines.color.setHex(0xb5e2ff);if(light)lines.color.lerp(uniforms.tint.value,.6*on);if(open)lines.color.copy(opened);
      lines.opacity=(open?1:kind==='door'?.5:.62+.3*on)*this.shine;
    };
    group.add(pane,frame);
  }
  /** The colour of a room while it is lit, `pale` while it is not, and how lit it is. */
  private tintOf(room:string,out:T.Color,pale:T.Color,most=1){const light=this.rooms.get(room)?.light,on=light?.on??0;out.copy(pale);if(light&&on)out.lerp(new T.Color(light.color),on*most);return on;}
  /** The walls of a floor in points of light, which come together as `arrival` says. `lone`: a floor seen from inside, its partitions too. */
  private addPoints(group:T.Group,floor:SpatialFloor,segments:WallSegment[],openings:readonly SceneOpening[],random:()=>number,lone=false){
    const low=floor.elevation,h=this.walls?floor.height:.1,high=low+h,pale=new T.Color('#9ccfff'),outer=wallPieces(segments,lone);
    const add=<O extends T.Object3D>(o:O,order:number)=>{o.renderOrder=order;o.raycast=()=>undefined;group.add(o);return o;};
    const span=(o:SceneOpening)=>[low+(o.kind==='window'?Math.min(o.sill,h-.6):0),low+Math.max(.3,Math.min(o.sill+o.height,h-.04))] as const;
    /** The windows along a piece of wall: from where to where, in metres from its first end. */
    const holes=(a:readonly number[],b:readonly number[])=>{const l=Math.hypot(b[0]!-a[0]!,b[1]!-a[1]!)||1,t=[(b[0]!-a[0]!)/l,(b[1]!-a[1]!)/l];return openings.flatMap(o=>{const dx=o.center[0]-a[0]!,dz=o.center[1]-a[1]!,s=dx*t[0]!+dz*t[1]!;return Math.abs(dx*t[1]!-dz*t[0]!)<.25&&s>-.1&&s<l+.1?[{from:s-o.width/2,to:s+o.width/2,foot:span(o)[0],top:span(o)[1]}]:[];});};
    const rank=this.shownLevels.map(l=>l.floor.elevation).sort((a,b)=>b-a),ground0=rank.at(-1)!;
    const cloud=(room:string,points:{p:number[];u:number;w:number;e?:number;stay?:number}[])=>{
      // To which side each point drifts while it is away from its place.
      const drift=points.flatMap(()=>[random()-.5,random()-.5,random()-.5]);
      const geometry=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(points.flatMap(p=>p.p),3)).setAttribute('up',new T.Float32BufferAttribute(points.map(p=>p.u),1)).setAttribute('edge',new T.Float32BufferAttribute(points.map(p=>p.e??0),1)).setAttribute('pane',new T.Float32BufferAttribute(points.map(p=>p.w),1))
        .setAttribute('stay',new T.Float32BufferAttribute(points.map(p=>p.stay??0),1)).setAttribute('seed',new T.Float32BufferAttribute(points.map(()=>random()),1)).setAttribute('drift',new T.Float32BufferAttribute(drift,3));
      for(const [order,k] of [[2,.2],[5.5,1]] as [number,number][]){
        const uniforms={behind:{value:order<5?1:0},least:{value:1.3},c:{value:new T.Color()},on:{value:0},k:{value:k},mid:{value:new T.Vector3()},wide:{value:10},way:{value:0},foot:{value:ground0},rise:{value:Math.max(1,Math.max(...this.shownLevels.map(l=>l.floor.elevation+l.floor.height))-ground0)},form:{value:1},dim:{value:0},...this.sky};
        const m=add(new T.Points(geometry,lightMaterial(`attribute float up,pane,seed,edge,stay;attribute vec3 drift;uniform float way,foot,rise,time,form,tall,on,wide,dim,wind,snow,shake,land,behind,least;varying float white;uniform vec3 mid;varying float a;
          void main(){
            // When each point sets off, and from where: a quiet rain of stars, walls rising from the ground, a wave across the house, or a mist.
            float high=clamp((position.y-foot)/rise,0.,1.),side=clamp((position.x-mid.x+position.z-mid.z)/(wide*2.3)+.5,0.,1.);
            float turn=way<.5?high*.5+seed*.5:way<1.5?high*.8+seed*.2:way<2.5?side*.84+seed*.16:seed,late=way<.5?1.:way<1.5?1.7:way<2.5?2.1:.55;
            float g=clamp(form*(1.+late)-turn*late,0.,1.);g=1.-(1.-g)*(1.-g)*(1.-g);
            vec3 from=way<.5?position+vec3(drift.x*.8,(.28+.3*seed)*wide,drift.z*.8):way<1.5?vec3(position.x+drift.x*.5,foot,position.z+drift.z*.5):way<2.5?position+drift*vec3(1.1,.5,1.1)+vec3(-.5,.5,-.5):position+drift*vec3(.95,.5,.95)*wide;
            vec3 at=mix(from,position,g);at+=sin(vec3(1.1,.8,.9)*time+seed*40.)*.06*(1.-g);
            // The wind carries some of the dust off; the thunder makes the house shiver.
            float gale=max(0.,wind-.4)*1.7,flown=step(.93,seed)*(1.-edge)*gale*g,t=fract(time*.16+seed*91.);at.x+=flown*t*t*7.+sin(time*2.6+position.y*2.+position.z)*.05*gale*g;at.y+=flown*t*.8;at+=sin(vec3(47.,53.,41.)*time+seed*200.)*.05*shake*g;
            vec4 mv=modelViewMatrix*vec4(at,1.);gl_Position=projectionMatrix*mv;
            // Away from the house, a point no longer hides behind its walls: what is missing would show their outline.
            gl_Position.z=mix(gl_Position.z,-.99*gl_Position.w,smoothstep(.02,.3,1.-g));
            // Settled, only the ranks of points stay, quiet; a soft light passes over them now and then, and one in twenty shines.
            float rest=smoothstep(.9,1.,form),kept=stay*rest,bright=kept*step(.95,seed);
            float crest=mod(time*2.2-(position.x+position.z)*.55-position.y*1.3,mix(34.,62.,kept));float band=exp(-crest*crest*mix(.5,.16,kept));
            float live=mix(.7+.3*sin(time*(1.1+seed*1.6)+seed*60.),.96+.04*sin(time*.8+seed*60.),kept),deep=(1.-kept)*clamp(abs(-mv.z+(modelViewMatrix*vec4(mid,1.)).z)/wide-.45,0.,1.);
            a=(mix(1.,.42,up)*live*mix(1.,.1+.72*on,pane)+band*mix(.28,.22,kept)*(1.-pane)+bright*(.35+.35*sin(time*.6+seed*900.)))/(1.+1.6*deep);
            // Unseen until it sets off, a little brighter on its way; the mist is there from the start.
            a=mix(step(2.5,way)*smoothstep(0.,.22,form)*.5*live,a,smoothstep(0.,.5,g))+4.*g*(1.-g)*(way<.5?.38:way<1.5?.32:way<2.5?.5:0.)*step(form,.999);
            float ring=length(position-mid)-land*8.;a+=exp(-ring*ring*.5)*exp(-land*1.1)*step(.0005,land)*.7*g+shake*.55*g;
            a*=mix(1.,mix(.09,.95,edge),dim)*(1.-flown*t)*mix(1.-rest,1.-rest*behind,stay);white=snow*step(.88,up)*g*(1.-behind);a+=white*(.1+.25*seed);
            gl_PointSize=max(mix(1.3,least,kept),(mix(.05+.022*seed+.008*band+.02*on*pane+.006*(1.-g)*seed,.05+.022*bright,kept)+.022*white*seed)*(1.+1.1*deep)*projectionMatrix[1][1]*tall*.5/-mv.z);if(a<.004)gl_Position=vec4(2.,2.,2.,1.);
          }`,
          'uniform vec3 c;uniform float k;varying float a,white;void main(){float d=length(gl_PointCoord-.5)*2.;float s=smoothstep(1.,.2,d);gl_FragColor=vec4(mix(mix(c,vec3(1.),.25*s),vec3(.93,.97,1.),min(1.,white))*a*k*s,1.);}',uniforms)),order);
        m.frustumCulled=false;m.userData.k=k;if(!lone)this.clouds.push(m);
        m.onBeforeRender=()=>{if(!m.userData.gone){uniforms.on.value=this.tintOf(room,uniforms.c.value,pale,.85);uniforms.mid.value.set(this.center.x,ground0+(this.center.y-ground0)*.8,this.center.z);uniforms.wide.value=this.radius*(.86+.2*this.restful);uniforms.least.value=.7*this.renderer.getPixelRatio()+1.3;uniforms.form.value=this.formed;uniforms.way.value=WAYS.indexOf(this.arrival);uniforms.dim.value=Math.min(1,Math.max(0,this.asleep*(rank.length*.8+.6)-rank.indexOf(low)*.8));uniforms.wide.value*=1-.22*this.restful;uniforms.k.value=k*this.dawn*(lone?this.thin:1);}(m.material as T.ShaderMaterial).uniformsNeedUpdate=true;};
      }
    };
    for(const {room,pieces} of outer){
      const points:{p:number[];u:number;w:number;e?:number;stay?:number}[]=[];
      for(const {a,b} of pieces){
        const l=Math.hypot(b[0]-a[0],b[1]-a[1]),gaps=holes(a,b),put=(s:number,y:number,edge=false)=>{const hole=!edge&&gaps.some(g=>s>g.from&&s<g.to&&y>g.foot&&y<g.top);points.push({p:[a[0]+(b[0]-a[0])*s/l,y,a[1]+(b[1]-a[1])*s/l],u:(y-low)/h,w:hole?1:0,e:edge?1:0});};
        const step=.135;for(let s=step/2;s<l;s+=step)for(let y=low+step/2;y<high;y+=step){const u=(y-low)/h;if(random()<1-.55*u)put(s+(random()-.5)*step*.9,y+(random()-.5)*step*.9);}
        // In ranks, evenly spread along the wall, none on a window nor against an edge.
        const wide=innerWidth<700?.5:.28,n=Math.max(1,Math.round(l/wide)),rows=Math.max(2,Math.round(h/wide));
        for(let i=0;i<n;i++)for(let j=0;j<rows;j++){const s=(i+.5)*l/n,y=low+(j+.5)*h/rows;if(!gaps.some(g=>s>g.from-.1&&s<g.to+.1&&y>g.foot-.1&&y<g.top+.1))points.push({p:[a[0]+(b[0]-a[0])*s/l,y,a[1]+(b[1]-a[1])*s/l],u:(y-low)/h,w:0,stay:1});}
        for(let s=0;s<=l;s+=.075){put(s,low,true);put(s,high,true);}
        for(let y=low;y<=high;y+=.075){put(0,y,true);}
        for(const g of gaps){for(let s=g.from;s<=g.to;s+=.06){put(s,g.top,true);put(s,g.foot,true);}for(let y=g.foot;y<=g.top;y+=.06){put(g.from,y,true);put(g.to,y,true);}for(let s=g.from+.05;s<g.to;s+=.09)for(let y=g.foot+.05;y<g.top;y+=.09)put(s+(random()-.5)*.05,y+(random()-.5)*.05);}
      }
      cloud(room,points);
    }
    for(const room of floor.rooms){const xs=room.polygon.map(p=>p[0]),zs=room.polygon.map(p=>p[1]),points:{p:number[];u:number;w:number}[]=[];for(let x=Math.min(...xs);x<Math.max(...xs);x+=.34)for(let z=Math.min(...zs);z<Math.max(...zs);z+=.34){const at:[number,number]=[x+random()*.34,z+random()*.34];if(insideRoom(room,at))points.push({p:[at[0],lone?low+.02:high,at[1]],u:lone?.3:.9,w:0});}if(points.length)cloud(room.id,points);}
  }
  /** A floor of the whole house, its walls in points of light. */
  private addStars(group:T.Group,floor:SpatialFloor,segments:WallSegment[],openings:readonly SceneOpening[]){
    const low=floor.elevation,h=floor.height,high=low+h,own=this.wallParts.filter(p=>p.floor===floor.id),pale=new T.Color('#9ccfff');
    const mask=new T.MeshBasicMaterial({colorWrite:false,transparent:true,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:2,polygonOffsetUnits:8});
    const add=<O extends T.Object3D>(o:O,order:number)=>{o.renderOrder=order;o.raycast=()=>undefined;group.add(o);return o;};
    for(const o of group.children)if(o instanceof T.LineSegments)o.renderOrder=6;
    own.forEach(p=>{const l=p.mesh.children[0] as T.LineSegments,n=l.geometry.getAttribute('position').count;p.mesh.userData.pane=0;p.mesh.userData.quiet=p.exterior?.86:.36;if(!p.exterior)l.geometry.setDrawRange(n/2,n/2);l.renderOrder=p.exterior?6:4.5;});
    const outer=wallPieces(segments);
    const faces:number[]=[];for(const {pieces} of outer)for(const {a,b} of pieces)faces.push(a[0],low,a[1],b[0],low,b[1],b[0],high,b[1],a[0],low,a[1],b[0],high,b[1],a[0],high,a[1]);
    add(new T.Mesh(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(faces,3)),mask),5);
    const roofs=floor.rooms.map(room=>({id:room.id,geometry:new T.ShapeGeometry(new T.Shape(room.polygon.map(p=>new T.Vector2(p[0],-p[1]))))}));
    for(const {geometry} of roofs){const m=add(new T.Mesh(geometry,mask),5);m.rotation.x=-Math.PI/2;m.position.y=high;}
    for(const parts of this.rooms.values())if(parts.floor===floor.id)parts.ceiling=low+.25;
    const random=scatterer(floor),ground0=Math.min(...this.shownLevels.map(l=>l.floor.elevation)),UP='attribute float up;varying float u;varying vec3 q;void main(){u=up;q=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
    this.addLiving(group,floor,openings,ground0,random);
    for(const {room,pieces} of outer){
      const at:number[]=[],ups:number[]=[];for(const {a,b} of pieces){at.push(a[0],low,a[1],b[0],low,b[1],b[0],high,b[1],a[0],low,a[1],b[0],high,b[1],a[0],high,a[1]);ups.push(0,0,1,0,1,1);}
      const uniforms={c:{value:new T.Color()},k:{value:0}},veil=add(new T.Mesh(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(at,3)).setAttribute('up',new T.Float32BufferAttribute(ups,1)),lightMaterial(UP,'uniform vec3 c;uniform float k;varying float u;varying vec3 q;void main(){gl_FragColor=vec4(c*k*(.2+.8*pow(1.-u,1.7)),1.);}',uniforms)),5.4);
      veil.onBeforeRender=()=>{const on=this.tintOf(room,uniforms.c.value,pale,.8);uniforms.k.value=this.shine*(.15+.05*on);(veil.material as T.ShaderMaterial).uniformsNeedUpdate=true;};
    }
    this.addPoints(group,floor,segments,openings,random);
    for(const o of openings)this.addPane(group,floor,o);
    this.assemble();
  }
  /** What the house tells with light: who comes and goes, the weather around it. */
  private addLiving(group:T.Group,floor:SpatialFloor,openings:readonly SceneOpening[],ground:number,random:()=>number){
    const low=floor.elevation,corner=floor.rooms[0]!.polygon[0]!,tiny=()=>new T.Box3(new T.Vector3(corner[0],low,corner[1]),new T.Vector3(corner[0],low,corner[1]));
    const add=(kind:'points'|'lines',data:Record<string,[number[],number]>,uniforms:Record<string,T.IUniform>,vertex:string,fragment:string,order:number,before:()=>boolean,through=false)=>{
      const geometry=new T.BufferGeometry();for(const [name,[list,size]] of Object.entries(data))geometry.setAttribute(name,new T.Float32BufferAttribute(list,size));geometry.boundingBox=tiny();
      const material=new T.ShaderMaterial({...LIGHT,depthTest:!through,uniforms:{...uniforms,...this.sky},vertexShader:'uniform float time,tall;'+vertex,fragmentShader:fragment}),o=kind==='points'?new T.Points(geometry,material):new T.LineSegments(geometry,material);
      o.frustumCulled=false;o.renderOrder=order;o.raycast=()=>undefined;group.add(o);
      const keep=o.onBeforeRender;void keep;o.onBeforeRender=()=>{if(!before())material.uniforms.k!.value=0;material.uniformsNeedUpdate=true;};
    };
    const DOT='varying float a;varying vec3 tone;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(tone*(smoothstep(1.,.1,d)*.7+exp(-d*d*14.)*.5)*a,1.);}',SIZE='*projectionMatrix[1][1]*tall*.5/-mv.z';
    if(low!==ground)return;
    const mid={value:new T.Vector3()},wide={value:10},place=()=>{mid.value.copy(this.center);mid.value.y=ground;wide.value=this.radius;};
    const cube=(n:number,ends=1)=>{const at:number[]=[],seed:number[]=[],end:number[]=[];for(let i=0;i<n;i++){const p=[random()*2-1,random(),random()*2-1],s=random();for(let e=0;e<ends;e++){at.push(...p);seed.push(s);end.push(e);}}return {position:[at,3],seed:[seed,1],end:[end,1]} as Record<string,[number[],number]>;};
    const ROUND='float r=length(position.xz);float rim=smoothstep(1.,.75,r);';
    // Snow and rain around the house; what falls behind it or into it is hidden by its walls.
    const snow={k:{value:0},wind:{value:0},mid,wide};add('points',cube(620),snow,'attribute float seed;uniform float k,wind,wide;uniform vec3 mid;varying float a;varying vec3 tone;void main(){'+ROUND+'float y=fract(position.y-time*(.035+.03*seed));vec3 at=mid+vec3(position.x+sin(time*.5+seed*50.)*.03+wind*(1.-y)*.4,y*1.15,position.z+cos(time*.4+seed*70.)*.03)*wide;vec4 mv=modelViewMatrix*vec4(at,1.);gl_Position=projectionMatrix*mv;a=k*rim*smoothstep(0.,.08,y)*smoothstep(1.,.8,y)*(.35+.5*seed);tone=vec3(.86,.94,1.);gl_PointSize=(.07+.08*seed)'+SIZE+';}',DOT,6.3,()=>{place();snow.wind.value=this.blown.wind;snow.k.value=this.blown.snow*this.lively;return this.blown.snow>.01;});
    const rain={k:{value:0},wind:{value:0},mid,wide};add('lines',cube(300,2),rain,'attribute float seed,end;uniform float k,wind,wide;uniform vec3 mid;varying float a;void main(){'+ROUND+'float y=fract(position.y-time*(.55+.25*seed))-end*.045;vec3 at=mid+vec3(position.x+wind*(1.-y)*.35,max(y,0.)*1.15,position.z)*wide;gl_Position=projectionMatrix*modelViewMatrix*vec4(at,1.);a=k*rim*(end>.5?.42:.04)*(.5+.5*seed);}','varying float a;void main(){gl_FragColor=vec4(vec3(.62,.82,1.)*a,1.);}',6.3,()=>{place();rain.wind.value=this.blown.wind;rain.k.value=this.blown.rain*this.lively;return this.blown.rain>.01;});
    const gust={k:{value:0},mid,wide};add('lines',cube(170,2),gust,'attribute float seed,end;uniform float k,wide;uniform vec3 mid;varying float a;void main(){float t=fract(position.x*.5+time*(.09+.09*seed));float x=(t*2.-1.)*1.15-end*(.05+.09*seed);vec3 at=mid+vec3(x,(.04+position.y*.75)+sin(x*4.+seed*30.)*.02,position.z+sin(x*2.+seed*9.)*.05)*wide;gl_Position=projectionMatrix*modelViewMatrix*vec4(at,1.);a=k*(end>.5?0.:.5)*smoothstep(0.,.15,t)*smoothstep(1.,.8,t)*(.3+.7*seed);}','varying float a;void main(){gl_FragColor=vec4(vec3(.66,.84,1.)*a,1.);}',6.3,()=>{place();const force=Math.max(0,this.blown.wind-.3)*1.4;gust.k.value=Math.min(1,force)*this.lively;return force>.01;});
    // Everybody at home has a star above the roof; coming home it falls from the sky, leaving it goes back there.
    const at:number[]=[],who:number[]=[];for(let p=0;p<STARS;p++)for(let i=0;i<70;i++){at.push(i/70,random()-.5,random()-.5);who.push(p);}
    const roof={value:0},people={k:{value:1},gone:{value:new Array<number>(STARS).fill(0)},seat:{value:new Array<number>(STARS).fill(0)},gap:{value:.6},mid,wide,roof};let was=0;
    const faces=Array.from({length:STARS},()=>{const face=new T.Sprite(new T.SpriteMaterial({transparent:true,opacity:0,depthTest:false,depthWrite:false,sizeAttenuation:false}));face.renderOrder=6.5;face.raycast=()=>undefined;face.visible=false;face.position.set(corner[0],low+.1,corner[1]);face.scale.setScalar(.0001);group.add(face);return face;});
    this.stand=()=>{
      place();roof.value=Math.max(...this.shownLevels.map(l=>l.floor.elevation+l.floor.height));
      const right=new T.Vector3().setFromMatrixColumn(this.camera.matrixWorld,0),home=new T.Vector3(mid.value.x,roof.value+.95,mid.value.z),p11=this.camera.projectionMatrix.elements[5]!,tall=this.host.clientHeight||1,depth=-home.clone().applyMatrix4(this.camera.matrixWorldInverse).z,px=2*depth/(p11*tall),size=innerWidth<700?22:26;
      people.gap.value=(size+8)*px;
      for(const [i,face] of faces.entries()){
        const guest=this.guests[i];face.position.copy(home).addScaledVector(right,(guest?.seat??0)*people.gap.value);face.scale.setScalar(size*2/(p11*tall));
        if(guest&&face.userData.name!==guest.name){face.userData.name=guest.name;face.material.map=this.initial(guest.name);face.material.needsUpdate=true;}
        face.material.opacity=guest?Math.max(0,(people.gone.value[i]!-.9)/.1)*this.shine*(this.dreaming||!this.filling?0:1):0;face.visible=face.material.opacity>.01;
      }
    };
    add('points',{position:[at,3],who:[who,1]},people,`attribute float who;uniform float k,wide,roof,gap,gone[${STARS}],seat[${STARS}];uniform vec3 mid;varying float a,head;varying vec3 tone;void main(){int n=int(who+.5);float p=gone[n];float t=clamp(p-position.x*.3*step(.0001,1.-p),0.,1.);vec3 right=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),up=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);vec3 home=vec3(mid.x,roof+.95,mid.z)+right*seat[n]*gap,sky=mid+(right*(.95+.12*who)+up*1.05)*wide,bend=mix(sky,home,.55)+up*wide*.14;vec3 at=mix(mix(sky,bend,t),mix(bend,home,t),t);at+=(right*position.y+up*position.z)*.22*position.x;vec4 mv=modelViewMatrix*vec4(at,1.);gl_Position=projectionMatrix*mv;head=step(position.x,.001);float moving=smoothstep(1.,.96,p);a=k*smoothstep(0.,.12,p)*(head>.5?.95*(1.-smoothstep(.93,1.,p)):moving*pow(1.-position.x,2.)*.6);tone=mix(vec3(.75,.88,1.),vec3(1.,.9,.7),head);gl_PointSize=(head>.5?.62:.12*(1.2-position.x))${SIZE};}`,'varying float a,head;varying vec3 tone;void main(){vec2 p=(gl_PointCoord-.5)*2.;float d=length(p),s=head>.5?(smoothstep(.24,.16,d)+exp(-d*d*7.)*.26)*smoothstep(1.,.5,d):smoothstep(1.,.1,d);gl_FragColor=vec4(tone*s*a,1.);}',6.4,()=>{
      place();roof.value=Math.max(...this.shownLevels.map(l=>l.floor.elevation+l.floor.height));
      const now=performance.now(),dt=Math.min(.1,was?(now-was)/1000:0),count=this.guests.filter(g=>g.home).length;was=now;let next=0;
      this.guests.forEach((guest,i)=>{
        const before=guest.at,goal=guest.home?1:0,place=guest.home?next++-(count-1)/2:guest.seat;
        guest.at=this.still?goal:goal>before?Math.min(1,before+dt/2.1):Math.max(goal,before-dt/4.2);
        // Those already there make room for who comes.
        guest.seat=this.still||!before?place:guest.seat+(place-guest.seat)*(1-Math.exp(-dt*3));
        if(guest.at===1&&before<1&&before>0)this.landed=now;
        const p=guest.at;people.gone.value[i]=goal?1-(1-p)**2.2:p*p*(3-2*p);people.seat.value[i]=guest.seat;
      });
      for(let i=this.guests.length;i<STARS;i++)people.gone.value[i]=0;
      people.k.value=this.filling?this.lively:0;return !!this.guests.length;});
  }
  private guests:{id:string;name:string;home:boolean;at:number;seat:number}[]=[];
  /** The people of the house, each with a star above the roof while at home. */
  setPeople(people:readonly HousePerson[]){
    const known=new Map(this.guests.map(g=>[g.id,g]));
    this.guests=people.slice(0,STARS).map(({id,name,home})=>{const kept=known.get(id);return {id,name,home,at:kept?.at??(home?1:0),seat:kept?.seat??0};});
    if(this.still&&this.solid){this.stand?.();this.render();this.stand?.();this.render();}
  }
  /** At night, once every lamp is out, the house sleeps: it dims slowly and keeps its outline. */
  setAsleep(asleep:boolean){if(asleep===this.sleeps)return;this.sleeps=asleep;if(this.still){this.asleep=asleep?1:0;this.render();}}
  private sleeps=false;
  /** Places what stands above the roof; the size of the initials never changes with the distance. */
  private stand?:()=>void;
  private initials=new Map<string,T.CanvasTexture>();
  private initial(name:string){
    let map=this.initials.get(name);if(map)return map;
    const canvas=document.createElement('canvas'),n=canvas.width=canvas.height=128,p=canvas.getContext('2d')!;
    p.beginPath();p.arc(n/2,n/2,n/2-5,0,7);p.fillStyle='rgba(8,30,52,.82)';p.fill();p.lineWidth=5.5;p.strokeStyle='#bfe1ff';p.stroke();
    p.fillStyle='#fff';p.font='600 58px Inter,"Segoe UI",system-ui,sans-serif';p.textAlign='center';p.textBaseline='alphabetic';p.fillText((Array.from(name.trim())[0]??'?').toLocaleUpperCase(),n/2,n/2+21);
    map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;this.initials.set(name,map);return map;
  }
  /** The weather as it settles on the house, when somebody last came home, and how much of all this shows. */
  private blown={wind:0,snow:0,rain:0,storm:0};private landed=0;private flashAt=0;private restful=0;private asleep=0;
  private get lively(){return Math.max(0,this.formed*3-2);}
  /** What stays of the glass and the lamps: nothing while the house is apart, little while it sleeps. */
  private get shine(){const come=this.solid?Math.min(1,Math.max(0,(this.formed-.8)/.2)):1;return (this.born?.seen??1)*come*come*(3-2*come)*Math.max(0,1-this.restful*2.6)*(1-.72*this.asleep);}
  /** On its way to the resting screen the house goes back to the stars for a moment, then gathers again. */
  private rest(dt:number){
    const passes=!!this.dreaming?.passes&&this.dreaming.age<PASSAGE,before=this.restful;this.restful=to(before,passes?1:0,dt/(passes?3.6:2.6));
    if(this.restful){this.formed=1-this.restful*this.restful*(3-2*this.restful);for(const parts of this.rooms.values())for(const bulb of parts.bulbs)bulb.visible=this.restful<.12;for(const {root} of this.beacons.values())root.visible=false;}
    else if(before){this.formed=1;for(const parts of this.rooms.values())for(const bulb of parts.bulbs)bulb.visible=true;for(const {root} of this.beacons.values())root.visible=true;}
  }
  /** The points of one floor, there only while it comes out of the stars or passes through them. */
  private gathered?:T.Group;private passFrame=0;
  private gather(){
    this.ungather();const group=this.gathered=new T.Group();
    for(const {floor,segments,openings=[]} of this.shownLevels)this.addPoints(group,floor,segments,openings,scatterer(floor),true);
    this.scene.add(group);
  }
  private ungather(){
    cancelAnimationFrame(this.passFrame);this.passFrame=0;const group=this.gathered;if(!group)return;
    this.gathered=undefined;group.removeFromParent();group.traverse(o=>{if(o instanceof T.Points){o.geometry.dispose();(o.material as T.Material).dispose();}});
    if(!this.solid&&!this.born&&this.restful){this.restful=0;this.formed=1;for(const parts of this.rooms.values())for(const bulb of parts.bulbs)bulb.visible=true;for(const {root} of this.beacons.values())root.visible=true;}
  }
  /** How much of those points shows: all of them away from the house, none once its glass stands. */
  private get thin(){return this.born?1-smooth(BIRTH.floor-.1,BIRTH.floor+1.1,this.born.age):smooth(0,.12,this.restful);}
  private pass(){
    this.gather();let last=0;
    const step=(now:number)=>{
      this.passFrame=0;this.breathe(now);this.rest(last?Math.min(.1,(now-last)/1000):.001);last=now;
      if(!this.restful&&!(this.dreaming?.passes&&this.dreaming.age<PASSAGE)){this.ungather();this.render();return;}
      // The turning house draws the picture itself.
      if(!this.dreamFrame&&!this.tween)this.render();
      this.passFrame=requestAnimationFrame(step);
    };
    this.passFrame=requestAnimationFrame(step);
  }
  /** Follows the weather, the night and the resting screen; says whether something still moves fast. */
  private follow(now:number,dt:number){
    const {blown,sky,air}=this;
    blown.wind=to(blown.wind,air?.wind??0,dt/2.5);blown.snow=to(blown.snow,air?.snow??0,dt/4);blown.rain=to(blown.rain,air?.rain??0,dt/2);blown.storm=to(blown.storm,air?.storm??0,dt);
    const before=[this.restful,this.asleep];this.asleep=to(this.asleep,this.sleeps?1:0,dt/4.6);
    if(blown.storm>.5&&now>this.flashAt+5200+2600*Math.sin(now))this.flashAt=now;
    const since=(now-this.flashAt)/1000,land=(now-this.landed)/1000;
    sky.wind.value=blown.wind;sky.snow.value=blown.snow;sky.shake.value=this.flashAt&&since<2?Math.exp(-since*2.6)*blown.storm:0;sky.land.value=this.landed&&land<4?Math.max(.001,land):0;
    this.rest(dt);
    return before[0]!==this.restful||before[1]!==this.asleep||sky.land.value>0||sky.shake.value>.02||blown.wind>.3||blown.rain>.05;
  }
  /** How far the points of the house have come together, 1 once they have; they live as long as the house is on screen. */
  private formed=1;private formFrame=0;private dawn=1;private clouds:T.Points[]=[];private dust:T.Points[]=[];private dustFrame=0;
  /** Shared by everything made of points: the time and the size of the picture. */
  private sky={time:{value:0},tall:{value:900},wind:{value:0},snow:{value:0},shake:{value:0},land:{value:0}};
  private breathe(now:number){
    this.sky.time.value=now/1000%5000;this.sky.tall.value=this.renderer.domElement.height;
  }
  private assemble(){
    if(this.formFrame)return;
    let began=0,long=2600,last=0,drawn=0,cost=0,checked=0,seen=true;this.formed=this.still?1:0;this.dawn=this.still?1:0;
    const step=(now:number)=>{
      this.formFrame=0;if(!this.solid){this.formed=this.dawn=1;return;}
      if(!began){began=now;long=this.born?COMING*1000:1900;}
      const t=(now-began)/long;if(!this.still){this.dawn=Math.min(1,t*4);this.formed=long>2000?Math.min(1,t):Math.min(1,.55+.45*(1-(1-Math.min(1,t))**2));}else this.formed=this.dawn=1;
      this.breathe(now);this.stand?.();const busy=this.follow(now,last?Math.min(.1,(now-last)/1000):0);last=now;
      // Scrolled out of sight, the house waits.
      if(now-checked>500){checked=now;const box=this.host.getBoundingClientRect();seen=box.width>0&&box.bottom>0&&box.top<innerHeight;}
      // At rest thirty pictures a second are enough, and fewer on a screen that takes long to draw one.
      if(seen&&!document.hidden&&(t<1.1||busy||now-drawn>=Math.max(30,Math.min(120,cost*2.5)))){const from=performance.now();if(t<1.1)this.render();else this.breatheDraw(now);cost+=(performance.now()-from-cost)*.1;drawn=now;}
      if(!this.still||t<1)this.formFrame=requestAnimationFrame(step);
    };
    this.formFrame=requestAnimationFrame(step);
  }
  private pouring?:T.Points;private pourFrame=0;private veil=1;private lastSpots?:Float32Array;
  private spotsOf(clouds:T.Points[]){const out:number[]=[];for(const m of clouds){if(m.userData.k<1)continue;const p=m.geometry.getAttribute('position').array;for(let i=0;i<p.length;i+=3)out.push(p[i]!,p[i+1]!,p[i+2]!);}return new Float32Array(out);}
  /** Places along the lines drawn now, in one room or on the whole floor, the long lines having more of them. */
  private along(id:string,count:number){
    const floor=this.shownLevels[0]?.floor,rooms=floor?.rooms.filter(r=>!id||r.id===id)??[],a=new T.Vector3(),b=new T.Vector3(),lines:number[]=[],sums:number[]=[];let total=0;this.group.updateMatrixWorld(true);
    const boxes=rooms.map(r=>{const xs=r.polygon.map(p=>p[0]),zs=r.polygon.map(p=>p[1]);return [Math.min(...xs)-.12,Math.max(...xs)+.12,Math.min(...zs)-.12,Math.max(...zs)+.12] as const;}),within=(p:T.Vector3)=>boxes.some(q=>p.x>q[0]&&p.x<q[1]&&p.z>q[2]&&p.z<q[3]);
    const low=floor?.elevation??0,high=low+(floor?.height??0)+.1;
    this.group.traverse(o=>{if(!(o instanceof T.LineSegments)||!o.visible)return;const at=o.geometry.getAttribute('position') as T.BufferAttribute|undefined,index=o.geometry.index,n=index?index.count:at?.count??0;if(!at)return;
      for(let i=0;i+1<n;i+=2){const j=index?index.getX(i):i,k=index?index.getX(i+1):i+1;a.fromBufferAttribute(at,j).applyMatrix4(o.matrixWorld);b.fromBufferAttribute(at,k).applyMatrix4(o.matrixWorld);if(!within(a)||!within(b)||a.y<low-.1||a.y>high||b.y>high)continue;const l=a.distanceTo(b);if(l<.01)continue;total+=Math.min(l,3);lines.push(a.x,a.y,a.z,b.x,b.y,b.z);sums.push(total);}});
    const out=new Float32Array(count*3);if(!sums.length)return undefined;
    for(let i=0;i<count;i++){const x=Math.random()*total;let lo=0,hi=sums.length-1;while(lo<hi){const m=(lo+hi)>>1;if(sums[m]!<x)lo=m+1;else hi=m;}const t=Math.random(),q=lo*6;for(let c=0;c<3;c++)out[i*3+c]=lines[q+c]!+(lines[q+3+c]!-lines[q+c]!)*t+(Math.random()-.5)*.02;}
    return out;
  }
  /** The light of what was shown flows to the lines of what comes, then the glass appears where it settled. */
  private pour(id:string,ms:number,fresh=false){
    if(this.still||this.dreaming)return;const count=innerWidth<700?5200:9000,to=this.along(id,count),from=fresh?this.lastSpots:this.lastTo??this.along('',count);this.stopPour();if(!to||!from?.length)return;this.lastTo=to;
    const start=new Float32Array(count*3),seed=new Float32Array(count),n=from.length/3;for(let i=0;i<count;i++){const k=Math.floor(Math.random()*n)*3;start[i*3]=from[k]!;start[i*3+1]=from[k+1]!;start[i*3+2]=from[k+2]!;seed[i]=Math.random();}
    const middle=new T.Vector3();for(let i=0;i<to.length;i+=3)middle.add(new T.Vector3(to[i]!,to[i+1]!,to[i+2]!));middle.multiplyScalar(3/to.length);
    const light=this.rooms.get(id)?.light,tone=new T.Color('#9ccfff');if(light&&light.on>.3)tone.lerp(new T.Color(light.color),.35);
    const uniforms={t:{value:0},tall:{value:900},mid:{value:middle},c:{value:tone}},cloud=new T.Points(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(start,3)).setAttribute('to',new T.BufferAttribute(to,3)).setAttribute('seed',new T.BufferAttribute(seed,1)),new T.ShaderMaterial({...LIGHT,uniforms,depthTest:false,
      vertexShader:'attribute vec3 to;attribute float seed;uniform float t,tall;uniform vec3 mid;varying float a,s;void main(){float g=clamp(t*1.75-seed*.55,0.,1.);g=g*g*(3.-2.*g);float w=(1.-g)*g*2.6;mat2 coil=mat2(cos(w),-sin(w),sin(w),cos(w));vec3 at=mix(position,to,g)-mid;at.xz=coil*at.xz;at+=mid;at.y+=sin(g*3.1416)*(.15+.9*seed);vec4 mv=modelViewMatrix*vec4(at,1.);gl_Position=projectionMatrix*mv;s=seed;a=smoothstep(0.,.1,t)*(1.-smoothstep(.72,1.,t))*(.5+.5*fract(seed*37.));gl_PointSize=clamp((.034+.03*seed)*projectionMatrix[1][1]*tall*.5/-mv.z,1.3,6.*tall/900.);}',
      fragmentShader:'uniform vec3 c;varying float a,s;void main(){float k=smoothstep(1.,.15,length(gl_PointCoord-.5)*2.);gl_FragColor=vec4(mix(mix(c,vec3(1.,.8,.52),step(.88,s)),vec3(1.),.3*k)*k*a,1.);}'}));
    cloud.frustumCulled=false;cloud.renderOrder=8;cloud.raycast=()=>undefined;this.scene.add(cloud);this.pouring=cloud;this.veil=fresh?0:1;let began=0;
    const ease=(x:number)=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x);};
    const step=(now:number)=>{began||=now;const t=Math.min(1,(now-began)/ms);uniforms.t.value=t;uniforms.tall.value=this.renderer.domElement.height;this.veil=Math.max(fresh?0:1-ease(t/.2),ease((t-.5)/.5));if(t>=1){this.stopPour();this.render();return;}if(!this.tween)this.render();this.pourFrame=requestAnimationFrame(step);};
    this.pourFrame=requestAnimationFrame(step);
  }
  private lastTo?:Float32Array;
  private stopPour(){cancelAnimationFrame(this.pourFrame);this.pourFrame=0;this.veil=1;const c=this.pouring;this.pouring=undefined;if(c){c.removeFromParent();c.geometry.dispose();(c.material as T.Material).dispose();}}
  /** The points of the whole house go back to the stars while a floor opens. */
  private scatter(points:T.Points[]){
    this.sweep();if(this.still){for(const m of points){m.geometry.dispose();(m.material as T.Material).dispose();}return;}
    this.dust=points;const began=performance.now();for(const m of points){m.userData.gone=true;this.scene.add(m);}
    const step=(now:number)=>{
      const t=(now-began)/420;if(t>=1){this.sweep();this.render();return;}
      this.breathe(now);for(const m of this.dust){const u=(m.material as T.ShaderMaterial).uniforms;u.form!.value=1-.2*t;u.k!.value=m.userData.k*(1-t)*(1-t);}
      this.render();this.dustFrame=requestAnimationFrame(step);
    };
    this.dustFrame=requestAnimationFrame(step);
  }
  private sweep(){cancelAnimationFrame(this.dustFrame);this.dustFrame=0;for(const m of this.dust){m.removeFromParent();m.geometry.dispose();(m.material as T.Material).dispose();}this.dust=[];}
  /** A floor of a stack: where it stands, to fly into it and to label it. */
  private addStack(group:T.Group,floor:SpatialFloor) {
    const box=new T.Box3().setFromObject(group),center=box.getCenter(new T.Vector3()),points=floor.rooms.flatMap(r=>r.polygon);
    const xs=points.map(p=>p[0]),zs=points.map(p=>p[1]),[x0,x1,z0,z1]=[Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs)];
    this.levels.set(floor.id,{center,radius:Math.max(box.getSize(new T.Vector3()).length()/2,2),corners:[[x0,z0],[x1,z0],[x1,z1],[x0,z1]].map(([x,z])=>new T.Vector3(x,center.y,z))});
  }
  /** Selected room in light, rooms with a light on in warm tones, the others muted while a room is selected or while `level`, a floor of a stack, is pointed at. */
  highlight(selected:string,ambient:ReadonlyMap<string,RoomAmbient>=new Map(),level='',openings=false) {
    const key=JSON.stringify([selected,level,openings,[...ambient],this.colors]);
    if(key===this.styled)return false;
    this.styled=key;
    const trace=this.filling&&this.hologram&&!this.steady&&!!selected,inner=trace?selected:'';
    if(inner!==this.inner){this.inner=inner;for(const id of ['',...this.rooms.keys()])if(!this.fades.has(id))this.fades.set(id,0);this.glide();}
    this.look={selected,ambient,level,openings};
    if(this.paint(0))this.glide();
    this.scheduleFlow();
    for(const {room,frame} of this.openingParts.values()){
      const floor=this.rooms.get(room)?.floor,muted=!trace&&(!!selected&&room!==selected||!!level&&floor!==level);
      frame.opacity=muted?.4:.95;
    }
    return true;
  }
  private look?:{selected:string;ambient:ReadonlyMap<string,RoomAmbient>;level:string;openings:boolean};
  /** Draws the light asked for, `dt` seconds further on its way: a lamp lit starts at its bulb and runs out to the walls. True while it moves. */
  private paint(dt:number):boolean{
    if(!this.look)return false;
    const {selected,ambient,level}=this.look,trace=this.filling&&this.hologram&&!!selected;let moving=false;
    const ease=(from:number,to:number)=>{if(from===to)return to;const next=to+(from-to)*Math.exp(-dt*(to>from?9:5));if(Math.abs(to-next)<.004)return to;moving=true;return next;};
    for(const [id,parts] of this.rooms){
      const {floor,surface,glow}=parts,held=!!this.born&&!this.born.lit.has(id),asked=ambient.get(id),state=held&&asked?{...asked,strength:0,flow:0,lamps:asked.lamps?.map(()=>0)}:asked,picked=id===selected,muted=!trace&&(!!selected&&!picked||!!level&&floor!==level);
      const goal=state?.strength??0,goals=this.hologram?(state?.lamps??[]).slice(0,MAX_LAMPS):[],before=parts.light;
      const tone=(i:number)=>new T.Color(state?.tints?.[i]??state?.color??'#ffd080');
      let light:RoomLight;
      // Only a lamp seen dark a moment ago runs out: the first look, another layer or a quiet page show the light as it is.
      if(!before||!goals.length||before.lamps.length!==goals.length||this.still)light={color:state?.color??'#ffd080',strength:goal,on:goal?1:0,lamps:goals.map((lamp,i)=>({level:lamp,on:lamp?1:0,spread:1,color:tone(i)}))};
      else{
        light=before;if(goal)light.color=state!.color;
        light.strength=ease(light.strength,goal);light.on=ease(light.on,goal?1:0);
        light.lamps.forEach((lamp,i)=>{
          const to=goals[i]!;
          // A lamp going out keeps its colour; one that changes slides to the new one.
          if(to>.01){const next=tone(i);if(lamp.level<.01){lamp.spread=0;lamp.color.copy(next);}else{lamp.color.lerp(next,1-Math.exp(-dt*7));if(Math.abs(lamp.color.r-next.r)+Math.abs(lamp.color.g-next.g)+Math.abs(lamp.color.b-next.b)<.01)lamp.color.copy(next);else moving=true;}}
          lamp.level=ease(lamp.level,to);lamp.on=ease(lamp.on,to?1:0);
          if(lamp.spread<1){lamp.spread=Math.min(1,lamp.spread+dt/SPREAD);if(lamp.spread<1)moving=true;}
        });
      }
      parts.light=light;
      surface.material.color.set(picked?this.colors.selected:this.colors.room).lerp(new T.Color(light.color),light.on);
      surface.material.opacity=T.MathUtils.lerp(picked?this.filling?.2:.3:muted?this.filling?.04:.1:this.filling?.11:.18,picked?.16:muted?.07:.1,light.on);
      const {tint,strength,flow,flowTint}=glow.material.uniforms;
      tint!.value.set(light.color);strength!.value=light.strength*(muted?.65:1);
      if(flow){flow.value=(state?.flow??0)*(muted?.65:1);if(state?.flowColor)flowTint!.value.set(state.flowColor);}
      this.dress(glow);
      if(this.hologram)this.hangLamps(id,parts,light,muted);
    }
    for(const {floor,rooms,mesh,lines,exterior} of this.wallParts){
      const picked=rooms.includes(selected),muted=!trace&&(!!selected&&!picked||!!level&&floor!==level);
      mesh.material.opacity=this.walls?(picked?.16:muted?.04:exterior?.1:.06):(picked?.55:muted?.15:exterior?.35:.2);
      mesh.material.color.setHex(exterior?0x7cc4ff:0x6abaff);
      lines.color.setHex(picked?0xf1fbff:exterior?0xb5e2ff:0x94d5ff);
      // In the hologram the walls of a lit room take some of its light, once it reaches them.
      let lit:RoomLight|undefined,most=0;
      if(this.hologram&&(!picked||trace))for(const id of picked?[selected]:rooms){const light=this.rooms.get(id)?.light;if(!light)continue;const share=light.on*(light.lamps.length?Math.min(1,Math.max(...light.lamps.map(lamp=>lamp.on*lamp.spread))*1.4):1);if(share>most){most=share;lit=light;}}
      if(lit){const warm=new T.Color(lit.color);lines.color.lerp(warm,.5*most);if(lit.lamps.length)mesh.material.color.lerp(warm,.45*most);}
      // From afar a partition is a thin line, brighter round a lit room.
      const strength=exterior?.95:T.MathUtils.lerp(.6,.36+.24*most,this.afar);mesh.userData.lit=most;
      lines.opacity=(picked?1:muted?.35:strength)*((mesh.userData.quiet as number)??1);if(mesh.userData.pane!==undefined)mesh.material.opacity*=mesh.userData.pane;
    }
    return moving;
  }
  /** One point of light under the ceiling for each lamp of a room, bright as the lamp is, a mere spark while it is off. */
  private hangLamps(id:string,parts:RoomParts,light:RoomLight,muted:boolean){
    const {lamps}=light,uniforms=parts.glow.material.uniforms;
    uniforms.lampCount!.value=lamps.length;
    if(parts.bulbs.length!==lamps.length){
      for(const bulb of parts.bulbs){bulb.material.dispose();bulb.removeFromParent();}
      const spots=lampSpots(parts.outline,lamps.length,[parts.anchor.x,parts.anchor.z]);
      parts.bulbs=spots.map(([x,z])=>{const bulb=new T.Sprite(new T.SpriteMaterial({map:this.haloTexture()??null,...(this.solid?SOFT:LIGHT)}));if(this.solid)bulb.material.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>','#include <fog_fragment>\ngl_FragColor.rgb*=gl_FragColor.a;');};bulb.position.set(x,parts.ceiling,z);bulb.renderOrder=this.solid?4:6;this.group.add(bulb);this.fading(bulb,[id]);return bulb;});
      spots.forEach(([x,z],i)=>(uniforms.lamps!.value as T.Vector2[])[i]!.set(x,-z));
      uniforms.reach!.value=1.3+Math.max(0,...spots.flatMap(([x,z])=>parts.outline.polygon.map(p=>Math.hypot(p[0]-x,p[1]-z))));
    }
    const most=Math.max(.01,...lamps.map(lamp=>lamp.level));
    lamps.forEach((lamp,i)=>{
      (uniforms.levels!.value as number[])[i]=lamp.level/most;
      (uniforms.tints!.value as T.Color[])[i]!.copy(lamp.color);
      (uniforms.spreads!.value as number[])[i]=1-(1-lamp.spread)**2.2;
      const bulb=parts.bulbs[i]!,{on}=lamp;
      bulb.material.color.set('#ffd9a0').lerp(lamp.color,on).lerp(WHITE,.45*on);
      bulb.material.opacity=T.MathUtils.lerp(.1,.55+.45*lamp.level,on)*(muted?.4:1)*(this.solid?.85:1);
      // The bulb flares as it lights, then settles.
      bulb.scale.setScalar((.2+.22*on+.5*lamp.level+.5*on*(1-lamp.spread)**2)*(this.solid?.5:1));
    });
  }
  /** A room without light, heat nor a scene passing has nothing to draw over its floor. */
  private dress(glow:RoomParts['glow']){const {strength,flow,wave}=glow.material.uniforms;const wash=glow.userData.wash as T.Object3D|undefined;if(wash)wash.visible=!!(strength?.value&&glow.material.uniforms.lampCount?.value);glow.visible=!!(strength?.value||flow?.value||wave?.value);}
  setFlowMotion(moving:boolean){if(moving!==this.flowMotion){this.flowMotion=moving;if(!moving)this.endBirth();else if(this.solid)this.assemble();this.scheduleFlow();this.wakeDream();}}
  /** The air moves only while a room of the hologram is heated or cooled, some twenty times a second. */
  private get flowing(){return this.hologram&&this.flowMotion&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&([...this.rooms.values()].some(r=>r.glow.material.uniforms.flow?.value)||!!this.inner&&[...this.mediaParts.values()].some(p=>p.playing&&p.room===this.inner)||!!this.weather&&(this.weather.moving||this.weather.blowing&&this.draped));}
  private scheduleFlow(){
    if(!this.flowing){cancelAnimationFrame(this.flowFrame);this.flowFrame=0;if(this.weather&&this.still)this.weather.set(this.air,true);}
    else if(!this.flowFrame)this.flowFrame=requestAnimationFrame(this.moveFlow);
  }
  private moveFlow=(now:number)=>{
    this.flowFrame=0;
    if(!this.flowing)return;
    if(now-this.flowAt>=48){
      const dt=Math.min(.1,(now-this.flowAt)/1000);this.flowAt=now;
      if(this.weather){this.weather.step(dt,this.renderer.domElement.height);if(this.weather.blowing)this.drapesMove(now/1000,this.weather.wind);}
      for(const {glow} of this.rooms.values())glow.material.uniforms.clock!.value=now/1000%(Math.PI*2/1.6*1000);
      this.playersMove(now);
      // The waves of the tracked devices already draw the scene as often.
      if(!this.beaconFrame&&!this.dreamFrame)this.renderer.render(this.scene,this.camera);
    }
    this.flowFrame=requestAnimationFrame(this.moveFlow);
  };
  /** A scene just ran: a ring leaves the middle of the house and each room it touched lights up as the ring reaches it. */
  playWave(rooms:readonly string[],color:string){
    const touched=rooms.filter(id=>this.rooms.has(id));
    if(!this.hologram||!this.flowMotion||!touched.length||matchMedia('(prefers-reduced-motion: reduce)').matches)return false;
    this.endWave();
    const from=this.center.clone(),away=(id:string)=>{const p=this.rooms.get(id)!.anchor;return Math.hypot(p.x-from.x,p.z-from.z);};
    const reach=Math.max(this.radius,...touched.map(away))*1.1;
    const ring=new T.Mesh(new T.RingGeometry(.99,1,128),new T.MeshBasicMaterial({color,side:T.DoubleSide,depthTest:false,...LIGHT}));
    ring.rotation.x=-Math.PI/2;ring.position.copy(from);ring.position.y=Math.min(...touched.map(id=>this.rooms.get(id)!.anchor.y))-.15;ring.scale.setScalar(.01);ring.renderOrder=8;this.scene.add(ring);
    for(const id of touched)this.rooms.get(id)!.glow.material.uniforms.waveTint?.value.set(color);
    this.wave={began:performance.now(),from,reach,rooms:new Map(touched.map(id=>[id,away(id)/reach*WAVE_MS])),ring};
    this.waveFrame=requestAnimationFrame(this.moveWave);
    return true;
  }
  private moveWave=(now:number)=>{
    const wave=this.wave;
    if(!wave)return;
    const passed=Math.max(0,now-wave.began),t=Math.min(1,passed/WAVE_MS);
    if(passed>=WAVE_MS+WAVE_GLOW){this.endWave();this.renderer.render(this.scene,this.camera);return;}
    wave.ring.scale.setScalar(Math.max(.01,t*wave.reach));wave.ring.material.opacity=.75*(1-t);
    // The rooms may have been drawn again since the scene ran: they are looked up each time.
    for(const [id,at] of wave.rooms){const u=(passed-at)/WAVE_GLOW,glow=this.rooms.get(id)?.glow,uniform=glow?.material.uniforms.wave;if(glow&&uniform){uniform.value=u<=0||u>=1?0:u<.2?u/.2:(1-(u-.2)/.8)**2;this.dress(glow);}}
    this.renderer.render(this.scene,this.camera);
    this.waveFrame=requestAnimationFrame(this.moveWave);
  };
  private endWave(){
    cancelAnimationFrame(this.waveFrame);this.waveFrame=0;
    if(!this.wave)return;
    for(const id of this.wave.rooms.keys()){const glow=this.rooms.get(id)?.glow,uniform=glow?.material.uniforms.wave;if(glow&&uniform){uniform.value=0;this.dress(glow);}}
    this.scene.remove(this.wave.ring);this.wave.ring.geometry.dispose();this.wave.ring.material.dispose();this.wave=undefined;
  }
  /** New colours for the room picked, the rooms at rest and the halo under the house; the rooms take them at the next highlight. */
  setColors(colors:{selected:string;room:string;house:string}){
    if(JSON.stringify(colors)===JSON.stringify(this.colors))return false;
    this.colors={...colors};this.houseHalo?.color.set(colors.house);
    return true;
  }
  /** In the Studio nothing leaves the picture: the other rooms stay as they are when one is chosen. */
  steady=false;
  /** Where points of the plan, `[x, height, y]`, are on the stage, in pixels. */
  screen(points:readonly (readonly [number,number,number])[]){
    const {clientWidth:w,clientHeight:h}=this.host;
    return points.map(([x,y,z])=>{const p=new T.Vector3(x,y,z).project(this.camera);return {x:(p.x+1)*w/2,y:(1-p.y)*h/2,visible:p.z>=-1&&p.z<=1};});
  }
  /** The point of the plan under the finger, at this height. */
  ground(x:number,y:number,height:number):Point|undefined{return this.arranger.under(x,y,height);}
  /** Brings a room to the centre, closer when the camera is far away. */
  focus(id:string){
    this.hurry();
    const room=this.rooms.get(id);if(!room)return;
    // A wide page shows the furniture of a room well enough from where the whole house is seen.
    if(this.steady&&this.host.clientWidth-this.taken>=620){if(this.framed)this.overview();return;}
    if(this.steady){
      const {theta,phi}=new T.Spherical().setFromVector3(this.camera.position.clone().sub(this.controls.target));
      if(!this.framed)this.home={theta,phi};
      this.framed=id;this.flyToFrame({theta,phi},700);return;
    }
    if(this.filling){
      const seen=new T.Spherical().setFromVector3(this.camera.position.clone().sub(this.controls.target));
      // Seen from above there is no side to come back to: the usual one then.
      if(!this.framed)this.home=seen.phi<.2?{theta:.5,phi:.96}:this.aim?{theta:this.aim.theta,phi:this.aim.phi}:{theta:seen.theta,phi:seen.phi};
      if(this.camera.fov!==FILL_FOV)this.lens(FILL_FOV);
      const away=room.anchor.clone().sub(this.center).divideScalar(Math.max(1,this.radius)),home=this.home??{theta:.5,phi:.96};
      if(!this.steady&&this.hologram&&this.walls&&this.framed!==id&&!this.stacked)this.pour(id,1650);
      this.framed=id;this.flyToFrame({theta:home.theta+T.MathUtils.clamp(away.x*.3-away.z*.26,-.4,.4),phi:.88},1050);return;
    }
    this.settled=false;
    const current=this.camera.position.distanceTo(this.controls.target);
    this.fly(room.anchor.clone().setY(room.anchor.y+.3),Math.min(current,Math.max(room.radius*3.6/Math.min(this.camera.aspect,1),3)*this.reach));
  }
  overview(){
    if(!this.steady&&this.framed&&this.hologram&&this.walls&&this.filling&&!this.stacked)this.pour('',1400);
    this.framed='';
    if(!this.filling){this.fly(this.center.clone(),this.fit());return;}
    const home=this.home;this.home=undefined;this.flyToFrame(home,900);
  }
  /** Where the house, or the room picked, fills the stage from this side, reached in one flight. */
  private flyToFrame(side?:{theta:number;phi:number},ms=900){
    const seen=new T.Spherical().setFromVector3(this.camera.position.clone().sub(this.controls.target));
    this.swing(this.framing(side??{theta:seen.theta,phi:seen.phi}),ms);this.settled=true;
  }
  /** The camera that frames the house, or the room picked, from a side; the one in use stays where it is. */
  private framing({theta,phi}:{theta:number;phi:number}){
    const from=this.camera.position.clone(),at=this.controls.target.clone(),turned=this.camera.quaternion.clone();
    this.camera.position.copy(at).add(new T.Vector3().setFromSpherical(new T.Spherical(1,phi,theta)));
    this.fillStage(false);
    const target=this.controls.target.clone(),distance=this.camera.position.distanceTo(target);
    this.controls.target.copy(at);this.camera.position.copy(from);this.camera.quaternion.copy(turned);this.camera.updateMatrixWorld();
    return {target,distance,theta,phi};
  }
  /** Flies onto one floor of a stack, framed as that floor alone is: the way into it. Resolves once there, or when a gesture cuts the flight short. */
  dive(id:string){
    return new Promise<void>(resolve=>{const level=this.levels.get(id);if(level)this.fly(level.center.clone(),this.span(level.radius),resolve);else resolve();});
  }
  /** Starts on one floor of a stack, framed as that floor alone is, and draws back to the view already set: the way out of it. */
  rise(id:string){
    const level=this.levels.get(id);if(!level)return;
    const target=this.controls.target.clone(),offset=this.camera.position.clone().sub(target);
    this.controls.target.copy(level.center);this.camera.position.copy(level.center).addScaledVector(offset.clone().normalize(),this.span(level.radius));this.controls.update();
    this.fly(target,offset.length());
  }
  /** The corners of a room, from its floor to the top of its walls. */
  private cornersOf(id:string){
    for(const {floor} of this.shownLevels){const room=floor.rooms.find(r=>r.id===id);if(room)return room.polygon.flatMap(([x,z])=>[new T.Vector3(x,floor.elevation,z),new T.Vector3(x,floor.elevation+(this.walls?floor.height:.1),z)]);}
    return undefined;
  }
  /** Where the settings of a room act, in pixels of the stage: its light under the ceiling, its air near the floor, its first cover. */
  spots(id:string){
    const floor=this.shownLevels.find(l=>l.floor.rooms.some(r=>r.id===id))?.floor,room=floor?.rooms.find(r=>r.id===id),anchor=this.rooms.get(id)?.anchor;
    if(!floor||!room||!anchor||this.stacked)return undefined;
    const {clientWidth:w,clientHeight:h}=this.host,height=this.walls?floor.height:.1,at=(x:number,y:number,z:number)=>{const p=new T.Vector3(x,floor.elevation+y,z).project(this.camera);return {x:(p.x+1)*w/2,y:(1-p.y)*h/2};};
    const corners=room.polygon.map(([x,z])=>at(anchor.x+(x-anchor.x)*.5,.05,anchor.z+(z-anchor.z)*.5)),opening=[...this.openingParts.values()].find(o=>o.room===id&&o.covers.size);
    const bulbs=this.rooms.get(id)?.bulbs??[],bulb=(bulbs.find(b=>b.material.opacity>.5)??bulbs[0])?.position;
    const things:Record<string,{x:number;y:number}>={},shown=[...this.openingParts.values()].filter(o=>o.room===id);
    for(const {opening:o,covers,bottom,top} of shown)for(const cover of covers.keys())things[cover]??=at(o.center[0],this.walls?bottom+(top-bottom)*.6:.05,o.center[1]);
    return {lamps:bulbs.map(b=>at(b.position.x,b.position.y-floor.elevation,b.position.z)),things,light:bulb?at(bulb.x,bulb.y-floor.elevation,bulb.z):at(anchor.x,height*.8,anchor.z),heat:corners.reduce((a,b)=>b.x+b.y*.4>a.x+a.y*.4?b:a),
      ...(opening?{cover:at(opening.opening.center[0],this.walls?opening.bottom+(opening.top-opening.bottom)*.6:.05,opening.opening.center[1])}:{})};
  }
  /** Comes as near as the outline of the house allows within the bands kept free, and puts it in their middle. */
  private fillStage(apply=true){
    const w=this.host.clientWidth,h=this.host.clientHeight,outline=this.cornersOf(this.framed)??this.outline;
    if(!this.filling||!outline.length||!w||!h)return;
    const k=Math.max(.15,(h-this.band.top-this.band.bottom)/h),wide=Math.max(.3,(w-this.taken)/(w*k)),slope=Math.tan(T.MathUtils.degToRad(this.camera.fov/2));
    const away=this.camera.position.clone().sub(this.controls.target).normalize(),target=this.center.clone(),right=new T.Vector3(),up=new T.Vector3(),point=new T.Vector3();
    let distance=this.fit();
    // Perspective moves the outline as the camera comes nearer: a few rounds settle both the distance and the middle.
    for(let i=0;i<14;i++){
      this.camera.position.copy(target).addScaledVector(away,distance);this.camera.lookAt(target);this.camera.updateMatrixWorld();this.camera.matrixWorldInverse.copy(this.camera.matrixWorld).invert();
      let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
      for(const corner of outline){point.copy(corner).applyMatrix4(this.camera.matrixWorldInverse);const depth=Math.max(.1,-point.z)*slope,x=point.x/depth/this.camera.aspect,y=point.y/depth;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}
      right.setFromMatrixColumn(this.camera.matrixWorld,0);up.setFromMatrixColumn(this.camera.matrixWorld,1);
      target.addScaledVector(right,(x0+x1)/2*distance*slope*this.camera.aspect).addScaledVector(up,(y0+y1)/2*distance*slope);
      distance=T.MathUtils.clamp(distance*Math.max((x1-x0)/2/wide,(y1-y0)/2),this.controls.minDistance,this.controls.maxDistance);
    }
    // A room keeps some of the house around it, more where the page has the space for it.
    if(this.framed)distance*=(w-this.taken)>560&&h>=620?1.34:1.06;
    this.controls.target.copy(target);this.camera.position.copy(target).addScaledVector(away,distance);if(apply)this.controls.update();
  }
  /** The sun over the hologram; undefined takes it away. Drawn again only when something it depends on moved. */
  setSun(sun?:PlanSun){this.sun=sun;this.lightSun();this.render();}
  private lightSun(){
    // Around a whole stack of floors the dome of the sun would cross them.
    const sun=this.hologram&&!this.stacked?this.sun:undefined;
    const key=sun?JSON.stringify([sun.now.elevation.toFixed(1),sun.now.azimuth.toFixed(1),sun.clear.toFixed(2),sun.north,this.walls,sun.letters,[...this.openingStates]]):'none';
    if(key===this.sunKey)return;
    this.sunKey=key;
    for(const child of [...this.sunlit.children] as (T.Mesh|T.Line|T.Sprite)[]){if(child instanceof T.Sprite)child.material.map?.dispose();else child.geometry.dispose();(child.material as T.Material).dispose();this.sunlit.remove(child);}
    if(!this.sunlit.parent)this.scene.add(this.sunlit);
    if(!sun)return;
    for(const letter of compass(sun,this.center,this.platform.radius,this.platform.ground)){this.fading(letter,[''],1);this.sunlit.add(letter);}
    if(this.stacked||!this.walls)return;
    for(const {floor,openings} of this.shownLevels)for(const o of openings??[]){
      const room=floor.rooms.find(r=>r.id===o.room);if(o.kind==='door'||!room)continue;
      // A cover whose position is unknown lets no light through, rather than light nobody sees.
      const covers=o.covers.map(c=>this.openingStates.get(o.key)?.covers[c.id]??1);
      for(const beam of sunBeam(sun,{...o,closed:Math.max(0,...covers)},room,floor.elevation)){beam.userData.room=o.room;this.fading(beam,[o.room],1);this.sunlit.add(beam);}
    }
  }
  /** How far the house has been turned, in radians. */
  get turnedBy(){return this.controls.getAzimuthalAngle();}
  /** Where a television or a speaker stands, in pixels of the stage. */
  mediaAt(key:string){
    const object=this.mediaParts.has(key)?this.holders.get(key)?.object:undefined;if(!object||this.stacked)return undefined;
    const box=new T.Box3().setFromObject(object),p=(box.isEmpty()?object.getWorldPosition(new T.Vector3()):box.getCenter(new T.Vector3())).project(this.camera);
    return {x:(p.x+1)*this.host.clientWidth/2,y:(1-p.y)*this.host.clientHeight/2};
  }
  /** Where each room of the plan stands on the stage, in pixels; nothing while the house takes shape. */
  anchors(){
    const {clientWidth:w,clientHeight:h}=this.host,out=new Map<string,{x:number;y:number}>();if(this.born||this.formed<.99)return out;
    for(const [key,parts] of this.rooms){const p=parts.anchor.clone().project(this.camera);if(p.z<1)out.set(key,{x:(p.x+1)*w/2,y:(1-p.y)*h/2});}
    return out;
  }
  /** The room whose floor or walls stand under a point of the window. */
  roomUnder(x:number,y:number){return this.hit(x,y,0,this.surfaces)?.object.userData.roomId as string|undefined;}
  reset(){this.framed='';this.stopTween();this.lens(this.filling?FILL_FOV:FOV);this.controls.target.copy(this.center);this.camera.position.copy(this.center).add((this.filling?new T.Vector3(.62,.9,1.13):new T.Vector3(.95,1.05,1.3)).normalize().multiplyScalar(this.fit()));this.controls.update();this.settled=true;this.fillStage();this.render();}
  /** Seen from above, as a plan: the narrow lens keeps each wall over its own footprint. */
  top(){this.framed='';this.stopTween();this.lens(TOP_FOV);this.controls.target.copy(this.center);this.camera.position.copy(this.center).add(new T.Vector3(0,this.radius*3.3/Math.min(this.camera.aspect,1)*this.reach,.001));this.controls.update();this.settled=true;this.fillStage();this.render();}
  /**
   * Hand: one finger or the left button moves the house, two fingers or the right button turn it. Orbit, the default:
   * one finger turns it, two fingers move it. Two fingers always pinch to zoom.
   */
  setHand(hand:boolean){
    this.controls.mouseButtons.LEFT=hand?T.MOUSE.PAN:T.MOUSE.ROTATE;this.controls.mouseButtons.RIGHT=hand?T.MOUSE.ROTATE:T.MOUSE.PAN;
    this.controls.touches.ONE=hand?T.TOUCH.PAN:T.TOUCH.ROTATE;this.controls.touches.TWO=hand?T.TOUCH.DOLLY_ROTATE:T.TOUCH.DOLLY_PAN;
  }
  zoom(factor:number){this.stopTween();this.settled=false;const offset=this.camera.position.clone().sub(this.controls.target);offset.multiplyScalar(factor).clampLength(this.controls.minDistance,this.controls.maxDistance);this.camera.position.copy(this.controls.target).add(offset);this.controls.update();this.render();}
  /** The camera as it stands, to be saved and framed again later. */
  view():CameraView{
    const target=this.controls.target.clone().sub(this.center).divideScalar(this.radius);
    const offset=this.camera.position.clone().sub(this.controls.target).divideScalar(this.radius);
    return {target:[target.x,target.y,target.z],offset:[offset.x,offset.y,offset.z],fov:this.camera.fov};
  }
  /** Frames the house as `view` framed it, whatever its centre and size are now. */
  show(view:CameraView){
    this.settled=false;this.stopTween();this.lens(view.fov);
    this.controls.target.copy(this.center).add(new T.Vector3(...view.target).multiplyScalar(this.radius));
    this.camera.position.copy(this.controls.target).add(new T.Vector3(...view.offset).multiplyScalar(this.radius).clampLength(this.controls.minDistance,this.controls.maxDistance));
    this.controls.update();this.render();
  }
  private held=0;private asked=false;
  /** Several changes at once make one picture, drawn when the last of them is in place. */
  batch(work:()=>void){this.held++;try{work();}finally{this.held--;if(!this.held&&this.asked){this.asked=false;this.render();}}}
  private seenFrom='';private seenAt=0;
  /** The house at rest breathes while nothing moves around it: the names stay where they are, only its picture is drawn again. */
  private breatheDraw(now:number){if(now-this.seenAt<1000&&this.seenFrom===this.eye())this.renderer.render(this.scene,this.camera);else this.render();}
  /** The page changed something: the names are placed again with the next picture, at once when the house draws none on its own. */
  refresh(){if(this.formFrame&&!this.still)this.seenFrom='';else this.render();}
  /** The names may have changed size or number: the next picture places them again. */
  stale(){this.seenFrom='';}
  private eye(){return `${this.host.clientWidth} ${this.host.clientHeight} ${this.camera.matrixWorldInverse.elements.join()} ${this.camera.projectionMatrix.elements.join()}`;}
  render=()=>{
    if(this.held){this.asked=true;return;}
    this.renderer.render(this.scene,this.camera);this.seenFrom=this.eye();this.seenAt=performance.now();
    const positions:Projection=new Map(),levels:LevelProjection=new Map();const {clientWidth:w,clientHeight:h}=this.host;
    if(this.levels.size)for(const [id,{center,corners}] of this.levels){
      const p=center.clone().project(this.camera),xs=corners.map(c=>(c.clone().project(this.camera).x+1)*w/2);
      levels.set(id,{x:(p.x+1)*w/2,y:(1-p.y)*h/2,left:Math.min(...xs),right:Math.max(...xs),visible:p.z>=-1&&p.z<=1});
    }
    else for(const [id,{anchor}] of this.rooms){const p=anchor.clone().project(this.camera);positions.set(id,{x:(p.x+1)*w/2,y:(1-p.y)*h/2,visible:p.z>=-1&&p.z<=1&&Math.abs(p.x)<.98&&Math.abs(p.y)<.95});}
    const anchor=this.fixtureAnchor?.clone().project(this.camera);
    const beacons:Projection=new Map();
    for(const [key,beacon] of this.beacons){
      const p=beacon.tip.copy(beacon.root.position).setY(beacon.root.position.y+beacon.height).project(this.camera);
      beacons.set(key,{x:(p.x+1)*w/2,y:(1-p.y)*h/2,visible:p.z>=-1&&p.z<=1&&Math.abs(p.x)<1&&Math.abs(p.y)<1});
    }
    this.project(positions,levels,anchor?{x:(anchor.x+1)*w/2,y:(1-anchor.y)*h/2,visible:anchor.z>=-1&&anchor.z<=1&&Math.abs(anchor.x)<=1&&Math.abs(anchor.y)<=1}:undefined,beacons);
  };
  dispose(){this.stopPour();this.sweep();this.ungather();cancelAnimationFrame(this.formFrame);this.formFrame=0;for(const map of this.initials.values())map.dispose();this.endWave();cancelAnimationFrame(this.bornFrame);this.born?.tell();this.born=undefined;cancelAnimationFrame(this.flowFrame);this.flowFrame=0;
    this.stopTween();cancelAnimationFrame(this.hover);cancelAnimationFrame(this.laundryFrame);cancelAnimationFrame(this.spinFrame);cancelAnimationFrame(this.dreamFrame);this.dreaming=undefined;cancelAnimationFrame(this.beaconFrame);cancelAnimationFrame(this.glideFrame);this.spinSpeed=0;this.observer.disconnect();this.controls.dispose();
    const canvas=this.renderer.domElement;
    for(const type of ['pointerdown','pointermove','pointerup','pointercancel'])this.host.removeEventListener(type,this.gate as EventListener,true);
    this.host.removeEventListener('wheel',this.wheelGate,true);
    window.removeEventListener('pointerup',this.release);window.removeEventListener('pointercancel',this.release);
    window.removeEventListener('pointerdown',this.above);window.removeEventListener('pointermove',this.track,true);window.removeEventListener('click',this.afterPinch,true);
    for(const type of ['pointerup','pointercancel'] as const)window.removeEventListener(type,this.unrest,true);
    for(const type of ['touchstart','touchmove'] as const)this.host.parentElement?.removeEventListener(type,this.hold);
    for(const type of ['touchstart','touchmove','touchend','touchcancel'] as const)canvas.removeEventListener(type,this.touch);
    canvas.removeEventListener('keydown',this.key);canvas.removeEventListener('pointerdown',this.pointerDown);canvas.removeEventListener('pointerup',this.pointerUp);canvas.removeEventListener('pointermove',this.hoverCursor);canvas.removeEventListener('pointerleave',this.leave);
    for(const {root} of this.beacons.values())this.dropBeacon(root);
    this.beacons.clear();this.clear();this.halo?.dispose();this.idle?.dispose();this.renderer.dispose();this.renderer.forceContextLoss();canvas.remove();
  }
}
