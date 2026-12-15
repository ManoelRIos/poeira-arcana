/* Poeira Arcana — Controle de videogame (Gamepad API) e modo daltônico.
   Script clássico: compartilha o escopo global com os demais arquivos de js/ (ordem definida em js/boot.js).

   Controle (layout padrão Xbox/PlayStation):
   analógico esquerdo anda · direito gira a câmera · RT ataca · LT habilidade do botão direito
   A pula · B esquiva · X habilidade (Z) · Y supergolpe · LB/RB poderes exclusivos
   direcional: os 4 elementos do kit (cima, direita, baixo, esquerda) · Start pausa · Select marca um ponto (online) */
let padMv = null;
const PAD = { on: false, prev: [], fire: false };
addEventListener('gamepadconnected', () => { PAD.on = true; if (state !== 'load') pop('combo', 'Controle conectado', '#ffd27a'); });
addEventListener('gamepaddisconnected', () => { PAD.on = false; padMv = null; if (PAD.fire) { firing = false; PAD.fire = false; } });
function padPoll(dt) {
  const list = navigator.getGamepads ? navigator.getGamepads() : []; let g = null;
  for (const x of list) if (x && x.connected && x.buttons.length >= 12) { g = x; break; }
  if (!g) { padMv = null; return; }
  const b = i => !!g.buttons[i] && (g.buttons[i].pressed || g.buttons[i].value > .5), press = i => b(i) && !PAD.prev[i], rel = i => !b(i) && PAD.prev[i];
  const dz = v => Math.abs(v || 0) < .18 ? 0 : (v - Math.sign(v) * .18) / .82;
  if (state === 'play' && !NET.paused) {
    const lx = dz(g.axes[0]), ly = dz(g.axes[1]); padMv = lx || ly ? { x: lx, y: -ly } : null;
    const rx = dz(g.axes[2]), ry = dz(g.axes[3]), s = (aiming ? .6 : 1) * opts.sens;
    yaw -= rx * Math.abs(rx) * dt * 3.2 * s; pitch = clamp(pitch - ry * Math.abs(ry) * dt * 2 * s * (opts.invert ? -1 : 1), -.6, .55);
    if (b(7)) { firing = true; PAD.fire = true; } else if (PAD.fire) { firing = false; PAD.fire = false; }
    if (press(6)) doAct('alt'); if (rel(6)) { aiming = false; blocking = false; }
    if (press(0)) jump(); if (press(1)) doAct('dodge'); if (press(2)) doAct('skill'); if (press(3)) doAct('ult');
    if (press(4)) doAct('ex', 0); if (press(5)) doAct('ex', 1);
    [12, 15, 13, 14].forEach((bi, i) => { if (press(bi)) { const el = typeof kitEl === 'function' ? kitEl(i) : ['fire', 'volt', 'tar', 'ice'][i]; if (el) doAct('cast', el); } });
    if (press(9)) pause(); if (press(8) && typeof netPing === 'function') netPing();
  } else {
    padMv = null; if (PAD.fire) { firing = false; PAD.fire = false; }
    if (state === 'play' && NET.paused) { if (press(9) || press(1)) resume(); }
    else if (state === 'pause') { if (press(9) || press(1)) resume(); }
    else if (state === 'pick') { if (press(2)) choose(0); if (press(0)) choose(1); if (press(1)) choose(2); if (press(3)) choose(3); }
    else if (state === 'menu') { if (press(0) || press(9)) { const v = $('netov'); if (v && !v.classList.contains('hide')) { } else $('play').click(); } }
    else if (state === 'over') { if (press(0)) $('again').click(); if (press(1)) $('tomenu').click(); }
  }
  PAD.prev = g.buttons.map((x, i) => b(i));
}

