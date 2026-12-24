import * as THREE from "three";
import { ImprovedNoise } from "three/examples/jsm/math/ImprovedNoise.js";

export function space(footage:THREE.VideoTexture,mobile=false) {
  // Cache noise for the phone's sky instead of hashing every octave per pixel.
  const noiseMap=mobile?new THREE.DataTexture(Uint8Array.from({length:128*128},()=>Math.random()*256),128,128,THREE.RedFormat):null;
  if(noiseMap){
    noiseMap.wrapS=noiseMap.wrapT=THREE.RepeatWrapping;
    noiseMap.minFilter=noiseMap.magFilter=THREE.LinearFilter;
    noiseMap.needsUpdate=true;
  }
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false,
    defines: { OCTAVES:5, PHONE:mobile?1:0 },
    uniforms: { noiseMap:{value:noiseMap}, footage:{value:footage}, veil:{value:0}, tank:{value:0}, time: { value: 0 }, green: { value: 0 }, aspect: { value: 1 }, light: { value: 0 }, fire: { value: 0 }, dusk: { value: 0 } },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 1., 1.);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform sampler2D footage,noiseMap;
      uniform float veil,tank;
      uniform float time, green, aspect, light, fire, dusk;
      vec3 skyFilm(vec2 at,float blur){
        vec2 d=blur*vec2(.5625,1.);
        vec3 c=texture2D(footage,at).rgb*.25;
        c+=.125*(texture2D(footage,at+vec2(d.x,0.)).rgb+texture2D(footage,at-vec2(d.x,0.)).rgb
                +texture2D(footage,at+vec2(0.,d.y)).rgb+texture2D(footage,at-vec2(0.,d.y)).rgb);
        c+=.0625*(texture2D(footage,at+d).rgb+texture2D(footage,at-d).rgb
                 +texture2D(footage,at+vec2(d.x,-d.y)).rgb+texture2D(footage,at-vec2(d.x,-d.y)).rgb);
        return c;
      }
      float hash(vec2 p) {
        vec3 p3 = fract(vec3(p.xyx) * .1031);
        p3 += dot(p3, p3.yzx + 33.33);
        return fract((p3.x+p3.y)*p3.z);
      }
      float noise(vec2 p) {
        vec2 i=floor(p), f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                   mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      float clouds(vec2 p) {
        float n=0., weight=.52;
        for(int i=0;i<OCTAVES;i++){
          n+=weight*noise(p);
          p=mat2(1.67,1.2,-1.2,1.67)*p+16.;
          weight*=.49;
        }
        return n;
      }
      void main() {
        vec2 p=(vUv-.5)*vec2(aspect,1.);
        float d=length(p);
        vec2 flow=p*4.+vec2(.04,-.032)*time;
        #if PHONE
          vec2 uvNoise=flow/128.;
          float warp=texture2D(noiseMap,uvNoise*1.9+.13).r;
          float cloud=.52*texture2D(noiseMap,uvNoise+warp*.009).r+.27*warp+.17*texture2D(noiseMap,uvNoise*5.7).r;
        #else
          float cloud=clouds(flow+clouds(flow+21.));
        #endif
        vec3 base=mix(vec3(.004,.015,.056),vec3(.006,.04,.064),green);
        vec3 ink=mix(vec3(.072,.265,.83),vec3(.024,.62,.64),green);
        ink=mix(ink,vec3(.18,.16,.92),fire);
        float caustic = pow(max(0.,1.-abs(cloud-.51)*5.),4.);
        #if PHONE
          float ray=texture2D(noiseMap,vec2((p.x+.26*p.y)*.21+time*.001,time*.0005)).r;
        #else
          float ray = noise(vec2((p.x+.26*p.y)*26.+time*.1,time*.054));
        #endif
        float shafts = pow(ray,3.)*smoothstep(-.32,.69,p.y);
        vec3 color=base+ink*pow(cloud,2.9)*(.39+1.18*exp(-d*3.));
        color+=ink*(.24+light*.65)*exp(-d*5.);
        color+=vec3(.13,.28,.42)*(shafts*.55+caustic*.112);
        color+=vec3(.21,.1,.46)*pow(cloud,4.)+.015*(hash(gl_FragCoord.xy)-.5);
        float horizon = exp(-abs(p.y+.085)*6.);
        color += fire*horizon*vec3(.034,.28,1.05)*(.32+cloud*1.3);
        color += green*vec3(.013,.29,.32)*cloud*exp(-length(p-vec2(.17,.12))*4.);
        color=mix(color,vec3(.003,.013,.06),dusk);
        // Composite only in the sky. All foreground geometry is drawn later.
        if(tank>.001){
          // Square footage behind the X, feathered into the existing sky.
          float size=mix(.82,1.14,smoothstep(.55,1.45,aspect));
          vec2 uv=.5+p/size;
          float edge=length((uv-.5)*2.);
          float mist=1.-smoothstep(.48,.995,edge+.08*(cloud-.5));
          if(mist>.001){
            vec3 live=texture2D(footage,uv).rgb;
            color+=live*vec3(.48,.61,.76)*mist*tank;
          }
        }else if(veil>.001){
          float wide=smoothstep(.78,1.38,aspect);
          vec2 center=vec2(.5,mix(.726,.669,wide));
          vec2 size=vec2(1.77778/aspect,1.)*mix(.505,.738,wide);
          vec2 uv=.5+(vUv-center)/size;
          float edge=length((uv-.5)*vec2(2.12,1.99));
          float mist=(1.-smoothstep(.53,1.,edge+(cloud-.5)*.15));
          if(mist>.001){
            #if PHONE
              vec3 live=texture2D(footage,uv).rgb;
            #else
              vec3 live=skyFilm(uv,.018*smoothstep(.33,.94,edge));
            #endif
            float alpha=veil*mist*(.78+.14*cloud);
            color=mix(color,live*vec3(.88,1.,1.1)+color*.34,alpha);
          }
        }
        gl_FragColor=sRGBTransferEOTF(vec4(color,1.));
      }
    `,
  }));
  sky.frustumCulled = false;
  sky.renderOrder = -10;
  return sky;
}

export function flareMap() {
  const sheet = document.createElement("canvas");
  sheet.width = sheet.height = 256;
  const brush = sheet.getContext("2d")!;
  const gradient = brush.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [point, strength] of [[0, 1], [.05,.92], [.16,.43], [.34,.16], [.6,.045], [1,0]]) {
    gradient.addColorStop(point, `rgba(255,255,255,${strength})`);
  }
  brush.fillStyle = gradient;
  brush.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(sheet);
}

export function flare(map: THREE.Texture, color: number, width: number, height: number, opacity: number) {
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map, color, opacity, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  sprite.scale.set(width, height, 1);
  return sprite;
}

export function beam(points: number[][], radius = .013, loop = false, taper = false, mobile=false) {
  const group = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)), loop);
  for (const [scale, opacity, color] of [[1,1,0xd1fbff],[2,.92,0x63dcff],[4,.49,0x147bff],[8,.18,0x0a56ff],[19,.11,0x173fff],[36,.045,0x173fff]]) {
    if(mobile && (scale===2 || scale===19))continue;
    const material = new THREE.ShaderMaterial({
      uniforms: { tint: { value: new THREE.Color(color) }, power: { value: opacity }, strength: { value: 1 }, drift: {value:new THREE.Vector2()}, clock: {value:0}, flight:{value:0}, travel: {value:curve.getLength()}, scroll: {value:0} },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `
        varying float facing, depth, along;
        uniform vec2 drift;
        uniform float flight;
        void main() {
          vec3 point=position;
          float tail=smoothstep(89.,107.,-point.z)*flight;
          point.xy+=tail*drift;
          vec4 pos = modelViewMatrix * vec4(point, 1.);
          facing = max(dot(normalize(normalMatrix * normal), normalize(-pos.xyz)),0.);
          depth = -pos.z;
          along=uv.x;
          gl_Position = projectionMatrix * pos;
        }
      `,
      fragmentShader: `
        uniform vec3 tint;
        uniform float power, strength, clock, travel, scroll, flight;
        varying float facing, depth, along;
        void main() {
          float falloff = smoothstep(.3, 3., depth) * (1. - smoothstep(9.+flight*8.,16.+flight*17.,depth));
          float phase=fract((along*travel-clock*4.6)/8.);
          float wave=exp(-pow(abs(phase-.68)*7.,2.));
          float crest=exp(-pow(abs(phase-.6)*26.,2.));
          float surge=.76+wave*1.85+crest*2.6+scroll*.84;
          gl_FragColor=vec4(mix(tint,vec3(.38,.87,1.),crest*.46),power*strength*pow(facing,mix(4.,1.18,flight))*falloff*surge);
          #include <colorspace_fragment>
        }
      `,
    });
    const tube=new THREE.TubeGeometry(curve,taper ? (mobile?48:128) : points.length*(mobile?6:16),radius*scale,mobile?5:12,loop);
    if (taper) {
      const vertices=tube.attributes.position;
      for (let i=0;i<vertices.count;i++) {
        const k = 1-THREE.MathUtils.smoothstep(Math.abs(vertices.getX(i)),.15,4.6);
        vertices.setXYZ(i,vertices.getX(i),vertices.getY(i)*k,vertices.getZ(i)*k);
      }
    }
    group.add(new THREE.Mesh(tube,material));
  }
  return group;
}

// Each triangle keeps its own pivot so the shell can open and reassemble in one draw.
export function crystal() {
  const facets = new THREE.IcosahedronGeometry(1.76, 5);
  const vertices = facets.getAttribute("position");
  // Sample by position so neighbouring faces share the same irregular edge.
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i), y = vertices.getY(i), z = vertices.getZ(i);
    const taper = 1-.145*y;
    vertices.setXYZ(i, taper*(x + .075 * noise.noise(x*3, y*3, z*3)),
      y+.067*noise.noise(z*3,x*3,y*3),
      taper*(z+.08*noise.noise(y*3,z*3,x*3)));
  }
  const pivots = new Float32Array(vertices.count * 3);
  const corners = new Float32Array(vertices.count * 3);
  const center = new THREE.Vector3();
  const point = new THREE.Vector3();
  for (let i = 0; i < vertices.count; i += 3) {
    center.set(0, 0, 0);
    for (let j = 0; j < 3; j++) center.add(point.fromBufferAttribute(vertices, i + j));
    center.divideScalar(3);
    for (let j = 0; j < 3; j++) {
      center.toArray(pivots, (i + j) * 3);
      corners[(i + j) * 3 + j] = 1;
    }
  }
  facets.setAttribute("pivot", new THREE.BufferAttribute(pivots, 3));
  facets.setAttribute("corner", new THREE.BufferAttribute(corners, 3));
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { opening: { value: 0 }, shine: { value: 0 }, transmission: { value: 0 } },
    vertexShader: `
      attribute vec3 pivot, corner;
      uniform float opening;
      varying vec3 vCorner, vEye, vNormal;
      varying float seed;
      void main() {
        seed = fract(sin(dot(pivot, vec3(73.4, 91.2, 48.7))) * 43758.54);
        float t = smoothstep(0., .88, opening - seed * .12);
        float spin = (seed-.5) * 15. * t;
        mat2 rotation = mat2(cos(spin), sin(spin), -sin(spin), cos(spin));
        vec3 q = position - pivot;
        q.xy = rotation * q.xy;
        q.yz = rotation * q.yz;
        vec3 n = normalize(pivot);
        n.xy = rotation * n.xy;
        n.yz = rotation * n.yz;
        vec3 pos = pivot * (1. + t * (1.7 + 3. * seed)) + q;
        pos.y -= 2. * t * t;
        vec4 view = modelViewMatrix * vec4(pos, 1.);
        vCorner = corner;
        vEye = -view.xyz;
        vNormal = normalMatrix * n;
        gl_Position = projectionMatrix * view;
      }
    `,
    fragmentShader: `
      varying vec3 vCorner, vEye, vNormal;
      varying float seed;
      uniform float opening, shine, transmission;
      void main() {
        vec3 n = normalize(vNormal);
        vec3 eye = normalize(vEye);
        float rim = pow(1. - min(1.,abs(dot(n, eye))), 2.);
        float edge = min(vCorner.x, min(vCorner.y, vCorner.z));
        float crack = 1. - smoothstep(0., max(.012, fwidth(edge)*1.1), edge);
        float highlight = pow(max(0., dot(reflect(-eye,n), normalize(vec3(.3,.78,.5)))), 18.);
        vec3 col = mix(vec3(.16,.075,.45), vec3(.52,.76,1.), seed);
        float reflection = exp(-27.*abs(reflect(-eye,n).y+.17));
        col = mix(col, vec3(.34,.81,1.), .36*shine);
        float light = .026 + 1.15*rim + .87*highlight + reflection*.16;
        light += crack*(.025+shine*.34)*(.16+1.6*seed*seed);
        float fade = (1. - smoothstep(.64,1.,opening)) * smoothstep(.3, 1.9, length(vEye));
        // Additive glass bypasses the depth buffer. Extinguish its highlights
        // in the mist while keeping a faint, diffuse silhouette at distance.
        float haze=smoothstep(9.,22.,vEye.z);
        col=mix(col,vec3(.16,.4,.86),haze);
        light=mix(light,.055+.28*rim,haze);
        gl_FragColor = vec4(col, light*fade*transmission);
        #include <colorspace_fragment>
      }
    `,
  });
  const mesh = new THREE.Mesh(facets, material);
  mesh.frustumCulled = false;
  return mesh;
}

const noise = new ImprovedNoise();
export function meteor(seed: number, detail = 12) {
  const rock = new THREE.IcosahedronGeometry(1, detail);
  const vertices = rock.getAttribute("position");
  const shades = [];
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i), y = vertices.getY(i), z = vertices.getZ(i);
    const sample = (f: number) => noise.noise(x*f + seed, y*f, z*f);
    const r = .97 + .32*sample(1.6) + .1*sample(4) + .05*sample(12) + .025*sample(35);
    vertices.setXYZ(i, x*r, y*r, z*r);
    const s = .78 + .35 * sample(21) + .23 * sample(8);
    shades.push(s, s, s);
  }
  rock.setAttribute("color", new THREE.Float32BufferAttribute(shades, 3));
  rock.computeVertexNormals();
  return rock;
}


export function dust(count: number) {
  const seeds = new Float32Array(count * 3);
  const geometry = new THREE.BufferGeometry();
  for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random();
  geometry.setAttribute("position", new THREE.BufferAttribute(seeds, 3));
  const points = new THREE.Points(geometry, new THREE.ShaderMaterial({
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    uniforms: {
      time: { value: 0 }, height: { value: 1 }, green: { value: 0 },
      motion: { value: 0 }, fade: { value: 1 },
    },
    vertexShader: `
      uniform float time, height, green, motion, fade;
      varying vec3 tint;
      varying float blur, speed;
      varying vec2 dir;
      void main(){
        float id = position.z * 526.;
        vec3 p = (position-.5)*vec3(19.,13.,24.);
        p.z = -mod(p.z+cameraPosition.z + time*.102,24.);
        p.xy += .48*vec2(sin(time*.31+id),cos(time*.4-id));
        p.y=mod(p.y+6.5+time*(.07+fract(id)*.11),13.)-6.5;
        vec4 v = modelViewMatrix*vec4(p.xy,p.z+cameraPosition.z,1.);
        float d = -v.z;
        blur = 1.-smoothstep(.5,4.2,d);
        float sparkle = .35+.65*pow(.5+.5*sin(id*7.2+time*2.),2.);
        float power = fract(id*14.492);
        speed = motion * smoothstep(.8,4.,length(p.xy));
        dir = normalize(v.xy+vec2(.0001));
        gl_PointSize = clamp((.009+.066*power*power + .083*blur)*height*(1.+speed*3.)/max(.1,d),1.2,100.);
        gl_Position = projectionMatrix*v;
        tint = mix(vec3(.12,.46,1.),vec3(.18,.84,.98),green);
        tint = mix(tint,vec3(.82,.91,1.),fract(id)*.83);
        tint *= sparkle * (.12+power) * smoothstep(.24,1.7,d) * (1.-smoothstep(9.,24.,d)) * fade;
      }
    `,
    fragmentShader: `
      varying vec3 tint;
      varying float blur, speed;
      varying vec2 dir;
      void main(){
        vec2 p=gl_PointCoord-.5;
        p.y*=-1.;
        p+=vec2(-dir.y,dir.x)*dot(p,vec2(-dir.y,dir.x))*speed*7.;
        float r = length(p);
        float glow = .32*exp(-r*9.)+1.-smoothstep(.018,.14,r);
        glow = mix(glow,.085*(1.-smoothstep(.21,.46,r))+.046*exp(-abs(r-.31)*61.),blur);
        gl_FragColor = vec4(tint,clamp(glow,0.,1.));
      }
    `,
  }));
  points.frustumCulled = false;
  return points;
}

// A segmented ribbon bends from a fixed root. Variation is per blade, gusts move across the whole slope.
export function meadow(fire: boolean, count: number) {
  const blades = new THREE.InstancedBufferGeometry();
  const stalk = new THREE.PlaneGeometry(1,1,1,count<10000?3:5);
  blades.index = stalk.index;
  blades.setAttribute("position", stalk.attributes.position);
  const roots = new Float32Array(count * 4);
  const height = (x: number, z: number) =>
    -2.44 + .71 * noise.noise(x*.46,z*.46,4) + .32*Math.sin(x*1.33+z*.61)
    + .46*Math.min(1,Math.abs(x)*.5) + (fire ? 0 : .3);
  for (let i = 0; i < count; i++) {
    const x = (Math.random() - .5) * 17;
    const z = (Math.random() - .5) * 12;
    roots.set([x,height(x,z),z,Math.random()],i*4);
  }
  blades.setAttribute("root", new THREE.InstancedBufferAttribute(roots, 4));
  const wind = { value: 0 };
  const grass = new THREE.Mesh(blades, new THREE.ShaderMaterial({
    uniforms: { time: wind, fire: { value: Number(fire) } },
    side: THREE.DoubleSide,
    vertexShader: `
      uniform float time, fire;
      attribute vec4 root;
      varying vec3 vColor;
      void main() {
        float s = root.w;
        float t = position.y+.5;
        float gust = sin(root.x*1.5+root.z*.84+time*1.68)+.5*sin(3.2*root.z+root.x+time*2.5);
        float h = (.28 + .96*s*s + .25*gust)*(.95+fire*.12);
        float angle = s*93.;
        float bend = .48*gust + .48*cos(angle)+.22;
        float width = (.023 + .03*fract(19.*s))*(1.-t*t)*position.x;
        vec3 p = root.xyz + vec3(width + t*t*h*bend, t*h*(1.-.24*abs(bend)*t), sin(angle)*t*t*.41);
        vec4 eye = modelViewMatrix * vec4(p,1.);
        gl_Position = projectionMatrix * eye;
        float rim = smoothstep(.3,1.,t);
        float shine = pow(max(0.,sin(11.*s+.52*gust)),18.);
        float light = exp(-length(p.xz-vec2(.64,1.))*.41);
        vec3 shadow = mix(vec3(.001,.01,.025),vec3(.004,.004,.035),fire);
        vec3 tip = mix(vec3(.024,.48,.56),vec3(.093,.34,1.35),fire);
        vColor = shadow + tip * (.06+light*1.7)*(.13+.7*fract(41.7*s)+shine)*t*t;
        vColor += vec3(.38,.71,1.)*shine*light*rim*rim*(.36+fire);
        vColor *= .24+.76*smoothstep(.4,5.,-eye.z);
        vColor *= 1.-smoothstep(11.,22.,-eye.z);
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      void main() { gl_FragColor = vec4(vColor, 1.); }
    `,
  }));
  grass.frustumCulled = false;
  const soil = new THREE.PlaneGeometry(17,12,count<10000?28:80,count<10000?24:64);
  soil.rotateX(-Math.PI/2);
  const pos = soil.attributes.position;
  for(let i=0;i<pos.count;i++) pos.setY(i,height(pos.getX(i),pos.getZ(i))-.04);
  const group = new THREE.Group();
  group.add(grass, new THREE.Mesh(soil,new THREE.MeshBasicMaterial({color:fire ? 0x010622 : 0x020b16})));
  return { group, wind };
}



// Interleaved laser filaments wrap the two main beams.
export function filaments(mobile=false) {
  const geo = new THREE.PlaneGeometry(1,1,1,mobile?72:148);
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite:false, blending: THREE.AdditiveBlending, side:THREE.DoubleSide, forceSinglePass:true,
    uniforms: { time:{ value:0 } },
    vertexShader:`
      uniform float time;
      varying float falloff, pulse, hue;
      void main(){
        float id=float(gl_InstanceID);
        float axis=step(7.5,id);
        float t=position.y*2.;
        float length=4.6;
        float s=t*length;
        float phase=id*2.4+time*(.48+.07*id)+s*3.;
        float arc=(.044+.113*abs(sin(id*3.7)))*sin(phase)*smoothstep(0.,.9,abs(s));
        arc+=.009*sin(phase*4.)+.012*sin(phase*8.)*sin(s*4.);
        float taper=1.-smoothstep(.2,1.,abs(t));
        vec3 q=vec3(s,taper*(arc+position.x*.013),.056*cos(phase)*taper);
        q.xy=mix(q.xy,q.yx,axis);
        vec4 v=modelViewMatrix*vec4(q,1.);
        gl_Position=projectionMatrix*v;
        hue=fract(id*.381);
        pulse=.38+.62*pow(.5+.5*sin(phase*1.6),3.);
        falloff=taper*(1.-smoothstep(.69,1.,abs(t)))*smoothstep(.48,2.1,-v.z);
      }
    `,
    fragmentShader:`
      varying float falloff,pulse,hue;
      void main(){
        gl_FragColor=vec4(mix(vec3(.024,.37,1.),vec3(.34,.79,1.),hue),falloff*pulse*.8);
      }
    `,
  });
  const mesh = new THREE.InstancedMesh(geo,material,16);
  mesh.frustumCulled=false;
  return mesh;
}
