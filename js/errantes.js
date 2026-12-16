/* Poeira Arcana — Fronteira viva (fiel ao mapa conceitual): novos distritos, chefes errantes e missões no mapa.
   Distritos novos: Forte Abandonado (oeste), Desfiladeiro do Trovão (nordeste, com raios), Oásis Envenenado (sudeste)
   e a Ferrovia por onde passa o Trem Fantasma.
   Chefes errantes: de tempos em tempos um chefe surge num ponto aleatório do mapa e caça os jogadores
   (Cascavel de Cristal, Pistoleiro em Chamas ou Bruxa Errante). Aparece com caveira vermelha no minimapa.
   Missões: Mistérios (?) que revelam emboscadas, tesouros ou chamam um errante, e as Cargas do Trem Fantasma.
   Quem roda a partida decide tudo; os outros recebem o estado no retrato do mundo (campo F[9]).
   Script clássico: compartilha o escopo global com os demais arquivos de js/ (ordem definida em js/boot.js). */
Object.assign(FDIST, {
  forte: { x: -54, z: -30, r: 16, n: 'Forte Abandonado' }, trov: { x: 46, z: -50, r: 20, n: 'Desfiladeiro do Trovão' }, oasis: { x: 40, z: 50, r: 16, n: 'Oásis Envenenado' }
});
Object.assign(FPOOL, { forte: ['rogue', 'rogue', 'warrior', 'minion', 'mage'], trov: ['warrior', 'mage', 'vulture', 'rogue', 'minion'], oasis: ['scorpion', 'ghost', 'minion', 'scorpion', 'mage'] });
frRegion = function (x, z) { for (const k of ['cem', 'mine', 'xer', 'forte', 'trov', 'oasis']) { const D = FDIST[k]; if (Math.hypot(x - D.x, z - D.z) < D.r + 6) return k === 'xer' ? 'canyon' : k; } return Math.hypot(x, z) < 18 ? 'town' : 'canyon'; };
const RAIL_Z = 27, RAIL_X = 76, TRAIN_V = 16, TRAIN_L = 19;
const FMYST = [{ x: 53, z: -57, n: 'Ponte do Trovão' }, { x: 50, z: 57, n: 'Círculo de Pedras' }, { x: -54, z: -30, n: 'Pátio do Forte' }];
const POOL = { x: 40, z: 50, r: 8 };
const ER = { boss: 0, kind: '', next: 50, kills: 0, myst: [0, 0, 0], mystE: [null, null, null], cargo: [], cargoN: 0, train: { t0: -999, dir: 1, next: 30 }, lzT: 2, ptT: 0, warned: false, objs: null };
window.ER = ER;

/* ================= Cascavel de Cristal (montada por código, sem modelo rigado) ================= */
TYPES.cascavel = { name: 'Cascavel de Cristal', make: makeSnake, bossAI: snakeAI, scale: 1, hp: 2400, speed: 5.2, dmg: 26, range: 7, boss: true, chest: 3.6, rad: 3.4, pts: 2200, killMsg: 'Cascavel de Cristal destruída!' };
TNAME.cascavel = 'Cascavel';
let _snk = null;
const SNK = 1.8; /* escala da cascavel: a cabeça empinada passa dos 6 m, como na arte */
function snakeKit() {
  if (_snk) return _snk;
  const crys = new THREE.MeshStandardMaterial({ color: new THREE.Color('#9a6cff'), emissive: new THREE.Color('#7a3dff'), emissiveIntensity: 1.5, roughness: .08, metalness: .1, transparent: true, opacity: .9, flatShading: true, envMapIntensity: 2.4 });
  const crysG = new THREE.OctahedronGeometry(1, 0); crysG.scale(.42, 1, .42); crysG.translate(0, .8, 0);
  const noisy = (g, k) => { const p = g.attributes.position, s = Math.random() * 9; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 1 + k * Math.sin(x * 9 + z * 7 + s) + k * .8 * Math.cos(y * 11 + s); p.setXYZ(i, x * n, y * n, z * n); } g.computeVertexNormals(); return g; };
  const segG = noisy(new THREE.IcosahedronGeometry(1, 2), .035), facetG = noisy(new THREE.IcosahedronGeometry(1, 2), .05);
  const rockG = noisy(new THREE.DodecahedronGeometry(1, 0), .12), rockM = toon('#6a4a38', { grain: .9, scale: 3, flatShading: true });
  return (_snk = { crys, crysG, segG, facetG, rockG, rockM, fang: new THREE.ConeGeometry(.09, .55, 6), eyeM: new THREE.MeshBasicMaterial({ color: HDR(2.4, 1.1, 3.6) }), mouthM: new THREE.MeshBasicMaterial({ color: HDR(1.5, .5, 2.8) }) });
}
function makeSnake(type) {
  const T = TYPES[type], K = snakeKit(), root = new THREE.Group(), head = new THREE.Group(); root.add(head);
  /* escamas claras de quartzo, facetadas; barriga mais escura; o roxo vem dos cristais */
  const scaleM = toon('#f2eef6', { rough: .14, metal: .3, grain: .3, scale: 4, local: true, sat: 1, flatShading: true, envMapIntensity: 2 }), bellyM = toon('#b6a8c4', { rough: .3, metal: .25, grain: .4, scale: 5, local: true, sat: 1, flatShading: true }), mats = [scaleM, bellyM];
  /* cabeça: crânio alongado, mandíbula que abre, boca acesa de roxo, presas e crista de cristal */
  mk(K.facetG, scaleM, head, 0, 0, .35, { s: [1.05, .72, 1.5], ol: false });
  mk(K.facetG, scaleM, head, 0, -.05, 1.45, { s: [.75, .42, .95], ol: false });
  [-1, 1].forEach(sd => mk(K.facetG, scaleM, head, sd * .55, .32, .9, { s: [.32, .22, .55], rz: sd * .4, ol: false }));
  const mouth = new THREE.Mesh(K.segG, K.mouthM); mouth.position.set(0, -.3, 1.05); mouth.scale.set(.6, .22, .95); head.add(mouth);
  const mglow = glowSprite([1.6, .5, 3], 2.4); mglow.position.set(0, -.35, 1.5); mglow.material.opacity = 0; head.add(mglow);
  const jaw = new THREE.Group(); jaw.position.set(0, -.3, .5); head.add(jaw); mk(K.facetG, bellyM, jaw, 0, -.12, .75, { s: [.72, .26, 1.1], ol: false });
  const fM = new THREE.MeshStandardMaterial({ color: '#f4eee4', roughness: .3 });
  [-1, 1].forEach(sd => { const f = mk(K.fang, fM, head, sd * .38, -.42, 1.75, { rx: Math.PI, ol: false }); f.scale.setScalar(1.4);
    for (let k = 0; k < 5; k++) { mk(K.fang, fM, jaw, sd * (.2 + k * .07), .1, 1.6 - k * .22, { ol: false, s: .5 }); mk(K.fang, fM, head, sd * (.24 + k * .07), -.38, 1.55 - k * .22, { rx: Math.PI, ol: false, s: .45 }); } });
  [-1, 1].forEach(sd => { const ey = new THREE.Mesh(new THREE.SphereGeometry(.13, 10, 8), K.eyeM); ey.position.set(sd * .55, .28, 1.05); head.add(ey); const gl = glowSprite([2, .8, 3.4], 1.6); gl.position.copy(ey.position); head.add(gl); });
  for (let k = 0; k < 9; k++) { const c = new THREE.Mesh(K.crysG, K.crys); c.position.set(k < 2 ? 0 : rand(-.4, .4), .45, 1.1 - k * .3); c.rotation.set(-.9 - k * .05, 0, rand(-.6, .6)); c.scale.setScalar(.6 + (k < 4 ? .45 : 0) - k * .03); head.add(c); }
  const tongue = new THREE.Group(); tongue.position.set(0, .05, 1.2); jaw.add(tongue); const tM = new THREE.MeshBasicMaterial({ color: HDR(1.6, .5, 2.6) });
  mk(new THREE.CylinderGeometry(.035, .025, 1, 5), tM, tongue, 0, 0, .5, { rx: Math.PI / 2, ol: false, shadow: false }); [-1, 1].forEach(sd => mk(new THREE.CylinderGeometry(.025, .01, .4, 4), tM, tongue, sd * .08, 0, 1.12, { rx: Math.PI / 2, rz: sd * .5, ol: false, shadow: false }));
  const hglow = glowSprite([1.4, .5, 2.6], 7); hglow.material.opacity = .3; head.add(hglow);
  head.scale.setScalar(SNK); head.position.y = 5;
  /* corpo: 30 gomos facetados que seguem o rastro da cabeça, cristais roxos nas costas e o chocalho na ponta */
  const N = 30, bodyG = new THREE.Group(), segs = [];
  for (let i = 0; i < N; i++) {
    const u = i / (N - 1), r = (.22 + .95 * Math.pow(1 - u, .55)) * SNK, m = new THREE.Mesh(i % 2 ? K.segG : K.facetG, i % 4 === 2 ? bellyM : scaleM); m.castShadow = true; m.scale.set(r, r * .82, r * 1.35); bodyG.add(m);
    if (i > 0 && i < N - 4) for (let k = 0; k < (i < 14 ? 3 : i % 2 ? 1 : 2); k++) { const c = new THREE.Mesh(K.crysG, K.crys); c.position.set(k ? rand(-.45, .45) : 0, .62, rand(-.4, .4)); c.rotation.set(rand(-.6, .2), rand(0, 6), (k ? Math.sign(c.position.x) : 0) * rand(.2, .7)); c.scale.setScalar(rand(.5, .95) * (1.25 - u * .7) * (k ? .75 : 1)); m.add(c); }
    segs.push({ m, r });
  }
  const rattle = new THREE.Group(); bodyG.add(rattle); const rM = toon('#c7a46e', { rough: .5, grain: .4, local: true, scale: 8, flatShading: true }); mats.push(rM);
  for (let k = 0; k < 6; k++) mk(K.facetG, rM, rattle, 0, 0, -k * .3 * SNK, { s: [(.3 - k * .03) * SNK, (.22 - k * .02) * SNK, .22 * SNK], ol: false });
  scene.add(bodyG);
  const hp = Math.round(T.hp * (1 + wave * .05));
  return {
    type, T, root, mixer: { update() { }, timeScale: 1, stopAllAction() { } }, acts: {}, cur: null, mats, hp, maxHp: hp, s: 1, burn: 0, charged: 0, chill: 0, frozen: 0, stun: 0, oil: 0, root2: 0,
    kv: new V3(), atk: 2, shootT: 4, st: 'spawn', stT: 1.4, flash: 0, dotAcc: 0, dead: false, dying: 0, ice: null, ward: null, wardRing: null, strafe: 1, hitT: 0,
    snake: { head, jaw, tongue, mglow, bodyG, segs, rattle, trail: [], headY: 1, burrow: 1, jawK: 0, act: 'emerge', actT: 1.6, biteCd: 2, spikeCd: 5, burCd: 9, way: null, shat: false, dustT: 0 }
  };
}
/* pose do corpo (roda em todas as telas): cada gomo fica a uma distância fixa da cabeça ao longo do rastro;
   o pescoço empina a cabeça e a cauda "nada" na areia em ondas que entram e saem do chão */
