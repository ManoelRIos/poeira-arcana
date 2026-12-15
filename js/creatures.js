/* Poeira Arcana — Criaturas das regiões (montadas com formas simples e animadas por código).
   Escorpião e Abutre no Cânion, Fantasma no Cemitério, Kobold Dinamiteiro na Mina.
   Cada uma é fraca contra um elemento (dano em dobro e aviso "Fraco!").
   Script clássico: compartilha o escopo global com os demais arquivos de js/ (ordem definida em js/boot.js). */
Object.assign(TYPES, {
  scorpion: { name: 'Escorpião', proc: 'scorpion', scale: 1, hp: 48, speed: 4.3, dmg: 9, range: 1.9, chest: .6, rad: .8, pts: 45, weak: 'ice', poison: 3 },
  vulture: { name: 'Abutre', proc: 'vulture', scale: 1, hp: 34, speed: 6, dmg: 11, range: 1.6, chest: .4, rad: .8, pts: 45, weak: 'wind', flying: true, ai: 'vulture' },
  ghost: { name: 'Fantasma', proc: 'ghost', scale: 1, hp: 62, speed: 3.3, dmg: 12, range: 1.7, chest: 1.1, rad: .7, pts: 55, weak: 'shadow', resist: .5, ghost: true },
  kobold: { name: 'Kobold Dinamiteiro', proc: 'kobold', scale: 1, hp: 40, speed: 3.6, dmg: 14, ranged: 'dyn', keep: 12, chest: .7, rad: .6, pts: 50, weak: 'fire' }
});
Object.assign(TNAME, { scorpion: 'Escorpiões', vulture: 'Abutres', ghost: 'Fantasmas', kobold: 'Kobolds', golem: 'Golem', final: 'Arauto' });
const CREG = [['scorpion', 2, .15], ['vulture', 3, .12], ['ghost', 1, .24], ['kobold', 2, .2]];
const REGION_CR = { 0: ['scorpion', 'vulture'], 1: ['ghost'], 2: ['kobold'] };

