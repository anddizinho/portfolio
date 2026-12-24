import * as THREE from "three";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { sitePath } from "../site-path";
import { gallery as galleryMotion } from "./gallery";
import { batchMetal, exhibition, stoneField } from "./projects";
import { inscription } from "./sigils";
import { planets, lightTunnel } from "./flight";
import { photos as order, stillFrame } from "./timeline";
import { lens } from "./lens";
import { current } from "./current";
import { basalt, gateway, display, rosary, film } from "./props";
import { beam, filaments, crystal, dust, flare, flareMap, meadow, meteor, space } from "./world";

const { lerp, smoothstep, clamp } = THREE.MathUtils;

function release(root: THREE.Object3D) {
  const resources = new Set<THREE.BufferGeometry | THREE.Material | THREE.Texture | THREE.InstancedMesh>();
  root.traverse((node) => {
    if (node instanceof THREE.InstancedMesh) resources.add(node);
    if (node instanceof THREE.Mesh || node instanceof THREE.Points || node instanceof THREE.Sprite) {
      resources.add(node.geometry);
      resources.add(node.material);
      if (node.material.bumpMap) resources.add(node.material.bumpMap);
      if (node.material.map) resources.add(node.material.map);
    }
  });
  resources.forEach((resource) => {
    if (resource instanceof THREE.Texture) resource.image?.close?.();
    resource.dispose();
  });
}

