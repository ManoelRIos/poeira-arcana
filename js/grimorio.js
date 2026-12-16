/* Poeira Arcana — Grimório: mais 8 Feitiços do Oeste, mana e ícones pintados.
   Meteoro Cadente · Cavalo Fantasma · Totem de Cura · Enxame de Corvos · Espinhos de Cacto · Eclipse ·
   Relâmpago em Cadeia · Portal de Poeira. Cada um mostra o que faz: pedra em brasa caindo do céu, cavalos de
   luz galopando, totem de madeira que brota do chão, corvos de verdade bicando, cactos rasgando a terra...
   Os feitiços gastam mana (barra azul) e ficam nas teclas 1 a 4.
   Script clássico: compartilha o escopo global com os demais arquivos de js/ (ordem definida em js/boot.js). */
Object.assign(WSP, {
  meteoro: { n: 'Meteoro Cadente', cd: 14, mana: 40, hex: '#ff7a2a', c: [3.2, 1.15, .25], el: 'fire', d: 'Puxa uma pedra em brasa do céu para o ponto mirado: cratera, pedras voando e chão em chamas' },
  cavalo: { n: 'Cavalo Fantasma', cd: 13, mana: 30, hex: '#7cc8ff', c: [.6, 1.8, 3.6], el: null, d: 'Três cavalos fantasmas galopam à sua frente atropelando, atordoando e arremessando os inimigos' },
  totem: { n: 'Totem de Cura', cd: 18, mana: 30, hex: '#7dff8a', c: [1, 3, 1.1], el: null, d: 'Um totem entalhado brota do chão por 8 s e cura você e os aliados em volta a cada segundo' },
  corvos: { n: 'Enxame de Corvos', cd: 14, mana: 30, hex: '#a77bff', c: [1.4, .5, 2.8], el: 'shadow', d: 'Quatorze corvos saem voando, bicam os inimigos à frente e os marcam com Sombra' },
  cacto: { n: 'Espinhos de Cacto', cd: 10, mana: 25, hex: '#8fdc4a', c: [1.4, 2.6, .6], el: 'acid', d: 'Uma fileira de cactos gigantes rasga o chão à sua frente: prende, fere e envenena' },
  eclipse: { n: 'Eclipse', cd: 22, mana: 45, hex: '#b07bff', c: [1.6, .6, 3.4], el: 'shadow', d: 'Um sol negro escurece a área por 6 s: drena, marca e puxa os inimigos, e no fim tudo implode' },
  cadeia: { n: 'Relâmpago em Cadeia', cd: 9, mana: 25, hex: '#8fd8ff', c: [.8, 2.4, 3.6], el: 'volt', d: 'Um raio salta da sua mão por até 8 inimigos próximos, queimando o chão a cada salto' },
  portal: { n: 'Portal de Poeira', cd: 8, mana: 20, hex: '#e0b070', c: [3, 2, 1], el: null, d: 'Abre um redemoinho de poeira aqui e outro no ponto mirado e atravessa: quem está na saída é arremessado' }
});
for (const id in WSP) { cd[id] = cd[id] || 0; CD[id] = WSP[id].cd; WSP[id].img = 'img/ui/f-' + id + '.png'; }

/* ---------- mana ---------- */
player.mana = player.maxMana = 100;
const manaOf = id => WSP[id] ? (WSP[id].mana || 25) : 0;
{
  const _c = castWS;
  castWS = function (id) {
    if (!NET.replay && WSP[id] && cd[id] <= 0 && player.mana < manaOf(id)) { num(player.pos.clone().setY(2.8), 'Sem mana', '#7cc8ff'); ui('error', .4); return; }
    const b = cd[id]; _c(id); if (!NET.replay && b <= 0 && cd[id] > 0) player.mana = Math.max(0, player.mana - manaOf(id));
  };
}
{ const _uk = updKits; updKits = function (dt) { _uk(dt); if (state === 'play' && !player.dead) player.mana = Math.min(player.maxMana, player.mana + dt * (FR.on ? 9 : 7)); }; }
{ const _rk = resetKits; resetKits = function () { _rk(); player.mana = player.maxMana; }; }