function makeCreature(type) {
  const T = TYPES[type], root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const P = { body }, mats = [];
  const M = (hex, o) => { const m = toon(hex, o); mats.push(m); return m; };
  if (type === 'scorpion') {
    const sh = M('#c4643a'), dk = M('#8e3f26'), tip = new THREE.MeshBasicMaterial({ color: HDR(1.6, 2.4, .4) });
    mk(new THREE.SphereGeometry(.5, 12, 8), sh, body, 0, .45, 0, { s: [1.1, .55, 1.5], ol: .03 });
    mk(new THREE.SphereGeometry(.32, 10, 8), sh, body, 0, .45, .72, { s: [1.1, .7, 1], ol: .03 });
    [-1, 1].forEach(sd => { const c = new THREE.Group(); c.position.set(sd * .45, .45, .85); body.add(c); mk(new THREE.CylinderGeometry(.08, .1, .55, 6), dk, c, 0, 0, .25, { rx: 1.4, ol: .02 }); mk(new THREE.SphereGeometry(.18, 8, 6), sh, c, 0, 0, .55, { s: [1, .7, 1.4], ol: .02 }); mk(new THREE.ConeGeometry(.07, .32, 5), dk, c, sd * -.08, 0, .78, { rx: 1.57, ol: .02 }); P['claw' + sd] = c; });
    P.legs = []; for (let i = 0; i < 3; i++) for (const sd of [-1, 1]) { const l = new THREE.Group(); l.position.set(sd * .42, .42, .35 - i * .38); body.add(l); mk(new THREE.CylinderGeometry(.05, .04, .75, 5), dk, l, sd * .3, -.15, 0, { rz: sd * 1, ol: .015 }); P.legs.push({ g: l, sd, i }); }
    const tail = new THREE.Group(); tail.position.set(0, .55, -.62); body.add(tail); P.tail = tail; let par = tail;
    for (let k = 0; k < 4; k++) { const seg = new THREE.Group(); seg.position.set(0, k ? .3 : 0, k ? -.05 : 0); seg.rotation.x = k ? -.55 : -.9; par.add(seg); mk(new THREE.SphereGeometry(.17 - k * .02, 8, 6), sh, seg, 0, .15, 0, { s: [1, 1.3, 1], ol: .02 }); par = seg; }
    const st = new THREE.Mesh(new THREE.ConeGeometry(.08, .35, 6), tip); st.position.set(0, .35, .05); st.rotation.x = .6; outline(st, .02); par.add(st);
    [-.12, .12].forEach(x => mk(new THREE.SphereGeometry(.05, 6, 4), new THREE.MeshBasicMaterial({ color: '#1a0a10' }), body, x, .62, .95, { ol: false, shadow: false }));
  } else if (type === 'vulture') {
    const fe = M('#4a3530'), fe2 = M('#2e2124'), sk = M('#d98a8a'), bk = M('#e8c46a');
    mk(new THREE.SphereGeometry(.45, 12, 8), fe, body, 0, 0, 0, { s: [.8, .7, 1.3], ol: .03 });
    mk(new THREE.SphereGeometry(.3, 10, 8), M('#e9dccb'), body, 0, .15, .42, { s: [1, .7, .8], ol: .02 });
    const head = new THREE.Group(); head.position.set(0, .3, .7); body.add(head); mk(new THREE.SphereGeometry(.2, 10, 8), sk, head, 0, 0, 0, { ol: .02 }); mk(new THREE.ConeGeometry(.07, .28, 6), bk, head, 0, -.04, .22, { rx: 1.6, ol: .02 });
    [-.08, .08].forEach(x => mk(new THREE.SphereGeometry(.035, 6, 4), new THREE.MeshBasicMaterial({ color: '#1a0a10' }), head, x, .07, .15, { ol: false, shadow: false }));
    [-1, 1].forEach(sd => { const w = new THREE.Group(); w.position.set(sd * .3, .12, 0); body.add(w); mk(new THREE.BoxGeometry(1.5, .06, .7), fe2, w, sd * .78, 0, -.05, { ol: .02 }); mk(new THREE.BoxGeometry(.7, .05, .45), fe, w, sd * 1.65, -.02, -.15, { ry: sd * -.3, ol: .02 }); P['wing' + sd] = w; });
    mk(new THREE.BoxGeometry(.5, .05, .5), fe2, body, 0, .05, -.7, { ry: .785, ol: .02 }); P.head = head;
  } else if (type === 'ghost') {
    const gm = M('#e6eeff', { transparent: true, opacity: .78, rim: .9 });
    mk(new THREE.SphereGeometry(.55, 16, 10, 0, 6.283, 0, Math.PI / 2), gm, body, 0, 1.25, 0, { ol: false });
    const sk = new THREE.Mesh(new THREE.CylinderGeometry(.55, .78, 1.1, 16, 3, true), gm); sk.position.y = .7; body.add(sk); P.skirt = sk;
    const pos = sk.geometry.attributes.position; P.skirtY = []; for (let i = 0; i < pos.count; i++) P.skirtY.push(pos.getY(i));
    const eye = new THREE.MeshBasicMaterial({ color: '#1a0a2a' }); [-.18, .18].forEach(x => mk(new THREE.SphereGeometry(.09, 8, 6), eye, body, x, 1.32, .47, { s: [1, 1.4, .6], ol: false, shadow: false }));
    mk(new THREE.SphereGeometry(.11, 8, 6), eye, body, 0, 1.08, .5, { s: [1, 1.3, .5], ol: false, shadow: false });
    const gl = glowSprite([.8, 1.2, 2.2], 3); gl.position.y = 1; gl.material.opacity = .35; body.add(gl); P.gl = gl; P.gm = gm;
  } else {
    const sk = M('#7a8a3a'), sk2 = M('#5c6a2a'), cl = M('#8a5a3a'), dyn = M('#d8382e');
    mk(new THREE.CylinderGeometry(.28, .34, .6, 10), cl, body, 0, .55, 0, { ol: .03 });
    const head = new THREE.Group(); head.position.set(0, 1.05, .05); body.add(head); P.head = head;
    mk(new THREE.SphereGeometry(.3, 12, 8), sk, head, 0, 0, 0, { ol: .03 }); mk(new THREE.SphereGeometry(.16, 8, 6), sk2, head, 0, -.07, .28, { s: [1, .8, 1.2], ol: .02 });
    [-1, 1].forEach(sd => mk(new THREE.ConeGeometry(.1, .42, 5), sk, head, sd * .3, .12, -.02, { rz: sd * -1.2, ol: .02 }));
    [-.11, .11].forEach(x => mk(new THREE.SphereGeometry(.045, 6, 4), new THREE.MeshBasicMaterial({ color: HDR(2.4, 1.6, .2) }), head, x, .06, .25, { ol: false, shadow: false }));
    P.legs = [-1, 1].map(sd => { const l = new THREE.Group(); l.position.set(sd * .14, .3, 0); body.add(l); mk(new THREE.CylinderGeometry(.07, .06, .32, 6), sk2, l, 0, -.15, 0, { ol: .02 }); return l; });
    const arm = new THREE.Group(); arm.position.set(.32, .75, 0); body.add(arm); P.arm = arm; mk(new THREE.CylinderGeometry(.05, .05, .38, 6), sk, arm, 0, -.15, 0, { ol: .02 });
    const stick = mk(new THREE.CylinderGeometry(.06, .06, .3, 8), dyn, arm, 0, -.35, .05, { rx: 1.3, ol: .02 }); const sp = glowSprite([3, 1.6, .3], .9); sp.position.set(0, .2, 0); stick.add(sp); P.spark = sp;
  }
  const wm = 1 + wave * .12, hp = Math.round(T.hp * wm);
  return { type, T, root, mixer: { update() { }, timeScale: 1 }, acts: {}, cur: null, mats, hp, maxHp: hp, s: 1, burn: 0, charged: 0, chill: 0, frozen: 0, stun: 0, oil: 0, root2: 0, kv: new V3(), atk: rand(.5, 1.2), shootT: rand(1.5, 3), st: 'spawn', stT: 1, flash: 0, dotAcc: 0, dead: false, dying: 0, ice: null, ward: null, wardRing: null, strafe: Math.random() < .5 ? 1 : -1, hitT: 0, cr: P, lp: new V3(), wk: 0, phaseT: rand(3, 6), phase: 0 };
}

