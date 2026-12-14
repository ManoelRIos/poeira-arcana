# Poeira Arcana

Jogo de ação em terceira pessoa no navegador: um herói no faroeste místico enfrenta ondas de esqueletos combinando cinco poderes elementais (Brasa, Trovão, Piche, Geada e Vendaval) para disparar sinergias.

Feito em JavaScript puro com [three.js](https://threejs.org/) 0.160 (carregado via CDN), sem etapa de build.

## Como rodar

Os módulos e modelos são carregados por `fetch`, então é preciso servir a pasta por HTTP:

```bash
python3 -m http.server 8080
# abra http://localhost:8080
```

## Estrutura

`js/boot.js` é um módulo ES: importa o three.js, `gfx.js`, `fx.js` e `world.js`, expõe o que o jogo usa e carrega os demais arquivos de `js/` em ordem, como scripts clássicos que compartilham o mesmo escopo global.

| Arquivo | Conteúdo |
|---|---|
| `index.html` | Interface (HUD, menus, cartas de dom, opções, resultado) e estilos |
| `js/core.js` | Renderizador, pós-processamento, luzes e mundos |
| `js/data.js` | Poderes, sinergias, dons, heróis, altar, inimigos e estado |
| `js/audio.js` | Efeitos sonoros e trilha procedural |
| `js/ui.js` | Números de dano, banners, grimório e HUD |
| `js/assets.js` | Carregamento dos modelos e configuração do herói |
| `js/enemies.js`, `js/enemy-ai.js` | Criação e comportamento dos inimigos |
| `js/combat.js` | Dano, reações elementais, sinergias e zonas |
| `js/powers.js` | Tornado, projéteis e ações do jogador |
| `js/player.js` | Movimento e animação do herói |
| `js/waves.js`, `js/flow.js` | Ondas, câmera, mira, reinício e cartas de dom |
| `js/props.js`, `js/bosses.js` | Supergolpe, objetos interativos, troca de arena e chefes |
| `js/meta.js`, `js/main.js` | Almas, altar, opções, resultado, entrada e laço principal |
| `js/gfx.js`, `js/fx.js`, `js/world.js` | Materiais toon, partículas e efeitos, cenários |
| `m/`, `s/` | Modelos 3D (glTF em base64 dentro de JSON) e sons (OGG) |

## Controles

WASD move, Espaço pula, Shift esquiva, clique ataca, botão direito usa a habilidade do herói, Q/E/R/F/C lançam os poderes, X solta o Supergolpe, P pausa.

## Opções e progresso

Sensibilidade do mouse, volumes, qualidade gráfica (alta, média, baixa), eixo invertido e contador de FPS ficam na aba Opções do menu e na pausa. Almas, melhorias do Altar, grimório, recordes e opções são salvos no navegador (localStorage).

## Créditos

Veja [CREDITS.md](CREDITS.md).
