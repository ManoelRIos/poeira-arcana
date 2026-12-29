/* Poeira Arcana — modo foto (F2, ou o botão "Modo foto" na pausa; só jogando sozinho).
   O tempo quase para, a interface some e a câmera fica livre: mouse gira, WASD anda, Q/E sobe e desce, roda do mouse
   aproxima, 1 a 5 trocam o filtro (Natural, Faroeste, Noir, Vívido, Crepúsculo), Enter salva a imagem (PNG sem a
   interface), H esconde a ajuda e Esc/F2 volta para a pausa.
   Script clássico: compartilha o escopo global com os demais arquivos de js/ (ordem definida em js/boot.js). */

window.FRAME_HOOKS = window.FRAME_HOOKS || [];
const FOTO = { on: false, pos: new V3(), yaw: 0, pitch: 0, fov: 55, filt: 0, help: true, el: null, drag: false, fov0: 62, flash: 0 };
const FOTO_F = [
  { n: 'Natural', sat: 1, tint: [1, 1, 1], vig: 0 }, { n: 'Faroeste', sat: .5, tint: [1.13, .98, .76], vig: .38 }, { n: 'Noir', sat: 0, tint: [1.06, 1.06, 1.06], vig: .5 },
  { n: 'Vívido', sat: 1.38, tint: [1.02, 1, .97], vig: .12 }, { n: 'Crepúsculo', sat: .85, tint: [1.12, .9, 1.06], vig: .32 }
];
{
  const el = document.createElement('div'); el.id = 'fotoui'; el.className = 'hide';
  el.innerHTML = `<div class="fh"><b>Modo foto</b><span id="fotof"></span></div><p>Mouse: girar · WASD: andar · Q/E: descer/subir · Roda: zoom<br>1–5: filtro · Enter: salvar imagem · H: esconder ajuda · Esc: sair</p>`;
  document.body.appendChild(el); FOTO.el = el;
  const st = document.createElement('style');
  st.textContent = `body.foto>*:not(#view):not(#fotoui):not(#fotoflash){visibility:hidden!important}
#fotoui{position:fixed;left:18px;bottom:18px;z-index:70;color:#f1e4c8;font:14px/1.45 Nunito,system-ui,sans-serif;background:rgba(14,9,6,.62);border:1px solid rgba(241,228,200,.25);border-radius:10px;padding:10px 14px;max-width:420px;pointer-events:none;text-shadow:0 1px 2px #000}
#fotoui .fh{display:flex;gap:12px;align-items:baseline;font-size:16px;margin-bottom:2px}#fotoui .fh span{color:#ffd27a}#fotoui p{margin:0;opacity:.85}#fotoui.min p{display:none}
#fotoflash{position:fixed;inset:0;background:#fff;opacity:0;pointer-events:none;z-index:71;transition:opacity .35s}`;
  document.head.appendChild(st);
  const fl = document.createElement('div'); fl.id = 'fotoflash'; document.body.appendChild(fl);
  /* botão na pausa */
  const q = document.getElementById('quit');
  if (q) { const b = document.createElement('button'); b.id = 'fotobtn'; b.className = 'btn2'; b.style.cssText = 'font-size:18px;padding:6px 18px;min-height:44px;margin-right:8px'; b.textContent = 'Modo foto (F2)'; q.parentNode.insertBefore(b, q); b.addEventListener('click', () => { ui('click'); fotoOn(); }); }
}
function fotoFilt(i) {
  FOTO.filt = (i + FOTO_F.length) % FOTO_F.length; const F = FOTO_F[FOTO.filt], U = post.material.uniforms;
  if (U.psat) { U.psat.value = F.sat; U.ptint.value.setRGB(...F.tint); U.pvig.value = F.vig; }
  const t = document.getElementById('fotof'); if (t) t.textContent = `Filtro: ${F.n} (${FOTO.filt + 1}/${FOTO_F.length})`;
}
function fotoOn() {
  if (FOTO.on || !H || !(state === 'play' || state === 'pause')) return;
  if (NET.on) { pop('combo', 'Modo foto só jogando sozinho', '#ffd27a'); return; }
  FOTO.on = true; state = 'foto'; hide('pauseov'); firing = false; aiming = false; blocking = false;
  const e = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ'); FOTO.yaw = e.y; FOTO.pitch = e.x; FOTO.pos.copy(camera.position); FOTO.fov0 = camera.fov; FOTO.fov = camera.fov;
  freeze = 1e9; document.body.classList.add('foto'); FOTO.el.classList.remove('hide'); FOTO.el.classList.toggle('min', !FOTO.help); fotoFilt(FOTO.filt);
}
function fotoOff() {
  if (!FOTO.on) return; FOTO.on = false; freeze = 0; camera.fov = FOTO.fov0; camera.updateProjectionMatrix();
  const U = post.material.uniforms; if (U.psat) { U.psat.value = 1; U.ptint.value.setRGB(1, 1, 1); U.pvig.value = 0; }
  document.body.classList.remove('foto'); FOTO.el.classList.add('hide'); state = 'pause'; show('pauseov'); try { document.exitPointerLock(); } catch (err) { }
}
function fotoShot() {
  try {
    composer.render(); const url = renderer.domElement.toDataURL('image/png'), a = document.createElement('a'), d = new Date();
    a.href = url; a.download = `poeira-arcana-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}${String(d.getSeconds()).padStart(2, '0')}.png`;
    document.body.appendChild(a); a.click(); a.remove();
    const f = document.getElementById('fotoflash'); f.style.transition = 'none'; f.style.opacity = '.7'; requestAnimationFrame(() => { f.style.transition = 'opacity .35s'; f.style.opacity = '0'; });
    ui('confirm');
  } catch (err) { console.warn('foto', err); }
}
addEventListener('keydown', e => {
  const k = e.key;
  if (k === 'F2') { e.preventDefault(); if (FOTO.on) fotoOff(); else fotoOn(); return; }
  if (!FOTO.on) return;
  if (k === 'Escape') { e.preventDefault(); fotoOff(); }
  else if (k === 'Enter') { e.preventDefault(); fotoShot(); }
  else if (k === 'h' || k === 'H') { FOTO.help = !FOTO.help; FOTO.el.classList.toggle('min', !FOTO.help); }
  else if (k >= '1' && k <= '5') fotoFilt(+k - 1);
});
addEventListener('mousemove', e => { if (!FOTO.on || !(document.pointerLockElement || FOTO.drag)) return; FOTO.yaw -= e.movementX * .0024; FOTO.pitch = clamp(FOTO.pitch - e.movementY * .0024, -1.45, 1.45); });
addEventListener('mousedown', e => { if (FOTO.on && e.target === renderer.domElement) FOTO.drag = true; });
addEventListener('mouseup', () => { FOTO.drag = false; });
addEventListener('wheel', e => { if (!FOTO.on) return; FOTO.fov = clamp(FOTO.fov * (e.deltaY > 0 ? 1.08 : 1 / 1.08), 16, 100); }, { passive: true });
{
  const _uc = updCam;
  updCam = function (dt) {
    if (!FOTO.on) return _uc.apply(this, arguments);
    camera.rotation.set(FOTO.pitch, FOTO.yaw, 0, 'YXZ'); camera.position.copy(FOTO.pos);
    if (Math.abs(camera.fov - FOTO.fov) > .01) { camera.fov += (FOTO.fov - camera.fov) * .25; camera.updateProjectionMatrix(); }
  };
}
let _fotoT = performance.now(); const _fotoF = new V3(), _fotoR = new V3();
function updFoto() {
  const now = performance.now(), raw = Math.min(.05, (now - _fotoT) / 1000); _fotoT = now; if (!FOTO.on) return;
  if (state !== 'foto') { fotoOff(); return; }
  const sp = (keys.has('shift') ? 14 : 5) * raw; _fotoF.set(-Math.sin(FOTO.yaw) * Math.cos(FOTO.pitch), Math.sin(FOTO.pitch), -Math.cos(FOTO.yaw) * Math.cos(FOTO.pitch)); _fotoR.set(Math.cos(FOTO.yaw), 0, -Math.sin(FOTO.yaw));
  if (keys.has('w') || keys.has('arrowup')) FOTO.pos.addScaledVector(_fotoF, sp); if (keys.has('s') || keys.has('arrowdown')) FOTO.pos.addScaledVector(_fotoF, -sp);
  if (keys.has('d') || keys.has('arrowright')) FOTO.pos.addScaledVector(_fotoR, sp); if (keys.has('a') || keys.has('arrowleft')) FOTO.pos.addScaledVector(_fotoR, -sp);
  if (keys.has('e')) FOTO.pos.y += sp; if (keys.has('q')) FOTO.pos.y -= sp;
  /* não deixa a câmera ir longe do herói nem para baixo do chão */
  FOTO.pos.y = clamp(FOTO.pos.y, .25, 40); const dx = FOTO.pos.x - player.pos.x, dz = FOTO.pos.z - player.pos.z, l = Math.hypot(dx, dz); if (l > 45) { FOTO.pos.x = player.pos.x + dx / l * 45; FOTO.pos.z = player.pos.z + dz / l * 45; }
}
FRAME_HOOKS.push(updFoto);
