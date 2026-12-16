/* Poeira Arcana — armas de verdade
   O tiro do Pistoleiro deixou de ser uma bola de luz com rastro de pontos brancos: agora sai uma bala
   (traçante fino e rápido) com clarão no cano, fumaça de pólvora, estampido e coice da câmera.
   No impacto: sangue, lascas de osso, faíscas no metal ou poeira e pedrinhas no chão.
   A Ladina arremessa uma faca de aço que gira no ar e fica cravada no chão quando erra.
   Os pistoleiros inimigos também atiram balas (traçante alaranjado), e os arqueiros élficos, flechas. */

const ARM = { flashes: [], stuck: [], kick: 0, fi: 0 };

/* ---------- texturas ---------- */
/* traçante: núcleo quente na ponta, cauda que some */
const ARM_TRACER_TEX = (() => {
  const c = document.createElement('canvas'); c.width = 32; c.height = 128; const x = c.getContext('2d'), im = x.createImageData(32, 128);
  for (let j = 0; j < 128; j++) for (let i = 0; i < 32; i++) {
    const u = Math.abs(i / 31 * 2 - 1), v = 1 - j / 127, core = Math.pow(Math.max(0, 1 - u), 2.2), head = Math.pow(v, 2.4), k = (i + j * 32) * 4;
    im.data[k] = 255; im.data[k + 1] = 255; im.data[k + 2] = 255; im.data[k + 3] = Math.round(255 * Math.min(1, core * (head * .85 + (v > .93 ? .6 : 0))));
  }
  x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t;
})();
/* clarão do cano: estrela irregular com miolo branco-amarelado */
const ARM_FLASH_TEX = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.translate(64, 64); x.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * Math.PI * 2 + (i % 2) * .2, L = i % 2 ? 40 : 62; x.save(); x.rotate(a);
    const g = x.createLinearGradient(0, 0, L, 0); g.addColorStop(0, 'rgba(255,240,200,.95)'); g.addColorStop(.5, 'rgba(255,170,70,.55)'); g.addColorStop(1, 'rgba(255,90,20,0)');
    x.fillStyle = g; x.beginPath(); x.moveTo(0, -7); x.lineTo(L, 0); x.lineTo(0, 7); x.closePath(); x.fill(); x.restore();
  }
  const g = x.createRadialGradient(0, 0, 0, 0, 0, 26); g.addColorStop(0, 'rgba(255,250,235,1)'); g.addColorStop(.5, 'rgba(255,200,110,.6)'); g.addColorStop(1, 'rgba(255,120,40,0)');
  x.fillStyle = g; x.beginPath(); x.arc(0, 0, 26, 0, 7); x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t;
})();
/* chama do cano vista de lado: cone curto que sai para a frente */
const ARM_CONE_TEX = (() => {
  const c = document.createElement('canvas'); c.width = 32; c.height = 64; const x = c.getContext('2d'), im = x.createImageData(32, 64);
  for (let j = 0; j < 64; j++) for (let i = 0; i < 32; i++) {
    const v = j / 63, u = Math.abs(i / 31 * 2 - 1), w = .25 + v * .75, a = u < w ? Math.pow(1 - u / w, 1.5) * Math.pow(1 - v, .7) * (v < .06 ? v / .06 : 1) : 0, k = (i + j * 32) * 4;
    im.data[k] = 255; im.data[k + 1] = Math.round(200 - v * 90); im.data[k + 2] = Math.round(140 - v * 110); im.data[k + 3] = Math.round(255 * a);
  }
  x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t;
})();

/* duas faixas cruzadas ao longo de +Z (a ponta fica em z=0 e a cauda em -L) */
function armStripGeo(L, w, fwd) {
  const g = new THREE.BufferGeometry(), P = [], U = [], I = [];
  [[1, 0], [0, 1]].forEach(([ax, ay], k) => {
    const b = k * 4, z0 = fwd ? 0 : 0, z1 = fwd ? L : -L;
    P.push(-w * ax, -w * ay, z0, w * ax, w * ay, z0, w * ax, w * ay, z1, -w * ax, -w * ay, z1); U.push(0, 1, 1, 1, 1, 0, 0, 0); I.push(b, b + 1, b + 2, b, b + 2, b + 3);
  });
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
}
const ARM_TRACER_GEO = armStripGeo(1, .032), ARM_TRACER_GEO_E = armStripGeo(1, .036);
function armAddMat(map, col) { const m = new THREE.MeshBasicMaterial({ map, color: HDR(...col), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }); m.userData.keep = true; return m; }
const ARM_TRACER_MAT = armAddMat(ARM_TRACER_TEX, [3.2, 2.1, 1.1]), ARM_TRACER_MAT_E = armAddMat(ARM_TRACER_TEX, [3.4, 1.3, .45]);
const ARM_EL_MATS = {};
function armTracerMat(el) { if (!el) return ARM_TRACER_MAT; if (!ARM_EL_MATS[el]) { const c = EL[el].col; ARM_EL_MATS[el] = armAddMat(ARM_TRACER_TEX, [c[0] * .9 + .9, c[1] * .9 + .7, c[2] * .9 + .5]); } return ARM_EL_MATS[el]; }

