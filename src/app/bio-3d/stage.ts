import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { sitePath } from "../site-path";
import { gallery as galleryMotion } from "./gallery";
import { exhibition } from "./projects";
import { flightPose, lightTunnel } from "./flight";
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
    progress(15 + 9*loaded);
    schedule();
  }
  const sky = space();
  const map = flareMap();
  const particles = dust(mobile ? 12500 : 18200);
  const key = new THREE.DirectionalLight(0xc5cfff, 1.35);
  key.position.set(-3, 6, 3);
  const lamp = new THREE.PointLight(0x146cff, 60, 12);
  scene.add(sky, particles, key, lamp, new THREE.HemisphereLight(0xcbd6ff, 0x141449, .55));

  const opening = new THREE.Group();
  opening.position.z = -8;
  scene.add(opening);
  const rockMaterial = basalt();
  const stones = Array.from({ length: 6 }, (_, i) => meteor(i * 13));
  const rocks = Array.from({ length: 44 }, (_, i) => {
    const item = new THREE.Mesh(stones[i % stones.length], rockMaterial);
    const angle = i < 8 ? Math.PI * .25 * i + .012 : i * 2.39996 + .35;
    const distance = i < 8 ? 1.92 + .13 * Math.sin(i * 4) : 2.7 + i * .145;
    const size = i < 8 ? .35 + .178 * Math.abs(Math.sin(i * 3.5)) : .12 + .53 * Math.random();
    item.scale.set(size, size * (1.2 + .28 * Math.sin(i)), size * .81);
    item.position.set(Math.cos(angle) * distance, Math.sin(angle) * distance, i < 8 ? .61 * Math.cos(i * 2) : Math.sin(i) * 3.5);
    item.rotation.set(i, i * 1.7, i * .9);
    opening.add(item);
    return item;
  });
  const origins = rocks.map(rock=>rock.position.clone());
  const chips = new THREE.InstancedMesh(meteor(27,2),rockMaterial,mobile ? 320 : 740);
  const chip = new THREE.Object3D();
  for (let i=0;i<chips.count;i++) {
    const angle=i*2.4, r=1.4+Math.random()**1.6*6;
    chip.position.set(r*Math.cos(angle),r*Math.sin(angle),(Math.random()-.5)*11);
    chip.rotation.set(i,i*3.4,angle);
    chip.scale.setScalar(.008+.11*Math.random()**4);
    chip.updateMatrix();
    chips.setMatrixAt(i,chip.matrix);
  }
  opening.add(chips);
  const star = new THREE.Group();
  const hot = flare(map, 0x065bff, 7.5, 7.5, .85);
  const core = flare(map, 0xeeffff, 1.13, 1.13, 1);
  star.add(hot, core, flare(map, 0x086aff, 7, .29, 1), flare(map, 0x138bff, .32, 8, 1));
  star.add(beam([[-4.6, 0, 0], [0, 0, 0], [4.6, 0, 0]], .016,false,true));
  star.add(beam([[0,-9,0], [0,0,0], [0,9,0]], .014));
  const strands = filaments();
  star.add(strands);
  const refraction = flare(map,0x1c81ff,2.1,2.1,.63);
  star.add(refraction);
  opening.add(star);
  const thread = beam([
    [0,-8,-4], [0,-2,-7], [0,0,-8], [.54,.7,-11], [2,-1,-15], [-2,-1.4,-19],
    [-2.4,1.4,-22], [-1.9,-.8,-24], [0,-1.12,-24.3], [2.1,-.74,-26.4], [3,.2,-29], [2,1,-32],
    [-2.3,.5,-36], [-4,-.65,-39], [0,-.8,-40.7], [3.4,.24,-41], [.22,-.52,-44],
    [-3,1.8,-49], [-3.3,2.5,-53], [3.5,-1,-56], [2,1.5,-59], [-3.4,1,-62],
    [-3,-1.3,-65], [3.6,.45,-69], [3,2.6,-72], [-2,2.4,-74], [-2,-1.5,-77],
    [1.4,-1,-80], [1,2.8,-84], [-3,.2,-89], [3,-1,-92], [1,.8,-97], [-2.8,-.74,-102], [2,.6,-106], [0,1,-114],
  ], .019);
  scene.add(thread);

  const count = mobile ? 19500 : 35000;
  const forest = meadow(false,count);
  const field = meadow(true,count);
  forest.group.position.z = -26;
  field.group.position.z = -40;
  scene.add(forest.group,field.group);
  const relics = Array.from({length: 36},(_,i) => {
    const rock = new THREE.Mesh(stones[i%6],rockMaterial);
    const size = i<8 ? .26 + (i%4)*.13 : .08+Math.random()*.46;
    rock.position.set((i%2 ? 1 : -1)*(1.4+Math.random()*4), i<8 ? .9+i*.41 : -1.72, Math.sin(i*45)*3.1);
    rock.scale.set(size*1.22,size,size*.9);
    rock.rotation.set(i,i*.84,i*2.7);
    forest.group.add(rock);
    return rock;
  });
  const relicOrigins = relics.map(rock=>rock.position.clone());
  forest.group.position.y=-1.36;
  field.group.position.y=-.43;
  const loader = new THREE.TextureLoader();
  const relic = rosary(map);
  scene.add(relic.group);
  const portal = gateway(map);
  portal.position.set(0,.1,-40);
  portal.rotation.set(-.12,.26,-.16);
  scene.add(portal);
  const tags = [new THREE.Vector3(-1.25,1.1,.24), new THREE.Vector3(1.25,-.12,.24), new THREE.Vector3(-1.25,-.91,.24)];
  const projected = new THREE.Vector3();
  function texture(url: string) {
    const map=loader.load(url,assetReady,undefined,assetReady);
    map.colorSpace=THREE.SRGBColorSpace;
    return map;
  }
  const photos = Array.from({ length:7 },(_,i)=>texture(sitePath(`/sites/bio/press/photo-${i+1}.jpg`)));
  const projection = film(clipUrl,photos[4],schedule);
  const stageScreen = new THREE.Mesh(new THREE.PlaneGeometry(2.32,4.22),projection.material);
  stageScreen.position.z=-.04;
  portal.add(stageScreen);
  const clip = film(sitePath("/sites/bio/motion-tech-funk.mp4"),photos[0],schedule,1);
  const album = new THREE.Mesh(new THREE.PlaneGeometry(3.65,3.65),new THREE.MeshBasicMaterial({
    map:texture(cover), transparent:true, side:THREE.DoubleSide, alphaTest:.02, fog:false,
  }));
  scene.add(album);
  const exhibit=exhibition(scene,map,photos[2]);
  const cards = [...order,1].map((num,index)=>{
    const i=num-1;
    const art = display(photos[i],[1,.73,1.5,.667,.698,.75,.75][i],index===7 ? clip.material : undefined);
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
  const basePose = new Map<THREE.Bone,THREE.Quaternion>();
  const joints = new Map<string,THREE.Bone>();
  let mixer: THREE.AnimationMixer | undefined;
  let clipLength = 0;
  const artist = new THREE.Group();
  scene.add(artist);
  let stopped = false;
  new GLTFLoader().load(sitePath("/sites/bio/xandrielly.glb"), ({ scene: model, animations }) => {
    if (stopped) return release(model);
    const bounds = new THREE.Box3().setFromObject(model);
    const scale = 3.45 / bounds.getSize(new THREE.Vector3()).y;
    model.position.copy(bounds.getCenter(new THREE.Vector3())).multiplyScalar(-scale);
    model.scale.setScalar(scale);
    if (animations.length) {
      const clip = animations[0];
      mixer = new THREE.AnimationMixer(model);
      clipLength = clip.duration;
      mixer.clipAction(clip).play();
    }
    model.traverse(node=>{ if (node instanceof THREE.Bone) joints.set(node.name,node); });
    artist.add(model);
    assetReady();
  },undefined,assetReady);

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  let target = 0;
  let position = 0;
  let frame = 0;
  let time = 0;
  let previous = 0;
  let pointerX = 0;
  let pointerY = 0;
  let pan = 0;
  let tilt = 0;
  let narrow = false;
  let quality = 1;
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
      if (++samples >= 50) {
        samples = 0;
        const next = clamp(quality + (frameTime > 40 ? -.15 : frameTime < 21 ? .075 : 0), .58, 1);
        if (Math.abs(next-quality) > .01) {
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
    const still = stillFrame(target);
    position = calm ? still : lerp(position, target, speed);
    if (Math.abs(position-target) < .0001) position = target;
    const motion = calm ? 0 : Math.min(1,Math.abs(position-last)/dt*.49);
    update(position,dt);
    pan = lerp(pan, calm ? 0 : pointerX, speed);
    tilt = lerp(tilt, calm ? 0 : pointerY, speed);
    const step = Math.min(6,Math.floor(position));
    const t = smoothstep(position,step,step+1);
    const stops = [0,-3.38,-18,-32,-46,-60,-74,-102];
    const gallery = smoothstep(position,4.5,4.86)*(1-smoothstep(position,5.8,5.98));
    const z=step===2 ? lerp(-18,-32,smoothstep(position,2.59,3)) :
      step===5 ? lerp(-60,-74,smoothstep(position,5.82,6)) : lerp(stops[step],stops[step+1],t);
    const sway=Math.sin(position*Math.PI)*(1-gallery);
    const yaw=exhibit(position,time,narrow);
    const orbit=smoothstep(position,2,2.08)*(1-smoothstep(position,2.56,2.7));
    const side=Math.sin(yaw*4)*orbit;
    const dive=Math.exp(-((position-2.688)**2)/.004);
    const surface=smoothstep(position,6.3,6.91);
    camera.position.set(.44*sway*(1-orbit)+pan*.25+Math.sin(yaw)*.66-side*.8,
      .22*sway+tilt*.22-dive*.56+.25*orbit*Math.cos(yaw*4), z-orbit*.66*Math.cos(yaw)+side*.45);
    camera.rotation.set(tilt*.017+.08*dive-.044*orbit,pan*.025-yaw,.14*sway+.15*side+.15*Math.sin(surface*6.28),"YXZ");
    const power = water.begin(now,dt,calm);
    lensFX.uniforms.pointer.value.copy(water.point);
    lensFX.uniforms.flow.value.copy(water.flow);
    lensFX.uniforms.strength.value=power;
    lensFX.uniforms.time.value=time;
    const green = smoothstep(position,1.18,1.86) * (1-smoothstep(position,2.59,2.91));
    const fire = smoothstep(position,2.7,2.97)*(1-smoothstep(position,3.31,3.68));
    const flash = Math.exp(-((position-3.39)**2)/.003) + .44*Math.exp(-((position-1.33)**2)/.004);
    const dash = smoothstep(position,6.26,6.69);
    sky.material.uniforms.fire.value = fire;
    sky.material.uniforms.dusk.value = 0;
    fog.color.setRGB(.002,.008+.031*green,.036+.056*fire);
    fog.density = .054+.028*green+.021*fire;
    sky.material.uniforms.green.value = green;
    sky.material.uniforms.time.value = time + position * 8;
    sky.material.uniforms.light.value = flash + .3*fire + dash*(.76+.19*Math.sin(time*2.5));
    lamp.color.setRGB(.026+.045*fire,.19+.47*green,1);
    lamp.position.set(Math.sin(time*.4)*.26+Math.sin(yaw)*5.45,.15+green*1.7,z-Math.cos(yaw)*(6.65-green*1.43));
    lamp.intensity = 37 + Math.sin(time*2.2)*3 + flash*33;
    particles.material.uniforms.time.value = time;
    particles.material.uniforms.green.value = green;
    particles.material.uniforms.motion.value = motion + dash*.35;
    particles.material.uniforms.fade.value = (1-.46*dash)*(1+.53*gallery+.58*(1-smoothstep(position,.8,1.14)));
    chips.rotation.z = -time*.041;
    opening.visible = position < 1.65;
    opening.rotation.z = time*.023 + .24*position;
    opening.updateMatrixWorld();
    strands.material.uniforms.time.value=time;
    refraction.scale.setScalar(1.9+.48*Math.sin(time*2.1));
    if (opening.visible) rocks.forEach((rock,i) => {
      rock.position.copy(origins[i]);
      rock.position.y += .118*Math.sin(time*.76+i);
      rock.position.x += .064*Math.cos(time*.52+i);
      water.displace(rock,.22,.98);
      rock.rotation.y = i + time * (.045 + .012*(i%6));
      rock.rotation.z = .4*i + time*.035;
    });
    for (const strand of thread.children) {
      if (strand instanceof THREE.Mesh) strand.material.uniforms.strength.value = smoothstep(position, .92, 1.46);
    }
    star.rotation.z = -opening.rotation.z + .22 * position;
    hot.material.opacity = .84 + .13 * Math.sin(time*2.8);
    forest.group.visible=position>1.32 && position<2.9;
    relic.group.visible=position>1.35 && position<2.127;
    forest.group.position.z=lerp(-26,-18,orbit);
    forest.group.position.y=lerp(-1.36,-.74,orbit);
    forest.group.rotation.y=-yaw;
    relics.forEach(rock=>{rock.visible=orbit<.17;});
    field.group.visible = portal.visible = position > 2.59 && position < 3.57;
    const tagOpacity = smoothstep(position,2.78,2.96)*(1-smoothstep(position,3.17,3.33));
    if (position >= 2.48 && position <= 3.52) canvas.parentElement?.style.setProperty("--tags",String(tagOpacity));
    forest.wind.value = field.wind.value = time+position*2;
    if (forest.group.visible) {
      forest.group.updateMatrixWorld();
      relics.forEach((rock,i)=>{
        rock.position.copy(relicOrigins[i]);
        if (i<8) {
          rock.rotation.x=time*.12+i;
          rock.position.y+=.22*Math.sin(time*.72+i);
        }
        water.displace(rock,.2,.84);
      });
    }
    relic.group.scale.setScalar(narrow ? .865 : 1.04);
    relic.group.position.set(.095*Math.sin(time*.63),(narrow ? .74 : .33)+.09*Math.sin(time*.77),-26);
    relic.group.rotation.set(-.1+.16*Math.cos(time*.53),.29*Math.sin(time*.64)+(position-2)*2.03,.08*Math.sin(time*.57));
    if (relic.group.visible) relic.swing(time,calm ? 0 : clamp((position-last)/dt,-1,1));
    water.displace(relic.group,.33,.68);
    clip.play(!document.hidden && !calm && position>5.08 && position<5.93);
    projection.play(!document.hidden && !calm && position>2.63 && position<3.48);
    portal.scale.setScalar(narrow ? .86 : 1);
    portal.position.set(0,(narrow ? .78 : .28)+.1*Math.sin(time*.83),-40);
    water.displace(portal,.31,.49);
    portal.rotation.y = .26 + .27 * Math.sin(time*.51) + (position-3)*.52;
    portal.rotation.z = -.24+.13*Math.sin(time*.29);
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
    const approach = smoothstep(position,3.47,3.87);
    const depart = smoothstep(position,4.16,4.56);
    album.visible=position>3.43 && position<4.56;
    album.position.set(4.6*(1-approach)-5.7*depart,.49+.16*Math.sin(time*.77),-54-2*(1-approach));
    album.rotation.set(.1*Math.sin(time*.47),1.51*(1-approach)-1.55*depart+.22*Math.sin(time*.68),.11*Math.cos(time*.56));
    album.scale.setScalar(narrow ? Math.min(1,camera.aspect*1.91) : 1.16);
    water.displace(album,.39,1.39);

    const focus=visit(position,time,calm);
    const breakout = smoothstep(position, 6, 6.42);
    const reach = smoothstep(position, 6.24, 6.57);
    const flight = smoothstep(position, 6.36, 6.77);
    shell.visible = position > 5.874 && breakout < 1;
    halo.visible = shell.visible;
    halo.material.opacity = smoothstep(position,5.875,5.962)*(.44+.16*Math.sin(time*2))*(1-breakout);
    shell.material.uniforms.opening.value = breakout;
    shell.material.uniforms.shine.value = smoothstep(position, 5.76, 6.12);
    shell.rotation.y = time * .16 + breakout * .4;
    shell.scale.set(.78, 1.33, .78);
    shell.position.set(0,.32+.083*Math.sin(time),-82);
    water.displace(shell,.3,.45*(1-breakout));
    tunnel.visible=dash>0 && !calm;
    tunnel.material.uniforms.time.value=time+position*1.31;
    tunnel.material.uniforms.intensity.value=dash;
    tunnel.material.uniforms.aspect.value=camera.aspect;
    const burst = Math.exp(-((position - 6.24) ** 2) / .003);
    pulse.position.set(0, .3, z - 3.8);
    pulse.material.opacity = .88 * burst;

    artist.visible = position > 5.874;
    if (artist.visible) {
      const pose = smoothstep(position, 5.87, 6.88);
      for (const [bone,q] of basePose) bone.quaternion.copy(q);
      mixer?.setTime(pose*clipLength*.999);
      const stroke = time*1.8 + flight*11.4;
      const drift = calm ? 0 : .22+.78*reach;
      joints.forEach((bone,name)=>{
        if (!basePose.has(bone)) basePose.set(bone,bone.quaternion.clone());
        else basePose.get(bone)?.copy(bone.quaternion);
        const sign=name.endsWith("L") ? 1 : -1;
        if (name.startsWith("Shoulder")) {
          bone.rotateZ(sign*drift*(.39*Math.sin(stroke)+.63*flight));
          bone.rotateX(.37*drift*Math.cos(stroke));
        } else if (name.startsWith("Elbow")) bone.rotateX(.33*drift*Math.sin(stroke-.75));
        else if (name.startsWith("Wrist")) bone.rotateZ(.31*drift*Math.sin(stroke-1.13)*sign);
        else if (name.startsWith("Hip")) bone.rotateX(.27*drift*Math.sin(stroke)*sign);
        else if (name.startsWith("Knee")) bone.rotateX(.29*drift*Math.sin(stroke-.62)*sign);
        else if (name==="Neck") bone.rotateY(.29*Math.sin(stroke*.58)*drift);
        else if (name==="Torso") bone.rotateX(.11*Math.cos(stroke)*drift);
      });
      flightPose(joints,flight,time);
      const turn = .84*(1-breakout)-.27*Math.sin(breakout*Math.PI)+.097*Math.sin(time*.8);
      const glide=Math.sin(flight*Math.PI);
      const distance=8-(narrow ? 2.09 : 3.26)*reach-.25*glide+.72*flight;
      const end=smoothstep(position,6.72,7);
      artist.position.set(
        shell.position.x*(1-breakout)+camera.position.x*breakout+(narrow ? .43 : 1.26)*glide
          +end*(narrow ? -.1 : 1.42)+.2*flight*Math.sin(time*.94),
        shell.position.y*(1-breakout)+.13*breakout+.118*Math.sin(time*1.34)*breakout+(narrow ? .73 : .22)*end+.08*glide,
        lerp(-82,z-distance,breakout),
      );
      artist.rotation.set(-.26+.32*reach+.925*flight+.046*flight*Math.sin(time*1.73),turn,
        -.12+.16*glide+.135*Math.cos(time*1.08)*reach,"YXZ");
      artist.scale.setScalar(1+.12*glide+.14*flight);
      portraitLight.position.set(artist.position.x-.94,artist.position.y+1.87,artist.position.z+3.47);
      portraitLight.intensity=25+burst*24+flight*8;
    } else {
      portraitLight.intensity = 0;
    }
    lensFX.uniforms.focus.value = lerp(lerp(focus,3.6,dive),3.3,reach);
    lensFX.uniforms.speed.value = motion*.78;
    lensFX.uniforms.fade.value = 0;
    lensFX.uniforms.flare.value = calm ? 0 : flash*.84 + burst*.55;
    lensFX.draw(scene);
    if (loaded >= 9 && !ready) {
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
    renderer.setPixelRatio(quality * Math.min(1.6, window.devicePixelRatio, Math.sqrt((mobile ? 820000 : 1750000) / (width*height))));
    renderer.setSize(width,height,false);
    particles.material.uniforms.height.value = canvas.height;
    lensFX.resize();
    schedule();
  }

  function move(event: PointerEvent) {
    pointerX = event.clientX / window.innerWidth - .5;
    pointerY = .5 - event.clientY / window.innerHeight;
  }
  function visibility() {
    if (document.hidden) { projection.play(false); clip.play(false); }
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
      if (!previous) position = target;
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
      release(scene);
      water.dispose();
      clip.dispose();
      projection.dispose();
      lensFX.dispose();
      renderer.dispose();
    },
  };
}
