import * as T from 'three';
import { furnitureParts, type FurniturePart } from '../../shared/furniture';
import type { FurnitureKind, Point } from '../../shared/spatial';
import { MAX_LAMPS } from './lamps';

/** A piece of furniture to draw, its sizes known, in the metres of the plan. */
export interface GlassPiece { kind:FurnitureKind; at:Point; rotation:number; elevation:number; width:number; depth:number; height:number }
/** `round`: radius of its corners, in metres. `body`: how much of its matter shows, frosted for what is soft, clear for a pane. `line`: whether its edge is drawn. */
interface GlassPart extends FurniturePart { round:number; body:number; line:boolean }
const SOFT=new Set<FurnitureKind>(['bed','sofa','armchair']),SMOOTH=new Set<FurnitureKind>(['bath','toilet','basin','plant']);

/** The volumes of a piece of glass: those of the plan, with the cushions and the covers that make it soft. */
export function glassParts(item:Pick<GlassPiece,'kind'|'width'|'depth'|'height'>):GlassPart[]{
  const {kind,width:w,depth:d,height:h}=item;
  const box=(x0:number,x1:number,z0:number,z1:number,from:number,to:number,round:number,body=1):GlassPart=>({points:[[x0-w/2,z0-d/2],[x1-w/2,z0-d/2],[x1-w/2,z1-d/2],[x0-w/2,z1-d/2]],from:from*h,to:to*h,round,body,line:true});
  if(kind==='sofa'||kind==='armchair'){
    const arm=Math.min(.2,.16/w)*w,back=d*.2,inside=w-arm*2,seats=Math.max(1,Math.min(5,Math.round(inside/.75))),gap=.012;
    const cushions=Array.from({length:seats},(_,k)=>{const x0=arm+inside*k/seats+gap,x1=arm+inside*(k+1)/seats-gap;return [box(x0,x1,back+d*.14,d*.985,.36,.56,.07,1.2),box(x0,x1,back*.8,back+d*.16,.5,.94,.05,1.1)];}).flat();
    return [box(0,w,0,d,.08,.35,.08,.7),box(0,w,0,back,.35,.88,.06,.8),box(0,arm,0,d,.35,.7,.06,.8),box(w-arm,w,0,d,.35,.7,.06,.8),...cushions];
  }
  if(kind==='bed'){
    const pillows=w>=1.2?[[.06,.48],[.52,.94]]:[[.14,.86]];
    return [box(0,w,d*.02,d,.12,.45,.04,.6),box(0,w,0,Math.min(.08,d*.05),0,1.8,.03,.8),box(w*.015,w*.985,d*.04,d*.985,.46,.84,.09,1),
      box(0,w,d*.34,d*.995,.84,.95,.1,1.3),...pillows.map(([a,b])=>box(a!*w,b!*w,d*.07,d*.25,.86,1.12,.08,1.4))];
  }
  return furnitureParts(item).map(part=>{
    const xs=part.points.map(p=>p[0]),zs=part.points.map(p=>p[1]),least=Math.min(Math.max(...xs)-Math.min(...xs),Math.max(...zs)-Math.min(...zs));
    return {...part,round:SMOOTH.has(kind)?.09:.02,body:SOFT.has(kind)?1:.7,line:least>.09};
  });
}
/** The outline of a part seen from above with its corners rounded, and the way out of it at each point. */
export function rounded(points:readonly Point[],radius:number):{at:Point;out:Point}[]{
  const n=points.length,area=points.reduce((s,p,i)=>{const q=points[(i+1)%n]!;return s+p[0]*q[1]-q[0]*p[1];},0),turn=area>0?1:-1;
  const side=(i:number)=>{const a=points[(i+n)%n]!,b=points[(i+1+n)%n]!,length=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return {x:(b[0]-a[0])/length,z:(b[1]-a[1])/length,length};};
  const outward=(s:{x:number;z:number}):Point=>[s.z*turn,-s.x*turn],unit=(x:number,z:number):Point=>{const l=Math.hypot(x,z)||1;return [x/l,z/l];};
  return points.flatMap((p,i)=>{
    const before=side(i-1),after=side(i),a=outward(before),b=outward(after);
    if(n>6)return [{at:p,out:unit(a[0]+b[0],a[1]+b[1])}];
    const r=Math.min(radius,before.length*.45,after.length*.45),steps=r>.03?5:2;
    return Array.from({length:steps+1},(_,k)=>{
      const t=k/steps,u=1-t,from=[p[0]-before.x*r,p[1]-before.z*r],to=[p[0]+after.x*r,p[1]+after.z*r];
      return {at:[u*u*from[0]!+2*u*t*p[0]+t*t*to[0]!,u*u*from[1]!+2*u*t*p[1]+t*t*to[1]!] as Point,out:unit(a[0]*u+b[0]*t,a[1]*u+b[1]*t)};
    });
  });
}

