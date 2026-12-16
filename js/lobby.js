/* Poeira Arcana — Lobby (conceito 5 do Figma) e tela de Herói & Grimório (conceito 6).
   Lobby: varanda de madeira ao entardecer com fogueira, carroça e caixa d'água; os heróis de quem está na sala
   ficam lado a lado (o seu e os dos amigos, em 3D e animados), as vagas livres são silhuetas com "+ Convidar".
   À direita, o pergaminho da sala: código, convite, modo de jogo com prévia e INICIAR JORNADA.
   Embaixo: HERÓI, GRIMÓRIO e OPÇÕES. A tela de herói tem os cartões das classes, o herói girando no centro,
   o pergaminho com atributos e o grimório aberto com os 4 feitiços equipados e os 14 do jogo.
   Script clássico: compartilha o escopo global com os demais arquivos de js/ (ordem definida em js/boot.js). */
const LOB = { view: 'lobby', g: null, av: new Map(), sil: [], rot: 0, drag: null, sel: 0, fireT: 0, built: false, cam: { p: new V3(), t: new V3(), k: 0 } };
const LOB_X = [-3, -1, 1, 3], LOB_Y = .32, LOB_CAM = { x: 1.25 };
const HERO_SUB = { mage: 'Mago Pistoleiro', barbarian: 'Fera da Fronteira', rogue: 'Pistoleira Fantasma', knight: 'Xerife de Aço' };
const HERO_ST = { mage: [55, 70, 55], barbarian: [100, 85, 40], rogue: [45, 80, 95], knight: [80, 60, 50] };
const HERO_IC = {
  mage: '<svg viewBox="0 0 32 32"><g fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="16" cy="16" r="9"/><path d="M16 2v28M2 16h28M7 7l18 18M25 7 7 25"/></g><path d="M16 9l2 7-2 7-2-7z" fill="currentColor"/></svg>',
  barbarian: '<svg viewBox="0 0 32 32"><path d="M5 6c3 0 5 2 6 5h10c1-3 3-5 6-5-1 4-3 7-6 8v5c0 4-2 8-5 9-3-1-5-5-5-9v-5c-3-1-5-4-6-8z" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="13" cy="17" r="1.3" fill="currentColor"/><circle cx="19" cy="17" r="1.3" fill="currentColor"/></svg>',
  rogue: '<svg viewBox="0 0 32 32"><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M3 12h13l2 3H8l-2 6H3z"/><path d="M29 12H16l-2 3h10l2 6h3z"/></g></svg>',
  knight: '<svg viewBox="0 0 32 32"><g fill="none" stroke="currentColor" stroke-width="1.6"><path d="M16 3l3 10 10 3-10 3-3 10-3-10-10-3 10-3z"/><circle cx="16" cy="16" r="4"/></g></svg>'
};
const ROSE = '<svg viewBox="0 0 64 64"><g fill="none" stroke="currentColor" stroke-width="1.2" opacity=".9"><circle cx="32" cy="32" r="20"/><circle cx="32" cy="32" r="13"/></g><path d="M32 4l4 24 24 4-24 4-4 24-4-24-24-4 24-4z" fill="currentColor" opacity=".85"/><path d="M32 16l2 14 14 2-14 2-2 14-2-14-14-2 14-2z" fill="#0b0907" opacity=".55"/></svg>';

