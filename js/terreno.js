/* Poeira Arcana — terreno vivo.
   · Capim seco pega fogo: Brasa, lava, explosões, meteoros e inimigos em chamas acendem o capim, e o fogo se espalha
     de tufo em tufo (mais rápido perto de tornados e poças de Vendaval). Quem estiver no capim queimando pega fogo.
     O que queimou vira toco preto e volta a crescer depois de um tempo.
   · Geada congela o capim (não queima enquanto estiver congelado); a chuva apaga o fogo e não deixa acender.
   · Tempestades: na chuva caem raios que eletrizam o chão molhado (alcance maior); na tempestade de areia caem
     raios secos que incendeiam o capim. Um círculo avisa onde o raio vai cair.
   Cada tela simula o próprio capim a partir das poças e explosões (que já chegam a todos); o dano e os raios são
   decididos por quem roda a partida e os raios são enviados aos outros (mensagem 'raio').
   Script clássico: compartilha o escopo global com os demais arquivos de js/ (ordem definida em js/boot.js). */

window.FRAME_HOOKS = window.FRAME_HOOKS || [];
const TERR = { list: [], acc: 0, boltT: 9, scanT: 0, n: 0, burning: 0 };
const TR_CELL = 2, TR_BURN = [2.4, 3.8], TR_REGROW = [38, 55];

function terrSetup(im) {
  if (im.userData.terr) return im.userData.terr; im.updateMatrixWorld(true);
  const n = im.count, A = im.instanceMatrix.array, P = new Float32Array(n * 2), grid = new Map(), v = new V3(), M = new THREE.Matrix4();
  for (let i = 0; i < n; i++) {
    M.fromArray(A, i * 16).premultiply(im.matrixWorld); v.setFromMatrixPosition(M); P[i * 2] = v.x; P[i * 2 + 1] = v.z;
    const k = Math.floor(v.x / TR_CELL) + ',' + Math.floor(v.z / TR_CELL); let c = grid.get(k); if (!c) grid.set(k, c = []); c.push(i);
  }
  const T = { im, n, P, grid, base: A.slice(), col0: im.instanceColor ? im.instanceColor.array.slice() : null, st: new Uint8Array(n), tm: new Float32Array(n), dirty: false, burn: new Set(), frost: new Set(), dead: new Set(), hot: new Set() };
  im.userData.terr = T; return T;
}
/* capim da arena e da Fronteira: malhas instanciadas com o material "grass" (js/world.js) */
function terrScan() {
  const found = [];
  const look = r => r && r.traverse(o => { if (o.isInstancedMesh && o.material && o.material.customProgramCacheKey && o.material.customProgramCacheKey() === 'grass') found.push(o); });
  for (const w of world.worlds) look(w.root); if (window.FR && FR.W && FR.W.root) look(FR.W.root);
  TERR.list = found.map(terrSetup);
}
function terrVisible(T) { let o = T.im; while (o) { if (!o.visible) return false; o = o.parent; } return true; }
function trEachIn(T, x, z, r, fn) {
  const c0 = Math.floor((x - r) / TR_CELL), c1 = Math.floor((x + r) / TR_CELL), d0 = Math.floor((z - r) / TR_CELL), d1 = Math.floor((z + r) / TR_CELL), r2 = r * r;
  for (let cx = c0; cx <= c1; cx++) for (let cz = d0; cz <= d1; cz++) { const c = T.grid.get(cx + ',' + cz); if (!c) continue; for (const i of c) { const dx = T.P[i * 2] - x, dz = T.P[i * 2 + 1] - z; if (dx * dx + dz * dz <= r2) fn(T, i); } }
}
function terrEach(x, z, r, fn) { for (const T of TERR.list) if (terrVisible(T)) trEachIn(T, x, z, r, fn); }
const terrWet = () => weather === 'rain';
/* estados: 0 normal · 1 queimando · 2 queimado (toco) · 3 congelado */
function terrIgnite(x, z, r, chance = 1) {
  if (terrWet() || !TERR.list.length) return 0; let n = 0;
  terrEach(x, z, r, (T, i) => { if (T.st[i] !== 0 || Math.random() > chance) return; T.st[i] = 1; T.tm[i] = rand(TR_BURN[0], TR_BURN[1]); T.burn.add(i); T.dirty = true; n++; });
  return n;
}
function terrFreeze(x, z, r) {
  terrEach(x, z, r, (T, i) => { if (T.st[i] === 2) return; if (T.st[i] === 1) T.burn.delete(i); T.st[i] = 3; T.tm[i] = rand(10, 14); T.frost.add(i); T.dirty = true; });
}
function terrRestore(T, i) { const o = i * 16; for (let k = 0; k < 16; k++) T.im.instanceMatrix.array[o + k] = T.base[o + k]; if (T.col0) for (let k = 0; k < 3; k++) T.im.instanceColor.array[i * 3 + k] = T.col0[i * 3 + k]; }
function terrShape(T, i, kxz, ky) { const A = T.im.instanceMatrix.array, B = T.base, o = i * 16; for (let k = 0; k < 3; k++) { A[o + k] = B[o + k] * kxz; A[o + 4 + k] = B[o + 4 + k] * ky; A[o + 8 + k] = B[o + 8 + k] * kxz; } }
function terrColor(T, i, r, g, b) { if (!T.col0) return; const C = T.im.instanceColor.array; C[i * 3] = r; C[i * 3 + 1] = g; C[i * 3 + 2] = b; }

