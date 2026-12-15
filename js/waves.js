/* Poeira Arcana — Coletáveis, ondas, câmera e mira.
   Script clássico: compartilha o escopo global com os demais arquivos de js/ (ordem definida em js/boot.js). */
/* ================= pickups & waves ================= */
function spawnCandle(p) {
  const g = new THREE.Group(); g.position.set(p.x, 0, p.z); const m = new THREE.Mesh(new THREE.CylinderGeometry(.14, .17, .45, 8), toon('#f6e7c8')); m.position.y = .22; outline(m, .03); g.add(m);
  const f = glowSprite(C.heal, 1.2); f.position.y = .6; g.add(f); const fl = new THREE.Mesh(new THREE.OctahedronGeometry(.09), new THREE.MeshBasicMaterial({ color: HDR(...C.heal) })); fl.position.y = .58; g.add(fl);
  scene.add(g); pickups.push({ g, f, t: 15 });
}
function updPickups(dt) {
  for (let i = pickups.length - 1; i >= 0; i--) {
    const p = pickups[i]; p.t -= dt; p.f.scale.setScalar(1.1 + Math.sin(time * 9) * .2); if (Math.random() < .15) add.emit(p.g.position.x, .7, p.g.position.z, 0, .7, 0, C.heal, .15, .6, { tile: 1 });
    if (Math.hypot(p.g.position.x - player.pos.x, p.g.position.z - player.pos.z) < 1.4 && state === 'play') { player.hp = Math.min(player.maxHp, player.hp + 15); num(player.pos.clone().setY(2.6), '+15', '#8dff9a'); burst(add, p.g.position.clone().setY(.6), 20, C.heal, 3, .3, .6, { up: 2, tile: 1 }); sfx('pick'); p.t = 0; }
    if (p.t <= 0) { scene.remove(p.g); pickups.splice(i, 1); }
  }
}
function waveList(n) {
  if (runMode === 'exped' && n >= EXP_WAVES) return ['final', 'minion', 'minion', 'warrior', 'warrior'];
  if (n % 5 === 0) return [['boss', 'witch', 'golem'][Math.floor((n - 1) / 5) % 3], 'minion', 'minion', 'minion'];
  const list = [], count = 4 + n * 2;
  for (let i = 0; i < count; i++) { const r = Math.random(); list.push(n >= 3 && r < .14 ? 'mage' : n >= 2 && r < .32 ? 'rogue' : n >= 2 && r < .5 ? 'warrior' : 'minion'); }
  { const wi = Math.floor((n - 1) / 5) % 3; for (let i = 0; i < list.length; i++) { const c = creatureWave(n, wi); if (c.length && list[i] === 'minion') list[i] = pick(c); } }
  return list;
}
function updWaves(dt) {
  if (toSpawn.length) { spawnT -= dt; if (spawnT <= 0 && enemies.filter(e => !e.dead).length < 20) { spawnT = Math.max(.3, .8 - wave * .04); const t = toSpawn.shift(); let el = null; if (!TYPES[t].boss && wave >= 2 && Math.random() < Math.min(.32, .06 + wave * .025) * (daily ? daily.eliteMul : 1) * (weather === 'blood' ? 2 : 1) * (runNight ? 1.5 : 1)) el = pick(Object.keys(ELITE).filter(k => !(k === 'fogo' && TYPES[t].ward))); spawnEnemy(t, el); } }
  else if (!enemies.some(e => !e.dead)) { between -= dt; if (wave > 0 && picked < wave && between <= 2.2) { openPick(); return; } if (between <= 0 && !(runMode === 'exped' && wave >= EXP_WAVES)) { wave++; toSpawn = waveList(wave); between = 3.5; if (NET.host) { bcast({ t: 'wave', n: wave }); onWaveStart(wave); } rollWeather(); if (runMode === 'exped' && wave === EXP_WAVES) { setWeather('blood'); setTimeout(() => pop('wavebn', 'Onda final: o Arauto da Poeira', '#ffd27a'), 60); }
      const wi = Math.floor((wave - 1) / 5) % 3; if (wi !== curWorld) { spawnT = 2; if (NET.host) bcast({ t: 'world', i: wi }); $('fade').classList.add('on'); setTimeout(() => { setWorld(wi); placeProps(); pop('wavebn', world.worlds[wi].name, ['#ffd27a', '#8dffb0', '#ffb04a'][wi]); $('fade').classList.remove('on'); }, 600); } else placeProps(); spawnT = .4; if (wave % 5) pop('wavebn', 'Onda ' + wave, '#ffd27a'); sfx('wave'); if (wave > 1) player.hp = Math.min(player.maxHp, player.hp + 20); } }
}

