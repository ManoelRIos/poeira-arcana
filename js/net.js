/* Poeira Arcana — Cooperativo online (até 4 jogadores).
   Conexão direta entre navegadores (WebRTC) usando PeerJS; o servidor público do PeerJS só apresenta os
   jogadores (sinalização). Para usar um servidor próprio: ?peer=host:porta na URL.

   Quem cria a sala é o anfitrião: ele simula inimigos, ondas, zonas e o dano de verdade.
   Cada jogador move o próprio herói. Toda ação (ataque, poder, habilidade, supergolpe) é enviada aos outros
   e repetida lá a partir do avatar de quem lançou: no anfitrião ela causa dano, nos convidados é só visual.
   O anfitrião manda 15 vezes por segundo a posição, a vida e o estado dos inimigos.
   Script clássico: compartilha o escopo global com os demais arquivos de js/ (ordem definida em js/boot.js). */

const PEER_SRC = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js';
const ROOM_PREFIX = 'poeira-arcana-v1-';
const MAX_PLAYERS = 4;
const enemyById = id => enemies.find(e => e.id === id) || null;
const r2 = v => Math.round(v * 100) / 100;
const escH = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let eidSeq = 0, netSendT = 0, netSnapT = 0;
Object.assign(NET, { peer: null, conns: new Map(), hostConn: null, id: 0, roster: [], name: '', code: '', waiting: new Set(), status: '' });
try { NET.name = localStorage.getItem('poeira-nome') || ''; } catch (e) { }

/* ---------- transporte ---------- */
function loadPeerJS() {
  if (window.Peer) return Promise.resolve();
  return new Promise((ok, no) => { const s = document.createElement('script'); s.src = PEER_SRC; s.onload = ok; s.onerror = () => no(new Error('peerjs')); document.head.appendChild(s); });
}
function peerOpts() {
  const m = /[?&]peer=([^&]+)/.exec(location.search); if (!m) return { debug: 0 };
  const [host, port] = decodeURIComponent(m[1]).split(':'); return { host, port: +port || 9000, path: '/', secure: false, debug: 0, config: { iceServers: [] } };
}
function newCode() { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; let s = ''; for (let i = 0; i < 5; i++) s += A[Math.floor(Math.random() * A.length)]; return s; }
function netSend(msg, conn) { try { conn.open && conn.send(msg); } catch (e) { } }
function bcast(msg, exceptPid = -1) { if (NET.host) { for (const [pid, c] of NET.conns) if (pid !== exceptPid) netSend(msg, c); } else if (NET.hostConn) netSend(msg, NET.hostConn); }
function toPid(pid, msg) { const c = NET.conns.get(pid); if (c) netSend(msg, c); }

async function hostRoom() {
  setNetStatus('Criando a sala…'); await loadPeerJS();
  const tryOpen = n => new Promise((ok, no) => {
    const code = newCode(), peer = new Peer(ROOM_PREFIX + code, peerOpts());
    peer.on('open', () => ok({ peer, code })); peer.on('error', err => { peer.destroy(); if (err.type === 'unavailable-id' && n > 0) tryOpen(n - 1).then(ok, no); else no(err); });
  });
  const { peer, code } = await tryOpen(3);
  Object.assign(NET, { peer, code, on: true, host: true, guest: false, id: 0, roster: [{ pid: 0, name: myName(), hero: heroKey, tint: tints[heroKey] || 'padrao', lv: heroLvl(heroKey) }] });
  peer.on('connection', conn => {
    conn.on('open', () => {
      conn.once('data', first => {
        const back = first && first.t === 'hi' && first.tok ? NET.roster.find(p => p.tok === first.tok) : null; if (back) { const old = NET.conns.get(back.pid); if (old && old !== conn) try { old.close(); } catch (e) { } }
        if (!back && NET.roster.filter(p => !p.away).length >= MAX_PLAYERS) { netSend({ t: 'no', why: 'A sala está cheia.' }, conn); setTimeout(() => conn.close(), 300); return; }
        let pid = back ? back.pid : 1; if (!back) while (NET.roster.some(p => p.pid === pid)) pid++;
        NET.conns.set(pid, conn); conn.pid = pid;
        conn.on('data', m => onHostMsg(pid, m)); conn.on('close', () => { if (NET.conns.get(pid) === conn) hostLost(pid); }); conn.on('error', () => { if (NET.conns.get(pid) === conn) hostLost(pid); });
        if (back) { back.away = 0; const rp = remoteBy(pid); if (rp) { rp.away = false; if (rp.H) rp.H.root.visible = true; } toPid(pid, { t: 'welcome', id: pid, r: NET.roster, code: NET.code, mode: NET.mode || gameMode, night: !!NET.night }); bcast({ t: 'roster', r: NET.roster }); if (state !== 'menu') midSync(pid, true); renderLobby(); }
        else onHostMsg(pid, first);
      });
    });
  });
  peer.on('disconnected', () => { try { peer.reconnect(); } catch (e) { } });
  peer.on('error', err => setNetStatus('Erro de conexão: ' + (err.type || err.message)));
  renderLobby(); setNetStatus('');
}
async function joinRoom(code) {
  code = String(code || '').toUpperCase().replace(/[^A-Z]/g, ''); if (code.length !== 5) { setNetStatus('O código tem 5 letras.'); return; }
  setNetStatus('Entrando na sala ' + code + '…'); await loadPeerJS();
  const peer = new Peer(undefined, peerOpts());
  peer.on('error', err => { setNetStatus(err.type === 'peer-unavailable' ? 'Não achei a sala ' + code + '. Confira o código.' : 'Erro de conexão: ' + (err.type || err.message)); });
  peer.on('open', () => {
    const conn = peer.connect(ROOM_PREFIX + code, { reliable: true });
    Object.assign(NET, { peer, code, hostConn: conn });
    const tmo = setTimeout(() => { if (!NET.on) setNetStatus('O anfitrião não respondeu. A rede de um dos dois pode estar bloqueando a conexão direta.'); }, 12000);
    conn.on('open', () => { clearTimeout(tmo); netSend({ t: 'hi', name: myName(), hero: heroKey, tint: tints[heroKey] || 'padrao', lv: heroLvl(heroKey), tok: netToken() }, conn); });
    conn.on('data', m => onGuestMsg(m));
    conn.on('close', () => { if (NET.on && NET.hostConn === conn) guestLost(); });
  });
}
function netLeave() {
  if (NET.host) bcast({ t: 'bye' });
  try { NET.hostConn && NET.hostConn.close(); } catch (e) { } for (const c of NET.conns.values()) try { c.close(); } catch (e) { }
  try { NET.peer && NET.peer.destroy(); } catch (e) { }
  clearRemotes(); for (const p of netPings) scene.remove(p.g); netPings.length = 0; rejoinSave = null; Object.assign(NET, { bye: false, on: false, host: false, guest: false, peer: null, hostConn: null, roster: [], code: '', paused: false }); NET.conns.clear(); NET.waiting.clear();
  document.body.classList.remove('online'); renderLobby();
  if (state !== 'menu' && state !== 'load') toMenu();
}
function dropPlayer(pid) {
  if (!NET.conns.has(pid)) return; NET.conns.delete(pid); const p = NET.roster.find(x => x.pid === pid);
  NET.roster = NET.roster.filter(x => x.pid !== pid); bcast({ t: 'roster', r: NET.roster }); removeRemote(pid); renderLobby();
  if (p && state !== 'menu') num(player.pos.clone().setY(3), `${p.name} saiu`, '#c9c2d6', true);
  NET.waiting.delete(pid); if (state === 'pick') checkPickDone();
}
function netHeroChanged() { if (!NET.on) return; const tn = tints[heroKey] || 'padrao'; if (NET.host) { const p = NET.roster.find(x => x.pid === 0); if (p) { p.hero = heroKey; p.tint = tn; p.lv = heroLvl(heroKey); } bcast({ t: 'roster', r: NET.roster }); } else bcast({ t: 'hero', hero: heroKey, tint: tn, lv: heroLvl(heroKey) }); const me = NET.roster.find(x => x.pid === NET.id); if (me) { me.hero = heroKey; me.tint = tn; } renderLobby(); }
function netToken() { try { let t = sessionStorage.getItem('poeira-tok'); if (!t) { t = Math.random().toString(36).slice(2, 12); sessionStorage.setItem('poeira-tok', t); } return t; } catch (e) { return 'x' + Math.random(); } }
const myName = () => (NET.name || '').trim().slice(0, 14) || 'Jogador';

