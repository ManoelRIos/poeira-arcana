/* Poeira Arcana — Pessoas realistas.
   Corpo-base e animações CC0 de Quaternius (Universal Base Characters + Universal Animation Library).
   As roupas são pintadas por shader a partir da pose de referência do corpo; chapéus, lenços, abas do casaco
   e armas são malhas presas aos ossos. Script clássico (ordem em js/boot.js). */

/* ---------- material das roupas ---------- */
const CLOTH_GLSL = `
uniform vec3 cShirt, cVest, cCoat, cPants, cBoots, cGlove, cBelt, cArmor, cTint, cSkinT;
uniform float bare;
uniform vec4 pY, pX, fl, fl2, pH;
uniform vec3 cEye;
varying vec3 vBind;
float pHs(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float pVn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(pHs(i), pHs(i + vec3(1,0,0)), f.x), mix(pHs(i + vec3(0,1,0)), pHs(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(pHs(i + vec3(0,0,1)), pHs(i + vec3(1,0,1)), f.x), mix(pHs(i + vec3(0,1,1)), pHs(i + vec3(1,1,1)), f.x), f.y), f.z); }
float pFbm(vec3 p){ return .5 * pVn(p) + .25 * pVn(p * 2.03) + .125 * pVn(p * 4.1) + .0625 * pVn(p * 8.3); }
float clothK = 0., metalK = 0., roughK = .9, flatK = 0., eyeG = 0.;
`;
function clothFrag() {
  return `{
  vec3 p = vBind; float ax = abs(p.x);
  float arm = step(pX.x * .82, ax) * step(pX.w - .19, p.y) * step(p.y, pX.w + .17);
  float head = (1. - arm) * step(pY.y - .005, p.y);
  float torso = (1. - arm) * (1. - head) * step(pY.x, p.y);
  float legs = step(p.y, pY.x);
  vec3 skin = sampledDiffuseColor.rgb * cSkinT;
  if (fl2.y > .5) {
    /* esqueleto: osso claro no centro dos membros, vãos escuros, costelas, caveira com olhos acesos */
    vec3 bone = vec3(.86, .80, .66) * (.75 + .38 * pFbm(p * 26.)); vec3 gap = vec3(.16, .12, .09);
    float k = 1.;
    if (arm > .5) { float d = length(vec2(p.y - pX.w, p.z - pH.w)); k = 1. - smoothstep(.03, .05, d); if (ax > pX.y - .025 && ax < pX.y + .025) k = max(k, .85); }
    else if (head < .5 && p.y < pY.x) { float d = length(vec2(ax - .105, p.z - pH.w * .6)); k = 1. - smoothstep(.04, .065, d); if (abs(p.y - pY.w) < .03) k = max(k, .9); }
    else if (head < .5) { float ry = p.y + p.x * p.x * 3.; float rib = 1. - smoothstep(.22, .4, abs(fract(ry * 24.) - .5)); float cage = step(pY.x + .17, p.y) * step(p.y, pY.y - .05);
      k = mix(1. - smoothstep(.02, .03, ax), max(rib * cage, 1. - smoothstep(.012, .02, ax)), 1.); if (p.y < pY.x + .17) k = 1. - smoothstep(.02, .045, ax) + step(p.y, pY.x + .06) * .9; }
    else { k = 1.; float fz = step(pH.y - .03, p.z);
      vec2 e = vec2(ax - pH.z, p.y - pH.x); float sock = 1. - smoothstep(.018, .03, length(e * vec2(1., 1.2))) ; eyeG = (1. - smoothstep(.0, .012, length(e))) * fz;
      float nose = step(abs(p.x), (pH.x - .03 - p.y) * .6 + .004) * step(pH.x - .065, p.y) * step(p.y, pH.x - .025);
      float teeth = step(abs(p.y - (pH.x - .085)), .012) * step(ax, .03) * (.5 + .5 * step(.5, fract(p.x * 90.)));
      float cheek = smoothstep(.03, .055, ax) * step(p.y, pH.x - .02) * step(pH.x - .09, p.y) * .6;
      k = 1. - max(max(sock, nose), cheek) * fz; bone = mix(bone, bone * .55, teeth * fz); }
    skin = mix(gap, bone, clamp(k, 0., 1.));
  }
  vec3 c = skin; float kind = 0.;
  float wrin = pFbm(p * vec3(22., 55., 22.)), fine = pVn(p * 240.);
  float sleeveEnd = fl.x < .5 ? pX.x * .9 : (fl.x < 1.5 ? mix(pX.y, pX.z, .3) : pX.z - .015);
  float hand = arm * step(pX.z - .015, ax);
  float sleeve = arm * step(ax, sleeveEnd);
  float frontOpen = step(0., p.z) * step(ax, .035 + max(0., p.y - pY.x - .1) * .2);
  float torn = fl2.y > .5 ? step(.66, pFbm(p * 13. + 1.7)) : 0.;
  // camisa
  float shirt = max(torso, sleeve) * (1. - torn) * (1. - bare); /* bare: peito nu (orcs, demônios, ciclope) */
  if (fl2.z > .5) shirt *= 1. - step(0., p.z) * step(ax, .02 + max(0., p.y - pY.y + .17) * .5);
  if (fl2.y > .5) shirt *= 1. - step(0., p.z) * step(ax, .06 + (p.y - pY.x) * .25);
  if (shirt > .5) { c = cShirt; kind = 1.; }
  // colete
  if (fl.y > .5 && torso > .5 && p.y < pY.y - .03 && frontOpen < .5 && torn < .5) { c = cVest; kind = 2.; }
  // armadura no peito
  if (fl.w > .5 && torso > .5 && p.y > pY.x + .08 && p.y < pY.y - .04) { c = cArmor; kind = 3.; }
  // casaco longo
  if (fl.z > .5 && (torso > .5 || (arm > .5 && ax < pX.z - .03)) && p.y < pY.y + .01 && (frontOpen < .5 || arm > .5)) { c = cCoat; kind = 2.5; }
  // luvas
  if (hand > .5 && fl2.x > .5) { c = cGlove; kind = 2.; }
  // calças e botas
  if (legs > .5 && torn < .5) { c = cPants; kind = 1.; }
  if (legs > .5 && torn > .5 && fl2.y > .5) { c = mix(skin, cPants, .25); }
  if (p.y < pY.z) { c = cBoots; kind = 2.; flatK = 1.; if (p.y < .035) c *= .45; }
  // cinto e fivela
  if (abs(p.y - pY.x - .025) < .028 && arm < .5) { c = cBelt; kind = 2.; if (p.z > .05 && ax < .035) { c = vec3(.85, .68, .32); kind = 3.; } }
  if (kind > .5) {
    clothK = kind < 2.9 ? 1. : 0.;
    if (kind < 3.) { c *= cTint; c *= .72 + .5 * wrin; c *= .93 + .1 * fine; }
    if (kind > 1.9 && kind < 2.9) { c *= .85 + .3 * pVn(p * 70.); roughK = .58; }
    if (kind < 1.9) roughK = .93;
    if (kind > 2.9) { metalK = .85; roughK = .32 + .25 * wrin; }
    float dust = (1. - smoothstep(.0, .6, p.y)) * fl2.w; c = mix(c, vec3(.42, .33, .24), dust * (.15 + .3 * wrin));
    if (fl2.y > .5) c *= .7 + .3 * pFbm(p * 9.);
  }
  diffuseColor.rgb = c * diffuse;
}`;
}

