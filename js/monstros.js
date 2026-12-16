/* Poeira Arcana — bestiário de fantasia (estilo MMORPG)
   Os inimigos comuns viraram criaturas de fantasia, montadas sobre o mesmo corpo realista (js/pessoas.js)
   com peças próprias: orelhas, presas, chifres, asas, cauda, cabeça de touro, olho único, arco e aljava.
     Goblin Saqueador (antes: esqueleto de facão)  ·  Orc Guerreiro (antes: esqueleto de escudo)
     Elfa Arqueira Sombria (flechas de verdade)    ·  Cultista Demoníaco (conjura orbes)
     Demônio Alado · Minotauro (investida) · Medusa (olhar que petrifica) · Ciclope (chefe errante)
   Os esqueletos continuam existindo como "Esqueleto da Cripta", no cemitério.
   Script clássico: compartilha o escopo global com os demais arquivos de js/ (ordem definida em js/boot.js). */

/* ---------- visuais ---------- */
Object.assign(LOOKS, {
  goblin: { body: 'm', skinT: '#7cc05a', bare: 1, pants: '#4a3a24', boots: '#2a1c10', belt: '#3a2414', weapon: 'cleaver', glove: '#3a2414', dust: .5, fx: { ears: 'gob', fangs: 1, eyes: '#ffd23a', loin: '#5a3a1e', hood: '#3e3020' } },
  orc: { body: 'm', skinT: '#64a446', bare: 1, armor: '#5a5048', pants: '#3a3026', boots: '#24180e', belt: '#2a1a10', pauldron: '#6a6670', weapon: 'axe', shield: 1, glove: '#3a2a1a', dust: .4, fx: { ears: 'orc', tusks: 1, mohawk: '#1e1a14', brow: 1, eyes: '#ff5a2a', loin: '#4a2a18', bulk: [1.22, 1, 1.16] } },
  elfa: { body: 'f', skinT: '#c2b2e2', shirt: '#2c3e34', sleeves: 2, vest: '#1c2a22', coat: '#26362c', pants: '#1e2822', boots: '#18120c', glove: '#1e1a16', hair: '#ece8f6', hairLen: 1, dust: .2, fx: { ears: 'elf', eyes: '#b48cff', bow: 1, quiver: 1, circlet: '#c9a04a', cape: '#1a2a20' } },
  cultista: { body: 'm', skinT: '#d06a58', shirt: '#2a1216', coat: '#3a0e12', tails: '#3a0e12', pants: '#1e1012', boots: '#140c0c', weapon: 'staff', rune: '#ff6a2a', dust: .2, fx: { horns: 'devil', eyes: '#ffb020', tail: 1, hood: '#2a0a0e' } },
  demonio: { body: 'm', skinT: '#b4402e', bare: 1, pants: '#1e0e0c', boots: '#120a08', belt: '#2a1410', dust: .2, fx: { horns: 'ram', eyes: '#ffcf40', wings: '#4a1410', tail: 1, claws: 1, loin: '#2a0c0a', bulk: [1.1, 1, 1.08] } },
  minotauro: { body: 'm', skinT: '#8a6a52', bare: 1, armor: null, pants: '#3a2414', boots: '#2a1a10', belt: '#3a2416', pauldron: '#5a524a', weapon: 'greataxe', dust: .6, fx: { bull: '#4a3020', loin: '#5a3a1e', bulk: [1.3, 1, 1.22] } },
  medusa: { body: 'f', skinT: '#9cc49a', shirt: '#24402e', sleeves: 1, coat: '#1a3020', tails: '#1a3020', pants: '#1a2a1e', boots: '#121a12', armor: '#b08a3a', weapon: 'staff', rune: '#7dff8a', dust: .2, fx: { snakes: '#4f7a3a', eyes: '#c8ff5a', circlet: '#c9a04a' } },
  ciclope: { body: 'm', skinT: '#5a7cc8', bare: 1, pants: '#4a3a2a', boots: '#2e2218', belt: '#3a2a1a', weapon: 'club', dust: .8, fx: { cyclops: 1, loin: '#5a4630', bulk: [1.32, 1, 1.25], tusks: 1 } }
});