/* IA do abutre: circula alto e mergulha no alvo */
const CAI = {
  vulture(e, dt, dist, dx, dz, face, slow, tg, tp) {
    const r = e.root, gnd = e.grounded > 0; if (gnd) e.grounded -= dt; e.diveT = (e.diveT ?? rand(2.5, 4)) - dt; let ty = gnd ? .9 : 5.2;
    if (e.st === 'dive') {
      e.stT -= dt; const sp = 15 * slow; r.position.x += dx / dist * sp * dt; r.position.z += dz / dist * sp * dt; ty = 1.1; face();
      if (!e.didHit && dist < 1.8 && r.position.y < 2.2) { e.didHit = true; hurtTarget(tg, e.T.dmg, r.position); }
      if (e.didHit || e.stT <= 0) { e.st = 'chase'; e.diveT = rand(3, 5); }
    } else {
      const a = Math.atan2(r.position.z - tp.z, r.position.x - tp.x) + dt * .9 * e.strafe, tx = tp.x + Math.cos(a) * 7, tz = tp.z + Math.sin(a) * 7, vx = tx - r.position.x, vz = tz - r.position.z, d = Math.hypot(vx, vz) || 1, sp = e.T.speed * (e.spMul || 1) * slow;
      r.position.x += vx / d * Math.min(d, sp * dt); r.position.z += vz / d * Math.min(d, sp * dt);
      let ya = Math.atan2(vx, vz) - r.rotation.y; ya = Math.atan2(Math.sin(ya), Math.cos(ya)); r.rotation.y += ya * Math.min(1, dt * 5);
      if (e.diveT <= 0 && !gnd && tg && state === 'play') { e.st = 'dive'; e.stT = 1.5; e.didHit = false; samp('phaser', .35, .6); }
    }
    r.position.y += (ty - r.position.y) * Math.min(1, dt * (e.st === 'dive' ? 6 : 2.5));
  }
};
function weakMod(e, cat) {
  const T = e.T; if (!T.weak && !T.ghost) return 1;
  if (T.ghost && e.phase > 0 && !(e.mark > 0)) { if ((e.weakT || 0) < time) { e.weakT = time + 1; num(chest(e).setY(e.T.chest + 1.4), 'Imaterial', '#c9c2d6'); } return 0; }
  if (cat === T.weak) { if ((e.weakT || 0) < time) { e.weakT = time + 1.2; num(chest(e).setY(e.T.chest + 1.5), 'Fraco!', EL[T.weak].hex, true); } return 2; }
  return T.resist || 1;
}
function updCreatures(dt) {
  for (const e of enemies) {
    const P = e.cr; if (!P) continue; const r = e.root, b = P.body;
    const sp = Math.hypot(r.position.x - e.lp.x, r.position.z - e.lp.z) / Math.max(dt, 1e-4); e.lp.copy(r.position); e.wk += dt * Math.min(14, sp * 2.2);
    if (e.dead) { b.rotation.z = Math.min(1.5, b.rotation.z + dt * 2.5); if (e.type === 'vulture') r.position.y = Math.max(0, r.position.y - dt * 6); continue; }
    if (e.st === 'spawn') b.position.y = -1 + Math.max(0, 1 - e.stT); else b.position.y += (0 - b.position.y) * Math.min(1, dt * 8);
    if (e.type === 'scorpion') {
      P.legs.forEach(L => { L.g.rotation.x = Math.sin(e.wk + L.i * 2 + (L.sd > 0 ? Math.PI : 0)) * .45; });
      const atk = e.st === 'attack'; P.tail.rotation.x += ((atk ? .9 : Math.sin(time * 2) * .1) - P.tail.rotation.x) * Math.min(1, dt * (atk ? 14 : 4));
      [-1, 1].forEach(sd => { P['claw' + sd].rotation.y = sd * (.2 + Math.sin(time * 6 + sd) * .15); });
    } else if (e.type === 'vulture') {
      const dive = e.st === 'dive', f = dive ? .15 : Math.sin(time * 9 + e.strafe) * .6; P['wing-1'].rotation.z = f; P['wing1'].rotation.z = -f;
      b.rotation.x += ((dive ? .5 : 0) - b.rotation.x) * Math.min(1, dt * 6); P.head.rotation.y = Math.sin(time * 1.7) * .4;
    } else if (e.type === 'ghost') {
      if (!NET.guest) { e.phaseT -= dt; if (e.phase > 0) { e.phase -= dt; if (e.phase <= 0) e.phaseT = rand(4, 6); } else if (e.phaseT <= 0 && !(e.mark > 0)) e.phase = 1.6; }
      const fade = e.phase > 0 && !(e.mark > 0); P.gm.opacity += ((fade ? .12 : .78) - P.gm.opacity) * Math.min(1, dt * 6); P.gl.material.opacity = fade ? .08 : .35;
      b.position.y = .35 + Math.sin(time * 2.4 + e.strafe) * .18; b.rotation.z = Math.sin(time * 1.6) * .06;
      const pos = P.skirt.geometry.attributes.position; for (let i = 0; i < pos.count; i++) if (P.skirtY[i] < 0) { const a = Math.atan2(pos.getZ(i), pos.getX(i)); pos.setY(i, P.skirtY[i] + Math.sin(a * 5 + time * 6) * .08); } pos.needsUpdate = true;
      if (Math.random() < dt * 6) smoke.emit(r.position.x + rand(-.4, .4), .3, r.position.z + rand(-.4, .4), 0, .3, 0, [.8, .85, 1], .4, .8, { tile: 2, a: fade ? .05 : .25, grow: 1.4 });
    } else {
      P.legs.forEach((l, i) => l.rotation.x = Math.sin(e.wk + i * Math.PI) * .6); P.head.rotation.z = Math.sin(e.wk * .5) * .08;
      const thr = e.st === 'shoot'; P.arm.rotation.x += ((thr ? -2.4 : -.3) - P.arm.rotation.x) * Math.min(1, dt * (thr ? 10 : 4)); P.spark.material.opacity = .6 + Math.random() * .4;
      if (Math.random() < dt * 10) { const w = P.spark.getWorldPosition(new V3()); add.emit(w.x, w.y, w.z, rand(-.5, .5), rand(.5, 1.5), rand(-.5, .5), C.gold, .1, .25, { tile: 1 }); }
    }
  }
}
/* veneno do escorpião em quem joga nesta tela */
function updPoison(dt) {
  if (!(player.poisonT > 0) || player.dead) return; player.poisonT -= dt; player.hp -= 4 * dt;
  if (Math.random() < dt * 10) add.emit(player.pos.x + rand(-.4, .4), rand(.4, 1.8), player.pos.z + rand(-.4, .4), 0, .8, 0, C.acid, .25, .5, { a: .8 });
  if (player.hp <= 0) { player.hp = 0; die(); }
}
/* kobold que morre pegando fogo explode a dinamite */
function koboldBoom(e) {
  const p = e.root.position.clone().setY(.6); shock(p, C.fire, 3.4, .35, 'sphere', { a: .9 }); shock(p, C.fire, 4.4, .4, 'ring'); burst(add, p, 50, C.fire, 10, .5, .5, { up: 3 }); puff(p, 12, [.3, .18, .16], 4, 1.8, 1.3, { up: 2, a: .6 });
  flashL(p, C.fire, 80, 18); shake += .35; sfx('boom'); decal(p, 2); num(p.clone().setY(2.4), 'BUM!', '#ffb04a', true);
  for (const o of within(p, 3.4)) if (o !== e) applyEl(o, 'fire', 30); for (const z of zones) if (z.t > 0 && Math.hypot(z.x - p.x, z.z - p.z) < z.r + 2) zoneEl(z, 'fire'); hurtArea(p, 3, 12, 99); propsIn(p, 3.4);
}
function creatureWave(n, wi) { const out = []; for (const [t, minW, ch] of CREG) if ((REGION_CR[wi] || []).includes(t) && n >= minW && Math.random() < ch) out.push(t); return out; }
function poisonTarget(tg, s) { if (!tg || tg.decoy) return; if (!tg.rp) player.poisonT = Math.max(player.poisonT || 0, s); else toPid(tg.rp.pid, { t: 'poison', s }); }
