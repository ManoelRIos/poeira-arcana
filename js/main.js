/* Poeira Arcana — Entrada, laço principal e inicialização.
   Script clássico: compartilha o escopo global com os demais arquivos de js/ (ordem definida em js/boot.js). */
addEventListener('keydown', e => {
  const k = e.key.toLowerCase(); if (keys.has(k) && k !== 'escape') { if (k === ' ' || k.startsWith('arrow')) e.preventDefault(); return; } keys.add(k); if (k === 'm') muted = !muted;
  if (state === 'play') { for (const el in EL) if (EL[el].key === k) cast(el); if (k === 'shift') dodge(); if (k === ' ') jump(); if (k === 'x') ultimate(); if (k === 'z') skill(); if (k === 'enter' && tut.on) tutEnd(false); if (k === 'p' || k === 'escape') pause(); }
  else if (state === 'pause' && k === 'p') resume();
  else if (state === 'pick' && '123'.includes(k)) choose(+k - 1);
  if (k === ' ' || k.startsWith('arrow') || k === 'tab') e.preventDefault();
});
addEventListener('keyup', e => keys.delete(e.key.toLowerCase())); addEventListener('blur', () => { keys.clear(); firing = false; aiming = false; blocking = false; });
renderer.domElement.addEventListener('mousedown', e => { if (state !== 'play') return; if (!document.pointerLockElement) lock(); if (e.button === 0) firing = true; if (e.button === 2) altAction(); });
addEventListener('mouseup', e => { if (e.button === 0) firing = false; if (e.button === 2) { aiming = false; blocking = false; } });
addEventListener('mousemove', e => { if (state !== 'play') return; const s = (aiming ? .0015 : .0023) * opts.sens; yaw -= e.movementX * s; pitch = clamp(pitch - e.movementY * s * (opts.invert ? -1 : 1), -.6, .55); });
addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement) hadLock = true; else if (state === 'play' && hadLock && performance.now() - lockGrace > 700) pause(); });
function resize() {
  const w = innerWidth, h = innerHeight; renderer.setPixelRatio(DPR); renderer.setSize(w, h); composer.setPixelRatio(DPR); composer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
  res.set(w * DPR, h * DPR); setScale(h * DPR / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))));
}
addEventListener('resize', resize); resize();

let last = performance.now(), fpsN = 0, fpsT = 0;
function frame(now) {
  requestAnimationFrame(frame); const raw = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now; let dt = raw;
  if (freeze > 0) { freeze -= raw; dt *= .08; } else if (slowmo > 0) { slowmo -= raw; dt *= .3; } if (state === 'pause') dt = 0; time += dt;
  if (H) {
    if (state === 'play') { updPlayer(dt); updCam(raw); computeAim(); if (firing && cd.gun <= 0 && !player.dead && !(player.spinT > 0)) attack(); updSlashes(dt); updProjs(dt); updZones(dt); updTornados(dt); updEnemies(dt); updPickups(dt); updTeles(dt); updMeteors(dt); updProps(dt); updGolem(dt); updHazards(dt); if (tut.on) updTut(dt); else updWaves(dt); hud(); if (stats) stats.t += dt; }
    else if (state === 'menu') { menuDemo(dt); updCam(raw); updZones(dt); updProps(dt); }
    else if (state === 'over') { updPlayer(dt); updCam(raw); updProjs(dt); updZones(dt); updTornados(dt); updEnemies(dt); updTeles(dt); }
    else updCam(0);
  } else updCam(raw);
  updFx(dt); if (dt > 0) ambient(dt); world.update(time, dt);
  setScale(innerHeight * DPR / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))));
  lightsPool.forEach(l => l.intensity *= Math.exp(-dt * 9)); hurt *= Math.exp(-dt * 3); wflash *= Math.exp(-raw * 12);
  post.uniforms.hurt.value = hurt; post.uniforms.wflash.value = wflash;
  sun.position.copy(player.pos).addScaledVector(lightDir, 70); sun.target.position.copy(player.pos); world.setSkyPos(camera.position);
  updMusic(); updNums(raw); composer.render();
  if (opts.fps) { fpsN++; fpsT += raw; if (fpsT >= .5) { $('fps').textContent = Math.round(fpsN / fpsT) + ' FPS'; fpsN = 0; fpsT = 0; } }
}
requestAnimationFrame(frame);

loadAll().then(g => {
  assets = { heroes: {} }; for (const k of ['minion', 'warrior', 'rogue', 'mage']) assets[k] = prepChar(g[k]); assets.heroes[heroKey] = prepChar(g.hero);
  for (const k of ['axe', 'blade', 'crossbow', 'staff', 'shield']) assets[k] = prepProp(g[k]);
  setupHero(heroKey); state = 'menu'; renderMeta(); renderOpts(); applyOpts(); renderDaily(); renderBoard();
  if (location.hash === '#dbg') window.__p = { selectHero, setWorld, altAction, get blocking() { return blocking; }, placeProps, props, fillUlt: () => ult = 100, ultimate, openPick, choose, S: () => S, spawnEnemy, player, enemies, zones, cast, set yaw(v) { yaw = v; }, set pitch(v) { pitch = v; }, freezeE, applyEl, get state() { return state; } }; hide('loading'); $('play').disabled = false;
}).catch(err => { $('loadt').textContent = 'Não consegui carregar os personagens. Recarregue a página.'; console.error(err); $('loadt').textContent += ' (' + (err && err.message || err) + ')'; });