/* ---------- mensagens ---------- */
function onHostMsg(pid, m) {
  if (!m || typeof m !== 'object') return; const rp = remoteBy(pid);
  if (m.t === 'hi') {
    if (NET.roster.some(p => p.pid === pid)) return;
    NET.roster.push({ pid, name: String(m.name || 'Jogador').slice(0, 14), hero: HEROES[m.hero] ? m.hero : 'mage', tint: TINTS.some(t => t.id === m.tint) ? m.tint : 'padrao', lv: Math.max(1, Math.min(10, Math.round(+m.lv) || 1)), tok: String(m.tok || '').slice(0, 16) });
    toPid(pid, { t: 'welcome', id: pid, r: NET.roster, code: NET.code, mode: state === 'menu' ? gameMode : NET.mode, night: state === 'menu' ? nightmare && nightOk : NET.night }); bcast({ t: 'roster', r: NET.roster }, pid); renderLobby(); sfx('pick');
    if (state !== 'menu') { syncRoster(); midSync(pid, false); num(player.pos.clone().setY(3), `${NET.roster[NET.roster.length - 1].name} entrou`, '#8dff9a', true); }
  } else if (m.t === 'hero') { const p = NET.roster.find(x => x.pid === pid); if (p && HEROES[m.hero]) { p.hero = m.hero; p.tint = TINTS.some(t => t.id === m.tint) ? m.tint : 'padrao'; if (m.lv) p.lv = Math.max(1, Math.min(10, Math.round(+m.lv) || 1)); bcast({ t: 'roster', r: NET.roster }); renderLobby(); } }
  else if (m.t === 'rdy') { const p = NET.roster.find(x => x.pid === pid); if (p && state === 'menu') { p.rdy = !!m.v; bcast({ t: 'roster', r: NET.roster }); renderLobby(); sfx('pick'); } }
  else if (m.t === 'nm') { const p = NET.roster.find(x => x.pid === pid); if (p) { p.name = String(m.name || 'Jogador').slice(0, 14); bcast({ t: 'roster', r: NET.roster }); renderLobby(); } }
  else if (m.t === 'st') { if (rp) { rp.last = m.s; setRemoteState(rp, m.s); } }
  else if (m.t === 'act') { if (rp) { replayAct(rp, m); bcast({ ...m, pid }, pid); if (m.k === 'ult') noteUlt(pid, m); } }
  else if (m.t === 'ping') { const p = NET.roster.find(x => x.pid === pid); if (p) { addPing(+m.x || 0, +m.z || 0, (HEROES[p.hero] || HEROES.mage).col, p.name); bcast({ t: 'ping', pid, x: m.x, z: m.z }, pid); } }
  else if (m.t === 'emote') { showEmote(pid, m.k); bcast({ t: 'emote', pid, k: m.k }, pid); }
  else if (m.t === 'S') { if (rp) { rp.S = { ...freshS(), ...m.S }; bcast({ t: 'S', pid, S: m.S }, pid); } }
  else if (m.t === 'picked') { NET.waiting.delete(pid); if (rp && m.S) { rp.S = { ...freshS(), ...m.S }; bcast({ t: 'S', pid, S: m.S }, pid); } checkPickDone(); }
}
function onGuestMsg(m) {
  if (!m || typeof m !== 'object') return;
  switch (m.t) {
    case 'no': setNetStatus(m.why || 'Não deu para entrar.'); try { NET.peer.destroy(); } catch (e) { } NET.peer = null; break;
    case 'welcome': Object.assign(NET, { on: true, guest: true, host: false, id: m.id, roster: m.r, mode: MODES[m.mode] ? m.mode : 'arena', night: !!m.night }); renderLobby(); renderModes(); setNetStatus(''); sfx('pick'); break;
    case 'mode': NET.mode = MODES[m.mode] ? m.mode : 'arena'; NET.night = !!m.night; renderLobby(); renderModes(); break;
    case 'roster': NET.roster = m.r; syncRoster(); renderLobby(); break;
    case 'ping': { const p = NET.roster.find(x => x.pid === m.pid); if (p) addPing(+m.x || 0, +m.z || 0, (HEROES[p.hero] || HEROES.mage).col, p.name); break; }
    case 'emote': showEmote(m.pid, m.k); break;
    case 'combo2': comboUlt(new V3(+m.x || 0, 0, +m.z || 0), false); break;
    case 'bye': NET.bye = true; netLeave(); pop('wavebn', 'O anfitrião fechou a sala', '#ff6b6b'); break;
    case 'start': netStartLocal(m); break;
    case 'snap': applySnap(m); break;
    case 'act': { const rp = remoteBy(m.pid); if (rp) replayAct(rp, m); break; }
    case 'S': { const rp = remoteBy(m.pid); if (rp) rp.S = { ...freshS(), ...m.S }; break; }
    case 'spawn': spawnEnemy(m.ty, m.el, m); break;
    case 'kill': { const e = enemyById(m.i); if (e && !e.dead) { e.hp = 0; NET.killOK = true; killE(e); NET.killOK = false; } break; }
    case 'hurt': NET.hurtOK = true; hurtPlayer(m.d, new V3(m.f[0], 0, m.f[1])); NET.hurtOK = false; break;
    case 'wave': onWaveStart(m.n); break;
    case 'world': $('fade').classList.add('on'); setTimeout(() => { setWorld(m.i); pop('wavebn', world.worlds[m.i].name, ['#ffd27a', '#8dffb0', '#ffb04a'][m.i]); $('fade').classList.remove('on'); }, 600); break;
    case 'props': for (const pr of props) { scene.remove(pr.g); const i = colliders.indexOf(pr.col); if (i >= 0) colliders.splice(i, 1); } props.length = 0; propQ.length = 0; for (const [ty, x, z] of m.l) makeProp(ty, x, z); break;
    case 'prop': { const pr = props.find(p => !p.dead && Math.abs(p.x - m.x) < .05 && Math.abs(p.z - m.z) < .05); if (pr) triggerProp(pr, m.d || 0); break; }
    case 'tele': { const p = new V3(m.p[0], 0, m.p[1]), r = m.r; tele(p, r, m.d, () => { shock(p.clone().setY(.3), [3, .8, .4], r * 1.2, .4, 'ring'); puff(p.clone().setY(.4), 14, [.9, .7, .55], r, 1.6, 1, { jit: r * .5 }); decal(p, r * .5); sfx('thud'); }); break; }
    case 'ep': ghostEproj(m); break;
    case 'bd': boulder(new V3(...m.f), new V3(...m.to), m.tf, m.k === 'dyn' ? 'dyn' : 'rock'); break;
    case 'wx': setWeather(m.k, false); break;
    case 'relic': dropRelic(new V3(+m.x || 0, 0, +m.z || 0)); break;
    case 'rm': { const e = enemyById(m.i); if (e && !e.dead) { scene.remove(e.root); unfreeze(e); enemies.splice(enemies.indexOf(e), 1); } break; }
    case 'wanted': { const e = enemyById(m.i); if (e) { e.wanted = true; frWantedLabel(e); } break; }
    case 'frmsg': pop('wavebn', String(m.x || ''), m.c || '#ffd27a'); break;
    case 'erfx': if (window.erFx) erFx(m); break;
    case 'poison': player.poisonT = Math.max(player.poisonT || 0, +m.s || 0); break;
    case 'clear': slowmo = 1; wflash = .25; pop('wavebn', 'Onda limpa!', '#8dff9a'); break;
    case 'pick': if (state === 'play') { NET.paused = false; hide('pauseov'); openPick(); } break;
    case 'resume': if (state === 'pick') { hide('pickov'); state = 'play'; lock(); } break;
    case 'over': netGameOver(m); break;
  }
}

