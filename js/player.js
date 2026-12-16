/* Poeira Arcana — Movimento e animação do herói.
   Script clássico: compartilha o escopo global com os demais arquivos de js/ (ordem definida em js/boot.js). */
/* ================= player update ================= */
const keys = new Set(); const K = k => keys.has(k);
function moveInput() { if (NET.paused) return [0, 0]; if (touchMv && (touchMv.x || touchMv.y)) return [touchMv.x, touchMv.y]; if (padMv) return [padMv.x, padMv.y]; return [(K('d') || K('arrowright') ? 1 : 0) - (K('a') || K('arrowleft') ? 1 : 0), (K('w') || K('arrowup') ? 1 : 0) - (K('s') || K('arrowdown') ? 1 : 0)]; }
function moveVec() { if (NET.mv) return NET.mv.clone(); const [mx, mz] = moveInput(), f = new V3(Math.sin(yaw), 0, Math.cos(yaw)), r = new V3(-Math.cos(yaw), 0, Math.sin(yaw)); const v = f.multiplyScalar(mz).addScaledVector(r, mx); return v.lengthSq() > 0 ? v.normalize() : v; }
function collide(p, rad) { for (const c of colliders) { const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = c.r + rad; if (d < m && d > 1e-4) { p.x = c.x + dx / d * m; p.z = c.z + dz / d * m; } } const d = Math.hypot(p.x, p.z); if (d > arenaR - 1) { p.x *= (arenaR - 1) / d; p.z *= (arenaR - 1) / d; } }
function updPlayer(dt) {
  for (const k in cd) cd[k] = Math.max(0, cd[k] - dt); player.inv -= dt; player.fireT -= dt; player.furyT -= dt; player.stealthT -= dt; H.shot -= dt; H.full -= dt;
  const [mx, mz] = moveInput(), mv = moveVec(); let moving = false;
  if (player.dead) { } else if (player.chargeT > 0) {
    player.chargeT -= dt; player.pos.addScaledVector(player.chargeDir, 26 * dt); if (Math.random() < .8) puff(player.pos.clone().setY(.3), 1, [.7, .56, .42], 4, 1, .5, { a: .6 }); add.emit(player.pos.x, 1.2, player.pos.z, 0, .3, 0, C.volt, .5, .3, { a: .6 });
    for (const e of enemies) { if (!alive(e) || player.chargeHit.includes(e)) continue; const dx = e.root.position.x - player.pos.x, dz = e.root.position.z - player.pos.z, d = Math.hypot(dx, dz); if (d < 1.6 + e.T.rad * .5) { player.chargeHit.push(e); hit(e, 30, HEROES.knight.col, true); if (!e.dead) { e.stun = Math.max(e.stun, e.T.boss ? .4 : 1.6); if (!e.T.boss) { const sd = new V3(-player.chargeDir.z, 0, player.chargeDir.x), s2 = Math.sign(sd.x * dx + sd.z * dz) || 1; e.kv.set((sd.x * s2 + player.chargeDir.x) * 12, 0, (sd.z * s2 + player.chargeDir.z) * 12); } } shake += .25; sfx('thud'); samp('metalH', .6); burst(add, chest(e), 14, C.gold, 6, .35, .3, { tile: 1 }); } }
    for (const pr of props) if (!pr.dead && Math.hypot(pr.x - player.pos.x, pr.z - player.pos.z) < 1.8) triggerProp(pr);
  } else if (player.dodgeT > 0) {
    player.dodgeT -= dt; const sp = 8 + 16 * (player.dodgeT / .42); player.pos.addScaledVector(player.dodgeDir, sp * dt);
    if (player.ground && Math.random() < .5) puff(player.pos.clone().setY(.15), 1, [.44, .35, .26], 1.5, .7, .55, { up: .5, a: .4 }); /* poeira levantada pela esquiva */
  } else if (mv.lengthSq() > 0) { const sp = (mz < -.1 ? 5.4 : 7.6) * (aiming ? .62 : 1) * (blocking ? .5 : 1) * (player.spinT > 0 ? .8 : 1) * (player.furyT > 0 ? 1.3 : 1) * (player.ground ? 1 : .9); player.pos.addScaledVector(mv, sp * dt); moving = true; }
  if (player.leap) tickLeap(dt, true); else { player.vy -= 30 * dt; player.pos.y += player.vy * dt; }
  if (player.pos.y <= 0) { player.pos.y = 0; if (!player.ground) { player.ground = true; player.landT = .2; sfx('land'); if (!player.dead) hfull('Jump_Land', .22, { speed: 2, fade: .05 }); puff(player.pos.clone().setY(.15), 8, [.7, .56, .42], 3, .7, .5); } player.vy = 0; }
  collide(player.pos, .55);
  if (moving && player.ground) { player.step -= dt; if (player.step <= 0) { player.step = .3; sfx('step'); puff(player.pos.clone().setY(.12), 2, [.7, .56, .42], 1, .5, .5, { up: .6, a: .5 }); } }
  if (player.furyT > 0 && Math.random() < .6) add.emit(player.pos.x + rand(-.5, .5), rand(.3, 2.2), player.pos.z + rand(-.5, .5), 0, rand(1, 2), 0, C.blood, .35, .5, { a: .8 });
  if (player.stealthT > 0 && Math.random() < .5) smoke.emit(player.pos.x + rand(-.6, .6), rand(.3, 1.8), player.pos.z + rand(-.6, .6), 0, .4, 0, [.55, .5, .62], .8, .8, { tile: 2, a: .4, grow: 1.4 });
  if (player.pendingHit) { player.pendingHit.t -= dt; if (player.pendingHit.t <= 0) { meleeHit(player.pendingHit); player.pendingHit = null; } }
  if (player.spinT > 0) { player.spinT -= dt; player.spinTick -= dt; if (player.spinTick <= 0) { player.spinTick = .22; meleeHit({ range: 3.3, dmg: 13, kb: 7, col: HEROES.barbarian.col }, true); } if (Math.random() < .7) puff(player.pos.clone().setY(.3), 1, [.7, .56, .42], 5, 1, .5, { a: .6 }); }
  // facing
  const faceYaw = player.dodgeT > 0 && !player.dodgeSide ? Math.atan2(player.dodgeDir.x, player.dodgeDir.z) : yaw; /* esquiva lateral (js/magias.js) mantém o rosto para a frente */
  if (player.spinT > 0) H.root.rotation.y += dt * 15; else { let dy = faceYaw - H.root.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); H.root.rotation.y += dy * (1 - Math.exp(-dt * (player.dodgeT > 0 ? 30 : 20))); }
  H.root.position.copy(player.pos);
  // animation layers
  if (!player.dead && H.full <= 0) {
    let L; if (!player.ground) L = 'Jump_Idle'; else if (!moving) L = 'Idle'; else if (mz > .3) L = 'Running_A'; else if (mz < -.3) L = 'Walking_Backwards'; else L = mx > 0 ? 'Running_Strafe_Right' : 'Running_Strafe_Left';
    hplay('L', L, { speed: L === 'Walking_Backwards' ? 1.5 : 1 });
    if (H.shot <= 0) hplay('U', blocking ? 'Blocking' : (H.D.zoom && (player.fireT > 0 || aiming)) ? '1H_Ranged_Aiming' : L, { fade: .2, speed: L === 'Walking_Backwards' ? 1.5 : 1 });
  }
  if (H.spineBase) H.spine.quaternion.copy(H.spineBase);
  H.mixer.update(dt);
  if (H.spine) { H.spineBase = H.spine.quaternion.clone(); if (!player.dead) H.spine.rotateX(-pitch * .5); }
  /* orbe da mão esquerda: só aparece logo depois de lançar um elemento (js/armas.js marca H.castT) */
  const hp = handLPos(), ok = time < (H.castT || 0); H.orb.visible = ok; H.orb.position.copy(hp); H.orb.scale.setScalar((.6 + Math.sin(time * 8) * .1) * (ok ? Math.min(1, (H.castT - time) * 1.5) : 0));
  if (ok && Math.random() < .25) add.emit(hp.x, hp.y, hp.z, rand(-.2, .2), rand(.2, .6), rand(-.2, .2), H.orbCol, .14, .35, { a: .6, tile: 1 });
  H.root.visible = !(player.inv > 0 && player.dodgeT <= 0 && Math.floor(time * 30) % 2 === 0);
}
function die() {
  if (NET.on) { player.dead = true; blocking = false; firing = false; hfull('Death_A', 99, { speed: 1, fade: .1 }); pop('wavebn', 'Você caiu! Volta na próxima onda', '#ff6b6b'); if (NET.host) setTimeout(netCheckOver, 50); return; }
  player.dead = true; blocking = false; hfull('Death_A', 99, { speed: 1, fade: .1 }); state = 'over'; firing = false; setTimeout(() => { try { document.exitPointerLock(); } catch (e) { } showResults(); renderMeta(); show('overov'); }, 1600); }

