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
export function toon(color, o = {}) {
  const { rim = .45, ...rest } = o;
  return addRim(new THREE.MeshToonMaterial({ color, gradientMap: GRAD, ...rest }), rim);
}
export function charMat(src) {
  if (src.map) src.map.anisotropy = 4;
  return addRim(new THREE.MeshToonMaterial({ map: src.map || null, color: src.color ? src.color.clone() : 0xffffff, gradientMap: GRAD_C }), .6, .22);
}

export const OUTC = new THREE.Color('#2b1424');
const OUT = new THREE.MeshBasicMaterial({ color: OUTC, side: THREE.BackSide });
export function outline(m, w = .04) {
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
