/* Poeira Arcana — Efeitos com matéria: em vez de só brilho, cada habilidade mostra o que está fazendo.
   · Fogo: bola de fogo volumétrica (ruído animado, núcleo quente, borda que vira fumaça), chamas com forma,
     fumaça escura subindo, chão queimado com brasas que esfriam, pedras arremessadas.
   · Raio: marca ramificada queimada no chão (figura de Lichtenberg), faíscas que quicam, arcos andando no corpo.
   · Piche e Ácido: gosma brilhante que balança no ar, respingos que caem e mancham o chão, poça líquida
     que reflete o céu, com bolhas que crescem e estouram.
   · Gelo: estilhaços de cristal, cristais que brotam do chão, chão coberto de geada, inimigo preso em cristais.
   · Sombra: fumaça escura densa e espinhos negros que saem do chão.
   Tudo usa estoques fixos (malhas instanciadas e sistemas de partículas): o custo não cresce com a luta.
   Script clássico: compartilha o escopo global com os demais arquivos de js/ (ordem definida em js/boot.js). */
const MT = { T: { value: 0 }, ticks: [] };

/* ================= ruído (GLSL) ================= */
const MT_NOISE = `
vec3 m289(vec3 x){return x-floor(x*(1./289.))*289.;}vec4 m289(vec4 x){return x-floor(x*(1./289.))*289.;}
vec4 perm(vec4 x){return m289(((x*34.)+1.)*x);}vec4 tis(vec4 r){return 1.79284291400159-.85373472095314*r;}
float snoise(vec3 v){const vec2 C=vec2(1./6.,1./3.);const vec4 D=vec4(0.,.5,1.,2.);
vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);
vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;i=m289(i);
vec4 p=perm(perm(perm(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.));
float n_=.142857142857;vec3 ns=n_*D.wyz-D.xzx;vec4 j=p-49.*floor(p*ns.z*ns.z);vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.*x_);
vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.-abs(x)-abs(y);vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);
vec4 s0=floor(b0)*2.+1.;vec4 s1=floor(b1)*2.+1.;vec4 sh=-step(h,vec4(0.));vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);
vec4 nr=tis(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));p0*=nr.x;p1*=nr.y;p2*=nr.z;p3*=nr.w;
vec4 m=max(.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.);m=m*m;
return 42.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));}
float fbm(vec3 p){return snoise(p)*.55+snoise(p*2.1+7.3)*.28+snoise(p*4.3+1.7)*.14;}`;

/* ================= 1. massa de fogo / fumaça (bola de fogo, explosão, orbe de sombra) ================= */
const MT_FIRE_GEO = new THREE.IcosahedronGeometry(1, 4);
const MT_PAL = {
  fire: [[.07, .055, .05], [.55, .07, .012], [1, .34, .05], [1, .82, .42], [1.6, 3.4, 7]],
  shadow: [[.025, .012, .04], [.16, .04, .3], [.42, .16, .8], [.85, .7, 1], [1.2, 1.6, 2.2]],
  acid: [[.06, .08, .02], [.2, .45, .03], [.55, 1, .12], [.9, 1, .6], [1, 1.8, 3]]
};
function fireMat(o = {}) {
  const P = MT_PAL[o.pal || 'fire'];
  return new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
      age: { value: 0 }, tail: { value: o.tail || 0 }, amp: { value: o.amp ?? .45 }, seed: { value: Math.random() * 50 }, dir: { value: new THREE.Vector3(0, 1, 0) }, bright: { value: o.bright ?? 1 },
      c0: { value: new THREE.Vector3(...P[0]) }, c1: { value: new THREE.Vector3(...P[1]) }, c2: { value: new THREE.Vector3(...P[2]) }, c3: { value: new THREE.Vector3(...P[3]) }, k: { value: new THREE.Vector3(...P[4]) }
    }]),
    vertexShader: `uniform float t,age,tail,amp,seed;uniform vec3 dir;varying float vN;varying float vF;varying vec3 vP;varying float vUp;
${MT_NOISE}
#include <fog_pars_vertex>
void main(){vec3 p=position;float n=fbm(p*2.1+vec3(0.,-t*1.9,seed));float n2=snoise(p*4.6+vec3(t*.6,-t*3.,seed));float d=n*.62+n2*.3;
float back=max(0.,dot(normal,-dir));vec3 q=p+normal*d*amp+(-dir)*back*back*tail*(.75+.45*n2);
q.y+=max(0.,normal.y)*amp*.4*(.6+.5*n2);vN=d;vP=p;vUp=normal.y;
vec4 mvPosition=modelViewMatrix*vec4(q,1.);vec3 nv=normalize(normalMatrix*normal);vF=clamp(1.-abs(dot(nv,normalize(-mvPosition.xyz))),0.,1.);
gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`,
    fragmentShader: `uniform float t,age,seed,bright;uniform vec3 c0,c1,c2,c3,k;varying float vN;varying float vF;varying vec3 vP;varying float vUp;
${MT_NOISE}
#include <fog_pars_fragment>
void main(){float n3=snoise(vP*5.+vec3(0.,-t*4.2,seed))*.5+.5;
float heat=clamp(.62-vF*.75+vN*1.15+(n3-.5)*.85-age*1.35,0.,1.);
float er=snoise(vP*2.4+vec3(seed,t*.6,0.))*.5+.5;if(er<age*1.2-.28)discard;
vec3 sm=c0*(.5+.5*clamp(vUp*.5+.5,0.,1.))*(1.-age*.3);
vec3 c=mix(sm,c1*k.x,smoothstep(.06,.3,heat));c=mix(c,c2*k.y,smoothstep(.3,.6,heat));c=mix(c,c3*k.z,smoothstep(.62,.92,heat));
gl_FragColor=vec4(c*bright,1.);
#include <fog_fragment>
}`,
    fog: true
  });
}
function fireMesh(o) { const m = new THREE.Mesh(MT_FIRE_GEO, fireMat(o)); m.material.uniforms.t = MT.T; m.frustumCulled = false; m.userData.noBake = true; return m; }

