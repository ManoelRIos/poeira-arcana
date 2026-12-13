import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { V3, rand, clamp, HDR, easeOut, pick, charMat, skinOutline, toon, outline, RIM, mk, canvasTex } from './gfx.js';
import { setDensity, initFx, updFx, setScale, burst, puff, shock, bolt, beam, glowSprite, C, res, add, smoke } from './fx.js';
import { buildWorld, ARENA, SUN_DIR, MOON_DIR } from './world.js';

const $ = id => document.getElementById(id);

/* ================= renderer ================= */
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
let DPR = Math.min(window.devicePixelRatio || 1, 1.25);
renderer.setPixelRatio(DPR);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping;
$('view').appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(new THREE.Color('#d98d78'), 55, 260);
const camera = new THREE.PerspectiveCamera(62, 1, .1, 900);
const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
const composer = new EffectComposer(renderer, rt);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .45, .4, .93); composer.addPass(bloom);
const post = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, hurt: { value: 0 }, wflash: { value: 0 } },
  vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `uniform sampler2D tDiffuse;uniform float hurt,wflash;varying vec2 vUv;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec3 c=texture2D(tDiffuse,vUv).rgb;c=aces(c*1.02);c=pow(c,vec3(1./2.2));
float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,1.2);c=(c-.5)*1.06+.5;
vec2 q=vUv-.5;c*=1.-dot(q,q)*.7;c=mix(c,vec3(.85,.08,.15),hurt*smoothstep(.15,.75,length(q))*.8);c=mix(c,vec3(1.),wflash);
gl_FragColor=vec4(clamp(c,0.,1.),1.);}`
});
composer.addPass(post);

/* ================= lights & world ================= */
const hemi = new THREE.HemisphereLight(0x9fb2ff, 0xffb27a, 1.15); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffc48c, 3.1);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 1, far: 200 });
sun.shadow.bias = -.0005; sun.shadow.normalBias = .04; scene.add(sun, sun.target);
RIM.value.set('#ffcf9e');
initFx(scene);
const world = buildWorld(scene);
const colliders = [...world.worlds[0].colliders];
let curWorld = 0, lightDir = SUN_DIR;
const LIGHTS = [
  { hemi: [0x9fb2ff, 0xffb27a, 1.15], sun: [0xffc48c, 3.1], dir: SUN_DIR, fog: ['#d98d78', 55, 260], rim: '#ffcf9e', bloom: [.45, .93] },
  { hemi: [0x8090f0, 0x34345a, 1.1], sun: [0xb0c4ff, 2.1], dir: MOON_DIR, fog: ['#2a2a58', 35, 190], rim: '#9fd0ff', bloom: [.62, .85] }
];

/* ================= data ================= */
const EL = {
  fire: { name: 'Brasa', key: 'q', col: C.fire, hex: '#ff9a3d', cd: 2.4 },
  volt: { name: 'Trovão', key: 'e', col: C.volt, hex: '#6fe3ff', cd: 3.8 },
  tar: { name: 'Piche', key: 'r', col: C.tar, hex: '#c48cff', cd: 5.5 },
  ice: { name: 'Geada', key: 'f', col: C.ice, hex: '#a8e6ff', cd: 4.8 },
  wind: { name: 'Vendaval', key: 'c', col: C.wind, hex: '#9dffc8', cd: 9 }
};
const COMBOS = {
  inferno: { n: 'Inferno de Piche', r: 'Brasa na poça de Piche', c: '#ff9a3d' },
  campo: { n: 'Campo Elétrico', r: 'Trovão na poça de Piche', c: '#6fe3ff' },
  congelado: { n: 'Piche Congelado', r: 'Geada na poça de Piche', c: '#8fb8ff' },
  plasma: { n: 'Plasma', r: 'Brasa + Trovão no mesmo alvo', c: '#ff7cf5' },
  termico: { n: 'Choque Térmico', r: 'Brasa + Geada no mesmo alvo', c: '#ffd6a0' },
  estilhaco: { n: 'Estilhaço', r: 'Trovão num alvo congelado', c: '#bfefff' },
  vapor: { n: 'Vapor Escaldante', r: 'Brasa no campo de gelo', c: '#ffffff' },
  tfogo: { n: 'Tornado de Fogo', r: 'Vendaval + fogo', c: '#ff8a3d' },
  tempestade: { n: 'Tempestade', r: 'Vendaval + Trovão', c: '#6fe3ff' },
  nevasca: { n: 'Nevasca', r: 'Vendaval + Geada', c: '#cdeeff' },
  redemoinho: { n: 'Redemoinho de Piche', r: 'Vendaval + Piche', c: '#c48cff' }
};
const HEROES = {
  mage: { n: 'Mago', file: 'm/hero.json', size: 1031715, hp: 100, zoom: true, col: '#d6b4ff', role: 'À distância', d: 'Disparos arcanos rápidos. Botão direito mira com precisão.', atk: 'Varinha', alt: 'Mira', hide: ['2H_Staff', 'Spellbook', 'Spellbook_open'] },
  barbarian: { n: 'Bárbaro', file: 'm/barbarian.json', size: 1152218, hp: 150, col: '#ff9a3d', role: 'Corpo a corpo', d: 'Machadadas em arco que empurram. Botão direito: giro devastador.', atk: 'Machado', alt: 'Giro', hide: ['1H_Axe_Offhand', 'Barbarian_Round_Shield', '1H_Axe', 'Mug'] },
  rogue: { n: 'Ladina', file: 'm/rogue_h.json', size: 1084874, hp: 90, zoom: true, dodge: .45, col: '#8dff9a', role: 'Ágil', d: 'Facas que atravessam e causam crítico. Esquiva quase sem recarga.', atk: 'Facas', alt: 'Mira', hide: ['Knife_Offhand', '1H_Crossbow', '2H_Crossbow', 'Throwable'] },
  knight: { n: 'Cavaleiro', file: 'm/knight.json', size: 1185958, hp: 120, col: '#6fe3ff', role: 'Defensor', d: 'Espadadas rápidas e armadura. Botão direito bloqueia e devolve projéteis.', atk: 'Espada', alt: 'Bloqueio', hide: ['1H_Sword_Offhand', 'Rectangle_Shield', 'Round_Shield', 'Spike_Shield', '2H_Sword'] }
};
let heroKey = 'mage'; try { const k = localStorage.getItem('poeira-heroi'); if (HEROES[k]) heroKey = k; } catch (e) { }
const ALTAR = [
  { id: 'vigor', n: 'Vigor', d: '+10 de vida máxima', max: 5, cost: l => 40 + l * 40 },
  { id: 'folego', n: 'Fôlego Arcano', d: 'Poderes recarregam 5% mais rápido', max: 5, cost: l => 50 + l * 50 },
  { id: 'bencao', n: 'Bênção Inicial', d: 'Começa a partida com um dom sorteado', max: 2, cost: l => 150 + l * 200 },
  { id: 'ganancia', n: 'Ganância', d: '+20% de almas coletadas', max: 3, cost: l => 80 + l * 80 },
  { id: 'faisca', n: 'Faísca Inicial', d: 'Começa com o Supergolpe 50% carregado', max: 1, cost: () => 120 },
  { id: 'sorte', n: 'Sorte do Viajante', d: 'Pode trocar as cartas de dom uma vez por onda', max: 1, cost: () => 100 },
  { id: 'quarta', n: 'Quarta Carta', d: 'Mostra 4 cartas de dom em vez de 3', max: 1, cost: () => 300 }
];
let souls = 0, altar = {}, runSouls = 0, rerolled = false;
const OPT_DEF = { sens: 1, music: .7, sfx: 1, quality: 'alta', invert: false, fps: false };
let opts = { ...OPT_DEF }; try { Object.assign(opts, JSON.parse(localStorage.getItem('poeira-opcoes') || '{}')); } catch (e) { }
let records = {}; try { records = JSON.parse(localStorage.getItem('poeira-recordes') || '{}') || {}; } catch (e) { }
let stats = null;
const newStats = () => ({ t: 0, kills: {}, elites: 0, bosses: 0, dmg: {}, combos: {}, maxHit: 0 });
try { souls = +(localStorage.getItem('poeira-almas') || 0) || 0; altar = JSON.parse(localStorage.getItem('poeira-altar') || '{}') || {}; } catch (e) { }
function saveOpts() { try { localStorage.setItem('poeira-opcoes', JSON.stringify(opts)); } catch (e) { } }
function saveMeta() { try { localStorage.setItem('poeira-almas', souls); localStorage.setItem('poeira-altar', JSON.stringify(altar)); } catch (e) { } }
const TYPES = {
  minion: { file: 'minion', scale: 1.45, hp: 28, speed: 4.4, dmg: 8, range: 1.5, weapon: 'blade', chest: .8, rad: .6, run: 'Running_C', pts: 20 },
  warrior: { file: 'warrior', scale: .95, hp: 105, speed: 2.7, dmg: 16, range: 2.1, weapon: 'axe', shield: true, chest: 1.5, rad: .85, run: 'Walking_D_Skeletons', pts: 50 },
  rogue: { file: 'rogue', scale: .9, hp: 42, speed: 3.6, dmg: 9, ranged: 'bolt', keep: 13, weapon: 'crossbow', chest: 1.3, rad: .75, run: 'Running_C', pts: 40 },
  mage: { file: 'mage', scale: .85, hp: 52, speed: 3, dmg: 12, ranged: 'orb', keep: 15, weapon: 'staff', ward: true, chest: 1.35, rad: .75, run: 'Walking_D_Skeletons', pts: 60 },
  witch: { file: 'mage', scale: 2, hp: 1300, speed: 3.4, dmg: 14, range: 3, weapon: 'staff', boss: true, chest: 2.6, rad: 1.5, run: 'Walking_D_Skeletons', pts: 1200, name: 'Bruxa de Santa Íria' },
  boss: { name: 'Xerife Ossudo', file: 'warrior', scale: 2.1, hp: 1500, speed: 3.4, dmg: 24, range: 4.2, weapon: 'axe', boss: true, chest: 3.2, rad: 1.8, run: 'Running_C', pts: 1000 }
};

/* ================= state ================= */
let assets = null, H = null;
const player = { pos: new V3(), vy: 0, ground: true, hp: 100, maxHp: 100, shots: 0, inv: 0, dodgeT: 0, dodgeDir: new V3(), fireT: 0, landT: 0, dead: false, step: 0 };
const enemies = [], projs = [], eprojs = [], zones = [], tornados = [], pickups = [], teles = [];
const cd = { gun: 0, fire: 0, volt: 0, tar: 0, ice: 0, wind: 0, dodge: 0, alt: 0 };
const CD = { gun: .17, dodge: .9, alt: 5 }; for (const k in EL) CD[k] = EL[k].cd;
const UPG = [
  { id: 'brasaVoraz', el: 'fire', n: 'Brasa Voraz', d: 'Explosões da Brasa 30% maiores e mais fortes', max: 3, f: () => { S.fireR += .3; S.fireDmg += .3; } },
  { id: 'brasaGemeas', el: 'fire', n: 'Brasas Gêmeas', d: 'Cada explosão solta 2 brasas menores', max: 2, f: () => S.fireSplit++ },
  { id: 'chao', el: 'fire', n: 'Chão em Chamas', d: 'A Brasa deixa uma pequena poça de fogo', max: 1, f: () => S.fireTrail = 1 },
  { id: 'corrente', el: 'volt', n: 'Corrente Longa', d: 'O Trovão salta em mais 2 inimigos', max: 3, f: () => S.chain += 2 },
  { id: 'raioDuplo', el: 'volt', n: 'Raio Duplo', d: 'Um segundo raio cai logo depois do primeiro', max: 1, f: () => S.voltDouble = 1 },
  { id: 'sobrecarga', el: 'volt', n: 'Sobrecarga', d: 'Inimigos carregados sofrem 30% a mais de dano', max: 2, f: () => S.overload++ },
  { id: 'pocaLarga', el: 'tar', n: 'Poça Larga', d: 'Poças de Piche 35% maiores e mais duradouras', max: 3, f: () => S.tarSize += .35 },
  { id: 'barril', el: 'tar', n: 'Barril de Piche', d: 'Arremessa 2 poças extras ao lado da primeira', max: 1, f: () => S.tarMulti = 1 },
  { id: 'grudento', el: 'tar', n: 'Piche Grudento', d: 'Quem pisa no Piche fica preso por 1 segundo', max: 1, f: () => S.tarRoot = 1 },
  { id: 'frio', el: 'ice', n: 'Frio Cortante', d: 'Congela inimigos 50% mais rápido', max: 2, f: () => S.chill += .5 },
  { id: 'eterno', el: 'ice', n: 'Gelo Eterno', d: 'O congelamento dura 1,5 segundo a mais', max: 2, f: () => S.freezeBonus += 1.5 },
  { id: 'lascas', el: 'ice', n: 'Estilhaços Afiados', d: 'O Estilhaço lança o dobro de lascas', max: 2, f: () => S.shard++ },
  { id: 'ciclone', el: 'wind', n: 'Ciclone', d: 'Tornado 40% maior, mais forte e mais duradouro', max: 2, f: () => S.windSize += .4 },
  { id: 'ventos', el: 'wind', n: 'Ventos Gêmeos', d: 'O Vendaval invoca dois tornados', max: 1, f: () => S.windTwin = 1 },
  { id: 'agil', el: 'arc', n: 'Varinha Ágil', d: 'A varinha dispara 25% mais rápido', max: 3, f: () => S.gunRate *= .8 },
  { id: 'perfura', el: 'arc', n: 'Perfuração', d: 'Disparos atravessam mais 1 inimigo', max: 2, f: () => S.pierce++ },
  { id: 'elemental', el: 'arc', n: 'Varinha Elemental', d: 'Cada 4º disparo carrega o último elemento usado', max: 1, f: () => S.elemShot = 1 },
  { id: 'recarga', el: 'gold', n: 'Recarga Arcana', d: 'Todos os poderes recarregam 15% mais rápido', max: 3, f: () => S.cdMul *= .85 },
  { id: 'coracao', el: 'heal', n: 'Coração de Cacto', d: '+25 de vida máxima e cura completa', max: 3, f: () => { player.maxHp += 25; player.hp = player.maxHp; } },
  { id: 'almas', el: 'heal', n: 'Colheita de Almas', d: 'Cada abate cura 2 de vida', max: 2, f: () => S.vamp++ },
  { id: 'esquiva', el: 'gold', n: 'Esquiva Explosiva', d: 'A esquiva solta uma explosão arcana que empurra', max: 1, f: () => S.dodgeBlast = 1 },
  { id: 'cadeia', el: 'plasma', n: 'Reação em Cadeia', d: 'Sinergias causam 35% a mais de dano', max: 3, f: () => S.comboDmg += .35 }
];
const COLCAT = {};
const UCOL = { fire: '#ff9a3d', volt: '#6fe3ff', tar: '#c48cff', ice: '#a8e6ff', wind: '#9dffc8', arc: '#d6b4ff', gold: '#ffd27a', heal: '#8dff9a', plasma: '#ff7cf5' };
const UTAG = { fire: 'Brasa', volt: 'Trovão', tar: 'Piche', ice: 'Geada', wind: 'Vendaval', arc: 'Varinha', gold: 'Arcano', heal: 'Vida', plasma: 'Sinergia' };
const freshS = () => ({ fireR: 1, fireDmg: 1, fireSplit: 0, fireTrail: 0, chain: 0, voltDouble: 0, overload: 0, tarSize: 1, tarMulti: 0, tarRoot: 0, chill: 1, freezeBonus: 0, shard: 1, windSize: 1, windTwin: 0, gunRate: 1, pierce: 0, elemShot: 0, cdMul: 1, vamp: 0, dodgeBlast: 0, comboDmg: 1 });
for (const k in EL) COLCAT[EL[k].hex] = k; for (const k in COMBOS) if (!COLCAT[COMBOS[k].c]) COLCAT[COMBOS[k].c] = 'combo';
let S = freshS(), lvl = {}, picked = 0, offer = [], slowmo = 0, lockGrace = 0, ult = 0;
const meteorQ = [], props = [], propQ = [];
const ELITE = {
  fogo: { n: 'Flamejante', col: [3, 1.1, .25], hex: '#ff9a3d' }, blind: { n: 'Blindado', col: [2.4, 2, 1.1], hex: '#ffd27a' },
  veloz: { n: 'Veloz', col: [1.3, 2.6, 3.4], hex: '#9fe8ff' }, vamp: { n: 'Vampiro', col: [3, .25, .45], hex: '#ff4d6d' }, expl: { n: 'Explosivo', col: [3, 1.6, .3], hex: '#ffb04a' }
};
let state = 'load', yaw = -2.4, pitch = -.12, time = 0, score = 0, combos = 0, wave = 0, toSpawn = [], spawnT = 0, between = 2, shake = 0, freeze = 0, hurt = 0, wflash = 0;
let firing = false, aiming = false, blocking = false, hadLock = false, menuT = 0, boss = null, camDist = 6.6, camSh = 1.3, fovK = 0;
const aim = { point: new V3(), enemy: null }, camDir = new V3();
let discovered = new Set(); try { discovered = new Set(JSON.parse(localStorage.getItem('poeira-grimorio') || '[]')); } catch (e) { }