/* fontes de fogo: explosões e meteoros já deixam marca de queimado (decal) */
{ const _d = decal; decal = function (p, r) { const out = _d.apply(this, arguments); try { if (p) terrIgnite(p.x, p.z, Math.max(1.2, r * .9)); } catch (err) { } return out; }; }

const _trW = new V3();
function terrTick(dt) {
  const wet = terrWet(); let burning = 0; const hz = [];
  /* poças de fogo/lava acendem; geada congela; tornados espalham */
  for (const z of zones) { if (z.type === 'fire' || z.type === 'lava') terrIgnite(z.x, z.z, (z.r || 2.5) * .85, .6); else if (z.type === 'ice') terrFreeze(z.x, z.z, (z.r || 2.5) * .9); }
  for (const e of enemies) if (!e.dead && e.burn > 0 && e.root.position.y < .6 && Math.random() < .35) terrIgnite(e.root.position.x, e.root.position.z, .9, .7);
  const windAt = (x, z) => { for (const t of tornados) if (t.pos && Math.hypot(t.pos.x - x, t.pos.z - z) < 4 * (t.size || 1)) return 2.6; for (const q of zones) if (q.type === 'wind' && Math.hypot(q.x - x, q.z - z) < (q.r || 3)) return 2; return 1; };
  for (const t of tornados) if (t.el === 'fire' && t.pos) terrIgnite(t.pos.x, t.pos.z, 1.6 * (t.size || 1), .8);
  for (const T of TERR.list) {
    if (!terrVisible(T)) continue;
    const cells = new Map(); T.hot.clear();
    for (const i of [...T.burn]) {
      T.tm[i] -= dt; const x = T.P[i * 2], z = T.P[i * 2 + 1];
      if (wet) { T.tm[i] = Math.min(T.tm[i], .25); if (Math.random() < .3) smoke.emit(x, .4, z, 0, 1.2, 0, [.8, .82, .86], .35, 1.1, { tile: 2, a: .35, grow: 1.6 }); }
      if (T.tm[i] <= 0) { T.burn.delete(i); T.st[i] = wet ? 0 : 2; T.tm[i] = rand(TR_REGROW[0], TR_REGROW[1]); if (wet) terrRestore(T, i); else { T.dead.add(i); terrShape(T, i, .55, .16); terrColor(T, i, .07, .055, .045); } T.dirty = true; continue; }
      burning++; const k = T.tm[i] / TR_BURN[1];
      terrShape(T, i, .75 + .25 * k, .45 + .55 * k); const fl = .75 + Math.random() * .5; terrColor(T, i, .34 * fl, .11 * fl, .025); T.dirty = true;
      /* espalha para os vizinhos */
      if (!wet && T.burn.size < 240 && Math.random() < .5) { const w = windAt(x, z), p = Math.min(.95, .075 * w * dt * 10); trEachIn(T, x, z, 1.7, (U, j) => { if (U.st[j] === 0 && Math.random() < p) { U.st[j] = 1; U.tm[j] = rand(TR_BURN[0], TR_BURN[1]); U.burn.add(j); U.dirty = true; } }); }
      T.hot.add(Math.floor(x / TR_CELL) + ',' + Math.floor(z / TR_CELL));
      const ck = Math.floor(x / 3) + ',' + Math.floor(z / 3); const c = cells.get(ck); if (c) { c[0] += x; c[1] += z; c[2]++; } else cells.set(ck, [x, z, 1]);
    }
    for (const c of cells.values()) if (c[2] >= 2) hz.push(c[0] / c[2], c[1] / c[2], 2.2 + Math.min(2, c[2] * .15), Math.min(1, .45 + c[2] * .06));
    for (const i of [...T.frost]) { T.tm[i] -= dt; if (T.tm[i] <= 0) { T.frost.delete(i); T.st[i] = 0; terrRestore(T, i); } else { const s = Math.min(1, T.tm[i] / 2); terrColor(T, i, .6 + .25 * s, .78 + .14 * s, .95); } T.dirty = true; }
    for (const i of [...T.dead]) { T.tm[i] -= dt; if (T.tm[i] <= 0) { T.dead.delete(i); T.st[i] = 0; terrRestore(T, i); T.dirty = true; } }
    if (T.dirty) { T.im.instanceMatrix.needsUpdate = true; if (T.im.instanceColor) T.im.instanceColor.needsUpdate = true; T.dirty = false; }
  }
  TERR.burning = burning; TERR.hz = hz;
  /* quem está no capim queimando pega fogo (decidido por quem roda a partida) */
  if (burning && !NET.guest && state === 'play') for (const e of enemies) {
    if (!alive(e) || e.root.position.y > .7 || (e._grT || 0) > time) continue; let on = false; const ex = e.root.position.x, ez = e.root.position.z, cx = Math.floor(ex / TR_CELL), cz = Math.floor(ez / TR_CELL);
    for (const T of TERR.list) { if (!T.hot.size) continue; let near = false; for (let a = -1; a <= 1 && !near; a++) for (let c = -1; c <= 1; c++) if (T.hot.has((cx + a) + ',' + (cz + c))) { near = true; break; } if (near) trEachIn(T, ex, ez, .8 + (e.T.rad || .6) * .4, (U, i) => { if (U.st[i] === 1) on = true; }); }
    if (on) { e._grT = time + .6; applyEl(e, 'fire', 4); }
  }
}
function updTerreno(dt, raw) {
  if (!dt || !world) return;
  TERR.scanT -= raw; if (TERR.scanT <= 0) { TERR.scanT = 3; if (!TERR.list.length || (window.FR && FR.W && !FR.W.root.userData.terrScanned)) { terrScan(); if (window.FR && FR.W) FR.W.root.userData.terrScanned = true; } }
  TERR.acc += dt; if (TERR.acc >= .1) { const d = TERR.acc; TERR.acc = 0; try { terrTick(d); } catch (err) { console.warn('terreno', err); } }
  /* chamas visíveis e ar quente sobre o fogo */
  if (TERR.burning) {
    let budget = Math.min(30, 6 + TERR.burning * .5) * dt * 10;
    for (const T of TERR.list) { if (!T.burn.size || !terrVisible(T)) continue; for (const i of T.burn) { if (budget <= 0) break; if (Math.random() > .35) continue; budget--; const x = T.P[i * 2] + rand(-.2, .2), z = T.P[i * 2 + 1] + rand(-.2, .2);
      if (typeof flameAt === 'function') flameAt(x, rand(.15, .45), z, rand(.45, .8), rand(.35, .6), { vy: rand(1.2, 2.4) }); else add.emit(x, .3, z, rand(-.3, .3), rand(1, 2.2), rand(-.3, .3), C.fire, .25, .5, { tile: 1 });
      if (Math.random() < .12) smoke.emit(x, .8, z, rand(-.2, .2), rand(1, 1.8), rand(-.2, .2), [.16, .13, .11], .7, rand(1.4, 2.2), { tile: 2, a: .35, grow: 2 }); } }
    if (typeof VFX !== "undefined" && TERR.hz) for (let i = 0; i < TERR.hz.length && i < 24; i++) VFX.hazeX.push(TERR.hz[i]);
  }
  updBolts2(dt);
}
FRAME_HOOKS.push(updTerreno);

