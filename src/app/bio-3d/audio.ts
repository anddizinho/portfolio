import { sitePath } from "../site-path";

export function soundtrack() {
  const ctx = new AudioContext();
  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 440;
  filter.Q.value = .48;
  const dry = ctx.createGain();
  const wet = ctx.createGain();
  const reverb = ctx.createConvolver();
  const impulse = ctx.createBuffer(2,Math.floor(ctx.sampleRate*3.4),ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const samples = impulse.getChannelData(ch);
    for (let i = 0; i < samples.length; i++) {
      const t = i/ctx.sampleRate;
      samples[i] = (2*Math.random()-1)*Math.exp(-2*t)*Math.min(1, t*13);
    }
  }
  reverb.buffer = impulse;
  const track = ambientSet(ctx,filter);
  filter.connect(dry).connect(master);
  filter.connect(reverb).connect(wet).connect(master);
  dry.gain.value = .48;
  wet.gain.value = .77;
  const wind = ctx.createBufferSource();
  const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = 2 * Math.random() - 1;
  wind.buffer = noise;
  wind.loop = true;
  const band = ctx.createBiquadFilter();
  band.type = "bandpass";
  band.Q.value = .8;
  const rush = ctx.createGain();
  rush.gain.value = 0;
  wind.connect(band).connect(rush).connect(master);
  wind.start();

  // A looping double beat stays audible when the music starts on a quiet bar.
  const heartbeat=ctx.createBufferSource(), shell=ctx.createGain();
  const beat=ctx.createBuffer(1,Math.round(ctx.sampleRate*1.38),ctx.sampleRate);
  const pulse=beat.getChannelData(0);
  for(let i=0;i<pulse.length;i++){
    const t=i/ctx.sampleRate;
    let value=.032*Math.sin(2*Math.PI*105*t)*Math.sin(Math.PI*t/beat.duration);
    for(const offset of [0,.26]){
      const age=t-offset;
      if(age<0)continue;
      const phase=2*Math.PI*(74*age+2.8*(1-Math.exp(-26*age)));
      value+=(offset?.16:.28)*(Math.sin(phase)+.45*Math.sin(phase*2))*Math.exp(-age*9)*Math.min(1,age*165);
    }
    pulse[i]=value;
  }
  heartbeat.buffer=beat;
  heartbeat.loop=true;
  shell.gain.value=0;
  heartbeat.connect(shell);
  shell.connect(master);
  shell.connect(reverb);
  heartbeat.start();
  let lastShell=-1;
  let enabled = false;
  let timer: number | undefined;
  let previous = 0;
  let lastDepth = -1;
  function mix(position: number) {
    // Keep the same playhead under the water and above it.
    const reveal=(from:number,to:number)=>{
      const t=Math.max(0,Math.min(1,(position-from)/(to-from)));
      return t*t*(3-2*t);
    };
    const set=reveal(3.59,3.83);
    const egg=reveal(5.68,5.97);
    const flight=reveal(6.24,6.55);
    const proximity=Math.max(0,Math.min(1,(position-5.84)/.14,(6.32-position)/.11));
    if(Math.abs(proximity-lastShell)>.001 || (position>6 && position<6.32 && position!==previous)){
      lastShell=proximity;
      shell.gain.setTargetAtTime(proximity,ctx.currentTime,.057);
      heartbeat.playbackRate.setTargetAtTime(1+Math.min(.75,Math.max(0,position-6)*3),ctx.currentTime,.12);
    }
    const depth = 1-set+egg-flight;
    if (Math.abs(lastDepth-depth) < .001) return;
    lastDepth = depth;
    const now = ctx.currentTime;
    filter.frequency.setTargetAtTime(18200*Math.pow(.023,depth),now,.095);
    dry.gain.setTargetAtTime(.95-.51*depth,now,.12);
    wet.gain.setTargetAtTime(.036+.76*depth,now,.19);
  }

  function impact() {
    const tone = ctx.createOscillator();
    const envelope = ctx.createGain();
    const t = ctx.currentTime;
    tone.frequency.setValueAtTime(126, t);
    tone.frequency.exponentialRampToValueAtTime(38, t + .32);
    envelope.gain.setValueAtTime(.001, t);
    envelope.gain.exponentialRampToValueAtTime(.34, t + .025);
    envelope.gain.exponentialRampToValueAtTime(.001, t + 1.35);
    tone.connect(envelope).connect(master);
    tone.start();
    tone.stop(t + 1.36);
  }

  // Dry crack above the underwater filter, followed by smaller falling fragments.
  function fracture(strength:number) {
    const start=ctx.currentTime;
    for(let i=0;i<14;i++){
      const t=start+(i/14)**1.65*.66;
      const source=ctx.createBufferSource(), eq=ctx.createBiquadFilter(), gain=ctx.createGain();
      source.buffer=noise;
      eq.type="bandpass";
      eq.frequency.value=i===0 ? 830 : 1750+Math.random()*5300;
      eq.Q.value=i<3 ? .6 : 2.8;
      const length=i===0?.27:.04+Math.random()*.11;
      gain.gain.setValueAtTime(.001,t);
      gain.gain.exponentialRampToValueAtTime(strength*1.14/(1+i*.36),t+.002);
      gain.gain.exponentialRampToValueAtTime(.001,t+length);
      source.connect(eq).connect(gain);
      gain.connect(master);
      gain.connect(reverb);
      source.start(t,Math.random(),length);
    }
    impact();
  }

  async function sync() {
    clearTimeout(timer);
    const active = enabled && !document.hidden;
    master.gain.setTargetAtTime(active ? .78 : 0, ctx.currentTime, active ? .22 : .025);
    if (active) {
      mix(previous);
      await Promise.all([ctx.resume(),track.play()]);
    } else {
      timer = window.setTimeout(() => {
        void ctx.suspend();
      }, 160);
    }
  }
  const visibility = () => void sync().catch(() => {});
  document.addEventListener("visibilitychange", visibility);
  return {
    set(value: boolean, position: number) {
      previous = position;
      enabled = value;
      return sync();
    },
    update(position: number, dt: number) {
      if (!enabled || document.hidden) return;
      mix(position);
      if (Math.abs(position-previous)<.00001) return;
      const delta = Math.abs(position - previous);
      const speed = Math.min(1, delta / dt * .42);
      const t = ctx.currentTime;
      const cue = [1.34, 2.54, 3.41, 4, 5.09, 6.24, 6.78].find(
        point => (previous < point) !== (position < point),
      );
      if (previous<6.24 && position>=6.24) fracture(1);
      else if (previous<6.07 && position>=6.07) fracture(.38);
      else if (cue) impact();
      previous = position;
      band.frequency.setTargetAtTime(280 + speed * 1600, t, .1);
      rush.gain.cancelScheduledValues(t);
      rush.gain.setTargetAtTime(.18 * speed, t, .09);
      // Reduced motion and idle frames can stop the render loop.
      rush.gain.setTargetAtTime(0, t + .14, .13);
    },
    dispose() {
      enabled = false;
      heartbeat.stop();
      wind.stop();
      track.dispose();
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", visibility);
      void ctx.close();
    },
  };
}