/* ---------- modelos ---------- */
let _ghostM = null;
function ghostMat(col = [.35, 1.1, 2.6]) {
  if (_ghostM) return _ghostM;
  const m = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: new THREE.Color(...col), roughness: 1, metalness: 0, transparent: true, opacity: .9, depthWrite: false, blending: THREE.AdditiveBlending });
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat gF=clamp(1.-abs(dot(normalize(normal),normalize(vViewPosition))),0.,1.);totalEmissiveRadiance*=.1+2.3*pow(gF,1.5);'); };
  m.customProgramCacheKey = () => 'ghost-horse'; m.userData.keep = true; return (_ghostM = m);
}
/* cavalo fantasma: corpo de cápsulas com brilho só na borda, pernas animadas em galope, crina e cauda de fumaça azul */
function ghostHorse() {
  const M = ghostMat(), g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 4, 10), sp = r => new THREE.SphereGeometry(r, 14, 10);
  const add = (geo, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, par = body) => { const m = new THREE.Mesh(geo, M); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.scale.set(sx, sy, sz); m.frustumCulled = false; par.add(m); return m; };
  add(cap(.4, 1.05), 0, 1.45, 0, Math.PI / 2, 0, 0, 1, 1, 1.02);
  add(sp(.44), 0, 1.5, .55, 0, 0, 0, 1, 1.05, 1.1); add(sp(.43), 0, 1.5, -.58, 0, 0, 0, 1.05, 1, 1.1);
  const neck = new THREE.Group(); neck.position.set(0, 1.72, .78); neck.rotation.x = -.55; body.add(neck);
  add(cap(.19, .62), 0, .38, 0, 0, 0, 0, 1, 1, 1.25, neck);
  const head = new THREE.Group(); head.position.set(0, .82, .05); head.rotation.x = 1.35; neck.add(head);
  add(cap(.15, .42), 0, .22, 0, 0, 0, 0, 1, 1, 1.15, head); add(sp(.11), 0, .52, .02, 0, 0, 0, 1, 1, 1.1, head);
  add(new THREE.ConeGeometry(.05, .16, 6), .08, .02, -.14, -1.2, 0, .2, 1, 1, 1, head); add(new THREE.ConeGeometry(.05, .16, 6), -.08, .02, -.14, -1.2, 0, -.2, 1, 1, 1, head);
  const legs = [];
  for (const [x, z, f] of [[.2, .62, 1], [-.2, .62, 1], [.2, -.66, 0], [-.2, -.66, 0]]) {
    const hip = new THREE.Group(); hip.position.set(x, 1.3, z); body.add(hip); add(cap(f ? .1 : .13, .42), 0, -.26, 0, 0, 0, 0, 1, 1, 1, hip);
    const knee = new THREE.Group(); knee.position.set(0, -.55, 0); hip.add(knee); add(cap(.065, .44), 0, -.26, 0, 0, 0, 0, 1, 1, 1, knee); add(new THREE.CylinderGeometry(.08, .1, .1, 10), 0, -.53, .02, 0, 0, 0, 1, 1, 1, knee);
    legs.push({ hip, knee, f, ph: f ? 0 : Math.PI });
  }
  legs[1].ph += .45; legs[3].ph += .45;
  g.userData = { body, legs, neck, ph: Math.random() * 6 };
  g.userData.run = function (dt, speed) {
    const U = g.userData; U.ph += dt * (4 + speed * .55); const p = U.ph, run = Math.min(1, speed / 6);
    for (const L of U.legs) { const s = Math.sin(p + L.ph); L.hip.rotation.x = s * (.25 + .5 * run) * (L.f ? 1 : -1); L.knee.rotation.x = (L.f ? 1 : -1) * Math.max(0, -Math.cos(p + L.ph)) * (.3 + 1 * run) * (L.f ? 1 : -.8); }
    U.body.position.y = Math.abs(Math.sin(p)) * .08 * run; U.body.rotation.x = Math.sin(p) * .05 * run; U.neck.rotation.x = -.55 + Math.sin(p + .8) * .1 * run;
    if (Math.random() < .9) { const q = new V3(0, 1.8, .9).applyMatrix4(g.matrixWorld); wisp(q.x, q.y, q.z, .5, .4, [.3, .9, 2.2], { a: .55, vy: .3 }); }
    if (Math.random() < .9) { const q = new V3(0, 1.55, -1.05).applyMatrix4(g.matrixWorld); wisp(q.x, q.y, q.z, .7, .5, [.3, .9, 2.2], { a: .55, vy: -.2 }); }
    if (run > .3 && Math.random() < .6) { const q = g.position; puffDust(new V3(q.x + rand(-.4, .4), 0, q.z + rand(-.4, .4)), .9); }
  };
  return g;
}
const CROW_M = new THREE.MeshStandardMaterial({ color: '#0c0a12', roughness: .55, metalness: .25, emissive: new THREE.Color('#1c0a32'), emissiveIntensity: .5, side: THREE.DoubleSide });
const CROW_EYE = new THREE.MeshBasicMaterial({ color: HDR(2.4, .8, 3.4) });
const CROW_W = (() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .08, .42, .02, .02, .36, 0, -.12, 0, 0, -.1, .2, .01, -.08], 3)); g.setIndex([0, 1, 4, 1, 2, 4, 0, 4, 3]); g.computeVertexNormals(); return g; })();
function crowMesh() {
  const g = new THREE.Group(), b = new THREE.Mesh(new THREE.CapsuleGeometry(.07, .2, 3, 8), CROW_M); b.rotation.x = Math.PI / 2; g.add(b);
  const h = new THREE.Mesh(new THREE.SphereGeometry(.065, 8, 6), CROW_M); h.position.set(0, .04, .17); g.add(h);
  const bk = new THREE.Mesh(new THREE.ConeGeometry(.025, .09, 5), CROW_M); bk.rotation.x = Math.PI / 2; bk.position.set(0, .03, .25); g.add(bk);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.014, 5, 4), CROW_EYE); e.position.set(s * .04, .06, .21); g.add(e); }
  const tl = new THREE.Mesh(new THREE.PlaneGeometry(.12, .16), CROW_M); tl.rotation.x = -Math.PI / 2 + .2; tl.position.set(0, 0, -.2); g.add(tl);
  const wl = new THREE.Mesh(CROW_W, CROW_M), wr = new THREE.Mesh(CROW_W, CROW_M); wr.scale.x = -1; g.add(wl, wr); g.userData.w = [wl, wr];
  g.scale.setScalar(1.5); return g;
}
const WOOD_M = new THREE.MeshStandardMaterial({ color: '#b07a48', roughness: .85, flatShading: true });
const WOOD_D = new THREE.MeshStandardMaterial({ color: '#6a4224', roughness: .9, flatShading: true });
const PAINT_R = new THREE.MeshStandardMaterial({ color: '#9a2a1a', roughness: .8 }), PAINT_W = new THREE.MeshStandardMaterial({ color: '#e8dcc0', roughness: .8 });
const RUNE_M = new THREE.MeshStandardMaterial({ color: '#0a2a10', emissive: new THREE.Color('#3aff6a'), emissiveIntensity: 2.6, roughness: .6 });
function totemMesh() {
  const g = new THREE.Group(), box = (w, h, d, m, x, y, z, ry = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = true; g.add(o); return o; };
  const base = new THREE.Mesh(new THREE.CylinderGeometry(.62, .7, .22, 9), new THREE.MeshStandardMaterial({ color: '#6b6258', roughness: .95, flatShading: true })); base.position.y = .11; base.castShadow = base.receiveShadow = true; g.add(base);
  [[.42, .78, .62, WOOD_M], [.38, .7, 1.36, WOOD_D], [.4, .66, 2.04, WOOD_M]].forEach(([r, h, y, m], k) => {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r * .92, r, h, 10), m); c.position.y = y; c.castShadow = true; g.add(c);
    box(.12, .08, .08, PAINT_W, -.13, y + .12, r * .92); box(.12, .08, .08, PAINT_W, .13, y + .12, r * .92);
    box(.05, .05, .09, WOOD_D, -.13, y + .12, r * .97); box(.05, .05, .09, WOOD_D, .13, y + .12, r * .97);
    box(.08, .2, .14, m, 0, y - .02, r * .98); box(.3, .07, .08, k === 1 ? PAINT_R : WOOD_D, 0, y - .22, r * .95);
    box(.04, h * .7, .03, RUNE_M, -r * .7, y, r * .7, -.8); box(.04, h * .7, .03, RUNE_M, r * .7, y, r * .7, .8);
  });
  box(1.7, .12, .42, PAINT_R, 0, 2.42, 0); box(1.3, .1, .36, WOOD_M, 0, 2.52, 0);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(.12, .4, 5), PAINT_W); beak.rotation.x = Math.PI / 2; beak.position.set(0, 2.62, .42); g.add(beak);
  const hd = new THREE.Mesh(new THREE.CylinderGeometry(.24, .28, .38, 8), WOOD_M); hd.position.set(0, 2.66, .1); hd.castShadow = true; g.add(hd);
  return g;
}
const CACTUS_M = new THREE.MeshStandardMaterial({ color: '#4c7a2e', roughness: .75, flatShading: true });
const SPINE_M = new THREE.MeshStandardMaterial({ color: '#efe6c8', roughness: .6 });
function cactusMesh(h) {
  const g = new THREE.Group(), col = new THREE.Mesh(new THREE.CylinderGeometry(.3, .38, 1, 10), CACTUS_M); col.position.y = .5; col.castShadow = true; g.add(col);
  const top = new THREE.Mesh(new THREE.SphereGeometry(.3, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), CACTUS_M); top.position.y = 1; g.add(top);
  if (h > 2.2) for (const s of [-1, 1]) { if (Math.random() < .3) continue; const a = new THREE.Group(); a.position.set(s * .3, rand(.35, .55), 0); g.add(a);
    const h1 = new THREE.Mesh(new THREE.CylinderGeometry(.15, .17, .35, 8), CACTUS_M); h1.rotation.z = s * Math.PI / 2; h1.position.x = s * .15; a.add(h1);
    const v = new THREE.Mesh(new THREE.CylinderGeometry(.14, .16, .45, 8), CACTUS_M); v.position.set(s * .32, .2, 0); a.add(v); }
  for (let i = 0; i < 16; i++) { const sp = new THREE.Mesh(new THREE.ConeGeometry(.025, .2, 4), SPINE_M), a = Math.random() * 6.283, y = rand(.1, .95); sp.position.set(Math.cos(a) * .34, y, Math.sin(a) * .34); sp.rotation.set(0, -a, Math.PI / 2); g.add(sp); }
  return g;
}
let _meteorM = null;
function meteorMat() { if (!_meteorM) { _meteorM = new THREE.MeshStandardMaterial({ color: '#2a1a12', roughness: .9, emissive: new THREE.Color('#ff5a12'), emissiveMap: mtTileTex(DT.ember, '#000'), emissiveIntensity: 3.2, flatShading: true }); _meteorM.userData.keep = true; } return _meteorM; }

