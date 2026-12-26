import * as T from 'three';
import type { WallSegment } from '../../shared/spatial';

/** A floor whose lines are drawn: where it stands, how high its walls are (0 when they are lowered). */
export interface BirthLevel { segments:readonly WallSegment[]; elevation:number; height:number }
/** Seconds: the line runs across the house at the foot of its walls, climbs them, then runs along their tops. */
const CROSS=1.05,CLIMB=.4,LATER=.65,PER_FLOOR=.16;
type Spot=[number,number,number];
/** A stroke from one point to another, drawn from the second `t0` to the second `t1`. */
export interface Stroke { a:Spot; b:Spot; t0:number; t1:number }
const smooth=(from:number,to:number,t:number)=>{const k=Math.min(1,Math.max(0,(t-from)/(to-from)));return k*k*(3-2*k);};

/** The strokes of a house, starting from the corner nearest to `eye`, and the second the last one ends. */
export function birthStrokes(levels:readonly BirthLevel[],eye:{x:number;z:number},ring?:{x:number;y:number;z:number;radius:number}):{strokes:Stroke[];end:number}{
  const strokes:Stroke[]=[],points=levels.flatMap(l=>l.segments.flatMap(s=>[s.a,s.b]));
  if(!points.length)return {strokes,end:0};
  const from=points.reduce((best,p)=>Math.hypot(p[0]-eye.x,p[1]-eye.z)<Math.hypot(best[0]-eye.x,best[1]-eye.z)?p:best);
  // Counted along the walls, not as the crow flies: the line then runs at the same pace on each of them.
  const away=(x:number,z:number)=>Math.abs(x-from[0])+Math.abs(z-from[1]),far=Math.max(.01,...points.map(p=>away(p[0],p[1])));
  levels.forEach(({segments,elevation:y,height},floor)=>{
    const at=(x:number,z:number)=>.15+floor*PER_FLOOR+away(x,z)/far*CROSS,posts=new Set<string>();
    for(const {a,b,path} of segments){
      const line=[a,...path??[],b];
      for(let i=1;i<line.length;i++){
        const [[ax,az],[bx,bz]]=[line[i-1]!,line[i]!],[t0,t1]=[at(ax,az),at(bx,bz)];
        strokes.push({a:[ax,y,az],b:[bx,y,bz],t0,t1});
        if(height)strokes.push({a:[ax,y+height,az],b:[bx,y+height,bz],t0:t0+LATER,t1:t1+LATER});
      }
      if(height)for(const [x,z] of [a,b]){
        const key=`${Math.round(x*100)},${Math.round(z*100)}`;if(posts.has(key))continue;posts.add(key);
        strokes.push({a:[x,y,z],b:[x,y+height,z],t0:at(x,z)+LATER-CLIMB,t1:at(x,z)+LATER});
      }
    }
  });
  if(ring){
    // The disc under the house closes from both sides at once.
    const start=Math.atan2(eye.z-ring.z,eye.x-ring.x),steps=72,spot=(k:number):Spot=>{const angle=start+k/steps*Math.PI;return [ring.x+Math.cos(angle)*ring.radius,ring.y,ring.z+Math.sin(angle)*ring.radius];};
    for(const way of [1,-1])for(let k=0;k<steps;k++)strokes.push({a:spot(way*k),b:spot(way*(k+1)),t0:k/steps*1.2,t1:(k+1)/steps*1.2});
  }
  return {strokes,end:Math.max(...strokes.map(s=>Math.max(s.t0,s.t1)))};
}

