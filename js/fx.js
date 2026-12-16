import * as THREE from 'three';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { V3, rand, HDR, easeOut, GLOW } from './gfx.js';

let scene;
export const res = new THREE.Vector2(1, 1);
export const C = {
  fire: [3.2, 1.15, .25], ember: [2.4, .5, .08], volt: [.8, 2.4, 3.6], tar: [1.4, .35, 2.6], ice: [1.2, 2.4, 3.4],
  wind: [1.8, 3, 2.2], plasma: [3.2, 1.2, 3.2], gold: [3, 2.3, 1], soul: [1.5, .6, 2.8], heal: [1.2, 3, 1.1],
  white: [3, 3, 3], arcane: [1.6, 1.1, 3.4], blood: [3, .3, .4], steam: [2, 2.1, 2.2]
};

/* ---------- atlas: glow, sparkle, puff, shard ---------- */
function atlas() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d');
  let g = x.createRadialGradient(32, 32, 0, 32, 32, 30); g.addColorStop(0, '#fff'); g.addColorStop(.3, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  x.save(); x.translate(96, 32); g = x.createRadialGradient(0, 0, 0, 0, 0, 30); g.addColorStop(0, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g;
  for (let i = 0; i < 2; i++) { x.beginPath(); x.moveTo(0, -30); x.quadraticCurveTo(3, -3, 30, 0); x.quadraticCurveTo(3, 3, 0, 30); x.quadraticCurveTo(-3, 3, -30, 0); x.quadraticCurveTo(-3, -3, 0, -30); x.fill(); x.rotate(Math.PI / 4); x.scale(.55, .55); }
  x.restore();
  /* fumaça: nuvem macia e irregular (mais clara em cima), em vez de um disco chapado */
  x.save(); x.beginPath(); x.rect(128, 0, 64, 64); x.clip(); x.translate(160, 32);
  for (let i = 0; i < 16; i++) { const a = Math.random() * 6.283, r = Math.random() * 11, bx = Math.cos(a) * r, by = Math.sin(a) * r, br = 10 + Math.random() * 11, sh = Math.max(120, Math.min(255, 238 - (by + 10) * 4)) | 0;
    const g2 = x.createRadialGradient(bx, by, 0, bx, by, br); g2.addColorStop(0, `rgba(${sh},${sh},${sh},.5)`); g2.addColorStop(.6, `rgba(${sh},${sh},${sh},.22)`); g2.addColorStop(1, `rgba(${sh},${sh},${sh},0)`); x.fillStyle = g2; x.beginPath(); x.arc(bx, by, br, 0, 7); x.fill(); }
  x.restore();
  x.save(); x.translate(224, 32); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(0, -30); x.lineTo(9, 0); x.lineTo(0, 30); x.lineTo(-9, 0); x.closePath(); x.fill(); x.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t;
}

export class Particles {
  constructor(max, additive, tex) {
    this.max = max; this.i = 0; this.scale = 300;
    const f = n => new Float32Array(max * n);
    Object.assign(this, { p: f(3), v: f(3), c: f(3), s: f(1), a: f(1), t: f(1), r: f(1), vr: f(1), l: f(1), ml: f(1), gr: f(1), dr: f(1), s0: f(1), s1: f(1), a0: f(1) });
    const g = new THREE.BufferGeometry();
    this.at = [['position', this.p, 3], ['pc', this.c, 3], ['ps', this.s, 1], ['pa', this.a, 1], ['pt', this.t, 1], ['pr', this.r, 1]].map(([n, arr, k]) => {
      const b = new THREE.BufferAttribute(arr, k); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, b); return b;
    });
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: { scale: { value: 300 }, map: { value: tex } },
      vertexShader: `attribute vec3 pc;attribute float ps,pa,pt,pr;uniform float scale;varying vec3 vc;varying float va,vt,vr;
void main(){vc=pc;va=pa;vt=pt;vr=pr;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=pa>0.?ps*scale/-mv.z:0.;gl_Position=projectionMatrix*mv;}`,
      fragmentShader: `uniform sampler2D map;varying vec3 vc;varying float va,vt,vr;
void main(){vec2 p=gl_PointCoord-.5;float c=cos(vr),s=sin(vr);p=mat2(c,-s,s,c)*p+.5;if(p.x<0.||p.x>1.||p.y<0.||p.y>1.)discard;
vec4 t=texture2D(map,vec2((vt+p.x)/4.,1.-p.y));float a=t.a*va;if(a<.01)discard;gl_FragColor=vec4(vc*t.rgb,a);}`
    });
    const pts = new THREE.Points(g, this.mat); pts.frustumCulled = false; pts.renderOrder = additive ? 6 : 5; scene.add(pts);
    /* otimização: só percorre e envia à GPU a faixa já usada do buffer, e nada quando não há partículas vivas */
    this.g = g; this.pts = pts; this.hi = 0; this.live = 0; this.dirty = false; g.setDrawRange(0, 0);
  }
  emit(x, y, z, vx, vy, vz, col, size, life, o = {}) {
    const i = this.i++ % this.max, j = i * 3; if (i >= this.hi) this.hi = i + 1; this.dirty = true;
    this.p[j] = x; this.p[j + 1] = y; this.p[j + 2] = z; this.v[j] = vx; this.v[j + 1] = vy; this.v[j + 2] = vz;
    this.c[j] = col[0]; this.c[j + 1] = col[1]; this.c[j + 2] = col[2];
    this.s0[i] = size; this.s1[i] = o.grow ?? .35; this.l[i] = this.ml[i] = life;
    this.gr[i] = o.gr ?? 0; this.dr[i] = o.dr ?? 1; this.a0[i] = o.a ?? 1; this.t[i] = o.tile ?? 0;
    this.r[i] = o.rot ?? Math.random() * 6.28; this.vr[i] = o.spin ?? 0;
  }
  update(dt) {
    const { p, v, l } = this; this.mat.uniforms.scale.value = this.scale;
    if (!this.live && !this.dirty) { this.pts.visible = false; return; }
    this.pts.visible = true; let live = 0;
    for (let i = 0, n = this.hi; i < n; i++) {
      if (l[i] <= 0) { this.a[i] = 0; continue; } live++;
      l[i] -= dt; const t = Math.max(0, l[i] / this.ml[i]), j = i * 3, k = Math.exp(-this.dr[i] * dt);
      v[j] *= k; v[j + 2] *= k; v[j + 1] = v[j + 1] * k + this.gr[i] * dt;
      p[j] += v[j] * dt; p[j + 1] += v[j + 1] * dt; p[j + 2] += v[j + 2] * dt;
      if (p[j + 1] < .04 && this.gr[i] < 0) { p[j + 1] = .04; v[j + 1] *= -.3; v[j] *= .6; v[j + 2] *= .6; }
      this.r[i] += this.vr[i] * dt;
      this.a[i] = this.a0[i] * Math.min(1, t * 3);
      this.s[i] = this.s0[i] * (this.s1[i] + (1 - this.s1[i]) * t);
    }
    const hi = this.hi; this.g.setDrawRange(0, hi);
    /* posição, tamanho, alfa e giro mudam todo quadro; cor e tipo só quando nasce partícula */
    this.at.forEach((b, k) => { if (k === 1 || k === 4) { if (!this.dirty) return; } b.clearUpdateRanges(); b.addUpdateRange(0, hi * b.itemSize); b.needsUpdate = true; });
    this.live = live; this.dirty = false;
    if (!live) { this.hi = 0; this.i = 0; }
  }
}
export let add, smoke;
const TILE = { glow: 0, spark: 1, puff: 2, shard: 3 };

