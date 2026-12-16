/* Poeira Arcana — Exploração da Fronteira.
   No lugar das hordas que nasciam sem parar em volta dos jogadores, a Fronteira agora tem:
   - acampamentos de bandidos parados em volta da fogueira, que só atacam quando alguém chega perto (ou bate neles);
   - patrulhas andando pelas trilhas;
   - a missão "O xerife desaparecido" (falar com o ajudante, seguir o rastro, limpar o Forte, resgatar o xerife na Mina, escoltar até a cidade);
   - o Cavalo Fantasma como montaria (H), o mapa grande (M), a névoa de guerra e os locais a descobrir.
   O anfitrião decide acampamentos, patrulhas e missão; os convidados recebem o estado pelo frSnap.
   Script clássico: compartilha o escopo global com os demais arquivos de js/ (ordem definida em js/boot.js). */

/* ================= dados ================= */
const XCAMPS = [
  { x: -32, z: 12, n: 'Barracas dos Ossudos' }, { x: 12, z: -28, n: 'Pouso dos Saqueadores' }, { x: 34, z: -12, n: 'Fogueira dos Renegados' },
  { x: -30, z: -46, n: 'Trincheira Velha' }, { x: 64, z: -24, n: 'Mirante dos Abutres' }, { x: -66, z: 14, n: 'Rancho Queimado' },
  { x: 18, z: 50, n: 'Poço Seco' }, { x: -28, z: 64, n: 'Garganta do Vento' }, { x: 60, z: 40, n: 'Depósito dos Trilhos' }, { x: -12, z: 38, n: 'Cruz dos Enforcados' }
];
const XPATS = [
  [[-18, -22], [16, -18], [24, 14], [-6, 24]],
  [[28, 6], [48, 0], [52, -12], [48, 0]],
  [[-6, -30], [-10, -44], [8, -40]],
  [[-40, 26], [-20, 46], [0, 40], [-18, 24]],
  [[-30, -26], [-46, -14], [-62, 0], [-46, -14]]
];
const XQ = { dep: { x: 3.4, z: 8.2 }, gate: { x: -40, z: -30 }, sher: { x: 46, z: -4 } };
const XTRAIL = [[-3, 2], [-11, -4], [-20, -9], [-27, -16], [-34, -24], [-41, -30], [-47, -30]];
const XSTEP = ['Fale com o Ajudante Lima na cidade', 'Siga o rastro até o Forte', 'Derrote os bandidos do Forte', 'Resgate o xerife na Mina', 'Leve o xerife de volta à cidade', 'Missão concluída'];
const XDLG = {
  dep0: { who: 'Ajudante Lima', t: 'Forasteiro, graças aos céus! O xerife Bento saiu ontem atrás dos Ossudos e não voltou. O cavalo dele chegou sozinho, com a sela chamuscada. As pegadas brilham com a poeira dele e seguem para o oeste, rumo ao Forte Abandonado. Traga ele de volta.', b: 'Vou atrás dele' },
  dep1: { who: 'Ajudante Lima', t: 'Siga as pegadas brilhantes até o Forte, a oeste. E cuidado com os acampamentos no caminho: os Ossudos só ficam quietos enquanto ninguém chega perto.', b: 'Entendido' },
  note: { who: 'Bilhete amassado', t: '"Levem o xerife para a Mina e amarrem bem. O chefe quer ele vivo até a lua cheia. Ninguém vai seguir a gente até lá." — B.', b: 'Para a Mina' },
  sher: { who: 'Xerife Bento', t: 'Achei que ia virar poeira aqui. Obrigado, forasteiro! Me leve de volta à cidade, eu vou logo atrás de você.', b: 'Vamos' },
  dep5: { who: 'Ajudante Lima', t: 'Você trouxe o xerife! A Fronteira inteira vai saber disso. Pegue isto: é tudo o que tinha no cofre da delegacia.', b: 'Obrigado' },
  done: { who: 'Xerife Bento', t: 'Enquanto eu estiver de pé, esta cidade é a sua casa. Os Ossudos ainda rondam os acampamentos: limpe a Fronteira.', b: 'Até mais' }
};
Object.assign(LOOKS, {
  deputy: { body: 'm', shirt: '#d8ccb0', vest: '#4a3020', pants: '#3a4250', boots: '#2a1a10', hat: 'cowboy', hatC: '#7a5634', band: '#2a1a10', badge: 1, hair: '#2a1a10', bandana: '#2c4b70', glove: '#4a3524' },
  sheriff: { body: 'm', shirt: '#c8b89a', vest: '#2a1e16', coat: '#4a3020', tails: '#4a3020', pants: '#3a3028', boots: '#24160c', hat: 'wide', hatC: '#2a1e16', band: '#c9a04a', badge: 1, bandana: '#7a1e1a', hair: '#7a7a74', holster: 1 }
});
const XE = FR.R + 6, FOGN = 128, MNT_MUL = 2.1, SEAT = .82;
const EX = { camps: [], pats: [], q: { s: 0, p: 0, w: 0 }, sh: { x: XQ.sher.x, z: XQ.sher.z, ry: 0, a: 0 }, npc: null, o: null, seen: {}, fog: null, fogG: null, terr: null, rev: [], big: false, dlg: null, shown: {}, t: 0, aT: 0, lT: 0, disc: 0 };

