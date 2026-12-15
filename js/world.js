import * as THREE from 'three';
import { V3, HDR, toon, mk, outline, canvasTex, GRAD, addRim, rand } from './gfx.js';
import { glowSprite, C, smoke, add } from './fx.js';

export const ARENA = 36;
let AR = ARENA;
let seed = 21;
const rnd = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const R = (a, b) => a + rnd() * (b - a);
function hash(x, z) { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }
function vn(x, z) { const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf); const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
export const SUN_DIR = new V3(-.62, .34, -.7).normalize();
export const MOON_DIR = new V3(.55, .42, -.72).normalize();

function buildDesert(scene) {
  const colliders = [], anim = [], K = Math.min(5, (AR / ARENA) ** 2);
  const inside = (x, z, pad = 2) => Math.hypot(x, z) < AR + pad;
  const col = (x, z, r) => { if (inside(x, z)) colliders.push({ x, z, r }); };

  /* sky */
  const sky = new THREE.Group(); scene.add(sky);
  sky.add(new THREE.Mesh(new THREE.SphereGeometry(500, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { sd: { value: SUN_DIR }, tint: { value: new THREE.Color(1, 1, 1) } },
    vertexShader: `varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform vec3 sd;uniform vec3 tint;varying vec3 vP;void main(){float h=vP.y;
vec3 top=vec3(.06,.13,.42);vec3 mid=vec3(.45,.36,.75);vec3 hor=vec3(1.25,.62,.42);vec3 low=vec3(1.1,.5,.38);
vec3 c=mix(hor,mid,smoothstep(.02,.22,h));c=mix(c,top,smoothstep(.2,.7,h));if(h<.02)c=mix(low,hor,smoothstep(-.1,.02,h));
float s=max(dot(vP,sd),0.);c+=vec3(1.2,.55,.25)*pow(s,8.)*.35;c+=vec3(1.4,.8,.4)*pow(s,64.)*.55;c+=vec3(3.2,2.3,1.3)*smoothstep(.9975,.9988,s);c*=tint;
gl_FragColor=vec4(c,1.);}`
  })));
  const cloudM = toon('#ffe6ee', { rim: .9, fog: false });
  for (let i = 0; i < 18; i++) {
    const g = new THREE.Group(), a = R(0, 6.28), d = R(220, 330);
    g.position.set(Math.cos(a) * d, R(55, 120), Math.sin(a) * d); g.lookAt(0, g.position.y, 0);
    const n = 4 + Math.floor(rnd() * 5);
    for (let k = 0; k < n; k++) mk(new THREE.SphereGeometry(1, 12, 8), cloudM, g, R(-22, 22), R(-3, 5), R(-4, 4), { s: [R(9, 18), R(5, 9), R(6, 10)], ol: false, shadow: false });
    sky.add(g);
  }

  /* ground */
  {
    const g = new THREE.PlaneGeometry(420, 420, 160, 160); g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position, cols = [];
    const sand = new THREE.Color('#f2b56f'), sand2 = new THREE.Color('#e8975a'), clay = new THREE.Color('#c96b4c'), pale = new THREE.Color('#ffd49a'), t = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), d = Math.hypot(x, z), n = vn(x * .05, z * .05);
      let y = (vn(x * .4, z * .4) - .5) * .1;
      if (d > AR + 6) y += (n * n * 9 + vn(x * .02, z * .02) * 6) * Math.min(1, (d - AR - 6) / 30);
      pos.setY(i, y);
      t.copy(sand).lerp(sand2, vn(x * .12 + 7, z * .12)); if (n > .66) t.lerp(clay, .6); if (vn(x * .3, z * .3 + 3) > .75) t.lerp(pale, .5);
      cols.push(t.r, t.g, t.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, toon(0xffffff, { vertexColors: true, rim: 0 })); m.receiveShadow = true; scene.add(m);
  }

  /* arcane circle */
  {
    const tex = canvasTex(512, 512, (x, w) => {
      x.translate(256, 256); x.strokeStyle = '#fff'; x.fillStyle = '#fff'; x.lineCap = 'round';
      [[240, 6], [222, 3], [150, 4], [138, 2], [60, 4]].forEach(([r, lw]) => { x.lineWidth = lw; x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); });
      x.lineWidth = 3; x.beginPath(); for (let i = 0; i < 7; i++) { const a = i * 4 * Math.PI / 7 - Math.PI / 2; x.lineTo(Math.cos(a) * 150, Math.sin(a) * 150); } x.closePath(); x.stroke();
      x.font = 'bold 22px serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      const g = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ';
      for (let i = 0; i < 36; i++) { x.save(); x.rotate(i / 36 * 6.283); x.fillText(g[i % g.length], 0, -231); x.restore(); }
      for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; x.beginPath(); x.arc(Math.cos(a) * 186, Math.sin(a) * 186, 14, 0, 7); x.stroke(); }
    });
    const m = new THREE.Mesh(new THREE.CircleGeometry(9, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex, color: HDR(1.2, .5, 2.2), transparent: true, opacity: .35, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.position.y = .06; m.renderOrder = 1; scene.add(m); anim.push((t) => { m.rotation.y = t * .05; m.material.opacity = .3 + Math.sin(t * 1.5) * .07; });
  }

  /* materials */
  const M = {
    cac: toon('#4fae5f'), cac2: toon('#3e9a55'), flower: toon('#ff6fa8', { rim: 0 }), rock: toon('#c4705a'), rock2: toon('#a85a50'), rockT: toon('#e09a6c'),
    wood: toon('#9a5b34'), wood2: toon('#7a4528'), metal: toon('#6f6a78'), stone: toon('#8d7aa0'), stoneD: toon('#6a5a80'), bone: toon('#f4ead2'),
    cloth: toon('#e2483f'), sign: toon('#f2c45a'), dead: toon('#6e4a3a'), mesa: [toon('#d9714c', { rim: .3 }), toon('#c25a42', { rim: .3 }), toon('#e88a5a', { rim: .3 }), toon('#b44e3e', { rim: .3 })]
  };

  /* cacti */
  function cactus(x, z, h) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = R(0, 6.28); const m = rnd() < .5 ? M.cac : M.cac2;
    mk(new THREE.CylinderGeometry(.42, .5, h, 10), m, g, 0, h / 2, 0);
    mk(new THREE.SphereGeometry(.42, 10, 6, 0, 6.3, 0, 1.6), m, g, 0, h, 0);
    const arms = 1 + Math.floor(rnd() * 2);
    for (let i = 0; i < arms; i++) {
      const sd = i ? -1 : 1, ay = h * R(.38, .6), al = R(.45, .75), up = R(.7, 1.4);
      mk(new THREE.CylinderGeometry(.24, .24, al, 8), m, g, sd * (al / 2 + .3), ay, 0, { rz: Math.PI / 2 });
      mk(new THREE.SphereGeometry(.24, 8, 6), m, g, sd * (al + .3), ay, 0, { ol: false });
      mk(new THREE.CylinderGeometry(.24, .26, up, 8), m, g, sd * (al + .3), ay + up / 2, 0);
      mk(new THREE.SphereGeometry(.24, 8, 5, 0, 6.3, 0, 1.6), m, g, sd * (al + .3), ay + up, 0);
    }
    for (let k = 0; k < 3; k++) mk(new THREE.IcosahedronGeometry(.13, 0), M.flower, g, R(-.2, .2), h + .38, R(-.2, .2), { ol: .02 });
    scene.add(g); col(x, z, .7);
  }
  function rock(x, z, s) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = R(0, 6);
    const m1 = mk(new THREE.DodecahedronGeometry(1, 0), rnd() < .5 ? M.rock : M.rock2, g, 0, s * .45, 0, { s: [s * R(1, 1.4), s * R(.7, 1), s * R(.9, 1.3)], ol: .05 / s });
    mk(new THREE.DodecahedronGeometry(1, 0), M.rockT, g, s * .2, s * .95, 0, { s: [s * .6, s * .3, s * .55], ol: .05 / s });
    if (rnd() < .6) mk(new THREE.DodecahedronGeometry(1, 0), M.rock2, g, s * 1.2, s * .25, s * .4, { s: s * .4, ol: .05 / s });
    scene.add(g); col(x, z, s * 1.3); return m1;
  }
  function mesa(x, z, r, h) {
    const g = new THREE.Group(); g.position.set(x, -2, z); let y = 0; const tiers = 2 + Math.floor(rnd() * 3);
    for (let i = 0; i < tiers; i++) { const th = h / tiers * (i ? .75 : 1.4), rr = r * (1 - i * .16); mk(new THREE.CylinderGeometry(rr * .88, rr, th, 9), M.mesa[i % 4], g, 0, y + th / 2, 0, { ol: .35, shadow: false }); y += th; }
    scene.add(g);
  }
  function barrel(x, z) { const g = new THREE.Group(); g.position.set(x, 0, z); mk(new THREE.CylinderGeometry(.45, .4, 1.1, 12), M.wood, g, 0, .55, 0); [.2, .9].forEach(y => mk(new THREE.CylinderGeometry(.47, .47, .08, 12), M.metal, g, 0, y, 0, { ol: false })); scene.add(g); col(x, z, .55); }
  function crate(x, z, s = 1) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = R(0, 1.5); mk(new THREE.BoxGeometry(s, s, s), M.wood2, g, 0, s / 2, 0); mk(new THREE.BoxGeometry(s * 1.02, s * .14, s * 1.02), M.wood, g, 0, s * .5, 0, { ol: false }); scene.add(g); col(x, z, s * .75); }
  function lantern(x, z) {
    const g = new THREE.Group(); g.position.set(x, 0, z); mk(new THREE.CylinderGeometry(.08, .1, 3, 6), M.wood2, g, 0, 1.5, 0); mk(new THREE.BoxGeometry(.8, .08, .08), M.wood2, g, .35, 2.9, 0);
    const l = new THREE.Mesh(new THREE.OctahedronGeometry(.18), new THREE.MeshBasicMaterial({ color: HDR(3, 1.8, .7) })); l.position.set(.7, 2.6, 0); g.add(l); outline(l, .03);
    const s = glowSprite([1.6, .9, .35], 2.4); s.position.copy(l.position); g.add(s); scene.add(g); col(x, z, .3);
    anim.push(t => { s.material.opacity = .8 + Math.sin(t * 9 + x) * .12; });
  }
  function wagon(x, z, ry) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry;
    mk(new THREE.BoxGeometry(3.2, .5, 1.7), M.wood, g, 0, 1.1, 0); mk(new THREE.BoxGeometry(3.2, .6, .12), M.wood2, g, 0, 1.6, .8); mk(new THREE.BoxGeometry(3.2, .6, .12), M.wood2, g, 0, 1.6, -.8);
    [[-1.1, .9], [1.1, .9], [-1.1, -.9], [1.1, -.9]].forEach(([a, b]) => { mk(new THREE.TorusGeometry(.6, .09, 6, 14), M.wood2, g, a, .62, b); mk(new THREE.CylinderGeometry(.12, .12, .2, 8), M.metal, g, a, .62, b, { rx: Math.PI / 2, ol: false }); });
    const cover = mk(new THREE.CylinderGeometry(1, 1, 2.6, 12, 1, true, 0, Math.PI), toon('#f3e2c4', { side: THREE.DoubleSide }), g, -.2, 1.9, 0, { rz: Math.PI / 2, ry: Math.PI / 2, ol: false }); cover.rotation.set(0, 0, Math.PI / 2); cover.scale.set(.95, 1, .95);
    scene.add(g); col(x, z, 1.9);
  }
  function deadTree(x, z) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = R(0, 6);
    mk(new THREE.CylinderGeometry(.18, .35, 3.4, 7), M.dead, g, 0, 1.7, 0, { rz: .08 });
    [[.9, 2.6, .9], [-.8, 2.2, -.7], [.4, 3.2, -.5]].forEach(([a, b, r]) => mk(new THREE.CylinderGeometry(.06, .14, 1.6, 6), M.dead, g, a * .5, b, 0, { rz: -r }));
    scene.add(g); col(x, z, .5);
  }
  function bones(x, z) { const g = new THREE.Group(); g.position.set(x, 0, z); mk(new THREE.SphereGeometry(.28, 8, 6), M.bone, g, 0, .2, 0, { s: [1, .8, 1.1] }); for (let i = 0; i < 4; i++) mk(new THREE.CylinderGeometry(.05, .05, .9, 5), M.bone, g, R(-.6, .6), .06, R(-.6, .6), { rz: Math.PI / 2, ry: R(0, 3), ol: .02 }); scene.add(g); }
  function windmill(x, z) {
    const g = new THREE.Group(); g.position.set(x, 0, z);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => mk(new THREE.CylinderGeometry(.1, .14, 9, 5), M.wood2, g, a * .9, 4.5, b * .9, { rx: -b * .1, rz: a * .1 }));
    for (let y = 2; y < 9; y += 2.3) mk(new THREE.BoxGeometry(1.9, .12, 1.9), M.wood, g, 0, y, 0, { ol: .02 });
    const hub = new THREE.Group(); hub.position.set(0, 9.4, 1); g.add(hub); mk(new THREE.CylinderGeometry(.3, .3, .5, 10), M.metal, hub, 0, 0, 0, { rx: Math.PI / 2 });
    for (let i = 0; i < 12; i++) { const b = new THREE.Group(); b.rotation.z = i / 12 * 6.283; hub.add(b); mk(new THREE.BoxGeometry(.35, 2.4, .05), i % 2 ? M.sign : M.cloth, b, 0, 1.5, 0, { ol: .02, shadow: false }); }
    mk(new THREE.BoxGeometry(.15, .9, 2.6), M.cloth, g, 0, 9.4, -1.3, { ol: .02 });
    scene.add(g); anim.push((t, dt) => { hub.rotation.z += dt * 1.4; });
  }
  function tower(x, z) {
    const g = new THREE.Group(); g.position.set(x, 0, z);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => mk(new THREE.CylinderGeometry(.15, .2, 6, 6), M.wood2, g, a * 1.3, 3, b * 1.3));
    mk(new THREE.CylinderGeometry(2.1, 2.1, 2.8, 14), M.wood, g, 0, 7.4, 0); mk(new THREE.ConeGeometry(2.4, 1.4, 14), M.cloth, g, 0, 9.5, 0);
    [6.4, 8.4].forEach(y => mk(new THREE.CylinderGeometry(2.16, 2.16, .12, 14), M.metal, g, 0, y, 0, { ol: false }));
    scene.add(g);
  }
  function saloon(x, z, ry) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry;
    mk(new THREE.BoxGeometry(8, 5, 5), toon('#c98a58'), g, 0, 2.5, 0); mk(new THREE.BoxGeometry(8.4, 2.2, .4), toon('#b5744a'), g, 0, 6, 2.4);
    mk(new THREE.BoxGeometry(5, 1, .2), M.sign, g, 0, 6, 2.65, { ol: .03 }); mk(new THREE.BoxGeometry(8.6, .2, 2), M.wood2, g, 0, 3.4, 3.4);
    [-3.8, -1.3, 1.3, 3.8].forEach(a => mk(new THREE.CylinderGeometry(.1, .1, 3.4, 6), M.wood2, g, a, 1.7, 4.3));
    [-2.5, 2.5].forEach(a => mk(new THREE.BoxGeometry(1.2, 1.2, .1), new THREE.MeshBasicMaterial({ color: HDR(2.4, 1.3, .5) }), g, a, 2.6, 2.52, { ol: .03 }));
    mk(new THREE.BoxGeometry(1.4, 2.2, .1), M.wood2, g, 0, 1.1, 2.52, { ol: .03 });
    scene.add(g);
  }
  /* rune pillars around arena */
  const crystals = [];
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * 6.283 + .2, x = Math.cos(a) * (AR + 1.5), z = Math.sin(a) * (AR + 1.5), g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = -a;
    mk(new THREE.CylinderGeometry(1.1, 1.3, .7, 6), M.stoneD, g, 0, .35, 0); mk(new THREE.BoxGeometry(1.1, 3.6, 1.1), M.stone, g, 0, 2.4, 0, { ry: .785 });
    mk(new THREE.CylinderGeometry(.9, .7, .5, 6), M.stoneD, g, 0, 4.4, 0);
    const em = new THREE.MeshBasicMaterial({ color: HDR(1.6, .7, 3) });
    for (let k = 0; k < 3; k++) { const r = new THREE.Mesh(new THREE.BoxGeometry(.32, .12, .05), em); r.position.set(0, 1.4 + k * .8, .79); r.rotation.y = 0; g.add(r); const r2 = r.clone(); r2.position.z = -.79; g.add(r2); }
    const cr = new THREE.Mesh(new THREE.OctahedronGeometry(.55), new THREE.MeshBasicMaterial({ color: HDR(1.8, .8, 3.4) })); cr.position.y = 5.6; outline(cr, .05); g.add(cr);
    const gl = glowSprite([1, .45, 1.8], 4); gl.position.y = 5.6; g.add(gl);
    scene.add(g); crystals.push(cr);
  }
  anim.push(t => crystals.forEach((c, i) => { c.rotation.y = t * 1.2 + i; c.position.y = 5.6 + Math.sin(t * 1.6 + i) * .25; }));

  /* placement */
  for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283 + R(-.1, .1), d = R(95, 190); mesa(Math.cos(a) * d, Math.sin(a) * d, R(10, 22), R(14, 34)); }
  const spots = [];
  const free = (x, z, r) => spots.every(s => Math.hypot(s[0] - x, s[1] - z) > s[2] + r) && Math.hypot(x, z) > 11;
  function place(n, rmin, rmax, rad, fn) { let k = 0, tries = 0; while (k < n && tries++ < 600) { const a = R(0, 6.28), d = R(rmin, rmax), x = Math.cos(a) * d, z = Math.sin(a) * d; if (free(x, z, rad)) { spots.push([x, z, rad]); fn(x, z); k++; } } }
  place(1, 22, 28, 3, (x, z) => { wagon(x, z, R(0, 6)); barrel(x + 2.4, z + .8); crate(x + 2, z - 1.4); crate(x + 2.6, z - .4, .7); });
  place(Math.round(9 * K), 14, AR - 3, 1.2, (x, z) => cactus(x, z, R(2.6, 4.6)));
  place(Math.round(9 * K), 13, AR - 2, 2, (x, z) => rock(x, z, R(.7, 1.5)));
  place(Math.round(4 * K), 15, AR - 4, 1, (x, z) => barrel(x, z));
  place(Math.round(5 * K), 14, AR - 4, 1, (x, z) => lantern(x, z));
  place(Math.round(2 * K), 16, AR - 4, 1.2, (x, z) => deadTree(x, z));
  place(Math.round(6 * K), 12, AR - 2, .8, (x, z) => bones(x, z));
  place(30, AR + 4, AR + 60, 1.5, (x, z) => cactus(x, z, R(3, 6)));
  place(22, AR + 4, AR + 60, 2.5, (x, z) => rock(x, z, R(1, 2.6)));
  if (AR === ARENA) { windmill(-AR - 12, AR * .4); tower(AR * .7, -AR - 14); saloon(AR * .2, AR + 16, Math.PI); saloon(-AR - 4, -AR * .7, Math.PI * .3); } else { saloon(15, -9, -Math.PI / 2); saloon(-15, 9, Math.PI / 2); windmill(-20, -16); tower(18, 18); }
  for (let i = 0; i < 4; i++) deadTree(R(-80, 80), R(-80, 80) + (i % 2 ? 60 : -60));

  /* grass tufts (instanced, wind sway) */
  {
    const blade = new THREE.ConeGeometry(.08, .7, 3); blade.translate(0, .35, 0);
    const parts = []; for (let i = 0; i < 5; i++) { const b = blade.clone(); b.rotateZ(R(-.5, .5)); b.rotateY(i * 1.3); b.translate(R(-.15, .15), 0, R(-.15, .15)); parts.push(b); }
    const geo = mergeGeos(parts);
    const mat = toon('#c9c25a', { rim: .2 });
    const time = { value: 0 };
    const prevOBC = mat.onBeforeCompile;
    mat.onBeforeCompile = sh => { prevOBC(sh); sh.uniforms.uT = time; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 wp=instanceMatrix*vec4(0.,0.,0.,1.);transformed.x+=sin(uT*2.+wp.x*.3+wp.z*.2)*.12*position.y;transformed.z+=cos(uT*1.7+wp.z*.3)*.08*position.y;'); };
    mat.customProgramCacheKey = () => 'grass';
    const n = Math.round(900 * Math.min(3, K)), im = new THREE.InstancedMesh(geo, mat, n), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new V3(), p = new V3(), cc = new THREE.Color();
    let k = 0;
    for (let i = 0; i < n * 3 && k < n; i++) {
      const a = R(0, 6.28), d = R(9, AR + 4), x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (vn(x * .08, z * .08) < .45) continue;
      p.set(x, 0, z); q.setFromAxisAngle(new V3(0, 1, 0), R(0, 6)); sc.setScalar(R(.7, 1.5)); m4.compose(p, q, sc); im.setMatrixAt(k, m4);
      im.setColorAt(k, cc.setHSL(R(.12, .2), .55, R(.45, .6))); k++;
    }
    im.count = k; im.receiveShadow = true; scene.add(im);
    anim.push(t => time.value = t);
  }

  /* tumbleweeds */
  const tumbles = [];
  for (let i = 0; i < 3; i++) {
    const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.IcosahedronGeometry(.6, 1), new THREE.MeshToonMaterial({ color: '#b98a4e', gradientMap: GRAD, wireframe: true }));
    g.add(m); const m2 = new THREE.Mesh(new THREE.IcosahedronGeometry(.45, 0), new THREE.MeshToonMaterial({ color: '#8a6034', gradientMap: GRAD, wireframe: true })); m2.rotation.set(1, 2, 3); g.add(m2);
    g.position.set(R(-60, 60), .6, R(-60, 60)); scene.add(g); tumbles.push({ g, v: R(3, 5), ph: R(0, 6) });
  }
  anim.push((t, dt) => tumbles.forEach(o => { o.g.position.x += o.v * dt; o.g.position.z += o.v * .35 * dt; o.g.position.y = .6 + Math.abs(Math.sin(t * 3 + o.ph)) * .5; o.g.rotation.z -= o.v * dt / .6; if (o.g.position.x > 90) { o.g.position.x = -90; o.g.position.z = R(-60, 60); } }));

  return { colliders, sky, skyMat: sky.children[0].material, update: (t, dt) => anim.forEach(f => f(t, dt)) };
}

