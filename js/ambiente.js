/* Poeira Arcana — ambientação no estilo MMORPG
   - Fora as partículas brancas flutuando: sem pontinhos no ar, sem "almas" brilhantes nos abates e nos ganhos,
     sem faíscas em volta dos elites; luzes de poste e cristais com brilho contido (antes pareciam bolas flutuando).
   - Vida no mundo: corvos e gaviões planando em círculos no céu.
   - Cada zona da Fronteira tem cara própria: Fenda Demoníaca (agulhas de obsidiana e fendas de lava),
     Bosque Élfico Sombrio (árvores de casca clara e copa violeta, arcos de pedra e poço lunar),
     Fortaleza Orc e Minas (paliçada de estacas, estandartes de guerra, crânios em lanças),
     Cripta dos Esquecidos (obeliscos com runas). Ao entrar numa zona, a luz e a névoa mudam de tom.
   Script clássico: compartilha o escopo global com os demais arquivos de js/ (ordem definida em js/boot.js). */

const AMB = { birds: [], tint: new THREE.Color(1, 1, 1), tintTo: new THREE.Color(1, 1, 1), lava: [], vents: [], well: null };

/* ---------- 1. nada de pontinhos flutuando ---------- */
ambient = function (dt) { ambLife(dt); };

/* abates, ganhos de almas e aparições: troca o brilho de "almas" por poeira/sangue */
function ambQuiet(fn, living) {
  const B = window.burst, S = window.shock;
  window.burst = function (sys, p, n, col, spd, size, life, o) {
    if (col === C.soul || (col && col[0] === .6 && col[1] === 2 && col[2] === 2.8)) return; /* almas */
    if (sys === smoke && col && col[0] === .95 && col[1] === .9) { if (living) return puff(p, Math.min(8, n * .4), [.42, .34, .28], spd * .4, size * 3, life, { up: .6, a: .5 }); col = [.62, .58, .5]; n = Math.min(n, 10); }
    return B.call(this, sys, p, n, col, spd, size, life, o);
  };
  window.shock = function (p, col, r, life, type, o) { if (col === C.soul) return; return S.call(this, p, col, r, life, type, o); };
  try { return fn(); } finally { window.burst = B; window.shock = S; }
}
{
  const _k = killE;
  killE = function (e) { const a = arguments, liv = !(typeof armBody === 'function' && e && e.T && armBody(e) === 'bone'); return ambQuiet(() => _k.apply(this, a), liv); };
  const _gs = gainSouls;
  gainSouls = function () { const a = arguments; return ambQuiet(() => _gs.apply(this, a), true); };
  const _sp = spawnEnemy;
  spawnEnemy = function () { const a = arguments; return ambQuiet(() => _sp.apply(this, a), true); };
}

/* brilho dos postes, cristais e pilares: menor e mais quente (eram bolas brancas flutuando com o bloom) */
function ambCalmGlows(root) {
  if (!root || root.userData.ambCalm) return; root.userData.ambCalm = true;
  root.traverse(o => {
    if (!o.isSprite || !o.material || o.material.map !== GLOW || o.userData.ambCalm) return;
    let skip = false; for (let p = o.parent; p; p = p.parent) if (p.isBone || p.isSkinnedMesh || (typeof H !== 'undefined' && H && p === H.root)) { skip = true; break; } if (skip) return;
    o.userData.ambCalm = true; const s = o.scale.x;
    if (s > 1.2) o.scale.multiplyScalar(s > 5 ? .42 : .3); o.material.opacity = (o.material.opacity ?? 1) * (s > 5 ? .4 : .55);
  });
}
{
  const _sw = setWorld;
  setWorld = function (i) { const r = _sw.apply(this, arguments); try { ambCalmGlows(world.worlds[i].root); } catch (e) { console.error('ambiente', e); } return r; };
}

/* objetos de cenário interativos (TNT, pedra de tempestade, gelo): brilho menor */
{
  const _mp = makeProp;
  makeProp = function () { const r = _mp.apply(this, arguments); const pr = props[props.length - 1]; if (pr && pr.fx && pr.fx.isSprite) { pr.fx.scale.multiplyScalar(pr.type === 'tnt' ? .7 : .45); if (pr.type !== 'tnt') pr.fx.material.opacity *= .6; } return r; };
}

