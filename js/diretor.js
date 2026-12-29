/* Poeira Arcana — diretor de intensidade, trilha que reage à luta e vibração do controle.
   · Diretor: mede a tensão da luta (dano recebido há pouco, vida, inimigos por perto, chefe em campo).
     Quando aperta demais por alguns segundos, segura as aparições da onda por um tempo para você respirar;
     com a vida no fim, acende uma vela de cura perto de você (no máximo uma a cada meio minuto);
     quando está fácil demais, as aparições aceleram. Nada disso aparece na tela: a luta só fica com mais ritmo.
   · Música em camadas: tambores graves e baixo pulsante entram com a tensão, um acorde tenso no pico,
     tema grave quando há chefe; com pouca vida a música abafa e o coração bate junto.
   · Controle: vibra ao levar dano, nas explosões e raios perto, no supergolpe e ao derrubar um chefe.
   Script clássico: compartilha o escopo global com os demais arquivos de js/ (ordem definida em js/boot.js). */

window.FRAME_HOOKS = window.FRAME_HOOKS || [];
const DIR = { T: 0, dmg: 0, peakT: 0, relax: 0, calm: 0, mercyT: 12, rate: 1, lp: null, lpT: 0, lpF: 20000 };

/* ---------- vibração ---------- */
function rumble(strong, weak, ms) {
  if (typeof PAD === 'undefined' || !PAD.on || !navigator.getGamepads) return;
  for (const g of navigator.getGamepads()) if (g && g.connected && g.vibrationActuator && g.vibrationActuator.playEffect) { try { g.vibrationActuator.playEffect('dual-rumble', { duration: ms, strongMagnitude: clamp(strong, 0, 1), weakMagnitude: clamp(weak, 0, 1) }); } catch (err) { } }
}

/* ---------- tensão ---------- */
{
  const _hp = hurtPlayer;
  hurtPlayer = function (d, from) { const h0 = player.hp; const r = _hp.apply(this, arguments); const lost = h0 - player.hp; if (lost > 0) { DIR.dmg += lost; rumble(Math.min(1, .25 + lost / 30), .35, 120 + Math.min(200, lost * 6)); } return r; };
  const _s = window.shock;
  window.shock = function (p, col, r1) { const m = _s.apply(this, arguments); try { if (p && r1 >= 3 && state === 'play') { const d = Math.hypot(p.x - player.pos.x, p.z - player.pos.z); if (d < 14) rumble(.55 * (1 - d / 14), .7 * (1 - d / 14), 160); } } catch (err) { } return m; };
  const _k = killE;
  killE = function (e) { const was = e && e.dead, r = _k.apply(this, arguments); if (e && !was && e.dead && e.T && e.T.boss) rumble(1, 1, 480); return r; };
  if (typeof ultimate === 'function') { const _u = ultimate; ultimate = function () { const r = _u.apply(this, arguments); rumble(.6, .9, 320); return r; }; }
}
function updDiretor(dt, raw) {
  if (state !== 'play' || !H) { DIR.T += (0 - DIR.T) * Math.min(1, raw * 1.5); DIR.rate = 1; dirFilter(raw); return; }
  if (!dt) { dirFilter(raw); return; }
  DIR.dmg *= Math.exp(-dt / 5);
  const hpf = player.maxHp ? clamp(player.hp / player.maxHp, 0, 1) : 1; let near = 0, any = false;
  for (const e of enemies) { if (!alive(e)) continue; any = true; if (Math.hypot(e.root.position.x - player.pos.x, e.root.position.z - player.pos.z) < 11) near++; }
  const tgt = player.dead ? 0 : clamp(DIR.dmg / (player.maxHp * .45) * .5 + (1 - hpf) * .35 + Math.min(1, near / 9) * .35 + (boss && !boss.dead ? .15 : 0), 0, 1);
  DIR.T += (tgt - DIR.T) * Math.min(1, dt * (tgt > DIR.T ? 2.5 : .6));
  if (DIR.relax > 0) DIR.relax -= dt;
  if (DIR.T > .8) { DIR.peakT += dt; if (DIR.peakT > 3.5) { DIR.relax = 6; DIR.peakT = 0; } } else DIR.peakT = Math.max(0, DIR.peakT - dt);
  if (DIR.T < .2 && any) DIR.calm += dt; else DIR.calm = Math.max(0, DIR.calm - dt * 2);
  DIR.rate = DIR.relax > 0 ? .35 : DIR.calm > 4 ? 1.45 : 1;
  /* misericórdia: vela de cura perto, longe dos inimigos */
  DIR.mercyT -= dt;
  if (hpf < .28 && DIR.T > .5 && DIR.mercyT <= 0 && !player.dead && !(tut && tut.on)) {
    DIR.mercyT = 30; let ax = 0, az = 0; for (const e of enemies) if (alive(e)) { const dx = player.pos.x - e.root.position.x, dz = player.pos.z - e.root.position.z, l = Math.hypot(dx, dz) || 1; if (l < 16) { ax += dx / l / l; az += dz / l / l; } }
    const a = Math.hypot(ax, az) > 1e-4 ? Math.atan2(ax, az) + rand(-.6, .6) : Math.random() * 6.283, d = rand(3, 4.5);
    let x = player.pos.x + Math.sin(a) * d, z = player.pos.z + Math.cos(a) * d; if (!FR.on) { const l = Math.hypot(x, z), m = (arenaR || 30) - 2; if (l > m) { x *= m / l; z *= m / l; } }
    try { spawnCandle(new V3(x, 0, z)); } catch (err) { }
  }
  dirFilter(raw);
}
FRAME_HOOKS.push(updDiretor);
/* ritmo das aparições (só quem roda a partida) */
{ const _uw = updWaves; updWaves = function (dt) { if (toSpawn.length && DIR.rate !== 1 && !NET.guest) spawnT += dt * (1 - DIR.rate); return _uw.apply(this, arguments); }; }