/* ================= audio ================= */
let AC = null, master = null, NB = null, muted = false, sfxBus = null, musicBus = null;
const SND = {
  hit: ['impactPunch_medium_000', 'impactPunch_medium_001', 'impactPunch_medium_002', 'impactPunch_medium_003'], heavy: ['impactPunch_heavy_000', 'impactPunch_heavy_001', 'impactPunch_heavy_002', 'impactPunch_heavy_003'],
  bone: ['impactWood_light_000', 'impactWood_light_001', 'impactWood_light_002', 'impactWood_light_003', 'impactPlank_medium_000', 'impactPlank_medium_001'],
  glass: ['impactGlass_medium_000', 'impactGlass_medium_001', 'impactGlass_medium_002', 'impactGlass_medium_003', 'impactGlass_heavy_000', 'impactGlass_heavy_001'],
  step: ['footstep_grass_000', 'footstep_grass_001', 'footstep_grass_002', 'footstep_grass_003'], metal: ['impactMetal_light_000', 'impactMetal_light_001', 'impactMetal_light_002', 'impactMetal_light_003'],
  metalH: ['impactMetal_medium_000', 'impactMetal_medium_001', 'impactMetal_heavy_000'], soft: ['impactSoft_heavy_000', 'impactSoft_heavy_001'], land: ['impactSoft_medium_000'], mine: ['impactMining_000', 'impactMining_001'], bell: ['impactBell_heavy_000'],
  chop: ['chop'], slice: ['knifeSlice', 'knifeSlice2'], knife: ['drawKnife1', 'drawKnife2', 'drawKnife3'], cloth: ['cloth1', 'cloth3'], coins: ['handleCoins'], page: ['bookFlip2'],
  click: ['click_002'], select: ['select_002'], confirm: ['confirmation_002'], open: ['maximize_006'], error: ['error_004'], back: ['back_002'], power: ['powerUp2'], power2: ['powerUp7'], phaser: ['phaserUp3']
};
const sbuf = {}, slast = {}; let soundsLoading = false;
function loadSounds() { if (!AC || soundsLoading) return; soundsLoading = true; [...new Set(Object.values(SND).flat())].forEach(n => fetch('s/' + n + '.ogg').then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => new Promise((ok, no) => AC.decodeAudioData(b, ok, no))).then(buf => sbuf[n] = buf).catch(() => { })); }
function samp(key, vol = 1, rate = 1, jit = .08) {
  if (!AC || muted) return false; const now = AC.currentTime; if (slast[key] && now - slast[key] < .035) return true;
  const list = SND[key], n = list[Math.floor(Math.random() * list.length)], b = sbuf[n]; if (!b) return false; slast[key] = now;
  const src = AC.createBufferSource(), g = AC.createGain(); src.buffer = b; src.playbackRate.value = rate * (1 + (Math.random() * 2 - 1) * jit); g.gain.value = vol; src.connect(g).connect(sfxBus); src.start(); return true;
}
function ui(key, vol = .5) { initAudio(); samp(key, vol, 1, .02); }
function initAudio() { try { if (!AC) { AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = .32; master.connect(AC.destination); sfxBus = AC.createGain(); sfxBus.connect(master); musicBus = AC.createGain(); musicBus.connect(master); applyVolumes(); loadSounds(); NB = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = NB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } if (AC.state === 'suspended') AC.resume(); } catch (e) { AC = null; } }
function tone(type, f0, f1, dur, vol, delay = 0) { const t = AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g).connect(sfxBus); o.start(t); o.stop(t + dur + .02); }
function noise(ft, f0, f1, dur, vol, q = 1, delay = 0) { const t = AC.currentTime + delay, s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = NB; f.type = ft; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(f).connect(g).connect(sfxBus); s.start(t, Math.random() * .5); s.stop(t + dur + .02); }
const SFX = {
  gun: () => { tone('sine', 1300, 500, .09, .12); noise('bandpass', 3000, 1200, .07, .15, 3); },
  fire: () => noise('lowpass', 300, 2200, .3, .4), fboom: () => { noise('lowpass', 1600, 120, .5, .6); tone('sine', 110, 35, .35, .35); samp('heavy', .6, .7); },
  boom: () => { noise('lowpass', 2400, 60, .8, .85); tone('sine', 90, 25, .6, .5); samp('heavy', .9, .55); samp('mine', .5, .6); },
  volt: () => { noise('highpass', 5000, 1500, .3, .5, .7); tone('sawtooth', 1600, 120, .25, .14); noise('lowpass', 800, 60, .6, .45, 1, .05); },
  zap: () => noise('highpass', 4200, 2500, .06, .1), splat: () => { if (!samp('soft', .9, .8)) { tone('sine', 320, 70, .18, .3); noise('lowpass', 900, 150, .15, .25); } },
  ice: () => { tone('triangle', 2400, 1800, .2, .08); if (!samp('glass', .45, 1.3)) noise('highpass', 6000, 3000, .25, .2, 2); }, shatter: () => { if (!samp('glass', 1, .9)) { for (let i = 0; i < 4; i++) tone('triangle', rand(2000, 4000), rand(800, 1500), .15, .08, i * .03); noise('highpass', 5000, 2000, .3, .3); } },
  wind: () => noise('bandpass', 300, 1400, 1.2, .35, 2), combo: () => { [523, 659, 784, 1046].forEach((f, i) => tone('square', f, f, .12, .06, i * .05)); samp('power2', .3, 1.2); },
  hurt: () => { tone('square', 220, 80, .2, .12); samp('heavy', .8, 1.1); }, kill: () => { if (!samp('bone', .75, 1.1, .15)) { tone('triangle', 700, 180, .14, .12); noise('bandpass', 1800, 400, .1, .12, 2); } },
  dodge: () => noise('bandpass', 600, 2400, .2, .3, 1.2), jump: () => tone('sine', 300, 600, .12, .1), pick: () => { if (!samp('power', .45)) tone('sine', 660, 1320, .18, .16); }, block: () => { if (!samp('metalH', .8)) noise('highpass', 4200, 2500, .06, .1); },
  wave: () => { tone('triangle', 392, 392, .18, .14); tone('triangle', 523, 523, .3, .14, .18); }, roar: () => { tone('sawtooth', 120, 50, .9, .25); noise('lowpass', 600, 100, .9, .4); },
  eshot: () => noise('bandpass', 1500, 500, .1, .15, 2), knife: () => { if (!samp('knife', .35, 1.5, .12)) noise('highpass', 5000, 2500, .06, .14, 2); }, swish: () => { noise('bandpass', 900, 2600, .14, .2, 1.5); samp(heroKey === 'barbarian' ? 'chop' : 'slice', .45, 1.1, .12); }, thud: () => { if (!samp('heavy', .8, 1, .12)) { tone('sine', 140, 50, .12, .35); noise('lowpass', 900, 200, .1, .3); } }, step: () => samp('step', .28, 1, .15), land: () => samp('land', .5), ehit: () => samp('hit', .3, 1.1, .15), metal: () => samp('metal', .45, 1, .1), slam: () => { noise('lowpass', 1200, 40, .7, .8); tone('sine', 70, 25, .6, .5); samp('mine', 1, .6); }
};
function sfx(n) { if (!AC || muted) return; try { SFX[n](); } catch (e) { } }

/* ---- procedural soundtrack: western, minor pentatonic, gallop ---- */
let music = null;
const SEM = s => 110 * Math.pow(2, s / 12), BPM = 100, STEP = 60 / BPM / 4;
const PROG = [[0, 3, 7], [-2, 2, 5], [-4, 0, 3], [-5, -1, 2]];
const MEL = [12, 15, 17, 19, 22, 24, 27];
function startMusic() {
  if (!AC || music) return;
  const g = AC.createGain(); g.gain.value = 0; g.connect(musicBus);
  const delay = AC.createDelay(1); delay.delayTime.value = STEP * 3; const fb = AC.createGain(); fb.gain.value = .35; const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800;
  delay.connect(lp); lp.connect(fb); fb.connect(delay); lp.connect(g);
  const dr = AC.createOscillator(), drf = AC.createBiquadFilter(), drg = AC.createGain(); dr.type = 'sawtooth'; dr.frequency.value = 55; drf.type = 'lowpass'; drf.frequency.value = 260; drg.gain.value = .05; dr.connect(drf).connect(drg).connect(g); dr.start();
  music = { g, delay, dr, next: AC.currentTime + .1, step: 0, I: .3 };
}
function pl(f, t, d, v, type, dest) { const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(dest); o.start(t); o.stop(t + d + .05); }
function nz(t, ft, f, d, v, dest) { const s = AC.createBufferSource(), fl = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = NB; fl.type = ft; fl.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(fl).connect(g).connect(dest); s.start(t, Math.random() * .5); s.stop(t + d + .02); }
function whistle(f, t, d, dest) { const o = AC.createOscillator(), lfo = AC.createOscillator(), lg = AC.createGain(), g = AC.createGain(); o.type = 'sine'; o.frequency.value = f; lfo.frequency.value = 5.5; lg.gain.value = f * .012; lfo.connect(lg).connect(o.frequency); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.06, t + .07); g.gain.setValueAtTime(.06, t + d * .7); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(dest); o.start(t); lfo.start(t); o.stop(t + d + .05); lfo.stop(t + d + .05); }
function schedStep(s, t) {
  const bar = Math.floor(s / 16) % 4, st = s % 16, ch = PROG[bar], D = music.g, I = music.I;
  if (st === 0) music.dr.frequency.setTargetAtTime(SEM(ch[0] - 12) / 2, t, .2);
  if (st === 0 || st === 8) pl(SEM(ch[0] - 12), t, .5, .32, 'triangle', D);
  if (st === 4 || st === 12) pl(SEM(ch[2] - 12), t, .35, .22, 'triangle', D);
  if (I > .5 && (st === 6 || st === 14)) pl(SEM(ch[0] - 12), t, .3, .2, 'triangle', D);
  if (st % 2 === 0) { const a = [0, 1, 2, 1, 0, 2, 1, 2][st / 2], f = SEM(ch[a] + 12); pl(f, t, .28, .07, 'square', music.delay); pl(f * 1.004, t, .35, .1, 'triangle', D); }
  if (I > .5) {
    nz(t, 'highpass', 7000, .05, st % 4 === 2 ? .09 : .04, D);
    if (st === 0 || st === 8 || st === 10) pl(120, t, .16, .35, 'sine', D);
    if (st === 4 || st === 12) nz(t, 'bandpass', 1800, .14, .16, D);
  }
  if (st === 0 && bar % 2 === 0 && Math.random() < (I > .5 ? .5 : .85)) { let n = Math.floor(Math.random() * 4); for (let k = 0; k < 3; k++) { n = clamp(n + Math.floor(rand(-1, 2.5)), 0, MEL.length - 1); whistle(SEM(MEL[n] + ch[0]), t + k * STEP * 4, k === 2 ? STEP * 7 : STEP * 3.5, music.delay); } }
}
function updMusic() {
  if (!music) return; music.I = enemies.some(e => !e.dead) ? 1 : .3;
  const target = muted ? 0 : (state === 'pause' ? .25 : state === 'over' ? .35 : .9); music.g.gain.setTargetAtTime(target, AC.currentTime, .4);
  while (music.next < AC.currentTime + .2) { try { schedStep(music.step, music.next); } catch (e) { } music.next += STEP; music.step++; }
}

/* ================= ui helpers ================= */
const nums = [];
function num(p, text, col, big = false) {
  const el = document.createElement('div'); el.className = 'num' + (big ? ' big' : ''); el.textContent = text; el.style.color = col; $('nums').appendChild(el);
  nums.push({ el, p: p.clone().add(new V3(rand(-.4, .4), .2, rand(-.4, .4))), t: 0, life: big ? 1.1 : .75 }); if (nums.length > 70) nums.shift().el.remove();
}
function updNums(dt) {
  const w = innerWidth, h = innerHeight;
  for (let i = nums.length - 1; i >= 0; i--) {
    const n = nums[i]; n.t += dt; n.p.y += dt * 1.8; if (n.t > n.life) { n.el.remove(); nums.splice(i, 1); continue; }
    const v = n.p.clone().project(camera); if (v.z > 1) { n.el.style.display = 'none'; continue; } n.el.style.display = '';
    n.el.style.transform = `translate(${(v.x * .5 + .5) * w}px,${(-v.y * .5 + .5) * h}px) translate(-50%,-50%) scale(${n.t < .12 ? 1.6 - n.t * 5 : 1})`;
    n.el.style.opacity = n.t > n.life * .7 ? 1 - (n.t - n.life * .7) / (n.life * .3) : 1;
  }
}
function pop(id, text, col) { const b = $(id); b.textContent = text; if (col) b.style.color = col; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }
function combo(id) {
  const c = COMBOS[id]; score += 150; combos++; if (stats) stats.combos[id] = (stats.combos[id] || 0) + 1; ult = Math.min(100, ult + 12); pop('combo', c.n, c.c); sfx('combo');
  const feed = $('feed'), li = document.createElement('div'); li.className = 'fi'; li.style.color = c.c; li.textContent = c.n; feed.prepend(li); while (feed.children.length > 5) feed.lastChild.remove(); setTimeout(() => li.classList.add('out'), 2600);
  if (!discovered.has(id)) { discovered.add(id); try { localStorage.setItem('poeira-grimorio', JSON.stringify([...discovered])); } catch (e) { } num(player.pos.clone().setY(3.2), 'Nova sinergia!', c.c, true); renderGrim(); }
}
function renderGrim() {
  const html = Object.entries(COMBOS).map(([k, c]) => { const d = discovered.has(k); return `<li class="${d ? 'on' : ''}" style="--c:${c.c}"><strong>${d ? c.n : '???'}</strong><em>${c.r}</em></li>`; }).join('');
  document.querySelectorAll('.grim').forEach(g => g.innerHTML = html);
  document.querySelectorAll('.gcount').forEach(g => g.textContent = `${discovered.size}/${Object.keys(COMBOS).length}`);
}
renderGrim();
const slots = {}; ['gun', 'alt', 'fire', 'volt', 'tar', 'ice', 'wind', 'dodge'].forEach(k => { const s = $('s-' + k); if (s) slots[k] = { s, i: s.querySelector('i'), r: null }; });
function hud() {
  $('hpf').style.width = Math.max(0, player.hp / player.maxHp * 100) + '%'; $('hpt').textContent = Math.max(0, Math.ceil(player.hp));
  $('score').textContent = score; $('souls').textContent = runSouls; $('wavet').textContent = wave; $('combos').textContent = combos;
  { const u = $('s-ult'); u.querySelector('i').style.height = (100 - ult) + '%'; u.classList.toggle('full', ult >= 100); u.querySelector('span').textContent = ult >= 100 ? 'Pronto!' : Math.floor(ult) + '%'; }
  for (const k in slots) { const o = slots[k], r = Math.max(0, cd[k] / CD[k]); o.i.style.height = r * 100 + '%'; const ready = r <= 0; if (o.r !== ready) { o.r = ready; o.s.classList.toggle('ready', ready); } }
  $('cross').classList.toggle('on', !!aim.enemy); $('cross').classList.toggle('aim', aiming);
  if (boss && !boss.dead) { $('bossbar').classList.remove('hide'); $('bossn').textContent = boss.T.name; $('bossf').style.width = Math.max(0, boss.hp / boss.maxHp * 100) + '%'; } else $('bossbar').classList.add('hide');
}
const show = id => $(id).classList.remove('hide'), hide = id => $(id).classList.add('hide');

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
  skinOutline(g.scene, .02); return { root: g.scene, clips: g.animations };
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
  CD.dodge = D.dodge || .9;
  $('s-gun').querySelector('span').textContent = D.atk; $('s-alt').querySelector('span').textContent = D.alt; $('s-gun').style.setProperty('--c', D.col);
  hplay('L', 'Idle'); hplay('U', 'Idle');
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

