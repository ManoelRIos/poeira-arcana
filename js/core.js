/* Poeira Arcana — Renderizador, pós-processamento, luzes e mundos.
   Script clássico: compartilha o escopo global com os demais arquivos de js/ (ordem definida em js/boot.js). */
const $ = id => document.getElementById(id);

/* ================= renderer ================= */
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
let DPR = Math.min(window.devicePixelRatio || 1, 1.25);
renderer.setPixelRatio(DPR);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping;
$('view').appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(new THREE.Color('#c99a78'), .0068);
const camera = new THREE.PerspectiveCamera(62, 1, .1, 900);
const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
const composer = new EffectComposer(renderer, rt);
composer.addPass(new RenderPass(scene, camera));
/* oclusão de ambiente (sombras de contato) na qualidade alta */
const gtao = new GTAOPass(scene, camera, 256, 256); gtao.blendIntensity = .85; gtao.updateGtaoMaterial({ radius: .9, distanceExponent: 1.4, thickness: 1.2, scale: 1, samples: 12 }); gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 8 }); composer.addPass(gtao);
/* brilhos, partículas e superfícies transparentes não entram no cálculo da oclusão */
gtao.overrideVisibility = function () { const c = this._visibilityCache; this.scene.traverse(o => { c.set(o, o.visible); if (o.isPoints || o.isLine || o.isSprite || (o.material && (o.material.transparent || o.material.depthWrite === false))) o.visible = false; }); };
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .45, .4, .93); composer.addPass(bloom);
const post = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, hurt: { value: 0 }, wflash: { value: 0 }, tm: { value: 0 }, ex: { value: 1 }, gold: { value: 0 } },
  vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `uniform sampler2D tDiffuse;uniform float hurt,wflash,tm,ex,gold;varying vec2 vUv;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
float hs(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 q=vUv-.5;float r2=dot(q,q);
vec3 c;c.r=texture2D(tDiffuse,vUv-q*.0035).r;c.g=texture2D(tDiffuse,vUv).g;c.b=texture2D(tDiffuse,vUv+q*.0035).b;
c=aces(c*ex*.92);c=pow(c,vec3(1./2.2));
float l=dot(c,vec3(.2126,.7152,.0722));
c=mix(c,c*vec3(.9,.98,1.1),(1.-smoothstep(.0,.4,l))*.4);c=mix(c,c*vec3(1.1,.98,.84),smoothstep(.35,1.,l)*.55);
c=mix(vec3(l),c,1.08);c=(c-.5)*1.1+.5;
c*=1.-r2*1.05;c+=(hs(vUv*913.+tm)-.5)*.028;
c=mix(c,(c*vec3(1.25,1.02,.62)+vec3(.1,.06,0.))*(1.-r2*1.6*gold),gold);
c=mix(c,vec3(.85,.08,.15),hurt*smoothstep(.15,.75,length(q))*.8);c=mix(c,vec3(1.),wflash);
gl_FragColor=vec4(clamp(c,0.,1.),1.);}`
});
composer.addPass(post);

/* ================= lights & world ================= */
const hemi = new THREE.HemisphereLight(0x9fb2ff, 0xffb27a, .45); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffc48c, 3.1);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 3;
Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 1, far: 200 });
sun.shadow.bias = -.0005; sun.shadow.normalBias = .04; scene.add(sun, sun.target);
RIM.value.set('#ffcf9e');
initFx(scene); const add = FX.add, smoke = FX.smoke;
const world = buildWorld(scene);
const colliders = [...world.worlds[0].colliders];
let curWorld = 0, lightDir = SUN_DIR, arenaR = ARENA;
const LIGHTS = [
  { hemi: [0x8a90c0, 0xa86a40, .28], sun: [0xffa860, 4.4], dir: SUN_DIR, fog: ['#b87850', 55, 260, .0062], rim: '#ffcf9e', bloom: [.38, .92], ground: '#6a4028', ex: .95, env: .55 },
  { hemi: [0x8090f0, 0x34345a, .55], sun: [0xb0c4ff, 2.2], dir: MOON_DIR, fog: ['#262a48', 35, 190, .011], rim: '#9fd0ff', bloom: [.5, .88], ground: '#1c1c26', ex: 1.25, env: 1.4 },
  { hemi: [0xffa080, 0x3a2030, .5], sun: [0xff9a66, 2.8], dir: MINE_DIR, fog: ['#4a2420', 45, 210, .0085], rim: '#ffb38a', bloom: [.45, .88], ground: '#2a1410', ex: 1.15 }
];


/* céu como luz ambiente: cada mundo gera um mapa de ambiente a partir do próprio céu */
const pmrem = new THREE.PMREMGenerator(renderer), envCache = [];
function applyEnv(i) {
  const L = LIGHTS[i] || LIGHTS[0];
  if (!envCache[i]) {
    const es = new THREE.Scene(), w = world.worlds[i] || world.worlds[0];
    const sm = w.sky && w.sky.children[0] && w.sky.children[0].material;
    const t0 = sm && sm.uniforms.tint ? sm.uniforms.tint.value.clone() : null; if (t0) sm.uniforms.tint.value.setScalar(L.env || .8);
    if (sm) es.add(new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), sm)); else es.background = new THREE.Color(L.fog[0]);
    const gr = new THREE.Mesh(new THREE.CircleGeometry(98, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(L.ground || '#806050') })); gr.position.y = -3; es.add(gr);
    envCache[i] = pmrem.fromScene(es, .035).texture; if (t0) sm.uniforms.tint.value.copy(t0);
  }
  scene.environment = envCache[i]; post.uniforms.ex.value = L.ex || 1;
  if (scene.fog.isFogExp2) scene.fog.density = L.fog[3] || 1.8 / L.fog[2];
}
applyEnv(0);