export let density = 1; export function setDensity(v) { density = v; }
export function burst(sys, p, n, col, spd, size, life, o = {}) {
  n = Math.max(1, Math.round(n * density));
  const { gr = 0, up = 0, dr = 2, flat = 1, a = 1, jit = 0, tile = 0, grow, spin = 0 } = o;
  for (let i = 0; i < n; i++) {
    const u = Math.random() * 2 - 1, th = Math.random() * 6.2832, s = Math.sqrt(1 - u * u), k = spd * (.25 + Math.random() * .75);
    sys.emit(p.x + rand(-jit, jit), p.y + rand(-jit, jit) * .4, p.z + rand(-jit, jit), Math.cos(th) * s * k, u * k * flat + up, Math.sin(th) * s * k,
      col, size * rand(.6, 1.4), life * rand(.5, 1.2), { gr, dr, a, tile, grow, spin: spin * rand(-1, 1) });
  }
}
export function puff(p, n, col, spd, size, life, o = {}) { burst(smoke, p, n, col, spd, size, life, { tile: 2, grow: 1.6, a: .8, dr: 2.5, ...o }); }

/* ---------- mesh effects: rings, blasts, decals ---------- */
/* ---------- efeitos em malha: ondas, explosões, marcas no chão ----------
   Mais realista: a esfera de energia só brilha na borda (fresnel) com um clarão curto no centro e faíscas;
   a onda no chão tem borda macia e levanta poeira. */
