import type { current } from "./current";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { flare } from "./world";
import { silver } from "./props";

const {smoothstep}=THREE.MathUtils;

function eye(glow:THREE.Texture){
  const group=new THREE.Group(),metal=silver(),ice=silver(true);
  for(const sign of [-1,1]){
    const points=[];
    for(let i=0;i<=36;i++){
      const t=i*Math.PI/36;
      points.push(new THREE.Vector3(1.78*Math.cos(t),sign*.78*Math.sin(t)**1.55,.28*Math.sin(t)));
    }
    group.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),48,.083,7),metal));
    for(let j=1;j<12;j++){
      const a=j*Math.PI/12, blade=new THREE.Mesh(new THREE.ConeGeometry(.105,.46+.59*Math.sin(a)**6,5),metal);
      blade.position.set(1.9*Math.cos(a),sign*(.78*Math.sin(a)**1.55+.24),0);
      blade.rotation.z=-sign*.95*Math.cos(a)+(sign<0?Math.PI:0);
      group.add(blade);
    }
  }
  const iris=new THREE.Mesh(new THREE.SphereGeometry(.69,40,24),ice);
  const slit=new THREE.Mesh(new THREE.OctahedronGeometry(1),new THREE.MeshBasicMaterial({color:0x01041b}));
  slit.scale.set(.138,.56,.13);slit.position.z=.703;
  const glint=flare(glow,0x9bfdff,.61,.53,1);glint.position.set(.15,.24,.86);
  const rim=new THREE.Mesh(new THREE.TorusGeometry(.7,.035,10,64),metal);
  group.add(iris,slit,glint,rim);
  return group;
}

function crown(glow: THREE.Texture) {
  const group=new THREE.Group();
  const metal=silver(), jewel=silver(true);
  const band=new THREE.Mesh(new THREE.CylinderGeometry(1.5,1.48,.55,80,1,true),metal);
  metal.side=THREE.DoubleSide;
  band.position.y=-.68;
  group.add(band);
  for(const y of [-.98,-.39]) {
    const ring=new THREE.Mesh(new THREE.TorusGeometry(1.5,.064,10,96),metal);
    ring.position.y=y;
    ring.rotation.x=Math.PI/2;
    group.add(ring);
  }
  for(let i=0;i<16;i++) {
    const tine=new THREE.Group();
    tine.rotation.y=i*Math.PI/8;
    const peak=i%2 ? .55 : 1.34+.24*Math.cos(i*1.57);
    const spine=new THREE.Mesh(new THREE.OctahedronGeometry(1),jewel);
    spine.position.set(0,peak*.28,1.51);
    spine.scale.set(.204,.49+peak*.25,.13);
    const gem=new THREE.Mesh(new THREE.OctahedronGeometry(.154),jewel);
    gem.position.set(0,-.68,1.56);
    tine.add(spine,gem);
    for(const sign of [-1,1]) {
      const path=new THREE.CatmullRomCurve3([
        new THREE.Vector3(sign*.47,-.43,1.43),new THREE.Vector3(sign*.28,.01,1.49),
        new THREE.Vector3(sign*.086,peak*.67,1.56),new THREE.Vector3(0,peak,1.62),
      ]);
      tine.add(new THREE.Mesh(new THREE.TubeGeometry(path,15,.056,7,false),metal));
    }
    const pearl=new THREE.Mesh(new THREE.ConeGeometry(.104,.68,6),metal);
    pearl.position.set(0,peak+.26,1.7); pearl.rotation.x=.32;
    const light=flare(glow,0x44ddff,.76,.55,.88);
    light.position.copy(pearl.position);
    tine.add(light,pearl);
    for(const sign of [-1,1]){
      const thorn=new THREE.Mesh(new THREE.ConeGeometry(.09,.68,5),metal);
      thorn.position.set(.166*sign,.1,1.64);thorn.rotation.set(.54,0,-.45*sign);
      tine.add(thorn);
    }
    group.add(tine);
  }
  return group;
}


