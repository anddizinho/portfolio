import { inscription } from "./sigils";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { ImprovedNoise } from "three/examples/jsm/math/ImprovedNoise.js";
import { flare } from "./world";

export function basalt(mobile=false) {
  if(mobile)return new THREE.MeshLambertMaterial({color:0x656473,vertexColors:true});
  const resolution=256;
  const data = new Uint8Array(resolution * resolution);
  const noise = new ImprovedNoise();
  for (let i = 0; i < data.length; i++) {
    const x = (i % resolution) / resolution, y = Math.floor(i / resolution) / resolution;
    let height = .4;
    for (let k = 4; k <= 128; k *= 2) {
      height += Math.abs(noise.noise(k*x,k*y,7)) / Math.sqrt(k);
    }
    data[i] = Math.min(255, 236*height);
  }
  const bumpMap = new THREE.DataTexture(data,resolution,resolution,THREE.RedFormat);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3,2);
  bumpMap.generateMipmaps = true;
  bumpMap.minFilter = THREE.LinearMipmapLinearFilter;
  bumpMap.magFilter = THREE.LinearFilter;
  bumpMap.needsUpdate = true;
  return new THREE.MeshStandardMaterial({
    color: 0x686467, roughness: .74, vertexColors: true, bumpMap, bumpScale: .085,
  });
}

export function silver(blue = false) {
  return new THREE.ShaderMaterial({
    uniforms: { gem: { value: Number(blue) } },
    vertexShader: `
      varying vec3 n, eye, local;
      void main(){
        vec4 pos = vec4(position,1.);
        vec3 norm = normal;
        #ifdef USE_INSTANCING
          pos = instanceMatrix*pos;
          norm = mat3(instanceMatrix)*norm;
        #endif
        vec4 v=modelViewMatrix*pos;
        n=normalMatrix*norm;
        local=position;
        eye=-v.xyz;
        gl_Position=projectionMatrix*v;
      }
    `,
    fragmentShader: `
      uniform float gem;
      varying vec3 n, eye, local;
      void main(){
        vec3 r=reflect(-normalize(eye),normalize(n));
        float v=r.y+.19*r.x;
        float reflection=.08+.09*sin(v*12.)+.76*exp(-abs(v-.2)*18.)+1.3*exp(-abs(v+.53)*39.);
        float bevel=pow(max(0.,1.-abs(dot(normalize(eye),normalize(n)))),3.);
        float engraving=1.-.52*pow(.5+.5*cos(95.*(local.y+local.x)),12.);
        vec3 color=vec3(.59,.63,.72)*(reflection*engraving+bevel*.53);
        color+=vec3(.025,.23,.93)*(.15+smoothstep(.02,.66,-v))*(.3+bevel);
        color += vec3(.35,.48,.62)*exp(-abs(r.x+.18)*13.);
        color = mix(color, color*vec3(.064,.21,.66)+vec3(.24,.66,1.)*(bevel+pow(max(0.,r.y),18.)),gem);
        gl_FragColor=vec4(color,1.);
      }
    `,
  });
}

export function gateway(map: THREE.Texture) {
  const gate = new THREE.Group();
  const metal = silver();
  const light = new THREE.MeshBasicMaterial({color:0x92ebff});
  const rail = new RoundedBoxGeometry(.234,4.66,.34,3,.043);
  const bar = new RoundedBoxGeometry(2.37,.234,.34,3,.036);
  const rivets = new THREE.InstancedMesh(new THREE.OctahedronGeometry(.037),metal,30);
  gate.add(rivets);
  const transform = new THREE.Matrix4();
  let index = 0;
  for (const sign of [-1,1]) {
    const post = new THREE.Mesh(rail,metal);
    post.position.x = sign*1.26;
    const end = new THREE.Mesh(bar,metal);
    end.position.y = sign*2.21;
    gate.add(post,end);
    for(const side of [-1,1]){
      for(let n=0;n<3;n++){
        const blade=new THREE.Mesh(new THREE.ConeGeometry(.12-.019*n,.98-.19*n,5),metal);
        blade.position.set(sign*(1.26+.105*n),side*(2.43-.09*n),0);
        blade.rotation.z=(side<0?Math.PI:0)-sign*side*.37*n;
        gate.add(blade);
      }
    }
    for (const side of [-1,1]) {
      const trim = new THREE.Mesh(new THREE.BoxGeometry(.016,4.54,.018),light);
      trim.position.set(sign*1.26 + side*.078,0,.164);
      const inlay = new THREE.Mesh(new THREE.BoxGeometry(2.36,.012,.018),light);
      inlay.position.set(0,sign*2.21 + side*.068,.165);
      gate.add(trim,inlay);
    }
    for (let i=-7;i<=7;i++) {
      rivets.setMatrixAt(index++,transform.makeTranslation(sign*1.26,i*.3,.175));
    }
    const glint = flare(map,0x6aabff,1.6,.23,.96);
    glint.position.set(1.24*sign,.82*sign,.24);
    gate.add(glint);
  }
  const fire = flare(map,0x153fff,12,7,.78);
  fire.position.set(0,-.65,-.82);
  gate.add(fire);
  return gate;
}

