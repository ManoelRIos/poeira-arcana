/* Poeira Arcana — Comportamento dos inimigos e do Xerife.
   Script clássico: compartilha o escopo global com os demais arquivos de js/ (ordem definida em js/boot.js). */
/* ================= enemy update ================= */
function updEnemies(dt) {
  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i], r = e.root;
    if (e.dead) { e.dying -= dt; e.mixer.update(dt); if (e.dying < .8) r.position.y -= dt * 1.2; if (e.dying <= 0) { scene.remove(r); e.mats.forEach(m => m.dispose()); enemies.splice(i, 1); if (e === boss) boss = null; } continue; }
    e.hitT -= dt;
    if (e.st === 'spawn') { e.stT -= dt; e.mixer.update(dt); if (Math.random() < .3) puff(r.position.clone().setY(.2), 1, [.9, .7, .55], 2, .7 * e.s, .6, { up: 1 }); if (e.stT <= 0) { e.st = 'chase'; } continue; }
    const c = chest(e);
    if (e.corr > 0) { e.corr -= dt; if (Math.random() < dt * 6) add.emit(r.position.x + rand(-.4, .4) * e.s, rand(.3, e.T.chest * 1.3), r.position.z + rand(-.4, .4) * e.s, 0, -.8, 0, C.acid, .22, .5, { a: .8 }); }
    if (e.mark > 0) { e.mark -= dt; if (Math.random() < dt * 8) add.emit(r.position.x + rand(-.3, .3), e.T.chest * 1.6 + (e.root.position.y || 0) + rand(0, .4), r.position.z + rand(-.3, .3), 0, .6, 0, C.shadow, .3, .5, { tile: 1, a: .9 }); }
    if (e.shadowFire > 0) e.shadowFire -= dt;
    if (e.burn > 0) { e.burn -= dt; if (e.ward !== 'fire') dot(e, (e.oil > 0 ? 11 : 6) * (e.shadowFire > 0 ? 2 : 1) * dt, e.shadowFire > 0 ? COMBOS.chama.c : EL.fire.hex); if (Math.random() < dt * 30) add.emit(r.position.x + rand(-.4, .4) * e.s, rand(.3, e.T.chest * 1.4), r.position.z + rand(-.4, .4) * e.s, 0, rand(1, 2.5), 0, Math.random() < .5 ? C.fire : C.ember, rand(.3, .55), .45, { gr: 1, tile: Math.random() < .3 ? 3 : 0 }); if (e.dead) continue; }
    if (e.charged > 0) { e.charged -= dt; if (Math.random() < dt * 12) add.emit(r.position.x + rand(-.5, .5) * e.s, rand(.3, e.T.chest * 1.5), r.position.z + rand(-.5, .5) * e.s, rand(-2, 2), rand(-1, 2), rand(-2, 2), C.volt, .25, .15, { dr: 3, tile: 1 }); }
    if (e.oil > 0) { e.oil -= dt; if (Math.random() < dt * 5) smoke.emit(r.position.x + rand(-.3, .3), rand(.3, e.T.chest), r.position.z + rand(-.3, .3), 0, 0, 0, [.12, .05, .15], .25, .6, { gr: -8, dr: 0, tile: 2, grow: 1 }); }
    if (e.chill > 0 && e.frozen <= 0) { e.chill = Math.max(0, e.chill - dt * .4); if (Math.random() < dt * e.chill * 6) add.emit(c.x + rand(-.4, .4), c.y + rand(-.6, .6), c.z + rand(-.4, .4), 0, -.3, 0, C.ice, .2, .5, { tile: 1 }); }
    if (e.frozen > 0) { e.frozen -= dt; if (e.frozen <= 0) { unfreeze(e); burst(add, c, 14, C.ice, 4, .3, .4, { tile: 3 }); } }
    r.position.x += e.kv.x * dt; r.position.z += e.kv.z * dt; e.kv.multiplyScalar(Math.exp(-dt * 6));
    const tg = pickTarget(e), tp = tg ? tg.pos : player.pos; e.tp = tp;
    const dx = tp.x - r.position.x, dz = tp.z - r.position.z, dist = Math.hypot(dx, dz) || 1;
    e.atk -= dt; e.shootT -= dt; e.root2 -= dt;
    const slow = (e.chill > 0 ? 1 - Math.min(.5, e.chill * .25) : 1) * (zones.some(z => (z.type === 'tar' || z.type === 'toxic' || z.type === 'rift') && inZone(z, r.position)) ? .4 : 1);
    if (e.frozen > 0) { }
    else if (e.stun > 0) { e.stun -= dt; e.mixer.timeScale = .15; r.rotation.z = Math.sin(time * 45) * .05; }
    else {
      e.mixer.timeScale = slow; r.rotation.z = 0;
      const face = () => { let a = Math.atan2(dx, dz) - r.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); r.rotation.y += a * Math.min(1, dt * 8); };
      if (!tg && !e.T.boss && e.st !== 'hit') {
        e.st = 'chase'; if (e.wd === undefined || Math.random() < dt * .6) e.wd = Math.random() * 6.283; const sp = e.T.speed * .45 * slow;
        r.position.x += Math.cos(e.wd) * sp * dt; r.position.z += Math.sin(e.wd) * sp * dt; let a = Math.atan2(Math.cos(e.wd), Math.sin(e.wd)) - r.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); r.rotation.y += a * Math.min(1, dt * 5);
        eplay(e, e.T.run || 'Walking_D_Skeletons', { speed: .8 }); if (state === 'play' && Math.random() < dt * 1.5) num(chest(e).setY(e.T.chest + 1.2), '?', '#c9c2d6');
      }
      else if (e.st === 'hit') { e.stT -= dt; if (e.stT <= 0) e.st = 'chase'; }
      else if (e.st === 'attack') {
        face(); e.stT -= dt;
        if (!e.didHit && e.stT < e.hitAt) { e.didHit = true; const reach = e.T.range + .6; if (dist < reach && Math.abs(tp.y) < 1.5) { const had = hurtTarget(tg, e.T.dmg, r.position); if (had && e.T.poison) poisonTarget(tg, e.T.poison); if (had && e.elite === 'vamp') { e.hp = Math.min(e.maxHp, e.hp + e.maxHp * .15); num(chest(e).setY(e.T.chest * 1.25 + .8), '+vida', ELITE.vamp.hex); burst(add, player.pos.clone().setY(1.3), 14, ELITE.vamp.col, 5, .3, .5, { tile: 1 }); } } if (e.T.boss) { shock(r.position.clone().add(new V3(Math.sin(r.rotation.y) * 2.5, 0, Math.cos(r.rotation.y) * 2.5)), [3, .8, .4], 4, .35, 'ring'); shake += .5; sfx('slam'); } }
        if (e.stT <= 0) { e.st = 'chase'; e.atk = e.T.boss ? 1.4 : rand(.9, 1.3); }
      } else if (e.st === 'shoot') {
        face(); e.stT -= dt; if (e.T.ranged === 'bolt' && Math.random() < .5) beam(chest(e), player.pos.clone().setY(1.1), [1.6, .2, .1], 1.2, .03);
        if (!e.didHit && e.stT < .25) { e.didHit = true; enemyShoot(e); }
        if (e.stT <= 0) { e.st = 'chase'; e.shootT = rand(2.2, 3.4); }
      } else if (e.T.boss) (e.T.bossAI || (e.type === 'witch' ? witchAI : e.type === 'golem' ? golemAI : e.type === 'final' ? finalAI : bossAI))(e, dt, dist, dx, dz, face, slow);
      else if (e.T.ai && CAI[e.T.ai]) CAI[e.T.ai](e, dt, dist, dx, dz, face, slow, tg, tp);
      else {
        const stuck = e.root2 > 0, sp = e.T.speed * (e.spMul || 1) * slow * (e.burn > 0 ? 1.12 : 1) * (stuck ? 0 : 1); let moving = false;
        if (e.T.ranged) {
          face(); let mvx = 0, mvz = 0;
          if (dist > e.T.keep + 2) { mvx = dx / dist; mvz = dz / dist; } else if (dist < e.T.keep - 3) { mvx = -dx / dist; mvz = -dz / dist; } else { mvx = -dz / dist * e.strafe * .6; mvz = dx / dist * e.strafe * .6; if (Math.random() < dt * .3) e.strafe *= -1; }
          if (mvx || mvz) { r.position.x += mvx * sp * dt; r.position.z += mvz * sp * dt; moving = true; }
          if (e.shootT <= 0 && dist < 30 && state === 'play') { e.st = 'shoot'; e.didHit = false; e.stT = e.T.ranged === 'bolt' ? .85 : 1; eplay(e, e.T.ranged === 'bolt' ? '1H_Ranged_Shoot' : 'Spellcast_Shoot', { once: true, force: true, speed: e.T.ranged === 'bolt' ? 1.1 : 1.3 }); }
        } else {
          face(); if (dist > e.T.range * .85 && state === 'play') { r.position.x += dx / dist * sp * dt; r.position.z += dz / dist * sp * dt; moving = true; }
          if (dist < e.T.range + .3 && e.atk <= 0 && state === 'play') { e.st = 'attack'; e.didHit = false; e.stT = .75; e.hitAt = .38; eplay(e, '1H_Melee_Attack_Chop', { once: true, force: true, speed: 1.5, fade: .08 }); }
        }
        if (e.st === 'chase') eplay(e, moving ? e.T.run : 'Idle_Combat', { speed: moving ? (e.T.run === 'Walking_D_Skeletons' ? 1.4 : 1.1) : 1 });
      }
    }
    for (const o of enemies) { if (o === e || o.dead) continue; const sx = r.position.x - o.root.position.x, sz = r.position.z - o.root.position.z, d2 = sx * sx + sz * sz, m = (e.T.rad + o.T.rad) * .75; if (d2 < m * m && d2 > 1e-5) { const d = Math.sqrt(d2), pu = (m - d) * .5 * (o.T.boss ? 1.6 : 1) * (e.T.boss ? .2 : 1); r.position.x += sx / d * pu; r.position.z += sz / d * pu; } }
    if (!e.T.ghost) collide(r.position, e.T.rad * .6);
    if (e.frozen <= 0) e.mixer.update(dt);
    if (e.ice) e.ice.position.set(r.position.x, e.T.chest * .75, r.position.z);
    const f = e.flash > 0 ? .9 : 0; e.flash -= dt; let gr = [0, 0, 0];
    if (e.frozen > 0) gr = [.25, .5, .8]; else if (e.burn > 0) gr = [.6, .18, 0]; else if (e.charged > 0) gr = [0, .25 + .15 * Math.sin(time * 20), .45]; else if (e.chill > 0) gr = [.1 * e.chill, .2 * e.chill, .35 * e.chill];
    for (const m of e.mats) m.emissive.setRGB(f + gr[0], f + gr[1], f + gr[2]);
    if (e.wardRing) e.wardRing.rotation.y += dt * 2;
    if (e.elite) {
      const E = ELITE[e.elite]; e.eRing.rotation.y -= dt * 2.5; e.eRing.material.opacity = .6 + Math.sin(time * 6) * .25;
      if (Math.random() < dt * 14) add.emit(r.position.x + rand(-.6, .6) * e.s, rand(.2, e.T.chest * 1.6), r.position.z + rand(-.6, .6) * e.s, 0, rand(.8, 2), 0, E.col, rand(.25, .45), .6, { tile: e.elite === 'veloz' ? 1 : 0, a: .8 });
      if (e.elite === 'fogo') { e.auraT -= dt; if (e.auraT <= 0 && state === 'play') { e.auraT = .8; hurtArea(r.position, 2.6, 5, 99); } if (Math.random() < dt * 20) add.emit(r.position.x + rand(-1.4, 1.4), .3, r.position.z + rand(-1.4, 1.4), 0, rand(1.5, 3), 0, C.fire, .45, .5, { gr: 1, tile: 3 }); }
      if (e.elite === 'veloz' && Math.random() < dt * 18) smoke.emit(r.position.x, .4, r.position.z, 0, .3, 0, [.85, .95, 1], .5, .4, { tile: 2, a: .4, grow: 1.4 });
      if (e.elite === 'blind') e.kv.multiplyScalar(.5);
    }
  }
}
function bossAI(e, dt, dist, dx, dz, face, slow) {
  const r = e.root; e.bT = (e.bT ?? 0) - dt; e.spinCd = (e.spinCd ?? 6) - dt; e.sumCd = (e.sumCd ?? 10) - dt; e.slamCd = (e.slamCd ?? 8) - dt;
  const rage = e.hp < e.maxHp * .5;
  if (e.st === 'spin') {
    e.stT -= dt; const sp = 5.2 * slow; r.position.x += dx / dist * sp * dt; r.position.z += dz / dist * sp * dt; r.rotation.y += dt * 14; e.tick = (e.tick ?? 0) - dt;
    if (Math.random() < .5) puff(r.position.clone().setY(.3), 1, [.95, .75, .55], 6, 1.3, .6, { a: .6 }); if (e.tick <= 0) { e.tick = .4; hurtArea(r.position, 3.6, 12, 99); }
    if (e.stT <= 0) { e.st = 'chase'; e.spinCd = rage ? 6 : 9; } return;
  }
  if (e.st === 'taunt' || e.st === 'slam') { e.stT -= dt; if (e.stT <= 0) e.st = 'chase'; return; }
  face();
  if (e.sumCd <= 0) { e.st = 'taunt'; e.stT = 1.6; e.sumCd = rage ? 11 : 15; eplay(e, 'Taunt', { once: true, force: true, speed: 1.3 }); sfx('roar'); for (let i = 0; i < (rage ? 5 : 3); i++) setTimeout(() => { if (state === 'play' && !e.dead) spawnEnemy(Math.random() < .7 ? 'minion' : 'rogue'); }, 300 + i * 250); return; }
  if (rage && e.slamCd <= 0) {
    e.st = 'slam'; e.stT = 1.5; e.slamCd = 7; eplay(e, '2H_Melee_Attack_Chop', { once: true, force: true, speed: .8 }); const p = r.position.clone();
    eTele(p, 7, 1.15, () => { if (e.dead) return; shock(p, [3, .8, .3], 9, .5, 'ring'); shock(p, [3, .6, .2], 6, .4, 'sphere', { a: .5 }); puff(p.clone().setY(.4), 30, [.95, .75, .55], 9, 2, 1.2, { jit: 4 }); shake += 1; sfx('slam'); decal(p, 4); hurtArea(p, 7, 28, 1); });
    return;
  }
  if (e.spinCd <= 0 && dist < 16) { e.st = 'spin'; e.stT = 3; eplay(e, '2H_Melee_Attack_Spin', { speed: 1.2 }); return; }
  if (dist < e.T.range + .5 && e.atk <= 0) {
    e.st = 'attack'; e.didHit = false; e.stT = 1.05; e.hitAt = .45; eplay(e, '2H_Melee_Attack_Chop', { once: true, force: true, speed: 1.25, fade: .08 });
    const p = r.position.clone().add(new V3(dx / dist * 2.5, 0, dz / dist * 2.5)); eTele(p, 3.2, .6, () => { });
    return;
  }
  const sp = e.T.speed * slow * (rage ? 1.25 : 1) * (e.root2 > 0 ? .3 : 1); if (dist > e.T.range * .8) { r.position.x += dx / dist * sp * dt; r.position.z += dz / dist * sp * dt; eplay(e, 'Walking_D_Skeletons', { speed: 1.3 }); } else eplay(e, 'Idle_Combat');
}