function snakePose(e, dt) {
  const S = e.snake, hp = e.root.position, tr = S.trail;
  if (!tr.length) { const f = new V3(Math.sin(e.root.rotation.y), 0, Math.cos(e.root.rotation.y)); for (let k = 0; k < 160; k++) tr.push({ x: hp.x - f.x * k * .3, z: hp.z - f.z * k * .3 }); }
  if (Math.hypot(hp.x - tr[0].x, hp.z - tr[0].z) > .3) { tr.unshift({ x: hp.x, z: hp.z }); if (tr.length > 200) tr.pop(); }
  const B = 11 * S.burrow, gap = .66 * SNK, NK = 10; let acc = 0, j = 0, px = hp.x, pz = hp.z, want = 0;
  for (const m of e.mats.slice(0, 2)) m.emissive.setRGB(Math.max(m.emissive.r, .07), Math.max(m.emissive.g, .03), Math.max(m.emissive.b, .16));
  S.dustT -= dt; const dust = S.dustT <= 0 && S.burrow < .9; if (dust) S.dustT = .12;
  for (let i = 0; i < S.segs.length; i++) {
    want += i ? gap * (.5 + .5 * S.segs[i].r / S.segs[0].r) : .9 * SNK;
    while (j < tr.length) { const q = tr[j], d = Math.hypot(q.x - px, q.z - pz); if (acc + d >= want) { const k = (want - acc) / (d || 1); px += (q.x - px) * k; pz += (q.z - pz) * k; acc = want; break; } acc += d; px = q.x; pz = q.z; j++; }
    const sg = S.segs[i], u = i / S.segs.length, nk = Math.max(0, 1 - i / NK), lift = nk * nk * (3 - 2 * nk) * (S.headY - .9 * SNK);
    const q = tr[Math.min(tr.length - 1, j)], dx = px - (q ? q.x : px - 1), dz = pz - (q ? q.z : pz), L = Math.hypot(dx, dz) || 1, w = Math.sin(time * 3.4 - i * .5) * .45 * SNK * Math.min(1, u * 3);
    const hump = i > NK ? Math.sin(i * .42 - time * 2.2) * sg.r * 1.25 - sg.r * .55 : 0, y = sg.r * .78 + lift + hump - B;
    sg.m.position.set(px - dz / L * w, y, pz + dx / L * w); sg.m.visible = y > -sg.r * 1.1;
    if (dust && i > NK && Math.abs(y) < sg.r * .5 && Math.random() < .35) smoke.emit(sg.m.position.x + rand(-1, 1), .3, sg.m.position.z + rand(-1, 1), rand(-1, 1), rand(.6, 1.6), rand(-1, 1), [.74, .56, .4], rand(1.6, 2.6), 1.3, { tile: 2, a: .45, grow: 1.5 });
  }
  for (let i = 0; i < S.segs.length; i++) { const a = S.segs[i].m, b = i ? S.segs[i - 1].m.position : e.root.position.clone().setY(S.headY - B); a.lookAt(b.x, b.y, b.z); }
  const last = S.segs[S.segs.length - 1].m; S.rattle.position.copy(last.position); S.rattle.quaternion.copy(last.quaternion); S.rattle.rotation.z += Math.sin(time * 40) * .2; S.rattle.visible = last.visible;
  S.head.position.y = S.headY - B; S.head.rotation.x = -S.jawK * .35 + Math.max(0, 2.4 - S.headY) * .12; S.jaw.rotation.x = S.jawK * .85;
  S.tongue.scale.z = S.jawK > .3 ? .2 : .4 + Math.max(0, Math.sin(time * 9)) * .9; S.mglow.material.opacity = S.jawK * .9;
  e.root.visible = S.burrow < .97;
}
/* erupção: cristais brotam do chão em volta, pedras voam e sobe a poeira */
function snakeErupt(p, big) {
  if (NET.host) bcast({ t: 'erfx', k: 'e', p: [r2(p.x), r2(p.z)], b: big ? 1 : 0 });
  const K = snakeKit(), n = big ? 11 : 7;
  for (let k = 0; k < n; k++) { const a = k / n * 6.283 + rand(-.25, .25), d = rand(3, big ? 8 : 6); crystalSpike(new V3(p.x + Math.cos(a) * d, 0, p.z + Math.sin(a) * d), 0, rand(1.2, 2)); }
  const rocks = []; for (let k = 0; k < (big ? 22 : 12); k++) { const m = new THREE.Mesh(K.rockG, K.rockM), a = rand(0, 6.283), sp = rand(4, 11); m.position.set(p.x + Math.cos(a) * rand(0, 2.5), rand(.5, 2), p.z + Math.sin(a) * rand(0, 2.5)); m.scale.setScalar(rand(.25, .75)); m.castShadow = true; scene.add(m); rocks.push({ m, v: new V3(Math.cos(a) * sp, rand(9, 19), Math.sin(a) * sp), w: new V3(rand(-6, 6), rand(-6, 6), rand(-6, 6)) }); }
  ER.fx.push({ t: 0, update(dt) { this.t += dt; for (const r of rocks) { if (r.m.position.y > r.m.scale.x * .6 || r.v.y > 0) { r.v.y -= 26 * dt; r.m.position.addScaledVector(r.v, dt); r.m.rotation.x += r.w.x * dt; r.m.rotation.y += r.w.y * dt; } else { r.m.position.y = r.m.scale.x * .6; r.v.set(0, 0, 0); } if (this.t > 3) r.m.scale.multiplyScalar(1 - dt * 2); } return this.t < 4.2; }, remove() { rocks.forEach(r => { scene.remove(r.m); }); } });
  puff(p.clone().setY(.6), big ? 34 : 20, [.72, .54, .38], big ? 12 : 8, 2.8, 2.2, { up: 4, a: .6 });
  for (let k = 0; k < 18; k++) { const a = rand(0, 6.283); smoke.emit(p.x + Math.cos(a) * 2, .5, p.z + Math.sin(a) * 2, Math.cos(a) * rand(4, 9), rand(2, 6), Math.sin(a) * rand(4, 9), [.7, .52, .36], rand(2.5, 4), 2, { tile: 2, a: .55, grow: 2 }); }
  burst(add, p.clone().setY(1.5), 40, [2, .9, 3.4], 10, .35, .7, { tile: 3, up: 8, gr: -12 }); flashL(p, [2, .9, 3.4], 60, 20); shake += big ? .8 : .5; sfx('boom'); samp('glass', .7, .7);
}
function snakeAI(e, dt, dist, dx, dz, face, slow) {
  const S = e.snake, r = e.root, rage = e.hp < e.maxHp * .5, sp = e.T.speed * slow * (rage ? 1.2 : 1);
  S.biteCd -= dt; S.spikeCd -= dt; S.burCd -= dt;
  const toHead = (y, k) => { S.headY += (y - S.headY) * Math.min(1, dt * k); };
  if (S.act === 'emerge') { if (!S.erupted) { S.erupted = true; snakeErupt(r.position, true); } face(); if (S.burrow > .3) S.trail.length = 0; S.actT -= dt; S.burrow = Math.max(0, S.burrow - dt * 1.3); toHead(6.4, 3); S.jawK = Math.min(1, S.jawK + dt * 2); if (S.actT <= 0) { S.act = null; S.jawK = 0; } return; }
  if (S.act === 'bite') {
    S.actT -= dt;
    if (S.ph === 0) { face(); toHead(7, 5); S.jawK = Math.min(1, S.jawK + dt * 3); if (S.actT <= .45) { S.ph = 1; e.kv.set(dx / dist * 22, 0, dz / dist * 22); samp('slice', .5, .6); sfx('swish'); } }
    else { toHead(2, 10); if (!S.hit && S.actT < .3) { S.hit = true; const f = new V3(Math.sin(r.rotation.y), 0, Math.cos(r.rotation.y)), p = r.position.clone().addScaledVector(f, 3.6); hurtArea(p, 3.4, e.T.dmg * (rage ? 1.25 : 1), 99); shock(p.setY(.2), [2, .9, 3.4], 3, .3, 'ring'); shake += .25; samp('bone', .7, .6); } S.jawK = Math.max(0, S.jawK - dt * 3); }
    if (S.actT <= 0) { S.act = null; S.biteCd = rage ? 2 : 3; } return;
  }
  if (S.act === 'spikes') {
    S.actT -= dt; face(); toHead(5.4, 4); S.jawK = .6; S.rattle.rotation.x = Math.sin(time * 60) * .3;
    if (S.actT <= 0) { S.act = null; S.jawK = 0; S.spikeCd = rage ? 5 : 7; } return;
  }
  if (S.act === 'burrow') {
    S.actT -= dt;
    if (S.ph === 0) { S.burrow = Math.min(1, S.burrow + dt * 1.4); toHead(1.5, 3); if (Math.random() < dt * 30) puff(r.position.clone().setY(.3), 1, [.7, .52, .38], 4, 1.6, 1, { a: .6 }); if (S.burrow >= 1) { S.ph = 1; S.actT = 1.6; S.goal = e.tp ? e.tp.clone() : player.pos.clone(); eTele(S.goal, 4.2, 1.5, () => { }); } }
    else if (S.ph === 1) { const gx = S.goal.x - r.position.x, gz = S.goal.z - r.position.z, d = Math.hypot(gx, gz); if (d > .3) { const st = Math.min(d, 15 * dt); r.position.x += gx / d * st; r.position.z += gz / d * st; r.rotation.y = Math.atan2(gx, gz); }
      if (Math.random() < dt * 40) { const a = Math.random() * 6.283; smoke.emit(r.position.x + Math.cos(a) * rand(.5, 1.6), .25, r.position.z + Math.sin(a) * rand(.5, 1.6), Math.cos(a) * 2, rand(1, 3), Math.sin(a) * 2, [.72, .55, .4], rand(1, 1.8), 1, { tile: 2, a: .6, grow: 1.6 }); }
      if (S.actT <= 0) { S.ph = 2; S.actT = 1.1; const p = r.position.clone(); hurtArea(p, 4.6, e.T.dmg * 1.3, 99); shock(p.clone().setY(.2), [2.2, 1, 3.4], 7, .45, 'ring'); snakeErupt(p, false);
        for (const o of within(p, 4.5)) if (o !== e) { hit(o, 30, '#b07bff'); o.kv.add(o.root.position.clone().sub(p).setY(0).setLength(14)); } } }
    else { S.burrow = Math.max(0, S.burrow - dt * 2.4); toHead(6.6, 6); S.jawK = .9; if (S.actT <= 0) { S.act = null; S.jawK = 0; S.burCd = rage ? 8 : 12; } }
    return;
  }
  /* escolher */
  if (dist > 42) { /* longe de todos: vaga pelo mapa */
    if (!S.way || Math.hypot(S.way.x - r.position.x, S.way.z - r.position.z) < 4) { const ks = Object.keys(FDIST), D = FDIST[pick(ks)]; S.way = { x: D.x + rand(-6, 6), z: D.z + rand(-6, 6) }; }
    const gx = S.way.x - r.position.x, gz = S.way.z - r.position.z, d = Math.hypot(gx, gz) || 1; r.position.x += gx / d * sp * .6 * dt; r.position.z += gz / d * sp * .6 * dt; let a = Math.atan2(gx, gz) - r.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); r.rotation.y += a * Math.min(1, dt * 2); toHead(3.6, 2); return;
  }
  if (S.burCd <= 0 && dist > 9) { S.act = 'burrow'; S.ph = 0; S.actT = 9; samp('mine', .8, .6); return; }
  if (S.spikeCd <= 0 && dist < 26) {
    S.act = 'spikes'; S.actT = 1.3; samp('bone', .8, 1.8); const tp = e.tp || player.pos, n = rage ? 8 : 6;
    for (let k = 0; k < n; k++) { const a = k / n * 6.283 + rand(-.3, .3), d = k ? rand(2, 7) : 0, p = new V3(tp.x + Math.cos(a) * d, 0, tp.z + Math.sin(a) * d); eTele(p, 1.8, .9 + k * .06, () => crystalSpike(p, e.T.dmg * .7)); }
    return;
  }
  if (dist < 10 && S.biteCd <= 0) { S.act = 'bite'; S.ph = 0; S.actT = 1.05; S.hit = false; return; }
  if (dist > 6.5) { face(); r.position.x += dx / dist * sp * dt; r.position.z += dz / dist * sp * dt; toHead(4.4, 3); }
  else { face(); toHead(5.2, 3); }
}
function crystalSpike(p, dmg, sz = 1) {
  const K = snakeKit(), g = new THREE.Group(); g.position.copy(p); scene.add(g); const cs = [];
  for (let k = 0; k < 6; k++) { const c = new THREE.Mesh(K.crysG, K.crys); c.position.set(rand(-.7, .7) * sz, -.2, rand(-.7, .7) * sz); c.rotation.set(rand(-.45, .45), rand(0, 6), rand(-.45, .45)); c.userData.s = (k ? rand(.8, 1.4) : 2.2) * sz; c.scale.setScalar(.01); g.add(c); cs.push(c); }
  if (dmg) { hurtArea(p, 1.9, dmg, 99); if (NET.host) bcast({ t: 'erfx', k: 's', p: [r2(p.x), r2(p.z)] }); } burst(add, p.clone().setY(.8), 24, [2, .9, 3.4], 7, .3, .5, { tile: 3, up: 5, gr: -10 }); puff(p.clone().setY(.3), 6, [.66, .5, .38], 4, 1.4, 1, { a: .55 }); samp('glass', .5, .8);
  if (dmg) for (const o of within(p, 2)) if (!o.T.boss) hit(o, 20, '#b07bff');
  const life = dmg ? 1.6 : 2.6; ER.fx.push({ t: 0, update(dt) { this.t += dt; const u = this.t < .15 ? this.t / .15 : this.t > life ? Math.max(0, 1 - (this.t - life) / .3) : 1; cs.forEach(c => c.scale.setScalar(Math.max(.01, c.userData.s * u))); return this.t < life + .3; }, remove() { scene.remove(g); } });
}
ER.fx = [];

