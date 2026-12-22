import * as THREE from "three";
import type { current } from "./current";

const {lerp,smoothstep}=THREE.MathUtils;
// Coordinates are fractions of the visible width and height at each print's depth.
const wide=[
 [-.328,.126,.41,-.24],[-.147,.246,-.72,.13],[.041,.142,.73,-.125],[.308,.205,-.32,.25],
 [-.243,-.171,-.24,.129],[.085,-.156,-.68,-.23],[.296,-.101,.48,.14],
];
const tall=[
 [-.269,.176,.48,-.2],[-.055,.27,-.74,.12],[.229,.189,.59,-.179],[.26,-.043,-.54,.25],
 [-.115,-.005,-.16,.143],[-.219,-.186,.64,-.203],[.107,-.226,.14,.164],
];
export function gallery(camera:THREE.PerspectiveCamera,cards:THREE.Group[],water:ReturnType<typeof current>) {
  const ratios=[.75,.73,.667,.75,1.5,.698,1];
  let opened=0;
  return (position:number,time:number,calm:boolean,dt:number)=>{
    // Complete the release even if the wheel stops right at the focal plane.
    const target=position>=4.81?1:0;
    opened=calm||position<4.58||position>5.14?target:
      THREE.MathUtils.clamp(opened+(target?1:-1)*dt*1.62,0,1);
    if(position<4.24||position>=5.96){
      for(const card of cards)card.visible=false;
      return 8;
    }
    const aspect=camera.aspect, portrait=aspect<1.15;
    const span=2*Math.tan(THREE.MathUtils.degToRad(camera.fov/2));
    const enter=smoothstep(position,4.24,4.54);
    const spread=smoothstep(opened,0,1);
    const deck=1-spread;
    const phase=time*3.24+position*4;
    const shuffle=calm?0:1-smoothstep(opened,0,.25);
    const tour=smoothstep(position,4.91,5.73);
    const leave=smoothstep(position,5.704,5.901);
    const wall=portrait?tall:wide;
    const width=Math.min(aspect*(portrait?1:.85),1.64);
    const drift=Math.sin(tour*Math.PI);
    camera.position.x+=drift*(tour-.5)*width*.88;
    // A quick push, a longer pullback and a small rebound before the exit.
    if(!calm)camera.position.z-=2.48*smoothstep(position,5.02,5.44)
      -3.69*smoothstep(position,5.44,5.72)+1.21*smoothstep(position,5.72,5.89);
    camera.rotation.z+=.023*Math.sin(tour*Math.PI*2);
    camera.updateMatrixWorld();
    cards.forEach((art,i)=>{
      const [x,y,z,angle]=wall[i];
      const flip=smoothstep(opened,.024*i,.71+.024*i);
      const depth=9-z;
      const size=portrait?Math.min(.226,aspect*(i===6?.306:i===4?.359:.365)):Math.min(.34,width*(i===6?.203:i===4?.21:.251));
      const cardHeight=size*span*depth;
      // Two packets trade places in depth while they are side by side.
      // Each packet fans slightly as it leaves the centre of the deck.
      const packet=i%2 ? -1:1, rank=Math.floor(i/2)-1.5;
      const swing=packet*Math.sin(phase);
      const stack=Math.min(3.85,span*aspect*5.2);
      const lateral=shuffle*swing**3*stack*.39;
      const twist=.028*Math.cos(time*.64+i);
      const out=spread+leave*.82+.13*Math.sin(spread*Math.PI);
      const height=lerp(stack,cardHeight,spread);
      art.visible=height>.004;
      art.position.set(
        deck*((1-enter)*Math.min(5.2,aspect*5.8)+.064*rank)+lateral+out*((x+(portrait?0:.073))*width*depth*span+.046*Math.sin(time*.68+i)),
        deck*((portrait?1.18:.62)+.065*rank)+shuffle*.24*swing+out*(y*depth*span+.062*Math.cos(time*.55+i*2)),
        -69+packet*(calm?.26*deck:shuffle*.62*Math.cos(phase))-rank*.12*(1-spread)-deck*12*(1-enter)+z*spread,
      );
      // Open a corridor after the group zoom, before the lens reaches the prints.
      art.position.x+=leave*Math.sign(x)*width*depth*span*(i===4?.46:.24);
      art.position.y+=leave*Math.sign(y)*depth*span*.14;
      art.rotation.set(spread*twist,Math.PI*(1-flip)+spread*twist,
        deck*rank*.054-shuffle*swing*(.16+rank*.044)+spread*(angle+twist+leave*.62));
      art.scale.set(height*lerp(.64/ratios[i],1,spread)/3.74,height/3.74,Math.min(1,height));
      if(flip===1&&!calm)water.displace(art,.19,.135);
    });
    // Focus shifts from the departing record to the shuffling backs.
    const distance=camera.position.z+69;
    const onWall=smoothstep(position,4.53,4.81)*(1-smoothstep(position,5.79,5.93));
    return lerp(8,Math.max(4,distance),onWall);
  };
}
