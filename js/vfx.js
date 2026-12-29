/* Poeira Arcana — efeitos de tela e de corpo.
   · Onda de choque: explosões grandes entortam a imagem num anel que se espalha (refração de verdade, sem bolha de luz).
   · Ar quente: a imagem tremula em cima do fogo, da lava e do capim queimando.
   · Impacto: a aberração cromática pulsa nos golpes fortes. Vida baixa: a cor some e o coração bate na borda da tela.
   · Morte: o corpo se desfaz em cinza e brasa (na cor do elemento do golpe final), em vez de afundar no chão.
   · Rastro da arma nos golpes do Bárbaro e do Cavaleiro.
   · Câmera de abate: ao derrubar um chefe, câmera lenta girando em volta dele.
   · Filtros de imagem usados pelo modo foto (js/foto.js).
   Script clássico: compartilha o escopo global com os demais arquivos de js/ (ordem definida em js/boot.js). */

window.FRAME_HOOKS = window.FRAME_HOOKS || [];
const VFX = { ok: false, sw: [], haze: [], hazeX: [], low: 0, ca: 0, kc: null, swT: 0 };

/* ---------- pós-processamento: distorção, aberração, vida baixa e filtros ---------- */
{
  const M = post.material, U = M.uniforms; let f = M.fragmentShader; const miss = [];
  const R = (a, b) => { if (!f.includes(a)) { miss.push(a.slice(0, 40)); return; } f = f.replace(a, b); };
  R('uniform sampler2D tDiffuse;', 'uniform sampler2D tDiffuse;uniform vec4 swv[4],hzv[6];uniform float asp,caK,lowhp,psat,pvig;uniform vec3 ptint;');
  R('void main(){vec2 q=vUv-.5;float r2=dot(q,q);', `void main(){vec2 uv=vUv;
for(int i=0;i<4;i++){vec4 s=swv[i];if(s.w>0.){vec2 d=(uv-s.xy)*vec2(asp,1.);float r=length(d);float w=max(.014,s.z*.38);float k=1.-smoothstep(0.,w,abs(r-s.z));uv-=d/(r+1e-4)/vec2(asp,1.)*k*s.w;}}
for(int i=0;i<6;i++){vec4 h=hzv[i];if(h.w>0.){vec2 d=(uv-h.xy)*vec2(asp,1.);float g=(1.-smoothstep(h.z*.2,h.z,length(d)))*h.w;if(g>0.)uv+=vec2(sin(uv.y*170.+tm*6.3+h.x*40.),cos(uv.x*140.-tm*5.1+h.y*30.))*.0013*g;}}
vec2 q=uv-.5;float r2=dot(vUv-.5,vUv-.5);`);
  R('c.r=texture2D(tDiffuse,vUv-q*.0035).r;c.g=texture2D(tDiffuse,vUv).g;c.b=texture2D(tDiffuse,vUv+q*.0035).b;', 'c.r=texture2D(tDiffuse,uv-q*caK).r;c.g=texture2D(tDiffuse,uv).g;c.b=texture2D(tDiffuse,uv+q*caK).b;');
  R('c=mix(c,vec3(.85,.08,.15),hurt', '{float lg=dot(c,vec3(.299,.587,.114));c=mix(c,vec3(lg)*vec3(1.03,.95,.92),lowhp*.62);c*=1.-lowhp*.5*smoothstep(.06,.55,length(vUv-.5));}\nc=mix(c,vec3(.85,.08,.15),hurt');
  R('gl_FragColor=vec4(clamp(c,0.,1.),1.);', '{float lg=dot(c,vec3(.299,.587,.114));c=mix(vec3(lg),c,psat)*ptint;c*=1.-pvig*smoothstep(.12,.78,length(vUv-.5));}\ngl_FragColor=vec4(clamp(c,0.,1.),1.);');
  if (!miss.length) {
    Object.assign(U, { swv: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) }, hzv: { value: [0, 1, 2, 3, 4, 5].map(() => new THREE.Vector4()) }, asp: { value: 1 }, caK: { value: .0035 }, lowhp: { value: 0 }, psat: { value: 1 }, pvig: { value: 0 }, ptint: { value: new THREE.Color(1, 1, 1) } });
    M.fragmentShader = f; M.needsUpdate = true; VFX.ok = true;
  } else console.warn('vfx: pós-processamento mudou, distorção desligada:', miss);
}
const _vp = new V3();
function vfxScreen(p, out) { _vp.copy(p).project(camera); out.x = _vp.x * .5 + .5; out.y = _vp.y * .5 + .5; return _vp.z > -1 && _vp.z < 1 && out.x > -.3 && out.x < 1.3 && out.y > -.3 && out.y < 1.3; }
/* onda de choque: anel de refração que cresce em volta do ponto */
function vfxWave(p, r, life = .5, s = 1) {
  if (!VFX.ok) return; const now = performance.now();
  for (const w of VFX.sw) if (now - w.at < 60 && w.p.distanceToSquared(p) < 2.5) return; /* a mesma explosão chamando várias vezes */
  VFX.sw.push({ p: p.clone(), r: r * 1.15, life: Math.max(.42, life * 1.7), t: 0, s: clamp(r / 6, .35, 1) * .02 * s, at: now }); if (VFX.sw.length > 8) VFX.sw.shift();
}
{
  const _s = window.shock;
  window.shock = function (p, col, r1, life = .35, type = 'ring', o = {}) {
    const m = _s.apply(this, arguments);
    try { if (r1 >= 3 && (type === 'sphere' || type === 'ring') && col !== C.soul && p) vfxWave(p, r1, life); } catch (err) { }
    return m;
  };
}
const _vs = { x: 0, y: 0 };
function updPost(dt, raw) {
  if (!VFX.ok) return; const U = post.material.uniforms, e5 = camera.projectionMatrix.elements[5] * .5, cp = camera.position;
  U.asp.value = innerWidth / Math.max(1, innerHeight);
  /* ondas */
  for (let i = VFX.sw.length - 1; i >= 0; i--) { const w = VFX.sw[i]; w.t += dt; if (w.t >= w.life) VFX.sw.splice(i, 1); }
  let j = 0;
  for (let i = VFX.sw.length - 1; i >= 0 && j < 4; i--) {
    const w = VFX.sw[i], k = w.t / w.life; if (!vfxScreen(w.p, _vs)) continue; const d = Math.max(1, cp.distanceTo(w.p));
    U.swv.value[j++].set(_vs.x, _vs.y, w.r * easeOut(k) / d * e5, w.s * (1 - k) * (1 - k) * Math.min(1, k * 12) * clamp(14 / d, .35, 1));
  }
  for (; j < 4; j++) U.swv.value[j].w = 0;
  /* ar quente: poças de fogo e lava, mais o que outros módulos pedirem (capim queimando) */
  const cand = VFX.haze; cand.length = 0;
  for (const z of zones) if (z.type === 'fire' || z.type === 'lava') cand.push(z.x, z.z, (z.r || 2.5) * 1.15, z.type === 'lava' ? 1 : .8);
  for (let i = 0; i < VFX.hazeX.length; i += 4) cand.push(VFX.hazeX[i], VFX.hazeX[i + 1], VFX.hazeX[i + 2], VFX.hazeX[i + 3]);
  VFX.hazeX.length = 0;
  const pick = [];
  for (let i = 0; i < cand.length; i += 4) { const dx = cand[i] - cp.x, dz = cand[i + 1] - cp.z, d = Math.hypot(dx, dz); if (d < 45) pick.push([d, i]); }
  pick.sort((a, b) => a[0] - b[0]); j = 0;
  for (const [d, i] of pick) {
    if (j >= 6) break; _vp.set(cand[i], 1.1, cand[i + 1]); if (!vfxScreen(_vp, _vs)) continue; const dd = Math.max(2, cp.distanceTo(_vp));
    U.hzv.value[j++].set(_vs.x, _vs.y, cand[i + 2] / dd * e5 * 1.1, cand[i + 3] * clamp(1.15 - dd / 45, 0, 1));
  }
  for (; j < 6; j++) U.hzv.value[j].w = 0;
  /* aberração nos impactos */
  VFX.ca *= Math.exp(-raw * 7); U.caK.value = .0035 + Math.min(.008, (typeof shake === 'number' ? shake : 0) * .0045) + VFX.ca;
  /* vida baixa: coração batendo */
  const hk = state === 'play' && H && !player.dead && player.maxHp ? clamp(1 - player.hp / player.maxHp / .3, 0, 1) : 0;
  VFX.low += (hk - VFX.low) * Math.min(1, raw * 2.5);
  let ph; /* em compasso com o coração da trilha (js/diretor.js), que bate a cada tempo da música */
  if (typeof music !== 'undefined' && music && typeof AC !== 'undefined' && AC) { const bl = 4 * STEP; ph = ((((AC.currentTime - (music.next - (music.step % 4) * STEP)) % bl) + bl) % bl) / bl; } else ph = (performance.now() / 1000 * 1.667) % 1;
  const beat = Math.exp(-Math.pow((ph - .05) / .045, 2)) + .7 * Math.exp(-Math.pow((ph - .24) / .05, 2));
  U.lowhp.value = VFX.low * (.62 + .38 * beat);
}
FRAME_HOOKS.push(updPost);