/* ================= enemies ================= */
function weapon(k) { const w = assets[k].clone(); return w; }
function makeEnemy(type) {
  const T = TYPES[type], A = assets[T.file], root = SkeletonUtils.clone(A.root); root.scale.setScalar(T.scale);
  const mats = []; root.traverse(o => { if (o.isMesh && !o.userData.ol) { o.material = charMat(o.material); mats.push(o.material); } });
  const hs = root.getObjectByName('handslotr'), hl = root.getObjectByName('handslotl');
  if (T.weapon && hs) hs.add(weapon(T.weapon)); if (T.shield && hl) hl.add(weapon('shield'));
  const mixer = new THREE.AnimationMixer(root), acts = {}; for (const c of A.clips) acts[c.name] = mixer.clipAction(c);
  const wm = 1 + wave * .12, hp = Math.round(T.hp * (T.boss ? 1 + wave * .05 : wm));
  const e = { type, T, root, mixer, acts, cur: null, mats, hp, maxHp: hp, s: T.scale, burn: 0, charged: 0, chill: 0, frozen: 0, stun: 0, oil: 0, root2: 0, kv: new V3(), atk: rand(.5, 1.2), shootT: rand(1.5, 3), st: 'spawn', stT: 0, flash: 0, dotAcc: 0, dead: false, dying: 0, ice: null, ward: null, wardRing: null, strafe: Math.random() < .5 ? 1 : -1, hitT: 0 };
  if (T.ward) { e.ward = pick(['fire', 'volt', 'ice']); const r = new THREE.Mesh(new THREE.RingGeometry(.75, 1, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: HDR(...EL[e.ward].col), transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false })); r.position.y = .08 / T.scale; r.scale.setScalar(1 / T.scale * 1.1); root.add(r); e.wardRing = r; }
  if (T.boss) { const w = type === 'witch'; mats.forEach(m => m.color.multiply(w ? new THREE.Color(1.05, .8, 1.35) : new THREE.Color(1.25, .8, .8))); const g = glowSprite(w ? [.5, 2.4, 1.2] : [2.4, .4, .3], 2.2); g.position.y = 1.55; root.add(g); }
  return e;
}
function eplay(e, name, o = {}) {
  const a = e.acts[name]; if (!a) return; if (e.cur === a && !o.force) return;
  a.reset(); a.setLoop(o.once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = !!o.once; a.timeScale = o.speed || 1; a.setEffectiveWeight(1); a.play();
  if (e.cur && e.cur !== a) a.crossFadeFrom(e.cur, o.fade ?? .15, false); e.cur = a;
}
const alive = e => !e.dead && e.st !== 'spawn';
const chest = e => new V3(e.root.position.x, Math.max(0, e.root.position.y) + e.T.chest * (e.cm || 1), e.root.position.z);
function nearest(p, maxD, ex = []) { let b = null, bd = maxD; for (const e of enemies) { if (!alive(e) || ex.includes(e)) continue; const d = Math.hypot(e.root.position.x - p.x, e.root.position.z - p.z); if (d < bd) { bd = d; b = e; } } return b; }
function within(p, r) { return enemies.filter(e => alive(e) && Math.hypot(e.root.position.x - p.x, e.root.position.z - p.z) < r + e.T.rad * .5); }
function spawnEnemy(type, elite = null) {
  const e = makeEnemy(type); if (elite) applyElite(e, elite); let x, z, n = 0;
  do { const a = Math.random() * 6.283, d = rand(ARENA - 10, ARENA - 3); x = Math.cos(a) * d; z = Math.sin(a) * d; } while (Math.hypot(x - player.pos.x, z - player.pos.z) < 14 && n++ < 15);
  e.root.position.set(x, 0, z); e.root.rotation.y = Math.atan2(player.pos.x - x, player.pos.z - z); scene.add(e.root); enemies.push(e);
  const sp = e.acts.Spawn_Ground_Skeletons; eplay(e, 'Spawn_Ground_Skeletons', { once: true, speed: 1.3 }); e.stT = sp ? sp.getClip().duration / 1.3 : 1;
  puff(new V3(x, .3, z), 16, [.9, .7, .55], 4, 1.1 * e.s, 1, { up: 1 }); burst(add, new V3(x, .3, z), 20, C.soul, 3, .3, 1, { up: 2, tile: 1 }); shock(new V3(x, 0, z), C.soul, 2.2 * e.s, .6);
  if (TYPES[type].boss) { boss = e; sfx('roar'); pop('wavebn', TYPES[type].name, type === 'witch' ? '#8dffb0' : '#ff6b6b'); shake += .6; }
  return e;
}
function labelSprite(text, hex) {
  const t = canvasTex(256, 64, (x, w, h) => { x.font = '40px "Lilita One", Nunito, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 9; x.strokeStyle = '#2b1424'; x.lineJoin = 'round'; x.strokeText(text, w / 2, h / 2 + 2); x.fillStyle = hex; x.fillText(text, w / 2, h / 2 + 2); });
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false })); sp.scale.set(2.6, .65, 1); sp.renderOrder = 9; return sp;
}
function applyElite(e, key) {
  const E = ELITE[key]; e.elite = key; e.cm = 1.25; e.s *= 1.25; e.root.scale.multiplyScalar(1.25); e.hp = e.maxHp = Math.round(e.maxHp * 2.6); e.spMul = key === 'veloz' ? 1.65 : 1; e.auraT = 0;
  if (key === 'fogo') e.ward = 'fire';
  const sc = e.root.scale.x, ring = new THREE.Mesh(new THREE.RingGeometry(.7, 1, 36).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: HDR(...E.col), transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false }));
  ring.position.y = .1 / sc; ring.scale.setScalar(e.T.rad * 1.6 / sc); e.root.add(ring); e.eRing = ring;
  const lab = labelSprite(E.n, E.hex); lab.position.y = (e.T.chest * 1.25 + 1.2) / sc; lab.scale.multiplyScalar(1 / sc); e.root.add(lab);
  const gl = glowSprite(E.col, 1.6 / sc); gl.position.y = e.T.chest * 1.25 / sc; gl.material.opacity = .35; e.root.add(gl);
  if (key === 'blind') e.mats.forEach(m => m.color.multiply(new THREE.Color(.85, .85, .95)));
}

/* ================= combat core ================= */
function hit(e, amt, col, big = false) {
  if (e.dead) return; const cat = COLCAT[col] || 'basic'; if (e.charged > 0 && S.overload) amt *= 1 + .3 * S.overload; if (e.elite === 'blind' && !big) { amt *= .45; col = '#c9c2d6'; sfx('metal'); } else sfx('ehit'); if (stats && state === 'play') { stats.dmg[cat] = (stats.dmg[cat] || 0) + amt; if (amt > stats.maxHit) stats.maxHit = amt; } e.hp -= amt; e.flash = .09; num(chest(e).setY(e.T.chest + .9 * e.s), Math.round(amt), col, big || amt >= 40);
  if (!e.T.boss && amt >= 12 && e.st !== 'attack' && e.st !== 'shoot' && e.frozen <= 0 && e.hitT <= 0) { e.hitT = .5; eplay(e, 'Hit_A', { once: true, force: true, speed: 1.6, fade: .05 }); e.st = 'hit'; e.stT = .32; }
  if (e.hp <= 0) killE(e);
}
function dot(e, amt, col) { if (e.dead) return; if (stats && state === 'play') { const cat = COLCAT[col] || 'basic'; stats.dmg[cat] = (stats.dmg[cat] || 0) + amt; } e.hp -= amt; e.dotAcc += amt; if (e.dotAcc >= 8) { num(chest(e).setY(e.T.chest + .7 * e.s), Math.round(e.dotAcc), col); e.dotAcc = 0; } if (e.hp <= 0) killE(e); }
function killE(e) {
  if (e.dead) return; if (stats && state === 'play') { stats.kills[e.type] = (stats.kills[e.type] || 0) + 1; if (e.elite) stats.elites++; if (e.T.boss) stats.bosses++; } e.dead = true; e.dying = 2.2; e.mixer.timeScale = 1; eplay(e, 'Death_C_Skeletons', { once: true, force: true, speed: 1.2, fade: .05 }); unfreeze(e);
  const c = chest(e); burst(smoke, c, e.T.boss ? 60 : 18, [.95, .9, .78], 7, .22 * e.s, 1.1, { gr: -18, up: 4, dr: .8, tile: 3, spin: 8 });
  burst(add, c, 20, C.soul, 3, .35, 1.2, { up: 2.5, gr: 1, tile: 1 }); shock(c, C.soul, 1.6 * e.s, .3, 'sphere', { a: .6 });
  score += e.T.pts; sfx('kill'); if (Math.random() < (e.T.boss ? 1 : .12)) for (let i = 0; i < (e.T.boss ? 5 : 1); i++) spawnCandle(e.root.position.clone().add(new V3(rand(-2, 2), 0, rand(-2, 2))));
  ult = Math.min(100, ult + (e.elite ? 15 : 2)); if (state === 'play') gainSouls(e.T.boss ? 40 : e.elite ? 6 : e.type === 'minion' ? 1 : 2, chest(e));
  if (e.elite) { score += e.T.pts * 2; spawnCandle(e.root.position.clone().add(new V3(rand(-1, 1), 0, rand(-1, 1)))); }
  if (e.elite === 'expl') { const p = e.root.position.clone(); tele(p, 3.6, .8, () => { const c = p.clone().setY(1); shock(c, C.fire, 4, .35, 'sphere', { a: .9 }); shock(c, C.fire, 5, .4, 'ring'); burst(add, c, 60, C.fire, 10, .55, .55, { up: 2 }); puff(c, 14, [.3, .18, .16], 4, 1.8, 1.3, { up: 2, a: .6 }); flashL(c, C.fire, 80, 18); shake += .5; sfx('boom'); decal(p, 2.4); for (const o of within(p, 3.8)) applyEl(o, 'fire', 40); if (Math.hypot(player.pos.x - p.x, player.pos.z - p.z) < 3.6) hurtPlayer(15, p); propsIn(p, 3.8); }); }
  if (S.vamp && state === 'play') player.hp = Math.min(player.maxHp, player.hp + 2 * S.vamp);
  if (state === 'play' && !toSpawn.length && !enemies.some(o => !o.dead) && !e.T.boss) { slowmo = 1; wflash = .25; pop('wavebn', 'Onda limpa!', '#8dff9a'); }
  if (e.T.boss) { combo('plasma'); wflash = .8; freeze = .25; shake += 1; pop('wavebn', e.type === 'witch' ? 'Bruxa derrotada!' : 'Xerife derrotado!', '#ffd27a'); }
}
function hurtPlayer(d, from) {
  if (player.inv > 0 || state !== 'play' || player.dead) return;
  if (heroKey === 'knight') { d *= .8; if (blocking) { d *= .25; hshot('Block_Hit', .3, 1.8); burst(add, player.pos.clone().setY(1.3).addScaledVector(new V3(Math.sin(yaw), 0, Math.cos(yaw)), .8), 16, C.gold, 5, .3, .3, { tile: 1 }); sfx('block'); } }
  player.hp -= d; player.inv = .55; hurt = 1; shake += .4; sfx('hurt');
  burst(add, player.pos.clone().setY(1.4), 14, C.blood, 4, .25, .4, { tile: 1 }); if (H.full <= 0) hshot('Hit_A', .35, 1.6);
  if (from) { const dx = player.pos.x - from.x, dz = player.pos.z - from.z, l = Math.hypot(dx, dz) || 1; player.pos.x += dx / l * .6; player.pos.z += dz / l * .6; }
  if (player.hp <= 0) die();
}
function applyEl(e, el, amt) {
  if (e.dead) return; const c = chest(e), col = EL[el] ? EL[el].hex : '#fff';
  if (e.ward && e.ward === el) { num(c.clone().setY(e.T.chest + 1), 'Imune', col); burst(add, c, 8, EL[el].col, 3, .3, .3, { tile: 1 }); return; }
  if (el === 'fire') {
    if (e.frozen > 0 || e.chill > 1) { thermal(e); return; }
    const ch = e.charged > 0; hit(e, amt, col); if (ch) { e.charged = 0; plasma(c); } else if (!e.dead) e.burn = e.oil > 0 ? 8 : 4.5;
  } else if (el === 'volt') {
    const b = e.burn > 0, fz = e.frozen > 0; hit(e, amt, col);
    if (b) { e.burn = 0; plasma(c); } else if (fz) shatter(e); else if (!e.dead) e.charged = 3.5;
  } else if (el === 'ice') {
    if (e.burn > 0) { thermal(e); return; } hit(e, e.elite === 'fogo' ? amt * 2 : amt, col); if (!e.dead) chill(e, e.elite === 'fogo' ? 2 : 1.2);
  } else hit(e, amt, col);
}
function chill(e, v) { if (e.dead || e.frozen > 0 || e.ward === 'ice') return; e.chill += v * S.chill * (e.T.boss ? .35 : 1); if (e.chill >= 2) freezeE(e); }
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
  const c = chest(e); combo('estilhaco'); unfreeze(e); hit(e, (e.T.boss ? 50 : 40) * S.comboDmg, COMBOS.estilhaco.c, true); sfx('shatter');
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
const lightsPool = []; for (let i = 0; i < 4; i++) { const l = new THREE.PointLight(0xffffff, 0, 16, 1.6); scene.add(l); lightsPool.push(l); }
let li = 0; function flashL(p, col, int = 40, dist = 14) { const l = lightsPool[li++ % 4]; l.position.set(p.x, p.y + 1, p.z); l.color.setRGB(col[0] / 3.4, col[1] / 3.4, col[2] / 3.4); l.intensity = int; l.distance = dist; }

/* ================= zones ================= */
function blobGeo(sd) { const g = new THREE.CircleGeometry(1, 28), pp = g.attributes.position; for (let i = 1; i < pp.count; i++) { const x = pp.getX(i), y = pp.getY(i), a = Math.atan2(y, x), k = 1 + .1 * Math.sin(a * 3 + sd) + .06 * Math.sin(a * 5 + sd * 2); pp.setXY(i, x * k, y * k); } g.rotateX(-Math.PI / 2); return g; }
const BLOBS = [0, 1, 2, 3].map(i => blobGeo(i * 1.7 + .5));
const shardG = new THREE.ConeGeometry(.22, 1, 5);
const ZLOOK = { tar: ['#1c0d26', C.tar], fire: ['#ff7a2a', C.fire], volt: ['#0e2c40', C.volt], ice: ['#cdefff', C.ice], gum: ['#16203a', [1, 1.6, 3]] };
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
    else if (el === 'ice') { z.type = 'gum'; z.t = 6; combo('congelado'); sfx('ice'); burst(add, c, 50, C.ice, 8, .4, .6, { tile: 3, jit: z.r * .6, spin: 6 }); shock(c, C.ice, z.r * 1.3, .45, 'ring'); }
  } else if (z.type === 'ice') {
    if (el === 'fire') { combo('vapor'); z.t = 0; puff(c, 40, [1, 1, 1], 6, 2.6, 1.8, { up: 2.5, jit: z.r * .6, a: .9 }); shock(c, C.steam, z.r * 1.5, .5, 'sphere', { a: .5 }); sfx('fboom'); for (const e of enemies) if (alive(e) && Math.hypot(e.root.position.x - z.x, e.root.position.z - z.z) < z.r + .5) { if (e.frozen > 0) thermal(e); else hit(e, 40 * S.comboDmg, COMBOS.vapor.c, true); } }
    else if (el === 'volt') { for (const e of enemies) if (alive(e) && inZone(z, e.root.position) && e.frozen > 0) shatter(e); }
  } else if (z.type === 'gum' && el === 'fire') { z.type = 'fire'; z.t = 6; combo('inferno'); burst(add, c, 80, C.fire, 9, .55, .8, { up: 4, jit: z.r * .6 }); }
  else if (z.type === 'fire' && el === 'ice') { combo('vapor'); z.t = 0; puff(c, 36, [1, 1, 1], 6, 2.4, 1.6, { up: 2.5, jit: z.r * .6 }); for (const e of enemies) if (alive(e) && inZone({ ...z, t: 1 }, e.root.position)) hit(e, 35, COMBOS.vapor.c, true); }
  setZoneLook(z);
}
function updZones(dt) {
  for (let i = zones.length - 1; i >= 0; i--) {
    const z = zones[i]; z.t -= dt; z.grow = Math.min(1, z.grow + dt * 6); const fade = z.t < .5 ? Math.max(0, z.t / .5) : 1;
    z.g.scale.setScalar(z.r * (.3 + .7 * easeOut(z.grow)) * (.4 + .6 * fade));
    const inside = enemies.filter(e => alive(e) && inZone(z, e.root.position));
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
    if (z.t <= 0) { scene.remove(z.g); z.rimM.dispose(); z.coreM.dispose(); z.shards.children.forEach(s => s.material.dispose()); zones.splice(i, 1); }
  }
}
function landBlob(pos, el) {
  const c = pos.clone().setY(.2);
  if (el === 'tar') {
    sfx('splat'); puff(c, 14, [.12, .06, .16], 5, .7, .7, { up: 3, gr: -10, a: 1 }); burst(add, c, 14, C.tar, 4, .3, .5, { up: 2 });
    const ex = zones.find(z => inZone(z, pos));
    if (ex) { if (ex.type === 'fire') { ex.t = Math.max(ex.t, 4) + 3; ex.r = Math.min(6.5, ex.r + .6); num(c, 'Combustível!', EL.fire.hex, true); burst(add, c, 40, C.fire, 7, .6, .6, { up: 4 }); } else if (ex.type === 'ice') zoneEl(ex, 'tar'); else { ex.t = Math.max(ex.t, 4) + 5; ex.r = Math.min(5.5, ex.r + .5); } if (ex.type !== 'ice') return; }
    makeZone(pos.x, pos.z, 'tar', 3.4 * S.tarSize, 10 * S.tarSize);
    for (const t of tornados) if (!t.el && t.pos.distanceTo(pos) < 4) infuse(t, 'tar');
  } else {
    sfx('ice'); burst(add, c, 30, C.ice, 7, .4, .6, { up: 3, tile: 3, spin: 8 }); shock(c, C.ice, 4, .4, 'ring'); puff(c, 10, [.85, .95, 1], 4, 1.2, 1, { up: 1.5, a: .7 });
    let used = false; for (const z of zones) if (inZone(z, pos) && (z.type === 'tar' || z.type === 'fire')) { zoneEl(z, 'ice'); used = true; }
    for (const t of tornados) if (!t.el && t.pos.distanceTo(pos) < 4) infuse(t, 'ice');
    for (const e of within(pos, 3.6)) applyEl(e, 'ice', 14);
    if (!used) makeZone(pos.x, pos.z, 'ice', 3.6, 7);
  }
}

