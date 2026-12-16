/* Poeira Arcana — Fronteira: mapa aberto (raio 84, umas 4 vezes a área da arena) com três distritos,
   objetivos, covis de chefes, minimapa e o Arauto no fim.
   Cidade no centro (cânion), Cemitério ao norte, Mina a leste e o Covil do Xerife a sudoeste.
   Quem roda a partida decide tudo; os outros recebem o estado no retrato do mundo (campo F).
   Script clássico: compartilha o escopo global com os demais arquivos de js/ (ordem definida em js/boot.js). */
const FR = { on: false, R: 84, built: false, idx: -1, t: 0, threat: 1, spawnT: 4, done: 0, o: null, objs: null, revT: 0, rmT: 0, mmT: 0, wantedAt: [45, 300], wantedN: 0, finT: 0 };
window.FR = FR;
const FDIST = { cem: { x: 0, z: -55, r: 26, n: 'Cemitério' }, mine: { x: 56, z: 6, r: 24, n: 'Mina' }, xer: { x: -48, z: 42, r: 18, n: 'Covil do Xerife' } };
const FLAIRS = [{ boss: 'boss', x: -50, z: 46, n: 'Covil do Xerife' }, { boss: 'witch', x: 0, z: -60, n: 'Mausoléu da Bruxa' }, { boss: 'golem', x: 60, z: 8, n: 'Boca da Mina' }];
const FTOW = [{ x: -30, z: -14 }, { x: 22, z: -40 }, { x: 36, z: 34 }], FCHE = [{ x: 24, z: 22 }, { x: -58, z: -12 }, { x: 42, z: -26 }], FPATH = [[6, 4], [22, 6], [38, 9], [52, 7]];
const FPOOL = { town: ['minion', 'minion', 'rogue', 'warrior'], canyon: ['minion', 'minion', 'warrior', 'rogue', 'scorpion', 'vulture'], cem: ['minion', 'mage', 'ghost', 'ghost', 'warrior'], mine: ['warrior', 'rogue', 'kobold', 'kobold', 'minion'] };
function frRegion(x, z) { for (const k of ['cem', 'mine', 'xer']) { const D = FDIST[k]; if (Math.hypot(x - D.x, z - D.z) < D.r + 6) return k === 'xer' ? 'canyon' : k; } return Math.hypot(x, z) < 18 ? 'town' : 'canyon'; }

