/* Poeira Arcana — Kits dos heróis: 4 elementos escolhidos + 2 poderes exclusivos, supergolpe próprio,
   níveis por herói e cores de roupa.
   Teclas: Q E R F = os 4 elementos do kit (na ordem escolhida) · C e V = poderes exclusivos.
   Script clássico: compartilha o escopo global com os demais arquivos de js/ (ordem definida em js/boot.js). */
const KIT_KEYS = ['q', 'e', 'r', 'f'], EX_KEYS = ['c', 'v'];
const KIT_DEF = { mage: ['fire', 'volt', 'tar', 'ice'], barbarian: ['fire', 'tar', 'wind', 'acid'], rogue: ['acid', 'shadow', 'tar', 'volt'], knight: ['ice', 'volt', 'fire', 'wind'] };
const SV = (d, extra = '') => `<svg viewBox="0 0 32 32">${extra}<path d="${d}" fill="currentColor" stroke="#2b1424" stroke-width="2.4" stroke-linejoin="round"/></svg>`;
const EXP = {
  mage: [
    { id: 'prisma', n: 'Prisma', cd: 12, d: 'Cristal no ponto mirado: disparos e poderes que passam por ele se dividem em 3, e o Trovão salta dele', ic: SV('M16 2 26 13 16 30 6 13z') },
    { id: 'orbes', n: 'Orbes Arcanos', cd: 14, lv: 2, d: 'Três orbes giram em volta por 10 s e ganham o elemento do último poder', ic: SV('M16 4a5 5 0 1 1 0 .1zM7 20a5 5 0 1 1 0 .1zM25 20a5 5 0 1 1 0 .1z') }
  ],
  barbarian: [
    { id: 'salto', n: 'Salto Sísmico', cd: 9, d: 'Salta até o ponto mirado e abre uma fenda. Piche ou Brasa na fenda vira Rio de Lava; Geada vira Estacas de Gelo', ic: SV('M4 27h24l-4-5-4 3-4-6-4 5-3-2zM16 3l5 7h-3v5h-4v-5h-3z') },
    { id: 'corrente', n: 'Corrente', cd: 10, lv: 2, d: 'Puxa e atordoa os inimigos perto do ponto mirado: junte todos antes de uma explosão', ic: SV('M8 10a6 6 0 0 1 9-2l-3 3a2 2 0 0 0-3 0l-4 4a2 2 0 0 0 3 3l2-2 3 2-3 3a6 6 0 0 1-8-8zM24 22a6 6 0 0 1-9 2l3-3a2 2 0 0 0 3 0l4-4a2 2 0 0 0-3-3l-2 2-3-2 3-3a6 6 0 0 1 8 8z') }
  ],
  rogue: [
    { id: 'armadilha', n: 'Armadilha', cd: 5, d: 'Armadilha que guarda o último elemento usado e explode quando pisam nela (até 3)', ic: SV('M3 20h26l-3 6H6zM5 20l3-8 3 8 3-8 2 8 2-8 3 8 3-8 3 8z') },
    { id: 'clone', n: 'Clone de Sombra', cd: 14, lv: 2, d: 'Um chamariz que atrai os inimigos por 6 s e explode marcando todos com Sombra', ic: SV('M16 3a5 5 0 1 1 0 .1zM8 29c0-9 3-14 8-14s8 5 8 14z') }
  ],
  knight: [
    { id: 'estandarte', n: 'Estandarte', cd: 18, d: 'Bandeira de 10 s: dentro dela a equipe causa 20% a mais de dano, sinergias 50% a mais, e quem está perto se cura', ic: SV('M7 3h3v26H7zM10 4h16l-4 5 4 5H10z') },
    { id: 'escudo', n: 'Escudo Arremessado', cd: 7, lv: 2, d: 'O escudo ricocheteia em até 5 inimigos levando o elemento do último poder e volta', ic: SV('M16 3l11 4v8c0 7-5 12-11 14C10 27 5 22 5 15V7z') }
  ]
};
const HULT = {
  mage: { id: 'chuva', n: 'Chuva Arcana', d: 'Chuva de meteoros de Brasa, Trovão e Geada no ponto mirado' },
  barbarian: { id: 'terremoto', n: 'Terremoto', d: 'Três tremores em volta: atordoam, arremessam e abrem fendas' },
  rogue: { id: 'danca', n: 'Dança das Lâminas', d: 'Salta entre até 8 inimigos com golpes críticos que marcam com Sombra' },
  knight: { id: 'juizo', n: 'Juízo', d: 'Um pilar de luz cai no ponto mirado: dano enorme, atordoa e cura aliados' }
};
const TINTS = [
  { id: 'padrao', n: 'Padrão', c: null, lv: 1, hex: '#d8cce6' }, { id: 'brasa', n: 'Brasa', c: [1.3, .72, .6], lv: 4, hex: '#ff9a7a' },
  { id: 'geada', n: 'Geada', c: [.72, .95, 1.35], lv: 6, hex: '#a8e6ff' }, { id: 'sombra', n: 'Sombra', c: [.72, .55, 1.15], lv: 8, hex: '#a77bff' }, { id: 'ouro', n: 'Ouro', c: [1.35, 1.12, .55], lv: 10, hex: '#ffd27a' }
];
Object.assign(COMBOS, { lava: { n: 'Rio de Lava', r: 'Piche ou Brasa na fenda do Salto Sísmico', c: '#ff6a2a' }, estacas: { n: 'Estacas de Gelo', r: 'Geada na fenda do Salto Sísmico', c: '#cfeaff' } });
for (const k of ['lava', 'estacas']) if (!COLCAT[COMBOS[k].c]) COLCAT[COMBOS[k].c] = 'combo';
Object.assign(ZLOOK, { rift: ['#2a1410', [2.4, .9, .35]], lava: ['#ff5a1a', [3, 1, .2]] });
cd.ex0 = 0; cd.ex1 = 0; CD.ex0 = 10; CD.ex1 = 10;
let kits = {}, heroXP = {}, tints = {};
try { kits = JSON.parse(localStorage.getItem('poeira-kits') || '{}') || {}; heroXP = JSON.parse(localStorage.getItem('poeira-niveis') || '{}') || {}; tints = JSON.parse(localStorage.getItem('poeira-cores') || '{}') || {}; } catch (e) { }
function saveKits() { try { localStorage.setItem('poeira-kits', JSON.stringify(kits)); localStorage.setItem('poeira-niveis', JSON.stringify(heroXP)); localStorage.setItem('poeira-cores', JSON.stringify(tints)); } catch (e) { } }
function kitOf(h) { const k = (kits[h] || []).filter(e => EL[e]); for (const e of KIT_DEF[h] || []) if (k.length < 4 && !k.includes(e)) k.push(e); return k.slice(0, 4); }
let curKit = kitOf(heroKey);
const kitEl = i => curKit[i], kitHas = el => curKit.includes(el), keyOf = el => (KIT_KEYS[curKit.indexOf(el)] || '?').toUpperCase();
const LVL_XP = n => 50 * n * (n - 1), HERO_MAX = 60; /* nível máximo do personagem (estilo MMORPG) */
function heroLvl(h) { const x = heroXP[h] || 0; let n = 1; while (n < HERO_MAX && x >= LVL_XP(n + 1)) n++; return n; }
const myUltKind = () => heroLvl(heroKey) >= 3 ? HULT[heroKey].id : 'chuva';
function gainXP(h, x) { const l0 = heroLvl(h); heroXP[h] = (heroXP[h] || 0) + Math.max(0, Math.round(x)); saveKits(); return { x: Math.round(x), l0, l1: heroLvl(h) }; }

