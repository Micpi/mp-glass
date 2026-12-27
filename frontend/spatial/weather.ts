import * as T from 'three';
import type { Point, SpatialFloor, WallSegment } from '../../shared/spatial';

/** What the weather does to the house, each from 0 to 1. */
export interface HouseAir { rain:number; snow:number; wind:number; storm?:number }
/** An outer side of a room: `out` away from the house, `ma` and `mb` where its ends go one metre out, so that two sides meet at a corner. */
interface Side { room:string; a:Point; b:Point; out:Point; from:number; ma:Point; mb:Point }
const BREEZE=.2,DROPS=150,FLAKES=150,SPLASHES=80;

const inside=(polygon:readonly Point[],x:number,z:number)=>{let hit=false;polygon.forEach((a,i)=>{const b=polygon[(i+1)%polygon.length]!;if((a[1]>z)!==(b[1]>z)&&x<a[0]+(z-a[1])*(b[0]-a[0])/(b[1]-a[1]))hit=!hit;});return hit;};
const chance=(seed:number)=>()=>(seed=seed*16807%2147483647)/2147483647;
const NOISE='float hash(float n){return fract(sin(n*127.1)*43758.5453);}';
/** Slow bumps between 0 and 1, the same on both sides of a joint. */
const bumps=(s:number)=>.5+.28*Math.sin(s*2.3+.7)+.16*Math.sin(s*5.9+2)+.06*Math.sin(s*13.1);

/**
 * The weather on the hologram: rain that runs down the outer walls and falls around them, snow that settles on their top
 * and at their foot. The house has its roof: nothing falls inside.
 */
export class HouseWeather {
  readonly group=new T.Group();
  private uniforms={clock:{value:0},rain:{value:0},snow:{value:0},wind:{value:0},scale:{value:600}};
  private goal:HouseAir={rain:0,snow:0,wind:0};
  private wet:T.Object3D[]=[];
  private white:T.Object3D[]=[];

