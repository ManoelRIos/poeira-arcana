/* Poeira Arcana — Entrada, laço principal e inicialização.
   Script clássico: compartilha o escopo global com os demais arquivos de js/ (ordem definida em js/boot.js). */
addEventListener('keydown', e => {
  const k = e.key.toLowerCase(); if (keys.has(k) && k !== 'escape') { if (k === ' ' || k.startsWith('arrow')) e.preventDefault(); return; } keys.add(k); if (k === 'n') muted = !muted;
  if (state === 'play' && NET.paused) { if (k === 'p') resume(); }
  else if (state === 'play') { { const i = KIT_KEYS.indexOf(k); if (i >= 0 && curKit[i]) doAct('cast', curKit[i]); const j = EX_KEYS.indexOf(k); if (j >= 0) doAct('ex', j); } if (k === 'shift') doAct('dodge'); if (k === ' ') jump(); if (k === 'x') doAct('ult'); if (k === 'z') doAct('skill'); if (k === 'enter' && tut.on) tutEnd(false); if (k === 'p' || k === 'escape') pause(); if (NET.on) { if (k === 'g') netPing(); else if ('567'.includes(k)) netEmote(+k - 3); } }
  else if (state === 'pause' && k === 'p') resume();
  else if (state === 'pick' && '123'.includes(k)) choose(+k - 1);
  if (k === ' ' || k.startsWith('arrow') || k === 'tab') e.preventDefault();
});
addEventListener('keyup', e => keys.delete(e.key.toLowerCase())); addEventListener('blur', () => { keys.clear(); firing = false; aiming = false; blocking = false; });
renderer.domElement.addEventListener('mousedown', e => { if (state !== 'play' || NET.paused) return; if (!document.pointerLockElement) lock(); if (e.button === 0) firing = true; if (e.button === 2) doAct('alt'); });
addEventListener('mouseup', e => { if (e.button === 0) firing = false; if (e.button === 2) { aiming = false; blocking = false; } });
addEventListener('mousemove', e => { if (state !== 'play' || NET.paused) return; const s = (aiming ? .0015 : .0023) * opts.sens; yaw -= e.movementX * s; pitch = clamp(pitch - e.movementY * s * (opts.invert ? -1 : 1), -.6, .55); });
addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement) hadLock = true; else if (state === 'play' && hadLock && performance.now() - lockGrace > 700) pause(); });
function resize() {
  const w = innerWidth, h = innerHeight; renderer.setPixelRatio(DPR); renderer.setSize(w, h); composer.setPixelRatio(DPR); composer.setSize(w, h); bloom.setSize(Math.round(w * DPR / 2), Math.round(h * DPR / 2)); camera.aspect = w / h; camera.updateProjectionMatrix();
  res.set(w * DPR, h * DPR); setScale(h * DPR / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))));
}
addEventListener('resize', resize); resize();