/* ================= cenário: acampamentos, rastro e o poste do xerife ================= */
{ const _fd = frDecor; frDecor = function (G, cols) { const o = _fd.apply(this, arguments); try { EX.o = exDecor(G, cols); } catch (err) { console.error(err); } return o; }; }
function exDecor(G, cols) {
  const col = (x, z, r) => cols.push({ x, z, r }), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e3 = new THREE.Euler();
  const inst = (geo, mat, list, shadow = true) => { const im = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((t, i) => { q.setFromEuler(e3.set(t.rx || 0, t.ry || 0, t.rz || 0)); m4.compose(new V3(t.x, t.y || 0, t.z), q, new V3(...(t.s || [1, 1, 1]))); im.setMatrixAt(i, m4); }); im.castShadow = shadow; im.receiveShadow = true; G.add(im); return im; };
  const cloth = toon('#c4ab82', { grain: .5, scale: 3 }), clothD = toon('#8a7250', { grain: .5, scale: 3 }), wood = toon('#6e4a2e', { grain: .7, scale: 3 }), stone = toon('#7a746a', { grain: .8, scale: 2 }), red = toon('#7a1e16', { grain: .4 }), roll = toon('#5a4a38', { grain: .6 });
  const tentL = [], backL = [], stones = [], logs = [], rolls = [], crates = [], poles = [], flags = [], fires = [];
  const tri = new THREE.Shape(); tri.moveTo(-1.16, 0); tri.lineTo(1.16, 0); tri.lineTo(0, 1.56); tri.closePath(); const triG = new THREE.ShapeGeometry(tri);
  XCAMPS.forEach((C, i) => {
    const a0 = (i * 2.39) % 6.283;
    /* duas barracas de lona viradas para a fogueira */
    [a0, a0 + 2.3].forEach((a, k) => { const d = 5.2 + k * .6, tx = C.x + Math.cos(a) * d, tz = C.z + Math.sin(a) * d, ry = Math.atan2(C.x - tx, C.z - tz);
      for (const s of [-1, 1]) tentL.push({ x: tx + Math.cos(ry) * s * .62, y: .78, z: tz - Math.sin(ry) * s * .62, rz: s * .6, ry, s: [1, 1, 1], _r: ry });
      backL.push({ x: tx - Math.sin(ry) * 1.3, z: tz - Math.cos(ry) * 1.3, ry }); col(tx, tz, 1.5);
      rolls.push({ x: tx + Math.sin(ry) * 1.9 + Math.cos(ry) * .5, y: .12, z: tz + Math.cos(ry) * 1.9 - Math.sin(ry) * .5, ry: ry + Math.PI / 2, rz: Math.PI / 2, s: [1, 1, 1] }); });
    /* fogueira: anel de pedras, lenha cruzada, brasas e chama de verdade */
    for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283; stones.push({ x: C.x + Math.cos(a) * .85, y: .1, z: C.z + Math.sin(a) * .85, ry: a, s: [.28, .2, .24] }); }
    logs.push({ x: C.x, y: .16, z: C.z, rz: Math.PI / 2, ry: a0, s: [1, 1, 1] }, { x: C.x, y: .22, z: C.z, rz: Math.PI / 2, ry: a0 + 1.6, s: [1, 1, 1] });
    const em = new THREE.Mesh(new THREE.CircleGeometry(.62, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: HDR(2.2, .7, .15) })); em.position.set(C.x, .07, C.z); G.add(em);
    const fl = [0, 1].map(k => { const f = fireMesh({ tail: 1.9, amp: .6, bright: 1.3 }); f.position.set(C.x + (k - .5) * .25, .45 + k * .05, C.z + (k ? .12 : -.08)); f.scale.setScalar(.5 - k * .1); G.add(f); return f; });
    const gl = glowSprite([2.2, .9, .3], 6); gl.position.set(C.x, 1.2, C.z); gl.material.opacity = .5; G.add(gl);
    fires.push({ em, fl, gl });
    /* caixotes e a bandeira vermelha dos Ossudos */
    const cx = C.x + Math.cos(a0 + 4.2) * 4, cz = C.z + Math.sin(a0 + 4.2) * 4; crates.push({ x: cx, y: .4, z: cz, ry: a0, s: [.8, .8, .8] }, { x: cx + .5, y: 1.1, z: cz + .2, ry: a0 + .4, s: [.6, .6, .6] }); col(cx, cz, .9);
    const px = C.x + Math.cos(a0 - 1.2) * 3.6, pz = C.z + Math.sin(a0 - 1.2) * 3.6; poles.push({ x: px, y: 1.9, z: pz, s: [1, 1, 1] }); flags.push({ x: px + .5, y: 3.2, z: pz, ry: 0, s: [1, 1, 1] }); col(px, pz, .3);
  });
  inst(new THREE.BoxGeometry(.05, 1.9, 2.6), cloth, tentL); inst(triG, clothD, backL);
  inst(new THREE.IcosahedronGeometry(1, 0), stone, stones); inst(new THREE.CylinderGeometry(.09, .11, 1.3, 7), wood, logs);
  inst(new THREE.CapsuleGeometry(.18, 1.1, 3, 8), roll, rolls); inst(new THREE.BoxGeometry(1, 1, 1), wood, crates);
  inst(new THREE.CylinderGeometry(.05, .06, 3.8, 6), wood, poles); const fg = inst(new THREE.PlaneGeometry(1, .7, 6, 2), red, flags, false); fg.material.side = THREE.DoubleSide;

  /* rastro: pegadas que brilham com a poeira do xerife, da cidade até o portão do Forte */
  const pr = [], segs = []; let L = 0; for (let i = 0; i < XTRAIL.length - 1; i++) { const a = XTRAIL[i], b = XTRAIL[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); segs.push({ a, b, l, L }); L += l; }
  for (let s = 0, k = 0; s < L; s += .95, k++) { const g = segs.find(o => s <= o.L + o.l) || segs[segs.length - 1], t = (s - g.L) / g.l, dx = (g.b[0] - g.a[0]) / g.l, dz = (g.b[1] - g.a[1]) / g.l, side = k % 2 ? .19 : -.19, w = Math.sin(s * .35) * .5;
    pr.push({ x: g.a[0] + (g.b[0] - g.a[0]) * t + dz * (side + w), z: g.a[1] + (g.b[1] - g.a[1]) * t - dx * (side + w), ry: Math.atan2(dx, dz), s: k }); }
  const ftex = canvasTex(64, 128, (c, w, h) => { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(32, 40, 17, 30, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(32, 100, 13, 18, 0, 0, 7); c.fill(); c.globalCompositeOperation = 'destination-out'; c.fillStyle = 'rgba(0,0,0,.55)'; for (let i = 0; i < 6; i++) c.fillRect(14, 22 + i * 9, 36, 3); });
  const fm = new THREE.MeshBasicMaterial({ map: ftex, color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const steps = new THREE.InstancedMesh(new THREE.PlaneGeometry(.36, .7).rotateX(-Math.PI / 2), fm, pr.length);
  pr.forEach((p, i) => { q.setFromEuler(e3.set(0, p.ry, 0)); m4.compose(new V3(p.x, .06, p.z), q, new V3(1, 1, 1)); steps.setMatrixAt(i, m4); steps.setColorAt(i, new THREE.Color(0, 0, 0)); });
  steps.renderOrder = 2; steps.frustumCulled = false; G.add(steps);

  /* o poste onde o xerife está amarrado, na Mina */
  const S = XQ.sher, post = new THREE.Mesh(new THREE.CylinderGeometry(.13, .16, 2.9, 7), wood); post.position.set(S.x, 1.45, S.z - .34); post.castShadow = true; G.add(post); col(S.x, S.z - .34, .3);
  const ropeM = toon('#b89a64', { grain: .6, scale: 6 }), ropes = new THREE.Group(); G.add(ropes);
  [[1.38, .36], [1.12, .38], [.86, .33]].forEach(([y, r]) => { const t = new THREE.Mesh(new THREE.TorusGeometry(r, .03, 6, 22).rotateX(Math.PI / 2), ropeM); t.scale.z = .72; t.position.set(S.x, y, S.z - .17); t.rotation.z = rand(-.08, .08); ropes.add(t); });
  const coil = new THREE.Mesh(new THREE.TorusGeometry(.28, .05, 6, 18).rotateX(Math.PI / 2), ropeM); coil.position.set(S.x + .9, .06, S.z + .6); G.add(coil);
  return { fires, steps, nSteps: pr.length, ropes };
}

/* ================= início e fim da partida ================= */
{ const _fs = frStart; frStart = function () { const r = _fs.apply(this, arguments); try { exStart(); } catch (err) { console.error(err); } return r; }; }
{ const _fp = frStop; frStop = function () { _fp.apply(this, arguments); exStop(); }; }
function exStart() {
  EX.camps = XCAMPS.map((C, i) => ({ kind: 'camp', i, x: C.x, z: C.z, n: C.n, max: 0, alive: 0, members: [], spawned: false, aggro: false, clear: false, respT: 0, seen: false }));
  EX.pats = XPATS.map((pts, i) => { const seg = pts.map((a, k) => { const b = pts[(k + 1) % pts.length]; return Math.hypot(b[0] - a[0], b[1] - a[1]); }); return { kind: 'pat', i, pts, seg, L: seg.reduce((a, b) => a + b, 0), s: Math.random() * 40, max: 0, alive: 0, members: [], spawned: false, aggro: false, dead: false, respT: 0 }; });
  const n = 4 + Math.min(2, remotes.length); EX.camps.forEach(c => { c.max = c.alive = n; }); EX.pats.forEach(p => { p.max = p.alive = 3; });
  Object.assign(EX.q, { s: 0, p: 0, w: 0 }); Object.assign(EX.sh, { x: XQ.sher.x, z: XQ.sher.z, ry: 0, a: 0 }); EX.shown = {}; EX.seen = { town: 1 }; EX.disc = 0; EX.t = 0; EX.rev = [];
  exNpcs(); exFogInit(); exTerrain(); mntOff(true); exMap(false); exDlg(null);
  if (EX.o) EX.o.fires.forEach(f => exFire(f, true));
}
function exStop() { mntOff(true); exMap(false); exDlg(null); const p = $('exprompt'); if (p) p.classList.add('hide'); }

/* ================= NPCs: Ajudante Lima e Xerife Bento ================= */
function exNpc(look) {
  const root = buildPerson(look, true); root.scale.setScalar(HSC);
  root.traverse(o => { if (o.isMesh && !o.userData.keep && o.material) o.material = charMat(o.material); });
  const mixer = new THREE.AnimationMixer(root), acts = {};
  for (const n of ['Idle_Loop', 'Idle_LookAround_Loop', 'Jog_Fwd_Loop', 'Walk_Loop', 'Death01', 'Celebration', 'Yes']) if (REAL.clips[n]) acts[n] = mixer.clipAction(REAL.clips[n]);
  const mk = new THREE.Sprite(new THREE.SpriteMaterial({ map: exGlyphTex('!'), transparent: true, depthWrite: false, depthTest: false, fog: false })); mk.scale.set(.42, .42, 1); mk.position.y = 2.25 / HSC; mk.renderOrder = 10; root.add(mk);
  return { root, mixer, acts, cur: null, mk, glyph: '!' };
}
const _glyphT = {};
function exGlyphTex(g) {
  return _glyphT[g] || (_glyphT[g] = canvasTex(64, 64, (c, w) => { c.translate(32, 32); c.fillStyle = '#ffd27a'; c.strokeStyle = '#1a0e06'; c.lineWidth = 5; c.beginPath(); c.moveTo(0, -29); c.lineTo(24, 0); c.lineTo(0, 29); c.lineTo(-24, 0); c.closePath(); c.stroke(); c.fill();
    c.fillStyle = '#1a0e06'; c.font = '900 34px Cinzel, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(g, 0, 3); }));
}
function npcPlay(N, name, o = {}) {
  const a = N.acts[name]; if (!a || N.cur === a) return; a.reset(); a.setLoop(o.once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = !!o.once; a.timeScale = o.speed || 1; a.play();
  if (N.cur) a.crossFadeFrom(N.cur, o.fade ?? .3, false); N.cur = a;
}
function exNpcs() {
  if (!EX.npc) { EX.npc = { dep: exNpc('deputy'), sher: exNpc('sheriff') }; FR.W.root.add(EX.npc.dep.root, EX.npc.sher.root); }
  const D = EX.npc.dep, S = EX.npc.sher; D.root.position.set(XQ.dep.x, 0, XQ.dep.z); D.root.rotation.y = Math.PI * .85; D.cur = null; npcPlay(D, 'Idle_LookAround_Loop');
  S.root.position.set(EX.sh.x, 0, EX.sh.z); S.root.rotation.y = EX.sh.ry; S.cur = null; S.mixer.stopAllAction(); npcPlay(S, 'Idle_Loop', { fade: 0 }); S.ani = 0;
  if (!colliders.some(c => c.npc)) colliders.push({ x: XQ.dep.x, z: XQ.dep.z, r: .5, npc: 1 });
}

/* ================= hordas desligadas: acampamentos, patrulhas e a missão (anfitrião) ================= */
{ const _uf = updFrontier; updFrontier = function (dt) { if (FR.on) FR.spawnT = 99; _uf(dt); if (FR.on && state === 'play') { try { exHost(dt); } catch (err) { console.error(err); } } }; }
function exSpawn(type, x, z, elite) {
  const f = [window.puff, window.burst, window.shock]; window.puff = window.burst = window.shock = () => {};
  let e = null; try { e = frSpawn(type, { x, z }, elite); } finally { window.puff = f[0]; window.burst = f[1]; window.shock = f[2]; }
  if (e) { e.st = 'chase'; e.stT = 0; e.frTag = 'x'; e.root.position.y = 0; eplay(e, 'Idle', { force: true }); }
  return e;
}
const XPOOL = ['minion', 'minion', 'warrior', 'rogue', 'mage'];
function exSlot(c, k) { const a = (c.i * 2.39) % 6.283 + 1 + k * (4.6 / Math.max(1, c.max - 1)), d = 2.6 + (k % 2) * .9; return { x: c.x + Math.cos(a) * d, z: c.z + Math.sin(a) * d }; }
function exPosAt(P, s) {
  s = ((s % P.L) + P.L) % P.L;
  for (let i = 0; i < P.pts.length; i++) { const a = P.pts[i], b = P.pts[(i + 1) % P.pts.length], l = P.seg[i]; if (s <= l) { const t = s / (l || 1); return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t }; } s -= l; }
  return { x: P.pts[0][0], z: P.pts[0][1] };
}
function exHome(e) { const g = e.xg; if (g.kind === 'camp') return e.xs; const p = exPosAt(g, g.s - 2.4 * e.xk); if (e.xk) { p.x += (e.xk % 2 ? 1 : -1) * .8; } return p; }
function exAggro(g) {
  if (g.aggro) return; g.aggro = true;
  for (const e of g.members) if (!e.dead) { e.xm = null; e.root.visible = true; e.st = 'chase'; e.atk = rand(.4, .9); num(chest(e).setY(e.T.chest + 1.7), '!', '#ff5a3a', true); }
}
function exGroupAlive(g) { return g.members.filter(e => !e.dead && enemies.includes(e)); }
function exHost(dt) {
  EX.t += dt; const ps = frPlayers(), near = (x, z, r) => ps.some(p => (p.x - x) ** 2 + (p.z - z) ** 2 < r * r), far = (x, z, r) => ps.every(p => (p.x - x) ** 2 + (p.z - z) ** 2 > r * r);
  const sneak = player.stealthT > 0 && !player.dead ? player.pos : null;
  const aggroBy = (g, R) => { for (const e of g.members) { if (e.dead) continue; const p = e.root.position;
    if (e.hp < e.maxHp || e.stun > 0 || e.frozen > 0 || e.burn > 0 || e.root2 > 0 || e.chill > 0) return true;
    for (const q of ps) { const r = q === sneak ? R * .35 : R; if ((q.x - p.x) ** 2 + (q.z - p.z) ** 2 < r * r) return true; } } return false; };
  EX.aT -= dt; const slow = EX.aT <= 0; if (slow) EX.aT = .5;
  /* acampamentos */
  for (const c of EX.camps) {
    if (c.clear) { c.respT -= dt; if (c.respT <= 0 && far(c.x, c.z, 70)) { c.clear = false; c.alive = c.max; c.aggro = false; } continue; }
    if (!c.spawned) { if (slow && near(c.x, c.z, 50)) { c.spawned = true; c.members = []; const el = Math.random() < .35 ? pick(Object.keys(ELITE)) : null;
      for (let k = 0; k < c.alive; k++) { const s = exSlot(c, k), e = exSpawn(k === 0 && el ? 'warrior' : pick(XPOOL), s.x, s.z, k === 0 ? el : null); if (!e) continue; e.xm = 'camp'; e.xg = c; e.xk = k; e.xs = s; e.root.rotation.y = Math.atan2(c.x - s.x, c.z - s.z) + rand(-.4, .4); c.members.push(e); } }
      continue; }
    const live = exGroupAlive(c); c.alive = live.length;
    if (!live.length) { c.clear = true; c.spawned = false; c.aggro = false; c.respT = 240; c.members = []; exCampClear(c); continue; }
    if (!c.aggro) { if (aggroBy(c, 14)) exAggro(c); else if (slow && far(c.x, c.z, 70)) { live.forEach(frRemove); c.members = []; c.spawned = false; } }
    else if (slow && exLost(live, far)) exLeash(c, live);
  }
  /* patrulhas */
  for (const P of EX.pats) {
    if (P.dead) { P.respT -= dt; const h = exPosAt(P, 0); if (P.respT <= 0 && far(h.x, h.z, 60)) { P.dead = false; P.alive = P.max; P.s = 0; } continue; }
    const lead = exPosAt(P, P.s);
    if (!P.spawned) { P.s += 2 * dt; if (slow && near(lead.x, lead.z, 46)) { P.spawned = true; P.members = [];
      for (let k = 0; k < P.alive; k++) { const ty = k === 0 ? 'rogue' : pick(['minion', 'minion', 'warrior']), e = { xg: P, xk: k }, h = exHome(e), en = exSpawn(ty, h.x, h.z, null); if (!en) continue; en.xm = 'pat'; en.xg = P; en.xk = k; P.members.push(en); } }
      continue; }
    const live = exGroupAlive(P); P.alive = live.length;
    if (!live.length) { P.dead = true; P.spawned = false; P.aggro = false; P.respT = 150; P.members = []; const q = lead; gainSouls(6, new V3(q.x, 1.5, q.z)); frBanner('Patrulha dos Ossudos derrotada', '#ffd27a'); continue; }
    if (!P.aggro) { const l0 = live.find(e => e.xk === Math.min(...live.map(o => o.xk))), h = exHome(l0); if (Math.hypot(l0.root.position.x - h.x, l0.root.position.z - h.z) < 2.5) P.s += 2 * dt;
      if (aggroBy(P, 12)) exAggro(P); else if (slow && far(lead.x, lead.z, 70)) { live.forEach(frRemove); P.members = []; P.spawned = false; } }
    else if (slow && exLost(live, far)) exLeash(P, live);
  }
  exQuestHost(dt, ps, near);
}
/* desistem quando perdem os jogadores de vista ou foram puxados longe demais de casa: voltam curados (como em qualquer RPG) */
function exLost(live, far) { return live.every(e => far(e.root.position.x, e.root.position.z, 36)) || live.every(e => { const h = exHome(e); return Math.hypot(e.root.position.x - h.x, e.root.position.z - h.z) > 46; }); }
function exLeash(g, live) { g.aggro = false; live.forEach(e => { e.xm = 'ret'; e.hp = e.maxHp; e.burn = e.chill = e.oil = e.charged = e.stun = 0; }); }
function exCampClear(c) {
  frBanner(`Acampamento limpo: ${c.n}`, '#ffd27a'); gainSouls(14, new V3(c.x, 1.5, c.z));
  if (Math.random() < .45) frRelicAll(c.x + 1.4, c.z + 1.4); else spawnCandle(new V3(c.x + 1.4, 0, c.z + 1.4));
  sfx('combo');
}
/* inimigos parados ou patrulhando ficam fora do updEnemies (não perseguem ninguém); o resto segue igual */
{ const _ue = updEnemies; updEnemies = function (dt) {
  if (!FR.on || NET.guest) return _ue(dt);
  let idle = null; for (let i = enemies.length - 1; i >= 0; i--) { const e = enemies[i]; if (e.xm && !e.dead) { (idle || (idle = [])).push(e); enemies.splice(i, 1); } }
  try { _ue(dt); } finally { if (idle) for (const e of idle) enemies.push(e); }
  if (idle) { camera.updateMatrixWorld(); _xm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); _xf.setFromProjectionMatrix(_xm); for (const e of idle) exIdle(e, dt); }
}; }
/* parados longe da câmera ou fora da tela: não desenha e só anima quando voltar a aparecer */
const _xm = new THREE.Matrix4(), _xf = new THREE.Frustum(), _xs = new THREE.Sphere();
function exIdle(e, dt) {
  const r = e.root.position; e.hitT -= dt; e.kv.set(0, 0, 0); r.y = 0;
  const cd = camera.position.distanceTo(r); _xs.center.set(r.x, 1.2, r.z); _xs.radius = 3.5; const vis = cd < 75 && _xf.intersectsSphere(_xs);
  e.root.visible = vis; e.xdt = (e.xdt || 0) + dt;
  if (e.xm === 'camp') { eplay(e, 'Idle'); const g = e.xg; let a = Math.atan2(g.x - r.x, g.z - r.z) + Math.sin(EX.t * .3 + e.xk) * .5 - e.root.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); e.root.rotation.y += a * Math.min(1, dt * 1.5); }
  else {
    const h = exHome(e), dx = h.x - r.x, dz = h.z - r.z, d = Math.hypot(dx, dz), ret = e.xm === 'ret';
    if (d > .3) { const sp = ret ? 4.6 : Math.min(3.4, .6 + d * 1.4), st = Math.min(d, sp * dt); r.x += dx / d * st; r.z += dz / d * st;
      let a = Math.atan2(dx, dz) - e.root.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); e.root.rotation.y += a * Math.min(1, dt * 6); eplay(e, 'Walking_D_Skeletons', { speed: ret ? 1.3 : .85 }); }
    else if (ret) { e.xm = e.xg.kind; e.hp = e.maxHp; eplay(e, 'Idle'); }
    else eplay(e, e.xg.kind === 'pat' && e.xg.aggro === false ? 'Walking_D_Skeletons' : 'Idle', { speed: .85 });
    collide(r, e.T.rad || .5);
  }
  if (vis && (cd < 32 || (e.xk + Math.round(EX.t * 30)) % 2 === 0)) { e.mixer.update(Math.min(e.xdt, .1)); e.xdt = 0; }
}

/* ================= missão: O xerife desaparecido ================= */
function exQuestHost(dt, ps, near) {
  const Q = EX.q, S = EX.sh;
  if (Q.s === 0) { if (near(XQ.dep.x, XQ.dep.z, 4.2)) exStep(1); }
  else if (Q.s === 1) { if (near(XQ.gate.x, XQ.gate.z, 8) || near(FDIST.forte.x, FDIST.forte.z, 11)) { exStep(2); const D = FDIST.forte;
    for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283 + .3, x = D.x + Math.cos(a) * rand(4, 7), z = D.z + Math.sin(a) * rand(3, 6), e = frSpawn(k === 0 ? 'warrior' : pick(['rogue', 'rogue', 'minion', 'warrior', 'mage']), { x, z }, k === 0 ? pick(Object.keys(ELITE)) : null);
      if (e) { e.frTag = 'q'; if (k === 0) { e.hp = e.maxHp = Math.round(e.maxHp * 1.5); const lab = labelSprite('Capanga Bigode', '#ff9a3d'), sc = e.root.scale.x; lab.position.y = (e.T.chest * 1.25 + 2) / sc; lab.scale.multiplyScalar(1.1 / sc); e.root.add(lab); } } } } }
  else if (Q.s === 2) { if (!enemies.some(e => !e.dead && e.frTag === 'q')) { exStep(3); frRelicAll(FDIST.forte.x + 2, FDIST.forte.z); } }
  else if (Q.s === 3) {
    const n = ps.filter(p => Math.hypot(p.x - S.x, p.z - S.z) < 3.6).length;
    if (n) { Q.p = Math.min(1, Q.p + dt / 7 * (1 + .35 * (n - 1))); } else Q.p = Math.max(0, Q.p - dt * .04);
    const wv = Q.p > .55 ? 2 : Q.p > .04 ? 1 : 0;
    if (wv > Q.w) { Q.w = wv; frBanner(wv === 1 ? 'Os Ossudos ouviram você!' : 'Mais Ossudos saem da Mina!', '#ff6b6b');
      for (let k = 0; k < 3; k++) { const a = Math.random() * 6.283; frSpawn(pick(FPOOL.mine), { x: S.x + Math.cos(a) * 15, z: S.z + Math.sin(a) * 15 }); } }
    if (Q.p >= 1) { exStep(4); S.a = 1; }
  }
  else if (Q.s === 4) {
    let tg = null, bd = 1e9; for (const p of ps) { const d = Math.hypot(p.x - S.x, p.z - S.z); if (d < bd) { bd = d; tg = p; } }
    if (tg) { if (bd > 34) { const a = Math.random() * 6.283; S.x = tg.x + Math.cos(a) * 3; S.z = tg.z + Math.sin(a) * 3; S.a = 1; }
      else if (bd > 3.4) { const sp = Math.min(MNT_MUL * 7.6, 2 + bd * 1.1), st = Math.min(bd - 3, sp * dt); S.x += (tg.x - S.x) / bd * st; S.z += (tg.z - S.z) / bd * st; S.ry = Math.atan2(tg.x - S.x, tg.z - S.z); S.a = 2; }
      else { S.a = 1; let a = Math.atan2(tg.x - S.x, tg.z - S.z) - S.ry; a = Math.atan2(Math.sin(a), Math.cos(a)); S.ry += a * Math.min(1, dt * 4); } }
    const p = { x: S.x, z: S.z }; collide(p, .5); S.x = p.x; S.z = p.z;
    if (Math.hypot(S.x, S.z) < 13) { exStep(5); S.x = XQ.dep.x - 1.6; S.z = XQ.dep.z + .4; S.a = 3; frRelicAll(XQ.dep.x + 1, XQ.dep.z - 2.5); frRelicAll(XQ.dep.x - 1, XQ.dep.z - 2.5); }
  }
}
function exStep(n) { const o = EX.q.s; if (o === n) return; EX.q.s = n; if (n === 4) EX.q.p = 1; exOnStep(o, n); }
/* roda em todos (anfitrião e convidados): avisos, diálogos e recompensas locais */
function exOnStep(o, n) {
  if (n === 1) { pop('wavebn', 'Nova missão: O xerife desaparecido', '#ffd27a'); sfx('combo'); }
  if (n === 2) pop('wavebn', 'Emboscada no Forte!', '#ff6b6b');
  if (n === 3) { pop('wavebn', 'O xerife foi levado para a Mina', '#ffd27a'); exDlg('note'); }
  if (n === 4) { pop('wavebn', 'Xerife livre!', '#8dff9a'); if (Math.hypot(player.pos.x - EX.sh.x, player.pos.z - EX.sh.z) < 16) exDlg('sher'); }
  if (n === 5) { pop('wavebn', 'Missão concluída: O xerife desaparecido', '#8dff9a'); gainSouls(60, player.pos.clone().setY(2)); sfx('combo'); if (Math.hypot(player.pos.x - XQ.dep.x, player.pos.z - XQ.dep.z) < 24) exDlg('dep5'); }
}
function exQuestTarget() {
  const s = EX.q.s; if (s === 0) return { x: XQ.dep.x, z: XQ.dep.z, k: 'npc' }; if (s === 1) return { x: XQ.gate.x, z: XQ.gate.z, k: 'quest' }; if (s === 2) return { x: FDIST.forte.x, z: FDIST.forte.z, k: 'quest' };
  if (s === 3) return { x: EX.sh.x, z: EX.sh.z, k: 'quest' }; if (s === 4) return { x: 0, z: 0, k: 'quest' }; return null;
}
function exStepText() {
  const s = EX.q.s; if (s === 2) { const n = enemies.filter(e => !e.dead && e.frTag === 'q').length; return n ? `${XSTEP[2]} (${n})` : XSTEP[2]; }
  if (s === 3 && EX.q.p > 0) return `Desamarre o xerife: ${Math.round(EX.q.p * 100)}%`; return XSTEP[s];
}
window.expMarks = function () {
  const out = []; if (!FR.on || !EX.camps.length) return out; const t = exQuestTarget(); if (t) out.push({ x: t.x, z: t.z, k: t.k, c: '#ffd27a', main: true });
  for (const c of EX.camps) if (c.seen && !c.clear && Math.hypot(c.x - player.pos.x, c.z - player.pos.z) < 75) out.push({ x: c.x, z: c.z, k: 'camp', c: c.aggro ? '#ff6b4a' : '#e0a070' });
  return out;
};

/* ================= sincronização ================= */
{ const _s = frSnap; frSnap = function () { const a = _s(); a[10] = exSnap(); return a; }; }
{ const _a = frApply; frApply = function (F) { _a(F); if (Array.isArray(F) && Array.isArray(F[10])) exApply(F[10]); }; }
function exSnap() { const S = EX.sh; let cb = 0, ab = 0; EX.camps.forEach((c, i) => { if (c.clear) cb |= 1 << i; if (c.aggro) ab |= 1 << i; }); return [EX.q.s, Math.round(EX.q.p * 100), r2(S.x), r2(S.z), r2(S.ry), S.a, cb, ab]; }
function exApply(a) {
  const o = EX.q.s; EX.q.p = (a[1] || 0) / 100; Object.assign(EX.sh, { x: +a[2] || 0, z: +a[3] || 0, ry: +a[4] || 0, a: a[5] | 0 });
  EX.camps.forEach((c, i) => { c.clear = !!(a[6] & (1 << i)); c.aggro = !!(a[7] & (1 << i)); });
  if (a[0] !== o) { EX.q.s = a[0]; exOnStep(o, a[0]); }
}

/* ================= todos: NPCs, fogueiras, rastro, névoa, descobertas, diálogos e mapas ================= */
{ const _ux = updFrontierFx; updFrontierFx = function (dt) { _ux(dt); if (FR.on) { try { exLocal(dt); } catch (err) { console.error(err); } } }; }
function exFire(f, on) { if (f.on === on) return; f.on = on; f.fl.forEach(m => m.visible = on); f.gl.visible = on; f.em.material.color.copy(on ? HDR(2.2, .7, .15) : new THREE.Color('#1a1410')); }
const _tc = new THREE.Color();
function exLocal(dt) {
  const D = EX.npc && EX.npc.dep, S = EX.npc && EX.npc.sher, Q = EX.q, me = player.pos;
  /* fogueiras: apagam quando o acampamento é limpo */
  if (EX.o) EX.o.fires.forEach((f, i) => { const c = EX.camps[i]; exFire(f, !c.clear); if (f.on && Math.random() < dt * 6 && Math.hypot(c.x - me.x, c.z - me.z) < 40) { flameAt(c.x + rand(-.2, .2), .3, c.z + rand(-.2, .2), rand(.5, .9), rand(.35, .6), { vy: rand(1.4, 2.2) }); if (Math.random() < .4) darkSmoke(c.x, 1.4, c.z, rand(.6, 1), rand(1.6, 2.4), [.12, .1, .09], { vy: rand(.8, 1.3), a: .35 }); } });
  /* rastro: uma onda de brilho corre pelas pegadas enquanto a missão pede para segui-lo */
  if (EX.o) { const St = EX.o.steps, on = Q.s === 1 || Q.s === 0; St.visible = on || Q.s === 2;
    if (St.visible) { const n = EX.o.nSteps, head = (time * 9) % (n + 30); for (let i = 0; i < n; i++) { const w = Math.max(0, 1 - Math.abs(i - head) / 7), b = (Q.s === 2 ? .15 : .6) + 1.8 * w; St.setColorAt(i, _tc.setRGB(1.9 * b, 1.25 * b, .45 * b)); } St.instanceColor.needsUpdate = true;
      if (on && Math.random() < dt * 3) { const k = Math.floor(rand(0, XTRAIL.length - 1)), a = XTRAIL[k], b = XTRAIL[k + 1], t = Math.random(); add.emit(a[0] + (b[0] - a[0]) * t, .25, a[1] + (b[1] - a[1]) * t, 0, rand(.4, .9), 0, [1.6, 1.1, .4], .22, 1.1, { a: .7, tile: 1 }); } } }
  /* NPCs */
  if (D) {
    const dd = Math.hypot(me.x - D.root.position.x, me.z - D.root.position.z);
    if (dd < 8) { let a = Math.atan2(me.x - D.root.position.x, me.z - D.root.position.z) - D.root.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); D.root.rotation.y += a * Math.min(1, dt * 3); npcPlay(D, EX.dlg && EX.dlg.npc === 'dep' ? 'Yes' : 'Idle_Loop'); } else npcPlay(D, 'Idle_LookAround_Loop');
    D.mixer.update(dt); exGlyph(D, Q.s === 0 ? '!' : Q.s === 5 && !EX.shown.dep5 ? '?' : '');
  }
  if (S) {
    const P = S.root.position, sh = EX.sh, k = 1 - Math.exp(-dt * 10);
    if (Math.hypot(P.x - sh.x, P.z - sh.z) > 8) P.set(sh.x, 0, sh.z); else { P.x += (sh.x - P.x) * k; P.z += (sh.z - P.z) * k; }
    let a = sh.ry - S.root.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); S.root.rotation.y += a * k;
    if (sh.a === 0) npcPlay(S, 'Idle_Loop'); else if (sh.a === 2) npcPlay(S, 'Jog_Fwd_Loop'); else if (sh.a === 3 && S.ani !== 3) { S.ani = 3; npcPlay(S, 'Celebration', { once: true }); setTimeout(() => npcPlay(S, 'Idle_Loop'), 3200); } else if (sh.a === 1) npcPlay(S, 'Idle_Loop');
    if (sh.a === 2 && Math.random() < dt * 8) puffDust(new V3(P.x, 0, P.z), .7);
    S.mixer.update(dt); if (sh.a === 0) tiedPose(S.root); exGlyph(S, Q.s === 3 ? '!' : ''); if (EX.o) EX.o.ropes.visible = sh.a === 0;
    if (Q.s === 3 && Math.hypot(me.x - P.x, me.z - P.z) < 3.6 && Math.random() < dt * 10) add.emit(P.x + rand(-.5, .5), rand(.3, 1), P.z + rand(-.5, .5), 0, rand(.4, 1), 0, [1.6, 1.2, .5], .2, .7, { a: .8, tile: 1 });
  }
  /* névoa de guerra: revela 24 m em volta de cada jogador */
  EX.lT -= dt; if (EX.lT <= 0) { EX.lT = .25; const ps = [player.pos, ...remotes.filter(r => r.seen).map(r => r.pos)];
    ps.forEach((p, i) => { const l = EX.rev[i]; if (!l || Math.hypot(l.x - p.x, l.z - p.z) > 2.5) { EX.rev[i] = { x: p.x, z: p.z }; exReveal(p.x, p.z, 24); } });
    EX.camps.forEach(c => { if (!c.seen && exSeen(c.x, c.z)) c.seen = true; });
    /* locais descobertos */
    for (const k of Object.keys(FDIST)) { const L = FDIST[k]; if (!EX.seen[k] && Math.hypot(me.x - L.x, me.z - L.z) < L.r) { EX.seen[k] = 1; EX.disc++; pop('wavebn', `Local descoberto: ${L.n}`, '#ffe9b0'); gainSouls(6, me.clone().setY(2.5)); sfx('combo'); } }
    exTalkCheck(); }
  if (EX.big) { EX.bigT = (EX.bigT || 0) - dt; if (EX.bigT <= 0) { EX.bigT = .1; exDrawBig(); } }
}
function exGlyph(N, g) { if (N.glyph !== g) { N.glyph = g; N.mk.visible = !!g; if (g) N.mk.material.map = exGlyphTex(g), N.mk.material.needsUpdate = true; } if (g) N.mk.position.y = (2.3 + Math.sin(time * 3) * .08) / HSC; }