export function display(texture: THREE.Texture, aspect: number, index:number, movie?: THREE.MeshBasicMaterial) {
  const group = new THREE.Group();
  const height = 3.74, width = height*aspect;
  function curve(w: number,h: number) {
    const geo = new THREE.PlaneGeometry(w,h,40,1);
    const points = geo.attributes.position;
    for (let i = 0; i < points.count; i++) {
      const x = points.getX(i);
      points.setZ(i,.006*x*x);
    }
    geo.computeVertexNormals();
    return geo;
  }
  const rim = new THREE.Mesh(curve(width+.084,height+.084), silver());
  const edge = new THREE.Mesh(curve(width+.054,height+.054), new THREE.MeshBasicMaterial({color:0x130d1e}));
  edge.position.z = .012;
  const art = new THREE.Mesh(curve(width,height),movie ?? new THREE.MeshBasicMaterial({
    map: texture, transparent: false, fog: false, side: THREE.DoubleSide,
  }));
  art.position.z = .024;
  const tarot=new THREE.Mesh(curve(width+.064,height+.064),new THREE.MeshBasicMaterial({map:inscription(index,true),fog:false}));
  tarot.rotation.y=Math.PI;
  tarot.position.z=-.04;
  group.add(rim,edge,art,tarot);
  return group;
}


export function rosary(map: THREE.Texture,mobile=false) {
  const group = new THREE.Group();
  const silverMetal = silver();
  const sapphire = silver(true);
  const loop = new THREE.CatmullRomCurve3([
    [0,.02,0],[-.9,.3,.26],[-1.42,1.25,.13],[-1.03,2.34,-.12],
    [0,2.64,-.15],[1.21,2.25,.14],[1.39,1.19,.28],[.94,.33,-.14],
  ].map(p => new THREE.Vector3(...p)),true);
  const thread = new THREE.InstancedMesh(new THREE.CylinderGeometry(.016,.016,1,6),silverMetal,61);
  group.add(thread);
  const beads = new THREE.InstancedMesh(new THREE.SphereGeometry(1,mobile?8:16,mobile?6:12),sapphire,60);
  const rims = new THREE.InstancedMesh(new THREE.TorusGeometry(1,.084,mobile?3:5,mobile?12:24),silverMetal,60);
  const spikes = new THREE.InstancedMesh(new THREE.ConeGeometry(.051,.17,7),silverMetal,54);
  const marker = new THREE.Object3D();
  const up = new THREE.Vector3(0,1,0);
  const normal = new THREE.Vector3();
  const centers = Array.from({length:61},()=>new THREE.Vector3());
  const base = centers.slice(0,55).map((_,i)=>loop.getPointAt((Math.floor(i/11)*11+(i%11 ? .51+.89*(i%11) : 0))/55));
  const glints = Array.from({length:8},()=>flare(map,0x70dcff,.84,.23,.86));
  group.add(...glints);
  const segment=new THREE.Vector3();
  function swing(time:number,speed:number) {
    let index=0, glint=0;
    const wave=time*1.31;
    // Different phases along the strand let the pendant lag behind the heavier beads.
    for (let i=0;i<55;i++) {
      const {x,y,z}=base[i];
      const weight=1-y/2.8;
      centers[i].set(x*(.91+.072*Math.sin(wave+y))+.27*weight*Math.sin(wave-y*.82)+speed*.24*weight,
        y+.085*Math.cos(wave*1.32+x)*weight, z+.22*Math.sin(wave*1.16+x+y));
    }
    for (let j=0;j<6;j++) {
      const bend=.3*Math.sin(wave-j*.19)+.1*Math.cos(time*2-j*.25)+speed*.29;
      segment.set(Math.sin(bend),-Math.cos(bend),.18*Math.sin(wave-j*.25)).normalize();
      centers[j+55].copy(centers[j ? j+54 : 0]).addScaledVector(segment,.216);
    }
    pendant.rotation.set(.12*Math.sin(wave-.95),.52*Math.sin(wave-1.28),.36*Math.sin(wave-1.23)+speed*.26);
    pendant.position.set(0,-.916,0).applyEuler(pendant.rotation).add(centers[60]);
    for(let i=0;i<=60;i++) {
      const center=centers[i];
      const prev=centers[i===0 ? 54 : i===55 ? 0 : i-1];
      segment.subVectors(center,prev);
      marker.scale.set(1,segment.length(),1);
      marker.position.lerpVectors(prev,center,.5);
      marker.quaternion.setFromUnitVectors(up,segment.normalize());
      marker.updateMatrix();
      thread.setMatrixAt(i,marker.matrix);
      if (i===60) break;
      const large=i%11===0 || i===57 || i===59;
      const r=large ? .146 : .069;
      marker.position.copy(center);
      marker.rotation.set(i*.6,i*2.5,i*.8);
      marker.scale.setScalar(r);
      marker.updateMatrix();
      beads.setMatrixAt(i,marker.matrix);
      marker.rotation.set(.35*Math.sin(i),.24*Math.cos(i),0);
      marker.updateMatrix();
      rims.setMatrixAt(i,marker.matrix);
      if (large) {
        for (let j=0;j<6;j++) {
          const a = j*Math.PI/3+.14;
          normal.set(Math.cos(a),Math.sin(a),.27).normalize();
          marker.position.copy(center).addScaledVector(normal,r+.065);
          marker.scale.setScalar(1);
          marker.quaternion.setFromUnitVectors(up,normal);
          marker.updateMatrix();
          spikes.setMatrixAt(index++,marker.matrix);
        }
        glints[glint++].position.set(center.x-.04,center.y+.053,center.z+r);
      }
    }
    spikes.count=index;
    for(const mesh of [thread,beads,rims,spikes]) {
      mesh.instanceMatrix.needsUpdate=true;
      mesh.frustumCulled=false;
    }
  }
  group.add(beads,rims,spikes);
  const pendant = new THREE.Group();
  pendant.position.y = -2.06;
  // St Peter's cross, long end above the arms.
  for (const vertical of [true,false]) {
    const h = vertical ? 1.31 : .159, w = vertical ? .159 : .89;
    const beam = new THREE.Mesh(new RoundedBoxGeometry(w,h,.128,3,.032),silverMetal);
    beam.position.y = vertical ? .269 : 0;
    const stone = new THREE.Mesh(new RoundedBoxGeometry(w-.085,h-.085,.04,2,.014),sapphire);
    stone.position.set(0,beam.position.y,.055);
    pendant.add(beam,stone);
  }
  for (const [x,y] of [[0,.916],[0,-.385],[.445,0],[-.445,0],[0,0]]) {
    const stud = new THREE.Mesh(new THREE.OctahedronGeometry(.115),silverMetal);
    stud.position.set(x,y,.031);
    pendant.add(stud);
  }
  for(const [x,y] of [[0,.916],[0,-.385],[.445,0],[-.445,0]]){
    const tip=new THREE.Mesh(new THREE.ConeGeometry(.107,.39,5),silverMetal);
    tip.position.set(x+Math.sign(x)*.135,y+Math.sign(y)*.135,0);
    tip.rotation.z=-Math.atan2(x,y);
    pendant.add(tip);
  }
  group.add(pendant);
  return {group,swing};
}