/* ================= tornado ================= */
const swirlTex = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d'); x.strokeStyle = '#fff'; x.lineCap = 'round'; for (let i = 0; i < 9; i++) { x.globalAlpha = rand(.4, 1); x.lineWidth = rand(4, 10); x.beginPath(); const y = rand(0, 128); x.moveTo(rand(-20, 40), y); x.quadraticCurveTo(64, y - 25, rand(90, 150), y - 40); x.stroke(); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
function makeTornado(p, dir) {
  const g = new THREE.Group(); g.position.copy(p); const layers = [];
  [[.6, 1.6, 2.2, 0], [1.4, 2.6, 2.4, 2], [2.4, 3.4, 2.2, 4.2]].forEach(([r0, r1, h, y]) => {
    const m = new THREE.MeshBasicMaterial({ map: swirlTex.clone(), color: HDR(C.wind[0] * .45, C.wind[1] * .45, C.wind[2] * .45), transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    m.map.needsUpdate = true; m.map.repeat.set(2, 1); const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, h, 20, 1, true), m); mesh.position.y = y + h / 2; mesh.renderOrder = 6; g.add(mesh); layers.push(mesh);
  });
  scene.add(g); const t = { g, layers, size: S.windSize, pos: g.position, dir: dir.clone().setY(0).normalize(), t: 5.5 * S.windSize, el: null, zap: 0, drop: 0, tick: 0 }; tornados.push(t); sfx('wind'); return t;
}
function infuse(t, el) {
  if (t.el) return; t.el = el; const id = { fire: 'tfogo', volt: 'tempestade', ice: 'nevasca', tar: 'redemoinho' }[el]; combo(id);
  const col = el === 'tar' ? [1.2, .3, 2.2] : EL[el].col; t.layers.forEach(l => { l.material.color.setRGB(col[0] * .6, col[1] * .6, col[2] * .6); if (el === 'tar') { l.material.blending = THREE.NormalBlending; l.material.color.set('#3a1450'); l.material.needsUpdate = true; } });
  t.t = Math.max(t.t, 4.5); shock(t.pos.clone().setY(1), col, 4, .4, 'sphere', { a: .6 }); burst(add, t.pos.clone().setY(1.5), 40, col, 8, .5, .6, { up: 3 });
}
function updTornados(dt) {
  for (let i = tornados.length - 1; i >= 0; i--) {
    const t = tornados[i]; t.t -= dt; const tgt = nearest(t.pos, 9);
    if (tgt) { const d = new V3(tgt.root.position.x - t.pos.x, 0, tgt.root.position.z - t.pos.z).normalize(); t.dir.lerp(d, Math.min(1, dt * 1.2)).normalize(); }
    t.pos.addScaledVector(t.dir, 6.5 * dt); const dc = Math.hypot(t.pos.x, t.pos.z); if (dc > ARENA - 2) { t.dir.set(-t.pos.x, 0, -t.pos.z).normalize(); }
    const sc = t.t < .5 ? Math.max(.01, t.t / .5) : Math.min(1, (5.5 * t.size - t.t) * 4 + .2); t.g.scale.setScalar(sc * t.size);
    t.layers.forEach((l, k) => { l.rotation.y += dt * (6 + k * 2); l.material.map.offset.x += dt * (.8 + k * .3); });
    const col = t.el ? (t.el === 'tar' ? [1.2, .3, 2.2] : EL[t.el].col) : C.wind;
    for (let k = 0; k < 3; k++) { const a = Math.random() * 6.283, r = rand(.5, 2.6), y = rand(0, 6); add.emit(t.pos.x + Math.cos(a) * r, y, t.pos.z + Math.sin(a) * r, -Math.sin(a) * 6, rand(1, 3), Math.cos(a) * 6, col, rand(.2, .45), .5, { dr: 2, tile: t.el === 'fire' ? 0 : 1 }); }
    if (Math.random() < dt * 10) puff(t.pos.clone().setY(.2), 1, [.9, .7, .55], 3, 1, .8, { a: .5 });
    if (!t.el) { for (const z of zones) if (inZone(z, t.pos)) { infuse(t, z.type === 'gum' ? 'ice' : z.type); break; } }
    for (const pr of props) if (!pr.dead && Math.hypot(pr.x - t.pos.x, pr.z - t.pos.z) < 2.6 * t.size) { if (!t.el) infuse(t, PROPDEF[pr.type].el); triggerProp(pr); }
    t.tick -= dt; const tick = t.tick <= 0; if (tick) t.tick = .5;
    for (const e of enemies) {
      if (!alive(e)) continue; const dx = t.pos.x - e.root.position.x, dz = t.pos.z - e.root.position.z, d = Math.hypot(dx, dz);
      if (d < 5 * t.size) {
        if (!e.T.boss) { e.kv.x += dx / (d || 1) * 18 * dt; e.kv.z += dz / (d || 1) * 18 * dt; }
        if (d < 3 * t.size) {
          dot(e, 9 * dt * t.size, EL.wind.hex);
          if (!t.el) { if (e.burn > 0) infuse(t, 'fire'); else if (e.charged > 0) infuse(t, 'volt'); else if (e.frozen > 0 || e.chill > .8) infuse(t, 'ice'); }
          if (tick && t.el === 'fire') applyEl(e, 'fire', 8); if (t.el === 'ice') chill(e, 1.3 * dt); if (t.el === 'tar') e.oil = 3;
        }
      }
    }
    for (const p of projs) if (!t.el && p.type === 'fire' && p.pos.distanceTo(t.pos.clone().setY(p.pos.y)) < 2.5) infuse(t, 'fire');
    if (t.el === 'volt') { t.zap -= dt; if (t.zap <= 0) { t.zap = .3; const e = nearest(t.pos, 7); if (e) { bolt(t.pos.clone().setY(rand(2, 5)), chest(e), .14, C.volt, 3.5); applyEl(e, 'volt', 10); sfx('zap'); } } }
    if (t.el === 'tar') { t.drop -= dt; if (t.drop <= 0) { t.drop = .9; if (!zones.some(z => inZone(z, t.pos))) makeZone(t.pos.x, t.pos.z, 'tar', 2.4, 7); } }
    if (t.t <= 0) { scene.remove(t.g); t.layers.forEach(l => { l.material.map.dispose(); l.material.dispose(); l.geometry.dispose(); }); tornados.splice(i, 1); }
  }
}

/* ================= projectiles ================= */
const sph = new THREE.IcosahedronGeometry(1, 1);
function spawnProj(type, pos, vel, o = {}) {
  const P = { knife: [[2.2, 2.4, 2.6], .12, .45], meteor: [C.gold, .5, 2.6], arcane: [C.arcane, .14, .9], fire: [C.fire, .3, 2.4], tar: [C.tar, .32, 1.6], ice: [C.ice, .28, 1.8], shard: [C.ice, .12, .7] }[type];
  const col = o.el ? EL[o.el].col : P[0], sz = o.small ? P[1] * .6 : P[1];
  const m = new THREE.Mesh(sph, new THREE.MeshBasicMaterial({ color: type === 'tar' ? HDR(.4, .08, .6) : HDR(...col) })); m.scale.setScalar(sz); m.position.copy(pos);
  const gl = glowSprite(col, P[2]); m.add(gl); gl.scale.setScalar(P[2] / P[1]); scene.add(m);
  projs.push({ type, m, pos: pos.clone(), prev: pos.clone(), vel, life: o.life || 2, grav: o.grav || 0, col, src: o.src, el: o.el, small: o.small, pierce: o.pierce || 0, hitSet: [], dmg: o.dmg });
  if (type === 'knife') m.scale.set(.05, .05, .42);
}
function segHit(a, b, c, r) { const ab = b.clone().sub(a), t = clamp(c.clone().sub(a).dot(ab) / (ab.lengthSq() || 1), 0, 1); return a.clone().addScaledVector(ab, t).distanceTo(c) < r; }
function updProjs(dt) {
  for (let i = projs.length - 1; i >= 0; i--) {
    const p = projs[i]; p.life -= dt; p.prev.copy(p.pos); if (p.grav) p.vel.y += p.grav * dt; p.pos.addScaledVector(p.vel, dt); p.m.position.copy(p.pos); if (p.type === 'knife') p.m.lookAt(p.pos.clone().add(p.vel)); let done = false;
    const trail = p.type === 'fire' ? 3 : p.type === 'meteor' ? 6 : 1; for (let k = 0; k < trail; k++) add.emit(p.pos.x + rand(-.1, .1), p.pos.y + rand(-.1, .1), p.pos.z + rand(-.1, .1), rand(-.4, .4), rand(-.2, .8), rand(-.4, .4), p.type === 'fire' && Math.random() < .5 ? C.ember : p.col, p.type === 'arcane' || p.type === 'shard' || p.type === 'knife' ? .25 : rand(.35, .6), p.type === 'arcane' || p.type === 'knife' ? .18 : .4, { gr: p.type === 'fire' ? 2 : 0, a: .9 });
    if (p.type === 'tar' || p.type === 'ice') { if (p.pos.y <= .05 || p.life <= 0) { landBlob(p.pos, p.type); done = true; } }
    else {
      const hpr = p.type === 'shard' ? null : props.find(pr => !pr.dead && segHit(p.prev, p.pos, new V3(pr.x, .6, pr.z), .85));
      if (hpr && p.type !== 'fire' && p.type !== 'meteor') { triggerProp(hpr); p.life = 0; }
      let he = null; for (const e of enemies) { if (!alive(e) || e === p.src || p.hitSet.includes(e)) continue; if (segHit(p.prev, p.pos, chest(e), e.T.rad + (p.type === 'fire' ? .3 : .1))) { he = e; break; } }
      const out = p.pos.y <= .1 || p.life <= 0 || Math.hypot(p.pos.x, p.pos.z) > ARENA + 8 || !!hpr;
      if (he || out) {
        done = true;
        if (p.type === 'meteor') meteorExplode(p.pos.clone().setY(Math.max(.3, p.pos.y)), p.el);
        else if (p.type === 'fire') fireExplode(he ? chest(he) : p.pos.clone().setY(Math.max(.3, p.pos.y)), p.small);
        else if (p.type === 'shard') { if (he) { hit(he, 16, EL.ice.hex); chill(he, .7); } burst(add, p.pos, 6, C.ice, 3, .2, .25, { tile: 3 }); }
        else {
          burst(add, p.pos, 8, C.arcane, 4, .25, .25, { tile: 1 });
          if (he) {
            let dmg = p.dmg || (p.type === 'knife' ? 8 : 11); const crit = p.type === 'knife' && Math.random() < .25; if (crit) { dmg *= 2.3; num(chest(he).setY(he.T.chest + 1.3), 'Crítico!', '#ffe08a', true); } const dir = p.vel.clone().setY(0).normalize();
            if (he.T.shield && he.frozen <= 0) { const f = new V3(Math.sin(he.root.rotation.y), 0, Math.cos(he.root.rotation.y)); if (f.dot(dir) < -.4) { dmg = 3; num(chest(he).setY(he.T.chest + .9), 'Bloqueio', '#c9c2d6'); burst(add, p.pos, 8, C.gold, 4, .2, .2, { tile: 1 }); } }
            if (he.frozen > 0) dmg *= 2;
            if (dmg > 3) hit(he, dmg, '#e0c8ff'); else hit(he, dmg, '#9a92a8');
            if (!he.T.boss) he.kv.addScaledVector(dir, 1.2);
            if (p.el && !he.dead) applyEl(he, p.el, 8);
            if (p.pierce > 0 && !out) { p.pierce--; p.hitSet.push(he); done = false; }
            if (he.charged > 0 && !he.dead) { const n = nearest(he.root.position, 8, [he]); if (n) { bolt(chest(he), chest(n), .14, C.volt, 3); hit(n, 9, EL.volt.hex); n.charged = Math.max(n.charged, 1.5); sfx('zap'); } }
          } else puff(p.pos.clone().setY(.15), 3, [.9, .7, .55], 1.5, .5, .5, { up: 1 });
        }
      }
    }
    if (done) { scene.remove(p.m); p.m.material.dispose(); p.m.children[0].material.dispose(); projs.splice(i, 1); }
  }
  for (let i = eprojs.length - 1; i >= 0; i--) {
    const p = eprojs[i]; p.life -= dt; p.prev.copy(p.pos);
    if (p.homing) { const to = player.pos.clone().setY(1.2).sub(p.pos).normalize().multiplyScalar(p.vel.length()); p.vel.lerp(to, Math.min(1, dt * p.homing)); }
    p.pos.addScaledVector(p.vel, dt); p.m.position.copy(p.pos); if (p.type === 'bolt') p.m.lookAt(p.pos.clone().add(p.vel));
    add.emit(p.pos.x, p.pos.y, p.pos.z, 0, 0, 0, p.col, p.type === 'orb' ? .6 : .3, .25, { a: .8 });
    let done = p.life <= 0 || p.pos.y < .1;
    if (!done && segHit(p.prev, p.pos, player.pos.clone().setY(1.1), blocking ? 1.2 : .75)) { if (blocking && heroKey === 'knight') { done = true; const dir = aim.point.clone().sub(p.pos).normalize(); spawnProj('arcane', p.pos.clone(), dir.multiplyScalar(55), { life: 1.4, dmg: 22 }); num(player.pos.clone().setY(2.6), 'Refletido!', '#6fe3ff'); burst(add, p.pos, 14, C.gold, 5, .3, .3, { tile: 1 }); sfx('zap'); } else if (player.inv <= 0) { hurtPlayer(p.dmg, p.pos); done = true; } }
    if (done) { burst(add, p.pos, 10, p.col, 4, .3, .3, { tile: 1 }); scene.remove(p.m); p.m.traverse(o => o.material && o.material.dispose()); eprojs.splice(i, 1); }
  }
}
function enemyShoot(e) {
  const from = chest(e).add(new V3(Math.sin(e.root.rotation.y) * .8, .2, Math.cos(e.root.rotation.y) * .8)), to = player.pos.clone().setY(1.1), dir = to.sub(from).normalize();
  let m; if (e.T.ranged === 'bolt') { m = new THREE.Mesh(new THREE.BoxGeometry(.08, .08, .9), new THREE.MeshBasicMaterial({ color: HDR(3, 1.4, .5) })); m.add(glowSprite([2, .8, .3], 1.2)); }
  else { m = new THREE.Mesh(sph, new THREE.MeshBasicMaterial({ color: HDR(2.4, .5, 2.8) })); m.scale.setScalar(.3); const gs = glowSprite([2, .4, 2.4], 2); gs.scale.setScalar(2 / .3); m.add(gs); }
  m.position.copy(from); scene.add(m); sfx('eshot');
  eprojs.push({ m, type: e.T.ranged, pos: from.clone(), prev: from.clone(), vel: dir.multiplyScalar(e.T.ranged === 'bolt' ? 28 : 13), dmg: e.T.dmg, life: 3.5, col: e.T.ranged === 'bolt' ? [3, 1.4, .5] : [2.4, .5, 2.8], homing: e.T.ranged === 'orb' ? 1.4 : 0 });
}