function mergeGeos(gs) {
  const pos = [], nor = []; for (const g of gs) { const n = g.index ? g.toNonIndexed() : g; n.computeVertexNormals(); pos.push(...n.attributes.position.array); nor.push(...n.attributes.normal.array); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g;
}

export function buildFrontier(scene) { AR = 84; seed = 9133; try { return buildDesert(scene); } finally { AR = ARENA; } }
export function buildWorld(scene) {
  const d = new THREE.Group(), c = new THREE.Group(), m = new THREE.Group(); scene.add(d, c, m);
  const W0 = buildDesert(d), W1 = buildCemetery(c), W2 = buildMine(m); c.visible = false; m.visible = false;
  const worlds = [{ root: d, hazards: [], ...W0, name: 'Cânion Poeirento' }, { root: c, hazards: [], ...W1, name: 'Cemitério de Santa Íria' }, { root: m, ...W2, name: 'Mina Abandonada' }];
  return { worlds, update: (t, dt) => worlds.forEach(w => { if (w.root.visible) w.update(t, dt); }), setSkyPos: p => worlds.forEach(w => w.sky.position.copy(p)) };
}

function buildCemetery(scene) {
  const colliders = [], anim = [];
  const inside = (x, z, pad = 2) => Math.hypot(x, z) < ARENA + pad;
  const col = (x, z, r) => { if (inside(x, z)) colliders.push({ x, z, r }); };
  seed = 77;
  /* night sky */
  const sky = new THREE.Group(); scene.add(sky);
  sky.add(new THREE.Mesh(new THREE.SphereGeometry(500, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { md: { value: MOON_DIR } },
    vertexShader: `varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform vec3 md;varying vec3 vP;void main(){float h=vP.y;
vec3 top=vec3(.012,.02,.07);vec3 mid=vec3(.05,.05,.16);vec3 hor=vec3(.2,.13,.32);vec3 low=vec3(.12,.1,.22);
vec3 c=mix(hor,mid,smoothstep(.0,.25,h));c=mix(c,top,smoothstep(.2,.75,h));if(h<0.)c=low;
float s=max(dot(vP,md),0.);c+=vec3(.35,.45,.8)*pow(s,12.)*.6;c+=vec3(.5,.6,1.)*pow(s,90.)*.8;
float disc=smoothstep(.9965,.9975,s);vec3 mc=vec3(2.6,2.7,2.9);float crater=sin(vP.x*900.)*sin(vP.y*700.)*.5+.5;mc*=1.-.12*smoothstep(.4,.9,crater)*disc;c=mix(c,mc,disc);
gl_FragColor=vec4(c,1.);}`
  })));
  { const n = 900, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = R(0, 6.283), u = R(.12, 1), q = Math.sqrt(1 - u * u); p.set([Math.cos(a) * q * 480, u * 480, Math.sin(a) * q * 480], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); sky.add(new THREE.Points(g, new THREE.PointsMaterial({ color: HDR(1.6, 1.6, 2), size: 1.6, sizeAttenuation: false, fog: false }))); }
  const cloudM = toon('#3a3466', { rim: 1.2, fog: false });
  for (let i = 0; i < 14; i++) { const g = new THREE.Group(), a = R(0, 6.28), d = R(220, 330); g.position.set(Math.cos(a) * d, R(50, 110), Math.sin(a) * d); g.lookAt(0, g.position.y, 0);
    const n = 4 + Math.floor(rnd() * 4); for (let k = 0; k < n; k++) mk(new THREE.SphereGeometry(1, 12, 8), cloudM, g, R(-20, 20), R(-3, 4), R(-4, 4), { s: [R(9, 17), R(4, 7), R(6, 10)], ol: false, shadow: false }); sky.add(g); }
  /* ground */
  { const g = new THREE.PlaneGeometry(420, 420, 160, 160); g.rotateX(-Math.PI / 2); const pos = g.attributes.position, cols = [];
    const gr = new THREE.Color('#3f6b4e'), gr2 = new THREE.Color('#2f5844'), dirt = new THREE.Color('#5a4646'), moss = new THREE.Color('#5d8a55'), t = new THREE.Color();
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i), dd = Math.hypot(x, z), n = vn(x * .05 + 40, z * .05); let y = (vn(x * .4, z * .4) - .5) * .12;
      if (dd > ARENA + 6) y += (n * n * 8 + vn(x * .02, z * .02) * 5) * Math.min(1, (dd - ARENA - 6) / 30); pos.setY(i, y);
      t.copy(gr).lerp(gr2, vn(x * .12 + 3, z * .12)); if (n > .62) t.lerp(dirt, .55); if (vn(x * .3 + 9, z * .3) > .74) t.lerp(moss, .5); if (Math.abs(Math.sin(Math.atan2(z, x) * 2)) < .06 && dd < ARENA) t.lerp(dirt, .6); cols.push(t.r, t.g, t.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, toon(0xffffff, { vertexColors: true, rim: 0 })); m.receiveShadow = true; scene.add(m); }
  /* arcane circle, ghost green */
  { const tex = canvasTex(512, 512, (x) => { x.translate(256, 256); x.strokeStyle = '#fff'; x.fillStyle = '#fff'; [[240, 6], [222, 3], [150, 4], [60, 4]].forEach(([r, lw]) => { x.lineWidth = lw; x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); });
      x.lineWidth = 3; x.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; x.lineTo(Math.cos(a) * 150, Math.sin(a) * 150); } x.closePath(); x.stroke(); x.beginPath(); for (let i = 0; i < 3; i++) { const a = i * 2 * Math.PI / 3 - Math.PI / 2; x.lineTo(Math.cos(a) * 150, Math.sin(a) * 150); } x.closePath(); x.stroke();
      x.font = 'bold 22px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; const gl = 'ᛟᛞᛜᛚᛗᛖᛒᛏᛊᛉᛈᛇ'; for (let i = 0; i < 36; i++) { x.save(); x.rotate(i / 36 * 6.283); x.fillText(gl[i % gl.length], 0, -231); x.restore(); } });
    const m = new THREE.Mesh(new THREE.CircleGeometry(9, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex, color: HDR(.5, 2, 1.1), transparent: true, opacity: .4, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.position.y = .06; m.renderOrder = 1; scene.add(m); anim.push(t => { m.rotation.y = -t * .05; m.material.opacity = .32 + Math.sin(t * 1.3) * .08; }); }
  const M = { stone: toon('#9aa0bc'), stone2: toon('#7d84a3'), stoneD: toon('#5c6182'), moss: toon('#6f9a5c'), dirt: toon('#4e3a3a'), iron: toon('#2c2a3c'), wood: toon('#5a3a32'),
    pump: toon('#ff8a2a', { rim: .6 }), stem: toon('#4f7a3a'), tree: toon('#3e2c40'), roof: toon('#4a3a5e'), glowO: new THREE.MeshBasicMaterial({ color: HDR(3, 1.4, .3) }), glowG: new THREE.MeshBasicMaterial({ color: HDR(.6, 2.6, 1.3) }) };
  function tomb(x, z) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = R(-.4, .4) + (rnd() < .5 ? 0 : Math.PI); g.rotation.z = R(-.12, .12); const k = rnd(), m = rnd() < .5 ? M.stone : M.stone2;
    if (k < .45) { mk(new THREE.BoxGeometry(1, 1.1, .28), m, g, 0, .55, 0); mk(new THREE.CylinderGeometry(.5, .5, .28, 14, 1, false, 0, Math.PI), m, g, 0, 1.1, 0, { rx: Math.PI / 2, rz: Math.PI / 2 }); }
    else if (k < .75) { mk(new THREE.BoxGeometry(.24, 1.7, .24), m, g, 0, .85, 0); mk(new THREE.BoxGeometry(.9, .24, .24), m, g, 0, 1.25, 0); }
    else { mk(new THREE.BoxGeometry(.5, 1.8, .5), m, g, 0, .9, 0); mk(new THREE.ConeGeometry(.42, .5, 4), m, g, 0, 2.05, 0, { ry: Math.PI / 4 }); }
    mk(new THREE.BoxGeometry(1.1, .16, .5), M.stoneD, g, 0, .08, 0, { ol: .03 });
    if (rnd() < .35) mk(new THREE.SphereGeometry(.22, 7, 5), M.moss, g, R(-.3, .3), R(.3, .9), .16, { s: [1.2, .7, .5], ol: false });
    if (rnd() < .3) { const cd = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .25, 6), toon('#f3e6c8')); cd.position.set(.35, .29, .35); g.add(cd); const f = glowSprite([2, 1.2, .4], .6); f.position.set(.35, .5, .35); g.add(f); anim.push(t => f.material.opacity = .7 + Math.sin(t * 11 + x) * .25); }
    scene.add(g); col(x, z, .6);
  }
  function grave(x, z) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = R(0, 6); mk(new THREE.BoxGeometry(1.2, .35, 2.2), M.dirt, g, 0, .1, 0, { s: [1, 1, 1] }); mk(new THREE.BoxGeometry(.9, .05, 1.8), new THREE.MeshBasicMaterial({ color: '#120a14' }), g, 0, .29, 0, { ol: false }); scene.add(g); }
  function pumpkin(x, z, s = 1) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = R(0, 6.28);
    mk(new THREE.SphereGeometry(.45 * s, 12, 8), M.pump, g, 0, .38 * s, 0, { s: [1.2, .85, 1.2] }); mk(new THREE.CylinderGeometry(.05 * s, .07 * s, .25 * s, 5), M.stem, g, 0, .78 * s, 0, { rz: .3, ol: .02 });
    [-.15, .15].forEach(a => { const e = new THREE.Mesh(new THREE.ConeGeometry(.07 * s, .12 * s, 3), M.glowO); e.position.set(a * s, .45 * s, .5 * s); e.rotation.x = Math.PI / 2; g.add(e); });
    const mo = new THREE.Mesh(new THREE.BoxGeometry(.32 * s, .07 * s, .05), M.glowO); mo.position.set(0, .28 * s, .52 * s); g.add(mo);
    const gl = glowSprite([2, .9, .2], 1.6 * s); gl.position.y = .4 * s; gl.material.opacity = .45; g.add(gl); scene.add(g); col(x, z, .55 * s);
  }
  function lantern(x, z) { const g = new THREE.Group(); g.position.set(x, 0, z); mk(new THREE.CylinderGeometry(.07, .09, 2.6, 6), M.iron, g, 0, 1.3, 0); mk(new THREE.BoxGeometry(.7, .07, .07), M.iron, g, .3, 2.55, 0);
    const l = new THREE.Mesh(new THREE.OctahedronGeometry(.16), M.glowG); l.position.set(.6, 2.3, 0); g.add(l); outline(l, .03); const s2 = glowSprite([.5, 2, 1], 2.6); s2.position.copy(l.position); g.add(s2); scene.add(g); col(x, z, .3);
    anim.push(t => { s2.material.opacity = .75 + Math.sin(t * 7 + x) * .2; }); }
  function deadTree(x, z, h = 4) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = R(0, 6);
    mk(new THREE.CylinderGeometry(.2, .45, h, 7), M.tree, g, 0, h / 2, 0, { rz: .1 });
    for (let i = 0; i < 5; i++) { const b = new THREE.Group(); b.position.y = h * R(.5, .95); b.rotation.set(R(-.3, .3), i * 1.3, R(.6, 1.1)); g.add(b); mk(new THREE.CylinderGeometry(.04, .12, R(1.2, 2), 5), M.tree, b, 0, .8, 0, { ol: .03 }); }
    scene.add(g); col(x, z, .55); }
  function mausoleum(x, z, ry) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry;
    mk(new THREE.BoxGeometry(6, 4.5, 6), M.stone2, g, 0, 2.25, 0); mk(new THREE.BoxGeometry(6.8, .5, 6.8), M.stoneD, g, 0, 4.7, 0); mk(new THREE.ConeGeometry(4.8, 2.4, 4), M.roof, g, 0, 6.1, 0, { ry: Math.PI / 4 });
    [-2.2, 2.2].forEach(a => mk(new THREE.CylinderGeometry(.32, .38, 4.3, 10), M.stone, g, a, 2.15, 3.4)); mk(new THREE.BoxGeometry(5.4, .5, 1.4), M.stoneD, g, 0, 4.45, 3.4);
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.8, .1), M.glowG); door.position.set(0, 1.4, 3.02); g.add(door); outline(door, .04); mk(new THREE.BoxGeometry(.9, 2.9, .14), M.iron, g, -.46, 1.45, 3.06, { ol: .02 }); mk(new THREE.BoxGeometry(.9, 2.9, .14), M.iron, g, .48, 1.45, 3.06, { ol: .02 });
    const s2 = glowSprite([.4, 1.6, .8], 6); s2.position.set(0, 1.6, 3.4); g.add(s2); scene.add(g); }
  function obelisk(x, z, a) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = -a;
    mk(new THREE.CylinderGeometry(1.1, 1.3, .7, 4), M.stoneD, g, 0, .35, 0, { ry: Math.PI / 4 }); mk(new THREE.CylinderGeometry(.35, .7, 4.4, 4), M.stone, g, 0, 2.9, 0, { ry: Math.PI / 4 });
    const cr = new THREE.Mesh(new THREE.OctahedronGeometry(.5), new THREE.MeshBasicMaterial({ color: HDR(.6, 3, 1.4) })); cr.position.y = 5.8; outline(cr, .05); g.add(cr);
    const gl = glowSprite([.3, 1.6, .8], 4); gl.position.y = 5.8; g.add(gl); scene.add(g); return cr; }
  const crystals = []; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + .2; crystals.push(obelisk(Math.cos(a) * (ARENA + 1.5), Math.sin(a) * (ARENA + 1.5), a)); }
  anim.push(t => crystals.forEach((c, i) => { c.rotation.y = t * 1.1 + i; c.position.y = 5.8 + Math.sin(t * 1.4 + i) * .25; }));
  /* iron fence ring (instanced posts) */
  { const n = 150, R0 = ARENA + 3.2, post = new THREE.InstancedMesh(new THREE.CylinderGeometry(.05, .05, 2.2, 5), M.iron, n), tip = new THREE.InstancedMesh(new THREE.ConeGeometry(.1, .3, 4), M.iron, n), m4 = new THREE.Matrix4();
    for (let i = 0; i < n; i++) { const a = i / n * 6.283, x = Math.cos(a) * R0, z = Math.sin(a) * R0; m4.makeTranslation(x, 1.1, z); post.setMatrixAt(i, m4); m4.makeTranslation(x, 2.35, z); tip.setMatrixAt(i, m4); }
    scene.add(post, tip); [.5, 1.7].forEach(y => { const r = new THREE.Mesh(new THREE.TorusGeometry(R0, .045, 4, 160).rotateX(Math.PI / 2), M.iron); r.position.y = y; scene.add(r); }); }
  /* placement */
  const spots = [];
  const free = (x, z, r) => spots.every(s => Math.hypot(s[0] - x, s[1] - z) > s[2] + r) && Math.hypot(x, z) > 10;
  function place(n, rmin, rmax, rad, fn) { let k = 0, tries = 0; while (k < n && tries++ < 800) { const a = R(0, 6.28), d = R(rmin, rmax), x = Math.cos(a) * d, z = Math.sin(a) * d; if (free(x, z, rad)) { spots.push([x, z, rad]); fn(x, z); k++; } } }
  place(22, 12, ARENA - 3, 1.1, (x, z) => tomb(x, z));
  place(4, 13, ARENA - 4, 1.6, (x, z) => grave(x, z));
  place(7, 12, ARENA - 3, .9, (x, z) => pumpkin(x, z, R(.8, 1.3)));
  place(5, 14, ARENA - 4, .8, (x, z) => lantern(x, z));
  place(3, 15, ARENA - 4, 1.2, (x, z) => deadTree(x, z, R(3.5, 5)));
  place(60, ARENA + 5, ARENA + 55, 1.1, (x, z) => tomb(x, z));
  place(14, ARENA + 5, ARENA + 55, 1.4, (x, z) => deadTree(x, z, R(4, 7)));
  place(10, ARENA + 5, ARENA + 40, 1, (x, z) => pumpkin(x, z, R(1, 1.8)));
  mausoleum(0, -ARENA - 14, 0); mausoleum(-ARENA - 12, ARENA * .3, Math.PI / 2); mausoleum(ARENA + 12, ARENA * .5, -Math.PI / 2);
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + R(0, .3), d = R(90, 170); deadTree(Math.cos(a) * d, Math.sin(a) * d, R(8, 14)); }
  /* ghost grass */
  { const blade = new THREE.ConeGeometry(.07, .6, 3); blade.translate(0, .3, 0); const im = new THREE.InstancedMesh(blade, toon('#5f9a6a', { rim: .2 }), 700), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new V3(), p = new V3(); let k = 0;
    for (let i = 0; i < 2000 && k < 700; i++) { const a = R(0, 6.28), dd = R(9, 80), x = Math.cos(a) * dd, z = Math.sin(a) * dd; if (vn(x * .09, z * .09) < .5) continue; p.set(x, 0, z); q.setFromEuler(new THREE.Euler(R(-.3, .3), R(0, 6), R(-.3, .3))); sc.setScalar(R(.7, 1.5)); m4.compose(p, q, sc); im.setMatrixAt(k++, m4); }
    im.count = k; scene.add(im); }
  /* bats */
  const bats = []; const batM = new THREE.MeshBasicMaterial({ color: '#140a1c', side: THREE.DoubleSide });
  for (let i = 0; i < 7; i++) { const g = new THREE.Group(); const body = new THREE.Mesh(new THREE.SphereGeometry(.18, 6, 4), batM); g.add(body);
    const wg = new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(.9, .3), new THREE.Vector2(.7, -.1), new THREE.Vector2(.5, .05), new THREE.Vector2(.3, -.15)]));
    const wl = new THREE.Mesh(wg, batM), wr = new THREE.Mesh(wg, batM); wr.scale.x = -1; wl.rotation.x = wr.rotation.x = -Math.PI / 2; g.add(wl, wr); scene.add(g); bats.push({ g, wl, wr, r: R(20, 45), h: R(9, 18), sp: R(.2, .4) * (rnd() < .5 ? 1 : -1), ph: R(0, 6) }); }
  anim.push((t) => bats.forEach(b => { const a = t * b.sp + b.ph; b.g.position.set(Math.cos(a) * b.r, b.h + Math.sin(t * 2 + b.ph) * 1.5, Math.sin(a) * b.r); b.g.rotation.y = -a + (b.sp > 0 ? 0 : Math.PI); const f = Math.sin(t * 18 + b.ph) * .7; b.wl.rotation.z = f; b.wr.rotation.z = -f; }));
  /* drifting ground fog */
  anim.push((t, dt) => { if (Math.random() < dt * 6) { const a = Math.random() * 6.283, dd = 6 + Math.random() * 34; smoke.emit(Math.cos(a) * dd, .3, Math.sin(a) * dd, rand(.3, .7), .02, rand(-.2, .2), [.55, .6, .9], rand(1.8, 3.2), rand(5, 8), { tile: 2, a: .1, grow: 1.4, dr: 0 }); }
    if (Math.random() < dt * 5) { const a = Math.random() * 6.283, dd = Math.random() * 30; add.emit(Math.cos(a) * dd, rand(.3, 2.5), Math.sin(a) * dd, rand(-.3, .3), rand(.1, .4), rand(-.3, .3), [.5, 2.4, 1], .14, rand(2, 4), { tile: 1, a: .8, dr: 0 }); } });
  return { colliders, sky, update: (t, dt) => anim.forEach(f => f(t, dt)) };
}

