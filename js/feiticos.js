/* Poeira Arcana — Feitiços do Oeste: 6 feitiços novos nas teclas T e G (2 por herói, escolhidos na aba Herói).
   Laço de Raio · Dinamite Rúnica · Tornado de Areia e Vidro · Muralha de Gelo · Coiotes Fantasmas · Duelo ao Meio-Dia.
   Os objetos vivem em kitObjs (kits.js): são atualizados e limpos junto com os poderes exclusivos.
   Script clássico: compartilha o escopo global com os demais arquivos de js/ (ordem definida em js/boot.js). */
const WS_KEYS = ['t', 'g'];
const WIC = (inner) => `<svg viewBox="0 0 32 32">${inner}</svg>`;
const WSP = {
  laco: {
    n: 'Laço de Raio', cd: 9, hex: '#6fb8ff', c: [.9, 1.9, 4], el: 'volt',
    d: 'Laça o inimigo mirado com uma corda de raio: prende, atordoa, puxa até você e eletriza quem estiver perto',
    ic: WIC('<g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><ellipse cx="19" cy="11" rx="9" ry="6"/><path d="M12 15c-3 4-5 8-8 13"/></g><path d="M21 13l-4 6h3l-2 5 6-7h-3l2-4z" fill="#fff"/>')
  },
  dinamite: {
    n: 'Dinamite Rúnica', cd: 8, hex: '#ff7a2a', c: [3.2, 1.15, .25], el: 'fire',
    d: 'Arremessa 3 bananas de dinamite com runas: o pavio queima e cada uma explode em Brasa, empurrando tudo em volta',
    ic: WIC('<g stroke="#120c08" stroke-width="1.6" fill="currentColor"><rect x="5" y="13" width="7" height="16" rx="2"/><rect x="12.5" y="11" width="7" height="18" rx="2"/><rect x="20" y="13" width="7" height="16" rx="2"/></g><path d="M4 21h24" stroke="#e8cf9a" stroke-width="2"/><path d="M16 11c0-3 2-5 5-6" fill="none" stroke="#e8cf9a" stroke-width="1.6"/><circle cx="22" cy="4.5" r="2.6" fill="#fff"/>')
  },
  areia: {
    n: 'Tornado de Areia e Vidro', cd: 12, hex: '#e0a860', c: [3, 1.9, .9], el: null,
    d: 'Um tornado de areia cheio de cacos de vidro persegue os inimigos por 6 s: puxa, corta e arremessa os voadores ao chão',
    ic: WIC('<path d="M3 5h26l-5 5H8zM7 12h18l-4 5H11zM10 19h12l-3 4h-6zM13 25h6l-3 4z" fill="currentColor" stroke="#120c08" stroke-width="1.4" stroke-linejoin="round"/><path d="M25 18l1.2 2.6L29 22l-2.8 1.3L25 26l-1.2-2.7L21 22l2.8-1.4z" fill="#fff"/>')
  },
  muralha: {
    n: 'Muralha de Gelo', cd: 11, hex: '#a8e6ff', c: [1.2, 2.4, 3.4], el: 'ice',
    d: 'Ergue uma muralha de estacas de gelo no ponto mirado: bloqueia a passagem por 6 s, fere e congela quem encosta e estilhaça no fim',
    ic: WIC('<path d="M2 29 6 14l3 8 3-18 4 15 3-11 3 13 3-8 3 16z" fill="currentColor" stroke="#120c08" stroke-width="1.6" stroke-linejoin="round"/>')
  },
  coiotes: {
    n: 'Coiotes Fantasmas', cd: 15, hex: '#b07bff', c: [1.6, .6, 3.4], el: 'shadow',
    d: 'Três coiotes espectrais caçam por 8 s: mordem, marcam com Sombra e saltam de inimigo em inimigo',
    ic: WIC('<circle cx="24" cy="7" r="4" fill="#fff" opacity=".85"/><path d="M5 29l3-9-3-8 5 3 2-9 4 8h4l6 5-2 3h-6l-3 3 1 4z" fill="currentColor" stroke="#120c08" stroke-width="1.6" stroke-linejoin="round"/>')
  },
  duelo: {
    n: 'Duelo ao Meio-Dia', cd: 16, hex: '#ffd27a', c: [3, 2.3, 1], el: null,
    d: 'O tempo quase para ao meio-dia: marca até 6 inimigos à sua frente e dispara 6 tiros críticos em sequência',
    ic: WIC('<g stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M16 2v5M16 25v5M2 16h5M25 16h5"/></g><circle cx="16" cy="16" r="8" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="16" cy="16" r="3" fill="#fff"/>')
  }
};
const WS_DEF = { mage: ['laco', 'duelo'], barbarian: ['dinamite', 'areia'], rogue: ['coiotes', 'duelo'], knight: ['muralha', 'laco'] };
for (const id in WSP) { cd[id] = 0; CD[id] = WSP[id].cd; }
let wsel = {};
try { wsel = JSON.parse(localStorage.getItem('poeira-feiticos') || '{}') || {}; } catch (e) { }
function wsOf(h) { const k = (wsel[h] || []).filter(id => WSP[id]); for (const id of WS_DEF[h] || ['laco', 'duelo']) if (k.length < 2 && !k.includes(id)) k.push(id); return k.slice(0, 2); }
let curWS = wsOf(heroKey);