/* ---------- morte: o corpo se desfaz em cinza e brasa ---------- */
const DZ_GLSL = `uniform float dzA; uniform vec3 dzC; varying vec3 vDz;
float dzH(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float dzN(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(dzH(i), dzH(i + vec3(1,0,0)), f.x), mix(dzH(i + vec3(0,1,0)), dzH(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(dzH(i + vec3(0,0,1)), dzH(i + vec3(1,0,1)), f.x), mix(dzH(i + vec3(0,1,1)), dzH(i + vec3(1,1,1)), f.x), f.y), f.z); }
`;
const DZ_COL = { fire: [3.2, 1.1, .22], ice: [1.1, 2.3, 3.4], volt: [1, 2.1, 3.8], acid: [1.4, 3.1, .45], shadow: [1.7, .55, 3.2], wind: [1.5, 2.8, 2], tar: [2.2, .7, 2.6], combo: [3, .9, 2.6], basic: [2.7, 1.05, .32] };
function dzPatch(sh, U, basic) {
  Object.assign(sh.uniforms, U);
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vDz;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvDz = position;');
  let f = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + DZ_GLSL);
  f = f.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nfloat dzE = 0.; if (dzA > 0.) { float v = (dzN(vDz * 6.) * .62 + dzN(vDz * 17.) * .38) * .5 + clamp(vDz.y * .52, 0., 1.) * .5; float th = .97 - dzA * .95; if (v > th) discard; dzE = smoothstep(th - .07, th, v); }');
  f = f.replace('#include <color_fragment>', basic ? '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, dzC, dzE);' : '#include <color_fragment>\ndiffuseColor.rgb *= 1. - dzE * .75;');
  if (!basic) f = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += dzC * pow(dzE, 3.) * 1.1;');
  sh.fragmentShader = f;
}
function dzMaterial(m, U) {
  const basic = !!m.isMeshBasicMaterial, ob = m.onBeforeCompile, ok = m.customProgramCacheKey, base = ok === THREE.Material.prototype.customProgramCacheKey ? m.type + '|' + (ob === THREE.Material.prototype.onBeforeCompile ? '' : ob.toString()) : ok.call(m);
  m.onBeforeCompile = function (sh, r) { ob.call(this, sh, r); dzPatch(sh, U, basic); };
  m.customProgramCacheKey = () => base + '|dz';
  return m;
}
/* cada inimigo ganha materiais próprios (o mesmo shader de todos) com o "desfazer" embutido: nada compila na hora da morte */
function dzPrepare(e) {
  if (!e || !e.root || e.dzU) return; const U = { dzA: { value: 0 }, dzC: { value: new THREE.Color(2.7, 1.05, .32) } }, own = new Set(e.mats || []);
  e.root.traverse(o => {
    if (!o.isMesh || !o.material || Array.isArray(o.material) || o.isInstancedMesh) return; let m = o.material;
    if (m.transparent || !(m.isMeshStandardMaterial || m.isMeshBasicMaterial) || m.userData.dzOK) return;
    if (!own.has(m)) { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; c.userData = Object.assign({}, m.userData); o.material = m = c; own.add(c); }
    dzMaterial(m, U); m.userData.dzOK = true;
  });
  e.dzU = U;
}
{
  const _me = makeEnemy;
  makeEnemy = function (type) { const e = _me(type); try { dzPrepare(e); } catch (err) { console.warn('vfx: desfazer', type, err); } return e; };
  const _h = hit;
  hit = function (e, amt, col) { if (e && col) e._lc = COLCAT[col] || 'basic'; return _h.apply(this, arguments); };
}
const _dzP = new V3();
function updDissolve(dt) {
  for (const e of enemies) {
    if (!e.dead || !e.dzU) continue; const p = clamp((1.2 - e.dying) / 1.2, 0, 1);
    if (p > 0 && !e.dz) {
      e.dz = 1; const c = DZ_COL[e._lc] || DZ_COL.basic; e.dzU.dzC.value.setRGB(c[0], c[1], c[2]);
      e._bones = []; e.root.traverse(o => { if (o.isBone && !/(thumb|index|middle|ring|pinky|ball)/i.test(o.name)) e._bones.push(o); if ((o.isSprite || (o.isMesh && o.material && o.material.transparent)) && !o.userData.keep) o.visible = false; });
    }
    if (!e.dz) continue;
    e.dzU.dzA.value = p;
    if (p > .35 && !e.dzNoSh) { e.dzNoSh = 1; e.root.traverse(o => { if (o.isMesh) o.castShadow = false; }); }
    if (dt > 0 && p < .97 && e._bones && e._bones.length) {
      e._dzAcc = (e._dzAcc || 0) + dt * (e.T.boss ? 40 : 16) * (1 - p * .6); const c = e.dzU.dzC.value;
      while (e._dzAcc >= 1) {
        e._dzAcc -= 1; e._bones[(Math.random() * e._bones.length) | 0].getWorldPosition(_dzP);
        if (Math.random() < .5) smoke.emit(_dzP.x, _dzP.y, _dzP.z, rand(-.25, .25), rand(.4, 1.1), rand(-.25, .25), [.3, .27, .24], .13 * (e.s || 1), rand(.5, .9), { tile: 2, a: .28, grow: 1.3 });
        else add.emit(_dzP.x + rand(-.12, .12), _dzP.y, _dzP.z + rand(-.12, .12), rand(-.5, .5), rand(.8, 2), rand(-.5, .5), [c.r * .55, c.g * .55, c.b * .55], .035, rand(.4, .8), { tile: 1 });
      }
    }
  }
}
FRAME_HOOKS.push(updDissolve);