/* ---------- construção do mapa (uma vez) ---------- */
function ensureFrontier() {
  if (FR.built) return; const G = new THREE.Group(); scene.add(G); const W = buildFrontier(G); G.visible = false;
  const hazards = [], n0 = G.children.length; FR.objs = frDecor(G, W.colliders, hazards);
  { const keep = new Set([...FR.objs.towers.map(t => t.g), ...FR.objs.chests.map(c => c.g), FR.objs.wagon.g]); G.children.slice(n0).forEach(c => { if (keep.has(c)) return; c.updateMatrixWorld(true); c.traverse(o => { o.updateMatrix(); o.matrixAutoUpdate = false; }); }); }
  world.worlds.push({ root: G, hazards, movers: null, ...W, name: 'Fronteira', R: FR.R, big: true }); FR.idx = world.worlds.length - 1; LIGHTS[FR.idx] = LIGHTS[0]; FR.W = world.worlds[FR.idx]; FR.built = true;
}
function frDecor(G, cols, hazards) {
  const col = (x, z, r) => cols.push({ x, z, r }), rr = (a, b) => a + Math.random() * (b - a);
  const alpha = canvasTex(128, 128, (c, w) => { const g = c.createRadialGradient(64, 64, 8, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(.72, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); });
  const overlay = (x, z, r, hex, a) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 48).rotateX(-Math.PI / 2), toon(hex, { transparent: true, alphaMap: alpha, opacity: a, depthWrite: false, rim: 0 })); m.position.set(x, .035, z); m.receiveShadow = true; m.renderOrder = 1; G.add(m); };
  const inst = (geo, mat, list) => { const im = new THREE.InstancedMesh(geo, mat, list.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(); list.forEach((t, i) => { q.setFromEuler(new THREE.Euler(t.rx || 0, t.ry || 0, t.rz || 0)); m4.compose(new V3(t.x, t.y || 0, t.z), q, new V3(...(t.s || [1, 1, 1]))); im.setMatrixAt(i, m4); }); im.castShadow = true; im.receiveShadow = true; G.add(im); return im; };
  const stone = toon('#9a96a8'), stoneD = toon('#6e6a80'), wood = toon('#8a5432'), woodD = toon('#5e3a24'), dead = toon('#3e2c2c'), iron = toon('#4a4654');
  /* Cemitério */
  { const D = FDIST.cem; overlay(D.x, D.z, 34, '#3c4a46', .85); const tombs = [];
    for (let i = 0; i < 60 && tombs.length < 38; i++) { const x = D.x + rr(-22, 22), z = D.z + rr(-18, 14); if (Math.abs(x - D.x) < 3.5 || Math.hypot(x - FLAIRS[1].x, z - FLAIRS[1].z) < 9 || tombs.some(t => Math.hypot(t.x - x, t.z - z) < 2.2)) continue; tombs.push({ x, z, y: .5, ry: rr(-.25, .25), rz: rr(-.12, .12), s: [rr(.8, 1.1), rr(.8, 1.3), 1] }); col(x, z, .55); }
    const tg = new THREE.BoxGeometry(.8, 1, .25); inst(tg, stone, tombs); const caps = tombs.map(t => ({ ...t, y: 1 * t.s[1], s: [t.s[0] * .5, .5, 1] })); inst(new THREE.CylinderGeometry(.8, .8, .25, 10, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), stone, caps);
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + .3, d = rr(15, 24), x = D.x + Math.cos(a) * d, z = D.z + Math.sin(a) * d * .8, g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rr(0, 6); mk(new THREE.CylinderGeometry(.18, .3, 4, 6), dead, g, 0, 2, 0, { ol: .03 }); for (let k = 0; k < 3; k++) mk(new THREE.CylinderGeometry(.06, .12, 1.8, 5), dead, g, 0, 2.6 + k * .5, 0, { rz: (k % 2 ? 1 : -1) * rr(.7, 1.1), ry: k * 2, ol: .02 }); G.add(g); col(x, z, .6); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283, x = D.x + Math.cos(a) * 11, z = D.z + Math.sin(a) * 9, g = new THREE.Group(); g.position.set(x, 0, z); mk(new THREE.CylinderGeometry(.07, .09, 2.6, 6), iron, g, 0, 1.3, 0, { ol: .02 }); mk(new THREE.BoxGeometry(.4, .5, .4), toon('#ffcf6a', { emissive: new THREE.Color(.9, .6, .2) }), g, 0, 2.7, 0, { ol: .02 }); const gl = glowSprite([2.6, 1.8, .7], 3.2); gl.position.y = 2.7; g.add(gl); G.add(g); col(x, z, .3); }
    const L = FLAIRS[1], m = new THREE.Group(); m.position.set(L.x, 0, L.z - 7); G.add(m);
    mk(new THREE.BoxGeometry(10, .6, 8), stoneD, m, 0, .3, 0, { ol: .05 }); mk(new THREE.BoxGeometry(7.5, 4.6, 6), stone, m, 0, 2.9, 0, { ol: .05 }); mk(new THREE.ConeGeometry(6, 2.8, 4), stoneD, m, 0, 6.6, 0, { ry: .785, ol: .05 });
    [-2.8, -1, 1, 2.8].forEach(x => mk(new THREE.CylinderGeometry(.32, .36, 4.6, 8), stone, m, x, 2.9, 3.3, { ol: .03 })); mk(new THREE.BoxGeometry(2, 3, .2), toon('#1a0a20'), m, 0, 2.1, 3.02, { ol: false });
    [-2, 2].forEach(x => { const gl = glowSprite([1.2, .5, 2.6], 4); gl.position.set(x, 3.6, 3.6); m.add(gl); }); col(L.x, L.z - 7, 5.2);
  }
  /* Mina */
  { const D = FDIST.mine; overlay(D.x, D.z, 32, '#5a3328', .8);
    const rail = toon('#6a6a78'); [-.55, .55].forEach(o => mk(new THREE.BoxGeometry(48, .12, .12), rail, G, 56, .1, 6 + o, { ol: false })); const sl = []; for (let x = 32; x < 80; x += 1.3) sl.push({ x, y: .05, z: 6, s: [.3, .1, 1.7] }); inst(new THREE.BoxGeometry(1, 1, 1), woodD, sl);
    const cr = []; for (let i = 0; i < 26; i++) { const a = rr(0, 6.283), d = rr(10, 26), x = D.x + Math.cos(a) * d, z = D.z + Math.sin(a) * d; if (Math.abs(z - 6) < 3) continue; cr.push({ x, z, y: rr(.4, .9), s: [rr(.4, .8), rr(.9, 1.8), rr(.4, .8)], rz: rr(-.4, .4), rx: rr(-.3, .3) }); }
    const crm = new THREE.MeshToonMaterial({ color: '#8fb8ff', gradientMap: GRAD, emissive: new THREE.Color(.25, .35, .9) }); inst(new THREE.OctahedronGeometry(.6), crm, cr); cr.slice(0, 8).forEach(c => { const gl = glowSprite([.6, 1, 2.6], 3); gl.position.set(c.x, c.y + .6, c.z); gl.material.opacity = .5; G.add(gl); });
    for (let i = 0; i < 6; i++) { const x = 34 + i * 8, z = 6 + (i % 2 ? 4 : -4), g = new THREE.Group(); g.position.set(x, 0, z); [-1.4, 1.4].forEach(o => { mk(new THREE.BoxGeometry(.35, 3.6, .35), wood, g, o, 1.8, 0, { ol: .03 }); }); mk(new THREE.BoxGeometry(3.4, .4, .4), wood, g, 0, 3.6, 0, { ol: .03 }); G.add(g); col(x - 1.4, z, .4); col(x + 1.4, z, .4); }
    [[48, -10, 3], [64, 20, 3.4], [44, 22, 2.6]].forEach(([x, z, r]) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: HDR(2.8, .9, .15) })); m.position.set(x, .06, z); G.add(m); const rim = new THREE.Mesh(new THREE.RingGeometry(r, r + .5, 32).rotateX(-Math.PI / 2), toon('#3a1a14', { rim: 0 })); rim.position.set(x, .07, z); G.add(rim); const gl = glowSprite([2.4, .8, .2], r * 2.4); gl.position.set(x, .8, z); gl.material.opacity = .5; G.add(gl); hazards.push({ x, z, r }); });
    const e = new THREE.Group(); e.position.set(72, 0, 8); G.add(e); for (let i = 0; i < 9; i++) mk(new THREE.DodecahedronGeometry(rr(2, 3.4), 0), toon(i % 2 ? '#7a4a3a' : '#5e3a30'), e, rr(1, 6), rr(.5, 3), rr(-6, 6), { ol: .05 });
    [-2, 2].forEach(z => mk(new THREE.BoxGeometry(.5, 4.4, .5), wood, e, -2, 2.2, z, { ol: .03 })); mk(new THREE.BoxGeometry(.6, .6, 5), wood, e, -2, 4.4, 0, { ol: .03 }); mk(new THREE.BoxGeometry(.2, 4, 3.6), toon('#120808', { rim: 0 }), e, -1.6, 2, 0, { ol: false }); col(75, 8, 5);
  }
  /* Covil do Xerife */
  { const D = FDIST.xer, L = FLAIRS[0]; overlay(D.x, D.z, 22, '#9a5a3a', .55); const posts = [], gap = Math.atan2(-L.z, -L.x);
    for (let i = 0; i < 44; i++) { const a = i / 44 * 6.283; if (Math.abs(Math.atan2(Math.sin(a - gap), Math.cos(a - gap))) < .3) continue; posts.push({ x: L.x + Math.cos(a) * 15, z: L.z + Math.sin(a) * 15, y: .6, s: [.22, 1.2, .22] }); }
    inst(new THREE.BoxGeometry(1, 1, 1), woodD, posts); const skull = toon('#f4ead2');
    posts.filter((p, i) => i % 7 === 0).forEach(p => { const g = new THREE.Group(); g.position.set(p.x, 1.35, p.z); mk(new THREE.SphereGeometry(.22, 8, 6), skull, g, 0, 0, 0, { ol: .02 }); [-1, 1].forEach(sd => mk(new THREE.ConeGeometry(.06, .4, 5), skull, g, sd * .25, .12, 0, { rz: sd * -1.2, ol: .02 })); G.add(g); });
    for (let i = 0; i < 4; i++) { const a = i * 1.6 + .5, x = L.x + Math.cos(a) * 9, z = L.z + Math.sin(a) * 9; mk(new THREE.CylinderGeometry(.45, .4, 1.1, 12), wood, G, x, .55, z, { ol: .03 }); col(x, z, .55); }
  }
  /* torres, baús e carroça */
  const towers = FTOW.map(T => { const g = new THREE.Group(); g.position.set(T.x, 0, T.z); G.add(g);
    [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]].forEach(([x, z]) => mk(new THREE.CylinderGeometry(.14, .18, 4.2, 6), wood, g, x, 2.1, z, { ol: .03 }));
    mk(new THREE.BoxGeometry(3.2, .3, 3.2), woodD, g, 0, 4.2, 0, { ol: .03 }); mk(new THREE.ConeGeometry(2.6, 1.6, 4), toon('#b0553a'), g, 0, 6.6, 0, { ry: .785, ol: .04 }); [-1.3, 1.3].forEach(x => mk(new THREE.BoxGeometry(.15, 2, .15), wood, g, x, 5.2, -1.3, { ol: .02 }));
    mk(new THREE.CylinderGeometry(.5, .3, .4, 10), iron, g, 0, 4.55, 0, { ol: .02 }); const fire = glowSprite([3, 1.4, .3], 4); fire.position.y = 5; fire.visible = false; g.add(fire);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(.4, .4, 40, 10, 1, true), new THREE.MeshBasicMaterial({ color: HDR(1.6, .9, .3), transparent: true, opacity: .25, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); beam.position.y = 25; beam.visible = false; g.add(beam);
    const ring = new THREE.Mesh(new THREE.RingGeometry(4.6, 5, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: HDR(2.6, 2, .7), transparent: true, opacity: .4, depthWrite: false, blending: THREE.AdditiveBlending })); ring.position.y = .08; g.add(ring);
    const prog = new THREE.Mesh(new THREE.CircleGeometry(4.6, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: HDR(1.4, 1, .3), transparent: true, opacity: .22, depthWrite: false, blending: THREE.AdditiveBlending })); prog.position.y = .07; prog.scale.setScalar(.01); g.add(prog);
    col(T.x, T.z, 1.7); return { g, fire, beam, ring, prog, x: T.x, z: T.z }; });
  const chests = FCHE.map(T => { const g = new THREE.Group(); g.position.set(T.x, 0, T.z); g.rotation.y = rr(0, 6); G.add(g);
    mk(new THREE.BoxGeometry(1.8, 1, 1.1), toon('#3a2030'), g, 0, .5, 0, { ol: .04 }); const lid = new THREE.Group(); lid.position.set(0, 1, -.55); g.add(lid); mk(new THREE.BoxGeometry(1.86, .35, 1.16), toon('#5a2a48'), lid, 0, .17, .55, { ol: .04 });
    [-.5, .5].forEach(x => mk(new THREE.TorusGeometry(.42, .06, 6, 16), iron, g, x, .6, 0, { ry: Math.PI / 2, ol: false }));
    const gl = glowSprite([1.4, .4, 2.6], 3.4); gl.position.y = 1.2; g.add(gl); col(T.x, T.z, 1.1); return { g, lid, gl, x: T.x, z: T.z }; });
  const wg = new THREE.Group(); G.add(wg); mk(new THREE.BoxGeometry(1.5, .9, 2.6), wood, wg, 0, 1, 0, { ol: .04 }); const cover = mk(new THREE.CylinderGeometry(.85, .85, 2.4, 12, 1, false, 0, Math.PI), toon('#efe0c0'), wg, 0, 1.45, 0, { rz: Math.PI / 2, rx: Math.PI / 2, ol: .03 }); cover.rotation.set(0, 0, 0); cover.rotation.x = Math.PI / 2; cover.rotation.z = -Math.PI / 2;
  const wheels = [[-.85, .45, .85], [.85, .45, .85], [-.85, .45, -.85], [.85, .45, -.85]].map(([x, y, z]) => mk(new THREE.CylinderGeometry(.45, .45, .14, 12), woodD, wg, x, y, z, { rz: Math.PI / 2, ol: .03 }));
  mk(new THREE.BoxGeometry(.7, .5, .7), toon('#c48a4a'), wg, 0, 1.7, -.6, { ol: .03 });
  const hpc = document.createElement('canvas'); hpc.width = 128; hpc.height = 20; const hpt = new THREE.CanvasTexture(hpc); const hps = new THREE.Sprite(new THREE.SpriteMaterial({ map: hpt, depthWrite: false, transparent: true })); hps.scale.set(2.4, .38, 1); hps.position.y = 3.1; hps.renderOrder = 9; wg.add(hps);
  return { towers, chests, wagon: { g: wg, wheels, hpc, hpt, lastHp: -1 } };
}