/* ---------- HUD: dois espaços redondos (T e G) ---------- */
(() => {
  const box = $('slots'); if (!box) return;
  for (let i = 0; i < 2; i++) {
    const s = document.createElement('div'); s.className = 'slot ws'; s.id = 's-w' + i;
    s.innerHTML = `<b>${WS_KEYS[i].toUpperCase()}</b><svg viewBox="0 0 32 32"></svg><span>Feitiço</span><i></i>`; box.appendChild(s);
    Object.defineProperty(cd, 'w' + i, { get: () => cd[curWS[i]] || 0, set() { }, enumerable: false, configurable: true });
    Object.defineProperty(CD, 'w' + i, { get: () => CD[curWS[i]] || 1, set() { }, enumerable: false, configurable: true });
    slots['w' + i] = { s, i: s.querySelector('i'), r: null };
    const go = e => { if (e) { e.preventDefault(); e.stopPropagation(); } if (state === 'play' && curWS[i]) doAct('ws', curWS[i]); };
    s.addEventListener('touchstart', go, { passive: false });
  }
})();
function applyWSHud() {
  curWS.forEach((id, i) => {
    const s = $('s-w' + i), P = WSP[id]; if (!s || !P) return;
    s.style.setProperty('--c', P.hex); s.querySelector('svg').outerHTML = P.ic; s.querySelector('span').textContent = P.n; s.style.order = 8 + i;
  });
  const o = { ult: 10, skill: 11, dodge: 12 }; for (const k in o) { const s = $('s-' + k); if (s) s.style.order = o[k]; }
}
applyWSHud();
{ const _setup = setupHero; setupHero = function (key) { const r = _setup.apply(this, arguments); curWS = wsOf(key); applyWSHud(); return r; }; }
{ const _akh = applyKitHud; applyKitHud = function () { const r = _akh.apply(this, arguments); applyWSHud(); return r; }; }
addEventListener('keydown', e => {
  if (e.repeat || state !== 'play' || NET.paused) return; const tg = e.target; if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA')) return;
  const i = WS_KEYS.indexOf(e.key.toLowerCase()); if (i >= 0 && curWS[i]) doAct('ws', curWS[i]);
});

/* ---------- aba Herói: escolha dos 2 feitiços ---------- */
{
  const _rk = renderKit;
  renderKit = function () {
    _rk.apply(this, arguments); const box = $('kitp'); if (!box) return; const h = heroKey, k = wsOf(h);
    const sec = document.createElement('div'); sec.className = 'kws';
    sec.innerHTML = `<p class="kl">Feitiços do Oeste (escolha 2, teclas T e G)</p><div class="kels">${Object.entries(WSP).map(([id, P]) => { const i = k.indexOf(id); return `<button class="kel${i >= 0 ? ' on' : ''}" data-ws="${id}" style="--c:${P.hex}">${i >= 0 ? `<kbd>${WS_KEYS[i].toUpperCase()}</kbd>` : ''}${P.n}</button>`; }).join('')}</div>
<ul class="kex">${k.map((id, i) => `<li><kbd>${WS_KEYS[i].toUpperCase()}</kbd><div><b>${WSP[id].n}</b> <small>recarga ${WSP[id].cd} s</small><em>${WSP[id].d}</em></div></li>`).join('')}</ul>`;
    const after = [...box.querySelectorAll('p.kl')].find(p => /Cor da roupa/.test(p.textContent));
    if (after) box.insertBefore(sec, after); else box.appendChild(sec);
    sec.querySelectorAll('[data-ws]').forEach(b => b.addEventListener('click', () => {
      const id = b.dataset.ws; let cur = wsOf(h); if (cur.includes(id)) return; cur.shift(); cur.push(id); wsel[h] = cur;
      try { localStorage.setItem('poeira-feiticos', JSON.stringify(wsel)); } catch (e) { }
      ui('select'); curWS = wsOf(heroKey); applyWSHud(); renderKit();
    }));
  };
}

/* ---------- lançar ---------- */
function castWS(id) {
  const P = WSP[id]; if (!P || player.dead || state !== 'play') return;
  if (!NET.replay && !curWS.includes(id)) return;
  if (cd[id] > 0) return;
  if (WS_FN[id](P) === false) return;
  cd[id] = P.cd * S.cdMul; if (P.el) ownerH().lastEl = P.el;
  if (!NET.replay) pop('combo', P.n, P.hex);
}
const wsNoTarget = () => { if (!NET.replay) { num(player.pos.clone().setY(2.8), 'Sem alvo', '#c9c2d6'); ui('error', .4); } return false; };
const fwd = () => new V3(Math.sin(yaw), 0, Math.cos(yaw));
const handOf = (oH, left) => (left ? oH.handL : oH.hand).getWorldPosition(new V3());
function frontEnemies(maxD, cosMin, n) {
  const f = fwd(), out = [];
  for (const e of enemies) { if (!alive(e)) continue; const d = e.root.position.clone().sub(player.pos).setY(0), L = d.length(); if (L < maxD && (L < 2 || d.divideScalar(L).dot(f) > cosMin)) out.push([L, e]); }
  return out.sort((a, b) => a[0] - b[0]).slice(0, n).map(x => x[1]);
}
const addM = (c, o = .9) => new THREE.MeshBasicMaterial({ color: HDR(...c), transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false });