/* tom de pele aproximado da textura do corpo, tingido pelo skinT (para orelhas, chifres, cauda) */
function monSkin(L, k = 1) { const c = new THREE.Color('#c48a68').multiply(new THREE.Color(L.skinT || '#ffffff')); c.multiplyScalar(k); return c; }
function monMat(col, o = {}) { const m = new THREE.MeshStandardMaterial({ color: col, roughness: o.rough ?? .7, metalness: o.metal ?? 0, side: o.side ?? THREE.FrontSide, emissive: o.em ? new THREE.Color(o.em) : new THREE.Color(0), emissiveIntensity: o.ei ?? 1 }); m.userData.keep = true; return m; }
/* cone curvado (chifre, presa, cauda): a ponta se curva para trás */
function monHorn(r, h, bend, seg = 8) {
  const g = new THREE.ConeGeometry(r, h, seg, 8); g.translate(0, h / 2, 0); const P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { const y = P.getY(i), t = y / h; P.setZ(i, P.getZ(i) - bend * t * t * h); P.setY(i, y * (1 - Math.abs(bend) * t * t * .25)); }
  g.computeVertexNormals(); return g;
}

/* ---------- peças de cada criatura ---------- */
function monParts(root, L, lookKey) {
  const F = L.fx, B = REAL.bodies[L.body].B, bone = n => root.getObjectByName(n);
  const at = (obj, b, x, y, z, rx = 0, ry = 0, rz = 0) => { obj.position.set(x, y, z); obj.rotation.set(rx, ry, rz); root.add(obj); obj.updateMatrixWorld(true); bone(b).attach(obj); obj.traverse(o => { if (o.isMesh) { o.castShadow = true; o.userData.keep = true; } }); return obj; };
  const skin = monMat(monSkin(L), { rough: .62 }), hy = B.top, hz = B.head.z, ey = B.eyeY, fz = B.faceZ;
  root.userData.mon = {};
  if (F.ears) {
    const E = { elf: [.02, .15, .55, -.45], orc: [.026, .075, .25, -.15], gob: [.04, .14, .12, -.1] }[F.ears];
    for (const s of [1, -1]) { const m = new THREE.Mesh(monHorn(E[0], E[1], .15), skin); m.scale.z = .45; at(m, 'Head', s * .07, ey - .012, hz - .012, E[3], 0, -s * (Math.PI / 2 - E[2])); }
  }
  if (F.tusks) { const iv = monMat('#e8dcc0', { rough: .4 }); for (const s of [1, -1]) at(new THREE.Mesh(monHorn(.009, .045, -.3, 6), iv), 'Head', s * .024, ey - .088, fz - .018, .2, 0, -s * .25); }
  if (F.fangs) { const iv = monMat('#f0e8d0', { rough: .4 }); for (const s of [1, -1]) at(new THREE.Mesh(new THREE.ConeGeometry(.005, .02, 5), iv), 'Head', s * .012, ey - .075, fz - .004, Math.PI, 0, 0); }
  if (F.brow) { const m = new THREE.Mesh(new THREE.BoxGeometry(.11, .018, .03), skin); at(m, 'Head', 0, ey + .03, fz - .012, .25, 0, 0); }
  if (F.mohawk) { const hm = monMat(F.mohawk, { rough: .95 }); for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(.02, .06 - Math.abs(i - 2.5) * .006, .035), hm); at(m, 'Head', 0, hy - .01, hz + .06 - i * .03, -.2 + i * .08); } }
  if (F.horns) {
    const hc = monMat(F.horns === 'ram' ? '#3a2a20' : '#2a1a14', { rough: .45 });
    for (const s of [1, -1]) {
      if (F.horns === 'ram') { const t = new THREE.Mesh(new THREE.TorusGeometry(.055, .018, 8, 18, Math.PI * 1.5), hc); at(t, 'Head', s * .075, hy - .05, hz - .01, 0, s * Math.PI / 2, s > 0 ? .4 : Math.PI - .4); }
      else at(new THREE.Mesh(monHorn(.022, .14, .6), hc), 'Head', s * .045, hy - .025, hz + .03, -.2, 0, -s * .45);
    }
  }
  if (F.eyes) {
    const em = monMat('#000000', { em: F.eyes, ei: 4 }), g = new THREE.SphereGeometry(F.cyclops ? .03 : .0095, 10, 8);
    if (!F.cyclops && !F.bull) for (const s of [1, -1]) at(new THREE.Mesh(g, em), 'Head', s * B.eyeX, ey, fz - .016);
  }
  if (F.cyclops) {
    /* um olho só, grande, no meio da testa; os olhos humanos somem */
    root.traverse(o => { if (o.isMesh && /Eye/i.test(o.name)) o.visible = false; });
    const lid = new THREE.Mesh(new THREE.SphereGeometry(.052, 16, 12), skin); lid.scale.set(1.15, 1, .8); at(lid, 'Head', 0, ey + .01, fz - .03);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(.045, 16, 12), monMat('#f2ece0', { rough: .25 })); at(ball, 'Head', 0, ey + .01, fz - .012);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(.022, 12, 10), monMat('#2a1a08', { em: '#ff8a1a', ei: 2.2, rough: .2 })); iris.scale.z = .5; at(iris, 'Head', 0, ey + .01, fz + .028);
    const pup = new THREE.Mesh(new THREE.SphereGeometry(.009, 8, 6), monMat('#050302', { rough: .1 })); at(pup, 'Head', 0, ey + .01, fz + .036);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(.13, .026, .04), skin); at(brow, 'Head', 0, ey + .062, fz - .02, .35, 0, 0);
    const hn = new THREE.Mesh(monHorn(.02, .1, .5), monMat('#3a3028', { rough: .5 })); at(hn, 'Head', 0, hy - .02, hz + .05, -.3, 0, 0);
  }
  if (F.bull) {
    /* cabeça de touro: a cabeça humana encolhe a zero e uma cabeça de touro vai presa ao pescoço */
    const fur = monMat(F.bull, { rough: .95 }), dark = monMat('#1e140e', { rough: .9 }), iv = monMat('#e6dcc4', { rough: .35 }), g = new THREE.Group();
    const skull = new THREE.Mesh(new THREE.SphereGeometry(.13, 18, 14), fur); skull.scale.set(1, 1.05, 1.15); skull.position.set(0, .07, .02); g.add(skull);
    const snout = new THREE.Mesh(new THREE.SphereGeometry(.09, 16, 12), fur); snout.scale.set(1, .85, 1.25); snout.position.set(0, -.02, .15); g.add(snout);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(.07, 14, 10), dark); nose.scale.set(1.1, .7, .6); nose.position.set(0, -.03, .245); g.add(nose);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.035, .006, 6, 16), monMat('#c9a04a', { metal: .9, rough: .3 })); ring.position.set(0, -.075, .27); g.add(ring);
    for (const s of [1, -1]) {
      const hn = new THREE.Mesh(monHorn(.035, .3, -.55, 10), iv); hn.position.set(s * .1, .14, .02); hn.rotation.set(0, 0, -s * 1.25); g.add(hn);
      const ear = new THREE.Mesh(new THREE.SphereGeometry(.05, 10, 8), fur); ear.scale.set(1.4, .45, .8); ear.position.set(s * .15, .08, -.02); ear.rotation.z = s * .4; g.add(ear);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(.016, 8, 6), monMat('#000000', { em: '#ff3a1a', ei: 3 })); eye.position.set(s * .085, .09, .13); g.add(eye);
    }
    const mane = new THREE.Mesh(new THREE.SphereGeometry(.17, 14, 10, 0, Math.PI * 2, 0, Math.PI * .6), fur); mane.scale.set(1.15, .9, 1.1); mane.position.set(0, -.05, -.06); mane.rotation.x = Math.PI; g.add(mane);
    at(g, 'neck_01', 0, B.head.y + .03, hz + .01);
    const hd = bone('Head'); if (hd) hd.scale.setScalar(.001);
    root.traverse(o => { if (o.isMesh && /Eye/i.test(o.name)) o.visible = false; });
  }
  if (F.snakes) {
    /* cabelo de serpentes */
    const sk = monMat(F.snakes, { rough: .45 }), hd = new THREE.SphereGeometry(.014, 8, 6), hd2 = monMat('#2f4a22', { rough: .4 });
    for (let i = 0; i < 14; i++) {
      const a = i / 14 * Math.PI * 2, up = i % 2 ? .45 : .9, g = new THREE.Group(), s = new THREE.Mesh(monHorn(.012, .13 + (i % 3) * .02, .8, 6), sk); g.add(s);
      const h = new THREE.Mesh(hd, hd2); h.scale.set(1, .7, 1.5); h.position.set(0, .13, -.09); g.add(h);
      at(g, 'Head', Math.sin(a) * .06, hy - .06 + Math.cos(a) * .01, hz - .01 + Math.cos(a) * .06, Math.cos(a) * -up, 0, Math.sin(a) * up);
    }
  }
  if (F.circlet) { const t = new THREE.Mesh(new THREE.TorusGeometry(.085, .006, 6, 28), monMat(F.circlet, { metal: .9, rough: .3 })); t.scale.z = 1.12; at(t, 'Head', 0, ey + .045, hz, Math.PI / 2 - .15, 0, 0); }
  if (F.hood) { const h = new THREE.Mesh(new THREE.SphereGeometry(.12, 16, 12, 0, Math.PI * 2, 0, Math.PI * .62), monMat(F.hood, { rough: .95, side: THREE.DoubleSide })); h.scale.set(1, 1.05, 1.12); at(h, 'Head', 0, ey + .005, hz - .02, -.35, 0, 0); }
  if (F.cape) {
    const c = new THREE.Mesh(new THREE.PlaneGeometry(.42, .9, 4, 8), monMat(F.cape, { rough: .95, side: THREE.DoubleSide })); c.geometry.translate(0, -.45, 0);
    const P = c.geometry.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i); P.setZ(i, -Math.abs(y) * .12 - Math.cos(P.getX(i) * 9) * .015); } c.geometry.computeVertexNormals();
    at(c, 'spine_03', 0, B.neckY - .03, B.armZ - .11, .06, 0, 0); root.userData.mon.cape = c;
  }
  if (F.loin) {
    const lm = monMat(F.loin, { rough: .95, side: THREE.DoubleSide });
    for (const s of [1, -1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(.16, .3), lm); p.geometry.translate(0, -.15, 0); at(p, 'pelvis', 0, B.beltY - .01, s * .11 + .01, s * .12, 0, 0); }
  }
  if (F.claws) { const cm = monMat('#1a1210', { rough: .35 }); for (const [b, s] of [['hand_l', 1], ['hand_r', -1]]) for (let i = 0; i < 3; i++) at(new THREE.Mesh(monHorn(.006, .045, .6, 5), cm), b, s * (B.wrX + .1), B.armY - .01, B.head.z + .02 - i * .018, 0, 0, -s * Math.PI / 2); }
  if (F.tail) {
    const t = new THREE.Mesh(monHorn(.03, .75, -.9, 8), skin); const tip = new THREE.Mesh(new THREE.ConeGeometry(.045, .09, 4), monMat('#2a1410', { rough: .5 })); tip.scale.z = .3; tip.position.set(0, .75, .58); tip.rotation.x = 1.4; t.add(tip);
    const out = new THREE.Group(), sw = new THREE.Group(); sw.userData.tail = 1; out.add(sw); sw.add(t);
    at(out, 'pelvis', 0, B.beltY - .06, B.head.z - .1, -2.2, 0, 0);
  }
  if (F.wings) {
    const wm = monMat(F.wings, { rough: .8, side: THREE.DoubleSide }), bm = monMat('#2a0c0a', { rough: .6 });
    for (const s of [1, -1]) {
      const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(.18, .32); sh.lineTo(.62, .46); sh.lineTo(.9, .3);
      sh.quadraticCurveTo(.74, .16, .7, .02); sh.quadraticCurveTo(.56, .02, .5, -.12); sh.quadraticCurveTo(.36, -.08, .3, -.26); sh.quadraticCurveTo(.16, -.14, 0, -.12); sh.lineTo(0, 0);
      const g = new THREE.ShapeGeometry(sh, 6); if (s < 0) g.scale(-1, 1, 1);
      const out = new THREE.Group(), flap = new THREE.Group(); flap.userData.wing = s; out.add(flap); flap.add(new THREE.Mesh(g, wm));
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(.012, .008, .62, 5), bm); arm.rotation.z = -s * (Math.PI / 2 - .55); arm.position.set(s * .28, .32, 0); flap.add(arm);
      at(out, 'spine_03', s * .06, B.armY - .02, B.armZ - .13, 0, s * .5, 0);
    }
  }
  if (F.quiver) {
    const q = new THREE.Group(), lea = monMat('#3a2414', { rough: .85 }); const body = new THREE.Mesh(new THREE.CylinderGeometry(.045, .035, .42, 10, 1, true), lea); q.add(body);
    const wood = monMat('#6b4a2a'), fe = monMat('#e8e2d4', { side: THREE.DoubleSide });
    for (let i = 0; i < 5; i++) { const a = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .2, 4), wood); a.position.set((i % 3 - 1) * .02, .26, (i % 2) * .02 - .01); q.add(a); const f = new THREE.Mesh(new THREE.PlaneGeometry(.025, .07), fe); f.position.set(a.position.x, .33, a.position.z); f.rotation.y = i; q.add(f); }
    at(q, 'spine_03', .06, B.armY - .17, B.armZ - .14, -.12, 0, -.45);
  }
  if (F.bow && !L.noBow) { const hl = root.getObjectByName('handslotl'); if (hl) { const b = makeWeapon('bow', { left: true }); hl.add(b); b.traverse(o => { if (o.isMesh) o.userData.keep = true; }); } }
  return root;
}