/* ---------- interface do kit (aba Herói) ---------- */
function renderKit() {
  const box = $('kitp'); if (!box) return; const h = heroKey, D = HEROES[h], L = heroLvl(h), x = heroXP[h] || 0, k = kitOf(h), nx = L < HERO_MAX ? LVL_XP(L + 1) : x;
  const pct = L < HERO_MAX ? ((x - LVL_XP(L)) / (nx - LVL_XP(L)) * 100).toFixed(0) : 100;
  box.style.setProperty('--c', D.col);
  box.innerHTML = `<div class="kh"><strong>Kit do ${D.n}</strong><span>Nível ${L}${L < HERO_MAX ? ` · ${x}/${nx} XP` : ' · máximo'}</span></div><div class="xpb"><i style="width:${pct}%"></i></div>
<p class="kl">Elementos (escolha 4, na ordem das teclas Q, E, R, F)</p><div class="kels">${Object.entries(EL).map(([e, E]) => { const i = k.indexOf(e); return `<button class="kel${i >= 0 ? ' on' : ''}" data-el="${e}" style="--c:${E.hex}">${i >= 0 ? `<kbd>${KIT_KEYS[i].toUpperCase()}</kbd>` : ''}${E.name}</button>`; }).join('')}</div>
<p class="kl">Poderes exclusivos</p><ul class="kex">${EXP[h].map((P, i) => `<li class="${L < (P.lv || 1) ? 'lock' : ''}"><kbd>${EX_KEYS[i].toUpperCase()}</kbd><div><b>${P.n}</b>${L < (P.lv || 1) ? ` <small>libera no nível ${P.lv}</small>` : ''}<em>${P.d}</em></div></li>`).join('')}
<li class="${L < 3 ? 'lock' : ''}"><kbd>X</kbd><div><b>${HULT[h].n}</b>${L < 3 ? ' <small>libera no nível 3 (antes disso: Chuva Arcana)</small>' : ''}<em>${HULT[h].d}</em></div></li></ul>
<p class="kl">Cor da roupa</p><div class="kels">${TINTS.map(t => `<button class="ktn${(tints[h] || 'padrao') === t.id ? ' on' : ''}" data-t="${t.id}" style="--c:${t.hex}" ${L < t.lv ? 'disabled title="Nível ' + t.lv + '"' : ''}>${t.n}${L < t.lv ? ` <small>nv ${t.lv}</small>` : ''}</button>`).join('')}</div>`;
  box.querySelectorAll('.kel').forEach(b => b.addEventListener('click', () => toggleKitEl(b.dataset.el)));
  box.querySelectorAll('.ktn').forEach(b => b.addEventListener('click', () => { tints[h] = b.dataset.t; saveKits(); ui('select'); applyTint(H.root, b.dataset.t); renderKit(); netHeroChanged(); }));
}
function toggleKitEl(el) {
  const h = heroKey; let k = kitOf(h);
  if (k.includes(el)) { if (k.length <= 1) return; k = k.filter(e => e !== el); kits[h] = k; }
  else { k = (kits[h] || []).filter(e => EL[e]); if (k.length >= 4) k.shift(); k.push(el); kits[h] = k; }
  saveKits(); ui('select'); curKit = kitOf(h); applyKitHud(); renderKit();
}
function applyTint(root, id) {
  const T = TINTS.find(t => t.id === id) || TINTS[0];
  root.traverse(o => {
    if (!o.isMesh || o.userData.ol || o.userData.keep || !o.material || !o.material.color) return;
    if (o.material.userData && o.material.userData.cloth) { const c = T.c || [1, 1, 1]; o.material.userData.cloth.cTint.value.setRGB(c[0], c[1], c[2]); return; }
    if (!o.userData.baseCol) o.userData.baseCol = o.material.color.toArray();
    if (!o.userData.ownMat) { o.material = o.material.clone(); o.userData.ownMat = true; }
    const b = o.userData.baseCol, c = T.c || [1, 1, 1]; o.material.color.setRGB(b[0] * c[0], b[1] * c[1], b[2] * c[2]);
  });
}
function applyKitHud() {
  const slotsEl = $('slots'); if (!slotsEl) return; const D = HEROES[heroKey], L = heroLvl(heroKey);
  const order = { gun: 0, alt: 1, ex0: 6, ex1: 7, ult: 8, skill: 9, dodge: 10 };
  for (const e in EL) { const s = $('s-' + e); if (!s) continue; const i = curKit.indexOf(e); s.classList.toggle('hide', i < 0); s.style.order = i < 0 ? 99 : 2 + i; s.querySelector('b').textContent = i < 0 ? '' : KIT_KEYS[i].toUpperCase(); }
  for (const k in order) { const s = $('s-' + k); if (s) s.style.order = order[k]; }
  EXP[heroKey].forEach((P, i) => {
    const s = $('s-ex' + i); if (!s) return; s.style.setProperty('--c', D.col); s.querySelector('svg').outerHTML = P.ic; s.querySelector('span').textContent = P.n; s.querySelector('b').textContent = EX_KEYS[i].toUpperCase();
    s.classList.toggle('lock', L < (P.lv || 1)); CD['ex' + i] = P.cd;
  });
}

