/* Poeira Arcana — Relíquias (itens passivos que elites e chefes deixam cair), clima e iluminação.
   Cada jogador recebe as próprias relíquias. O clima é sorteado por quem roda a partida e vale para todos.
   Script clássico: compartilha o escopo global com os demais arquivos de js/ (ordem definida em js/boot.js). */
const RELICS = [
  { id: 'espora', n: 'Espora de Prata', d: 'A esquiva deixa um rastro de fogo', f: () => S.dodgeFire = 1 },
  { id: 'ampulheta', n: 'Ampulheta Rachada', d: 'Poderes recarregam 12% mais rápido', f: () => S.cdMul *= .88 },
  { id: 'coracao', n: 'Coração de Brasa', d: '+30 de vida máxima', f: () => { player.maxHp += 30; player.hp += 30; } },
  { id: 'lente', n: 'Lente Partida', d: 'Disparos básicos têm 20% de chance de sair triplos', only: ['mage', 'rogue'], f: () => S.splitShot = (S.splitShot || 0) + .2 },
  { id: 'dente', n: 'Dente de Vampiro', d: 'Cada abate cura 2 de vida', f: () => S.vamp++ },
  { id: 'olho', n: 'Olho do Xerife', d: 'Ataques básicos têm 15% de chance de causar dano dobrado', f: () => S.crit = (S.crit || 0) + .15 },
  { id: 'frasco', n: 'Frasco Instável', d: 'Poças de Ácido e Piche 30% maiores', f: () => { S.acidSize += .3; S.tarSize += .3; } },
  { id: 'sino', n: 'Sino Fantasma', d: 'Ao levar dano, 30% de chance de sumir na fumaça por 1,5 s', f: () => S.ghostBell = 1 },
  { id: 'bussola', n: 'Bússola Arcana', d: 'O Supergolpe carrega 30% mais rápido', f: () => S.ultGain = (S.ultGain || 1) * 1.3 },
  { id: 'pedra', n: 'Pedra de Raio', d: 'O Trovão salta em mais 2 inimigos', f: () => S.chain += 2 },
  { id: 'lagrima', n: 'Lágrima de Gelo', d: 'O congelamento dura 1 s a mais', f: () => S.freezeBonus += 1 },
  { id: 'ferradura', n: 'Ferradura da Sorte', d: '+40% de almas nesta partida', f: () => S.soulMul = (S.soulMul || 1) * 1.4 },
  { id: 'pena', n: 'Pena de Abutre', d: 'Pulo duplo', f: () => S.dblJump = 1 },
  { id: 'elo', n: 'Elo Partido', d: 'Sinergias causam 25% a mais de dano', f: () => S.comboDmg += .25 }
];
let relics = [];
const relicPicks = [];
function relicPool() { return RELICS.filter(r => !relics.includes(r.id) && (!r.only || r.only.includes(heroKey))); }
function dropRelic(p) {
  if (!relicPool().length || relicPicks.length >= 4) return;
  const g = new THREE.Group(); g.position.set(p.x, 0, p.z);
  const box = new THREE.Group(); g.add(box); mk(new THREE.BoxGeometry(.8, .45, .55), toon('#8a4a2a'), box, 0, .25, 0, { ol: .03 }); mk(new THREE.BoxGeometry(.84, .2, .59), toon('#ffd27a', { rim: .8 }), box, 0, .55, 0, { ol: .03 });
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(.18), new THREE.MeshBasicMaterial({ color: HDR(3, 2.2, .8) })); gem.position.y = .95; box.add(gem);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.35, .35, 9, 12, 1, true), new THREE.MeshBasicMaterial({ color: HDR(1.4, 1, .35), transparent: true, opacity: .35, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); beam.position.y = 4.5; g.add(beam);
  const gl = glowSprite([2.4, 1.8, .6], 2.6); gl.position.y = .9; g.add(gl); scene.add(g);
  relicPicks.push({ g, box, gem, beam, t: 30 }); burst(add, p.clone().setY(1), 24, C.gold, 5, .35, .6, { up: 3, tile: 1 }); samp('power', .5);
}
function updRelics(dt) {
  for (let i = relicPicks.length - 1; i >= 0; i--) {
    const r = relicPicks[i]; r.t -= dt; r.box.position.y = .15 + Math.sin(time * 3) * .12; r.box.rotation.y += dt; r.beam.material.opacity = (.25 + Math.sin(time * 4) * .1) * Math.min(1, r.t / 2);
    if (state === 'play' && !player.dead && Math.hypot(r.g.position.x - player.pos.x, r.g.position.z - player.pos.z) < 1.6) { pickRelic(r.g.position.clone()); r.t = 0; }
    if (r.t <= 0) { scene.remove(r.g); relicPicks.splice(i, 1); }
  }
}
function pickRelic(p) {
  const pool = relicPool(); if (!pool.length) return; const R = pick(pool); relics.push(R.id); R.f();
  pop('combo', R.n, '#ffd27a'); num(p.clone().setY(2.4), R.d, '#ffe9b0', true); burst(add, p.clone().setY(1), 50, C.gold, 7, .4, .7, { up: 3, tile: 1 }); shock(p.clone().setY(.2), C.gold, 3, .4, 'ring'); samp('power2', .6); sfx('combo');
  renderDons(); if (NET.on) bcast({ t: 'S', pid: NET.id, S });
}
function resetRelics() { relics = []; for (const r of relicPicks) scene.remove(r.g); relicPicks.length = 0; }
const relicChips = () => relics.map(id => { const R = RELICS.find(r => r.id === id); return R ? `<span class="don rel" style="--c:#ffd27a" title="${R.d}">${R.n}</span>` : ''; }).join('');