function voice(glow:THREE.Texture){
  const group=new THREE.Group(),metal=silver(),blue=silver(true);
  const head=new THREE.Mesh(new THREE.CapsuleGeometry(.54,.89,10,30),blue);
  head.position.y=.45;
  group.add(head);
  for(let i=-5;i<=5;i++){
    const rib=new THREE.Mesh(new THREE.TorusGeometry(.55-.021*Math.max(0,Math.abs(i)-3)**2,.045,7,48),metal);
    rib.position.y=.45+i*.147;rib.rotation.x=Math.PI/2;group.add(rib);
  }
  const bow=new THREE.Mesh(new THREE.TorusGeometry(.84,.062,8,48,Math.PI),metal);
  bow.rotation.z=Math.PI;bow.position.y=.13;group.add(bow);
  const spike=new THREE.Mesh(new THREE.ConeGeometry(.165,1.24,6),metal);
  spike.rotation.z=Math.PI;spike.position.y=-1.25;group.add(spike);
  for(const s of [-1,1]){
    const fin=new THREE.Mesh(new THREE.ConeGeometry(.12,1.55,6),metal);
    fin.position.set(.84*s,.77,0);group.add(fin);
    for(let i=0;i<5;i++){
      const wave=new THREE.Mesh(new THREE.OctahedronGeometry(),blue);
      wave.position.set(s*(1.09+i*.19),.35,0);
      wave.scale.set(.063,[.4,.79,.47,.29,.13][i],.07);group.add(wave);
    }
    const star=flare(glow,0x73ddff,1,.4,.9);star.position.set(s*.84,.14,.15);group.add(star);
  }
  return group;
}
// Give each station its own field of debris. The stones travel with the
// station, independently of its tilt, and continue to react to the pointer.
export function stoneField(scene:THREE.Scene,stones:THREE.BufferGeometry[],material:THREE.Material,water:ReturnType<typeof current>,seed:number){
  const rocks=Array.from({length:16},(_,i)=>{
    const rock=new THREE.Mesh(stones[(seed+i)%stones.length],material);
    scene.add(rock);
    return rock;
  });
  return (anchor:THREE.Vector3,time:number,narrow:boolean,active:boolean)=>{
    rocks.forEach((rock,i)=>{
      rock.visible=active;
      if(!active)return;
      const n=seed*7+i, side=i%2?1:-1, low=i>=10;
      const row=Math.floor(i/2);
      const size=(narrow?.72:1)*(.14+.29*(.5+.5*Math.sin(n*4.77)));
      rock.scale.set(size*1.17,size,size*.89);
      rock.position.set(
        anchor.x+side*((narrow?1.76:3.05)+(narrow?.36:1.48)*(1+Math.sin(n*2.16))+.12*Math.sin(time*.56+n)),
        low ? -.55+.13*Math.cos(n) : anchor.y-.77+row*.92+.35*Math.sin(n*2.47)+.16*Math.sin(time*.7+n),
        anchor.z-1.14+1.57*Math.cos(n*3.97)+.18*Math.sin(time*.6+n)
      );
      rock.rotation.set(n+time*.1,n*.73+time*.15,n*.4);
      water.displace(rock,.22,.79);
    });
  };
}

// Bake the local transforms of solid decorations once, leaving animated parts alone.
export function batchMetal(root:THREE.Group){
  const batches=new Map<THREE.Material,THREE.Mesh[]>();
  root.updateMatrixWorld(true);
  root.traverse(node=>{
    if(!(node instanceof THREE.Mesh)||node instanceof THREE.InstancedMesh)return;
    const list=batches.get(node.material)??[];
    list.push(node);
    batches.set(node.material,list);
  });
  for(const [material,list] of batches){
    if(list.length<2)continue;
    const parts=list.map(mesh=>{
      const part=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();
      part.deleteAttribute("uv");
      return part.applyMatrix4(mesh.matrixWorld);
    });
    const merged=mergeGeometries(parts);
    parts.forEach(g=>g.dispose());
    if(!merged)continue;
    for(const mesh of list){mesh.removeFromParent();mesh.geometry.dispose();}
    root.add(new THREE.Mesh(merged,material));
  }
}

export function exhibition(scene:THREE.Scene,glow:THREE.Texture,rosary:THREE.Group,water:ReturnType<typeof current>,stones:THREE.BufferGeometry[],material:THREE.Material,compactMeshes=false){
  const pieces=[rosary,eye(glow),voice(glow),crown(glow)];
  if(compactMeshes)pieces.slice(1).forEach(batchMetal);
  scene.add(...pieces);
  const debris=pieces.map((_,i)=>stoneField(scene,stones,material,water,i));
  return (p:number,time:number,camera:THREE.PerspectiveCamera,mobile:boolean)=>{
    const narrow=camera.aspect<.9, compact=narrow&&camera.aspect>.52;
    const sweep=smoothstep(p,1.38,1.89)-1+smoothstep(p,2.012,2.148)
      +smoothstep(p,2.17,2.31)+smoothstep(p,2.33,2.47)+smoothstep(p,2.5,2.71);
    const halfWidth=Math.tan(THREE.MathUtils.degToRad(camera.fov/2))*camera.aspect;
    // Follow the rotating meadow along an open arc. Extend both ends beyond
    // the frustum so distant stations never wrap back into the shot.
    pieces.forEach((obj,i)=>{
      const off=i-sweep;
      // Skip culling and interaction work for stations well outside the view.
      if(mobile){
        const active=p>1.31 && p<2.89 && Math.abs(off)<1.65;
        obj.visible=active;
        if(!active){
          debris[i](obj.position,time,narrow,false);
          return;
        }
      }
      const angle=THREE.MathUtils.clamp(off,-1,1)*Math.PI/2;
      const z=-26-4.5*(1-Math.cos(angle));
      const depth=Math.max(8,camera.position.z-z);
      const edge=halfWidth*depth+(narrow?2.9:4.5);
      obj.position.set(off*edge,(narrow?(compact?1.12:1):.43)+.12*Math.sin(time+i),z);
      obj.rotation.set(.08+.14*Math.sin(time*.72+i),angle*.47+.25*Math.sin(time*.68+i),.098*Math.sin(.72*time+i),"YXZ");
      obj.scale.setScalar(i===0?(narrow?(compact?.72:.83):1.06):(narrow?(compact?.77:.89):i===3?1.05:1.17));
      water.displace(obj,.34,.73);
      debris[i](obj.position,time,narrow,Math.abs(off)<1.6&&p>1.32&&p<2.88);
    });
    return -sweep*Math.PI/2;
  };
}