/* ---------- 2. vida: aves planando ---------- */
function ambBird() {
  const g = typeof crowMesh === 'function' ? crowMesh() : new THREE.Group(); g.scale.multiplyScalar(rand(1.6, 2.6)); g.userData.noBake = true;
  g.traverse(o => { if (o.isMesh) o.castShadow = false; }); scene.add(g);
  return { g, a: rand(0, 6.283), r: rand(14, 38), h: rand(16, 30), sp: rand(.12, .25) * (Math.random() < .5 ? 1 : -1), flap: rand(0, 6), glide: 0, cx: 0, cz: 0 };
}
function ambLife(dt) {
  if (!H || state === 'menu' || state === 'load') { for (const b of AMB.birds) b.g.visible = false; return; }
  const want = curWorld === 1 ? 3 : 5; while (AMB.birds.length < want) AMB.birds.push(ambBird());
  for (const b of AMB.birds) {
    b.g.visible = true; b.a += b.sp * dt; b.cx += (player.pos.x - b.cx) * Math.min(1, dt * .08); b.cz += (player.pos.z - b.cz) * Math.min(1, dt * .08);
    const x = b.cx + Math.cos(b.a) * b.r, z = b.cz + Math.sin(b.a) * b.r, y = b.h + Math.sin(b.a * 3) * 1.5;
    b.g.position.set(x, y, z); b.g.rotation.set(0, Math.atan2(-Math.sin(b.a) * Math.sign(b.sp), Math.cos(b.a) * Math.sign(b.sp)), -.35 * Math.sign(b.sp));
    /* bate as asas um pouco e plana um tempo */
    b.glide -= dt; if (b.glide < -1.2) b.glide = rand(1.5, 4);
    const W = b.g.userData.w; if (W) { const k = b.glide > 0 ? Math.sin(time * 1.5 + b.flap) * .08 : Math.sin(time * 11 + b.flap) * .6; W[0].rotation.z = k; W[1].rotation.z = -k; }
  }
  if (typeof FR !== 'undefined' && FR.on) ambZoneFrame(dt);
}

/* ---------- 3. zonas com cara própria ---------- */
const AMB_TINT = { cem: [.72, .86, 1.12], mine: [1.1, .88, .72], forte: [1.06, .95, .78], trov: [1.25, .68, .58], oasis: [.82, .78, 1.2], xer: [1.1, .82, .74], vila: [1, 1, 1], ermos: [1, 1, 1] };
function ambZone(Z) { const t = AMB_TINT[Z.id] || [1, 1, 1]; AMB.tintTo.setRGB(...t); }
function ambZoneFrame(dt) {
  AMB.tint.lerp(AMB.tintTo, Math.min(1, dt * .8));
  /* fendas de lava pulsam e soltam fumaça escura; poço lunar ondula */
  for (const L of AMB.lava) L.material.opacity = .55 + Math.sin(time * 1.7 + L.userData.ph) * .25;
  if (AMB.vents.length && Math.random() < dt * 3) { const v = pick(AMB.vents); if (Math.hypot(v.x - player.pos.x, v.z - player.pos.z) < 45) darkSmoke(v.x + rand(-.4, .4), .3, v.z + rand(-.4, .4), rand(1, 1.6), rand(2, 3), [.14, .09, .08], { vy: rand(1, 1.8), a: .5, grow: 2.4 }); }
  if (AMB.well) AMB.well.material.emissiveIntensity = 1.1 + Math.sin(time * 1.3) * .3;
}
/* a luz da Fronteira já mistura deserto/cemitério/mina por região; aqui ela ganha o tom da zona atual */
{
  const _lb = frLightBase, _tc = new THREE.Color();
  frLightBase = function () {
    const L = _lb.apply(this, arguments), t = AMB.tint; if (Math.abs(t.r - 1) + Math.abs(t.g - 1) + Math.abs(t.b - 1) < .01) return L;
    const mul = hex => _tc.setHex(hex).multiply(t).getHex();
    L.hemi[0] = mul(L.hemi[0]); L.sun[0] = mul(L.sun[0]); L.fog[0] = '#' + _tc.set(L.fog[0]).multiply(t).getHexString(); return L;
  };
  const _fs = frStart;
  frStart = function () { AMB.tint.setRGB(1, 1, 1); AMB.tintTo.setRGB(1, 1, 1); return _fs.apply(this, arguments); };
}

