/* Poeira Arcana — otimização.
   1) "Assa" o cenário estático: junta as malhas que nunca se mexem em poucos blocos por material e por região
      do mapa (milhares de draw calls viram algumas centenas, e o recorte por câmera continua funcionando).
   2) Resolução adaptativa: se o FPS cai, a resolução interna baixa um pouco; quando sobra folga, volta.
   Script clássico: compartilha o escopo global com os demais arquivos de js/ (ordem definida em js/boot.js). */

const BAKE = { cell: 48, stats: [] };
function bakeStatic(root, label) {
  if (!root || root.userData.baked) return; root.userData.baked = true;
  const t0 = performance.now(); root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), m4 = new THREE.Matrix4(), c = new THREE.Vector3();
  const canon = new Map(), buckets = new Map(), victims = [];
  const walk = (o, vis) => {
    if (o.userData.dyn) return; vis = vis && o.visible;
    for (const k of o.children) walk(k, vis);
    if (!vis || !o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || Array.isArray(o.material) || o.userData.noBake) return;
    const g = o.geometry, mat = o.material, P = g && g.attributes.position;
    if (!P || P.isInterleavedBufferAttribute || g.morphAttributes.position || mat.transparent || mat.wireframe || o.renderOrder) return;
    /* materiais realistas com os mesmos parâmetros viram um só, com a cor passada para os vértices */
    let M = mat, vc = null;
    if (mat.isMeshBasicMaterial && !mat.map && !mat.vertexColors && !mat.alphaMap) { const rk = 'B' + mat.side + (mat.fog ? 1 : 0) + mat.toneMapped + mat.blending; M = canon.get(rk); if (!M) { M = mat.clone(); M.color.setRGB(1, 1, 1); M.vertexColors = true; M.userData = { bakedMat: true }; canon.set(rk, M); } vc = mat.color; }
    else if (mat.userData.rk && mat.isMeshStandardMaterial && !mat.vertexColors) { M = canon.get(mat.userData.rk); if (!M) { M = mat.clone(); M.onBeforeCompile = mat.onBeforeCompile; M.customProgramCacheKey = mat.customProgramCacheKey; M.color.setRGB(1, 1, 1); M.vertexColors = true; M.userData = { rk: mat.userData.rk, bakedMat: true }; canon.set(mat.userData.rk, M); } vc = mat.color; }
    if (!g.boundingSphere) g.computeBoundingSphere(); c.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld);
    const key = M.uuid + '|' + Math.floor(c.x / BAKE.cell) + ',' + Math.floor(c.z / BAKE.cell) + '|' + (o.castShadow ? 1 : 0) + (o.receiveShadow ? 1 : 0);
    m4.multiplyMatrices(inv, o.matrixWorld);
    const n = P.count, ng = new THREE.BufferGeometry();
    ng.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(P.array.length === n * 3 ? P.array : Array.from({ length: n * 3 }, (_, i) => P.getComponent(i / 3 | 0, i % 3))), 3));
    if (g.attributes.normal && !g.attributes.normal.isInterleavedBufferAttribute) ng.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(g.attributes.normal.array), 3));
    ng.setAttribute('uv', g.attributes.uv && !g.attributes.uv.isInterleavedBufferAttribute ? new THREE.BufferAttribute(Float32Array.from(g.attributes.uv.array), 2) : new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    let idx = g.index ? Uint32Array.from(g.index.array) : Uint32Array.from({ length: n }, (_, i) => i);
    if (m4.determinant() < 0) for (let i = 0; i + 2 < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
    ng.setIndex(new THREE.BufferAttribute(idx, 1));
    if (!ng.attributes.normal) ng.computeVertexNormals();
    ng.applyMatrix4(m4);
    if (vc) { const C = new Float32Array(n * 3); for (let i = 0; i < n; i++) { C[i * 3] = vc.r; C[i * 3 + 1] = vc.g; C[i * 3 + 2] = vc.b; } ng.setAttribute('color', new THREE.BufferAttribute(C, 3)); }
    let b = buckets.get(key); if (!b) buckets.set(key, b = { mat: M, vc: !!vc, cast: o.castShadow, recv: o.receiveShadow, list: [] }); b.list.push(ng); victims.push(o);
  };
  for (const k of [...root.children]) walk(k, true); /* a raiz pode estar escondida (mundo fora de cena): só os filhos contam */
  let made = 0, tris = 0;
  for (const b of buckets.values()) {
    if (b.list.length < 2 && b.list[0].index.count < 300) { /* uma peça só: não vale juntar, mas ainda trocamos pelo material canônico */ }
    let nv = 0, ni = 0; for (const g of b.list) { nv += g.attributes.position.count; ni += g.index.count; }
    const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = new Float32Array(nv * 2), Cc = b.vc ? new Float32Array(nv * 3) : null, I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    let ov = 0, oi = 0;
    for (const g of b.list) { P.set(g.attributes.position.array, ov * 3); N.set(g.attributes.normal.array, ov * 3); U.set(g.attributes.uv.array, ov * 2); if (Cc) Cc.set(g.attributes.color.array, ov * 3); const ia = g.index.array; for (let i = 0; i < ia.length; i++) I[oi + i] = ia[i] + ov; ov += g.attributes.position.count; oi += ia.length; g.dispose(); }
    const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(P, 3)); mg.setAttribute('normal', new THREE.BufferAttribute(N, 3)); mg.setAttribute('uv', new THREE.BufferAttribute(U, 2)); mg.setIndex(new THREE.BufferAttribute(I, 1)); if (Cc) mg.setAttribute('color', new THREE.BufferAttribute(Cc, 3));
    mg.computeBoundingSphere(); mg.computeBoundingBox();
    const m = new THREE.Mesh(mg, b.mat); m.castShadow = b.cast; m.receiveShadow = b.recv; m.matrixAutoUpdate = false; m.userData.baked = true; root.add(m); made++; tris += ni / 3;
  }
  for (const o of victims) if (o.parent) o.parent.remove(o);
  BAKE.stats.push({ label, meshes: victims.length, blocks: made, tris: Math.round(tris), ms: Math.round(performance.now() - t0) });
}

