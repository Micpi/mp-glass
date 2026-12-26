import * as T from 'three';
import type { SpatialRoom } from '../../shared/spatial';

/** What the plan is told of the sun: its place now, its way over the day, what the clouds leave of it, and where north is. */
export interface PlanSun { now:{elevation:number;azimuth:number}; path:{elevation:number;azimuth:number}[]; clear:number; north?:number; /** North, east, south, west, as the language writes them. */ letters?:string }
const RAD=Math.PI/180;
/** From the house to the sun. `north` turns clockwise on the plan seen from above; unset, the south stands at its back, and only the way of the sun is drawn. */
export function sunVector(sun:{elevation:number;azimuth:number},north=180){
  const a=(north+sun.azimuth)*RAD,e=sun.elevation*RAD;
  return new T.Vector3(Math.sin(a)*Math.cos(e),Math.sin(e),-Math.cos(a)*Math.cos(e));
}
/** Its spot on a dome over the disc of the house; below the horizon the moon keeps the same way, above the plan. */
export function sunSpot(sun:{elevation:number;azimuth:number},north:number|undefined,center:T.Vector3,radius:number,ground:number){
  const v=sunVector(sun,north);return new T.Vector3(center.x+v.x*radius,ground+Math.abs(v.y)*radius*.66,center.z+v.z*radius);
}
export function sunArc(sun:PlanSun,center:T.Vector3,radius:number,ground:number){
  const points=sun.path.filter(s=>s.elevation>=-.6).map(s=>sunSpot(s,sun.north,center,radius,ground));
  if(points.length<2)return undefined;
  const line=new T.Line(new T.BufferGeometry().setFromPoints(points),new T.LineDashedMaterial({color:0xffd98a,transparent:true,opacity:.5,dashSize:radius*.019,gapSize:radius*.014,depthWrite:false}));
  line.computeLineDistances();return line;
}
/** The four directions around the disc of the house, once north is known. */
export function compass(sun:PlanSun,center:T.Vector3,radius:number,ground:number){
  if(sun.north===undefined||!sun.letters)return [];
  return [...sun.letters].slice(0,4).flatMap((letter,i)=>{
    const canvas=document.createElement('canvas');canvas.width=canvas.height=64;const g=canvas.getContext('2d');if(!g)return [];
    g.font='600 40px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#cfeaff';g.fillText(letter,32,34);
    const sprite=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(canvas),transparent:true,opacity:.8,depthWrite:false,sizeAttenuation:false})),v=sunVector({elevation:0,azimuth:i*90},sun.north);
    sprite.scale.setScalar(.026);sprite.position.set(center.x+v.x*radius*1.12,ground+.1,center.z+v.z*radius*1.12);sprite.userData.letter=letter;return [sprite];
  });
}
/** Light only adds to what is behind it, so it never veils the photo. */
const additive={transparent:true,depthWrite:false,blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.SrcAlphaFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor} as const;
export interface SunWindow { center:readonly [number,number]; tangent:readonly [number,number]; inward:readonly [number,number]; width:number; height:number; sill:number; closed:number }
/** The sun through a window: a shaft of light and the patch it leaves on the floor, cut at the walls of the room and by its shutters. */
export function sunBeam(sun:PlanSun,o:SunWindow,room:SpatialRoom,ground:number){
  const e=sun.now.elevation;if(e<.8||sun.clear<.04||sun.north===undefined)return [];
  const d=sunVector(sun.now,sun.north),face=-(d.x*o.inward[0]+d.z*o.inward[1]);if(face<.04)return [];
  const top=o.sill+o.height,high=top-o.height*o.closed;if(high-o.sill<.06)return [];
  const xs=room.polygon.map(p=>p[0]),zs=room.polygon.map(p=>p[1]),bx=Math.min(...xs),ex=Math.max(...xs),bz=Math.min(...zs),ez=Math.max(...zs),half=o.width/2-.04;
  const corner=(s:number,y:number)=>new T.Vector3(o.center[0]+o.tangent[0]*s,y,o.center[1]+o.tangent[1]*s),quad=[corner(-half,o.sill),corner(half,o.sill),corner(half,high),corner(-half,high)];
  const land=quad.map(q=>q.clone().addScaledVector(d,-q.y/d.y)),end=quad.map(q=>{let s=q.y/d.y;if(d.x>1e-4)s=Math.min(s,(q.x-bx)/d.x);if(d.x<-1e-4)s=Math.min(s,(q.x-ex)/d.x);if(d.z>1e-4)s=Math.min(s,(q.z-bz)/d.z);if(d.z<-1e-4)s=Math.min(s,(q.z-ez)/d.z);return q.clone().addScaledVector(d,-Math.max(0,s));});
  let patch=land.map(p=>[p.x,p.z] as [number,number]);
  for(const [axis,value,keep] of [[0,bx,1],[0,ex,-1],[1,bz,1],[1,ez,-1]] as const){
    const out:[number,number][]=[];
    patch.forEach((p,i)=>{const q=patch[(i+1)%patch.length]!,a=(p[axis]-value)*keep,b=(q[axis]-value)*keep;if(a>=0)out.push(p);if(a>=0!==b>=0){const t=a/(a-b);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]);}});
    patch=out;
  }
  const tone=new T.Color('#ff8f42').lerp(new T.Color('#ffcf86'),Math.min(1,e/26)),strength=Math.min(1,e/9)*sun.clear*Math.min(1,face*2.2+.25);
  const mesh=(positions:number[],colors:number[],order:number)=>{
    const m=new T.Mesh(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(positions,3)).setAttribute('color',new T.Float32BufferAttribute(colors,3)),new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,forceSinglePass:true,...additive}));
    m.renderOrder=order;m.position.y=ground;return m;
  };
  const found:T.Mesh[]=[];
  if(patch.length>2){const positions:number[]=[],colors:number[]=[],shade=tone.clone().multiplyScalar(.14*strength);for(let i=1;i+1<patch.length;i++)for(const p of [patch[0]!,patch[i]!,patch[i+1]!]){positions.push(p[0],.022,p[1]);colors.push(shade.r,shade.g,shade.b);}found.push(mesh(positions,colors,2));}
  const positions:number[]=[],colors:number[]=[],a=tone.clone().multiplyScalar(.028*strength),b=tone.clone().multiplyScalar(.005*strength);
  for(let i=0;i<4;i++){const j=(i+1)%4;for(const [p,c] of [[quad[i],a],[quad[j],a],[end[j],b],[quad[i],a],[end[j],b],[end[i],b]] as [T.Vector3,T.Color][]){positions.push(p.x,p.y,p.z);colors.push(c.r,c.g,c.b);}}
  found.push(mesh(positions,colors,5));return found;
}
