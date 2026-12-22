import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { flare } from "./world";
import { silver } from "./props";

function block(w:number,h:number,d:number,material:THREE.Material, radius=.04) {
  return new THREE.Mesh(new RoundedBoxGeometry(w,h,d,3,radius),material);
}

function slate() {
  const group=new THREE.Group();
  const ink=new THREE.MeshStandardMaterial({color:0x141a31,roughness:.43});
  const white=new THREE.MeshStandardMaterial({color:0xe5faff});
  const body=block(3.36,2.29,.22,ink,.08);
  body.position.y=-.31;
  group.add(body);
  const canvas=document.createElement("canvas");
  canvas.width=1024;
  canvas.height=610;
  const pen=canvas.getContext("2d")!;
  pen.fillStyle="#081528";
  pen.fillRect(0,0,1024,610);
  pen.fillStyle="#ccf7ff";
  pen.font="bold 55px monospace";
  pen.fillText("CARAS BRASIL   /   2019",52,84);
  pen.fillRect(50,117,924,4);
  pen.font="bold 189px Arial";
  pen.fillText("DRAG",43,308);
  pen.font="bold 66px Arial";
  pen.fillText("A ARTE DA RESISTÊNCIA",49,403,920);
  pen.fillRect(50,452,924,4);
  pen.font="bold 48px monospace";
  pen.fillText("EP. 02    /    XANDRIELLY XANDON",50,545,916);
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  const title=new THREE.Mesh(new THREE.PlaneGeometry(3.19,1.9),new THREE.MeshBasicMaterial({map,fog:false}));
  title.position.set(0,-.37,.115);
  group.add(title);
  const hinge=new THREE.Group();
  for(const rail of [group,hinge]) {
    const bar=block(3.42,.325,.25,ink);
    bar.position.set(rail===group ? 0 : 1.55,rail===group ? .88 : 0,.016);
    rail.add(bar);
    for(let j=0;j<7;j++){
      const stripe=block(.22,.334,.008,white,.004);
      stripe.position.set(bar.position.x-1.42+j*.478,bar.position.y,.149);
      stripe.rotation.z=rail===group ? -.48 : .48;
      rail.add(stripe);
    }
  }
  hinge.position.set(-1.55,1.23,0);
  const bolt=new THREE.Mesh(new THREE.CylinderGeometry(.129,.129,.09,24),silver());
  bolt.rotation.x=Math.PI/2;
  bolt.position.z=.17;
  hinge.add(bolt);
  group.add(hinge);
  return {group,hinge};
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
  for(let i=0;i<10;i++) {
    const tine=new THREE.Group();
    tine.rotation.y=i*Math.PI/5;
    const peak=i%2 ? .56 : 1.12;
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
    const pearl=new THREE.Mesh(new THREE.SphereGeometry(.111,14,10),metal);
    pearl.position.set(0,peak,1.62);
    const light=flare(glow,0x44ddff,.76,.55,.88);
    light.position.copy(pearl.position);
    tine.add(light,pearl);
    group.add(tine);
  }
  return group;
}

function television(picture: THREE.Texture) {
  const tv=new THREE.Group();
  const metal=silver();
  const black=new THREE.MeshStandardMaterial({color:0x101329,roughness:.45});
  tv.add(block(3.44,2.48,1.19,metal,.25));
  const face=block(3.27,2.32,.22,black,.19);
  face.position.z=.57;
  tv.add(face);
  const panel=new THREE.PlaneGeometry(2.43,1.92,36,30);
  const pos=panel.attributes.position;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i)/1.216, y=pos.getY(i)/.96;
    pos.setZ(i,.18*(1-x*x)*(1-y*y));
  }
  const screen=new THREE.Mesh(panel,new THREE.MeshBasicMaterial({map:picture,fog:false}));
  screen.position.set(-.248,0,.70);
  tv.add(screen);
  for (const sign of [-1,1]) {
    const knob=new THREE.Mesh(new THREE.CylinderGeometry(.166,.17,.09,30),metal);
    knob.position.set(1.29,sign*.24+.51,.75);
    knob.rotation.x=Math.PI/2;
    const wire=new THREE.Mesh(new THREE.CylinderGeometry(.018,.026,1.36,8),metal);
    wire.position.set(.4*sign,1.76,0);
    wire.rotation.z=-.68*sign;
    tv.add(wire,knob);
  }
  for (let i=0;i<9;i++) {
    const vent=block(.347,.031,.066,metal);
    vent.position.set(1.29,-.94+i*.099,.69);
    tv.add(vent);
  }
  return tv;
}

// The camera follows the inside of a circular exhibition. Each piece faces the centre.
export function exhibition(scene:THREE.Scene, glow:THREE.Texture, photo:THREE.Texture) {
  const board=slate();
  const objects=[board.group,crown(glow),television(photo)];
  scene.add(...objects);
  return (position:number,time:number,narrow:boolean)=>{
    const sweep=THREE.MathUtils.smoothstep(position,2.01,2.15)
      +THREE.MathUtils.smoothstep(position,2.17,2.31)
      +THREE.MathUtils.smoothstep(position,2.33,2.47)
      +THREE.MathUtils.smoothstep(position,2.49,2.675);
    const angle=sweep*Math.PI/2;
    board.hinge.rotation.z=.105+.17*(1+Math.sin(time*1.87));
    objects.forEach((obj,i)=>{
      obj.visible=position>2.005 && position<2.68;
      const theta=(i+1)*Math.PI/2;
      obj.position.set(8.45*Math.sin(theta),.57+.1*Math.sin(time+i),-18-8.45*Math.cos(theta));
      obj.rotation.set(.1+.124*Math.sin(time*.66+i),-theta+.24*Math.sin(time*.64+i),.07*Math.cos(time*.62+i),"YXZ");
      obj.scale.setScalar(narrow ? .82 : 1.17);
    });
    return angle;
  };
}