/* ================= 2. chamas, fumaça densa e fiapos (partículas com forma, mistura normal) ================= */
function mtFlameAtlas() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d');
  const tongue = (cx, w, h, fork) => {
    const layer = (sc, col, a, blur) => {
      x.save(); x.translate(cx, 122); x.scale(sc, sc); x.globalAlpha = a; x.shadowColor = col; x.shadowBlur = blur; x.fillStyle = col; x.beginPath(); x.moveTo(-w, 0);
      x.bezierCurveTo(-w * 1.15, -h * .35, -w * .3, -h * .55, -w * .12, -h * (fork ? .78 : 1)); if (fork) { x.quadraticCurveTo(0, -h * .62, w * .25, -h * .95); }
      x.bezierCurveTo(w * .35, -h * .6, w * 1.2, -h * .4, w, 0); x.closePath(); x.fill(); x.restore();
    };
    layer(1, '#c8300a', .85, 10); layer(.82, '#ff6a12', .95, 8); layer(.6, '#ffb23a', 1, 6); layer(.38, '#fff1c0', 1, 5);
  };
  tongue(64, 30, 108, false); tongue(192, 34, 110, true);
  /* fumaça densa: couve-flor de bolotas pequenas, borda macia, luz de cima e sombra embaixo */
  x.save(); x.beginPath(); x.rect(256, 0, 128, 128); x.clip();
  for (let i = 0; i < 70; i++) {
    const a = Math.random() * 6.283, r = Math.pow(Math.random(), .8) * 40, bx = 320 + Math.cos(a) * r, by = 66 + Math.sin(a) * r * .75, br = rand(7, 15) * (1 - r / 60),
      sh = Math.max(70, Math.min(250, 230 - (by - 42) * 3.2)) | 0, al = .55 * (1 - r / 46);
    if (al <= 0) continue;
    const g = x.createRadialGradient(bx - br * .25, by - br * .35, 0, bx, by, br); g.addColorStop(0, `rgba(${sh},${sh},${sh},${al})`); g.addColorStop(.6, `rgba(${sh * .82 | 0},${sh * .82 | 0},${sh * .82 | 0},${al * .6})`); g.addColorStop(1, `rgba(${sh * .6 | 0},${sh * .6 | 0},${sh * .6 | 0},0)`);
    x.fillStyle = g; x.beginPath(); x.arc(bx, by, br, 0, 7); x.fill();
  }
  x.restore();
  /* fiapo: fumaça fina e enrolada */
  x.save(); x.translate(448, 64); x.lineCap = 'round'; x.strokeStyle = '#fff'; x.shadowColor = '#fff'; x.shadowBlur = 8;
  for (let i = 0; i < 3; i++) { x.globalAlpha = .55 - i * .12; x.lineWidth = 10 - i * 3; x.beginPath(); x.moveTo(-10 + i * 6, 56); x.bezierCurveTo(30, 20, -40, -10, 8, -56); x.stroke(); }
  x.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t;
}
MT.flame = new Particles(2200, false, mtFlameAtlas());
MT.flame.pts.renderOrder = 6;
const FT = { tongue: 0, fork: 1, smoke: 2, wisp: 3 };
function flameAt(x, y, z, s, life, o = {}) { MT.flame.emit(x, y, z, o.vx || rand(-.3, .3), o.vy ?? rand(1.6, 3), o.vz || rand(-.3, .3), o.col || [1.7, 1.55, 1.4], s, life, { tile: Math.random() < .5 ? FT.tongue : FT.fork, rot: rand(-.2, .2), grow: .25, gr: 1.5, dr: 1.6, a: o.a ?? 1 }); }
function darkSmoke(x, y, z, s, life, col = [.17, .14, .12], o = {}) { MT.flame.emit(x, y, z, o.vx ?? rand(-.4, .4), o.vy ?? rand(1, 2.2), o.vz ?? rand(-.4, .4), col, s, life, { tile: FT.smoke, grow: o.grow ?? 2.2, gr: o.gr ?? .6, dr: o.dr ?? 1.2, a: o.a ?? .85, spin: rand(-.6, .6) }); }
function wisp(x, y, z, s, life, col, o = {}) { MT.flame.emit(x, y, z, o.vx ?? 0, o.vy ?? rand(.6, 1.4), o.vz ?? 0, col, s, life, { tile: FT.wisp, grow: 1.6, gr: .4, dr: 1, a: o.a ?? .7, spin: rand(-1.5, 1.5) }); }