/* ---------- armas novas ---------- */
{
  const _mw = makeWeapon;
  makeWeapon = function (kind, o = {}) {
    if (!['bow', 'club', 'greataxe', 'cleaver'].includes(kind)) return _mw(kind, o);
    const g = new THREE.Group(); g.name = 'arma_' + kind;
    const steel = gear('#8d9098', { rough: .35, metal: .95, grain: .4, scale: 80 }), dark = gear('#2b2b30', { rough: .45, metal: .9 }), wood = gear('#6b4024', { rough: .7, grain: 1, scale: 50 }), leather = gear('#3a2414', { rough: .8 });
    if (kind === 'bow') {
      /* arco élfico: arco de madeira escura no plano XZ, barriga para fora (+X, a direção do braço), corda e empunhadura */
      const R = .55, th = .65, bw = gear('#3a2418', { rough: .5, grain: 1, scale: 40 });
      const ag = new THREE.TorusGeometry(R, .013, 6, 28, th * 2); ag.rotateZ(-th); ag.translate(-R * Math.cos(th), 0, 0); ag.rotateX(Math.PI / 2);
      g.add(new THREE.Mesh(ag, bw));
      const sg = new THREE.CylinderGeometry(.0018, .0018, R * Math.sin(th) * 2, 3); sg.rotateX(Math.PI / 2); g.add(new THREE.Mesh(sg, gear('#e8e0cc', { rough: .9 })));
      const gg = new THREE.CylinderGeometry(.019, .019, .12, 8); gg.rotateX(Math.PI / 2); const grip = new THREE.Mesh(gg, leather); grip.position.x = R * (1 - Math.cos(th)); g.add(grip);
      g.position.x = -R * (1 - Math.cos(th));
      const holder = new THREE.Group(); holder.name = 'arma_bow'; holder.add(g); holder.traverse(m => { if (m.isMesh) m.castShadow = true; }); return holder;
    } else if (kind === 'club') {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(.09, .03, 1.1, 8), wood); c.rotation.x = Math.PI / 2; c.position.z = .45; g.add(c);
      for (let i = 0; i < 6; i++) { const k = new THREE.Mesh(new THREE.ConeGeometry(.025, .07, 5), dark); const a = i * 1.7; k.position.set(Math.cos(a) * .085, Math.sin(a) * .085, .75 + (i % 3) * .08); k.rotation.set(0, 0, a - Math.PI / 2); k.lookAt(k.position.clone().multiply(new V3(2, 2, 1))); k.rotateX(Math.PI / 2); g.add(k); }
      const wrap = new THREE.Mesh(new THREE.CylinderGeometry(.036, .036, .18, 8), leather); wrap.rotation.x = Math.PI / 2; wrap.position.z = .02; g.add(wrap);
    } else if (kind === 'greataxe') {
      const h = new THREE.Mesh(new THREE.CylinderGeometry(.024, .028, 1.35, 8), wood); h.rotation.x = Math.PI / 2; h.position.z = .45; g.add(h);
      const sh = new THREE.Shape(); sh.moveTo(0, -.06); sh.quadraticCurveTo(.16, -.24, .3, -.2); sh.quadraticCurveTo(.24, 0, .3, .2); sh.quadraticCurveTo(.16, .24, 0, .06); sh.lineTo(0, -.06);
      const hg = new THREE.ExtrudeGeometry(sh, { depth: .025, bevelEnabled: true, bevelSize: .008, bevelThickness: .006, bevelSegments: 1 }); hg.translate(0, 0, -.0125);
      for (const s of [1, -1]) { const b = new THREE.Mesh(hg, steel); b.position.z = 1.02; b.rotation.set(Math.PI / 2, 0, s > 0 ? 0 : Math.PI); b.rotation.order = 'YXZ'; g.add(b); }
      const cap = new THREE.Mesh(new THREE.ConeGeometry(.03, .12, 6), dark); cap.rotation.x = Math.PI / 2; cap.position.z = 1.18; g.add(cap);
    } else if (kind === 'cleaver') {
      const hd = new THREE.Mesh(new THREE.CylinderGeometry(.016, .018, .13, 8), leather); hd.rotation.x = Math.PI / 2; g.add(hd);
      const b = new THREE.Mesh(new THREE.BoxGeometry(.11, .008, .3), gear('#6e6a62', { rough: .55, metal: .8, grain: 1, scale: 40 })); b.position.set(o.left ? .03 : -.03, 0, .22); g.add(b);
    }
    g.traverse(m => { if (m.isMesh) m.castShadow = true; }); return g;
  };
}

