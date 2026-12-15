/* Poeira Arcana — Tutorial, Desafio do dia e Placar.
   Script clássico: compartilha o escopo global com os demais arquivos de js/ (ordem definida em js/boot.js). */

/* ---------- tutorial guiado (primeira partida) ---------- */
const tut = { on: false, step: 0, t: 0, startPos: null, shots0: 0, combo: null, dodged: false, dummies: [] };
const TUT_STEPS = [
  { txt: 'Ande com <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> e mire com o mouse', done: () => player.pos.distanceTo(tut.startPos) > 6 },
  { txt: 'Segure o <kbd>clique</kbd> para usar o ataque básico', done: () => player.shots - tut.shots0 >= 5 },
  { txt: () => `Aperte <kbd>${keyOf('tar')}</kbd> para jogar uma poça de <b style="color:var(--tar)">Piche</b>`, done: () => !kitHas('tar') || zones.some(z => z.type === 'tar' || z.type === 'fire') },
  { txt: () => `Agora <kbd>${keyOf('fire')}</kbd>: jogue <b style="color:var(--fire)">Brasa</b> na poça e crie uma sinergia`, done: () => !kitHas('fire') || !kitHas('tar') || tut.combo === 'inferno' || zones.some(z => z.type === 'fire') },
  { txt: 'Aperte <kbd>Shift</kbd> para esquivar (você fica invencível por um instante)', done: () => tut.dodged },
  { txt: 'Derrote os esqueletos de treino. Combine poderes no mesmo alvo!', enter: () => { for (let i = 0; i < 3; i++) { const e = spawnEnemy('minion'); e.hp = e.maxHp = 18; const a = yaw + (i - 1) * .5; e.root.position.set(player.pos.x + Math.sin(a) * 9, 0, player.pos.z + Math.cos(a) * 9); tut.dummies.push(e); } }, done: () => tut.dummies.every(e => e.dead) }
];
function tutStart() {
  let done = false; try { done = localStorage.getItem('poeira-tutorial') === '1'; } catch (e) { }
  if (done || daily || NET.on || runMode !== 'arena') { tut.on = false; hide('tut'); return; }
  Object.assign(tut, { on: true, step: -1, t: 0, startPos: player.pos.clone(), shots0: player.shots, combo: null, dodged: false, dummies: [] }); tutNext();
}
function tutNext() {
  tut.step++; tut.t = 0;
  if (tut.step >= TUT_STEPS.length) { tutEnd(true); return; }
  const s = TUT_STEPS[tut.step]; if (s.enter) s.enter(); if (tut.step === 1) tut.shots0 = player.shots;
  $('tutt').innerHTML = typeof s.txt === 'function' ? s.txt() : s.txt; $('tutn').textContent = `${tut.step + 1} de ${TUT_STEPS.length}`; show('tut'); const el = $('tut'); el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
  if (tut.step > 0) samp('confirm', .45);
}
function tutEnd(complete) {
  tut.on = false; hide('tut'); try { localStorage.setItem('poeira-tutorial', '1'); } catch (e) { }
  if (complete) { pop('wavebn', 'Pronto! Agora é pra valer', '#8dff9a'); burst(add, player.pos.clone().setY(1.2), 50, C.gold, 7, .4, .8, { up: 3, tile: 1 }); }
  between = 2.5;
}
function updTut(dt) { tut.t += dt; const s = TUT_STEPS[tut.step]; if (s && tut.t > .6 && s.done()) tutNext(); }
$('tutskip').addEventListener('click', () => { ui('back'); tutEnd(false); lock(); });

/* ---------- desafio do dia ---------- */
let daily = null;
const DAILY_MODS = [
  { id: 'elites', n: 'Elites em dobro', d: 'Inimigos de elite aparecem duas vezes mais', apply: d => d.eliteMul = 2 },
  { id: 'rapidos', n: 'Ossos apressados', d: 'Todos os inimigos 25% mais rápidos', apply: d => d.fast = 1.25 },
  { id: 'vidro', n: 'Canhão de vidro', d: 'Metade da vida, o dobro de almas', apply: d => { d.halfHp = true; d.soulMul *= 2; } },
  { id: 'barris', n: 'Barril por toda parte', d: 'O dobro de objetos interativos na arena', apply: d => d.props = 12 },
  { id: 'recarga', n: 'Fluxo arcano', d: 'Poderes recarregam 40% mais rápido, inimigos com 50% mais vida', apply: d => { d.cd = .6; d.hpMul = 1.5; } }
];
function todayKey() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
function seeded(str) { let h = 2166136261; for (const c of str) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; }
function makeDaily() {
  const key = todayKey(), r = seeded('poeira-' + key), els = Object.keys(EL).sort(() => r() - .5).slice(0, 4), mod = DAILY_MODS[Math.floor(r() * DAILY_MODS.length)];
  const d = { key, els, mod, soulMul: 1.5, eliteMul: 1, fast: 1, halfHp: false, props: 6, cd: 1, hpMul: 1 }; mod.apply(d); return d;
}
function applyDaily() {
  document.querySelectorAll('#slots .slot').forEach(s => s.classList.remove('lock'));
  $('dailytag').classList.toggle('hide', !daily);
  if (!daily) return;
  curKit = [...daily.els]; applyKitHud();
  if (daily.halfHp) { player.maxHp = Math.round(player.maxHp / 2); player.hp = player.maxHp; }
  S.cdMul *= daily.cd;
}
function dailyBest() { try { return JSON.parse(localStorage.getItem('poeira-diario') || '{}'); } catch (e) { return {}; } }
function renderDaily() {
  const d = makeDaily(), best = dailyBest()[d.key];
  $('dailyinfo').innerHTML = `<strong>${d.mod.n}</strong><em>${d.mod.d}. Kit do dia para todos os heróis: ${d.els.map(k => `<b style="color:${EL[k].hex}">${EL[k].name}</b>`).join(', ')}. Almas ×1,5.</em><span class="role">${best ? `Seu melhor hoje: onda ${best.wave}, ${best.score} pontos` : 'Ainda não jogado hoje'}</span>`;
}
$('dailybtn').addEventListener('click', () => { if (NET.on) return; ui('confirm'); start('daily'); });