/* ================= telegraphs (boss) ================= */
function tele(p, r, dur, fn) {
  const g = new THREE.Group(); g.position.set(p.x, .09, p.z);
  const ring = new THREE.Mesh(new THREE.RingGeometry(.94, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: HDR(3, .4, .3), transparent: true, depthWrite: false }));
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: HDR(1.6, .15, .1), transparent: true, opacity: .45, depthWrite: false }));
  ring.scale.setScalar(r); g.add(ring, disc); ring.renderOrder = disc.renderOrder = 3; scene.add(g); teles.push({ g, ring, disc, r, t: 0, dur, fn });
}
function updTeles(dt) { for (let i = teles.length - 1; i >= 0; i--) { const o = teles[i]; o.t += dt; const k = Math.min(1, o.t / o.dur); o.disc.scale.setScalar(o.r * k); o.ring.material.opacity = .6 + Math.sin(time * 30) * .3; if (k >= 1) { scene.remove(o.g); o.g.traverse(m => m.material && m.material.dispose()); teles.splice(i, 1); o.fn(); } } }

/* ================= actions ================= */
function attack() { if (heroKey === 'mage') shoot(); else if (heroKey === 'rogue') throwKnife(); else swing(heroKey === 'barbarian'); }
function throwKnife() {
  cd.gun = .13 * S.gunRate; player.fireT = .9; player.shots++; const pel = S.elemShot && H.lastEl && player.shots % 4 === 0 ? H.lastEl : null;
  const o = handPos().addScaledVector(camDir, .3), dir = aim.point.clone().sub(o).normalize();
  spawnProj('knife', o, dir.multiplyScalar(76), { life: 1.1, pierce: 1 + S.pierce, el: pel }); sfx('knife'); hshot('Throw', .2, 3.4);
}
function swing(B) {
  cd.gun = (B ? .62 : .44) * S.gunRate; player.fireT = .9; player.shots++; const pel = S.elemShot && H.lastEl && player.shots % 4 === 0 ? H.lastEl : null;
  player.swingN = (player.swingN || 0) + 1; const a = B ? (player.swingN % 2 ? '2H_Melee_Attack_Chop' : '2H_Melee_Attack_Slice') : (player.swingN % 2 ? '1H_Melee_Attack_Slice_Diagonal' : '1H_Melee_Attack_Slice_Horizontal');
  hshot(a, B ? .5 : .36, B ? 1.7 : 2); sfx('swish');
  player.pendingHit = { t: B ? .17 : .11, range: (B ? 3.6 : 3.1) + S.pierce * .6, cos: B ? .1 : .3, dmg: B ? 28 : 20, kb: B ? 10 : 6, col: HEROES[heroKey].col, el: pel };
}
const slashes = [];
function slashFx(r, hex, full = false) {
  const c = new THREE.Color(hex), g = new THREE.RingGeometry(.55, 1, 32, 1, full ? 0 : -Math.PI * .42, full ? Math.PI * 2 : Math.PI * .84).rotateX(-Math.PI / 2);
  const m = new THREE.MeshBasicMaterial({ color: HDR(c.r * 2.4, c.g * 2.4, c.b * 2.4), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(g, m); mesh.position.copy(player.pos).setY(1.1); mesh.rotation.y = yaw - Math.PI / 2; mesh.scale.setScalar(r * .8); mesh.renderOrder = 7; scene.add(mesh); slashes.push({ mesh, t: .2, r });
}
function updSlashes(dt) { for (let i = slashes.length - 1; i >= 0; i--) { const o = slashes[i]; o.t -= dt; o.mesh.material.opacity = Math.max(0, o.t / .2); o.mesh.scale.setScalar(o.r * (1 - o.t * 1.2 + .24)); if (o.t <= 0) { scene.remove(o.mesh); o.mesh.geometry.dispose(); o.mesh.material.dispose(); slashes.splice(i, 1); } } }
function meleeHit(h, around = false) {
  const f = new V3(Math.sin(yaw), 0, Math.cos(yaw)); let n = 0; slashFx(h.range, h.col, around);
  for (const e of enemies) {
    if (!alive(e)) continue; const dx = e.root.position.x - player.pos.x, dz = e.root.position.z - player.pos.z, d = Math.hypot(dx, dz) || .01;
    if (d > h.range + e.T.rad * .6) continue; if (!around && d > 1.3 && (dx * f.x + dz * f.z) / d < h.cos) continue; n++;
    let dmg = h.dmg; if (e.frozen > 0) dmg *= 2; const ch = e.charged > 0; hit(e, dmg, h.col); if (!e.dead && h.el) applyEl(e, h.el, 8);
    if (!e.T.boss && e.elite !== 'blind') e.kv.set(dx / d * h.kb, 0, dz / d * h.kb); burst(add, chest(e), 8, C.gold, 5, .3, .25, { tile: 1 });
    if (ch && !e.dead) { const o = nearest(e.root.position, 8, [e]); if (o) { bolt(chest(e), chest(o), .14, C.volt, 3); hit(o, 9, EL.volt.hex); o.charged = Math.max(o.charged, 1.5); } }
  }
  for (const pr of props) if (!pr.dead && Math.hypot(pr.x - player.pos.x, pr.z - player.pos.z) < h.range + .5) triggerProp(pr);
  if (n) { shake += .16; freeze = Math.max(freeze, .045); sfx('thud'); }
}
function altAction() {
  if (heroKey === 'barbarian') { if (cd.alt > 0 || player.dead) return; cd.alt = CD.alt * S.cdMul; player.spinT = 1.3; player.spinTick = 0; hplay('U', '2H_Melee_Attack_Spinning', { force: true, speed: 1.5 }); hplay('L', '2H_Melee_Attack_Spinning', { force: true, speed: 1.5 }); H.full = 1.3; sfx('wind'); }
  else if (heroKey === 'knight') blocking = true; else aiming = true;
}
function shoot() {
  cd.gun = CD.gun * S.gunRate; player.fireT = .9; player.shots++; const pel = S.elemShot && H.lastEl && player.shots % 4 === 0 ? H.lastEl : null; const o = handPos().addScaledVector(camDir, .3), dir = aim.point.clone().sub(o).normalize();
  spawnProj('arcane', o, dir.multiplyScalar(62), { life: 1.4, pierce: S.pierce, el: pel }); burst(add, o, 5, C.arcane, 3, .3, .12, { tile: 1 }); flashL(o, C.arcane, 6, 6); sfx('gun'); hshot('1H_Ranged_Shoot', .25, 2.2);
}
function cast(el) {
  if (cd[el] > 0 || player.dead) return; cd[el] = CD[el] * S.cdMul; if (el !== 'wind') H.lastEl = el; player.fireT = 1.2; H.orbCol = EL[el].col; H.orb.material.color.setRGB(...EL[el].col);
  const o = handLPos(); burst(add, o, 14, EL[el].col, 4, .3, .3, { tile: 1 }); shock(o, EL[el].col, 1, .2, 'sphere', { a: .6 });
  if (el === 'fire') { const dir = aim.point.clone().sub(o).normalize(); spawnProj('fire', o, dir.multiplyScalar(34), { life: 2 }); sfx('fire'); hshot('Spellcast_Shoot', .5, 1.8); }
  else if (el === 'tar' || el === 'ice') {
    const T = aim.point.clone().setY(0), off = T.clone().sub(player.pos).setY(0); if (off.length() > 24) off.setLength(24); T.copy(player.pos).add(off).setY(0);
    const tf = .45 + off.length() * .02, G = -24; const thr = Tg => spawnProj(el, o, new V3((Tg.x - o.x) / tf, (-o.y) / tf - .5 * G * tf, (Tg.z - o.z) / tf), { grav: G, life: 4 }); thr(T);
    if (el === 'tar' && S.tarMulti) { const sd = new V3(-off.z, 0, off.x).normalize().multiplyScalar(4.5 * S.tarSize); thr(T.clone().add(sd)); thr(T.clone().sub(sd)); } sfx('dodge'); hshot('Throw', .55, 1.9);
  } else if (el === 'volt') { lightning(); hshot('Spellcast_Raise', .55, 1.9); }
  else if (el === 'wind') { const d = new V3(Math.sin(yaw), 0, Math.cos(yaw)); if (S.windTwin) [-.45, .45].forEach(a => { const d2 = d.clone().applyAxisAngle(new V3(0, 1, 0), a); makeTornado(player.pos.clone().addScaledVector(d2, 2.5).setY(0), d2); }); else makeTornado(player.pos.clone().addScaledVector(d, 2.5).setY(0), d); hshot('Spellcast_Shoot', .5, 1.6); }
}
function lightning(second = false) {
  if (S.voltDouble && !second) setTimeout(() => { if (state === 'play') lightning(true); }, 300);
  let P0 = aim.point.clone(); const off = P0.clone().sub(player.pos); if (off.length() > 42) P0.copy(player.pos).add(off.setLength(42));
  const first = (aim.enemy && alive(aim.enemy)) ? aim.enemy : nearest(P0, 3.2), targets = [];
  if (first) { targets.push(first); let cur = first; for (let i = 0; i < 4 + S.chain; i++) { const n = nearest(cur.root.position, 8, targets); if (!n) break; targets.push(n); cur = n; } }
  const gp = first ? chest(first) : new V3(P0.x, 0, P0.z);
  bolt(gp.clone().add(new V3(rand(-3, 3), 30, rand(-3, 3))), gp, .25, C.volt, 7, 16); for (let i = 1; i < targets.length; i++) bolt(chest(targets[i - 1]), chest(targets[i]), .22, C.volt, 4.5);
  flashL(gp, C.volt, 90, 24); shake += .35; wflash = Math.max(wflash, .12); sfx('volt'); burst(add, new V3(gp.x, .3, gp.z), 30, C.volt, 9, .35, .35, { up: 2, flat: .5, tile: 1 }); shock(new V3(gp.x, 0, gp.z), C.volt, 3, .3, 'ring'); decal(gp, 1.2);
  for (const pr of props) if (!pr.dead && Math.hypot(pr.x - gp.x, pr.z - gp.z) < 2.6) triggerProp(pr);
  const pts = [gp, ...targets.map(e => e.root.position)]; for (const z of zones) if (pts.some(q => inZone(z, q))) zoneEl(z, 'volt');
  for (const t of tornados) if (!t.el && pts.some(q => t.pos.distanceTo(new V3(q.x, 0, q.z)) < 3.5)) infuse(t, 'volt');
  if (!first) for (const e of within(gp, 2)) applyEl(e, 'volt', 20);
  targets.forEach((e, i) => applyEl(e, 'volt', i ? 22 : 32));
}
function dodge() {
  if (cd.dodge > 0 || player.dead || player.dodgeT > 0 || player.spinT > 0) return; cd.dodge = CD.dodge;
  const mv = moveVec(); player.dodgeDir.copy(mv.lengthSq() > 0 ? mv : new V3(Math.sin(yaw), 0, Math.cos(yaw))); player.dodgeT = .42; player.inv = .4; fovK = 7;
  hfull('Dodge_Forward', .42, { speed: 1.55, fade: .06 }); sfx('dodge');
  if (S.dodgeBlast) { const c = player.pos.clone().setY(1); propsIn(c, 3.4); shock(c, C.arcane, 3.4, .35, 'sphere', { a: .7 }); shock(c, C.arcane, 4.4, .4, 'ring'); burst(add, c, 30, C.arcane, 8, .4, .4, { tile: 1 }); flashL(c, C.arcane, 40, 12); for (const e of within(c, 3.4)) { hit(e, 18, UCOL.arc); if (!e.T.boss) { const dx = e.root.position.x - c.x, dz = e.root.position.z - c.z, d = Math.hypot(dx, dz) || 1; e.kv.set(dx / d * 14, 0, dz / d * 14); } } } puff(player.pos.clone().setY(.2), 10, [.95, .75, .55], 4, .9, .6, { up: 1 });
}
function jump() { if (!player.ground || player.dead || player.dodgeT > 0) return; player.vy = 10.5; player.ground = false; sfx('jump'); hfull('Jump_Start', .2, { speed: 1.8, fade: .06 }); puff(player.pos.clone().setY(.15), 8, [.95, .75, .55], 3, .7, .5); }

/* ================= player update ================= */
const keys = new Set(); const K = k => keys.has(k);
function moveInput() { return [(K('d') || K('arrowright') ? 1 : 0) - (K('a') || K('arrowleft') ? 1 : 0), (K('w') || K('arrowup') ? 1 : 0) - (K('s') || K('arrowdown') ? 1 : 0)]; }
function moveVec() { const [mx, mz] = moveInput(), f = new V3(Math.sin(yaw), 0, Math.cos(yaw)), r = new V3(-Math.cos(yaw), 0, Math.sin(yaw)); const v = f.multiplyScalar(mz).addScaledVector(r, mx); return v.lengthSq() > 0 ? v.normalize() : v; }
function collide(p, rad) { for (const c of colliders) { const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = c.r + rad; if (d < m && d > 1e-4) { p.x = c.x + dx / d * m; p.z = c.z + dz / d * m; } } const d = Math.hypot(p.x, p.z); if (d > ARENA - 1) { p.x *= (ARENA - 1) / d; p.z *= (ARENA - 1) / d; } }
function updPlayer(dt) {
  for (const k in cd) cd[k] = Math.max(0, cd[k] - dt); player.inv -= dt; player.fireT -= dt; H.shot -= dt; H.full -= dt;
  const [mx, mz] = moveInput(), mv = moveVec(); let moving = false;
  if (player.dead) { } else if (player.dodgeT > 0) {
    player.dodgeT -= dt; const sp = 8 + 16 * (player.dodgeT / .42); player.pos.addScaledVector(player.dodgeDir, sp * dt);
    if (Math.random() < .6) add.emit(player.pos.x + rand(-.3, .3), rand(.5, 2), player.pos.z + rand(-.3, .3), 0, .2, 0, C.arcane, .5, .35, { a: .5 });
  } else if (mv.lengthSq() > 0) { const sp = (mz < -.1 ? 5.4 : 7.6) * (aiming ? .62 : 1) * (blocking ? .5 : 1) * (player.spinT > 0 ? .8 : 1) * (player.ground ? 1 : .9); player.pos.addScaledVector(mv, sp * dt); moving = true; }
  player.vy -= 30 * dt; player.pos.y += player.vy * dt;
  if (player.pos.y <= 0) { player.pos.y = 0; if (!player.ground) { player.ground = true; player.landT = .2; sfx('land'); if (!player.dead) hfull('Jump_Land', .22, { speed: 2, fade: .05 }); puff(player.pos.clone().setY(.15), 8, [.95, .75, .55], 3, .7, .5); } player.vy = 0; }
  collide(player.pos, .55);
  if (moving && player.ground) { player.step -= dt; if (player.step <= 0) { player.step = .3; sfx('step'); puff(player.pos.clone().setY(.12), 2, [.95, .75, .55], 1, .5, .5, { up: .6, a: .5 }); } }
  if (player.pendingHit) { player.pendingHit.t -= dt; if (player.pendingHit.t <= 0) { meleeHit(player.pendingHit); player.pendingHit = null; } }
  if (player.spinT > 0) { player.spinT -= dt; player.spinTick -= dt; if (player.spinTick <= 0) { player.spinTick = .22; meleeHit({ range: 3.3, dmg: 13, kb: 7, col: HEROES.barbarian.col }, true); } if (Math.random() < .7) puff(player.pos.clone().setY(.3), 1, [.95, .75, .55], 5, 1, .5, { a: .6 }); }
  // facing
  const faceYaw = player.dodgeT > 0 ? Math.atan2(player.dodgeDir.x, player.dodgeDir.z) : yaw;
  if (player.spinT > 0) H.root.rotation.y += dt * 15; else { let dy = faceYaw - H.root.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); H.root.rotation.y += dy * (1 - Math.exp(-dt * (player.dodgeT > 0 ? 30 : 20))); }
  H.root.position.copy(player.pos);
  // animation layers
  if (!player.dead && H.full <= 0) {
    let L; if (!player.ground) L = 'Jump_Idle'; else if (!moving) L = 'Idle'; else if (mz > .3) L = 'Running_A'; else if (mz < -.3) L = 'Walking_Backwards'; else L = mx > 0 ? 'Running_Strafe_Right' : 'Running_Strafe_Left';
    hplay('L', L, { speed: L === 'Walking_Backwards' ? 1.5 : 1 });
    if (H.shot <= 0) hplay('U', blocking ? 'Blocking' : (H.D.zoom && (player.fireT > 0 || aiming)) ? '1H_Ranged_Aiming' : L, { fade: .2, speed: L === 'Walking_Backwards' ? 1.5 : 1 });
  }
  if (H.spineBase) H.spine.quaternion.copy(H.spineBase);
  H.mixer.update(dt);
  if (H.spine) { H.spineBase = H.spine.quaternion.clone(); if (!player.dead) H.spine.rotateX(-pitch * .5); }
  const hp = handLPos(); H.orb.position.copy(hp); H.orb.scale.setScalar(.6 + Math.sin(time * 8) * .1);
  if (Math.random() < .4) add.emit(hp.x, hp.y, hp.z, rand(-.2, .2), rand(.2, .6), rand(-.2, .2), H.orbCol, .18, .4, { a: .7, tile: 1 });
  H.root.visible = !(player.inv > 0 && player.dodgeT <= 0 && Math.floor(time * 30) % 2 === 0);
}
function die() { player.dead = true; blocking = false; hfull('Death_A', 99, { speed: 1, fade: .1 }); state = 'over'; firing = false; setTimeout(() => { try { document.exitPointerLock(); } catch (e) { } showResults(); renderMeta(); show('overov'); }, 1600); }

/* ================= enemy update ================= */
function updEnemies(dt) {
  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i], r = e.root;
    if (e.dead) { e.dying -= dt; e.mixer.update(dt); if (e.dying < .8) r.position.y -= dt * 1.2; if (e.dying <= 0) { scene.remove(r); e.mats.forEach(m => m.dispose()); enemies.splice(i, 1); if (e === boss) boss = null; } continue; }
    e.hitT -= dt;
    if (e.st === 'spawn') { e.stT -= dt; e.mixer.update(dt); if (Math.random() < .3) puff(r.position.clone().setY(.2), 1, [.9, .7, .55], 2, .7 * e.s, .6, { up: 1 }); if (e.stT <= 0) { e.st = 'chase'; } continue; }
    const c = chest(e);
    if (e.burn > 0) { e.burn -= dt; if (e.ward !== 'fire') dot(e, (e.oil > 0 ? 11 : 6) * dt, EL.fire.hex); if (Math.random() < dt * 30) add.emit(r.position.x + rand(-.4, .4) * e.s, rand(.3, e.T.chest * 1.4), r.position.z + rand(-.4, .4) * e.s, 0, rand(1, 2.5), 0, Math.random() < .5 ? C.fire : C.ember, rand(.3, .55), .45, { gr: 1, tile: Math.random() < .3 ? 3 : 0 }); if (e.dead) continue; }
    if (e.charged > 0) { e.charged -= dt; if (Math.random() < dt * 12) add.emit(r.position.x + rand(-.5, .5) * e.s, rand(.3, e.T.chest * 1.5), r.position.z + rand(-.5, .5) * e.s, rand(-2, 2), rand(-1, 2), rand(-2, 2), C.volt, .25, .15, { dr: 3, tile: 1 }); }
    if (e.oil > 0) { e.oil -= dt; if (Math.random() < dt * 5) smoke.emit(r.position.x + rand(-.3, .3), rand(.3, e.T.chest), r.position.z + rand(-.3, .3), 0, 0, 0, [.12, .05, .15], .25, .6, { gr: -8, dr: 0, tile: 2, grow: 1 }); }
    if (e.chill > 0 && e.frozen <= 0) { e.chill = Math.max(0, e.chill - dt * .4); if (Math.random() < dt * e.chill * 6) add.emit(c.x + rand(-.4, .4), c.y + rand(-.6, .6), c.z + rand(-.4, .4), 0, -.3, 0, C.ice, .2, .5, { tile: 1 }); }
    if (e.frozen > 0) { e.frozen -= dt; if (e.frozen <= 0) { unfreeze(e); burst(add, c, 14, C.ice, 4, .3, .4, { tile: 3 }); } }
    r.position.x += e.kv.x * dt; r.position.z += e.kv.z * dt; e.kv.multiplyScalar(Math.exp(-dt * 6));
    const dx = player.pos.x - r.position.x, dz = player.pos.z - r.position.z, dist = Math.hypot(dx, dz) || 1;
    e.atk -= dt; e.shootT -= dt; e.root2 -= dt;
    const slow = (e.chill > 0 ? 1 - Math.min(.5, e.chill * .25) : 1) * (zones.some(z => z.type === 'tar' && inZone(z, r.position)) ? .4 : 1);
    if (e.frozen > 0) { }
    else if (e.stun > 0) { e.stun -= dt; e.mixer.timeScale = .15; r.rotation.z = Math.sin(time * 45) * .05; }
    else {
      e.mixer.timeScale = slow; r.rotation.z = 0;
      const face = () => { let a = Math.atan2(dx, dz) - r.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); r.rotation.y += a * Math.min(1, dt * 8); };
      if (e.st === 'hit') { e.stT -= dt; if (e.stT <= 0) e.st = 'chase'; }
      else if (e.st === 'attack') {
        face(); e.stT -= dt;
        if (!e.didHit && e.stT < e.hitAt) { e.didHit = true; const reach = e.T.range + .6; if (dist < reach && Math.abs(player.pos.y) < 1.5) { const had = player.inv <= 0; hurtPlayer(e.T.dmg, r.position); if (had && e.elite === 'vamp') { e.hp = Math.min(e.maxHp, e.hp + e.maxHp * .15); num(chest(e).setY(e.T.chest * 1.25 + .8), '+vida', ELITE.vamp.hex); burst(add, player.pos.clone().setY(1.3), 14, ELITE.vamp.col, 5, .3, .5, { tile: 1 }); } } if (e.T.boss) { shock(r.position.clone().add(new V3(Math.sin(r.rotation.y) * 2.5, 0, Math.cos(r.rotation.y) * 2.5)), [3, .8, .4], 4, .35, 'ring'); shake += .5; sfx('slam'); } }
        if (e.stT <= 0) { e.st = 'chase'; e.atk = e.T.boss ? 1.4 : rand(.9, 1.3); }
      } else if (e.st === 'shoot') {
        face(); e.stT -= dt; if (e.T.ranged === 'bolt' && Math.random() < .5) beam(chest(e), player.pos.clone().setY(1.1), [1.6, .2, .1], 1.2, .03);
        if (!e.didHit && e.stT < .25) { e.didHit = true; enemyShoot(e); }
        if (e.stT <= 0) { e.st = 'chase'; e.shootT = rand(2.2, 3.4); }
      } else if (e.T.boss) (e.type === 'witch' ? witchAI : bossAI)(e, dt, dist, dx, dz, face, slow);
      else {
        const stuck = e.root2 > 0, sp = e.T.speed * (e.spMul || 1) * slow * (e.burn > 0 ? 1.12 : 1) * (stuck ? 0 : 1); let moving = false;
        if (e.T.ranged) {
          face(); let mvx = 0, mvz = 0;
          if (dist > e.T.keep + 2) { mvx = dx / dist; mvz = dz / dist; } else if (dist < e.T.keep - 3) { mvx = -dx / dist; mvz = -dz / dist; } else { mvx = -dz / dist * e.strafe * .6; mvz = dx / dist * e.strafe * .6; if (Math.random() < dt * .3) e.strafe *= -1; }
          if (mvx || mvz) { r.position.x += mvx * sp * dt; r.position.z += mvz * sp * dt; moving = true; }
          if (e.shootT <= 0 && dist < 30 && state === 'play') { e.st = 'shoot'; e.didHit = false; e.stT = e.T.ranged === 'bolt' ? .85 : 1; eplay(e, e.T.ranged === 'bolt' ? '1H_Ranged_Shoot' : 'Spellcast_Shoot', { once: true, force: true, speed: e.T.ranged === 'bolt' ? 1.1 : 1.3 }); }
        } else {
          face(); if (dist > e.T.range * .85 && state === 'play') { r.position.x += dx / dist * sp * dt; r.position.z += dz / dist * sp * dt; moving = true; }
          if (dist < e.T.range + .3 && e.atk <= 0 && state === 'play') { e.st = 'attack'; e.didHit = false; e.stT = .75; e.hitAt = .38; eplay(e, '1H_Melee_Attack_Chop', { once: true, force: true, speed: 1.5, fade: .08 }); }
        }
        if (e.st === 'chase') eplay(e, moving ? e.T.run : 'Idle_Combat', { speed: moving ? (e.T.run === 'Walking_D_Skeletons' ? 1.4 : 1.1) : 1 });
      }
    }
    for (const o of enemies) { if (o === e || o.dead) continue; const sx = r.position.x - o.root.position.x, sz = r.position.z - o.root.position.z, d2 = sx * sx + sz * sz, m = (e.T.rad + o.T.rad) * .75; if (d2 < m * m && d2 > 1e-5) { const d = Math.sqrt(d2), pu = (m - d) * .5 * (o.T.boss ? 1.6 : 1) * (e.T.boss ? .2 : 1); r.position.x += sx / d * pu; r.position.z += sz / d * pu; } }
    collide(r.position, e.T.rad * .6);
    if (e.frozen <= 0) e.mixer.update(dt);
    if (e.ice) e.ice.position.set(r.position.x, e.T.chest * .75, r.position.z);
    const f = e.flash > 0 ? .9 : 0; e.flash -= dt; let gr = [0, 0, 0];
    if (e.frozen > 0) gr = [.25, .5, .8]; else if (e.burn > 0) gr = [.6, .18, 0]; else if (e.charged > 0) gr = [0, .25 + .15 * Math.sin(time * 20), .45]; else if (e.chill > 0) gr = [.1 * e.chill, .2 * e.chill, .35 * e.chill];
    for (const m of e.mats) m.emissive.setRGB(f + gr[0], f + gr[1], f + gr[2]);
    if (e.wardRing) e.wardRing.rotation.y += dt * 2;
    if (e.elite) {
      const E = ELITE[e.elite]; e.eRing.rotation.y -= dt * 2.5; e.eRing.material.opacity = .6 + Math.sin(time * 6) * .25;
      if (Math.random() < dt * 14) add.emit(r.position.x + rand(-.6, .6) * e.s, rand(.2, e.T.chest * 1.6), r.position.z + rand(-.6, .6) * e.s, 0, rand(.8, 2), 0, E.col, rand(.25, .45), .6, { tile: e.elite === 'veloz' ? 1 : 0, a: .8 });
      if (e.elite === 'fogo') { e.auraT -= dt; if (e.auraT <= 0 && dist < 2.6 && state === 'play') { e.auraT = .8; hurtPlayer(5, r.position); } if (Math.random() < dt * 20) add.emit(r.position.x + rand(-1.4, 1.4), .3, r.position.z + rand(-1.4, 1.4), 0, rand(1.5, 3), 0, C.fire, .45, .5, { gr: 1, tile: 3 }); }
      if (e.elite === 'veloz' && Math.random() < dt * 18) smoke.emit(r.position.x, .4, r.position.z, 0, .3, 0, [.85, .95, 1], .5, .4, { tile: 2, a: .4, grow: 1.4 });
      if (e.elite === 'blind') e.kv.multiplyScalar(.5);
    }
  }
}
function bossAI(e, dt, dist, dx, dz, face, slow) {
  const r = e.root; e.bT = (e.bT ?? 0) - dt; e.spinCd = (e.spinCd ?? 6) - dt; e.sumCd = (e.sumCd ?? 10) - dt; e.slamCd = (e.slamCd ?? 8) - dt;
  const rage = e.hp < e.maxHp * .5;
  if (e.st === 'spin') {
    e.stT -= dt; const sp = 5.2 * slow; r.position.x += dx / dist * sp * dt; r.position.z += dz / dist * sp * dt; r.rotation.y += dt * 14; e.tick = (e.tick ?? 0) - dt;
    if (Math.random() < .5) puff(r.position.clone().setY(.3), 1, [.95, .75, .55], 6, 1.3, .6, { a: .6 }); if (e.tick <= 0) { e.tick = .4; if (dist < 3.6) hurtPlayer(12, r.position); }
    if (e.stT <= 0) { e.st = 'chase'; e.spinCd = rage ? 6 : 9; } return;
  }
  if (e.st === 'taunt' || e.st === 'slam') { e.stT -= dt; if (e.stT <= 0) e.st = 'chase'; return; }
  face();
  if (e.sumCd <= 0) { e.st = 'taunt'; e.stT = 1.6; e.sumCd = rage ? 11 : 15; eplay(e, 'Taunt', { once: true, force: true, speed: 1.3 }); sfx('roar'); for (let i = 0; i < (rage ? 5 : 3); i++) setTimeout(() => { if (state === 'play' && !e.dead) spawnEnemy(Math.random() < .7 ? 'minion' : 'rogue'); }, 300 + i * 250); return; }
  if (rage && e.slamCd <= 0) {
    e.st = 'slam'; e.stT = 1.5; e.slamCd = 7; eplay(e, '2H_Melee_Attack_Chop', { once: true, force: true, speed: .8 }); const p = r.position.clone();
    tele(p, 7, 1.15, () => { if (e.dead) return; shock(p, [3, .8, .3], 9, .5, 'ring'); shock(p, [3, .6, .2], 6, .4, 'sphere', { a: .5 }); puff(p.clone().setY(.4), 30, [.95, .75, .55], 9, 2, 1.2, { jit: 4 }); shake += 1; sfx('slam'); decal(p, 4); if (Math.hypot(player.pos.x - p.x, player.pos.z - p.z) < 7 && player.pos.y < 1) hurtPlayer(28, p); });
    return;
  }
  if (e.spinCd <= 0 && dist < 16) { e.st = 'spin'; e.stT = 3; eplay(e, '2H_Melee_Attack_Spin', { speed: 1.2 }); return; }
  if (dist < e.T.range + .5 && e.atk <= 0) {
    e.st = 'attack'; e.didHit = false; e.stT = 1.05; e.hitAt = .45; eplay(e, '2H_Melee_Attack_Chop', { once: true, force: true, speed: 1.25, fade: .08 });
    const p = r.position.clone().add(new V3(dx / dist * 2.5, 0, dz / dist * 2.5)); tele(p, 3.2, .6, () => { });
    return;
  }
  const sp = e.T.speed * slow * (rage ? 1.25 : 1) * (e.root2 > 0 ? .3 : 1); if (dist > e.T.range * .8) { r.position.x += dx / dist * sp * dt; r.position.z += dz / dist * sp * dt; eplay(e, 'Walking_D_Skeletons', { speed: 1.3 }); } else eplay(e, 'Idle_Combat');
}

