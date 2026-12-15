/* Poeira Arcana — Supergolpe e objetos interativos.
   Script clássico: compartilha o escopo global com os demais arquivos de js/ (ordem definida em js/boot.js). */
/* ---------- supergolpe: chuva arcana ---------- */
function ultimate(kind) {
  if (ult < 100 || player.dead) return; kind = kind || myUltKind(); if (kind !== 'chuva' && HULT[heroKey] && HULT[heroKey].id === kind) { ult = 0; player.fireT = 1.5; heroUlt(kind); return; } ult = 0; player.fireT = 1.5; hshot('Spellcast_Raise', .9, 1.3);
  const T = aim.point.clone().setY(0), off = T.clone().sub(player.pos); if (off.length() > 24) T.copy(player.pos).add(off.setLength(24)).setY(0);
  pop('combo', 'Chuva Arcana!', '#ffd27a'); wflash = .45; shake += .6; sfx('roar'); flashL(player.pos.clone().setY(3), C.gold, 120, 30);
  burst(add, handLPos(), 60, C.gold, 9, .5, .8, { up: 6, tile: 1 }); shock(player.pos.clone(), C.gold, 6, .5, 'ring');
  for (let i = 0; i < 18; i++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * 11; meteorQ.push({ t: .25 + i * .16, x: T.x + Math.cos(a) * r, z: T.z + Math.sin(a) * r, el: ['fire', 'volt', 'ice'][i % 3] }); }
}
function updMeteors(dt) {
  for (let i = meteorQ.length - 1; i >= 0; i--) {
    const m = meteorQ[i]; m.t -= dt; if (m.t > 0) continue; meteorQ.splice(i, 1);
    const land = new V3(m.x, 0, m.z), from = land.clone().add(new V3(rand(-6, 6), 38, rand(-6, 6))), tf = .7;
    tele(land, 2.6, tf, () => { }); spawnProj('meteor', from, land.clone().sub(from).divideScalar(tf), { el: m.el, life: 2 });
  }
}
function meteorExplode(p, el) {
  const col = EL[el].col; shock(p, col, 3.6, .3, 'sphere', { a: .45 }); shock(p, col, 5.5, .45, 'ring'); burst(add, p, 28, col, 10, .45, .5, { up: 3, tile: el === 'ice' ? 3 : 0 }); burst(add, p, 20, C.gold, 8, .3, .5, { tile: 1 });
  puff(p, 10, el === 'ice' ? [.9, .95, 1] : [.3, .18, .16], 4, 1.6, 1.2, { up: 2, a: .6 }); flashL(p, col, 70, 16); shake += .3; sfx(el === 'volt' ? 'volt' : el === 'ice' ? 'shatter' : 'fboom'); decal(p, 2);
  for (const z of zones) if (z.t > 0 && Math.hypot(z.x - p.x, z.z - p.z) < z.r + 1.5) zoneEl(z, el);
  for (const t of tornados) if (!t.el && t.pos.distanceTo(new V3(p.x, 0, p.z)) < 4) infuse(t, el);
  propsIn(p, 4); for (const e of within(p, 4)) applyEl(e, el, 38);
}

