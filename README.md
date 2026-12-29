# Poeira Arcana

Jogo de ação em terceira pessoa no navegador: um herói no faroeste místico enfrenta ondas de esqueletos combinando cinco poderes elementais (Brasa, Trovão, Piche, Geada e Vendaval) para disparar sinergias.

O visual é realista: personagens com corpo e animações de verdade, materiais PBR com textura procedural, céu de fim de tarde, neblina, oclusão de ambiente (na qualidade alta), bloom e correção de cor.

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
| `index.html`, `css/realista.css` | Interface (HUD, menus, cartas de dom, opções, resultado) e estilos; o CSS dá o visual de pergaminho e metal escuro ao HUD |
| `js/core.js` | Renderizador, pós-processamento, luzes e mundos |
| `js/data.js` | Poderes, sinergias, dons, heróis, altar, inimigos e estado |
| `js/audio.js` | Efeitos sonoros e trilha procedural |
| `js/ui.js` | Números de dano, banners, grimório e HUD |
| `js/assets.js` | Carregamento dos modelos e configuração do herói |
| `js/pessoas.js` | Corpos realistas (heróis, esqueletos e NPCs) com roupas pintadas por shader e as animações |
| `js/enemies.js`, `js/enemy-ai.js` | Criação e comportamento dos inimigos |
| `js/combat.js` | Dano, reações elementais, sinergias e zonas |
| `js/powers.js` | Tornado, projéteis e ações do jogador |
| `js/player.js` | Movimento e animação do herói |
| `js/waves.js`, `js/flow.js` | Ondas, câmera, mira, reinício e cartas de dom |
| `js/props.js`, `js/bosses.js` | Supergolpe, objetos interativos, troca de arena e chefes |
| `js/meta.js`, `js/main.js` | Almas, altar, opções, resultado, entrada e laço principal |
| `js/modes.js` | Tutorial, Desafio do dia e placar local |
| `js/touch.js` | Controles de toque (joystick, botões, mira assistida) |
| `js/net.js` | Cooperativo online: sala, conexão, avatares dos amigos, sincronização, entrar no meio, reconectar, marcar ponto |
| `js/kits.js` | Kits dos heróis: elementos escolhidos, poderes exclusivos, supergolpes próprios, níveis e cores |
| `js/creatures.js` | Escorpião, Abutre, Fantasma e Kobold (modelos feitos em código) |
| `js/relics.js` | Relíquias, clima e transição de luz |
| `js/expedicao.js` | Modos de jogo, Pesadelo e o chefe final (Arauto da Poeira) |
| `js/frontier.js` | Fronteira: mapa aberto, objetivos, covis, minimapa |
| `js/errantes.js` | Fronteira viva: Forte Abandonado, Desfiladeiro do Trovão, Oásis Envenenado, Trem Fantasma, chefes errantes (Cascavel de Cristal) e mistérios |
| `js/feiticos.js` | Os 6 primeiros Feitiços do Oeste e os 4 espaços de feitiço (teclas 1 a 4) |
| `js/grimorio.js` | Mais 8 feitiços (Meteoro, Cavalo Fantasma, Totem, Corvos, Cacto, Eclipse, Relâmpago em Cadeia, Portal) e a mana |
| `js/hud7.js` | HUD da arte aprovada: retrato com orbes, barras de vida e mana, barra de feitiços, bússola com marcadores |
| `js/lobby.js` | Lobby na varanda (os amigos aparecem antes de começar) e a tela Herói & Grimório |
| `js/explora.js` | Exploração da Fronteira: acampamentos, patrulhas, missão do xerife, Cavalo Fantasma, mapa grande e névoa |
| `js/armas.js` | Armas de verdade: traçante e clarão no cano do revólver, faca girando, flechas, faíscas, sangue/osso/pó no impacto, faca e flecha cravadas no chão |
| `js/monstros.js` | Bestiário de fantasia: Goblin, Orc, Elfa Arqueira Sombria, Cultista Demoníaco, Demônio alado, Minotauro (investida), Medusa (olhar petrificante) e Ciclope (chefe) |
| `js/mmo.js`, `css/mmo.css` | Sistemas de MMORPG: placas de nome com nível, alvo (Tab) com retrato 3D e barra de conjuração, nível até 60 com XP por abate, saque por raridade, bolsa e equipamento (I), chat com abas (Enter), grupo, zonas com faixa de nível |
| `js/ambiente.js` | Ambientação: sem partículas brancas flutuando, aves planando, luzes contidas, cenário e tom de luz próprios de cada zona |
| `js/magias.js` | Magias e movimentos: círculo rúnico e barra de conjuração, Seta Sombria e Olhar Petrificante inimigos, esquiva lateral, corrida, inclinação nas curvas, reações a golpes |
| `js/acess.js` | Controle de videogame e modo daltônico |
| `js/polish.js` | Qualidade automática (resolução e sombras mais leves conforme o tempo de quadro), sombras de contato, impacto nos golpes |
| `js/vfx.js` | Efeitos de tela e de corpo: onda de choque e ar quente (distorção), aberração nos impactos, vida baixa, inimigos se desfazendo em cinza e brasa, rastro da arma, câmera de abate dos chefes, filtros do modo foto |
| `js/terreno.js` | Terreno vivo: capim seco que pega fogo e espalha, Geada que congela, chuva que apaga, tempestades com raios |
| `js/diretor.js` | Diretor de intensidade (ritmo das aparições e vela de cura), trilha em camadas conforme a tensão e vibração do controle |
| `js/foto.js` | Modo foto (F2) |
| `js/perf.js` | Desempenho: peças dos personagens juntas numa malha com esqueleto, esqueleto compartilhado, shaders compilados no carregamento ou em paralelo, matrizes de grupos escondidos paradas, painel F3 |
| `server/placar.mjs` | Servidor de exemplo para o placar online (Node, sem dependências) |
| `js/gfx.js`, `js/fx.js`, `js/world.js` | Materiais PBR realistas, céu, partículas e efeitos, cenários |
| `m/`, `s/` | Modelos 3D (glTF em base64 dentro de JSON) e sons (OGG) |

