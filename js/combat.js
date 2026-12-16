/* Poeira Arcana — Dano, reações elementais, sinergias e zonas.
   Script clássico: compartilha o escopo global com os demais arquivos de js/ (ordem definida em js/boot.js). */
/* ================= combat core ================= */
function hit(e, amt, col, big = false) {
  if (e.dead) return; const cat = COLCAT[col] || 'basic'; if (e.charged > 0 && S.overload) amt *= 1 + .3 * S.overload; if (e.corr > 0) amt *= 1.35 + S.corr; if (player.furyT > 0) amt *= 1.4; amt *= hitMods(e, cat, big); if (amt <= 0) return; e.punch = 1; if (e.golem) { if (golemExposed(e)) amt *= 1.5; else { amt *= e.corr > 0 ? .45 : .25; col = '#c9c2d6'; } } if (e.elite === 'blind' && !big && !(e.corr > 0)) { amt *= .45; col = '#c9c2d6'; sfx('metal'); } else sfx('ehit');
  if (NET.guest) { e.flash = .09; if (!NET.replay) num(chest(e).setY(e.T.chest + .9 * e.s), Math.round(amt), col, big || amt >= 40); return; } if (stats && state === 'play') { stats.dmg[cat] = (stats.dmg[cat] || 0) + amt; if (amt > stats.maxHit) stats.maxHit = amt; } e.hp -= amt; e.flash = .09; num(chest(e).setY(e.T.chest + .9 * e.s), Math.round(amt), col, big || amt >= 40);
  if (!e.T.boss && amt >= 12 && e.st !== 'attack' && e.st !== 'shoot' && e.frozen <= 0 && e.hitT <= 0) { e.hitT = .5; eplay(e, 'Hit_A', { once: true, force: true, speed: 1.6, fade: .05 }); e.st = 'hit'; e.stT = .32; }
  if (e.hp <= 0) killE(e);
}
function dot(e, amt, col) { if (e.dead || NET.guest) return; if (stats && state === 'play') { const cat = COLCAT[col] || 'basic'; stats.dmg[cat] = (stats.dmg[cat] || 0) + amt; } e.hp -= amt; e.dotAcc += amt; if (e.dotAcc >= 8) { num(chest(e).setY(e.T.chest + .7 * e.s), Math.round(e.dotAcc), col); e.dotAcc = 0; } if (e.hp <= 0) killE(e); }
function killE(e) {
  if (e.dead || (NET.guest && !NET.killOK)) return; if (NET.host) bcast({ t: 'kill', i: e.id }); if (stats && state === 'play') { stats.kills[e.type] = (stats.kills[e.type] || 0) + 1; if (e.elite) stats.elites++; if (e.T.boss) stats.bosses++; } e.dead = true; e.dying = 2.2; e.mixer.timeScale = 1; eplay(e, 'Death_C_Skeletons', { once: true, force: true, speed: 1.2, fade: .05 }); unfreeze(e); if (e.type === 'kobold' && e.burn > 0) koboldBoom(e);
  const c = chest(e); burst(smoke, c, e.T.boss ? 60 : 18, [.95, .9, .78], 7, .22 * e.s, 1.1, { gr: -18, up: 4, dr: .8, tile: 3, spin: 8 });
  burst(add, c, 20, C.soul, 3, .35, 1.2, { up: 2.5, gr: 1, tile: 1 }); shock(c, C.soul, 1.6 * e.s, .3, 'sphere', { a: .6 });
  score += e.T.pts; sfx('kill'); if (e.T.boss) dropRelic(e.root.position.clone().add(new V3(rand(-2, 2), 0, rand(-2, 2)))); else if (e.elite && Math.random() < .2) dropRelic(e.root.position.clone()); if (Math.random() < (e.T.boss ? 1 : .12)) for (let i = 0; i < (e.T.boss ? 5 : 1); i++) spawnCandle(e.root.position.clone().add(new V3(rand(-2, 2), 0, rand(-2, 2))));
  if (e.mark > 0) harvest(e);
  ult = Math.min(100, ult + (e.elite ? 15 : 2) * (S.ultGain || 1)); if (state === 'play') gainSouls(e.T.boss ? 40 : e.elite ? 6 : e.type === 'minion' ? 1 : 2, chest(e));
  if (e.elite) { score += e.T.pts * 2; spawnCandle(e.root.position.clone().add(new V3(rand(-1, 1), 0, rand(-1, 1)))); }
  if (e.elite === 'expl') { const p = e.root.position.clone(); tele(p, 3.6, .8, () => { const c = p.clone().setY(1); shock(c, C.fire, 4, .35, 'sphere', { a: .9 }); shock(c, C.fire, 5, .4, 'ring'); burst(add, c, 60, C.fire, 10, .55, .55, { up: 2 }); puff(c, 14, [.3, .18, .16], 4, 1.8, 1.3, { up: 2, a: .6 }); flashL(c, C.fire, 80, 18); shake += .5; sfx('boom'); decal(p, 2.4); for (const o of within(p, 3.8)) applyEl(o, 'fire', 40); hurtArea(p, 3.6, 15, 99); propsIn(p, 3.8); }); }
  if (S.vamp && state === 'play') player.hp = Math.min(player.maxHp, player.hp + 2 * S.vamp);
  if (state === 'play' && !NET.guest && !FR.on && !toSpawn.length && !enemies.some(o => !o.dead) && !e.T.boss) { if (NET.host) bcast({ t: 'clear' }); slowmo = 1; wflash = .25; pop('wavebn', 'Onda limpa!', '#8dff9a'); }
  if (e.type === 'final' && !NET.guest) setTimeout(runVictory, 2500);
  if (e.T.boss) { combo('plasma'); wflash = .8; freeze = .25; shake += 1; pop('wavebn', e.T.killMsg || (e.type === 'witch' ? 'Bruxa derrotada!' : e.type === 'golem' ? 'Golem derrotado!' : e.type === 'final' ? 'O Arauto caiu!' : 'Xerife derrotado!'), '#ffd27a'); }
}
function hurtPlayer(d, from) {
  if (player.inv > 0 || state !== 'play' || player.dead || (NET.guest && !NET.hurtOK)) return;
  if (heroKey === 'knight') { d *= .8; if (blocking) { d *= .25; hshot('Block_Hit', .3, 1.8); burst(add, player.pos.clone().setY(1.3).addScaledVector(new V3(Math.sin(yaw), 0, Math.cos(yaw)), .8), 16, C.gold, 5, .3, .3, { tile: 1 }); sfx('block'); } }
  if (runNight) d *= 1.3; player.hp -= d; player.inv = .55; hurt = 1; shake += .4; sfx('hurt'); if (S.ghostBell && player.hp > 0 && Math.random() < .3) { player.stealthT = Math.max(player.stealthT || 0, 1.5); puff(player.pos.clone().setY(.8), 24, [.55, .5, .62], 5, 2, 1.5, { up: 1, a: .8 }); samp('bell', .4); }
  burst(add, player.pos.clone().setY(1.4), 14, C.blood, 4, .25, .4, { tile: 1 }); if (H.full <= 0) hshot('Hit_A', .35, 1.6);
  if (from) { const dx = player.pos.x - from.x, dz = player.pos.z - from.z, l = Math.hypot(dx, dz) || 1; player.pos.x += dx / l * .6; player.pos.z += dz / l * .6; }
  if (player.hp <= 0) die();
}
function hurtArea(p, r, d, maxY = 1.2) {
  if (NET.guest) return;
  if (Math.hypot(player.pos.x - p.x, player.pos.z - p.z) < r && player.pos.y < maxY) hurtPlayer(d, p);
  if (NET.host) for (const rp of remotes) if (!rp.dead && Math.hypot(rp.pos.x - p.x, rp.pos.z - p.z) < r && rp.pos.y < maxY) netHurt(rp, d, p);
}
function applyEl(e, el, amt) {
  if (e.dead) return; const c = chest(e), col = EL[el] ? EL[el].hex : '#fff';
  if (e.ward && e.ward === el) { num(c.clone().setY(e.T.chest + 1), 'Imune', col); burst(add, c, 8, EL[el].col, 3, .3, .3, { tile: 1 }); return; }
  if (el === 'fire') {
    if (e.frozen > 0 || e.chill > 1) { thermal(e); return; }
    const ch = e.charged > 0, mk2 = e.mark > 0; hit(e, amt, col); if (ch) { e.charged = 0; plasma(c); } else if (!e.dead) { e.burn = e.oil > 0 ? 8 : 4.5; if (mk2) chamaSombria(e); }
  } else if (el === 'volt') {
    const b = e.burn > 0, fz = e.frozen > 0; hit(e, amt, col);
    if (b) { e.burn = 0; plasma(c); } else if (fz) shatter(e); else if (e.mark > 0 && !e.dead) relampagoNegro(e); else if (e.corr > 0 && !e.dead) eletrolise(e); else if (!e.dead) e.charged = 3.5;
  } else if (el === 'ice') {
    if (e.burn > 0) { thermal(e); return; } hit(e, e.elite === 'fogo' ? amt * 2 : amt, col); if (!e.dead) chill(e, e.elite === 'fogo' ? 2 : 1.2);
  } else if (el === 'acid') { hit(e, amt, col); if (!e.dead) e.corr = Math.max(e.corr || 0, 4); }
  else if (el === 'shadow') { hit(e, amt, col); if (!e.dead) markE(e); }
  else hit(e, amt, col);
}
function chill(e, v) { if (NET.guest || e.dead || e.frozen > 0 || e.ward === 'ice') return; e.chill += v * S.chill * (e.T.boss ? .35 : 1); if (e.chill >= 2) freezeE(e); }
function freezeE(e) {
  e.chill = 0; e.frozen = e.T.boss ? 1 + S.freezeBonus * .3 : 2.6 + S.freezeBonus; e.mixer.timeScale = 0; sfx('ice');
  if (!e.ice) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshToonMaterial({ color: '#bfe9ff', transparent: true, opacity: .55, emissive: new THREE.Color(.2, .45, .7), gradientMap: null })); m.scale.set(.8 * e.T.rad + .3, e.T.chest * 1.1, .8 * e.T.rad + .3); m.position.copy(e.root.position).setY(e.T.chest * .75); scene.add(m); outline(m, .04); e.ice = m; }
  burst(add, chest(e), 16, C.ice, 4, .3, .5, { tile: 3, spin: 6 });
}
function unfreeze(e) { e.frozen = 0; if (!e.dead) e.mixer.timeScale = 1; if (e.ice) { scene.remove(e.ice); e.ice.geometry.dispose(); e.ice.material.dispose(); e.ice = null; } }
function plasma(p) {
  combo('plasma'); burst(add, p, 90, C.plasma, 14, .55, .7, { dr: 3, tile: 0 }); burst(add, p, 30, C.white, 9, .4, .35, { tile: 1 });
  shock(p, C.plasma, 5, .45, 'sphere', { a: .9 }); shock(p, C.plasma, 7, .5, 'ring'); puff(p, 14, [.35, .2, .4], 4, 2, 1.4, { up: 1.5, a: .6 });
  flashL(p, C.plasma, 140, 26); shake += .7; freeze = Math.max(freeze, .08); sfx('boom'); decal(p, 2.6);
  propsIn(p, 4.8); for (const e of within(p, 4.8)) { hit(e, (e.T.boss ? 70 : 48) * S.comboDmg, COMBOS.plasma.c, true); const dx = e.root.position.x - p.x, dz = e.root.position.z - p.z, d = Math.hypot(dx, dz) || 1; if (!e.T.boss) e.kv.set(dx / d * 12, 0, dz / d * 12); }
}
function thermal(e) {
  const c = chest(e); combo('termico'); e.burn = 0; e.chill = 0; unfreeze(e);
  hit(e, (e.T.boss ? 80 : 60) * S.comboDmg, COMBOS.termico.c, true); puff(c, 26, [1, 1, 1], 6, 2.2, 1.6, { up: 2, a: .85 }); shock(c, C.steam, 3.5, .4, 'sphere', { a: .7 }); flashL(c, C.white, 60, 14); shake += .35; sfx('fboom');
  propsIn(c, 3.5); for (const o of within(c, 3.5)) if (o !== e) hit(o, 20, COMBOS.termico.c);
}
function shatter(e) {
  const c = chest(e); combo('estilhaco'); unfreeze(e); if (e.golem) exposeCore(e, 5); hit(e, (e.T.boss ? 50 : 40) * S.comboDmg, COMBOS.estilhaco.c, true); sfx('shatter');
  burst(add, c, 40, C.ice, 10, .45, .5, { tile: 3, spin: 10 }); shock(c, C.ice, 4, .35, 'ring');
  const ns = 8 * S.shard; for (let i = 0; i < ns; i++) { const a = i / ns * 6.283 + rand(0, .3), dir = new V3(Math.cos(a), 0, Math.sin(a)); spawnProj('shard', c.clone(), dir.multiplyScalar(26), { src: e }); }
}
function fireExplode(p, small = false) {
  const R0 = (small ? 2 : 3.4) * S.fireR, D0 = (small ? 13 : 26) * S.fireDmg, k = R0 / 3.4;
  burst(add, p, small ? 20 : 50, C.fire, 9 * k, .55, .5, { up: 2 }); burst(add, p, 24, C.ember, 12, .22, .7, { gr: -8, tile: 3 }); puff(p, 12, [.3, .18, .16], 3, 1.6, 1.3, { up: 2, a: .6 });
  shock(p, C.fire, R0, .32, 'sphere', { a: .85 }); shock(p, C.fire, R0 * 1.3, .4, 'ring'); flashL(p, C.fire, 60, 16); shake += small ? .1 : .25; sfx('fboom'); decal(p, 1.8 * k);
  let inZ = false; for (const z of zones) if (z.t > 0 && Math.hypot(z.x - p.x, z.z - p.z) < z.r + R0 * .4) { inZ = true; zoneEl(z, 'fire'); }
  for (const t of tornados) if (!t.el && t.pos.distanceTo(p) < 3.5) infuse(t, 'fire');
  propsIn(p, R0); for (const e of within(p, R0)) applyEl(e, 'fire', D0);
  if (!small) {
    if (S.fireTrail && !inZ) { const z = makeZone(p.x, p.z, 'fire', 2.2, 3.5); }
    for (let i = 0; i < 2 * S.fireSplit; i++) { const a = Math.random() * 6.283; spawnProj('fire', p.clone().setY(Math.max(1, p.y)), new V3(Math.cos(a) * 7, 8, Math.sin(a) * 7), { grav: -22, life: 2, small: true }); }
  }
}
function decal(p, r) { shock(new V3(p.x, 0, p.z), '#3a1a16', r, 7, 'decal', { a: .55, y: .05 }); }
const lightsPool = []; for (let i = 0; i < 2; i++) { const l = new THREE.PointLight(0xffffff, 0, 16, 1.6); scene.add(l); lightsPool.push(l); }
let li = 0; function flashL(p, col, int = 40, dist = 14) { if (!lightsPool[0].visible) return; const l = lightsPool[li++ % lightsPool.length]; l.position.set(p.x, p.y + 1, p.z); l.color.setRGB(col[0] / 3.4, col[1] / 3.4, col[2] / 3.4); l.intensity = int; l.distance = dist; }

