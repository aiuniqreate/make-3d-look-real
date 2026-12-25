// look.js - ten-step look upgrade for a three.js scene. MIT, AIUNIQreate (@aiuniqreate).
// createLook({
//   renderer, scene, camera,      required
//   hero,                         Object3D the light, shadow and rain follow
//   mood: 'night'|'dusk'|'day',   colours and light levels
//   floorY: 0, floorSize: 200,    where the wet floor goes; hide your own floor (userData.lookFloor = true does it)
//   floorColor: '#1b1c22',
//   wet: 0.6,                     0 = dry, 1 = flooded
//   particles: 'rain'|'dust'|'none',
//   fog: 0.012, bloom: 0.12, exposure: 1.2, reflection: 0.5 (size against the canvas)
// })
// Returns { set(step), render(seconds), capture(), resize(w, h), dispose() }
import * as T from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const NOISE = `
float lkHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float lkNoise(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(lkHash(i),lkHash(i+vec2(1,0)),f.x),mix(lkHash(i+vec2(0,1)),lkHash(i+vec2(1,1)),f.x),f.y);}
float lkFbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*lkNoise(p);p=p*2.03+7.1;a*=.5;}return s;}`;

const MOODS = {
  night: { fog: '#1a1636', sky: '#6a6fc0', ground: '#6b3560', hemi: 1.5, key: '#bcd2ff', keyI: 3.6, rim: '#ff5f9e' },
  dusk: { fog: '#8a5a64', sky: '#ffb48a', ground: '#54405c', hemi: 1.2, key: '#ffc08a', keyI: 3.0, rim: '#7fa8ff' },
  day: { fog: '#c3d3e2', sky: '#dcebff', ground: '#8c8474', hemi: 1.4, key: '#fff1dc', keyI: 3.6, rim: '#ffffff' },
};