function clothMat(src, look, B) {
  const m = src.clone(); m.metalnessMap = null; m.metalness = 0; m.roughness = 1; m.color.set(1, 1, 1); m.side = THREE.FrontSide;
  const C = h => new THREE.Color(h);
  const u = {
    cShirt: { value: C(look.shirt || '#b9ab92') }, cVest: { value: C(look.vest || '#4a3426') }, cCoat: { value: C(look.coat || '#2e2620') },
    cPants: { value: C(look.pants || '#4a4038') }, cBoots: { value: C(look.boots || '#3a2618') }, cGlove: { value: C(look.glove || '#3b2a1e') },
    cBelt: { value: C(look.belt || '#2a1a10') }, cArmor: { value: C(look.armor || '#9aa0a8') }, cTint: { value: new THREE.Color(1, 1, 1) }, cSkinT: { value: C(look.skinT || '#ffffff') }, bare: { value: look.bare ? 1 : 0 },
    pY: { value: new THREE.Vector4(B.beltY, B.neckY, B.bootY, B.kneeY) }, pX: { value: new THREE.Vector4(B.shX, B.elX, B.wrX, B.armY) },
    fl: { value: new THREE.Vector4(look.sleeves ?? 2, look.vest ? 1 : 0, look.coat ? 1 : 0, look.armor ? 1 : 0) },
    fl2: { value: new THREE.Vector4(look.glove ? 1 : 0, look.undead ? 1 : 0, look.open ? 1 : 0, look.dust ?? .7) },
    pH: { value: new THREE.Vector4(B.eyeY, B.faceZ, B.eyeX, B.armZ) }, cEye: { value: C(look.eye || '#5fd0ff') }
  };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBind;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBind = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + CLOTH_GLSL)
      .replace('#include <map_fragment>', '#include <map_fragment>\n' + clothFrag())
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, roughK, step(.5, clothK + metalK));')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += cEye * eyeG * 6.;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = metalK;')
      .replace('#include <normal_fragment_maps>', 'vec3 nGeo = normal;\n#include <normal_fragment_maps>\nnormal = normalize(mix(normal, nGeo, max(clothK * .7, flatK)));');
  };
  m.customProgramCacheKey = () => 'cloth1';
  m.userData.cloth = u;
  REALMK.set(m, () => clothMat(src, look, B));
  return m;
}