/* ---------- sala e início ---------- */
function netStartGame() {
  if (!NET.host) return; NET.roster.forEach(p => { if (p.pid === 0) p.hero = heroKey; delete p.rdy; });
  NET.mode = gameMode; NET.night = nightmare && nightOk; const m = { t: 'start', r: NET.roster, mode: NET.mode, night: NET.night }; bcast(m); netStartLocal(m);
}
function netStartLocal(m) {
  NET.roster = m.r; NET.mode = MODES[m.mode] ? m.mode : 'arena'; NET.night = !!m.night; hide('netov'); document.body.classList.add('online'); eidSeq = 0;
  start('online'); const i = NET.roster.findIndex(p => p.pid === NET.id), a = i / Math.max(1, NET.roster.length) * 6.283;
  if (NET.roster.length > 1) { player.pos.set(Math.cos(a) * 2.5, 0, Math.sin(a) * (FR.on ? 2.5 : 2.5) + (FR.on ? 4 : 0)); }
  if (m.mid) applyMid(m); if (m.re) restoreRejoin(); else rejoinSave = null; H.root.position.copy(player.pos);
  for (const r of remotes) { r.ctx = {}; r.dead = false; } syncRoster(); bcast({ t: 'S', pid: NET.id, S });
}
function checkPickDone() {
  if (!NET.host || state !== 'pick' || picked < wave) return;
  if (NET.waiting.size) { $('pkwait').classList.remove('hide'); $('pkwait').querySelector('span').textContent = [...NET.waiting].map(pid => (NET.roster.find(p => p.pid === pid) || {}).name || '?').join(', '); return; }
  $('pkwait').classList.add('hide'); hide('pickov'); state = 'play'; lockGrace = performance.now(); lock(); bcast({ t: 'resume' });
}
function onWaveStart(n) {
  if (NET.guest) { wave = n; if (n % 5) pop('wavebn', runMode === 'exped' && n >= EXP_WAVES ? 'Onda final: o Arauto da Poeira' : 'Onda ' + n, '#ffd27a'); sfx('wave'); if (n > 1) player.hp = Math.min(player.maxHp, player.hp + 20); }
  if (player.dead) { player.dead = false; player.hp = Math.round(player.maxHp * .5); player.inv = 2; H.full = 0; hplay('L', 'Idle', { force: true }); hplay('U', 'Idle', { force: true }); pop('combo', 'De volta à luta!', '#8dff9a'); burst(add, player.pos.clone().setY(1.2), 40, C.heal, 6, .4, .7, { up: 2, tile: 1 }); }
}
function netGameOver(m) {
  if (state === 'over') return; state = 'over'; firing = false; NET.paused = false; hide('pauseov'); hide('pickov');
  if (m) { stats = m.stats; score = m.s; wave = m.w; combos = m.c; window.lastWin = !!m.win; }
  setTimeout(() => { try { document.exitPointerLock(); } catch (e) { } showResults(); renderMeta(); $('again').disabled = !NET.host; $('again').textContent = NET.host ? 'De novo' : 'Esperando o anfitrião'; show('overov'); }, 1200);
}
function netCheckOver() {
  if (!NET.host || state !== 'play' || !player.dead || remotes.some(r => !r.dead)) return;
  const m = { t: 'over', stats, s: score, w: wave, c: combos }; bcast(m); netGameOver(null);
}

