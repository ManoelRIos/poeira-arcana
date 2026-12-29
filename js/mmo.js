/* Poeira Arcana — sistemas de MMORPG
   - Personagem persistente: nível até 60 (XP a cada abate, guardado no navegador), subida de nível com coluna de luz.
   - Placas de nome sobre os monstros (nome, nível colorido pela dificuldade, vida), elite e chefe marcados.
   - Alvo: Tab alterna entre os inimigos à frente; quadro do alvo com retrato, vida e barra de conjuração.
   - Saque: sacos e baús com raridade (Comum, Incomum, Raro, Épico, Lendário), bolsa e equipamento (tecla I).
   - Registro de combate e bate-papo do grupo (Enter), quadros do grupo, barra de XP e faixas de zona.
   O "multijogador" continua sendo cooperativo de até 4 pessoas por conexão direta (PeerJS): não há servidor de MMO.
   Script clássico: compartilha o escopo global com os demais arquivos de js/ (ordem definida em js/boot.js). */

const MMO = { tgt: null, np: [], loot: [], zone: null, app: { crit: 0, cdr: 0, hp: 0 }, port: {}, chatOn: false, invOn: false, saveT: 0, ring: null, banT: 0, logF: 'all' };
const RAR = [
  { n: 'Comum', c: '#c9c4b8', w: 52 }, { n: 'Incomum', c: '#46d45a', w: 30 }, { n: 'Raro', c: '#3a8cff', w: 13 }, { n: 'Épico', c: '#b45cff', w: 4.3 }, { n: 'Lendário', c: '#ff9a1a', w: .7 }
];
const SLOTS = [['arma', 'Arma'], ['cabeca', 'Cabeça'], ['peito', 'Peito'], ['maos', 'Mãos'], ['pernas', 'Pernas'], ['pes', 'Pés'], ['anel', 'Anel'], ['amuleto', 'Amuleto']];
const SLOT_N = {
  arma: { mage: ['Revólver', 'Pistola Longa', 'Bacamarte'], barbarian: ['Machado', 'Machado de Guerra', 'Cutelo'], rogue: ['Adagas', 'Facas de Arremesso', 'Lâminas Gêmeas'], knight: ['Espada', 'Sabre', 'Montante'] },
  cabeca: ['Chapéu', 'Elmo', 'Capuz', 'Coroa'], peito: ['Casaco', 'Couraça', 'Túnica', 'Peitoral'], maos: ['Luvas', 'Manoplas', 'Braçadeiras'], pernas: ['Calças', 'Grevas', 'Perneiras'],
  pes: ['Botas', 'Esporas', 'Sandálias'], anel: ['Anel', 'Sinete', 'Aliança'], amuleto: ['Amuleto', 'Talismã', 'Medalhão']
};
const SUFX = ['do Lobo Uivante', 'da Aurora', 'do Orc Caído', 'das Areias', 'do Dragão Rubro', 'da Lua Sombria', 'do Pistoleiro Eterno', 'da Fenda', 'do Bosque Élfico', 'do Minotauro', 'da Cripta', 'do Trovão'];
const PREF = ['Gasto', 'Reforçado', 'Rúnico', 'Ancestral', 'Lendário'];
const STATN = { atk: ['Dano', '%'], hp: ['Vida', ''], crit: ['Crítico', '%'], cdr: ['Recarga', '%'] };
/* ícones simples por espaço (SVG) */
const ICO = {
  arma: '<path d="M4 20l3-3M7 17l9-9 3-5-5 3-9 9zM6 14l4 4"/>', cabeca: '<path d="M4 15c0-5 3.5-9 8-9s8 4 8 9H4zM2 15h20M9 6l3-3 3 3"/>',
  peito: '<path d="M7 3l5 3 5-3 4 4-3 3v11H6V10L3 7z"/>', maos: '<path d="M7 21v-9l-2-4 2-1 2 3V4h2v7-8h2v8-7h2v8l2-3 2 1-3 6v6z"/>',
  pernas: '<path d="M7 3h10l1 18h-4l-2-11-2 11H6z"/>', pes: '<path d="M8 3h5v11l6 3v4H5v-6z"/>',
  anel: '<circle cx="12" cy="14" r="6"/><path d="M9 6l3-3 3 3-3 2z"/>', amuleto: '<path d="M5 3l7 8 7-8"/><circle cx="12" cy="15" r="5"/>'
};
const icoSvg = (s, c) => `<svg viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round">${ICO[s] || ''}</svg>`;

/* ---------- dados persistentes (por herói) ---------- */
function mmoKey() { return 'poeira-mmo-' + heroKey; }
function mmoLoad() { let d = null; try { d = JSON.parse(localStorage.getItem(mmoKey())); } catch (e) { } MMO.d = Object.assign({ gold: 0, bag: [], eq: {} }, d || {}); }
function mmoSave() { try { localStorage.setItem(mmoKey(), JSON.stringify(MMO.d)); } catch (e) { } }
mmoLoad();
const mmoName = () => (NET.name || (typeof myName === 'function' && myName()) || 'Aventureiro').slice(0, 14);
const mmoLv = () => heroLvl(heroKey);