/* ================= ganchos no motor de inimigos ================= */
{ const _me = makeEnemy; makeEnemy = function (type) { const T = TYPES[type]; if (T && T.make) return T.make(type); return _me.apply(this, arguments); }; }

/* ================= cenário dos distritos novos ================= */
{ const _fd = frDecor; frDecor = function (G, cols, hazards) { const o = _fd.apply(this, arguments); try { ER.objs = erDecor(G, cols); } catch (err) { console.error(err); } return o; }; }
function erDecor(G, cols) {
  const col = (x, z, r) => cols.push({ x, z, r }), rr = rand;
  const alpha = canvasTex(128, 128, (c, w) => { const g = c.createRadialGradient(64, 64, 8, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(.7, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); });
  const overlay = (x, z, r, hex, a, sx = 1) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 48).rotateX(-Math.PI / 2), toon(hex, { transparent: true, alphaMap: alpha, opacity: a, depthWrite: false })); m.scale.x = sx; m.position.set(x, .035, z); m.receiveShadow = true; m.renderOrder = 1; G.add(m); return m; };
  const inst = (geo, mat, list, shadow = true) => { const im = new THREE.InstancedMesh(geo, mat, list.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(); list.forEach((t, i) => { q.setFromEuler(new THREE.Euler(t.rx || 0, t.ry || 0, t.rz || 0)); m4.compose(new V3(t.x, t.y || 0, t.z), q, new V3(...(t.s || [1, 1, 1]))); im.setMatrixAt(i, m4); }); im.castShadow = shadow; im.receiveShadow = true; G.add(im); return im; };
  const rockG = []; for (let v = 0; v < 4; v++) { const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position, s = rr(0, 50); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 1 + .2 * Math.sin(x * 3.1 + s) * Math.cos(y * 2.7 + s * .7) + .1 * Math.sin(z * 5.3 + y * 4.1 + s); p.setXYZ(i, x * n, y * n, z * n); } g.computeVertexNormals(); rockG.push(g); }
  const wood = toon('#7a4e30', { grain: .7, scale: 3 }), woodD = toon('#4e3220', { grain: .7, scale: 3 }), woodG = toon('#8a7a66', { grain: .8, scale: 3 }), iron = toon('#3a3634', { metal: .6, rough: .5 }), stone = toon('#8a8478', { grain: .8, scale: 2 });
  const deadT = toon('#3a2e26', { grain: .6, scale: 4 });
  const deadTree = (x, z, h) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rr(0, 6); G.add(g); mk(new THREE.CylinderGeometry(.14, .3, h, 6), deadT, g, 0, h / 2, 0, { ol: false }); for (let k = 0; k < 4; k++) { const b = new THREE.Group(); b.position.y = h * rr(.45, .9); b.rotation.set(rr(-.3, .3), k * 1.6 + rr(0, .6), 0); g.add(b); mk(new THREE.CylinderGeometry(.04, .1, h * .45, 5), deadT, b, 0, h * .2, h * .1, { rx: .8, ol: false }); } col(x, z, .4); };

  /* ---- Forte Abandonado ---- */
  { const D = FDIST.forte; overlay(D.x, D.z, 22, '#6e5038', .7); const W = 12, Dd = 10, posts = [], tips = [];
    const edge = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / .52); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; if (x0 === x1 && x0 > 0 && Math.abs(z) < 3.2) continue; const h = rr(2.8, 3.5) * (Math.random() < .08 ? .45 : 1); posts.push({ x: D.x + x, z: D.z + z, y: h / 2, s: [1, h, 1], rz: rr(-.04, .04) }); tips.push({ x: D.x + x, z: D.z + z, y: h + .2, s: [1, 1, 1] }); } };
    edge(-W, -Dd, W, -Dd); edge(-W, Dd, W, Dd); edge(-W, -Dd, -W, Dd); edge(W, -Dd, W, Dd);
    inst(new THREE.CylinderGeometry(.22, .26, 1, 7), woodG, posts); inst(new THREE.ConeGeometry(.24, .5, 7), woodG, tips);
    for (let x = -W; x <= W; x += 1.5) { col(D.x + x, D.z - Dd, .8); col(D.x + x, D.z + Dd, .8); } for (let z = -Dd; z <= Dd; z += 1.5) { col(D.x - W, D.z + z, .8); if (Math.abs(z) > 3.2) col(D.x + W, D.z + z, .8); }
    [[-W, -Dd], [-W, Dd], [W, -Dd]].forEach(([x, z]) => { const g = new THREE.Group(); g.position.set(D.x + x, 0, D.z + z); G.add(g); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => mk(new THREE.CylinderGeometry(.15, .18, 5.6, 6), woodD, g, a * 1.1, 2.8, b * 1.1, { ol: false }));
      mk(new THREE.BoxGeometry(3, .25, 3), wood, g, 0, 5.2, 0, { ol: false }); [[0, 1.45, 3, .1], [0, -1.45, 3, .1], [1.45, 0, .1, 3], [-1.45, 0, .1, 3]].forEach(([px, pz, sx, sz]) => mk(new THREE.BoxGeometry(sx, .9, sz), woodG, g, px, 5.8, pz, { ol: false }));
      mk(new THREE.ConeGeometry(2.4, 1.5, 4), woodD, g, 0, 7.2, 0, { ry: .785, ol: false }); col(D.x + x, D.z + z, 1.8); });
    [[-6, -5, 0], [-6, 5, Math.PI]].forEach(([x, z, ry]) => { const g = new THREE.Group(); g.position.set(D.x + x, 0, D.z + z); g.rotation.y = ry; G.add(g); mk(new THREE.BoxGeometry(6, 3.2, 3.6), wood, g, 0, 1.6, 0, { ol: false }); const roof = mk(new THREE.CylinderGeometry(2.3, 2.3, 6.4, 3, 1), woodD, g, 0, 3.6, 0, { rz: Math.PI / 2, ol: false }); roof.scale.set(1, 1, .9);
      mk(new THREE.BoxGeometry(1.1, 2, .1), toon('#1a120c'), g, 1, 1, 1.82, { ol: false }); [-1.6, 2.4].forEach(wx => mk(new THREE.BoxGeometry(.8, .6, .1), toon('#ffcf7a', { emissive: new THREE.Color(.5, .3, .08) }), g, wx, 1.9, 1.82, { ol: false })); col(D.x + x - 1.6, D.z + z, 2); col(D.x + x + 1.6, D.z + z, 2); });
    const pt = canvasTex(256, 320, (x, w, h) => { x.fillStyle = '#d8c39a'; x.fillRect(0, 0, w, h); for (let i = 0; i < 300; i++) { x.fillStyle = `rgba(90,60,30,${Math.random() * .08})`; x.fillRect(Math.random() * w, Math.random() * h, 6, 6); } x.fillStyle = '#3a2412'; x.textAlign = 'center'; x.font = 'bold 44px Cinzel, serif'; x.fillText('PROCURADO', w / 2, 58); x.beginPath(); x.ellipse(w / 2, 150, 54, 62, 0, 0, 7); x.fill(); x.fillRect(w / 2 - 95, 92, 190, 14); x.fillRect(w / 2 - 50, 62, 100, 36); x.font = 'bold 30px Cinzel, serif'; x.fillText('VIVO OU MORTO', w / 2, 250); x.fillText('$ 500', w / 2, 292); });
    const board = new THREE.Group(); board.position.set(D.x + W + 2.5, 0, D.z - 4.6); board.rotation.y = Math.PI / 2; G.add(board); [-1, 1].forEach(sx => mk(new THREE.BoxGeometry(.18, 2.6, .18), woodD, board, sx * .9, 1.3, 0, { ol: false })); mk(new THREE.BoxGeometry(2.2, 1.6, .1), wood, board, 0, 1.9, 0, { ol: false });
    const pm = new THREE.Mesh(new THREE.PlaneGeometry(1, 1.25), new THREE.MeshStandardMaterial({ map: pt, roughness: .9 })); pm.position.set(0, 1.9, .07); board.add(pm); col(board.position.x, board.position.z, .8);
    for (let i = 0; i < 6; i++) { const x = D.x + rr(-9, 9), z = D.z + rr(-7, 7); if (Math.hypot(x - D.x, z - D.z) < 3.5) continue; mk(new THREE.CylinderGeometry(.45, .4, 1.1, 12), woodD, G, x, .55, z, { ol: false }); col(x, z, .55); }
  }
  /* ---- Desfiladeiro do Trovão ---- */
  const trov = { crystals: [] };
  { const D = FDIST.trov; overlay(D.x, D.z, 28, '#3a3444', .8); const rk = toon('#5e5460', { grain: .8, scale: .9 }), rk2 = toon('#463e4c', { grain: .8, scale: 1.1 });
    /* agulhas de arenito com camadas (como os paredões da arte), não pedregulhos redondos */
    const spG = []; for (let v = 0; v < 4; v++) { const g = new THREE.CylinderGeometry(1, 1, 1, 11, 14), p = g.attributes.position, s = rr(0, 40), tp = rr(.35, .6); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i) + .5, z = p.getZ(i), a = Math.atan2(z, x), led = 1 + .1 * Math.sin(y * 17 + s) + .06 * Math.sin(y * 41 + s * 2), n = 1 + .13 * Math.sin(a * 3 + s + y * 2) + .07 * Math.sin(a * 7 - s), k = (1 - (1 - tp) * y) * led * n; p.setXYZ(i, x * k, y - .5, z * k); } g.translate(0, .5, 0); g.computeVertexNormals(); spG.push(g); }
    const spM = toon('#8e5c48', { grain: .9, scale: .8, strata: 1 }), spM2 = toon('#6e4a44', { grain: .9, scale: .9, strata: 1 });
    for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283 + rr(-.12, .12), d = rr(14, 25), x = D.x + Math.cos(a) * d, z = D.z + Math.sin(a) * d; if (Math.hypot(x, z) > FR.R - 3 || Math.hypot(x - FMYST[0].x, z - FMYST[0].z) < 7) continue; const h = rr(9, 19), w = rr(2.2, 3.8);
      mk(spG[i % 4], i % 3 ? spM : spM2, G, x, -.3, z, { s: [w, h, w * rr(.8, 1.15)], ry: rr(0, 6), ol: false }); col(x, z, w * .95); if (i % 2) mk(rockG[i % 4], rk2, G, x + rr(-2, 2), .3, z + rr(-2, 2), { s: rr(.8, 1.6), ry: rr(0, 6), ol: false }); }
    /* nuvens de tempestade paradas sobre o desfiladeiro (piscam com os relâmpagos) */
    const cloudT = canvasTex(256, 256, (c, w) => { for (let k = 0; k < 22; k++) { const r = rr(30, 70), x = rr(60, 196), y = rr(70, 180), g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); } });
    trov.clouds = []; for (let i = 0; i < 12; i++) { const m = new THREE.SpriteMaterial({ map: cloudT, color: new THREE.Color('#2e2a3c'), transparent: true, opacity: .9, depthWrite: false }), sp = new THREE.Sprite(m), a = rr(0, 6.283), d = rr(0, 22); sp.position.set(D.x + Math.cos(a) * d, rr(24, 34), D.z + Math.sin(a) * d); sp.scale.set(rr(30, 46), rr(16, 24), 1); G.add(sp); trov.clouds.push({ sp, f: 0, base: sp.position.x }); }
    for (let i = 0; i < 22; i++) { const a = rr(0, 6.283), d = rr(4, 18), x = D.x + Math.cos(a) * d, z = D.z + Math.sin(a) * d; mk(rockG[i % 4], rk2, G, x, .2, z, { s: rr(.4, 1.1), ry: rr(0, 6), ol: false }); }
    /* fenda escura com brilho roxo e a ponte de pedra em arco */
    const crack = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#07050b' })); crack.scale.set(15, 1, 2.2); crack.rotation.y = -.5; crack.position.set(FMYST[0].x - 2, .05, FMYST[0].z + 1); G.add(crack);
    const glow = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: HDR(.6, .25, 1.4), transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false })); glow.scale.set(13, 1, 1.1); glow.rotation.y = -.5; glow.position.copy(crack.position).setY(.07); G.add(glow); trov.glow = glow;
    const arch = mk(new THREE.TorusGeometry(4.2, .7, 8, 20, Math.PI), stone, G, FMYST[0].x - 2, -.4, FMYST[0].z + 1, { ry: -.5 + Math.PI / 2, ol: false }); arch.scale.set(1, .9, 1.6);
    const crM = new THREE.MeshStandardMaterial({ color: '#9a7cff', emissive: new THREE.Color('#6a3cff'), emissiveIntensity: 1.4, roughness: .1, flatShading: true });
    for (let i = 0; i < 10; i++) { const a = rr(0, 6.283), d = rr(6, 20), x = D.x + Math.cos(a) * d, z = D.z + Math.sin(a) * d, g = new THREE.Group(); g.position.set(x, 0, z); G.add(g); for (let k = 0; k < 4; k++) mk(new THREE.OctahedronGeometry(.5, 0), crM, g, rr(-.4, .4), .5, rr(-.4, .4), { s: [rr(.5, .8), rr(1.2, 2.4), rr(.5, .8)], rx: rr(-.4, .4), rz: rr(-.4, .4), ol: false }); trov.crystals.push(g); }
  }
  /* ---- Oásis Envenenado ---- */
  const oasis = {};
  { const D = FDIST.oasis; overlay(D.x, D.z, 22, '#3e4a26', .8); overlay(POOL.x, POOL.z, 12, '#1e2a10', .9);
    const shp = new THREE.Shape(); for (let i = 0; i <= 48; i++) { const a = i / 48 * 6.283, r = POOL.r * (1 + .14 * Math.sin(a * 3 + 1) + .08 * Math.sin(a * 7)); i ? shp.lineTo(Math.cos(a) * r, Math.sin(a) * r) : shp.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    const wm = new THREE.MeshStandardMaterial({ color: '#3d6a16', emissive: new THREE.Color('#5aff2a'), emissiveIntensity: .1, roughness: .06, metalness: .2, transparent: true, opacity: .94 });
    const water = new THREE.Mesh(new THREE.ShapeGeometry(shp, 1).rotateX(-Math.PI / 2), wm); water.position.set(POOL.x, .08, POOL.z); water.receiveShadow = true; G.add(water); oasis.wm = wm;
    const haze = glowSprite([.5, 1.6, .3], 18); haze.position.set(POOL.x, 1.2, POOL.z); haze.material.opacity = .08; G.add(haze);
    for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283 + rr(-.2, .2), d = POOL.r + rr(1.5, 6), x = POOL.x + Math.cos(a) * d, z = POOL.z + Math.sin(a) * d; if (Math.hypot(x, z) > FR.R - 3) continue; deadTree(x, z, rr(3.5, 6)); }
    const reed = toon('#4a5a2a', { grain: .5 }), reeds = []; for (let i = 0; i < 70; i++) { const a = rr(0, 6.283), d = POOL.r + rr(-.6, 1.4); reeds.push({ x: POOL.x + Math.cos(a) * d, z: POOL.z + Math.sin(a) * d, y: .6, s: [1, rr(.8, 1.6), 1], rz: rr(-.25, .25), rx: rr(-.25, .25) }); } inst(new THREE.CylinderGeometry(.025, .04, 1.2, 4), reed, reeds, false);
    const pier = new THREE.Group(); pier.position.set(POOL.x - POOL.r - .5, 0, POOL.z - 2); pier.rotation.y = -.3; G.add(pier); for (let k = 0; k < 7; k++) mk(new THREE.BoxGeometry(.5, .12, 2.2), k % 2 ? woodG : wood, pier, k * .55, .45, 0, { rz: rr(-.04, .04), ol: false }); [-.9, .9].forEach(z => [0, 3].forEach(x => mk(new THREE.CylinderGeometry(.08, .1, 1.2, 6), woodD, pier, x, .2, z, { ol: false })));
    const M = FMYST[1], st = toon('#6e6a62', { grain: .9, scale: 1.6 }); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, x = M.x + Math.cos(a) * 4.2, z = M.z + Math.sin(a) * 4.2, h = rr(1.6, 2.8); mk(new THREE.BoxGeometry(.7, h, .45), st, G, x, h / 2, z, { ry: -a, rz: rr(-.08, .08), ol: false }); col(x, z, .5); }
    const ring = new THREE.Mesh(new THREE.RingGeometry(3.2, 3.6, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: HDR(.6, 2.4, .5), transparent: true, opacity: .45, blending: THREE.AdditiveBlending, depthWrite: false })); ring.position.set(M.x, .07, M.z); G.add(ring); oasis.ring = ring;
  }
  /* ---- Ferrovia ---- */
  { const bed = toon('#5a4a3e', { grain: .9, scale: 2 }), rail = toon('#5c5a5e', { metal: .8, rough: .35 }); mk(new THREE.BoxGeometry(RAIL_X * 2 + 4, .12, 3.4), bed, G, 0, .06, RAIL_Z, { ol: false, shadow: false });
    const sl = []; for (let x = -RAIL_X - 1; x <= RAIL_X + 1; x += 1.15) sl.push({ x, y: .16, z: RAIL_Z, s: [.32, .12, 2.6], ry: rr(-.03, .03) }); inst(new THREE.BoxGeometry(1, 1, 1), woodD, sl);
    [-.72, .72].forEach(o => mk(new THREE.BoxGeometry(RAIL_X * 2 + 2, .14, .12), rail, G, 0, .29, RAIL_Z + o, { ol: false }));
    [-RAIL_X, RAIL_X].forEach(x => { const g = new THREE.Group(); g.position.set(x, 0, RAIL_Z); G.add(g); [-2.6, 2.6].forEach(z => mk(new THREE.BoxGeometry(.6, 6, .6), woodD, g, 0, 3, z, { ol: false })); mk(new THREE.BoxGeometry(.6, .7, 6.4), woodD, g, 0, 6, 0, { ol: false }); const l = glowSprite([.6, 1.6, 3], 3); l.position.set(0, 5.3, 0); g.add(l); col(x, RAIL_Z - 2.6, .5); col(x, RAIL_Z + 2.6, .5); });
  }
  const train = makeTrain(); G.add(train.g);
  /* marcadores de mistério: pedra com runa e brilho */
  const myst = FMYST.map(M => { const g = new THREE.Group(); g.position.set(M.x, 0, M.z); G.add(g); mk(new THREE.BoxGeometry(.9, 1.6, .5), stone, g, 0, .8, 0, { rz: .05, ol: false });
    const q = canvasTex(64, 64, (x, w, h) => { x.fillStyle = '#ffd27a'; x.font = 'bold 50px Cinzel, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = '#ff9a3d'; x.shadowBlur = 8; x.fillText('?', w / 2, h / 2 + 3); });
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: q, color: HDR(2.2, 1.7, .9), transparent: true, depthWrite: false })); sp.scale.setScalar(1.4); sp.position.y = 2.6; g.add(sp); const gl = glowSprite([2, 1.4, .5], 3); gl.position.y = 1.2; gl.material.opacity = .5; g.add(gl); col(M.x, M.z, .7); return { g, sp, gl }; });
  return { trov, oasis, train, myst, cargo: [] };
}
function makeTrain() {
  const g = new THREE.Group(); g.visible = false; const parts = [], wheels = [];
  const body = new THREE.MeshStandardMaterial({ color: '#0b1622', emissive: new THREE.Color(.12, .45, 1.1), emissiveIntensity: .55, roughness: .3, metalness: .8, transparent: true, opacity: .5, depthWrite: false });
  const edge = new THREE.MeshBasicMaterial({ color: HDR(.3, .9, 2.2), transparent: true, opacity: .16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.BackSide });
  const win = new THREE.MeshBasicMaterial({ color: HDR(1.2, 2.4, 3.4) });
  const P = (geo, x, y, z, o = {}) => { const m = mk(geo, body, g, x, y, z, { ...o, ol: false, shadow: false }); const e = new THREE.Mesh(geo, edge); e.scale.setScalar(1.06); m.add(e); parts.push(m); return m; };
  /* locomotiva (frente em +x) */
  P(new THREE.CylinderGeometry(.95, .95, 4.4, 16), 1.6, 1.85, 0, { rz: Math.PI / 2 }); P(new THREE.BoxGeometry(2.4, 2.6, 2.4), -1.4, 2.2, 0); P(new THREE.BoxGeometry(2.8, .25, 2.7), -1.4, 3.6, 0);
  P(new THREE.CylinderGeometry(.32, .45, 1.4, 10), 3, 3.2, 0); P(new THREE.CylinderGeometry(.55, .3, .4, 10), 3, 4, 0); P(new THREE.ConeGeometry(1.2, 1.2, 4), 4.3, .75, 0, { rz: -Math.PI / 2, ry: Math.PI / 4 }); P(new THREE.BoxGeometry(6.8, .4, 2.2), .5, .9, 0);
  [-1.25, 1.25].forEach(z => { const w = new THREE.Mesh(new THREE.BoxGeometry(.7, .6, .05), win); w.position.set(-1.2, 2.6, z); g.add(w); });
  const lamp = glowSprite([1.5, 2.6, 3.4], 3.5); lamp.position.set(4.2, 2.3, 0); g.add(lamp);
  /* vagões */
  [-6.4, -13.2].forEach(cx => { P(new THREE.BoxGeometry(6.2, 2.3, 2.5), cx, 2.05, 0); P(new THREE.BoxGeometry(6.6, .22, 2.8), cx, 3.3, 0); P(new THREE.BoxGeometry(6.4, .35, 2.2), cx, .75, 0);
    for (let k = 0; k < 4; k++) [-1.27, 1.27].forEach(z => { const w = new THREE.Mesh(new THREE.BoxGeometry(.8, .6, .05), win); w.position.set(cx - 2.2 + k * 1.45, 2.3, z); g.add(w); }); });
  for (const cx of [2.6, 1.2, -.4, -4.2, -8.6, -11, -15.4]) [-1.05, 1.05].forEach(z => { const w = P(new THREE.CylinderGeometry(.55, .55, .18, 14), cx, .55, z, { rx: Math.PI / 2 }); wheels.push(w); });
  return { g, body, edge, lamp, wheels };
}