let last = performance.now(), fpsN = 0, fpsT = 0;
function frame(now) { requestAnimationFrame(frame); step(now); }
/* se o anfitrião troca de aba, o navegador para o requestAnimationFrame: a partida continua por timer (a música mantém o timer ativo) */
setInterval(() => { if (NET.host && document.hidden && state !== 'menu') step(performance.now()); }, 33);
function step(now) {
  const raw = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now; let dt = raw;
  if (freeze > 0) { freeze -= raw; dt *= .08; } else if (slowmo > 0) { slowmo -= raw; dt *= .3; } if (state === 'pause') dt = 0; time += dt;
  if (H) {
    if (state === 'play') { updPlayer(dt); updCam(raw); computeAim(); if (firing && !NET.paused && cd.gun <= 0 && !player.dead && !(player.spinT > 0)) doAct('atk'); updSlashes(dt); updProjs(dt); updZones(dt); updTornados(dt); updKits(dt); if (NET.guest) updPuppets(dt); else updEnemies(dt); updPickups(dt); updTeles(dt); updMeteors(dt); updProps(dt); updGolem(dt); updCreatures(dt); updPoison(dt); updRelics(dt); updWeather(dt); updHazards(dt); if (tut.on) updTut(dt); else if (!NET.guest && !FR.on) updWaves(dt); if (FR.on) { if (!NET.guest) updFrontier(dt); updFrontierFx(dt); } hud(); if (stats) stats.t += dt; }
    else if (state === 'menu') { menuDemo(dt); updCam(raw); updZones(dt); updProps(dt); }
    else if (state === 'over') { updPlayer(dt); updCam(raw); updProjs(dt); updZones(dt); updTornados(dt); updEnemies(dt); updTeles(dt); }
    else updCam(0);
  } else updCam(raw);
  if (NET.on && H) netUpdate(dt, raw); updLights(raw); if (window.updPolish) updPolish(state === 'play' || state === 'over' || state === 'menu' ? dt : 0, raw); if (window.FRAME_HOOKS) for (const f of FRAME_HOOKS) { try { f(dt, raw); } catch (err) { if (!f._err) { f._err = 1; console.error(err); } } } if (window.padPoll) padPoll(raw); if (window.updCB && H) updCB();
  updFx(dt); if (dt > 0) ambient(dt); world.update(time, dt);
  setScale(innerHeight * DPR / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))));
  lightsPool.forEach(l => l.intensity *= Math.exp(-dt * 9)); hurt *= Math.exp(-dt * 3); wflash *= Math.exp(-raw * 12);
  post.uniforms.hurt.value = hurt; post.uniforms.wflash.value = wflash; post.uniforms.tm.value = (post.uniforms.tm.value + raw * 7.3) % 100;
  sun.position.copy(player.pos).addScaledVector(lightDir, 70); sun.target.position.copy(player.pos); world.setSkyPos(camera.position);
  updMusic(); updNums(raw); if (window.adaptRes) adaptRes(raw); if (!document.hidden) composer.render();
  if (opts.fps) { fpsN++; fpsT += raw; if (fpsT >= .5) { $('fps').textContent = Math.round(fpsN / fpsT) + ' FPS'; fpsN = 0; fpsT = 0; } }
}
requestAnimationFrame(frame);

loadAll().then(g => {
  REAL.bodies.m = prepBody(g.body_m); REAL.bodies.f = prepBody(g.body_f); prepClips(g.anim_a, g.anim_b); prepWS(g);
  assets = { heroes: {} };
  for (const [k, look] of Object.entries({ minion: 'minion', warrior: 'warrior', rogue: 'rogue_e', mage: 'mage_e', witch: 'witch', boss: 'boss', final: 'final' })) assets[k] = { root: buildPerson(look), clips: aliasClips(ENEMY_ANIM, ENEMY_ANIM_X[k]) };
  assets.heroes[heroKey] = { root: buildPerson(heroKey), clips: aliasClips(HERO_ANIM, HERO_ANIM_X[heroKey]) };
  for (const [k, w] of Object.entries({ axe: 'axe', blade: 'machete', crossbow: 'revolver', staff: 'staff', shield: 'shield' })) assets[k] = makeWeapon(w);
  setupHero(heroKey); state = 'menu'; renderMeta(); renderOpts(); applyOpts(); renderDaily(); renderBoard();
  if (location.hash === '#dbg') window.__p = { selectHero, setWorld, altAction, get blocking() { return blocking; }, placeProps, props, fillUlt: () => ult = 100, ultimate, openPick, choose, S: () => S, spawnEnemy, player, enemies, zones, cast, set yaw(v) { yaw = v; }, set pitch(v) { pitch = v; }, freezeE, applyEl, get state() { return state; } }; if (window.perfAfterLoad) try { perfAfterLoad(); } catch (err) { console.warn('perf', err); }
  hide('loading'); $('play').disabled = false;
}).catch(err => { $('loadt').textContent = 'Não consegui carregar os personagens. Recarregue a página.'; console.error(err); $('loadt').textContent += ' (' + (err && err.message || err) + ')'; });

