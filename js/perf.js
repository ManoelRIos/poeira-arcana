/* Poeira Arcana — desempenho.
   1) Personagens: as peças rígidas presas aos ossos (chapéu, cabelo, lenço, abas, distintivo, chifres, presas, armas
      dos inimigos...) viram UMA malha com esqueleto por personagem. Antes cada peça era uma chamada de desenho (e outra
      na sombra): 15 a 40 por personagem. Agora são 1 a 3, e a cena tem centenas de objetos a menos para atualizar.
   2) Esqueletos: corpo, olhos, sobrancelhas e peças usam o mesmo esqueleto (os ossos são calculados uma vez só).
   3) Shaders: os dos inimigos e dos retratos são compilados durante o carregamento; os de efeitos novos são compilados
      em paralelo sem travar o jogo (o efeito aparece um instante depois, só na primeira vez em que surge).
   Script clássico: compartilha o escopo global com os demais arquivos de js/ (ordem definida em js/boot.js). */

const PERF = { rig: true, parts: 0, meshes: 0, warm: false, pend: 0, asyncN: 0 };

/* ---------- material único das peças: cor, aspereza, metal, brilho e granulado vêm de cada vértice ---------- */
const RIGMAT = new Map();
function rigPatch(sh) {
  const miss = [], r = (s, a, b) => { if (!s.includes(a)) { miss.push(a); return s; } return s.replace(a, b); };
  let v = sh.vertexShader, f = sh.fragmentShader;
  v = r(v, '#include <common>', '#include <common>\nattribute vec4 gq; attribute vec4 gm; varying vec4 vGq; varying vec4 vGm;');
  v = r(v, '#include <begin_vertex>', '#include <begin_vertex>\nvGq = gq; vGm = gm;');
  v = r(v, 'vec4 gp = vec4(transformed, 1.);', 'vec4 gp = vec4(position, 1.);'); /* granulado preso à peça, sem "nadar" com a animação */
  f = r(f, 'uniform float gS, gK, gB, gT, gR;', 'uniform float gT, gR; varying vec4 vGq; varying vec4 vGm;\n#define gS vGq.x\n#define gK vGq.y\n#define gB vGq.z\n');
  f = r(f, 'roughnessFactor = clamp(roughnessFactor * (.82 + .36 * gN), .04, 1.);', 'roughnessFactor = clamp(vGq.w * mix(1., .82 + .36 * gN, step(.001, gK)), .04, 1.);');
  f = r(f, '#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = vGm.x;');
  f = r(f, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vGm.yzw;');
  sh.vertexShader = v; sh.fragmentShader = f; return miss;
}
function rigStd(side) {
  const k = 's' + side; let m = RIGMAT.get(k); if (m) return m;
  m = realMat('#ffffff', { rough: .8, metal: 0, grain: .2, scale: 75, local: true, bump: .35, sat: 1 });
  const ob = m.onBeforeCompile; m.onBeforeCompile = (sh, rr) => { ob(sh, rr); rigPatch(sh); };
  m.customProgramCacheKey = () => 'rigL'; m.color.setRGB(1, 1, 1); m.vertexColors = true; m.side = side; m.userData = { rigMat: 1, keep: true };
  RIGMAT.set(k, m); return m;
}
function rigBasic(side) {
  const k = 'b' + side; let m = RIGMAT.get(k); if (m) return m;
  m = new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, side }); m.userData = { rigMat: 1, keep: true };
  RIGMAT.set(k, m); return m;
}
/* confere uma vez se o shader do material realista ainda tem os trechos que trocamos; se não tiver, nada é juntado */
try {
  const m = realMat('#ffffff', { rough: .8, grain: .2, scale: 75, local: true, bump: .35 }), sh = { uniforms: {}, vertexShader: THREE.ShaderLib.physical.vertexShader, fragmentShader: THREE.ShaderLib.physical.fragmentShader, defines: {} };
  if (typeof m.onBeforeCompile !== 'function') throw new Error('sem shader'); m.onBeforeCompile(sh); const miss = rigPatch(sh);
  if (miss.length) { PERF.rig = false; console.warn('perf: peças não serão juntadas (shader mudou):', miss); }
  m.dispose();
} catch (err) { PERF.rig = false; console.warn('perf', err); }

