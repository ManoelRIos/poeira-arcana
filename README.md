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
| `js/modes.js` | Tutorial, Desafio do dia e placar local |
| `js/touch.js` | Controles de toque (joystick, botões, mira assistida) |
| `js/net.js` | Cooperativo online: sala, conexão, avatares dos amigos e sincronização |
| `js/gfx.js`, `js/fx.js`, `js/world.js` | Materiais toon, partículas e efeitos, cenários |
| `m/`, `s/` | Modelos 3D (glTF em base64 dentro de JSON) e sons (OGG) |

## Controles

WASD move, Espaço pula, Shift esquiva, clique ataca, botão direito usa a habilidade do herói, Q/E/R/F/C/G/V lançam os poderes, Z usa a habilidade única do herói, X solta o Supergolpe, P pausa.

No celular (na horizontal): arraste no lado esquerdo para andar, no lado direito para girar a câmera, e toque nos botões e nos ícones de poder. A mira assistida escolhe o inimigo mais perto do centro. Para testar os controles de toque no computador, abra com `?toque` na URL.

## Jogar com amigos (online)

Até 4 jogadores. No menu, **Jogar com amigos** → **Criar sala** gera um código de 5 letras e um link de convite. Os amigos abrem o link (ou digitam o código em **Entrar**), cada um escolhe o herói na aba Herói, e quem criou a sala clica em **Começar**.

Como funciona:

- A conexão é direta entre os navegadores (WebRTC, via [PeerJS](https://peerjs.com/)). O servidor público do PeerJS só apresenta os jogadores; nenhum dado da partida passa por ele.
- Quem cria a sala é o anfitrião: o navegador dele simula inimigos, ondas e dano. Escolha quem tem a internet mais estável e deixe a aba do jogo aberta (em outra aba a partida fica mais lenta).
- Cada jogador move o próprio herói. Os poderes de todos aparecem em todas as telas e as sinergias funcionam entre jogadores (o Piche de um com a Brasa de outro vira Inferno).
- Quem cai volta com metade da vida na onda seguinte. A partida acaba quando todos caem.
- Entre ondas cada um escolhe o próprio dom; a próxima onda começa quando todos escolheram (o anfitrião pode seguir sem esperar).
- Redes muito restritas (algumas empresas e operadoras móveis) podem bloquear a conexão direta.
- Para usar um servidor PeerJS próprio, abra com `?peer=host:porta`.

## Modos

- **Tutorial**: aparece na primeira partida. Enter pula; o botão "Refazer tutorial" nas Opções faz ele voltar.
- **Desafio do dia**: a data sorteia 3 poderes liberados e um modificador (elites em dobro, inimigos rápidos, canhão de vidro, barris por toda parte ou fluxo arcano). Almas valem 1,5x e o melhor resultado do dia fica salvo.
- **Placar**: as 10 melhores partidas ficam na aba Placar. Para um placar online, preencha `SCORE_API` em `js/modes.js` com um endpoint que aceite `POST` JSON `{ heroi, onda, pontos, combos, data, diario }`.

## Opções e progresso

Sensibilidade do mouse, volumes, qualidade gráfica (alta, média, baixa), eixo invertido e contador de FPS ficam na aba Opções do menu e na pausa. Almas, melhorias do Altar, grimório, recordes e opções são salvos no navegador (localStorage).

## Créditos

Veja [CREDITS.md](CREDITS.md).