/* ---------- montagem: buildPerson aplica as peças ---------- */
{
  const _bp = buildPerson;
  buildPerson = function (lookKey, noWeapon) { const r = _bp(lookKey, noWeapon); const L = LOOKS[lookKey]; if (L && L.fx) monParts(r, L, lookKey); return r; };
}

/* ---------- animações de quem é vivo (nada de andar de zumbi) ---------- */
const MON_ANIM = {
  goblin: { Idle: 'Idle_LookAround_Loop', Idle_Combat: 'Sword_Idle', Running_C: 'Sprint_Loop', Walking_D_Skeletons: 'Walk_Loop', Spawn_Ground_Skeletons: 'Jump_Land', '1H_Melee_Attack_Chop': 'Sword_Regular_A', Taunt: 'Idle_Rail_Call' },
  orc: { Idle: 'Idle_Loop', Idle_Combat: 'Idle_Shield_Loop', Running_C: 'Jog_Fwd_Loop', Walking_D_Skeletons: 'Walk_Loop', Spawn_Ground_Skeletons: 'Jump_Land', '1H_Melee_Attack_Chop': 'Sword_Heavy_A', Taunt: 'Idle_Rail_Call' },
  elfa: { Idle: 'Idle_Loop', Idle_Combat: 'Idle_Loop', Running_C: 'Jog_Fwd_Loop', Walking_D_Skeletons: 'Walk_Loop', Spawn_Ground_Skeletons: 'Jump_Land', '1H_Ranged_Shoot': 'Bow_Shoot', '1H_Melee_Attack_Chop': 'Punch_Cross' },
  cultista: { Idle: 'Spell_Simple_Idle_Loop', Idle_Combat: 'Spell_Simple_Idle_Loop', Running_C: 'Jog_Fwd_Loop', Walking_D_Skeletons: 'Walk_Loop', Spawn_Ground_Skeletons: 'Spell_Double_Enter' },
  demonio: { Idle: 'Idle_Loop', Idle_Combat: 'Idle_Loop', Running_C: 'Sprint_Loop', Walking_D_Skeletons: 'Jog_Fwd_Loop', Spawn_Ground_Skeletons: 'Jump_Land', '1H_Melee_Attack_Chop': 'Zombie_Scratch', Taunt: 'MonsterTransformation' },
  minotauro: { Idle: 'Idle_Loop', Idle_Combat: 'Sword_Idle', Running_C: 'Jog_Fwd_Loop', Walking_D_Skeletons: 'Walk_Loop', Spawn_Ground_Skeletons: 'Jump_Land', '1H_Melee_Attack_Chop': 'Sword_Heavy_B', Taunt: 'Idle_Rail_Call' },
  medusa: { Idle: 'Spell_Simple_Idle_Loop', Idle_Combat: 'Spell_Simple_Idle_Loop', Running_C: 'Walk_Loop', Walking_D_Skeletons: 'Walk_Loop', Spawn_Ground_Skeletons: 'Spell_Double_Enter' },
  ciclope: { Idle: 'Idle_Loop', Idle_Combat: 'Sword_Idle', Running_C: 'Walk_Loop', Walking_D_Skeletons: 'Walk_Loop', Spawn_Ground_Skeletons: 'Jump_Land', '2H_Melee_Attack_Chop': 'Sword_GroundPound', '2H_Melee_Attack_Spin': 'Sword_Heavy_C', '1H_Melee_Attack_Chop': 'Sword_Heavy_A', Taunt: 'Idle_Rail_Call' }
};