/* ---------- junta as peças rígidas de um personagem ---------- */
const _rM = new THREE.Matrix4(), _rB = new THREE.Matrix4(), _rN = new THREE.Matrix3(), _rV = new V3(), _rC = new THREE.Color();
function rigOk(mesh) {
  const m = mesh.material; if (!m || Array.isArray(m) || m.transparent || m.wireframe || m.side === THREE.BackSide || mesh.renderOrder || mesh.isInstancedMesh || mesh.isSkinnedMesh || mesh.morphTargetInfluences) return 0;
  const g = mesh.geometry; if (!g || !g.attributes.position || (g.morphAttributes && g.morphAttributes.position)) return 0; /* grupos da geometria não importam com material único */
  if (m.map || m.normalMap || m.emissiveMap || m.alphaMap || m.roughnessMap || m.metalnessMap || m.aoMap || m.lightMap || m.bumpMap || m.displacementMap || m.envMap || m.vertexColors || m.flatShading || m.alphaTest > 0 || m.userData.rigMat) return 0;
  const custom = m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile, gr = m.userData.grain;
  if (m.isMeshStandardMaterial && !m.isMeshPhysicalMaterial) {
    if (custom && !(gr && m.customProgramCacheKey && m.customProgramCacheKey() === 'realL' && !gr.gT.value && !gr.gR.value)) return 0;
    return 1;
  }
  if (m.isMeshBasicMaterial && !custom) return 2;
  return 0;
}
function mergeRig(root, o = {}) {
  if (!PERF.rig || !root || root.userData.rigDone) return root; root.userData.rigDone = true;
  root.updateMatrixWorld(true);
  let skel = null; root.traverse(m => { if (m.isSkinnedMesh && m.skeleton && (!skel || m.skeleton.bones.length > skel.bones.length)) skel = m.skeleton; });
  if (!skel) return root;
  const bi = new Map(skel.bones.map((b, i) => [b, i])), keep = new Set(Object.values(root.userData.mon || {}));
  const groups = new Map(), victims = [], boneM = new Map();
  const walk = (obj, bone, vis) => {
    const u = obj.userData; if (obj !== root && (u.dyn || u.noMerge || u.wing !== undefined || u.tail || keep.has(obj))) return;
    if (obj !== root && !o.weapons && /^(handslot|arma_)/.test(obj.name)) return;
    vis = vis && obj.visible; if (obj.isBone) bone = bi.has(obj) ? obj : null;
    if (obj.isMesh && bone && vis) { const kind = rigOk(obj); if (kind) {
      const key = kind + '|' + obj.material.side; let G = groups.get(key); if (!G) groups.set(key, G = { kind, side: obj.material.side, list: [], cast: false, nv: 0, ni: 0 });
      const g = obj.geometry; G.list.push({ mesh: obj, bone }); G.cast = G.cast || obj.castShadow; G.nv += g.attributes.position.count; G.ni += g.index ? g.index.count : g.attributes.position.count; victims.push(obj);
    } }
    for (const c of obj.children) walk(c, bone, vis);
  };
  walk(root, null, true);
  if (victims.length < 2) return root;
  for (const G of groups.values()) {
    if (G.list.length < 2) { for (const it of G.list) victims.splice(victims.indexOf(it.mesh), 1); continue; }
    const P = new Float32Array(G.nv * 3), N = new Float32Array(G.nv * 3), Cc = new Float32Array(G.nv * 3), I = G.nv > 65535 ? new Uint32Array(G.ni) : new Uint16Array(G.ni);
    const SI = new Uint16Array(G.nv * 4), SW = new Float32Array(G.nv * 4), Q = G.kind === 1 ? new Float32Array(G.nv * 4) : null, Mm = G.kind === 1 ? new Float32Array(G.nv * 4) : null;
    let ov = 0, oi = 0;
    for (const { mesh, bone } of G.list) {
      const g = mesh.geometry, pa = g.attributes.position, na = g.attributes.normal, m = mesh.material, n = pa.count, b = bi.get(bone);
      let B = boneM.get(bone); if (!B) { B = new THREE.Matrix4().copy(skel.boneInverses[b]).invert().multiply(_rB.copy(bone.matrixWorld).invert()); boneM.set(bone, B); }
      _rM.multiplyMatrices(B, mesh.matrixWorld); _rN.getNormalMatrix(_rM); const flip = _rM.determinant() < 0, k = Math.cbrt(Math.abs(_rM.determinant())) || 1;
      let nrm = na; if (!nrm) { const t = g.clone(); t.computeVertexNormals(); nrm = t.attributes.normal; }
      _rC.copy(m.color); const gr = m.userData.grain, em = m.emissive, ei = m.emissiveIntensity ?? 1;
      for (let i = 0; i < n; i++) {
        const j = ov + i; _rV.fromBufferAttribute(pa, i).applyMatrix4(_rM); P[j * 3] = _rV.x; P[j * 3 + 1] = _rV.y; P[j * 3 + 2] = _rV.z;
        _rV.fromBufferAttribute(nrm, i).applyMatrix3(_rN).normalize(); N[j * 3] = _rV.x; N[j * 3 + 1] = _rV.y; N[j * 3 + 2] = _rV.z;
        Cc[j * 3] = _rC.r; Cc[j * 3 + 1] = _rC.g; Cc[j * 3 + 2] = _rC.b; SI[j * 4] = b; SW[j * 4] = 1;
        if (Q) { Q[j * 4] = gr ? gr.gS.value / k : 1; Q[j * 4 + 1] = gr ? gr.gK.value : 0; Q[j * 4 + 2] = gr ? gr.gB.value : 0; Q[j * 4 + 3] = m.roughness;
          Mm[j * 4] = m.metalness; Mm[j * 4 + 1] = em ? em.r * ei : 0; Mm[j * 4 + 2] = em ? em.g * ei : 0; Mm[j * 4 + 3] = em ? em.b * ei : 0; }
      }
      const ix = g.index; const ni = ix ? ix.count : n;
      for (let i = 0; i < ni; i += 3) { const a = ix ? ix.getX(i) : i, c1 = ix ? ix.getX(i + 1) : i + 1, c2 = ix ? ix.getX(i + 2) : i + 2; I[oi + i] = a + ov; I[oi + i + 1] = (flip ? c2 : c1) + ov; I[oi + i + 2] = (flip ? c1 : c2) + ov; }
      ov += n; oi += ni; PERF.parts++;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3)); geo.setAttribute('color', new THREE.BufferAttribute(Cc, 3));
    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(SW, 4));
    if (Q) { geo.setAttribute('gq', new THREE.BufferAttribute(Q, 4)); geo.setAttribute('gm', new THREE.BufferAttribute(Mm, 4)); }
    geo.setIndex(new THREE.BufferAttribute(I, 1)); geo.computeBoundingBox(); geo.computeBoundingSphere();
    const sm = new THREE.SkinnedMesh(geo, G.kind === 1 ? rigStd(G.side) : rigBasic(G.side)); sm.name = 'pecas_' + (G.kind === 1 ? 'std' : 'brilho') + G.side;
    sm.bind(skel, new THREE.Matrix4()); sm.castShadow = G.cast && G.kind === 1; sm.receiveShadow = false; sm.frustumCulled = false; sm.userData.keep = true; sm.userData.rig = true;
    root.add(sm); PERF.meshes++;
  }
  /* tira as peças originais e os grupos que ficaram vazios */
  const vs = new Set(victims);
  for (const v of victims) { let p = v.parent; if (!p) continue; for (const c of [...v.children]) if (!vs.has(c)) p.attach(c); p.remove(v);
    while (p && p !== root && !p.isBone && !p.children.length && !/^handslot/.test(p.name) && !Object.keys(p.userData).length) { const q = p.parent; if (!q) break; q.remove(p); p = q; } }
  return root;
}