/** Step 2 without texture files: grime, scratches and uneven gloss on a flat material. */
export function weather(material, { amount = 0.6, scale = 1 } = {}) {
  material.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 lkP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nlkP=position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 lkP;' + NOISE)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        { vec3 q=lkP*${(4 * scale).toFixed(3)};
          float g=smoothstep(.42,.72,lkFbm(q.xz+q.y*.8));
          float sc=smoothstep(.78,.82,lkNoise(vec2(q.x*26.+q.z*26.,q.y*5.)))*smoothstep(.5,.65,lkFbm(q.zy+5.));
          diffuseColor.rgb*=1.-g*${(0.55 * amount).toFixed(3)};
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5),sc*${(0.18 * amount).toFixed(3)});
          roughnessFactor=clamp(roughnessFactor+(g-.3)*${(0.5 * amount).toFixed(3)},.04,1.); }`);
  };
  material.customProgramCacheKey = () => `look-weather-${amount}-${scale}`;
  material.needsUpdate = true;
  return material;
}

export function createLook(o) {
  const { renderer, scene, camera, hero = null } = o;
  if (!renderer || !scene || !camera) throw new Error('createLook needs renderer, scene and camera');
  const M = MOODS[o.mood ?? 'night'];
  if (!M) throw new Error(`Unknown mood "${o.mood}". Use night, dusk or day.`);
  const floorY = o.floorY ?? 0, floorSize = o.floorSize ?? 200, fogD = o.fog ?? 0.012;
  const size = renderer.getDrawingBufferSize(new T.Vector2());
  const before = { background: scene.background, fog: scene.fog, environment: scene.environment, toneMapping: renderer.toneMapping, exposure: renderer.toneMappingExposure, shadows: renderer.shadowMap.enabled };
  const own = new T.Group(); own.name = 'look';
  const centre = new T.Vector3(), box = new T.Box3(), dim = new T.Vector3(2, 2, 2);
  if (hero) { box.setFromObject(hero).getSize(dim); }
  const R = Math.max(dim.x, dim.z, 1) * 0.5;

  // What the scene already has, so every step can be switched off again.
  const glow = [], casters = [], oldFloors = [], oldLights = [];
  scene.traverse((n) => {
    if (n.isLight) oldLights.push([n, n.intensity]);
    if (!n.isMesh) return;
    if (n.userData.lookFloor) { oldFloors.push(n); return; }
    casters.push([n, n.castShadow, n.receiveShadow]);
    for (const m of [n.material].flat()) if (m.emissive && (m.emissive.getHex() || m.emissiveMap)) glow.push([m, m.emissiveIntensity]);
  });

  // 4 - light from the surroundings
  const pmrem = new T.PMREMGenerator(renderer);
  const cube = new T.WebGLCubeRenderTarget(256, { type: T.HalfFloatType });
  const cubeCam = new T.CubeCamera(0.1, 500, cube);
  let env = null;
  const hemi = new T.HemisphereLight(M.sky, M.ground, M.hemi);
  const key = new T.DirectionalLight(M.key, M.keyI), rim = new T.DirectionalLight(M.rim, M.keyI * 0.8);
  // 5 - one tight shadow
  key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 5;
  const reach = Math.max(R, dim.y) * 3 + 2;
  Object.assign(key.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 0.5, far: reach * 6 });
  key.shadow.camera.updateProjectionMatrix();
  own.add(hemi, key, key.target, rim, rim.target);

  // 6 and 7 - mirror floor broken by puddles
  const refl = o.reflection ?? 0.5;
  const floor = new Reflector(new T.PlaneGeometry(floorSize, floorSize), {
    textureWidth: Math.max(64, size.x * refl | 0), textureHeight: Math.max(64, size.y * refl | 0), clipBias: 0.002, multisample: 4,
    shader: {
      name: 'LookFloor',
      uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, base: { value: new T.Color(o.floorColor ?? '#1b1c22') }, lit: { value: new T.Color(M.sky) }, fogC: { value: new T.Color(M.fog) }, fogD: { value: 0 }, wet: { value: o.wet ?? 0.6 }, mirror: { value: 1 }, rough: { value: 1 }, contact: { value: 1 }, c: { value: centre }, r: { value: new T.Vector2(Math.max(dim.x, .4) * .62, Math.max(dim.z, .4) * .62) } },
      vertexShader: 'uniform mat4 textureMatrix;varying vec4 vR;varying vec3 vW;void main(){vR=textureMatrix*vec4(position,1.);vW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}',
      fragmentShader: NOISE + `
        varying vec4 vR;varying vec3 vW;uniform sampler2D tDiffuse;uniform vec3 base,lit,fogC,c;uniform vec2 r;uniform float fogD,wet,mirror,rough,contact;
        void main(){
          vec3 v=cameraPosition-vW;float d=length(v);v/=d;
          float fine=lkFbm(vW.xz*6.),big=lkFbm(vW.xz*.45+3.);
          float pud=mix(1.,smoothstep(.72-wet*.5,.82-wet*.5,big+.12*fine),rough);
          vec2 bump=(vec2(lkNoise(vW.xz*14.),lkNoise(vW.zx*14.+9.))-.5)*mix(.05,.006,pud)*rough;
          vec2 s=vR.xy/vR.w;float lod=mix(4.5,.4,pud)*rough;
          vec3 m=vec3(0.);float w=0.;
          for(int i=-3;i<=3;i++){float k=float(i)/3.,g=exp(-k*k*2.);m+=min(textureLod(tDiffuse,s+bump+vec2(0.,k*mix(.05,.008,pud)*rough),lod).rgb,vec3(6.))*g;w+=g;}
          m/=w;
          float fres=.06+.94*pow(1.-clamp(v.y,0.,1.),2.2);
          vec3 wide=textureLod(tDiffuse,s,6.).rgb;
          vec3 col=base*(.75+.6*fine)*(lit*.55+wide*1.4)*mix(1.,.6,pud*mirror*wet);
          col+=mirror*m*fres*mix(.35,1.25,pud);
          vec2 q=(vW.xz-c.xz)/(r*1.25);col*=mix(1.,mix(.22,1.,smoothstep(.15,1.15,length(q))),contact);
          col=mix(fogC,col,exp(-d*d*fogD*fogD));
          gl_FragColor=vec4(col,1.);
        }`,
    },
  });
  const rt = floor.getRenderTarget().texture; rt.generateMipmaps = true; rt.minFilter = T.LinearMipmapLinearFilter;
  floor.rotation.x = -Math.PI / 2; floor.position.y = floorY;
  const shade = new T.Mesh(new T.PlaneGeometry(floorSize, floorSize), new T.ShadowMaterial({ opacity: 0.55 }));
  shade.rotation.x = -Math.PI / 2; shade.position.y = floorY + 0.004; shade.receiveShadow = true;
  own.add(floor, shade);

  // 9 - particles moved on the graphics card
  const time = { value: 0 }, kind = o.particles ?? (o.mood === 'day' ? 'dust' : 'rain');
  let bits = null;
  if (kind !== 'none') {
    const rain = kind === 'rain', n = rain ? 4500 : 900, p = new Float32Array(n * (rain ? 6 : 3)), e = new Float32Array(n * (rain ? 2 : 1));
    for (let i = 0; i < n; i++) { const a = [Math.random(), Math.random(), Math.random()]; p.set(rain ? [...a, ...a] : a, i * (rain ? 6 : 3)); if (rain) e[i * 2 + 1] = 1; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('e', new T.BufferAttribute(e, 1));
    const move = rain ? 'p.y-=t*14.;p.x+=t*1.4;' : 'p+=vec3(sin(t*.2+position.y*9.)*.6,t*.12,cos(t*.17+position.x*9.)*.6);';
    const mat = new T.ShaderMaterial({
      transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: time, tint: { value: new T.Color(rain ? M.key : M.sky) } },
      vertexShader: `attribute float e;uniform float t;varying float a;void main(){vec3 b=vec3(18.,11.,18.);vec3 o=cameraPosition;vec3 p=position*b;${move}p=mod(p-o+b*.5,b)+o-b*.5;${rain ? 'p+=e*vec3(.03,-.38,0.);' : ''}vec4 q=modelViewMatrix*vec4(p,1.);a=(1.-e*.7)*smoothstep(.5,2.5,-q.z)*smoothstep(9.,5.,-q.z)*step(${floorY.toFixed(2)},p.y);gl_PointSize=min(26./max(-q.z,.5),7.);gl_Position=projectionMatrix*q;}`,
      fragmentShader: `uniform vec3 tint;varying float a;void main(){float k=${rain ? '1.' : 'smoothstep(.5,.1,length(gl_PointCoord-.5))'};gl_FragColor=vec4(tint*.4,a*k*${rain ? '.4' : '.5'});}`,
    });
    bits = rain ? new T.LineSegments(g, mat) : new T.Points(g, mat); bits.frustumCulled = false; own.add(bits);
  }
  scene.add(own);

  // 10 - glow and film colour
  const composer = new EffectComposer(renderer, new T.WebGLRenderTarget(size.x, size.y, { type: T.HalfFloatType, samples: 4 }));
  composer.setPixelRatio(1); composer.setSize(size.x, size.y);
  const bloom = new UnrealBloomPass(new T.Vector2(size.x, size.y), o.bloom ?? 0.12, 0.6, 1);
  composer.addPass(new RenderPass(scene, camera)); composer.addPass(bloom); composer.addPass(new OutputPass());
  const clay = new T.MeshStandardMaterial({ color: '#a9b0bd', roughness: 0.85 });
  const fogObj = new T.FogExp2(M.fog, 0.0001), dark = new T.Color(M.fog).multiplyScalar(o.mood === 'day' ? 1 : 0.35), grey = new T.Color('#aab4c4');
  let step = 10;

  function follow() {
    if (hero) hero.getWorldPosition(centre); centre.y = floorY;
    const h = Math.max(dim.y, 1), k = Math.max(R, h) * 2 + 1;
    key.position.set(centre.x + k * 0.8, floorY + k * 1.5, centre.z + k * 0.6); key.target.position.copy(centre);
    rim.position.set(centre.x - k, floorY + k * 0.8, centre.z - k); rim.target.position.set(centre.x, floorY + h * 0.6, centre.z);
  }
  /** Re-light the hero from where it stands now. Call after it moves to a new place, never every frame. */
  function capture() {
    follow(); scene.updateMatrixWorld();
    const hide = [hero, own].filter(Boolean), was = hide.map((n) => n.visible), old = scene.environment, over = scene.overrideMaterial;
    hide.forEach((n) => (n.visible = false)); scene.environment = null; scene.overrideMaterial = null;
    cubeCam.position.set(centre.x, floorY + Math.max(dim.y * 0.6, 0.5), centre.z); cubeCam.update(renderer, scene);
    hide.forEach((n, i) => (n.visible = was[i])); scene.overrideMaterial = over;
    const next = pmrem.fromCubemap(cube.texture); env?.dispose(); env = next;
    scene.environment = step >= 4 ? env.texture : old === env?.texture ? null : before.environment;
  }
  function set(n) {
    step = Math.max(0, Math.min(10, Math.round(n)));
    const on = (k) => step >= k;
    scene.overrideMaterial = step === 1 ? clay : null;                       // 1: judge the shapes alone
    glow.forEach(([m, i]) => (m.emissiveIntensity = on(3) || step === 0 ? i : 0));
    scene.environment = on(4) ? env?.texture ?? null : before.environment; scene.environmentIntensity = on(4) ? 1.3 : 1;
    oldLights.forEach(([l, i]) => { if (l.isAmbientLight || l.isHemisphereLight || l.isDirectionalLight) l.intensity = on(4) ? 0 : i; });
    hemi.visible = key.visible = rim.visible = on(4);
    renderer.shadowMap.enabled = on(5) || before.shadows; key.castShadow = shade.visible = on(5);
    casters.forEach(([m, c, r]) => { m.castShadow = on(5) || c; m.receiveShadow = on(5) || r; });
    oldFloors.forEach((f) => (f.visible = !on(4))); floor.visible = on(4);
    const u = floor.material.uniforms; u.contact.value = on(5) ? 1 : 0; u.mirror.value = on(6) ? 1 : 0; u.rough.value = on(7) || !on(6) ? 1 : 0;
    const bg = on(8) ? fogObj.color : on(4) ? dark : step === 1 ? grey : null;
    scene.fog = on(8) ? fogObj : on(4) ? null : before.fog; fogObj.density = fogD; u.fogD.value = on(8) ? fogD : 0;
    scene.background = bg ?? before.background;
    if (bits) bits.visible = on(9);
    bloom.enabled = on(10); renderer.toneMapping = on(10) ? T.ACESFilmicToneMapping : T.NoToneMapping; renderer.toneMappingExposure = on(10) ? o.exposure ?? 1.2 : 1;
    return step;
  }
  capture(); set(o.step ?? 10);
  return {
    set, capture, get step() { return step; },
    render(seconds = performance.now() / 1000) { time.value = seconds; follow(); composer.render(); },
    resize(w, h) { const p = renderer.getPixelRatio(); composer.setSize(w * p, h * p); floor.getRenderTarget().setSize(Math.max(64, w * p * refl | 0), Math.max(64, h * p * refl | 0)); },
    dispose() {
      set(0); scene.remove(own); scene.environment = before.environment; scene.background = before.background; scene.fog = before.fog;
      casters.forEach(([m, c, r]) => { m.castShadow = c; m.receiveShadow = r; });
      renderer.toneMapping = before.toneMapping; renderer.toneMappingExposure = before.exposure; renderer.shadowMap.enabled = before.shadows;
      env?.dispose(); cube.dispose(); pmrem.dispose(); floor.dispose(); composer.dispose(); clay.dispose();
    },
  };
}
