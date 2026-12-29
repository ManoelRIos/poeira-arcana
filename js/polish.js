/* Poeira Arcana — Acabamento: qualidade automática, sombras de contato, impacto nos golpes e inclinação ao correr.
   Script clássico: compartilha o escopo global com os demais arquivos de js/ (ordem definida em js/boot.js). */

/* ---------- qualidade automática: ajusta a resolução (e, se preciso, deixa as sombras mais leves) pelo tempo de quadro ---------- */
function updAuto(raw) {
  if (opts.quality !== 'auto' || document.hidden || state === 'load') return; const A = autoQ;
  A.ema += (Math.min(raw, .1) - A.ema) * .05; A.t += raw; if (A.t < 1.2) return; A.t = 0;
  const maxD = Math.min(window.devicePixelRatio || 1, 1.25);
  if (A.ema > 1 / 47) { A.good = 0; if (DPR > .62) { A.dpr = Math.max(.6, DPR - .1); applyQuality(); } else if (!A.noShadow) { A.noShadow = true; applyQuality(); } }
  else if (A.ema < 1 / 58) { A.good += 1.2; if (A.good >= 4) { A.good = 0; if (A.noShadow && DPR >= .8) { A.noShadow = false; applyQuality(); } else if (DPR < maxD - .01) { A.dpr = Math.min(maxD, DPR + .05); applyQuality(); } } }
}

/* ---------- sombras de contato (uma chamada de desenho para todos os personagens) ---------- */
const blobTex = canvasTex(64, 64, (c, w) => { const g = c.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(20,8,16,.95)'); g.addColorStop(.55, 'rgba(20,8,16,.5)'); g.addColorStop(1, 'rgba(20,8,16,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); });
const blobIM = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, opacity: .5, depthWrite: false }), 96);
blobIM.frustumCulled = false; blobIM.renderOrder = 2; blobIM.count = 0; scene.add(blobIM);
const _plM = new THREE.Matrix4(), _plQ = new THREE.Quaternion(), _plS = new V3(), _plP = new V3();
function blobAt(i, x, y, z, s) { const k = Math.max(.35, 1 - y / 9); _plP.set(x, .035, z); _plS.set(s * k, 1, s * k); _plM.compose(_plP, _plQ, _plS); blobIM.setMatrixAt(i, _plM); }
function updBlobs() {
  let n = 0; const vis = state !== 'menu' && state !== 'load';
  if (H && (vis || state === 'menu')) blobAt(n++, player.pos.x, player.pos.y, player.pos.z, 1.5);
  for (const r of remotes) if (r.H && n < 96) blobAt(n++, r.pos.x, r.pos.y, r.pos.z, 1.5);
  for (const e of enemies) { if (n >= 96) break; if (e.dead && e.dying < .6) continue; const p = e.root.position; blobAt(n++, p.x, p.y, p.z, Math.max(1.1, e.T.rad * 2.3) * (e.s || 1)); }
  blobIM.count = n; blobIM.instanceMatrix.needsUpdate = true;
}

/* ---------- impacto: o inimigo amassa e estica um instante ao levar dano ---------- */
function updPunch(dt) {
  for (const e of enemies) {
    if (!(e.punch > 0)) continue; const r = e.root;
    if (!e.bs) e.bs = r.scale.clone(); e.punch -= dt * 7;
    if (e.punch <= 0 || e.dead) { r.scale.copy(e.bs); e.bs = null; e.punch = 0; continue; }
    const k = Math.sin(e.punch * Math.PI) * .13; r.scale.set(e.bs.x * (1 + k), e.bs.y * (1 - k * .8), e.bs.z * (1 + k));
  }
}

/* ---------- inclinação do corpo ao correr (herói e amigos do online) ---------- */
function leanRoot(R, pos, last, dt, ry, off) {
  if (!R || !R.root) return; const vx = (pos.x - last.x) / Math.max(dt, 1e-3), vz = (pos.z - last.z) / Math.max(dt, 1e-3); last.copy(pos);
  const fw = vx * Math.sin(ry) + vz * Math.cos(ry), rt = vx * Math.cos(ry) - vz * Math.sin(ry), k = 1 - Math.exp(-dt * 10);
  const tx = off ? 0 : clamp(fw * .011, -.09, .09), tz = off ? 0 : clamp(-rt * .012, -.1, .1);
  R.root.rotation.order = 'YXZ'; R.root.rotation.x += (tx - R.root.rotation.x) * k; R.root.rotation.z += (tz - R.root.rotation.z) * k;
}
const _lastP = new V3();
function updLean(dt) {
  if (!H || dt <= 0) return;
  /* o herói local é inclinado por js/magias.js; aqui só os amigos do online */
  for (const r of remotes) { if (!r.H) continue; if (!r.lastP) r.lastP = r.pos.clone(); leanRoot(r.H, r.pos, r.lastP, dt, r.ry, r.dead); }
}
/* sombras leves da Automática: mapa menor e atualizado a cada dois quadros */
let _shF = 0;
function updShadowRate() { const low = opts.quality === 'auto' && autoQ.noShadow && sun.castShadow; renderer.shadowMap.autoUpdate = !low; if (low) renderer.shadowMap.needsUpdate = (_shF++ & 1) === 0; }
function updPolish(dt, raw) { updAuto(raw); updShadowRate(); updBlobs(); if (dt > 0) { updPunch(dt); updLean(dt); } }

/* ---------- inimigos fora da tela não são desenhados ---------- */
function enableCulling(root) {
  root.traverse(o => { if (!o.isSkinnedMesh) return; o.frustumCulled = true; if (!o.boundingSphere) { try { o.computeBoundingSphere(); o.boundingSphere.radius *= 1.7; } catch (err) { o.frustumCulled = false; } } });
}
