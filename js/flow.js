/* Poeira Arcana — Reinício de partida e cartas de dom.
   Script clássico: compartilha o escopo global com os demais arquivos de js/ (ordem definida em js/boot.js). */
/* ================= flow ================= */
function reset() {
  for (const e of enemies) { scene.remove(e.root); unfreeze(e); } enemies.length = 0; boss = null; for (const b of boulders) scene.remove(b.m); boulders.length = 0;
  for (const p of projs) scene.remove(p.m); projs.length = 0; for (const p of eprojs) scene.remove(p.m); eprojs.length = 0;
  for (const z of zones) scene.remove(z.g); zones.length = 0; for (const t of tornados) scene.remove(t.g); tornados.length = 0;
  for (const p of pickups) scene.remove(p.g); pickups.length = 0; for (const t of teles) scene.remove(t.g); teles.length = 0;
  for (const pr of props) { scene.remove(pr.g); const i = colliders.indexOf(pr.col); if (i >= 0) colliders.splice(i, 1); } props.length = 0; propQ.length = 0; meteorQ.length = 0; ult = 0; for (const o of slashes) scene.remove(o.mesh); slashes.length = 0;
  if (curWorld !== 0) setWorld(0); runSouls = 0; blocking = false; player.spinT = 0; player.pendingHit = null; player.furyT = 0; player.stealthT = 0; player.chargeT = 0; resetKits(); player.poisonT = 0; resetRelics(); setWeather(null, false);
  stats = newStats(); S = freshS(); lvl = {}; picked = 0; slowmo = 0; H.lastEl = null; renderDons();
  Object.assign(player, { hp: HEROES[heroKey].hp + 10 * (altar.vigor || 0), maxHp: HEROES[heroKey].hp + 10 * (altar.vigor || 0), shots: 0, inv: 0, dodgeT: 0, vy: 0, ground: true, dead: false, fireT: 0 }); player.pos.set(0, 0, 0); for (const k in cd) cd[k] = 0;
  S.cdMul = Math.pow(.95, altar.folego || 0); ult = altar.faisca ? 50 : 0; for (let i = 0; i < (altar.bencao || 0); i++) { const o = pickOffer(1); if (o.length) { lvl[o[0].id] = (lvl[o[0].id] || 0) + 1; o[0].f(); } } renderDons();
  score = 0; combos = 0; wave = 0; toSpawn = []; between = 1.5; yaw = -2.4; pitch = -.12; firing = false; aiming = false; H.full = 0; H.shot = 0; $('feed').innerHTML = '';
}
function pickOffer(n = 3 + (altar.quarta ? 1 : 0)) {
  const pool = UPG.filter(u => (lvl[u.id] || 0) < u.max), out = [];
  while (out.length < n && pool.length) out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]); return out;
}
function openPick() {
  offer = pickOffer(); if (!offer.length) { picked = wave; return; }
  state = 'pick'; lockGrace = performance.now(); firing = false; aiming = false; try { document.exitPointerLock(); } catch (e) { }
  $('pickov').querySelector('.sub').innerHTML = FR.on ? 'Objetivo cumprido! <span id="pkw" class="hide"></span>Clique numa carta ou use 1, 2 e 3.' : 'Onda <span id="pkw"></span> limpa. Clique numa carta ou use 1, 2 e 3.'; $('pkw').textContent = wave; $('reroll').classList.toggle('hide', !altar.sorte || rerolled);
  $('cards').innerHTML = offer.map((u, i) => { const l = lvl[u.id] || 0; return `<button class="ucard" data-i="${i}" style="--c:${UCOL[u.el]}"><span class="ut">${UTAG[u.el]}</span><strong>${u.n}</strong><em>${u.d}</em><span class="ul">${u.max > 1 ? `Nível ${l + 1} de ${u.max}` : 'Único'}</span><kbd>${i + 1}</kbd></button>`; }).join('');
  $('cards').querySelectorAll('.ucard').forEach(b => b.addEventListener('click', () => choose(+b.dataset.i)));
  $('pkwait').classList.add('hide'); show('pickov'); sfx('wave'); samp('open', .4);
  if (NET.host) { NET.waiting = new Set(remotes.map(r => r.pid)); bcast({ t: 'pick' }); }
}
function choose(i) {
  const u = offer[i]; if (!u || state !== 'pick' || (NET.host && picked >= wave)) return; lvl[u.id] = (lvl[u.id] || 0) + 1; u.f(); picked = wave; between = 1.6; rerolled = false;
  sfx('combo'); samp('confirm', .5); renderDons();
  if (NET.on) bcast(NET.host ? { t: 'S', pid: 0, S } : { t: 'picked', S });
  if (NET.host) { $('cards').innerHTML = ''; checkPickDone(); } else { hide('pickov'); state = 'play'; lockGrace = performance.now(); lock(); }
  num(player.pos.clone().setY(3), u.n, UCOL[u.el], true); burst(add, player.pos.clone().setY(1.2), 40, C.gold, 6, .4, .7, { up: 2, tile: 1 });
}
function renderDons() {
  const html = UPG.filter(u => lvl[u.id]).map(u => `<span class="don" style="--c:${UCOL[u.el]}">${u.n}${u.max > 1 ? ' ' + lvl[u.id] : ''}</span>`).join('');
  document.querySelectorAll('.dons').forEach(d => { if (d.id === 'rcombo') return; d.innerHTML = (html + relicChips()) || '<span class="note">Nenhum ainda. Limpe uma onda para escolher.</span>'; });
}