/* ================= chefes errantes ================= */
const ERR_KINDS = [{ type: 'cascavel', w: 3 }, { type: 'boss', elite: 'fogo', n: 'Pistoleiro em Chamas', w: 1.2 }, { type: 'witch', n: 'Bruxa Errante', w: 1 }];
function erSpawnBoss(at, only) {
  let tw = ERR_KINDS.reduce((a, k) => a + k.w, 0), r = Math.random() * tw, K = ERR_KINDS[0]; for (const k of ERR_KINDS) { r -= k.w; if (r <= 0) { K = k; break; } } if (only) K = ERR_KINDS.find(k => k.type === only) || K;
  let q = at, nm = '';
  if (!q) { const ps = frPlayers(), ks = Object.keys(FDIST).sort(() => Math.random() - .5); for (const k of ks) { const D = FDIST[k]; if (ps.every(p => Math.hypot(p.x - D.x, p.z - D.z) > 32)) { q = { x: D.x + rand(-5, 5), z: D.z + rand(-5, 5) }; nm = D.n; break; } } if (!q) { const a = Math.random() * 6.283; q = { x: Math.cos(a) * 55, z: Math.sin(a) * 55 }; } }
  const e = spawnEnemy(K.type, K.elite || null, q); if (!e) return null;
  if (K.n) { e.T = { ...e.T, name: K.n, killMsg: K.n + ' derrotado!' }; boss = e; }
  e.errante = true; ER.boss = e.id; ER.kind = e.T.name; const D = Object.values(FDIST).find(D => Math.hypot(D.x - q.x, D.z - q.z) < D.r + 8);
  frBanner(`Chefe errante: ${e.T.name}${D ? ' surgiu no ' + D.n : ' surgiu na Fronteira'}!`, '#ff5a4a'); return e;
}