/* ---------- tipos ---------- */
TYPES.esqueleto = { ...TYPES.minion, name: 'Esqueleto da Cripta', file: 'minion' };
Object.assign(TYPES.minion, { name: 'Goblin Saqueador', file: 'goblin', scale: 1, speed: 4.8, lv: 1 });
Object.assign(TYPES.warrior, { name: 'Orc Guerreiro', file: 'orc', scale: 1.42, run: 'Running_C', speed: 3, bulk: [1.22, 1, 1.16], lv: 4 });
Object.assign(TYPES.rogue, { name: 'Elfa Arqueira Sombria', file: 'elfa', scale: 1.18, arrow: 1, lv: 3 });
Object.assign(TYPES.mage, { name: 'Cultista Demoníaco', file: 'cultista', flesh: 'blood', lv: 5 });
Object.assign(TYPES, {
  demonio: { name: 'Demônio Alado', file: 'demonio', scale: 1.3, hp: 95, speed: 5.4, dmg: 14, range: 1.8, chest: 1.5, rad: .8, run: 'Running_C', pts: 70, flesh: 'demon', bulk: [1.1, 1, 1.08], lv: 6 },
  minotauro: { name: 'Minotauro', file: 'minotauro', scale: 1.85, hp: 380, speed: 3.2, dmg: 24, range: 2.6, chest: 2.1, rad: 1.15, run: 'Running_C', pts: 160, ai: 'mino', bulk: [1.3, 1, 1.22], lv: 8 },
  medusa: { name: 'Medusa', file: 'medusa', scale: 1.25, hp: 140, speed: 2.6, dmg: 13, ranged: 'orb', keep: 15, chest: 1.5, rad: .8, run: 'Walking_D_Skeletons', pts: 90, petrify: 1, lv: 7 },
  ciclope: { name: 'Ciclope Ancestral', file: 'ciclope', scale: 2.7, hp: 2000, speed: 3.1, dmg: 26, range: 4.4, boss: true, chest: 3.2, rad: 1.9, run: 'Walking_D_Skeletons', pts: 1600, bulk: [1.32, 1, 1.25], lv: 12, killMsg: 'Ciclope Ancestral derrubado!' }
});
/* mortos-vivos continuam soltando lascas de osso; o resto sangra */
if (typeof ARM_UNDEAD !== 'undefined') { delete ARM_UNDEAD.warrior; delete ARM_UNDEAD.rogue; delete ARM_UNDEAD.mage; }