/* ---------- um esqueleto só por personagem ---------- */
function sameSkel(a, b) { if (a === b) return true; if (a.bones.length !== b.bones.length) return false; for (let i = 0; i < a.bones.length; i++) if (a.bones[i] !== b.bones[i] || !a.boneInverses[i].equals(b.boneInverses[i])) return false; return true; }
function shareSkeletons(root) {
  const list = []; root.traverse(o => { if (o.isSkinnedMesh && o.skeleton) list.push(o); });
  for (let i = 1; i < list.length; i++) for (let j = 0; j < i; j++) { const a = list[j].skeleton; if (list[i].skeleton !== a && sameSkel(a, list[i].skeleton)) { list[i].skeleton = a; break; } }
  return root;
}

/* buildPerson final (depois do bestiário): junta as peças. Heróis mantêm armas e encaixes das mãos separados. */
{
  const _bp = buildPerson;
  buildPerson = function (lookKey, noWeapon) {
    const r = _bp(lookKey, noWeapon);
    try {
      mergeRig(r, { weapons: !HEROES[lookKey] }); shareSkeletons(r); if (!HEROES[lookKey] && window.enableCulling) enableCulling(r);
      r.traverse(o => { if (o.isSkinnedMesh && /Eye/i.test(o.name)) o.castShadow = false; }); /* olhos e sobrancelhas não fazem sombra visível */
    } catch (err) { console.warn('perf: peças', lookKey, err); }
    return r;
  };
}
/* toda cópia de personagem (inimigos, amigos do online, retratos) já sai com o esqueleto compartilhado */
{
  const SU = window.SkeletonUtils, _cl = SU.clone;
  window.SkeletonUtils = Object.assign({}, SU, { clone(o) { const c = _cl(o); try { shareSkeletons(c); } catch (err) { } return c; } });
}

