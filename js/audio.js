/* Poeira Arcana — Efeitos sonoros (amostras + síntese) e trilha procedural.
   Script clássico: compartilha o escopo global com os demais arquivos de js/ (ordem definida em js/boot.js). */
/* ================= audio ================= */
let AC = null, master = null, NB = null, muted = false, sfxBus = null, musicBus = null;
const SND = {
  hit: ['impactPunch_medium_000', 'impactPunch_medium_001', 'impactPunch_medium_002', 'impactPunch_medium_003'], heavy: ['impactPunch_heavy_000', 'impactPunch_heavy_001', 'impactPunch_heavy_002', 'impactPunch_heavy_003'],
  bone: ['impactWood_light_000', 'impactWood_light_001', 'impactWood_light_002', 'impactWood_light_003', 'impactPlank_medium_000', 'impactPlank_medium_001'],
  glass: ['impactGlass_medium_000', 'impactGlass_medium_001', 'impactGlass_medium_002', 'impactGlass_medium_003', 'impactGlass_heavy_000', 'impactGlass_heavy_001'],
  step: ['footstep_grass_000', 'footstep_grass_001', 'footstep_grass_002', 'footstep_grass_003'], metal: ['impactMetal_light_000', 'impactMetal_light_001', 'impactMetal_light_002', 'impactMetal_light_003'],
  metalH: ['impactMetal_medium_000', 'impactMetal_medium_001', 'impactMetal_heavy_000'], soft: ['impactSoft_heavy_000', 'impactSoft_heavy_001'], land: ['impactSoft_medium_000'], mine: ['impactMining_000', 'impactMining_001'], bell: ['impactBell_heavy_000'],
  chop: ['chop'], slice: ['knifeSlice', 'knifeSlice2'], knife: ['drawKnife1', 'drawKnife2', 'drawKnife3'], cloth: ['cloth1', 'cloth3'], coins: ['handleCoins'], page: ['bookFlip2'],
  click: ['click_002'], select: ['select_002'], confirm: ['confirmation_002'], open: ['maximize_006'], error: ['error_004'], back: ['back_002'], power: ['powerUp2'], power2: ['powerUp7'], phaser: ['phaserUp3']
};
const sbuf = {}, slast = {}; let soundsLoading = false;
function loadSounds() { if (!AC || soundsLoading) return; soundsLoading = true; [...new Set(Object.values(SND).flat())].forEach(n => fetch('s/' + n + '.ogg').then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => new Promise((ok, no) => AC.decodeAudioData(b, ok, no))).then(buf => sbuf[n] = buf).catch(() => { })); }
function samp(key, vol = 1, rate = 1, jit = .08) {
  if (!AC || muted) return false; const now = AC.currentTime; if (slast[key] && now - slast[key] < .035) return true;
  const list = SND[key], n = list[Math.floor(Math.random() * list.length)], b = sbuf[n]; if (!b) return false; slast[key] = now;
  const src = AC.createBufferSource(), g = AC.createGain(); src.buffer = b; src.playbackRate.value = rate * (1 + (Math.random() * 2 - 1) * jit); g.gain.value = vol; src.connect(g).connect(sfxBus); src.start(); return true;
}
function ui(key, vol = .5) { initAudio(); samp(key, vol, 1, .02); }
function initAudio() { try { if (!AC) { AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = .32; master.connect(AC.destination); sfxBus = AC.createGain(); sfxBus.connect(master); musicBus = AC.createGain(); musicBus.connect(master); applyVolumes(); loadSounds(); NB = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = NB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } if (AC.state === 'suspended') AC.resume(); } catch (e) { AC = null; } }
function tone(type, f0, f1, dur, vol, delay = 0) { const t = AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g).connect(sfxBus); o.start(t); o.stop(t + dur + .02); }
function noise(ft, f0, f1, dur, vol, q = 1, delay = 0) { const t = AC.currentTime + delay, s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = NB; f.type = ft; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(f).connect(g).connect(sfxBus); s.start(t, Math.random() * .5); s.stop(t + dur + .02); }
const SFX = {
  /* estampido de revólver: estalo seco + corpo grave + eco curto (antes era um "laser") */
  gun: () => { noise('highpass', 4200, 1500, .035, .55, .7); noise('lowpass', 2400, 160, .2, .7, .9); tone('sine', 150, 42, .16, .45); tone('triangle', 90, 38, .22, .2); noise('bandpass', 700, 260, .5, .09, .8, .06); },
  fire: () => noise('lowpass', 300, 2200, .3, .4), fboom: () => { noise('lowpass', 1600, 120, .5, .6); tone('sine', 110, 35, .35, .35); samp('heavy', .6, .7); },
  boom: () => { noise('lowpass', 2400, 60, .8, .85); tone('sine', 90, 25, .6, .5); samp('heavy', .9, .55); samp('mine', .5, .6); },
  volt: () => { noise('highpass', 5000, 1500, .3, .5, .7); tone('sawtooth', 1600, 120, .25, .14); noise('lowpass', 800, 60, .6, .45, 1, .05); },
  zap: () => noise('highpass', 4200, 2500, .06, .1), splat: () => { if (!samp('soft', .9, .8)) { tone('sine', 320, 70, .18, .3); noise('lowpass', 900, 150, .15, .25); } },
  ice: () => { tone('triangle', 2400, 1800, .2, .08); if (!samp('glass', .45, 1.3)) noise('highpass', 6000, 3000, .25, .2, 2); }, shatter: () => { if (!samp('glass', 1, .9)) { for (let i = 0; i < 4; i++) tone('triangle', rand(2000, 4000), rand(800, 1500), .15, .08, i * .03); noise('highpass', 5000, 2000, .3, .3); } },
  wind: () => noise('bandpass', 300, 1400, 1.2, .35, 2), combo: () => { [523, 659, 784, 1046].forEach((f, i) => tone('square', f, f, .12, .06, i * .05)); samp('power2', .3, 1.2); },
  hurt: () => { tone('square', 220, 80, .2, .12); samp('heavy', .8, 1.1); }, kill: () => { if (!samp('bone', .75, 1.1, .15)) { tone('triangle', 700, 180, .14, .12); noise('bandpass', 1800, 400, .1, .12, 2); } },
  dodge: () => noise('bandpass', 600, 2400, .2, .3, 1.2), jump: () => tone('sine', 300, 600, .12, .1), pick: () => { if (!samp('power', .45)) tone('sine', 660, 1320, .18, .16); }, block: () => { if (!samp('metalH', .8)) noise('highpass', 4200, 2500, .06, .1); },
  wave: () => { tone('triangle', 392, 392, .18, .14); tone('triangle', 523, 523, .3, .14, .18); }, roar: () => { tone('sawtooth', 120, 50, .9, .25); noise('lowpass', 600, 100, .9, .4); },
  eshot: () => { noise('highpass', 3000, 1200, .03, .22, .7); noise('lowpass', 1600, 140, .16, .3, .9); tone('sine', 120, 40, .14, .18); }, knife: () => { if (!samp('knife', .35, 1.5, .12)) noise('highpass', 5000, 2500, .06, .14, 2); }, swish: () => { noise('bandpass', 900, 2600, .14, .2, 1.5); samp(heroKey === 'barbarian' ? 'chop' : 'slice', .45, 1.1, .12); }, thud: () => { if (!samp('heavy', .8, 1, .12)) { tone('sine', 140, 50, .12, .35); noise('lowpass', 900, 200, .1, .3); } }, step: () => samp('step', .28, 1, .15), land: () => samp('land', .5), ehit: () => samp('hit', .3, 1.1, .15), metal: () => samp('metal', .45, 1, .1), slam: () => { noise('lowpass', 1200, 40, .7, .8); tone('sine', 70, 25, .6, .5); samp('mine', 1, .6); }
};
function sfx(n) { if (!AC || muted) return; try { SFX[n](); } catch (e) { } }

