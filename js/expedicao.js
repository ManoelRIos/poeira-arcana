/* Poeira Arcana — Modos de jogo (Arena, Expedição, Fronteira), dificuldade Pesadelo e o chefe final, o Arauto da Poeira.
   Expedição: 15 ondas pelas três regiões (Xerife na 5, Bruxa na 10, Golem na 15) e a onda final com o Arauto.
   Script clássico: compartilha o escopo global com os demais arquivos de js/ (ordem definida em js/boot.js). */
const MODES = {
  arena: { n: 'Arena', d: 'Ondas sem fim. A cada 5 ondas a arena muda e um chefe aparece.' },
  exped: { n: 'Expedição', d: '15 ondas pelas três regiões e a onda final contra o Arauto da Poeira. Vença para liberar o Pesadelo.' },
  front: { n: 'Fronteira', d: 'Mapa aberto 4 vezes maior: torres, baús amaldiçoados, procurados, escolta, os covis dos chefes e o Arauto no fim.' }
};
let gameMode = 'arena', nightmare = false, runMode = 'arena', runNight = false, nightOk = false;
try { gameMode = MODES[localStorage.getItem('poeira-modo')] ? localStorage.getItem('poeira-modo') : 'arena'; nightOk = localStorage.getItem('poeira-pesadelo') === '1'; nightmare = nightOk && localStorage.getItem('poeira-pesadelo-on') === '1'; } catch (e) { }
TYPES.final = { name: 'Arauto da Poeira', file: 'final', scale: 2.8, hp: 4200, speed: 3.2, dmg: 22, range: 3.4, weapon: 'staff', boss: true, chest: 3.3, rad: 1.9, run: 'Walking_D_Skeletons', pts: 3000 };
const EXP_WAVES = 16;
function renderModes() {
  const box = $('modes'); if (!box) return; const lockMode = NET.on && !NET.host, m = NET.on && NET.guest ? (NET.mode || 'arena') : gameMode;
  box.innerHTML = `<div class="seg">${Object.entries(MODES).map(([k, M]) => `<button data-mode="${k}" class="${m === k ? 'on' : ''}" ${lockMode ? 'disabled' : ''}>${M.n}</button>`).join('')}</div>
<label class="night${nightOk ? '' : ' off'}"><input type="checkbox" id="nightck" ${nightmare && nightOk ? 'checked' : ''} ${nightOk && !lockMode ? '' : 'disabled'}> Pesadelo${nightOk ? '' : ' (vença uma Expedição para liberar)'}</label><p class="note mdesc">${MODES[m].d}${m !== 'arena' && (NET.on && NET.guest ? NET.night : nightmare && nightOk) ? ' Pesadelo: inimigos com 60% a mais de vida e 30% a mais de dano, almas em dobro.' : ''}</p>`;
  box.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => { gameMode = b.dataset.mode; try { localStorage.setItem('poeira-modo', gameMode); } catch (e) { } ui('select'); renderModes(); netModeChanged(); }));
  const ck = $('nightck'); if (ck) ck.addEventListener('change', () => { nightmare = ck.checked; try { localStorage.setItem('poeira-pesadelo-on', nightmare ? '1' : '0'); } catch (e) { } ui('click'); renderModes(); netModeChanged(); });
}
function netModeChanged() { if (NET.on && NET.host) { bcast({ t: 'mode', mode: gameMode, night: nightmare && nightOk }); renderLobby(); } }
function setRunMode(mode) {
  if (mode === 'online') { runMode = NET.mode || 'arena'; runNight = !!NET.night; }
  else { runMode = MODES[mode] ? mode : 'arena'; runNight = runMode !== 'arena' && nightmare && nightOk; }
  window.lastWin = false; document.body.classList.toggle('night', runNight);
}
function runVictory() {
  if (state !== 'play') return; window.lastWin = true; nightOk = true; try { localStorage.setItem('poeira-pesadelo', '1'); } catch (e) { }
  gainSouls(runNight ? 300 : 150); pop('wavebn', 'Vitória!', '#ffd27a'); wflash = .8; slowmo = 1.5;
  for (let i = 0; i < 6; i++) setTimeout(() => { const p = player.pos.clone().add(new V3(rand(-6, 6), rand(4, 9), rand(-6, 6))); burst(add, p, 60, pick([C.gold, C.fire, C.volt, C.arcane]), 9, .4, 1, { tile: 1 }); sfx('boom'); }, i * 300);
  setTimeout(() => { if (NET.on) { const m = { t: 'over', stats, s: score, w: wave, c: combos, win: 1 }; bcast(m); netGameOver(null); } else { state = 'over'; firing = false; try { document.exitPointerLock(); } catch (e) { } showResults(); renderMeta(); show('overov'); } }, 2600);
}
/* ---------- o Arauto da Poeira ---------- */
function decorFinal(e) {
  const sc = e.root.scale.x, rings = [];
  for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.TorusGeometry(1.3 + i * .35, .05, 6, 40), new THREE.MeshBasicMaterial({ color: HDR(...(i % 2 ? [1.6, .7, 3] : [3, 2.2, .6])) })); m.position.y = e.T.chest / sc; m.scale.setScalar(1 / sc); e.root.add(m); rings.push(m); }
  const crown = new THREE.Group(); crown.position.y = (e.T.chest + 1.6) / sc; crown.scale.setScalar(1 / sc); e.root.add(crown);
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; mk(new THREE.ConeGeometry(.12, .5, 5), toon('#ffd27a', { rim: .9 }), crown, Math.cos(a) * .45, 0, Math.sin(a) * .45, { ol: .02 }); }
  e.rings = rings; e.crown = crown;
}
function aOrb(e, off, speed, homing, abs = null) {
  const from = chest(e).add(new V3(0, .5, 0)), tq = e.tp || player.pos; let dir;
  if (abs != null) { from.y = 1.2; dir = new V3(Math.cos(abs), 0, Math.sin(abs)); } else dir = tq.clone().setY(1.1).sub(from).normalize().applyAxisAngle(new V3(0, 1, 0), off);
  const col = [3, 2.2, .7], m = new THREE.Mesh(sph, new THREE.MeshBasicMaterial({ color: HDR(...col) })); m.scale.setScalar(.34); const gs = glowSprite([2.4, 1.6, .5], 2.2); gs.scale.setScalar(2.2 / .34); m.add(gs); m.position.copy(from); scene.add(m);
  const ep = { m, type: 'orb', pos: from.clone(), prev: from.clone(), vel: dir.multiplyScalar(speed), dmg: 14, life: 4.5, col, homing, tgt: e.tp, tgtPid: e.tgk }; eprojs.push(ep); netEproj(ep);
}
function finalAI(e, dt, dist, dx, dz, face, slow) {
  const r = e.root, f = e.hp / e.maxHp, ph = f > .66 ? 1 : f > .33 ? 2 : 3, tq = e.tp || player.pos;
  if (e.rings) e.rings.forEach((m, i) => { m.rotation.x = time * (1 + i * .4); m.rotation.y = time * (.7 + i * .3); });
  if (ph !== e.ph) { const first = !e.ph; e.ph = ph; if (!first) { pop('wavebn', ph === 2 ? 'O Arauto se enfurece!' : 'Fase final!', '#ffd27a'); shock(r.position.clone().setY(1), [3, 2.2, .6], 9, .5, 'ring'); sfx('roar'); shake += .8; e.st = 'cast'; e.stT = 1.2; eplay(e, 'Spellcasting', { once: true, force: true }); } }
  e.vT = (e.vT ?? 2.5) - dt; e.sumT = (e.sumT ?? 12) - dt; e.rainT = (e.rainT ?? 5) - dt; e.blinkT = (e.blinkT ?? 7) - dt; e.pulseT = (e.pulseT ?? 8) - dt; e.eruptT = (e.eruptT ?? 6) - dt; e.ringT = (e.ringT ?? 9) - dt;
  if (Math.random() < dt * 20) add.emit(r.position.x + rand(-1.2, 1.2), rand(.5, 5), r.position.z + rand(-1.2, 1.2), 0, rand(.5, 1.5), 0, Math.random() < .5 ? [3, 2.2, .6] : [1.6, .7, 3], .3, .7, { tile: 1, a: .8 });
  if (e.st === 'cast') { e.stT -= dt; if (e.stT <= 0) e.st = 'chase'; return; }
  face(); let mx = 0, mz = 0;
  if (dist > 14) { mx = dx / dist; mz = dz / dist; } else if (dist < 7) { mx = -dx / dist; mz = -dz / dist; } else { mx = -dz / dist * e.strafe * .7; mz = dx / dist * e.strafe * .7; if (Math.random() < dt * .3) e.strafe *= -1; }
  const sp = e.T.speed * slow * (ph === 3 ? 1.3 : 1) * (e.root2 > 0 ? .3 : 1); r.position.x += mx * sp * dt; r.position.z += mz * sp * dt; eplay(e, 'Walking_D_Skeletons', { speed: 1.1 });
  if (state !== 'play') return;
  if (e.vT <= 0) { e.vT = ph === 3 ? 1.6 : 2.4; e.st = 'cast'; e.stT = .5; eplay(e, 'Spellcast_Shoot', { once: true, force: true, speed: 1.4 }); const n = ph === 1 ? 5 : 7; for (let i = 0; i < n; i++) aOrb(e, (i - (n - 1) / 2) * .2, 15, ph === 3 ? .6 : 0); sfx('eshot'); return; }
  if (e.ringT <= 0) { e.ringT = ph === 3 ? 6 : 9; for (let i = 0; i < 16; i++) aOrb(e, 0, 9, 0, i / 16 * 6.283 + time); sfx('eshot'); }
  if (e.sumT <= 0) { e.sumT = ph === 3 ? 11 : 15; e.st = 'cast'; e.stT = 1.2; eplay(e, 'Spellcasting', { once: true, force: true }); sfx('roar'); const pool = ['minion', 'rogue', 'warrior', 'scorpion', 'ghost', 'kobold']; for (let i = 0; i < (ph === 1 ? 3 : 4); i++) setTimeout(() => { if (state === 'play' && !e.dead) spawnEnemy(pick(pool)); }, 300 + i * 250); return; }
  if (e.pulseT <= 0) { e.pulseT = ph === 3 ? 7 : 10; const p = r.position.clone().setY(0); num(p.clone().setY(e.T.chest + 2.5), 'Pule!', '#ffd27a', true); eTele(p, 11, 1.3, () => { if (e.dead) return; shock(p.clone().setY(.4), [3, 2.2, .6], 12, .5, 'ring'); shock(p.clone().setY(.4), [1.6, .7, 3], 9, .45, 'ring'); shake += .8; sfx('slam'); hurtArea(p, 11, 20, .6); }); }
  if (ph >= 2 && e.rainT <= 0) { e.rainT = ph === 3 ? 5 : 7; for (let i = 0; i < 4; i++) { const to = tq.clone().setY(0).add(new V3(rand(-4, 4) * (i ? 1 : .2), 0, rand(-4, 4) * (i ? 1 : .2))); boulder(chest(e).add(new V3(0, 2, 0)), to, 1.1 + i * .14); } }
  if (ph >= 2 && e.blinkT <= 0) {
    e.blinkT = 8; const G = [3, 2.2, .6]; puff(r.position.clone().setY(2), 24, [.6, .5, .3], 6, 2, 1, { up: 1 }); burst(add, r.position.clone().setY(2.5), 40, G, 9, .45, .6, { tile: 1 });
    const a = Math.random() * 6.283, d = rand(10, 15); let nx = tq.x + Math.cos(a) * d, nz = tq.z + Math.sin(a) * d; const L = Math.hypot(nx, nz), R = (typeof arenaR !== 'undefined' ? arenaR : ARENA) - 4; if (L > R) { nx *= R / L; nz *= R / L; }
    r.position.x = nx; r.position.z = nz; burst(add, r.position.clone().setY(2.5), 40, G, 9, .45, .6, { tile: 1 }); sfx('zap');
  }
  if (ph === 3 && e.eruptT <= 0) { e.eruptT = 7; for (let i = 0; i < 6; i++) { const a = Math.random() * 6.283, d = rand(0, 7), p = tq.clone().setY(0).add(new V3(Math.cos(a) * d, 0, Math.sin(a) * d)); eTele(p, 2.4, 1 + i * .1, () => { burst(add, p.clone().setY(.3), 40, [3, 2.2, .6], 8, .5, .7, { up: 6 }); shock(p, [3, 2, .5], 2.6, .35, 'sphere', { a: .6 }); sfx('fboom'); decal(p, 1.4); hurtArea(p, 2.4, 16); }); } }
}
