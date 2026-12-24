import type { FurnitureKind, Point } from './spatial';

/** A volume of a piece of furniture: its outline on the floor, about its middle, from height `from` to height `to`. */
export interface FurniturePart { points:Point[]; from:number; to:number }
/** The few volumes that make a piece of furniture recognisable, its back on the side of negative z. */
export function furnitureParts({kind,width:w,depth:d,height:h}:{kind:FurnitureKind;width:number;depth:number;height:number}):FurniturePart[]{
  // Fractions of the width and the depth, from the back left corner, and of the height.
  const box=(x0:number,x1:number,z0:number,z1:number,from=0,to=1):FurniturePart=>({points:[[(x0-.5)*w,(z0-.5)*d],[(x1-.5)*w,(z0-.5)*d],[(x1-.5)*w,(z1-.5)*d],[(x0-.5)*w,(z1-.5)*d]],from:from*h,to:to*h});
  const round=(size:number,from=0,to=1,z=.5):FurniturePart=>({points:Array.from({length:20},(_,k):Point=>[Math.cos(k/10*Math.PI)*w*size/2,(z-.5)*d+Math.sin(k/10*Math.PI)*d*size/2]),from:from*h,to:to*h});
  const legs=(top:number)=>[box(0,1,0,1,top,1),...([[.03,.09],[.91,.97]] as const).flatMap(([a,b])=>([[.05,.13],[.87,.95]] as const).map(([c,e])=>box(a,b,c,e,0,top)))];
  switch(kind){
    case 'bed':{const pillows=w>=1.2?[[.07,.47],[.53,.93]]:[[.15,.85]];return [box(0,1,.03,1,.2,.85),box(0,1,0,.03,0,1.7),...pillows.map(([a,b])=>box(a!,b!,.07,.24,.85,1.05))];}
    case 'sofa':case 'armchair':{const arm=Math.min(.2,.16/w);return [box(arm,1-arm,.24,1,.1,.52),box(0,1,0,.24,.1,1),box(0,arm,.24,1,.1,.7),box(1-arm,1,.24,1,.1,.7)];}
    case 'chair':return [box(0,1,0,1,.48,.54),box(0,1,0,.08,.54,1),box(.04,.12,.04,.12,0,.48),box(.88,.96,.04,.12,0,.48),box(.04,.12,.88,.96,0,.48),box(.88,.96,.88,.96,0,.48)];
    case 'table':case 'desk':case 'coffee_table':return legs(.93);
    case 'round_table':return [round(1,.94,1),round(.14,0,.94)];
    case 'wardrobe':return [box(0,.5,0,1),box(.5,1,0,1)];
    case 'shelf':return [box(0,1,0,1,0,.03),box(0,1,0,1,.31,.34),box(0,1,0,1,.64,.67),box(0,1,0,1,.97,1),box(0,.03,0,1),box(.97,1,0,1)];
    case 'worktop':return [box(0,1,0,.95,0,.96),box(0,1,0,1,.96,1)];
    case 'sink':return [box(0,1,0,1),box(.12,.88,.18,.85,1,1.01)];
    case 'hob':return [box(0,1,0,1),...[[.12,.44],[.56,.88]].flatMap(([a,b])=>[[.12,.44],[.56,.88]].map(([c,e])=>box(a!,b!,c!,e!,1,1.01)))];
    case 'fridge':return [box(0,1,0,1,0,.36),box(0,1,0,1,.37,1)];
    case 'toilet':return [box(0,1,0,.28,0,1.9),{...round(.95,0,1,.63),points:round(.95,0,1,.63).points.map(([x,z]):Point=>[x,(z-.13*d)*.76+.13*d])}];
    case 'basin':return [box(0,1,0,1,.82,1),box(.4,.6,.1,.45,0,.82)];
    case 'shower':return [box(0,1,0,1,0,.03),box(0,1,.98,1,.03,1),round(.1,.03,.035)];
    case 'bath':return [box(0,1,0,1),box(.06,.94,.12,.88,.99,1)];
    case 'fireplace':return [box(0,.2,0,1),box(.8,1,0,1),box(0,1,0,1,.8,1),box(.2,.8,0,.2,0,.8)];
    case 'stairs':{const steps=Math.max(3,Math.min(24,Math.round(d/.25)));return Array.from({length:steps},(_,k)=>box(0,1,1-(k+1)/steps,1-k/steps,k/steps*.98,(k+1)/steps));}
    case 'plant':return [round(.5,0,.3),round(1,.42,.86),round(.6,.86,1)];
    default:return [box(0,1,0,1)];
  }
}
