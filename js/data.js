/* Poeira Arcana — Dados: poderes, sinergias, dons, heróis, altar, inimigos e estado da partida.
   Script clássico: compartilha o escopo global com os demais arquivos de js/ (ordem definida em js/boot.js). */
/* ================= data ================= */
const EL = {
  fire: { name: 'Brasa', key: 'q', col: C.fire, hex: '#ff9a3d', cd: 2.4 },
  volt: { name: 'Trovão', key: 'e', col: C.volt, hex: '#6fe3ff', cd: 3.8 },
  tar: { name: 'Piche', key: 'r', col: C.tar, hex: '#c48cff', cd: 5.5 },
  ice: { name: 'Geada', key: 'f', col: C.ice, hex: '#a8e6ff', cd: 4.8 },
  wind: { name: 'Vendaval', key: 'c', col: C.wind, hex: '#9dffc8', cd: 9 },
  acid: { name: 'Ácido', key: 'g', col: (C.acid = [1.1, 2.8, .35]), hex: '#b6ff5c', cd: 5 },
  shadow: { name: 'Sombra', key: 'v', col: (C.shadow = [1.3, .45, 3]), hex: '#a77bff', cd: 4.2 }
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
  redemoinho: { n: 'Redemoinho de Piche', r: 'Vendaval + Piche', c: '#c48cff' },
  fumaca: { n: 'Fumaça Corrosiva', r: 'Brasa na poça de Ácido', c: '#d8ff6a' },
  eletrolise: { n: 'Eletrólise', r: 'Trovão num alvo corroído', c: '#7dffd2' },
  cristais: { n: 'Cristais Ácidos', r: 'Geada na poça de Ácido', c: '#c8ffb0' },
  chuva: { n: 'Chuva Ácida', r: 'Vendaval + Ácido', c: '#b6ff5c' },
  relampago: { n: 'Relâmpago Negro', r: 'Trovão num alvo marcado pela Sombra', c: '#c9a6ff' },
  chama: { n: 'Chama Sombria', r: 'Brasa num alvo marcado pela Sombra', c: '#d08cff' },
  abismo: { n: 'Abismo', r: 'Sombra na poça de Piche', c: '#8a5cff' },
  tsombra: { n: 'Tornado Sombrio', r: 'Vendaval + Sombra', c: '#a77bff' }
};
const HEROES = {
  mage: { n: 'Mago', file: 'm/hero.json', size: 1031715, hp: 100, zoom: true, col: '#d6b4ff', role: 'À distância', d: 'Disparos arcanos rápidos. Botão direito mira com precisão.', atk: 'Varinha', alt: 'Mira', skill: { n: 'Teleporte', cd: 7, d: 'Teleporta à frente com explosões arcanas na saída e na chegada' }, hide: ['2H_Staff', 'Spellbook', 'Spellbook_open'] },
  barbarian: { n: 'Bárbaro', file: 'm/barbarian.json', size: 1152218, hp: 150, col: '#ff9a3d', role: 'Corpo a corpo', d: 'Machadadas em arco que empurram. Botão direito: giro devastador.', atk: 'Machado', alt: 'Giro', skill: { n: 'Fúria', cd: 14, d: '6 s de dano maior, mais velocidade e cura a cada golpe' }, hide: ['1H_Axe_Offhand', 'Barbarian_Round_Shield', '1H_Axe', 'Mug'] },
  rogue: { n: 'Ladina', file: 'm/rogue_h.json', size: 1084874, hp: 90, zoom: true, dodge: .45, col: '#8dff9a', role: 'Ágil', d: 'Facas que atravessam e causam crítico. Esquiva quase sem recarga.', atk: 'Facas', alt: 'Mira', skill: { n: 'Fumaça', cd: 12, d: 'Some na fumaça: inimigos se perdem e todo golpe é crítico por 3 s' }, hide: ['Knife_Offhand', '1H_Crossbow', '2H_Crossbow', 'Throwable'] },
  knight: { n: 'Cavaleiro', file: 'm/knight.json', size: 1185958, hp: 120, col: '#6fe3ff', role: 'Defensor', d: 'Espadadas rápidas e armadura. Botão direito bloqueia e devolve projéteis.', atk: 'Espada', alt: 'Bloqueio', skill: { n: 'Investida', cd: 9, d: 'Avança com o escudo atordoando e arremessando quem estiver no caminho' }, hide: ['1H_Sword_Offhand', 'Rectangle_Shield', 'Round_Shield', 'Spike_Shield', '2H_Sword'] }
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
const OPT_DEF = { sens: 1, music: .7, sfx: 1, quality: 'auto', qv: 2, invert: false, fps: false, cb: false };
let opts = { ...OPT_DEF }; try { Object.assign(opts, JSON.parse(localStorage.getItem('poeira-opcoes') || '{}')); if (opts.qv !== 2) { opts.quality = 'auto'; opts.qv = 2; localStorage.setItem('poeira-opcoes', JSON.stringify(opts)); } } catch (e) { }
const autoQ = { dpr: 0, noShadow: false, ema: 1 / 60, t: 0, good: 0 };
let records = {}; try { records = JSON.parse(localStorage.getItem('poeira-recordes') || '{}') || {}; } catch (e) { }
let stats = null;
const newStats = () => ({ t: 0, kills: {}, elites: 0, bosses: 0, dmg: {}, combos: {}, maxHit: 0 });
try { souls = +(localStorage.getItem('poeira-almas') || 0) || 0; altar = JSON.parse(localStorage.getItem('poeira-altar') || '{}') || {}; } catch (e) { }
function saveOpts() { try { localStorage.setItem('poeira-opcoes', JSON.stringify(opts)); } catch (e) { } }
function saveMeta() { try { localStorage.setItem('poeira-almas', souls); localStorage.setItem('poeira-altar', JSON.stringify(altar)); } catch (e) { } }
const TYPES = {
  minion: { file: 'minion', scale: 1.12, hp: 28, speed: 4.4, dmg: 8, range: 1.5, weapon: 'blade', chest: 1.35, rad: .6, run: 'Running_C', pts: 20 },
  warrior: { file: 'warrior', scale: 1.38, hp: 105, speed: 2.7, dmg: 16, range: 2.1, weapon: 'axe', shield: true, chest: 1.65, rad: .85, run: 'Walking_D_Skeletons', pts: 50 },
  rogue: { file: 'rogue', scale: 1.2, hp: 42, speed: 3.6, dmg: 9, ranged: 'bolt', keep: 13, weapon: 'crossbow', chest: 1.45, rad: .75, run: 'Running_C', pts: 40 },
  mage: { file: 'mage', scale: 1.24, hp: 52, speed: 3, dmg: 12, ranged: 'orb', keep: 15, weapon: 'staff', ward: true, chest: 1.5, rad: .75, run: 'Walking_D_Skeletons', pts: 60 },
  witch: { file: 'witch', scale: 2.3, hp: 1300, speed: 3.4, dmg: 14, range: 3, weapon: 'staff', boss: true, chest: 2.8, rad: 1.5, run: 'Walking_D_Skeletons', pts: 1200, name: 'Bruxa de Santa Íria' },
  golem: { name: 'Golem de Minério', file: null, scale: 1, hp: 1700, speed: 2.5, dmg: 26, range: 4.6, boss: true, chest: 3.5, rad: 2.2, pts: 1500 },
  boss: { name: 'Xerife Ossudo', file: 'boss', scale: 2.5, hp: 1500, speed: 3.4, dmg: 24, range: 4.2, weapon: 'axe', boss: true, chest: 3.1, rad: 1.8, run: 'Running_C', pts: 1000 }
};

/* ================= state ================= */
let assets = null, H = null;
const NET = { on: false, host: false, guest: false, replay: false, hurtOK: false, killOK: false, paused: false, mv: null }, remotes = [];
const player = { pos: new V3(), vy: 0, ground: true, hp: 100, maxHp: 100, shots: 0, inv: 0, dodgeT: 0, dodgeDir: new V3(), fireT: 0, landT: 0, dead: false, step: 0 };
const enemies = [], projs = [], eprojs = [], zones = [], tornados = [], pickups = [], teles = [];
const cd = { gun: 0, fire: 0, volt: 0, tar: 0, ice: 0, wind: 0, acid: 0, shadow: 0, dodge: 0, alt: 0, skill: 0 };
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
  { id: 'cadeia', el: 'plasma', n: 'Reação em Cadeia', d: 'Sinergias causam 35% a mais de dano', max: 3, f: () => S.comboDmg += .35 },
  { id: 'corrosao', el: 'acid', n: 'Corrosão Profunda', d: 'Poças de Ácido 35% maiores e mais duradouras', max: 2, f: () => S.acidSize += .35 },
  { id: 'concentrado', el: 'acid', n: 'Ácido Concentrado', d: 'Alvos corroídos sofrem 20% a mais de dano', max: 2, f: () => S.corr += .2 },
  { id: 'voraz', el: 'shadow', n: 'Marca Voraz', d: 'Explosões de alvos marcados causam 50% a mais de dano', max: 2, f: () => S.markDmg += .5 },
  { id: 'eco', el: 'shadow', n: 'Eco Sombrio', d: 'O raio de Sombra se divide em mais 2', max: 1, f: () => S.shadowSplit = 1 }
];
const COLCAT = {};
const UCOL = { acid: '#b6ff5c', shadow: '#a77bff', fire: '#ff9a3d', volt: '#6fe3ff', tar: '#c48cff', ice: '#a8e6ff', wind: '#9dffc8', arc: '#d6b4ff', gold: '#ffd27a', heal: '#8dff9a', plasma: '#ff7cf5' };
const UTAG = { acid: 'Ácido', shadow: 'Sombra', fire: 'Brasa', volt: 'Trovão', tar: 'Piche', ice: 'Geada', wind: 'Vendaval', arc: 'Varinha', gold: 'Arcano', heal: 'Vida', plasma: 'Sinergia' };
const freshS = () => ({ acidSize: 1, corr: 0, markDmg: 1, shadowSplit: 0, fireR: 1, fireDmg: 1, fireSplit: 0, fireTrail: 0, chain: 0, voltDouble: 0, overload: 0, tarSize: 1, tarMulti: 0, tarRoot: 0, chill: 1, freezeBonus: 0, shard: 1, windSize: 1, windTwin: 0, gunRate: 1, pierce: 0, elemShot: 0, cdMul: 1, vamp: 0, dodgeBlast: 0, comboDmg: 1 });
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