/* ---------- tempestades: raios ---------- */
const STORM = { list: [] };
function thunderSound(near) {
  if (typeof AC === 'undefined' || !AC || muted) return;
  try { noise('highpass', 4200, 900, .22, .55 * near, 1.2); noise('lowpass', 900, 50, 2.2, .7 * (.4 + near * .6), 1, .08); noise('lowpass', 300, 40, 2.8, .5, 1, .35); } catch (err) { }
}
function boltStrike(x, z, wet, owner) {
  const p = new V3(x, 0, z), top = new V3(x + rand(-6, 6), 34, z + rand(-6, 6));
  try { bolt(top, p.clone().setY(.2), .32, wet ? [1.2, 2.2, 4.2] : [3.6, 2.6, 1.4], 7, 18); bolt(top.clone().add(new V3(rand(-2, 2), -6, rand(-2, 2))), p.clone().setY(.2), .22, [2.4, 2.4, 3], 4, 12); } catch (err) { }
  flashL(p.clone().setY(3), wet ? C.volt : C.fire, 160, 34); wflash = Math.max(wflash, .32); shake += .5;
  shock(p.clone().setY(.5), wet ? C.volt : C.fire, wet ? 5.5 : 4, .4, 'ring'); try { mark(DT.bolt, p, wet ? 5 : 3.6, 10); } catch (err) { }
  burst(add, p.clone().setY(.3), 40, wet ? C.volt : C.fire, 9, .3, .5, { up: 3, tile: 1 });
  const d = Math.hypot(player.pos.x - x, player.pos.z - z); thunderSound(clamp(1 - d / 50, .15, 1));
  if (!wet) terrIgnite(x, z, 2.4);
  /* dano: inimigos (quem roda a partida) e o próprio jogador em cada tela */
  const R = wet ? 4.2 : 2.8;
  if (!NET.guest) for (const e of enemies) if (alive(e) && Math.hypot(e.root.position.x - x, e.root.position.z - z) < R + (e.T.rad || .6) * .5) { hit(e, wet ? 55 : 70, EL.volt.hex, true); if (!e.dead) applyEl(e, wet ? 'volt' : 'fire', 10); }
  if (d < R && player.pos.y < 1.5 && state === 'play') { const was = NET.hurtOK; NET.hurtOK = true; hurtPlayer(wet ? 14 : 18, p); NET.hurtOK = was; }
}
function boltWarn(x, z, wet, net) {
  STORM.list.push({ x, z, wet, t: 1.1 });
  try { tele(new V3(x, 0, z), wet ? 4.2 : 2.8, 1.1, () => { }); } catch (err) { }
  if (net && NET.host) bcast({ t: 'raio', x: r2(x), z: r2(z), w: wet ? 1 : 0 });
}
function updBolts2(dt) {
  for (let i = STORM.list.length - 1; i >= 0; i--) { const b = STORM.list[i]; b.t -= dt; if (b.t <= 0) { STORM.list.splice(i, 1); boltStrike(b.x, b.z, b.wet); } }
  if (NET.guest || state !== 'play' || !(weather === 'rain' || weather === 'sand') || (tut && tut.on)) return;
  TERR.boltT -= dt; if (TERR.boltT > 0) return; TERR.boltT = rand(5.5, 10);
  /* metade das vezes perto de um inimigo, senão perto de alguém do grupo */
  const al = enemies.filter(alive); let x, z;
  if (al.length && Math.random() < .55) { const e = pick(al); x = e.root.position.x + rand(-1.5, 1.5); z = e.root.position.z + rand(-1.5, 1.5); }
  else { const who = remotes.length && Math.random() < .5 ? pick(remotes).pos : player.pos, a = Math.random() * 6.283, d = rand(6, 18); x = who.x + Math.cos(a) * d; z = who.z + Math.sin(a) * d; }
  if (!FR.on) { const l = Math.hypot(x, z), m = (arenaR || 30) - 2; if (l > m) { x *= m / l; z *= m / l; } }
  boltWarn(x, z, weather === 'rain', true);
}
/* convidados recebem o raio de quem roda a partida */
{ const _og = onGuestMsg; onGuestMsg = function (m) { if (m && m.t === 'raio') { boltWarn(+m.x || 0, +m.z || 0, !!m.w, false); return; } return _og(m); }; }
/* começo de partida: capim novo */
{ const _st = start; start = function () { const r = _st.apply(this, arguments); try { for (const T of TERR.list) { for (const i of T.burn) terrRestore(T, i); for (const i of T.frost) terrRestore(T, i); for (const i of T.dead) terrRestore(T, i); T.burn.clear(); T.frost.clear(); T.dead.clear(); T.st.fill(0); T.im.instanceMatrix.needsUpdate = true; if (T.im.instanceColor) T.im.instanceColor.needsUpdate = true; } STORM.list.length = 0; TERR.boltT = 9; } catch (err) { } return r; }; }
