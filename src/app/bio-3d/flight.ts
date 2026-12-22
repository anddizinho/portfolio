import * as THREE from "three";

// Continuously recycle light trails along the viewing direction, even at the scroll limit.
export function lightTunnel() {
  const material=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    uniforms:{time:{value:0},intensity:{value:0},aspect:{value:1}},
    vertexShader:`
      uniform float time, intensity, aspect;
      varying float amount, hue;
      varying vec2 coords;
      float hash(float f){return fract(sin(f*87.54)*5634.34);}
      void main() {
        float id=float(gl_InstanceID)+1.;
        float spin=hash(id)*6.283+sin(time*.56)*.047;
        float t=fract(hash(id+5.)+time*(.45+hash(id*12.)*.69));
        float radius=.054+t*t*1.34;
        float size=(.034+hash(id*6.)*.42)*t*t;
        vec2 n=vec2(cos(spin),sin(spin));
        vec2 q=n*(radius+position.x*size)+vec2(-n.y,n.x)*position.y*(.0011+.0072*hash(id+9.)*t);
        q.x/=aspect;
        q.y+=.066;
        gl_Position=vec4(q*2.,.999,1.);
        coords=uv;
        hue=hash(id*3.);
        amount=intensity*smoothstep(.12,.55,t)*(.04+.84*pow(hash(id*15.),3.));
      }
    `,
    fragmentShader:`
      varying float amount,hue;
      varying vec2 coords;
      void main(){
        float fade=pow(max(0.,sin(coords.x*3.14159)),1.2)*max(0.,1.-abs(coords.y*2.-1.));
        gl_FragColor=vec4(mix(vec3(.047,.24,1.),vec3(.56,.96,1.),hue),amount*fade);
      }
    `,
  });
  const mesh=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),material,940);
  mesh.frustumCulled=false;
  mesh.renderOrder=-1;
  return mesh;
}

const euler = new THREE.Euler();
const rotation = new THREE.Quaternion();
export function flightPose(joints: Map<string,THREE.Bone>, amount:number, time:number) {
  function set(name:string,x:number,y=0,z=0) {
    rotation.setFromEuler(euler.set(x,y,z,"ZXY"));
    joints.get(name)?.quaternion.slerp(rotation,amount);
  }
  const breath=Math.sin(time*1.73);
  const kick=Math.sin(time*2.2);
  set("Torso",-.16+.042*breath,.12,-.09);
  set("Neck",-.73-.054*breath,-.067,.1);
  set("ShoulderL",-2.53+.07*breath,.06,.46);
  set("ElbowL",-.1,0,-.047);
  set("WristL",.012,.05,.12);
  set("ShoulderR",.18+.11*breath,-.08,-.52+.064*kick);
  set("ElbowR",-.52+.09*kick,-.09,-.14);
  set("WristR",.16,.1,-.17);
  set("HipL",.09+.1*kick,0,.1);
  set("HipR",-.31-.09*kick,0,-.22);
  set("KneeL",.21+.11*kick);
  set("KneeR",.96-.19*kick);
  set("AnkleR",.57);
  set("AnkleL",.61);
}