/* ---------- objetos interativos ---------- */
const PROPDEF = { tnt: { el: 'fire', w: .35 }, oil: { el: 'tar', w: .25 }, storm: { el: 'volt', w: .2 }, frost: { el: 'ice', w: .2 } };
const TNTTEX = canvasTex(128, 64, (x, w, h) => { x.fillStyle = '#ffd23f'; x.fillRect(0, 0, w, h); x.fillStyle = '#2b1424'; x.font = 'bold 44px Impact, "Lilita One", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('TNT', w / 2, h / 2 + 2); });
function makeProp(type, x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rand(0, 6.28); let fx = null;
  if (type === 'tnt' || type === 'oil') {
    const body = toon(type === 'tnt' ? '#d8382e' : '#3a1d4a'), band = toon('#2b2230');
    mk(new THREE.CylinderGeometry(.5, .45, 1.15, 14), body, g, 0, .58, 0); [.18, .98].forEach(y => mk(new THREE.CylinderGeometry(.52, .52, .1, 14), band, g, 0, y, 0, { ol: false }));
    if (type === 'tnt') { const lab = new THREE.Mesh(new THREE.PlaneGeometry(.62, .32), new THREE.MeshBasicMaterial({ map: TNTTEX })); lab.position.set(0, .6, .5); g.add(lab); const l2 = lab.clone(); l2.position.z = -.5; l2.rotation.y = Math.PI; g.add(l2); mk(new THREE.CylinderGeometry(.03, .03, .35, 5), band, g, .15, 1.3, 0, { rz: .4, ol: false }); fx = glowSprite([3, 1.8, .5], .7); fx.position.set(.22, 1.48, 0); g.add(fx); }
    else { for (let i = 0; i < 4; i++) mk(new THREE.SphereGeometry(.12, 8, 6), toon('#6a2f86', { rim: .9 }), g, Math.cos(i * 1.6) * .5, rand(.3, 1), Math.sin(i * 1.6) * .5, { s: [1, 1.6, 1], ol: .02 }); fx = glowSprite([1.2, .3, 2], 1.8); fx.position.y = .6; fx.material.opacity = .5; g.add(fx); }
  } else if (type === 'storm') {
    mk(new THREE.CylinderGeometry(.55, .7, .5, 7), toon('#6a5a80'), g, 0, .25, 0); const cr = new THREE.Mesh(new THREE.OctahedronGeometry(.45), new THREE.MeshBasicMaterial({ color: HDR(.9, 2.4, 3.4) })); cr.position.y = 1.2; cr.scale.y = 1.5; outline(cr, .04); g.add(cr); g.userData.cr = cr;
    fx = glowSprite([.6, 1.6, 2.6], 2.2); fx.position.y = 1.2; g.add(fx);
  } else {
    const ice = toon('#cfefff', { rim: .9, transparent: true, opacity: .92 }); mk(new THREE.CylinderGeometry(.5, .6, .35, 7), toon('#7f9ab8'), g, 0, .17, 0);
    [[0, 1, .9], [.3, .75, .65], [-.28, .7, .6]].forEach(([a, h, s2], i) => mk(new THREE.ConeGeometry(.22 * s2 + .08, h * 1.6, 6), ice, g, a, .35 + h * .8, i ? .15 : 0, { rz: -a * .7 }));
    fx = glowSprite([1, 2, 3], 2); fx.position.y = 1; fx.material.opacity = .5; g.add(fx);
  }
  g.scale.setScalar(.01); scene.add(g); const col = { x, z, r: .75 }; colliders.push(col);
  puff(new V3(x, .3, z), 8, [.95, .75, .55], 3, .8, .6, { up: 1 });
  props.push({ type, g, x, z, col, fx, dead: false, grow: 0 });
}
function placeProps() {
  if (NET.guest) return;
  let alive = props.filter(p => !p.dead).length, tries = 0;
  while (alive < (FR.on ? 16 : daily ? daily.props : 6) && tries++ < 200) {
    const a = Math.random() * 6.283, d = rand(8, arenaR - 5), x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (Math.hypot(x - player.pos.x, z - player.pos.z) < 6) continue; if (colliders.some(c => Math.hypot(c.x - x, c.z - z) < c.r + 1.6)) continue;
    let r = Math.random(), type = 'tnt'; for (const k in PROPDEF) { r -= PROPDEF[k].w; if (r <= 0) { type = k; break; } }
    makeProp(type, x, z); alive++;
  }
  if (NET.host) bcast({ t: 'props', l: props.filter(p => !p.dead).map(p => [p.type, r2(p.x), r2(p.z)]) });
}
function propsIn(p, r) { for (const pr of props) if (!pr.dead && Math.hypot(pr.x - p.x, pr.z - p.z) < r + .5) triggerProp(pr, .12); }
function triggerProp(pr, delay = 0) {
  if (pr.dead) return; pr.dead = true; propQ.push({ pr, t: delay }); if (NET.host) bcast({ t: 'prop', x: r2(pr.x), z: r2(pr.z), d: delay });
}
function blowProp(pr) {
  scene.remove(pr.g); const i = colliders.indexOf(pr.col); if (i >= 0) colliders.splice(i, 1);
  const p = new V3(pr.x, .7, pr.z), g0 = new V3(pr.x, 0, pr.z);
  burst(smoke, p, 14, pr.type === 'tnt' ? [.55, .2, .15] : pr.type === 'oil' ? [.2, .08, .25] : [.75, .85, .95], 7, .25, .9, { gr: -16, up: 4, tile: 3, spin: 8 });
  if (pr.type === 'tnt') {
    num(p.clone().setY(2), 'BUM!', '#ffb04a', true); shock(p, C.fire, 4.6, .4, 'sphere', { a: .95 }); shock(p, C.fire, 6.5, .5, 'ring'); burst(add, p, 80, C.fire, 13, .6, .6, { up: 3 }); burst(add, p, 30, C.ember, 15, .25, .8, { gr: -8, tile: 3 });
    puff(p, 18, [.3, .18, .16], 5, 2.2, 1.6, { up: 2.5, a: .7 }); flashL(p, C.fire, 120, 22); shake += .6; freeze = Math.max(freeze, .05); sfx('boom'); decal(g0, 2.8);
    for (const z of zones) if (z.t > 0 && Math.hypot(z.x - p.x, z.z - p.z) < z.r + 2) zoneEl(z, 'fire');
    for (const e of within(g0, 4.6 + (2.2))) if (e.golem) exposeCore(e, 4);
    for (const e of within(g0, 4.6)) { applyEl(e, 'fire', 45); if (!e.dead && !e.T.boss) { const dx = e.root.position.x - p.x, dz = e.root.position.z - p.z, d = Math.hypot(dx, dz) || 1; e.kv.set(dx / d * 13, 0, dz / d * 13); } }
    hurtArea(p, 3, 12, 99); propsIn(g0, 4.6);
  } else if (pr.type === 'oil') {
    sfx('splat'); puff(p, 20, [.15, .06, .2], 6, 1, .9, { up: 4, gr: -10 }); burst(add, p, 24, C.tar, 6, .35, .6, { up: 3 });
    const ex = zones.find(z => inZone(z, g0)); if (ex && ex.type === 'fire') { ex.t += 4; ex.r = Math.min(7, ex.r + 1); } else makeZone(pr.x, pr.z, 'tar', 4.4 * S.tarSize, 12);
  } else if (pr.type === 'storm') {
    sfx('volt'); shock(p, C.volt, 3, .3, 'sphere', { a: .8 }); flashL(p, C.volt, 100, 24); wflash = Math.max(wflash, .15); shake += .3; burst(add, p, 40, C.volt, 10, .35, .4, { tile: 1 });
    const ts = enemies.filter(e => alive(e) && Math.hypot(e.root.position.x - p.x, e.root.position.z - p.z) < 12).slice(0, 6);
    ts.forEach(e => { bolt(p.clone().setY(1.4), chest(e), .3, C.volt, 5); applyEl(e, 'volt', 28); });
    for (const z of zones) if (Math.hypot(z.x - p.x, z.z - p.z) < z.r + 3) zoneEl(z, 'volt'); propsIn(g0, 4);
  } else {
    sfx('shatter'); shock(p, C.ice, 4.5, .4, 'ring'); burst(add, p, 50, C.ice, 9, .4, .6, { tile: 3, spin: 8, up: 3 }); puff(p, 12, [.9, .95, 1], 5, 1.4, 1.2, { up: 2, a: .8 });
    let used = false; for (const z of zones) if (Math.hypot(z.x - p.x, z.z - p.z) < z.r + 1.5 && (z.type === 'tar' || z.type === 'fire')) { zoneEl(z, 'ice'); used = true; }
    if (!used) makeZone(pr.x, pr.z, 'ice', 4.4, 8); for (const e of within(g0, 4.5)) { applyEl(e, 'ice', 18); chill(e, .9); }
  }
}
function updProps(dt) {
  for (let i = propQ.length - 1; i >= 0; i--) { const q = propQ[i]; q.t -= dt; if (q.t <= 0) { propQ.splice(i, 1); blowProp(q.pr); } }
  for (let i = props.length - 1; i >= 0; i--) {
    const pr = props[i]; if (pr.dead) { if (!propQ.some(q => q.pr === pr)) props.splice(i, 1); continue; }
    pr.grow = Math.min(1, pr.grow + dt * 3); pr.g.scale.setScalar(easeOut(pr.grow) * (1 + Math.sin(time * 3 + pr.x) * .02));
    if (pr.type === 'tnt') pr.fx.material.opacity = .6 + Math.random() * .4;
    if (pr.type === 'storm') { pr.g.userData.cr.rotation.y += dt * 2; pr.g.userData.cr.position.y = 1.2 + Math.sin(time * 2 + pr.x) * .12; if (Math.random() < dt * 6) add.emit(pr.x + rand(-.5, .5), rand(.8, 1.8), pr.z + rand(-.5, .5), rand(-1, 1), rand(-1, 1), rand(-1, 1), C.volt, .2, .2, { tile: 1, dr: 3 }); }
    if (pr.type === 'tnt' && Math.random() < dt * 8) { const w = pr.fx.getWorldPosition(new V3()); add.emit(w.x, w.y, w.z, rand(-.5, .5), rand(.5, 1.2), rand(-.5, .5), C.gold, .12, .3, { tile: 1 }); }
  }
}