/* ---------- zonas (mapa da Fronteira e arena) ---------- */
const MMO_ZONES = [
  { id: 'vila', x: 0, z: 4, r: 20, n: 'Vila de Poeira Arcana', s: 'Santuário', lv: [1, 2], safe: 1 },
  { id: 'cem', x: 0, z: -55, r: 27, n: 'Cripta dos Esquecidos', s: 'Mortos-vivos', lv: [5, 8], tint: '#2c4a6a' },
  { id: 'mine', x: 56, z: 6, r: 25, n: 'Minas de Garra Rubra', s: 'Orcs e Minotauros', lv: [6, 9], tint: '#6a3e1e' },
  { id: 'xer', x: -48, z: 42, r: 18, n: 'Covil do Xerife Ossudo', s: 'Chefe', lv: [10, 10], tint: '#4a1e12' },
  { id: 'forte', x: -54, z: -30, r: 17, n: 'Fortaleza Orc', s: 'Orcs', lv: [4, 7], tint: '#5a4a1a' },
  { id: 'trov', x: 46, z: -50, r: 21, n: 'Fenda Demoníaca', s: 'Demônios', lv: [8, 11], tint: '#7a120a' },
  { id: 'oasis', x: 40, z: 50, r: 17, n: 'Bosque Élfico Sombrio', s: 'Elfos e Medusas', lv: [6, 9], tint: '#3a1e6a' }
];
const MMO_WILD = { id: 'ermos', n: 'Ermos da Fronteira', s: 'Goblins e Orcs', lv: [2, 5] };
function zoneAt(x, z) {
  if (!(typeof FR !== 'undefined' && FR.on)) return { id: 'arena', n: curWorld === 1 ? 'Cemitério de Santa Íria' : curWorld === 2 ? 'Mina Funda' : 'Arena dos Desafios', s: 'Onda ' + (wave || 1), lv: [1 + Math.floor((wave || 1) / 2), 2 + Math.floor((wave || 1) / 2)] };
  let best = null, bd = 1e9; for (const Z of MMO_ZONES) { const d = Math.hypot(x - Z.x, z - Z.z) / Z.r; if (d < 1 && d < bd) { bd = d; best = Z; } }
  return best || MMO_WILD;
}

/* ---------- nível dos inimigos ---------- */
{
  const _me = makeEnemy;
  makeEnemy = function (type) {
    const e = _me(type), T = TYPES[type]; e.lv = 1;
    try {
      const p = FR && FR.on ? zoneAt(player.pos.x, player.pos.z) : null;
      if (p && p.id !== 'arena') { e.lv = Math.round(rand(p.lv[0], p.lv[1] + .99) - .49 + (T.lv >= 8 ? 2 : 0)); if (T.boss) e.lv = p.lv[1] + 3; }
      else e.lv = (T.lv || 1) + Math.floor((wave || 1) / 2) + (T.boss ? 3 : 0);
    } catch (err) { }
    e.lv = clamp(e.lv, 1, HERO_MAX + 3); return e;
  };
  /* o nível certo vem da zona onde o inimigo nasceu */
  const _sp = spawnEnemy;
  spawnEnemy = function (type, elite, at) {
    const e = _sp(type, elite, at); if (e && FR && FR.on) { const z = zoneAt(e.root.position.x, e.root.position.z); if (z.lv) { e.lv = Math.round(rand(z.lv[0], z.lv[1] + .99) - .49 + (TYPES[type].lv >= 8 ? 2 : 0)); if (TYPES[type].boss) e.lv = z.lv[1] + 3; if (e.elite) e.lv += 1; } }
    return e;
  };
}
function lvCol(elv) { const d = elv - mmoLv(); return d >= 5 ? '#ff2a1a' : d >= 3 ? '#ff6a1a' : d >= -2 ? '#ffd23a' : d >= -6 ? '#46d45a' : '#9a9a9a'; }