/* ---------- clarões do cano (reaproveitados) ---------- */
const ARM_CONE_GEO = armStripGeo(1, .5, true);
for (let i = 0; i < 6; i++) {
  const g = new THREE.Group(), sm = new THREE.SpriteMaterial({ map: ARM_FLASH_TEX, color: HDR(2.4, 1.9, 1.4), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false });
  const sp = new THREE.Sprite(sm); sp.renderOrder = 9; g.add(sp);
  const cm = new THREE.MeshBasicMaterial({ map: ARM_CONE_TEX, color: HDR(2.6, 1.9, 1.3), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
  const cone = new THREE.Mesh(ARM_CONE_GEO, cm); cone.renderOrder = 9; g.add(cone);
  g.visible = false; g.userData.noBake = true; scene.add(g); ARM.flashes.push({ g, sp, cone, t: 0 });
}
function armFlash(o, dir, s = 1) {
  const F = ARM.flashes[ARM.fi++ % ARM.flashes.length]; F.t = .06; F.g.visible = true; F.g.position.copy(o);
  F.sp.material.rotation = Math.random() * 6.283; F.sp.scale.setScalar(rand(.42, .6) * s); F.sp.material.opacity = 1;
  F.cone.lookAt(o.clone().add(dir)); F.cone.position.set(0, 0, 0); F.cone.scale.set(rand(.13, .18) * s, rand(.13, .18) * s, rand(.55, .8) * s); F.cone.rotateZ(Math.random() * 3); F.cone.material.opacity = 1;
  F.base = s;
}
function armUpdFlashes(dt) {
  for (const F of ARM.flashes) { if (!F.g.visible) continue; F.t -= dt; if (F.t <= 0) { F.g.visible = false; continue; } const k = F.t / .06; F.sp.material.opacity = k; F.cone.material.opacity = k; }
}

/* ---------- ponta do cano ---------- */
const _armV = new V3();
function armMuzzle(Hh) {
  Hh = Hh || H; if (!Hh) return null;
  if (Hh.gun === undefined) Hh.gun = Hh.root.getObjectByName('arma_revolver') || null;
  if (!Hh.gun) return null; Hh.root.updateWorldMatrix(true, true);
  return Hh.gun.localToWorld(_armV.set(-.245, .006, .075)).clone();
}

/* ---------- projétil do herói: bala ou faca ---------- */
let ARM_KNIFE = null;
function armKnifeTpl() { if (!ARM_KNIFE) { ARM_KNIFE = makeWeapon('knife', {}); ARM_KNIFE.scale.setScalar(1.9); ARM_KNIFE.traverse(o => { if (o.isMesh) { o.castShadow = false; o.material.userData.keep = true; } }); } return ARM_KNIFE; }
function armProj(type, pos, vel, o) {
  let m;
  if (type === 'bullet') { m = new THREE.Mesh(ARM_TRACER_GEO, armTracerMat(o.el)); m.renderOrder = 8; m.frustumCulled = false; m.scale.set(1, 1, .01); }
  else { m = armKnifeTpl().clone(); }
  m.position.copy(pos); m.lookAt(pos.clone().add(vel)); scene.add(m); return m;
}
/* voo: a bala estica o traçante conforme anda (sem atravessar a mão); a faca gira de ponta a ponta */
function armFly(p, dt) {
  const sp = p.vel.length(); p.trav = (p.trav || 0) + sp * dt;
  if (p.arrow) { p.m.lookAt(p.pos.clone().add(p.vel)); return; }
  if (p.type === 'knife') { p.spin = (p.spin || 0) + dt * 24; p.m.lookAt(p.pos.clone().add(p.vel)); p.m.rotateX(p.spin); return; }
  p.m.lookAt(p.pos.clone().add(p.vel)); p.m.scale.z = Math.min(p.tracer ? 1.3 : 2.4, Math.max(.01, p.trav - .15));
}

/* ---------- impactos ---------- */
function armSparks(p, v) {
  const d = v.clone().normalize().multiplyScalar(-1);
  for (let i = 0; i < 7; i++) add.emit(p.x, p.y, p.z, d.x * rand(2, 6) + rand(-2.5, 2.5), rand(1, 4.5), d.z * rand(2, 6) + rand(-2.5, 2.5), [3, 1.6, .55], rand(.035, .06), rand(.12, .28), { tile: 1, gr: -16, dr: 1, a: 1 });
  samp('metal', .35, rand(1.1, 1.4), .05); flashL(p, [2.6, 1.6, .7], 4, 4);
}
/* que tipo de corpo foi atingido: osso (mortos-vivos), pedra, carne, quitina */
const ARM_UNDEAD = { minion: 1, warrior: 1, rogue: 1, mage: 1, witch: 1, boss: 1, final: 1 };
function armBody(e) {
  const T = e.T || {}; if (T.flesh) return T.flesh;
  if (e.type === 'golem' || e.type === 'cascavel') return 'stone'; if (T.ghost) return 'ghost'; if (e.type === 'scorpion') return 'green';
  return ARM_UNDEAD[T.file] ? 'bone' : 'blood';
}
const ARM_BLOOD = { blood: [.34, .02, .02], demon: [.12, .02, .01], green: [.2, .3, .04], bone: [.78, .72, .6], stone: [.5, .47, .44], ghost: [.6, .8, .9] };
function armImpact(p, he, prop) {
  const v = p.vel.clone().normalize(), at = p.pos.clone();
  if (p.tracer) {
    /* bala inimiga: pegou no jogador ou no chão */
    const nearMe = player && !player.dead && at.distanceTo(player.pos.clone().setY(1.1)) < 1.3;
    if (nearMe) armSpray(at, v, 'blood', .7); else if (at.y < .35) { armDirt(at.setY(.05), v, .8); if (p.arrow) armStick(at, v, armArrowTpl()); }
    return;
  }
  if (he) {
    const kind = armBody(he); armSpray(at, v, kind, p.type === 'knife' ? .7 : 1);
    if (p.type === 'knife') samp('slice', .45, rand(1, 1.2), .05); else if (kind === 'stone') samp('mine', .35, 1.4, .05); else if (kind === 'bone') samp('bone', .4, rand(1.1, 1.3), .05); else samp('hit', .3, rand(1.3, 1.6), .05);
    return;
  }
  if (prop) { const q = new V3(prop.x, at.y, prop.z); chunks('rock', at, 4, 3.5, .03, { col: () => [.42, .28, .17], up0: .3, up1: .9 }); darkSmoke(at.x, at.y, at.z, .3, .5, [.5, .42, .34], { a: .4, vy: .3 }); samp('bone', .35, 1.5, .05); if (p.type === 'knife') armStick(at, v); return; }
  if (at.y < .35) { armDirt(at.setY(.05), v, 1); if (p.type === 'knife') armStick(at, v); }
}
function armSpray(at, v, kind, s) {
  const col = ARM_BLOOD[kind] || ARM_BLOOD.blood;
  if (kind === 'ghost') { wisp(at.x, at.y, at.z, .45 * s, .5, [.35, .6, .9], { a: .5 }); return; }
  /* névoa saindo pelo lado oposto ao tiro, mais umas gotas/lascas */
  for (let i = 0; i < 2; i++) darkSmoke(at.x, at.y, at.z, rand(.22, .34) * s, rand(.25, .4), col, { vx: v.x * rand(1.5, 3) + rand(-.4, .4), vy: rand(-.1, .5), vz: v.z * rand(1.5, 3) + rand(-.4, .4), a: kind === 'bone' || kind === 'stone' ? .5 : .8, grow: 1.5, gr: kind === 'bone' || kind === 'stone' ? 0 : 2 });
  const n = kind === 'bone' || kind === 'stone' ? 4 : 3;
  for (let i = 0; i < n; i++) debris('rock', at, new V3(v.x * rand(2, 4) + rand(-1.5, 1.5), rand(1, 3), v.z * rand(2, 4) + rand(-1.5, 1.5)), rand(.018, .035) * (kind === 'stone' ? 1.5 : 1), rand(.8, 1.4), col.map(c => c * rand(.8, 1.1)));
}
function armDirt(at, v, s) {
  const dc = curWorld === 1 ? [.42, .41, .43] : curWorld === 2 ? [.42, .3, .24] : [.62, .5, .38];
  darkSmoke(at.x, .12, at.z, rand(.35, .5) * s, rand(.6, .9), dc, { vx: -v.x * .8, vy: rand(.8, 1.6), vz: -v.z * .8, a: .45, grow: 2 });
  darkSmoke(at.x, .1, at.z, rand(.2, .3) * s, rand(.4, .6), dc.map(c => c * .8), { vx: rand(-.5, .5), vy: rand(1.5, 2.5), vz: rand(-.5, .5), a: .5, grow: 1.6 });
  chunks('rock', at.clone().setY(.08), 3, 2.6 * s, .025, { up0: .9, up1: 1.6, col: () => dc.map(c => c * rand(.55, .8)) });
  if (typeof mark === 'function') mark(DT.scorch, at, .22, 6, [.55, .5, .45]);
}

/* faca cravada no chão: inclinada para onde voava, some depois de alguns segundos */
function armStick(at, v, tpl) {
  const k = (tpl || armKnifeTpl()).clone(), d = new V3(v.x, Math.min(-.9, v.y - .7), v.z).normalize();
  k.position.set(at.x, 0, at.z).addScaledVector(d, tpl ? -.5 : -.3); k.lookAt(k.position.clone().add(d)); scene.add(k); ARM.stuck.push({ m: k, t: tpl ? 3 : 4 });
  samp('chop', .3, 1.6, .05); if (ARM.stuck.length > 10) { const o = ARM.stuck.shift(); scene.remove(o.m); }
}
function armUpdStuck(dt) { for (let i = ARM.stuck.length - 1; i >= 0; i--) { const o = ARM.stuck[i]; o.t -= dt; if (o.t < .5) o.m.position.y -= dt * .3; if (o.t <= 0) { scene.remove(o.m); ARM.stuck.splice(i, 1); } } }

/* ---------- tiro do Pistoleiro ---------- */
shoot = function () {
  cd.gun = CD.gun * S.gunRate; player.fireT = .9; player.shots++;
  const pel = S.elemShot && H.lastEl && player.shots % 4 === 0 ? H.lastEl : null;
  const hand = handPos(), mz = armMuzzle() || hand.clone().addScaledVector(camDir, .3);
  /* a bala parte do cano, mas mira no ponto da retícula (corrige a paralaxe da câmera de ombro) */
  let o = mz; if (o.distanceTo(hand) > 1.2) o = hand.clone().addScaledVector(camDir, .3);
  const dir = aim.point.clone().sub(o).normalize(), sp = 150;
  spawnProj('bullet', o, dir.clone().multiplyScalar(sp), { life: .7, pierce: S.pierce, el: pel });
  if (S.splitShot && Math.random() < S.splitShot) [-.12, .12].forEach(a => spawnProj('bullet', o.clone(), dir.clone().applyAxisAngle(new V3(0, 1, 0), a).multiplyScalar(sp), { life: .7, pierce: S.pierce, el: pel }));
  armFlash(o, dir, 1); flashL(o, [2.6, 1.7, .8], 9, 8);
  /* fumaça de pólvora que sobe devagar e é levada um pouco para a frente */
  for (let i = 0; i < 3; i++) darkSmoke(o.x + dir.x * .15, o.y, o.z + dir.z * .15, rand(.16, .26), rand(.8, 1.3), [.55, .53, .5], { vx: dir.x * rand(.8, 2) + rand(-.2, .2), vy: rand(.25, .6), vz: dir.z * rand(.8, 2) + rand(-.2, .2), a: .32, grow: 3.2, gr: .2, dr: 1.4 });
  sfx('gun'); hshot('1H_Ranged_Shoot', .25, 2.2);
  if (!NET.replay) { ARM.kick = Math.min(.05, ARM.kick + .022); shake = Math.max(shake, .05); }
};

/* ---------- faca da Ladina ---------- */
throwKnife = function () {
  cd.gun = .13 * S.gunRate; player.fireT = .9; player.shots++; const pel = S.elemShot && H.lastEl && player.shots % 4 === 0 ? H.lastEl : null;
  const o = handPos().addScaledVector(camDir, .3), dir = aim.point.clone().sub(o).normalize();
  spawnProj('knife', o, dir.clone().multiplyScalar(58), { life: 1.1, pierce: 1 + S.pierce, el: pel });
  if (S.splitShot && Math.random() < S.splitShot) [-.12, .12].forEach(a => spawnProj('knife', o.clone(), dir.clone().applyAxisAngle(new V3(0, 1, 0), a).multiplyScalar(58), { life: 1.1, pierce: 1 + S.pierce, el: pel }));
  sfx('knife'); hshot('Throw', .2, 3.4);
};

/* ---------- tiros inimigos: bala (pistoleiros mortos-vivos) e flecha (elfos) ---------- */
let ARM_ARROW = null;
function armArrowTpl() {
  if (ARM_ARROW) return ARM_ARROW; const g = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ color: '#6b4a2a', roughness: .8 }), iron = new THREE.MeshStandardMaterial({ color: '#4a4a52', roughness: .4, metalness: .8 }), fe = new THREE.MeshStandardMaterial({ color: '#e8e2d4', roughness: .9, side: THREE.DoubleSide });
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .85, 6), wood); sh.rotation.x = Math.PI / 2; sh.position.z = -.42; g.add(sh);
  const hd = new THREE.Mesh(new THREE.ConeGeometry(.03, .1, 4), iron); hd.rotation.x = Math.PI / 2; hd.position.z = .04; g.add(hd);
  const vg = new THREE.PlaneGeometry(.14, .045); vg.rotateY(Math.PI / 2); vg.translate(0, .026, -.76);
  for (let i = 0; i < 3; i++) { const f = new THREE.Mesh(vg, fe); f.rotation.z = i / 3 * Math.PI * 2; g.add(f); }
  g.traverse(o => { if (o.isMesh) o.material.userData.keep = true; }); ARM_ARROW = g; return g;
}
function armDress(p, src) {
  if (!p || p.type !== 'bolt') return;
  const arrow = src && src.T && src.T.arrow || p.arrow;
  scene.remove(p.m); p.m.traverse(o => { if (o.material && !o.material.userData.keep) o.material.dispose(); });
  if (arrow) { p.m = armArrowTpl().clone(); p.arrow = 1; p.tracer = true; p.trav = 99; }
  else { p.m = new THREE.Mesh(ARM_TRACER_GEO_E, ARM_TRACER_MAT_E); p.m.renderOrder = 8; p.m.frustumCulled = false; p.m.scale.set(1, 1, .01); p.tracer = true; p.trav = 0; }
  p.m.position.copy(p.pos); p.m.lookAt(p.pos.clone().add(p.vel)); scene.add(p.m);
  if (!arrow) { const d = p.vel.clone().normalize(); armFlash(p.pos, d, .8); flashL(p.pos, [2.6, 1.5, .6], 6, 7); darkSmoke(p.pos.x, p.pos.y, p.pos.z, .2, .9, [.5, .48, .45], { vx: d.x, vy: .4, vz: d.z, a: .3, grow: 3 }); }
}
{
  /* o netEproj é chamado dentro do enemyShoot: a marca de flecha vai junto para os outros jogadores */
  const _es = enemyShoot;
  enemyShoot = function (e) { ARM.arrowNext = !!(e && e.T && e.T.arrow); const n = eprojs.length; try { _es(e); } finally { ARM.arrowNext = false; } if (eprojs.length > n) armDress(eprojs[eprojs.length - 1], e); };
  const _ne = netEproj;
  netEproj = function (p) { if (ARM.arrowNext) p.arrow = 1; if (!NET.host) return; if (!p.arrow) return _ne(p); const tg = p.tgtPid ?? -1; bcast({ t: 'ep', k: p.type, p: p.pos.toArray().map(r2), v: p.vel.toArray().map(r2), c: p.col, h: p.homing, l: p.life, g: tg, ar: 1 }); };
  const _ge = ghostEproj;
  ghostEproj = function (m) { const n = eprojs.length; _ge(m); if (eprojs.length > n && m.k === 'bolt') { const p = eprojs[eprojs.length - 1]; if (m.ar) p.arrow = 1; armDress(p); } };
}

/* ---------- orbe da mão esquerda: só aparece logo depois de lançar um elemento ---------- */
{
  const _cast = cast;
  cast = function (el) { const c0 = cd[el]; _cast(el); if (H && cd[el] > c0) H.castT = time + 1.6; };
}

/* ---------- por quadro ---------- */
{
  const _uc = updCam;
  updCam = function (dt) { _uc(dt); if (state === 'play' && ARM.kick > .0005) { camera.rotateX(ARM.kick); ARM.kick *= Math.exp(-dt * 14); } };
  const _up = updProjs;
  updProjs = function (dt) { _up(dt); armUpdFlashes(dt); armUpdStuck(dt); };
}