/* ---------- rastro da arma (golpes corpo a corpo) ---------- */
const TRAIL = { n: 16, on: 0, pts: [], wp: null, wid: null, z0: 0, z1: 0 };
{
  const n = TRAIL.n, g = new THREE.BufferGeometry(), P = new Float32Array(n * 2 * 3), Cc = new Float32Array(n * 2 * 4), I = [];
  for (let i = 0; i < n - 1; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(Cc, 4).setUsage(THREE.DynamicDrawUsage)); g.setIndex(I);
  const m = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, toneMapped: false });
  TRAIL.mesh = new THREE.Mesh(g, m); TRAIL.mesh.frustumCulled = false; TRAIL.mesh.renderOrder = 8; TRAIL.mesh.visible = false; TRAIL.mesh.userData.noBake = true; scene.add(TRAIL.mesh);
}
{ const _sw = swing; swing = function (B) { TRAIL.on = B ? .5 : .38; return _sw.apply(this, arguments); }; }
function trailWeapon() {
  if (!H || !H.hand) return null; if (TRAIL.wid === H.root.uuid && TRAIL.wp && TRAIL.wp.parent) return TRAIL.wp;
  let w = null; H.hand.traverse(o => { if (!w && o !== H.hand && /^arma_/.test(o.name)) w = o; }); TRAIL.wp = w; TRAIL.wid = H.root.uuid; if (!w) return null;
  let z0 = 1e9, z1 = -1e9; const inv = new THREE.Matrix4(); w.updateMatrixWorld(true); inv.copy(w.matrixWorld).invert(); const v = new V3();
  w.traverse(o => { if (!o.isMesh || !o.geometry) return; const pa = o.geometry.attributes.position, mm = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld); for (let i = 0; i < pa.count; i += 3) { v.fromBufferAttribute(pa, i).applyMatrix4(mm); z0 = Math.min(z0, v.z); z1 = Math.max(z1, v.z); } });
  TRAIL.z0 = z0 + (z1 - z0) * .32; TRAIL.z1 = z1; return w;
}
const _tb = new V3(), _tt = new V3();
function updTrail(dt, raw) {
  const T = TRAIL, mesh = T.mesh; if (!(heroKey === 'barbarian' || heroKey === 'knight') || state === 'menu') { mesh.visible = false; T.pts.length = 0; return; }
  if (player.spinT > 0) T.on = Math.max(T.on, .08); T.on -= raw;
  const w = T.on > 0 ? trailWeapon() : null;
  for (const p of T.pts) p.a += raw;
  while (T.pts.length && T.pts[0].a > .2) T.pts.shift();
  if (w) { _tb.set(0, 0, T.z0); _tt.set(0, 0, T.z1); w.localToWorld(_tb); w.localToWorld(_tt); const L = T.pts[T.pts.length - 1]; if (!L || L.t.distanceToSquared(_tt) > .0009) { T.pts.push({ b: _tb.clone(), t: _tt.clone(), a: 0 }); if (T.pts.length > T.n) T.pts.shift(); } }
  if (T.pts.length < 2) { mesh.visible = false; return; }
  mesh.visible = true; const P = mesh.geometry.attributes.position, Cc = mesh.geometry.attributes.color, col = new THREE.Color(HEROES[heroKey].col), n = T.pts.length;
  for (let i = 0; i < T.n; i++) {
    const q = T.pts[Math.min(i, n - 1)], k = i < n ? 1 - q.a / .2 : 0, s = Math.pow(Math.max(0, k), 1.4) * (i / (n - 1)) * .9;
    P.setXYZ(i * 2, q.b.x, q.b.y, q.b.z); P.setXYZ(i * 2 + 1, q.t.x, q.t.y, q.t.z);
    Cc.setXYZW(i * 2, col.r * s * .25, col.g * s * .25, col.b * s * .25, s * .2); Cc.setXYZW(i * 2 + 1, col.r * s * 1.3, col.g * s * 1.3, col.b * s * 1.3, s);
  }
  P.needsUpdate = true; Cc.needsUpdate = true; mesh.geometry.setDrawRange(0, Math.max(0, (Math.min(n, T.n) - 1) * 6));
}
FRAME_HOOKS.push(updTrail);