export function mountStage(
  canvas: HTMLCanvasElement, cover: string, clipUrl: string,
  update: (position: number, dt: number) => void, progress: (percent: number) => void,
) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(54, 1, .06, 36);
  const fog = new THREE.FogExp2(0x020a26, .071);
  scene.fog = fog;
  const mobile = matchMedia("(pointer: coarse)").matches || window.innerWidth < 650;
  const water = current(canvas,camera);
  const lensFX = lens(renderer,camera,mobile);
  let loaded = 0;
  let ready = false;
  progress(9);
  function assetReady() {
    loaded++;
    if(!ready)progress(15 + 9*loaded);
    schedule();
  }
  const footage=document.createElement("video");
  footage.muted=footage.loop=footage.playsInline=true;
  footage.preload="none";
  footage.src=sitePath(mobile?"/sites/bio/ceu-dj-mobile.mp4":"/sites/bio/ceu-dj.mp4?v=ida-volta");
  const skyStream=new THREE.VideoTexture(footage);
  const sky=space(skyStream,mobile);
  let rolling=false;
  function playSky(on:boolean){
    if(rolling===on)return;
    rolling=on;
    if(on)void footage.play().catch(()=>{ /* Keep the procedural sky on autoplay denial. */ });
    else footage.pause();
  }
  const map = flareMap();
  const particles = dust(mobile ? 4800 : 18200);
  const key = new THREE.DirectionalLight(0xc5cfff, 1.35);
  key.position.set(-3, 6, 3);
  const lamp = new THREE.PointLight(0x146cff, 60, 12);
  scene.add(sky, particles, key, lamp, new THREE.HemisphereLight(0xcbd6ff, 0x141449, .55));

  const opening = new THREE.Group();
  opening.position.z = -8;
  scene.add(opening);
  const rockMaterial = basalt(mobile);
  const stones = Array.from({ length: 6 }, (_, i) => meteor(i * 13,mobile?3:12));
  const glyphs=Array.from({length:8},(_,i)=>inscription(i));
  const runes=Array.from({length:16},(_,i)=>{
    const item=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({
      map:glyphs[i%8],forceSinglePass:mobile,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
    }));
    const a=i*Math.PI/4+.37+Math.floor(i/8)*.11;
    const r=i<8?2.28:4.28;
    item.position.set(Math.cos(a)*r,Math.sin(a)*r,.39*Math.sin(i*3.6));
    item.scale.setScalar(i<8?1.37:.96);
    opening.add(item);
    return item;
  });
  const fragments=Array.from({length:17},(_,i)=>{
    const a=i<8?i*Math.PI/4:(i-8)*Math.PI*2/9+.13;
    const r=i<8?2.4+.31*Math.sin(i*2.64):3.58+1.69*Math.abs(Math.cos(i*5.3));
    const size=i<8?.24+.1*Math.cos(i*3):.24+.28*Math.sin(i)**2;
    const mesh=new THREE.Mesh(stones[i%6],rockMaterial);
    mesh.scale.set(size,size*(1.18+.26*Math.cos(i)),size*.84);
    const anchor=new THREE.Vector3(r*Math.cos(a),r*Math.sin(a),i<8?.69*Math.sin(i*3.6):1.6*Math.sin(i*2.7)+.75);
    opening.add(mesh);
    return {mesh,anchor};
  });
  const rockBatches=mobile?stones.map((geometry,index)=>{
    const batch=new THREE.InstancedMesh(geometry,rockMaterial,Math.ceil((fragments.length-index)/stones.length));
    batch.frustumCulled=false;
    opening.add(batch);
    return batch;
  }):[];
  if(mobile)for(const {mesh} of fragments)mesh.visible=false;
  const orbitAxis=new THREE.Vector3(0,0,1);
  const origins = runes.map(rock=>rock.position.clone());
  const chips = new THREE.InstancedMesh(meteor(27,mobile?0:2),rockMaterial,mobile ? 90 : 740);
  const chip = new THREE.Object3D();
  for (let i=0;i<chips.count;i++) {
    const angle=i*2.4, r=1.4+Math.random()**1.6*6;
    chip.position.set(r*Math.cos(angle),r*Math.sin(angle),(Math.random()-.5)*11);
    chip.rotation.set(i,i*3.4,angle);
    chip.scale.setScalar(.004+.026*Math.random()**4);
    chip.updateMatrix();
    chips.setMatrixAt(i,chip.matrix);
  }
  if(!mobile)opening.add(chips);
  const star = new THREE.Group();
  const hot = flare(map, 0x065bff, 7.5, 7.5, .85);
  const core = flare(map, 0xeeffff, 1.13, 1.13, 1);
  star.add(hot,core);
  const cross=new THREE.Group();
  cross.rotation.z=Math.PI/4;
  star.add(cross);
  cross.add(beam([[-4.6, 0, 0], [0, 0, 0], [4.6, 0, 0]], .016,false,true,mobile));
  const diagonal=beam([[-4.6,0,0],[0,0,0],[4.6,0,0]],.016,false,true,mobile);
  diagonal.rotation.z=Math.PI/2;
  cross.add(diagonal);
  const strands = filaments(mobile);
  cross.add(strands);
  const refraction = flare(map,0x1c81ff,2.1,2.1,.63);
  star.add(refraction);
  opening.add(star);
  const thread = beam([
    [0,0,-8], [1.25,1.25,-8.02], [1.76,1.86,-9], [.54,.7,-11], [2,-1,-15], [-2,-1.4,-19],
    [-2.4,1.4,-22], [-1.9,-.8,-24], [0,-1.12,-24.3], [2.1,-.74,-26.4], [3,.2,-29], [2,1,-32],
    [-2.3,.5,-36], [-4,-.65,-39], [0,-.8,-40.7], [3.4,.24,-41], [.22,-.52,-44],
    [-3,1.8,-49], [-3.3,2.5,-53], [3.5,-1,-56], [2,1.5,-59], [-3.4,1,-62],
    [-3,-1.3,-65], [3.6,.45,-69], [3,2.6,-72], [-2,2.4,-74], [-2,-1.5,-77],
    [1.4,-1,-80], [1,2.8,-84], [-1.7,.2,-89], [.8,-.83,-92], [.56,-.34,-97], [-1.6,-1.45,-102], [.16,.48,-106], [.58,.82,-109], [-.52,1.01,-113],[-.5,.13,-118],[0,.01,-135],
  ], .019,false,false,mobile);
  scene.add(thread);
  const path=(thread.children[0] as THREE.Mesh<THREE.TubeGeometry>).geometry.parameters.path;
  const guide=new THREE.Vector3(), drift=new THREE.Vector2();
  // The tail of the tube is monotone in Z. Sample its centre at the pilot's depth.
  function followThread(z:number,dash:number){
    let lo=0,hi=1;
    for(let i=0;i<15;i++){
      const mid=(lo+hi)*.5;
      path.getPoint(mid,guide);
      if(guide.z>z)lo=mid;
      else hi=mid;
    }
    const tail=smoothstep(-z,89,107)*dash;
    guide.x+=tail*drift.x;
    guide.y+=tail*drift.y;
    guide.z=z;
  }
  const skyTravel=planets(scene);
  const rays: THREE.ShaderMaterial[]=[];
  for(const source of [thread,cross])source.traverse(child=>{
    if(child instanceof THREE.Mesh && child.material.uniforms?.clock)rays.push(child.material);
  });

  const count = mobile ? 3900 : 35000;
  const forest = meadow(false,count);
  const field = meadow(true,count);
  forest.group.position.z = -33;
  for(const patch of forest.group.children)patch.scale.set(2.32,1,2.96);
  field.group.position.z = -40;
  scene.add(forest.group,field.group);
  const frameStones=stoneField(scene,stones,rockMaterial,water,4);
  forest.group.position.y=-1.36;
  field.group.position.y=-.43;
  const loader = new THREE.ImageLoader();
  const relic = rosary(map,mobile);

  const portal = gateway(map);
  if(mobile)batchMetal(portal);
  portal.position.set(0,.1,-40);
  portal.rotation.set(-.12,.26,-.16);
  scene.add(portal);
  const tags = [new THREE.Vector3(-1.25,1.1,.24), new THREE.Vector3(1.25,-.12,.24), new THREE.Vector3(-1.25,-.91,.24)];
  const projected = new THREE.Vector3();
  const pending: {at:number; load:()=>void}[]=[];
  function texture(url: string,at:number) {
    const map=new THREE.Texture();
    const load=()=>loader.load(url,image=>{
      if(stopped)return;
      map.image=image;
      map.needsUpdate=true;
      assetReady();
    },undefined,assetReady);
    if(mobile)pending.push({at,load});
    else load();
    map.colorSpace=THREE.SRGBColorSpace;
    return map;
  }
  const photos = Array.from({ length:7 },(_,i)=>texture(sitePath(`/sites/bio/press/photo-${i+1}.jpg`),i===4?1.6:3.06+i*.09));
  const projection = film(clipUrl,photos[4],schedule);
  const stageScreen = new THREE.Mesh(new THREE.PlaneGeometry(2.32,4.22),projection.material);
  stageScreen.position.z=-.04;
  portal.add(stageScreen);
  const clip = film(sitePath("/sites/bio/motion-tech-funk.mp4?v=ida-volta"),photos[0],schedule,1);
  const album = new THREE.Mesh(new THREE.PlaneGeometry(3.65,3.65),new THREE.MeshBasicMaterial({
    map:texture(cover,2.45), transparent:true, side:THREE.DoubleSide, alphaTest:.02, fog:false,
  }));
  scene.add(album);
  const exhibit=exhibition(scene,map,relic.group,water,stones,rockMaterial,mobile);
  const cards = [...order,1].map((num,index)=>{
    const i=num-1;
    const art=display(photos[i], [1,.73,1.5,.667,.698,.75,.75][i],index,index===order.length ? clip.material : undefined);
    art.renderOrder=index;
    scene.add(art);
    return art;
  });

  const visit=galleryMotion(camera,cards,water);
  const tunnel=lightTunnel();
  scene.add(tunnel);
  const shell = crystal();
  shell.position.z = -82;
  const pulse = flare(map, 0x51bcff, 13, 2, 0);
  const halo = flare(map,0x396bff,9,7,.48);
  halo.position.set(0,0,-83.94);
  scene.add(halo);
  const portraitLight = new THREE.PointLight(0xb4cdff, 0, 8);
  scene.add(shell, pulse, portraitLight);
  let mixer: THREE.AnimationMixer | undefined;
  let emerge: THREE.AnimationAction | undefined, fly: THREE.AnimationAction | undefined;
  const artist = new THREE.Group();
  const strandsInMotion: THREE.Mesh[]=[];
  scene.add(artist);
  let stopped = false;
  let requested=false;
  function loadArtist(){
    requested=true;
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load(sitePath(mobile?"/sites/bio/xandrielly-mobile.glb":"/sites/bio/xandrielly.glb"), ({ scene: model, animations }) => {
      if (stopped) return release(model);
      const bounds = new THREE.Box3().setFromObject(model);
      const scale = 3.45 / bounds.getSize(new THREE.Vector3()).y;
      model.position.copy(bounds.getCenter(new THREE.Vector3())).multiplyScalar(-scale);
      model.scale.setScalar(scale);
      if (animations.length>=2) {
        mixer=new THREE.AnimationMixer(model);
        emerge=mixer.clipAction(animations[0]).play();
        fly=mixer.clipAction(animations[1]).play();
        fly.weight=0;
      }
      model.traverse(node=>{
        if(node instanceof THREE.SkinnedMesh){
          node.frustumCulled=false;
          if(node.morphTargetInfluences?.length===2)strandsInMotion.push(node);
        }
      });
      artist.add(model);
      assetReady();
    },undefined,assetReady);
  }

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  let target = 0;
  let position = 0;
  let pursuit=0;
  let frame = 0;
  let tankFade = 0;
  let time = 0, travelTime=0, orbitTime=0;
  let previous = 0;
  let pointerX = 0;
  let pointerY = 0;
  let pan = 0;
  let tilt = 0;
  let narrow = false;
  let quality = 1;
  let fastWindows = 0;
  let frameTime = 24;
  let samples = 0;
  let lastTag = 0;

  function schedule() {
    if (!stopped && !frame && !document.hidden) frame = requestAnimationFrame(render);
  }

  function render(now: number) {
    frame = 0;
    const elapsed = now-previous;
    if (elapsed > 0 && elapsed < 1000 && ready && !reduced.matches) {
      frameTime = .94*frameTime + elapsed*.06;
      if (++samples >= (mobile?32:50)) {
        samples = 0;
        // Require two smooth sampling windows before increasing mobile resolution.
        if (mobile) fastWindows = frameTime < 20 ? fastWindows + 1 : 0;
        const next = mobile
          ? clamp(quality+(frameTime>27?-.11:fastWindows>=2?.055:0),.78,1.22)
          : clamp(quality+(frameTime>40?-.15:frameTime<21?.075:0),.58,1);
        if (Math.abs(next-quality) > .01) {
          fastWindows = 0;
          quality = next;
          resize();
        }
      }
    }
    const dt = clamp((now-previous) / 1000, .001, .06);
    previous = now;
    const calm = reduced.matches;
    if (!calm) time += dt;
    const speed = calm ? 1 : 1 - Math.exp(-dt * 10);
    const last = position;
    // Native touch scrolling already has inertia. Only smooth discrete wheel input.
    if(calm)position=stillFrame(target);
    else if(mobile)position=target;
    else {
      const follow=1-Math.exp(-dt*10);
      pursuit=lerp(pursuit,target,follow);
      position=lerp(position,pursuit,follow);
    }
    if(mobile){
      const next=pending.findIndex(item=>item.at<=target && target<5.96);
      if(next>=0)pending.splice(next,1)[0].load();
    }
    if(!requested && (mobile?target>=3.75:target>2.6||time>3))loadArtist();
    if (Math.abs(position-target) < .0001) position = target;
    const motion = calm ? 0 : Math.min(1,Math.abs(position-last)/dt*.49);
    update(position,dt);
    pan = lerp(pan, calm ? 0 : pointerX, speed);
    tilt = lerp(tilt, calm ? 0 : pointerY, speed);
    const step = Math.min(6,Math.floor(position));
    const t = smoothstep(position,step,step+1);
    const stops = [0,-3.38,-18,-32,-46,-60,-74,-102];
    const gallery = smoothstep(position,4.5,4.86)*(1-smoothstep(position,5.8,5.98));
    const z=step===4 ? lerp(-46,-60,smoothstep(position,4.21,5)) :
      step===2 ? lerp(-18,-32,smoothstep(position,2.59,3)) :
      step===5 ? -60-14*smoothstep(position,5.79,6) : lerp(stops[step],stops[step+1],t);
    const sway=Math.sin(position*Math.PI)*(1-gallery);
    const orbit=smoothstep(position,2,2.08)*(1-smoothstep(position,2.56,2.7));

    const dive=Math.exp(-((position-2.758)**2)/.0052);
    const surface=smoothstep(position,6.3,6.91);
    camera.position.set(.44*sway*(1-orbit)+pan*.25,
      .22*sway*(1-orbit)+tilt*.22-dive*1.66, z);
    camera.rotation.set(tilt*.017+.08*dive-.044*orbit,pan*.025,.14*sway*(1-orbit)+.15*Math.sin(surface*6.28),"YXZ");
    const power = water.begin(now,dt,calm);
    const yaw=exhibit(position,time,camera,mobile);
    lensFX.uniforms.pointer.value.copy(water.point);
    lensFX.uniforms.flow.value.copy(water.flow);
    lensFX.uniforms.strength.value=power;
    lensFX.uniforms.time.value=time;
    const green = smoothstep(position,1.18,1.86) * (1-smoothstep(position,2.59,2.91));
    const fire = smoothstep(position,2.7,2.97)*(1-smoothstep(position,3.31,3.68));
    const bloom=(at:number,width:number)=>Math.exp(-(((position-at)/width)**2));
    const flash=bloom(3.536,.049)+.44*bloom(1.33,.063)+.22*bloom(2.08,.028)
      +.19*bloom(2.24,.031)+.21*bloom(2.4,.03)+.38*bloom(2.75,.048)
      +.29*bloom(4.57,.075)+.22*bloom(5.876,.059);
    const dash = smoothstep(position,6.21,6.47);
    if(!calm)orbitTime+=dt*dash;
    const lap=orbitTime*.92+smoothstep(position,6.38,7)*3.6;
    const bank=lap+.19*Math.sin(lap*2);
    const thrust=.5+.5*Math.sin(lap-.48);
    if(!calm)travelTime+=dt*dash*(2.6+thrust*4.2+motion*2);
    drift.set((narrow?-.45:.26)+.2*Math.sin(time*.87), (narrow?.52:-.25)+.16*Math.cos(time*.71));
    lensFX.uniforms.water.value=calm?0:1-.84*dash;
    playSky(!calm&&!document.hidden&&position>3.1&&position<4.65);
    sky.material.uniforms.veil.value=rolling&&footage.readyState>=2
      ? smoothstep(position,3.546,3.776)*(1-smoothstep(position,4.34,4.61)) : 0;
    sky.material.uniforms.fire.value = fire;
    sky.material.uniforms.dusk.value = 0;
    fog.color.setRGB(.002,.008+.031*green,.036+.056*fire);
    fog.density = .054+.028*green+.021*fire+.036*flash;
    sky.material.uniforms.green.value = green;
    sky.material.uniforms.time.value = time + position * 8;
    sky.material.uniforms.light.value = flash + .3*fire + dash*(.76+.19*Math.sin(time*2.5));
    lamp.color.setRGB(.026+.045*fire,.19+.47*green,1);
    lamp.position.set(Math.sin(time*.4)*.26,.15+green*1.7,z-6.65+green*1.43);
    lamp.intensity = 37 + Math.sin(time*2.2)*3 + flash*33;
    particles.material.uniforms.time.value = time;
    particles.material.uniforms.green.value = green;
    particles.material.uniforms.motion.value = motion*(mobile?.48:1) + dash*.35;
    particles.material.uniforms.fade.value = (mobile?1.55:1)*(1-.46*dash)*(1+.53*gallery+.58*(1-smoothstep(position,.8,1.14)));
    chips.rotation.z = -time*.041;
    opening.visible = position < (mobile?1.43:1.65);
    if(mobile){
      // Avoid full-screen layers when the lens crosses the X.
      star.visible=z>-7.83;
      const near=smoothstep(-z,5.5,7.82);
      hot.scale.setScalar(8.6-7.4*near);
      core.material.opacity=1-near;
      refraction.material.opacity=.63*(1-near);
    }
    // Orbit each ring by scroll distance without spinning the glyphs or the X.
    const arc=calm?0:Math.min(position,1.55)*Math.PI;
    opening.rotation.z = .092*Math.sin(.43*time);
    opening.scale.setScalar(narrow ? .68 : 1);
    opening.updateMatrixWorld();
    strands.material.uniforms.time.value=time;
    refraction.scale.setScalar(1.9+.48*Math.sin(time*2.1));
    if (opening.visible) runes.forEach((rock,i) => {
      rock.position.copy(origins[i]).applyAxisAngle(orbitAxis,arc*(i<8?.76:.43));
      rock.position.y += .118*Math.sin(time*.76+i);
      rock.position.x += .064*Math.cos(time*.52+i);
      water.displace(rock,.22,.98);
      rock.rotation.set(.19*Math.sin(time+i),.46*Math.sin(time*.52+i),.21*Math.cos(time*.74+i));
      rock.material.opacity=.8+.2*Math.sin(time*2.1+i*1.5);
    });
    if(opening.visible)fragments.forEach(({mesh,anchor},i)=>{
      mesh.position.copy(anchor).applyAxisAngle(orbitAxis,arc*(i<8?.76:.43));
      mesh.position.y+=.115*Math.sin(time*.61+i);
      mesh.rotation.set(i+time*.083,i*1.63+time*.12,.41*i+time*.045);
      water.displace(mesh,.25,1.06);
      if(mobile){
        const batch=rockBatches[i%stones.length];
        mesh.updateMatrix();
        batch.setMatrixAt(Math.floor(i/stones.length),mesh.matrix);
        batch.instanceMatrix.needsUpdate=true;
      }
    });
    for(const ray of rays){
      ray.uniforms.drift.value.copy(drift);
      ray.uniforms.clock.value=time+travelTime;
      ray.uniforms.scroll.value=motion;
      ray.uniforms.strength.value=(mobile?1.32:1)*(ray.uniforms.travel.value>10?1.08+dash*1.45:1);
      ray.uniforms.flight.value=dash;
    }
    star.rotation.z = -opening.rotation.z;
    hot.material.opacity = (.84 + .13 * Math.sin(time*2.8))*(mobile?1-smoothstep(-z,5.5,7.82):1);
    forest.group.visible=position>1.32 && position<2.9;
    // Match the carousel's pivot and keep the grass under the moving camera on exit.

    forest.group.position.y=lerp(-1.36,-.74,Math.max(orbit,dive));
    forest.group.rotation.y=yaw;
    field.group.visible = portal.visible = position > 2.59 && position < 3.64;
    const tagOpacity = smoothstep(position,2.78,2.96)*(1-smoothstep(position,3.17,3.33));
    if (position >= 2.48 && position <= 3.52) canvas.parentElement?.style.setProperty("--tags",String(tagOpacity));
    forest.wind.value = field.wind.value = time+position*2;
    if (forest.group.visible && (!mobile || position<2.18)) relic.swing(time,calm ? 0 : clamp((position-last)/dt,-1,1));

    const tank = !calm && !document.hidden && position<1;
    clip.play(tank || (!document.hidden && !calm && position>4.91 && position<5.95));
    const showTank = tank && clip.material.map===clip.stream && clip.stream.image.readyState>=2;
    tankFade = showTank ? Math.min(1,tankFade+dt*2.4) : 0;
    sky.material.uniforms.tank.value = tankFade*(1-smoothstep(position,.04,1));
    sky.material.uniforms.footage.value = showTank ? clip.stream : skyStream;
    projection.play(!document.hidden && !calm && position>2.63 && position<3.57);
    const through=smoothstep(position,3.12,3.5);
    portal.scale.setScalar(narrow ? .86 : 1);
    portal.position.set(0,(narrow ? .78 : .28)+.1*Math.sin(time*.83),-40);
    water.displace(portal,.31,.49);
    portal.position.x=lerp(portal.position.x,camera.position.x,through);
    portal.position.y=lerp(portal.position.y,camera.position.y,through);
    frameStones(portal.position,time,narrow,field.group.visible);
    portal.rotation.y = (1-through)*(.26 + .27 * Math.sin(time*.51) + (position-3)*.52);
    portal.rotation.z = (1-through)*(-.24+.13*Math.sin(time*.29));
    portal.rotation.x=-.12*(1-through);
    if (position >= 2.5 && position <= 3.5 && (now-lastTag>32 || calm)) {
      camera.updateMatrixWorld();
      portal.updateMatrixWorld();
      tags.forEach((v,i) => {
        projected.copy(v).applyMatrix4(portal.matrixWorld).project(camera);
        const x = clamp(50+50*projected.x,18,82);
        const y = clamp(50-50*projected.y,28,58);
        canvas.parentElement?.style.setProperty("--x"+i,x+"%");
        canvas.parentElement?.style.setProperty("--y"+i,y+"%");
      });
      lastTag = now;
    }
    const approach = smoothstep(position,3.39,3.8);
    const depart = smoothstep(position,4.36,4.61);
    const beat=smoothstep(position,3.83,4.32);
    album.visible=position>3.39 && position<4.61;
    album.position.set(4.6*(1-approach)-5.7*depart+(narrow?0:1.15),(narrow?.56:-.51)+.16*Math.sin(time*.77),-54-2*(1-approach));
    album.rotation.set(.1*Math.sin(time*.47),1.51*(1-approach)-1.55*depart+.22*Math.sin(time*.68)+.54*Math.sin(beat*Math.PI*2),.11*Math.cos(time*.56));
    album.scale.setScalar((narrow ? Math.min(.79,camera.aspect*1.48) : 1.16)*(1+.12*Math.sin(beat*Math.PI)));
    water.displace(album,.39,1.39);

    const focus=visit(position,time,calm,dt);
    const breakout = smoothstep(position, 6, 6.42);
    const reach = smoothstep(position, 6.24, 6.57);
    const flight = smoothstep(position, 6.29, 6.57);
    const eggDepth=camera.position.z+82;
    const approachEgg=smoothstep(position,5.46,5.75);
    const transmission=approachEgg*(1-.67*smoothstep(9,24,eggDepth));
    shell.material.uniforms.transmission.value=transmission;
    shell.visible=transmission>0 && breakout<1;
    halo.visible = shell.visible;
    halo.material.opacity = transmission*(.44+.16*Math.sin(time*2))*(1-breakout);
    shell.material.uniforms.opening.value = breakout;
    shell.material.uniforms.shine.value = smoothstep(position, 5.76, 6.12);
    shell.rotation.y = time * .16 + breakout * .4;
    shell.scale.set(.78, 1.33, .78);
    shell.position.set(0,.32+.083*Math.sin(time),-82);
    water.displace(shell,.3,.45*(1-breakout));
    tunnel.visible=dash>0 && !calm;
    tunnel.material.uniforms.time.value=time+travelTime*.68+position*3.9;
    tunnel.material.uniforms.intensity.value=dash;
    tunnel.material.uniforms.aspect.value=camera.aspect;
    const burst = Math.exp(-((position - 6.24) ** 2) / .003);
    pulse.position.set(0, .3, z - 3.8);
    pulse.material.opacity = .88 * burst;

    skyTravel(time+travelTime*.52,position,camera.aspect,z);
    const circle=calm?0:smoothstep(position,6.48,6.81);
    const chaseDepth=(narrow?6.4:5.1)+2.55*thrust;
    artist.visible = approachEgg>0;
    if (artist.visible) {
      if(mixer&&emerge&&fly){
        emerge.time=smoothstep(position,5.88,6.55)*emerge.getClip().duration*.999;
        emerge.weight=1-flight;
        fly.time=(time+travelTime*.12+flight*1.8)%fly.getClip().duration;
        fly.weight=flight;
        mixer.update(0);
        // Keep the hair moving underwater while the scroll-controlled pose is held.
        if(!calm){
          const phase=time*2.42+position*4+water.flow.x*power;
          for(const mesh of strandsInMotion){
            const weights=mesh.morphTargetInfluences!;
            weights[0]=Math.cos(phase);
            weights[1]=Math.sin(phase);
          }
        }
      }
      const turn=lerp(.66*(1-breakout),Math.PI,smoothstep(position,6.205,6.487))+.075*Math.sin(time*.8);
      const glide=Math.sin(flight*Math.PI);
      const distance=8-(narrow ? 2.09 : 3.26)*reach-.25*glide+.72*flight;
      const end=smoothstep(position,6.72,7);
      artist.position.set(
        shell.position.x*(1-breakout)+camera.position.x*breakout+(narrow ? .43 : 1.26)*glide
          +end*(narrow ? .14 : .94)+.2*flight*Math.sin(time*.94),
        shell.position.y*(1-breakout)+.13*breakout+.118*Math.sin(time*1.34)*breakout+(narrow ? .73 : .22)*end+.08*glide,
        lerp(-82,z-distance,breakout),
      );
      if(circle>0){
        followThread(z-chaseDepth,dash);
        const span=chaseDepth*Math.tan(THREE.MathUtils.degToRad(camera.fov/2));
        const radius=Math.min(span*.415,span*camera.aspect*.38);
        guide.x+=radius*Math.cos(bank);
        guide.y+=span*(narrow?.227:.306)*Math.sin(bank);
        artist.position.lerp(guide,circle);
      }
      artist.rotation.set(-.26+.26*reach+.046*flight*Math.sin(time*1.73)+circle*.21*Math.cos(bank),
        turn+circle*.24*Math.sin(bank),
        -.12+.16*glide+.135*Math.cos(time*1.08)*reach+circle*(.58*Math.sin(bank)+.13*Math.sin(2*bank)),"YXZ");
      artist.scale.setScalar(1+.08*glide-.2*flight+circle*(.065-.13*thrust));
      portraitLight.position.set(artist.position.x-.94,artist.position.y+1.87,artist.position.z+3.47);
      portraitLight.intensity=25*transmission+burst*24+flight*8;
    } else {
      portraitLight.intensity = 0;
    }
    lensFX.uniforms.focus.value = lerp(lerp(focus,2.55,dive),lerp(3.3,chaseDepth-.7,circle),reach);
    lensFX.uniforms.speed.value = motion*(mobile?.28:.78)+dash*(.22+.32*thrust);
    lensFX.uniforms.fade.value = 0;
    lensFX.uniforms.flare.value = calm ? 0 : flash*.84 + burst*.55;
    lensFX.draw(scene);
    if ((mobile || loaded >= photos.length+1) && !ready) {
      ready = true;
      progress(100);
    }
    if (!calm && !canvas.parentElement?.inert) schedule();
  }

  function resize() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    camera.aspect = width/height;
    narrow = camera.aspect < .9;
    camera.fov = THREE.MathUtils.clamp(54 / Math.min(1,camera.aspect*1.82), 54, 73);
    camera.updateProjectionMatrix();
    sky.material.uniforms.aspect.value = camera.aspect;
    const density = mobile
      ? Math.min(quality, window.devicePixelRatio, Math.sqrt(500000 / (width*height))*Math.min(1,quality))
      : quality * Math.min(1.45, window.devicePixelRatio, Math.sqrt(1750000 / (width*height)));
    renderer.setPixelRatio(density);
    renderer.setSize(width,height,false);
    particles.material.uniforms.height.value = canvas.height*(mobile?1.22:1);
    lensFX.resize();
    schedule();
  }

  function move(event: PointerEvent) {
    if(event.pointerType==="touch")return;
    pointerX = event.clientX / window.innerWidth - .5;
    pointerY = .5 - event.clientY / window.innerHeight;
  }
  function visibility() {
    if (document.hidden) { projection.play(false); clip.play(false); playSky(false); }
    else schedule();
  }
  const entry = new MutationObserver(schedule);
  if (canvas.parentElement) entry.observe(canvas.parentElement,{attributes:true,attributeFilter:["inert"]});
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  window.addEventListener("pointermove",move,{passive:true});
  document.addEventListener("visibilitychange", visibility);
  reduced.addEventListener("change",schedule);
  resize();
  return {
    seek(value: number) {
      target = value;
      if (!previous) position = pursuit = target;
      schedule();
    },
    dispose() {
      stopped = true;
      cancelAnimationFrame(frame);
      entry.disconnect();
      observer.disconnect();
      window.removeEventListener("pointermove",move);
      document.removeEventListener("visibilitychange",visibility);
      reduced.removeEventListener("change",schedule);
      mixer?.stopAllAction();
      artist.traverse(node=>{if(node instanceof THREE.SkinnedMesh)node.skeleton.dispose();});
      release(scene);
      water.dispose();
      playSky(false);
      footage.removeAttribute("src");
      footage.load();
      sky.material.uniforms.noiseMap.value?.dispose();
      skyStream.dispose();
      clip.dispose();
      projection.dispose();
      lensFX.dispose();
      renderer.dispose();
    },
  };
}