/* mundos da arena e do menu: assados já no carregamento */
world.worlds.forEach((w, i) => { try { bakeStatic(w.root, w.name); } catch (err) { console.error('bake', err); } });
/* Fronteira: assada logo depois de construída (inclui distritos novos, trilhos e cidade) */
{ const _ef = ensureFrontier; ensureFrontier = function () { const was = FR.built; const r = _ef.apply(this, arguments);
  if (!was && FR.built) { try { const O = FR.objs; if (O) { O.chests.forEach(c => c.lid.userData.dyn = true); O.wagon.g.userData.dyn = true; }
    if (window.ER && ER.objs) { const E = ER.objs; E.train.g.userData.dyn = true; E.myst.forEach(m => m.g.userData.dyn = true); E.trov.crystals.forEach(g => g.userData.dyn = true); }
    bakeStatic(FR.W.root, 'Fronteira'); } catch (err) { console.error('bake', err); } }
  return r; }; }

/* ---------- resolução adaptativa ---------- */
const ADAPT = { k: 1, acc: 0, n: 0, cool: 0 };
function adaptRes(raw) {
  if (document.hidden || !raw || state === 'menu' || opts.quality === 'auto') return; /* na qualidade Automática quem ajusta é js/polish.js */
  ADAPT.acc += raw; ADAPT.n++; ADAPT.cool -= raw; if (ADAPT.acc < 1.5) return;
  const ms = ADAPT.acc / ADAPT.n * 1000; ADAPT.acc = 0; ADAPT.n = 0; if (ADAPT.cool > 0) return;
  const old = ADAPT.k;
  if (ms > 24 && ADAPT.k > .6) ADAPT.k = Math.max(.6, ADAPT.k - .1); else if (ms < 15 && ADAPT.k < 1) ADAPT.k = Math.min(1, ADAPT.k + .05);
  if (ADAPT.k !== old) { ADAPT.cool = 2; const base = opts.quality === 'alta' ? Math.min(window.devicePixelRatio || 1, 1.25) : opts.quality === 'media' ? 1 : .75; DPR = base * ADAPT.k; resize(); }
}