/* ================= cenário 3D da varanda ================= */
function lobBuild() {
  if (LOB.built) return; LOB.built = true;
  const g = new THREE.Group(); g.name = 'lobby'; scene.add(g); LOB.g = g;
  const wood = realMat('#6a4528', { rough: .9, grain: .9, scale: 3.5, bump: 1.4 }), wood2 = realMat('#4a2e1a', { rough: .92, grain: .9, scale: 3, bump: 1.2 }), wood3 = realMat('#7d5532', { rough: .88, grain: .8, scale: 3.5 });
  const iron = realMat('#2a2522', { rough: .5, metal: .7, grain: .4 }), stone = realMat('#6a625a', { rough: .95, grain: .8, scale: 2.5, bump: 2 });
  /* assoalho de tábuas */
  for (let i = 0; i < 24; i++) { const z = -2.1 + i * .27, w = .25, m = i % 3 === 0 ? wood3 : i % 3 === 1 ? wood : wood2; const p = mk(new THREE.BoxGeometry(15.2, .12, w), m, g, rand(-.06, .06), LOB_Y - .06 - (i % 2) * .008, z); p.castShadow = false; }
  mk(new THREE.BoxGeometry(15.4, .34, .3), wood2, g, 0, .14, 4.4); mk(new THREE.BoxGeometry(15.4, .1, .32), wood, g, 0, .05, 4.75, { shadow: false });
  /* postes e pedaço do telhado só nos cantos (como no conceito) */
  for (const [x, z] of [[-4.3, 1.2], [-4.3, -2], [6.4, 1.2], [6.4, -2]]) { mk(new THREE.BoxGeometry(.3, 4.6, .3), wood2, g, x, 2.3, z); mk(new THREE.BoxGeometry(.9, .14, .14), wood2, g, x + (x < 0 ? .38 : -.38), 3.95, z, { rz: x < 0 ? -.75 : .75 }); }
  for (const z of [1.2, -2]) { mk(new THREE.BoxGeometry(3.4, .3, .3), wood2, g, -5.5, 4.45, z); mk(new THREE.BoxGeometry(3.4, .3, .3), wood2, g, 7.6, 4.45, z); }
  for (let i = 0; i < 5; i++) { mk(new THREE.BoxGeometry(.16, .22, 3.6), wood, g, -6.9 + i * .62, 4.68, -.4); mk(new THREE.BoxGeometry(.16, .22, 3.6), wood, g, 6.2 + i * .62, 4.68, -.4); }
  mk(new THREE.BoxGeometry(3.4, .06, 3.8), wood2, g, -5.5, 4.83, -.4, { rx: .03 }); mk(new THREE.BoxGeometry(3.4, .06, 3.8), wood2, g, 7.6, 4.83, -.4, { rx: .03 });
  /* parapeito atrás */
  mk(new THREE.BoxGeometry(15, .12, .12), wood2, g, 0, 1.25, -2); for (let i = 0; i < 16; i++) mk(new THREE.BoxGeometry(.1, .95, .08), wood, g, -7 + i * .93, .8, -2);
  /* lampiões nos postes */
  LOB.lamps = [];
  for (const [x, z] of [[-4.3, -2], [6.4, 1.2]]) {
    const L = new THREE.Group(); L.position.set(x + (x < 0 ? .32 : -.32), 3.05, z + .02); g.add(L);
    mk(new THREE.CylinderGeometry(.13, .16, .36, 8), iron, L, 0, 0, 0); mk(new THREE.ConeGeometry(.2, .16, 8), iron, L, 0, .26, 0);
    const gl = new THREE.Mesh(new THREE.CylinderGeometry(.1, .1, .26, 10), new THREE.MeshBasicMaterial({ color: HDR(3.2, 1.7, .55) })); L.add(gl);
    const s = glowSprite([1.8, .95, .35], 2.2); L.add(s); LOB.lamps.push(s);
  }
  /* fogueira */
  const F = new THREE.Group(); F.position.set(-1.7, LOB_Y, 3.7); g.add(F); LOB.fire = F;
  for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283; mk(new THREE.DodecahedronGeometry(rand(.2, .28), 0), stone, F, Math.cos(a) * .85, .12, Math.sin(a) * .85, { rx: rand(0, 3), ry: rand(0, 3) }); }
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; mk(new THREE.CylinderGeometry(.08, .1, 1.2, 7), wood2, F, Math.cos(a) * .22, .22, Math.sin(a) * .22, { rz: Math.cos(a) * 1.1, rx: Math.sin(a) * 1.1 }); }
  const ember = new THREE.Mesh(new THREE.CircleGeometry(.6, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: HDR(2.2, .7, .15) })); ember.position.y = .07; F.add(ember);
  LOB.flames = [0, 1, 2].map(i => { const f = fireMesh({ tail: 1.9, amp: .6, bright: 1.4 }); f.position.set((i - 1) * .2, .5 + i * .06, (i % 2) * .14); f.scale.setScalar(.44 - i * .06); F.add(f); return f; });
  /* carroça coberta ao fundo */
  const W = new THREE.Group(); W.position.set(-2.6, 0, -6.8); W.rotation.y = .35; g.add(W);
  mk(new THREE.BoxGeometry(3.6, .5, 1.8), wood, W, 0, 1.15, 0); mk(new THREE.BoxGeometry(3.6, .5, .1), wood2, W, 0, 1.6, .86); mk(new THREE.BoxGeometry(3.6, .5, .1), wood2, W, 0, 1.6, -.86);
  [[-1.2, .95], [1.2, .95], [-1.2, -.95], [1.2, -.95]].forEach(([a, b]) => { mk(new THREE.TorusGeometry(.62, .07, 6, 18), wood2, W, a, .64, b); for (let k = 0; k < 4; k++) mk(new THREE.BoxGeometry(.05, 1.2, .05), wood2, W, a, .64, b, { rz: k * .785 }); });
  const cv = mk(new THREE.CylinderGeometry(1.05, 1.05, 3.2, 16, 1, true, 0, Math.PI), realMat('#d9c8a4', { rough: 1, grain: .6, scale: 4, side: THREE.DoubleSide }), W, 0, 1.75, 0); cv.rotation.set(0, 0, Math.PI / 2); cv.rotation.order = 'ZYX'; cv.rotation.y = Math.PI / 2;
  mk(new THREE.BoxGeometry(2.4, .08, .08), wood2, W, 2.8, .9, 0, { rz: -.25 });
  /* caixa d'água */
  const T = new THREE.Group(); T.position.set(4.6, 0, -11.5); g.add(T);
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) mk(new THREE.BoxGeometry(.22, 7.2, .22), wood2, T, a * 1.1, 3.6, b * 1.1, { rx: -b * .05, rz: a * .05 });
  for (const y of [2.2, 4.6]) { mk(new THREE.BoxGeometry(2.6, .12, .12), wood2, T, 0, y, 1.15, { rz: .5 }); mk(new THREE.BoxGeometry(2.6, .12, .12), wood2, T, 0, y, -1.15, { rz: -.5 }); }
  mk(new THREE.BoxGeometry(3, .18, 3), wood, T, 0, 7.2, 0);
  const tank = mk(new THREE.CylinderGeometry(1.55, 1.6, 2.6, 18), wood, T, 0, 8.6, 0); for (const y of [7.8, 8.6, 9.4]) mk(new THREE.TorusGeometry(1.6, .045, 5, 28), iron, T, 0, y, 0, { rx: Math.PI / 2 });
  mk(new THREE.ConeGeometry(1.8, 1.1, 18), wood2, T, 0, 10.45, 0);
  /* barris e caixotes na varanda */
  const brl = (x, z) => { mk(new THREE.CylinderGeometry(.36, .32, .9, 12), wood, g, x, LOB_Y + .45, z); for (const y of [.15, .75]) mk(new THREE.TorusGeometry(.35, .025, 4, 16), iron, g, x, LOB_Y + y, z, { rx: Math.PI / 2 }); };
  brl(5.6, -1.4); brl(5.1, -.7); mk(new THREE.BoxGeometry(.8, .7, .8), wood3, g, 5.8, LOB_Y + .35, .3, { ry: .3 }); mk(new THREE.BoxGeometry(.6, .5, .6), wood2, g, 5.7, LOB_Y + .95, .25, { ry: .6 });
  mk(new THREE.BoxGeometry(.9, .6, .7), wood3, g, -3.9, LOB_Y + .3, -1.3, { ry: -.2 }); brl(-3.8, .2);
  /* plataforma de pedra da tela de herói */
  const plat = new THREE.Group(); g.add(plat); LOB.plat = plat;
  mk(new THREE.CylinderGeometry(1.45, 1.55, .22, 40), stone, plat, 0, LOB_Y + .11, 0); mk(new THREE.TorusGeometry(1.45, .05, 6, 48), realMat('#8a6a3a', { rough: .45, metal: .6 }), plat, 0, LOB_Y + .23, 0, { rx: Math.PI / 2 });
  g.traverse(o => { o.userData.noBake = true; });
  LOB.hideW = []; scene.traverse(o => { if (o.isMesh && o.geometry && o.geometry.parameters && o.geometry.parameters.radius === 9 && o.material && o.material.blending === THREE.AdditiveBlending) LOB.hideW.push(o); });
}
/* silhueta escura com borda dourada (vaga livre) */
let _silM = null;
function silMat() {
  if (_silM) return _silM;
  const m = new THREE.MeshStandardMaterial({ color: '#0a0705', roughness: 1, emissive: new THREE.Color('#e0a040'), transparent: true, opacity: .86 });
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat sF=1.-abs(dot(normalize(normal),normalize(vViewPosition)));totalEmissiveRadiance*=smoothstep(.62,.95,sF)*1.4;'); };
  m.customProgramCacheKey = () => 'lob-sil'; return (_silM = m);
}
function lobClone(key, sil) {
  const A = assets.heroes[key]; if (!A) return null; const D = HEROES[key], root = SkeletonUtils.clone(A.root);
  root.scale.setScalar(HSC); D.hide.forEach(n => { const o = root.getObjectByName(n); if (o) o.visible = false; });
  root.traverse(o => { if (!o.isMesh) return; o.frustumCulled = false; if (sil) { o.material = silMat(); o.castShadow = false; } else if (!o.userData.keep && o.material) { o.material = charMat(o.material); o.userData.ownMat = true; } });
  const mixer = new THREE.AnimationMixer(root), idle = A.clips.find(c => c.name === 'Idle') || A.clips[0];
  if (idle) { const a = mixer.clipAction(idle); a.play(); a.time = Math.random() * idle.duration; }
  LOB.g.add(root); return { root, mixer, key };
}
/* jogadores na sala em ordem: anfitrião primeiro; sozinho = só você */
function lobPlayers() {
  if (!NET.on) return [{ pid: NET.id || 0, me: true, name: myName(), hero: heroKey, lv: heroLvl(heroKey), host: true }];
  return NET.roster.slice(0, MAX_PLAYERS).map(p => ({ ...p, me: p.pid === NET.id, host: p.pid === 0, lv: p.pid === NET.id ? heroLvl(heroKey) : p.lv || 1, hero: p.pid === NET.id ? heroKey : p.hero }));
}
function lobSync() {
  if (!LOB.g) return; const P = lobPlayers(), keep = new Set();
  P.forEach((p, i) => {
    if (p.me) return; keep.add(p.pid); let a = LOB.av.get(p.pid);
    if (a && a.key !== p.hero) { LOB.g.remove(a.root); LOB.av.delete(p.pid); a = null; }
    if (!a && !LOB.loading?.[p.pid]) { (LOB.loading ||= {})[p.pid] = 1; loadHero(p.hero).then(() => { delete LOB.loading[p.pid]; if (state === 'menu' && !LOB.av.has(p.pid)) { const c = lobClone(p.hero); if (c) { applyTint(c.root, p.tint || 'padrao'); LOB.av.set(p.pid, c); } } }).catch(() => { delete LOB.loading[p.pid]; }); }
  });
  for (const [pid, a] of LOB.av) if (!keep.has(pid)) { LOB.g.remove(a.root); LOB.av.delete(pid); }
  /* silhuetas nas vagas livres */
  const need = MAX_PLAYERS - P.length;
  while (LOB.sil.length > need) { const s = LOB.sil.pop(); LOB.g.remove(s.root); }
  while (LOB.sil.length < need && assets.heroes.rogue) { const s = lobClone('rogue', true); if (!s) break; LOB.sil.push(s); }
  if (LOB.sil.length < need && !assets.heroes.rogue && !LOB.silLoad) { LOB.silLoad = 1; loadHero('rogue').then(() => { LOB.silLoad = 0; lobSync(); }).catch(() => { LOB.silLoad = 0; }); }
  lobPlates();
}
/* ================= atualização (substitui a demonstração do menu) ================= */
function lobDemo(dt) {
  lobBuild(); LOB.g.visible = true; for (const o of LOB.hideW) o.visible = false; const P = lobPlayers(), hero = LOB.view === 'hero';
  LOB.syncT = (LOB.syncT || 0) - dt; if (LOB.syncT <= 0) { LOB.syncT = .5; lobSync(); }
  const myI = Math.max(0, P.findIndex(p => p.me)); const hx = hero ? LOB_CAM.x : LOB_X[myI];
  player.pos.set(hx, LOB_Y, 0);
  H.mixer.update(dt); hplay('L', 'Idle'); hplay('U', 'Idle'); H.root.position.copy(player.pos); H.root.visible = true;
  if (LOB.drag == null) LOB.rot += (hero ? .35 : 0) * dt; if (!hero) LOB.rot *= Math.exp(-dt * 3);
  H.root.rotation.y = LOB.rot + (hero ? 0 : -.08 * Math.sign(hx));
  H.orb.position.copy(handLPos());
  let k = 0; P.forEach((p, i) => { if (p.me) return; const a = LOB.av.get(p.pid); if (a) { a.root.visible = !hero; a.root.position.set(LOB_X[i], LOB_Y, 0); a.root.rotation.y = -.08 * Math.sign(LOB_X[i]); a.mixer.update(dt); } });
  LOB.sil.forEach((s, j) => { const i = P.length + j; s.root.visible = !hero && i < 4; s.root.position.set(LOB_X[i] || 0, LOB_Y, -.2); s.mixer.update(dt * .3); });
  LOB.plat.visible = hero; LOB.plat.position.x = LOB_CAM.x;
  /* fogueira viva */
  const F = LOB.fire.position; LOB.flames.forEach((f, i) => { f.material.uniforms.age.value = .1 + .08 * Math.sin(time * 7 + i * 2); f.scale.y = (.44 - i * .06) * (1.25 + .2 * Math.sin(time * 11 + i)); });
  LOB.fireT -= dt; if (LOB.fireT <= 0) { LOB.fireT = .03; flameAt(F.x + rand(-.3, .3), F.y + .3, F.z + rand(-.3, .3), rand(.6, 1.1), rand(.4, .7), { vy: rand(1.6, 2.6) }); if (Math.random() < .5) darkSmoke(F.x + rand(-.2, .2), F.y + 1.4, F.z + rand(-.2, .2), rand(.6, 1), rand(1.6, 2.6), [.12, .1, .09], { vy: rand(.8, 1.4), a: .4 }); if (Math.random() < .35) add.emit(F.x + rand(-.3, .3), F.y + .6, F.z + rand(-.3, .3), rand(-.4, .4), rand(1.5, 3.5), rand(-.4, .4), C.ember, rand(.05, .09), rand(.8, 1.6), { gr: -.3, tile: 1 }); }
  const L2 = lightsPool[2], L3 = lightsPool[3]; L2.position.set(F.x, F.y + 1.1, F.z); L2.color.setRGB(1, .52, .2); L2.distance = 14; L2.intensity = 26 * (1 + .18 * Math.sin(time * 13) + .1 * Math.sin(time * 31));
  L3.position.set(hero ? hx : 0, hero ? 3.6 : 3.2, hero ? 2.4 : 3.6); L3.color.setRGB(1, .72, .45); L3.distance = hero ? 9 : 13; L3.intensity = hero ? 34 : 30;
  LOB.lamps.forEach((s, i) => s.material.opacity = .8 + Math.sin(time * 9 + i * 3) * .1);
  lobPlates();
}
function lobCam(dt) {
  const hero = LOB.view === 'hero', P = lobPlayers();
  const tp = hero ? new V3(LOB_CAM.x, 1.55, 6.6) : new V3(LOB_CAM.x, 2.05, 7.6), tt = hero ? new V3(LOB_CAM.x, .62, 0) : new V3(LOB_CAM.x, 1.5, 0);
  const C0 = LOB.cam; if (!C0.k) { C0.p.copy(tp); C0.t.copy(tt); C0.k = 1; }
  const f = 1 - Math.exp(-dt * 4); C0.p.lerp(tp, f); C0.t.lerp(tt, f);
  camera.position.copy(C0.p).add(new V3(Math.sin(time * .2) * .08, Math.sin(time * .27) * .04, 0)); camera.lookAt(C0.t); camera.fov = hero ? 38 : 46; camera.updateProjectionMatrix(); camera.getWorldDirection(camDir);
}
{ const _md = menuDemo; menuDemo = function (dt) { if (H && $('lob')) return lobDemo(dt); return _md(dt); }; }
{ const _uc = updCam; updCam = function (dt) { _uc(dt); if ((state === 'menu' || state === 'load') && H && LOB.g) lobCam(dt); }; }