## Controles

WASD move, Espaço pula, Shift esquiva, clique ataca, botão direito usa a habilidade do herói, P pausa, N liga e desliga o som.

- **Q E R F**: os 4 elementos do kit, na ordem escolhida na aba Herói.
- **C e V**: os 2 poderes exclusivos do herói. **Z**: habilidade única. **X**: supergolpe.
- **1 a 4**: os 4 feitiços equipados no Grimório (gastam mana; a mana volta sozinha).
- **Fronteira**: H chama ou dispensa o Cavalo Fantasma, M abre o mapa, T conversa com quem tem missão.
- **Online**: G marca um ponto para todos; 5, 6 e 7 mandam mensagens rápidas.
- **MMORPG**: Tab escolhe o alvo (a mira gruda de leve nele), I abre a bolsa e o equipamento (clique equipa, botão direito vende), Enter abre o chat do grupo. Correr reto por um instante vira corrida; Shift para os lados faz um passo lateral, para a frente um rolamento.
- **F2**: modo foto (só jogando sozinho): mouse gira, WASD anda, Q/E sobe e desce, roda aproxima, 1 a 5 trocam o filtro, Enter salva a imagem sem a interface, Esc volta. **F3**: painel de desempenho (FPS, tempo de quadro, chamadas de desenho, shaders, tensão da luta).
- **Controle de videogame**: analógicos andam e giram a câmera, RT ataca, LT botão direito, A pula, B esquiva, X habilidade, Y supergolpe, LB/RB poderes exclusivos, direcional os elementos, Start pausa, Select marca ponto. O controle vibra ao levar dano, nas explosões e raios perto, no supergolpe e ao derrubar um chefe.

No celular (na horizontal): arraste no lado esquerdo para andar, no lado direito para girar a câmera, e toque nos botões e nos ícones de poder. A mira assistida escolhe o inimigo mais perto do centro. Para testar os controles de toque no computador, abra com `?toque` na URL.

## Heróis e kits

Cada herói leva 4 dos 7 elementos e tem 2 poderes só dele. Os poderes conversam com os elementos:

| Herói | Exclusivos (C e V) | Supergolpe próprio (nível 3) |
| --- | --- | --- |
| Mago | Prisma (multiplica disparos e poderes que passam por ele), Orbes Arcanos | Chuva Arcana |
| Bárbaro | Salto Sísmico (abre uma fenda: Piche ou Brasa nela vira Rio de Lava, Geada vira Estacas de Gelo), Corrente | Terremoto |
| Ladina | Armadilha (guarda o último elemento), Clone de Sombra | Dança das Lâminas |
| Cavaleiro | Estandarte (aumenta o dano da equipe e cura), Escudo Arremessado | Juízo |

