/* Poeira Arcana — Números de dano, banners, grimório e HUD.
   Script clássico: compartilha o escopo global com os demais arquivos de js/ (ordem definida em js/boot.js). */
/* ================= ui helpers ================= */
const nums = [];
function num(p, text, col, big = false) {
  const el = document.createElement('div'); el.className = 'num' + (big ? ' big' : ''); el.textContent = text; el.style.color = col; $('nums').appendChild(el);
  nums.push({ el, p: p.clone().add(new V3(rand(-.4, .4), .2, rand(-.4, .4))), t: 0, life: big ? 1.1 : .75 }); if (nums.length > 70) nums.shift().el.remove();
}
const _nv = new V3();
function updNums(dt) {
  const w = innerWidth, h = innerHeight;
  for (let i = nums.length - 1; i >= 0; i--) {
    const n = nums[i]; n.t += dt; n.p.y += dt * 1.8; if (n.t > n.life) { n.el.remove(); nums.splice(i, 1); continue; }
    const v = _nv.copy(n.p).project(camera); if (v.z > 1) { if (n.d !== 0) { n.d = 0; n.el.style.display = 'none'; } continue; } if (n.d !== 1) { n.d = 1; n.el.style.display = ''; }
    n.el.style.transform = `translate(${(v.x * .5 + .5) * w}px,${(-v.y * .5 + .5) * h}px) translate(-50%,-50%) scale(${n.t < .12 ? 1.6 - n.t * 5 : 1})`;
    n.el.style.opacity = n.t > n.life * .7 ? 1 - (n.t - n.life * .7) / (n.life * .3) : 1;
  }
}
function pop(id, text, col) { const b = $(id); b.textContent = text; if (col) b.style.color = col; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }
function combo(id) {
  if (tut.on) tut.combo = id;
  const c = COMBOS[id]; score += 150; combos++; if (stats) stats.combos[id] = (stats.combos[id] || 0) + 1; ult = Math.min(100, ult + 12 * (S.ultGain || 1)); pop('combo', c.n, c.c); sfx('combo');
  const feed = $('feed'), li = document.createElement('div'); li.className = 'fi'; li.style.color = c.c; li.textContent = c.n; feed.prepend(li); while (feed.children.length > 5) feed.lastChild.remove(); setTimeout(() => li.classList.add('out'), 2600);
  if (!discovered.has(id)) { discovered.add(id); try { localStorage.setItem('poeira-grimorio', JSON.stringify([...discovered])); } catch (e) { } num(player.pos.clone().setY(3.2), 'Nova sinergia!', c.c, true); renderGrim(); }
}
function renderGrim() {
  const html = Object.entries(COMBOS).map(([k, c]) => { const d = discovered.has(k); return `<li class="${d ? 'on' : ''}" style="--c:${c.c}"><strong>${d ? c.n : '???'}</strong><em>${c.r}</em></li>`; }).join('');
  document.querySelectorAll('.grim').forEach(g => g.innerHTML = html);
  document.querySelectorAll('.gcount').forEach(g => g.textContent = `${discovered.size}/${Object.keys(COMBOS).length}`);
}
renderGrim();
const slots = {}; ['gun', 'alt', 'fire', 'volt', 'tar', 'ice', 'wind', 'acid', 'shadow', 'skill', 'dodge'].forEach(k => { const s = $('s-' + k); if (s) slots[k] = { s, i: s.querySelector('i'), r: null }; });
/* HUD: só escreve no DOM o que mudou (cada escrita repetida custava recálculo de estilo todo quadro) */
const _hc = { el: {}, v: {} };
function hEl(id) { let e = _hc.el[id]; if (e === undefined) e = _hc.el[id] = $(id) || null; return e; }
function hset(id, prop, val) { const k = id + '|' + prop; if (_hc.v[k] === val) return; const e = hEl(id); if (!e) return; _hc.v[k] = val; if (prop === 't') e.textContent = val; else e.style[prop] = val; }
function hcls(id, c, on) { const k = id + '.' + c; if (_hc.v[k] === on) return; const e = hEl(id); if (!e) return; _hc.v[k] = on; e.classList.toggle(c, on); }
function hud() {
  hset('hpf', 'width', Math.max(0, player.hp / player.maxHp * 100).toFixed(1) + '%'); hset('hpt', 't', String(Math.max(0, Math.ceil(player.hp))));
  hset('score', 't', String(score)); hset('souls', 't', String(runSouls)); hset('wavel', 't', FR.on ? 'Ameaça' : 'Onda'); hset('wavet', 't', String(runMode === 'exped' ? wave + '/' + EXP_WAVES : wave)); hset('combos', 't', String(combos));
  { const U = _hc.ult || (_hc.ult = (() => { const u = $('s-ult'); return u ? { u, i: u.querySelector('i'), s: u.querySelector('span') } : null; })());
    if (U) { const h = (100 - ult).toFixed(1) + '%'; if (U.h !== h) { U.h = h; if (U.i) U.i.style.height = h; } const f = ult >= 100; if (U.f !== f) { U.f = f; U.u.classList.toggle('full', f); } const t = f ? 'Pronto!' : Math.floor(ult) + '%'; if (U.t !== t) { U.t = t; if (U.s) U.s.textContent = t; } }
    hset('ultf', 'width', Math.min(100, ult).toFixed(1) + '%'); }
  for (const k in slots) { const o = slots[k], r = Math.max(0, cd[k] / CD[k]), h = (r * 100).toFixed(1) + '%'; if (o.h !== h) { o.h = h; if (o.i) o.i.style.height = h; } const ready = r <= 0; if (o.r !== ready) { o.r = ready; o.s.classList.toggle('ready', ready); } }
  hcls('cross', 'on', !!aim.enemy); hcls('cross', 'aim', !!aiming);
  const bs = !!(boss && !boss.dead); hcls('bossbar', 'hide', !bs); if (bs) { hset('bossn', 't', boss.T.name); hset('bossf', 'width', Math.max(0, boss.hp / boss.maxHp * 100).toFixed(1) + '%'); }
}
const show = id => $(id).classList.remove('hide'), hide = id => $(id).classList.add('hide');