/* ---------- avatares dos outros jogadores ---------- */
function remoteBy(pid) { return remotes.find(r => r.pid === pid) || null; }
function syncRoster() {
  for (const r of [...remotes]) { const p = NET.roster.find(x => x.pid === r.pid); if (!p || p.hero !== r.hero || (p.tint || 'padrao') !== (r.tint || 'padrao')) removeRemote(r.pid); }
  if (state === 'menu' || state === 'load') return;
  for (const p of NET.roster) if (p.pid !== NET.id && !remoteBy(p.pid)) addRemote(p);
}
function addRemote(p) {
  const rp = { pid: p.pid, name: p.name, hero: p.hero, tint: p.tint || 'padrao', D: HEROES[p.hero], pos: new V3(), tpos: new V3(), ry: 0, try: 0, yaw: 0, pitch: 0, hp: 100, maxHp: 100, dead: false, inv: 0, S: freshS(), ctx: {}, H: null, ready: false, anim: { U: '', L: '' } };
  remotes.push(rp); loadHero(p.hero).then(() => { if (remotes.includes(rp)) buildAvatar(rp); }).catch(() => { });
  return rp;
}
function buildAvatar(rp) {
  const D = HEROES[rp.hero], A = assets.heroes[rp.hero], root = SkeletonUtils.clone(A.root);
  root.scale.setScalar(HSC); root.rotation.set(0, rp.ry, 0); root.position.copy(rp.pos); root.visible = true;
  D.hide.forEach(n => { const o = root.getObjectByName(n); if (o) o.visible = false; }); scene.add(root);
  root.traverse(o => { if (o.isMesh && !o.userData.ol && !o.userData.keep && o.material) { o.material = charMat(o.material); o.userData.ownMat = true; } }); applyTint(root, rp.tint);
  const mixer = new THREE.AnimationMixer(root), acts = { U: {}, L: {} };
  for (const c of A.clips) { const s2 = splitClip(c); acts.U[c.name] = mixer.clipAction(s2.up); acts.L[c.name] = mixer.clipAction(s2.lo); }
  const orb = glowSprite(C.arcane, .7); scene.add(orb);
  const lab = labelSprite(rp.name, D.col); lab.position.y = 2.9 / HSC; lab.scale.multiplyScalar(1 / HSC); root.add(lab);
  const ring = new THREE.Mesh(new THREE.RingGeometry(.62, .78, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(D.col).multiplyScalar(2), transparent: true, opacity: .7, depthWrite: false }));
  ring.position.y = .06 / HSC; ring.scale.setScalar(1 / HSC); root.add(ring);
  rp.H = { key: rp.hero, D, root, mixer, acts, cur: { U: null, L: null }, spine: root.getObjectByName('spine'), chest: root.getObjectByName('chest'), hand: root.getObjectByName('handslotr'), handL: root.getObjectByName('handslotl'), shot: 0, full: 0, orb, orbCol: C.arcane, lab };
  rp.ready = true; rplay(rp, 'L', 'Idle'); rplay(rp, 'U', 'Idle');
}
function removeRemote(pid) {
  const i = remotes.findIndex(r => r.pid === pid); if (i < 0) return; const rp = remotes[i]; remotes.splice(i, 1);
  if (rp.H) { scene.remove(rp.H.root); scene.remove(rp.H.orb); rp.H.mixer.stopAllAction(); }
}
function clearRemotes() { for (const r of [...remotes]) removeRemote(r.pid); }
function rplay(rp, layer, name, o = {}) {
  const a = rp.H.acts[layer][name]; if (!a) return; const c = rp.H.cur[layer]; if (c === a && !o.force) return;
  a.reset(); a.setLoop(o.once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = !!o.once; a.timeScale = o.speed || 1; a.setEffectiveWeight(1); a.play();
  if (c && c !== a) a.crossFadeFrom(c, o.fade ?? .14, false); rp.H.cur[layer] = a;
}
const clipOf = a => a ? [a.getClip().name.replace(/_[UL]$/, ''), a.loop === THREE.LoopOnce ? 1 : 0, r2(a.timeScale)] : ['Idle', 0, 1];
function myState() {
  const L = clipOf(H.cur.L), U = clipOf(H.cur.U);
  return [r2(player.pos.x), r2(player.pos.y), r2(player.pos.z), r2(H.root.rotation.y), r2(yaw), r2(pitch), L, U, Math.ceil(player.hp), player.maxHp, player.dead ? 1 : 0, (player.inv > 0 || player.dodgeT > 0) ? 1 : 0, heroKey];
}
function setRemoteState(rp, s) {
  if (!Array.isArray(s)) return; const [x, y, z, ry, yw, pt, L, U, hp, mhp, dead, inv] = s;
  rp.tpos.set(+x || 0, +y || 0, +z || 0); rp.try = +ry || 0; rp.yaw = +yw || 0; rp.pitch = +pt || 0; rp.hp = +hp || 0; rp.maxHp = +mhp || 100; rp.inv = inv ? 1 : 0;
  if (!rp.seen) { rp.seen = true; rp.pos.copy(rp.tpos); rp.ry = rp.try; }
  if (dead && !rp.dead && NET.host && state === 'play') setTimeout(netCheckOver, 50);
  rp.dead = !!dead;
  if (rp.ready && Array.isArray(L) && Array.isArray(U)) for (const [ly, A] of [['L', L], ['U', U]]) {
    const cur = rp.H.cur[ly], nm = cur ? cur.getClip().name.replace(/_[UL]$/, '') : '';
    if (String(A[0]) !== nm) rplay(rp, ly, String(A[0]), { once: !!A[1], speed: +A[2] || 1, force: true });
  }
}
function updRemotes(dt) {
  for (const rp of remotes) {
    const k = 1 - Math.exp(-dt * 14); rp.pos.lerp(rp.tpos, k); let d = rp.try - rp.ry; d = Math.atan2(Math.sin(d), Math.cos(d)); rp.ry += d * k;
    if (rp.ctx.furyT > 0) rp.ctx.furyT -= dt; if (rp.ctx.stealthT > 0) rp.ctx.stealthT -= dt;
    if (rp.ctx.pendingHit || rp.ctx.spinT > 0 || rp.ctx.chargeT > 0 || rp.ctx.leap) asRemote(rp, null, () => remoteTick(dt));
    if (!rp.H) continue; const R = rp.H;
    R.root.position.copy(rp.pos); R.root.rotation.y = rp.ry;
    if (R.spineBase) R.spine.quaternion.copy(R.spineBase); R.mixer.update(dt);
    if (R.spine) { R.spineBase = R.spine.quaternion.clone(); if (!rp.dead) R.spine.rotateX(-rp.pitch * .5); }
    const hp = R.handL.getWorldPosition(new V3()); R.orb.position.copy(hp); R.orb.visible = !rp.dead;
    R.root.visible = !(rp.ctx.stealthT > 0 && Math.floor(time * 20) % 3 === 0);
    if (Math.random() < .3) add.emit(hp.x, hp.y, hp.z, rand(-.2, .2), rand(.2, .6), rand(-.2, .2), R.orbCol, .18, .4, { a: .7, tile: 1 });
    if (rp.ctx.furyT > 0 && Math.random() < .5) add.emit(rp.pos.x + rand(-.5, .5), rand(.3, 2.2), rp.pos.z + rand(-.5, .5), 0, rand(1, 2), 0, C.blood, .35, .5, { a: .8 });
  }
}
/* golpes com atraso (corpo a corpo, giro, investida) dos outros jogadores */
function remoteTick(dt) {
  if (player.leap) tickLeap(dt, false);
  if (player.pendingHit) { player.pendingHit.t -= dt; if (player.pendingHit.t <= 0) { meleeHit(player.pendingHit); player.pendingHit = null; } }
  if (player.spinT > 0) { player.spinT -= dt; player.spinTick -= dt; if (player.spinTick <= 0) { player.spinTick = .22; meleeHit({ range: 3.3, dmg: 13, kb: 7, col: HEROES.barbarian.col }, true); } }
  if (player.chargeT > 0) {
    player.chargeT -= dt;
    for (const e of enemies) { if (!alive(e) || player.chargeHit.includes(e)) continue; const dx = e.root.position.x - player.pos.x, dz = e.root.position.z - player.pos.z; if (Math.hypot(dx, dz) < 1.8 + e.T.rad * .5) { player.chargeHit.push(e); hit(e, 30, HEROES.knight.col, true); if (!e.dead) { e.stun = Math.max(e.stun, e.T.boss ? .4 : 1.6); if (!e.T.boss) e.kv.set(player.chargeDir.x * 12, 0, player.chargeDir.z * 12); } burst(add, chest(e), 14, C.gold, 6, .35, .3, { tile: 1 }); sfx('thud'); } }
    for (const pr of props) if (!pr.dead && Math.hypot(pr.x - player.pos.x, pr.z - player.pos.z) < 1.8) triggerProp(pr);
  }
}

/* ---------- ações: executar aqui, enviar aos outros, repetir a dos outros ---------- */
const ACTS = { atk: () => attack(), alt: () => altAction(), cast: a => cast(a), skill: () => skill(), ult: a => ultimate(a), dodge: () => dodge(), ex: a => exPower(+a), ws: a => castWS(a) };
const ACT_CD = { atk: 'gun', alt: 'alt', skill: 'skill', dodge: 'dodge' };
function doAct(k, a) {
  if (NET.paused) return; if (k === 'ult' && !a) a = myUltKind();
  const mv = moveVec(), key = k === 'cast' || k === 'ws' ? a : k === 'ex' ? 'ex' + a : ACT_CD[k], b = key ? cd[key] : 0, u0 = ult;
  const m = { t: 'act', k, a, p: [r2(player.pos.x), r2(player.pos.y), r2(player.pos.z)], ap: [r2(aim.point.x), r2(aim.point.y), r2(aim.point.z)], ae: aim.enemy ? aim.enemy.id : 0, cd: [r2(camDir.x), r2(camDir.y), r2(camDir.z)], yaw: r2(yaw), pitch: r2(pitch), sh: player.shots, mv: [r2(mv.x), r2(mv.z)] };
  ACTS[k](a);
  const fired = k === 'ult' ? ult < u0 : key ? (b <= 0 && cd[key] > 0) : false;
  if (fired && NET.on) { bcast({ ...m, pid: NET.id }); if (k === 'ult') noteUlt(NET.id, { ...m, a }); }
}
function replayAct(rp, m) {
  if (!ACTS[m.k] || (m.k === 'cast' && !EL[m.a]) || (m.k === 'ex' && !(m.a === 0 || m.a === 1)) || (m.k === 'ws' && !(typeof WSP !== 'undefined' && WSP[m.a])) || !rp.H) return;
  asRemote(rp, m, () => ACTS[m.k](m.a));
}
function asRemote(rp, m, fn) {
  if (!rp.H) return;
  const sv = { H, heroKey, S, yaw, pitch, shake, fovK, ult, blocking, aiming, wflash, ap: aim.point.clone(), ae: aim.enemy, cdir: camDir.clone(), p: { ...player }, cd: { ...cd } };
  const c = rp.ctx;
  NET.replay = true; NET.cur = rp; H = rp.H; heroKey = rp.hero; S = rp.S; yaw = m ? +m.yaw : rp.yaw; pitch = m ? +m.pitch : rp.pitch; ult = 100; blocking = false; aiming = false;
  if (m) { aim.point.fromArray(m.ap); aim.enemy = m.ae ? enemyById(m.ae) : null; camDir.fromArray(m.cd); NET.mv = new V3(+m.mv[0] || 0, 0, +m.mv[1] || 0); }
  else { aim.enemy = null; NET.mv = null; }
  Object.assign(player, { pos: m ? new V3().fromArray(m.p) : rp.pos.clone(), dodgeDir: new V3(), dead: false, inv: 0, hp: rp.hp, maxHp: rp.maxHp, shots: m ? +m.sh || 0 : 0, swingN: c.swingN || 0, pendingHit: c.pendingHit || null, spinT: c.spinT || 0, spinTick: c.spinTick || 0, chargeT: c.chargeT || 0, chargeDir: c.chargeDir || new V3(), chargeHit: c.chargeHit || [], furyT: c.furyT || 0, stealthT: c.stealthT || 0, leap: c.leap || null, dodgeT: 0, ground: true, vy: 0 });
  for (const k in cd) cd[k] = 0;
  try { fn(); } catch (err) { console.error(err); }
  finally {
    Object.assign(c, { swingN: player.swingN, pendingHit: player.pendingHit, spinT: player.spinT, spinTick: player.spinTick, chargeT: player.chargeT, chargeDir: player.chargeDir, chargeHit: player.chargeHit, furyT: player.furyT, stealthT: player.stealthT, leap: player.leap });
    for (const k in player) if (!(k in sv.p)) delete player[k]; Object.assign(player, sv.p); Object.assign(cd, sv.cd);
    H = sv.H; heroKey = sv.heroKey; S = sv.S; yaw = sv.yaw; pitch = sv.pitch; ult = sv.ult; blocking = sv.blocking; aiming = sv.aiming;
    aim.point.copy(sv.ap); aim.enemy = sv.ae; camDir.copy(sv.cdir); shake = sv.shake + Math.max(0, shake - sv.shake) * .35; fovK = sv.fovK; wflash = Math.max(sv.wflash, Math.min(wflash, .15));
    NET.replay = false; NET.cur = null; NET.mv = null;
  }
}

/* ---------- dano em outro jogador (só o anfitrião decide) ---------- */
function netHurt(rp, d, from) {
  if (rp.dead || rp.inv) return; rp.inv = 1;
  toPid(rp.pid, { t: 'hurt', d: Math.round(d), f: [r2(from.x), r2(from.z)] });
  burst(add, rp.pos.clone().setY(1.4), 14, C.blood, 4, .25, .4, { tile: 1 });
}
function pickTarget(e) {
  const dc = decoys.length ? decoyFor(e) : null; if (dc) return dc;
  const c = [];
  if (!player.dead && !(player.stealthT > 0) && state === 'play') c.push({ k: -1, pos: player.pos, rp: null });
  if (NET.host) for (const rp of remotes) if (!rp.dead && rp.seen && !(rp.ctx.stealthT > 0)) c.push({ k: rp.pid, pos: rp.pos, rp });
  if (FR.on) frWagonCand(e, c);
  if (c.length <= 1) return c[0] || null;
  const cur = c.find(o => o.k === e.tgk); if (cur && time < (e.tgUntil || 0)) return cur;
  let best = c[0], bd = Infinity; for (const o of c) { const d = Math.hypot(o.pos.x - e.root.position.x, o.pos.z - e.root.position.z) - (o.k === e.tgk ? 3 : 0); if (d < bd) { bd = d; best = o; } }
  e.tgk = best.k; e.tgUntil = time + 1.5; return best;
}
function hurtTarget(tg, d, from) {
  if (!tg) return false;
  if (tg.decoy) return false; if (tg.wagon) { frWagonHurt(d); return true; }
  if (!tg.rp) { const had = player.inv <= 0; hurtPlayer(d, from); return had; }
  if (tg.rp.inv || tg.rp.dead) return false; netHurt(tg.rp, d, from); return true;
}
function eTele(p, r, dur, fn) { tele(p, r, dur, fn); if (NET.host) bcast({ t: 'tele', p: [r2(p.x), r2(p.z)], r: r2(r), d: r2(dur) }); }
function netEproj(p) {
  if (!NET.host) return; const tg = p.tgtPid ?? -1;
  bcast({ t: 'ep', k: p.type, p: p.pos.toArray().map(r2), v: p.vel.toArray().map(r2), c: p.col, h: p.homing, l: p.life, g: tg });
}
function ghostEproj(m) {
  const col = m.c || [2, .5, 2]; let mesh;
  if (m.k === 'bolt') { mesh = new THREE.Mesh(new THREE.BoxGeometry(.08, .08, .9), new THREE.MeshBasicMaterial({ color: HDR(3, 1.4, .5) })); mesh.add(glowSprite([2, .8, .3], 1.2)); }
  else { mesh = new THREE.Mesh(sph, new THREE.MeshBasicMaterial({ color: HDR(...col) })); const s = m.k === 'orb' && col[1] > 2 ? .32 : .3; mesh.scale.setScalar(s); const gs = glowSprite(col, 2); gs.scale.setScalar(2 / s); mesh.add(gs); }
  const pos = new V3(...m.p); mesh.position.copy(pos); scene.add(mesh);
  const tgt = m.g === NET.id ? player.pos : m.g === -1 ? (remoteBy(0) || {}).pos : (remoteBy(m.g) || {}).pos;
  eprojs.push({ m: mesh, type: m.k, pos, prev: pos.clone(), vel: new V3(...m.v), dmg: 0, life: m.l || 3.5, col, homing: m.h || 0, tgt, ghost: true });
}

/* ---------- retrato do mundo enviado pelo anfitrião ---------- */
const ONCE = new Set();
function snapE(e) {
  const a = e.cur, an = a ? a.getClip().name : '', f = (e.burn > 0 ? 1 : 0) | (e.charged > 0 ? 2 : 0) | (e.chill > 0 ? 4 : 0) | (e.frozen > 0 ? 8 : 0) | (e.oil > 0 ? 16 : 0) | (e.corr > 0 ? 32 : 0) | (e.mark > 0 ? 64 : 0) | (e.stun > 0 ? 128 : 0) | (e.shadowFire > 0 ? 256 : 0) | (e.phase > 0 ? 512 : 0);
  const r = e.root, out = [e.id, r2(r.position.x), r2(r.position.y), r2(r.position.z), r2(r.rotation.y), Math.ceil(e.hp), e.maxHp, an, a && a.loop === THREE.LoopOnce ? 1 : 0, a ? r2(a.timeScale) : 1, f, e.st === 'spawn' ? 0 : 1];
  if (e.golem) { const G = e.golem; out.push([r2(G.coreT), r2(G.armL.rotation.x), r2(G.armR.rotation.x), r2(G.legL.rotation.x), r2(G.legR.rotation.x), r2(G.body.rotation.x), r2(G.body.position.y)]); }
  return out;
}
function sendSnap() {
  const P = [[0, myState()], ...remotes.filter(r => r.last).map(r => [r.pid, r.last])];
  bcast({ t: 'snap', w: wave, s: score, c: combos, E: enemies.filter(e => !e.dead).map(snapE), P, F: FR.on ? frSnap() : undefined });
}
function applySnap(m) {
  if (state !== 'play' && state !== 'pick') return;
  wave = m.w; score = m.s; combos = m.c; if (m.F) frApply(m.F);
  for (const [pid, s] of m.P || []) { if (pid === NET.id) continue; const rp = remoteBy(pid); if (rp) setRemoteState(rp, s); }
  for (const a of m.E || []) {
    const e = enemyById(a[0]); if (!e || e.dead) continue;
    const [, x, y, z, ry, hp, mhp, an, once, spd, f, st, gx] = a;
    if (!e.net) { e.net = { p: new V3(x, y, z), ry }; e.root.position.set(x, y, z); e.root.rotation.y = ry; }
    e.net.p.set(x, y, z); e.net.ry = ry; e.hp = hp; e.maxHp = mhp;
    if (st && e.st === 'spawn') e.st = 'chase';
    if (an && e.acts[an] && (!e.cur || e.cur.getClip().name !== an)) eplay(e, an, { once: !!once, speed: spd || 1 });
    else if (e.cur) e.cur.timeScale = spd || 1;
    e.burn = f & 1 ? 1 : 0; e.charged = f & 2 ? 1 : 0; e.chill = f & 4 ? 1 : 0; e.oil = f & 16 ? 1 : 0; e.corr = f & 32 ? 1 : 0; e.mark = f & 64 ? 1 : 0; e.stun = f & 128 ? 1 : 0; e.shadowFire = f & 256 ? 1 : 0; e.phase = f & 512 ? 1 : 0;
    if (f & 8) { if (!(e.frozen > 0)) freezeE(e); e.frozen = 9; } else if (e.frozen > 0) { unfreeze(e); burst(add, chest(e), 14, C.ice, 4, .3, .4, { tile: 3 }); }
    if (gx && e.golem) { const G = e.golem; G.coreT = gx[0]; G.armL.rotation.x = gx[1]; G.armR.rotation.x = gx[2]; G.legL.rotation.x = gx[3]; G.legR.rotation.x = gx[4]; G.body.rotation.x = gx[5]; G.body.position.y = gx[6]; }
  }
}
/* inimigos no convidado: só seguem o anfitrião (sem IA) */
function updPuppets(dt) {
  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i], r = e.root;
    if (e.dead) { e.dying -= dt; e.mixer.update(dt); if (e.dying < .8) r.position.y -= dt * 1.2; if (e.dying <= 0) { scene.remove(r); e.mats.forEach(m => m.dispose()); enemies.splice(i, 1); if (e === boss) boss = null; } continue; }
    if (e.net) { const k = 1 - Math.exp(-dt * 12); r.position.lerp(e.net.p, k); let d = e.net.ry - r.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); r.rotation.y += d * k; }
    if (!(e.frozen > 0)) e.mixer.update(dt);
    const c = chest(e);
    if (e.burn > 0 && Math.random() < dt * 30) add.emit(r.position.x + rand(-.4, .4) * e.s, rand(.3, e.T.chest * 1.4), r.position.z + rand(-.4, .4) * e.s, 0, rand(1, 2.5), 0, Math.random() < .5 ? C.fire : C.ember, rand(.3, .55), .45, { gr: 1, tile: Math.random() < .3 ? 3 : 0 });
    if (e.charged > 0 && Math.random() < dt * 12) add.emit(r.position.x + rand(-.5, .5) * e.s, rand(.3, e.T.chest * 1.5), r.position.z + rand(-.5, .5) * e.s, rand(-2, 2), rand(-1, 2), rand(-2, 2), C.volt, .25, .15, { dr: 3, tile: 1 });
    if (e.oil > 0 && Math.random() < dt * 5) smoke.emit(r.position.x + rand(-.3, .3), rand(.3, e.T.chest), r.position.z + rand(-.3, .3), 0, 0, 0, [.12, .05, .15], .25, .6, { gr: -8, dr: 0, tile: 2, grow: 1 });
    if (e.corr > 0 && Math.random() < dt * 6) add.emit(r.position.x + rand(-.4, .4) * e.s, rand(.3, e.T.chest * 1.3), r.position.z + rand(-.4, .4) * e.s, 0, -.8, 0, C.acid, .22, .5, { a: .8 });
    if (e.mark > 0 && Math.random() < dt * 8) add.emit(r.position.x + rand(-.3, .3), e.T.chest * 1.6 + (r.position.y || 0) + rand(0, .4), r.position.z + rand(-.3, .3), 0, .6, 0, C.shadow, .3, .5, { tile: 1, a: .9 });
    if (e.chill > 0 && !(e.frozen > 0) && Math.random() < dt * 6) add.emit(c.x + rand(-.4, .4), c.y + rand(-.6, .6), c.z + rand(-.4, .4), 0, -.3, 0, C.ice, .2, .5, { tile: 1 });
    r.rotation.z = e.stun > 0 ? Math.sin(time * 45) * .05 : 0;
    if (e.ice) e.ice.position.set(r.position.x, e.T.chest * .75, r.position.z);
    const fl = e.flash > 0 ? .9 : 0; e.flash -= dt; let gr = [0, 0, 0];
    if (e.frozen > 0) gr = [.25, .5, .8]; else if (e.burn > 0) gr = [.6, .18, 0]; else if (e.charged > 0) gr = [0, .25 + .15 * Math.sin(time * 20), .45]; else if (e.chill > 0) gr = [.1, .2, .35];
    for (const m of e.mats) m.emissive && m.emissive.setRGB(fl + gr[0], fl + gr[1], fl + gr[2]);
    if (e.wardRing) e.wardRing.rotation.y += dt * 2; if (e.rings) e.rings.forEach((m, k) => { m.rotation.x = time * (1 + k * .4); m.rotation.y = time * (.7 + k * .3); });
    if (e.elite) { const E = ELITE[e.elite]; e.eRing.rotation.y -= dt * 2.5; e.eRing.material.opacity = .6 + Math.sin(time * 6) * .25; if (Math.random() < dt * 14) add.emit(r.position.x + rand(-.6, .6) * e.s, rand(.2, e.T.chest * 1.6), r.position.z + rand(-.6, .6) * e.s, 0, rand(.8, 2), 0, E.col, rand(.25, .45), .6, { tile: e.elite === 'veloz' ? 1 : 0, a: .8 }); if (e.elite === 'fogo' && Math.random() < dt * 20) add.emit(r.position.x + rand(-1.4, 1.4), .3, r.position.z + rand(-1.4, 1.4), 0, rand(1.5, 3), 0, C.fire, .45, .5, { gr: 1, tile: 3 }); }
    if (e.type === 'witch' && Math.random() < dt * 14) add.emit(r.position.x + rand(-.8, .8), r.position.y + rand(0, 1), r.position.z + rand(-.8, .8), 0, -1, 0, [.5, 2.2, 1.1], .35, .6, { a: .7 });
  }
}