const discG = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2);
const sphG = new THREE.IcosahedronGeometry(1, 3);
const meshFx = [];
let ringTex = null, flashTex = null;
function softRing() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.55, 'rgba(255,255,255,0)'); g.addColorStop(.86, 'rgba(255,255,255,.55)'); g.addColorStop(.94, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t;
}
const SHELL_V = `varying float f;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*normal);f=clamp(1.-abs(dot(n,normalize(-mv.xyz))),0.,1.);gl_Position=projectionMatrix*mv;}`;
const SHELL_F = `uniform vec3 c;uniform float o;varying float f;void main(){float a=o*(pow(f,2.6)*.9+.04);gl_FragColor=vec4(c,a);}`;
export function shock(p, col, r1, life = .35, type = 'ring', o = {}) {
  if (!ringTex) { ringTex = softRing(); flashTex = GLOW; }
  let mat;
  if (type === 'sphere') mat = new THREE.ShaderMaterial({ uniforms: { c: { value: HDR(...col) }, o: { value: 1 } }, vertexShader: SHELL_V, fragmentShader: SHELL_F, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  else mat = new THREE.MeshBasicMaterial({ color: type === 'decal' ? new THREE.Color(col) : HDR(...col), map: type === 'ring' ? ringTex : null, transparent: true, depthWrite: false,
    blending: type === 'decal' ? THREE.NormalBlending : THREE.AdditiveBlending, side: THREE.DoubleSide, fog: type === 'decal' });
  const m = new THREE.Mesh(type === 'sphere' ? sphG : discG, mat);
  m.position.copy(p); if (type === 'ring' || type === 'decal' || type === 'disc') m.position.y = o.y ?? .12;
  m.renderOrder = type === 'decal' ? 1 : 7; scene.add(m);
  /* menos bolha de luz: a esfera e o anel ficam discretos; o que conta agora é a matéria (js/materia.js) */
  const a0 = (o.a ?? 1) * (type === 'sphere' ? .3 : type === 'ring' ? .55 : 1);
  meshFx.push({ m, t: 0, life, r0: o.r0 ?? r1 * (type === 'ring' ? .3 : .15), r1, a0, type });
  if (type === 'sphere') {
    /* clarão no centro (some rápido) e faíscas pequenas */
    const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: flashTex, color: HDR(col[0] * .8 + .6, col[1] * .8 + .6, col[2] * .8 + .6), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    fl.position.copy(p); fl.renderOrder = 8; scene.add(fl); meshFx.push({ m: fl, t: 0, life: Math.min(.16, life * .5), r0: r1 * .9, r1: r1 * 1.3, a0: a0 * .9, type: 'flash' });
    if (o.sparks !== false) burst(add, p, Math.round(4 + r1), col, r1 * 3.2, .07, .45, { tile: 1, dr: 1.5, gr: -12 });
  }
  if (type === 'ring' && p.y < 1.2 && o.dust !== false && smoke) {
    /* poeira levantada pela onda */
    const n = Math.min(18, Math.round(5 + r1 * 2.2) * density);
    for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random() * .4, rr = r1 * .35, sp = r1 * rand(1.1, 1.8) / Math.max(.2, life * 2);
      smoke.emit(p.x + Math.cos(a) * rr, .25, p.z + Math.sin(a) * rr, Math.cos(a) * sp, rand(.3, 1.2), Math.sin(a) * sp, [.66, .54, .44], rand(.7, 1.2) * Math.min(2.2, .5 + r1 * .25), rand(.7, 1.1), { tile: 2, a: .4, grow: 1.8, dr: 3.2 }); }
  }
}
function updMeshFx(dt) {
  for (let i = meshFx.length - 1; i >= 0; i--) {
    const f = meshFx[i]; f.t += dt; const k = Math.min(1, f.t / f.life);
    const r = f.type === 'decal' ? f.r1 : f.r0 + (f.r1 - f.r0) * easeOut(k);
    f.m.scale.setScalar(r);
    const op = f.type === 'decal' ? f.a0 * Math.min(1, (1 - k) * 4) : f.type === 'flash' ? f.a0 * (1 - k) : f.a0 * (1 - k) * (1 - k);
    if (f.m.material.uniforms) f.m.material.uniforms.o.value = op; else f.m.material.opacity = op;
    if (k >= 1) { scene.remove(f.m); f.m.material.dispose(); meshFx.splice(i, 1); }
  }
}

/* ---------- raios e feixes (linhas grossas) ----------
   Otimização: as linhas vêm de um estoque reaproveitado e os pontos são escritos no buffer que já existe
   (antes cada piscada do raio criava buffers novos na GPU). Realismo: núcleo branco fino, brilho colorido e galhos. */
const bolts = [], linePool = [];
function getLine(seg, col, w) {
  let L = linePool.find(l => !l.visible && l.userData.seg === seg);
  if (!L) { const g = new LineGeometry(); g.setPositions(new Array(seg * 3).fill(0)); const m = new LineMaterial({ color: 0xffffff, linewidth: w, transparent: true, depthWrite: false, worldUnits: false });
    L = new Line2(g, m); L.frustumCulled = false; L.renderOrder = 8; L.userData.seg = seg; scene.add(L); linePool.push(L); }
  L.visible = true; L.material.color.copy(HDR(...col)); L.material.linewidth = w; L.material.opacity = 1; L.material.resolution.copy(res); return L;
}
function setPts(L, arr) {
  const ib = L.geometry.attributes.instanceStart.data, a = ib.array, n = L.userData.seg - 1;
  for (let i = 0; i < n; i++) { const o = i * 6, j = i * 3; a[o] = arr[j]; a[o + 1] = arr[j + 1]; a[o + 2] = arr[j + 2]; a[o + 3] = arr[j + 3]; a[o + 4] = arr[j + 4]; a[o + 5] = arr[j + 5]; }
  ib.needsUpdate = true;
}
export function bolt(a, b, life = .2, col = C.volt, width = 5, seg = 12) {
  const ls = [getLine(seg, col, width * 1.9), getLine(seg, C.white, width * .55)];
  const br = a.distanceTo(b) > 3 && seg >= 8 ? [getLine(6, col, width * .9), getLine(6, col, width * .7)] : [];
  bolts.push({ ls, br, a: a.clone(), b: b.clone(), t: life, max: life, seg, k: 0, zig: true });
}
export function beam(a, b, col, width = 4, life = .08) {
  const L = getLine(2, col, width); setPts(L, [a.x, a.y, a.z, b.x, b.y, b.z]);
  bolts.push({ ls: [L], br: [], t: life, max: life, zig: false });
}
const _q = new V3(), _d = new V3();
function updBolts(dt) {
  for (let i = bolts.length - 1; i >= 0; i--) {
    const o = bolts[i]; o.t -= dt;
    if (o.t <= 0) { o.ls.forEach(L => L.visible = false); o.br.forEach(L => L.visible = false); bolts.splice(i, 1); continue; }
    o.k -= dt;
    if (o.zig && o.k <= 0) {
      o.k = .035; const D = o.a.distanceTo(o.b), jit = D * .06 + .12, arr = [];
      for (let k = 0; k < o.seg; k++) {
        const t = k / (o.seg - 1); _q.lerpVectors(o.a, o.b, t);
        if (k > 0 && k < o.seg - 1) { _q.x += rand(-jit, jit); _q.y += rand(-jit, jit); _q.z += rand(-jit, jit); }
        arr.push(_q.x, _q.y, _q.z);
      }
      o.ls.forEach(L => setPts(L, arr));
      o.br.forEach(L => { const s = 1 + Math.floor(Math.random() * (o.seg - 3)), bx = arr[s * 3], by = arr[s * 3 + 1], bz = arr[s * 3 + 2], len = D * rand(.18, .34);
        _d.subVectors(o.b, o.a).normalize().add(new V3(rand(-.9, .9), rand(-.6, .4), rand(-.9, .9))).normalize(); const pa = [];
        for (let k = 0; k < 6; k++) { const t = k / 5; pa.push(bx + _d.x * len * t + (k ? rand(-.25, .25) : 0), by + _d.y * len * t + (k ? rand(-.25, .25) : 0), bz + _d.z * len * t + (k ? rand(-.25, .25) : 0)); }
        setPts(L, pa); });
    }
    const fl = o.zig ? .75 + Math.random() * .25 : 1, op = Math.min(1, o.t / o.max * 1.8) * fl;
    o.ls.forEach(L => { L.material.opacity = op; L.material.resolution.copy(res); }); o.br.forEach(L => { L.material.opacity = op * .7; L.material.resolution.copy(res); });
  }
}

/* ---------- glow sprite ---------- */
export function glowSprite(col, size) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: HDR(...col), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  s.scale.setScalar(size); s.renderOrder = 6; return s;
}

export function initFx(sc) {
  scene = sc; const tex = atlas();
  add = new Particles(6000, true, tex); smoke = new Particles(2500, false, tex);
}
export function setScale(v) { add.scale = smoke.scale = v; }
export function updFx(dt) { add.update(dt); smoke.update(dt); updMeshFx(dt); updBolts(dt); }
export { TILE };
