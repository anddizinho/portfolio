import * as THREE from "three";

const { clamp } = THREE.MathUtils;
type Drift = { offset: THREE.Vector3; velocity: THREE.Vector3 };

// Measure distance in screen space, then apply a damped spring in the object's parent space.
export function current(canvas: HTMLCanvasElement,camera: THREE.PerspectiveCamera) {
  const state = new WeakMap<THREE.Object3D,Drift>();
  const point = new THREE.Vector2(.5,.5);
  const target = point.clone();
  const flow = new THREE.Vector2();
  const projected = new THREE.Vector3();
  const push = new THREE.Vector3();
  const inverse = new THREE.Quaternion();
  let finger=false;
  let energy = 0;
  let last = -10000;
  let dt = 0;
  let calm = false;
  function move(x: number,y: number) {
    const rect=canvas.getBoundingClientRect();
    const u=clamp((x-rect.left)/rect.width,0,1);
    const v=clamp(1-(y-rect.top)/rect.height,0,1);
    if (performance.now()-last>900) point.set(u,v);
    target.set(u,v);
    last=performance.now();
  }
  const pointer = (e: PointerEvent) => {
    finger=e.pointerType==="touch";
    if(!finger||e.type==="pointerdown")move(e.clientX,e.clientY);
  };
  const touch = (e: TouchEvent) => {
    finger=true;
    if (e.touches.length===1) move(e.touches[0].clientX,e.touches[0].clientY);
  };
  window.addEventListener("pointerdown",pointer,{passive:true});
  window.addEventListener("pointermove",pointer,{passive:true});
  window.addEventListener("touchmove",touch,{passive:true});
  return {
    point,flow,
    begin(now: number, delta: number, reduced: boolean) {
      dt=delta;
      calm=reduced;
      const active=now-last<(finger?72:270);
      energy=calm ? 0 : THREE.MathUtils.damp(energy,active ? 1 : 0,active ? 19 : finger?13:3.4,dt);
      point.lerp(target,1-Math.exp(-dt*23));
      flow.subVectors(target,point).multiplyScalar(6).clampLength(0,1);
      camera.updateMatrixWorld();
      return energy;
    },
    displace(node: THREE.Object3D, radius: number, force: number) {
      if (calm) return;
      if(finger){radius*=.68;force*=.58;}
      let spring = state.get(node);
      if (!spring) {
        spring={offset:new THREE.Vector3(),velocity:new THREE.Vector3()};
        state.set(node,spring);
      }
      const {offset,velocity}=spring;
      projected.copy(node.position);
      const parent = node.parent;
      if (parent) projected.applyMatrix4(parent.matrixWorld);
      projected.project(camera);
      const dx = ((projected.x+1)*.5-point.x)*camera.aspect;
      const dy = (projected.y+1)*.5-point.y;
      const distance = Math.hypot(dx,dy);
      const amount=energy*force*(1-THREE.MathUtils.smoothstep(distance,.02,radius));
      push.set(dx+.004,dy+.008,0).normalize().multiplyScalar(amount);
      push.z=-.55*amount;
      if (parent) push.applyQuaternion(inverse.setFromRotationMatrix(parent.matrixWorld).invert());
      velocity.addScaledVector(push.sub(offset),dt*113).multiplyScalar(Math.exp(-dt*11));
      offset.addScaledVector(velocity,dt);
      node.position.add(offset);
    },
    dispose() {
      window.removeEventListener("pointerdown",pointer);
      window.removeEventListener("pointermove",pointer);
      window.removeEventListener("touchmove",touch);
    },
  };
}