/** The lamps of a room, as the light of its floor already knows them; none outside the hologram. */
type Lamps=Record<'strength'|'lampCount'|'lamps'|'levels'|'spreads'|'reach'|'tints',{value:unknown}>;
const LAMPS=`uniform float power,reach,top;uniform int lampCount;uniform vec2 lamps[MAX_LAMPS];uniform float levels[MAX_LAMPS];uniform float spreads[MAX_LAMPS];uniform vec3 tints[MAX_LAMPS];`;
const REACHED=`vec3 lamp=vec3(lamps[i].x,top,-lamps[i].y)-spot;float flat_=length(lamp.xz),here=levels[i]*min(1.,power*1.5)*(1.-smoothstep(spreads[i]*reach-1.3,spreads[i]*reach,flat_))*exp(-dot(lamp,lamp)*.1);`;
/** What is seen adds its light; its matter only holds back a little of what stands behind, so nothing turns milky. */
const GLASS={transparent:true,depthWrite:false,blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor} as const;

/** The furniture of one room in thin glass: its shade on the floor, its panes and its edges, lit by the lamps of that room. */
export function glassFurniture(items:readonly GlassPiece[],ground:number,ceiling:number,lamps?:Lamps):T.Object3D[]{
  const panes={position:[] as number[],normal:[] as number[],body:[] as number[]},edges:number[]=[],shade={position:[] as number[],across:[] as number[],size:[] as number[]};
  for(const item of items){
    const angle=item.rotation*Math.PI/180,cos=Math.cos(angle),sin=Math.sin(angle),foot=ground+item.elevation+.012;
    const place=([x,z]:readonly [number,number],y:number)=>[item.at[0]+x*cos-z*sin,foot+y,item.at[1]+x*sin+z*cos],way=([x,z]:Point,level:number,up:number)=>[(x*cos-z*sin)*level,up,(x*sin+z*cos)*level];
    for(const part of glassParts(item)){
      const ring=rounded(part.points,part.round),n=ring.length,tall=part.to-part.from,bevel=Math.min(part.round*.5+.006,tall*.45,.045);
      const inner=ring.map(({at,out}):Point=>[at[0]-out[0]*bevel,at[1]-out[1]*bevel]),middle:Point=[inner.reduce((s,p)=>s+p[0],0)/n,inner.reduce((s,p)=>s+p[1],0)/n];
      const vertex=(at:readonly [number,number],y:number,normal:number[])=>{panes.position.push(...place(at,y));panes.normal.push(...normal);panes.body.push(part.body);};
      const shoulder=part.to-bevel;
      for(let i=0;i<n;i++){
        const j=(i+1)%n,a=ring[i]!,b=ring[j]!,na=way(a.out,1,0),nb=way(b.out,1,0),ta=way(a.out,.3,.95),tb=way(b.out,.3,.95),up=[0,1,0];
        vertex(a.at,part.from,na);vertex(b.at,part.from,nb);vertex(b.at,shoulder,nb);vertex(a.at,part.from,na);vertex(b.at,shoulder,nb);vertex(a.at,shoulder,na);
        vertex(a.at,shoulder,na);vertex(b.at,shoulder,nb);vertex(inner[j]!,part.to,tb);vertex(a.at,shoulder,na);vertex(inner[j]!,part.to,tb);vertex(inner[i]!,part.to,ta);
        vertex(inner[i]!,part.to,ta);vertex(inner[j]!,part.to,tb);vertex(middle,part.to,up);
        if(part.line)edges.push(...place(inner[i]!,part.to),...place(inner[j]!,part.to));
      }
      // What has corners shows them; what is soft only has its curves.
      if(part.line&&part.points.length<=6&&part.round<.05&&tall>.2){
        const corner=(k:number)=>ring[(k%part.points.length)*(n/part.points.length)+1]!.at;
        part.points.forEach((_,k)=>edges.push(...place(corner(k),part.from),...place(corner(k),shoulder),...place(corner(k),part.from),...place(corner(k+1),part.from)));
      }
    }
    if(item.elevation<.3){
      const out=.22,x=item.width/2+out,z=item.depth/2+out;
      for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]] as const){shade.position.push(...place([u*x,v*z],-.004));shade.across.push(u*x,v*z);shade.size.push(item.width/2-.05,item.depth/2-.05);}
    }
  }
  const geometry=(attributes:Record<string,[number[],number]>)=>{const g=new T.BufferGeometry();for(const [name,[values,size]] of Object.entries(attributes))g.setAttribute(name,new T.Float32BufferAttribute(values,size));return g;};
  const off=<V>(value:V)=>({value}),lit={power:lamps?.strength??off(0),lampCount:lamps?.lampCount??off(0),lamps:lamps?.lamps??off(Array.from({length:MAX_LAMPS},()=>new T.Vector2())),levels:lamps?.levels??off(new Array<number>(MAX_LAMPS).fill(0)),spreads:lamps?.spreads??off(new Array<number>(MAX_LAMPS).fill(1)),reach:lamps?.reach??off(1),tints:lamps?.tints??off(Array.from({length:MAX_LAMPS},()=>new T.Color())),top:off(ceiling)};
  const shadow=new T.Mesh(geometry({position:[shade.position,3],across:[shade.across,2],size:[shade.size,2]}),new T.ShaderMaterial({
    ...GLASS,side:T.DoubleSide,uniforms:{strength:{value:1}},
    vertexShader:'attribute vec2 across,size;varying vec2 at,half_;void main(){at=across;half_=size;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'uniform float strength;varying vec2 at,half_;void main(){vec2 q=abs(at)-half_;float d=length(max(q,0.))+min(max(q.x,q.y),0.);gl_FragColor=vec4(0.,0.,0.,.34*(1.-smoothstep(-.12,.24,d))*strength);}',
  }));
  const mesh=new T.Mesh(geometry({position:[panes.position,3],normal:[panes.normal,3],body:[panes.body,1]}),new T.ShaderMaterial({
    ...GLASS,side:T.DoubleSide,forceSinglePass:true,defines:{MAX_LAMPS},uniforms:{...lit,strength:{value:1}},
    vertexShader:'attribute float body;varying vec3 spot,face;varying float matter;void main(){vec4 w=modelMatrix*vec4(position,1.);spot=w.xyz;face=mat3(modelMatrix)*normal;matter=body;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:`${LAMPS}uniform float strength;varying vec3 spot,face;varying float matter;
      void main(){
        vec3 v=normalize(cameraPosition-spot),n=normalize(face);float ahead=dot(n,v),front=step(0.,ahead);n*=ahead<0.?-1.:1.;
        float rim=pow(1.-abs(ahead),3.),up=max(0.,n.y);
        // Two slanted reflections, one wide and one thin, glide over the panes as the house turns.
        vec3 r=reflect(-v,n);float s=fract((spot.x-spot.z)*.42+spot.y*.5+(r.x+r.z)*.55);
        float sheen=smoothstep(0.,.05,s)*(1.-smoothstep(.17,.22,s))+.6*smoothstep(.27,.29,s)*(1.-smoothstep(.31,.33,s));
        vec3 warm=vec3(0.);
        for(int i=0;i<MAX_LAMPS;i++){if(i>=lampCount)break;${REACHED}
          vec3 l=normalize(lamp);float shine=pow(max(0.,dot(n,normalize(l+v))),36.);
          warm+=tints[i]*here*((.1+.34*max(0.,dot(n,l)))*matter+rim*.6+shine*.75+sheen*.16);}
        // Under a lamp the glass glows without burning out to a flat yellow.
        float most=max(warm.r,max(warm.g,warm.b));warm*=.54*(1.-exp(-most*1.5))/max(most,.001);
        vec3 light=vec3(.50,.76,1.)*(.035*matter+.05*up*matter+rim*.34+sheen*.055)+warm;
        float held=min(.6,(.13+.22*up)*matter+.12*rim);
        gl_FragColor=vec4(light+vec3(.03,.08,.14)*held,held)*mix(.4,1.,front)*strength;}`,
  }));
  const lines=new T.LineSegments(geometry({position:[edges,3]}),new T.ShaderMaterial({
    ...GLASS,defines:{MAX_LAMPS},uniforms:{...lit,strength:{value:1}},
    vertexShader:'varying vec3 spot;void main(){vec4 w=modelMatrix*vec4(position,1.);spot=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:`${LAMPS}uniform float strength;varying vec3 spot;void main(){vec3 warm=vec3(0.);for(int i=0;i<MAX_LAMPS;i++){if(i>=lampCount)break;${REACHED}warm+=tints[i]*here;}
      gl_FragColor=vec4(vec3(.62,.84,1.)*.36+warm*.6,.12)*strength;}`,
  }));
  shadow.renderOrder=1.5;mesh.renderOrder=2;lines.renderOrder=2.1;mesh.userData.furniture=true;
  for(const object of [shadow,mesh,lines])object.raycast=()=>undefined;
  return [shadow,mesh,lines];
}