/* ================= 3. destroços físicos (pedras, cristais, gotas) ================= */
function mtRockGeo() { const g = new THREE.DodecahedronGeometry(1, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * rand(.75, 1.15), p.getY(i) * rand(.6, 1), p.getZ(i) * rand(.75, 1.15)); g.computeVertexNormals(); return g; }
function mtShardGeo() { const g = new THREE.OctahedronGeometry(1, 0); g.scale(.45, 1.2, .45); return g; }
const MT_GOO_TAR = new THREE.MeshStandardMaterial({ color: '#030204', roughness: .1, metalness: 0, envMapIntensity: .8 });
const MT_GOO_ACID = new THREE.MeshStandardMaterial({ color: '#4a8a10', roughness: .1, metalness: .05, emissive: new THREE.Color('#2f6a00'), emissiveIntensity: .7, envMapIntensity: 1.3 });
const MT_ICE = new THREE.MeshPhysicalMaterial({ color: '#8cc4ec', roughness: .04, metalness: 0, transparent: true, opacity: .72, emissive: new THREE.Color('#0c3a78'), emissiveIntensity: .35, flatShading: true, envMapIntensity: 1.5, clearcoat: 1, clearcoatRoughness: .05, ior: 1.31, specularIntensity: 1 });
const MT_ROCK = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .92, metalness: 0, flatShading: true });
for (const m of [MT_GOO_TAR, MT_GOO_ACID, MT_ICE, MT_ROCK]) m.userData.keep = true;
/* gosma que balança: deslocamento por ruído barato no vértice */
for (const m of [MT_GOO_TAR, MT_GOO_ACID]) {
  m.onBeforeCompile = s => { s.uniforms.gT = MT.T; s.vertexShader = 'uniform float gT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed+=normal*(sin(position.x*5.+gT*9.)*sin(position.y*4.+gT*7.)*.13+sin(position.z*6.-gT*11.)*.09);'); };
  m.customProgramCacheKey = () => 'mt-goo';
}
const DEB = {};
function mtDebrisKind(id, geo, mat, max, shadow) {
  const im = new THREE.InstancedMesh(geo, mat, max); im.count = 0; im.castShadow = shadow; im.receiveShadow = false; im.frustumCulled = false; im.userData.noBake = true;
  im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3).fill(1), 3); scene.add(im);
  DEB[id] = { im, max, list: [] };
}
mtDebrisKind('rock', mtRockGeo(), MT_ROCK, 160, true);
mtDebrisKind('ice', mtShardGeo(), MT_ICE, 120, true);
mtDebrisKind('tar', new THREE.IcosahedronGeometry(1, 2), MT_GOO_TAR, 140, false);
mtDebrisKind('acid', new THREE.IcosahedronGeometry(1, 2), MT_GOO_ACID, 100, false);
mtDebrisKind('bubT', new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), MT_GOO_TAR, 70, false);
mtDebrisKind('bubA', new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), MT_GOO_ACID, 50, false);
/* pedaço: posição, velocidade, giro, tamanho, vida; gotas viram mancha ao tocar o chão */
function debris(kind, p, v, s, life = 2.4, col) {
  const D = DEB[kind]; if (!D) return; if (D.list.length >= D.max) D.list.shift();
  D.list.push({ p: p.clone(), v: v.clone(), r: new THREE.Euler(rand(0, 6), rand(0, 6), rand(0, 6)), w: new V3(rand(-9, 9), rand(-9, 9), rand(-9, 9)), s, life, max: life, col: col || null, rest: false, k: 0 });
}
function chunks(kind, p, n, spd, s, o = {}) {
  n = Math.max(1, Math.round(n * (FX.density || 1)));
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, up = rand(o.up0 ?? .6, o.up1 ?? 1.3), k = spd * rand(.45, 1); debris(kind, p.clone().add(new V3(rand(-.2, .2), rand(0, .2), rand(-.2, .2))), new V3(Math.cos(a) * k, up * k, Math.sin(a) * k), s * rand(.5, 1.3), rand(1.6, 3), o.col ? o.col() : null); }
}
const _m4 = new THREE.Matrix4(), _q4 = new THREE.Quaternion(), _s3 = new V3(), _c3 = new THREE.Color();
function updDebris(dt) {
  for (const id in DEB) {
    const D = DEB[id], L = D.list, drop = id === 'tar' || id === 'acid', bub = id === 'bubT' || id === 'bubA';
    for (let i = L.length - 1; i >= 0; i--) {
      const o = L[i]; o.life -= dt; o.k += dt;
      if (bub) { if (o.life <= 0) { const q = o.p.clone().setY(.1); debris(id === 'bubT' ? 'tar' : 'acid', q, new V3(rand(-1.2, 1.2), rand(2, 3.5), rand(-1.2, 1.2)), o.s * .18, 1); if (id === 'bubA') wisp(q.x, .3, q.z, .5, .9, [.55, .8, .2], { a: .5 }); L.splice(i, 1); } continue; }
      if (o.life <= 0) { L.splice(i, 1); continue; }
      if (!o.rest) {
        o.v.y -= 22 * dt; o.p.addScaledVector(o.v, dt); o.r.x += o.w.x * dt; o.r.y += o.w.y * dt; o.r.z += o.w.z * dt;
        if (o.p.y < o.s * .5) {
          if (drop) { splat(o.p, o.s * rand(2.4, 3.6), id); L.splice(i, 1); continue; }
          o.p.y = o.s * .5; o.v.y *= -.32; o.v.x *= .55; o.v.z *= .55; o.w.multiplyScalar(.5); if (Math.abs(o.v.y) < 1.2) { o.rest = true; o.life = Math.min(o.life, 1.4); }
          if (id === 'rock' && o.k < .9 && Math.random() < .5) puffDust(o.p, o.s * 2);
        }
      }
    }
    let n = 0; const im = D.im;
    for (const o of L) {
      let sc = o.s; if (bub) { const u = 1 - o.life / o.max; sc = o.s * (.2 + .8 * Math.sin(Math.min(1, u * 1.1) * Math.PI * .5)); _q4.identity(); _s3.set(sc, sc * (.55 + .2 * u), sc); }
      else { if (o.life < .5) sc *= o.life / .5; _q4.setFromEuler(o.r); if (drop) { const st = Math.min(1.8, 1 + o.v.length() * .05); _s3.set(sc, sc * st, sc); } else _s3.setScalar(sc); }
      _m4.compose(o.p, _q4, _s3); im.setMatrixAt(n, _m4);
      if (o.col) im.setColorAt(n, _c3.setRGB(o.col[0], o.col[1], o.col[2])); else im.setColorAt(n, _c3.setRGB(1, 1, 1)); n++;
    }
    im.count = n; if (n) { im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; }
  }
}
const ROCKC = () => { const k = rand(.75, 1.15); return curWorld === 1 ? [.32 * k, .3 * k, .3 * k] : curWorld === 2 ? [.36 * k, .2 * k, .15 * k] : [.55 * k, .34 * k, .22 * k]; };
function puffDust(p, s) { darkSmoke(p.x, .15, p.z, s, rand(.6, 1), curWorld === 1 ? [.42, .42, .46] : [.62, .5, .4], { vy: rand(.3, .8), a: .45, grow: 2 }); }

/* ================= 4. marcas no chão ================= */
function mtDecalAtlas() {
  const S = 256, c = document.createElement('canvas'); c.width = S * 4; c.height = S * 2; const x = c.getContext('2d');
  const cell = (i, fn) => { x.save(); x.beginPath(); x.rect((i % 4) * S, (i >> 2) * S, S, S); x.clip(); x.translate((i % 4) * S + S / 2, (i >> 2) * S + S / 2); fn(); x.restore(); };
  const blot = (r0, r1, n, col, a0, a1) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = Math.pow(Math.random(), .7) * r0, br = rand(r1 * .4, r1); const g = x.createRadialGradient(Math.cos(a) * r, Math.sin(a) * r, 0, Math.cos(a) * r, Math.sin(a) * r, br); g.addColorStop(0, `rgba(${col},${rand(a0, a1)})`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.beginPath(); x.arc(Math.cos(a) * r, Math.sin(a) * r, br, 0, 7); x.fill(); } };
  const branch = (x0, y0, a, len, w, depth, col) => { x.strokeStyle = col; x.lineCap = 'round'; let px = x0, py = y0; for (let s = 0; s < len; s += 6) { a += rand(-.5, .5); const nx = px + Math.cos(a) * 6, ny = py + Math.sin(a) * 6; x.lineWidth = Math.max(.6, w * (1 - s / len)); x.beginPath(); x.moveTo(px, py); x.lineTo(nx, ny); x.stroke(); px = nx; py = ny; if (depth > 0 && Math.random() < .14) branch(px, py, a + rand(-1.1, 1.1), len * rand(.25, .5), w * .6, depth - 1, col); } };
  /* 0 queimado */
  cell(0, () => { blot(70, 60, 40, '20,12,8', .25, .6); blot(40, 50, 18, '8,5,4', .5, .8); for (let i = 0; i < 26; i++) { const a = Math.random() * 6.283; x.strokeStyle = `rgba(12,8,6,${rand(.2, .5)})`; x.lineWidth = rand(2, 7); x.beginPath(); x.moveTo(Math.cos(a) * 30, Math.sin(a) * 30); x.lineTo(Math.cos(a) * rand(80, 122), Math.sin(a) * rand(80, 122)); x.stroke(); } });
  /* 1 raio (Lichtenberg) */
  cell(1, () => { blot(22, 34, 10, '10,8,10', .5, .8); for (let i = 0; i < 7; i++) branch(0, 0, i / 7 * 6.283 + rand(-.3, .3), rand(70, 118), 5, 3, 'rgba(14,10,12,.85)'); });
  /* 2 geada */
  cell(2, () => { blot(60, 70, 26, '235,246,255', .2, .45); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + rand(-.2, .2); x.save(); x.rotate(a); x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 2.4; x.beginPath(); x.moveTo(8, 0); x.lineTo(rand(80, 118), 0); x.stroke(); for (let s = 18; s < 110; s += rand(8, 14)) { const l = (118 - s) * .28; x.lineWidth = 1.3; x.beginPath(); x.moveTo(s, 0); x.lineTo(s + l * .6, -l); x.moveTo(s, 0); x.lineTo(s + l * .6, l); x.stroke(); } x.restore(); } });
  /* 3 respingo de líquido (branco; a cor vem da mancha) */
  cell(3, () => { x.fillStyle = '#fff'; x.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * 6.283, r = 54 + Math.sin(a * 5) * 10 + rand(-6, 6); i ? x.lineTo(Math.cos(a) * r, Math.sin(a) * r) : x.moveTo(Math.cos(a) * r, Math.sin(a) * r); } x.fill(); for (let i = 0; i < 16; i++) { const a = Math.random() * 6.283, r = rand(66, 118), br = rand(3, 11); x.beginPath(); x.arc(Math.cos(a) * r, Math.sin(a) * r, br, 0, 7); x.fill(); x.lineWidth = br * .8; x.strokeStyle = '#fff'; x.beginPath(); x.moveTo(Math.cos(a) * 50, Math.sin(a) * 50); x.lineTo(Math.cos(a) * r, Math.sin(a) * r); x.stroke(); } });
  /* 4 rachaduras */
  cell(4, () => { blot(18, 26, 6, '15,10,8', .5, .7); for (let i = 0; i < 8; i++) branch(0, 0, i / 8 * 6.283 + rand(-.3, .3), rand(60, 115), 4.5, 2, 'rgba(18,12,9,.9)'); });
  /* 5 brasas (só linhas claras; usada somada à cena, em laranja) */
  cell(5, () => { x.shadowColor = '#fff'; x.shadowBlur = 6; for (let i = 0; i < 9; i++) branch(0, 0, i / 9 * 6.283 + rand(-.3, .3), rand(40, 95), 3.5, 2, 'rgba(255,255,255,.95)'); blot(30, 22, 10, '255,255,255', .3, .6); });
  /* 6 poeira clara */
  cell(6, () => { blot(85, 50, 40, '255,240,220', .08, .25); });
  /* 7 marca de sombra */
  cell(7, () => { blot(60, 60, 30, '18,6,26', .3, .7); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; x.fillStyle = 'rgba(10,2,16,.9)'; x.beginPath(); x.moveTo(Math.cos(a - .12) * 40, Math.sin(a - .12) * 40); x.lineTo(Math.cos(a) * rand(95, 122), Math.sin(a) * rand(95, 122)); x.lineTo(Math.cos(a + .12) * 40, Math.sin(a + .12) * 40); x.fill(); } });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const MT_DTEX = mtDecalAtlas();