/* ---------- objetos dos poderes (atualizados em todas as telas; o dano só conta no anfitrião) ---------- */
const kitObjs = [], prisms = [], traps = [], decoys = [], banners = [], dq = [];
const ownerPos = () => { const r = NET.replay ? NET.cur : null; return r ? () => r.pos : () => player.pos; };
const ownerH = () => NET.replay && NET.cur ? NET.cur.H : H;
function delayed(t, fn) { dq.push({ t, fn }); }
function aimGround(maxD) { const off = aim.point.clone().setY(0).sub(player.pos).setY(0); if (off.length() > maxD) off.setLength(maxD); return player.pos.clone().add(off).setY(0); }
function bannerAt(p) { for (const b of banners) if (Math.hypot(p.x - b.x, p.z - b.z) < b.r) return b; return null; }
function decoyFor(e) { let best = null, bd = 18; for (const d of decoys) { const dd = Math.hypot(d.pos.x - e.root.position.x, d.pos.z - e.root.position.z); if (dd < bd) { bd = dd; best = d; } } return best ? { k: 'd' + best.id, pos: best.pos, rp: null, decoy: best } : null; }
function hitMods(e, cat, big) {
  let m = 1; if (banners.length && bannerAt(e.root.position)) m *= big ? 1.5 : 1.2;
  if (window.weakMod) m *= weakMod(e, cat); if (window.wxMod) m *= wxMod(cat); return m;
}
let decoySeq = 0;