/* ---------- partida ---------- */
function frStart() {
  ensureFrontier(); setWorld(FR.idx); FR.on = true; document.body.classList.add('front');
  Object.assign(FR, { t: 0, threat: 1, spawnT: 3, done: 0, revT: 0, rmT: 0, wantedN: 0, finT: 0 });
  const wmax = Math.round(400 * (1 + .5 * remotes.length));
  FR.o = { tw: FTOW.map(() => 0), ch: FCHE.map(() => 0), wg: { x: FPATH[0][0], z: FPATH[0][1], seg: 0, hp: wmax, max: wmax, s: 0, resp: 0 }, lr: FLAIRS.map(() => 0), fin: 0, wanted: [] };
  FR.lairE = [null, null, null]; FR.tagged = {}; FR.objs.chests.forEach(c => { c.lid.rotation.x = 0; c.gl.material.color.setRGB(1.4, .4, 2.6); });
  player.pos.set(0, 0, 4); wave = 1; if (!NET.guest) placeProps();
  setTimeout(() => pop('wavebn', 'Fronteira', '#ffd27a'), 300); setTimeout(() => num(player.pos.clone().setY(3), 'Acenda as torres, abra os baús, escolte a carroça e derrote os chefes nos covis', '#ffe9b0', true), 1400);
}
function frStop() { FR.on = false; document.body.classList.remove('front'); }
function frBanner(t, col) { pop('wavebn', t, col); if (NET.host) bcast({ t: 'frmsg', x: t, c: col }); }
function frPlayers() { const l = []; if (!player.dead) l.push(player.pos); if (NET.host) for (const r of remotes) if (!r.dead && r.seen) l.push(r.pos); return l; }
function frNear(x, z, r) { let n = 0; for (const p of frPlayers()) if (Math.hypot(p.x - x, p.z - z) < r) n++; return n; }
function frSpawnPoint(anchor) {
  const ps = frPlayers(), a0 = anchor || (ps.length ? pick(ps) : new V3()); let x = 0, z = 0;
  for (let k = 0; k < 12; k++) { const a = Math.random() * 6.283, d = rand(20, 28); x = a0.x + Math.cos(a) * d; z = a0.z + Math.sin(a) * d; const L = Math.hypot(x, z); if (L > FR.R - 4) { x *= (FR.R - 4) / L; z *= (FR.R - 4) / L; } if (ps.every(p => Math.hypot(p.x - x, p.z - z) > 14)) break; }
  return { x, z };
}
function frSpawn(type, at, elite = null) { const e = spawnEnemy(type, elite, { x: at.x, z: at.z }); return e; }
function frPick() { picked = wave - 1; openPick(); }
function frRelicAll(x, z) { dropRelic(new V3(x, 0, z)); if (NET.host) bcast({ t: 'relic', x, z }); }
function updFrontier(dt) {
  if (!FR.on || state !== 'play') return; const O = FR.o; FR.t += dt; FR.threat = 1 + FR.t / 90 + FR.done * .35; wave = Math.max(1, Math.round(FR.threat * 2));
  /* pressão contínua */
  const alive = enemies.filter(e => !e.dead).length, cap = 18 + 5 * remotes.filter(r => !r.dead).length;
  FR.spawnT -= dt; if (FR.spawnT <= 0 && alive < cap) { FR.spawnT = Math.max(2.2, 7 - FR.threat * .8); const ps = frPlayers(); if (ps.length) { const anc = pick(ps), pool = FPOOL[frRegion(anc.x, anc.z)], n = Math.min(6, 2 + Math.floor(FR.threat * .8)); for (let i = 0; i < n; i++) { const q = frSpawnPoint(anc), el = Math.random() < Math.min(.3, .06 + FR.threat * .03) * (weather === 'blood' ? 2 : 1) * (runNight ? 1.5 : 1) ? pick(Object.keys(ELITE)) : null; frSpawn(pick(pool), q, el); } } }
  /* torres */
  FTOW.forEach((T, i) => { if (O.tw[i] < 0) return; const n = frNear(T.x, T.z, 5); if (n) { O.tw[i] += dt * (1 + .3 * (n - 1)); FR['tws' + i] = (FR['tws' + i] || 0) - dt; if (FR['tws' + i] <= 0 && alive < cap + 4) { FR['tws' + i] = 4; for (let k = 0; k < 2; k++) { const a = Math.random() * 6.283; frSpawn(pick(FPOOL[frRegion(T.x, T.z)]), { x: T.x + Math.cos(a) * 14, z: T.z + Math.sin(a) * 14 }); } } } else O.tw[i] = Math.max(0, O.tw[i] - dt * .3);
    if (O.tw[i] >= 20) { O.tw[i] = -1; FR.done++; frBanner('Torre de vigia acesa!', '#ffd27a'); sfx('combo'); setTimeout(() => { if (state === 'play') frPick(); }, 900); } });
  /* baús amaldiçoados */
  FCHE.forEach((T, i) => { const s = O.ch[i]; if (s === 0 && frNear(T.x, T.z, 3.5)) { O.ch[i] = 1; frBanner('Emboscada!', '#c9a6ff'); for (let k = 0; k < 3; k++) { const a = k * 2.094, e = frSpawn(pick(FPOOL[frRegion(T.x, T.z)].filter(t => t !== 'vulture')), { x: T.x + Math.cos(a) * 6, z: T.z + Math.sin(a) * 6 }, pick(Object.keys(ELITE))); if (e) e.frTag = 'c' + i; } }
    else if (s === 1 && !enemies.some(e => !e.dead && e.frTag === 'c' + i)) { O.ch[i] = 2; FR.done++; frBanner('Baú aberto: relíquias!', '#ffd27a'); frRelicAll(T.x + 1.6, T.z + 1.6); } });
  /* carroça */
  { const W = O.wg; if (W.s === 2) { W.resp -= dt; if (W.resp <= 0) { Object.assign(W, { x: FPATH[0][0], z: FPATH[0][1], seg: 0, hp: W.max, s: 0 }); frBanner('Uma nova carroça espera na cidade', '#ffd27a'); } }
    else if (W.s < 2) { W.s = frNear(W.x, W.z, 9) ? 1 : 0; if (W.s === 1) { const to = FPATH[W.seg + 1], dx = to[0] - W.x, dz = to[1] - W.z, d = Math.hypot(dx, dz), st = 2.4 * dt; if (d <= st) { W.x = to[0]; W.z = to[1]; W.seg++; if (W.seg >= FPATH.length - 1) { W.s = 3; FR.done++; frBanner('Carroça entregue!', '#8dff9a'); frRelicAll(W.x, W.z + 2); setTimeout(() => { if (state === 'play') frPick(); }, 900); } } else { W.x += dx / d * st; W.z += dz / d * st; } } }
    if (W.s < 2 && W.hp <= 0) { W.s = 2; W.resp = 40; frBanner('A carroça foi destruída! Outra chega em 40 s', '#ff6b6b'); const p = new V3(W.x, 1, W.z); shock(p, C.fire, 4, .4, 'sphere', { a: .8 }); burst(add, p, 50, C.fire, 8, .5, .6, { up: 3 }); sfx('boom'); } }
  /* procurados */
  if (FR.wantedN < FR.wantedAt.length && FR.t >= FR.wantedAt[FR.wantedN]) { FR.wantedN++; const a = Math.random() * 6.283, q = { x: Math.cos(a) * 60, z: Math.sin(a) * 60 }, e = frSpawn('warrior', q, 'blind'); if (e) { e.hp = e.maxHp = e.maxHp * 4; e.wanted = true; frWantedLabel(e); O.wanted.push(e.id); if (NET.host) bcast({ t: 'wanted', i: e.id, hp: e.maxHp }); frBanner('Procurado na Fronteira: Zé Ossada', '#ff9a3d'); } }
  O.wanted = O.wanted.filter(id => { const e = enemyById(id); if (!e || e.dead) { FR.done++; frBanner('Procurado capturado!', '#8dff9a'); if (e) frRelicAll(e.root.position.x, e.root.position.z); gainSouls(20, e ? chest(e) : null); return false; } return true; });
  /* covis */
  FLAIRS.forEach((L, i) => { const s = O.lr[i];
    if (s === 0 && frNear(L.x, L.z, 14)) { O.lr[i] = 1; frBanner(L.n, '#ff6b6b'); const e = spawnEnemy(L.boss, null, { x: L.x, z: L.z }); FR.lairE[i] = e; }
    else if (s === 1) { const e = FR.lairE[i]; if (!e || e.dead) { O.lr[i] = 2; FR.done++; setTimeout(() => { if (state === 'play') frPick(); }, 2500); } else { const dx = e.root.position.x - L.x, dz = e.root.position.z - L.z, d = Math.hypot(dx, dz); if (d > 20) { e.root.position.x = L.x + dx / d * 20; e.root.position.z = L.z + dz / d * 20; } if (!frNear(L.x, L.z, 34)) { e.hp = Math.min(e.maxHp, e.hp + e.maxHp * .05 * dt); } } } });
  /* o Arauto */
  if (O.fin === 0 && O.lr.every(s => s === 2)) { O.fin = 1; FR.finT = 5; frBanner('O Arauto da Poeira despertou na cidade!', '#ffd27a'); }
  if (O.fin === 1) { FR.finT -= dt; if (FR.finT <= 0) { O.fin = 2; setWeather('blood'); spawnEnemy('final', null, { x: 0, z: 0 }); } }
  /* limpa quem ficou muito longe de todos */
  FR.rmT -= dt; if (FR.rmT <= 0) { FR.rmT = 2; const ps = frPlayers(); for (let i = enemies.length - 1; i >= 0; i--) { const e = enemies[i]; if (e.dead || e.T.boss || e.wanted || e.frTag) continue; if (ps.every(p => Math.hypot(p.x - e.root.position.x, p.z - e.root.position.z) > 75)) { e.farT = (e.farT || 0) + 2; if (e.farT >= 10) frRemove(e); } else e.farT = 0; } }
}
function frRemove(e) { scene.remove(e.root); unfreeze(e); const i = enemies.indexOf(e); if (i >= 0) enemies.splice(i, 1); if (NET.host) bcast({ t: 'rm', i: e.id }); }
function frWantedLabel(e) { const lab = labelSprite('Procurado', '#ff9a3d'), sc = e.root.scale.x; lab.position.y = (e.T.chest * 1.25 + 2) / sc; lab.scale.multiplyScalar(1.2 / sc); e.root.add(lab); }
function frWagonCand(e, c) { const W = FR.o && FR.o.wg; if (!W || W.s > 1) return; if (Math.hypot(W.x - e.root.position.x, W.z - e.root.position.z) < 16) c.push({ k: 'w', pos: FR.wpos || (FR.wpos = new V3()), wagon: true }); }
function frWagonHurt(d) { const W = FR.o.wg; W.hp -= d; burst(add, new V3(W.x, 1.2, W.z), 10, [1.4, .8, .4], 4, .3, .4, { tile: 1 }); }
/* revive no online: volta perto de um aliado depois de 20 s */
function frRevive(dt) {
  if (!NET.on || !player.dead || state !== 'play') return; FR.revT += dt; if (FR.revT < 20) return;
  const ally = remotes.find(r => !r.dead); if (!ally) return; FR.revT = 0; player.dead = false; player.hp = Math.round(player.maxHp * .5); player.inv = 2; player.pos.copy(ally.pos).add(new V3(2, 0, 0));
  H.full = 0; hplay('L', 'Idle', { force: true }); hplay('U', 'Idle', { force: true }); pop('combo', 'De volta à luta!', '#8dff9a');
}