/* ---------- diálogo em pergaminho ---------- */
function exTalkTarget() {
  if (!EX.npc) return null; const me = player.pos, D = EX.npc.dep.root.position, S = EX.npc.sher.root.position;
  if (Math.hypot(me.x - D.x, me.z - D.z) < 3.8) return 'dep'; if (EX.q.s >= 4 && Math.hypot(me.x - S.x, me.z - S.z) < 3.8) return 'sher'; return null;
}
function exTalkKey(who) { const s = EX.q.s; if (who === 'dep') return s <= 0 ? 'dep0' : s < 5 ? (EX.shown.dep0 ? 'dep1' : 'dep0') : EX.shown.dep5 ? 'done' : 'dep5'; return s === 4 ? 'sher' : 'done'; }
function exTalkCheck() {
  const who = exTalkTarget(), pr = $('exprompt');
  if (who && !EX.dlg) { const k = exTalkKey(who); if (!EX.shown[k] && (k === 'dep0' || k === 'dep5')) exDlg(k, who); }
  if (pr) pr.classList.toggle('hide', !who || !!EX.dlg || state !== 'play');
  if (EX.dlg && EX.dlg.npc) { const N = EX.npc[EX.dlg.npc].root.position; if (Math.hypot(player.pos.x - N.x, player.pos.z - N.z) > 9) exDlg(null); }
}
function exDlg(key, npc) {
  const el = $('exdlg'); if (!el) return; if (!key) { EX.dlg = null; el.classList.add('hide'); return; }
  const D = XDLG[key]; EX.dlg = { key, npc: npc || (key === 'sher' || key === 'done' ? 'sher' : key === 'note' ? null : 'dep') }; EX.shown[key] = 1;
  el.querySelector('.exd-n').textContent = D.who; el.querySelector('.exd-t').textContent = D.t; el.querySelector('.exd-b').textContent = D.b;
  el.querySelector('.exd-pt').className = 'exd-pt ' + (key === 'note' ? 'note' : EX.dlg.npc || 'dep'); el.classList.remove('hide'); sfx('pick');
}