export function film(url: string, poster: THREE.Texture, refresh: () => void, aspect = 2.32/4.22) {
  const video = document.createElement("video");
  video.crossOrigin = "anonymous";
  video.playsInline = video.loop = video.muted = true;
  video.preload = "none";
  video.src = url;
  const stream = new THREE.VideoTexture(video);
  stream.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshBasicMaterial({ map:poster, fog:false, side:THREE.DoubleSide });
  const overlay = url.endsWith("/palco.mp4");
  if (overlay) {
    // The temporary monochrome animation overlays the existing live photo.
    material.onBeforeCompile = shader => {
      shader.uniforms.portrait = {value:poster};
      shader.fragmentShader = "uniform sampler2D portrait;\n" + shader.fragmentShader.replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        vec3 photo=texture2D(portrait,vMapUv).rgb;
        float shine = 1.-smoothstep(.02,.94,diffuseColor.r);
        diffuseColor.rgb = photo*vec3(.48,.74,1.) + vec3(.075,.37,1.)*shine*.74;`,
      );
    };
  }
  let playing = false;
  video.onloadeddata = () => {
    const ratio = video.videoWidth/video.videoHeight/aspect;
    stream.repeat.set(Math.min(1,1/ratio),Math.min(1,ratio));
    stream.offset.set((1-stream.repeat.x)*.5,(1-stream.repeat.y)*.5);
    material.map=stream;
    refresh();
  };
  return {
    material, stream,
    play(active: boolean) {
      if (active===playing) return;
      playing=active;
      if (active) void video.play().then(() => { if (video.readyState>=2) material.map=stream; }).catch(() => { material.map=poster; });
      else video.pause();
    },
    dispose() {
      video.onloadeddata=null;
      video.pause();
      video.removeAttribute("src");
      video.load();
      stream.dispose();
    },
  };
}
