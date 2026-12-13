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

| Arquivo | Conteúdo |
|---|---|
| `index.html` | Interface (HUD, menus, cartas de dom) e estilos |
| `game.js` | Lógica do jogo: heróis, inimigos, poderes, sinergias, ondas, chefes, almas e altar |
| `world.js` | Cenários: Cânion Poeirento e Cemitério de Santa Íria |
| `fx.js` | Partículas, raios, ondas de choque |
| `gfx.js` | Materiais toon, contorno e utilitários |
| `m/` | Modelos 3D (glTF binário em base64 dentro de JSON) |
| `s/` | Efeitos sonoros (OGG) |

## Controles

WASD move, Espaço pula, Shift esquiva, clique ataca, botão direito usa a habilidade do herói, Q/E/R/F/C lançam os poderes, X solta o Supergolpe, P pausa.

## Opções e progresso

Sensibilidade do mouse, volumes, qualidade gráfica (alta, média, baixa), eixo invertido e contador de FPS ficam na aba Opções do menu e na pausa. Almas, melhorias do Altar, grimório, recordes e opções são salvos no navegador (localStorage).

## Créditos

Veja [CREDITS.md](CREDITS.md).