/* ================= interface ================= */
const lobEl = (() => {
  const d = document.createElement('div'); d.id = 'lob';
  d.innerHTML = `
<div class="lb-logo"><span class="lb-rose">${ROSE}</span><h1>Poeira <i>Arcana</i></h1><div class="lb-souls">Almas <b class="soulc">0</b></div></div>
<div class="lb-plates"></div>
<aside class="lb-panel">
  <div class="lb-sala"><h3><span>Sala</span></h3><div class="lb-code" id="lb-code">SOLO</div>
    <div class="lb-roomb"><button class="lb-b2" id="lb-host"><svg viewBox="0 0 20 20"><path d="M10 3v14M3 10h14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>Criar sala</button>
      <button class="lb-b2 hide" id="lb-copy"><svg viewBox="0 0 20 20"><path d="M6 6V3h11v11h-3M3 6h11v11H3z" fill="none" stroke="currentColor" stroke-width="1.6"/></svg><span>Copiar convite</span></button></div>
    <div class="lb-join" id="lb-joinr"><input id="lb-codein" maxlength="5" placeholder="CÓDIGO" autocomplete="off" spellcheck="false"><button class="lb-b2" id="lb-join">Entrar</button></div>
    <button class="lb-link hide" id="lb-leave">Sair da sala</button><p class="lb-st hide" id="lb-st"></p></div>
  <div class="lb-sep"></div>
  <div class="lb-modo"><h4><svg viewBox="0 0 24 24"><path d="M2 20l7-12 4 6 3-4 6 10z" fill="currentColor"/></svg>Modo de jogo</h4>
    <button class="lb-dd" id="lb-dd"><span class="lb-ddi">${ROSE}</span><span class="lb-ddt"><b id="lb-mn">Arena</b><small id="lb-ms">ondas</small></span><svg class="lb-car" viewBox="0 0 20 20"><path d="M5 8l5 5 5-5" fill="none" stroke="currentColor" stroke-width="2"/></svg></button>
    <ul class="lb-ddl hide" id="lb-ddl"></ul>
    <div class="lb-prev"><img id="lb-pv" alt=""><p id="lb-pd"></p></div>
    <label class="lb-night" id="lb-night"><input type="checkbox" id="lb-nightck"> <span>Pesadelo</span></label></div>
  <button class="lb-go" id="lb-go"><span>Iniciar Jornada</span></button>
</aside>
<nav class="lb-tabs"><button data-v="hero"><svg viewBox="0 0 32 32"><path d="M16 3c-6 0-10 4-10 10v7l3 5h14l3-5v-7c0-6-4-10-10-10zm-5 11h10v3h-3v5h-4v-5h-3z" fill="currentColor"/></svg>Herói</button>
  <button data-v="grim"><svg viewBox="0 0 32 32"><path d="M3 7c4-2 9-2 13 1v19c-4-3-9-3-13-1zM29 7c-4-2-9-2-13 1v19c4-3 9-3 13-1z" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>Grimório</button>
  <button data-v="opt"><svg viewBox="0 0 32 32"><path d="M16 10a6 6 0 1 0 0 12 6 6 0 0 0 0-12zm11 6l3-2-2-5-4 1-2-2 1-4-5-2-2 3h-3l-2-3-5 2 1 4-2 2-4-1-2 5 3 2v3l-3 2 2 5 4-1 2 2-1 4 5 2 2-3h3l2 3 5-2-1-4 2-2 4 1 2-5-3-2z" fill="currentColor" fill-rule="evenodd"/></svg>Opções</button></nav>
<section class="hs hide" id="hs">
  <div class="hs-vig"></div>
  <header class="hs-tit"><button class="hs-back" id="hs-back"><svg viewBox="0 0 20 20"><path d="M12 4 6 10l6 6" fill="none" stroke="currentColor" stroke-width="2.4"/></svg></button><h2><span>Seleção de Herói</span></h2></header>
  <div class="hs-cards" id="hs-cards"></div><div class="hs-tn" id="hs-tn"></div>
  <div class="hs-turn" id="hs-turn"></div>
  <aside class="hs-parch" id="hs-parch"></aside>
  <div class="hs-book" id="hs-book"><div class="hs-cover l"><div><b>Grimório</b><b>de Feitiços</b><span>${ROSE}</span></div></div>
    <div class="hs-pages"><div class="hs-pg"><h5><span>Feitiços equipados</span></h5><div class="hs-eq" id="hs-eq"></div><h5><span>Todos os feitiços</span></h5><div class="hs-all" id="hs-all"></div></div></div>
    <div class="hs-cover r"><i></i><i></i><i></i></div></div>
  <div class="hs-tip hide" id="hs-tip"></div>
</section>`;
  document.body.appendChild(d); return d;
})();
const lq = s => lobEl.querySelector(s);
/* ---------- plaquinhas com nome, classe e nível (seguem o herói 3D) ---------- */
function lobPlates() {
  const box = lq('.lb-plates'); if (!box || state !== 'menu') return; const P = lobPlayers(), W = innerWidth, Hh = innerHeight;
  const sig = P.map(p => [p.pid, p.name, p.hero, p.lv, p.rdy ? 1 : 0, p.me ? 1 : 0].join(':')).join('|') + '#' + (NET.on ? 1 : 0) + LOB.view;
  if (box.dataset.sig !== sig) {
    box.dataset.sig = sig;
    box.innerHTML = [0, 1, 2, 3].map(i => {
      const p = P[i]; if (!p) return `<div class="lb-pl empty" data-i="${i}"><button class="lb-inv">+ Convidar</button><div class="lb-np"><span class="lb-npr">${ROSE}</span></div></div>`;
      const D = HEROES[p.hero] || HEROES.mage;
      return `<div class="lb-pl${p.me ? ' me' : ''}" data-i="${i}">${p.rdy || (p.host && NET.on && P.length > 1) ? `<div class="lb-rdy"><svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="8" fill="#2d6a2a" stroke="#0b0907"/><path d="M6 10l3 3 5-6" fill="none" stroke="#e8ffd8" stroke-width="2.2"/></svg>${p.host && !p.rdy ? 'Anfitrião' : 'Pronto'}</div>` : ''}
<div class="lb-np"><span class="lb-npi">${HERO_IC[p.hero] || ''}</span><div><b class="lb-nm" ${p.me ? 'title="Clique para mudar seu nome"' : ''}>${escH(p.name)}</b><small>${HERO_SUB[p.hero] || D.n}</small></div></div><em class="lb-lv">${p.lv}</em></div>`;
    }).join('');
    box.querySelectorAll('.lb-inv').forEach(b => b.addEventListener('click', lobInvite));
    const me = box.querySelector('.lb-pl.me .lb-nm'); if (me) me.addEventListener('click', lobRename);
  }
  const v = new V3(), hero = LOB.view === 'hero';
  box.querySelectorAll('.lb-pl').forEach(el => {
    const i = +el.dataset.i; v.set(LOB_X[i], LOB_Y, .9).project(camera); const x = (v.x * .5 + .5) * W, y = (-v.y * .5 + .5) * Hh;
    v.set(LOB_X[i], LOB_Y + 2.3, 0).project(camera); const yt = (-v.y * .5 + .5) * Hh;
    el.style.transform = `translate(${x.toFixed(0)}px,${y.toFixed(0)}px)`; el.style.setProperty('--top', (yt - y).toFixed(0) + 'px'); el.style.display = hero || v.z > 1 ? 'none' : '';
  });
}
function lobRename(e) {
  e.stopPropagation(); const b = e.currentTarget; const inp = document.createElement('input'); inp.className = 'lb-nmi'; inp.maxLength = 14; inp.value = NET.name || ''; inp.placeholder = 'Seu nome';
  b.replaceWith(inp); inp.focus(); inp.select();
  const done = () => { NET.name = inp.value.slice(0, 14); try { localStorage.setItem('poeira-nome', NET.name); } catch (err) { } const me = NET.roster.find(p => p.pid === NET.id); if (me) { me.name = myName(); if (NET.host) bcast({ t: 'roster', r: NET.roster }); else bcast({ t: 'nm', name: myName() }); } lq('.lb-plates').dataset.sig = ''; lobPlates(); };
  inp.addEventListener('keydown', ev => { ev.stopPropagation(); if (ev.key === 'Enter' || ev.key === 'Escape') inp.blur(); }); inp.addEventListener('blur', done, { once: true });
}
function lobInvite() {
  ui('confirm');
  if (!NET.on) { lobHost(true); return; }
  lobCopy();
}
function lobCopy() { const t = inviteLink(); try { navigator.clipboard.writeText(t); } catch (e) { } const b = lq('#lb-copy span'); b.textContent = 'Convite copiado!'; setTimeout(() => b.textContent = 'Copiar convite', 1600); }
function lobHost(copy) { setLobSt('Criando a sala…'); hostRoom().then(() => { if (copy) lobCopy(); }).catch(err => setLobSt(err && err.message === 'peerjs' ? 'Não consegui carregar a biblioteca de conexão. Verifique a internet.' : 'Não consegui criar a sala (' + (err.type || err.message || err) + ').')); }
function setLobSt(t) { const el = lq('#lb-st'); el.textContent = t || ''; el.classList.toggle('hide', !t); }
/* ---------- painel da sala ---------- */
const MODE_UI = { arena: { s: 'ondas e chefes', img: 'arena' }, front: { s: 'mundo aberto', img: 'front' }, exped: { s: '15 ondas e o Arauto', img: 'exped' }, daily: { n: 'Desafio do dia', s: 'regras sorteadas', img: 'daily', d: 'Regras novas a cada dia, iguais para todo mundo. Só no modo solo.' } };
function lobMode() { return NET.on && NET.guest ? (NET.mode || 'arena') : LOB.mode || gameMode; }
function lobPanel() {
  const on = NET.on, host = NET.host, guest = on && !host, m = lobMode(), M = MODES[m] || MODE_UI[m], U = MODE_UI[m] || {};
  lq('#lb-code').textContent = on ? NET.code : 'Solo'; lq('#lb-code').classList.toggle('solo', !on);
  lq('#lb-host').classList.toggle('hide', on); lq('#lb-copy').classList.toggle('hide', !on); lq('#lb-joinr').classList.toggle('hide', on); lq('#lb-leave').classList.toggle('hide', !on);
  lq('#lb-mn').textContent = U.n || M.n; lq('#lb-ms').textContent = U.s || ''; lq('#lb-pv').src = 'img/ui/m-' + (U.img || m) + '.jpg'; lq('#lb-pd').textContent = U.d || M.d;
  lq('#lb-dd').disabled = guest; lq('#lb-dd').classList.toggle('lock', guest);
  const nt = lq('#lb-night'), ck = lq('#lb-nightck'); nt.classList.toggle('hide', m === 'arena' || m === 'daily'); ck.checked = guest ? !!NET.night : nightmare && nightOk; ck.disabled = guest || !nightOk; nt.title = nightOk ? 'Inimigos mais fortes, mais almas' : 'Vença uma Expedição para liberar';
  const me = NET.roster.find(p => p.pid === NET.id), go = lq('#lb-go');
  go.querySelector('span').textContent = guest ? (me && me.rdy ? 'Pronto! Esperando…' : 'Estou pronto') : on && NET.roster.length > 1 ? 'Iniciar jornada' : 'Iniciar jornada';
  go.classList.toggle('wait', guest && !!(me && me.rdy)); go.disabled = heroLoading;
  document.querySelectorAll('.soulc').forEach(el => el.textContent = souls);
}
function lobDDList() {
  const ul = lq('#lb-ddl'); const keys = [...Object.keys(MODES), ...(NET.on ? [] : ['daily'])];
  ul.innerHTML = keys.map(k => { const M = MODES[k] || MODE_UI[k], U = MODE_UI[k] || {}; return `<li data-m="${k}" class="${lobMode() === k ? 'on' : ''}"><b>${U.n || M.n}</b><small>${U.s || ''}</small></li>`; }).join('');
  ul.querySelectorAll('li').forEach(li => li.addEventListener('click', () => {
    const k = li.dataset.m; ul.classList.add('hide'); ui('select');
    if (k === 'daily') { LOB.mode = 'daily'; } else { LOB.mode = null; gameMode = k; try { localStorage.setItem('poeira-modo', gameMode); } catch (e) { } netModeChanged(); renderModes(); }
    lobPanel();
  }));
}
lq('#lb-dd').addEventListener('click', e => { e.stopPropagation(); if (NET.on && NET.guest) return; ui('click', .4); lobDDList(); lq('#lb-ddl').classList.toggle('hide'); });
document.addEventListener('click', () => lq('#lb-ddl').classList.add('hide'));
lq('#lb-nightck').addEventListener('change', e => { nightmare = e.target.checked; try { localStorage.setItem('poeira-pesadelo-on', nightmare ? '1' : '0'); } catch (err) { } ui('click'); renderModes(); netModeChanged(); lobPanel(); });
lq('#lb-host').addEventListener('click', () => { ui('confirm'); lobHost(false); });
lq('#lb-copy').addEventListener('click', () => { ui('click'); lobCopy(); });
lq('#lb-join').addEventListener('click', () => { ui('confirm'); const c = lq('#lb-codein').value; setLobSt('Entrando na sala…'); joinRoom(c).catch(() => setLobSt('Não consegui carregar a biblioteca de conexão. Verifique a internet.')); });
lq('#lb-codein').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') lq('#lb-join').click(); });
lq('#lb-leave').addEventListener('click', () => { ui('back'); netLeave(); lobAll(); });
lq('#lb-go').addEventListener('click', () => {
  if (heroLoading) return;
  if (NET.on && NET.guest) { const me = NET.roster.find(p => p.pid === NET.id), v = !(me && me.rdy); if (me) me.rdy = v; bcast({ t: 'rdy', v }); ui(v ? 'confirm' : 'back'); lobAll(); return; }
  ui('confirm'); if (NET.on) { netStartGame(); return; } start(LOB.mode === 'daily' ? 'daily' : gameMode);
});
lq('.lb-tabs').querySelectorAll('button').forEach(b => b.addEventListener('click', () => { ui('page', .6); const v = b.dataset.v; if (v === 'opt') lobOpts(true); else hsOpen(v === 'grim'); }));
/* status da rede aparece no pergaminho */
{ const _s = setNetStatus; setNetStatus = function (t) { _s(t); setLobSt(t); }; }
{ const _rl = renderLobby; renderLobby = function () { _rl.apply(this, arguments); lobAll(); }; }
function lobAll() { if (!lobEl) return; lobPanel(); lobSync(); if (LOB.view === 'hero') hsRender(); }
/* opções: o cartão antigo com Altar, Sinergias, Placar, Controles e Opções */
function lobOpts(open) {
  const m = $('menu'); m.classList.add('lbopt'); m.classList.toggle('hide', !open);
  if (open) { const t = m.querySelector('.tab[data-t="t-opt"]'); if (t) t.click(); }
}
{ const card = $('menu').querySelector('.card'), x = document.createElement('button'); x.className = 'btn2 lb-x'; x.textContent = 'Fechar'; x.addEventListener('click', () => { ui('back'); lobOpts(false); }); card.prepend(x); }
$('menu').classList.add('lbopt', 'hide');
{ const _tm = toMenu; toMenu = function () { const r = _tm.apply(this, arguments); if (state === 'menu') { hide('menu'); LOB.view = 'lobby'; lq('#hs').classList.add('hide'); lobAll(); } return r; }; }
{ const _st = start; start = function () { hsClose(true); lobOpts(false); const r = _st.apply(this, arguments); if (LOB.g) { LOB.g.visible = false; for (const o of LOB.hideW) o.visible = true; } for (const a of LOB.av.values()) LOB.g.remove(a.root); LOB.av.clear(); lightsPool[2].intensity = lightsPool[3].intensity = 0; return r; }; }
{ const _sh = setupHero; setupHero = function () { const r = _sh.apply(this, arguments); if (state === 'menu' || state === 'load') { lobAll(); } return r; }; }
{ const _rm = renderMeta; renderMeta = function () { const r = _rm.apply(this, arguments); lobAll(); return r; }; }
/* link de convite (?sala=ABCDE): já deixa o código pronto no pergaminho */
{ const m = /[?&]sala=([A-Za-z]{5})/.exec(location.search); if (m) lq('#lb-codein').value = m[1].toUpperCase(); }
{ const _on = openNet; openNet = function () { if (state !== 'menu') return; hide('netov'); const i = lq('#lb-codein'); if (i && !NET.on) { i.focus(); i.classList.add('hl'); setTimeout(() => i.classList.remove('hl'), 2400); } }; }