const WS_FN = {
  /* ===== Laço de Raio ===== */
  laco(P) {
    let e = aim.enemy && alive(aim.enemy) ? aim.enemy : null; if (!e) e = frontEnemies(22, .55, 1)[0]; if (!e) return wsNoTarget();
    const oH = ownerH(), own = ownerPos(), boss = !!e.T.boss;
    const mO = addM([.25, .8, 3.4], .85), mI = addM([.9, 1.7, 3.6], 1), mH = addM([.2, .55, 2.2], .22);
    const rO = new THREE.Mesh(new THREE.BufferGeometry(), mO), rI = new THREE.Mesh(new THREE.BufferGeometry(), mI), rH = new THREE.Mesh(new THREE.BufferGeometry(), mH);
    rO.frustumCulled = rI.frustumCulled = rH.frustumCulled = false; rO.renderOrder = rI.renderOrder = rH.renderOrder = 8; scene.add(rO, rI, rH);
    const gl = glowSprite([.6, 1.2, 2.6], 1.6); scene.add(gl);
    if (oH === H) hshot('Spellcast_Shoot', .7, 1.5); sfx('zap'); samp('phaser', .35, 1.6);
    kitObjs.push({
      t: 2.3, k: 0, tick: .45, hooked: false, a0: Math.random() * 6.283,
      update(dt) {
        this.t -= dt; this.k += dt; if (!alive(e) || player.dead && oH === H) this.t = Math.min(this.t, 0);
        const A = handOf(oH, true), B = chest(e), R = Math.max(.32, (e.T.rad || .6) * .62 * (boss ? 1.4 : 1)), s = clamp(this.k / .16, 0, 1);
        const toA = A.clone().sub(B).setY(0).normalize(), end = B.clone().addScaledVector(toA, R), tip = A.clone().lerp(end, s);
        const side = new V3(-toA.z, 0, toA.x), pts = [], N = 22, L = A.distanceTo(tip);
        for (let j = 0; j <= N; j++) {
          const u = j / N, p = A.clone().lerp(tip, u);
          p.y += Math.sin(u * Math.PI) * (.35 + L * .04) * (1 - s * .6); p.addScaledVector(side, Math.sin(u * 9 + time * 24) * .12 * Math.sin(u * Math.PI));
          p.x += rand(-.04, .04); p.y += rand(-.04, .04); p.z += rand(-.04, .04); pts.push(p);
        }
        if (s >= 1) {
          if (!this.hooked) { this.hooked = true; applyEl(e, 'volt', 14); shock(B, P.c, 1.6, .3, 'sphere', { a: .7 }); burst(add, B, 26, P.c, 6, .3, .35, { tile: 1 }); flashL(B, P.c, 40, 10); shake += .12; sfx('volt'); }
          const a0 = Math.atan2(toA.z, toA.x), M = 34;
          for (let j = 1; j <= M; j++) { const u = j / M, a = a0 + u * Math.PI * 2 * 2.6 + time * 3, r = R * (1 + Math.sin(u * 20 + time * 30) * .06); pts.push(new V3(B.x + Math.cos(a) * r, B.y + .25 - u * .7 * (boss ? 1.6 : 1), B.z + Math.sin(a) * r)); }
        }
        const curve = new THREE.CatmullRomCurve3(pts), seg = pts.length * 2;
        rO.geometry.dispose(); rO.geometry = new THREE.TubeGeometry(curve, seg, .075, 6, false);
        rI.geometry.dispose(); rI.geometry = new THREE.TubeGeometry(curve, seg, .028, 4, false);
        rH.geometry.dispose(); rH.geometry = new THREE.TubeGeometry(curve, seg, .2, 6, false);
        mO.opacity = .65 + Math.random() * .35; gl.position.copy(s >= 1 ? B : tip); gl.material.opacity = .25 + Math.random() * .3;
        if (Math.random() < .5) { const p = pts[(Math.random() * pts.length) | 0]; add.emit(p.x, p.y, p.z, rand(-2, 2), rand(-1, 2), rand(-2, 2), P.c, rand(.12, .25), .2, { tile: 1 }); }
        if (Math.random() < dt * 9) { const p = pts[(Math.random() * pts.length) | 0]; bolt(p, p.clone().add(new V3(rand(-.8, .8), rand(-.6, .6), rand(-.8, .8))), .07, P.c, 2, 4); }
        if (this.hooked && alive(e)) {
          e.stun = Math.max(e.stun, boss ? .25 : .5);
          if (!boss && this.k > 1) { const d = A.clone().sub(e.root.position).setY(0), D = d.length(); if (D > 3.2) e.kv.copy(d.setLength(Math.min(5.5, D * .9))); }
          this.tick -= dt;
          if (this.tick <= 0) {
            this.tick = .45; hit(e, 6, P.hex); if (Math.random() < .5) sfx('zap');
            const o = nearest(e.root.position, 7, [e]); if (o) { bolt(chest(e), chest(o), .15, P.c, 3, 8); applyEl(o, 'volt', 8); }
          }
        }
        if (this.t <= 0 && this.hooked && alive(e)) { hit(e, 18, P.hex, true); shock(chest(e), P.c, 2.4, .3, 'ring'); burst(add, chest(e), 30, P.c, 7, .3, .3, { tile: 1 }); }
        return this.t > 0;
      },
      remove() { scene.remove(rO, rI, rH, gl); for (const m of [rO, rI, rH]) { m.geometry.dispose(); m.material.dispose(); } }
    });
  },

  /* ===== Dinamite Rúnica ===== */
  dinamite(P) {
    const oH = ownerH(), T = aimGround(18), A = handOf(oH, false), K = dynKit(), f = fwd(), side = new V3(-f.z, 0, f.x);
    if (oH === H) hshot('Throw', .55, 1.7); sfx('swish');
    [[0, 0], [-1.6, .9], [1.6, .9]].forEach(([sx, sz], k) => {
      const tgt = T.clone().addScaledVector(side, sx).addScaledVector(f, sz), ft = .55 + A.distanceTo(tgt) / 40, G = 24;
      const v = tgt.clone().sub(A).divideScalar(ft); v.y = (tgt.y + .1 - A.y) / ft + .5 * G * ft;
      const g = K.make(); g.position.copy(A); g.rotation.set(rand(0, 6), rand(0, 6), rand(0, 6)); scene.add(g);
      const spin = new V3(rand(-9, 9), rand(-4, 4), rand(-9, 9));
      kitObjs.push({
        t: 1.25 + k * .2, v: v.clone(), land: false,
        update(dt) {
          this.t -= dt;
          if (!this.land) {
            this.v.y -= G * dt; g.position.addScaledVector(this.v, dt); g.rotation.x += spin.x * dt; g.rotation.y += spin.y * dt; g.rotation.z += spin.z * dt;
            if (g.position.y <= .1) { this.land = true; g.position.y = .1; g.rotation.set(0, rand(0, 6.283), Math.PI / 2); puff(g.position.clone(), 3, [.75, .55, .4], 2, .6, .6, { a: .5 }); samp('bone', .4, .8); }
          }
          const fz = g.userData.fuse.getWorldPosition(new V3()); g.userData.spark.position.copy(fz); g.userData.spark.material.opacity = .6 + Math.random() * .4; g.userData.spark.scale.setScalar(.6 + Math.random() * .5);
          if (Math.random() < .8) add.emit(fz.x, fz.y, fz.z, rand(-2, 2), rand(1, 3.5), rand(-2, 2), [3, 1.8, .6], rand(.06, .14), .3, { tile: 1, gr: -6 });
          if (this.t <= 0) {
            const p = g.position.clone().setY(.7); fireExplode(p); fireball(p, 6);
            burst(add, p.clone().setY(1.1), 22, [1.6, .55, .12], 6, 2.4, .6, { up: 3, tile: 2, grow: 1.9, a: .9, spin: 2 }); burst(add, p, 50, [3, 1.5, .4], 15, .25, .7, { gr: -14, up: 7, tile: 3 });
            burst(smoke, p.clone().setY(1.4), 12, [.16, .12, .1], 3, 2.8, 2.4, { up: 2.4, tile: 2, grow: 2, a: .75, dr: 1.4 }); puff(p.clone().setY(.3), 6, [.62, .45, .32], 7, 1.6, 1.2, { a: .5 });
            flashL(p, [3, 1.6, .5], 80, 20); shake += .35; sfx('boom');
            for (const e of within(p, 5.5)) { hit(e, 16, P.hex); if (!e.T.boss) { const d = e.root.position.clone().sub(p).setY(0); e.kv.add(d.setLength(16)); e.stun = Math.max(e.stun, .35); } }
          }
          return this.t > 0;
        },
        remove() { scene.remove(g, g.userData.spark); }
      });
      scene.add(g.userData.spark);
    });
  },

  /* ===== Tornado de Areia e Vidro ===== */
  areia(P) {
    const f = fwd(), p = player.pos.clone().addScaledVector(f, 3.5).setY(0), g = new THREE.Group(); g.position.copy(p); const layers = [];
    const ST = sandTex();
    [[.45, 1.1, 1.6, 0, 0, '#7a5232'], [.9, 1.9, 2.2, 1.3, 0, '#8e6038'], [1.6, 2.8, 2.6, 3.2, 0, '#a06e40'], [2.5, 3.9, 2.8, 5.4, 0, '#b07a48'], [.7, 2.2, 3.6, 0, 0, '#c18a52'], [1.9, 4.4, 4.4, 3, 0, '#cf9a60'], [.6, 2, 3, .2, 1], [1.8, 4, 4, 3, 1]].forEach(([r0, r1, h, y, glow, col]) => {
      const m = glow ? new THREE.MeshBasicMaterial({ map: swirlTex.clone(), color: HDR(1.6, .75, .22), transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
        : new THREE.MeshBasicMaterial({ map: ST.clone(), color: new THREE.Color(col), transparent: true, opacity: .9, depthWrite: false, side: THREE.DoubleSide });
      m.map.needsUpdate = true; m.map.repeat.set(glow ? 3 : 2, 1); m.map.offset.x = Math.random(); const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, h, 28, 1, true), m); mesh.position.y = y + h / 2; mesh.renderOrder = 6; g.add(mesh); layers.push(mesh);
    });
    const gl = glowSprite([2.2, 1.2, .5], 5); gl.position.y = 2.5; gl.material.opacity = .35; g.add(gl);
    scene.add(g); sfx('wind'); samp('glass', .5, .7); if (ownerH() === H) hshot('Spellcast_Shoot', .5, 1.8);
    const dir = f.clone(); let tick = 0;
    kitObjs.push({
      t: 6, a: 0,
      update(dt) {
        this.t -= dt; this.a += dt; const P0 = g.position, sc = this.t < .5 ? Math.max(.01, this.t / .5) : Math.min(1, this.a * 3 + .2); g.scale.setScalar(sc);
        const tg = nearest(P0, 10); if (tg) dir.lerp(new V3(tg.root.position.x - P0.x, 0, tg.root.position.z - P0.z).normalize(), Math.min(1, dt * 1.3)).normalize();
        P0.addScaledVector(dir, 6 * dt); if (Math.hypot(P0.x, P0.z) > arenaR - 2) dir.set(-P0.x, 0, -P0.z).normalize();
        layers.forEach((l, k) => { l.rotation.y += dt * (5 + k * 1.6); l.material.map.offset.x += dt * (.7 + k * .25); const yy = l.position.y; l.position.x = Math.sin(time * 1.7 + yy * .35) * yy * .09; l.position.z = Math.cos(time * 1.3 + yy * .3) * yy * .06; });
        for (let k = 0; k < 4; k++) {
          const a = Math.random() * 6.283, y = rand(0, 7.5), r = (.6 + y * .45) * rand(.7, 1.1) * sc;
          add.emit(P0.x + Math.cos(a) * r, y * sc, P0.z + Math.sin(a) * r, -Math.sin(a) * 9, rand(.5, 2.5), Math.cos(a) * 9, Math.random() < .5 ? [3.2, 2.4, 1.4] : [2.4, 1.3, .45], rand(.12, .3), .45, { tile: 3, dr: 1.5, spin: 12 });
        }
        for (let q = 0; q < 2; q++) if (Math.random() < dt * 14) { const a = Math.random() * 6.283, r = rand(1, 3.5); smoke.emit(P0.x + Math.cos(a) * r, rand(.2, 4), P0.z + Math.sin(a) * r, -Math.sin(a) * 5, rand(.5, 2), Math.cos(a) * 5, [.82, .6, .42], rand(1.4, 2.6), 1.1, { tile: 2, a: .45, grow: 1.6, dr: 1.5 }); }
        if (Math.random() < dt * 8) puff(P0.clone().setY(.2), 1, [.8, .6, .45], 3, 1.4, .9, { a: .5 });
        for (const pr of props) if (!pr.dead && Math.hypot(pr.x - P0.x, pr.z - P0.z) < 2.8 * sc) triggerProp(pr);
        tick -= dt; const cut = tick <= 0; if (cut) tick = .4;
        for (const e of enemies) {
          if (!alive(e)) continue; const dx = P0.x - e.root.position.x, dz = P0.z - e.root.position.z, d = Math.hypot(dx, dz);
          if (d > 5.5 * sc) continue; if (e.T.flying) e.grounded = 2.5;
          if (!e.T.boss) { e.kv.x += dx / (d || 1) * 20 * dt; e.kv.z += dz / (d || 1) * 20 * dt; }
          if (d < 3.2 * sc) { dot(e, 10 * dt, P.hex); if (cut) { hit(e, 5, '#ffe7b0'); burst(add, chest(e), 6, [3.2, 2.5, 1.6], 5, .18, .25, { tile: 3 }); if (Math.random() < .3) samp('glass', .25, 1.4); } }
        }
        return this.t > 0;
      },
      remove() { scene.remove(g); layers.forEach(l => { l.material.map.dispose(); l.material.dispose(); l.geometry.dispose(); }); }
    });
  },

  /* ===== Muralha de Gelo ===== */
  muralha(P) {
    let C0 = aimGround(14); const f = fwd(); if (C0.clone().sub(player.pos).setY(0).length() < 4) C0 = player.pos.clone().addScaledVector(f, 5).setY(0);
    const toW = C0.clone().sub(player.pos).setY(0).normalize(), along = new V3(-toW.z, 0, toW.x), g = new THREE.Group(); g.position.copy(C0); g.rotation.y = Math.atan2(along.x, along.z);
    const K = iceKit(), spikes = [], cols = [], half = 4.8;
    for (let s = -half; s <= half + .01; s += .5) {
      const mid = 1 - Math.abs(s) / half, H0 = 1.6 + mid * 3.4 + rand(-.5, .8), lean = rand(.08, .32);
      const add1 = (h, r, x, z, out, tilt) => { const m = new THREE.Mesh(K.geo[(Math.random() * K.geo.length) | 0], K.mat); m.castShadow = true; m.position.set(x, 0, z); m.rotation.order = 'ZXY'; m.rotation.set(tilt, rand(0, 6.283), -out); m.scale.set(.01, .01, .01);
        const sh = new THREE.Mesh(m.geometry, K.glow); sh.scale.setScalar(1.08); m.add(sh); g.add(m); spikes.push({ m, d: (s + half) * .035 + rand(0, .05), h, r }); };
      add1(H0, rand(.28, .42), rand(-.12, .12), s, lean, rand(-.12, .12));
      if (Math.random() < .8) add1(H0 * rand(.35, .6), rand(.16, .26), rand(-.5, .3), s + rand(-.25, .25), lean + rand(.2, .55), rand(-.4, .4));
      if (Math.random() < .5) add1(H0 * rand(.25, .45), rand(.12, .2), rand(.2, .6), s + rand(-.25, .25), -rand(.2, .5), rand(-.4, .4));
    }
    scene.add(g);
    for (let s = -half; s <= half + .01; s += 1.1) { const c = { x: C0.x + along.x * s, z: C0.z + along.z * s, r: .75 }; colliders.push(c); cols.push(c); }
    const segD = p => { const rel = p.clone().sub(C0).setY(0), u = clamp(rel.dot(along), -half, half); return rel.sub(along.clone().multiplyScalar(u)).length(); };
    if (ownerH() === H) hshot('Spellcast_Raise', .6, 1.6); sfx('ice'); samp('glass', .7, .7); shake += .2;
    for (const e of enemies) if (alive(e) && segD(e.root.position) < 1.4) { applyEl(e, 'ice', 20); if (!e.T.boss) e.kv.add(toW.clone().multiplyScalar(14)); }
    let tick = 0;
    kitObjs.push({
      t: 6.3, k: 0,
      update(dt) {
        this.t -= dt; this.k += dt;
        for (const o of spikes) {
          const u = clamp((this.k - o.d) / .22, 0, 1); if (u <= 0) continue; const b = 1 + 2.7 * Math.pow(u - 1, 3) + 1.7 * Math.pow(u - 1, 2);
          if (!o.up) { o.up = true; const wp = o.m.getWorldPosition(new V3()); burst(add, wp.setY(.4), 5, [1.6, 2.6, 3.4], 5, .2, .35, { tile: 3, up: 3 }); if (Math.random() < .4) puff(wp, 1, [.85, .9, 1], 2, 1, .6, { a: .45 }); }
          const fade = this.t < .3 ? Math.max(.01, this.t / .3) : 1; o.m.scale.set(o.r * (.6 + .4 * u) * fade, o.h * b * fade, o.r * (.6 + .4 * u) * fade);
        }
        tick -= dt; if (tick <= 0) { tick = .3; for (const e of enemies) if (alive(e) && segD(e.root.position) < 1.6 + (e.T.rad || .6) * .5) { chill(e, .45); dot(e, 3, P.hex); } }
        if (Math.random() < dt * 10) { const s = rand(-half, half); add.emit(C0.x + along.x * s, rand(.3, 3), C0.z + along.z * s, 0, rand(.2, .8), 0, [1.6, 2.6, 3.4], rand(.1, .2), .6, { tile: 1 }); }
        if (this.t <= 0) {
          for (let s = -half; s <= half; s += .8) { const p = new V3(C0.x + along.x * s, 1.4, C0.z + along.z * s); burst(add, p, 10, [1.8, 2.8, 3.6], 7, .25, .5, { tile: 3, gr: -10, up: 3 }); }
          sfx('shatter'); shake += .15; for (const e of enemies) if (alive(e) && segD(e.root.position) < 3) applyEl(e, 'ice', 12);
        }
        return this.t > 0;
      },
      remove() { scene.remove(g); for (const c of cols) { const i = colliders.indexOf(c); if (i >= 0) colliders.splice(i, 1); } }
    });
  },

  /* ===== Coiotes Fantasmas ===== */
  coiotes(P) {
    if (!WS_FOX) return wsNoTarget();
    const own = ownerPos(), oH = ownerH(), o0 = own().clone(), f = fwd(), pack = [];
    if (oH === H) hshot('Spellcast_Raise', .6, 1.6); samp('phaser', .5, .6); sfx('combo');
    burst(add, o0.clone().setY(1), 40, P.c, 6, .4, .6, { tile: 1 }); shock(o0.clone().setY(.15), P.c, 4, .45, 'ring');
    for (let k = 0; k < 3; k++) {
      const g = new THREE.Group(), body = SkeletonUtils.clone(WS_FOX.scene), mat = WS_FOX.mat.clone(); mat.onBeforeCompile = WS_FOX.mat.onBeforeCompile; mat.customProgramCacheKey = () => 'ghost';
      body.traverse(o => { if (o.isMesh) { o.material = mat; o.frustumCulled = false; o.castShadow = false; } }); body.scale.setScalar(.02); g.add(body);
      const halo = glowSprite(P.c, 3.2); halo.position.y = .8; halo.material.opacity = .45; g.add(halo);
      const a = (k - 1) * .7, sp = f.clone().applyAxisAngle(new V3(0, 1, 0), a); g.position.copy(o0).addScaledVector(sp, 1.5).setY(0); g.rotation.y = Math.atan2(sp.x, sp.z); scene.add(g);
      const mixer = new THREE.AnimationMixer(body), run = mixer.clipAction(WS_FOX.run); run.play(); run.time = Math.random();
      pack.push({ g, body, mat, mixer, halo, tgt: null, bites: 0, bt: 0, vel: sp.clone().multiplyScalar(10), jump: 0 });
    }
    kitObjs.push({
      t: 8,
      update(dt) {
        this.t -= dt; const fade = this.t < .5 ? Math.max(0, this.t / .5) : Math.min(1, (8 - this.t) * 3);
        for (const c of pack) {
          c.mixer.update(dt * 1.25); c.mat.opacity = .95 * fade; c.halo.material.opacity = .4 * fade; c.bt -= dt;
          const p = c.g.position;
          if (!c.tgt || !alive(c.tgt) || c.bites >= 2) {
            const taken = pack.filter(o => o !== c).map(o => o.tgt).filter(Boolean), last = c.tgt; c.bites = 0;
            c.tgt = nearest(p, 26, [...taken, last].filter(Boolean)) || nearest(p, 26, last && alive(last) ? [last] : []) || nearest(p, 26);
          }
          let goal; if (c.tgt) goal = c.tgt.root.position.clone(); else { const o = own(), a = time * 1.6 + pack.indexOf(c) * 2.09; goal = new V3(o.x + Math.cos(a) * 3, 0, o.z + Math.sin(a) * 3); }
          const d = goal.clone().sub(p).setY(0), D = d.length(), reach = c.tgt ? (c.tgt.T.rad || .6) * .5 + .9 : .5;
          const want = D > reach ? d.setLength(c.tgt ? 13 : Math.min(10, D * 3)) : new V3(); c.vel.lerp(want, Math.min(1, dt * 6));
          p.addScaledVector(c.vel, dt); collide(p, .35);
          if (c.vel.lengthSq() > .5) { const ry = Math.atan2(c.vel.x, c.vel.z); let dr = ry - c.g.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); c.g.rotation.y += dr * Math.min(1, dt * 10); }
          if (c.jump > 0) { c.jump -= dt; p.y = Math.sin((1 - c.jump / .35) * Math.PI) * .9; } else p.y = 0;
          if (c.tgt && D <= reach + .3 && c.bt <= 0) {
            c.bt = .55; c.bites++; c.jump = .35; const e = c.tgt, q = chest(e);
            hit(e, 16, P.hex); if (!e.dead) { markE(e); e.stun = Math.max(e.stun, e.T.boss ? .1 : .3); }
            burst(add, q, 14, P.c, 5, .3, .35, { tile: 1 }); samp('bone', .4, 1.4); sfx('ehit');
          }
          if (fade > .05) {
            for (let q = 0; q < 2; q++) add.emit(p.x + rand(-.45, .45), p.y + rand(.2, 1.2), p.z + rand(-.45, .45), -c.vel.x * .2, rand(.6, 1.8), -c.vel.z * .2, Math.random() < .3 ? [2.4, 1.2, 3.6] : P.c, rand(.2, .5), .5, { tile: q ? 1 : 0, a: .7 * fade });
            if (Math.random() < .35) smoke.emit(p.x, p.y + .5, p.z, -c.vel.x * .1, .6, -c.vel.z * .1, [.5, .25, .9], rand(.8, 1.4), .7, { tile: 2, a: .25 * fade, grow: 1.6 });
          }
        }
        if (this.t <= 0) for (const c of pack) { const p = c.g.position.clone().setY(.6); burst(add, p, 20, P.c, 5, .35, .5, { tile: 1 }); puff(p, 4, [.5, .3, .8], 2, 1.2, .8, { a: .4 }); }
        return this.t > 0;
      },
      remove() { for (const c of pack) { scene.remove(c.g); c.mixer.stopAllAction(); c.mat.dispose(); } }
    });
  },

  /* ===== Duelo ao Meio-Dia ===== */
  duelo(P) {
    const tg = frontEnemies(32, .42, 6); if (!tg.length) return wsNoTarget();
    const oH = ownerH(), local = oH === H, rets = [];
    if (local) { slowmo = Math.max(slowmo, 1.7); wsGold = 1.35; pop('wavebn', 'Meio-Dia', '#ffd27a'); fovK = 6; }
    samp('bell', .55, .9); if (local) hshot('1H_Ranged_Aiming', 1.2, 1.4);
    for (const e of tg) { const s = new THREE.Sprite(reticleMat()); s.renderOrder = 20; s.scale.setScalar(2.4); scene.add(s); rets.push({ s, e, k: 0 }); }
    kitObjs.push({
      t: .2 + 6 * .075 + .25,
      update(dt) { this.t -= dt; for (const r of rets) { r.k += dt; if (!alive(r.e)) { r.s.visible = false; continue; } r.s.position.copy(chest(r.e)); r.s.material.rotation += dt * 4; r.s.scale.setScalar(Math.max(.9, 2.4 - r.k * 12)); } return this.t > 0; },
      remove() { for (const r of rets) { scene.remove(r.s); r.s.material.dispose(); } }
    });
    for (let k = 0; k < 6; k++) delayed(.2 + k * .075, () => {
      let e = tg[k % tg.length]; if (!alive(e)) e = tg.find(alive); if (!e) return;
      const A = handOf(oH, false), B = chest(e), dir = B.clone().sub(A).normalize();
      beam(A, B, [1, 2.1, 4], 6, .16); beam(A, B, [3, 3, 3], 2, .1); burst(add, A.clone().addScaledVector(dir, .3), 10, [3, 2.2, 1], 5, .22, .12, { tile: 1 }); flashL(A, [3, 2.2, 1], 30, 8);
      burst(add, B, 18, [3, 1.8, .6], 8, .3, .25, { tile: 1 }); shock(B, [3, 2.3, 1], 1.4, .22, 'sphere', { a: .6 });
      hit(e, 44, '#ffd27a', true); if (!e.dead && !e.T.boss) { e.kv.add(dir.setY(0).setLength(9)); e.stun = Math.max(e.stun, .4); }
      sfx('gun'); samp('metalH', .35, 1.6); shake += .06; if (local) hshot('1H_Ranged_Shoot', .14, 2.6);
    });
  }
};

