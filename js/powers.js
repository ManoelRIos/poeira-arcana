/* Poeira Arcana — Tornado, projéteis, avisos de chefe e ações do jogador.
   Script clássico: compartilha o escopo global com os demais arquivos de js/ (ordem definida em js/boot.js). */
/* ================= tornado ================= */
const swirlTex = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d'); x.strokeStyle = '#fff'; x.lineCap = 'round'; for (let i = 0; i < 9; i++) { x.globalAlpha = rand(.4, 1); x.lineWidth = rand(4, 10); x.beginPath(); const y = rand(0, 128); x.moveTo(rand(-20, 40), y); x.quadraticCurveTo(64, y - 25, rand(90, 150), y - 40); x.stroke(); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
function makeTornado(p, dir) {
  const g = new THREE.Group(); g.position.copy(p); const layers = [];
  [[.6, 1.6, 2.2, 0], [1.4, 2.6, 2.4, 2], [2.4, 3.4, 2.2, 4.2]].forEach(([r0, r1, h, y]) => {
    const m = new THREE.MeshBasicMaterial({ map: sandTex().clone(), color: new THREE.Color(['#9a7656', '#b08a64', '#c49c70'][layers.length] || '#b08a64'), transparent: true, opacity: .68, depthWrite: false, side: THREE.DoubleSide, fog: true });
    m.map.needsUpdate = true; m.map.repeat.set(2, 1); const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, h, 20, 1, true), m); mesh.position.y = y + h / 2; mesh.renderOrder = 6; g.add(mesh); layers.push(mesh);
  });
  scene.add(g); const t = { g, layers, size: S.windSize * (weather === 'sand' ? 1.4 : 1), pos: g.position, dir: dir.clone().setY(0).normalize(), t: 5.5 * S.windSize, el: null, zap: 0, drop: 0, tick: 0 }; tornados.push(t); sfx('wind'); return t;
}
function infuse(t, el) {
  if (t.el) return; t.el = el; const id = { fire: 'tfogo', volt: 'tempestade', ice: 'nevasca', tar: 'redemoinho', acid: 'chuva', shadow: 'tsombra' }[el]; combo(id);
  const col = el === 'tar' ? [1.2, .3, 2.2] : EL[el].col; t.layers.forEach(l => { l.material.color.setRGB(col[0] * .6, col[1] * .6, col[2] * .6); if (el === 'tar') { l.material.blending = THREE.NormalBlending; l.material.color.set('#3a1450'); l.material.needsUpdate = true; } });
  t.t = Math.max(t.t, 4.5); shock(t.pos.clone().setY(1), col, 4, .4, 'sphere', { a: .6 }); burst(add, t.pos.clone().setY(1.5), 40, col, 8, .5, .6, { up: 3 });
}
function updTornados(dt) {
  for (let i = tornados.length - 1; i >= 0; i--) {
    const t = tornados[i]; t.t -= dt; const tgt = nearest(t.pos, 9);
    if (tgt) { const d = new V3(tgt.root.position.x - t.pos.x, 0, tgt.root.position.z - t.pos.z).normalize(); t.dir.lerp(d, Math.min(1, dt * 1.2)).normalize(); }
    t.pos.addScaledVector(t.dir, 6.5 * dt); const dc = Math.hypot(t.pos.x, t.pos.z); if (dc > arenaR - 2) { t.dir.set(-t.pos.x, 0, -t.pos.z).normalize(); }
    const sc = t.t < .5 ? Math.max(.01, t.t / .5) : Math.min(1, (5.5 * t.size - t.t) * 4 + .2); t.g.scale.setScalar(sc * t.size);
    t.layers.forEach((l, k) => { l.rotation.y += dt * (6 + k * 2); l.material.map.offset.x += dt * (.8 + k * .3); });
    const col = t.el ? (t.el === 'tar' ? [1.2, .3, 2.2] : EL[t.el].col) : C.wind;
    tornadoFx(t, dt, col);
    if (Math.random() < dt * 10) puff(t.pos.clone().setY(.2), 1, [.9, .7, .55], 3, 1, .8, { a: .5 });
    if (!t.el) { for (const z of zones) if (inZone(z, t.pos)) { infuse(t, { gum: 'ice', toxic: 'acid', abyss: 'shadow' }[z.type] || z.type); break; } }
    for (const pr of props) if (!pr.dead && Math.hypot(pr.x - t.pos.x, pr.z - t.pos.z) < 2.6 * t.size) { if (!t.el) infuse(t, PROPDEF[pr.type].el); triggerProp(pr); }
    t.tick -= dt; const tick = t.tick <= 0; if (tick) t.tick = .5;
    for (const e of enemies) {
      if (!alive(e)) continue; const dx = t.pos.x - e.root.position.x, dz = t.pos.z - e.root.position.z, d = Math.hypot(dx, dz);
      if (d < 5 * t.size) {
        if (e.T.flying) e.grounded = 2.5;
        if (!e.T.boss) { e.kv.x += dx / (d || 1) * 18 * dt; e.kv.z += dz / (d || 1) * 18 * dt; }
        if (d < 3 * t.size) {
          dot(e, 9 * dt * t.size, EL.wind.hex);
          if (!t.el) { if (e.burn > 0) infuse(t, 'fire'); else if (e.charged > 0) infuse(t, 'volt'); else if (e.frozen > 0 || e.chill > .8) infuse(t, 'ice'); }
          if (tick && t.el === 'fire') applyEl(e, 'fire', 8); if (t.el === 'acid') e.corr = Math.max(e.corr || 0, 2); if (t.el === 'shadow') markE(e); if (t.el === 'ice') chill(e, 1.3 * dt); if (t.el === 'tar') e.oil = 3;
        }
      }
    }
    for (const p of projs) if (!t.el && p.type === 'fire' && p.pos.distanceTo(t.pos.clone().setY(p.pos.y)) < 2.5) infuse(t, 'fire');
    if (t.el === 'volt') { t.zap -= dt; if (t.zap <= 0) { t.zap = .3; const e = nearest(t.pos, 7); if (e) { bolt(t.pos.clone().setY(rand(2, 5)), chest(e), .14, C.volt, 3.5); applyEl(e, 'volt', 10); sfx('zap'); } } }
    if (t.el === 'acid') { t.drop -= dt; if (t.drop <= 0) { t.drop = 1.1; if (!zones.some(z => inZone(z, t.pos))) makeZone(t.pos.x, t.pos.z, 'acid', 2.2, 6); } }
    if (t.el === 'tar') { t.drop -= dt; if (t.drop <= 0) { t.drop = .9; if (!zones.some(z => inZone(z, t.pos))) makeZone(t.pos.x, t.pos.z, 'tar', 2.4, 7); } }
    if (t.t <= 0) { scene.remove(t.g); t.layers.forEach(l => { l.material.map.dispose(); l.material.dispose(); l.geometry.dispose(); }); tornados.splice(i, 1); }
  }
}