/* ---------- laço da rede ---------- */
function netUpdate(dt, raw) {
  updRemotes(raw); updPings(raw);
  if (state === 'menu' || state === 'load') return;
  netSendT -= raw; netSnapT -= raw;
  if (NET.guest && netSendT <= 0) { netSendT = .05; bcast({ t: 'st', s: myState() }); }
  if (NET.host && netSnapT <= 0) { netSnapT = 1 / 15; sendSnap(); }
  renderTeam();
}

/* ---------- interface ---------- */
function setNetStatus(t) { NET.status = t; const el = $('netst'); if (el) { el.textContent = t; el.classList.toggle('hide', !t); } }
function inviteLink() { const u = new URL(location.href); u.hash = ''; u.searchParams.set('sala', NET.code); return u.toString(); }
function renderLobby() {
  const box = $('netbody'); if (!box) return; $('netname').value = NET.name;
  $('play').textContent = NET.on ? (NET.host ? 'Começar' : 'Esperando…') : 'Jogar'; $('dailybtn').disabled = NET.on; $('netbtn').textContent = NET.on ? 'Sala ' + NET.code : 'Jogar com amigos';
  if (!NET.on) { $('netjoin').classList.remove('hide'); $('netlobby').classList.add('hide'); renderModes(); return; }
  $('netjoin').classList.add('hide'); $('netlobby').classList.remove('hide');
  $('netcode').textContent = NET.code; $('netlink').value = inviteLink(); { const md = NET.host ? gameMode : (NET.mode || 'arena'), nt = NET.host ? nightmare && nightOk : NET.night; $('netmode').textContent = 'Modo: ' + MODES[md].n + (nt && md !== 'arena' ? ' · Pesadelo' : '') + (NET.host ? ' (escolha no menu, atrás desta janela)' : ''); }
  $('netlist').innerHTML = NET.roster.map(p => { const D = HEROES[p.hero] || HEROES.mage; return `<li style="--c:${D.col}"><b>${escH(p.name)}</b><span>${D.n}${p.pid === 0 ? ' · anfitrião' : ''}${p.pid === NET.id ? ' · você' : ''}</span></li>`; }).join('') + '<li class="empty">Vaga livre</li>'.repeat(Math.max(0, MAX_PLAYERS - NET.roster.length));
  $('netgo').classList.toggle('hide', !NET.host); $('netwait').classList.toggle('hide', NET.host);
  $('netgo').disabled = NET.roster.length < 1; renderModes();
}
function renderTeam() {
  const el = $('team'); if (!el) return;
  el.innerHTML = remotes.map(r => `<div class="tm${r.dead ? ' dead' : ''}" style="--c:${r.D.col}"><b>${escH(r.name)}</b><i><u style="width:${Math.max(0, r.hp / r.maxHp * 100).toFixed(0)}%"></u></i>${r.dead ? '<em>caído</em>' : ''}</div>`).join('');
}
function openNet() { if (state !== 'menu') return; ui('open', .5); show('netov'); renderLobby(); setNetStatus(NET.status); }
$('netbtn').addEventListener('click', openNet);
$('netclose').addEventListener('click', () => { ui('back'); hide('netov'); });
$('netname').addEventListener('input', e => { NET.name = e.target.value.slice(0, 14); try { localStorage.setItem('poeira-nome', NET.name); } catch (err) { } });
$('nethost').addEventListener('click', () => { ui('confirm'); hostRoom().catch(err => setNetStatus(err && err.message === 'peerjs' ? 'Não consegui carregar a biblioteca de conexão. Verifique a internet.' : 'Não consegui criar a sala (' + (err.type || err.message || err) + ').')); });
$('netjoinb').addEventListener('click', () => { ui('confirm'); joinRoom($('netcodein').value).catch(() => setNetStatus('Não consegui carregar a biblioteca de conexão. Verifique a internet.')); });
$('netcodein').addEventListener('keydown', e => { if (e.key === 'Enter') $('netjoinb').click(); e.stopPropagation(); });
$('netname').addEventListener('keydown', e => e.stopPropagation());
$('netleave').addEventListener('click', () => { ui('back'); netLeave(); });
$('netgo').addEventListener('click', () => { ui('confirm'); netStartGame(); });
$('netcopy').addEventListener('click', () => { const t = $('netlink'); t.select(); try { navigator.clipboard.writeText(t.value); } catch (e) { document.execCommand && document.execCommand('copy'); } $('netcopy').textContent = 'Copiado!'; setTimeout(() => $('netcopy').textContent = 'Copiar convite', 1500); });
$('pkgo').addEventListener('click', () => { NET.waiting.clear(); checkPickDone(); });
{ const m = /[?&]sala=([A-Za-z]{5})/.exec(location.search); if (m) { $('netcodein').value = m[1].toUpperCase(); const t = setInterval(() => { if (state === 'menu') { clearInterval(t); openNet(); } }, 300); } }