/* ---------- clima ---------- */
const WX = {
  rain: { n: 'Chuva', d: 'Tudo molhado: Trovão +50% e salta em mais 2, Brasa −30%', col: '#8fc8ff', fog: '#4a5a78', k: .6, near: .6, far: .6, hemi: .75, sun: .45 },
  sand: { n: 'Tempestade de areia', d: 'Pouca visão, tornados 40% maiores, tiros inimigos desviam', col: '#ffcf8a', fog: '#d49a5a', k: .85, near: .15, far: .35, hemi: .9, sun: .7 },
  blood: { n: 'Lua de sangue', d: 'O dobro de elites e de almas, inimigos mais rápidos', col: '#ff6b6b', fog: '#5a0f1e', k: .7, near: .8, far: .8, hemi: .85, sun: .8, sky: '#ff4a4a', sunc: '#ff5040', rim: '#ff7070' }
};
let weather = null, wxT = 0;
function setWeather(k, send = true) {
  weather = WX[k] ? k : null; const el = $('wxb');
  if (el) { el.classList.toggle('hide', !weather); if (weather) { el.innerHTML = `<b style="color:${WX[k].col}">${WX[k].n}</b> · ${WX[k].d}`; } }
  if (weather) { pop('combo', WX[k].n, WX[k].col); sfx('wave'); }
  if (send && NET.host) bcast({ t: 'wx', k: weather });
}
function wxMod(cat) { if (weather !== 'rain') return 1; return cat === 'volt' ? 1.5 : cat === 'fire' ? .7 : 1; }
function rollWeather() {
  if (NET.guest) return; if (wave < 3 || Math.random() > .35) { if (weather) setWeather(null); return; }
  const opts2 = curWorld === 1 ? ['rain', 'rain', 'blood'] : curWorld === 2 ? ['blood', 'sand', 'rain'] : ['sand', 'sand', 'rain', 'blood']; setWeather(pick(opts2));
}
let rainLines = null;
function rainFx(dt) {
  if (!rainLines) {
    const n = 900, g = new THREE.BufferGeometry(), pos = new Float32Array(n * 6); for (let i = 0; i < n; i++) { const x = rand(-25, 25), y = rand(0, 22), z = rand(-25, 25); pos.set([x, y, z, x - .05, y + .9, z - .05], i * 6); }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); rainLines = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: HDR(.7, .85, 1.3), transparent: true, opacity: .45, fog: false })); rainLines.frustumCulled = false; scene.add(rainLines);
  }
  rainLines.visible = weather === 'rain'; if (!rainLines.visible) return;
  const a = rainLines.geometry.attributes.position, c = camera.position;
  for (let i = 0; i < a.count; i += 2) { let y = a.getY(i) - dt * 26; let x = a.getX(i), z = a.getZ(i); if (y < 0 || Math.abs(x - c.x) > 26 || Math.abs(z - c.z) > 26) { if (y < 0 && Math.random() < .08) add.emit(x, .05, z, 0, .6, 0, [.8, .9, 1.2], .12, .2, { tile: 1, a: .6 }); x = c.x + rand(-25, 25); z = c.z + rand(-25, 25); y = rand(14, 22); } a.setXYZ(i, x, y, z); a.setXYZ(i + 1, x - .05, y + .9, z - .05); }
  a.needsUpdate = true;
}
/* ---------- iluminação: preset do mundo (ou da região da Fronteira) + clima, com transição suave ---------- */
const _c1 = new THREE.Color(), _c2 = new THREE.Color();
function updLights(dt) {
  const L = window.frLightBase && window.FR && FR.on ? frLightBase() : LIGHTS[curWorld]; if (!L) return; const W = weather ? WX[weather] : null, k = 1 - Math.exp(-dt * 2.5);
  _c1.setHex(L.hemi[0]); if (W && W.sky) _c1.lerp(_c2.set(W.sky), .5); hemi.color.lerp(_c1, k); hemi.groundColor.lerp(_c2.setHex(L.hemi[1]), k);
  hemi.intensity += (L.hemi[2] * (W ? W.hemi : 1) - hemi.intensity) * k;
  _c1.setHex(L.sun[0]); if (W && W.sunc) _c1.lerp(_c2.set(W.sunc), .6); sun.color.lerp(_c1, k); sun.intensity += (L.sun[1] * (W ? W.sun : 1) - sun.intensity) * k;
  lightDir = lightDir.clone().lerp(L.dir, k).normalize();
  _c1.set(L.fog[0]); if (W) _c1.lerp(_c2.set(W.fog), W.k); scene.fog.color.lerp(_c1, k);
  if (scene.fog.isFogExp2) { const d = (L.fog[3] || 1.8 / L.fog[2]) / (W ? Math.max(.2, W.far) : 1); scene.fog.density += (d - scene.fog.density) * k; }
  else { scene.fog.near += (L.fog[1] * (W ? W.near : 1) - scene.fog.near) * k; scene.fog.far += (L.fog[2] * (W ? W.far : 1) - scene.fog.far) * k; }
  _c1.set(L.rim); if (W && W.rim) _c1.lerp(_c2.set(W.rim), .6); RIM.value.lerp(_c1, k);
  bloom.strength += (L.bloom[0] - bloom.strength) * k; bloom.threshold += (L.bloom[1] - bloom.threshold) * k;
}
function updWeather(dt) {
  rainFx(dt);
  if (weather === 'sand' && Math.random() < dt * 40) { const c = player.pos; smoke.emit(c.x + rand(-20, 20), rand(.3, 5), c.z + rand(-20, 20), rand(6, 10), rand(-.2, .3), rand(1, 3), [1, .78, .5], rand(.6, 1.4), rand(1.5, 2.5), { dr: 0, a: .35, tile: 2, grow: 1.6 }); }
  if (weather === 'blood' && Math.random() < dt * 6) { const c = player.pos; add.emit(c.x + rand(-18, 18), rand(.3, 3), c.z + rand(-18, 18), 0, rand(.2, .5), 0, [2.4, .3, .3], .15, rand(2, 3), { dr: 0, a: .7, tile: 1 }); }
}