export const MINE_DIR = new V3(.7, .3, .55).normalize();
function buildMine(scene) {
  const colliders = [], anim = [], hazards = [];
  const col = (x, z, r) => { if (Math.hypot(x, z) < ARENA + 2) colliders.push({ x, z, r }); };
  seed = 133;
  /* ember sky */
  const sky = new THREE.Group(); scene.add(sky);
  sky.add(new THREE.Mesh(new THREE.SphereGeometry(500, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { sd: { value: MINE_DIR } },
    vertexShader: `varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform vec3 sd;varying vec3 vP;void main(){float h=vP.y;
vec3 top=vec3(.06,.02,.08);vec3 mid=vec3(.35,.08,.1);vec3 hor=vec3(1.1,.32,.12);
vec3 c=mix(hor,mid,smoothstep(.0,.22,h));c=mix(c,top,smoothstep(.2,.7,h));if(h<0.)c=hor*.7;
float s=max(dot(vP,sd),0.);c+=vec3(1.4,.5,.15)*pow(s,6.)*.5;c+=vec3(3.,1.2,.4)*smoothstep(.996,.998,s);
gl_FragColor=vec4(c,1.);}`
  })));
  const smokeM = toon('#4a2a32', { rim: 1, fog: false });
  for (let i = 0; i < 12; i++) { const g = new THREE.Group(), a = R(0, 6.28), d = R(220, 330); g.position.set(Math.cos(a) * d, R(45, 100), Math.sin(a) * d); g.lookAt(0, g.position.y, 0);
    for (let k = 0; k < 5; k++) mk(new THREE.SphereGeometry(1, 10, 7), smokeM, g, R(-20, 20), R(-3, 4), R(-4, 4), { s: [R(8, 16), R(4, 7), R(6, 10)], ol: false, shadow: false }); sky.add(g); }
  /* pit floor */
  { const g = new THREE.PlaneGeometry(420, 420, 160, 160); g.rotateX(-Math.PI / 2); const pos = g.attributes.position, cols = [];
    const r1 = new THREE.Color('#6b5552'), r2 = new THREE.Color('#57454a'), dust = new THREE.Color('#8a6a56'), ore = new THREE.Color('#9a6a3a'), t = new THREE.Color();
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i), n = vn(x * .07 + 90, z * .07); pos.setY(i, (vn(x * .5, z * .5) - .5) * .14);
      t.copy(r1).lerp(r2, vn(x * .15, z * .15 + 5)); if (n > .66) t.lerp(dust, .5); if (vn(x * .4 + 3, z * .4) > .8) t.lerp(ore, .5); cols.push(t.r, t.g, t.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, toon(0xffffff, { vertexColors: true, rim: 0 })); m.receiveShadow = true; scene.add(m); }
  /* terraced pit walls */
  const wallC = ['#7a4f45', '#8d5a48', '#6c4540', '#9a6650', '#7f5046'];
  for (let k = 0; k < 5; k++) { const r = ARENA + 7 + k * 9, h = 6 + k * .5, y = k * 6;
    const w = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 40, 1, true), toon(wallC[k], { side: THREE.BackSide, rim: .3 })); w.position.y = y + h / 2; w.receiveShadow = true; scene.add(w);
    const top = new THREE.Mesh(new THREE.RingGeometry(r, r + 9, 40).rotateX(-Math.PI / 2), toon(wallC[(k + 2) % 5], { rim: 0 })); top.position.y = y + h; top.receiveShadow = true; scene.add(top);
    for (let i = 0; i < 16; i++) { const a = R(0, 6.28); mk(new THREE.DodecahedronGeometry(1, 0), toon(wallC[(k + 1) % 5]), scene, Math.cos(a) * (r - .6), y + R(.5, h - 1), Math.sin(a) * (r - .6), { s: [R(1, 2.4), R(.8, 1.8), R(1, 2)], ol: .06, shadow: false }); } }
  /* ore crystals in walls */
  const crys = [];
  for (let i = 0; i < 26; i++) { const a = R(0, 6.28), k = Math.floor(R(0, 3)), r = ARENA + 6.6 + k * 9, y = k * 6 + R(1, 4), blue = rnd() < .55;
    const g = new THREE.Group(); g.position.set(Math.cos(a) * r, y, Math.sin(a) * r); g.lookAt(0, y, 0);
    const m = new THREE.MeshBasicMaterial({ color: blue ? HDR(.6, 1.6, 3) : HDR(3, 1.2, .3) });
    for (let j = 0; j < 4; j++) { const c = new THREE.Mesh(new THREE.ConeGeometry(R(.18, .35), R(.8, 1.6), 5), m); c.position.set(R(-.4, .4), R(-.3, .3), .3); c.rotation.set(Math.PI / 2 + R(-.6, .6), 0, R(-.6, .6)); outline(c, .03); g.add(c); }
    const gl = glowSprite(blue ? [.4, 1, 2] : [2, .8, .2], 3); gl.position.z = .6; gl.material.opacity = .6; g.add(gl); scene.add(g); crys.push(gl); }
  anim.push(t => crys.forEach((c, i) => c.material.opacity = .45 + Math.sin(t * 2 + i) * .2));
  /* materials */
  const M = { wood: toon('#7a4a2e'), wood2: toon('#5e3824'), iron: toon('#4a4a58'), rail: toon('#8a8a98'), cart: toon('#5a5a68'), ore: toon('#c98a3a'), rock: toon('#7d5a50'), rock2: toon('#6a4a46'), lavaC: new THREE.MeshBasicMaterial({ color: HDR(3, .9, .15) }) };
  /* rails across arena + minecarts */
  function rails(z0, ang) {
    const g = new THREE.Group(); g.rotation.y = ang; g.position.set(0, 0, 0); scene.add(g);
    const L = ARENA * 2 + 30; [-.55, .55].forEach(x => mk(new THREE.BoxGeometry(.1, .1, L), M.rail, g, x, .1, z0, { ol: false }));
    const sl = new THREE.InstancedMesh(new THREE.BoxGeometry(1.6, .1, .3), M.wood2, Math.floor(L / 1.1)), m4 = new THREE.Matrix4();
    for (let i = 0; i < sl.count; i++) { m4.makeTranslation(0, .05, z0 - L / 2 + i * 1.1); sl.setMatrixAt(i, m4); } sl.position.x = 0; sl.receiveShadow = true; g.add(sl);
    sl.position.x = 0; sl.position.z = 0; sl.translateZ(0); sl.position.set(0, 0, 0); return g;
  }
  const rg = rails(0, .5);
  function cart(t) {
    const g = new THREE.Group(); mk(new THREE.BoxGeometry(1.5, .9, 2.2), M.cart, g, 0, .75, 0); mk(new THREE.BoxGeometry(1.6, .12, 2.3), M.iron, g, 0, 1.22, 0, { ol: false });
    for (let i = 0; i < 4; i++) mk(new THREE.DodecahedronGeometry(.32, 0), M.ore, g, R(-.4, .4), 1.3, R(-.6, .6), { ol: .02 });
    [[-.65, .6], [.65, .6], [-.65, -.6], [.65, -.6]].forEach(([x, z]) => mk(new THREE.CylinderGeometry(.25, .25, .12, 10), M.iron, g, x, .28, z, { rz: Math.PI / 2, ol: .02 }));
    rg.add(g); return g;
  }
  const carts = [cart(), cart()]; carts[0].userData.z = -14; carts[1].userData.z = 26;
  anim.push((t, dt) => carts.forEach((c, i) => { c.userData.z += dt * 2.2 * (i ? -1 : 1); const L = ARENA + 12; if (c.userData.z > L) c.userData.z = -L; if (c.userData.z < -L) c.userData.z = L; c.position.set(0, 0, c.userData.z); }));
  /* timber supports, lanterns, ore piles */
  function support(x, z, ry) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; [-1.3, 1.3].forEach(a => mk(new THREE.BoxGeometry(.35, 4, .35), M.wood, g, a, 2, 0)); mk(new THREE.BoxGeometry(3.3, .4, .45), M.wood, g, 0, 4, 0);
    const l = new THREE.Mesh(new THREE.OctahedronGeometry(.18), new THREE.MeshBasicMaterial({ color: HDR(3, 1.7, .6) })); l.position.set(0, 3.5, .3); g.add(l); outline(l, .03); const s = glowSprite([1.8, 1, .4], 2.6); s.position.copy(l.position); g.add(s);
    scene.add(g); const c = Math.cos(ry), sn = Math.sin(ry); col(x + c * 1.3, z - sn * 1.3, .4); col(x - c * 1.3, z + sn * 1.3, .4); anim.push(t => s.material.opacity = .8 + Math.sin(t * 8 + x) * .15); }
  function pile(x, z, s) { const g = new THREE.Group(); g.position.set(x, 0, z); for (let i = 0; i < 6; i++) mk(new THREE.DodecahedronGeometry(1, 0), i % 3 ? M.rock : M.ore, g, R(-.6, .6) * s, R(.2, .6) * s, R(-.6, .6) * s, { s: s * R(.4, .7), ol: .04 }); scene.add(g); col(x, z, s * 1.1); }
  function entrance(a) { const r = ARENA + 6.8, g = new THREE.Group(); g.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); g.lookAt(0, 0, 0);
    mk(new THREE.PlaneGeometry(4, 4.4), new THREE.MeshBasicMaterial({ color: '#0d0608' }), g, 0, 2.2, -.05, { ol: false, shadow: false });
    [-2, 2].forEach(x => mk(new THREE.BoxGeometry(.45, 4.8, .45), M.wood, g, x, 2.4, .1)); mk(new THREE.BoxGeometry(4.8, .5, .5), M.wood, g, 0, 4.8, .1); scene.add(g); }
  [0.5, 2.6, 4.4].forEach(entrance);
  /* lava pools (hazard) */
  function lava(x, z, r) {
    const g = new THREE.Group(); g.position.set(x, .06, z); const geo = new THREE.CircleGeometry(1, 24); const p = geo.attributes.position;
    for (let i = 1; i < p.count; i++) { const px = p.getX(i), py = p.getY(i), a = Math.atan2(py, px), k = 1 + .12 * Math.sin(a * 3 + x) + .06 * Math.sin(a * 5 + z); p.setXY(i, px * k, py * k); } geo.rotateX(-Math.PI / 2);
    const rim = new THREE.Mesh(geo, toon('#2a1a1c')); rim.scale.setScalar(r * 1.18); rim.position.y = -.01; g.add(rim);
    const lm = new THREE.MeshBasicMaterial({ color: HDR(2.6, .7, .1) }); const core = new THREE.Mesh(geo, lm); core.scale.setScalar(r); g.add(core);
    const gl = glowSprite([2, .6, .1], r * 2.4); gl.position.y = .6; gl.material.opacity = .5; g.add(gl); scene.add(g); hazards.push({ x, z, r });
    anim.push((t, dt) => { const k = .8 + .25 * Math.sin(t * 2.5 + x); lm.color.setRGB(2.8 * k, .75 * k, .12); if (Math.random() < dt * 4 * r) { const a = Math.random() * 6.283, d = Math.random() * r * .8; add.emit(x + Math.cos(a) * d, .2, z + Math.sin(a) * d, rand(-.3, .3), rand(1.5, 3.5), rand(-.3, .3), [3, 1, .2], rand(.2, .45), rand(.5, 1), { gr: -2, tile: 0 }); } });
  }
  lava(16, -9, 3.2); lava(-19, 12, 3.6); lava(-6, -22, 2.8); lava(23, 17, 2.6);
  const spots = [[16, -9, 4.5], [-19, 12, 5], [-6, -22, 4], [23, 17, 4]];
  const free = (x, z, r) => spots.every(s => Math.hypot(s[0] - x, s[1] - z) > s[2] + r) && Math.hypot(x, z) > 10 && Math.abs((x * Math.cos(.5) - z * Math.sin(.5))) > 2.2;
  function place(n, rmin, rmax, rad, fn) { let k = 0, tries = 0; while (k < n && tries++ < 800) { const a = R(0, 6.28), d = R(rmin, rmax), x = Math.cos(a) * d, z = Math.sin(a) * d; if (free(x, z, rad)) { spots.push([x, z, rad]); fn(x, z); k++; } } }
  place(5, 13, ARENA - 4, 2.2, (x, z) => support(x, z, R(0, 3.14)));
  place(8, 12, ARENA - 3, 1.6, (x, z) => pile(x, z, R(.7, 1.3)));
  /* embers */
  anim.push((t, dt) => { if (Math.random() < dt * 14) { const a = Math.random() * 6.283, d = Math.random() * 40; add.emit(Math.cos(a) * d, rand(.2, 2), Math.sin(a) * d, rand(-.4, .4), rand(.6, 1.6), rand(-.4, .4), [3, 1.1, .3], rand(.06, .12), rand(3, 6), { tile: 1, dr: 0, a: .9 }); }
    if (Math.random() < dt * 3) { const a = Math.random() * 6.283, d = 8 + Math.random() * 30; smoke.emit(Math.cos(a) * d, .4, Math.sin(a) * d, rand(-.2, .2), .3, rand(-.2, .2), [.35, .25, .28], rand(2, 3.5), rand(5, 8), { tile: 2, a: .12, grow: 1.5, dr: 0 }); } });
  return { colliders, sky, hazards, movers: carts, update: (t, dt) => anim.forEach(f => f(t, dt)) };
}