/* ---------- materiais dos acessórios ---------- */
function gear(hex, o = {}) { return realMat(hex, { rough: o.rough ?? .8, metal: o.metal ?? 0, grain: (o.grain ?? .5) * .45, scale: (o.scale ?? 30) * 2.5, local: true, bump: o.bump ?? .35 }); }

/* ---------- peças ---------- */
function latheHat(kind, col, band) {
  const g = new THREE.Group();
  const P = {
    cowboy: [[0, .13], [.06, .128], [.092, .112], [.104, .05], [.108, 0], [.2, -.004], [.235, .012], [.24, .022], [.232, .017], [.2, .006], [.11, .012]],
    flat: [[0, .085], [.095, .084], [.104, .06], [.106, 0], [.2, -.002], [.214, .004], [.21, .01], [.11, .008]],
    wide: [[0, .14], [.07, .138], [.1, .12], [.108, .05], [.11, 0], [.24, -.01], [.29, .0], [.295, .01], [.28, .008], [.11, .012]],
    witch: [[0, .42], [.02, .36], [.05, .22], [.085, .1], [.11, 0], [.22, -.01], [.3, 0], [.305, .012], [.29, .01], [.11, .014]],
    fur: [[0, .1], [.07, .098], [.11, .07], [.125, .0], [.13, -.06], [.12, -.075], [.1, -.02]]
  }[kind] || [];
  const geo = new THREE.LatheGeometry(P.map(([r, y]) => new THREE.Vector2(r, y)), 40);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i); const r = Math.hypot(x, z);
    if (kind === 'cowboy' || kind === 'wide') {
      if (r > .13) y += Math.pow(Math.abs(x) / r, 2) * .07 * (r - .13) / .14;
      if (r < .07 && y > .1) y -= .022 * (1 - r / .07);
      if (z > 0 && y > .05) x *= 1 - .12 * (z / Math.max(r, .01)) * (y / .13);
    }
    if (kind === 'witch' && y > .12) { x += Math.pow((y - .12) / .3, 2) * -.06; }
    pos.setXYZ(i, x, y, z * 1.1);
  }
  geo.computeVertexNormals();
  const fur = kind === 'fur';
  const m = new THREE.Mesh(geo, gear(col, { rough: fur ? 1 : .85, grain: fur ? 1 : .55, scale: fur ? 90 : 45 })); m.castShadow = true; g.add(m);
  if (band && !fur) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.107, .109, .022, 32, 1, true), gear(band, { rough: .5 })); b.scale.z = 1.1; b.position.y = .016; g.add(b); }
  return g;
}
function hairCap(col, len = 0) {
  const g = new THREE.Group(), mat = gear(col, { rough: .9, grain: 1, scale: 160 });
  const cap = new THREE.Mesh(new THREE.SphereGeometry(.104, 24, 14, 0, Math.PI * 2, 0, Math.PI * .56), mat); cap.scale.set(.98, 1, 1.14); cap.castShadow = true; g.add(cap);
  if (len) { let y = -.02, z = -.1; for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(.035 - i * .003, 10, 8), mat); s.scale.set(1, 1.5, 1); s.position.set(0, y, z); g.add(s); y -= .05; z -= .012; } }
  return g;
}
function bandana(col, mask) {
  const g = new THREE.Group(), mat = gear(col, { rough: .95, grain: .8, scale: 120 });
  const n = new THREE.Mesh(new THREE.CylinderGeometry(.066, .074, .055, 20, 1, true), mat); n.scale.z = 1.12; g.add(n);
  const t = new THREE.Mesh(new THREE.ConeGeometry(.07, .1, 3, 1, true), mat); t.rotation.x = Math.PI; t.scale.z = .25; t.position.set(0, -.06, .07); g.add(t);
  if (mask) { const f = new THREE.Mesh(new THREE.CylinderGeometry(.078, .07, .09, 20, 1, true, -1.9, 3.8), mat); f.position.set(0, .1, .012); f.scale.z = 1.25; g.add(f);
    const f2 = new THREE.Mesh(new THREE.ConeGeometry(.08, .09, 4, 1, true), mat); f2.rotation.set(Math.PI, Math.PI / 4, 0); f2.scale.z = .3; f2.position.set(0, .03, .085); g.add(f2); }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.material.side = THREE.DoubleSide; } }); return g;
}
function coatTail(col, side) {
  const a0 = side > 0 ? .7 : Math.PI * 2 - .7 - 3.3;
  const geo = new THREE.CylinderGeometry(.115, .16, .5, 16, 4, true, a0, 3.3);
  const pos = geo.attributes.position; for (let i = 0; i < pos.count; i++) { const y = pos.getY(i); pos.setX(i, pos.getX(i) + Math.sin(i * 1.7) * .006 * (.25 - y)); }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, gear(col, { rough: .9, grain: .7, scale: 60 })); m.material.side = THREE.DoubleSide; m.castShadow = true; return m;
}
function badge() {
  const s = new THREE.Shape(); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + Math.PI / 2, r = i % 2 ? .016 : .034; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: .006, bevelEnabled: true, bevelSize: .002, bevelThickness: .002, bevelSegments: 1 }), gear('#d9b45a', { rough: .3, metal: 1 })); return m;
}
function pauldron(col) { const m = new THREE.Mesh(new THREE.SphereGeometry(.095, 18, 10, 0, Math.PI * 2, 0, Math.PI * .5), gear(col, { rough: .35, metal: .9, grain: .4 })); m.scale.set(1, .7, 1.1); m.castShadow = true; return m; }

