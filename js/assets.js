/* Poeira Arcana — Carregamento dos modelos e configuração do herói.
   Script clássico: compartilha o escopo global com os demais arquivos de js/ (ordem definida em js/boot.js). */
/* ================= loading ================= */
const FILES = { minion: 'm/minion.json', warrior: 'm/warrior.json', rogue: 'm/rogue.json', mage: 'm/mage.json', axe: 'm/w_axe.json', blade: 'm/w_blade.json', crossbow: 'm/w_crossbow.json', staff: 'm/w_staff.json', shield: 'm/w_shield_large_a.json' };
const SIZES = { minion: 735539, warrior: 954311, rogue: 826263, mage: 760727, axe: 47531, blade: 42915, crossbow: 50407, staff: 87091, shield: 54467 };
const gltfLoader = new GLTFLoader();
gltfLoader.register(parser => { parser.textureLoader = new THREE.TextureLoader(parser.options.manager); return { name: 'plain_textures' }; });
async function fetchGLB(url, onBytes) {
  const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status);
  const rd = r.body && r.body.getReader ? r.body.getReader() : null; let txt = '', got = 0;
  if (rd) { const dec = new TextDecoder(); for (;;) { const { done, value } = await rd.read(); if (done) break; got += value.length; txt += dec.decode(value, { stream: true }); onBytes(got); } txt += dec.decode(); } else txt = await r.text();
  const bin = atob(JSON.parse(txt).glb), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  return new Promise((ok, no) => gltfLoader.parse(u8.buffer, '', ok, no));
}
function loadAll() {
  const files = { ...FILES, hero: HEROES[heroKey].file }, sizes = { ...SIZES, hero: HEROES[heroKey].size }, got = {}, total = Object.values(sizes).reduce((a, b) => a + b, 0);
  const prog = () => { const l = Object.keys(sizes).reduce((a, k) => a + Math.min(sizes[k], got[k] || 0), 0); $('loadf').style.width = (l / total * 100).toFixed(0) + '%'; $('loadt').textContent = `Carregando personagens… ${(l / 1e6).toFixed(1)} de ${(total / 1e6).toFixed(1)} MB`; };
  return Promise.all(Object.entries(files).map(([k, f]) => fetchGLB(f, b => { got[k] = b; prog(); }).then(g => { got[k] = sizes[k]; prog(); return [k, g]; }))).then(list => Object.fromEntries(list));
}
async function loadHero(key, onP) { if (assets.heroes[key]) return; const D = HEROES[key]; const g = await fetchGLB(D.file, b => onP && onP(Math.min(1, b / D.size))); assets.heroes[key] = prepChar(g); }
function prepChar(g) {
  g.scene.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; o.frustumCulled = false; o.material = charMat(o.material); } });
  skinOutline(g.scene, .026); return { root: g.scene, clips: g.animations };
}
function prepProp(g) { const ms = []; g.scene.traverse(o => { if (o.isMesh) ms.push(o); }); ms.forEach(o => { o.castShadow = true; o.material = charMat(o.material); outline(o, .02); }); return g.scene; }

/* ================= hero ================= */
const UPPER = /^(spine|chest|upperarm|lowerarm|wrist|hand|handslot|head|elbowIK|handIK|Mage_Hat|1H_Wand|2H_Staff|Spellbook)/;
function splitClip(c) { const up = [], lo = []; c.tracks.forEach(t => (UPPER.test(t.name.split('.')[0]) ? up : lo).push(t)); return { up: new THREE.AnimationClip(c.name + '_U', c.duration, up), lo: new THREE.AnimationClip(c.name + '_L', c.duration, lo) }; }
function setupHero(key) {
  const D = HEROES[key], A = assets.heroes[key], root = A.root;
  if (H) { scene.remove(H.root); scene.remove(H.orb); H.mixer.stopAllAction(); }
  root.scale.setScalar(.82); root.rotation.set(0, 0, 0); root.position.copy(player.pos); root.visible = true;
  D.hide.forEach(n => { const o = root.getObjectByName(n); if (o) o.visible = false; });
  scene.add(root);
  const mixer = new THREE.AnimationMixer(root), acts = { U: {}, L: {} };
  for (const c of A.clips) { const s2 = splitClip(c); acts.U[c.name] = mixer.clipAction(s2.up); acts.L[c.name] = mixer.clipAction(s2.lo); }
  const orb = glowSprite(C.arcane, .7); scene.add(orb);
  H = { key, D, root, mixer, acts, cur: { U: null, L: null }, spine: root.getObjectByName('spine'), chest: root.getObjectByName('chest'), hand: root.getObjectByName('handslotr'), handL: root.getObjectByName('handslotl'), shot: 0, full: 0, orb, orbCol: C.arcane };
  heroKey = key; try { localStorage.setItem('poeira-heroi', key); } catch (e) { }
  CD.dodge = D.dodge || .9; CD.skill = D.skill.cd; { const sk = $('s-skill'); if (sk) { sk.querySelector('span').textContent = D.skill.n; sk.style.setProperty('--c', D.col); } }
  $('s-gun').querySelector('span').textContent = D.atk; $('s-alt').querySelector('span').textContent = D.alt; $('s-gun').style.setProperty('--c', D.col);
  hplay('L', 'Idle'); hplay('U', 'Idle');
  curKit = kitOf(key); applyKitHud(); applyTint(root, tints[key] || 'padrao');
}
function hplay(layer, name, o = {}) {
  const a = H.acts[layer][name]; if (!a) return; const c = H.cur[layer]; if (c === a && !o.force) return;
  a.reset(); a.setLoop(o.once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = !!o.once; a.timeScale = o.speed || 1; a.setEffectiveWeight(1); a.play();
  if (c && c !== a) a.crossFadeFrom(c, o.fade ?? .14, false); H.cur[layer] = a;
}
function hfull(name, dur, o = {}) { hplay('U', name, { once: true, force: true, ...o }); hplay('L', name, { once: true, force: true, ...o }); H.full = dur; H.shot = 0; }
function hshot(name, dur, speed = 1.5) { if (H.full > 0) return; hplay('U', name, { once: true, force: true, speed, fade: .08 }); H.shot = dur; }
const handPos = () => H.hand.getWorldPosition(new V3());
const handLPos = () => H.handL.getWorldPosition(new V3());

