/* Poeira Arcana — magias e movimentos no estilo MMORPG
   - Ao lançar um feitiço: círculo rúnico girando aos pés de quem lança e barra de conjuração com o nome do feitiço.
   - Magias inimigas viram projéteis de verdade: "Seta Sombria" (chama roxa) dos cultistas e "Olhar Petrificante"
     (chama verde) da Medusa, com rastro de fumaça e impacto queimado — sem bolinha branca brilhando.
     Conjuradores inimigos também mostram o círculo rúnico ao lançar.
   - Movimento: esquiva lateral de verdade (Dodge_Left/Right) mantendo o rosto para a frente, rolamento para a frente,
     corrida (Sprint) depois de um tempo correndo reto, corpo inclinando nas curvas e nos passos laterais,
     reações a golpes (peito, cabeça, empurrão nos golpes fortes) e olhar em volta quando parado.
   Script clássico: compartilha o escopo global com os demais arquivos de js/ (ordem definida em js/boot.js). */

const MAG = { circles: [], barT: 0, barDur: 0, idleT: 0, lean: 0, tilt: 0, prevYaw: 0, runT: 0, sprint: false, nextPal: null };

/* ---------- círculo rúnico ---------- */
const MAG_RUNE_TEX = (() => {
  const t = canvasTex(512, 512, (c, w) => {
    const R = w / 2; c.translate(R, R); c.strokeStyle = '#fff'; c.fillStyle = '#fff'; c.lineCap = 'round'; c.shadowColor = '#fff'; c.shadowBlur = 10;
    const ring = (r, lw, a = 1) => { c.globalAlpha = a; c.lineWidth = lw; c.beginPath(); c.arc(0, 0, r, 0, 6.2832); c.stroke(); };
    ring(240, 7); ring(222, 3); ring(150, 4); ring(132, 2, .7); ring(46, 3, .8);
    /* runas entre os dois aros de fora */
    c.globalAlpha = .95; c.lineWidth = 4;
    for (let i = 0; i < 24; i++) {
      c.save(); c.rotate(i / 24 * 6.2832); c.translate(0, -186);
      const g = [[[-9, -16], [-9, 16]], [[-9, -16], [9, -4]], [[9, -16], [9, 16]], [[-9, 0], [9, 0]], [[-9, 16], [9, -16]], [[0, -16], [0, 16]], [[-9, -8], [0, 0], [9, -8]], [[-9, 8], [0, 16], [9, 8]]];
      for (let k = 0; k < 3; k++) { const s = g[(i * 5 + k * 3) % g.length]; c.beginPath(); c.moveTo(...s[0]); for (let q = 1; q < s.length; q++) c.lineTo(...s[q]); c.stroke(); }
      c.restore();
    }
    /* estrela de seis pontas e triângulos internos */
    c.globalAlpha = .9; c.lineWidth = 4;
    for (const off of [0, Math.PI / 3]) { c.beginPath(); for (let i = 0; i <= 3; i++) { const a = off + i / 3 * 6.2832 - Math.PI / 2; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 150, Math.sin(a) * 150); } c.stroke(); }
    c.lineWidth = 2; c.globalAlpha = .6; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832; c.beginPath(); c.moveTo(Math.cos(a) * 46, Math.sin(a) * 46); c.lineTo(Math.cos(a) * 132, Math.sin(a) * 132); c.stroke(); }
    c.globalAlpha = 1; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832 - Math.PI / 2; c.beginPath(); c.arc(Math.cos(a) * 150, Math.sin(a) * 150, 9, 0, 6.2832); c.fill(); }
  });
  t.colorSpace = THREE.NoColorSpace; return t;
})();
const MAG_RUNE_GEO = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
/* cor do elemento sem estourar para o branco no bloom */
const magTint = c => { const m = Math.max(...c, .001), k = Math.min(1.25, 1.6 / m); return [c[0] * k, c[1] * k, c[2] * k]; };
function magCircle(pos, col, size = 2.6, life = .9, follow = null) {
  const m = new THREE.Mesh(MAG_RUNE_GEO, new THREE.MeshBasicMaterial({ map: MAG_RUNE_TEX, color: new THREE.Color(...magTint(col)), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.renderOrder = 2; m.position.set(pos.x, .05, pos.z); m.userData.noBake = true; scene.add(m);
  MAG.circles.push({ m, t: 0, life, size, follow, spin: Math.random() < .5 ? 1 : -1 });
}
function magCircles(dt) {
  for (let i = MAG.circles.length - 1; i >= 0; i--) {
    const C = MAG.circles[i]; C.t += dt; const u = C.t / C.life;
    if (u >= 1) { scene.remove(C.m); C.m.material.dispose(); MAG.circles.splice(i, 1); continue; }
    if (C.follow) C.m.position.set(C.follow.x, .05, C.follow.z);
    const grow = 1 - Math.pow(1 - Math.min(1, u * 3), 3); C.m.scale.setScalar(C.size * (.55 + .45 * grow)); C.m.rotation.y += dt * 1.6 * C.spin;
    C.m.material.opacity = Math.min(1, u * 6) * (1 - Math.max(0, (u - .55) / .45)) * .9;
  }
}

/* ---------- barra de conjuração ---------- */
const MAG_BAR = (() => {
  const d = document.createElement('div'); d.id = 'mag-cast'; d.innerHTML = '<i></i><b></b><div class="bar"><span></span></div>';
  (document.getElementById('hud') || document.body).appendChild(d); return d;
})();
function magBar(name, hex, dur = .45) {
  if (NET.replay) return; MAG_BAR.querySelector('b').textContent = name; MAG_BAR.style.setProperty('--c', hex || '#ffd27a');
  MAG.barT = 0; MAG.barDur = dur; MAG_BAR.classList.add('on'); MAG_BAR.classList.remove('done');
}
function magBarFrame(dt) {
  if (!MAG_BAR.classList.contains('on')) return; MAG.barT += dt; const u = Math.min(1, MAG.barT / MAG.barDur);
  MAG_BAR.querySelector('span').style.width = (u * 100).toFixed(1) + '%';
  if (u >= 1 && !MAG_BAR.classList.contains('done')) MAG_BAR.classList.add('done');
  if (MAG.barT > MAG.barDur + .5) MAG_BAR.classList.remove('on', 'done');
}

/* feitiços do herói: círculo aos pés + barra com o nome */
{
  const _c = cast;
  cast = function (el) {
    const c0 = cd[el], oh = ownerH(); const r = _c.apply(this, arguments);
    if (cd[el] !== c0 && EL[el]) { const p = oh && oh.root ? oh.root.position : player.pos; magCircle(p, EL[el].col, el === 'wind' ? 3.2 : 2.6, .9, NET.replay ? null : player.pos); magBar(EL[el].name, EL[el].hex, .4); }
    return r;
  };
  const _w = castWS;
  castWS = function (id) {
    const c0 = cd[id], oh = ownerH(); const r = _w.apply(this, arguments); const P = WSP[id];
    if (P && cd[id] !== c0) { const p = oh && oh.root ? oh.root.position : player.pos; magCircle(p, P.c || [2, 1.6, .8], 3.4, 1.1, NET.replay ? null : player.pos); magBar(P.n, P.hex, .55); }
    return r;
  };
}

/* ---------- magias inimigas como projéteis de chama ---------- */
const MAG_PAL = { shadow: { smoke: [.13, .05, .17], wisp: [.7, .35, 1.4], ring: [1.1, .4, 1.8] }, acid: { smoke: [.07, .13, .04], wisp: [.5, 1.3, .3], ring: [.6, 1.6, .3] } };
function magDress(p, pal) {
  if (!p || p.type !== 'orb' || p.spell) return;
  scene.remove(p.m); p.m.traverse(o => { if (o.material && !o.material.userData.keep) o.material.dispose(); });
  const g = new THREE.Group(), f = fireMesh({ pal, tail: 1.7, amp: .55, bright: 1.1 }); f.scale.setScalar(.34); g.add(f);
  const core = new THREE.Mesh(sph, new THREE.MeshBasicMaterial({ color: pal === 'acid' ? '#0c1a06' : '#12051a' })); core.scale.setScalar(.12); g.add(core);
  g.userData.noBake = true; g.position.copy(p.pos); scene.add(g); p.m = g; p.fire = f; p.spell = pal;
}
function magSpellFly(p, dt) {
  const v = p.vel.clone().normalize(), P = MAG_PAL[p.spell] || MAG_PAL.shadow;
  if (p.fire) { p.fire.material.uniforms.dir.value.copy(v).negate(); p.fire.rotation.y += dt * 6; }
  if (Math.random() < .75) darkSmoke(p.pos.x + rand(-.08, .08), p.pos.y + rand(-.08, .08), p.pos.z + rand(-.08, .08), rand(.28, .42), rand(.45, .7), P.smoke, { vx: -v.x * 1.5, vy: rand(.1, .5), vz: -v.z * 1.5, a: .65, grow: 1.9 });
  if (Math.random() < .5) wisp(p.pos.x, p.pos.y, p.pos.z, rand(.22, .32), .4, P.wisp, { vx: -v.x, vy: rand(.2, .6), vz: -v.z, a: .55 });
}
function magSpellHit(p) {
  const P = MAG_PAL[p.spell] || MAG_PAL.shadow, c = p.pos;
  for (let k = 0; k < 7; k++) { const a = Math.random() * 6.283; darkSmoke(c.x, c.y, c.z, rand(.5, .8), rand(.7, 1.1), P.smoke, { vx: Math.cos(a) * rand(1, 2.4), vy: rand(.4, 1.6), vz: Math.sin(a) * rand(1, 2.4), a: .7, grow: 2.2 }); }
  for (let k = 0; k < 5; k++) wisp(c.x, c.y, c.z, rand(.3, .45), .5, P.wisp, { vx: rand(-2, 2), vy: rand(.5, 2), vz: rand(-2, 2), a: .6 });
  shock(c, P.ring, .9, .25, 'ring', { a: .6 });
  if (c.y < .6) mark(DT.scorch, c, 1.1, 5);
}
{
  /* o netEproj é chamado dentro do enemyShoot: a cor da Medusa vai junto para os outros jogadores */
  const _ne = netEproj;
  netEproj = function (p) { if (MAG.nextPal === 'acid' && p) p.col = [.6, 2.4, .4]; return _ne.apply(this, arguments); };
  const _es = enemyShoot;
  enemyShoot = function (e) {
    const n = eprojs.length; MAG.nextPal = e && e.T && e.T.ranged === 'orb' ? (e.T.petrify ? 'acid' : 'shadow') : null;
    try { _es.apply(this, arguments); } finally { const pal = MAG.nextPal; MAG.nextPal = null;
      if (pal && eprojs.length > n) { magDress(eprojs[eprojs.length - 1], pal); magCircle(e.root.position, MAG_PAL[pal].ring, 2.2 * (e.s || 1), .8); } }
  };
  const _ge = ghostEproj;
  ghostEproj = function (m) { const n = eprojs.length; _ge.apply(this, arguments); if (eprojs.length > n && m.k === 'orb') magDress(eprojs[eprojs.length - 1], m.c && m.c[1] > 2 ? 'acid' : 'shadow'); };
}

/* ---------- movimento ---------- */
{
  /* esquiva: para os lados, passo lateral; para a frente/trás, rolamento */
  const _d = dodge;
  dodge = function () {
    const t0 = player.dodgeT; const r = _d.apply(this, arguments);
    if (player.dodgeT > 0 && t0 <= 0) {
      const f = new V3(Math.sin(yaw), 0, Math.cos(yaw)), rt = new V3(-Math.cos(yaw), 0, Math.sin(yaw)), x = player.dodgeDir.dot(rt), z = player.dodgeDir.dot(f);
      player.dodgeSide = 0;
      if (Math.abs(x) > Math.abs(z) * 1.2) { player.dodgeSide = Math.sign(x); hfull(x > 0 ? 'Dodge_Right' : 'Dodge_Left', .42, { speed: 2.2, fade: .06 }); }
      puff(player.pos.clone().setY(.15), 6, [.44, .35, .26], 2.5, .9, .7, { up: .5, a: .5 });
    }
    return r;
  };
  /* golpes recebidos: reação no corpo (peito/cabeça; empurrão nos fortes) */
  const _hu = hurtPlayer;
  hurtPlayer = function (d, from) {
    const h0 = player.hp; const r = _hu.apply(this, arguments); const lost = h0 - player.hp;
    if (lost > 0 && !player.dead && player.dodgeT <= 0 && player.chargeT <= 0) {
      MAG.idleT = 0; MAG.runT = 0;
      if (lost >= 18 && H.full <= 0) hfull('Hit_Knockback', .4, { speed: 1.7, fade: .06 });
      else if (H.shot <= 0) hshot(Math.random() < .5 ? 'Hit_Chest' : 'Hit_Head', .28, 1.3);
    }
    return r;
  };
  /* animações: corrida e olhar em volta */
  const _hp = hplay;
  hplay = function (layer, name, o) {
    if (MAG.sprint && name === 'Running_A' && H.acts[layer].Sprint_Loop) { name = 'Sprint_Loop'; o = { ...(o || {}), speed: 1.05 }; }
    else if (name === 'Idle' && MAG.idleT > 7 && H.acts[layer].Idle_LookAround_Loop) name = 'Idle_LookAround_Loop';
    return _hp.call(this, layer, name, o);
  };
  const _up = updPlayer;
  updPlayer = function (dt) {
    const [mx, mz] = moveInput(), moving = (mx || mz) && !player.dead && player.dodgeT <= 0 && player.chargeT <= 0;
    /* corrida: depois de ~1,2 s correndo reto sem atirar, mirar ou bloquear */
    const canRun = moving && mz > .3 && Math.abs(mx) < .5 && player.ground && !aiming && !firing && !blocking && player.fireT <= 0 && H.shot <= 0 && !(player.petT > 0);
    MAG.runT = canRun ? MAG.runT + dt : 0; const was = MAG.sprint; MAG.sprint = MAG.runT > 1.2;
    MAG.idleT = (!moving && !firing && !aiming && !blocking && player.fireT <= 0 && H.shot <= 0 && H.full <= 0) ? MAG.idleT + dt : 0;
    const r = _up.apply(this, arguments);
    if (player.dodgeT <= 0) player.dodgeSide = 0;
    if (MAG.sprint && !player.dead) { player.pos.addScaledVector(moveVec(), 1.7 * dt); collide(player.pos, .55); H.root.position.copy(player.pos); if (Math.random() < dt * 6) puff(player.pos.clone().setY(.12), 1, [.44, .35, .26], 1, .6, .5, { up: .5, a: .4 }); }
    if (was !== MAG.sprint && typeof fovK !== 'undefined') fovK = Math.max(fovK, MAG.sprint ? 3 : 0);
    /* inclinação: o corpo pende para dentro das curvas e dos passos laterais; corrida inclina o tronco à frente */
    let dy = H.root.rotation.y - MAG.prevYaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); MAG.prevYaw = H.root.rotation.y;
    const turn = clamp(dy / Math.max(dt, 1e-3), -6, 6), lean = moving && player.ground ? clamp(mx * .07 - turn * .022, -.14, .14) : 0;
    MAG.lean += (lean - MAG.lean) * Math.min(1, dt * 7); MAG.tilt += ((MAG.sprint ? .09 : 0) - MAG.tilt) * Math.min(1, dt * 5);
    H.root.rotation.order = 'YXZ'; /* inclinação no referencial do próprio corpo */
    if (!player.dead && player.spinT <= 0) { H.root.rotation.z = MAG.lean; H.root.rotation.x = MAG.tilt; } else { H.root.rotation.z = 0; H.root.rotation.x = 0; }
    magCircles(dt); magBarFrame(dt);
    return r;
  };
}
{
  /* nova partida: corpo reto, sem círculos nem barra pendurados */
  const _r = reset;
  reset = function () {
    const r = _r.apply(this, arguments); MAG.lean = MAG.tilt = MAG.runT = MAG.idleT = 0; MAG.sprint = false;
    if (H && H.root) { H.root.rotation.x = 0; H.root.rotation.z = 0; }
    for (const C of MAG.circles) { scene.remove(C.m); C.m.material.dispose(); } MAG.circles.length = 0; MAG_BAR.classList.remove('on', 'done');
    return r;
  };
}