/* assets: montados uma vez, logo que o corpo realista termina de carregar */
function monRegister() {
  if (!assets || assets.goblin) return;
  for (const k of Object.keys(MON_ANIM)) assets[k] = { root: buildPerson(k), clips: aliasClips(ENEMY_ANIM, MON_ANIM[k]) };
}
{
  const _sh = setupHero;
  setupHero = function (k) { monRegister(); return _sh(k); };
  const _me = makeEnemy;
  makeEnemy = function (type) {
    monRegister(); const e = _me(type), T = TYPES[type];
    if (T.bulk && e.root) e.root.scale.set(T.scale * T.bulk[0], T.scale * T.bulk[1], T.scale * T.bulk[2]);
    /* as cópias (SkeletonUtils.clone) herdam o userData: achamos asas e cauda pelo marcador */
    if (LOOKS[T.file] && LOOKS[T.file].fx) { e.wings = []; e.root.traverse(o => { if (o.userData.wing) e.wings.push(o); if (o.userData.tail) e.tail = o; }); if (!e.wings.length) e.wings = null; }
    /* o ciclope não ganha a bola de brilho dos chefes antigos */
    if (type === 'ciclope') for (const c of [...e.root.children]) if (c.isSprite) e.root.remove(c);
    return e;
  };
}
/* ---------- comportamento ---------- */
/* Minotauro: persegue e golpeia; de tempos em tempos raspa o casco e dá uma investida em linha reta */
CAI.mino = function (e, dt, dist, dx, dz, face, slow, tg, tp) {
  const r = e.root; e.chCd = (e.chCd ?? rand(1.2, 2.5)) - dt; const sp = e.T.speed * (e.spMul || 1) * slow;
  if (e.st === 'prep') {
    face(); e.stT -= dt; if (Math.random() < dt * 12) puffDust(new V3(r.position.x + rand(-.6, .6), 0, r.position.z + rand(-.6, .6)), .7);
    if (e.stT <= 0) { e.st = 'charge'; e.stT = 1.25; e.didHit = false; e.chDir = new V3(dx, 0, dz).normalize(); eplay(e, 'Running_C', { force: true, speed: 1.7 }); sfx('roar'); }
    return;
  }
  if (e.st === 'charge') {
    e.stT -= dt; const v = e.chDir; r.position.x += v.x * sp * 3.4 * dt; r.position.z += v.z * sp * 3.4 * dt; r.rotation.y = Math.atan2(v.x, v.z);
    if (Math.random() < dt * 20) puffDust(new V3(r.position.x, 0, r.position.z), 1.1);
    if (!e.didHit && dist < e.T.rad + 1.2) { e.didHit = true; if (hurtTarget(tg, e.T.dmg * 1.4, r.position)) { shake += .4; sfx('slam'); } }
    if (e.stT <= 0 || e.didHit) { e.st = 'hit'; e.stT = .7; e.chCd = rand(5, 7); eplay(e, 'Idle_Combat', { force: true }); }
    return;
  }
  if (e.st === 'attack') return; /* tratado no laço geral */
  face(); let moving = false;
  if (dist > e.T.range * .85 && state === 'play') { r.position.x += dx / dist * sp * dt; r.position.z += dz / dist * sp * dt; moving = true; }
  if (e.chCd <= 0 && dist > 4.5 && dist < 18 && state === 'play') { e.st = 'prep'; e.stT = .8; eplay(e, 'Taunt', { once: true, force: true, speed: 1.4 }); num(chest(e).setY(e.T.chest * e.s + .6), 'Investida!', '#ff9a3d'); return; }
  if (dist < e.T.range + .3 && e.atk <= 0 && state === 'play') { e.st = 'attack'; e.didHit = false; e.stT = .95; e.hitAt = .45; eplay(e, '1H_Melee_Attack_Chop', { once: true, force: true, speed: 1.25, fade: .08 }); return; }
  eplay(e, moving ? e.T.run : 'Idle_Combat', { speed: moving ? 1.1 : 1 });
};