/* ================= zones ================= */
function blobGeo(sd) { const g = new THREE.CircleGeometry(1, 28), pp = g.attributes.position; for (let i = 1; i < pp.count; i++) { const x = pp.getX(i), y = pp.getY(i), a = Math.atan2(y, x), k = 1 + .1 * Math.sin(a * 3 + sd) + .06 * Math.sin(a * 5 + sd * 2); pp.setXY(i, x * k, y * k); } g.rotateX(-Math.PI / 2); return g; }
const BLOBS = [0, 1, 2, 3].map(i => blobGeo(i * 1.7 + .5));
const shardG = new THREE.ConeGeometry(.22, 1, 5);
const ZLOOK = { tar: ['#1c0d26', C.tar], fire: ['#ff7a2a', C.fire], volt: ['#0e2c40', C.volt], ice: ['#cdefff', C.ice], gum: ['#16203a', [1, 1.6, 3]], acid: ['#2c5a10', C.acid], toxic: ['#5a6a10', [2, 2.6, .45]], abyss: ['#05010a', [1.3, .35, 2.8]] };
function makeZone(x, z, type, r = 3.4, t = 10) {
  const g = new THREE.Group(); g.position.set(x, .07 + zones.length * .002, z); const geo = BLOBS[Math.floor(Math.random() * 4)];
  const rimM = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }), coreM = new THREE.MeshBasicMaterial({ transparent: true, opacity: .93, depthWrite: false });
  const rim = new THREE.Mesh(geo, rimM); rim.scale.setScalar(1.1); rim.position.y = -.004; const core = new THREE.Mesh(geo, coreM); rim.renderOrder = core.renderOrder = 2; g.add(rim, core);
  const shards = new THREE.Group(); g.add(shards);
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + rand(-.2, .2), d = rand(.6, .95), m = new THREE.Mesh(shardG, toon('#d8f4ff', { rim: .8, transparent: true, opacity: .9 })); m.position.set(Math.cos(a) * d, .25, Math.sin(a) * d); m.rotation.set(rand(-.4, .4), 0, rand(-.4, .4)); m.scale.set(1, rand(.6, 1.4), 1); shards.add(m); }
  scene.add(g); const zn = { g, rimM, coreM, shards, x, z, r, t, type, arc: 0, grow: 0, drop: 0 }; setZoneLook(zn); zones.push(zn); return zn;
}
function setZoneLook(z) { const [c, rc] = ZLOOK[z.type]; z.coreM.color.set(c); z.rimM.color.setRGB(...rc); z.shards.visible = z.type === 'ice' || z.type === 'gum'; z.coreM.blending = z.type === 'fire' ? THREE.AdditiveBlending : THREE.NormalBlending; z.coreM.opacity = z.type === 'fire' ? .55 : .93; z.coreM.needsUpdate = true; }
const inZone = (z, v) => z.t > 0 && Math.hypot(v.x - z.x, v.z - z.z) < z.r;
function randIn(z) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * z.r * .9; return new V3(z.x + Math.cos(a) * r, .15, z.z + Math.sin(a) * r); }
function zoneEl(z, el) {
  const c = new V3(z.x, .4, z.z);
  if (z.type === 'tar') {
    if (el === 'fire') { z.type = 'fire'; z.combo = true; z.t = 6.5; z.r = Math.min(6.2, z.r * 1.2); combo('inferno'); flashL(c, C.fire, 100, 24); shake += .4; freeze = Math.max(freeze, .05); burst(add, c, 110, C.fire, 10, .6, .9, { up: 5, flat: .5, gr: 2, jit: z.r * .6 }); shock(c, C.fire, z.r * 1.4, .5, 'ring'); sfx('fboom'); }
    else if (el === 'volt') { z.type = 'volt'; z.t = 5; z.arc = 0; combo('campo'); flashL(c, C.volt, 100, 24); shake += .35; burst(add, c, 70, C.volt, 10, .35, .5, { up: 3, flat: .4, jit: z.r * .6, tile: 1 }); for (const e of enemies) if (alive(e) && inZone(z, e.root.position)) { e.stun = 1.8; e.charged = 3; } }
    else if (el === 'shadow') { z.type = 'abyss'; z.t = 4; z.combo = true; combo('abismo'); sfx('roar'); burst(add, c, 60, C.shadow, 8, .5, .8, { up: 2, jit: z.r * .5, tile: 1 }); shock(c, C.shadow, z.r * 1.5, .5, 'ring'); }
    else if (el === 'ice') { z.type = 'gum'; z.t = 6; combo('congelado'); sfx('ice'); burst(add, c, 50, C.ice, 8, .4, .6, { tile: 3, jit: z.r * .6, spin: 6 }); shock(c, C.ice, z.r * 1.3, .45, 'ring'); }
  } else if (z.type === 'ice') {
    if (el === 'fire') { combo('vapor'); z.t = 0; puff(c, 40, [1, 1, 1], 6, 2.6, 1.8, { up: 2.5, jit: z.r * .6, a: .9 }); shock(c, C.steam, z.r * 1.5, .5, 'sphere', { a: .5 }); sfx('fboom'); for (const e of enemies) if (alive(e) && Math.hypot(e.root.position.x - z.x, e.root.position.z - z.z) < z.r + .5) { if (e.frozen > 0) thermal(e); else hit(e, 40 * S.comboDmg, COMBOS.vapor.c, true); } }
    else if (el === 'volt') { for (const e of enemies) if (alive(e) && inZone(z, e.root.position) && e.frozen > 0) shatter(e); }
  } else if (z.type === 'acid') {
    if (el === 'fire') { z.type = 'toxic'; z.t = 6; z.r = Math.min(7, z.r * 1.4); z.combo = true; combo('fumaca'); sfx('fboom'); puff(c, 40, [.75, .9, .2], 6, 2.6, 2, { up: 1.5, jit: z.r * .6, a: .7 }); shock(c, [2, 2.6, .4], z.r * 1.3, .5, 'ring'); }
    else if (el === 'ice') { combo('cristais'); z.t = 0; sfx('shatter'); shock(c, C.acid, z.r * 1.4, .45, 'ring'); for (let i = 0; i < 14; i++) { const q = randIn(z); burst(add, q.setY(.4), 6, C.acid, 6, .4, .5, { up: 6, tile: 3 }); } for (const e of enemies) if (alive(e) && Math.hypot(e.root.position.x - z.x, e.root.position.z - z.z) < z.r + .5) { hit(e, 38 * S.comboDmg, COMBOS.cristais.c, true); if (!e.dead) { chill(e, 1.6); e.corr = 5; } } }
  } else if (z.type === 'gum' && el === 'fire') { z.type = 'fire'; z.t = 6; combo('inferno'); burst(add, c, 80, C.fire, 9, .55, .8, { up: 4, jit: z.r * .6 }); }
  else if (z.type === 'rift') riftEl(z, el, c);
  else if (z.type === 'fire' && el === 'ice') { combo('vapor'); z.t = 0; puff(c, 36, [1, 1, 1], 6, 2.4, 1.6, { up: 2.5, jit: z.r * .6 }); for (const e of enemies) if (alive(e) && inZone({ ...z, t: 1 }, e.root.position)) hit(e, 35, COMBOS.vapor.c, true); }
  setZoneLook(z);
}
function updZones(dt) {
  for (let i = zones.length - 1; i >= 0; i--) {
    const z = zones[i]; z.t -= dt; z.grow = Math.min(1, z.grow + dt * 6); const fade = z.t < .5 ? Math.max(0, z.t / .5) : 1;
    z.g.scale.setScalar(z.r * (.3 + .7 * easeOut(z.grow)) * (.4 + .6 * fade));
    const inside = enemies.filter(e => alive(e) && !(e.root.position.y > 2.5) && inZone(z, e.root.position));
    if (z.type === 'tar') { const k = .5 + .15 * Math.sin(time * 3 + z.x); z.rimM.color.setRGB(C.tar[0] * k, C.tar[1] * k, C.tar[2] * k); if (Math.random() < dt * 4 * z.r) { const q = randIn(z); add.emit(q.x, .15, q.z, 0, rand(.3, .8), 0, C.tar, .25, .6, { tile: 0, a: .8 }); } inside.forEach(e => { e.oil = Math.max(e.oil, 1); if (S.tarRoot && !e.tarHit) { e.tarHit = true; e.root2 = 1; burst(add, chest(e), 10, C.tar, 3, .3, .4); } }); }
    else if (z.type === 'fire') {
      const fl = .8 + .3 * Math.sin(time * 20 + z.x) * Math.sin(time * 13); z.rimM.color.setRGB(3 * fl, 1.2 * fl, .3); z.coreM.color.setRGB(1 * fl, .32 * fl, .05);
      const n = Math.ceil(z.r * z.r * 14 * dt + Math.random()); for (let k = 0; k < n; k++) { const q = randIn(z); add.emit(q.x, .2, q.z, rand(-.3, .3), rand(2.5, 5), rand(-.3, .3), Math.random() < .5 ? C.fire : C.ember, rand(.5, 1), rand(.4, .8), { gr: 1.5, dr: 1.2, a: .8, tile: Math.random() < .3 ? 3 : 0, grow: .1 }); }
      if (Math.random() < dt * 8) { const q = randIn(z); smoke.emit(q.x, 2, q.z, rand(-.2, .2), rand(1.5, 2.5), rand(-.2, .2), [.25, .15, .14], rand(1.2, 2), rand(1.2, 2), { tile: 2, a: .5, grow: 2, dr: .6 }); }
      inside.forEach(e => { if (e.ward === 'fire') return; e.burn = Math.max(e.burn, 1.5); dot(e, 14 * dt * (z.combo ? S.comboDmg : 1), EL.fire.hex); if (!e.dead && e.charged > 0) { e.charged = 0; plasma(chest(e)); } if (!e.dead && e.frozen > 0) thermal(e); });
    } else if (z.type === 'volt') {
      const fl = Math.random() < .5 ? 1 : .35; z.coreM.color.setRGB(.05, .22 * fl + .08, .36 * fl + .12); z.rimM.color.setRGB(C.volt[0] * fl, C.volt[1] * fl, C.volt[2] * fl); z.arc -= dt;
      if (Math.random() < dt * 25) { const q = randIn(z); add.emit(q.x, .2, q.z, rand(-1, 1), rand(1, 3), rand(-1, 1), C.volt, .25, .25, { dr: 3, tile: 1 }); }
      if (z.arc <= 0) { z.arc = .35; for (const e of inside) { if (e.ward === 'volt') continue; bolt(randIn(z), chest(e), .12, C.volt, 3); hit(e, 9, EL.volt.hex); if (!e.dead) { e.stun = Math.max(e.stun, .5); e.charged = Math.max(e.charged, 1.5); } } if (!inside.length) bolt(randIn(z), randIn(z), .1, C.volt, 2.5); sfx('zap'); }
    } else if (z.type === 'ice') {
      z.rimM.color.setRGB(...C.ice); if (Math.random() < dt * 6 * z.r) { const q = randIn(z); add.emit(q.x, .2, q.z, 0, rand(.3, 1), 0, C.ice, .2, .8, { tile: 1, a: .8 }); }
      inside.forEach(e => chill(e, 1.4 * dt));
    } else if (z.type === 'gum') { z.rimM.color.setRGB(.8, 1.4, 2.8); inside.forEach(e => { e.root2 = .3; }); }
    else if (z.type === 'acid') { const k = .5 + .15 * Math.sin(time * 4 + z.x); z.rimM.color.setRGB(C.acid[0] * k, C.acid[1] * k, C.acid[2] * k); if (Math.random() < dt * 5 * z.r) { const q = randIn(z); add.emit(q.x, .15, q.z, 0, rand(.4, 1), 0, C.acid, .3, .6, { a: .8 }); } inside.forEach(e => { e.corr = Math.max(e.corr || 0, 1.5); dot(e, 6 * dt, EL.acid.hex); }); }
    else if (z.type === 'toxic') { if (Math.random() < dt * 14) { const q = randIn(z); smoke.emit(q.x, rand(.3, 1.6), q.z, rand(-.3, .3), rand(.2, .6), rand(-.3, .3), [.65, .8, .18], rand(1.2, 2.2), rand(1.2, 2), { tile: 2, a: .28, grow: 1.6, dr: .6 }); } inside.forEach(e => { e.corr = Math.max(e.corr || 0, 2); e.root2 = Math.max(e.root2, .05); dot(e, 18 * dt * S.comboDmg, COMBOS.fumaca.c); }); }
    else if (z.type === 'abyss') {
      z.g.rotation.y += dt * 3; for (let k = 0; k < 3; k++) { const a = Math.random() * 6.283, rr = z.r * rand(.6, 1.1); add.emit(z.x + Math.cos(a) * rr, rand(.2, 1.5), z.z + Math.sin(a) * rr, -Math.cos(a) * 6, .5, -Math.sin(a) * 6, C.shadow, .35, .5, { a: .8, tile: 1 }); }
      for (const e of enemies) { if (!alive(e) || e.T.boss) continue; const dx = z.x - e.root.position.x, dz = z.z - e.root.position.z, d = Math.hypot(dx, dz); if (d < z.r * 2) { e.kv.x += dx / (d || 1) * 30 * dt; e.kv.z += dz / (d || 1) * 30 * dt; if (d < z.r) dot(e, 10 * dt, COMBOS.abismo.c); } }
      if (z.t <= dt) { const p = new V3(z.x, .6, z.z); shock(p, C.shadow, z.r * 1.6, .5, 'sphere', { a: .8 }); burst(add, p, 80, C.shadow, 12, .5, .7, { tile: 1 }); flashL(p, C.shadow, 100, 22); shake += .6; sfx('boom'); for (const e of within(p, z.r + 1)) { hit(e, 45 * S.comboDmg, COMBOS.abismo.c, true); if (!e.dead) markE(e); } }
    }
    if (z.type === 'rift' || z.type === 'lava') updZoneExtra(z, dt, inside);
    if (z.t <= 0) { scene.remove(z.g); z.rimM.dispose(); z.coreM.dispose(); z.shards.children.forEach(s => s.material.dispose()); zones.splice(i, 1); }
  }
}
function landBlob(pos, el) {
  const c = pos.clone().setY(.2);
  if (el === 'tar') {
    sfx('splat'); puff(c, 14, [.12, .06, .16], 5, .7, .7, { up: 3, gr: -10, a: 1 }); burst(add, c, 14, C.tar, 4, .3, .5, { up: 2 });
    const ex = zones.find(z => inZone(z, pos));
    if (ex && ex.type === 'rift') { zoneEl(ex, 'tar'); return; }
    if (ex) { if (ex.type === 'fire') { ex.t = Math.max(ex.t, 4) + 3; ex.r = Math.min(6.5, ex.r + .6); num(c, 'Combustível!', EL.fire.hex, true); burst(add, c, 40, C.fire, 7, .6, .6, { up: 4 }); } else if (ex.type === 'ice') zoneEl(ex, 'tar'); else { ex.t = Math.max(ex.t, 4) + 5; ex.r = Math.min(5.5, ex.r + .5); } if (ex.type !== 'ice') return; }
    makeZone(pos.x, pos.z, 'tar', 3.4 * S.tarSize, 10 * S.tarSize);
    for (const t of tornados) if (!t.el && t.pos.distanceTo(pos) < 4) infuse(t, 'tar');
  } else if (el === 'acid') {
    sfx('splat'); samp('glass', .3, 1.6); burst(add, c, 24, C.acid, 5, .35, .6, { up: 3 }); puff(c, 8, [.5, .8, .15], 4, .9, .7, { up: 1.5, a: .6 });
    for (const e of within(pos, 3.2 * S.acidSize)) applyEl(e, 'acid', 10);
    for (const t of tornados) if (!t.el && t.pos.distanceTo(pos) < 4) infuse(t, 'acid');
    const ex = zones.find(z => inZone(z, pos) && (z.type === 'fire' || z.type === 'ice'));
    if (ex) { if (ex.type === 'fire') { ex.type = 'acid'; setZoneLook(ex); zoneEl(ex, 'fire'); } else { const z2 = makeZone(pos.x, pos.z, 'acid', 3.2, 8); zoneEl(z2, 'ice'); ex.t = 0; } return; }
    makeZone(pos.x, pos.z, 'acid', 3.2 * S.acidSize, 8 * S.acidSize);
  } else {
    sfx('ice'); burst(add, c, 30, C.ice, 7, .4, .6, { up: 3, tile: 3, spin: 8 }); shock(c, C.ice, 4, .4, 'ring'); puff(c, 10, [.85, .95, 1], 4, 1.2, 1, { up: 1.5, a: .7 });
    let used = false; for (const z of zones) if (inZone(z, pos) && (z.type === 'tar' || z.type === 'fire' || z.type === 'acid' || z.type === 'rift')) { zoneEl(z, 'ice'); used = true; }
    for (const t of tornados) if (!t.el && t.pos.distanceTo(pos) < 4) infuse(t, 'ice');
    for (const e of within(pos, 3.6)) applyEl(e, 'ice', 14);
    if (!used) makeZone(pos.x, pos.z, 'ice', 3.6, 7);
  }
}