Jogar dá XP ao herói: o 2º poder exclusivo libera no nível 2, o supergolpe próprio no 3 e cores de roupa nos níveis 4, 6, 8 e 10.

## Feitiços do Oeste

São 14 feitiços. Cada herói equipa 4 na tela **Herói & Grimório** (botão Grimório no lobby): clique num espaço e depois no feitiço, ou arraste o feitiço do livro para o espaço. Eles usam as teclas 1 a 4, gastam mana e funcionam no cooperativo.

| Feitiço | Recarga | Mana | O que faz |
| --- | --- | --- | --- |
| Laço de Raios | 9 s | 20 | Laça o inimigo na mira, puxa para perto e dá choques que saltam para outro inimigo |
| Dinamite Rúnica | 8 s | 25 | Joga 3 bananas de dinamite com runas; explodem em sequência com fogo e empurrão |
| Tornado de Areia | 12 s | 30 | Um tornado de areia com cacos de vidro persegue inimigos, puxa e corta |
| Muro de Gelo | 11 s | 25 | Ergue uma muralha de espinhos de gelo que congela e bloqueia a passagem |
| Coiotes Fantasmas | 15 s | 35 | Três coiotes espectrais caçam inimigos diferentes e mordem |
| Duelo Solar | 16 s | 40 | O tempo desacelera e o herói marca e acerta até 6 alvos com tiros críticos |
| Meteoro Cadente | 14 s | 40 | Uma pedra em brasa cai do céu, abre uma cratera e deixa o chão pegando fogo |
| Cavalo Fantasma | 13 s | 30 | Três cavalos fantasmas galopam à frente atropelando, atordoando e arremessando |
| Totem de Cura | 18 s | 30 | Um totem de madeira com runas sobe do chão e cura quem está perto por 8 s |
| Enxame de Corvos | 14 s | 30 | Corvos bicam os inimigos em volta, causando dano contínuo |
| Espinhos de Cacto | 10 s | 25 | Uma fileira de cactos brota do chão, fere e prende os inimigos |
| Eclipse | 22 s | 45 | Uma cúpula escura puxa e corrói os inimigos e implode no fim |
| Relâmpago em Cadeia | 9 s | 25 | Um raio salta entre até 8 inimigos |
| Portal de Poeira | 8 s | 20 | Teleporta o herói para onde mira e empurra quem está na saída |

Padrões: Mago com Laço, Dinamite, Muro e Duelo; Bárbaro com Dinamite, Tornado, Meteoro e Totem; Ladina com Laço, Dinamite, Tornado e Muro; Cavaleiro com Muro, Laço, Totem e Relâmpago.

## Estilo MMORPG

O jogo virou um RPG de ação cooperativo com sistemas de MMORPG. Não existe servidor massivo: a partida online continua sendo de até 4 amigos ligados direto (P2P), e o personagem (nível, ouro, bolsa e equipamento) fica salvo no navegador, por herói.

- **Nível e XP**: cada abate dá XP conforme o nível do monstro; o herói sobe até o nível 60, com faixa dourada, cura e aviso no chat do grupo.
- **Saque**: os monstros derrubam sacolas e baús com itens em cinco raridades (Comum, Incomum, Raro, Épico, Lendário), cada uma com feixe de luz da sua cor. Os itens dão dano, vida, crítico e recarga; o bônus de dano vale para os ataques do próprio jogador.
- **Zonas da Fronteira**: Vila de Poeira Arcana (santuário), Ermos da Fronteira (2–5), Fortaleza Orc (4–7), Cripta dos Esquecidos (5–8), Minas de Garra Rubra (6–9), Bosque Élfico Sombrio (6–9), Fenda Demoníaca (8–11) e Covil do Xerife Ossudo (10). Cada zona tem monstros, cenário e tom de luz próprios: agulhas de obsidiana e fendas de lava na Fenda, árvores de copa violeta, arcos rúnicos e poço lunar no Bosque, paliçada, estandartes e crânios na Fortaleza e nas Minas, obeliscos na Cripta.
- **Bestiário**: Goblin Saqueador, Orc Guerreiro, Elfa Arqueira Sombria, Cultista Demoníaco, Demônio alado, Minotauro, Medusa, Esqueleto e o Ciclope como chefe, além das criaturas do faroeste.

## Mundo vivo e efeitos