/* ================= pickups & waves ================= */
function spawnCandle(p) {
  const g = new THREE.Group(); g.position.set(p.x, 0, p.z); const m = new THREE.Mesh(new THREE.CylinderGeometry(.14, .17, .45, 8), toon('#f6e7c8')); m.position.y = .22; outline(m, .03); g.add(m);
  const f = glowSprite(C.heal, 1.2); f.position.y = .6; g.add(f); const fl = new THREE.Mesh(new THREE.OctahedronGeometry(.09), new THREE.MeshBasicMaterial({ color: HDR(...C.heal) })); fl.position.y = .58; g.add(fl);
  scene.add(g); pickups.push({ g, f, t: 15 });
}
function updPickups(dt) {
  for (let i = pickups.length - 1; i >= 0; i--) {
    const p = pickups[i]; p.t -= dt; p.f.scale.setScalar(1.1 + Math.sin(time * 9) * .2); if (Math.random() < .15) add.emit(p.g.position.x, .7, p.g.position.z, 0, .7, 0, C.heal, .15, .6, { tile: 1 });
    if (Math.hypot(p.g.position.x - player.pos.x, p.g.position.z - player.pos.z) < 1.4 && state === 'play') { player.hp = Math.min(player.maxHp, player.hp + 15); num(player.pos.clone().setY(2.6), '+15', '#8dff9a'); burst(add, p.g.position.clone().setY(.6), 20, C.heal, 3, .3, .6, { up: 2, tile: 1 }); sfx('pick'); p.t = 0; }
    if (p.t <= 0) { scene.remove(p.g); pickups.splice(i, 1); }
  }
}
function waveList(n) {
  if (n % 5 === 0) return [Math.floor((n - 1) / 5) % 2 ? 'witch' : 'boss', 'minion', 'minion', 'minion'];
  const list = [], count = 4 + n * 2;
  for (let i = 0; i < count; i++) { const r = Math.random(); list.push(n >= 3 && r < .14 ? 'mage' : n >= 2 && r < .32 ? 'rogue' : n >= 2 && r < .5 ? 'warrior' : 'minion'); }
  return list;
}
function updWaves(dt) {
  if (toSpawn.length) { spawnT -= dt; if (spawnT <= 0 && enemies.filter(e => !e.dead).length < 20) { spawnT = Math.max(.3, .8 - wave * .04); const t = toSpawn.shift(); let el = null; if (!TYPES[t].boss && wave >= 2 && Math.random() < Math.min(.32, .06 + wave * .025)) el = pick(Object.keys(ELITE).filter(k => !(k === 'fogo' && TYPES[t].ward))); spawnEnemy(t, el); } }
  else if (!enemies.some(e => !e.dead)) { between -= dt; if (wave > 0 && picked < wave && between <= 2.2) { openPick(); return; } if (between <= 0) { wave++; toSpawn = waveList(wave); between = 3.5;
      const wi = Math.floor((wave - 1) / 5) % 2; if (wi !== curWorld) { spawnT = 2; $('fade').classList.add('on'); setTimeout(() => { setWorld(wi); placeProps(); pop('wavebn', world.worlds[wi].name, wi ? '#8dffb0' : '#ffd27a'); $('fade').classList.remove('on'); }, 600); } else placeProps(); spawnT = .4; if (wave % 5) pop('wavebn', 'Onda ' + wave, '#ffd27a'); sfx('wave'); if (wave > 1) player.hp = Math.min(player.maxHp, player.hp + 20); } }
}