/* ---------- armas (no referencial da mão na pose T: dedos para fora, polegar para frente, palma para baixo) ---------- */
function wGlow(hex, s = 1) { const c = new THREE.Color(hex); return new THREE.MeshBasicMaterial({ color: new THREE.Color(c.r * 2.6 * s, c.g * 2.6 * s, c.b * 2.6 * s) }); }
function mkW(geo, mat, parent, x, y, z, rx = 0, ry = 0, rz = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; parent.add(m); return m; }
function makeWeapon(kind, o = {}) {
  const g = new THREE.Group(); g.name = 'arma_' + kind; const steel = gear('#8d9098', { rough: .35, metal: .95, grain: .4, scale: 80 }), dark = gear('#2b2b30', { rough: .45, metal: .9 }), wood = gear('#6b4024', { rough: .7, grain: 1, scale: 50 }), leather = gear('#3a2414', { rough: .8 });
  const out = o.left ? 1 : -1; // direção dos dedos
  if (kind === 'revolver') {
    mkW(new THREE.BoxGeometry(.032, .028, .1), wood, g, 0, 0, -.005, -.25);
    mkW(new THREE.BoxGeometry(.1, .03, .045), dark, g, out * .03, 0, .06);
    mkW(new THREE.CylinderGeometry(.024, .024, .05, 12), steel, g, out * .035, 0, .07, 0, 0, Math.PI / 2);
    mkW(new THREE.CylinderGeometry(.011, .012, .17, 10), steel, g, out * .14, 0, .075, 0, 0, Math.PI / 2);
    /* runa gravada no cano, discreta; sem bola de luz na ponta (arma de verdade) */
    if (o.rune) { const r = mkW(new THREE.BoxGeometry(.12, .005, .005), wGlow(o.rune, .45), g, out * .12, .013, .075); r.castShadow = false; }
    mkW(new THREE.BoxGeometry(.012, .02, .01), dark, g, out * .215, .02, .075); /* massa de mira */
    mkW(new THREE.TorusGeometry(.022, .004, 5, 12, Math.PI), dark, g, out * .02, -.022, .075, 0, 0, Math.PI); /* guarda-mato */
  } else if (kind === 'sword' || kind === 'machete' || kind === 'knife') {
    const L = kind === 'sword' ? .82 : kind === 'machete' ? .55 : .24, w = kind === 'knife' ? .022 : kind === 'machete' ? .05 : .04;
    mkW(new THREE.CylinderGeometry(.016, .018, .12, 8), leather, g, 0, 0, 0, Math.PI / 2);
    mkW(new THREE.BoxGeometry(kind === 'sword' ? .16 : .06, .02, .02), dark, g, 0, 0, .065);
    const b = mkW(new THREE.BoxGeometry(w, .006, L), kind === 'machete' ? gear('#7c766c', { rough: .5, metal: .85, grain: 1, scale: 40 }) : steel, g, 0, 0, .075 + L / 2);
    const tip = mkW(new THREE.ConeGeometry(w / 1.4, w * 1.6, 4), b.material, g, 0, 0, .075 + L + w * .8, Math.PI / 2, 0, 0); tip.scale.set(1, 1, .15);
    if (o.rune) { const r = mkW(new THREE.BoxGeometry(.006, .008, L * .8), wGlow(o.rune, .8), g, 0, .002, .1 + L * .45); r.castShadow = false; }
  } else if (kind === 'axe') {
    mkW(new THREE.CylinderGeometry(.02, .024, .85, 8), wood, g, 0, 0, .28, Math.PI / 2);
    const h = new THREE.Shape(); h.moveTo(0, -.05); h.lineTo(.07, -.07); h.quadraticCurveTo(.2, -.13, .21, -.0); h.quadraticCurveTo(.2, .13, .07, .07); h.lineTo(0, .05); h.lineTo(-.06, .035); h.lineTo(-.06, -.035);
    const hg = new THREE.ExtrudeGeometry(h, { depth: .022, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, bevelSegments: 1 }); hg.translate(0, 0, -.011);
    const head = mkW(hg, steel, g, 0, 0, .64); head.rotation.set(Math.PI / 2, 0, out > 0 ? 0 : Math.PI); head.rotation.order = 'YXZ';
  } else if (kind === 'staff') {
    mkW(new THREE.CylinderGeometry(.018, .022, 1.7, 8), wood, g, 0, 0, .25, Math.PI / 2);
    const cr = mkW(new THREE.OctahedronGeometry(.07), wGlow(o.rune || '#7fd6ff', 1), g, 0, 0, 1.15); cr.scale.set(.8, .8, 1.4); cr.castShadow = false;
    const gl = glowSprite(new THREE.Color(o.rune || '#7fd6ff').toArray().map(v => v * 1.6), .32); gl.position.set(0, 0, 1.15); g.add(gl); /* brilho contido: o cristal é que acende */
    for (let i = 0; i < 3; i++) mkW(new THREE.TorusGeometry(.03, .006, 5, 12), dark, g, 0, 0, 1.0 + i * .035);
  } else if (kind === 'shield') {
    const d = mkW(new THREE.CylinderGeometry(.3, .3, .035, 32), wood, g, 0, 0, 0); d.material = gear('#5a3a22', { rough: .75, grain: 1, scale: 25 });
    mkW(new THREE.TorusGeometry(.3, .018, 8, 40), steel, g, 0, 0, 0, Math.PI / 2);
    mkW(new THREE.SphereGeometry(.07, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), steel, g, 0, .017, 0);
    if (o.rune) { const r = mkW(new THREE.TorusGeometry(.2, .008, 6, 40), wGlow(o.rune, .7), g, 0, .02, 0, Math.PI / 2); r.castShadow = false; }
  }
  return g;
}