/* ================= tela de Herói & Grimório ================= */
function hsOpen(grim) {
  LOB.view = 'hero'; LOB.rot = 0; lq('#hs').classList.remove('hide'); document.body.classList.add('hsv'); hsRender();
  if (grim) { const b = lq('#hs-book'); b.classList.remove('flash'); void b.offsetWidth; b.classList.add('flash'); }
}
function hsClose(silent) { if (LOB.view !== 'hero') return; LOB.view = 'lobby'; lq('#hs').classList.add('hide'); document.body.classList.remove('hsv'); lq('#hs-tip').classList.add('hide'); if (!silent) ui('back'); lobAll(); }
lq('#hs-back').addEventListener('click', () => hsClose());
addEventListener('keydown', e => { if (state === 'menu' && e.key === 'Escape') { if (LOB.view === 'hero') hsClose(); else if (!$('menu').classList.contains('hide')) lobOpts(false); } });
function hsRender() {
  const h = heroKey, D = HEROES[h], L = heroLvl(h), x = heroXP[h] || 0, nx = L < HERO_MAX ? LVL_XP(L + 1) : x, pct = L < HERO_MAX ? (x - LVL_XP(L)) / (nx - LVL_XP(L)) * 100 : 100, st = HERO_ST[h], k = kitOf(h);
  lq('#hs-cards').innerHTML = Object.entries(HEROES).map(([key, H0]) => `<button class="hs-card${key === h ? ' on' : ''}" data-k="${key}" style="--c:${H0.col}"><img src="img/ui/c-${key}.jpg" alt=""><b>${H0.n}</b><i>${HERO_IC[key]}</i><em>Nv ${heroLvl(key)}</em><span class="hl" id="hl2-${key}"></span></button>`).join('');
  lq('#hs-cards').querySelectorAll('.hs-card').forEach(b => b.addEventListener('click', () => { if (b.dataset.k === heroKey) return; ui('select'); LOB.rot = 0; selectHero(b.dataset.k).then(() => hsRender()); hsRender(); }));
  const ab = [...EXP[h].map((P, i) => ({ n: P.n, d: P.d, ic: P.ic, k: EX_KEYS[i].toUpperCase(), lock: L < (P.lv || 1) ? 'Nível ' + P.lv : '' })),
    { n: D.skill.n, d: D.skill.d, ic: '<svg viewBox="0 0 32 32"><path d="M16 3l3 9h9l-7 6 3 10-8-6-8 6 3-10-7-6h9z" fill="currentColor"/></svg>', k: 'Z' },
    { n: HULT[h].n, d: HULT[h].d, ic: '<svg viewBox="0 0 32 32"><path d="M16 2l3.5 8.5L28 12l-6.5 6 2 9L16 22.5 8.5 27l2-9L4 12l8.5-1.5z" fill="currentColor"/></svg>', k: 'X', lock: L < 3 ? 'Nível 3' : '' }];
  lq('#hs-parch').innerHTML = `<h3>${D.n}</h3><p class="hs-sub">${HERO_SUB[h]}</p><div class="hs-orn"></div><p class="hs-d">${D.d}</p>
<div class="hs-xp"><span>Nível ${L}</span><i><u style="width:${pct.toFixed(0)}%"></u></i><small>${L < HERO_MAX ? x + ' / ' + nx + ' XP' : 'máximo'}</small></div>
<ul class="hs-st"><li><svg viewBox="0 0 20 20"><path d="M10 17 3 10c-2-2-2-5 0-7 2-1.6 4-1 7 2 3-3 5-3.6 7-2 2 2 2 5 0 7z" fill="currentColor"/></svg>Vida<i><u style="width:${st[0]}%;--b:#c0281e"></u></i><b>${D.hp}</b></li>
<li><svg viewBox="0 0 20 20"><path d="M3 17 15 5M5 5l12 12M13 3h4v4M3 13v4h4" stroke="currentColor" stroke-width="2" fill="none"/></svg>Dano<i><u style="width:${st[1]}%;--b:#c8a028"></u></i></li>
<li><svg viewBox="0 0 20 20"><path d="M4 16c6-1 10-6 12-13-5 2-9 6-10 10M6 13l-2 4" stroke="currentColor" stroke-width="2" fill="none"/></svg>Agilidade<i><u style="width:${st[2]}%;--b:#3c9a2e"></u></i></li></ul>
<h4><span>Habilidades de classe</span></h4>
<div class="hs-ab">${ab.map(a => `<div class="hs-a${a.lock ? ' lock' : ''}" data-tip="${escH(a.n)}|${escH(a.d)}${a.lock ? ' (libera no ' + a.lock + ')' : ''}"><span style="--c:${D.col}">${a.ic}</span><kbd>${a.k}</kbd><b>${a.n}</b></div>`).join('')}</div>
<h4><span>Elementos · Q E R F</span></h4>
<div class="hs-el">${Object.entries(EL).map(([e, E]) => { const i = k.indexOf(e); return `<button class="hs-e${i >= 0 ? ' on' : ''}" data-el="${e}" style="--c:${E.hex}" data-tip="${E.name}|${i >= 0 ? 'Na tecla ' + KIT_KEYS[i].toUpperCase() + '. Clique para trocar.' : 'Clique para equipar no lugar do primeiro.'}">${i >= 0 ? `<kbd>${KIT_KEYS[i].toUpperCase()}</kbd>` : ''}</button>`; }).join('')}</div>
`;
  lq('#hs-tn').innerHTML = `<span>Cor da roupa</span>${TINTS.map(t => `<button class="${(tints[h] || 'padrao') === t.id ? 'on' : ''}" data-t="${t.id}" style="--c:${t.hex}" ${L < t.lv ? 'disabled' : ''} data-tip="Roupa: ${t.n}|${L < t.lv ? 'Libera no nível ' + t.lv : 'Clique para vestir'}"></button>`).join('')}`;
  lq('#hs-parch').querySelectorAll('.hs-e').forEach(b => b.addEventListener('click', () => { toggleKitEl(b.dataset.el); hsRender(); }));
  lq('#hs-tn').querySelectorAll('button').forEach(b => b.addEventListener('click', () => { tints[h] = b.dataset.t; saveKits(); ui('select'); applyTint(H.root, b.dataset.t); netHeroChanged(); hsRender(); }));
  hsBook(); hsTips(lq('#hs-parch')); hsTips(lq('#hs-tn'));
}
/* grimório: clique num espaço equipado para escolhê-lo e depois num feitiço (ou arraste o feitiço até o espaço) */
function hsSet(i, id) {
  const h = heroKey, cur = wsOf(h), j = cur.indexOf(id); if (j === i) return; if (j >= 0) [cur[i], cur[j]] = [cur[j], cur[i]]; else cur[i] = id;
  wsel[h] = cur; try { localStorage.setItem('poeira-feiticos', JSON.stringify(wsel)); } catch (e) { }
  curWS = wsOf(h); applyWSHud(); ui('page', .5); LOB.sel = (i + 1) % WS_N; hsBook();
}
function hsBook() {
  const cur = wsOf(heroKey);
  lq('#hs-eq').innerHTML = cur.map((id, i) => `<div class="hs-q${LOB.sel === i ? ' sel' : ''}" data-i="${i}" data-tip="${escH(WSP[id].n)}|${escH(WSP[id].d)}|${WSP[id].mana || 25} de mana · recarga ${WSP[id].cd} s"><img src="img/ui/f-${id}.png" alt="${escH(WSP[id].n)}" draggable="false"><kbd>${i + 1}</kbd></div>`).join('<i class="hs-dot"></i>');
  lq('#hs-all').innerHTML = Object.entries(WSP).map(([id, P]) => `<div class="hs-s${cur.includes(id) ? ' eq' : ''}" draggable="true" data-id="${id}" data-tip="${escH(P.n)}|${escH(P.d)}|${P.mana || 25} de mana · recarga ${P.cd} s"><img src="img/ui/f-${id}.png" alt="" draggable="false">${cur.includes(id) ? `<kbd>${cur.indexOf(id) + 1}</kbd>` : ''}<b>${P.n}</b></div>`).join('');
  lq('#hs-eq').querySelectorAll('.hs-q').forEach(q => {
    q.addEventListener('click', () => { LOB.sel = +q.dataset.i; ui('click', .4); hsBook(); });
    q.addEventListener('dragover', e => { e.preventDefault(); q.classList.add('over'); }); q.addEventListener('dragleave', () => q.classList.remove('over'));
    q.addEventListener('drop', e => { e.preventDefault(); const id = e.dataTransfer.getData('text/plain'); if (WSP[id]) hsSet(+q.dataset.i, id); });
  });
  lq('#hs-all').querySelectorAll('.hs-s').forEach(s => {
    s.addEventListener('click', () => hsSet(LOB.sel, s.dataset.id));
    s.addEventListener('dragstart', e => { e.dataTransfer.setData('text/plain', s.dataset.id); e.dataTransfer.effectAllowed = 'move'; lq('#hs-tip').classList.add('hide'); });
  });
  hsTips(lq('#hs-book'));
}
function hsTips(root) {
  const tip = lq('#hs-tip');
  root.querySelectorAll('[data-tip]').forEach(el => {
    el.addEventListener('mouseenter', () => { const [a, b, c] = el.dataset.tip.split('|'); tip.innerHTML = `<b>${a}</b>${b ? `<p>${b}</p>` : ''}${c ? `<small>${c}</small>` : ''}`; tip.classList.remove('hide'); const r = el.getBoundingClientRect(), tw = tip.offsetWidth, th = tip.offsetHeight; let x = r.left + r.width / 2 - tw / 2, y = r.top - th - 10; if (y < 8) y = r.bottom + 10; x = Math.max(8, Math.min(innerWidth - tw - 8, x)); tip.style.transform = `translate(${x}px,${y}px)`; });
    el.addEventListener('mouseleave', () => tip.classList.add('hide'));
  });
}
/* girar o herói arrastando */
{ const t = lq('#hs-turn'); t.addEventListener('pointerdown', e => { LOB.drag = e.clientX; t.setPointerCapture(e.pointerId); }); t.addEventListener('pointermove', e => { if (LOB.drag == null) return; LOB.rot += (e.clientX - LOB.drag) * .012; LOB.drag = e.clientX; }); t.addEventListener('pointerup', () => LOB.drag = null); t.addEventListener('pointercancel', () => LOB.drag = null); }
/* carregamento do herói escolhido aparece no cartão */
{ const _sel = selectHero; selectHero = async function (k) { const el = () => lq('#hl2-' + k); const iv = setInterval(() => { const a = $('hl-' + k), b = el(); if (a && b) b.textContent = a.textContent; }, 120); try { return await _sel.apply(this, arguments); } finally { clearInterval(iv); lobAll(); } }; }
lobAll();
