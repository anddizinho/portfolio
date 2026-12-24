import { projects, stops } from "./timeline";

// Rest on meaningful compositions, not every photo or animation keyframe.
const beats = [0,2,...projects,3,4,5.145,6,6.55,7];

export function swipe(page:HTMLElement, getOffsets:()=>number[]) {
  if(!matchMedia("(any-pointer: coarse)").matches && navigator.maxTouchPoints===0)return;
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  function offset(at:number) {
    const offsets=getOffsets();
    const i=stops.findIndex(stop=>stop.at>=at);
    const from=stops[i-1]?.at??0;
    return offsets[i]+(offsets[i+1]-offsets[i])*(at-from)/(stops[i].at-from);
  }
  let finger:number|null=null, x=0, y=0;
  let frame=0, destination=0, direction=0, queued=0;

  function animate(from:number,index:number) {
    destination=index;
    const to=beats[index];
    const span=Math.abs(to-from);
    direction=Math.sign(to-from);
    const duration=reduced.matches?0:Math.min(2200,820+span*690);
    const at=performance.now();
    function tick(now:number){
      const t=duration?Math.min(1,Math.max(0,(now-at)/duration)):1;
      // Ease in camera time so short photo anchors don't rush the zoom.
      const eased=t*t*(3-2*t);
      window.scrollTo({top:offset(t===1?to:from+(to-from)*eased),behavior:"instant"});
      frame=t<1?requestAnimationFrame(tick):0;
      if(!frame && queued){
        const next=destination+queued;
        queued=0;
        if(next>=0 && next<beats.length)animate(to,next);
      }
    }
    frame=requestAnimationFrame(tick);
  }
  function advance(sign:number){
    // Buffer one follow-up swipe, but let a reversal interrupt immediately.
    if(frame && sign===direction){queued=sign;return;}
    const offsets=getOffsets();
    const y=Math.max(0,window.scrollY);
    const i=offsets.findIndex(value=>value>y)-1;
    const start=stops[i-1]?.at??0;
    const here=i<0?7:start+(stops[i].at-start)*(y-offsets[i])/Math.max(1,offsets[i+1]-offsets[i]);
    const next=frame?destination+sign:sign>0
      ?beats.findIndex(v=>v>here+.001)
      :beats.reduce((last,v,i)=>v<here-.001?i:last,-1);
    if(next<0||next>=beats.length)return;
    cancelAnimationFrame(frame);
    queued=0;
    animate(here,next);
  }
  function begin(e:PointerEvent){
    if(e.pointerType!=="touch")return;
    if(!e.isPrimary){cancel();return;}
    if(e.target instanceof HTMLInputElement || page.querySelector("dialog[open]"))return;
    finger=e.pointerId;
    x=e.clientX;
    y=e.clientY;
  }
  function move(e:PointerEvent){
    if(finger!==e.pointerId)return;
    const dy=y-e.clientY;
    if(Math.abs(dy)<Math.min(30,Math.max(20,innerHeight*.028))||Math.abs(dy)<Math.abs(e.clientX-x))return;
    if(e.type==="pointermove")page.setPointerCapture(e.pointerId);
    finger=null;
    advance(Math.sign(dy));
  }
  function end(e:PointerEvent){
    if(e.pointerId===finger){move(e);finger=null;}
  }
  function cancel(){finger=null;}
  function stopOnLink(e:MouseEvent){
    if(e.target instanceof Element && e.target.closest("a")){
      cancelAnimationFrame(frame);
      frame=queued=0;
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
    delete page.dataset.swipe;
    page.removeEventListener("click",stopOnLink);
    page.removeEventListener("pointerdown",begin);
    page.removeEventListener("pointermove",move);
    page.removeEventListener("pointerup",end);
    page.removeEventListener("pointercancel",cancel);
  };
}
