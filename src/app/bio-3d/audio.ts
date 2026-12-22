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
  const track = new Audio();
  track.loop = true;
  track.preload = "none";
  track.src = sitePath("/sites/bio/funk-x-tech-remaster.mp3");
  ctx.createMediaElementSource(track).connect(filter);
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

  let enabled = false;
  let timer: number | undefined;
  let previous = 0;
  let lastDepth = -1;
  function mix(position: number) {
    // Keep the same playhead under the water and above it.
    const depths = [1,.61,.78,.27,0,.015,1,0];
    const step = Math.min(6,Math.floor(position));
    const x = Math.max(0,Math.min(1,step===5 ? (position-5.82)*5.9 : step===6 ? (position-6.21)*1.65 : (position-step)*1.28));
    const depth = depths[step]+(depths[step+1]-depths[step])*x*x*(3-2*x);
    if (Math.abs(lastDepth-depth) < .001) return;
    lastDepth = depth;
    const now = ctx.currentTime;
    filter.frequency.setTargetAtTime(18200*Math.pow(.023,depth),now,.095);
    dry.gain.setTargetAtTime(.95-.51*depth,now,.12);
    wet.gain.setTargetAtTime(.036+.76*depth,now,.19);
  }

  function impact(crack: boolean) {
    const tone = ctx.createOscillator();
    const envelope = ctx.createGain();
    const t = ctx.currentTime;
    tone.frequency.setValueAtTime(crack ? 540 : 126, t);
    tone.frequency.exponentialRampToValueAtTime(38, t + .32);
    envelope.gain.setValueAtTime(.001, t);
    envelope.gain.exponentialRampToValueAtTime(.34, t + .025);
    envelope.gain.exponentialRampToValueAtTime(.001, t + 1.35);
    tone.connect(envelope).connect(master);
    tone.start();
    tone.stop(t + 1.36);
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
        track.pause();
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
      if (cue) impact(cue === 6.24);
      previous = position;
      band.frequency.setTargetAtTime(280 + speed * 1600, t, .1);
      rush.gain.cancelScheduledValues(t);
      rush.gain.setTargetAtTime(.18 * speed, t, .09);
      // Reduced motion and idle frames can stop the render loop.
      rush.gain.setTargetAtTime(0, t + .14, .13);
    },
    dispose() {
      enabled = false;
      track.pause();
      track.removeAttribute("src");
      track.load();
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", visibility);
      void ctx.close();
    },
  };
}
