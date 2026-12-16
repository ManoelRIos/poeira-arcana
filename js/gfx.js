import * as THREE from 'three';
export const V3 = THREE.Vector3;
export const rand = (a, b) => a + Math.random() * (b - a);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const HDR = (r, g, b) => new THREE.Color().setRGB(r, g, b);
export const easeOut = t => 1 - (1 - t) * (1 - t);
export const pick = a => a[Math.floor(Math.random() * a.length)];

function gradTex(vals) {
  const d = new Uint8Array(vals.length * 4);
  vals.forEach((v, i) => d.set([v, v, v, 255], i * 4));
  const t = new THREE.DataTexture(d, vals.length, 1, THREE.RGBAFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t;
}
export const GRAD = gradTex([105, 185, 255]);
export const GRAD_C = gradTex([92, 158, 218, 255]);
export const RIM = { value: new THREE.Color('#ffd2a0') };

export function addRim(mat, s = .45, spec = 0) {
  mat.onBeforeCompile = sh => {
    sh.uniforms.rimC = RIM; sh.uniforms.rimS = { value: s }; sh.uniforms.specS = { value: spec };
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 rimC;uniform float rimS;uniform float specS;')
      .replace('#include <dithering_fragment>', 'float rimF=1.-max(dot(normalize(vNormal),normalize(vViewPosition)),0.);gl_FragColor.rgb+=rimC*smoothstep(.62,.92,rimF)*rimS;\n#if NUM_DIR_LIGHTS > 0\nif(specS>0.){vec3 hh=normalize(directionalLights[0].direction+normalize(vViewPosition));gl_FragColor.rgb+=directionalLights[0].color*smoothstep(.955,.975,max(dot(normalize(vNormal),hh),0.))*specS;}\n#endif\n#include <dithering_fragment>');
  };
  mat.customProgramCacheKey = () => 'rim' + s + '_' + spec;
  return mat;
}
/* ---------- materiais realistas (PBR) ----------
   Toda superfície ganha variação de cor, rugosidade e relevo procedurais no espaço do mundo
   (ou do objeto, para coisas que se movem), em vez do sombreado de desenho animado. */
export const REALMK = new WeakMap();
const NOISE_GLSL = `
varying vec3 vGP;
float gHs(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float gVn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(gHs(i), gHs(i + vec3(1,0,0)), f.x), mix(gHs(i + vec3(0,1,0)), gHs(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(gHs(i + vec3(0,0,1)), gHs(i + vec3(1,0,1)), f.x), mix(gHs(i + vec3(0,1,1)), gHs(i + vec3(1,1,1)), f.x), f.y), f.z); }
float gFbm(vec3 p){ return .5 * gVn(p) + .25 * gVn(p * 2.07) + .125 * gVn(p * 4.13) + .0625 * gVn(p * 8.21); }
`;
export function realMat(color, o = {}) {
  const { rough = .85, metal = 0, grain = .5, scale = 1.2, local = false, bump = 1, sat = .78, strata = 0, ripple = 0, rim, ...rest } = o;
  const c = new THREE.Color(color); if (sat !== 1) { const h = {}; c.getHSL(h); c.setHSL(h.h, h.s * sat, h.l * .92); }
  const m = new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal, ...rest });
  /* chave para juntar materiais iguais na hora de assar o cenário estático (js/otimiza.js) */
  m.userData.rk = rest.map || rest.alphaMap || rest.emissiveMap || rest.normalMap || rest.envMap ? '' : JSON.stringify([rough, metal, grain, scale, local, bump, strata, ripple, rest]); /* sem a cor: a cor vai para a malha (cor por vértice) */
  if (rest.wireframe || grain <= 0) return m;
  const u = { gS: { value: scale }, gK: { value: grain }, gB: { value: bump }, gT: { value: strata }, gR: { value: ripple } };
  const key = (local ? 'L' : 'W') + (strata ? 'S' : '') + (ripple ? 'R' : '');
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGP;')
      .replace('#include <project_vertex>', `#include <project_vertex>
  { vec4 gp = vec4(transformed, 1.);
  #ifdef USE_INSTANCING
    gp = instanceMatrix * gp;
  #endif
  ${local ? '' : 'gp = modelMatrix * gp;'} vGP = gp.xyz; }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float gS, gK, gB, gT, gR;' + NOISE_GLSL + '\nfloat gN = .5, gH = 0.;')
      .replace('#include <color_fragment>', `#include <color_fragment>
  { vec3 q = vGP * gS; float lod = clamp(length(fwidth(q)) * 3. - .3, 0., 1.);
    gN = mix(.65 * gVn(q) + .35 * gVn(q * 2.07 + 1.3), .5, lod); float big = gVn(q * .09 + 3.1); gH = (.6 * gVn(q * .8 + 5.) + .4 * gVn(q * 1.7 + 2.)) * .6 * (1. - lod);
    diffuseColor.rgb *= mix(1., (.8 + .4 * gN) * (.84 + .32 * big), gK);
    ${strata ? `float sb = gVn(vec3(vGP.y * 1.7, vGP.x * .015 + vGP.z * .015, 0.)), sb2 = gVn(vec3(vGP.y * 6., vGP.x * .05, vGP.z * .05));
    diffuseColor.rgb *= mix(1., .72 + .38 * sb + .14 * sb2, gT); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.08, .92, .82), gT * smoothstep(.55, .8, sb)); gH += gT * (sb2 * .7 + sb * .5);` : ''}
    ${ripple ? `float rw = gFbm(vGP * vec3(.08, 0., .08)); float rp = sin(vGP.x * 2.3 + vGP.z * .9 + rw * 11.);
    float rpk = gR * smoothstep(.25, .6, gVn(vGP * vec3(.03, 0., .03) + 9.)); gH += rp * .35 * rpk; diffuseColor.rgb *= 1. + rp * .045 * rpk;` : ''} }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor * (.82 + .36 * gN), .04, 1.);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  { vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition); float hx = dFdx(gH), hy = dFdy(gH);
    vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx); float det = dot(dpx, r1);
    vec3 gr = sign(det) * (hx * r1 + hy * r2); float fade = 1. - smoothstep(18., 70., length(vViewPosition));
    normal = normalize(abs(det) * normal - gr * gK * gB * .9 * fade); }`);
  };
  m.customProgramCacheKey = () => 'real' + key;
  m.userData.grain = u;
  return m;
}
/* céu realista com nuvens procedurais, usado pelos três mundos */
export function realSky(o = {}) {
  const C3 = (a, d) => new THREE.Color().setRGB(...(a || d));
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { sd: { value: o.sun }, tint: { value: new THREE.Color(1, 1, 1) }, t: { value: 0 }, zen: { value: C3(o.zen, [.09, .2, .5]) }, mid: { value: C3(o.mid, [.4, .52, .8]) },
      hor: { value: C3(o.hor, [1.15, .78, .55]) }, low: { value: C3(o.low, [.7, .5, .38]) }, sunC: { value: C3(o.sunC, [3.2, 2.3, 1.4]) }, cl: { value: o.cl ?? .55 }, clC: { value: C3(o.clC, [1.1, .95, .85]) }, stars: { value: o.stars || 0 } },
    vertexShader: `varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform vec3 sd,tint,zen,mid,hor,low,sunC,clC;uniform float t,cl,stars;varying vec3 vP;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*n2(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
void main(){vec3 d=normalize(vP);float h=d.y;float s=max(dot(d,sd),0.);
vec3 c=mix(hor,mid,smoothstep(.0,.25,h));c=mix(c,zen,smoothstep(.18,.85,h));
c=mix(c,hor*1.15,pow(1.-abs(h),12.)*.6);
if(h<0.)c=mix(hor,low,smoothstep(0.,-.25,h));
c+=sunC*.18*pow(s,6.)+sunC*.35*pow(s,48.);c+=sunC*2.2*smoothstep(.9992,.9997,s);
if(h>.01&&cl>0.){vec2 uv=d.xz/(h+.12)*1.4;float f=fb(uv*1.2+vec2(t*.006,t*.002));float f2=fb(uv*3.1-vec2(t*.01,0.));
float den=smoothstep(.52-cl*.22,.85,f*.75+f2*.35);den*=smoothstep(.01,.12,h);
vec3 lit=clC*(.72+.6*pow(s,3.))+sunC*.25*pow(s,10.);vec3 shd=mix(clC*.45,mid*.7,.4);
vec3 cc=mix(lit,shd,smoothstep(.3,1.,den)*.55);c=mix(c,cc,den*.92);}
if(stars>0.&&h>0.){vec2 g=d.xz/(h+.3)*90.;float st=step(.9965,h2(floor(g)));c+=vec3(1.2,1.2,1.5)*st*stars*smoothstep(.05,.3,h);}
c*=tint;gl_FragColor=vec4(c,1.);}`
  });
}
export function toon(color, o = {}) {
  const { rim, ...rest } = o;
  return realMat(color, rest);
}
export function charMat(src) {
  const mk = REALMK.get(src); if (mk) return mk();
  return realMat(src.color ? src.color : 0xffffff, { map: src.map || null, rough: .75, local: true, scale: 30, grain: .35, sat: 1 });
}

export const OUTC = new THREE.Color('#2b1424');
const OUT = new THREE.MeshBasicMaterial({ color: OUTC, side: THREE.BackSide });
export function outline(m, w = .04) {
  return m; /* visual realista: sem contorno de desenho */
  const g = m.geometry; if (!g.boundingSphere) g.computeBoundingSphere();
  const r = g.boundingSphere.radius || 1, o = new THREE.Mesh(g, OUT);
  o.scale.setScalar(1 + w / r); o.position.copy(g.boundingSphere.center).multiplyScalar(-w / r);
  m.add(o); return m;
}
export function mk(geo, mat, parent, x = 0, y = 0, z = 0, o = {}) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
  if (o.rx) m.rotation.x = o.rx; if (o.ry) m.rotation.y = o.ry; if (o.rz) m.rotation.z = o.rz;
  if (o.s) Array.isArray(o.s) ? m.scale.set(...o.s) : m.scale.setScalar(o.s);
  m.castShadow = o.shadow !== false; m.receiveShadow = true;
  if (o.ol !== false) outline(m, o.ol ?? .04);
  parent.add(m); return m;
}

/* inverted-hull outline for skinned meshes, added to a template before cloning */
export function skinOutline(root, world = .022) {
  return; /* visual realista: sem contorno de desenho */
  const todo = [];
  root.traverse(o => { if (o.isSkinnedMesh && !o.userData.ol) todo.push(o); });
  for (const o of todo) {
    const s = Math.max(1e-4, (o.scale.x + o.scale.y + o.scale.z) / 3);
    const m = new THREE.MeshBasicMaterial({ color: OUTC, side: THREE.BackSide });
    const w = world / s;
    m.onBeforeCompile = sh => {
      sh.uniforms.ow = { value: w };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float ow;')
        .replace('#include <skinning_vertex>', '#include <skinning_vertex>\ntransformed+=normalize(objectNormal)*ow;');
    };
    m.customProgramCacheKey = () => 'sol' + w.toFixed(4);
    const om = new THREE.SkinnedMesh(o.geometry, m);
    om.userData.ol = true; om.frustumCulled = false;
    om.position.copy(o.position); om.quaternion.copy(o.quaternion); om.scale.copy(o.scale);
    o.parent.add(om); om.bind(o.skeleton, o.bindMatrix);
  }
}

/* canvas textures */
export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export const GLOW = canvasTex(64, 64, (x, w) => {
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, w, w);
});