/* ---------- névoa ---------- */
function exFogInit() {
  const c = EX.fog || (EX.fog = document.createElement('canvas')); c.width = c.height = FOGN; const x = c.getContext('2d'); x.globalCompositeOperation = 'source-over'; x.fillStyle = '#1e140b'; x.fillRect(0, 0, FOGN, FOGN);
  EX.fogG = new Uint8Array(FOGN * FOGN); exReveal(0, 0, 26);
}
function exReveal(wx, wz, r) {
  const x = EX.fog.getContext('2d'), k = FOGN / (2 * XE), px = (wx + XE) * k, pz = (wz + XE) * k, pr = r * k;
  x.globalCompositeOperation = 'destination-out'; const g = x.createRadialGradient(px, pz, pr * .5, px, pz, pr); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.beginPath(); x.arc(px, pz, pr, 0, 7); x.fill(); x.globalCompositeOperation = 'source-over';
  const r0 = Math.floor(pr * .8), cx = Math.floor(px), cz = Math.floor(pz);
  for (let j = -r0; j <= r0; j++) for (let i = -r0; i <= r0; i++) if (i * i + j * j <= r0 * r0) { const a = cx + i, b = cz + j; if (a >= 0 && b >= 0 && a < FOGN && b < FOGN) EX.fogG[b * FOGN + a] = 1; }
}
function exSeen(wx, wz) { if (!EX.fogG) return true; const k = FOGN / (2 * XE), a = Math.floor((wx + XE) * k), b = Math.floor((wz + XE) * k); return a >= 0 && b >= 0 && a < FOGN && b < FOGN && EX.fogG[b * FOGN + a] === 1; }

