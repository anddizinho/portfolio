import * as THREE from "three";
import { photoTime } from "./timeline";
import type { current } from "./current";

const {lerp,smoothstep,clamp} = THREE.MathUtils;

export function gallery(camera:THREE.PerspectiveCamera,cards:THREE.Group[],water:ReturnType<typeof current>) {
  const ratios=[.75,.73,.667,.75,1.5,.698,1,1];
  const locations=cards.map(()=>new THREE.Vector3());
  const focus=cards.map(()=>new THREE.Vector3());
  const aim=new THREE.Vector3();
  const deck=new THREE.Vector3();
  return (position:number,time:number,calm:boolean)=>{
    if (position<4.51 || position>=5.955) {
      for (const card of cards) card.visible=false;
      return 7.6;
    }
    const portrait=camera.aspect<.94;
    const span=2*Math.tan(THREE.MathUtils.degToRad(camera.fov/2));
    const cols=portrait ? 2 : 4;
    const dx=Math.min(portrait ? 1.79 : 3.26,9*span*camera.aspect*.87/cols);
    const dy=portrait ? 1.56 : 2.55;
    const enter=smoothstep(position,4.51,4.91);
    const shake=calm ? 0 : smoothstep(position,4.84,5.048)*(1-smoothstep(position,5.048,5.10));
    const open=smoothstep(position,5.045,5.14);
    const tour=smoothstep(position,5.164,5.24);
    const leave=smoothstep(position,5.813,5.942);
    const progress=clamp((position-photoTime(0))/.08,0,7);
    const selected=Math.floor(progress);
    const blend=smoothstep(progress-selected,.21,.79);
    const wobble=shake*.064*Math.sin(time*29+position*160);
    for (let i=0;i<cards.length;i++) {
      const row=Math.floor(i/cols);
      const column=row%2 ? cols-1-i%cols : i%cols;
      const x=dx*(column-(cols-1)/2);
      const y=dy*((cards.length/cols-1)/2-row)+.61;
      const ratio=ratios[i];
      const h=Math.min(dy*.78,dx*.73/ratio);
      locations[i].set(x+.05*Math.sin(time*.68+i),y+.065*Math.cos(time*.55+i*2),-69+.14*Math.sin(i*5));
      const distance=h/span*Math.max(1/(portrait ? .49 : .65),ratio/(camera.aspect*(portrait ? .77 : .6)));
      focus[i].copy(locations[i]);
      focus[i].z+=distance;
      focus[i].y-=distance*span*(portrait ? .052 : .02);
    }
    // The camera actually travels between the prints. Pull back briefly between stops.
    aim.lerpVectors(focus[selected],focus[Math.min(selected+1,7)],blend);
    aim.z+=Math.sin(Math.PI*blend)*.94;
    camera.position.lerp(aim,tour*(1-leave));
    camera.rotation.z+=.055*Math.sin(Math.PI*blend)*tour;
    camera.updateMatrixWorld();
    cards.forEach((art,i)=>{
      art.visible=true;
      const ratio=ratios[i];
      const h=Math.min(dy*.78,dx*.73/ratio);
      const angle=i*2.4;
      const distance=locations[i].z*-1+camera.position.z;
      const relative=i-selected-blend;
      const away=smoothstep(Math.abs(relative),.12,.93)*tour;
      const tilt=.05*Math.cos(time*.64+i);
      const spread=Math.sign(relative)*away;
      art.visible=away<.999;
      const depth=1-open;
      deck.set((1-enter)*3.6+.052*i+wobble,.47+.076*i,-69-i*.21-5*(1-enter));
      art.position.lerpVectors(deck,locations[i],open);
      art.position.x+=spread*.19*dx+leave*(i%2 ? -1 : 1)*6;
      art.position.y+=leave*Math.sin(angle)*3;
      art.position.z-=.32*away;
      art.rotation.set(
        open*(tilt+.29*leave),
        -.1*depth+open*(.68*leave+tilt+.063*spread),
        depth*((i-3)*.053+wobble)+open*(tilt*.51+.075*Math.sin(i)*(1-tour)+leave*.84),
      );
      const stacked=Math.min(3.67,span*camera.aspect*6.48/ratio);
      const height=lerp(stacked,h,open)*enter*(1-leave*.85)*(1-away);
      art.scale.setScalar(height/3.74);
      if (open>.98 && !calm) {
        const limit=Math.min(dx,dy)*.064;
        water.displace(art,.19,Math.min(limit,distance*.046));
      }
    });
    return lerp(8,camera.position.z+69,tour*(1-leave));
  };
}