/* ================= projectiles ================= */
const sph = new THREE.IcosahedronGeometry(1, 1);
function spawnProj(type, pos, vel, o = {}) {
  /* bala e faca de verdade (js/armas.js): malha própria, sem brilho nem rastro de pontos */
  if ((type === 'bullet' || type === 'knife') && typeof armProj === 'function') { const m = armProj(type, pos, vel, o); projs.push({ type, m, pos: pos.clone(), prev: pos.clone(), vel, life: o.life || 2, grav: o.grav || 0, col: o.el ? EL[o.el].col : [2.6, 1.7, .9], src: o.src, el: o.el, small: o.small, pierce: o.pierce || 0, hitSet: [], dmg: o.dmg, keepMesh: true, trav: 0, spin: 0 }); return; }
  const P = { acid: [C.acid, .3, 1.8], shadow: [C.shadow, .26, 1.8], knife: [[2.2, 2.4, 2.6], .12, .45], meteor: [C.gold, .5, 2.6], arcane: [C.arcane, .14, .9], fire: [C.fire, .3, 2.4], tar: [C.tar, .32, 1.6], ice: [C.ice, .28, 1.8], shard: [C.ice, .12, .7] }[type];
  const col = o.el ? EL[o.el].col : P[0], sz = o.small ? P[1] * .6 : P[1];
  const m = new THREE.Mesh(sph, new THREE.MeshBasicMaterial({ color: type === 'tar' ? HDR(.4, .08, .6) : HDR(...col) })); m.scale.setScalar(sz); m.position.copy(pos);
  const gl = glowSprite(col, P[2]); m.add(gl); gl.scale.setScalar(P[2] / P[1]); scene.add(m);
  projs.push({ type, m, pos: pos.clone(), prev: pos.clone(), vel, life: o.life || 2, grav: o.grav || 0, col, src: o.src, el: o.el, small: o.small, pierce: o.pierce || 0, hitSet: [], dmg: o.dmg });
  if (MT_BODY[type]) projBody(projs[projs.length - 1]);
}
function segHit(a, b, c, r) { const ab = b.clone().sub(a), t = clamp(c.clone().sub(a).dot(ab) / (ab.lengthSq() || 1), 0, 1); return a.clone().addScaledVector(ab, t).distanceTo(c) < r; }
function updProjs(dt) {
  for (let i = projs.length - 1; i >= 0; i--) {
    const p = projs[i]; p.life -= dt; p.prev.copy(p.pos); if (p.grav) p.vel.y += p.grav * dt; p.pos.addScaledVector(p.vel, dt); p.m.position.copy(p.pos); if (p.keepMesh) armFly(p, dt); else if (p.type === 'knife') p.m.lookAt(p.pos.clone().add(p.vel)); let done = false; if (prisms.length && !p.split && p.type !== 'shard' && p.type !== 'meteor') prismCheck(p);
    if (MT_BODY[p.type]) projTrail(p, dt); else if (!p.keepMesh) { const trail = p.type === 'fire' ? 3 : p.type === 'meteor' ? 6 : 1; for (let k = 0; k < trail; k++) add.emit(p.pos.x + rand(-.1, .1), p.pos.y + rand(-.1, .1), p.pos.z + rand(-.1, .1), rand(-.4, .4), rand(-.2, .8), rand(-.4, .4), p.type === 'fire' && Math.random() < .5 ? C.ember : p.col, p.type === 'arcane' || p.type === 'shard' || p.type === 'knife' ? .25 : rand(.35, .6), p.type === 'arcane' || p.type === 'knife' ? .18 : .4, { gr: p.type === 'fire' ? 2 : 0, a: .9 }); }
    if (p.type === 'tar' || p.type === 'ice' || p.type === 'acid') { if (p.pos.y <= .05 || p.life <= 0) { landBlob(p.pos, p.type); done = true; } }
    else {
      const hpr = p.type === 'shard' ? null : props.find(pr => !pr.dead && segHit(p.prev, p.pos, new V3(pr.x, .6, pr.z), .85));
      if (hpr && p.type !== 'fire' && p.type !== 'meteor') { triggerProp(hpr); p.life = 0; }
      let he = null; for (const e of enemies) { if (!alive(e) || e === p.src || p.hitSet.includes(e)) continue; if (segHit(p.prev, p.pos, chest(e), e.T.rad + (p.type === 'fire' ? .3 : .1))) { he = e; break; } }
      const out = p.pos.y <= .1 || p.life <= 0 || Math.hypot(p.pos.x, p.pos.z) > arenaR + 8 || !!hpr;
      if (he || out) {
        done = true;
        if (p.type === 'shadow') shadowBurst(he ? chest(he) : p.pos.clone());
        else if (p.type === 'meteor') meteorExplode(p.pos.clone().setY(Math.max(.3, p.pos.y)), p.el);
        else if (p.type === 'fire') fireExplode(he ? chest(he) : p.pos.clone().setY(Math.max(.3, p.pos.y)), p.small);
        else if (p.type === 'shard') { if (he) { hit(he, 16, EL.ice.hex); chill(he, .7); } burst(add, p.pos, 6, C.ice, 3, .2, .25, { tile: 3 }); }
        else {
          if (p.keepMesh) armImpact(p, he, hpr); else burst(add, p.pos, 8, C.arcane, 4, .25, .25, { tile: 1 });
          if (he) {
            let dmg = p.dmg || (p.type === 'knife' ? 8 : 11); const crit = (p.type === 'knife' && (player.stealthT > 0 || Math.random() < .25)) || ((p.type === 'arcane' || p.type === 'knife' || p.type === 'bullet') && Math.random() < (S.crit || 0)); if (crit) { dmg *= 2.3; num(chest(he).setY(he.T.chest + 1.3), 'Crítico!', '#ffe08a', true); } const dir = p.vel.clone().setY(0).normalize();
            if (he.T.shield && he.frozen <= 0) { const f = new V3(Math.sin(he.root.rotation.y), 0, Math.cos(he.root.rotation.y)); if (f.dot(dir) < -.4) { dmg = 3; num(chest(he).setY(he.T.chest + .9), 'Bloqueio', '#c9c2d6'); if (p.keepMesh) armSparks(p.pos, p.vel); else burst(add, p.pos, 8, C.gold, 4, .2, .2, { tile: 1 }); } }
            if (he.frozen > 0) dmg *= 2;
            if (dmg > 3) hit(he, dmg, '#e0c8ff'); else hit(he, dmg, '#9a92a8');
            if (!he.T.boss) he.kv.addScaledVector(dir, 1.2);
            if (p.el && !he.dead) applyEl(he, p.el, 8);
            if (p.pierce > 0 && !out) { p.pierce--; p.hitSet.push(he); done = false; }
            if (he.charged > 0 && !he.dead) { const n = nearest(he.root.position, 8, [he]); if (n) { bolt(chest(he), chest(n), .14, C.volt, 3); hit(n, 9, EL.volt.hex); n.charged = Math.max(n.charged, 1.5); sfx('zap'); } }
          } else if (!p.keepMesh) puff(p.pos.clone().setY(.15), 3, [.9, .7, .55], 1.5, .5, .5, { up: 1 });
        }
      }
    }
    if (done) { scene.remove(p.m); if (!p.keepMesh) { if (!p.m.material.userData.keep) p.m.material.dispose(); if (p.m.children[0]) p.m.children[0].material.dispose(); } projs.splice(i, 1); }
  }
  for (let i = eprojs.length - 1; i >= 0; i--) {
    const p = eprojs[i]; p.life -= dt; p.prev.copy(p.pos);
    if (p.homing) { const to = (p.tgt || player.pos).clone().setY(1.2).sub(p.pos).normalize().multiplyScalar(p.vel.length()); p.vel.lerp(to, Math.min(1, dt * p.homing)); }
    p.pos.addScaledVector(p.vel, dt); p.m.position.copy(p.pos); if (p.tracer) armFly(p, dt); else if (p.spell) magSpellFly(p, dt); else if (p.type === 'bolt') p.m.lookAt(p.pos.clone().add(p.vel));
    if (!p.tracer && !p.spell) add.emit(p.pos.x, p.pos.y, p.pos.z, 0, 0, 0, p.col, p.type === 'orb' ? .6 : .3, .25, { a: .8 });
    let done = p.life <= 0 || p.pos.y < .1;
    if (!done && segHit(p.prev, p.pos, player.pos.clone().setY(1.1), blocking ? 1.2 : .75)) { if (blocking && heroKey === 'knight') { done = true; const dir = aim.point.clone().sub(p.pos).normalize(); spawnProj('arcane', p.pos.clone(), dir.multiplyScalar(55), { life: 1.4, dmg: 22 }); num(player.pos.clone().setY(2.6), 'Refletido!', '#6fe3ff'); burst(add, p.pos, 14, C.gold, 5, .3, .3, { tile: 1 }); sfx('zap'); } else if (player.inv <= 0) { hurtPlayer(p.dmg, p.pos); done = true; if (p.petrify && !player.dead) { player.petT = 2.2; num(player.pos.clone().setY(2.6), 'Petrificado!', '#a8c49a', true); } } }
    if (!done && NET.host && !p.ghost) for (const rp of remotes) if (!rp.dead && segHit(p.prev, p.pos, rp.pos.clone().setY(1.1), .75)) { if (!rp.inv) { netHurt(rp, p.dmg, p.pos); done = true; } break; }
    if (done) { if (p.tracer) armImpact(p, null, null); else if (p.spell) magSpellHit(p); else burst(add, p.pos, 10, p.col, 4, .3, .3, { tile: 1 }); scene.remove(p.m); if (!p.tracer) p.m.traverse(o => o.material && o.material.dispose()); eprojs.splice(i, 1); }
  }
}
function enemyShoot(e) {
  if (e.T.ranged === 'dyn') { const to = (e.tp || player.pos).clone().setY(0).add(new V3(rand(-1.5, 1.5), 0, rand(-1.5, 1.5))); boulder(chest(e).add(new V3(0, .6, 0)), to, 1.1, 'dyn'); sfx('eshot'); return; }
  const from = chest(e).add(new V3(Math.sin(e.root.rotation.y) * .8, .2, Math.cos(e.root.rotation.y) * .8)), to = (e.tp || player.pos).clone().setY(1.1), dir = to.sub(from).normalize(); if (weather === 'sand') dir.applyAxisAngle(new V3(0, 1, 0), rand(-.25, .25));
  let m; if (e.T.ranged === 'bolt') { m = new THREE.Mesh(new THREE.BoxGeometry(.08, .08, .9), new THREE.MeshBasicMaterial({ color: HDR(3, 1.4, .5) })); m.add(glowSprite([2, .8, .3], 1.2)); }
  else { m = new THREE.Mesh(sph, new THREE.MeshBasicMaterial({ color: HDR(2.4, .5, 2.8) })); m.scale.setScalar(.3); const gs = glowSprite([2, .4, 2.4], 2); gs.scale.setScalar(2 / .3); m.add(gs); }
  m.position.copy(from); scene.add(m); sfx('eshot');
  eprojs.push({ m, type: e.T.ranged, pos: from.clone(), prev: from.clone(), vel: dir.multiplyScalar(e.T.ranged === 'bolt' ? 28 : 13), dmg: e.T.dmg, life: 3.5, col: e.T.ranged === 'bolt' ? [3, 1.4, .5] : [2.4, .5, 2.8], homing: e.T.ranged === 'orb' ? 1.4 : 0, tgt: e.tp, tgtPid: e.tgk }); netEproj(eprojs[eprojs.length - 1]);
}