function exPower(i) {
  const P = EXP[heroKey] && EXP[heroKey][i], key = 'ex' + i;
  if (!P || cd[key] > 0 || player.dead || state !== 'play') return;
  if (!NET.replay && heroLvl(heroKey) < (P.lv || 1)) { if (cd[key] <= 0) { cd[key] = .6; ui('error', .4); num(player.pos.clone().setY(2.8), `${P.n}: nível ${P.lv}`, '#c9c2d6'); } return; }
  cd[key] = P.cd * S.cdMul; const D = HEROES[heroKey], col = new THREE.Color(D.col), cc = [col.r * 2.4, col.g * 2.4, col.b * 2.4];
  if (!NET.replay) pop('combo', P.n, D.col);
  if (P.id === 'prisma') {
    const T = aimGround(20), g = new THREE.Group(); g.position.copy(T).setY(1.7);
    const cr = new THREE.Mesh(new THREE.OctahedronGeometry(.7), new THREE.MeshBasicMaterial({ color: HDR(2, 1.3, 3.2), transparent: true, opacity: .9 })); cr.scale.y = 1.5; outline(cr, .05); g.add(cr);
    const gl = glowSprite([1.3, .8, 2.4], 4); g.add(gl); scene.add(g); burst(add, g.position, 30, C.arcane, 6, .4, .5, { tile: 1 }); shock(T.clone().setY(.2), C.arcane, 3, .35, 'ring'); samp('glass', .5, 1.4); hshot('Spellcast_Raise', .5, 1.8);
    prisms.push({ g, cr, pos: g.position, t: 8 });
  } else if (P.id === 'orbes') {
    const own = ownerPos(), oH = ownerH(), orbs = [];
    for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(sph, new THREE.MeshBasicMaterial({ color: HDR(...C.arcane) })); m.scale.setScalar(.3); const gs = glowSprite(C.arcane, 1.6); gs.scale.setScalar(1.6 / .3); m.add(gs); scene.add(m); orbs.push(m); }
    sfx('combo'); hshot('Spellcast_Raise', .5, 1.8);
    kitObjs.push({ t: 10, a: 0, tick: 0, update(dt) {
      this.t -= dt; this.a += dt * 3.4; this.tick -= dt; const c = own(), el = oH.lastEl, col = el ? EL[el].col : C.arcane;
      orbs.forEach((m, k) => { const a = this.a + k * 2.094; m.position.set(c.x + Math.cos(a) * 2.3, 1.25 + Math.sin(this.a * 2 + k) * .25, c.z + Math.sin(a) * 2.3); m.material.color.setRGB(...col); if (Math.random() < .5) add.emit(m.position.x, m.position.y, m.position.z, 0, .3, 0, col, .25, .3, { tile: 1, a: .8 }); });
      if (this.tick <= 0) { this.tick = .12; for (const m of orbs) for (const e of enemies) { if (!alive(e) || (e.orbT || 0) > time) continue; if (chest(e).distanceTo(m.position) < e.T.rad + .7) { e.orbT = time + .4; if (el) applyEl(e, el, 7); else hit(e, 9, '#d6b4ff'); burst(add, m.position, 6, col, 3, .2, .2, { tile: 1 }); } } }
      return this.t > 0;
    }, remove() { orbs.forEach(m => scene.remove(m)); } });
  } else if (P.id === 'salto') {
    const T = aimGround(14); player.leap = { from: player.pos.clone(), to: T, t: 0, dur: .6 }; player.ground = false; player.vy = 0; player.inv = Math.max(player.inv, .65);
    hfull('Jump_Start', .2, { speed: 1.6, fade: .05 }); sfx('jump'); puff(player.pos.clone().setY(.2), 10, [.95, .75, .55], 4, 1, .6, { up: 2 }); fovK = 6;
  } else if (P.id === 'corrente') {
    const T = aimGround(16), hp = handPos(); let n = 0; shock(T.clone().setY(.2), [1.6, 1.5, 1.7], 7, .4, 'ring'); sfx('metal'); samp('metal', .6);
    for (const e of within(T, 7)) { n++; bolt(hp, chest(e), .3, [1.3, 1.25, 1.4], 3, 8); const dx = T.x - e.root.position.x, dz = T.z - e.root.position.z, d = Math.hypot(dx, dz) || 1; if (!e.T.boss) e.kv.set(dx / d * Math.min(16, d * 2.6), 0, dz / d * Math.min(16, d * 2.6)); e.stun = Math.max(e.stun, e.T.boss ? .3 : 1); hit(e, 10, D.col); }
    hshot(n ? '2H_Melee_Attack_Slice' : 'Throw', .45, 1.8); if (n) shake += .25;
  } else if (P.id === 'armadilha') {
    const T = aimGround(12), el = ownerH().lastEl || null, colA = el ? EL[el].col : C.arcane, owner = NET.replay && NET.cur ? NET.cur.pid : -9;
    const mine = traps.filter(t => t.owner === owner); if (mine.length >= 3) removeTrap(mine[0]);
    const g = new THREE.Group(); g.position.copy(T); mk(new THREE.CylinderGeometry(.75, .85, .14, 12), toon('#5a4a5e'), g, 0, .07, 0, { ol: .03 });
    for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; mk(new THREE.ConeGeometry(.08, .35, 4), toon('#d8d0e0'), g, Math.cos(a) * .6, .3, Math.sin(a) * .6, { ol: false, rz: Math.cos(a) * .4, rx: -Math.sin(a) * .4 }); }
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(.18), new THREE.MeshBasicMaterial({ color: HDR(...colA) })); gem.position.y = .3; g.add(gem); const gl = glowSprite(colA, 1.5); gl.position.y = .3; g.add(gl);
    scene.add(g); traps.push({ g, gem, gl, el, x: T.x, z: T.z, t: 25, arm: .6, owner }); sfx('knife'); hshot('Throw', .4, 2);
  } else if (P.id === 'clone') {
    const src = ownerH().root, c = SkeletonUtils.clone(src), mat = new THREE.MeshBasicMaterial({ color: HDR(.55, .2, 1.3), transparent: true, opacity: .55, depthWrite: false });
    c.traverse(o => { if (o.isMesh && !o.userData.ol) o.material = mat; }); const f = new V3(Math.sin(yaw), 0, Math.cos(yaw)), p = player.pos.clone().addScaledVector(f, 2.5).setY(0); collide(p, .5);
    c.position.copy(p); c.rotation.y = yaw; scene.add(c); puff(p.clone().setY(.8), 30, [.45, .35, .6], 5, 1.8, 1.2, { up: 1, a: .8 }); sfx('dodge'); samp('cloth', .6);
    decoys.push({ id: ++decoySeq, g: c, mat, pos: p, t: 6 });
  } else if (P.id === 'estandarte') {
    const p = player.pos.clone().setY(0), g = new THREE.Group(); g.position.copy(p);
    mk(new THREE.CylinderGeometry(.08, .1, 4, 6), toon('#6a5a4a'), g, 0, 2, 0, { ol: .03 }); mk(new THREE.SphereGeometry(.16, 8, 6), toon('#ffd27a'), g, 0, 4.05, 0);
    const flag = mk(new THREE.BoxGeometry(1.6, 1, .05), toon(D.col, { rim: .6 }), g, .85, 3.4, 0, { ol: .03 });
    const ring = new THREE.Mesh(new THREE.RingGeometry(5.6, 6, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: HDR(2.6, 2, .8), transparent: true, opacity: .7, blending: THREE.AdditiveBlending, depthWrite: false })); ring.position.y = .08; g.add(ring);
    scene.add(g); banners.push({ g, flag, ring, x: p.x, z: p.z, r: 6, t: 10 }); shock(p.clone().setY(.2), C.gold, 6, .45, 'ring'); sfx('combo'); hshot('Cheer', .6, 1.6);
  } else if (P.id === 'escudo') {
    const first = (aim.enemy && alive(aim.enemy)) ? aim.enemy : nearest(aim.point, 6) || nearest(player.pos, 18); const own = ownerPos(), el = ownerH().lastEl || null;
    const m = assets.shield.clone(); m.scale.setScalar(1.4); const from = handPos(); m.position.copy(from); scene.add(m); sfx('swish'); hshot('Throw', .4, 2);
    const S0 = { m, pos: m.position, tgt: first, hitSet: [], el, ret: !first, life: 4, dir: new V3(Math.sin(yaw), 0, Math.cos(yaw)) };
    kitObjs.push({ update(dt) {
      S0.life -= dt; S0.m.rotation.y += dt * 18; const col = S0.el ? EL[S0.el].col : C.gold; add.emit(S0.pos.x, S0.pos.y, S0.pos.z, 0, 0, 0, col, .35, .25, { a: .8 });
      let to; if (!S0.ret && S0.tgt && alive(S0.tgt)) to = chest(S0.tgt); else if (!S0.ret && !S0.tgt) { S0.pos.addScaledVector(S0.dir, 30 * dt); if (S0.life < 3.4) S0.ret = true; return true; } else { S0.ret = true; to = own().clone().setY(1.3); }
      const v = to.clone().sub(S0.pos), d = v.length(); S0.pos.addScaledVector(v.normalize(), Math.min(d, 34 * dt));
      if (!S0.ret && d < .9) { const e = S0.tgt; S0.hitSet.push(e); hit(e, 24, D.col); if (!e.dead && S0.el) applyEl(e, S0.el, 10); if (!e.T.boss) e.kv.addScaledVector(v, 4); burst(add, S0.pos, 12, C.gold, 5, .3, .25, { tile: 1 }); samp('metal', .45, 1.2); S0.tgt = S0.hitSet.length < 5 ? nearest(e.root.position, 11, S0.hitSet) : null; if (!S0.tgt) S0.ret = true; }
      if (S0.ret && d < 1.2) return false; return S0.life > 0;
    }, remove() { scene.remove(S0.m); } });
  }
}
function removeTrap(t) { scene.remove(t.g); const i = traps.indexOf(t); if (i >= 0) traps.splice(i, 1); }
function trapBoom(t) {
  const p = new V3(t.x, .4, t.z); removeTrap(t); shock(p, t.el ? EL[t.el].col : C.arcane, 3.6, .35, 'sphere', { a: .7 }); sfx('boom'); shake += .25; decal(p, 1.6);
  if (t.el === 'tar' || t.el === 'ice' || t.el === 'acid') landBlob(new V3(t.x, 0, t.z), t.el);
  else if (t.el === 'fire') fireExplode(p);
  else if (t.el === 'shadow') shadowBurst(p);
  else if (t.el === 'wind') { makeTornado(new V3(t.x, 0, t.z), new V3(Math.sin(yaw), 0, Math.cos(yaw))); }
  else if (t.el === 'volt') { bolt(p.clone().add(new V3(rand(-2, 2), 26, rand(-2, 2))), p, .25, C.volt, 6, 14); for (const z of zones) if (inZone(z, p)) zoneEl(z, 'volt'); }
  for (const e of within(p, 3.6)) { if (t.el) applyEl(e, t.el, 30); else hit(e, 34, '#d6b4ff'); }
  propsIn(p, 3.6);
}
function leapLand(p) {
  const c = p.clone().setY(.2); shock(c, [2.4, 1.4, .7], 5, .45, 'ring'); shock(c, [2.6, 1.2, .5], 4, .35, 'sphere', { a: .45 }); puff(c, 24, [.95, .75, .55], 7, 1.8, 1.1, { up: 2, jit: 2 }); burst(smoke, c, 16, [.6, .45, .38], 8, .3, .8, { gr: -18, up: 5, tile: 3 });
  shake += .6; sfx('slam'); decal(p, 2.6); propsIn(p, 4.2);
  for (const e of within(p, 4.2)) { hit(e, 35, HEROES.barbarian.col, true); if (!e.dead) { e.stun = Math.max(e.stun, e.T.boss ? .3 : .9); if (!e.T.boss) { const dx = e.root.position.x - p.x, dz = e.root.position.z - p.z, d = Math.hypot(dx, dz) || 1; e.kv.set(dx / d * 9, 0, dz / d * 9); } } }
  const ex = zones.find(z => inZone(z, p) && z.type !== 'rift'); if (ex) zoneEl(ex, 'fire' === ex.type ? 'fire' : 'volt');
  makeZone(p.x, p.z, 'rift', 3.4, 8);
}
function tickLeap(dt, local) {
  const L = player.leap; if (!L) return; L.t += dt; const k = Math.min(1, L.t / L.dur);
  if (local) { player.pos.x = L.from.x + (L.to.x - L.from.x) * k; player.pos.z = L.from.z + (L.to.z - L.from.z) * k; player.pos.y = Math.max(.02, Math.sin(k * Math.PI) * 4.5); player.vy = 0; add.emit(player.pos.x, player.pos.y + 1, player.pos.z, 0, 0, 0, C.blood, .3, .3, { a: .6 }); }
  if (k >= 1) { player.leap = null; if (local) { player.pos.y = 0; player.vy = -1; } leapLand(L.to); }
}
function riftEl(z, el, c) {
  if (el === 'tar' || el === 'fire') { z.type = 'lava'; z.t = 7; z.combo = true; z.r = Math.min(5.5, z.r * 1.25); combo('lava'); flashL(c, [3, 1, .2], 100, 22); shake += .4; burst(add, c, 90, [3, 1, .2], 9, .55, .8, { up: 4, jit: z.r * .6 }); shock(c, [3, .9, .2], z.r * 1.4, .5, 'ring'); sfx('fboom'); }
  else if (el === 'ice') { combo('estacas'); z.t = 0; sfx('shatter'); shock(c, C.ice, z.r * 1.5, .45, 'ring'); for (let i = 0; i < 12; i++) { const q = randIn(z); burst(add, q.setY(.5), 8, C.ice, 7, .4, .5, { up: 8, tile: 3, spin: 8 }); } for (const e of enemies) if (alive(e) && Math.hypot(e.root.position.x - z.x, e.root.position.z - z.z) < z.r + .6) { hit(e, 42 * S.comboDmg, COMBOS.estacas.c, true); if (!e.dead) { chill(e, 2.2); e.stun = Math.max(e.stun, .6); } } }
}
function updZoneExtra(z, dt, inside) {
  if (z.type === 'rift') { const k = .6 + .3 * Math.sin(time * 5 + z.x); z.rimM.color.setRGB(2.4 * k, .9 * k, .35 * k); if (Math.random() < dt * 6) { const q = randIn(z); smoke.emit(q.x, .3, q.z, 0, rand(.4, 1), 0, [.7, .55, .45], .5, .9, { tile: 2, a: .4, grow: 1.4 }); } }
  else { const fl = .8 + .3 * Math.sin(time * 14 + z.x); z.rimM.color.setRGB(3 * fl, 1.1 * fl, .2); z.coreM.color.setRGB(1.2 * fl, .3 * fl, .05);
    const n = Math.ceil(z.r * z.r * 8 * dt + Math.random()); for (let k = 0; k < n; k++) { const q = randIn(z); add.emit(q.x, .2, q.z, rand(-.3, .3), rand(1.5, 4), rand(-.3, .3), Math.random() < .5 ? [3, 1, .2] : C.ember, rand(.4, .8), rand(.4, .7), { gr: 1.5, a: .8, tile: Math.random() < .3 ? 3 : 0 }); }
    inside.forEach(e => { if (e.ward === 'fire') return; e.burn = Math.max(e.burn, 1.5); dot(e, 22 * dt * S.comboDmg, COMBOS.lava.c); }); }
}
function prismCheck(p) {
  for (const pr of prisms) if (p.pos.distanceTo(pr.pos) < 1.4) {
    p.split = true; for (const a of [-.32, .32]) { spawnProj(p.type, p.pos.clone(), p.vel.clone().applyAxisAngle(new V3(0, 1, 0), a), { life: Math.max(.6, p.life), grav: p.grav, el: p.el, small: p.small, pierce: p.pierce, dmg: p.dmg }); projs[projs.length - 1].split = true; }
    burst(add, pr.pos, 16, C.arcane, 5, .3, .3, { tile: 1 }); samp('glass', .3, 1.8); return;
  }
}
function prismBolt(gp, targets) {
  for (const pr of prisms) if (pr.pos.distanceTo(new V3(gp.x, pr.pos.y, gp.z)) < 5 || targets.some(e => e.root.position.distanceTo(new V3(pr.pos.x, 0, pr.pos.z)) < 5)) {
    const ex = [...targets]; for (let i = 0; i < 3; i++) { const n = nearest(pr.pos, 14, ex); if (!n) break; ex.push(n); bolt(pr.pos, chest(n), .22, C.volt, 4); applyEl(n, 'volt', 22); }
    burst(add, pr.pos, 20, C.volt, 6, .3, .3, { tile: 1 }); return;
  }
}