/** The house drawing itself in light: fine glowing strokes with a bright point at their head, which give way to the house itself. */
export class HouseBirth {
  readonly mesh:T.Mesh<T.BufferGeometry,T.ShaderMaterial>;
  /** Seconds since it began. */
  age=0;
  /** Somebody touched the house: it hurries. */
  rush=false;
  /** How much of the house itself shows, from 0 to 1. */
  seen=0;
  /** Rooms whose light has come. */
  readonly lit=new Set<string>();
  private next=0;
  constructor(strokes:readonly Stroke[],private end:number,private done:()=>void){
    const position:number[]=[],other:number[]=[],side:number[]=[],at:number[]=[];
    for(const {a,b,t0,t1} of strokes){
      // The side of the ribbon, and the way it lies from this end: the far end looks back, so its left is the right of the near one.
      const near=(s:number)=>{position.push(...a);other.push(...b);side.push(s,s);at.push(t0);},far=(s:number)=>{position.push(...b);other.push(...a);side.push(s,-s);at.push(t1);};
      near(1);near(-1);far(1);far(1);near(-1);far(-1);
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(position,3));geometry.setAttribute('other',new T.Float32BufferAttribute(other,3));
    geometry.setAttribute('side',new T.Float32BufferAttribute(side,2));geometry.setAttribute('at',new T.Float32BufferAttribute(at,1));
    this.mesh=new T.Mesh(geometry,new T.ShaderMaterial({
      transparent:true,depthTest:false,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
      blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.SrcAlphaFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
      uniforms:{clock:{value:0},fade:{value:1},size:{value:new T.Vector2(1,1)},wide:{value:8}},
      vertexShader:`attribute vec3 other;attribute vec2 side;attribute float at;uniform vec2 size;uniform float wide;varying float across,when;
        void main(){vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.),q=projectionMatrix*modelViewMatrix*vec4(other,1.);
          vec2 way=(q.xy/q.w-p.xy/p.w)*size;way/=max(length(way),.0001);
          across=side.x;when=at;
          p.xy+=vec2(-way.y,way.x)*side.y*wide*2./size*p.w;gl_Position=p;}`,
      fragmentShader:`uniform float clock,fade,wide;varying float across,when;
        void main(){float age=clock-when;if(age<0.)discard;
          float d=abs(across)*8.,core=exp(-d*d*.9),soft=exp(-d*d*.09)*(1.-smoothstep(6.5,8.,d)),head=exp(-age*6.5);
          vec3 c=mix(vec3(.45,.76,1.),vec3(1.),min(1.,head*.7+core*.25));
          gl_FragColor=vec4(c*(core*(.5+.7*head)+soft*(.1+.55*head))*fade,1.);}`,
    }));
    this.mesh.frustumCulled=false;this.mesh.renderOrder=9;this.mesh.raycast=()=>undefined;
  }
  /** When the light of the first room may come. */
  private get dawn(){return this.end+.45;}
  /**
   * `dt` seconds further, on a picture of `width` by `height` pixels. `waiting`: the rooms whose light has yet to come, in their
   * order; the one lit now is returned. The drawing is over once `over` is true.
   */
  step(dt:number,width:number,height:number,ratio:number,waiting:readonly string[]):string|undefined{
    this.age+=dt*(this.rush?4:1);
    const {uniforms}=this.mesh.material;
    uniforms.clock!.value=this.age;uniforms.fade!.value=1-smooth(this.end+.1,this.end+1.1,this.age);
    (uniforms.size!.value as T.Vector2).set(width,height);uniforms.wide!.value=8*ratio;
    this.seen=smooth(this.end-.4,this.end+.7,this.age);
    if(this.age>=this.dawn)this.tell();
    if(this.age<Math.max(this.dawn,this.next)||!waiting.length)return undefined;
    // The first lamps take their time; a house full of light does not make anyone wait.
    this.next=Math.max(this.dawn,this.next)+Math.min(.3,1.5/(waiting.length+this.lit.size));this.lit.add(waiting[0]!);
    return waiting[0];
  }
  get over(){return this.age>=this.end+1.15;}
  /** The page may show its names again. */
  tell(){const {done}=this;this.done=()=>undefined;done();}
  dispose(){this.tell();this.mesh.removeFromParent();this.mesh.geometry.dispose();this.mesh.material.dispose();}
}