/* ---------- Ácido e Sombra ---------- */
function markE(e) { if (e.dead) return; const first = !(e.mark > 0); e.mark = 8; if (first) burst(add, chest(e).setY(e.T.chest + 1), 10, C.shadow, 3, .3, .5, { tile: 1 }); }
function harvest(e) {
  const p = chest(e); setTimeout(() => {
    shock(p, C.shadow, 3.4, .35, 'sphere', { a: .7 }); burst(add, p, 40, C.shadow, 8, .4, .6, { tile: 1 }); burst(add, p, 12, [.6, 2, 2.8], 4, .3, .8, { up: 3, tile: 1 }); sfx('zap'); samp('phaser', .35, .7);
    if (state === 'play') { gainSouls(2); player.hp = Math.min(player.maxHp, player.hp + 3); }
    for (const o of within(p, 3.4)) { hit(o, 30 * S.markDmg, EL.shadow.hex); if (!o.dead && !(o.mark > 0)) { o.mark = 5; } }
    propsIn(p, 3.4);
  }, 120);
}
function eletrolise(e) {
  combo('eletrolise'); const c = chest(e); hit(e, 40 * S.comboDmg, COMBOS.eletrolise.c, true); burst(add, c, 30, [.6, 2.8, 2], 8, .35, .4, { tile: 1 });
  for (const o of enemies) if (o !== e && alive(o) && o.corr > 0 && o.root.position.distanceTo(e.root.position) < 15) { bolt(c, chest(o), .25, [.6, 2.8, 2], 4); hit(o, 30 * S.comboDmg, COMBOS.eletrolise.c, true); }
}
function relampagoNegro(e) {
  combo('relampago'); const c = chest(e); wflash = Math.max(wflash, .2); hit(e, 30 * S.comboDmg, COMBOS.relampago.c, true);
  for (const o of enemies) if (o !== e && alive(o) && o.mark > 0) { bolt(c, chest(o), .3, C.shadow, 5); bolt(chest(o).add(new V3(rand(-2, 2), 24, rand(-2, 2))), chest(o), .25, C.shadow, 4); hit(o, 30 * S.comboDmg, COMBOS.relampago.c, true); }
}
function chamaSombria(e) {
  combo('chama'); e.shadowFire = 5; burst(add, chest(e), 30, C.shadow, 6, .5, .6, { up: 2 });
  for (const o of within(e.root.position, 4.5)) if (o !== e) { markE(o); o.burn = Math.max(o.burn, 3); o.shadowFire = 3; bolt(chest(e), chest(o), .15, C.shadow, 2.5); }
}
function shadowBurst(p, split = true) {
  const g = new V3(p.x, Math.max(.3, p.y), p.z); shock(g, C.shadow, 3, .35, 'sphere', { a: .6 }); burst(add, g, 30, C.shadow, 6, .4, .5, { tile: 1 }); sfx('zap');
  for (const z of zones) if (z.t > 0 && z.type === 'tar' && Math.hypot(z.x - g.x, z.z - g.z) < z.r + 1) zoneEl(z, 'shadow');
  for (const t of tornados) if (!t.el && t.pos.distanceTo(new V3(g.x, 0, g.z)) < 3.5) infuse(t, 'shadow');
  for (const e of within(g, 3)) applyEl(e, 'shadow', 14);
}