/* ---------- placar local (pronto para uma API) ---------- */
/* Placar online: defina SCORE_API com a URL de um servidor como o de server/placar.mjs (GET devolve a lista,
   POST recebe { nome, heroi, onda, pontos, combos, data, diario, modo, vitoria }). Também dá para abrir o jogo
   com ?placar=URL, que fica salvo neste navegador. */
let SCORE_API = '';
try { const q = /[?&]placar=([^&]+)/.exec(location.search); if (q) localStorage.setItem('poeira-placar-api', decodeURIComponent(q[1])); SCORE_API = SCORE_API || localStorage.getItem('poeira-placar-api') || ''; if (!/^https?:\/\//.test(SCORE_API)) SCORE_API = ''; } catch (e) { }
function loadBoard() { try { return JSON.parse(localStorage.getItem('poeira-placar') || '[]'); } catch (e) { return []; } }
function addToBoard(run) {
  const b = loadBoard(); b.push(run); b.sort((a, c) => c.wave - a.wave || c.score - a.score); const top = b.slice(0, 10);
  try { localStorage.setItem('poeira-placar', JSON.stringify(top)); } catch (e) { }
  if (SCORE_API) fetch(SCORE_API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nome: myName(), heroi: run.hero, onda: run.wave, pontos: run.score, combos: run.combos, data: run.date, diario: run.daily, modo: run.mode || 'arena', vitoria: !!run.win }) }).then(() => renderBoard()).catch(() => { });
  if (daily) { const all = dailyBest(), cur = all[daily.key]; if (!cur || run.wave > cur.wave || (run.wave === cur.wave && run.score > cur.score)) { all[daily.key] = { wave: run.wave, score: run.score }; try { localStorage.setItem('poeira-diario', JSON.stringify(all)); } catch (e) { } } }
  return top.indexOf(run);
}
function renderOnlineBoard() {
  const el = $('boardo'); if (!el) return; if (!SCORE_API) { el.innerHTML = ''; return; }
  el.innerHTML = '<p class="note">Carregando o placar online…</p>';
  fetch(SCORE_API).then(r => r.json()).then(l => { if (!Array.isArray(l)) throw 0; const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    el.innerHTML = `<h2>Placar online</h2><table><thead><tr><th>#</th><th>Nome</th><th>Herói</th><th>Onda</th><th>Pontos</th></tr></thead><tbody>${l.slice(0, 15).map((r, i) => `<tr><td>${i + 1}</td><td>${esc(r.nome)}</td><td>${HEROES[r.heroi] ? HEROES[r.heroi].n : '?'}${r.modo === 'exped' ? ' <span class="dtag">expedição</span>' : r.modo === 'front' ? ' <span class="dtag">fronteira</span>' : ''}</td><td>${+r.onda}</td><td>${+r.pontos}</td></tr>`).join('')}</tbody></table>`; })
    .catch(() => { el.innerHTML = '<p class="note">Não consegui ler o placar online.</p>'; });
}
function renderBoard() {
  setTimeout(renderOnlineBoard, 0);
  const b = loadBoard();
  $('boardl').innerHTML = b.length ? `<table><thead><tr><th>#</th><th>Herói</th><th>Onda</th><th>Pontos</th><th>Combos</th><th>Data</th></tr></thead><tbody>${b.map((r, i) => `<tr><td>${i + 1}</td><td>${HEROES[r.hero] ? HEROES[r.hero].n : '?'}${r.daily ? ' <span class="dtag">diário</span>' : ''}${r.mode === 'exped' ? ` <span class="dtag">expedição${r.win ? ' · vitória' : ''}${r.night ? ' · pesadelo' : ''}</span>` : r.mode === 'front' ? ` <span class="dtag">fronteira${r.win ? ' · vitória' : ''}</span>` : ''}</td><td>${+r.wave}</td><td>${+r.score}</td><td>${+r.combos}</td><td>${String(r.date).replace(/[^0-9-]/g, '')}</td></tr>`).join('')}</tbody></table>` : '<p class="note">Nenhuma partida ainda. Suas 10 melhores aparecem aqui.</p>';
}
