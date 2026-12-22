import * as THREE from "three";

// Keep scene lighting linear until the last pass. Use the camera's real depth to soften close objects.
const phoneLens = `
  varying vec2 vUv;
  uniform sampler2D image,depth;
  uniform vec2 range,pixel,pointer;
  uniform float time,water,flare,strength,focus;

  // Short FXAA search in the existing pass. Skip directional taps on flat areas.
  float lumaAt(vec2 uv){
    return dot(texture2D(image,uv).rgb,vec3(.299,.587,.114));
  }
  vec3 fxaa(vec2 uv){
    vec3 center=texture2D(image,uv).rgb;
    float mid=dot(center,vec3(.299,.587,.114));
    vec2 h=pixel*.65;
    float nw=lumaAt(uv+vec2(-h.x,h.y)), ne=lumaAt(uv+h);
    float sw=lumaAt(uv-h), se=lumaAt(uv+vec2(h.x,-h.y));
    float lo=min(mid,min(min(nw,ne),min(sw,se)));
    float hi=max(mid,max(max(nw,ne),max(sw,se)));
    if(hi-lo<max(.025,hi*.16))return center;
    vec2 dir=vec2(nw+ne-sw-se,nw+sw-ne-se);
    float bias=max(.008,(nw+ne+sw+se)*.03125);
    dir=clamp(dir/(min(abs(dir.x),abs(dir.y))+bias),-4.,4.)*pixel/6.;
    vec3 edge=.5*(texture2D(image,uv-dir).rgb+texture2D(image,uv+dir).rgb);
    return mix(center,edge,.82);
  }
  void main(){
    vec2 aspect=vec2(pixel.y/pixel.x,1.);
    vec2 p=(vUv-pointer)*aspect;
    float reach=min(aspect.x,1.);
    float touch=strength*max(0.,1.-dot(p,p)*44./(reach*reach));
    // Small swells share the touch lookup, with no additional texture reads.
    vec2 swell=sin(vUv.yx*vec2(13.,9.)+vUv*4.+vec2(time*.84,-time*.61));
    vec2 uv=vUv+(.00155*water*swell-.18*p*touch*touch)/aspect;
    float z=texture2D(depth,uv).r;
    float d=range.x*range.y/(range.y-z*(range.y-range.x));
    vec3 color=fxaa(uv);
    float haze=smoothstep(10.,25.,d)*(1.-step(.99999,z));
    if(haze>.1 || d<focus*.64 || touch>.01){
      vec2 delta=pixel*(haze*2.2+touch*2.+max(0.,1.-d/focus)*4.);
      color.r=texture2D(image,uv+delta).r;
      color.b=texture2D(image,uv-delta).b;
    }
    color=mix(color,vec3(.005,.021,.067),haze*.72);
    vec2 v=uv-.5;
    float r=dot(v,v);
    color+=flare*vec3(.38,.78,1.46)/(1.+r*10.);
    gl_FragColor=vec4(color*(1.-r*.94),1.);
    #include <colorspace_fragment>
    float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))+floor(time*17.)*.0162));
    gl_FragColor.rgb+=(grain-.5)*.034;
  }`;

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
    water: { value: 1 }, strength: { value: 0 }, time: { value: 0 },
    focus: { value: 7 }, speed: { value: 0 }, flare: { value: 0 }, fade: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({
    uniforms, depthWrite: false, depthTest: false,
    defines: { SAMPLES: 10 },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv=uv;
        gl_Position=vec4(position.xy,0.,1.);
      }
    `,
    fragmentShader: mobile ? phoneLens : `
      varying vec2 vUv;
      uniform sampler2D image, depth;
      uniform vec2 range, pixel, pointer, flow;
      uniform float strength, time, water;
      uniform float focus, speed, flare, fade;
      void main(){
        vec2 aspect = vec2(pixel.y/pixel.x,1.);
        vec2 p = (vUv-pointer)*aspect;
        float radius = length(p);

          float field=strength*exp(-radius*radius*35.);
        float ring = sin(radius*52.-time*4.6)*exp(-radius*4.);
        vec2 displacement = field*(p*(.43+ring*.45)+flow*.044)/aspect;
        // Broad swells and shorter ripples keep refracting the scene at rest.
        vec2 q=(vUv-.5)*aspect;
        vec2 swell=sin(q.yx*vec2(12.,9.)+time*vec2(1.07,-.82)+1.6*sin(q*6.+time*.61));
        vec2 ripple=cos(q.yx*vec2(32.,24.)-time*1.66+2.1*swell);
        vec2 current=sin(q.yx*vec2(5.,7.)+time*vec2(-.57,.43)+swell*.82);
        vec2 swellUV=.82*water*(.0075*current+.0082*swell+.00235*ripple)/aspect;
        vec2 uv = vUv-displacement+swellUV;
        vec2 radial = uv-.5;
        float r = length(radial);
        vec2 split = swellUV*.15+displacement*.36 + radial*pixel*(r*r*6.);
        float z = texture2D(depth,uv).x;
        float d = range.x*range.y/(range.y-z*(range.y-range.x));
        // Compute defocus in view space. The clear depth also holds the sky
        // and luminous trails, which need a softer limit than opaque geometry.
        float coc=(d-focus)/max(d,.01);
        float nearBlur=15.*smoothstep(.12,1.55,-coc);
        float farBlur=8.6*smoothstep(.095,.545,coc);
        float blur=(nearBlur+mix(farBlur,2.35,step(.99999,z)))*clamp(.00125/pixel.y,.8,1.5);
        blur += 1.1*smoothstep(.34,.69,r)+field*1.45+speed*1.65;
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
        color.rb = mix(color.rb,offset.rb,min(.88,field*1.25+.32*r+.24*water));
        // Include distant prints, video surfaces and planets even when their
        // material bypasses Three's fog. Preserve the sky at clear depth.
        float haze=.76*smoothstep(10.,26.,d)*(1.-step(.99999,z));
        float mist=.54+.12*sin(q.y*9.+time*.37+current.x)+.07*cos(q.x*8.-time*.29);
        color=mix(color,vec3(.009,.038,.124)*mist,haze);
        color += flare*vec3(.38,.78,1.46)*exp(-r*3.);
        color += vec3(.002,.009,.016)*field*(.6+ring);
        color*=1.-.79*smoothstep(.24,.84,r);
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
        vec2 film=floor(gl_FragCoord.xy/max(1.,.00148/pixel.y));
        vec3 seed=fract(vec3(film,floor(time*22.))*.1031);
        seed+=dot(seed,seed.yzx+33.33);
        float grain=fract((seed.x+seed.y)*seed.z)-.5;
        gl_FragColor.rgb=(gl_FragColor.rgb+grain*.098+.011*sin(gl_FragCoord.y*2.4+time*.45))*(1.-fade);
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