/* ================= camera & aim ================= */
function updCam(dt) {
  if (state === 'menu' || state === 'load') {
    const a = Math.sin(time * .15) * .45, wide = innerWidth > 900; camera.position.set(Math.sin(a) * 7.2, 2.5, Math.cos(a) * 7.2).add(player.pos); const rt = new V3(Math.cos(a), 0, -Math.sin(a)); camera.lookAt(player.pos.clone().add(new V3(0, 1.5, 0)).addScaledVector(rt, wide ? -2.6 : 0)); camera.getWorldDirection(camDir); camera.fov = 55;
  } else {
    const zm = aiming && H && H.D.zoom; camDist += ((zm ? 4.6 : 7.2) - camDist) * (1 - Math.exp(-dt * 10)); camSh += ((zm ? 1.25 : 1.75) - camSh) * (1 - Math.exp(-dt * 10));
    fovK *= Math.exp(-dt * 5); camera.fov += ((zm ? 50 : 62) + fovK - camera.fov) * (1 - Math.exp(-dt * 10));
    const r = new V3(-Math.cos(yaw), 0, Math.sin(yaw)); camDir.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    const piv = player.pos.clone().add(new V3(0, 2.75, 0)).addScaledVector(r, camSh); const pos = piv.addScaledVector(camDir, -camDist); pos.y = Math.max(.5, pos.y);
    camera.position.copy(pos); camera.lookAt(pos.clone().add(camDir));
  }
  camera.updateProjectionMatrix();
  shake = Math.min(1.3, shake) * Math.exp(-dt * 7); if (shake > .01) { camera.position.x += rand(-1, 1) * shake * .3; camera.position.y += rand(-1, 1) * shake * .3; camera.position.z += rand(-1, 1) * shake * .3; }
}
function computeAim() {
  const o = camera.position, d = camDir; let best = 120, be = null;
  for (const e of enemies) { if (!alive(e)) continue; const c = chest(e), ox = c.x - o.x, oy = c.y - o.y, oz = c.z - o.z, tca = ox * d.x + oy * d.y + oz * d.z; if (tca < 4) continue; const d2 = ox * ox + oy * oy + oz * oz - tca * tca, rr = e.T.rad * 1.1; if (d2 > rr * rr) continue; const t = tca - Math.sqrt(rr * rr - d2); if (t < best) { best = t; be = e; } }
  if (!be && d.y < -.001) { const t = -o.y / d.y; if (t < best) best = t; } aim.point.copy(o).addScaledVector(d, best); aim.enemy = be;
}
function ambient(dt) {
  const c = player.pos;
  if (Math.random() < dt * 20) smoke.emit(c.x + rand(-25, 25), rand(.2, 4), c.z + rand(-25, 25), rand(.8, 1.6), rand(-.05, .1), rand(.1, .5), [1, .85, .7], rand(.08, .15), rand(3, 6), { dr: 0, a: .5, tile: 0 });
  if (Math.random() < dt * 8) add.emit(c.x + rand(-18, 18), rand(.3, 3), c.z + rand(-18, 18), rand(-.2, .2), rand(.2, .5), rand(-.2, .2), C.soul, .15, rand(2, 4), { dr: 0, a: .7, tile: 1 });
}
function menuDemo(dt) {
  menuT -= dt; H.mixer.update(dt); hplay('L', 'Idle'); hplay('U', 'Idle'); H.root.position.copy(player.pos); H.root.rotation.y += (0 - Math.atan2(Math.sin(H.root.rotation.y), Math.cos(H.root.rotation.y))) * Math.min(1, dt * 4);
  const hp = handLPos(); H.orb.position.copy(hp);
  if (!props.length) { makeProp('tnt', -5.5, 4); makeProp('storm', 2.6, -2.5); }
  if (!zones.length) { const z = makeZone(-4, -3, 'tar', 3.6, 1e9); z.type = 'fire'; setZoneLook(z); const w = makeZone(-8, 2, 'ice', 3, 1e9); }
  zones.forEach(z => z.t = 1e9);
  if (menuT <= 0) { menuT = rand(1.8, 3); const a = Math.random() * 6.283, d = rand(7, 14), gp = new V3(Math.cos(a) * d, 0, Math.sin(a) * d); bolt(gp.clone().add(new V3(rand(-3, 3), 30, rand(-3, 3))), gp, .25, pick([C.volt, C.arcane, C.fire]), 6, 16); flashL(gp, C.volt, 60, 22); shock(gp, C.volt, 3, .35, 'ring'); }
}