/* ---------- mapa: terreno pré-desenhado uma vez, névoa e ícones por cima ---------- */
function exTerrain() {
  const N = 640, c = EX.terr || (EX.terr = document.createElement('canvas')); c.width = c.height = N; const x = c.getContext('2d'), sc = N / (2 * XE), X = v => N / 2 + v * sc, Y = X;
  let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  x.fillStyle = '#4a3624'; x.fillRect(0, 0, N, N);
  x.fillStyle = '#b89c72'; x.beginPath(); x.arc(N / 2, N / 2, FR.R * sc, 0, 7); x.fill();
  x.save(); x.beginPath(); x.arc(N / 2, N / 2, FR.R * sc, 0, 7); x.clip();
  for (let i = 0; i < 520; i++) { const a = rnd() * N, b = rnd() * N, r = 3 + rnd() * 26; x.fillStyle = rnd() < .5 ? `rgba(90,60,30,${.04 + rnd() * .06})` : `rgba(255,240,210,${.04 + rnd() * .06})`; x.beginPath(); x.ellipse(a, b, r, r * (.4 + rnd() * .6), rnd() * 3, 0, 7); x.fill(); }
  x.strokeStyle = 'rgba(70,45,22,.22)'; x.lineWidth = 1; for (let i = 0; i < 140; i++) { const a = rnd() * N, b = rnd() * N, r = 8 + rnd() * 30, s = rnd() * 6; x.beginPath(); x.arc(a, b, r, s, s + .6 + rnd() * 1.4); x.stroke(); }
  const soft = (D, col, a = .75) => { const g = x.createRadialGradient(X(D.x), Y(D.z), 0, X(D.x), Y(D.z), (D.r + 6) * sc); g.addColorStop(0, col); g.addColorStop(.75, col); g.addColorStop(1, 'rgba(0,0,0,0)'); x.globalAlpha = a; x.fillStyle = g; x.beginPath(); x.arc(X(D.x), Y(D.z), (D.r + 6) * sc, 0, 7); x.fill(); x.globalAlpha = 1; };
  soft(FDIST.cem, '#6a6e66'); soft(FDIST.mine, '#7a4a38'); soft(FDIST.xer, '#9a6a48');
  if (window.erMinimapBase) { x.globalAlpha = .8; erMinimapBase(x, X, Y, sc); x.globalAlpha = 1; }
  soft({ x: 0, z: 0, r: 12 }, '#d6bd90', .9);
  x.strokeStyle = 'rgba(80,40,20,.7)'; x.setLineDash([5, 4]); x.lineWidth = 2.4; x.beginPath(); FPATH.forEach(([a, b], i) => i ? x.lineTo(X(a), Y(b)) : x.moveTo(X(a), Y(b))); x.stroke(); x.setLineDash([]);
  x.restore();
  x.strokeStyle = '#2a1a0e'; x.lineWidth = 3; x.beginPath(); x.arc(N / 2, N / 2, FR.R * sc, 0, 7); x.stroke();
  for (let i = 0; i < 260; i++) { const a = rnd() * 6.283, d = FR.R + 1 + rnd() * 6; x.strokeStyle = `rgba(20,12,6,${.3 + rnd() * .3})`; x.beginPath(); x.moveTo(X(Math.cos(a) * d), Y(Math.sin(a) * d)); x.lineTo(X(Math.cos(a) * (d + 2 + rnd() * 3)), Y(Math.sin(a) * (d + 2 + rnd() * 3))); x.stroke(); }
}
function exTent(x, px, py, s, fill) { x.save(); x.translate(px, py); x.scale(s, s); x.fillStyle = fill; x.strokeStyle = '#1a0e06'; x.lineWidth = 1.4 / s; x.beginPath(); x.moveTo(-6, 5); x.lineTo(0, -6); x.lineTo(6, 5); x.closePath(); x.fill(); x.stroke(); x.fillStyle = '#1a0e06'; x.beginPath(); x.moveTo(-2, 5); x.lineTo(0, -.5); x.lineTo(2, 5); x.fill(); x.restore(); }
function exDiamond(x, px, py, s, fill, glyph) { x.save(); x.translate(px, py); x.fillStyle = fill; x.strokeStyle = '#1a0e06'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, -s); x.lineTo(s * .8, 0); x.lineTo(0, s); x.lineTo(-s * .8, 0); x.closePath(); x.fill(); x.stroke(); if (glyph) { x.fillStyle = '#1a0e06'; x.font = `900 ${Math.round(s)}px Cinzel, serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(glyph, 0, 1); } x.restore(); }
function exDrawMap(cv, cx, cz, vr, big) {
  const x = cv.getContext('2d'), S = cv.width, sc = S / (2 * vr), X = v => S / 2 + (v - cx) * sc, Y = v => S / 2 + (v - cz) * sc, O = FR.o, ui = big ? 1.5 : 1;
  x.clearRect(0, 0, S, S); x.save(); if (!big) { x.beginPath(); x.arc(S / 2, S / 2, S / 2 - 1, 0, 7); x.clip(); }
  x.fillStyle = '#2a1c10'; x.fillRect(0, 0, S, S); if (EX.terr) x.drawImage(EX.terr, X(-XE), Y(-XE), 2 * XE * sc, 2 * XE * sc);
  /* rastro da missão no mapa */
  if (EX.q.s === 1) { x.strokeStyle = `rgba(255,210,122,${.6 + Math.sin(time * 4) * .25})`; x.lineWidth = 2 * ui; x.setLineDash([3 * ui, 4 * ui]); x.beginPath(); XTRAIL.forEach(([a, b], i) => i ? x.lineTo(X(a), Y(b)) : x.moveTo(X(a), Y(b))); x.stroke(); x.setLineDash([]); }
  if (EX.fog) { x.imageSmoothingEnabled = true; x.globalAlpha = .93; x.drawImage(EX.fog, X(-XE), Y(-XE), 2 * XE * sc, 2 * XE * sc); x.globalAlpha = 1; }
  x.save(); if (!big) x.scale(1, 1); else { x.translate(0, 0); }
  /* rótulos dos locais (mapa grande) */
  if (big) { x.textAlign = 'center'; x.textBaseline = 'middle'; for (const [k, D] of Object.entries(FDIST)) { const ok = EX.seen[k]; x.font = `800 ${ok ? 15 : 13}px Cinzel, serif`; x.lineWidth = 4; x.strokeStyle = 'rgba(20,12,6,.85)'; x.fillStyle = ok ? '#f1e4c8' : '#9a8a70'; const t = ok ? D.n : '???'; x.strokeText(t, X(D.x), Y(D.z) - D.r * sc * .55); x.fillText(t, X(D.x), Y(D.z) - D.r * sc * .55); }
    x.font = '800 15px Cinzel, serif'; x.strokeText('Cidade', X(0), Y(-9)); x.fillStyle = '#f1e4c8'; x.fillText('Cidade', X(0), Y(-9)); }
  /* ícones */
  for (const c of EX.camps) { if (!c.seen) continue; exTent(x, X(c.x), Y(c.z), ui, c.clear ? '#7a7066' : c.aggro ? '#e0482e' : '#e0a070'); if (big && !c.clear) { x.font = '700 11px Nunito, sans-serif'; x.fillStyle = '#f1e4c8'; x.strokeStyle = 'rgba(20,12,6,.85)'; x.lineWidth = 3; x.strokeText(c.n, X(c.x), Y(c.z) + 16); x.fillText(c.n, X(c.x), Y(c.z) + 16); } }
  FLAIRS.forEach((L, i) => { const s = O.lr[i]; if (s === 2) return; x.save(); x.translate(X(L.x), Y(L.z)); x.scale(ui, ui); if (window.skullIcon) { x.fillStyle = '#e8322a'; skullIcon(x, 0, 0); } x.restore(); });
  FTOW.forEach((T, i) => { const p = O.tw[i]; x.save(); x.translate(X(T.x), Y(T.z)); x.scale(ui, ui); x.fillStyle = p < 0 ? '#ffd27a' : '#2b1424'; x.strokeStyle = '#ffd27a'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(0, -6); x.lineTo(5, 4); x.lineTo(-5, 4); x.closePath(); x.fill(); x.stroke(); x.restore(); });
  FCHE.forEach((T, i) => { if (!exSeen(T.x, T.z)) return; const s = O.ch[i]; x.save(); x.translate(X(T.x), Y(T.z)); x.scale(ui, ui); x.fillStyle = s === 2 ? '#7a7066' : '#c99a3a'; x.strokeStyle = '#1a0e06'; x.lineWidth = 1.3; x.fillRect(-5, -3, 10, 7); x.strokeRect(-5, -3, 10, 7); x.beginPath(); x.moveTo(-5, -3); x.quadraticCurveTo(0, -8, 5, -3); x.fill(); x.stroke(); x.restore(); });
  if (O.wg.s !== 2) { x.fillStyle = O.wg.s === 3 ? '#8dff9a' : '#f1e4c8'; x.strokeStyle = '#1a0e06'; x.lineWidth = 1.5; x.beginPath(); x.arc(X(O.wg.x), Y(O.wg.z), 3.5 * ui, 0, 7); x.fill(); x.stroke(); }
  for (const id of O.wanted) { const e = enemyById(id); if (e) { x.fillStyle = '#ff9a3d'; x.beginPath(); x.arc(X(e.root.position.x), Y(e.root.position.z), 4.5 * ui, 0, 7); x.fill(); x.strokeStyle = '#2b1424'; x.stroke(); } }
  if (window.erMinimapIcons) { x.save(); erMinimapIcons(x, X, Y); x.restore(); }
  /* inimigos só perto e em área já vista */
  x.fillStyle = 'rgba(255,60,50,.9)'; for (const e of enemies) { if (e.dead) continue; const p = e.root.position; if (Math.hypot(p.x - player.pos.x, p.z - player.pos.z) > 42 || !exSeen(p.x, p.z)) continue; x.fillRect(X(p.x) - 1.5 * ui, Y(p.z) - 1.5 * ui, 3 * ui, 3 * ui); }
  if (window.netPings) for (const p of netPings) { x.strokeStyle = '#ffd27a'; x.lineWidth = 2; x.beginPath(); x.arc(X(p.x), Y(p.z), 5 + (time * 8 % 4), 0, 7); x.stroke(); }
  /* NPCs e objetivo da missão (preso na borda do minimapa quando está longe) */
  if (EX.npc) { const D = EX.npc.dep.root.position; if (EX.q.s === 0) exDiamond(x, X(D.x), Y(D.z), 7 * ui, '#ffd27a', '!'); }
  const t = exQuestTarget(); if (t && t.k !== 'npc') { let px = X(t.x), py = Y(t.z); if (!big) { const dx = px - S / 2, dy = py - S / 2, d = Math.hypot(dx, dy), m = S / 2 - 12; if (d > m) { px = S / 2 + dx / d * m; py = S / 2 + dy / d * m; } }
    x.strokeStyle = `rgba(255,210,122,${.5 + Math.sin(time * 5) * .3})`; x.lineWidth = 2; x.beginPath(); x.arc(px, py, (9 + (time * 10 % 5)) * ui, 0, 7); x.stroke(); exDiamond(x, px, py, 7.5 * ui, '#ffd27a', ''); }
  for (const r of remotes) { x.fillStyle = r.D.col; x.strokeStyle = '#2b1424'; x.lineWidth = 1.5; x.beginPath(); x.arc(X(r.pos.x), Y(r.pos.z), 4 * ui, 0, 7); x.fill(); x.stroke(); }
  x.save(); x.translate(X(player.pos.x), Y(player.pos.z)); x.rotate(-yaw + Math.PI); x.scale(ui, ui); x.fillStyle = '#fff'; x.strokeStyle = '#2b1424'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(0, -7); x.lineTo(5, 5); x.lineTo(0, 2); x.lineTo(-5, 5); x.closePath(); x.fill(); x.stroke(); x.restore();
  x.restore(); x.restore();
  if (!big) { const vg = x.createRadialGradient(S / 2, S / 2, S * .3, S / 2, S / 2, S / 2); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(40,20,5,.55)'); x.fillStyle = vg; x.beginPath(); x.arc(S / 2, S / 2, S / 2 - 1, 0, 7); x.fill(); }
}
/* minimapa: centrado no jogador (raio de 46 m), norte para cima, como no conceito */
drawMinimap = function () { const cv = $('mmap'); if (!cv || !FR.o) return; if (!EX.terr) exTerrain(); if (!EX.fog) exFogInit(); exDrawMap(cv, player.pos.x, player.pos.z, 46, false); };
function exDrawBig() { const cv = $('exmapc'); if (!cv || !FR.o) return; exDrawMap(cv, 0, 0, XE, true); const s = $('exm-o'); if (s) s.innerHTML = exObjsHTML(true); }
function exMap(on) {
  const el = $('exmap'); if (!el) return; if (on && (!FR.on || state !== 'play')) on = false; EX.big = on; el.classList.toggle('hide', !on); if (on) { EX.bigT = 0; exDrawBig(); }
}

/* ---------- objetivos: missão em destaque, o resto resumido ---------- */
{ const _ro = renderObjs; renderObjs = function () { _ro(); const el = $('objs'); if (!el || !FR.o) return; EX.allObjs = [...el.querySelectorAll('div')]; el.innerHTML = exObjsHTML(false); }; }
function exObjsHTML(all) {
  const done = EX.q.s >= 5, cc = EX.camps.filter(c => c.clear).length, rows = EX.allObjs || [];
  const rest = all ? rows : rows.filter(d => !d.classList.contains('ok')).sort((a, b) => (b.classList.contains('warn') || b.classList.contains('fin') ? 1 : 0) - (a.classList.contains('warn') || a.classList.contains('fin') ? 1 : 0)).slice(0, 2);
  return `<div class="exq"><b>Missão: O xerife desaparecido</b><p class="${done ? 'ok' : ''}">${exStepText()}</p></div><div class="exo"><div class="${cc === EX.camps.length ? 'ok' : ''}">Acampamentos limpos ${cc}/${EX.camps.length}</div><div class="${EX.disc >= 6 ? 'ok' : ''}">Locais descobertos ${EX.disc}/6</div>${rest.map(d => d.outerHTML).join('')}${all ? '' : '<small>M · mapa e todos os objetivos</small>'}</div>`;
}

/* ================= Cavalo Fantasma (H) ================= */
const MNT = { on: false, g: null, k: 0, ry: 0, sp: 0, cd: 0, inScene: false };
function mntOn() {
  if (!FR.on) { num(player.pos.clone().setY(3), 'O Cavalo Fantasma só atende na Fronteira', '#9fd8ff', true); return; }
  if (player.dead || MNT.cd > 0 || NET.paused) return;
  if (!MNT.g) MNT.g = ghostHorse(); if (!MNT.inScene) { scene.add(MNT.g); MNT.inScene = true; }
  MNT.on = true; MNT.ry = H.root.rotation.y; MNT.sp = 0; const p = player.pos;
  for (let i = 0; i < 26; i++) wisp(p.x + rand(-1.2, 1.2), rand(.2, 2), p.z + rand(-1.2, 1.2), rand(.5, 1), rand(.5, .9), [.3, .9, 2.2], { a: .6, vy: rand(.3, 1.4) });
  puffDust(p.clone(), 1.4); samp('power', .2, .7); sfx('wind');
}
function mntOff(quiet) {
  if (!MNT.on) { if (quiet && MNT.g && MNT.inScene) { scene.remove(MNT.g); MNT.inScene = false; MNT.k = 0; } return; }
  MNT.on = false; MNT.cd = .8; if (quiet) { if (MNT.g && MNT.inScene) { scene.remove(MNT.g); MNT.inScene = false; } MNT.k = 0; return; }
  const p = MNT.g.position; for (let i = 0; i < 20; i++) wisp(p.x + rand(-1, 1), rand(.4, 2), p.z + rand(-1, 1), rand(.5, .9), rand(.4, .8), [.3, .9, 2.2], { a: .55, vy: rand(.5, 1.6) });
}
const _rq = new THREE.Quaternion(), _rp = new THREE.Quaternion(), _ra = new V3(), _rx = new V3(), _rz = new V3();
function boneRot(b, axis, ang) { if (!b || !b.parent) return; b.parent.getWorldQuaternion(_rp); _ra.copy(axis).applyQuaternion(_rp.invert()); _rq.setFromAxisAngle(_ra, ang); b.quaternion.premultiply(_rq); b.updateMatrixWorld(true); }
/* pose de montaria por cima da animação: coxas para frente e abertas, joelhos dobrados, mãos nas rédeas */
function ridePose(root, k) {
  const B = root.userData.rb || (root.userData.rb = Object.fromEntries(['thigh_l', 'thigh_r', 'calf_l', 'calf_r', 'upperarm_l', 'upperarm_r', 'lowerarm_l', 'lowerarm_r'].map(n => [n, root.getObjectByName(n)])));
  root.updateMatrixWorld(true); const ry = root.rotation.y; _rx.set(Math.cos(ry), 0, -Math.sin(ry)); _rz.set(Math.sin(ry), 0, Math.cos(ry));
  boneRot(B.thigh_l, _rx, -1.25 * k); boneRot(B.thigh_r, _rx, -1.25 * k); boneRot(B.thigh_l, _rz, .42 * k); boneRot(B.thigh_r, _rz, -.42 * k);
  boneRot(B.calf_l, _rx, 1.45 * k); boneRot(B.calf_r, _rx, 1.45 * k);
  boneRot(B.upperarm_l, _rx, -.55 * k); boneRot(B.upperarm_r, _rx, -.55 * k); boneRot(B.lowerarm_l, _rx, -.7 * k); boneRot(B.lowerarm_r, _rx, -.7 * k);
}
/* xerife amarrado ao poste: braços para trás, cabeça baixa */
function tiedPose(root) {
  const B = root.userData.tb || (root.userData.tb = Object.fromEntries(['upperarm_l', 'upperarm_r', 'lowerarm_l', 'lowerarm_r', 'neck_01'].map(n => [n, root.getObjectByName(n)])));
  root.updateMatrixWorld(true); const ry = root.rotation.y; _rx.set(Math.cos(ry), 0, -Math.sin(ry)); _rz.set(Math.sin(ry), 0, Math.cos(ry));
  boneRot(B.upperarm_l, _rx, .5); boneRot(B.upperarm_r, _rx, .5); boneRot(B.upperarm_l, _rz, -.12); boneRot(B.upperarm_r, _rz, .12);
  boneRot(B.lowerarm_l, _rz, -1.25); boneRot(B.lowerarm_r, _rz, 1.25); boneRot(B.neck_01, _rx, .38 + Math.sin(time * .8) * .04);
}
{ const _hp = hplay, LOCO = new Set(['Idle', 'Running_A', 'Walking_Backwards', 'Running_Strafe_Right', 'Running_Strafe_Left', 'Jump_Idle', 'Jump_Land']); hplay = function (layer, name, o) { if (MNT.on && LOCO.has(name)) { name = 'Idle'; o = { ...(o || {}), speed: 1 }; } return _hp.call(this, layer, name, o); }; }
{ const _up = updPlayer; updPlayer = function (dt) {
  const px = player.pos.x, pz = player.pos.z, ride = MNT.on && !player.dead && !(player.dodgeT > 0) && !(player.chargeT > 0) && !player.leap;
  _up(dt); mntUpd(dt, px, pz, ride);
}; }
function mntUpd(dt, px, pz, ride) {
  MNT.cd -= dt; if (MNT.on && (player.dead || !FR.on)) mntOff(false);
  const G = MNT.g; if (!G || !MNT.inScene) return;
  MNT.k = MNT.on ? Math.min(1, MNT.k + dt * 4) : Math.max(0, MNT.k - dt * 3.5);
  if (!MNT.on && MNT.k <= 0) { scene.remove(G); MNT.inScene = false; return; }
  if (ride) { const dx = player.pos.x - px, dz = player.pos.z - pz; player.pos.x += dx * (MNT_MUL - 1); player.pos.z += dz * (MNT_MUL - 1); collide(player.pos, .55); }
  const vx = (player.pos.x - px) / Math.max(dt, 1e-3), vz = (player.pos.z - pz) / Math.max(dt, 1e-3), sp = MNT.on ? Math.hypot(vx, vz) : 0; MNT.sp += (sp - MNT.sp) * Math.min(1, dt * 6);
  if (MNT.on && sp > 1) { let d = Math.atan2(vx, vz) - MNT.ry; d = Math.atan2(Math.sin(d), Math.cos(d)); MNT.ry += d * Math.min(1, dt * 7); }
  if (MNT.on) G.position.set(player.pos.x, player.pos.y, player.pos.z); G.rotation.y = MNT.ry; G.scale.setScalar(.35 + .65 * MNT.k); G.updateMatrixWorld();
  G.userData.run(dt, MNT.sp);
  if (MNT.on) { H.root.rotation.y = MNT.ry; H.root.position.y = player.pos.y + SEAT * MNT.k; ridePose(H.root, MNT.k); if (H.orb) H.orb.position.copy(handLPos()); }
}
/* qualquer ação (ataque, feitiço, esquiva, habilidade) desmonta antes de acontecer */
{ const _da = doAct; doAct = function (k) { if (MNT.on && k !== 'ping' && k !== 'emote') mntOff(false); return _da.apply(this, arguments); }; }
{ const _uc = updCam; updCam = function (r) { _uc.apply(this, arguments); if (MNT.k > 0 && state === 'play') camera.position.y += .75 * MNT.k; }; }
/* online: os outros veem o seu cavalo */
{ const _ms = myState; myState = function () { const s = _ms(); s[13] = MNT.on ? 1 : 0; return s; }; }
{ const _sr = setRemoteState; setRemoteState = function (rp, s) { _sr(rp, s); if (Array.isArray(s)) rp.mnt = s[13] === 1; }; }
{ const _ur = updRemotes; updRemotes = function (dt) { _ur(dt);
  for (const rp of remotes) { const on = rp.mnt && rp.H && !rp.dead && FR.on;
    if (on && !rp.horse) { rp.horse = ghostHorse(); rp.hk = 0; rp.hsp = 0; rp.hp0 = rp.pos.clone(); scene.add(rp.horse); }
    if (!rp.horse) continue; rp.hk = on ? Math.min(1, rp.hk + dt * 4) : Math.max(0, rp.hk - dt * 3.5);
    if (!on && rp.hk <= 0) { scene.remove(rp.horse); rp.horse = null; continue; }
    const v = Math.hypot(rp.pos.x - rp.hp0.x, rp.pos.z - rp.hp0.z) / Math.max(dt, 1e-3); rp.hp0.copy(rp.pos); rp.hsp += (v - rp.hsp) * Math.min(1, dt * 5);
    const G = rp.horse; G.position.copy(rp.pos); G.rotation.y = rp.ry; G.scale.setScalar(.35 + .65 * rp.hk); G.updateMatrixWorld(); G.userData.run(dt, rp.hsp);
    if (on) { rp.H.root.position.y = rp.pos.y + SEAT * rp.hk; ridePose(rp.H.root, rp.hk); } } }; }

/* ================= teclas e interface ================= */
addEventListener('keydown', e => {
  const tg = e.target; if (e.repeat || (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA'))) return; const k = e.key.toLowerCase();
  if (state !== 'play' || NET.paused) { if (EX.big && k === 'm') exMap(false); return; }
  if (k === 'h') { if (MNT.on) mntOff(false); else mntOn(); }
  else if (k === 'm') exMap(!EX.big);
  else if (k === 't') { if (EX.dlg) exDlg(null); else { const who = exTalkTarget(); if (who) exDlg(exTalkKey(who), who); } }
  else if (k === 'enter' && EX.dlg) exDlg(null);
});
{
  const ui = document.createElement('div');
  ui.innerHTML = `<div id="exdlg" class="hide"><div class="exd-pt dep"></div><div class="exd-c"><b class="exd-n"></b><p class="exd-t"></p><button class="exd-b"></button><small>T ou Enter</small></div></div>
<div id="exprompt" class="hide"><kbd>T</kbd> Conversar</div>
<div id="exmap" class="hide"><div class="exm-in"><div class="exm-h"><b>Mapa da Fronteira</b><button class="exm-x">M · fechar</button></div><div class="exm-row"><canvas id="exmapc" width="720" height="720"></canvas>
<div class="exm-side"><div id="exm-o"></div><div class="exm-leg"><span><i class="lq"></i>Missão</span><span><i class="lc"></i>Acampamento</span><span><i class="lt"></i>Torre de vigia</span><span><i class="lb"></i>Baú</span><span><i class="ls"></i>Covil de chefe</span><span><i class="lm"></i>Mistério</span></div><p class="exm-tip"><kbd>H</kbd> Cavalo Fantasma · áreas escuras ainda não foram exploradas</p></div></div></div></div>`;
  while (ui.firstChild) document.body.appendChild(ui.firstChild);
  $('exdlg').querySelector('.exd-b').addEventListener('click', () => exDlg(null));
  /* celular: botões de cavalo e mapa (só na Fronteira) e o aviso "Conversar" vira botão */
  const tb = $('tbtns'); if (tb) { tb.insertAdjacentHTML('beforeend', '<button id="t-horse" aria-label="Cavalo Fantasma">Cavalo</button><button id="t-map" aria-label="Mapa">Mapa</button>');
    const tap = (id, f) => $(id).addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); if (state === 'play') f(); }, { passive: false });
    tap('t-horse', () => { if (MNT.on) mntOff(false); else mntOn(); }); tap('t-map', () => exMap(!EX.big)); }
  $('exprompt').addEventListener('click', () => { const who = exTalkTarget(); if (who) exDlg(exTalkKey(who), who); });
  $('exmap').querySelector('.exm-x').addEventListener('click', () => exMap(false));
}
/* fecha mapa e diálogo quando a partida para; o som foi para a tecla N (M agora abre o mapa) */
{ const _p = pause; pause = function () { exMap(false); return _p.apply(this, arguments); }; }
{ const _tm = toMenu; toMenu = function () { exStop(); return _tm.apply(this, arguments); }; }