/* Medusa: o orbe dela, se acertar, deixa o jogador lento (pedra subindo pelas pernas) — ver powers.js (p.petrify) */
{
  const _es = enemyShoot;
  enemyShoot = function (e) { const n = eprojs.length; _es(e); if (e.T.petrify && eprojs.length > n) { const p = eprojs[eprojs.length - 1]; p.petrify = 1; p.m.traverse(o => { if (o.material && o.material.color) o.material.color.multiply(new THREE.Color(.5, 1.25, .45)); }); } };
}

/* ---------- por quadro: asas batendo, cauda balançando, lentidão da petrificação ---------- */
{
  const _ue = updEnemies;
  updEnemies = function (dt) {
    _ue(dt);
    for (const e of enemies) {
      if (e.dead && e.dying <= 0) continue;
      if (e.wings) { const k = e.st === 'chase' ? 10 : 4; for (const w of e.wings) { const s = w.userData.wing; w.rotation.y = s * Math.sin(time * k + e.id) * .5; } }
      if (e.tail) e.tail.rotation.z = Math.sin(time * 3 + e.id) * .35;
    }
    if (player.petT > 0) { player.petT -= dt; }
  };
  const _up = updPlayer;
  updPlayer = function (dt) {
    if (player.petT > 0 && !player.dead) { const p0 = player.pos.clone(); _up(dt); player.pos.lerp(p0, .6); if (H && Math.random() < dt * 8) darkSmoke(player.pos.x + rand(-.3, .3), .2, player.pos.z + rand(-.3, .3), .3, .5, [.3, .31, .28], { vy: .2, a: .4 }); return; }
    _up(dt);
  };
}