/* ---------- criaturas montadas em peças: junta as peças paradas dentro de cada grupo animado ---------- */
function mergeStatic(root, skip) {
  const work = [];
  root.traverse(c => { if (c.isMesh) return; const by = new Map(); for (const m of c.children) { if (!m.isMesh || m.isSkinnedMesh || m.isInstancedMesh || skip.has(m) || Array.isArray(m.material) || m.material.transparent || m.renderOrder || !m.visible || (m.geometry.morphAttributes && m.geometry.morphAttributes.position)) continue; const k = m.material.uuid + '|' + m.castShadow; let a = by.get(k); if (!a) by.set(k, a = []); a.push(m); } for (const a of by.values()) if (a.length > 1) work.push([c, a]); });
  for (const [c, list] of work) {
    let nv = 0, ni = 0; for (const m of list) { const g = m.geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let ov = 0, oi = 0;
    for (const m of list) {
      m.updateMatrix(); const g = m.geometry, pa = g.attributes.position, n = pa.count; let na = g.attributes.normal; if (!na) { const t = g.clone(); t.computeVertexNormals(); na = t.attributes.normal; }
      _rN.getNormalMatrix(m.matrix); const flip = m.matrix.determinant() < 0;
      for (let i = 0; i < n; i++) { _rV.fromBufferAttribute(pa, i).applyMatrix4(m.matrix); P.set([_rV.x, _rV.y, _rV.z], (ov + i) * 3); _rV.fromBufferAttribute(na, i).applyMatrix3(_rN).normalize(); N.set([_rV.x, _rV.y, _rV.z], (ov + i) * 3); }
      const ix = g.index, k = ix ? ix.count : n; for (let i = 0; i < k; i += 3) { const a = ix ? ix.getX(i) : i, b = ix ? ix.getX(i + 1) : i + 1, d = ix ? ix.getX(i + 2) : i + 2; I[oi + i] = a + ov; I[oi + i + 1] = (flip ? d : b) + ov; I[oi + i + 2] = (flip ? b : d) + ov; }
      ov += n; oi += k;
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3)); geo.setIndex(new THREE.BufferAttribute(I, 1)); geo.computeBoundingSphere();
    const mm = new THREE.Mesh(geo, list[0].material); mm.castShadow = list[0].castShadow; mm.receiveShadow = list[0].receiveShadow; mm.userData = Object.assign({}, list[0].userData); c.add(mm);
    for (const m of list) { for (const ch of [...m.children]) c.attach(ch); c.remove(m); }
  }
}
if (typeof makeCreature === 'function') {
  const _mc = makeCreature;
  makeCreature = function (type) {
    const e = _mc(type);
    try { if (e && e.root) { const skip = new Set(); const add2 = v => { if (v && v.isObject3D) skip.add(v); else if (Array.isArray(v)) v.forEach(x => add2(x && x.g ? x.g : x)); }; for (const v of Object.values(e.cr || {})) add2(v); e.root.updateMatrixWorld(true); mergeStatic(e.root, skip); } } catch (err) { console.warn('perf: criatura', type, err); }
    return e;
  };
}