/* ================= telegraphs (boss) ================= */
function tele(p, r, dur, fn) {
  const g = new THREE.Group(); g.position.set(p.x, .09, p.z);
  const ring = new THREE.Mesh(new THREE.RingGeometry(.94, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: HDR(3, .4, .3), transparent: true, depthWrite: false }));
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: HDR(1.6, .15, .1), transparent: true, opacity: .45, depthWrite: false }));
  ring.scale.setScalar(r); g.add(ring, disc); ring.renderOrder = disc.renderOrder = 3; scene.add(g); teles.push({ g, ring, disc, r, t: 0, dur, fn });
}
function updTeles(dt) { for (let i = teles.length - 1; i >= 0; i--) { const o = teles[i]; o.t += dt; const k = Math.min(1, o.t / o.dur); o.disc.scale.setScalar(o.r * k); o.ring.material.opacity = .6 + Math.sin(time * 30) * .3; if (k >= 1) { scene.remove(o.g); o.g.traverse(m => m.material && m.material.dispose()); teles.splice(i, 1); o.fn(); } } }

/* ================= actions ================= */
function attack() { if (heroKey === 'mage') shoot(); else if (heroKey === 'rogue') throwKnife(); else swing(heroKey === 'barbarian'); }
function throwKnife() {
  cd.gun = .13 * S.gunRate; player.fireT = .9; player.shots++; const pel = S.elemShot && H.lastEl && player.shots % 4 === 0 ? H.lastEl : null;
  const o = handPos().addScaledVector(camDir, .3), dir = aim.point.clone().sub(o).normalize();
  spawnProj('knife', o, dir.clone().multiplyScalar(76), { life: 1.1, pierce: 1 + S.pierce, el: pel }); if (S.splitShot && Math.random() < S.splitShot) [-.12, .12].forEach(a => spawnProj('knife', o.clone(), dir.clone().applyAxisAngle(new V3(0, 1, 0), a).multiplyScalar(76), { life: 1.1, pierce: 1 + S.pierce, el: pel })); sfx('knife'); hshot('Throw', .2, 3.4);
}
function swing(B) {
  cd.gun = (B ? .62 : .44) * S.gunRate; player.fireT = .9; player.shots++; const pel = S.elemShot && H.lastEl && player.shots % 4 === 0 ? H.lastEl : null;
  player.swingN = (player.swingN || 0) + 1; const a = B ? (player.swingN % 2 ? '2H_Melee_Attack_Chop' : '2H_Melee_Attack_Slice') : (player.swingN % 2 ? '1H_Melee_Attack_Slice_Diagonal' : '1H_Melee_Attack_Slice_Horizontal');
  hshot(a, B ? .5 : .36, B ? 1.7 : 2); sfx('swish');
  player.pendingHit = { t: B ? .17 : .11, range: (B ? 3.6 : 3.1) + S.pierce * .6, cos: B ? .1 : .3, dmg: B ? 28 : 20, kb: B ? 10 : 6, col: HEROES[heroKey].col, el: pel };
}
const slashes = [];
function slashFx(r, hex, full = false) {
  const c = new THREE.Color(hex), g = new THREE.RingGeometry(.55, 1, 32, 1, full ? 0 : -Math.PI * .42, full ? Math.PI * 2 : Math.PI * .84).rotateX(-Math.PI / 2);
  const m = new THREE.MeshBasicMaterial({ color: HDR(c.r * 2.4, c.g * 2.4, c.b * 2.4), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(g, m); mesh.position.copy(player.pos).setY(1.1); mesh.rotation.y = yaw - Math.PI / 2; mesh.scale.setScalar(r * .8); mesh.renderOrder = 7; scene.add(mesh); slashes.push({ mesh, t: .2, r });
}
function updSlashes(dt) { for (let i = slashes.length - 1; i >= 0; i--) { const o = slashes[i]; o.t -= dt; o.mesh.material.opacity = Math.max(0, o.t / .2); o.mesh.scale.setScalar(o.r * (1 - o.t * 1.2 + .24)); if (o.t <= 0) { scene.remove(o.mesh); o.mesh.geometry.dispose(); o.mesh.material.dispose(); slashes.splice(i, 1); } } }
function meleeHit(h, around = false) {
  const f = new V3(Math.sin(yaw), 0, Math.cos(yaw)); let n = 0; slashFx(h.range, h.col, around);
  for (const e of enemies) {
    if (!alive(e) || e.root.position.y > 2.5) continue; const dx = e.root.position.x - player.pos.x, dz = e.root.position.z - player.pos.z, d = Math.hypot(dx, dz) || .01;
    if (d > h.range + e.T.rad * .6) continue; if (!around && d > 1.3 && (dx * f.x + dz * f.z) / d < h.cos) continue; n++;
    let dmg = h.dmg * (Math.random() < (S.crit || 0) ? 2 : 1); if (e.frozen > 0) dmg *= 2; const ch = e.charged > 0; hit(e, dmg, h.col); if (!e.dead && h.el) applyEl(e, h.el, 8);
    if (!e.T.boss && e.elite !== 'blind') e.kv.set(dx / d * h.kb, 0, dz / d * h.kb); burst(add, chest(e), 8, C.gold, 5, .3, .25, { tile: 1 });
    if (ch && !e.dead) { const o = nearest(e.root.position, 8, [e]); if (o) { bolt(chest(e), chest(o), .14, C.volt, 3); hit(o, 9, EL.volt.hex); o.charged = Math.max(o.charged, 1.5); } }
  }
  for (const pr of props) if (!pr.dead && Math.hypot(pr.x - player.pos.x, pr.z - player.pos.z) < h.range + .5) triggerProp(pr);
  if (n) { shake += .16; freeze = Math.max(freeze, .045); sfx('thud'); if (player.furyT > 0) { player.hp = Math.min(player.maxHp, player.hp + 2 * n); burst(add, player.pos.clone().setY(1.4), 6, C.blood, 2, .3, .4, { tile: 1 }); } }
}
function altAction() {
  if (heroKey === 'barbarian') { if (cd.alt > 0 || player.dead) return; cd.alt = CD.alt * S.cdMul; player.spinT = 1.3; player.spinTick = 0; hplay('U', '2H_Melee_Attack_Spinning', { force: true, speed: 1.5 }); hplay('L', '2H_Melee_Attack_Spinning', { force: true, speed: 1.5 }); H.full = 1.3; sfx('wind'); }
  else if (heroKey === 'knight') blocking = true; else aiming = true;
}
function shoot() {
  cd.gun = CD.gun * S.gunRate; player.fireT = .9; player.shots++; const pel = S.elemShot && H.lastEl && player.shots % 4 === 0 ? H.lastEl : null; const o = handPos().addScaledVector(camDir, .3), dir = aim.point.clone().sub(o).normalize();
  spawnProj('arcane', o, dir.clone().multiplyScalar(62), { life: 1.4, pierce: S.pierce, el: pel }); if (S.splitShot && Math.random() < S.splitShot) [-.12, .12].forEach(a => spawnProj('arcane', o.clone(), dir.clone().applyAxisAngle(new V3(0, 1, 0), a).multiplyScalar(62), { life: 1.4, pierce: S.pierce, el: pel })); burst(add, o, 5, C.arcane, 3, .3, .12, { tile: 1 }); flashL(o, C.arcane, 6, 6); sfx('gun'); hshot('1H_Ranged_Shoot', .25, 2.2);
}
function cast(el) {
  if (!NET.replay && !kitHas(el)) return;
  if (cd[el] > 0 || player.dead) return; cd[el] = CD[el] * S.cdMul; if (el !== 'wind') H.lastEl = el; player.fireT = 1.2; H.orbCol = EL[el].col; H.orb.material.color.setRGB(...EL[el].col);
  const o = handLPos(); handCast(el, o);
  if (el === 'fire') { const dir = aim.point.clone().sub(o).normalize(); spawnProj('fire', o, dir.multiplyScalar(34), { life: 2 }); sfx('fire'); hshot('Spellcast_Shoot', .5, 1.8); }
  else if (el === 'shadow') { const dir = aim.point.clone().sub(o).normalize(); spawnProj('shadow', o, dir.clone().multiplyScalar(42), { life: 1.6 }); if (S.shadowSplit) [-.25, .25].forEach(a => spawnProj('shadow', o, dir.clone().applyAxisAngle(new V3(0, 1, 0), a).multiplyScalar(42), { life: 1.6 })); samp('phaser', .4, 1.2); hshot('Spellcast_Shoot', .5, 1.8); }
  else if (el === 'tar' || el === 'ice' || el === 'acid') {
    const T = aim.point.clone().setY(0), off = T.clone().sub(player.pos).setY(0); if (off.length() > 24) off.setLength(24); T.copy(player.pos).add(off).setY(0);
    const tf = .45 + off.length() * .02, G = -24; const thr = Tg => spawnProj(el, o, new V3((Tg.x - o.x) / tf, (-o.y) / tf - .5 * G * tf, (Tg.z - o.z) / tf), { grav: G, life: 4 }); thr(T);
    if (el === 'tar' && S.tarMulti) { const sd = new V3(-off.z, 0, off.x).normalize().multiplyScalar(4.5 * S.tarSize); thr(T.clone().add(sd)); thr(T.clone().sub(sd)); } sfx('dodge'); hshot('Throw', .55, 1.9);
  } else if (el === 'volt') { lightning(); hshot('Spellcast_Raise', .55, 1.9); }
  else if (el === 'wind') { const d = new V3(Math.sin(yaw), 0, Math.cos(yaw)); if (S.windTwin) [-.45, .45].forEach(a => { const d2 = d.clone().applyAxisAngle(new V3(0, 1, 0), a); makeTornado(player.pos.clone().addScaledVector(d2, 2.5).setY(0), d2); }); else makeTornado(player.pos.clone().addScaledVector(d, 2.5).setY(0), d); hshot('Spellcast_Shoot', .5, 1.6); }
}
function lightning(second = false) {
  if (S.voltDouble && !second) setTimeout(() => { if (state === 'play') lightning(true); }, 300);
  let P0 = aim.point.clone(); const off = P0.clone().sub(player.pos); if (off.length() > 42) P0.copy(player.pos).add(off.setLength(42));
  const first = (aim.enemy && alive(aim.enemy)) ? aim.enemy : nearest(P0, 3.2), targets = [];
  if (first) { targets.push(first); let cur = first; for (let i = 0; i < 4 + S.chain + (weather === 'rain' ? 2 : 0); i++) { const n = nearest(cur.root.position, 8, targets); if (!n) break; targets.push(n); cur = n; } }
  const gp = first ? chest(first) : new V3(P0.x, 0, P0.z); if (prisms.length) prismBolt(gp, targets);
  bolt(gp.clone().add(new V3(rand(-3, 3), 30, rand(-3, 3))), gp, .34, C.volt, 9, 18); bolt(gp.clone().add(new V3(rand(-4, 4), 26, rand(-4, 4))), gp, .2, C.volt, 4, 14); for (let i = 1; i < targets.length; i++) bolt(chest(targets[i - 1]), chest(targets[i]), .22, C.volt, 4.5);
  flashL(gp, C.volt, 90, 24); shake += .35; wflash = Math.max(wflash, .12); sfx('volt'); boltGround(gp);
  for (const pr of props) if (!pr.dead && Math.hypot(pr.x - gp.x, pr.z - gp.z) < 2.6) triggerProp(pr);
  const pts = [gp, ...targets.map(e => e.root.position)]; for (const z of zones) if (pts.some(q => inZone(z, q))) zoneEl(z, 'volt');
  for (const t of tornados) if (!t.el && pts.some(q => t.pos.distanceTo(new V3(q.x, 0, q.z)) < 3.5)) infuse(t, 'volt');
  if (!first) for (const e of within(gp, 2)) applyEl(e, 'volt', 20);
  targets.forEach((e, i) => applyEl(e, 'volt', i ? 22 : 32));
}
function dodge() {
  if (cd.dodge > 0 || player.dead || player.dodgeT > 0 || player.spinT > 0) return; cd.dodge = CD.dodge; tut.dodged = true;
  const mv = moveVec(); player.dodgeDir.copy(mv.lengthSq() > 0 ? mv : new V3(Math.sin(yaw), 0, Math.cos(yaw))); player.dodgeT = .42; player.inv = .4; fovK = 7; if (S.dodgeFire) makeZone(player.pos.x, player.pos.z, 'fire', 2, 3);
  hfull('Dodge_Forward', .42, { speed: 1.55, fade: .06 }); sfx('dodge');
  if (S.dodgeBlast) { const c = player.pos.clone().setY(1); propsIn(c, 3.4); shock(c, C.arcane, 3.4, .35, 'sphere', { a: .7 }); shock(c, C.arcane, 4.4, .4, 'ring'); burst(add, c, 30, C.arcane, 8, .4, .4, { tile: 1 }); flashL(c, C.arcane, 40, 12); for (const e of within(c, 3.4)) { hit(e, 18, UCOL.arc); if (!e.T.boss) { const dx = e.root.position.x - c.x, dz = e.root.position.z - c.z, d = Math.hypot(dx, dz) || 1; e.kv.set(dx / d * 14, 0, dz / d * 14); } } } puff(player.pos.clone().setY(.2), 10, [.7, .56, .42], 4, .9, .6, { up: 1 });
}
function jump() { if (player.dead || player.dodgeT > 0 || player.leap) return; if (!player.ground) { if (!S.dblJump || player.dj) return; player.dj = true; player.vy = 9.5; sfx('jump'); burst(add, player.pos.clone().setY(.6), 14, [1.4, 1.1, .9], 3, .3, .5, { tile: 1 }); return; } player.dj = false; player.vy = 10.5; player.ground = false; sfx('jump'); hfull('Jump_Start', .2, { speed: 1.8, fade: .06 }); puff(player.pos.clone().setY(.15), 8, [.7, .56, .42], 3, .7, .5); }


/* ---------- habilidade única do herói (Z) ---------- */
function skill() {
  if (cd.skill > 0 || player.dead || state !== 'play') return; cd.skill = CD.skill * S.cdMul; const D = HEROES[heroKey], f = new V3(Math.sin(yaw), 0, Math.cos(yaw));
  if (!NET.replay) pop('combo', D.skill.n, D.col);
  if (heroKey === 'mage') {
    const mv = moveVec(), dir = mv.lengthSq() > 0 ? mv : f, from = player.pos.clone(); blink(from);
    player.pos.addScaledVector(dir, 9); collide(player.pos, .55); player.inv = Math.max(player.inv, .35); blink(player.pos.clone()); samp('phaser', .6, .8); fovK = 8;
    for (let i = 0; i <= 8; i++) { const q = from.clone().lerp(player.pos, i / 8); add.emit(q.x, rand(.4, 2), q.z, 0, .4, 0, C.arcane, .5, .5, { tile: 1 }); }
  } else if (heroKey === 'barbarian') {
    player.furyT = 6; sfx('roar'); shock(player.pos.clone(), C.blood, 4, .45, 'ring'); burst(add, player.pos.clone().setY(1.3), 50, C.blood, 7, .45, .6, { up: 2 }); flashL(player.pos, C.blood, 60, 14); shake += .4; hshot('Cheer', .6, 1.6);
  } else if (heroKey === 'rogue') {
    player.stealthT = 3; player.inv = Math.max(player.inv, .3); const p = player.pos.clone(); puff(p.clone().setY(.6), 50, [.55, .5, .62], 7, 2.6, 2.2, { up: 1, jit: 2, a: .85 }); sfx('dodge'); samp('cloth', .7);
    for (const e of within(p, 6)) { e.stun = Math.max(e.stun, .6); }
  } else if (heroKey === 'knight') {
    player.chargeT = .45; player.chargeDir = f.clone(); player.chargeHit = []; player.inv = Math.max(player.inv, .5); fovK = 9; sfx('dodge'); hfull('Dodge_Forward', .45, { speed: 1.2, fade: .05 }); hplay('U', 'Blocking', { force: true });
  }
}
function blink(p) {
  const c = p.clone().setY(1); shock(c, C.arcane, 3.2, .35, 'sphere', { a: .7 }); shock(c, C.arcane, 4, .4, 'ring'); burst(add, c, 40, C.arcane, 7, .4, .5, { tile: 1 }); flashL(c, C.arcane, 50, 14);
  propsIn(c, 3.2); for (const e of within(c, 3.2)) { hit(e, 25, '#d6b4ff'); if (!e.dead && !e.T.boss) { const dx = e.root.position.x - c.x, dz = e.root.position.z - c.z, d = Math.hypot(dx, dz) || 1; e.kv.set(dx / d * 12, 0, dz / d * 12); } }
}