/* ---------- visual (todas as telas): região, céu, objetivos, minimapa ---------- */
const _fa = new THREE.Color(), _fb = new THREE.Color(), _fc = new THREE.Color(), _fl = { hemi: [0, 0, 0], sun: [0, 0], dir: new V3(), fog: ['#000', 0, 0], rim: '#fff', bloom: [0, 0] };
function frW() { const p = player.pos, f = D => clamp((D.r + 14 - Math.hypot(p.x - D.x, p.z - D.z)) / 14, 0, 1); return [f(FDIST.cem), f(FDIST.mine)]; }
function frLightBase() {
  const [wc, wm] = frW(), A = LIGHTS[0], B = LIGHTS[1], M = LIGHTS[2];
  const hx = (a, b, c) => _fa.setHex(a).lerp(_fb.setHex(b), wc).lerp(_fc.setHex(c), wm).getHex(), sx = (a, b, c) => '#' + _fa.set(a).lerp(_fb.set(b), wc).lerp(_fc.set(c), wm).getHexString(), nx = (a, b, c) => (a + (b - a) * wc) * (1 - wm) + c * wm;
  _fl.hemi[0] = hx(A.hemi[0], B.hemi[0], M.hemi[0]); _fl.hemi[1] = hx(A.hemi[1], B.hemi[1], M.hemi[1]); _fl.hemi[2] = nx(A.hemi[2], B.hemi[2], M.hemi[2]);
  _fl.sun[0] = hx(A.sun[0], B.sun[0], M.sun[0]); _fl.sun[1] = nx(A.sun[1], B.sun[1], M.sun[1]); _fl.dir.copy(A.dir).lerp(B.dir, wc).lerp(M.dir, wm).normalize();
  _fl.fog[0] = sx(A.fog[0], B.fog[0], M.fog[0]); _fl.fog[1] = nx(A.fog[1], B.fog[1], M.fog[1]); _fl.fog[2] = nx(A.fog[2], B.fog[2], M.fog[2]) * 1.15; _fl.rim = sx(A.rim, B.rim, M.rim); _fl.bloom[0] = nx(A.bloom[0], B.bloom[0], M.bloom[0]); _fl.bloom[1] = nx(A.bloom[1], B.bloom[1], M.bloom[1]);
  return _fl;
}
function updFrontierFx(dt) {
  if (!FR.on || !FR.o) return; const O = FR.o, ob = FR.objs, [wc, wm] = frW();
  const tint = FR.W.skyMat.uniforms.tint.value; _fa.setRGB(1, 1, 1).lerp(_fb.setRGB(.32, .38, .75), wc).lerp(_fc.setRGB(1, .62, .55), wm); tint.lerp(_fa, 1 - Math.exp(-dt * 3));
  ob.towers.forEach((T, i) => { const p = O.tw[i], done = p < 0; T.fire.visible = T.beam.visible = done; T.ring.material.opacity = done ? .15 : .35 + Math.sin(time * 4) * .1; T.prog.scale.setScalar(done ? .01 : Math.max(.01, p / 20)); if (done && Math.random() < dt * 20) add.emit(T.x + rand(-.3, .3), 5, T.z + rand(-.3, .3), 0, rand(1, 2.5), 0, Math.random() < .5 ? C.fire : C.ember, rand(.3, .6), .5, { gr: 1 }); });
  ob.chests.forEach((Ch, i) => { const s = O.ch[i]; Ch.lid.rotation.x += ((s === 2 ? -1.8 : 0) - Ch.lid.rotation.x) * Math.min(1, dt * 4); if (s === 2) Ch.gl.material.color.setRGB(2.4, 1.8, .6); Ch.gl.material.opacity = s === 1 ? .6 + Math.sin(time * 12) * .3 : .5; });
  { const W = O.wg, w = ob.wagon; w.g.visible = W.s !== 2; const nx = W.x, nz = W.z; if (!FR.wpos) FR.wpos = new V3(); const dx = nx - FR.wpos.x, dz = nz - FR.wpos.z, moved = Math.hypot(dx, dz); FR.wpos.set(nx, 0, nz); w.g.position.lerp(FR.wpos, Math.min(1, dt * 10)); if (moved > 1e-3) w.g.rotation.y = Math.atan2(dx, dz); w.wheels.forEach(o => o.rotation.x += moved * 2.2);
    const hp = Math.max(0, Math.round(W.hp / W.max * 100)); if (hp !== w.lastHp) { w.lastHp = hp; const x = w.hpc.getContext('2d'); x.clearRect(0, 0, 128, 20); x.fillStyle = '#2b1424'; x.fillRect(0, 0, 128, 20); x.fillStyle = hp > 40 ? '#8dff9a' : '#ff6b6b'; x.fillRect(3, 3, 122 * hp / 100, 14); w.hpt.needsUpdate = true; } }
  if (Math.random() < dt * 8) for (const h of FR.W.hazards) if (Math.hypot(h.x - player.pos.x, h.z - player.pos.z) < 40) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * h.r; add.emit(h.x + Math.cos(a) * r, .2, h.z + Math.sin(a) * r, 0, rand(1, 2.5), 0, Math.random() < .5 ? C.fire : C.ember, rand(.3, .5), .7, { gr: 1 }); }
  frRevive(dt); FR.mmT -= dt; if (FR.mmT <= 0) { FR.mmT = .15; drawMinimap(); renderObjs(); }
}
function drawMinimap() {
  const cv = $('mmap'); if (!cv) return; const x = cv.getContext('2d'), S2 = cv.width, sc = S2 / (2 * (FR.R + 4)), X = v => S2 / 2 + v * sc, Y = v => S2 / 2 + v * sc, O = FR.o;
  x.clearRect(0, 0, S2, S2); x.save(); x.beginPath(); x.arc(S2 / 2, S2 / 2, S2 / 2 - 2, 0, 7); x.clip(); x.fillStyle = '#b39670'; x.fillRect(0, 0, S2, S2); for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(${i % 2 ? '90,60,30' : '255,240,210'},.06)`; x.beginPath(); x.arc((i * 37) % S2, (i * 61) % S2, 8 + (i * 13) % 22, 0, 7); x.fill(); }
  [[FDIST.cem, '#6a6e66'], [FDIST.mine, '#7a4a38'], [FDIST.xer, '#9a6a48']].forEach(([D, c]) => { x.fillStyle = c; x.beginPath(); x.arc(X(D.x), Y(D.z), (D.r + 4) * sc, 0, 7); x.fill(); });
  if (window.erMinimapBase) erMinimapBase(x, X, Y, sc);
  x.fillStyle = '#d2b88a'; x.beginPath(); x.arc(X(0), Y(0), 16 * sc, 0, 7); x.fill();
  x.strokeStyle = 'rgba(80,40,20,.7)'; x.setLineDash([3, 3]); x.lineWidth = 2; x.beginPath(); FPATH.forEach(([a, b], i) => i ? x.lineTo(X(a), Y(b)) : x.moveTo(X(a), Y(b))); x.stroke(); x.setLineDash([]);
  x.fillStyle = 'rgba(255,60,60,.85)'; for (const e of enemies) if (!e.dead) { x.fillRect(X(e.root.position.x) - 1.5, Y(e.root.position.z) - 1.5, 3, 3); }
  FLAIRS.forEach((L, i) => { const s = O.lr[i]; x.fillStyle = s === 2 ? '#6a6a6a' : s === 1 ? '#ff4d4d' : '#2b1424'; x.strokeStyle = '#fff'; x.lineWidth = 1.5; x.beginPath(); x.arc(X(L.x), Y(L.z), 6, 0, 7); x.fill(); x.stroke(); x.fillStyle = '#fff'; x.font = 'bold 9px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s === 2 ? '✓' : '!', X(L.x), Y(L.z) + .5); });
  FTOW.forEach((T, i) => { const p = O.tw[i]; x.fillStyle = p < 0 ? '#ffd27a' : '#2b1424'; x.strokeStyle = '#ffd27a'; x.beginPath(); x.moveTo(X(T.x), Y(T.z) - 6); x.lineTo(X(T.x) + 5, Y(T.z) + 4); x.lineTo(X(T.x) - 5, Y(T.z) + 4); x.closePath(); x.fill(); x.stroke(); });
  FCHE.forEach((T, i) => { const s = O.ch[i]; x.fillStyle = s === 2 ? '#ffd27a' : '#a77bff'; x.strokeStyle = '#2b1424'; x.fillRect(X(T.x) - 4, Y(T.z) - 3, 8, 6); x.strokeRect(X(T.x) - 4, Y(T.z) - 3, 8, 6); });
  if (O.wg.s !== 2) { x.fillStyle = O.wg.s === 3 ? '#8dff9a' : '#ffffff'; x.strokeStyle = '#2b1424'; x.beginPath(); x.arc(X(O.wg.x), Y(O.wg.z), 3.5, 0, 7); x.fill(); x.stroke(); }
  for (const id of O.wanted) { const e = enemyById(id); if (e) { x.fillStyle = '#ff9a3d'; x.beginPath(); x.arc(X(e.root.position.x), Y(e.root.position.z), 4.5, 0, 7); x.fill(); x.strokeStyle = '#2b1424'; x.stroke(); } }
  if (window.netPings) for (const p of netPings) { x.strokeStyle = '#ffd27a'; x.lineWidth = 2; x.beginPath(); x.arc(X(p.x), Y(p.z), 5 + (time * 8 % 4), 0, 7); x.stroke(); }
  if (window.erMinimapIcons) erMinimapIcons(x, X, Y);
  for (const r of remotes) { x.fillStyle = r.D.col; x.strokeStyle = '#2b1424'; x.beginPath(); x.arc(X(r.pos.x), Y(r.pos.z), 4, 0, 7); x.fill(); x.stroke(); }
  x.save(); x.translate(X(player.pos.x), Y(player.pos.z)); x.rotate(-yaw + Math.PI); x.fillStyle = '#fff'; x.strokeStyle = '#2b1424'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(0, -7); x.lineTo(5, 5); x.lineTo(0, 2); x.lineTo(-5, 5); x.closePath(); x.fill(); x.stroke(); x.restore();
  x.restore(); const vg = x.createRadialGradient(S2 / 2, S2 / 2, S2 * .3, S2 / 2, S2 / 2, S2 / 2); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(40,20,5,.55)'); x.fillStyle = vg; x.beginPath(); x.arc(S2 / 2, S2 / 2, S2 / 2 - 1, 0, 7); x.fill();
}
function renderObjs() {
  const el = $('objs'); if (!el) return; const O = FR.o, tw = O.tw.filter(p => p < 0).length, tp = Math.max(0, ...O.tw), ch = O.ch.filter(s => s === 2).length, lr = O.lr.filter(s => s === 2).length, W = O.wg;
  const wtxt = W.s === 3 ? 'entregue' : W.s === 2 ? `destruída, outra em ${Math.ceil(W.resp)} s` : W.s === 1 ? `em movimento (${Math.max(0, Math.round(W.hp / W.max * 100))}%)` : 'esperando alguém por perto';
  el.innerHTML = `<b>Objetivos</b><div class="${tw === 3 ? 'ok' : ''}">Torres de vigia ${tw}/3${tp > 0 ? ` · ${Math.round(tp / 20 * 100)}%` : ''}</div><div class="${ch === 3 ? 'ok' : ''}">Baús amaldiçoados ${ch}/3</div><div class="${W.s === 3 ? 'ok' : ''}">Carroça: ${wtxt}</div><div>Procurados ${FR.wantedN - O.wanted.length}/${FR.wantedN}</div><div class="${lr === 3 ? 'ok' : ''}">Chefes nos covis ${lr}/3</div>${O.fin ? `<div class="fin">${O.fin === 3 ? 'Arauto derrotado' : 'Derrote o Arauto na cidade!'}</div>` : ''}`;
}
/* ---------- sincronização ---------- */
function frSnap() { const O = FR.o; return [Math.round(FR.t), Math.round(FR.threat * 100), O.tw.map(v => Math.round(v * 10) / 10), O.ch, [Math.round(O.wg.x * 10) / 10, Math.round(O.wg.z * 10) / 10, Math.round(O.wg.hp), O.wg.max, O.wg.s, Math.round(O.wg.resp)], O.lr, O.fin, O.wanted, FR.wantedN, window.erSnap ? erSnap() : null]; }
function frApply(F) {
  if (!FR.on || !FR.o || !Array.isArray(F)) return; const O = FR.o; FR.t = F[0]; FR.threat = F[1] / 100; O.tw = F[2]; O.ch = F[3];
  const w = F[4]; Object.assign(O.wg, { x: w[0], z: w[1], hp: w[2], max: w[3], s: w[4], resp: w[5] }); O.lr = F[5]; O.fin = F[6]; O.wanted = F[7] || []; FR.wantedN = F[8] || 0; if (F[9] && window.erApply) erApply(F[9]);
}