const DT = { scorch: 0, bolt: 1, frost: 2, splat: 3, crack: 4, ember: 5, dust: 6, shadow: 7 };
function mtDecalMesh(max, additive) {
  const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  g.setAttribute('aTile', new THREE.InstancedBufferAttribute(new Float32Array(max), 1));
  g.setAttribute('aFade', new THREE.InstancedBufferAttribute(new Float32Array(max), 1));
  g.setAttribute('aTint', new THREE.InstancedBufferAttribute(new Float32Array(max * 3).fill(1), 3));
  const mat = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { map: { value: MT_DTEX }, lit: { value: 1 } }]),
    vertexShader: `attribute float aTile,aFade;attribute vec3 aTint;varying vec2 vUv;varying float vF;varying vec3 vT;
#include <fog_pars_vertex>
void main(){vUv=(uv+vec2(mod(aTile,4.),1.-floor(aTile/4.)))*vec2(.25,.5);vF=aFade;vT=aTint;vec4 mvPosition=modelViewMatrix*instanceMatrix*vec4(position,1.);gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`,
    fragmentShader: `uniform sampler2D map;uniform float lit;varying vec2 vUv;varying float vF;varying vec3 vT;
#include <fog_pars_fragment>
void main(){vec4 t=texture2D(map,vUv);float a=t.a*vF;if(a<.01)discard;gl_FragColor=vec4(t.rgb*vT*${additive ? '1.' : 'lit'},a);
#include <fog_fragment>
}`,
    transparent: true, depthWrite: false, fog: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending
  });
  const im = new THREE.InstancedMesh(g, mat, max); im.count = 0; im.frustumCulled = false; im.renderOrder = additive ? 2 : 1; im.userData.noBake = true; scene.add(im);
  return { im, g, max, list: [] };
}
const DEC = { n: mtDecalMesh(80, false), a: mtDecalMesh(40, true) };
function mark(tile, p, size, life = 9, tint = [1, 1, 1], o = {}) {
  const D = o.add ? DEC.a : DEC.n; if (D.list.length >= D.max) D.list.shift();
  D.list.push({ tile, x: p.x, z: p.z, y: .085 + (D.list.length % 16) * .0015 + (o.add ? .01 : 0), size, rot: o.rot ?? rand(0, 6.283), life, max: life, tint, k: 0, grow: o.grow ?? .12, a: o.a ?? 1 });
}
function updDecals(dt) {
  const lt = curWorld === 1 ? .55 : curWorld === 2 ? .8 : 1; DEC.n.im.material.uniforms.lit.value = lt;
  for (const key in DEC) {
    const D = DEC[key], L = D.list, g = D.g, aT = g.attributes.aTile, aF = g.attributes.aFade, aC = g.attributes.aTint;
    for (let i = L.length - 1; i >= 0; i--) { const o = L[i]; o.life -= dt; o.k += dt; if (o.life <= 0) L.splice(i, 1); }
    let n = 0;
    for (const o of L) {
      const gk = Math.min(1, o.k / o.grow), s = o.size * (.55 + .45 * easeOut(gk));
      _q4.setFromAxisAngle(_Y, o.rot); _m4.compose(_s3.set(o.x, o.y, o.z), _q4, _sc.set(s, 1, s)); D.im.setMatrixAt(n, _m4);
      aT.array[n] = o.tile; aF.array[n] = o.a * Math.min(1, o.k / .05) * Math.min(1, o.life / Math.min(2, o.max * .4)); aC.array[n * 3] = o.tint[0]; aC.array[n * 3 + 1] = o.tint[1]; aC.array[n * 3 + 2] = o.tint[2]; n++;
    }
    D.im.count = n; if (n) { D.im.instanceMatrix.needsUpdate = true; aT.needsUpdate = aF.needsUpdate = aC.needsUpdate = true; }
  }
}
const _Y = new V3(0, 1, 0), _sc = new V3();
function splat(p, s, kind) { mark(DT.splat, p, s, kind === 'tar' ? 12 : 7, kind === 'tar' ? [.035, .02, .04] : [.35, .7, .08]); if (kind === 'acid' && Math.random() < .5) wisp(p.x, .2, p.z, .45, .8, [.5, .75, .2], { a: .45 }); }

/* ================= 5. objetos de efeito com vida própria ================= */
function mtObj(o) { MT.ticks.push(o); return o; }
function updMtObjs(dt) { for (let i = MT.ticks.length - 1; i >= 0; i--) { const o = MT.ticks[i]; if (o.update(dt) === false) { if (o.remove) o.remove(); MT.ticks.splice(i, 1); } } }

