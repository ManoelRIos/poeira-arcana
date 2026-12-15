/* Poeira Arcana — Troca de arena e a Bruxa.
   Script clássico: compartilha o escopo global com os demais arquivos de js/ (ordem definida em js/boot.js). */
/* ---------- mundos ---------- */
function setWorld(i) {
  curWorld = i; arenaR = world.worlds[i].R || ARENA; world.worlds.forEach((w, k) => w.root.visible = k === i); const L = LIGHTS[i];
  hemi.color.setHex(L.hemi[0]); hemi.groundColor.setHex(L.hemi[1]); hemi.intensity = L.hemi[2]; sun.color.setHex(L.sun[0]); sun.intensity = L.sun[1]; lightDir = L.dir;
  scene.fog.color.set(L.fog[0]); scene.fog.near = L.fog[1]; scene.fog.far = L.fog[2]; applyEnv(i); RIM.value.set(L.rim); bloom.strength = L.bloom[0]; bloom.threshold = L.bloom[1];
  for (const pr of props) scene.remove(pr.g); props.length = 0; propQ.length = 0;
  for (const z of zones) scene.remove(z.g); zones.length = 0; for (const t of tornados) scene.remove(t.g); tornados.length = 0;
  colliders.length = 0; colliders.push(...world.worlds[i].colliders);
}
/* ---------- bruxa ---------- */
function witchAI(e, dt, dist, dx, dz, face, slow) {
  const r = e.root; e.fly = Math.min(1, (e.fly || 0) + dt * .8); const rage = e.hp < e.maxHp * .5;
  e.vT = (e.vT ?? 2) - dt; e.ringT = (e.ringT ?? 6) - dt; e.curseT = (e.curseT ?? 8) - dt; e.sumT = (e.sumT ?? 12) - dt; e.blinkT = (e.blinkT ?? 6) - dt;
  face(); let mx = 0, mz = 0;
  if (dist > 13) { mx = dx / dist; mz = dz / dist; } else if (dist < 8) { mx = -dx / dist; mz = -dz / dist; } else { mx = -dz / dist * e.strafe; mz = dx / dist * e.strafe; if (Math.random() < dt * .25) e.strafe *= -1; }
  if (e.st === 'cast') { e.stT -= dt; if (e.stT <= 0) e.st = 'chase'; }
  else { const sp = e.T.speed * slow * (e.root2 > 0 ? .3 : 1); r.position.x += mx * sp * dt; r.position.z += mz * sp * dt; eplay(e, 'Walking_D_Skeletons', { speed: 1.1 }); }
  if (e.vT <= 0) { e.vT = rage ? 1.7 : 2.5; e.st = 'cast'; e.stT = .6; eplay(e, 'Spellcast_Shoot', { once: true, force: true, speed: 1.4 }); setTimeout(() => { if (e.dead || state !== 'play') return; const n = rage ? 7 : 5; for (let i = 0; i < n; i++) witchOrb(e, (i - (n - 1) / 2) * .22, 14, .8); sfx('eshot'); }, 250); }
  if (e.ringT <= 0) { e.ringT = rage ? 5 : 7.5; for (let i = 0; i < 14; i++) witchOrb(e, 0, 9, 0, i / 14 * 6.283); sfx('eshot'); }
  if (e.curseT <= 0) { e.curseT = rage ? 6 : 9; for (let i = 0; i < 3; i++) setTimeout(() => { if (e.dead || state !== 'play') return; const p = (e.tp || player.pos).clone().setY(0).add(new V3(rand(-1.5, 1.5), 0, rand(-1.5, 1.5))); eTele(p, 2.8, 1, () => curseBlast(p)); }, i * 450); }
  if (e.sumT <= 0) { e.sumT = rage ? 11 : 15; e.st = 'cast'; e.stT = 1.4; eplay(e, 'Spellcasting', { once: true, force: true }); sfx('roar'); for (let i = 0; i < (rage ? 5 : 3); i++) setTimeout(() => { if (state === 'play' && !e.dead) spawnEnemy(Math.random() < .7 ? 'minion' : 'mage'); }, 300 + i * 250); }
  if (rage && e.blinkT <= 0) {
    e.blinkT = 6; const G = [.6, 2.4, 1.2]; puff(r.position.clone().setY(1.5), 20, [.45, .3, .6], 5, 1.6, 1, { up: 1 }); burst(add, r.position.clone().setY(2), 30, G, 8, .4, .5, { tile: 1 });
    const a = Math.random() * 6.283, d = rand(11, 16); const tq = e.tp || player.pos; let nx = tq.x + Math.cos(a) * d, nz = tq.z + Math.sin(a) * d; const L = Math.hypot(nx, nz); if (L > arenaR - 3) { nx *= (arenaR - 3) / L; nz *= (arenaR - 3) / L; }
    r.position.x = nx; r.position.z = nz; burst(add, r.position.clone().setY(2), 30, G, 8, .4, .5, { tile: 1 }); sfx('zap');
  }
  r.position.y = (1.4 + Math.sin(time * 2) * .35) * e.fly;
  if (Math.random() < dt * 14) add.emit(r.position.x + rand(-.8, .8), r.position.y + rand(0, 1), r.position.z + rand(-.8, .8), 0, -1, 0, [.5, 2.2, 1.1], .35, .6, { a: .7 });
}
function witchOrb(e, off, speed, homing, abs = null) {
  const from = chest(e).add(new V3(0, .4, 0)); let dir;
  if (abs != null) { from.y = 1.2; dir = new V3(Math.cos(abs), 0, Math.sin(abs)); } else { dir = (e.tp || player.pos).clone().setY(1.1).sub(from).normalize().applyAxisAngle(new V3(0, 1, 0), off); }
  const m = new THREE.Mesh(sph, new THREE.MeshBasicMaterial({ color: HDR(.6, 2.6, 1.3) })); m.scale.setScalar(.32); const gs = glowSprite([.4, 2, 1], 2); gs.scale.setScalar(2 / .32); m.add(gs); m.position.copy(from); scene.add(m);
  const ep = { m, type: 'orb', pos: from.clone(), prev: from.clone(), vel: dir.multiplyScalar(speed), dmg: 12, life: 4.5, col: [.6, 2.6, 1.3], homing, tgt: e.tp, tgtPid: e.tgk }; eprojs.push(ep); netEproj(ep);
}
function curseBlast(p) {
  const G = [.6, 2.6, 1.3], c = p.clone().setY(.5); shock(c, G, 3, .4, 'sphere', { a: .7 }); shock(c, G, 3.6, .4, 'ring'); burst(add, c, 40, G, 8, .5, .7, { up: 4 }); flashL(c, G, 60, 14); sfx('fboom'); decal(p, 2);
  hurtArea(p, 2.8, 18);
}