/* ---------- entrar no meio da partida e reconectar ---------- */
function midSync(pid, re) {
  const host = player.pos;
  const E = enemies.filter(e => !e.dead).map(e => ({ ty: e.type, el: e.elite || null, i: e.id, x: r2(e.root.position.x), z: r2(e.root.position.z), hp: e.maxHp, cur: Math.ceil(e.hp), w: e.ward || null, wanted: e.wanted ? 1 : 0 }));
  toPid(pid, { t: 'start', r: NET.roster, mode: NET.mode, night: NET.night, mid: 1, re: re ? 1 : 0, world: curWorld, wave, wx: weather, at: [r2(host.x), r2(host.z)], props: props.filter(p => !p.dead).map(p => [p.type, r2(p.x), r2(p.z)]), E });
}
function applyMid(m) {
  if (!FR.on && m.world !== curWorld && world.worlds[m.world]) setWorld(m.world);
  wave = m.wave || 0; setWeather(m.wx, false);
  for (const pr of props) { scene.remove(pr.g); const i = colliders.indexOf(pr.col); if (i >= 0) colliders.splice(i, 1); } props.length = 0; for (const [ty, x, z] of m.props || []) makeProp(ty, x, z);
  for (const s of m.E || []) { const e = spawnEnemy(s.ty, s.el, s); if (e) { e.hp = s.cur; e.st = 'chase'; e.stT = 0; if (s.wanted) { e.wanted = true; frWantedLabel(e); } } }
  if (m.at) player.pos.set(m.at[0] + rand(-2, 2), 0, m.at[1] + rand(2, 3));
}
let rejoinSave = null, rejoinT = 0;
function guestLost() {
  if (!NET.on || !NET.guest) return;
  if (state === 'menu' || state === 'over' || NET.bye) { netLeave(); pop('wavebn', 'O anfitrião saiu da sala', '#ff6b6b'); setNetStatus('A conexão com o anfitrião caiu.'); return; }
  rejoinSave = { S: { ...S }, lvl: { ...lvl }, relics: [...relics], hp: player.hp, maxHp: player.maxHp, ult, picked }; rejoinT = performance.now();
  pop('wavebn', 'Conexão caiu, reconectando…', '#ffd27a'); tryRejoin();
}
function tryRejoin() {
  if (!rejoinSave || !NET.code) return;
  if (performance.now() - rejoinT > 40000) { rejoinSave = null; netLeave(); pop('wavebn', 'Não deu para reconectar', '#ff6b6b'); return; }
  try { NET.peer && NET.peer.destroy(); } catch (e) { }
  const code = NET.code; NET.hostConn = null; joinRoom(code).catch(() => { }); setTimeout(() => { if (rejoinSave && !(NET.hostConn && NET.hostConn.open)) tryRejoin(); }, 9000);
}
function restoreRejoin() {
  const r = rejoinSave; if (!r) return; rejoinSave = null; Object.assign(S, r.S); lvl = r.lvl; relics = r.relics; player.maxHp = r.maxHp; player.hp = Math.max(1, r.hp); ult = r.ult; picked = r.picked; renderDons();
  bcast({ t: 'S', pid: NET.id, S }); pop('combo', 'Reconectado!', '#8dff9a');
}
function hostLost(pid) {
  if (state === 'menu') { dropPlayer(pid); return; }
  const p = NET.roster.find(x => x.pid === pid), rp = remoteBy(pid); if (!p) return; NET.conns.delete(pid); p.away = Date.now();
  if (rp) { rp.dead = true; rp.away = true; if (rp.H) rp.H.root.visible = false; } num(player.pos.clone().setY(3), `${p.name} caiu da conexão`, '#c9c2d6', true);
  setTimeout(() => { const q = NET.roster.find(x => x.pid === pid); if (q && q.away && !NET.conns.has(pid)) { NET.conns.set(pid, { open: false, send() { } }); dropPlayer(pid); } }, 45000);
}