/* ---------- shaders compilados antes de precisar ---------- */
function perfIdle(fn) { (window.requestIdleCallback || (f => setTimeout(f, 30)))(fn, { timeout: 400 }); }
function prewarmEnemies() {
  const types = Object.keys(TYPES).filter(t => !TYPES[t].make && !TYPES[t].proc && t !== 'golem' && TYPES[t].file && assets && assets[TYPES[t].file]);
  const keepEid = typeof eidSeq !== 'undefined' ? eidSeq : 0; let n = 0;
  for (const t of types) {
    try {
      const e = makeEnemy(t); if (!e || !e.root) continue;
      if (n === 0 && ELITE) { for (const k of Object.keys(ELITE).slice(0, 2)) try { applyElite(e, k); } catch (err) { } }
      renderer.compile(e.root, camera, scene); e.mixer.stopAllAction(); n++;
    } catch (err) { console.warn('perf: aquecer', t, err); }
  }
  /* criaturas procedurais também */
  for (const t of Object.keys(TYPES).filter(t => TYPES[t].proc)) { try { const e = makeEnemy(t); if (e && e.root) { renderer.compile(e.root, camera, scene); if (e.mixer) e.mixer.stopAllAction(); } } catch (err) { } }
  try { if (typeof eidSeq !== 'undefined') eidSeq = keepEid; } catch (err) { }
  return n;
}
function prewarmPortraits() {
  if (typeof mmoPortrait !== 'function') return; const list = Object.keys(TYPES).filter(t => TYPES[t].file && assets && assets[TYPES[t].file]); let i = 0;
  const go = () => { if (i >= list.length) return; try { mmoPortrait(list[i]); } catch (err) { } i++; perfIdle(go); };
  perfIdle(go);
}
/* chamado pelo carregamento (js/main.js) antes de liberar o botão de jogar */
function perfAfterLoad() {
  if (PERF.warm) return; PERF.warm = true;
  const t0 = performance.now(); let n = 0;
  try { n = prewarmEnemies(); } catch (err) { console.warn('perf', err); }
  PERF.warmMs = Math.round(performance.now() - t0); PERF.warmN = n;
  prewarmPortraits();
}

/* ---------- efeitos novos: compila em paralelo (KHR_parallel_shader_compile) e só mostra quando estiver pronto ---------- */
const PERF_HID = 30, PERF_HIDM = (1 << PERF_HID) >>> 0, PERF_WAIT = [];
function perfFresh(o) { let f = false; o.traverse(x => { if (f) return; const m = x.material; if (!m) return; const ms = Array.isArray(m) ? m : [m]; for (const mm of ms) if (!renderer.properties.get(mm).currentProgram) { f = true; break; } }); return f; }
function perfCheckAdd(o) {
  if (!perfFresh(o)) return;
  let mats; try { mats = renderer.compile(o, camera, scene); } catch (err) { return; }
  const progs = []; if (mats) for (const m of mats) { const pr = renderer.properties.get(m).currentProgram; if (pr && pr.isReady && !pr.isReady()) progs.push(pr); }
  if (!progs.length) return; /* já estava no cache (ou o navegador não compila em paralelo) */
  const saved = []; o.traverse(x => { saved.push([x, x.layers.mask]); x.layers.set(PERF_HID); });
  PERF_WAIT.push({ progs, saved, t: performance.now() }); PERF.pend = PERF_WAIT.length; PERF.asyncN++;
}
function perfPoll() {
  for (let i = PERF_WAIT.length - 1; i >= 0; i--) {
    const w = PERF_WAIT[i]; if (!w.progs.every(pr => pr.isReady()) && performance.now() - w.t < 700) continue;
    for (const [x, mk] of w.saved) if (x.layers.mask === PERF_HIDM) x.layers.mask = mk; PERF_WAIT.splice(i, 1);
  }
  PERF.pend = PERF_WAIT.length;
}
{
  const _add = THREE.Object3D.prototype.add;
  THREE.Object3D.prototype.add = function (o) {
    if (PERF.warm && state === 'play' && arguments.length === 1 && o && o.isObject3D && o !== this && !o.isLight && !o.isCamera) {
      let r = this; while (r.parent) r = r.parent; /* só o que entra na cena agora (cópias sendo montadas fora da cena não contam) */
      if (r === scene) try { perfCheckAdd(o); } catch (err) { }
    }
    return _add.apply(this, arguments);
  };
}