/* ================= camera & aim ================= */
function updCam(dt) {
  if (state === 'menu' || state === 'load') {
    const a = Math.sin(time * .15) * .45, wide = innerWidth > 900; camera.position.set(Math.sin(a) * 7.2, 2.5, Math.cos(a) * 7.2).add(player.pos); const rt = new V3(Math.cos(a), 0, -Math.sin(a)); camera.lookAt(player.pos.clone().add(new V3(0, 1.5, 0)).addScaledVector(rt, wide ? -2.6 : 0)); camera.getWorldDirection(camDir); camera.fov = 55;
  } else {
    const zm = aiming && H && H.D.zoom; camDist += ((zm ? 4.6 : 7.2) - camDist) * (1 - Math.exp(-dt * 10)); camSh += ((zm ? 1.25 : 1.75) - camSh) * (1 - Math.exp(-dt * 10));
    fovK *= Math.exp(-dt * 5); camera.fov += ((zm ? 50 : 62) + fovK - camera.fov) * (1 - Math.exp(-dt * 10));
    const r = new V3(-Math.cos(yaw), 0, Math.sin(yaw)); camDir.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    const piv = player.pos.clone().add(new V3(0, 2.75, 0)).addScaledVector(r, camSh); const pos = piv.addScaledVector(camDir, -camDist); pos.y = Math.max(.5, pos.y);
    camera.position.copy(pos); camera.lookAt(pos.clone().add(camDir));
  }
  camera.updateProjectionMatrix();
  shake = Math.min(1.3, shake) * Math.exp(-dt * 7); if (shake > .01) { camera.position.x += rand(-1, 1) * shake * .3; camera.position.y += rand(-1, 1) * shake * .3; camera.position.z += rand(-1, 1) * shake * .3; }
}
function computeAim() {
  const o = camera.position, d = camDir; let best = 120, be = null;
  for (const e of enemies) { if (!alive(e)) continue; const c = chest(e), ox = c.x - o.x, oy = c.y - o.y, oz = c.z - o.z, tca = ox * d.x + oy * d.y + oz * d.z; if (tca < 4) continue; const d2 = ox * ox + oy * oy + oz * oz - tca * tca, rr = e.T.rad * 1.1; if (d2 > rr * rr) continue; const t = tca - Math.sqrt(rr * rr - d2); if (t < best) { best = t; be = e; } }
  if (!be && d.y < -.001) { const t = -o.y / d.y; if (t < best) best = t; } aim.point.copy(o).addScaledVector(d, best); aim.enemy = be;
}
function ambient(dt) {
  const c = player.pos;
  if (Math.random() < dt * 20) smoke.emit(c.x + rand(-25, 25), rand(.2, 4), c.z + rand(-25, 25), rand(.8, 1.6), rand(-.05, .1), rand(.1, .5), [1, .85, .7], rand(.08, .15), rand(3, 6), { dr: 0, a: .5, tile: 0 });
  if (Math.random() < dt * 8) add.emit(c.x + rand(-18, 18), rand(.3, 3), c.z + rand(-18, 18), rand(-.2, .2), rand(.2, .5), rand(-.2, .2), C.soul, .15, rand(2, 4), { dr: 0, a: .7, tile: 1 });
}
function menuDemo(dt) {
  menuT -= dt; H.mixer.update(dt); hplay('L', 'Idle'); hplay('U', 'Idle'); H.root.position.copy(player.pos); H.root.rotation.y += (0 - Math.atan2(Math.sin(H.root.rotation.y), Math.cos(H.root.rotation.y))) * Math.min(1, dt * 4);
  const hp = handLPos(); H.orb.position.copy(hp);
  if (!props.length) { makeProp('tnt', -5.5, 4); makeProp('storm', 2.6, -2.5); }
  if (!zones.length) { const z = makeZone(-4, -3, 'tar', 3.6, 1e9); z.type = 'fire'; setZoneLook(z); const w = makeZone(-8, 2, 'ice', 3, 1e9); }
  zones.forEach(z => z.t = 1e9);
  if (menuT <= 0) { menuT = rand(1.8, 3); const a = Math.random() * 6.283, d = rand(7, 14), gp = new V3(Math.cos(a) * d, 0, Math.sin(a) * d); bolt(gp.clone().add(new V3(rand(-3, 3), 30, rand(-3, 3))), gp, .25, pick([C.volt, C.arcane, C.fire]), 6, 16); flashL(gp, C.volt, 60, 22); shock(gp, C.volt, 3, .35, 'ring'); }
}

