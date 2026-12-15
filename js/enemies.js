/* Poeira Arcana — Criação de inimigos e elites.
   Script clássico: compartilha o escopo global com os demais arquivos de js/ (ordem definida em js/boot.js). */
/* ================= enemies ================= */
function weapon(k) { const w = assets[k].clone(); return w; }
function makeEnemy(type) {
  if (type === 'golem') return makeGolem(); if (TYPES[type].proc) return makeCreature(type);
  const T = TYPES[type], A = assets[T.file], root = SkeletonUtils.clone(A.root); root.scale.setScalar(T.scale);
  const mats = []; root.traverse(o => { if (o.isMesh && !o.userData.ol) { o.material = charMat(o.material); mats.push(o.material); } }); if (window.enableCulling) enableCulling(root);
  const hs = root.getObjectByName('handslotr'), hl = root.getObjectByName('handslotl');
  if (T.weapon && hs) hs.add(weapon(T.weapon)); if (T.shield && hl) hl.add(weapon('shield'));
  const mixer = new THREE.AnimationMixer(root), acts = {}; for (const c of A.clips) acts[c.name] = mixer.clipAction(c);
  const wm = 1 + wave * .12, hp = Math.round(T.hp * (T.boss ? 1 + wave * .05 : wm));
  const e = { type, T, root, mixer, acts, cur: null, mats, hp, maxHp: hp, s: T.scale, burn: 0, charged: 0, chill: 0, frozen: 0, stun: 0, oil: 0, root2: 0, kv: new V3(), atk: rand(.5, 1.2), shootT: rand(1.5, 3), st: 'spawn', stT: 0, flash: 0, dotAcc: 0, dead: false, dying: 0, ice: null, ward: null, wardRing: null, strafe: Math.random() < .5 ? 1 : -1, hitT: 0 };
  if (T.ward) { e.ward = pick(['fire', 'volt', 'ice']); const r = new THREE.Mesh(new THREE.RingGeometry(.75, 1, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: HDR(...EL[e.ward].col), transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false })); r.position.y = .08 / T.scale; r.scale.setScalar(1 / T.scale * 1.1); root.add(r); e.wardRing = r; }
  if (T.boss) { const w = type === 'witch', fz = type === 'final'; mats.forEach(m => m.color.multiply(fz ? new THREE.Color(1.3, 1.1, .7) : w ? new THREE.Color(1.05, .8, 1.35) : new THREE.Color(1.25, .8, .8))); const g = glowSprite(fz ? [2.6, 1.8, .5] : w ? [.5, 2.4, 1.2] : [2.4, .4, .3], 2.2); g.position.y = 1.55; root.add(g); }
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
function spawnEnemy(type, elite = null, at = null) {
  if (NET.guest && !(at && at.i)) return null; if (!TYPES[type]) return null;
  const e = makeEnemy(type); e.id = at && at.i ? at.i : ++eidSeq; if (elite && ELITE[elite]) applyElite(e, elite); if (at && at.w && e.wardRing && EL[at.w]) { e.ward = at.w; e.wardRing.material.color.copy(HDR(...EL[at.w].col)); } if (weather === 'blood') e.spMul = (e.spMul || 1) * 1.2; if (daily) { e.spMul = (e.spMul || 1) * daily.fast; e.hp = e.maxHp = Math.round(e.maxHp * daily.hpMul); } let x, z, n = 0;
  if (at) { x = at.x; z = at.z; if (at.hp) e.hp = e.maxHp = at.hp; }
  else if (FR.on) { const q = frSpawnPoint(); x = q.x; z = q.z; }
  else do { const a = Math.random() * 6.283, d = rand(arenaR - 10, arenaR - 3); x = Math.cos(a) * d; z = Math.sin(a) * d; } while ((Math.hypot(x - player.pos.x, z - player.pos.z) < 14 || remotes.some(rp => Math.hypot(x - rp.pos.x, z - rp.pos.z) < 10)) && n++ < 15);
  e.root.position.set(x, 0, z); e.root.rotation.y = Math.atan2(player.pos.x - x, player.pos.z - z); scene.add(e.root); enemies.push(e);
  if (!(at && at.hp)) { let k = runNight ? 1.6 : 1; if (NET.host) k *= TYPES[type].boss ? 1 + .5 * remotes.length : 1 + .25 * remotes.length; if (k !== 1) e.hp = e.maxHp = Math.round(e.maxHp * k); }
  if (type === 'final') decorFinal(e);
  if (NET.host) bcast({ t: 'spawn', ty: type, el: e.elite || null, i: e.id, x: r2(x), z: r2(z), hp: e.maxHp, w: e.ward || null });
  const sp = e.acts.Spawn_Ground_Skeletons; eplay(e, 'Spawn_Ground_Skeletons', { once: true, speed: 1.3 }); e.stT = sp ? sp.getClip().duration / 1.3 : 1;
  puff(new V3(x, .3, z), 16, [.9, .7, .55], 4, 1.1 * e.s, 1, { up: 1 }); burst(add, new V3(x, .3, z), 20, C.soul, 3, .3, 1, { up: 2, tile: 1 }); shock(new V3(x, 0, z), C.soul, 2.2 * e.s, .6);
  if (type === 'golem') setTimeout(() => num(player.pos.clone().setY(3.4), 'Acerte o núcleo quando ele brilhar!', '#ffb04a', true), 1500);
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