/* ---------- marcar ponto, mensagens rápidas e supergolpe combinado ---------- */
const netPings = [];
const EMOTES = { 2: 'Cuidado!', 3: 'Bom trabalho!', 4: 'Preciso de ajuda!' };
function netPing() { if (!NET.on || state !== 'play') return; const p = aim.point.clone().setY(0); addPing(p.x, p.z, HEROES[heroKey].col, myName()); bcast({ t: 'ping', pid: NET.id, x: r2(p.x), z: r2(p.z) }); }
function addPing(x, z, col, who) {
  const g = new THREE.Group(); g.position.set(x, 0, z); const c = new THREE.Color(col);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.25, .25, 14, 10, 1, true), new THREE.MeshBasicMaterial({ color: HDR(c.r * 2.4, c.g * 2.4, c.b * 2.4), transparent: true, opacity: .45, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); beam.position.y = 7; g.add(beam);
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.4, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: HDR(c.r * 2.4, c.g * 2.4, c.b * 2.4), transparent: true, depthWrite: false })); ring.position.y = .1; g.add(ring);
  const lab = labelSprite(who || 'Aqui!', col); lab.position.y = 3.2; g.add(lab); scene.add(g); netPings.push({ g, ring, x, z, t: 5 }); samp('select', .6, 1.4);
}
function updPings(dt) { for (let i = netPings.length - 1; i >= 0; i--) { const p = netPings[i]; p.t -= dt; p.ring.scale.setScalar(1 + (time * 2 % 1)); p.ring.material.opacity = 1 - (time * 2 % 1); if (p.t <= 0) { scene.remove(p.g); netPings.splice(i, 1); } } }
function netEmote(k) { if (!NET.on || !EMOTES[k]) return; num(player.pos.clone().setY(3.2), EMOTES[k], HEROES[heroKey].col, true); bcast({ t: 'emote', pid: NET.id, k }); }
function showEmote(pid, k) { const rp = remoteBy(pid); if (rp && EMOTES[k]) { num(rp.pos.clone().setY(3.2), `${rp.name}: ${EMOTES[k]}`, rp.D.col, true); samp('click', .6); } }
COMBOS.combinado = { n: 'Supergolpe Combinado', r: 'Dois supergolpes no mesmo lugar ao mesmo tempo (online)', c: '#ffe08a' }; COLCAT['#ffe08a'] = 'combo';
const ultLog = [];
function noteUlt(pid, m) {
  if (!NET.host) return; const p = (m.a === 'chuva' || m.a === 'juizo') && m.ap ? new V3(m.ap[0], 0, m.ap[2]) : new V3(m.p[0], 0, m.p[2]);
  const o = ultLog.find(u => u.pid !== pid && time - u.t < 3 && u.p.distanceTo(p) < 14); ultLog.push({ pid, p, t: time }); while (ultLog.length > 8) ultLog.shift();
  if (o) { const c = o.p.clone().lerp(p, .5); ultLog.length = 0; setTimeout(() => { comboUlt(c, true); bcast({ t: 'combo2', x: r2(c.x), z: r2(c.z) }); }, 900); }
}
function comboUlt(c, real) {
  combo('combinado'); const p = c.clone().setY(1); wflash = .7; shake += 1.2; freeze = Math.max(freeze, .1); sfx('boom');
  shock(p, [3, 2.6, 1.2], 12, .6, 'sphere', { a: .8 }); shock(p, [3, 2.2, .8], 15, .7, 'ring'); burst(add, p, 160, [3, 2.4, 1], 16, .6, 1, { up: 6, tile: 1 }); flashL(p, [3, 2.6, 1.4], 200, 40); decal(c, 5);
  for (let i = 0; i < 6; i++) bolt(c.clone().add(new V3(rand(-6, 6), 40, rand(-6, 6))), c.clone().add(new V3(rand(-4, 4), .2, rand(-4, 4))), .35, [3, 2.6, 1.4], 10, 16);
  if (real) for (const e of within(c, 12)) { hit(e, 120 * S.comboDmg, COMBOS.combinado.c, true); if (!e.dead) e.stun = Math.max(e.stun, e.T.boss ? 1 : 2); }
}