/* ---------- explosão de fogo de verdade ---------- */
function fireBlast(p, R, o = {}) {
  const base = p.clone(), ground = new V3(p.x, 0, p.z), balls = [], life = o.life || 1.25;
  const nb = o.small ? 2 : 4;
  for (let i = 0; i < nb; i++) {
    const m = fireMesh({ amp: .6, pal: o.pal }); const off = i ? new V3(rand(-1, 1), rand(.1, .9), rand(-1, 1)).normalize().multiplyScalar(R * rand(.5, .7)) : new V3();
    m.position.copy(base).add(off); scene.add(m); balls.push({ m, off, s: i ? R * rand(.42, .6) : R * .72, d: i * .05 });
  }
  /* fumaça escura subindo, pedras, chão queimado com brasas, chamas no chão */
  chunks('rock', ground.clone().setY(.3), o.small ? 4 : 10, R * 3.2, .09 + R * .03, { col: ROCKC });
  mark(DT.scorch, ground, R * 2.3, 14, [1, 1, 1]); mark(DT.ember, ground, R * 1.7, 2.6, [3, .9, .2], { add: true });
  if (!o.small) mark(DT.crack, ground, R * 1.4, 14, [1, 1, 1]);
  for (let i = 0; i < (o.small ? 5 : 12); i++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * R * .9; flameAt(p.x + Math.cos(a) * r, .1, p.z + Math.sin(a) * r, rand(.7, 1.3) * (.5 + R * .25), rand(.5, 1.1), { vy: rand(1, 2.5) }); }
  for (let i = 0; i < (o.small ? 6 : 14); i++) { const a = Math.random() * 6.283, sp = R * rand(2, 3.4); darkSmoke(p.x, .3, p.z, rand(.8, 1.3) * (.6 + R * .2), rand(.5, .9), [.46, .38, .3], { vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, vy: rand(.2, .8), a: .55, dr: 3.5, grow: 2 }); }
  burst(add, p, o.small ? 8 : 18, C.ember, R * 4, .12, .8, { gr: -12, tile: 1, dr: 1 });
  let smokeT = 0;
  return mtObj({
    t: 0,
    update(dt) {
      this.t += dt; const k = this.t / life;
      for (const b of balls) {
        const u = Math.max(0, this.t - b.d), gk = Math.min(1, u / .2), s = b.s * (.25 + .75 * easeOut(gk)) * (1 + Math.max(0, k - .2) * .35);
        b.m.scale.set(s, s * (1 + k * .25), s); b.m.position.copy(base).add(b.off).setY(base.y + b.off.y + k * k * R * .9);
        b.m.material.uniforms.age.value = Math.min(1, Math.pow(Math.max(0, k - .05), 1.15) * 1.05);
      }
      smokeT -= dt; if (this.t > .15 && this.t < life * .95 && smokeT <= 0) { smokeT = .05; const q = balls[0].m.position; darkSmoke(q.x + rand(-.5, .5) * R * .4, q.y + R * .5, q.z + rand(-.5, .5) * R * .4, R * rand(.55, .8), rand(1.4, 2.2), [.16, .13, .11], { vy: rand(1.2, 2.2), a: .8 }); }
      return k < 1;
    },
    remove() { for (const b of balls) { scene.remove(b.m); b.m.material.dispose(); } }
  });
}

/* ---------- cristais de gelo que brotam do chão ---------- */
function iceBloom(c, R, n = 9, life = 2.2) {
  const K = iceKit(), g = new THREE.Group(); g.position.set(c.x, 0, c.z); scene.add(g); const cs = [];
  for (let i = 0; i < n; i++) {
    const a = i / n * 6.283 + rand(-.3, .3), r = i < 2 ? rand(0, .3) * R : R * rand(.35, .95), h = (i < 2 ? rand(1.4, 2.1) : rand(.6, 1.4)) * (R / 2.4), w = rand(.22, .4) * (R / 2.4);
    const m = new THREE.Mesh(K.geo[(Math.random() * K.geo.length) | 0], MT_ICE); m.castShadow = true; m.position.set(Math.cos(a) * r, -.05, Math.sin(a) * r);
    m.rotation.order = 'ZXY'; m.rotation.set(Math.sin(a) * rand(.2, .6) * (r / R), rand(0, 6.283), -Math.cos(a) * rand(.2, .6) * (r / R)); m.scale.setScalar(.01); g.add(m); cs.push({ m, h, w, d: i * .025 });
  }
  mark(DT.frost, c, R * 2.6, life + 6, [.9, .97, 1.05]);
  for (let i = 0; i < 10; i++) { const a = Math.random() * 6.283, sp = rand(1.5, 3.5); darkSmoke(c.x, .2, c.z, rand(.6, 1.1), rand(.8, 1.4), [.86, .92, 1], { vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, vy: rand(.1, .5), a: .5, gr: -.2, dr: 2.2 }); }
  return mtObj({
    t: 0,
    update(dt) {
      this.t += dt;
      for (const o of cs) { const u = Math.min(1, Math.max(0, this.t - o.d) / .16), b = 1 + 2.7 * Math.pow(u - 1, 3) + 1.7 * Math.pow(u - 1, 2), f = this.t > life - .35 ? Math.max(.01, (life - this.t) / .35) : 1; o.m.scale.set(o.w * f, o.h * b * f, o.w * f); }
      if (this.t >= life) { for (const o of cs) { const wp = o.m.getWorldPosition(new V3()).setY(o.h * .4); chunks('ice', wp, 3, 4, .1); } sfx('shatter'); return false; }
      return true;
    },
    remove() { scene.remove(g); }
  });
}

/* ---------- espinhos de sombra ---------- */
const MT_THORN = new THREE.MeshStandardMaterial({ color: '#07020c', roughness: .35, metalness: .2, emissive: new THREE.Color('#5a1aa8'), emissiveIntensity: .5, flatShading: true });
const MT_THORN_G = new THREE.ConeGeometry(.16, 1, 5).translate(0, .5, 0);
function shadowThorns(c, R, n = 7) {
  const g = new THREE.Group(); g.position.set(c.x, 0, c.z); scene.add(g); const ts = [];
  for (let i = 0; i < n; i++) { const a = i / n * 6.283 + rand(-.25, .25), r = R * rand(.25, .8), m = new THREE.Mesh(MT_THORN_G, MT_THORN); m.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); m.rotation.set(Math.sin(a) * .5, 0, -Math.cos(a) * .5); m.castShadow = true; g.add(m); ts.push({ m, h: rand(1, 2) * R * .55, d: i * .03 }); }
  mark(DT.shadow, c, R * 2.4, 8, [1, 1, 1]);
  for (let i = 0; i < 12; i++) { const a = Math.random() * 6.283, sp = rand(.5, 2.2); darkSmoke(c.x + Math.cos(a) * R * .3, rand(.2, 1.2), c.z + Math.sin(a) * R * .3, rand(.7, 1.2), rand(.7, 1.2), [.08, .03, .12], { vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, vy: rand(.4, 1.4), a: .8 }); }
  return mtObj({
    t: 0,
    update(dt) { this.t += dt; for (const o of ts) { const u = Math.min(1, Math.max(0, this.t - o.d) / .09), f = this.t > .55 ? Math.max(.01, 1 - (this.t - .55) / .25) : 1; o.m.scale.set(1, o.h * u * f, 1); } return this.t < .8; },
    remove() { scene.remove(g); }
  });
}