/* ---------- interface ---------- */
function mmoEl(tag, id, html, parent) { const el = document.createElement(tag); if (id) el.id = id; if (html) el.innerHTML = html; (parent || $('hud')).appendChild(el); return el; }
const NPBOX = mmoEl('div', 'mmo-np');
const TF = mmoEl('div', 'mmo-tf', `<div class="tf-p"><img alt=""><b class="tf-lv"></b></div><div class="tf-b"><div class="tf-n"><span></span><em></em></div><div class="tf-hp"><i></i><u></u></div><div class="tf-cast"><i></i><u></u></div></div>`);
const XPB = mmoEl('div', 'mmo-xp', `<i></i><span></span>`);
const PF = mmoEl('div', 'mmo-pf', `<b class="pf-lv"></b><span class="pf-n"></span>`);
const PARTY = mmoEl('div', 'mmo-party');
const CHAT = mmoEl('div', 'mmo-chat', `<nav><button data-f="all" class="on">Geral</button><button data-f="cmb">Combate</button><button data-f="loot">Saque</button></nav><ul></ul><input maxlength="90" placeholder="Enter para conversar com o grupo…">`);
const BAN = mmoEl('div', 'mmo-ban', `<small></small><strong></strong><em></em>`);
const TOASTS = mmoEl('div', 'mmo-toasts');
const INV = mmoEl('div', 'mmo-inv', '', document.body);
const TIP = mmoEl('div', 'mmo-tip', '', document.body);
CHAT.querySelectorAll('nav button').forEach(b => b.addEventListener('click', () => { MMO.logF = b.dataset.f; CHAT.querySelectorAll('nav button').forEach(x => x.classList.toggle('on', x === b)); mmoRenderLog(); }));
MMO.log = [];
function mmoLog(text, kind = 'sys', col) {
  MMO.log.push({ t: performance.now(), text, kind, col }); if (MMO.log.length > 80) MMO.log.shift(); mmoRenderLog();
}
function mmoRenderLog() {
  const f = MMO.logF, L = MMO.log.filter(l => f === 'all' ? l.kind !== 'cmb' || l.big : f === 'cmb' ? l.kind === 'cmb' || l.kind === 'xp' : l.kind === 'loot').slice(-9);
  CHAT.querySelector('ul').innerHTML = L.map(l => `<li class="k-${l.kind}" data-t="${l.t}"${l.col ? ` style="--c:${l.col}"` : ''}>${l.text}</li>`).join('');
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* faixa central: zona, subida de nível */
function mmoBanner(small, big, sub, col = '#f1d48a', dur = 3.2) {
  BAN.querySelector('small').textContent = small; BAN.querySelector('strong').textContent = big; BAN.querySelector('em').textContent = sub || '';
  BAN.style.setProperty('--c', col); BAN.classList.remove('on'); void BAN.offsetWidth; BAN.classList.add('on'); MMO.banT = dur; BAN.style.animationDuration = dur + 's';
}
function mmoToast(html, col) { const d = document.createElement('div'); d.className = 'mt'; d.style.setProperty('--c', col || '#f1e4c8'); d.innerHTML = html; TOASTS.appendChild(d); setTimeout(() => d.remove(), 4200); while (TOASTS.children.length > 4) TOASTS.firstChild.remove(); }

/* ---------- retratos 3D dos monstros (renderizados uma vez por tipo) ---------- */
function mmoPortrait(type) {
  if (MMO.port[type] !== undefined) return MMO.port[type];
  MMO.port[type] = ''; const T = TYPES[type]; if (!T || !T.file || !assets || !assets[T.file]) return '';
  try {
    const A = assets[T.file], r = SkeletonUtils.clone(A.root), sc = new THREE.Scene();
    sc.add(new THREE.HemisphereLight('#fff4e0', '#3a2a20', 2.2)); const dl = new THREE.DirectionalLight('#ffe2b8', 3.2); dl.position.set(1.2, 2, 2.5); sc.add(dl);
    const bl = new THREE.DirectionalLight('#8ab0ff', 1.4); bl.position.set(-2, 1, -1); sc.add(bl); sc.add(r); r.updateMatrixWorld(true);
    const hd = (r.getObjectByName('Head') || r).getWorldPosition(new V3()); const bull = LOOKS[T.file] && LOOKS[T.file].fx && LOOKS[T.file].fx.bull;
    const cam = new THREE.PerspectiveCamera(30, 1, .01, 20); cam.position.set(hd.x + .12, hd.y + .03, hd.z + (bull ? .95 : .7)); cam.lookAt(hd.x, hd.y - (bull ? .0 : .02), hd.z);
    const S2 = 96, rt = new THREE.WebGLRenderTarget(S2, S2, { samples: 4 }); const prev = renderer.getRenderTarget(), bg = new THREE.Color('#2a1c14'); sc.background = bg;
    renderer.setRenderTarget(rt); renderer.render(sc, cam); const px = new Uint8Array(S2 * S2 * 4); renderer.readRenderTargetPixels(rt, 0, 0, S2, S2, px); renderer.setRenderTarget(prev); rt.dispose();
    const cv = document.createElement('canvas'); cv.width = cv.height = S2; const x = cv.getContext('2d'), im = x.createImageData(S2, S2);
    /* o alvo de renderização sai linear: corrige para sRGB e desvira na vertical */
    for (let j = 0; j < S2; j++) for (let i = 0; i < S2; i++) { const a = ((S2 - 1 - j) * S2 + i) * 4, b = (j * S2 + i) * 4; for (let c = 0; c < 3; c++) im.data[b + c] = Math.round(255 * Math.pow(px[a + c] / 255, 1 / 2.2)); im.data[b + 3] = 255; }
    x.putImageData(im, 0, 0); MMO.port[type] = cv.toDataURL('image/jpeg', .85);
  } catch (err) { console.warn('retrato', type, err); }
  return MMO.port[type];
}

/* ---------- placas de nome ---------- */
const _np = new V3();
function npGet(i) { let d = MMO.np[i]; if (!d) { d = document.createElement('div'); d.className = 'np'; d.innerHTML = '<span class="n"><b></b><em></em></span><span class="h"><i></i></span>'; NPBOX.appendChild(d); MMO.np[i] = d; d._n = d.querySelector('b'); d._l = d.querySelector('em'); d._h = d.querySelector('i'); } return d; }
function mmoPlates() {
  let n = 0; const W = innerWidth, Hh = innerHeight, cp = camera.position;
  const list = [];
  for (const e of enemies) {
    if (e.dead || !e.root.visible) continue; const d = Math.hypot(e.root.position.x - cp.x, e.root.position.z - cp.z);
    const show = e === MMO.tgt || d < 30 || (e.T.boss && d < 60); if (!show) continue; list.push([e, d]);
  }
  for (const rp of remotes) if (!rp.dead && rp.H) list.push([rp, Math.hypot(rp.pos.x - cp.x, rp.pos.z - cp.z), 1]);
  for (const [e, d, isP] of list) {
    if (isP) _np.copy(e.pos).setY(e.pos.y + 2.75); else _np.set(e.root.position.x, Math.max(0, e.root.position.y) + (e.T.chest * (e.cm || 1)) * 1.55 + .45, e.root.position.z);
    _np.project(camera); if (_np.z > 1 || _np.x < -1.1 || _np.x > 1.1 || _np.y < -1.1 || _np.y > 1.1) continue;
    const el = npGet(n++), k = clamp(1.25 - d / 40, .55, 1.15);
    el.style.transform = `translate(${(_np.x * .5 + .5) * W}px,${(-_np.y * .5 + .5) * Hh}px) translate(-50%,-100%) scale(${k.toFixed(2)})`;
    if (isP) { if (el.className !== 'np pl') el.className = 'np pl'; if (el._nm !== e.name) { el._nm = e.name; el._n.textContent = e.name; el._lt = ''; el._l.textContent = ''; } const pw = (e.hp / (e.maxHp || 100) * 100).toFixed(0) + '%'; if (el._w !== pw) { el._w = pw; el._h.style.width = pw; } if (el._d !== 1) { el._d = 1; el.style.display = ''; } continue; }
    const cls = 'np' + (e === MMO.tgt ? ' tg' : '') + (e.elite ? ' el' : '') + (e.T.boss ? ' bs' : '') + (e.st === 'spawn' ? ' sp' : '');
    if (el.className !== cls) el.className = cls;
    const nm = e.T.name || e.type; if (el._nm !== nm) { el._nm = nm; el._n.textContent = nm; }
    const lt = e.T.boss ? '☠' : String(e.lv || 1); if (el._lt !== lt) { el._lt = lt; el._l.textContent = lt; el._l.style.color = e.T.boss ? '#ff3a2a' : lvCol(e.lv || 1); }
    { const hw = clamp(e.hp / e.maxHp * 100, 0, 100).toFixed(1) + '%'; if (el._w !== hw) { el._w = hw; el._h.style.width = hw; } } if (el._d !== 1) { el._d = 1; el.style.display = ''; }
  }
  for (let i = n; i < MMO.np.length; i++) { const d = MMO.np[i]; if (d._d !== 0) { d._d = 0; d.style.display = 'none'; } }
}

/* ---------- alvo ---------- */
function mmoSetTgt(e) {
  if (e === MMO.tgt) return; MMO.tgt = e || null; if (e) { samp('select', .35, 1.1); const p = mmoPortrait(e.type); TF.querySelector('img').src = p || ''; TF.classList.toggle('np-port', !p); }
}
function mmoTab() {
  const f = camDir.clone().setY(0).normalize(), c = [];
  for (const e of enemies) { if (!alive(e) || !e.root.visible) continue; const dx = e.root.position.x - player.pos.x, dz = e.root.position.z - player.pos.z, d = Math.hypot(dx, dz); if (d > 40) continue; const cos = (dx * f.x + dz * f.z) / (d || 1); if (cos < .35) continue; c.push({ e, s: d * (1.6 - cos) }); }
  c.sort((a, b) => a.s - b.s); if (!c.length) { mmoSetTgt(null); return; }
  const i = c.findIndex(o => o.e === MMO.tgt); mmoSetTgt(c[(i + 1) % c.length].e);
}
const RING = (() => {
  const g = new THREE.RingGeometry(.86, 1, 48).rotateX(-Math.PI / 2), m = new THREE.MeshBasicMaterial({ color: HDR(2.2, .35, .2), transparent: true, opacity: .8, depthWrite: false, side: THREE.DoubleSide });
  const r = new THREE.Mesh(g, m); r.renderOrder = 3; r.visible = false; r.userData.noBake = true;
  const tick = new THREE.Mesh(new THREE.RingGeometry(.7, .82, 4, 1, 0, .5).rotateX(-Math.PI / 2), m); for (let i = 0; i < 4; i++) { const t = tick.clone(); t.rotation.y = i * Math.PI / 2; r.add(t); }
  scene.add(r); return r;
})();
const CASTN = e => e.st === 'shoot' ? (e.T.arrow ? 'Flecha Sombria' : e.T.petrify ? 'Olhar Petrificante' : e.T.ranged === 'orb' ? 'Orbe Profano' : e.T.ranged === 'dyn' ? 'Dinamite' : 'Disparo') : e.st === 'prep' ? 'Investida' : e.st === 'cast' ? 'Invocação Sombria' : e.st === 'taunt' ? 'Grito de Guerra' : e.st === 'spin' ? 'Redemoinho' : e.st === 'slam' ? 'Golpe Sísmico' : '';
function tfQ() { return TF._q || (TF._q = { nm: TF.querySelector('.tf-n span'), em: TF.querySelector('.tf-n em'), lv: TF.querySelector('.tf-lv'), hp: TF.querySelector('.tf-hp i'), hu: TF.querySelector('.tf-hp u'), cb: TF.querySelector('.tf-cast'), ci: TF.querySelector('.tf-cast i'), cu: TF.querySelector('.tf-cast u'), v: {} }); }
function tfSet(Q, k, el, prop, val) { if (Q.v[k] === val || !el) return; Q.v[k] = val; if (prop === 't') el.textContent = val; else el.style[prop] = val; }
function mmoTF() {
  const e = MMO.tgt; if (e && (e.dead || Math.hypot(e.root.position.x - player.pos.x, e.root.position.z - player.pos.z) > 50)) mmoSetTgt(null);
  const t = MMO.tgt, Q = tfQ(); if (Q.v.on !== !!t) { Q.v.on = !!t; TF.classList.toggle('on', !!t); } RING.visible = !!t;
  if (!t) return;
  tfSet(Q, 'nm', Q.nm, 't', t.T.name || t.type); tfSet(Q, 'nmc', Q.nm, 'color', t.T.boss ? '#ff6a4a' : t.elite ? '#ffd27a' : '#f1e4c8');
  tfSet(Q, 'em', Q.em, 't', t.T.boss ? 'Chefe' : t.elite ? 'Elite · ' + (ELITE[t.elite] ? ELITE[t.elite].n || '' : '') : '');
  tfSet(Q, 'lv', Q.lv, 't', String(t.T.boss ? '☠' : t.lv || 1)); tfSet(Q, 'lvc', Q.lv, 'color', t.T.boss ? '#ff3a2a' : lvCol(t.lv || 1));
  const hp = Math.max(0, t.hp); tfSet(Q, 'hp', Q.hp, 'width', (hp / t.maxHp * 100).toFixed(1) + '%'); tfSet(Q, 'hu', Q.hu, 't', `${Math.ceil(hp)} / ${t.maxHp}  (${Math.ceil(hp / t.maxHp * 100)}%)`);
  const cn = CASTN(t); if (Q.v.cb !== !!cn) { Q.v.cb = !!cn; if (Q.cb) Q.cb.classList.toggle('on', !!cn); }
  if (cn) { if (t._castSt !== t.st) { t._castSt = t.st; t._castMax = Math.max(.2, t.stT || 1); } tfSet(Q, 'ci', Q.ci, 'width', (clamp(1 - (t.stT || 0) / t._castMax, 0, 1) * 100).toFixed(0) + '%'); tfSet(Q, 'cu', Q.cu, 't', cn); } else t._castSt = null;
  RING.position.set(t.root.position.x, .07, t.root.position.z); RING.scale.setScalar((t.T.rad || .7) * (t.cm || 1) * 1.25); RING.rotation.y += .02;
  /* a barra do chefe é conferida no máximo duas vezes por segundo (getComputedStyle força recálculo de estilo) */
  const now = performance.now(); if (!(now - (MMO._bbT || 0) < 500)) { MMO._bbT = now; MMO._bb = !!(boss && !boss.dead && $('bossbar') && getComputedStyle($('bossbar')).display !== 'none'); }
  if (Q.v.low !== MMO._bb) { Q.v.low = MMO._bb; TF.classList.toggle('low', MMO._bb); }
}
/* ao atacar mirando um inimigo, ele vira o alvo; com alvo escolhido, a mira puxa levemente para ele */
{
  const _ca = computeAim;
  computeAim = function () {
    _ca();
    const t = MMO.tgt; if (!t || !alive(t) || aim.enemy || state !== 'play') return;
    const c = chest(t), o = camera.position, d = c.clone().sub(o), L = d.length(); if (L > 45) return; d.divideScalar(L);
    if (d.dot(camDir) > Math.cos(.16)) { aim.enemy = t; aim.point.copy(c); }
  };
  const _da = doAct;
  doAct = function (k, a) { if ((k === 'atk' || k === 'cast' || k === 'ws') && aim.enemy && aim.enemy !== MMO.tgt) mmoSetTgt(aim.enemy); return _da(k, a); };
}

/* ---------- dano, XP, nível ---------- */
function mmoStats() {
  const st = { atk: 0, hp: 0, crit: 0, cdr: 0 }; for (const s in MMO.d.eq) { const it = MMO.d.eq[s]; if (it) for (const k in it.st) st[k] = (st[k] || 0) + it.st[k]; }
  const L = mmoLv(); st.lvAtk = (L - 1) * 3; st.lvHp = Math.round((L - 1) * HEROES[heroKey].hp * .05); return st;
}
function mmoApply() {
  const st = mmoStats(), A = MMO.app, hp = st.hp + st.lvHp, crit = st.crit / 100, cdr = Math.min(.4, st.cdr / 100);
  if (typeof S === 'object') { S.crit = (S.crit || 0) - A.crit + crit; S.cdMul = (S.cdMul || 1) / (1 - A.cdr) * (1 - cdr); }
  const dh = hp - A.hp; player.maxHp += dh; if (dh > 0) player.hp += dh; player.hp = Math.min(player.hp, player.maxHp);
  MMO.app = { crit, cdr, hp }; MMO.atkMul = 1 + (st.atk + st.lvAtk) / 100;
}
{
  const _rs = reset;
  reset = function () { _rs.apply(this, arguments); MMO.app = { crit: 0, cdr: 0, hp: 0 }; mmoApply(); MMO.loot.forEach(l => scene.remove(l.g)); MMO.loot.length = 0; mmoSetTgt(null); MMO.zone = null; };
  const _hit = hit;
  hit = function (e, amt, col, big) { if (!NET.replay && MMO.atkMul) amt *= MMO.atkMul; return _hit(e, amt, col, big); };
}
function xpFor(e) {
  const d = (e.lv || 1) - mmoLv(); const mod = d <= -8 ? .1 : clamp(1 + d * .12, .3, 1.6);
  return Math.max(1, Math.round((6 + (e.lv || 1) * 4) * mod * (e.elite ? 3 : 1) * (e.T.boss ? 10 : 1)));
}
function mmoXP(x, at) {
  const r0 = heroLvl(heroKey); heroXP[heroKey] = (heroXP[heroKey] || 0) + x; MMO.saveT = Math.max(MMO.saveT, .1);
  const r1 = heroLvl(heroKey); if (at) num(at.clone().setY(at.y + .6), `+${x} XP`, '#c79bff');
  if (r1 > r0) mmoLevelUp(r1);
}
function mmoLevelUp(L) {
  saveKits(); mmoApply(); player.hp = player.maxHp; if (typeof player.mana === 'number') player.mana = 100;
  mmoBanner('Você subiu de nível!', 'Nível ' + L, HEROES[heroKey].n + ' · vida e dano aumentaram', '#ffd27a', 3.6);
  mmoLog(`<b>Parabéns!</b> Você alcançou o <b>nível ${L}</b>.`, 'lvl', '#ffd27a');
  samp('power2', .8, 1); setTimeout(() => samp('power', .5, 1.2), 180);
  /* coluna de luz dourada e anel no chão */
  const p = player.pos.clone(); flashL(p.clone().setY(1.5), [3, 2.2, .8], 30, 12); shock(p.clone().setY(.1), [2.6, 1.9, .7], 4.5, .7, 'ring'); shock(p.clone().setY(1.2), [2.4, 1.8, .7], 2.2, .6, 'sphere', { a: .5, sparks: false });
  const g = new THREE.CylinderGeometry(.9, .9, 12, 32, 1, true); g.translate(0, 6, 0);
  const m = new THREE.MeshBasicMaterial({ map: LVTEX, color: new THREE.Color(.95, .66, .24), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const col = new THREE.Mesh(g, m); col.position.copy(p); col.renderOrder = 7; scene.add(col); MMO.pillar = { m: col, t: 1.8 };
  if (NET.on) bcast({ t: 'chat', n: mmoName(), x: `alcançou o nível ${L}!`, lv: L, sys: 1 });
}
const LVTEX = (() => { const c = document.createElement('canvas'); c.width = 8; c.height = 128; const x = c.getContext('2d'), g = x.createLinearGradient(0, 128, 0, 0); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.35, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 8, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t; })();
{
  const _k = killE;
  killE = function (e) {
    const was = e.dead; _k(e);
    if (was || !e.dead || state !== 'play') return;
    if (MMO.tgt === e) mmoSetTgt(null);
    const d = Math.hypot(e.root.position.x - player.pos.x, e.root.position.z - player.pos.z);
    if (d < 45 && !player.dead) { const x = xpFor(e); mmoXP(x, chest(e)); mmoLog(`${esc(e.T.name || e.type)} morreu. <b>+${x} XP</b>`, 'xp', '#c79bff'); mmoLoot(e); }
  };
}

/* ---------- saque ---------- */
function rollRar(boss) { const W = RAR.map((r, i) => r.w * (boss ? [0, .4, 2.5, 6, 8][i] || 1 : 1)); let t = Math.random() * W.reduce((a, b) => a + b, 0); for (let i = 0; i < W.length; i++) { t -= W[i]; if (t <= 0) return i; } return 0; }
function makeItem(lv, boss) {
  const r = rollRar(boss), [s] = pick(SLOTS), base = s === 'arma' ? pick(SLOT_N.arma[heroKey] || SLOT_N.arma.mage) : pick(SLOT_N[s]);
  const il = Math.max(1, lv + Math.round(rand(-1, 2)) + r * 2), budget = (2 + il * .9) * (1 + r * .45), st = {};
  const keys = s === 'arma' ? ['atk', 'atk', 'crit'] : s === 'anel' || s === 'amuleto' ? ['crit', 'cdr', 'atk', 'hp'] : ['hp', 'hp', 'atk', 'cdr', 'crit'];
  const nst = 1 + Math.min(3, r); for (let i = 0; i < nst; i++) { const k = keys[i % keys.length === i ? i : Math.floor(Math.random() * keys.length)]; const v = k === 'hp' ? budget * 2.2 / nst : k === 'atk' ? budget * .55 / nst : budget * .35 / nst; st[k] = Math.round((st[k] || 0) + Math.max(1, v)); }
  const n = (r >= 2 ? '' : PREF[Math.min(r, 1)] + ' ') + base + (r >= 1 ? ' ' + pick(SUFX) : '');
  return { id: Math.random().toString(36).slice(2, 9), n: r >= 4 ? base + ' ' + pick(SUFX) + ', o Lendário' : n, r, s, il, st, v: Math.round(il * (1 + r * r) * 3) };
}
const LOOT_GEO = { bag: new THREE.SphereGeometry(.26, 12, 9), tie: new THREE.CylinderGeometry(.07, .1, .12, 8), chest: new THREE.BoxGeometry(.62, .38, .42), lid: new THREE.CylinderGeometry(.21, .21, .62, 12, 1, false, 0, Math.PI) };
const LOOT_M = { bag: new THREE.MeshStandardMaterial({ color: '#7a5634', roughness: .9 }), wood: new THREE.MeshStandardMaterial({ color: '#5a3a1e', roughness: .8 }), iron: new THREE.MeshStandardMaterial({ color: '#b08a3a', roughness: .35, metalness: .9 }) };
const BEAM_TEX = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d'); for (let j = 0; j < 128; j++) { const v = j / 127; const g = x.createLinearGradient(0, 0, 64, 0); const a = Math.pow(v, 1.6); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, `rgba(255,255,255,${a})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, j, 64, 1); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t; })();
function mmoLoot(e) {
  const boss = !!e.T.boss, ch = boss ? 1 : e.elite ? .75 : .2; const n = boss ? 2 : 1;
  for (let i = 0; i < n; i++) {
    if (Math.random() > ch) continue; const it = makeItem(e.lv || 1, boss); const p = e.root.position.clone().add(new V3(rand(-1.2, 1.2), 0, rand(-1.2, 1.2)));
    const g = new THREE.Group(); g.position.copy(p);
    if (it.r >= 2) { const b = new THREE.Mesh(LOOT_GEO.chest, LOOT_M.wood); b.position.y = .19; g.add(b); const l = new THREE.Mesh(LOOT_GEO.lid, LOOT_M.wood); l.rotation.z = Math.PI / 2; l.position.y = .38; g.add(l); const band = new THREE.Mesh(new THREE.BoxGeometry(.64, .06, .44), LOOT_M.iron); band.position.y = .3; g.add(band); }
    else { const b = new THREE.Mesh(LOOT_GEO.bag, LOOT_M.bag); b.scale.set(1, .85, 1); b.position.y = .22; g.add(b); const t = new THREE.Mesh(LOOT_GEO.tie, LOOT_M.bag); t.position.y = .46; g.add(t); }
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    if (it.r >= 1) { const c = new THREE.Color(RAR[it.r].c); const bm = new THREE.Mesh(new THREE.CylinderGeometry(.22, .3, 5 + it.r * 1.5, 16, 1, true), new THREE.MeshBasicMaterial({ map: BEAM_TEX, color: new THREE.Color(c.r * .75, c.g * .75, c.b * .75), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); bm.geometry.translate(0, (5 + it.r * 1.5) / 2, 0); bm.rotation.x = Math.PI; bm.position.y = 5 + it.r * 1.5; bm.renderOrder = 6; g.add(bm); g.userData.beam = bm; }
    g.rotation.y = rand(0, 6); scene.add(g); MMO.loot.push({ g, it, t: 120, y0: 0 }); if (it.r >= 3) samp('power', .4, .8);
  }
}
function mmoUpdLoot(dt) {
  for (let i = MMO.loot.length - 1; i >= 0; i--) {
    const L = MMO.loot[i]; L.t -= dt; if (L.g.userData.beam) L.g.userData.beam.material.opacity = .32 + Math.sin(time * 3 + i) * .1;
    const d = Math.hypot(L.g.position.x - player.pos.x, L.g.position.z - player.pos.z);
    if (L.t <= 0) { scene.remove(L.g); MMO.loot.splice(i, 1); continue; }
    if (d < 1.7 && !player.dead) {
      if (MMO.d.bag.length >= 24) { if (!L.full) { L.full = 1; mmoToast('Bolsa cheia! Venda itens na bolsa (tecla I).', '#ff6b6b'); } continue; }
      MMO.d.bag.push(L.it); mmoSave(); scene.remove(L.g); MMO.loot.splice(i, 1); const R = RAR[L.it.r];
      mmoToast(`<span class="ti">${icoSvg(L.it.s, R.c)}</span><span>Você recebeu<br><b style="color:${R.c}">[${esc(L.it.n)}]</b></span>`, R.c);
      mmoLog(`Você recebeu: <b style="color:${R.c}">[${esc(L.it.n)}]</b>`, 'loot'); samp(L.it.r >= 2 ? 'coins' : 'cloth', .55, 1); if (MMO.invOn) mmoRenderInv();
    }
  }
}

/* ---------- bolsa e equipamento (tecla I) ---------- */
function itemTip(it, eqd) {
  const R = RAR[it.r], cur = MMO.d.eq[it.s];
  const lines = Object.entries(it.st).map(([k, v]) => { const c = cur && cur !== it ? v - (cur.st[k] || 0) : 0; return `<li>+${v}${STATN[k][1]} ${STATN[k][0]}${cur && cur !== it && c ? ` <small class="${c > 0 ? 'up' : 'dn'}">(${c > 0 ? '+' : ''}${c})</small>` : ''}</li>`; }).join('');
  return `<b style="color:${R.c}">${esc(it.n)}</b><em>${R.n} · ${SLOTS.find(s => s[0] === it.s)[1]} · Nível de item ${it.il}</em><ul>${lines}</ul><small class="gv">Valor: ${it.v} de ouro</small><small class="hint">${eqd ? 'Clique para guardar na bolsa' : 'Clique: equipar · Clique direito: vender'}</small>`;
}
function mmoRenderInv() {
  const st = mmoStats(), D = HEROES[heroKey], L = mmoLv(), x = heroXP[heroKey] || 0, nx = L < HERO_MAX ? LVL_XP(L + 1) : x;
  const ilv = Object.values(MMO.d.eq).filter(Boolean); const avg = ilv.length ? Math.round(ilv.reduce((a, b) => a + b.il, 0) / ilv.length) : 0;
  const slot = (s, lab) => { const it = MMO.d.eq[s]; return `<button class="sl${it ? ' r' + it.r : ''}" data-eq="${s}" style="--c:${it ? RAR[it.r].c : '#5a4a3a'}">${icoSvg(s, it ? RAR[it.r].c : '#6a5a48')}<small>${lab}</small></button>`; };
  INV.innerHTML = `<div class="iv-w">
  <header><strong>${esc(mmoName())}</strong><span>${D.n} · Nível ${L} · ${x}/${nx} XP</span><button class="x" title="Fechar (I)">✕</button></header>
  <div class="iv-c">
    <section class="doll"><div class="col">${SLOTS.slice(0, 4).map(s => slot(...s)).join('')}</div><div class="pt"><img src="img/ui/c-${heroKey}.jpg" alt="" onerror="this.style.display='none'"><p>Poder de item <b>${avg}</b></p></div><div class="col">${SLOTS.slice(4).map(s => slot(...s)).join('')}</div></section>
    <section class="bag"><h4>Bolsa <small>${MMO.d.bag.length}/24</small></h4><div class="grid">${Array.from({ length: 24 }, (_, i) => { const it = MMO.d.bag[i]; return it ? `<button class="it r${it.r}" data-bag="${i}" style="--c:${RAR[it.r].c}">${icoSvg(it.s, RAR[it.r].c)}<i>${it.il}</i></button>` : '<span class="it"></span>'; }).join('')}</div>
    <div class="gold">● ${MMO.d.gold} de ouro</div></section>
    <section class="st"><h4>Atributos</h4><ul>
      <li><span>Vida máxima</span><b>${Math.round(player.maxHp || D.hp)}</b></li><li><span>Dano</span><b>+${st.atk + st.lvAtk}%</b></li>
      <li><span>Crítico</span><b>${Math.round((S.crit || 0) * 100)}%</b></li><li><span>Recarga</span><b>−${Math.min(40, st.cdr)}%</b></li></ul>
      <p class="hint">Saque cai dos monstros: <span style="color:${RAR[1].c}">Incomum</span>, <span style="color:${RAR[2].c}">Raro</span>, <span style="color:${RAR[3].c}">Épico</span> e <span style="color:${RAR[4].c}">Lendário</span> brilham com uma coluna de luz.</p></section>
  </div></div>`;
  INV.querySelector('.x').onclick = () => mmoInv(false);
  INV.querySelectorAll('[data-bag]').forEach(b => {
    const i = +b.dataset.bag, it = MMO.d.bag[i];
    b.onmouseenter = ev => mmoTipShow(itemTip(it), ev); b.onmousemove = mmoTipMove; b.onmouseleave = () => TIP.classList.remove('on');
    b.onclick = () => { const old = MMO.d.eq[it.s]; MMO.d.eq[it.s] = it; MMO.d.bag.splice(i, 1); if (old) MMO.d.bag.push(old); mmoApply(); mmoSave(); samp('cloth', .5, 1.1); TIP.classList.remove('on'); mmoRenderInv(); mmoLog(`Equipado: <b style="color:${RAR[it.r].c}">[${esc(it.n)}]</b>`, 'loot'); };
    b.oncontextmenu = ev => { ev.preventDefault(); MMO.d.bag.splice(i, 1); MMO.d.gold += it.v; mmoSave(); samp('coins', .6, 1); TIP.classList.remove('on'); mmoRenderInv(); mmoLog(`Vendido: [${esc(it.n)}] por ${it.v} de ouro`, 'loot', '#e8c870'); };
  });
  INV.querySelectorAll('[data-eq]').forEach(b => {
    const s = b.dataset.eq, it = MMO.d.eq[s]; if (!it) return;
    b.onmouseenter = ev => mmoTipShow(itemTip(it, true), ev); b.onmousemove = mmoTipMove; b.onmouseleave = () => TIP.classList.remove('on');
    b.onclick = () => { if (MMO.d.bag.length >= 24) return; MMO.d.bag.push(it); delete MMO.d.eq[s]; mmoApply(); mmoSave(); TIP.classList.remove('on'); mmoRenderInv(); };
  });
}
function mmoTipShow(html, ev) { TIP.innerHTML = html; TIP.classList.add('on'); mmoTipMove(ev); }
function mmoTipMove(ev) { TIP.style.left = Math.min(innerWidth - 280, ev.clientX + 16) + 'px'; TIP.style.top = Math.min(innerHeight - 200, ev.clientY + 12) + 'px'; }
function mmoInv(on) {
  MMO.invOn = on ?? !MMO.invOn; INV.classList.toggle('on', MMO.invOn); TIP.classList.remove('on');
  if (MMO.invOn) { mmoRenderInv(); lockGrace = performance.now() + 1e9; firing = false; aiming = false; try { document.exitPointerLock(); } catch (e) { } samp('open', .5, 1); }
  else { lockGrace = performance.now(); if (state === 'play') lock(); samp('back', .4, 1); }
}

/* ---------- bate-papo ---------- */
const CHIN = CHAT.querySelector('input');
function mmoChat(on) {
  MMO.chatOn = on; CHAT.classList.toggle('typing', on);
  if (on) { lockGrace = performance.now() + 1e9; keys.clear(); firing = false; try { document.exitPointerLock(); } catch (e) { } CHIN.value = ''; setTimeout(() => CHIN.focus(), 0); }
  else { CHIN.blur(); lockGrace = performance.now(); if (state === 'play') lock(); }
}
CHIN.addEventListener('keydown', ev => {
  ev.stopPropagation();
  if (ev.key === 'Enter') { const t = CHIN.value.trim().slice(0, 90); if (t) { mmoLog(`<b class="who">[${esc(mmoName())}]</b> ${esc(t)}`, 'chat', HEROES[heroKey].col); if (NET.on) bcast({ t: 'chat', n: mmoName(), x: t, c: HEROES[heroKey].col }); } mmoChat(false); }
  else if (ev.key === 'Escape') mmoChat(false);
});
CHIN.addEventListener('keyup', ev => ev.stopPropagation());
/* mensagens do grupo chegam pela mesma conexão do jogo */
function mmoGotChat(m) {
  const n = esc(String(m.n || 'Jogador').slice(0, 14)), x = esc(String(m.x || '').slice(0, 90)), c = /^#[0-9a-f]{6}$/i.test(m.c || '') ? m.c : '#8dc8ff';
  if (m.sys) mmoLog(`<b>${n}</b> ${x}`, 'lvl', '#ffd27a'); else mmoLog(`<b class="who">[Grupo] ${n}:</b> ${x}`, 'chat', c);
}
{
  /* o anfitrião repassa a mensagem para os outros; quem recebe mostra no registro */
  const _oh = onHostMsg;
  onHostMsg = function (pid, m) { if (m && m.t === 'chat') { mmoGotChat(m); bcast(m, pid); return; } return _oh(pid, m); };
  const _og = onGuestMsg;
  onGuestMsg = function (m) { if (m && m.t === 'chat') { mmoGotChat(m); return; } return _og(m); };
}

/* ---------- quadros do grupo ---------- */
function mmoParty() {
  if (!NET.on || !remotes.length) { if (PARTY.innerHTML) PARTY.innerHTML = ''; return; }
  const h = remotes.map(rp => { const r = NET.roster.find(p => p.pid === rp.pid) || {}; const D = HEROES[rp.hero] || HEROES.mage; return `<div class="pm${rp.dead ? ' dead' : ''}" style="--c:${D.col}"><b>${r.lv || 1}</b><span>${esc(rp.name || r.name || 'Jogador')}</span><i><u style="width:${clamp(rp.hp / (rp.maxHp || 100) * 100, 0, 100).toFixed(0)}%"></u></i></div>`; }).join('');
  if (PARTY._h !== h) { PARTY._h = h; PARTY.innerHTML = h; }
}

/* ---------- zona atual ---------- */
function mmoZone() {
  const Z = zoneAt(player.pos.x, player.pos.z); if (MMO.zone && MMO.zone.id === Z.id) return;
  const first = !MMO.zone; MMO.zone = Z;
  mmoBanner(Z.safe ? 'Santuário' : 'Nível ' + (Z.lv[0] === Z.lv[1] ? Z.lv[0] : Z.lv[0] + '–' + Z.lv[1]), Z.n, Z.s, Z.safe ? '#9fe08a' : '#f1d48a', first ? 3.6 : 3);
  mmoLog(`Você entrou em: <b>${esc(Z.n)}</b>`, 'zone', '#f1d48a'); if (typeof ambZone === 'function') ambZone(Z);
}

/* ---------- por quadro ---------- */
function mmoFrame(dt) {
  if (state !== 'play' && state !== 'pause') { NPBOX.style.display = 'none'; return; } NPBOX.style.display = '';
  mmoPlates(); mmoTF(); mmoUpdLoot(dt); mmoParty();
  if (state === 'play') mmoZone();
  const L = mmoLv(), x = heroXP[heroKey] || 0, a = LVL_XP(L), b = L < HERO_MAX ? LVL_XP(L + 1) : x + 1, pct = clamp((x - a) / (b - a) * 100, 0, 100);
  const t = `Nível ${L} · ${x - a} / ${b - a} XP`; if (XPB._t !== t) { XPB._t = t; XPB.querySelector('span').textContent = t; XPB.querySelector('i').style.width = pct.toFixed(1) + '%'; }
  const pn = `${mmoName()}`; if (PF._n !== pn + L) { PF._n = pn + L; PF.querySelector('.pf-n').textContent = pn; PF.querySelector('.pf-lv').textContent = L; }
  if (MMO.pillar) { const P = MMO.pillar; P.t -= dt; P.m.material.opacity = clamp(P.t / 1.2, 0, 1) * .55; P.m.scale.set(1 + (1.8 - P.t) * .3, 1, 1 + (1.8 - P.t) * .3); P.m.position.copy(player.pos); if (P.t <= 0) { scene.remove(P.m); P.m.geometry.dispose(); P.m.material.dispose(); MMO.pillar = null; } }
  if (MMO.saveT > 0) { MMO.saveT -= dt; if (MMO.saveT <= 0) saveKits(); }
  /* linhas antigas do registro ficam translúcidas */
  const now = performance.now(); if (!MMO._lf || now - MMO._lf > 500) { MMO._lf = now; CHAT.querySelectorAll('li').forEach(li => li.classList.toggle('old', now - +li.dataset.t > 14000)); }
}
{
  const _st = step;
  step = function (t) { const r = _st(t); const d = clamp(time - (MMO.lt ?? time), 0, .05); MMO.lt = time; try { mmoFrame(d); } catch (err) { console.error(err); } return r; };
}

/* ---------- teclas ---------- */
addEventListener('keydown', ev => {
  if (MMO.chatOn) return; const k = ev.key.toLowerCase();
  if (state === 'play' && !NET.paused) {
    if (k === 'tab') { ev.preventDefault(); mmoTab(); }
    else if (k === 'i') mmoInv();
    else if (k === 'enter' && !(typeof tut !== 'undefined' && tut.on) && !document.querySelector('#exdlg.on')) { ev.preventDefault(); mmoChat(true); }
    else if (k === 'escape' && MMO.invOn) mmoInv(false);
  }
}, true);
{
  /* trocar de herói troca a ficha (bolsa e equipamento são de cada herói) */
  const _sh = setupHero;
  setupHero = function (k) { const r = _sh(k); mmoLoad(); return r; };
  const _p = pause;
  pause = function () { if (MMO.invOn || MMO.chatOn) return; return _p(); };
}
mmoLog('Bem-vindo a <b>Poeira Arcana</b>. <b>Tab</b> escolhe o alvo, <b>I</b> abre a bolsa, <b>Enter</b> conversa com o grupo.', 'sys', '#e8d9b8');