/* ---------- recursos compartilhados ---------- */
let _dyn = null;
function dynKit() {
  if (_dyn) return _dyn;
  const c = document.createElement('canvas'), e = document.createElement('canvas'); c.width = e.width = 256; c.height = e.height = 128;
  const x = c.getContext('2d'), y = e.getContext('2d'); x.fillStyle = '#8a2216'; x.fillRect(0, 0, 256, 128); y.fillStyle = '#000'; y.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,180,140'},${Math.random() * .08})`; x.fillRect(0, Math.random() * 128, 256, 1 + Math.random() * 3); }
  x.fillStyle = '#b89462'; x.fillRect(0, 14, 256, 8); x.fillRect(0, 106, 256, 8); x.fillStyle = 'rgba(0,0,0,.35)'; for (let i = 0; i < 256; i += 6) { x.fillRect(i, 14, 2, 8); x.fillRect(i + 3, 106, 2, 8); }
  for (const ctx of [x, y]) for (const cx of [64, 192]) {
    ctx.save(); ctx.translate(cx, 64); ctx.strokeStyle = ctx === x ? '#ffb24a' : '#ffffff'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.shadowColor = '#ff7a20'; ctx.shadowBlur = 10;
    ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(22, 0); ctx.lineTo(0, 30); ctx.lineTo(-22, 0); ctx.closePath(); ctx.moveTo(0, -30); ctx.lineTo(0, 30); ctx.moveTo(-11, -12); ctx.lineTo(11, 12); ctx.moveTo(11, -12); ctx.lineTo(-11, 12); ctx.stroke(); ctx.restore();
  }
  const map = new THREE.CanvasTexture(c), emap = new THREE.CanvasTexture(e); map.colorSpace = THREE.SRGBColorSpace; emap.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshStandardMaterial({ map, emissiveMap: emap, emissive: new THREE.Color(1, .45, .12), emissiveIntensity: 6, roughness: .75 });
  const geo = new THREE.CylinderGeometry(.12, .12, .74, 14), cap = new THREE.CylinderGeometry(.12, .12, .02, 14), fuseG = new THREE.CylinderGeometry(.014, .014, .16, 5), capM = toon('#3a2418'), fuseM = toon('#d8c89a');
  _dyn = {
    make() {
      const g = new THREE.Group(), m = new THREE.Mesh(geo, mat); m.castShadow = true; g.add(m);
      const c1 = new THREE.Mesh(cap, capM); c1.position.y = .37; g.add(c1); const fz = new THREE.Mesh(fuseG, fuseM); fz.position.y = .45; fz.rotation.z = .3; g.add(fz);
      const tip = new THREE.Object3D(); tip.position.y = .08; fz.add(tip); g.userData.fuse = tip; g.userData.spark = glowSprite([3, 1.7, .5], .9); return g;
    }
  };
  return _dyn;
}
let _sand = null;
function sandTex() {
  if (_sand) return _sand; const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.lineCap = 'round';
  for (let i = 0; i < 190; i++) {
    const y = rand(0, 300), l = rand(60, 260), sx = rand(0, 256), sh = rand(150, 235), a = rand(.12, .5); x.lineWidth = rand(2, 16);
    x.strokeStyle = `rgba(${sh | 0},${(sh * .74) | 0},${(sh * .5) | 0},${a})`;
    for (const o of [0, -256]) { x.beginPath(); x.moveTo(sx + o, y); x.quadraticCurveTo(sx + o + l * .5, y - 10, sx + o + l, y - 26); x.stroke(); }
  }
  x.globalCompositeOperation = 'destination-in'; const gr = x.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.22, 'rgba(0,0,0,1)'); gr.addColorStop(.78, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 256, 256);
  _sand = new THREE.CanvasTexture(c); _sand.colorSpace = THREE.SRGBColorSpace; _sand.wrapS = _sand.wrapT = THREE.RepeatWrapping; return _sand;
}
function fireball(p, r) {
  const s = glowSprite([2.2, .85, .2], 1); s.position.copy(p); s.renderOrder = 9; scene.add(s); const s2 = glowSprite([2.4, 1.6, .7], 1); s2.position.copy(p); scene.add(s2);
  kitObjs.push({ t: 0, update(dt) { this.t += dt; const u = this.t / .45; s.scale.setScalar(r * (.35 + .65 * Math.sqrt(Math.min(1, u)))); s.material.opacity = Math.max(0, 1 - u * u); s2.scale.setScalar(r * .5 * (1 - u * .5)); s2.material.opacity = Math.max(0, 1 - u * 1.6); s.position.y = p.y + u * 1.2; return u < 1; }, remove() { scene.remove(s, s2); s.material.dispose(); s2.material.dispose(); } });
}
let _ice = null;
function iceKit() {
  if (_ice) return _ice;
  const geo = [];
  for (let v = 0; v < 6; v++) {
    const g = new THREE.CylinderGeometry(0, 1, 1, 5 + (v % 2), 3), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > .49) continue; const k = .18 * (1 - (y + .5) * .5); p.setX(i, p.getX(i) + rand(-k, k)); p.setZ(i, p.getZ(i) + rand(-k, k)); p.setY(i, y + rand(-.04, .04)); }
    g.translate(0, .5, 0); g.computeVertexNormals(); geo.push(g);
  }
  const mat = new THREE.MeshStandardMaterial({ color: new THREE.Color('#a9d8ff'), roughness: .06, metalness: .15, transparent: true, opacity: .82, emissive: new THREE.Color('#3a86ff'), emissiveIntensity: 1.1, flatShading: true, envMapIntensity: 2.6 });
  const glow = new THREE.MeshBasicMaterial({ color: HDR(.45, 1.1, 2.4), transparent: true, opacity: .32, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.BackSide });
  return (_ice = { geo, mat, glow });
}
let _ret = null;
function reticleMat() {
  if (!_ret) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.translate(64, 64);
    x.strokeStyle = '#ffd27a'; x.lineWidth = 6; x.shadowColor = '#ff8a2a'; x.shadowBlur = 10; x.beginPath(); x.arc(0, 0, 40, 0, 6.283); x.stroke();
    x.strokeStyle = '#ff5a3a'; x.lineWidth = 5; for (let i = 0; i < 4; i++) { x.rotate(Math.PI / 2); x.beginPath(); x.moveTo(0, 26); x.lineTo(0, 56); x.stroke(); }
    x.fillStyle = '#fff'; x.beginPath(); x.arc(0, 0, 5, 0, 6.283); x.fill(); _ret = new THREE.CanvasTexture(c); _ret.colorSpace = THREE.SRGBColorSpace;
  }
  return new THREE.SpriteMaterial({ map: _ret, color: new THREE.Color(1, .85, .6), transparent: true, opacity: .9, depthTest: false, depthWrite: false });
}
let WS_FOX = null, wsGold = 0;
function prepWS(g) {
  if (!g || !g.coiote) return; const src = g.coiote;
  const mat = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: new THREE.Color(1.1, .42, 2.6), roughness: 1, metalness: 0, transparent: true, opacity: .95, depthWrite: false, blending: THREE.AdditiveBlending });
  mat.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat wsF=clamp(1.-abs(dot(normalize(normal),normalize(vViewPosition))),0.,1.);totalEmissiveRadiance*=.22+2.2*pow(wsF,1.8);'); };
  src.scene.traverse(o => { if (o.isMesh && !o.geometry.attributes.normal) o.geometry.computeVertexNormals(); });
  WS_FOX = { scene: src.scene, mat, run: src.animations.find(a => a.name === 'Run') || src.animations[0] };
}
{ const _uk = updKits; updKits = function (dt) { _uk(dt); if (wsGold > 0) wsGold = Math.max(0, wsGold - dt * 1.2); post.uniforms.gold.value = Math.min(1, wsGold) * .8; }; }
{ const _rk2 = resetKits; resetKits = function () { _rk2(); wsGold = 0; post.uniforms.gold.value = 0; }; }