/* ---------- música em camadas ---------- */
function dirFilter(raw) {
  if (typeof music === 'undefined' || !music || typeof AC === 'undefined' || !AC) return;
  if (!DIR.lp) { try { const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 20000; lp.Q.value = .6; music.g.disconnect(); music.g.connect(lp); lp.connect(musicBus); DIR.lp = lp; } catch (err) { DIR.lp = { frequency: null }; } }
  DIR.lpT -= raw; if (DIR.lpT > 0 || !DIR.lp.frequency) return; DIR.lpT = .15;
  const low = typeof VFX !== 'undefined' ? VFX.low : 0, f = low > .02 ? 20000 * Math.pow(700 / 20000, Math.min(1, low * 1.1)) : 20000;
  if (Math.abs(f - DIR.lpF) > 40) { DIR.lpF = f; DIR.lp.frequency.setTargetAtTime(f, AC.currentTime, .25); }
}
{
  const _ss = schedStep;
  schedStep = function (s, t) {
    _ss(s, t);
    try {
      const st = s % 16, bar = Math.floor(s / 16) % 4, ch = PROG[bar], D = music.g, T = DIR.T, low = typeof VFX !== 'undefined' ? VFX.low : 0;
      if (state !== 'play') return;
      /* tambores graves crescendo */
      if (T > .42 && (st % 4 === 2 || st === 15)) pl(SEM(ch[0] - 24) * 2, t, .2, .13 + .12 * T, 'sine', D);
      if (T > .42 && (st === 7 || st === 11)) nz(t, 'lowpass', 420, .16, .1 * T, D);
      /* baixo pulsante */
      if (T > .62 && st % 2 === 1) pl(SEM(ch[0] - 12), t, .11, .05 + .05 * T, 'triangle', D);
      /* pico: acorde tenso sustentado */
      if (T > .82 && st === 0) for (const n of ch) pl(SEM(n + 12) * 1.003, t, STEP * 14, .022, 'sawtooth', music.delay);
      /* chefe em campo: tema grave a cada dois compassos */
      if (boss && !boss.dead && st === 0 && bar % 2 === 0) { pl(SEM(ch[0] - 24), t, STEP * 7, .16, 'square', music.delay); pl(SEM(ch[0] - 17), t + STEP * 4, STEP * 4, .1, 'square', music.delay); }
      /* vida baixa: coração */
      if (low > .25 && st % 4 === 0) { pl(52, t, .14, .45 * low, 'sine', D); pl(47, t + .17, .12, .34 * low, 'sine', D); }
    } catch (err) { }
  };
}
