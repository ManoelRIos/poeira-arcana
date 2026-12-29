/* Poeira Arcana — Almas, altar, seleção de herói, opções e resultado.
   Script clássico: compartilha o escopo global com os demais arquivos de js/ (ordem definida em js/boot.js). */
/* ---------- almas, altar e heróis ---------- */
function gainSouls(n, p) { const g = Math.max(1, Math.round(n * (1 + .2 * (altar.ganancia || 0)) * (daily ? daily.soulMul : 1) * (S.soulMul || 1) * (weather === 'blood' ? 2 : 1) * (runNight ? 2 : 1))); souls += g; runSouls += g; saveMeta(); if (p) burst(add, p, 4 + g, [.6, 2, 2.8], 3, .25, .8, { up: 2.5, tile: 1 }); }
function renderMeta() {
  document.querySelectorAll('.soulc').forEach(el => el.textContent = souls);
  $('heroes').innerHTML = Object.entries(HEROES).map(([k, D]) => `<button class="hcard${k === heroKey ? ' on' : ''}" data-k="${k}" style="--c:${D.col}"><strong>${D.n}</strong><span class="role">${D.role} · ${D.hp} de vida</span><em>${D.d}</em><span class="role">Z: ${D.skill.n} · Nível ${heroLvl(k)}</span>${records[k] ? `<span class="role">Recorde: onda ${records[k].wave}</span>` : ''}<span class="hl" id="hl-${k}"></span></button>`).join('');
  $('heroes').querySelectorAll('.hcard').forEach(b => b.addEventListener('click', () => selectHero(b.dataset.k)));
  $('altarl').innerHTML = ALTAR.map(a => { const l = altar[a.id] || 0, mx = l >= a.max, c = mx ? 0 : a.cost(l); return `<li><div><strong>${a.n}</strong><em>${a.d}</em><span class="pips">${'<i class="on"></i>'.repeat(l)}${'<i></i>'.repeat(a.max - l)}</span></div><button class="buy" data-id="${a.id}" ${mx || souls < c ? 'disabled' : ''}>${mx ? 'Completo' : c + ' almas'}</button></li>`; }).join('');
  $('altarl').querySelectorAll('.buy').forEach(b => b.addEventListener('click', () => buy(b.dataset.id)));
  renderKit(); renderModes();
}
function buy(id) { const a = ALTAR.find(x => x.id === id), l = altar[id] || 0; if (l >= a.max) return; const c = a.cost(l); if (souls < c) { ui('error'); return; } souls -= c; altar[id] = l + 1; saveMeta(); ui('coins', .7); renderMeta(); }
let heroLoading = false;
async function selectHero(k) {
  if (heroLoading || !HEROES[k] || state !== 'menu') return; if (k === heroKey && H) return;
  heroLoading = true; $('play').disabled = true;
  try { await loadHero(k, f => { const el = $('hl-' + k); if (el) el.textContent = 'Carregando ' + Math.round(f * 100) + '%'; }); setupHero(k); netHeroChanged(); burst(add, player.pos.clone().setY(1.2), 40, C.arcane, 6, .4, .7, { up: 2, tile: 1 }); shock(player.pos.clone(), C.arcane, 3, .4, 'ring'); }
  catch (e) { const el = $('hl-' + k); if (el) el.textContent = 'Falhou, tente de novo'; }
  heroLoading = false; $('play').disabled = false; renderMeta();
}
document.querySelectorAll('.tab').forEach(t => t.addEventListener('click', () => { ui('page', .6); document.querySelectorAll('.tab').forEach(x => x.classList.toggle('on', x === t)); document.querySelectorAll('.tabp').forEach(p => p.classList.toggle('hide', p.id !== t.dataset.t)); }));
$('reroll').addEventListener('click', () => { if (state !== 'pick' || rerolled) return; rerolled = true; openPick(); });
function lock() { try { const r = renderer.domElement.requestPointerLock(); if (r && r.catch) r.catch(() => { }); } catch (e) { } }
function start(mode = null) { initAudio(); startMusic(); document.body.classList.remove('menu'); hide('menu'); hide('overov'); NET.paused = false; setRunMode(mode); daily = mode === 'daily' ? makeDaily() : null; curKit = kitOf(heroKey); reset(); applyDaily(); applyKitHud(); if (runMode === 'front') frStart(); else frStop(); state = 'play'; tutStart(); lock(); }
function pause() { if (state !== 'play') return; if (NET.on) { if (NET.paused) return; NET.paused = true; firing = false; aiming = false; blocking = false; keys.clear(); try { document.exitPointerLock(); } catch (e) { } show('pauseov'); return; } state = 'pause'; firing = false; aiming = false; show('pauseov'); }
function resume() { hide('pauseov'); if (NET.on) { NET.paused = false; lockGrace = performance.now(); lock(); return; } state = 'play'; lock(); }
$('play').addEventListener('click', () => { ui('confirm'); if (NET.on) { if (NET.host) netStartGame(); return; } start(gameMode); }); $('again').addEventListener('click', () => { ui('confirm'); if (NET.on) { if (NET.host) netStartGame(); return; } start(daily ? 'daily' : runMode); }); $('resume').addEventListener('click', () => { ui('click'); resume(); });
$('tomenu').addEventListener('click', () => { ui('back'); toMenu(); }); $('quit').addEventListener('click', () => { ui('back'); toMenu(); });
document.addEventListener('pointerdown', () => initAudio(), { once: true });
function toMenu() {
  if (NET.on) { netLeave(); return; } frStop(); $('again').disabled = false; $('again').textContent = 'De novo';
  tut.on = false; hide('tut'); daily = null; renderDaily();
  hide('overov'); hide('pauseov'); hide('pickov'); try { document.exitPointerLock(); } catch (e) { }
  reset(); state = 'menu'; document.body.classList.add('menu'); show('menu'); setupHero(heroKey); renderMeta();
}
/* ---------- opções ---------- */
function applyVolumes() { if (sfxBus) sfxBus.gain.value = opts.sfx; if (musicBus) musicBus.gain.value = opts.music; }
function applyQuality() {
  const q = opts.quality, maxD = Math.min(window.devicePixelRatio || 1, 1.25); DPR = q === 'alta' ? maxD : q === 'media' ? 1 : q === 'baixa' ? .75 : Math.min(autoQ.dpr || maxD, maxD); renderer.setPixelRatio(DPR);
  sun.castShadow = q !== 'baixa'; /* na Automática as sombras nunca desligam no meio da partida (isso recompilaria todos os shaders): ficam mais leves */ renderer.shadowMap.type = q === 'alta' ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
  { const smp = q === 'alta' ? 4 : q === 'baixa' ? 0 : 2; if (composer.renderTarget1.samples !== smp) { composer.renderTarget1.samples = composer.renderTarget2.samples = smp; composer.renderTarget1.dispose(); composer.renderTarget2.dispose(); } }
  lightsPool.forEach(l => l.visible = q !== 'baixa'); const ms = q === 'alta' ? 2048 : q === 'auto' && autoQ.noShadow ? 512 : 1024; if (sun.shadow.mapSize.x !== ms) { sun.shadow.mapSize.set(ms, ms); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
  bloom.enabled = q !== 'baixa'; gtao.enabled = q === 'alta'; setDensity(q === 'alta' ? 1 : q === 'media' ? .7 : q === 'auto' ? .8 : .45); resize();
}
function applyOpts() { applyVolumes(); applyQuality(); $('fps').classList.toggle('hide', !opts.fps); }
function renderOpts() {
  const pct = v => Math.round(v * 100) + '%';
  const html = `<div class="orow"><label>Sensibilidade do mouse <b>${opts.sens.toFixed(2)}×</b></label><input type="range" data-o="sens" min="0.3" max="2.5" step="0.05" value="${opts.sens}"></div>
<div class="orow"><label>Música <b>${pct(opts.music)}</b></label><input type="range" data-o="music" min="0" max="1" step="0.05" value="${opts.music}"></div>
<div class="orow"><label>Efeitos sonoros <b>${pct(opts.sfx)}</b></label><input type="range" data-o="sfx" min="0" max="1" step="0.05" value="${opts.sfx}"></div>
<div class="orow"><label>Qualidade gráfica</label><div class="seg">${[['auto', 'Automática'], ['alta', 'Alta'], ['media', 'Média'], ['baixa', 'Baixa']].map(([k, n]) => `<button data-q="${k}" class="${opts.quality === k ? 'on' : ''}">${n}</button>`).join('')}</div></div>
<div class="orow"><button id="retut" class="btn2" style="font-size:16px;padding:6px 14px;min-height:40px" onclick="try{localStorage.removeItem('poeira-tutorial')}catch(e){};this.textContent='O tutorial aparece na próxima partida'">Refazer tutorial</button></div>
<div class="orow chk"><label><input type="checkbox" data-o="invert" ${opts.invert ? 'checked' : ''}> Inverter eixo vertical</label><label><input type="checkbox" data-o="fps" ${opts.fps ? 'checked' : ''}> Mostrar FPS</label><label><input type="checkbox" data-o="cb" ${opts.cb ? 'checked' : ''}> Modo daltônico (símbolos nas poças e nos efeitos)</label></div>`;
  document.querySelectorAll('.opts').forEach(el => el.innerHTML = html);
}
document.addEventListener('input', e => { const k = e.target.dataset && e.target.dataset.o; if (!k || e.target.type !== 'range') return; opts[k] = +e.target.value; saveOpts(); applyVolumes(); const b = e.target.parentElement.querySelector('b'); if (b) b.textContent = k === 'sens' ? opts.sens.toFixed(2) + '×' : Math.round(opts[k] * 100) + '%'; });
document.addEventListener('change', e => { const k = e.target.dataset && e.target.dataset.o; if (!k) return; if (e.target.type === 'checkbox') { opts[k] = e.target.checked; saveOpts(); applyOpts(); renderOpts(); ui('click'); } else if (e.target.type === 'range') renderOpts(); });
document.addEventListener('click', e => { const q = e.target.closest && e.target.closest('[data-q]'); if (!q) return; opts.quality = q.dataset.q; saveOpts(); applyOpts(); renderOpts(); ui('select'); });
/* ---------- resultado ---------- */
const DCAT = { basic: ['Ataque básico', '#d6b4ff'], fire: ['Brasa', '#ff9a3d'], volt: ['Trovão', '#6fe3ff'], tar: ['Piche', '#c48cff'], ice: ['Geada', '#a8e6ff'], wind: ['Vendaval', '#9dffc8'], acid: ['Ácido', '#b6ff5c'], shadow: ['Sombra', '#a77bff'], combo: ['Sinergias', '#ff7cf5'] };
const TNAME = { minion: 'Lacaios', warrior: 'Guerreiros', rogue: 'Besteiros', mage: 'Magos', boss: 'Xerife', witch: 'Bruxa' };
function showResults() {
  const st = stats || newStats(), D = HEROES[heroKey], rec = records[heroKey] || { wave: 0, score: 0 }, isRec = wave > rec.wave || (wave === rec.wave && score > rec.score);
  $('ovt').textContent = window.lastWin ? 'Vitória!' : 'Caiu na poeira';
  const pos = addToBoard({ hero: heroKey, wave, score, combos, date: todayKey(), daily: !!daily, mode: runMode, win: !!window.lastWin, night: runNight }); renderBoard();
  if (pos >= 0) setTimeout(() => num(player.pos.clone().setY(3), `${pos + 1}º no placar!`, '#ffd27a', true), 200);
  if (isRec && !daily) { records[heroKey] = { wave, score }; try { localStorage.setItem('poeira-recordes', JSON.stringify(records)); } catch (e) { } }
  const kills = Object.values(st.kills).reduce((a, b) => a + b, 0), mm = Math.floor(st.t / 60), ss = Math.floor(st.t % 60);
  const dm = Object.entries(st.dmg).sort((a, b) => b[1] - a[1]), tot = dm.reduce((a, b) => a + b[1], 0) || 1, top = dm.length ? dm[0][1] : 1;
  const topC = Object.entries(st.combos).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  $('ovs').innerHTML = `${esc(D.n)} · ${world.worlds[curWorld].name}${isRec ? ' <span class="rec">Novo recorde!</span>' : ` · recorde: onda ${rec.wave}`}`;
  { const xg = gainXP(heroKey, score / 40 + wave * 8 + (window.lastWin ? 150 : 0)), U = { 2: 'segundo poder exclusivo', 3: 'supergolpe próprio', 4: 'cor Brasa', 6: 'cor Geada', 8: 'cor Sombra', 10: 'cor Ouro' };
    const got = []; for (let l = xg.l0 + 1; l <= xg.l1; l++) if (U[l]) got.push(U[l]);
    $('ovs').innerHTML += ` · +${xg.x} XP${xg.l1 > xg.l0 ? ` · <span class="rec">${esc(D.n)} nível ${xg.l1}${got.length ? ': ' + got.join(', ') : ''}!</span>` : ''}`; }
  $('rstats').innerHTML = [['Onda', wave], ['Tempo', `${mm}:${String(ss).padStart(2, '0')}`], ['Pontos', score], ['Abates', kills], ['Elites', st.elites], ['Chefes', st.bosses], ['Sinergias', combos], ['Maior golpe', Math.round(st.maxHit)], ['Almas', '+' + runSouls]].map(([k, v]) => `<div><span>${k}</span><b>${esc(v)}</b></div>`).join('');
  $('rdmg').innerHTML = dm.length ? dm.map(([k, v]) => { const c = DCAT[k] || [k, '#fff']; return `<div class="bar"><span>${c[0]}</span><i style="--w:${(v / top * 100).toFixed(1)}%;--c:${c[1]}"></i><b>${Math.round(v / tot * 100)}%</b></div>`; }).join('') : '<p class="note">Nenhum dano causado.</p>';
  $('rcombo').innerHTML = topC.length ? topC.map(([k, v]) => `<span class="don" style="--c:${COMBOS[k].c}">${COMBOS[k].n} ×${v}</span>`).join('') : '<span class="note">Nenhuma sinergia nesta partida. Tente misturar dois poderes no mesmo alvo.</span>';
  if (relics.length) $('rcombo').innerHTML += relicChips();
  $('rkills').textContent = Object.entries(st.kills).map(([k, v]) => `${TNAME[k] || k} ${v}`).join(' · ');
}
