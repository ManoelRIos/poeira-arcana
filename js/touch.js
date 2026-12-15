/* Poeira Arcana — Controles de toque (celular e tablet).
   Joystick virtual à esquerda, arrastar à direita para girar a câmera, botões de ataque, pulo e
   habilidade, e os ícones de poder do HUD viram botões. Inclui mira assistida.
   Script clássico: compartilha o escopo global com os demais arquivos de js/ (ordem definida em js/boot.js). */
const isTouch = (window.matchMedia && matchMedia('(pointer: coarse)').matches) || /[?&]toque\b/.test(location.search);
let touchMv = null;
if (isTouch) {
  document.body.classList.add('touch');
  try { if (!localStorage.getItem('poeira-opcoes')) { opts.quality = 'media'; saveOpts(); applyOpts(); renderOpts(); } } catch (e) { }
  const view = renderer.domElement, joy = $('joy'), knob = $('joyk');
  let joyId = null, joyO = null, lookId = null, lookP = null;
  const R = 56;
  view.addEventListener('touchstart', e => {
    if (state !== 'play') return; e.preventDefault();
    for (const t of e.changedTouches) {
      if (joyId === null && t.clientX < innerWidth * .4) { joyId = t.identifier; joyO = { x: t.clientX, y: t.clientY }; joy.style.left = t.clientX + 'px'; joy.style.top = t.clientY + 'px'; joy.classList.add('on'); knob.style.transform = 'translate(-50%,-50%)'; touchMv = { x: 0, y: 0 }; }
      else if (lookId === null) { lookId = t.identifier; lookP = { x: t.clientX, y: t.clientY }; }
    }
  }, { passive: false });
  view.addEventListener('touchmove', e => {
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (t.identifier === joyId) { let dx = t.clientX - joyO.x, dy = t.clientY - joyO.y; const d = Math.hypot(dx, dy); if (d > R) { dx *= R / d; dy *= R / d; } knob.style.transform = `translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px))`; touchMv = { x: dx / R, y: -dy / R }; }
      else if (t.identifier === lookId) { const s = .0055 * opts.sens; yaw -= (t.clientX - lookP.x) * s; pitch = clamp(pitch - (t.clientY - lookP.y) * s * (opts.invert ? -1 : 1), -.6, .55); lookP = { x: t.clientX, y: t.clientY }; }
    }
  }, { passive: false });
  const endT = e => { for (const t of e.changedTouches) { if (t.identifier === joyId) { joyId = null; touchMv = null; joy.classList.remove('on'); } if (t.identifier === lookId) lookId = null; } };
  view.addEventListener('touchend', endT); view.addEventListener('touchcancel', endT);
  const hold = (id, down, up) => { const b = $(id); if (!b) return; b.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); initAudio(); b.classList.add('press'); down(); }, { passive: false }); const u = e => { e.preventDefault(); b.classList.remove('press'); if (up) up(); }; b.addEventListener('touchend', u); b.addEventListener('touchcancel', u); };
  hold('t-atk', () => { if (state === 'play') firing = true; }, () => firing = false);
  hold('t-alt', () => { if (state === 'play') doAct('alt'); }, () => { aiming = false; blocking = false; });
  hold('t-jump', () => { if (state === 'play') jump(); });
  hold('t-pause', () => { if (state === 'play') pause(); });
  const tap = { 's-ex0': () => doAct('ex', 0), 's-ex1': () => doAct('ex', 1), 's-dodge': () => doAct('dodge'), 's-skill': () => doAct('skill'), 's-ult': () => doAct('ult'), 's-gun': null, 's-alt': null }; for (const k in EL) tap['s-' + k] = () => doAct('cast', k);
  for (const id in tap) if (tap[id]) hold(id, () => { if (state === 'play') tap[id](); });
  hold('s-gun', () => { if (state === 'play') firing = true; }, () => firing = false);
  hold('s-alt', () => { if (state === 'play') doAct('alt'); }, () => { aiming = false; blocking = false; });
  /* mira assistida: se nada estiver na mira, escolhe o inimigo mais próximo do centro dentro de um cone */
  const baseAim = computeAim;
  computeAim = function () {
    baseAim(); if (aim.enemy) return;
    const o = camera.position; let best = null, bs = .22;
    for (const e of enemies) { if (!alive(e)) continue; const c = chest(e), v = c.clone().sub(o), d = v.length(); if (d > 38) continue; const ang = Math.acos(clamp(v.normalize().dot(camDir), -1, 1)); if (ang < bs) { bs = ang; best = e; } }
    if (best) { aim.enemy = best; aim.point.copy(chest(best)); }
  };
}