/* ---------- visuais de cada personagem ---------- */
const LOOKS = {
  /* heróis: pistoleiros da fronteira (arte aprovada no Figma) */
  mage: { body: 'm', shirt: '#5a4a3c', vest: '#2a1f1a', coat: '#3a2a1e', pants: '#2f2a26', boots: '#2a1a10', hat: 'wide', hatC: '#3e2c1e', band: '#1e1612', bandana: '#8a2a1e', hair: '#3a2a20', tails: '#3a2a1e', holster: 1, weapon: 'revolver', rune: '#a98cff', glove: '#2a1c12' },
  barbarian: { body: 'm', shirt: '#7a3a22', sleeves: 0, vest: '#5c3d24', pants: '#3e3328', boots: '#3a2416', hat: 'fur', hatC: '#5a4330', bandana: '#a8321e', hair: '#4a2a18', weapon: 'axe', rune: '#ff9a3d', glove: '#3a2414' },
  rogue: { body: 'f', shirt: '#3c4a3a', sleeves: 1, vest: '#1e2a22', pants: '#2b2a26', boots: '#24180f', hat: 'flat', hatC: '#262420', band: '#5fae6a', bandana: '#3f6e4a', mask: 1, hair: '#2a1a12', hairLen: 1, weapon: 'knife', rune: '#8dff9a', glove: '#1e1a16', tails: '#2a2a24' },
  knight: { body: 'm', shirt: '#2c4b70', armor: '#a9b1bb', pants: '#3a3a40', boots: '#2a2018', hat: 'cowboy', hatC: '#d8cdb6', band: '#2c4b70', hair: '#5a4028', badge: 1, pauldron: '#a9b1bb', weapon: 'sword', shield: 1, rune: '#6fe3ff', glove: '#4a3524' },
  /* inimigos: esqueletos pistoleiros de olhos azuis */
  minion: { body: 'm', undead: 1, shirt: '#7a6a50', sleeves: 1, pants: '#4a4034', boots: '#2e2218', hat: 'flat', hatC: '#4a3a2a', weapon: 'machete', dust: 1 },
  warrior: { body: 'm', undead: 1, shirt: '#5a2e24', vest: '#3a2a1e', pants: '#3a3028', boots: '#2a1c12', hat: 'wide', hatC: '#3a2c20', bandana: '#6a2a20', weapon: 'axe', shield: 1, dust: 1 },
  rogue_e: { body: 'm', undead: 1, shirt: '#6e6650', vest: '#4a2a1e', pants: '#3a342c', boots: '#231a12', hat: 'cowboy', hatC: '#3a2a1c', band: '#7a2a20', bandana: '#7a2a20', weapon: 'revolver', rune: '#5fd0ff', dust: 1 },
  mage_e: { body: 'm', undead: 1, shirt: '#3a2a4a', coat: '#2a2036', tails: '#2a2036', pants: '#2a2430', boots: '#1e1814', hat: 'wide', hatC: '#1a1620', band: '#6fd6ff', weapon: 'staff', rune: '#7fd6ff', dust: .8 },
  witch: { body: 'f', undead: 1, shirt: '#2a3a2e', coat: '#1c2a20', tails: '#1c2a20', pants: '#1c2a20', boots: '#141812', hat: 'witch', hatC: '#141a16', band: '#5fffa0', hair: '#c8d0c0', hairLen: 1, weapon: 'staff', rune: '#5fffa0', eye: '#5fffa0', dust: .4 },
  boss: { body: 'm', undead: 1, shirt: '#6a5a44', vest: '#2a1e16', coat: '#3e2a1c', tails: '#3e2a1c', pants: '#3a3028', boots: '#2a1a10', hat: 'cowboy', hatC: '#4a3626', band: '#c9a04a', badge: 1, bandana: '#7a1e1a', weapon: 'axe', rune: '#ff6a3a', eye: '#ff5a2a', dust: 1 },
  final: { body: 'm', undead: 1, shirt: '#4a3a24', coat: '#2a1e12', tails: '#2a1e12', pants: '#2a2018', boots: '#1a120c', hat: 'wide', hatC: '#1a140e', band: '#ffd27a', bandana: '#c9a04a', weapon: 'staff', rune: '#ffd27a', eye: '#ffd27a', dust: 1 }
};