/* ---- procedural soundtrack: western, minor pentatonic, gallop ---- */
let music = null;
const SEM = s => 110 * Math.pow(2, s / 12), BPM = 100, STEP = 60 / BPM / 4;
const PROG = [[0, 3, 7], [-2, 2, 5], [-4, 0, 3], [-5, -1, 2]];
const MEL = [12, 15, 17, 19, 22, 24, 27];
function startMusic() {
  if (!AC || music) return;
  const g = AC.createGain(); g.gain.value = 0; g.connect(musicBus);
  const delay = AC.createDelay(1); delay.delayTime.value = STEP * 3; const fb = AC.createGain(); fb.gain.value = .35; const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800;
  delay.connect(lp); lp.connect(fb); fb.connect(delay); lp.connect(g);
  const dr = AC.createOscillator(), drf = AC.createBiquadFilter(), drg = AC.createGain(); dr.type = 'sawtooth'; dr.frequency.value = 55; drf.type = 'lowpass'; drf.frequency.value = 260; drg.gain.value = .05; dr.connect(drf).connect(drg).connect(g); dr.start();
  music = { g, delay, dr, next: AC.currentTime + .1, step: 0, I: .3 };
}
function pl(f, t, d, v, type, dest) { const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(dest); o.start(t); o.stop(t + d + .05); }
function nz(t, ft, f, d, v, dest) { const s = AC.createBufferSource(), fl = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = NB; fl.type = ft; fl.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(fl).connect(g).connect(dest); s.start(t, Math.random() * .5); s.stop(t + d + .02); }
function whistle(f, t, d, dest) { const o = AC.createOscillator(), lfo = AC.createOscillator(), lg = AC.createGain(), g = AC.createGain(); o.type = 'sine'; o.frequency.value = f; lfo.frequency.value = 5.5; lg.gain.value = f * .012; lfo.connect(lg).connect(o.frequency); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.06, t + .07); g.gain.setValueAtTime(.06, t + d * .7); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(dest); o.start(t); lfo.start(t); o.stop(t + d + .05); lfo.stop(t + d + .05); }
function schedStep(s, t) {
  const bar = Math.floor(s / 16) % 4, st = s % 16, ch = PROG[bar], D = music.g, I = music.I;
  if (st === 0) music.dr.frequency.setTargetAtTime(SEM(ch[0] - 12) / 2, t, .2);
  if (st === 0 || st === 8) pl(SEM(ch[0] - 12), t, .5, .32, 'triangle', D);
  if (st === 4 || st === 12) pl(SEM(ch[2] - 12), t, .35, .22, 'triangle', D);
  if (I > .5 && (st === 6 || st === 14)) pl(SEM(ch[0] - 12), t, .3, .2, 'triangle', D);
  if (st % 2 === 0) { const a = [0, 1, 2, 1, 0, 2, 1, 2][st / 2], f = SEM(ch[a] + 12); pl(f, t, .28, .07, 'square', music.delay); pl(f * 1.004, t, .35, .1, 'triangle', D); }
  if (I > .5) {
    nz(t, 'highpass', 7000, .05, st % 4 === 2 ? .09 : .04, D);
    if (st === 0 || st === 8 || st === 10) pl(120, t, .16, .35, 'sine', D);
    if (st === 4 || st === 12) nz(t, 'bandpass', 1800, .14, .16, D);
  }
  if (st === 0 && bar % 2 === 0 && Math.random() < (I > .5 ? .5 : .85)) { let n = Math.floor(Math.random() * 4); for (let k = 0; k < 3; k++) { n = clamp(n + Math.floor(rand(-1, 2.5)), 0, MEL.length - 1); whistle(SEM(MEL[n] + ch[0]), t + k * STEP * 4, k === 2 ? STEP * 7 : STEP * 3.5, music.delay); } }
}
function updMusic() {
  if (!music) return; music.I = enemies.some(e => !e.dead) ? 1 : .3;
  const target = muted ? 0 : (state === 'pause' ? .25 : state === 'over' ? .35 : .9); music.g.gain.setTargetAtTime(target, AC.currentTime, .4);
  while (music.next < AC.currentTime + .2) { try { schedStep(music.step, music.next); } catch (e) { } music.next += STEP; music.step++; }
}