/* ---------- modo daltônico: símbolos nas poças e nos efeitos dos inimigos ---------- */
const CBDRAW = {
  fire: x => { x.beginPath(); x.moveTo(32, 5); x.bezierCurveTo(46, 20, 54, 30, 50, 44); x.bezierCurveTo(47, 56, 17, 56, 14, 44); x.bezierCurveTo(11, 33, 22, 28, 24, 16); x.bezierCurveTo(30, 24, 30, 28, 32, 30); x.bezierCurveTo(36, 22, 36, 14, 32, 5); x.closePath(); },
  volt: x => { x.beginPath(); [[38, 4], [14, 36], [29, 36], [24, 60], [50, 26], [34, 26], [42, 4]].forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); },
  tar: x => { x.beginPath(); x.moveTo(32, 5); x.bezierCurveTo(44, 22, 52, 32, 52, 42); x.arc(32, 42, 20, 0, Math.PI); x.bezierCurveTo(12, 32, 20, 22, 32, 5); x.closePath(); },
  ice: x => { x.beginPath(); for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; x.moveTo(32 + Math.cos(a) * 26, 32 + Math.sin(a) * 26); x.lineTo(32 - Math.cos(a) * 26, 32 - Math.sin(a) * 26); } },
  acid: x => { x.beginPath(); x.moveTo(25, 6); x.lineTo(39, 6); x.lineTo(39, 22); x.lineTo(54, 52); x.quadraticCurveTo(56, 58, 48, 58); x.lineTo(16, 58); x.quadraticCurveTo(8, 58, 10, 52); x.lineTo(25, 22); x.closePath(); },
  shadow: x => { x.beginPath(); x.arc(32, 32, 26, .9, Math.PI * 2 - .9, false); x.arc(44, 32, 20, Math.PI * 2 - 1.25, 1.25, true); x.closePath(); },
  wind: x => { x.beginPath(); [[14, 18, 44], [8, 32, 52], [16, 46, 40]].forEach(([a, y, b]) => { x.moveTo(a, y); x.lineTo(b, y); x.arc(b, y - 5, 5, Math.PI / 2, -Math.PI / 2, true); }); },
  rift: x => { x.beginPath(); [[8, 50], [20, 34], [28, 40], [38, 22], [46, 28], [56, 10]].forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); }
};
const CBTEX = {};
for (const k in CBDRAW) CBTEX[k] = canvasTex(64, 64, (x) => {
  x.lineJoin = 'round'; x.lineCap = 'round'; CBDRAW[k](x); const line = k === 'ice' || k === 'wind' || k === 'rift';
  x.strokeStyle = '#2b1424'; x.lineWidth = line ? 13 : 9; x.stroke(); if (line) { x.strokeStyle = '#fff'; x.lineWidth = 6; x.stroke(); } else { x.fillStyle = '#fff'; x.fill(); }
});
const ZSYM = { tar: 'tar', fire: 'fire', volt: 'volt', ice: 'ice', gum: 'ice', acid: 'acid', toxic: 'acid', abyss: 'shadow', rift: 'rift', lava: 'fire', spikes: 'ice' };
const cbEnemy = new Map();
function cbSprite(k, s) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: CBTEX[k], transparent: true, depthWrite: false, depthTest: false, fog: false })); sp.scale.setScalar(s); sp.renderOrder = 10; sp.userData.k = k; return sp; }
function updCB() {
  const on = !!opts.cb;
  for (const z of zones) {
    const k = ZSYM[z.type]; if (!on || !k) { if (z.cbs) { z.g.remove(z.cbs); z.cbs = null; } continue; }
    if (!z.cbs) { z.cbs = cbSprite(k, 1); z.g.add(z.cbs); } else if (z.cbs.userData.k !== k) { z.cbs.material.map = CBTEX[k]; z.cbs.userData.k = k; }
    const s = z.g.scale.x || 1; z.cbs.scale.setScalar(1.6 / s); z.cbs.position.y = 1.3 / s;
  }
  for (const [e, sp] of cbEnemy) if (!on || e.dead || !enemies.includes(e)) { scene.remove(sp); cbEnemy.delete(e); }
  if (!on) return;
  for (const e of enemies) {
    if (e.dead) continue;
    const k = e.frozen > 0 || e.chill > 0 ? 'ice' : e.burn > 0 ? 'fire' : e.charged > 0 ? 'volt' : e.mark > 0 ? 'shadow' : e.corr > 0 ? 'acid' : e.oil > 0 ? 'tar' : null;
    let sp = cbEnemy.get(e); if (!k) { if (sp) sp.visible = false; continue; }
    if (!sp) { sp = cbSprite(k, .9); scene.add(sp); cbEnemy.set(e, sp); } else if (sp.userData.k !== k) { sp.material.map = CBTEX[k]; sp.userData.k = k; }
    sp.visible = true; const c = chest(e); sp.position.set(c.x, c.y + e.T.chest * .9 + .9, c.z);
  }
}