/* ================= laço (anfitrião decide; visual em todas as telas) ================= */
function updErrantes(dt) {
  if (!FR.on || !ER.objs) return; const O = ER.objs, host = !NET.guest && state === 'play';
  for (const e of enemies) if (e.snake) snakePose(e, dt);
  for (let i = ER.fx.length - 1; i >= 0; i--) if (!ER.fx[i].update(dt)) { ER.fx[i].remove(); ER.fx.splice(i, 1); }
  for (const e of [...snakesAlive]) if (!enemies.includes(e)) { scene.remove(e.snake.bodyG); snakesAlive.delete(e); }
  for (const e of enemies) if (e.snake && !snakesAlive.has(e)) snakesAlive.add(e);
  for (const e of snakesAlive) if (e.dead && !e.snake.shat) { e.snake.shat = true; for (const s of e.snake.segs) { const p = s.m.getWorldPosition(new V3()); burst(add, p, 6, [2, .9, 3.4], 6, .3, .7, { tile: 3, gr: -10, up: 3 }); } samp('glass', 1, .6); }
  for (const e of snakesAlive) if (e.dead) for (const s of e.snake.segs) s.m.position.y -= dt * .8;
  /* trem fantasma */
  const T = ER.train, tt = FR.t - T.t0, run = tt >= 0 && tt * TRAIN_V < RAIL_X * 2 + TRAIN_L + 6, tr = O.train;
  tr.g.visible = run;
  if (run) {
    const x = T.dir * (-RAIL_X - 3 + tt * TRAIN_V); tr.g.position.set(x, 0, RAIL_Z); tr.g.rotation.y = T.dir > 0 ? 0 : Math.PI; tr.wheels.forEach(w => w.rotation.y += dt * TRAIN_V / .55);
    const fade = Math.min(1, Math.min(RAIL_X + 2 - Math.abs(x), RAIL_X + 2 - Math.abs(x - T.dir * TRAIN_L)) / 8 + .15); tr.body.opacity = .5 * Math.max(0, fade); tr.edge.opacity = .16 * Math.max(0, fade);
    if (Math.random() < .9) { const cx = x + T.dir * 3; smoke.emit(cx, 4.2, RAIL_Z, -T.dir * rand(2, 5), rand(1.5, 3), rand(-.5, .5), [.55, .75, 1], rand(1.2, 2.2), 1.6, { tile: 2, a: .45 * fade, grow: 2 }); }
    if (Math.random() < .7) add.emit(x - T.dir * rand(0, TRAIN_L), rand(.3, 3.5), RAIL_Z + rand(-1.4, 1.4), -T.dir * 3, rand(.2, 1), 0, [.6, 1.6, 3.2], rand(.2, .45), .7, { tile: 1, a: .8 });
    if (host) {
      const x0 = Math.min(x, x - T.dir * TRAIN_L), x1 = Math.max(x, x - T.dir * TRAIN_L), hitP = p => p.x > x0 - .8 && p.x < x1 + .8 && Math.abs(p.z - RAIL_Z) < 2.1 && p.y < 3.5;
      if (hitP(player.pos) && !player.dead) { hurtPlayer(32, new V3(player.pos.x, 0, RAIL_Z)); player.pos.z = RAIL_Z + Math.sign(player.pos.z - RAIL_Z || 1) * 2.8; }
      if (NET.host) for (const rp of remotes) if (!rp.dead && hitP(rp.pos)) netHurt(rp, 32, new V3(rp.pos.x, 0, RAIL_Z));
      for (const e of enemies) if (alive(e) && hitP(e.root.position) && (e.trainT || 0) < time) { e.trainT = time + 1; hit(e, e.T.boss ? 60 : 140, '#9fe8ff', true); if (!e.T.boss) e.kv.set(T.dir * 10, 0, Math.sign(e.root.position.z - RAIL_Z || 1) * 16); }
      if (!T.dropped && Math.abs(x) < 20 && ER.cargo.length < 3) { T.dropped = true; const cx = rand(-30, 30); ER.cargo.push({ x: Math.round(cx), z: RAIL_Z + (Math.random() < .5 ? -3.4 : 3.4), s: 0 }); frBanner('O Trem Fantasma deixou uma carga!', '#9fe8ff'); }
    }
  }
  /* cargas: caixas fantasmas nos trilhos */
  while (O.cargo.length < ER.cargo.length) { const g = new THREE.Group(); mk(new THREE.BoxGeometry(1.4, 1, 1), new THREE.MeshStandardMaterial({ color: '#16304a', emissive: new THREE.Color(.2, .6, 1.4), transparent: true, opacity: .8 }), g, 0, .5, 0, { ol: false }); const gl = glowSprite([.6, 1.6, 3.2], 3); gl.position.y = 1; g.add(gl); FR.W.root.add(g); O.cargo.push(g); }
  ER.cargo.forEach((c, i) => { const g = O.cargo[i]; if (!g) return; g.visible = c.s === 0; g.position.set(c.x, Math.sin(time * 2 + i) * .1, c.z); g.rotation.y += dt;
    if (host && c.s === 0 && frNear(c.x, c.z, 2.4)) { c.s = 1; ER.cargoN++; FR.done++; frBanner('Carga Fantasma recuperada!', '#9fe8ff'); frRelicAll(c.x, c.z + 1.5); gainSouls(12, new V3(c.x, 1, c.z)); } });
  /* oásis: água tóxica */
  O.oasis.wm.emissiveIntensity = .1 + Math.sin(time * 2) * .035; O.oasis.ring.material.opacity = .35 + Math.sin(time * 3) * .12;
  if (Math.random() < dt * 14 && Math.hypot(player.pos.x - POOL.x, player.pos.z - POOL.z) < 45) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * POOL.r * .9; add.emit(POOL.x + Math.cos(a) * r, .15, POOL.z + Math.sin(a) * r, 0, rand(.4, 1.2), 0, [.6, 2.4, .3], rand(.15, .35), .9, { tile: 0, a: .8 }); }
  if (host) { ER.ptT -= dt; if (ER.ptT <= 0) { ER.ptT = .5; const inP = p => Math.hypot(p.x - POOL.x, p.z - POOL.z) < POOL.r * .92 && p.y < .5;
    if (inP(player.pos) && !player.dead) { player.poisonT = Math.max(player.poisonT || 0, 2.5); hurtPlayer(4, null); }
    for (const e of enemies) if (alive(e) && !e.T.flying && inP(e.root.position)) { e.corr = Math.max(e.corr || 0, 2); dot(e, 4, '#b6ff5c'); } } }
  /* desfiladeiro: céu de tempestade e raios */
  { const D = FDIST.trov, w = clamp((D.r + 14 - Math.hypot(player.pos.x - D.x, player.pos.z - D.z)) / 14, 0, 1); if (w > 0) { const tint = FR.W.skyMat.uniforms.tint.value; tint.lerp(_fa.setRGB(.62, .56, .86), w * Math.min(1, dt * 3)); }
    O.trov.glow.material.opacity = .4 + Math.sin(time * 1.7) * .15; if (Math.random() < dt * .5) pick(O.trov.clouds).f = 1; O.trov.clouds.forEach((c, i) => { c.f = Math.max(0, c.f - dt * 3); c.sp.position.x = c.base + Math.sin(time * .05 + i) * 4; c.sp.material.color.setRGB(.18 + c.f * 1.6, .165 + c.f * 1.5, .235 + c.f * 2.4); }); O.trov.crystals.forEach((c, i) => c.rotation.y = Math.sin(time * .5 + i) * .1);
    if (host) { ER.lzT -= dt; if (ER.lzT <= 0) { ER.lzT = rand(2.2, 4.5); const ps = frPlayers().filter(p => Math.hypot(p.x - D.x, p.z - D.z) < D.r + 4); if (ps.length) { const p0 = pick(ps), p = new V3(p0.x + rand(-5, 5), 0, p0.z + rand(-5, 5)); eTele(p, 2.4, 1, () => erStrike(p)); } } } }
  /* mistérios */
  O.myst.forEach((m, i) => { const s = ER.myst[i]; m.g.visible = s !== 2; m.sp.position.y = 2.6 + Math.sin(time * 2 + i) * .15; m.gl.material.opacity = s === 1 ? .6 + Math.sin(time * 10) * .3 : .5; });
  if (host) FMYST.forEach((M, i) => { const s = ER.myst[i];
    if (s === 0 && frNear(M.x, M.z, 3.2)) { const r = Math.random();
      if (r < .4) { ER.myst[i] = 1; frBanner(`Mistério: emboscada no ${M.n}!`, '#c9a6ff'); const pool = FPOOL[frRegion(M.x, M.z)] || FPOOL.canyon; ER.mystE[i] = []; for (let k = 0; k < 4; k++) { const a = k * 1.571, e = frSpawn(pick(pool.filter(t => t !== 'vulture')), { x: M.x + Math.cos(a) * 7, z: M.z + Math.sin(a) * 7 }, k ? null : pick(Object.keys(ELITE))); if (e) { e.frTag = 'm' + i; } } }
      else if (r < .75 || ER.boss) { ER.myst[i] = 2; FR.done++; frBanner(`Mistério: tesouro enterrado no ${M.n}!`, '#ffd27a'); frRelicAll(M.x + 1.5, M.z + 1.5); gainSouls(15, new V3(M.x, 1, M.z)); }
      else { ER.myst[i] = 2; FR.done++; frBanner(`Mistério: algo despertou no ${M.n}...`, '#ff5a4a'); const a = Math.random() * 6.283; erSpawnBoss({ x: M.x + Math.cos(a) * 12, z: M.z + Math.sin(a) * 12 }); } }
    else if (s === 1 && !enemies.some(e => !e.dead && e.frTag === 'm' + i)) { ER.myst[i] = 2; FR.done++; frBanner('Mistério resolvido: relíquia!', '#ffd27a'); frRelicAll(M.x + 1.5, M.z + 1.5); } });
  if (!host) return;
  /* agenda: trem e chefes errantes */
  if (FR.t >= T.next && !run) { T.t0 = FR.t + 5; T.dir = Math.random() < .5 ? 1 : -1; T.next = FR.t + rand(70, 100); T.dropped = false; frBanner('O Trem Fantasma se aproxima!', '#9fe8ff'); erWhistle(); if (NET.host) bcast({ t: 'frmsg', x: 'O Trem Fantasma se aproxima!', c: '#9fe8ff' }); }
  if (ER.boss) { const e = enemyById(ER.boss); if (!e || e.dead) { ER.boss = 0; ER.kills++; FR.done++; ER.next = FR.t + rand(100, 140); frBanner('Chefe errante derrotado!', '#8dff9a'); if (e) { frRelicAll(e.root.position.x + 2, e.root.position.z); gainSouls(30, chest(e)); } setTimeout(() => { if (state === 'play' && FR.on) frPick(); }, 2200); } }
  else if (FR.t >= ER.next && !(FR.o && FR.o.fin === 2)) { ER.next = FR.t + 999; erSpawnBoss(); }
}
const snakesAlive = new Set();
function erStrike(p, fxOnly) {
  if (!fxOnly && NET.host) bcast({ t: 'erfx', k: 'z', p: [r2(p.x), r2(p.z)] });
  if (ER.objs) { let best = null, bd = 1e9; for (const c of ER.objs.trov.clouds) { const d = Math.hypot(c.sp.position.x - p.x, c.sp.position.z - p.z); if (d < bd) { bd = d; best = c; } } if (best) best.f = 1; }
  const top = p.clone().setY(38); bolt(top, p.clone().setY(.2), .32, [1.4, 1.2, 3.6], 7, 18); bolt(top.clone().add(new V3(rand(-4, 4), 0, rand(-4, 4))), p.clone().setY(.2), .25, [1, 1.6, 3.6], 3, 14);
  shock(p.clone().setY(.15), [1.4, 1.2, 3.6], 4, .4, 'ring'); flashL(p, [1.4, 1.2, 3.6], 90, 26); wflash = Math.max(wflash, .18); shake += .3; sfx('volt'); if (AC && !muted) { noise('lowpass', 900, 60, 1.4, .7); tone('sine', 70, 30, 1, .4); }
  burst(add, p.clone().setY(.5), 30, [1.4, 1.6, 3.6], 9, .3, .4, { tile: 1, up: 4 }); decal(p, 1.6); if (fxOnly) return;
  hurtArea(p, 2.4, 18, 99); for (const e of within(p, 2.6)) applyEl(e, 'volt', 30);
}
function erWhistle() { if (!AC || muted) return; [[660, 0], [880, 0], [660, .9], [880, .9]].forEach(([f, d]) => tone('sine', f, f * .97, .8, .1, d)); }
{ const _fs = frStart; frStart = function () { erHookNet(); const r = _fs.apply(this, arguments); Object.assign(ER, { boss: 0, kind: '', next: 50, kills: 0, myst: [0, 0, 0], mystE: [null, null, null], cargo: [], cargoN: 0, train: { t0: -999, dir: 1, next: 30 }, lzT: 2, ptT: 0 }); if (ER.objs) { ER.objs.cargo.forEach(g => g.parent && g.parent.remove(g)); ER.objs.cargo.length = 0; } return r; }; }
/* convidados: efeitos que o anfitrião anuncia e a pose da cascavel no retrato do mundo */
function erFx(m) { const p = new V3(m.p[0], 0, m.p[1]); if (m.k === 'e') snakeErupt(p, !!m.b); else if (m.k === 's') crystalSpike(p, 0); else if (m.k === 'z') erStrike(p, true); }
let erNetOk = false;
function erHookNet() {
  if (erNetOk || typeof snapE !== 'function' || typeof applySnap !== 'function') return; erNetOk = true;
  const _se = snapE; snapE = function (e) { const o = _se(e); if (e.snake) { const S = e.snake; while (o.length < 12) o.push(0); o[12] = [r2(S.headY), r2(S.burrow), r2(S.jawK)]; } return o; };
  const _as = applySnap; applySnap = function (m) { _as(m); for (const a of (m && m.E) || []) { const sx = a[12]; if (!Array.isArray(sx) || sx.length !== 3) continue; const e = enemyById(a[0]); if (e && e.snake) { e.snake.headY = +sx[0] || 0; e.snake.burrow = +sx[1] || 0; e.snake.jawK = +sx[2] || 0; } } };
}
{ const _uf = updFrontierFx; updFrontierFx = function (dt) { _uf(dt); try { updErrantes(dt); } catch (err) { console.error(err); } }; }

