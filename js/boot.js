/* Poeira Arcana — inicialização.
   Carrega three.js e os módulos de efeitos/cenário, expõe o que os scripts do jogo usam
   e carrega os scripts clássicos em ordem (eles compartilham o mesmo escopo global). */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import * as GFX from './gfx.js';
import * as FX from './fx.js';
import * as WORLD from './world.js';

Object.assign(window, { THREE, GLTFLoader, SkeletonUtils, EffectComposer, RenderPass, UnrealBloomPass, ShaderPass, GTAOPass, MeshoptDecoder, FX });
for (const [k, v] of Object.entries(GFX)) window[k] = v;
for (const [k, v] of Object.entries(FX)) if (k !== 'add' && k !== 'smoke') window[k] = v;
for (const [k, v] of Object.entries(WORLD)) window[k] = v;

const SCRIPTS = ['core', 'data', 'audio', 'ui', 'assets', 'pessoas', 'enemies', 'combat', 'powers', 'player', 'enemy-ai', 'waves', 'flow', 'props', 'bosses', 'golem', 'meta', 'modes', 'kits', 'creatures', 'relics', 'expedicao', 'frontier', 'errantes', 'feiticos', 'materia', 'grimorio', 'hud7', 'otimiza', 'main', 'touch', 'net', 'lobby', 'explora', 'armas', 'monstros', 'mmo', 'ambiente', 'magias', 'acess', 'polish', 'vfx', 'terreno', 'diretor', 'foto', 'perf'];
for (const n of SCRIPTS) {
  const s = document.createElement('script'); s.src = `js/${n}.js`; s.async = false;
  s.onerror = () => { const t = document.getElementById('loadt'); if (t) t.textContent = `Não consegui carregar js/${n}.js. Recarregue a página.`; };
  document.body.appendChild(s);
}