/* ---------- gelo prendendo o inimigo ---------- */
function iceCage(e) {
  const K = iceKit(), g = new THREE.Group(), R = .55 * e.T.rad + .3, Hc = e.T.chest * 1.25, y0 = -e.T.chest * .75, cs = [];
  for (let i = 0; i < 13; i++) {
    const a = i / 13 * 6.283 + rand(-.2, .2), big = i % 3 === 0, m = new THREE.Mesh(K.geo[(Math.random() * K.geo.length) | 0], MT_ICE);
    m.position.set(Math.cos(a) * R * rand(.75, 1.05), y0 + (big ? 0 : rand(0, Hc * .55)), Math.sin(a) * R * rand(.75, 1.05)); m.rotation.order = 'ZXY';
    m.rotation.set(Math.sin(a) * rand(.15, .55), rand(0, 6), -Math.cos(a) * rand(.15, .55)); m.castShadow = true; g.add(m);
    cs.push({ m, w: rand(.22, .36) * (big ? 1.4 : 1), h: big ? Hc * rand(.95, 1.25) : Hc * rand(.35, .7), d: i * .012 });
  }
  g.userData.cs = cs; g.userData.t = 0; return g;
}
function updIceCages(dt) {
  for (const e of enemies) { const g = e.ice; if (!g || !g.userData.cs) continue; g.userData.t += dt; for (const o of g.userData.cs) { const u = Math.min(1, Math.max(0, g.userData.t - o.d) / .14), b = 1 + 2.7 * Math.pow(u - 1, 3) + 1.7 * Math.pow(u - 1, 2); o.m.scale.set(o.w, o.h * b, o.w); } }
}

/* ================= 6. estado no corpo (queimando, eletrizado, piche, ácido, marca, frio) ================= */
const _bp = new V3();
function bodyPt(e, y0 = .2, y1 = 1.3) { const r = e.root.position, s = (e.T.rad || .6) * .7; return _bp.set(r.x + rand(-s, s), (r.y || 0) + rand(y0, y1) * e.T.chest, r.z + rand(-s, s)); }
function statusFx(e, dt) {
  if (e.burn > 0 && Math.random() < dt * 26) { const q = bodyPt(e, .2, 1.3); flameAt(q.x, q.y, q.z, rand(.45, .8) * (e.T.rad || .6) * 1.4, rand(.35, .6), { vy: rand(1.5, 3) }); if (Math.random() < .25) darkSmoke(q.x, q.y + .5, q.z, rand(.5, .8), rand(.8, 1.2), [.14, .11, .1], { a: .6 }); }
  if (e.charged > 0 && Math.random() < dt * 7) { const a = bodyPt(e, .2, 1.4).clone(), b = a.clone().add(new V3(rand(-.6, .6), rand(-.5, .5), rand(-.6, .6))); bolt(a, b, .07, C.volt, 1.6, 5); if (Math.random() < .5) burst(add, b, 3, C.volt, 3, .08, .3, { tile: 1, gr: -10, dr: 1 }); }
  if (e.oil > 0 && Math.random() < dt * 4) { const q = bodyPt(e, .3, 1); debris('tar', q, new V3(0, -.5, 0), rand(.05, .08), 1.5); }
  if (e.corr > 0 && Math.random() < dt * 5) { const q = bodyPt(e, .3, 1.2); if (Math.random() < .5) debris('acid', q, new V3(0, -.4, 0), rand(.04, .07), 1.5); else wisp(q.x, q.y, q.z, .45, .8, [.32, .5, .12], { a: .35 }); }
  if (e.mark > 0 && Math.random() < dt * 6) { const q = bodyPt(e, .9, 1.6); wisp(q.x, q.y, q.z, .55, .9, [.12, .04, .2], { a: .75 }); }
  if (e.chill > 0 && e.frozen <= 0 && Math.random() < dt * e.chill * 5) { const q = bodyPt(e, .1, 1); darkSmoke(q.x, q.y, q.z, .35, .7, [.85, .92, 1], { vy: -.3, a: .35, gr: -.6, grow: 1.6 }); }
}

/* ================= laço do quadro ================= */
{
  const _u = window.updFx;
  window.updFx = function (dt) {
    _u(dt); MT.T.value += dt; MT.flame.scale = FX.add.scale; MT.flame.update(dt);
    updDebris(dt); updDecals(dt); updMtObjs(dt); updIceCages(dt);
    if (state === 'play' || state === 'over') for (const e of enemies) if (alive(e)) statusFx(e, dt);
  };
}
{ const _rk = resetKits; resetKits = function () { _rk(); for (const o of MT.ticks) if (o.remove) o.remove(); MT.ticks.length = 0; for (const id in DEB) DEB[id].list.length = 0; for (const k in DEC) DEC[k].list.length = 0; }; }