  /** `dress` ties what is on the walls of a room to its fading. */
  constructor(floor:SpatialFloor,segments:readonly WallSegment[],middle:T.Vector3,radius:number,dress:(object:T.Object3D,room:string)=>void){
    const random=chance(77),polygons=floor.rooms.map(room=>room.polygon);let along=0;
    const every:Side[]=[];
    for(const room of floor.rooms){
      for(const {a,b,rooms,path} of segments){
        if(rooms.length!==1||rooms[0]!==room.id)continue;
        const points=[a,...path??[],b];
        points.slice(1).forEach((q,i)=>{
          const p=points[i]!,length=Math.hypot(q[0]-p[0],q[1]-p[1]);if(length<.01)return;
          const n:Point=[(q[1]-p[1])/length,(p[0]-q[0])/length],x=(p[0]+q[0])/2,z=(p[1]+q[1])/2,out:Point=inside(room.polygon,x+n[0]*.05,z+n[1]*.05)?[-n[0],-n[1]]:n;
          every.push({room:room.id,a:p,b:q,out,from:along,ma:out,mb:out});along+=length;
        });
      }
    }
    const same=(p:Point,q:Point)=>Math.hypot(p[0]-q[0],p[1]-q[1])<.02;
    for(const side of every)for(const end of ['a','b'] as const){
      const other=every.find(o=>o!==side&&(same(o.a,side[end])||same(o.b,side[end])));if(!other)continue;
      const k=1/Math.max(.35,1+side.out[0]*other.out[0]+side.out[1]*other.out[1]);side[end==='a'?'ma':'mb']=[(side.out[0]+other.out[0])*k,(side.out[1]+other.out[1])*k];
    }
    for(const room of floor.rooms){
      const sides=every.filter(side=>side.room===room.id);if(!sides.length)continue;
      const add=(object:T.Object3D,list:T.Object3D[],order:number)=>{object.position.y=floor.elevation;object.renderOrder=order;object.raycast=()=>undefined;object.visible=false;list.push(object);this.group.add(object);dress(object,room.id);};
      add(this.panes(sides,floor.height),this.wet,3);add(this.caps(sides,floor.height),this.white,4);add(this.drifts(sides),this.white,2);
    }
    const free=(reach:number)=>{for(let k=0;k<40;k++){const angle=random()*Math.PI*2,r=Math.sqrt(random())*radius*reach,x=middle.x+Math.cos(angle)*r,z=middle.z+Math.sin(angle)*r;if(!polygons.some(p=>inside(p,x,z)))return [x,z] as const;}return undefined;};
    const loose=(object:T.Object3D,list:T.Object3D[],order:number)=>{object.position.y=floor.elevation;object.renderOrder=order;object.frustumCulled=false;object.raycast=()=>undefined;object.visible=false;list.push(object);this.group.add(object);dress(object,'');};
    loose(this.drops(free,floor.height+1.6,random),this.wet,5);loose(this.splashes(free,random),this.wet,2);loose(this.flakes(free,floor.height+1.6,random),this.white,5);
  }
  private material(vertexShader:string,fragmentShader:string){
    return new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,uniforms:{...this.uniforms,strength:{value:1}},vertexShader:'uniform float clock,rain,snow,wind,scale;'+vertexShader,fragmentShader:'uniform float clock,rain,snow,wind,strength;'+NOISE+fragmentShader});
  }
  /** Water on the glass: drops that run at their own pace, each leaving a thin trail above it. */
  private panes(sides:Side[],height:number){
    const at:number[]=[],spot:number[]=[];
    for(const {a,b,out,from} of sides){
      const length=Math.hypot(b[0]-a[0],b[1]-a[1]),d=.08,p=(q:Point,y:number,s:number)=>{at.push(q[0]+out[0]*d,y,q[1]+out[1]*d);spot.push(s,y);};
      p(a,0,from);p(b,0,from+length);p(b,height,from+length);p(a,0,from);p(b,height,from+length);p(a,height,from);
    }
    const geometry=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(at,3)).setAttribute('spot',new T.Float32BufferAttribute(spot,2));
    return new T.Mesh(geometry,this.material('attribute vec2 spot;varying vec2 p;void main(){p=spot;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',`
      varying vec2 p;
      float run(float w,float pace,float salt){
        float column=floor(p.x/w),a=hash(column+salt),b=hash(column*1.7+salt*3.),size=1.1+b*1.5;
        float x=(fract(p.x/w)-.5-(a-.5)*.5)*w-sin(p.y*(3.+b*4.)+a*20.)*w*.07;
        float y=p.y/size+clock*pace*(.45+a)+a*7.,f=fract(y),there=step(1.-.35-rain*.55,hash(column*3.1+floor(y)*11.7+salt));
        float fine=max(.011,fwidth(p.x)*.75),line=1.-smoothstep(fine*.35,fine*1.5,abs(x)),up=f*size;
        return there*(line*exp(-up*1.7)*.6*smoothstep(0.,.03,up)+exp(-(x*x)/(fine*fine*1.3)-(up-.05)*(up-.05)/.003)*.6);
      }
      void main(){
        float water=run(.17,.5,5.)+run(.29,.85,41.)*.9;
        // A thin film gathers towards the foot.
        float film=.05*smoothstep(1.4,0.,p.y);
        gl_FragColor=vec4(.80,.92,1.,min(.85,(water*.8+film)*min(1.,rain*1.6))*strength);
      }`));
  }
  /** Snow along the top of the walls, rounded, a little uneven. */
  private caps(sides:Side[],height:number){
    const at:number[]=[],pile:number[]=[],profile:[number,number][]=[[-.13,-.05],[-.115,.55],[-.05,1],[.05,1],[.115,.55],[.13,-.05]];
    for(const {a,b,out,ma,mb} of sides){
      const length=Math.hypot(b[0]-a[0],b[1]-a[1]),steps=Math.max(1,Math.round(length/.16));
      // Its height is that of the place, so that two walls agree where they meet.
      const point=(i:number,k:number)=>{const s=i/steps,[side,up]=profile[k]!,to=i===0?ma:i===steps?mb:out,x=a[0]+(b[0]-a[0])*s,z=a[1]+(b[1]-a[1])*s;at.push(x+to[0]*side,height,z+to[1]*side);pile.push(up*(.09+.13*bumps(x+z*1.3)),up);};
      for(let i=0;i<steps;i++)for(let k=0;k<profile.length-1;k++){point(i,k);point(i+1,k);point(i+1,k+1);point(i,k);point(i+1,k+1);point(i,k+1);}
    }
    const geometry=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(at,3)).setAttribute('pile',new T.Float32BufferAttribute(pile,2));
    const cap=new T.Mesh(geometry,this.material('attribute vec2 pile;varying float up;void main(){up=pile.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position.x,position.y+pile.x*snow,position.z,1.);}',
      'varying float up;void main(){gl_FragColor=vec4(mix(vec3(.66,.80,.95),vec3(.98,.99,1.),smoothstep(0.,1.,up)),min(1.,snow*4.)*mix(.5,.92,smoothstep(0.,.8,up))*strength);}'));
    // Its near side hides its far side.
    cap.material.depthWrite=true;return cap;
  }
  /** Snow blown against the foot of the walls, thinning out on the ground. */
  private drifts(sides:Side[]){
    const at:number[]=[],spot:number[]=[];
    for(const {a,b,ma,mb} of sides){
      const length=Math.hypot(b[0]-a[0],b[1]-a[1]),wide=.95,steps=Math.max(1,Math.round(length/.5));
      const p=(i:number,far:number)=>{const s=i/steps,m:Point=[ma[0]*(1-s)+mb[0]*s,ma[1]*(1-s)+mb[1]*s],d=far*wide,x=a[0]+(b[0]-a[0])*s,z=a[1]+(b[1]-a[1])*s;at.push(x+m[0]*d,-.012,z+m[1]*d);spot.push(x+z*1.3,far);};
      for(let i=0;i<steps;i++){p(i,0);p(i+1,0);p(i+1,1);p(i,0);p(i+1,1);p(i,1);}
    }
    const geometry=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(at,3)).setAttribute('spot',new T.Float32BufferAttribute(spot,2));
    return new T.Mesh(geometry,this.material('attribute vec2 spot;varying vec2 p;void main(){p=spot;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      'varying vec2 p;void main(){float reach=.55+.2*sin(p.x*2.1)+.12*sin(p.x*5.3+1.);gl_FragColor=vec4(.90,.95,1.,.5*snow*pow(max(0.,1.-p.y/reach),1.5)*strength);}'));
  }
  /** Rain in the air around the house, in front of it as behind. */
  private drops(free:(reach:number)=>readonly [number,number]|undefined,high:number,random:()=>number){
    const at:number[]=[],end:number[]=[];
    for(let i=0;i<DROPS;i++){const spot=free(1.2);if(!spot)continue;const y=random()*high,part=i/DROPS;for(const e of [0,1]){at.push(spot[0],y,spot[1]);end.push(e,part);}}
    const geometry=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(at,3)).setAttribute('end',new T.Float32BufferAttribute(end,2));
    return new T.LineSegments(geometry,this.material(`attribute vec2 end;varying float seen;void main(){float high=${high.toFixed(2)},y=mod(position.y-clock*(5.5+2.*fract(position.x*7.3)),high);
      seen=(1.-end.x)*step(end.y,rain)*smoothstep(0.,.25,y)*smoothstep(high,high-.6,y);vec3 at=vec3(position.x-y*wind*.35,y,position.z);at+=vec3(-wind*.12,.34,0.)*end.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(at,1.);}`,
      'varying float seen;void main(){gl_FragColor=vec4(.84,.93,1.,seen*.6*strength);}'));
  }
  /** Rings where the drops reach the ground. */
  private splashes(free:(reach:number)=>readonly [number,number]|undefined,random:()=>number){
    const at:number[]=[],spot:number[]=[];
    for(let i=0;i<SPLASHES;i++){const c=free(1.05);if(!c)continue;const r=.1+random()*.13,phase=random();for(const [x,z] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]] as const){at.push(c[0]+x*r,-.02,c[1]+z*r);spot.push(x,z,phase);}}
    const geometry=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(at,3)).setAttribute('spot',new T.Float32BufferAttribute(spot,3));
    return new T.Mesh(geometry,this.material('attribute vec3 spot;varying vec3 p;void main(){p=spot;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      'varying vec3 p;void main(){float age=fract(clock*(.8+.5*p.z)+p.z*9.),d=length(p.xy),fine=max(.1,fwidth(d));gl_FragColor=vec4(.80,.92,1.,(1.-smoothstep(0.,fine*1.4,abs(d-age*.9)))*(1.-age)*(1.-age)*.75*min(1.,rain*1.6)*strength);}'));
  }
  private flakes(free:(reach:number)=>readonly [number,number]|undefined,high:number,random:()=>number){
    const at:number[]=[],kind:number[]=[];
    for(let i=0;i<FLAKES;i++){const spot=free(1.2);if(!spot)continue;at.push(spot[0],random()*high,spot[1]);kind.push(random());}
    const geometry=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(at,3)).setAttribute('kind',new T.Float32BufferAttribute(kind,1));
    return new T.Points(geometry,this.material(`attribute float kind;varying float seen;void main(){float high=${high.toFixed(2)},y=mod(position.y-clock*(.35+.35*kind),high);
      seen=smoothstep(0.,.2,y)*smoothstep(high,high-.6,y)*min(1.,snow*4.);vec4 at=modelViewMatrix*vec4(position.x+sin(clock*(.6+kind)+kind*40.)*.16-y*wind*.6,y,position.z+cos(clock*(.5+kind)+kind*17.)*.12,1.);
      gl_Position=projectionMatrix*at;gl_PointSize=clamp(scale*(.035+.04*kind)/-at.z,1.5,9.);}`,
      'varying float seen;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(.96,.98,1.,(1.-smoothstep(.2,.5,d))*.9*seen*strength);}'));
  }

  /** The weather asked for; `settled` puts it there at once, without the time it takes to come. */
  set(air:HouseAir|undefined,settled:boolean){
    this.goal=air??{rain:0,snow:0,wind:0};
    if(settled){const u=this.uniforms;u.rain.value=this.goal.rain;u.snow.value=this.goal.snow;u.wind.value=this.goal.wind;}
    this.show(settled);
  }
  /** Something falls, or has not finished coming or leaving. */
  get moving(){const u=this.uniforms,g=this.goal;return g.rain>.02||g.snow>.02||u.rain.value>.004||u.snow.value>.004;}
  /** What of the wind moves a curtain: nothing up to some 16 km/h, so that a breeze does not keep the house drawing all day. */
  get wind(){return Math.max(0,this.uniforms.wind.value-BREEZE)/(1-BREEZE);}
  /** What is there now, to be found again when the house is drawn anew. */
  get now():HouseAir{const u=this.uniforms;return {rain:u.rain.value,snow:u.snow.value,wind:u.wind.value};}
  resume(air:HouseAir){const u=this.uniforms;u.rain.value=air.rain;u.snow.value=air.snow;u.wind.value=air.wind;}
  /** The wind moves the curtains, or has not dropped yet. */
  get blowing(){return this.goal.wind>BREEZE||this.uniforms.wind.value>BREEZE;}
  /** One picture `dt` seconds later. Snow settles slowly; rain comes and goes in a few seconds. */
  step(dt:number,height:number){
    const u=this.uniforms,go=(from:number,to:number,time:number)=>{const next=from+(to-from)*(1-Math.exp(-dt/time));return Math.abs(next-to)<.003?to:next;};
    u.clock.value=(u.clock.value+dt)%3600;u.rain.value=go(u.rain.value,this.goal.rain,1.4);u.snow.value=go(u.snow.value,this.goal.snow,7);u.wind.value=go(u.wind.value,this.goal.wind,2);u.scale.value=height;
    this.show(false);
  }
  /** Without movement, only what lies stays: neither rain nor flakes hung in the air. */
  private show(still:boolean){
    const {rain,snow}=this.uniforms;
    this.wet.forEach(object=>{object.visible=rain.value>.004&&!(still&&object instanceof T.LineSegments);});
    this.white.forEach(object=>{object.visible=snow.value>.004&&!(still&&object instanceof T.Points);});
  }
}