/* peças de cenário de cada zona (feitas uma vez, junto com a Fronteira) */
function ambZoneProps(G, cols) {
  const col = (x, z, r) => cols.push({ x, z, r }), M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: o.r ?? .8, metalness: o.m ?? 0, ...(o.e ? { emissive: new THREE.Color(o.e), emissiveIntensity: o.ei ?? 1 } : {}), flatShading: !!o.flat });
  const R = (a, b) => a + Math.random() * (b - a), around = (Z, rmin, rmax) => { const a = R(0, 6.283), d = R(rmin, rmax) * Z.r; return [Z.x + Math.cos(a) * d, Z.z + Math.sin(a) * d]; };
  const Zs = Object.fromEntries(MMO_ZONES.map(z => [z.id, z])), mk2 = (geo, mat, x, y, z, s = 1, ry = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.setScalar(s); m.rotation.y = ry; m.castShadow = true; m.receiveShadow = true; G.add(m); return m; };

  /* Fenda Demoníaca: agulhas de obsidiana, fendas de lava, respiradouros de enxofre */
  { const Z = Zs.trov, ob = M('#120a0c', { r: .18, m: .35, flat: true }), sg = new THREE.ConeGeometry(.9, 6, 5, 1); sg.translate(0, 3, 0);
    for (let i = 0; i < 16; i++) { const [x, z] = around(Z, .35, 1.05), s = R(.6, 1.5), m = mk2(sg, ob, x, -.2, z, s, R(0, 6)); m.rotation.z = R(-.18, .18); m.rotation.x = R(-.12, .12); col(x, z, .8 * s); }
    const crack = canvasTex(64, 256, (c, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.strokeStyle = '#fff'; c.lineCap = 'round'; for (let k = 0; k < 3; k++) { c.lineWidth = 10 - k * 3; c.globalAlpha = .35 + k * .3; c.beginPath(); let x = 32; c.moveTo(x, 0); for (let y = 0; y <= h; y += 16) { x = 32 + Math.sin(y * .07 + k) * 10 + (Math.random() - .5) * 8; c.lineTo(x, y); } c.stroke(); } });
    for (let i = 0; i < 9; i++) { const [x, z] = around(Z, .1, .9), m = new THREE.Mesh(new THREE.PlaneGeometry(R(.9, 1.6), R(6, 11)).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: crack, color: HDR(3, .9, .15), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      m.position.set(x, .05, z); m.rotation.y = R(0, 6); m.renderOrder = 2; m.userData.ph = R(0, 6); m.userData.noBake = true; G.add(m); AMB.lava.push(m); }
    AMB.vents = Array.from({ length: 5 }, () => { const [x, z] = around(Z, .2, .8); return { x, z }; });
  }
  /* Bosque Élfico Sombrio: árvores de casca clara e copa violeta, arcos de pedra rúnicos e um poço lunar */
  { const Z = Zs.oasis, bark = M('#d9d2c4', { r: .7 }), leaf = [M('#5a3a8a', { r: .9, flat: true }), M('#3a6a62', { r: .9, flat: true }), M('#7a4a9a', { r: .9, flat: true })];
    const tg = new THREE.CylinderGeometry(.16, .3, 7, 7); tg.translate(0, 3.5, 0); const cg = new THREE.IcosahedronGeometry(1.6, 1);
    for (let i = 0; i < 11; i++) { const [x, z] = around(Z, .45, 1.15), s = R(.8, 1.3); mk2(tg, bark, x, 0, z, s); for (let k = 0; k < 3; k++) { const c = mk2(cg, leaf[(i + k) % 3], x + R(-1, 1) * s, (5.5 + k * 1.1) * s, z + R(-1, 1) * s, s * R(.7, 1.1)); c.scale.y *= .75; } col(x, z, .4 * s); }
    const stone = M('#8a8496', { r: .85, flat: true }), rune = M('#1a1028', { e: '#a070ff', ei: 1.4 }), pg = new THREE.BoxGeometry(.7, 4.2, .7); pg.translate(0, 2.1, 0);
    for (const a of [.8, 3.4]) { const x = Z.x + Math.cos(a) * Z.r * .55, z = Z.z + Math.sin(a) * Z.r * .55, ry = a + Math.PI / 2, dx = Math.cos(ry) * 1.6, dz = Math.sin(ry) * 1.6;
      mk2(pg, stone, x + dx, 0, z + dz, 1, -ry); mk2(pg, stone, x - dx, 0, z - dz, 1, -ry); const arc = mk2(new THREE.TorusGeometry(1.6, .32, 6, 14, Math.PI), stone, x, 4.1, z, 1, -ry); arc.rotation.y = -ry + Math.PI / 2;
      for (const s of [1, -1]) { const r = mk2(new THREE.BoxGeometry(.06, 2.6, .5), rune, x + dx * s, 2.1, z + dz * s, 1, -ry); r.position.x += Math.cos(a) * .33; r.position.z += Math.sin(a) * .33; } col(x + dx, z + dz, .5); col(x - dx, z - dz, .5); }
    const ring = new THREE.Group(); ring.position.set(Z.x + 3, 0, Z.z - 2); G.add(ring);
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, m = new THREE.Mesh(new THREE.BoxGeometry(.6, .45, .5), stone); m.position.set(Math.cos(a) * 1.9, .22, Math.sin(a) * 1.9); m.rotation.y = -a; m.castShadow = true; ring.add(m); }
    const well = new THREE.Mesh(new THREE.CircleGeometry(1.75, 32).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#0a1a2a', roughness: .05, metalness: .2, emissive: new THREE.Color('#2a6aa8'), emissiveIntensity: 1.1 })); well.position.y = .3; well.userData.noBake = true; ring.add(well); AMB.well = well; col(ring.position.x, ring.position.z, 2.1);
  }
  /* Fortaleza Orc e Minas de Garra Rubra: paliçada, estandartes e crânios em lanças */
  { const logM = M('#5a3e26', { r: .9 }), boneM = M('#d8ccb0', { r: .6 }), lg = new THREE.CylinderGeometry(.22, .24, 3.2, 7); lg.translate(0, 1.6, 0); const tip = new THREE.ConeGeometry(.24, .6, 7); tip.translate(0, 3.5, 0);
    const banner = canvasTex(128, 256, (c, w, h) => { c.fillStyle = '#6a1410'; c.fillRect(0, 0, w, h); c.fillStyle = '#3a0a08'; c.fillRect(0, 0, w, 14); for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(i * 32, h); c.lineTo(i * 32 + 16, h - 28); c.lineTo(i * 32 + 32, h); c.fill(); }
      c.strokeStyle = '#141010'; c.lineWidth = 9; c.lineCap = 'round'; for (let k = -1; k <= 1; k++) { c.beginPath(); c.moveTo(64 + k * 22, 70); c.quadraticCurveTo(64 + k * 30, 120, 64 + k * 14, 175); c.stroke(); } });
    const banM = new THREE.MeshStandardMaterial({ map: banner, roughness: .95, side: THREE.DoubleSide });
    for (const id of ['forte', 'mine']) {
      const Z = Zs[id], n = id === 'forte' ? 34 : 18, a0 = id === 'forte' ? .3 : 2.2, span = id === 'forte' ? 4.4 : 2.6;
      for (let i = 0; i < n; i++) { const a = a0 + i / n * span, x = Z.x + Math.cos(a) * Z.r * .92, z = Z.z + Math.sin(a) * Z.r * .92, s = R(.85, 1.15); const l = mk2(lg, logM, x, 0, z, s); l.rotation.z = R(-.08, .08); mk2(tip, logM, x, 0, z, s); col(x, z, .35); }
      for (let i = 0; i < 4; i++) { const [x, z] = around(Z, .3, .75), pole = mk2(new THREE.CylinderGeometry(.07, .08, 5.5, 6).translate(0, 2.75, 0), logM, x, 0, z); const ban = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.4).translate(.62, -1.2, 0), banM); ban.position.set(x, 5.2, z); ban.rotation.y = R(0, 6); ban.castShadow = true; G.add(ban); col(x, z, .2);
        const cross = mk2(new THREE.CylinderGeometry(.05, .05, 1.4, 5), logM, x, 5.2, z); cross.rotation.z = Math.PI / 2; cross.rotation.y = ban.rotation.y; cross.position.x += Math.cos(ban.rotation.y) * .62; cross.position.z -= Math.sin(ban.rotation.y) * .62; }
      for (let i = 0; i < 6; i++) { const [x, z] = around(Z, .35, .85); mk2(new THREE.CylinderGeometry(.04, .05, 2.4, 5).translate(0, 1.2, 0), logM, x, 0, z); const sk = mk2(new THREE.SphereGeometry(.17, 10, 8), boneM, x, 2.5, z); sk.scale.set(1, 1.1, 1.2);
        for (const s of [1, -1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.045, 6, 5), M('#0a0605')); e.position.set(s * .06, .03, .15); sk.add(e); } col(x, z, .15); }
    }
  }
  /* Cripta dos Esquecidos: obeliscos com runas frias */
  { const Z = Zs.cem, st = M('#3a3a44', { r: .85, flat: true }), rn = M('#0a1420', { e: '#5ab0ff', ei: 1.2 }), og = new THREE.CylinderGeometry(.35, .6, 5, 4); og.translate(0, 2.5, 0);
    for (let i = 0; i < 6; i++) { const [x, z] = around(Z, .55, 1.05), ry = R(0, 6), o = mk2(og, st, x, 0, z, R(.8, 1.2), ry); const r = new THREE.Mesh(new THREE.BoxGeometry(.06, 2.6, .16), rn); r.position.set(.4, 2.3, 0); r.rotation.y = Math.PI / 4; o.add(r); const cap = new THREE.Mesh(new THREE.ConeGeometry(.42, .7, 4).translate(0, .35, 0), st); cap.position.y = 5; o.add(cap); col(x, z, .6); }
  }
}
{
  const _fd = frDecor;
  frDecor = function (G, cols, hazards) { const r = _fd(G, cols, hazards); try { ambZoneProps(G, cols); } catch (e) { console.error('zonas', e); } return r; };
}