/* ---------- supergolpes dos heróis ---------- */
function heroUlt(kind) {
  const D = HEROES[heroKey], local = !NET.replay; wflash = .35; sfx('roar'); pop('combo', (Object.values(HULT).find(u => u.id === kind) || {}).n || 'Supergolpe!', D.col);
  if (kind === 'terremoto') {
    const c = player.pos.clone().setY(0); hfull('2H_Melee_Attack_Chop', .7, { speed: 1, fade: .05 });
    [6, 8.5, 11].forEach((r, i) => delayed(.15 + i * .45, () => {
      shock(c.clone().setY(.2), [2.6, 1.2, .5], r, .5, 'ring'); puff(c.clone().setY(.3), 26, [.95, .75, .55], r * .9, 2, 1.2, { jit: r * .6 }); burst(smoke, c.clone().setY(.3), 20, [.6, .45, .38], r, .35, .9, { gr: -18, up: 6, tile: 3, jit: r * .5 });
      shake += .7; sfx('slam'); decal(c, r * .45); propsIn(c, r);
      for (const e of within(c, r)) { hit(e, 38, D.col, true); if (!e.dead) { e.stun = Math.max(e.stun, e.T.boss ? .5 : 1.3); if (!e.T.boss) { const dx = e.root.position.x - c.x, dz = e.root.position.z - c.z, d = Math.hypot(dx, dz) || 1; e.kv.set(dx / d * 10, 0, dz / d * 10); } } }
      if (i === 2) for (let k = 0; k < 3; k++) { const a = k * 2.094 + rand(0, 1), d = rand(4, 8); makeZone(c.x + Math.cos(a) * d, c.z + Math.sin(a) * d, 'rift', 3, 8); }
    }));
  } else if (kind === 'danca') {
    const tg = [], from = player.pos.clone(); let cur = from; for (let i = 0; i < 8; i++) { const n = nearest(cur, i ? 10 : 18, tg); if (!n) break; tg.push(n); cur = n.root.position; }
    if (local) player.inv = Math.max(player.inv, .3 + tg.length * .18);
    let prev = from.clone().setY(1.2);
    tg.forEach((e, i) => delayed(.08 + i * .18, () => {
      const to = e.root.position.clone(); for (let k = 0; k <= 6; k++) { const q = prev.clone().lerp(to.clone().setY(1.2), k / 6); add.emit(q.x, q.y, q.z, 0, .3, 0, k % 2 ? C.shadow : [2.4, 2.6, 2.8], .4, .35, { tile: 1 }); }
      prev = to.clone().setY(1.2); samp('knife', .5, 1.2);
      if (alive(e)) { hit(e, 38, '#8dff9a', true); num(chest(e).setY(e.T.chest + 1.3), 'Crítico!', '#ffe08a', true); if (!e.dead) markE(e); }
      if (local && !player.dead) { const d = to.clone().sub(player.pos).setY(0); const L = d.length(); if (L > 1.2) player.pos.add(d.setLength(L - 1)); collide(player.pos, .55); hfull('Dodge_Forward', .16, { speed: 2.4, fade: .04 }); }
    }));
  } else if (kind === 'juizo') {
    const T = aimGround(24); hshot('Cheer', .8, 1.4); const heal = local;
    tele(T, 7, .75, () => {
      for (let i = 0; i < 4; i++) bolt(T.clone().add(new V3(rand(-1, 1), 40, rand(-1, 1))), T.clone().setY(.2), .35, [3, 2.6, 1.4], 12, 18);
      shock(T.clone().setY(.5), [3, 2.4, 1], 7, .5, 'sphere', { a: .8 }); shock(T.clone().setY(.2), [3, 2.2, .8], 9, .55, 'ring'); burst(add, T.clone().setY(1), 90, [3, 2.4, 1], 12, .55, .8, { up: 6, tile: 1 });
      flashL(T, [3, 2.6, 1.4], 160, 30); wflash = Math.max(wflash, .5); shake += 1; sfx('boom'); decal(T, 3.5); propsIn(T, 7);
      for (const e of within(T, 7)) { hit(e, 95, '#ffd27a', true); if (!e.dead) e.stun = Math.max(e.stun, e.T.boss ? .8 : 2); }
      if (heal && !player.dead && Math.hypot(player.pos.x - T.x, player.pos.z - T.z) < 8) { player.hp = Math.min(player.maxHp, player.hp + 30); num(player.pos.clone().setY(2.6), '+30', '#8dff9a', true); }
    });
  }
}

