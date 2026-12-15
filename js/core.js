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
scene.fog = new THREE.Fog(new THREE.Color('#d98d78'), 55, 260);
const camera = new THREE.PerspectiveCamera(62, 1, .1, 900);
const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
const composer = new EffectComposer(renderer, rt);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .45, .4, .93); composer.addPass(bloom);
const post = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, hurt: { value: 0 }, wflash: { value: 0 } },
  vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `uniform sampler2D tDiffuse;uniform float hurt,wflash;varying vec2 vUv;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec3 c=texture2D(tDiffuse,vUv).rgb;c=aces(c*1.02);c=pow(c,vec3(1./2.2));
float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,1.2);c=(c-.5)*1.06+.5;
vec2 q=vUv-.5;c*=1.-dot(q,q)*.7;c=mix(c,vec3(.85,.08,.15),hurt*smoothstep(.15,.75,length(q))*.8);c=mix(c,vec3(1.),wflash);
gl_FragColor=vec4(clamp(c,0.,1.),1.);}`
});
composer.addPass(post);

/* ================= lights & world ================= */
const hemi = new THREE.HemisphereLight(0x9fb2ff, 0xffb27a, 1.15); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffc48c, 3.1);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 1, far: 200 });
sun.shadow.bias = -.0005; sun.shadow.normalBias = .04; scene.add(sun, sun.target);
RIM.value.set('#ffcf9e');
initFx(scene); const add = FX.add, smoke = FX.smoke;
const world = buildWorld(scene);
const colliders = [...world.worlds[0].colliders];
let curWorld = 0, lightDir = SUN_DIR, arenaR = ARENA;
const LIGHTS = [
  { hemi: [0x9fb2ff, 0xffb27a, 1.15], sun: [0xffc48c, 3.1], dir: SUN_DIR, fog: ['#d98d78', 55, 260], rim: '#ffcf9e', bloom: [.45, .93] },
  { hemi: [0x8090f0, 0x34345a, 1.1], sun: [0xb0c4ff, 2.1], dir: MOON_DIR, fog: ['#2a2a58', 35, 190], rim: '#9fd0ff', bloom: [.62, .85] },
  { hemi: [0xffa080, 0x3a2030, 1.05], sun: [0xff9a66, 2.6], dir: MINE_DIR, fog: ['#5e2c2c', 45, 210], rim: '#ffb38a', bloom: [.58, .86] }
];