/* ---------- câmera de abate: chefe derrubado ---------- */
{
  const _k = killE;
  killE = function (e) {
    const was = e && e.dead, r = _k.apply(this, arguments);
    try { if (e && !was && e.dead && e.T && e.T.boss && state === 'play' && !player.dead && !(tut && tut.on) && !VFX.kc) { VFX.kc = { t: 0, dur: 2.4, p: e.root.position.clone(), a: yaw + Math.PI * .75, r: 5 + (e.T.rad || 1) * 2.4 * (e.s || 1), h: 1.6 + (e.T.chest || 1.4) * (e.cm || 1) * .9, c: (e.T.chest || 1.4) * (e.cm || 1) }; slowmo = Math.max(slowmo, 1.6); VFX.ca += .006; } } catch (err) { }
    return r;
  };
}
{
  const _uc = updCam, _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _cp = new V3(), _ct = new V3();
  updCam = function (dt) {
    _uc.apply(this, arguments); const K = VFX.kc; if (!K) return;
    K.t += Math.min(.05, Math.max(0, dt || 0)) || .016; const w = clamp(K.t / .3, 0, 1) * (1 - clamp((K.t - (K.dur - .5)) / .5, 0, 1)), s = w * w * (3 - 2 * w);
    if (K.t >= K.dur || state !== 'play') { VFX.kc = null; return; }
    const a = K.a + K.t * .55; _cp.set(K.p.x + Math.sin(a) * K.r, K.p.y + K.h, K.p.z + Math.cos(a) * K.r); _ct.set(K.p.x, K.p.y + K.c * .8, K.p.z);
    _m.lookAt(_cp, _ct, camera.up); _q.setFromRotationMatrix(_m);
    camera.position.lerp(_cp, s); camera.quaternion.slerp(_q, s);
  };
}
