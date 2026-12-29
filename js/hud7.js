/* Poeira Arcana — HUD de exploração (conceito 7 do Figma).
   Canto inferior esquerdo: retrato da classe com os 4 orbes de elemento (Q E R F) e as barras de vida e mana.
   Centro: barra de FEITIÇOS com os 4 feitiços (1 a 4) e recarga radial. Direita: losangos SHIFT e Z, X dourado.
   Topo: missão em pergaminho, bússola com marcadores e distância, minimapa redondo.
   Só reorganiza os elementos que já existem (os ids continuam os mesmos), então a lógica do jogo não muda.
   Script clássico: compartilha o escopo global com os demais arquivos de js/ (ordem definida em js/boot.js). */
const H7 = { last: {}, marks: [], track: null };
(() => {
  const hudEl = $('hud'), mk = (id, cls, html = '') => { const d = document.createElement('div'); if (id) d.id = id; if (cls) d.className = cls; d.innerHTML = html; hudEl.appendChild(d); return d; };
  /* ---- inferior esquerdo ---- */
  const L = mk('h7l', '', `<div class="h7pf"><img id="h7img" alt=""></div><div class="h7bars"><div class="h7bar hp"><div id="h7hpf"></div><em id="h7hpt"></em></div><div class="h7bar mp"><div id="h7mpf"></div><em id="h7mpt"></em></div></div>`);
  for (const e of Object.keys(EL)) { const s = $('s-' + e); if (s) { s.classList.add('orb'); L.appendChild(s); } }
  /* ---- barra de feitiços ---- */
  const M = mk('h7m', '', `<div class="h7t"><span>Feitiços</span></div><div class="h7ws"></div>`), W = M.querySelector('.h7ws');
  for (let i = 0; i < WS_N; i++) { const s = $('s-w' + i); if (s) { s.classList.add('big'); W.appendChild(s); } }
  /* ---- direita ---- */
  const R = mk('h7r');
  [['s-ex1', 'dia sm v'], ['s-ex0', 'dia sm c'], ['s-skill', 'dia z'], ['s-dodge', 'dia sh'], ['s-ult', 'gold']].forEach(([id, c]) => { const s = $(id); if (s) { s.className += ' ' + c; R.appendChild(s); } });
  const sk = $('s-dodge'); if (sk) sk.querySelector('b').textContent = 'Shift';
  for (const k of ['ex0', 'ex1']) { const s = $('s-' + k); if (s && !slots[k]) slots[k] = { s, i: s.querySelector('i'), r: null }; }
  /* segundos restantes em cada espaço */
  hudEl.querySelectorAll('#h7l .slot,#h7m .slot,#h7r .slot').forEach(s => { if (!s.querySelector('.cdt')) { const e = document.createElement('em'); e.className = 'cdt'; s.appendChild(e); } });
  /* ---- bússola ---- */
  const C = mk('h7c', '', `<div class="h7cs"></div><div class="h7cd" id="h7cd"></div>`); H7.strip = C.querySelector('.h7cs');
  H7.card = [['N', 0], ['NE', 45], ['L', 90], ['SE', 135], ['S', 180], ['SO', 225], ['O', 270], ['NO', 315]].map(([t, a]) => { const b = document.createElement('b'); b.textContent = t; if (t.length > 1) b.className = 'mi'; H7.strip.appendChild(b); return { el: b, a: a * Math.PI / 180 }; });
  H7.ticks = []; for (let a = 0; a < 360; a += 15) if (a % 45) { const i = document.createElement('i'); H7.strip.appendChild(i); H7.ticks.push({ el: i, a: a * Math.PI / 180 }); }
  H7.pool = [];
})();
/* direção na bússola: 0 = norte (−z no mapa), 90° = leste (+x) */
const h7Head = (dx, dz) => Math.atan2(dx, -dz);
const h7Wrap = a => { while (a > Math.PI) a -= 6.2832; while (a < -Math.PI) a += 6.2832; return a; };
/* marcadores: objetivos da Fronteira, procurados, chefe errante, sinais do online; o modo exploração acrescenta a missão */
function compassMarks() {
  const out = [];
  if (window.FR && FR.on && FR.o) {
    const O = FR.o;
    FTOW.forEach((T, i) => { if (O.tw[i] >= 0) out.push({ x: T.x, z: T.z, k: 'tower', c: '#ffd27a' }); });
    FCHE.forEach((T, i) => { if (O.ch[i] !== 2) out.push({ x: T.x, z: T.z, k: 'chest', c: '#c9a6ff' }); });
    FLAIRS.forEach((T, i) => { if (O.lr[i] !== 2) out.push({ x: T.x, z: T.z, k: 'skull', c: '#ff5a4a' }); });
    if (O.wg.s !== 2 && O.wg.s !== 3) out.push({ x: O.wg.x, z: O.wg.z, k: 'wagon', c: '#f1e4c8' });
    for (const id of O.wanted) { const e = enemyById(id); if (e) out.push({ x: e.root.position.x, z: e.root.position.z, k: 'skull', c: '#ff9a3d' }); }
    if (window.ER && ER.boss) { const e = enemyById(ER.boss); if (e) out.push({ x: e.root.position.x, z: e.root.position.z, k: 'skull', c: '#ff3a2a', big: true }); }
  }
  if (window.netPings) for (const p of netPings) out.push({ x: p.x, z: p.z, k: 'ping', c: '#ffd27a' });
  if (window.expMarks) out.push(...expMarks());
  return out;
}
const H7IC = {
  tower: '<svg viewBox="0 0 20 20"><path d="M6 18V8L4 6V2h3v2h2V2h2v2h2V2h3v4l-2 2v10z" fill="currentColor" stroke="#0b0907" stroke-width="1.2"/></svg>',
  chest: '<svg viewBox="0 0 20 20"><path d="M3 9h14v8H3zM3 9c0-4 3-5 7-5s7 1 7 5" fill="currentColor" stroke="#0b0907" stroke-width="1.2"/><rect x="8.5" y="9" width="3" height="4" fill="#0b0907"/></svg>',
  skull: '<svg viewBox="0 0 20 20"><path d="M10 2C5.5 2 3 5 3 9c0 2.4 1.2 4 2.6 4.8V17h2.4v-2h1v2h2v-2h1v2h2.4v-3.2C15.8 13 17 11.4 17 9c0-4-2.5-7-7-7z" fill="currentColor" stroke="#0b0907" stroke-width="1.2"/><circle cx="7.3" cy="9.3" r="1.9" fill="#0b0907"/><circle cx="12.7" cy="9.3" r="1.9" fill="#0b0907"/></svg>',
  wagon: '<svg viewBox="0 0 20 20"><path d="M2 6h14v6H2z" fill="currentColor" stroke="#0b0907" stroke-width="1.2"/><circle cx="5" cy="15" r="2.6" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="13" cy="15" r="2.6" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
  quest: '<svg viewBox="0 0 20 20"><path d="M10 1l5 9-5 9-5-9z" fill="currentColor" stroke="#0b0907" stroke-width="1.3"/><path d="M10 6l2 4-2 4-2-4z" fill="#0b0907" opacity=".55"/></svg>',
  npc: '<svg viewBox="0 0 20 20"><path d="M10 1l5 9-5 9-5-9z" fill="currentColor" stroke="#0b0907" stroke-width="1.3"/><text x="10" y="13.5" font-size="9" font-weight="900" text-anchor="middle" fill="#0b0907">!</text></svg>',
  ping: '<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="6" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="10" cy="10" r="2" fill="currentColor"/></svg>',
  camp: '<svg viewBox="0 0 20 20"><path d="M2 17L10 3l8 14z" fill="currentColor" stroke="#0b0907" stroke-width="1.2"/><path d="M10 9l-3 8h6z" fill="#0b0907"/></svg>'
};
function h7s(el, k, v) { if (el['_s' + k] !== v) { el['_s' + k] = v; el.style[k] = v; } }
addEventListener('resize', () => { H7.w = 0; });
function updCompass() {
  const vis = state === 'play' || state === 'pause'; if (!vis) return;
  const ph = h7Head(Math.sin(yaw), Math.cos(yaw)), span = 1.75, wpx = H7.w || (H7.w = H7.strip.clientWidth || 520), X = a => { const d = h7Wrap(a - ph); return Math.abs(d) > span ? null : (.5 + d / span * .5) * wpx; };
  for (const L of [H7.card, H7.ticks]) for (const o of L) { const x = X(o.a); if (x == null) h7s(o.el, 'display', 'none'); else { h7s(o.el, 'display', ''); h7s(o.el, 'transform', `translateX(${x.toFixed(1)}px)`); } }
  const marks = compassMarks(); let best = null, bd = 1e9;
  marks.forEach((m, i) => {
    let el = H7.pool[i]; if (!el) { el = document.createElement('u'); H7.strip.appendChild(el); H7.pool[i] = el; }
    const d = Math.hypot(m.x - player.pos.x, m.z - player.pos.z), x = X(h7Head(m.x - player.pos.x, m.z - player.pos.z));
    if (el._k !== m.k) { el._k = m.k; el.innerHTML = H7IC[m.k] || H7IC.quest; }
    h7s(el, 'color', m.c); { const cn = m.big || m.main ? 'big' : ''; if (el._cn !== cn) { el._cn = cn; el.className = cn; } }
    if (x == null || d < 2) h7s(el, 'display', 'none'); else { h7s(el, 'display', ''); h7s(el, 'transform', `translateX(${x.toFixed(1)}px)`); h7s(el, 'opacity', d > 160 ? '.55' : '1'); }
    const score = m.main ? -1e6 + d : d; if (score < bd) { bd = score; best = { m, d }; }
  });
  for (let i = marks.length; i < H7.pool.length; i++) h7s(H7.pool[i], 'display', 'none');
  const t = best ? Math.round(best.d) + ' m' : ''; if (H7.last.cd !== t) { H7.last.cd = t; $('h7cd').textContent = t; }
}
/* recarga radial e segundos; barras de vida/mana; retrato */
function hud7() {
  const L = H7.last, hp = Math.max(0, player.hp / player.maxHp), mp = player.mana / player.maxMana;
  const hpw = (hp * 100).toFixed(1) + '%'; if (L.hp !== hpw) { L.hp = hpw; $('h7hpf').style.width = hpw; $('h7hpt').textContent = Math.max(0, Math.ceil(player.hp)) + ' / ' + player.maxHp; }
  const mpw = (mp * 100).toFixed(1) + '%'; if (L.mp !== mpw) { L.mp = mpw; $('h7mpf').style.width = mpw; $('h7mpt').textContent = Math.floor(player.mana) + ' / ' + player.maxMana; }
  if (L.hero !== heroKey) { L.hero = heroKey; $('h7img').src = 'img/ui/p-' + heroKey + '.jpg'; document.body.dataset.hero = heroKey; }
  for (const k in slots) {
    const o = slots[k], c = cd[k] || 0, r = Math.max(0, Math.min(1, c / (CD[k] || 1))), q = Math.round(r * 200) / 200;
    if (o.p !== q) { o.p = q; o.s.style.setProperty('--p', q); }
    const t = c > .05 ? (c < 1 ? c.toFixed(1) : Math.ceil(c)) + 's' : ''; if (o.t !== t) { o.t = t; const e = o.s.querySelector('.cdt'); if (e) e.textContent = t; }
    if (k[0] === 'w' && k.length === 2) { const id = curWS[+k[1]], no = !!id && player.mana < manaOf(id); if (o.nm !== no) { o.nm = no; o.s.classList.toggle('nomana', no); } }
  }
  const u = $('s-ult'), up = Math.round((1 - Math.min(100, ult) / 100) * 200) / 200; if (L.ult !== up) { L.ult = up; u.style.setProperty('--p', up); }
  updCompass();
}
{ const _h = hud; hud = function () { _h.apply(this, arguments); try { hud7(); } catch (e) { if (!H7.err) { H7.err = 1; console.error(e); } } }; }
/* orbes Q E R F nos cantos do retrato, na ordem do kit */
function h7Orbs() { for (const e in EL) { const s = $('s-' + e); if (!s) continue; const i = curKit.indexOf(e); s.classList.remove('k0', 'k1', 'k2', 'k3'); if (i >= 0) s.classList.add('k' + i); } }
{ const _a = applyKitHud; applyKitHud = function () { const r = _a.apply(this, arguments); h7Orbs(); return r; }; }
h7Orbs();