/* ================= minimapa, painel de objetivos e sincronização ================= */
function erMinimapBase(x, X, Y, sc) {
  [[FDIST.forte, '#8a6a4a'], [FDIST.trov, '#4e4658'], [FDIST.oasis, '#56683a']].forEach(([D, c]) => { x.fillStyle = c; x.beginPath(); x.arc(X(D.x), Y(D.z), (D.r + 4) * sc, 0, 7); x.fill(); });
  x.fillStyle = '#3f8a2a'; x.beginPath(); x.arc(X(POOL.x), Y(POOL.z), POOL.r * sc, 0, 7); x.fill();
  x.strokeStyle = '#3a2a20'; x.lineWidth = 3; x.beginPath(); x.moveTo(X(-RAIL_X), Y(RAIL_Z)); x.lineTo(X(RAIL_X), Y(RAIL_Z)); x.stroke(); x.strokeStyle = '#a08a70'; x.lineWidth = 1; x.setLineDash([2, 2]); x.stroke(); x.setLineDash([]);
}
function pin(x, px, py, fill, glyph, gcol = '#fff') {
  x.save(); x.translate(px, py); x.fillStyle = fill; x.strokeStyle = '#1a120c'; x.lineWidth = 1.4; x.beginPath(); x.arc(0, -7, 6.5, Math.PI * .8, Math.PI * 2.2); x.lineTo(0, 1); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = gcol; x.font = 'bold 9px Cinzel, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(glyph, 0, -6.5); x.restore();
}
function erMinimapIcons(x, X, Y) {
  FMYST.forEach((M, i) => { const s = ER.myst[i]; if (s !== 2) pin(x, X(M.x), Y(M.z), s === 1 ? '#6a3a9a' : '#2a1e14', '?', '#ffd27a'); });
  ER.cargo.forEach(c => { if (c.s === 0) pin(x, X(c.x), Y(c.z), '#1e3a5a', '▣', '#9fe8ff'); });
  const T = ER.train, tt = FR.t - T.t0; if (tt >= 0 && tt * TRAIN_V < RAIL_X * 2 + TRAIN_L + 6) { const tx = T.dir * (-RAIL_X - 3 + tt * TRAIN_V); x.fillStyle = '#9fe8ff'; x.fillRect(X(Math.min(tx, tx - T.dir * TRAIN_L)), Y(RAIL_Z) - 2.5, TRAIN_L * (X(1) - X(0)), 5); }
  else if (T.t0 > FR.t) { x.fillStyle = `rgba(159,232,255,${.5 + Math.sin(time * 8) * .4})`; x.beginPath(); x.arc(X(-T.dir * RAIL_X), Y(RAIL_Z), 4, 0, 7); x.fill(); }
  if (ER.boss) { const e = enemyById(ER.boss); if (e && !e.dead) { const px = X(e.root.position.x), py = Y(e.root.position.z); x.strokeStyle = `rgba(255,60,50,${.6 + Math.sin(time * 6) * .3})`; x.lineWidth = 2; x.beginPath(); x.arc(px, py, 9 + (time * 10 % 5), 0, 7); x.stroke(); skullIcon(x, px, py); } }
}
function skullIcon(x, px, py) {
  x.save(); x.translate(px, py); x.fillStyle = '#e8322a'; x.strokeStyle = '#1a0806'; x.lineWidth = 1.2; x.beginPath(); x.arc(0, -1, 5.5, Math.PI, 0); x.lineTo(5.5, 2); x.lineTo(3, 2); x.lineTo(3, 5); x.lineTo(-3, 5); x.lineTo(-3, 2); x.lineTo(-5.5, 2); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = '#1a0806'; x.beginPath(); x.arc(-2.1, -.8, 1.5, 0, 7); x.arc(2.1, -.8, 1.5, 0, 7); x.fill(); x.restore();
}
{ const _ro = renderObjs; renderObjs = function () { _ro(); const el = $('objs'); if (!el || !FR.o) return; const e = ER.boss ? enemyById(ER.boss) : null, mys = ER.myst.filter(s => s === 2).length;
  const tt = FR.t - ER.train.t0, tr = tt >= 0 && tt * TRAIN_V < RAIL_X * 2 + TRAIN_L + 6 ? 'passando!' : ER.train.t0 > FR.t ? 'chegando...' : `em ${Math.max(0, Math.ceil(ER.train.next - FR.t))} s`;
  el.insertAdjacentHTML('beforeend', `<div class="${e ? 'warn' : ''}">${e ? `Chefe errante: ${e.T.name} (${Math.max(0, Math.round(e.hp / e.maxHp * 100))}%)` : `Chefes errantes derrotados ${ER.kills}`}</div><div class="${mys === 3 ? 'ok' : ''}">Mistérios ${mys}/3</div><div class="${ER.cargoN >= 3 ? 'ok' : ''}">Cargas do Trem Fantasma ${ER.cargoN}/3 · trem ${tr}</div>`); }; }
function erSnap() { return [ER.boss, ER.kills, ER.myst, ER.cargo.map(c => [c.x, c.z, c.s]), ER.cargoN, [Math.round(ER.train.t0 * 10) / 10, ER.train.dir, Math.round(ER.train.next)]]; }
function erApply(a) { if (!Array.isArray(a)) return; ER.boss = a[0]; ER.kills = a[1]; ER.myst = a[2]; ER.cargo = (a[3] || []).map(([x, z, s]) => ({ x, z, s })); ER.cargoN = a[4]; const t = a[5] || []; ER.train.t0 = t[0]; ER.train.dir = t[1]; ER.train.next = t[2]; }