/* ---------- onde cada criatura aparece ---------- */
{
  /* ondas da arena: criaturas maiores aparecem com o tempo */
  const _wl = waveList;
  waveList = function (n) {
    const L = _wl(n);
    for (let i = 0; i < L.length; i++) {
      const t = L[i], r = Math.random();
      if (t === 'minion' && n >= 3 && r < .16) L[i] = 'demonio';
      else if (t === 'warrior' && n >= 4 && r < .2) L[i] = 'minotauro';
      else if (t === 'mage' && n >= 4 && r < .35) L[i] = 'medusa';
    }
    if (n % 5 === 0 && L[0] === 'boss' && n >= 10) L[0] = 'ciclope';
    return L;
  };
  /* regiões da Fronteira */
  if (typeof FPOOL !== 'undefined') Object.assign(FPOOL, {
    town: ['minion', 'minion', 'rogue', 'warrior'],
    canyon: ['demonio', 'minion', 'warrior', 'mage', 'vulture', 'demonio'],
    cem: ['esqueleto', 'esqueleto', 'ghost', 'ghost', 'mage'],
    mine: ['warrior', 'warrior', 'minion', 'kobold', 'minotauro'],
    forte: ['warrior', 'warrior', 'minion', 'rogue', 'minotauro'],
    trov: ['demonio', 'mage', 'demonio', 'vulture', 'minion'],
    oasis: ['rogue', 'rogue', 'medusa', 'scorpion', 'minion']
  });
}
