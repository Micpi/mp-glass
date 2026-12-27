export const smooth=(from:number,to:number,t:number)=>{const k=Math.min(1,Math.max(0,(t-from)/(to-from)));return k*k*(3-2*k);};
/** Seconds until the glass of the house shows: the whole house keeps its points, a floor on its own waits for them to settle. */
export const BIRTH={whole:2.2,floor:3.8};
/** Seconds the points take to come down from the galaxy, the first third of them spent turning there. */
const COMING=4.3;

/** The time line of the house coming out of the stars: its points settle, its glass shows, then its lamps light up. */
export class HouseBirth {
  /** Seconds since it began. */
  age=0;
  /** Somebody touched the house: it hurries. */
  rush=false;
  /** How much of the house itself shows, from 0 to 1. */
  seen=0;
  /** Rooms whose light has come. */
  readonly lit=new Set<string>();
  private next=0;
  constructor(private end:number,private done:()=>void){}
  /** When the light of the first room may come. */
  private get dawn(){return this.end+.45;}
  /** How far the points have come together, and how far they have lit up, from 0 to 1. */
  get formed(){return Math.min(1,Math.max(0,(this.age/COMING-.34)/.66));}
  get dawned(){return Math.min(1,this.age/COMING*4);}
  /**
   * `dt` seconds further. `waiting`: the rooms whose light has yet to come, in their order; the one lit now is returned.
   * It is finished once `over` is true.
   */
  step(dt:number,waiting:readonly string[]):string|undefined{
    this.age+=dt*(this.rush?4:1);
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
}