- **Capim que pega fogo**: Brasa, lava, explosões, meteoros, raios secos e inimigos em chamas acendem o capim seco, e o fogo se espalha de tufo em tufo (mais rápido perto de tornados e poças de Vendaval). Inimigos no capim queimando pegam fogo. O que queimou vira toco e volta a crescer depois de um tempo. Geada congela o capim e a chuva apaga o fogo.
- **Tempestades**: na chuva caem raios que eletrizam o chão molhado; na tempestade de areia, raios secos que incendeiam o capim. Um círculo vermelho avisa onde o raio vai cair: inimigos e jogadores dentro levam o choque.
- **Diretor de intensidade**: quando a luta aperta demais por alguns segundos, as aparições da onda dão uma folga; quando está fácil, aceleram; com a vida no fim, uma vela de cura aparece perto de você (no máximo uma a cada meio minuto).
- **Trilha em camadas**: tambores e baixo entram conforme a tensão, um acorde tenso no pico, tema grave com chefe em campo; com pouca vida a música abafa e o coração bate junto com a borda da tela.
- **Efeitos**: explosões grandes entortam a imagem num anel; a imagem tremula sobre fogo e lava; inimigos se desfazem de cima para baixo em cinza e brasa na cor do elemento do golpe final; rastro do machado e da espada; câmera lenta girando em volta do chefe derrubado.

## Desempenho

As peças presas aos ossos de cada personagem (chapéu, cabelo, lenço, chifres, armas dos inimigos...) viram uma malha só com esqueleto, e corpo, olhos e peças usam o mesmo esqueleto. Numa arena com 20 inimigos isso levou de 922 para cerca de 370 chamadas de desenho por quadro (Fronteira: de 1642 para cerca de 800) e de 60 para 20 esqueletos. Os shaders dos inimigos e dos retratos são compilados no carregamento; os de efeitos novos são compilados em paralelo e só aparecem quando prontos (em navegadores com `KHR_parallel_shader_compile`), sem travar o jogo. A qualidade Automática nunca liga ou desliga as sombras no meio da partida (isso recompilava tudo): deixa o mapa de sombra menor e atualizado a cada dois quadros. O HUD só escreve no DOM o que mudou. F3 mostra o painel de desempenho.

## Jogar com amigos (online)

Até 4 jogadores. No lobby, **Criar sala** (ou **+ Convidar** num lugar vazio da varanda) gera um código de 5 letras e um link de convite. Os amigos abrem o link (ou digitam o código e clicam em **Entrar**) e aparecem na varanda com o herói escolhido, o nível e o aviso **PRONTO** quando clicam em **Iniciar Jornada**. Quem criou a sala escolhe o modo e clica em **Iniciar Jornada** para começar. Clique no próprio nome para trocá-lo.

Como funciona:

- A conexão é direta entre os navegadores (WebRTC, via [PeerJS](https://peerjs.com/)). O servidor público do PeerJS só apresenta os jogadores; nenhum dado da partida passa por ele.
- Quem cria a sala é o anfitrião: o navegador dele simula inimigos, ondas e dano. Escolha quem tem a internet mais estável e deixe a aba do jogo aberta (em outra aba a partida fica mais lenta).
- Cada jogador move o próprio herói. Os poderes de todos aparecem em todas as telas e as sinergias funcionam entre jogadores (o Piche de um com a Brasa de outro vira Inferno).
- Quem cai volta com metade da vida na onda seguinte. A partida acaba quando todos caem.
- Entre ondas cada um escolhe o próprio dom; a próxima onda começa quando todos escolheram (o anfitrião pode seguir sem esperar).
- Redes muito restritas (algumas empresas e operadoras móveis) podem bloquear a conexão direta.
- Amigos podem entrar com a partida em andamento. Se a conexão de alguém cair, o jogo tenta reconectar sozinho por 40 s e devolve os dons e relíquias.
- Dois supergolpes no mesmo lugar em até 3 s viram o Supergolpe Combinado.
- O anfitrião escolhe o modo (Arena, Expedição ou Fronteira) no menu; chefes ganham vida extra por jogador.
- Para usar um servidor PeerJS próprio, abra com `?peer=host:porta`.

## Modos

- **Arena**: ondas sem fim; a cada 5 ondas a arena muda e um chefe aparece.
- **Expedição**: 15 ondas pelas três regiões (Xerife, Bruxa e Golem) e a onda final contra o **Arauto da Poeira**. Vencer libera o **Pesadelo** (inimigos com 60% a mais de vida e 30% a mais de dano, almas em dobro).
- **Fronteira**: mapa aberto de raio 84 com a cidade no centro, Cemitério ao norte, Mina a leste e o Covil do Xerife a sudoeste. Objetivos: acender 3 torres de vigia, abrir 3 baús amaldiçoados (emboscada de elites), capturar os procurados e escoltar a carroça. Os chefes esperam nos covis; depois dos três, o Arauto desperta na cidade.
  - **Distritos novos**: Forte Abandonado (oeste, com o cartaz de procurado), Desfiladeiro do Trovão (nordeste, com tempestade, raios que caem perto de quem entra, cristais roxos e a ponte de pedra) e Oásis Envenenado (sudeste, com água tóxica que envenena e um círculo de pedras).
  - **Chefes errantes**: de tempos em tempos um chefe surge sozinho em algum distrito longe dos jogadores, aparece no minimapa com uma caveira vermelha e anda pelo mapa. O principal é a **Cascavel de Cristal**: sai da terra entre cristais e pedras, dá botes, faz brotar espinhos de cristal sob os jogadores e mergulha na areia para emergir embaixo deles. Também podem aparecer o Pistoleiro em Chamas e a Bruxa Errante. Derrotar um dá relíquia, almas e um dom.
  - **Trem Fantasma**: atravessa o mapa de leste a oeste pelos trilhos (o apito avisa antes). Atropela jogadores e inimigos e deixa cair cargas fantasmas que valem relíquias.
  - **Mistérios ("?" no mapa)**: três pedras com runa. Ao chegar perto pode ser uma emboscada, um tesouro enterrado ou um chefe errante despertando.
  - **Exploração sem hordas**: os inimigos não nascem mais sem parar em volta de quem está parado. Há 10 acampamentos de bandidos em volta de fogueiras (só atacam quando alguém chega perto ou bate neles; limpar dá almas e relíquias, e eles voltam depois de um tempo) e 5 patrulhas andando pelas trilhas. Quem foge para longe faz os inimigos desistirem e voltarem para casa.
  - **Missão "O xerife desaparecido"**: fale com o Ajudante Lima na cidade, siga as pegadas brilhantes até o Forte, derrote os bandidos, leia o bilhete, desamarre o xerife na Mina (segurando a posição contra os Ossudos) e escolte ele de volta à cidade. A bússola e o minimapa apontam o próximo passo.
  - **Cavalo Fantasma (H)**: montaria que corre o dobro; qualquer ataque, feitiço ou esquiva desmonta. Os amigos veem o seu cavalo.
  - **Mapa (M) e névoa**: o minimapa fica centrado no herói e o mapa grande mostra tudo o que já foi explorado; as áreas escuras ainda não foram vistas. Entrar num distrito pela primeira vez conta como local descoberto.
- **Desafio do dia**: kit de 4 elementos e um modificador sorteados pela data, almas ×1,5.
- **Tutorial**: aparece na primeira partida. Enter pula; o botão "Refazer tutorial" nas Opções faz ele voltar.

Nas regiões aparecem bichos próprios, cada um fraco contra um elemento: Escorpião (Geada) e Abutre (Vendaval) no Cânion, Fantasma (Sombra) no Cemitério, Kobold Dinamiteiro (Brasa, e explode se morrer pegando fogo) na Mina. Elites às vezes e chefes sempre deixam **relíquias** (14 itens passivos). A partir da onda 3 pode cair **chuva**, **tempestade de areia** ou **lua de sangue**, cada uma mudando as regras.

## Placar online

O placar da aba Placar fica no navegador. Para ter um placar entre amigos:

1. Rode o servidor de exemplo em qualquer máquina com Node 18+: `node server/placar.mjs` (porta 8787; use `PORT=` para mudar).
2. Abra o jogo uma vez com `?placar=https://endereço-do-servidor/placar`. O endereço fica salvo no navegador e as partidas passam a ser enviadas.

Qualquer pessoa que souber o endereço pode mandar pontuações, então serve bem para um grupo de amigos, não para um ranking público.

## Opções e progresso

Sensibilidade do mouse, volumes, qualidade gráfica (automática, alta, média, baixa), eixo invertido, contador de FPS e modo daltônico (símbolos nas poças e nos efeitos dos inimigos) ficam na aba Opções do menu e na pausa. Almas, melhorias do Altar, grimório, recordes e opções são salvos no navegador (localStorage).

## Créditos

Veja [CREDITS.md](CREDITS.md).