/* ---------- matrizes: grupos escondidos (inimigos distantes, mundos fora de uso, saguão) não são recalculados ---------- */
scene.matrixAutoUpdate = false; scene.updateMatrix(); scene.updateMatrixWorld(true);
function perfMatrix() { if (PERF_WAIT.length) perfPoll(); const ch = scene.children; for (let i = 0; i < ch.length; i++) { const c = ch[i], v = c.visible; if (c.matrixWorldAutoUpdate !== v) c.matrixWorldAutoUpdate = v; } }

/* ---------- painel de desempenho (tecla F3) ---------- */
const PERFHUD = { on: false, el: null, t: 0, n: 0, acc: 0, worst: 0 };
function perfHud(raw) {
  if (!PERFHUD.on) return; PERFHUD.n++; PERFHUD.acc += raw; PERFHUD.worst = Math.max(PERFHUD.worst, raw); PERFHUD.t += raw; if (PERFHUD.t < .5) return;
  const i = renderer.info, fps = PERFHUD.n / PERFHUD.t;
  PERFHUD.el.textContent = `${fps.toFixed(0)} FPS · ${(PERFHUD.acc / PERFHUD.n * 1000).toFixed(1)} ms (pior ${(PERFHUD.worst * 1000).toFixed(0)})\n${PERF.calls} desenhos · ${(PERF.tris / 1000).toFixed(0)} mil triângulos\n${i.programs.length} shaders · ${i.memory.geometries} geometrias · ${i.memory.textures} texturas\nresolução ${(DPR * 100).toFixed(0)}% · ${enemies.length} inimigos${PERF.pend ? ' · compilando ' + PERF.pend : ''}${typeof DIR !== 'undefined' ? `\ntensão da luta ${Math.round(DIR.T * 100)}%${DIR.relax > 0 ? ' (folga)' : DIR.rate > 1 ? ' (acelerando)' : ''}` : ''}${typeof TERR !== 'undefined' && TERR.burning ? ' · capim queimando ' + TERR.burning : ''}`;
  PERFHUD.t = 0; PERFHUD.n = 0; PERFHUD.acc = 0; PERFHUD.worst = 0;
}
{
  const el = document.createElement('pre'); el.id = 'perfhud'; el.className = 'hide';
  el.style.cssText = 'position:fixed;left:8px;top:8px;z-index:60;margin:0;padding:6px 9px;background:rgba(10,6,4,.72);color:#f1e4c8;font:12px/1.35 ui-monospace,Consolas,monospace;border-radius:6px;pointer-events:none;white-space:pre';
  document.body.appendChild(el); PERFHUD.el = el; window.FRAME_HOOKS = window.FRAME_HOOKS || []; FRAME_HOOKS.push((dt, raw) => perfHud(raw));
  addEventListener('keydown', e => { if (e.key === 'F3') { e.preventDefault(); PERFHUD.on = !PERFHUD.on; el.classList.toggle('hide', !PERFHUD.on); if (PERFHUD.on) { renderer.info.autoReset = false; } else renderer.info.autoReset = true; } });
  /* conta desenhos do quadro inteiro (todas as passadas) */
  const _r = composer.render.bind(composer);
  composer.render = function (d) { perfMatrix(); if (PERFHUD.on) renderer.info.reset(); _r(d); if (PERFHUD.on) { PERF.calls = renderer.info.render.calls; PERF.tris = renderer.info.render.triangles; } };
}