/* clipes: nomes usados pelo jogo -> animações da biblioteca */
const HERO_ANIM = {
  Idle: 'Idle_Loop', Jump_Idle: 'Jump_Loop', Running_A: 'Jog_Fwd_Loop', Walking_Backwards: 'Jog_Bwd_Loop', Running_Strafe_Right: 'Jog_Right_Loop', Running_Strafe_Left: 'Jog_Left_Loop',
  Blocking: 'Idle_Shield_Loop', '1H_Ranged_Aiming': 'Pistol_Aim_Neutral', '1H_Ranged_Shoot': 'Pistol_Shoot', Death_A: 'Death01', Jump_Land: 'Jump_Land', Jump_Start: 'Jump_Start',
  Dodge_Forward: 'Roll', Throw: 'OverhandThrow', Spellcast_Raise: 'Spell_Double_Enter', Spellcast_Shoot: 'Spell_Simple_Shoot', Cheer: 'Celebration', Hit_A: 'Hit_Chest', Block_Hit: 'Sword_Block',
  '2H_Melee_Attack_Spinning': 'Sword_Heavy_C', '2H_Melee_Attack_Chop': 'Sword_Heavy_A', '2H_Melee_Attack_Slice': 'Sword_Heavy_B',
  '1H_Melee_Attack_Slice_Diagonal': 'Sword_Regular_A', '1H_Melee_Attack_Slice_Horizontal': 'Sword_Regular_B', '1H_Melee_Attack_Chop': 'Sword_Regular_C'
};
const HERO_ANIM_X = { barbarian: { Idle: 'Sword_Idle' }, knight: { Idle: 'Sword_Idle' }, mage: { Idle: 'Pistol_Idle_Loop' } };
const ENEMY_ANIM = {
  Idle: 'Zombie_Idle_Loop', Idle_Combat: 'Zombie_Idle_Loop', Walking_D_Skeletons: 'Zombie_Walk_Fwd_Loop', Running_C: 'Zombie_Run_Fwd_Loop', Spawn_Ground_Skeletons: 'Zombie_Spawn',
  Hit_A: 'Hit_Chest', Death_C_Skeletons: 'Death02', Death_A: 'Death01', Taunt: 'Idle_Rail_Call', '1H_Melee_Attack_Chop': 'Zombie_Scratch', '2H_Melee_Attack_Chop': 'Sword_Heavy_A',
  '2H_Melee_Attack_Spin': 'Sword_Heavy_C', Spellcast_Shoot: 'Spell_Simple_Shoot', Spellcasting: 'Spell_Double_Shoot_Loop', '1H_Ranged_Shoot': 'Pistol_Shoot', '2H_Melee_Attack_Slice': 'Sword_Heavy_B'
};
const ENEMY_ANIM_X = {
  warrior: { '1H_Melee_Attack_Chop': 'Sword_Heavy_A', Idle_Combat: 'Sword_Idle' }, rogue: { Running_C: 'Jog_Fwd_Loop', Idle_Combat: 'Pistol_Idle_Loop' },
  mage: { Walking_D_Skeletons: 'Walk_Loop', Idle_Combat: 'Spell_Simple_Idle_Loop' }, boss: { Running_C: 'Jog_Fwd_Loop', Walking_D_Skeletons: 'Walk_Loop', Idle_Combat: 'Sword_Idle', '1H_Melee_Attack_Chop': 'Sword_Heavy_A' },
  witch: { Walking_D_Skeletons: 'Walk_Loop', Taunt: 'MonsterTransformation' }, final: { Walking_D_Skeletons: 'Walk_Loop', Taunt: 'MonsterTransformation' }
};
function aliasClips(map, extra = {}) {
  const M = { ...map, ...extra }, out = [];
  for (const [k, v] of Object.entries(M)) { const c = REAL.clips[v]; if (!c) continue; const n = c.clone(); n.name = k; out.push(n); }
  for (const c of Object.values(REAL.clips)) out.push(c);
  return out;
}