/* ================= 7. ligação com os poderes ================= */
/* lançar: um gesto pequeno de cada elemento na mão, em vez da bolha de luz */
function handCast(el, o) {
  if (el === 'fire') { for (let i = 0; i < 5; i++) flameAt(o.x, o.y, o.z, rand(.3, .5), rand(.25, .4), { vx: rand(-.8, .8), vy: rand(1, 2), vz: rand(-.8, .8) }); }
  else if (el === 'ice') { for (let i = 0; i < 5; i++) darkSmoke(o.x, o.y, o.z, .35, .5, [.9, .95, 1], { a: .5, vy: rand(-.2, .4) }); burst(add, o, 6, C.ice, 2, .08, .4, { tile: 1 }); }
  else if (el === 'volt') { for (let i = 0; i < 2; i++) bolt(o, o.clone().add(new V3(rand(-.7, .7), rand(-.5, .7), rand(-.7, .7))), .08, C.volt, 1.8, 5); }
  else if (el === 'tar' || el === 'acid') { for (let i = 0; i < 3; i++) debris(el, o, new V3(rand(-1.5, 1.5), rand(.5, 2), rand(-1.5, 1.5)), rand(.04, .07), 1.5); }
  else if (el === 'shadow') { for (let i = 0; i < 4; i++) wisp(o.x, o.y, o.z, .5, .6, [.1, .03, .16], { a: .8 }); }
  else if (el === 'wind') { for (let i = 0; i < 4; i++) puffDust(o, .5); }
}
/* projéteis com corpo */
function projBody(P) {
  const m = P.m, gl = m.children[0];
  if (P.type === 'fire') {
    const f = fireMesh({ tail: 1.4, amp: .4 }); m.geometry = f.geometry; m.material.dispose(); m.material = f.material; m.scale.setScalar(P.small ? .26 : .42); m.frustumCulled = false;
    if (gl) { gl.material.opacity = .45; gl.scale.multiplyScalar(.75); }
  } else if (P.type === 'tar' || P.type === 'acid') {
    m.material.dispose(); m.material = P.type === 'tar' ? MT_GOO_TAR : MT_GOO_ACID; m.geometry = DEB.tar.im.geometry; m.scale.setScalar(P.type === 'tar' ? .34 : .3);
    if (gl) gl.material.opacity = P.type === 'acid' ? .25 : 0;
  } else if (P.type === 'ice') {
    m.material.dispose(); m.material = MT_ICE; m.geometry = DEB.ice.im.geometry; m.scale.setScalar(.32); if (gl) { gl.material.opacity = .35; gl.scale.multiplyScalar(.6); }
  } else if (P.type === 'shadow') {
    const f = fireMesh({ tail: 1.1, amp: .55, pal: 'shadow', bright: .9 }); m.geometry = f.geometry; m.material.dispose(); m.material = f.material; m.scale.setScalar(.36);
    if (gl) gl.material.opacity = .3;
  }
}
function projTrail(P, dt) {
  const q = P.pos;
  if (P.type === 'fire') {
    P.m.material.uniforms.dir.value.copy(P.vel).normalize();
    if (Math.random() < .7) flameAt(q.x + rand(-.1, .1), q.y + rand(-.1, .1), q.z + rand(-.1, .1), rand(.35, .55) * (P.small ? .6 : 1), rand(.18, .3), { vx: -P.vel.x * .05, vy: rand(.5, 1.5), vz: -P.vel.z * .05 });
    if (Math.random() < .45) darkSmoke(q.x, q.y, q.z, rand(.35, .55) * (P.small ? .6 : 1), rand(.6, 1), [.16, .13, .11], { vy: rand(.4, 1), a: .6 });
    if (Math.random() < .3) add.emit(q.x, q.y, q.z, rand(-1, 1), rand(-1, 1.5), rand(-1, 1), C.ember, .07, .6, { tile: 1, gr: -6 });
  } else if (P.type === 'tar' || P.type === 'acid') {
    P.m.rotation.x += dt * 3; P.m.rotation.z += dt * 2;
    if (Math.random() < .35) debris(P.type, q.clone(), P.vel.clone().multiplyScalar(.2).add(new V3(rand(-.5, .5), 0, rand(-.5, .5))), rand(.035, .06), 1.5);
    if (P.type === 'acid' && Math.random() < .3) wisp(q.x, q.y, q.z, .35, .5, [.5, .8, .2], { a: .4 });
  } else if (P.type === 'ice') {
    P.m.lookAt(q.clone().add(P.vel)); P.m.rotateX(Math.PI / 2); P.m.rotateY(MT.T.value * 12);
    if (Math.random() < .6) darkSmoke(q.x, q.y, q.z, rand(.25, .4), rand(.35, .6), [.85, .93, 1], { vy: rand(-.2, .3), a: .45, gr: -.4 });
    if (Math.random() < .3) burst(add, q, 1, C.ice, 1, .06, .4, { tile: 1 });
  } else if (P.type === 'shadow') {
    P.m.material.uniforms.dir.value.copy(P.vel).normalize();
    if (Math.random() < .7) wisp(q.x + rand(-.15, .15), q.y + rand(-.15, .15), q.z + rand(-.15, .15), rand(.4, .6), rand(.35, .6), [.1, .03, .16], { a: .8, vy: rand(-.2, .4) });
  }
}

const MT_BODY = { fire: 1, tar: 1, acid: 1, ice: 1, shadow: 1 };

/* ---------- raio no chão ---------- */
function boltGround(gp) {
  const g = new V3(gp.x, 0, gp.z);
  mark(DT.bolt, g, 4.6, 12); mark(DT.ember, g, 3.8, 1.6, [.7, 1.9, 4], { add: true, grow: .05 });
  chunks('rock', g.clone().setY(.2), 8, 8, .11, { col: ROCKC });
  burst(add, new V3(g.x, .3, g.z), 34, C.volt, 10, .13, .8, { up: 3, tile: 1, gr: -16, dr: 1 });
  for (let i = 0; i < 8; i++) { const a = Math.random() * 6.283, sp = rand(2, 4); darkSmoke(g.x, .2, g.z, rand(.7, 1.1), rand(.6, 1), [.55, .5, .48], { vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, vy: rand(.2, .8), a: .5, dr: 3 }); }
  for (let i = 0; i < 5; i++) { const a = Math.random() * 6.283, r = rand(1.5, 3); bolt(g.clone().setY(.1), g.clone().add(new V3(Math.cos(a) * r, .1, Math.sin(a) * r)), rand(.2, .4), C.volt, 2.4, 6); }
}

/* ---------- tornado de poeira com pedras ---------- */
function tornadoFx(t, dt, col) {
  const P = t.pos, sc = t.g.scale.x || 1, dust = t.el === 'fire' ? [.9, .42, .16] : t.el === 'tar' ? [.12, .06, .16] : t.el === 'ice' ? [.85, .92, 1] : t.el === 'acid' ? [.5, .72, .2] : t.el === 'shadow' ? [.14, .06, .2] : [.68, .54, .4];
  if (Math.random() < dt * 24) { const a = Math.random() * 6.283, y = rand(0, 2.5) * sc, r = (.6 + y * .4) * rand(.8, 1.1); darkSmoke(P.x + Math.cos(a) * r, y, P.z + Math.sin(a) * r, rand(.6, 1) * sc, rand(.5, .8), dust, { vx: -Math.sin(a) * 6, vy: rand(1, 2.5), vz: Math.cos(a) * 6, a: .3, dr: 1.5, grow: 1.8 }); }
  if (Math.random() < dt * 7) { const a = Math.random() * 6.283, r = rand(1, 2) * sc; debris(t.el === 'ice' ? 'ice' : 'rock', new V3(P.x + Math.cos(a) * r, rand(.3, 3) * sc, P.z + Math.sin(a) * r), new V3(-Math.sin(a) * 9 + Math.cos(a) * 3, rand(3, 7), Math.cos(a) * 9 + Math.sin(a) * 3), rand(.06, .12), 2.5, t.el === 'ice' ? null : ROCKC()); }
  if (t.el === 'fire' && Math.random() < dt * 22) { const a = Math.random() * 6.283, y = rand(0, 4) * sc, r = .5 + y * .4; flameAt(P.x + Math.cos(a) * r, y, P.z + Math.sin(a) * r, rand(.6, 1), .45, { vx: -Math.sin(a) * 5, vz: Math.cos(a) * 5 }); }
  if ((t.el === 'tar' || t.el === 'acid') && Math.random() < dt * 10) { const a = Math.random() * 6.283, y = rand(.5, 4) * sc, r = .5 + y * .4; debris(t.el, new V3(P.x + Math.cos(a) * r, y, P.z + Math.sin(a) * r), new V3(-Math.sin(a) * 8, rand(1, 3), Math.cos(a) * 8), rand(.05, .09), 2); }
  if ((t.el === 'volt' || t.el === 'shadow') && Math.random() < dt * 14) { const a = Math.random() * 6.283, y = rand(0, 5) * sc, r = .5 + y * .4; add.emit(P.x + Math.cos(a) * r, y, P.z + Math.sin(a) * r, -Math.sin(a) * 6, rand(1, 3), Math.cos(a) * 6, col, .12, .4, { tile: 1 }); }
}

