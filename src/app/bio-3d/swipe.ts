import { projects, stops } from "./timeline";

// Rest on meaningful compositions, not every photo or animation keyframe.
const beats = [0,1,2,...projects,3,4,4.69,5.145,5.44,6,6.55,7];

export function swipe(page:HTMLElement, getOffsets:()=>number[]) {
  if(!matchMedia("(any-pointer: coarse)").matches && navigator.maxTouchPoints===0)return;
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  function offset(at:number) {
    const offsets=getOffsets();
    const i=stops.findIndex(stop=>stop.at>=at);
    const from=stops[i-1]?.at??0;
    return offsets[i]+(offsets[i+1]-offsets[i])*(at-from)/(stops[i].at-from);
  }
  let finger:number|null=null, x=0, y=0, start=0, base=0, distance=0, frame=0;
  let dragged=false;
  let settling=0, destination=0;
  let positions:number[]=[];
  function begin(e:PointerEvent){
    if(e.pointerType!=="touch")return;
    if(!e.isPrimary){cancel();return;}
    if(e.target instanceof HTMLInputElement)return;
    finger=e.pointerId;
    x=e.clientX;
    y=e.clientY;
    distance=0;
    dragged=false;
    start=window.scrollY;
    positions=beats.map(offset);
    base=settling?destination:positions.reduce((best,v,i)=>Math.abs(v-start)<Math.abs(positions[best]-start)?i:best,0);
  }
  function adjacent(){
    return Math.min(positions.length-1,Math.max(0,base+Math.sign(distance)));
  }
  function preview(){
    frame=0;
    const fraction=Math.min(1,Math.abs(distance)/Math.max(170,innerHeight*.44));
    window.scrollTo({top:start+(positions[adjacent()]-start)*fraction,behavior:"instant"});
  }
  function move(e:PointerEvent){
    if(finger!==e.pointerId)return;
    const dy=y-e.clientY;
    if(!dragged){
      if(Math.abs(dy)<9||Math.abs(dy)<Math.abs(e.clientX-x))return;
      // The initial target can unmount when the chapter changes mid-swipe.
      page.setPointerCapture(e.pointerId);
      cancelAnimationFrame(settling);
      settling=0;
      start=window.scrollY;
      dragged=true;
    }
    distance=dy;
    if(!frame&&!reduced.matches)frame=requestAnimationFrame(preview);
  }
  function finish(cancelled=false){
    if(finger===null)return;
    finger=null;
    cancelAnimationFrame(frame);
    frame=0;
    if(!dragged)return;
    const threshold=Math.min(48,Math.max(28,innerHeight*.05));
    const next=!cancelled&&Math.abs(distance)>=threshold?adjacent():base;
    destination=next;
    const from=window.scrollY,to=positions[next];
    const duration=reduced.matches?0:Math.min(480,140+Math.abs(to-from)*.34);
    const at=performance.now();
    function settle(now:number){
      const t=duration?Math.min(1,Math.max(0,(now-at)/duration)):1;
      window.scrollTo({top:from+(to-from)*t*t*(3-2*t),behavior:"instant"});
      settling=t<1?requestAnimationFrame(settle):0;
    }
    settling=requestAnimationFrame(settle);
  }
  function end(e:PointerEvent){if(e.pointerId===finger)finish();}
  function cancel(){finish(true);}
  function stopOnLink(e:MouseEvent){
    if(e.target instanceof Element && e.target.closest("a")){
      cancelAnimationFrame(settling);
      settling=0;
    }
  }
  page.dataset.swipe="true";
  page.addEventListener("click",stopOnLink);
  page.addEventListener("pointerdown",begin,{passive:true});
  page.addEventListener("pointermove",move,{passive:true});
  page.addEventListener("pointerup",end,{passive:true});
  page.addEventListener("pointercancel",cancel,{passive:true});
  return ()=>{
    cancelAnimationFrame(frame);
    cancelAnimationFrame(settling);
    delete page.dataset.swipe;
    page.removeEventListener("click",stopOnLink);
    page.removeEventListener("pointerdown",begin);
    page.removeEventListener("pointermove",move);
    page.removeEventListener("pointerup",end);
    page.removeEventListener("pointercancel",cancel);
  };
}
