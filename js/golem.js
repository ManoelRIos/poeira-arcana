/* Poeira Arcana — Golem de Minério (chefe da Mina Abandonada), perigos da mina (lava e carrinhos).
   Script clássico: compartilha o escopo global com os demais arquivos de js/ (ordem definida em js/boot.js). */

/* O Golem é montado com peças de rocha e animado por código (não usa modelo rigado).
   Regra: a armadura de rocha só deixa passar 25% do dano. O núcleo fica exposto por alguns segundos
   depois que ele golpeia o chão, quando sofre Estilhaço ou quando um barril de TNT explode perto. */
function makeGolem() {
  const T = TYPES.golem, root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const rock = toon('#7a5a52'), rock2 = toon('#5e4643'), ore = toon('#c98a3a'), mats = [rock, rock2, ore];
  const coreM = new THREE.MeshBasicMaterial({ color: HDR(3, 1.1, .2) });
  const torso = mk(new THREE.DodecahedronGeometry(1.6, 0), rock, body, 0, 3.4, 0, { s: [1.25, 1.1, 1], ol: .08 });
  const plates = [];
  [[-.75, 1], [.75, -1]].forEach(([x, sd]) => { const pg = new THREE.Group(); pg.position.set(x, 3.5, 1.05); body.add(pg); mk(new THREE.DodecahedronGeometry(.75, 0), rock2, pg, 0, 0, 0, { s: [1, 1.3, .55], ol: .06 }); plates.push({ g: pg, sd }); });
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(.55), coreM); core.position.set(0, 3.5, 1.1); outline(core, .05); body.add(core);
  const coreGlow = glowSprite([2.4, .9, .2], 3); coreGlow.position.copy(core.position); coreGlow.material.opacity = .35; body.add(coreGlow);
  const head = mk(new THREE.DodecahedronGeometry(.75, 0), rock2, body, 0, 5.1, .3, { ol: .06 });
  const eyeM = new THREE.MeshBasicMaterial({ color: HDR(3, 1.4, .3) }); [-.28, .28].forEach(x => { const e = new THREE.Mesh(new THREE.BoxGeometry(.22, .1, .1), eyeM); e.position.set(x, 5.15, .98); body.add(e); });
  for (let i = 0; i < 5; i++) { const a = rand(-1, 1), c = mk(new THREE.ConeGeometry(.18, .7, 5), ore, body, a * .9, 4.4 + rand(0, .6), rand(-.8, -.2), { rx: -.6, rz: a * .5, ol: .03 }); }
  const arm = sd => { const p = new THREE.Group(); p.position.set(sd * 2.1, 4.1, 0); body.add(p); mk(new THREE.DodecahedronGeometry(.7, 0), rock, p, 0, -.6, 0, { s: [.9, 1.3, .9], ol: .05 }); mk(new THREE.DodecahedronGeometry(.85, 0), rock2, p, 0, -2, .2, { ol: .06 }); mk(new THREE.DodecahedronGeometry(.4, 0), ore, p, sd * .3, -1.3, .5, { ol: .03 }); return p; };
  const leg = sd => { const p = new THREE.Group(); p.position.set(sd * .9, 2, 0); body.add(p); mk(new THREE.DodecahedronGeometry(.75, 0), rock2, p, 0, -1, 0, { s: [1, 1.4, 1], ol: .05 }); return p; };
  const armL = arm(-1), armR = arm(1), legL = leg(-1), legR = leg(1);
  const hp = Math.round(T.hp * (1 + wave * .05));
  const e = {
    type: 'golem', T, root, mixer: { update() { }, timeScale: 1 }, acts: {}, cur: null, mats, eyeM, hp, maxHp: hp, s: 1, burn: 0, charged: 0, chill: 0, frozen: 0, stun: 0, oil: 0, root2: 0,
    kv: new V3(), atk: 2, shootT: 4, st: 'spawn', stT: 1.2, flash: 0, dotAcc: 0, dead: false, dying: 0, ice: null, ward: null, wardRing: null, strafe: 1, hitT: 0,
    golem: { body, torso, head, armL, armR, legL, legR, plates, core, coreM, coreGlow, walk: 0, coreT: 0, act: null, actT: 0 }
  };
  return e;
}
const golemExposed = e => e.golem && e.golem.coreT > 0;
function exposeCore(e, t = 4) { if (!e.golem || e.dead) return; const first = e.golem.coreT <= 0; e.golem.coreT = Math.max(e.golem.coreT, t); if (first) { num(chest(e).setY(6.4), 'Núcleo exposto!', '#ffb04a', true); sfx('shatter'); burst(add, chest(e), 30, C.fire, 7, .4, .5, { tile: 3 }); } }
function golemAI(e, dt, dist, dx, dz, face, slow) {
  const G = e.golem, r = e.root, rage = e.hp < e.maxHp * .5;
  e.throwT = (e.throwT ?? 4) - dt; e.eruptT = (e.eruptT ?? 9) - dt;
  if (G.act === 'slam') {
    G.actT -= dt; const k = 1 - G.actT / 1.15; G.armL.rotation.x = G.armR.rotation.x = -2.8 * Math.min(1, k * 1.4); G.body.rotation.x = -.15 * k;
    if (G.actT <= 0) {
      G.act = 'recover'; G.actT = 1; G.armL.rotation.x = G.armR.rotation.x = .3; G.body.rotation.x = .25;
      const p = r.position.clone().add(new V3(Math.sin(r.rotation.y) * 3, 0, Math.cos(r.rotation.y) * 3)), rad = rage ? 6.5 : 5;
      shock(p, [3, .9, .3], rad * 1.3, .5, 'ring'); shock(p, [3, .7, .2], rad, .4, 'sphere', { a: .5 }); puff(p.clone().setY(.4), 30, [.55, .4, .38], 9, 2, 1.3, { jit: 3 }); burst(smoke, p, 26, [.5, .38, .34], 9, .35, 1, { gr: -18, up: 6, tile: 3, spin: 6 });
      shake += 1; sfx('slam'); decal(p, rad * .7); propsIn(p, rad); hurtArea(p, rad, e.T.dmg, 1);
      exposeCore(e, 3.2);
    }
    return;
  }
  if (G.act === 'recover' || G.act === 'throw') { G.actT -= dt; if (G.act === 'throw') G.armR.rotation.x = -2.6 + (1 - G.actT / .9) * 3; if (G.actT <= 0) { G.act = null; G.armL.rotation.x = G.armR.rotation.x = 0; G.body.rotation.x = 0; } return; }
  face();
  if (dist < e.T.range + 1 && e.atk <= 0) { e.atk = rage ? 2.2 : 3; G.act = 'slam'; G.actT = 1.15; const p = r.position.clone().add(new V3(dx / dist * 3, 0, dz / dist * 3)); eTele(p, rage ? 6.5 : 5, 1.15, () => { }); return; }
  if (e.throwT <= 0 && dist > 7) {
    e.throwT = rage ? 3.2 : 4.6; G.act = 'throw'; G.actT = .9; const n = rage ? 3 : 1;
    for (let i = 0; i < n; i++) { const tp = (e.tp || player.pos).clone().add(new V3(rand(-2.5, 2.5) * (i ? 1 : .3), 0, rand(-2.5, 2.5) * (i ? 1 : .3))).setY(0); boulder(chest(e).add(new V3(0, 1.5, 0)), tp, 1.2 + i * .15); }
    return;
  }
  if (rage && e.eruptT <= 0) { e.eruptT = 8; sfx('roar'); for (let i = 0; i < 5; i++) { const a = Math.random() * 6.283, d = rand(0, 7), p = (e.tp || player.pos).clone().setY(0).add(new V3(Math.cos(a) * d, 0, Math.sin(a) * d)); eTele(p, 2.4, 1.1 + i * .12, () => { burst(add, p.clone().setY(.3), 40, C.fire, 8, .5, .7, { up: 6, tile: 0 }); shock(p, C.fire, 2.6, .35, 'sphere', { a: .6 }); sfx('fboom'); decal(p, 1.4); hurtArea(p, 2.4, 16); }); } }
  const sp = e.T.speed * slow * (rage ? 1.2 : 1) * (e.root2 > 0 ? .3 : 1);
  if (dist > e.T.range * .7) { r.position.x += dx / dist * sp * dt; r.position.z += dz / dist * sp * dt; G.walk += dt * sp * 1.6; if (Math.sin(G.walk) * Math.sin(G.walk - dt * sp * 1.6) < 0) { shake += .12; sfx('thud'); puff(r.position.clone().setY(.2), 4, [.55, .42, .38], 3, 1.2, .7); } }
}
const boulders = [];
function boulder(from, to, tf, kind = 'rock') {
  let m; if (kind === 'dyn') { m = mk(new THREE.CylinderGeometry(.09, .09, .5, 8), toon('#d8382e'), scene, from.x, from.y, from.z, { ol: .03 }); const sp = glowSprite([3, 1.6, .3], 1.2); sp.position.y = .3; m.add(sp); } else m = mk(new THREE.DodecahedronGeometry(.8, 0), toon('#6a4a46'), scene, from.x, from.y, from.z, { ol: .06 }); tele(to, kind === 'dyn' ? 2.6 : 2.5, tf, () => { });
  boulders.push({ m, from: from.clone(), to: to.clone(), t: 0, tf, kind }); if (NET.host) bcast({ t: 'bd', f: from.toArray().map(r2), to: to.toArray().map(r2), tf, k: kind });
}
function updGolem(dt) {
  for (let i = boulders.length - 1; i >= 0; i--) {
    const b = boulders[i]; b.t += dt; const k = Math.min(1, b.t / b.tf); b.m.position.lerpVectors(b.from, b.to, k); b.m.position.y += Math.sin(k * Math.PI) * 7; b.m.rotation.x += dt * 6; b.m.rotation.z += dt * 4;
    if (k >= 1 && b.kind === 'dyn') { scene.remove(b.m); boulders.splice(i, 1); const p = b.to.clone().setY(.4); shock(p, C.fire, 2.8, .32, 'sphere', { a: .85 }); burst(add, p, 40, C.fire, 8, .45, .5, { up: 3 }); puff(p, 8, [.3, .18, .16], 3, 1.4, 1.1, { up: 2, a: .6 }); flashL(p, C.fire, 50, 14); shake += .25; sfx('fboom'); decal(p, 1.5); for (const z of zones) if (z.t > 0 && Math.hypot(z.x - p.x, z.z - p.z) < z.r + 1) zoneEl(z, 'fire'); hurtArea(p, 2.6, 14); for (const o of within(p, 2.6)) applyEl(o, 'fire', 15); propsIn(p, 2.6); continue; }
    if (k >= 1) { scene.remove(b.m); boulders.splice(i, 1); const p = b.to; shock(p, [2.4, 1.4, .8], 3, .35, 'ring'); burst(smoke, p.clone().setY(.4), 18, [.5, .38, .34], 7, .35, .8, { gr: -18, up: 5, tile: 3 }); puff(p.clone().setY(.3), 10, [.55, .42, .38], 4, 1.5, 1); shake += .4; sfx('thud'); propsIn(p, 2.5); hurtArea(p, 2.5, 20); for (const o of within(p, 2.5)) if (!o.golem) hit(o, 30, '#c9a07a'); }
  }
  for (const e of enemies) {
    const G = e.golem; if (!G) continue;
    if (e.dead) { G.body.rotation.x = Math.min(1.4, G.body.rotation.x + dt * 1.2); continue; }
    G.coreT -= dt; const open = G.coreT > 0;
    G.plates.forEach(pl => { pl.g.position.x += ((open ? pl.sd * -1.5 : pl.sd * -.75) - pl.g.position.x) * Math.min(1, dt * 8); pl.g.rotation.y += ((open ? pl.sd * -.8 : 0) - pl.g.rotation.y) * Math.min(1, dt * 8); });
    const pulse = open ? 1.3 + Math.sin(time * 16) * .4 : .55 + Math.sin(time * 3) * .1; G.coreM.color.setRGB(3 * pulse, 1.1 * pulse, .2 * pulse); G.coreGlow.material.opacity = open ? .9 : .3; G.coreGlow.scale.setScalar(open ? 4.5 : 3);
    if (!G.act && !NET.guest) { const sw = Math.sin(G.walk); G.legL.rotation.x = sw * .5; G.legR.rotation.x = -sw * .5; G.armL.rotation.x = -sw * .35; G.armR.rotation.x = sw * .35; G.body.position.y = Math.abs(Math.cos(G.walk)) * .15; }
    if (Math.random() < dt * 6) add.emit(e.root.position.x + rand(-1.2, 1.2), rand(2, 5), e.root.position.z + rand(-1.2, 1.2), 0, rand(.5, 1.2), 0, [3, 1, .25], .2, .7, { tile: 1 });
  }
}
/* perigos da mina: lava e carrinhos */
let hazT = 0;
function updHazards(dt) {
  const W = world.worlds[curWorld]; if (!W.hazards.length && !W.movers) return; NET.hurtOK = true; try { updHazards2(dt, W); } finally { NET.hurtOK = false; }
}
function updHazards2(dt, W) {
  hazT -= dt; const tick = hazT <= 0; if (tick) hazT = .5;
  for (const h of W.hazards) {
    if (tick && player.ground && Math.hypot(player.pos.x - h.x, player.pos.z - h.z) < h.r) { hurtPlayer(7, new V3(h.x, 0, h.z)); burst(add, player.pos.clone().setY(.5), 12, C.fire, 3, .4, .5, { up: 3 }); }
    for (const e of enemies) if (alive(e) && !e.golem && Math.hypot(e.root.position.x - h.x, e.root.position.z - h.z) < h.r) { if (e.ward !== 'fire') { e.burn = Math.max(e.burn, 1.5); dot(e, 16 * dt, EL.fire.hex); } }
  }
  if (W.movers) for (const c of W.movers) {
    const p = c.getWorldPosition(new V3());
    if (Math.hypot(player.pos.x - p.x, player.pos.z - p.z) < 1.6 && player.pos.y < 1.4) hurtPlayer(12, p);
    for (const e of enemies) if (alive(e) && !e.T.boss) { const dx = e.root.position.x - p.x, dz = e.root.position.z - p.z, d = Math.hypot(dx, dz); if (d < 1.6 + e.T.rad * .5 && (e.cartT || 0) < time) { e.cartT = time + .8; hit(e, 30, '#c9a07a'); e.kv.set(dx / (d || 1) * 14, 0, dz / (d || 1) * 14); sfx('thud'); } }
  }
}