/* ---------- poças: líquido que reflete o céu, chão em brasa, gelo ---------- */
function mtNormalTex() {
  const N = 128, h = new Float32Array(N * N);
  for (let k = 0; k < 14; k++) { const cx = Math.random() * N, cy = Math.random() * N, f = rand(.15, .4), A = rand(.3, 1); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let dx = Math.abs(x - cx), dy = Math.abs(y - cy); dx = Math.min(dx, N - dx); dy = Math.min(dy, N - dy); const d = Math.hypot(dx, dy); h[y * N + x] += Math.sin(d * f) * A / (1 + d * .05); } }
  const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), im = x.createImageData(N, N);
  for (let y = 0; y < N; y++) for (let X = 0; X < N; X++) { const i = y * N + X, dx = h[y * N + (X + 1) % N] - h[y * N + (X + N - 1) % N], dy = h[((y + 1) % N) * N + X] - h[((y + N - 1) % N) * N + X], v = new V3(-dx * .9, -dy * .9, 1).normalize(); im.data[i * 4] = (v.x * .5 + .5) * 255; im.data[i * 4 + 1] = (v.y * .5 + .5) * 255; im.data[i * 4 + 2] = (v.z * .5 + .5) * 255; im.data[i * 4 + 3] = 255; }
  x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); t.colorSpace = THREE.NoColorSpace; return t;
}
function mtTileTex(tile, bg) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); if (bg) { x.fillStyle = bg; x.fillRect(0, 0, 256, 256); }
  x.drawImage(MT_DTEX.image, (tile % 4) * 256, (tile >> 2) * 256, 256, 256, 0, 0, 256, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
let ZM = null;
function zoneMats(type) {
  if (!ZM) {
    const nm = mtNormalTex(), std = o => { const m = new THREE.MeshStandardMaterial(o); m.userData.keep = true; return m; }, ember = mtTileTex(DT.ember, '#000'), lich = mtTileTex(DT.ember, '#000'), frost = mtTileTex(DT.frost, '#b8d8f0');
    ZM = {
      tar: [std({ color: '#030205', roughness: .07, metalness: .12, normalMap: nm, normalScale: new THREE.Vector2(.3, .3), envMapIntensity: 1.15 }), std({ color: '#2a1630', roughness: .5, metalness: .1 })],
      acid: [std({ color: '#2c5c08', roughness: .1, metalness: 0, normalMap: nm, normalScale: new THREE.Vector2(.28, .28), emissive: new THREE.Color('#2a6000'), emissiveIntensity: .35, envMapIntensity: .8 }), std({ color: '#22380a', roughness: .9 })],
      toxic: [std({ color: '#6a7a10', roughness: .1, metalness: .05, normalMap: nm, normalScale: new THREE.Vector2(.4, .4), emissive: new THREE.Color('#4a5a00'), emissiveIntensity: .7 }), std({ color: '#2c330a', roughness: .9 })],
      gum: [std({ color: '#0a1628', roughness: .1, metalness: .3, normalMap: nm, normalScale: new THREE.Vector2(.25, .25), envMapIntensity: 1.6 }), std({ color: '#e6f4ff', roughness: .5 })],
      ice: [std({ color: '#e4f3ff', map: frost, roughness: .16, metalness: .05, envMapIntensity: 1.6 }), std({ color: '#f4faff', roughness: .55 })],
      fire: [std({ color: '#1c0f08', roughness: .95, emissive: new THREE.Color('#ff4a0a'), emissiveMap: ember, emissiveIntensity: 2 }), std({ color: '#0e0705', roughness: 1 })],
      volt: [std({ color: '#04060a', roughness: .05, metalness: .4, normalMap: nm, normalScale: new THREE.Vector2(.3, .3), emissive: new THREE.Color('#3a8aff'), emissiveMap: lich, emissiveIntensity: 2.5, envMapIntensity: 1.6 }), std({ color: '#0a0c12', roughness: .85 })]
    };
  }
  return ZM[type] || null;
}
function zoneFx(z, dt) {
  if (z.t <= 0) return; const rr = z.r * z.r;
  if (z.type === 'tar' || z.type === 'gum') { if (Math.random() < dt * rr * .5) debris('bubT', randIn(z).setY(.07), new V3(), rand(.08, .2), rand(.6, 1.3)); }
  else if (z.type === 'acid' || z.type === 'toxic') { if (Math.random() < dt * rr * .6) debris('bubA', randIn(z).setY(.07), new V3(), rand(.07, .16), rand(.5, 1)); if (Math.random() < dt * rr * .25) { const q = randIn(z); wisp(q.x, .2, q.z, rand(.6, 1), rand(1, 1.6), [.3, .46, .12], { a: .3 }); } }
  else if (z.type === 'fire') {
    const n = Math.min(6, Math.floor(rr * 3.2 * dt + Math.random())); for (let k = 0; k < n; k++) { const q = randIn(z); flameAt(q.x, .05, q.z, rand(.8, 1.5), rand(.5, .9), { vy: rand(1.5, 3) }); }
    if (Math.random() < dt * rr * .5) { const q = randIn(z); darkSmoke(q.x, 1.4, q.z, rand(1, 1.6), rand(1.4, 2.2), [.14, .11, .1], { vy: rand(1.2, 2), a: .6 }); }
    if (Math.random() < dt * rr * .8) { const q = randIn(z); add.emit(q.x, .3, q.z, rand(-.6, .6), rand(2, 4), rand(-.6, .6), C.ember, .07, rand(.8, 1.4), { tile: 1, gr: .5 }); }
  } else if (z.type === 'ice') { if (Math.random() < dt * rr * .25) { const q = randIn(z); darkSmoke(q.x, .15, q.z, rand(.8, 1.2), rand(1.2, 1.8), [.88, .94, 1], { vy: rand(.05, .2), a: .3, gr: 0, dr: 1 }); } }
}
{
  const _u = window.updFx;
  window.updFx = function (dt) { _u(dt); if (ZM) { ZM.fire[0].emissiveIntensity = 1.5 + Math.sin(MT.T.value * 7) * .35 + Math.sin(MT.T.value * 17) * .2; ZM.volt[0].emissiveIntensity = Math.random() < .5 ? 3 : .8; } };
}