const REAL = { bodies: {}, clips: {} };
function prepBody(g) {
  const root = g.scene; root.updateMatrixWorld(true);
  const W = n => root.getObjectByName(n).getWorldPosition(new V3());
  let top = 0; root.traverse(o => { if (o.isMesh && o.geometry) { o.geometry.computeBoundingBox(); top = Math.max(top, o.geometry.boundingBox.max.y); } });
  const B = { eyeY: top - .118, faceZ: W('Head').z + .07, eyeX: .032, armZ: W('upperarm_l').z, beltY: W('pelvis').y + .02, neckY: W('neck_01').y + .005, bootY: W('calf_l').y - .13, kneeY: W('calf_l').y, shX: W('upperarm_l').x, elX: W('lowerarm_l').x, wrX: W('hand_l').x, armY: W('upperarm_l').y, top, head: W('Head') };
  return { gltf: g, B };
}
function prepClips(...gs) { for (const g of gs) for (const c of g.animations) { c.tracks = c.tracks.filter(t => !/\.scale$/.test(t.name)); REAL.clips[c.name] = c; } }

/* monta um personagem completo a partir do visual */
function buildPerson(lookKey, noWeapon) {
  const L = LOOKS[lookKey], base = REAL.bodies[L.body], B = base.B;
  const root = SkeletonUtils.clone(base.gltf.scene); root.updateMatrixWorld(true);
  root.traverse(o => {
    if (!o.isMesh) return; o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false;
    if (/Eye/i.test(o.name)) { o.userData.keep = true; if (L.undead) o.visible = false; return; }
    if (/Eyebrow/i.test(o.name)) { o.visible = !L.undead; o.userData.keep = true; return; }
    o.material = clothMat(o.material, L, B);
  });
  const bone = n => root.getObjectByName(n);
  const at = (obj, b, x, y, z, rx = 0, ry = 0, rz = 0) => { obj.position.set(x, y, z); obj.rotation.set(rx, ry, rz); root.add(obj); obj.updateMatrixWorld(true); bone(b).attach(obj); return obj; };
  const hy = B.top, hz = B.head.z + .01;
  if (L.hair) at(hairCap(L.hair, L.hairLen), 'Head', 0, hy - .1, hz - .005);
  if (L.hat) { const h = latheHat(L.hat, L.hatC, L.band); h.scale.setScalar((L.body === 'f' ? .95 : 1) * (L.undead && L.hat !== 'witch' ? .86 : 1)); at(h, 'Head', 0, hy - (L.hat === 'fur' ? .05 : .072), hz, -.06); }
  if (L.bandana) at(bandana(L.bandana, L.mask), 'neck_01', 0, B.neckY + .01, .0);
  if (L.tails) { at(coatTail(L.tails, 1), 'thigh_l', B.shX * .55, B.beltY - .26, -.02); at(coatTail(L.tails, -1), 'thigh_r', -B.shX * .55, B.beltY - .26, -.02); }
  if (L.badge) at(badge(), 'spine_03', .085, B.armY - .1, .125, 0, .15, 0);
  if (L.pauldron) { at(pauldron(L.pauldron), 'upperarm_l', B.shX + .04, B.armY + .03, -.02, 0, 0, -.5); at(pauldron(L.pauldron), 'upperarm_r', -B.shX - .04, B.armY + .03, -.02, 0, 0, .5); }
  if (L.holster) { const h = new THREE.Group(); mkW(new THREE.BoxGeometry(.05, .14, .07), gear('#3a2414'), h, 0, 0, 0); const r = makeWeapon('revolver'); r.rotation.set(0, 0, Math.PI / 2); r.position.set(0, .1, 0); r.scale.setScalar(.85); h.add(r); at(h, 'thigh_l', B.shX * .85, B.beltY - .12, -.01); }
  // encaixes de mão: referencial do mundo na pose T, na palma
  const hs = new THREE.Object3D(); hs.name = 'handslotr'; at(hs, 'hand_r', -(B.wrX + .075), B.armY - .03, B.head.z - .02);
  const hl = new THREE.Object3D(); hl.name = 'handslotl'; at(hl, 'hand_l', B.wrX + .075, B.armY - .03, B.head.z - .02);
  if (L.weapon && !noWeapon) {
    const w = makeWeapon(L.weapon, { rune: L.rune }); hs.add(w); if (L.weapon === 'staff') w.rotation.x = -.6;
    if (lookKey === 'rogue') hl.add(makeWeapon('knife', { rune: L.rune, left: true }));
  }
  if (L.shield && !noWeapon) at(makeWeapon('shield', { rune: lookKey === 'knight' ? L.rune : null }), 'lowerarm_l', (B.elX + B.wrX) / 2, B.armY + .075, B.head.z - .03);
  root.traverse(o => { if ((o.isMesh && !o.isSkinnedMesh) || o.isSprite) o.userData.keep = true; });
  return root;
}