/* ---------- os 8 feitiços ---------- */
Object.assign(WS_FN, {
  /* ===== Meteoro Cadente ===== */
  meteoro(P) {
    const C0 = aimGround(26), oH = ownerH(), f = fwd(), from = C0.clone().addScaledVector(f, -16).add(new V3(rand(-4, 4), 34, rand(-4, 4))), T = .95;
    if (oH === H) hshot('Spellcast_Raise', .6, 1.6); samp('phaser', .4, .5); sfx('wind');
    const rock = new THREE.Mesh(DEB.rock.im.geometry, meteorMat()); rock.scale.setScalar(1.1); rock.castShadow = true; scene.add(rock);
    const shell = fireMesh({ tail: 2.6, amp: .55 }); shell.scale.setScalar(1.45); scene.add(shell);
    mark(DT.dust, C0, 7, T + .2, [1.6, .6, .35], { grow: T });
    kitObjs.push({
      t: 0,
      update(dt) {
        this.t += dt; const u = Math.min(1, this.t / T), p = from.clone().lerp(C0, u * u * .2 + u * .8), v = C0.clone().sub(from).normalize();
        rock.position.copy(p); rock.rotation.x += dt * 4; rock.rotation.y += dt * 3; shell.position.copy(p); shell.material.uniforms.dir.value.copy(v);
        for (let k = 0; k < 3; k++) flameAt(p.x + rand(-.5, .5), p.y + rand(-.5, .5), p.z + rand(-.5, .5), rand(1, 1.6), rand(.25, .4), { vx: -v.x * 4, vy: -v.y * 4, vz: -v.z * 4 });
        if (Math.random() < .8) darkSmoke(p.x, p.y, p.z, rand(1.2, 1.8), rand(1.2, 2), [.14, .11, .1], { vx: -v.x * 2, vy: rand(0, 1), vz: -v.z * 2, a: .7 });
        if (u >= 1) {
          fireBlast(C0.clone().setY(.8), 3.2); chunks('rock', C0.clone().setY(.4), 18, 12, .16, { col: ROCKC }); mark(DT.crack, C0, 8, 16); mark(DT.scorch, C0, 9, 16);
          flashL(C0, P.c, 130, 30); shake += .7; freeze = Math.max(freeze, .06); sfx('boom'); sfx('fboom');
          for (const e of within(C0, 5.2)) { applyEl(e, 'fire', 0); hit(e, e.T.boss ? 70 : 60, P.hex, true); if (!e.dead && !e.T.boss) { const d = e.root.position.clone().sub(C0).setY(0); e.kv.add(d.setLength(14)); e.stun = Math.max(e.stun, .6); } }
          propsIn(C0, 5.2); if (!zones.some(z => inZone(z, C0))) makeZone(C0.x, C0.z, 'fire', 3, 4); else for (const z of zones) if (inZone(z, C0)) zoneEl(z, 'fire');
          return false;
        }
        return true;
      },
      remove() { scene.remove(rock, shell); shell.material.dispose(); }
    });
  },

  /* ===== Cavalo Fantasma ===== */
  cavalo(P) {
    const oH = ownerH(), o0 = ownerPos()().clone().setY(0), f = fwd(), side = new V3(-f.z, 0, f.x), herd = [];
    if (oH === H) hshot('Spellcast_Raise', .5, 1.8); samp('phaser', .5, .8); sfx('roar');
    for (let k = 0; k < 3; k++) { const h = ghostHorse(); h.position.copy(o0).addScaledVector(f, -3 - (k % 2) * 1.6).addScaledVector(side, (k - 1) * 1.7); h.rotation.y = Math.atan2(f.x, f.z); scene.add(h); herd.push({ h, hitS: new Set(), d: k * .12 }); }
    kitObjs.push({
      t: 0,
      update(dt) {
        this.t += dt; const fade = this.t > 1.55 ? Math.max(0, 1 - (this.t - 1.55) / .3) : Math.min(1, this.t * 5);
        ghostMat().opacity = .9 * fade;
        for (const c of herd) {
          if (this.t < c.d) continue; const sp = 19; c.h.position.addScaledVector(f, sp * dt); c.h.updateMatrixWorld(); c.h.userData.run(dt, sp);
          for (const e of enemies) {
            if (!alive(e) || c.hitS.has(e)) continue; const d = e.root.position.clone().sub(c.h.position).setY(0); if (d.length() > 1.6 + (e.T.rad || .6) * .5) continue;
            c.hitS.add(e); hit(e, 30, P.hex, true); if (!e.dead) { e.stun = Math.max(e.stun, .7); if (!e.T.boss) e.kv.add(side.clone().multiplyScalar(Math.sign(d.dot(side)) * 9).addScaledVector(f, 7)); }
            chunks('rock', e.root.position.clone().setY(.2), 3, 5, .07, { col: ROCKC }); samp('bone', .4, 1.1); sfx('ehit');
          }
        }
        if (this.t > 1.85) { ghostMat().opacity = .9; return false; }
        return true;
      },
      remove() { for (const c of herd) scene.remove(c.h); }
    });
  },

  /* ===== Totem de Cura ===== */
  totem(P) {
    let p = aimGround(8); if (p.distanceTo(player.pos.clone().setY(0)) < 1.5) p = player.pos.clone().addScaledVector(fwd(), 2.5).setY(0);
    const t = totemMesh(); t.position.copy(p).setY(-2.8); t.rotation.y = Math.atan2(player.pos.x - p.x, player.pos.z - p.z); scene.add(t);
    const col = { x: p.x, z: p.z, r: .7 }; colliders.push(col);
    if (ownerH() === H) hshot('Spellcast_Raise', .6, 1.6); samp('bone', .6, .6); sfx('combo');
    chunks('rock', p.clone().setY(.2), 10, 6, .12, { col: ROCKC }); mark(DT.crack, p, 3, 10); for (let i = 0; i < 8; i++) puffDust(p, 1.2);
    let pulse = .4;
    kitObjs.push({
      t: 0,
      update(dt) {
        this.t += dt; const up = Math.min(1, this.t / .35), sink = this.t > 7.6 ? Math.min(1, (this.t - 7.6) / .4) : 0;
        t.position.y = -2.8 * (1 - easeOut(up)) - 2.8 * sink * sink; RUNE_M.emissiveIntensity = 2 + Math.sin(this.t * 6) * .8;
        pulse -= dt;
        if (pulse <= 0 && this.t < 7.6) {
          pulse = 1; shock(p.clone().setY(.15), P.c, 6, .7, 'ring', { dust: false }); samp('power', .22, 1.5);
          if (!player.dead && player.pos.distanceTo(p) < 6.5) { player.hp = Math.min(player.maxHp, player.hp + 8); const q = player.pos.clone().setY(1.2); for (let i = 0; i < 6; i++) add.emit(q.x + rand(-.4, .4), q.y + rand(-.6, .4), q.z + rand(-.4, .4), 0, rand(1, 2), 0, P.c, .12, .8, { tile: 1 }); }
          for (let i = 0; i < 10; i++) { const a = Math.random() * 6.283, r = rand(.5, 6); add.emit(p.x + Math.cos(a) * r, .2, p.z + Math.sin(a) * r, 0, rand(1, 2.4), 0, P.c, .1, 1, { tile: 1 }); }
        }
        if (Math.random() < dt * 8) { const a = Math.random() * 6.283; wisp(p.x + Math.cos(a) * .5, rand(.5, 2.4), p.z + Math.sin(a) * .5, .45, .9, [.3, 1.2, .4], { a: .4 }); }
        return this.t < 8;
      },
      remove() { scene.remove(t); const i = colliders.indexOf(col); if (i >= 0) colliders.splice(i, 1); }
    });
  },

  /* ===== Enxame de Corvos ===== */
  corvos(P) {
    const oH = ownerH(), o0 = handOf(oH, true), f = fwd(), flock = [];
    if (oH === H) hshot('Spellcast_Shoot', .5, 1.8); samp('cloth', .6, .7); sfx('wind');
    for (let k = 0; k < 14; k++) { const m = crowMesh(); m.position.copy(o0).add(new V3(rand(-.4, .4), rand(-.2, .4), rand(-.4, .4))); scene.add(m); flock.push({ m, v: f.clone().multiplyScalar(rand(8, 12)).add(new V3(rand(-3, 3), rand(1, 4), rand(-3, 3))), tgt: null, pk: rand(0, .4), ph: rand(0, 6) }); }
    kitObjs.push({
      t: 0,
      update(dt) {
        this.t += dt; const end = this.t > 6;
        for (const c of flock) {
          const p = c.m.position;
          if ((!c.tgt || !alive(c.tgt)) && this.t > .25) { const busy = enemies.filter(e => flock.filter(o => o.tgt === e).length >= 3); c.tgt = nearest(p, 22, busy) || nearest(p, 22); }
          let goal;
          if (end) goal = p.clone().add(new V3(c.v.x, 8, c.v.z));
          else if (c.tgt) { const a = this.t * 4 + c.ph; goal = chest(c.tgt).add(new V3(Math.cos(a) * 1.1, .6 + Math.sin(a * 1.7) * .4, Math.sin(a) * 1.1)); }
          else goal = p.clone().addScaledVector(f, 4).setY(2.5);
          const want = goal.sub(p); const L = want.length(); want.setLength(Math.min(16, L * 4 + 4)); c.v.lerp(want, Math.min(1, dt * 3)); p.addScaledVector(c.v, dt);
          c.m.lookAt(p.clone().add(c.v)); c.ph += dt * 24; const w = Math.sin(c.ph) * .9; c.m.userData.w[0].rotation.z = w; c.m.userData.w[1].rotation.z = -w;
          c.pk -= dt;
          if (!end && c.tgt && c.pk <= 0 && p.distanceTo(chest(c.tgt)) < 1.8) {
            c.pk = rand(.35, .55); dot(c.tgt, 6, P.hex); if (!c.tgt.dead) { markE(c.tgt); if (Math.random() < .25) c.tgt.stun = Math.max(c.tgt.stun, .25); }
            const q = chest(c.tgt); darkSmoke(q.x, q.y, q.z, .25, .5, [.05, .04, .07], { a: .8, vy: -.5 }); if (Math.random() < .3) samp('cloth', .15, 1.6);
          }
        }
        return this.t < 7.2;
      },
      remove() { for (const c of flock) scene.remove(c.m); }
    });
  },

  /* ===== Espinhos de Cacto ===== */
  cacto(P) {
    const oH = ownerH(), o0 = ownerPos()().clone().setY(0), f = fwd(), side = new V3(-f.z, 0, f.x), cs = [];
    if (oH === H) hshot('Spellcast_Raise', .55, 1.7); sfx('thud'); samp('bone', .5, .5);
    for (let k = 0; k < 9; k++) {
      const p = o0.clone().addScaledVector(f, 2.2 + k * 1.6).addScaledVector(side, rand(-.5, .5)), h = rand(1.6, 2.8) * (1 + k * .03);
      const m = cactusMesh(h); m.position.copy(p).setY(0); m.rotation.y = rand(0, 6.283); m.scale.set(1, .01, 1); scene.add(m); cs.push({ m, p, h, d: k * .055, up: false });
    }
    kitObjs.push({
      t: 0,
      update(dt) {
        this.t += dt;
        for (const c of cs) {
          const u = Math.min(1, Math.max(0, this.t - c.d) / .12); if (u <= 0) continue;
          if (!c.up) {
            c.up = true; chunks('rock', c.p.clone().setY(.2), 5, 6, .1, { col: ROCKC }); mark(DT.crack, c.p, 2.4, 8); puffDust(c.p, 1.4); if (Math.random() < .5) sfx('thud');
            for (const e of enemies) { if (!alive(e)) continue; if (e.root.position.clone().setY(0).distanceTo(c.p) < 1.5 + (e.T.rad || .6) * .4) { hit(e, 26, P.hex, true); if (!e.dead) { e.stun = Math.max(e.stun, .9); e.root2 = Math.max(e.root2 || 0, 1.4); e.corr = Math.max(e.corr || 0, 3); } } }
          }
          const sink = this.t > 2.8 ? Math.min(1, (this.t - 2.8) / .5) : 0, b = 1 + 2.7 * Math.pow(u - 1, 3) + 1.7 * Math.pow(u - 1, 2);
          c.m.scale.set(1, Math.max(.01, c.h * b * (1 - sink)), 1); c.m.position.y = -sink * .5;
        }
        return this.t < 3.4;
      },
      remove() { for (const c of cs) scene.remove(c.m); }
    });
  },

  /* ===== Eclipse ===== */
  eclipse(P) {
    const C0 = aimGround(20), R = 8, g = new THREE.Group(); g.position.copy(C0); scene.add(g);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(R, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#06020c', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false })); g.add(dome);
    const sun = new THREE.Group(); sun.position.set(0, 7.5, 0); g.add(sun);
    const cor = glowSprite([1.2, .5, 2.2], 7); cor.material.opacity = 0; sun.add(cor);
    const disk = new THREE.Mesh(new THREE.CircleGeometry(2.2, 40), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, depthWrite: false })); disk.renderOrder = 9; sun.add(disk);
    if (ownerH() === H) hshot('Spellcast_Raise', .7, 1.4); samp('bell', .5, .5); sfx('roar');
    mark(DT.shadow, C0, R * 2.2, 7.5, [1, 1, 1], { grow: .6 }); let tick = 0;
    kitObjs.push({
      t: 0,
      update(dt) {
        this.t += dt; const a = Math.min(1, this.t / .6) * (this.t > 6.2 ? Math.max(0, 1 - (this.t - 6.2) / .4) : 1);
        dome.material.opacity = .42 * a; cor.material.opacity = .7 * a; disk.material.opacity = a; disk.lookAt(camera.position); cor.scale.setScalar(7 + Math.sin(this.t * 3) * .5);
        if (Math.random() < dt * 30 * a) { const r = Math.sqrt(Math.random()) * R, b = Math.random() * 6.283; wisp(C0.x + Math.cos(b) * r, .2, C0.z + Math.sin(b) * r, rand(.5, .9), rand(1, 1.6), [.08, .03, .12], { a: .7, vy: rand(1, 2) }); }
        tick -= dt;
        for (const e of enemies) {
          if (!alive(e)) continue; const d = e.root.position.clone().sub(C0).setY(0), L = d.length(); if (L > R) continue;
          if (!e.T.boss) e.kv.addScaledVector(d, -Math.min(1, dt * (this.t > 5.2 ? 4 : .8)));
          if (tick <= 0) { dot(e, 4, P.hex); markE(e); }
        }
        if (tick <= 0) tick = .5;
        if (this.t >= 6) {
          shadowThorns(C0, 4, 14); flashL(C0, P.c, 120, 26); shake += .6; sfx('boom');
          for (const e of within(C0, R)) { hit(e, e.T.boss ? 45 : 40, P.hex, true); if (!e.dead) { markE(e); e.stun = Math.max(e.stun, .6); } }
          return false;
        }
        return true;
      },
      remove() { scene.remove(g); dome.geometry.dispose(); dome.material.dispose(); cor.material.dispose(); disk.geometry.dispose(); disk.material.dispose(); }
    });
  },

  /* ===== Relâmpago em Cadeia ===== */
  cadeia(P) {
    let e = aim.enemy && alive(aim.enemy) ? aim.enemy : null; if (!e) e = frontEnemies(26, .5, 1)[0]; if (!e) return wsNoTarget();
    const oH = ownerH(), chain = [e]; let cur = e; for (let i = 0; i < 7; i++) { const n = nearest(cur.root.position, 9, chain); if (!n) break; chain.push(n); cur = n; }
    const pts = [handOf(oH, true), ...chain.map(chest)];
    if (oH === H) hshot('Spellcast_Shoot', .5, 1.8); sfx('volt');
    chain.forEach((t, k) => delayed(k * .07, () => {
      bolt(pts[k], pts[k + 1], .3, P.c, Math.max(2.5, 6 - k * .5), 14); flashL(pts[k + 1], P.c, 50, 12); sfx('zap');
      burst(add, pts[k + 1], 12, P.c, 7, .1, .6, { tile: 1, gr: -14, dr: 1 }); mark(DT.bolt, t.root.position, 2.2, 8); mark(DT.ember, t.root.position, 1.8, .9, [.7, 1.9, 4], { add: true });
      if (alive(t)) { hit(t, Math.round(26 * Math.pow(.88, k)), P.hex, k === 0); applyEl(t, 'volt', 0); }
    }));
  },

  /* ===== Portal de Poeira ===== */
  portal(P) {
    const oH = ownerH(), local = oH === H, from = ownerPos()().clone().setY(0), f = fwd(); let to = aimGround(18);
    if (to.distanceTo(from) < 3) to = from.clone().addScaledVector(f, 8); collide(to, .6);
    const dir = to.clone().sub(from).setY(0).normalize(), make = p => {
      const g = new THREE.Group(); g.position.copy(p).setY(1.35); g.rotation.y = Math.atan2(dir.x, dir.z); scene.add(g);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.15, .16, 10, 40), new THREE.MeshStandardMaterial({ color: '#a07850', roughness: .95, flatShading: true })); g.add(ring);
      const tx = sandTex().clone(); tx.needsUpdate = true; tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
      const disc = new THREE.Mesh(new THREE.CircleGeometry(1.12, 40), new THREE.MeshBasicMaterial({ map: tx, color: new THREE.Color('#8a6040'), transparent: true, opacity: .95, side: THREE.DoubleSide, depthWrite: false })); g.add(disc);
      const core = new THREE.Mesh(new THREE.CircleGeometry(.6, 30), new THREE.MeshBasicMaterial({ color: '#1a0e06', transparent: true, opacity: .9, side: THREE.DoubleSide, depthWrite: false })); core.position.z = .01; g.add(core);
      g.scale.setScalar(.01); return { g, ring, disc, core, tx };
    };
    const A = make(from), B = make(to); let jumped = false;
    if (local) hshot('Spellcast_Raise', .45, 2); sfx('wind'); samp('glass', .3, .6);
    kitObjs.push({
      t: 0,
      update(dt) {
        this.t += dt; const s = this.t < .25 ? easeOut(this.t / .25) : this.t > .95 ? Math.max(.01, 1 - (this.t - .95) / .25) : 1;
        for (const o of [A, B]) { o.g.scale.setScalar(s); o.disc.rotation.z -= dt * 6; o.tx.offset.x += dt * 1.4; o.ring.rotation.z += dt * 2;
          if (Math.random() < .8) { const a = Math.random() * 6.283, p = o.g.position; darkSmoke(p.x + Math.cos(a) * 1.3 * dir.z, p.y + Math.sin(a) * 1.3, p.z - Math.cos(a) * 1.3 * dir.x, rand(.4, .7), .5, [.66, .52, .38], { vx: -Math.cos(a) * 2 * dir.z, vy: -Math.sin(a) * 2, vz: Math.cos(a) * 2 * dir.x, a: .5, dr: 2 }); } }
        if (!jumped && this.t > .3) {
          jumped = true; if (local) { player.pos.copy(to); player.inv = Math.max(player.inv, .45); shake += .25; }
          for (let i = 0; i < 10; i++) puffDust(to, 1.4); chunks('rock', to.clone().setY(.3), 6, 6, .09, { col: ROCKC }); mark(DT.dust, to, 5, 4); sfx('swish');
          for (const e of within(to, 3.4)) { hit(e, 22, P.hex, true); if (!e.dead) { e.stun = Math.max(e.stun, .8); if (!e.T.boss) e.kv.add(e.root.position.clone().sub(to).setY(0).setLength(13)); } }
        }
        return this.t < 1.2;
      },
      remove() { for (const o of [A, B]) { scene.remove(o.g); o.tx.dispose(); o.g.traverse(m => { if (m.material) m.material.dispose(); if (m.geometry) m.geometry.dispose(); }); } }
    });
  }
});

/* ---------- iniciar a barra com os 4 feitiços do herói ---------- */
curWS = wsOf(heroKey); applyWSHud();