/* ================= flow ================= */
function reset() {
  for (const e of enemies) { scene.remove(e.root); unfreeze(e); } enemies.length = 0; boss = null;
  for (const p of projs) scene.remove(p.m); projs.length = 0; for (const p of eprojs) scene.remove(p.m); eprojs.length = 0;
  for (const z of zones) scene.remove(z.g); zones.length = 0; for (const t of tornados) scene.remove(t.g); tornados.length = 0;
  for (const p of pickups) scene.remove(p.g); pickups.length = 0; for (const t of teles) scene.remove(t.g); teles.length = 0;
  for (const pr of props) { scene.remove(pr.g); const i = colliders.indexOf(pr.col); if (i >= 0) colliders.splice(i, 1); } props.length = 0; propQ.length = 0; meteorQ.length = 0; ult = 0; for (const o of slashes) scene.remove(o.mesh); slashes.length = 0;
  if (curWorld !== 0) setWorld(0); runSouls = 0; blocking = false; player.spinT = 0; player.pendingHit = null;
  stats = newStats(); S = freshS(); lvl = {}; picked = 0; slowmo = 0; H.lastEl = null; renderDons();
  Object.assign(player, { hp: HEROES[heroKey].hp + 10 * (altar.vigor || 0), maxHp: HEROES[heroKey].hp + 10 * (altar.vigor || 0), shots: 0, inv: 0, dodgeT: 0, vy: 0, ground: true, dead: false, fireT: 0 }); player.pos.set(0, 0, 0); for (const k in cd) cd[k] = 0;
  S.cdMul = Math.pow(.95, altar.folego || 0); ult = altar.faisca ? 50 : 0; for (let i = 0; i < (altar.bencao || 0); i++) { const o = pickOffer(1); if (o.length) { lvl[o[0].id] = (lvl[o[0].id] || 0) + 1; o[0].f(); } } renderDons();
  score = 0; combos = 0; wave = 0; toSpawn = []; between = 1.5; yaw = -2.4; pitch = -.12; firing = false; aiming = false; H.full = 0; H.shot = 0; $('feed').innerHTML = '';
}
function pickOffer(n = 3 + (altar.quarta ? 1 : 0)) {
  const pool = UPG.filter(u => (lvl[u.id] || 0) < u.max), out = [];
  while (out.length < n && pool.length) out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]); return out;
}
function openPick() {
  offer = pickOffer(); if (!offer.length) { picked = wave; return; }
  state = 'pick'; lockGrace = performance.now(); firing = false; aiming = false; try { document.exitPointerLock(); } catch (e) { }
  $('pkw').textContent = wave; $('reroll').classList.toggle('hide', !altar.sorte || rerolled);
  $('cards').innerHTML = offer.map((u, i) => { const l = lvl[u.id] || 0; return `<button class="ucard" data-i="${i}" style="--c:${UCOL[u.el]}"><span class="ut">${UTAG[u.el]}</span><strong>${u.n}</strong><em>${u.d}</em><span class="ul">${u.max > 1 ? `Nível ${l + 1} de ${u.max}` : 'Único'}</span><kbd>${i + 1}</kbd></button>`; }).join('');
  $('cards').querySelectorAll('.ucard').forEach(b => b.addEventListener('click', () => choose(+b.dataset.i)));
  show('pickov'); sfx('wave'); samp('open', .4);
}
function choose(i) {
  const u = offer[i]; if (!u || state !== 'pick') return; lvl[u.id] = (lvl[u.id] || 0) + 1; u.f(); picked = wave; between = 1.6; rerolled = false;
  hide('pickov'); state = 'play'; lockGrace = performance.now(); lock(); sfx('combo'); samp('confirm', .5); renderDons();
  num(player.pos.clone().setY(3), u.n, UCOL[u.el], true); burst(add, player.pos.clone().setY(1.2), 40, C.gold, 6, .4, .7, { up: 2, tile: 1 });
}
function renderDons() {
  const html = UPG.filter(u => lvl[u.id]).map(u => `<span class="don" style="--c:${UCOL[u.el]}">${u.n}${u.max > 1 ? ' ' + lvl[u.id] : ''}</span>`).join('');
  document.querySelectorAll('.dons').forEach(d => d.innerHTML = html || '<span class="note">Nenhum ainda. Limpe uma onda para escolher.</span>');
}
/* ---------- supergolpe: chuva arcana ---------- */
function ultimate() {
  if (ult < 100 || player.dead) return; ult = 0; player.fireT = 1.5; hshot('Spellcast_Raise', .9, 1.3);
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
  let alive = props.filter(p => !p.dead).length, tries = 0;
  while (alive < 6 && tries++ < 200) {
    const a = Math.random() * 6.283, d = rand(8, ARENA - 5), x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (Math.hypot(x - player.pos.x, z - player.pos.z) < 6) continue; if (colliders.some(c => Math.hypot(c.x - x, c.z - z) < c.r + 1.6)) continue;
    let r = Math.random(), type = 'tnt'; for (const k in PROPDEF) { r -= PROPDEF[k].w; if (r <= 0) { type = k; break; } }
    makeProp(type, x, z); alive++;
  }
}
function propsIn(p, r) { for (const pr of props) if (!pr.dead && Math.hypot(pr.x - p.x, pr.z - p.z) < r + .5) triggerProp(pr, .12); }
function triggerProp(pr, delay = 0) {
  if (pr.dead) return; pr.dead = true; propQ.push({ pr, t: delay });
}
function blowProp(pr) {
  scene.remove(pr.g); const i = colliders.indexOf(pr.col); if (i >= 0) colliders.splice(i, 1);
  const p = new V3(pr.x, .7, pr.z), g0 = new V3(pr.x, 0, pr.z);
  burst(smoke, p, 14, pr.type === 'tnt' ? [.55, .2, .15] : pr.type === 'oil' ? [.2, .08, .25] : [.75, .85, .95], 7, .25, .9, { gr: -16, up: 4, tile: 3, spin: 8 });
  if (pr.type === 'tnt') {
    num(p.clone().setY(2), 'BUM!', '#ffb04a', true); shock(p, C.fire, 4.6, .4, 'sphere', { a: .95 }); shock(p, C.fire, 6.5, .5, 'ring'); burst(add, p, 80, C.fire, 13, .6, .6, { up: 3 }); burst(add, p, 30, C.ember, 15, .25, .8, { gr: -8, tile: 3 });
    puff(p, 18, [.3, .18, .16], 5, 2.2, 1.6, { up: 2.5, a: .7 }); flashL(p, C.fire, 120, 22); shake += .6; freeze = Math.max(freeze, .05); sfx('boom'); decal(g0, 2.8);
    for (const z of zones) if (z.t > 0 && Math.hypot(z.x - p.x, z.z - p.z) < z.r + 2) zoneEl(z, 'fire');
    for (const e of within(g0, 4.6)) { applyEl(e, 'fire', 45); if (!e.dead && !e.T.boss) { const dx = e.root.position.x - p.x, dz = e.root.position.z - p.z, d = Math.hypot(dx, dz) || 1; e.kv.set(dx / d * 13, 0, dz / d * 13); } }
    if (Math.hypot(player.pos.x - p.x, player.pos.z - p.z) < 3) hurtPlayer(12, p); propsIn(g0, 4.6);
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
/* ---------- mundos ---------- */
function setWorld(i) {
  curWorld = i; world.worlds.forEach((w, k) => w.root.visible = k === i); const L = LIGHTS[i];
  hemi.color.setHex(L.hemi[0]); hemi.groundColor.setHex(L.hemi[1]); hemi.intensity = L.hemi[2]; sun.color.setHex(L.sun[0]); sun.intensity = L.sun[1]; lightDir = L.dir;
  scene.fog.color.set(L.fog[0]); scene.fog.near = L.fog[1]; scene.fog.far = L.fog[2]; RIM.value.set(L.rim); bloom.strength = L.bloom[0]; bloom.threshold = L.bloom[1];
  for (const pr of props) scene.remove(pr.g); props.length = 0; propQ.length = 0;
  for (const z of zones) scene.remove(z.g); zones.length = 0; for (const t of tornados) scene.remove(t.g); tornados.length = 0;
  colliders.length = 0; colliders.push(...world.worlds[i].colliders);
}
/* ---------- bruxa ---------- */
function witchAI(e, dt, dist, dx, dz, face, slow) {
  const r = e.root; e.fly = Math.min(1, (e.fly || 0) + dt * .8); const rage = e.hp < e.maxHp * .5;
  e.vT = (e.vT ?? 2) - dt; e.ringT = (e.ringT ?? 6) - dt; e.curseT = (e.curseT ?? 8) - dt; e.sumT = (e.sumT ?? 12) - dt; e.blinkT = (e.blinkT ?? 6) - dt;
  face(); let mx = 0, mz = 0;
  if (dist > 13) { mx = dx / dist; mz = dz / dist; } else if (dist < 8) { mx = -dx / dist; mz = -dz / dist; } else { mx = -dz / dist * e.strafe; mz = dx / dist * e.strafe; if (Math.random() < dt * .25) e.strafe *= -1; }
  if (e.st === 'cast') { e.stT -= dt; if (e.stT <= 0) e.st = 'chase'; }
  else { const sp = e.T.speed * slow * (e.root2 > 0 ? .3 : 1); r.position.x += mx * sp * dt; r.position.z += mz * sp * dt; eplay(e, 'Walking_D_Skeletons', { speed: 1.1 }); }
  if (e.vT <= 0) { e.vT = rage ? 1.7 : 2.5; e.st = 'cast'; e.stT = .6; eplay(e, 'Spellcast_Shoot', { once: true, force: true, speed: 1.4 }); setTimeout(() => { if (e.dead || state !== 'play') return; const n = rage ? 7 : 5; for (let i = 0; i < n; i++) witchOrb(e, (i - (n - 1) / 2) * .22, 14, .8); sfx('eshot'); }, 250); }
  if (e.ringT <= 0) { e.ringT = rage ? 5 : 7.5; for (let i = 0; i < 14; i++) witchOrb(e, 0, 9, 0, i / 14 * 6.283); sfx('eshot'); }
  if (e.curseT <= 0) { e.curseT = rage ? 6 : 9; for (let i = 0; i < 3; i++) setTimeout(() => { if (e.dead || state !== 'play') return; const p = player.pos.clone().setY(0).add(new V3(rand(-1.5, 1.5), 0, rand(-1.5, 1.5))); tele(p, 2.8, 1, () => curseBlast(p)); }, i * 450); }
  if (e.sumT <= 0) { e.sumT = rage ? 11 : 15; e.st = 'cast'; e.stT = 1.4; eplay(e, 'Spellcasting', { once: true, force: true }); sfx('roar'); for (let i = 0; i < (rage ? 5 : 3); i++) setTimeout(() => { if (state === 'play' && !e.dead) spawnEnemy(Math.random() < .7 ? 'minion' : 'mage'); }, 300 + i * 250); }
  if (rage && e.blinkT <= 0) {
    e.blinkT = 6; const G = [.6, 2.4, 1.2]; puff(r.position.clone().setY(1.5), 20, [.45, .3, .6], 5, 1.6, 1, { up: 1 }); burst(add, r.position.clone().setY(2), 30, G, 8, .4, .5, { tile: 1 });
    const a = Math.random() * 6.283, d = rand(11, 16); let nx = player.pos.x + Math.cos(a) * d, nz = player.pos.z + Math.sin(a) * d; const L = Math.hypot(nx, nz); if (L > ARENA - 3) { nx *= (ARENA - 3) / L; nz *= (ARENA - 3) / L; }
    r.position.x = nx; r.position.z = nz; burst(add, r.position.clone().setY(2), 30, G, 8, .4, .5, { tile: 1 }); sfx('zap');
  }
  r.position.y = (1.4 + Math.sin(time * 2) * .35) * e.fly;
  if (Math.random() < dt * 14) add.emit(r.position.x + rand(-.8, .8), r.position.y + rand(0, 1), r.position.z + rand(-.8, .8), 0, -1, 0, [.5, 2.2, 1.1], .35, .6, { a: .7 });
}
function witchOrb(e, off, speed, homing, abs = null) {
  const from = chest(e).add(new V3(0, .4, 0)); let dir;
  if (abs != null) { from.y = 1.2; dir = new V3(Math.cos(abs), 0, Math.sin(abs)); } else { dir = player.pos.clone().setY(1.1).sub(from).normalize().applyAxisAngle(new V3(0, 1, 0), off); }
  const m = new THREE.Mesh(sph, new THREE.MeshBasicMaterial({ color: HDR(.6, 2.6, 1.3) })); m.scale.setScalar(.32); const gs = glowSprite([.4, 2, 1], 2); gs.scale.setScalar(2 / .32); m.add(gs); m.position.copy(from); scene.add(m);
  eprojs.push({ m, type: 'orb', pos: from.clone(), prev: from.clone(), vel: dir.multiplyScalar(speed), dmg: 12, life: 4.5, col: [.6, 2.6, 1.3], homing });
}
function curseBlast(p) {
  const G = [.6, 2.6, 1.3], c = p.clone().setY(.5); shock(c, G, 3, .4, 'sphere', { a: .7 }); shock(c, G, 3.6, .4, 'ring'); burst(add, c, 40, G, 8, .5, .7, { up: 4 }); flashL(c, G, 60, 14); sfx('fboom'); decal(p, 2);
  if (Math.hypot(player.pos.x - p.x, player.pos.z - p.z) < 2.8 && player.pos.y < 1.2) hurtPlayer(18, p);
}
/* ---------- almas, altar e heróis ---------- */
function gainSouls(n, p) { const g = Math.max(1, Math.round(n * (1 + .2 * (altar.ganancia || 0)))); souls += g; runSouls += g; saveMeta(); if (p) burst(add, p, 4 + g, [.6, 2, 2.8], 3, .25, .8, { up: 2.5, tile: 1 }); }
function renderMeta() {
  document.querySelectorAll('.soulc').forEach(el => el.textContent = souls);
  $('heroes').innerHTML = Object.entries(HEROES).map(([k, D]) => `<button class="hcard${k === heroKey ? ' on' : ''}" data-k="${k}" style="--c:${D.col}"><strong>${D.n}</strong><span class="role">${D.role} · ${D.hp} de vida</span><em>${D.d}</em>${records[k] ? `<span class="role">Recorde: onda ${records[k].wave}</span>` : ''}<span class="hl" id="hl-${k}"></span></button>`).join('');
  $('heroes').querySelectorAll('.hcard').forEach(b => b.addEventListener('click', () => selectHero(b.dataset.k)));
  $('altarl').innerHTML = ALTAR.map(a => { const l = altar[a.id] || 0, mx = l >= a.max, c = mx ? 0 : a.cost(l); return `<li><div><strong>${a.n}</strong><em>${a.d}</em><span class="pips">${'<i class="on"></i>'.repeat(l)}${'<i></i>'.repeat(a.max - l)}</span></div><button class="buy" data-id="${a.id}" ${mx || souls < c ? 'disabled' : ''}>${mx ? 'Completo' : c + ' almas'}</button></li>`; }).join('');
  $('altarl').querySelectorAll('.buy').forEach(b => b.addEventListener('click', () => buy(b.dataset.id)));
}
function buy(id) { const a = ALTAR.find(x => x.id === id), l = altar[id] || 0; if (l >= a.max) return; const c = a.cost(l); if (souls < c) { ui('error'); return; } souls -= c; altar[id] = l + 1; saveMeta(); ui('coins', .7); renderMeta(); }
let heroLoading = false;
async function selectHero(k) {
  if (heroLoading || !HEROES[k] || state !== 'menu') return; if (k === heroKey && H) return;
  heroLoading = true; $('play').disabled = true;
  try { await loadHero(k, f => { const el = $('hl-' + k); if (el) el.textContent = 'Carregando ' + Math.round(f * 100) + '%'; }); setupHero(k); burst(add, player.pos.clone().setY(1.2), 40, C.arcane, 6, .4, .7, { up: 2, tile: 1 }); shock(player.pos.clone(), C.arcane, 3, .4, 'ring'); }
  catch (e) { const el = $('hl-' + k); if (el) el.textContent = 'Falhou, tente de novo'; }
  heroLoading = false; $('play').disabled = false; renderMeta();
}
document.querySelectorAll('.tab').forEach(t => t.addEventListener('click', () => { ui('page', .6); document.querySelectorAll('.tab').forEach(x => x.classList.toggle('on', x === t)); document.querySelectorAll('.tabp').forEach(p => p.classList.toggle('hide', p.id !== t.dataset.t)); }));
$('reroll').addEventListener('click', () => { if (state !== 'pick' || rerolled) return; rerolled = true; openPick(); });
function lock() { try { const r = renderer.domElement.requestPointerLock(); if (r && r.catch) r.catch(() => { }); } catch (e) { } }
function start() { initAudio(); startMusic(); document.body.classList.remove('menu'); hide('menu'); hide('overov'); reset(); state = 'play'; lock(); }
function pause() { if (state !== 'play') return; state = 'pause'; firing = false; aiming = false; show('pauseov'); }
function resume() { hide('pauseov'); state = 'play'; lock(); }
$('play').addEventListener('click', () => { ui('confirm'); start(); }); $('again').addEventListener('click', () => { ui('confirm'); start(); }); $('resume').addEventListener('click', () => { ui('click'); resume(); });
$('tomenu').addEventListener('click', () => { ui('back'); toMenu(); }); $('quit').addEventListener('click', () => { ui('back'); toMenu(); });
document.addEventListener('pointerdown', () => initAudio(), { once: true });
function toMenu() {
  hide('overov'); hide('pauseov'); hide('pickov'); try { document.exitPointerLock(); } catch (e) { }
  reset(); state = 'menu'; document.body.classList.add('menu'); show('menu'); setupHero(heroKey); renderMeta();
}
/* ---------- opções ---------- */
function applyVolumes() { if (sfxBus) sfxBus.gain.value = opts.sfx; if (musicBus) musicBus.gain.value = opts.music; }
function applyQuality() {
  const q = opts.quality; DPR = q === 'alta' ? Math.min(window.devicePixelRatio || 1, 1.25) : q === 'media' ? 1 : .75; renderer.setPixelRatio(DPR);
  sun.castShadow = q !== 'baixa'; const ms = q === 'alta' ? 2048 : 1024; if (sun.shadow.mapSize.x !== ms) { sun.shadow.mapSize.set(ms, ms); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
  bloom.enabled = q !== 'baixa'; setDensity(q === 'alta' ? 1 : q === 'media' ? .7 : .45); resize();
}
function applyOpts() { applyVolumes(); applyQuality(); $('fps').classList.toggle('hide', !opts.fps); }
function renderOpts() {
  const pct = v => Math.round(v * 100) + '%';
  const html = `<div class="orow"><label>Sensibilidade do mouse <b>${opts.sens.toFixed(2)}×</b></label><input type="range" data-o="sens" min="0.3" max="2.5" step="0.05" value="${opts.sens}"></div>
<div class="orow"><label>Música <b>${pct(opts.music)}</b></label><input type="range" data-o="music" min="0" max="1" step="0.05" value="${opts.music}"></div>
<div class="orow"><label>Efeitos sonoros <b>${pct(opts.sfx)}</b></label><input type="range" data-o="sfx" min="0" max="1" step="0.05" value="${opts.sfx}"></div>
<div class="orow"><label>Qualidade gráfica</label><div class="seg">${[['alta', 'Alta'], ['media', 'Média'], ['baixa', 'Baixa']].map(([k, n]) => `<button data-q="${k}" class="${opts.quality === k ? 'on' : ''}">${n}</button>`).join('')}</div></div>
<div class="orow chk"><label><input type="checkbox" data-o="invert" ${opts.invert ? 'checked' : ''}> Inverter eixo vertical</label><label><input type="checkbox" data-o="fps" ${opts.fps ? 'checked' : ''}> Mostrar FPS</label></div>`;
  document.querySelectorAll('.opts').forEach(el => el.innerHTML = html);
}
document.addEventListener('input', e => { const k = e.target.dataset && e.target.dataset.o; if (!k || e.target.type !== 'range') return; opts[k] = +e.target.value; saveOpts(); applyVolumes(); const b = e.target.parentElement.querySelector('b'); if (b) b.textContent = k === 'sens' ? opts.sens.toFixed(2) + '×' : Math.round(opts[k] * 100) + '%'; });
document.addEventListener('change', e => { const k = e.target.dataset && e.target.dataset.o; if (!k) return; if (e.target.type === 'checkbox') { opts[k] = e.target.checked; saveOpts(); applyOpts(); renderOpts(); ui('click'); } else if (e.target.type === 'range') renderOpts(); });
document.addEventListener('click', e => { const q = e.target.closest && e.target.closest('[data-q]'); if (!q) return; opts.quality = q.dataset.q; saveOpts(); applyOpts(); renderOpts(); ui('select'); });
/* ---------- resultado ---------- */
const DCAT = { basic: ['Ataque básico', '#d6b4ff'], fire: ['Brasa', '#ff9a3d'], volt: ['Trovão', '#6fe3ff'], tar: ['Piche', '#c48cff'], ice: ['Geada', '#a8e6ff'], wind: ['Vendaval', '#9dffc8'], combo: ['Sinergias', '#ff7cf5'] };
const TNAME = { minion: 'Lacaios', warrior: 'Guerreiros', rogue: 'Besteiros', mage: 'Magos', boss: 'Xerife', witch: 'Bruxa' };
function showResults() {
  const st = stats || newStats(), D = HEROES[heroKey], rec = records[heroKey] || { wave: 0, score: 0 }, isRec = wave > rec.wave || (wave === rec.wave && score > rec.score);
  if (isRec) { records[heroKey] = { wave, score }; try { localStorage.setItem('poeira-recordes', JSON.stringify(records)); } catch (e) { } }
  const kills = Object.values(st.kills).reduce((a, b) => a + b, 0), mm = Math.floor(st.t / 60), ss = Math.floor(st.t % 60);
  const dm = Object.entries(st.dmg).sort((a, b) => b[1] - a[1]), tot = dm.reduce((a, b) => a + b[1], 0) || 1, top = dm.length ? dm[0][1] : 1;
  const topC = Object.entries(st.combos).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  $('ovs').innerHTML = `${esc(D.n)} · ${world.worlds[curWorld].name}${isRec ? ' <span class="rec">Novo recorde!</span>' : ` · recorde: onda ${rec.wave}`}`;
  $('rstats').innerHTML = [['Onda', wave], ['Tempo', `${mm}:${String(ss).padStart(2, '0')}`], ['Pontos', score], ['Abates', kills], ['Elites', st.elites], ['Chefes', st.bosses], ['Sinergias', combos], ['Maior golpe', Math.round(st.maxHit)], ['Almas', '+' + runSouls]].map(([k, v]) => `<div><span>${k}</span><b>${esc(v)}</b></div>`).join('');
  $('rdmg').innerHTML = dm.length ? dm.map(([k, v]) => { const c = DCAT[k] || [k, '#fff']; return `<div class="bar"><span>${c[0]}</span><i style="--w:${(v / top * 100).toFixed(1)}%;--c:${c[1]}"></i><b>${Math.round(v / tot * 100)}%</b></div>`; }).join('') : '<p class="note">Nenhum dano causado.</p>';
  $('rcombo').innerHTML = topC.length ? topC.map(([k, v]) => `<span class="don" style="--c:${COMBOS[k].c}">${COMBOS[k].n} ×${v}</span>`).join('') : '<span class="note">Nenhuma sinergia nesta partida. Tente misturar dois poderes no mesmo alvo.</span>';
  $('rkills').textContent = Object.entries(st.kills).map(([k, v]) => `${TNAME[k] || k} ${v}`).join(' · ');
}
addEventListener('keydown', e => {
  const k = e.key.toLowerCase(); if (keys.has(k) && k !== 'escape') { if (k === ' ' || k.startsWith('arrow')) e.preventDefault(); return; } keys.add(k); if (k === 'm') muted = !muted;
  if (state === 'play') { for (const el in EL) if (EL[el].key === k) cast(el); if (k === 'shift') dodge(); if (k === ' ') jump(); if (k === 'x') ultimate(); if (k === 'p' || k === 'escape') pause(); }
  else if (state === 'pause' && k === 'p') resume();
  else if (state === 'pick' && '123'.includes(k)) choose(+k - 1);
  if (k === ' ' || k.startsWith('arrow') || k === 'tab') e.preventDefault();
});
addEventListener('keyup', e => keys.delete(e.key.toLowerCase())); addEventListener('blur', () => { keys.clear(); firing = false; aiming = false; blocking = false; });
renderer.domElement.addEventListener('mousedown', e => { if (state !== 'play') return; if (!document.pointerLockElement) lock(); if (e.button === 0) firing = true; if (e.button === 2) altAction(); });
addEventListener('mouseup', e => { if (e.button === 0) firing = false; if (e.button === 2) { aiming = false; blocking = false; } });
addEventListener('mousemove', e => { if (state !== 'play') return; const s = (aiming ? .0015 : .0023) * opts.sens; yaw -= e.movementX * s; pitch = clamp(pitch - e.movementY * s * (opts.invert ? -1 : 1), -.6, .55); });
addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement) hadLock = true; else if (state === 'play' && hadLock && performance.now() - lockGrace > 700) pause(); });
function resize() {
  const w = innerWidth, h = innerHeight; renderer.setPixelRatio(DPR); renderer.setSize(w, h); composer.setPixelRatio(DPR); composer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
  res.set(w * DPR, h * DPR); setScale(h * DPR / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))));
}
addEventListener('resize', resize); resize();

let last = performance.now(), fpsN = 0, fpsT = 0;
function frame(now) {
  requestAnimationFrame(frame); const raw = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now; let dt = raw;
  if (freeze > 0) { freeze -= raw; dt *= .08; } else if (slowmo > 0) { slowmo -= raw; dt *= .3; } if (state === 'pause') dt = 0; time += dt;
  if (H) {
    if (state === 'play') { updPlayer(dt); updCam(raw); computeAim(); if (firing && cd.gun <= 0 && !player.dead && !(player.spinT > 0)) attack(); updSlashes(dt); updProjs(dt); updZones(dt); updTornados(dt); updEnemies(dt); updPickups(dt); updTeles(dt); updMeteors(dt); updProps(dt); updWaves(dt); hud(); if (stats) stats.t += dt; }
    else if (state === 'menu') { menuDemo(dt); updCam(raw); updZones(dt); updProps(dt); }
    else if (state === 'over') { updPlayer(dt); updCam(raw); updProjs(dt); updZones(dt); updTornados(dt); updEnemies(dt); updTeles(dt); }
    else updCam(0);
  } else updCam(raw);
  updFx(dt); if (dt > 0) ambient(dt); world.update(time, dt);
  setScale(innerHeight * DPR / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))));
  lightsPool.forEach(l => l.intensity *= Math.exp(-dt * 9)); hurt *= Math.exp(-dt * 3); wflash *= Math.exp(-raw * 12);
  post.uniforms.hurt.value = hurt; post.uniforms.wflash.value = wflash;
  sun.position.copy(player.pos).addScaledVector(lightDir, 70); sun.target.position.copy(player.pos); world.setSkyPos(camera.position);
  updMusic(); updNums(raw); composer.render();
  if (opts.fps) { fpsN++; fpsT += raw; if (fpsT >= .5) { $('fps').textContent = Math.round(fpsN / fpsT) + ' FPS'; fpsN = 0; fpsT = 0; } }
}
requestAnimationFrame(frame);

loadAll().then(g => {
  assets = { heroes: {} }; for (const k of ['minion', 'warrior', 'rogue', 'mage']) assets[k] = prepChar(g[k]); assets.heroes[heroKey] = prepChar(g.hero);
  for (const k of ['axe', 'blade', 'crossbow', 'staff', 'shield']) assets[k] = prepProp(g[k]);
  setupHero(heroKey); state = 'menu'; renderMeta(); renderOpts(); applyOpts();
  if (location.hash === '#dbg') window.__p = { selectHero, setWorld, altAction, get blocking() { return blocking; }, placeProps, props, fillUlt: () => ult = 100, ultimate, openPick, choose, S: () => S, spawnEnemy, player, enemies, zones, cast, set yaw(v) { yaw = v; }, set pitch(v) { pitch = v; }, freezeE, applyEl, get state() { return state; } }; hide('loading'); $('play').disabled = false;
}).catch(err => { $('loadt').textContent = 'Não consegui carregar os personagens. Recarregue a página.'; console.error(err); $('loadt').textContent += ' (' + (err && err.message || err) + ')'; });
