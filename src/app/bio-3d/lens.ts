import * as THREE from "three";

// Keep scene lighting linear until the last pass. Use the camera's real depth to soften close objects.
export function lens(renderer: THREE.WebGLRenderer, camera: THREE.PerspectiveCamera, mobile: boolean) {
  const target = new THREE.WebGLRenderTarget(1, 1, {
    depthTexture: new THREE.DepthTexture(1, 1),
  });
  const pass = new THREE.Scene();
  const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const uniforms = {
    image: { value: target.texture },
    depth: { value: target.depthTexture },
    range: { value: new THREE.Vector2(camera.near, camera.far) },
    pixel: { value: new THREE.Vector2() },
    pointer: { value: new THREE.Vector2(.5,.5) }, flow: { value: new THREE.Vector2() },
    strength: { value: 0 }, time: { value: 0 },
    focus: { value: 7 }, speed: { value: 0 }, flare: { value: 0 }, fade: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({
    uniforms, depthWrite: false, depthTest: false,
    defines: { SAMPLES: mobile ? 6 : 10 },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv=uv;
        gl_Position=vec4(position.xy,0.,1.);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform sampler2D image, depth;
      uniform vec2 range, pixel, pointer, flow;
      uniform float strength, time;
      uniform float focus, speed, flare, fade;
      void main(){
        vec2 aspect = vec2(pixel.y/pixel.x,1.);
        vec2 p = (vUv-pointer)*aspect;
        float radius = length(p);
        float field = strength*exp(-radius*radius*35.);
        float ring = sin(radius*42.-time*3.)*exp(-radius*6.);
        vec2 displacement = field*(p*(.48+ring*.24)+flow*.044)/aspect;
        vec2 uv = vUv-displacement;
        vec2 radial = uv-.5;
        float r = length(radial);
        vec2 split = displacement*.3 + radial*pixel*(r*r*6.);
        float z = texture2D(depth,uv).x;
        float d = range.x*range.y/(range.y-z*(range.y-range.x));
        float blur = 14.*smoothstep(.19,1.,(focus-d)/focus);
        blur += 2.4*smoothstep(.3,.69,r)+field*1.6+speed*2.;
        vec3 color = texture2D(image,uv).rgb;
        vec3 glow = vec3(0.);
        float noise = fract(52.982 * fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
        vec2 dir=vec2(cos(noise*6.28),sin(noise*6.28));
        for (int i=0;i<SAMPLES;i++) {
          dir=mat2(-.7374,.6755,-.6755,-.7374)*dir;
          float t=(float(i)+.5)/float(SAMPLES);
          vec2 delta=dir*pixel*sqrt(t)*(.64+blur);
          vec3 tap = texture2D(image,uv+delta-radial*t*speed*.085).rgb;
          color += tap;
          vec3 light=texture2D(image,uv+dir*pixel*(2.+18.*t*t)).rgb;
          glow+=max(light-.48,vec3(0.));
        }
        color=(color+glow*.64)/float(SAMPLES+1);
        vec3 offset = vec3(texture2D(image,uv+split).r,color.g,texture2D(image,uv-split).b);
        color.rb = mix(color.rb,offset.rb,min(.88,field*1.25+.32*r));
        color += flare*vec3(.38,.78,1.46)*exp(-r*3.);
        color += vec3(.002,.009,.016)*field*(.6+ring);
        color*=1.-.79*smoothstep(.24,.84,r);
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
        float grain=fract(noise+floor(time*20.)*.75488);
        gl_FragColor.rgb=(gl_FragColor.rgb+.039*(grain-.5)+.006*sin(gl_FragCoord.y*2.4))*(1.-fade);
      }
    `,
  });
  const plane = new THREE.PlaneGeometry(2,2);
  pass.add(new THREE.Mesh(plane, material));
  return {
    uniforms,
    resize() {
      const size = renderer.getDrawingBufferSize(new THREE.Vector2());
      target.setSize(size.x, size.y);
      uniforms.pixel.value.set(1 / size.x, 1 / size.y);
    },
    draw(scene: THREE.Scene) {
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      renderer.render(pass, ortho);
    },
    dispose() {
      plane.dispose();
      material.dispose();
      target.dispose();
    },
  };
}