/* ---------- atualização ---------- */
function updKits(dt) {
  for (let i = dq.length - 1; i >= 0; i--) { dq[i].t -= dt; if (dq[i].t <= 0) { const f = dq[i].fn; dq.splice(i, 1); try { f(); } catch (err) { console.error(err); } } }
  for (let i = kitObjs.length - 1; i >= 0; i--) { let keep = false; try { keep = kitObjs[i].update(dt); } catch (err) { console.error(err); } if (!keep) { kitObjs[i].remove(); kitObjs.splice(i, 1); } }
  for (let i = prisms.length - 1; i >= 0; i--) { const p = prisms[i]; p.t -= dt; p.cr.rotation.y += dt * 2; p.g.position.y = 1.7 + Math.sin(time * 2) * .15; if (Math.random() < .3) add.emit(p.pos.x, p.pos.y, p.pos.z, rand(-1, 1), rand(-1, 1), rand(-1, 1), C.arcane, .2, .4, { tile: 1 }); if (p.t <= 0) { scene.remove(p.g); burst(add, p.pos, 20, C.arcane, 5, .3, .4, { tile: 3 }); prisms.splice(i, 1); } }
  for (let i = traps.length - 1; i >= 0; i--) { const t = traps[i]; t.t -= dt; t.arm -= dt; t.gem.rotation.y += dt * 3; t.gl.material.opacity = .5 + Math.sin(time * 6) * .3; if (t.t <= 0) { removeTrap(t); continue; } if (t.arm <= 0 && enemies.some(e => alive(e) && !(e.root.position.y > 2.5) && Math.hypot(e.root.position.x - t.x, e.root.position.z - t.z) < 1.4 + e.T.rad * .4)) trapBoom(t); }
  for (let i = decoys.length - 1; i >= 0; i--) {
    const d = decoys[i]; d.t -= dt; d.mat.opacity = .45 + Math.sin(time * 8) * .12; if (Math.random() < .4) smoke.emit(d.pos.x + rand(-.5, .5), rand(.3, 1.8), d.pos.z + rand(-.5, .5), 0, .4, 0, [.45, .35, .6], .6, .7, { tile: 2, a: .4, grow: 1.4 });
    if (d.t <= 0) { scene.remove(d.g); decoys.splice(i, 1); const p = d.pos.clone().setY(1); shock(p, C.shadow, 4.5, .4, 'sphere', { a: .7 }); burst(add, p, 50, C.shadow, 8, .45, .6, { tile: 1 }); sfx('boom'); for (const e of within(p, 4.5)) { hit(e, 25, EL.shadow.hex); if (!e.dead) markE(e); } }
  }
  for (let i = banners.length - 1; i >= 0; i--) {
    const b = banners[i]; b.t -= dt; b.flag.rotation.y = Math.sin(time * 4) * .25; b.ring.material.opacity = .5 + Math.sin(time * 5) * .2; if (Math.random() < .5) { const a = Math.random() * 6.283; add.emit(b.x + Math.cos(a) * b.r, .2, b.z + Math.sin(a) * b.r, 0, rand(.8, 1.6), 0, C.gold, .25, .7, { tile: 1 }); }
    if (!player.dead && state === 'play' && Math.hypot(player.pos.x - b.x, player.pos.z - b.z) < b.r) player.hp = Math.min(player.maxHp, player.hp + 4 * dt);
    if (b.t <= 0) { scene.remove(b.g); banners.splice(i, 1); }
  }
}
function resetKits() {
  dq.length = 0; for (const o of kitObjs) o.remove(); kitObjs.length = 0; for (const p of prisms) scene.remove(p.g); prisms.length = 0; for (const t of [...traps]) removeTrap(t);
  for (const d of decoys) scene.remove(d.g); decoys.length = 0; for (const b of banners) scene.remove(b.g); banners.length = 0; player.leap = null;
}
renderGrim();
