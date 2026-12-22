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


export function planets(scene:THREE.Scene){
  const group=new THREE.Group();
  scene.add(group);
  const orbs=Array.from({length:5},(_,i)=>{
    const material=new THREE.ShaderMaterial({
      uniforms:{tint:{value:new THREE.Color([0x5379cd,0x7665bb,0x4088bb,0x463c93,0x6188bd][i])}},
      vertexShader:`varying vec3 n,p;
        void main(){n=normalMatrix*normal;p=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`uniform vec3 tint;varying vec3 n,p;
        void main(){
          vec3 normal=normalize(n);
          float rim=pow(max(0.,1.-normal.z),3.);
          float light=max(0.,dot(normal,normalize(vec3(.4,.6,-.42))));
          float bands=.71+.12*sin(p.y*27.+sin(p.x*4.))+.05*cos(p.y*104.+p.z*7.);
          gl_FragColor=vec4(tint*(bands*light+.55*rim)+vec3(.005,.01,.035),1.);
        }`
    });
    const body=new THREE.Mesh(new THREE.SphereGeometry(1,36,24),material);
    if(i%2===0){
      const ring=new THREE.Mesh(new THREE.RingGeometry(1.24,1.91,96),new THREE.MeshBasicMaterial({color:0x759cff,side:THREE.DoubleSide,transparent:true,opacity:.3}));
      ring.rotation.x=1.31;body.add(ring);
    }
    group.add(body);return body;
  });
  return (time:number,p:number,aspect:number,z:number)=>{
    group.visible=p>6.42;
    if(!group.visible)return;
    group.position.z=z;
    orbs.forEach((body,i)=>{
      const t=(time*.043+i*.2+p*.25)%1;
      const size=THREE.MathUtils.smoothstep(p,6.42,6.9)*THREE.MathUtils.smoothstep(t,0,.15);
      body.scale.setScalar(size*(.81+.26*(i%3)));
      body.position.set((i%2?-1:1)*Math.min(6,6*aspect),2.25*Math.sin(i*2.2+.7),-30+31*t);
      body.rotation.set(.08*Math.sin(time*.3),.16*Math.cos(time*.1),i*.6+.3);
    });
  };
}