// This master is MPEG-1 Layer III, 128 kbps at 44.1 kHz. After ID3 and
// Info, every 49 frames occupy exactly 20480 bytes. Decode just two
// windows ahead instead of holding 23 minutes of stereo PCM in memory.
function ambientSet(ctx:AudioContext,output:AudioNode) {
  const url=sitePath("/sites/bio/funk-x-tech-remaster.mp3");
  const session=(navigator as Navigator & {audioSession?:{type:string}}).audioSession;
  const original=session?.type;
  if(session && original==="auto")session.type="ambient";
  const abort=new AbortController();
  const header=462, block=20480, frames=53716, perWindow=490;
  const seconds=1152/44100;
  let full:ArrayBuffer|undefined;
  let nextTime=0;
  let initial:Promise<void>|undefined;
  let retry:number|undefined;
  let pending=0;
  let cursor=perWindow;
  async function schedule(first:number){
    // Include previous frames for the MP3 bit reservoir and a short crossfade.
    const pre=first?49:0;
    const count=Math.min(perWindow,frames-first);
    const from=header+(first-pre)/49*block;
    const end=first+count===frames?22451557:header+(first+count)/49*block;
    let bytes:ArrayBuffer;
    if(full)bytes=full.slice(from,end);
    else{
      const res=await fetch(url,{headers:{Range:"bytes="+from+"-"+(end-1)},signal:abort.signal});
      if(!res.ok)throw new Error("Trilha indisponível");
      bytes=await res.arrayBuffer();
      if(res.status===200){
        full=bytes;
        bytes=full.slice(from,end);
      }
    }
    const buffer=await ctx.decodeAudioData(bytes);
    if(abort.signal.aborted)return;
    const node=ctx.createBufferSource(), level=ctx.createGain();
    node.buffer=buffer;
    node.connect(level).connect(output);
    const overlap=pre?.018:0;
    const start=Math.max(ctx.currentTime+.01,nextTime-overlap);
    const offset=pre*seconds-overlap;
    const duration=Math.min(buffer.duration-offset,count*seconds+overlap);
    nextTime=start+duration;
    level.gain.setValueAtTime(0,start);
    level.gain.linearRampToValueAtTime(1,start+(overlap||.005));
    level.gain.setValueAtTime(1,nextTime-.018);
    level.gain.linearRampToValueAtTime(0,nextTime);
    node.start(start,offset,duration);
    node.onended=()=>{
      node.disconnect();
      level.disconnect();
      if(!abort.signal.aborted)refill();
    };
  }
  // Keep requests in order even if the next window stalls past the current one.
  function refill(){
    if(++pending===1)loadNext();
  }
  function loadNext(){
    void schedule(cursor).then(()=>{
      cursor=cursor+perWindow>=frames?0:cursor+perWindow;
      if(--pending && !abort.signal.aborted)loadNext();
    }).catch(()=>{
      if(!abort.signal.aborted)retry=window.setTimeout(loadNext,1800);
    });
  }
  return {
    play(){
      initial??=schedule(0).then(()=>{if(!abort.signal.aborted)refill();});
      return initial;
    },
    dispose(){
      abort.abort();
      clearTimeout(retry);
      if(session && original==="auto" && session.type==="ambient")session.type=original;
    },
  };
}
