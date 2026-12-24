# Arquitetura

O zoua é um **site estático** (HTML, CSS e JavaScript puros, sem build) com duas páginas e um "back-end" que é só o **Firebase Realtime Database**: ele leva mensagens criptografadas e guarda, por pouco tempo, imagens e áudios da sala. Não há servidor próprio.

```
index.html          ficha, Jornada e Cenas do jogador
historiador.html    Mesa do Historiador
css/                estilos (um arquivo por camada visual; oua.css, por último, é o tema do projeto de referência)
js/dados/           dados do jogo: regras, bestiário, tabelas, exemplo
js/comum/           código usado pelas duas páginas (cena, mapa, rolagem, música, arte…)
js/jogador/         só da página do jogador (ficha, hub, Jornada e Cenas do jogador)
js/mesa/            só da Mesa do Historiador (combate, Cenas, Jornada, ataque, tabelas)
js/rede/            conexão: transporte, interface da sala, Firebase, mídia na nuvem
assets/             mapas, dados, arte (adv, herois) e molduras
firebase/           regras do banco para este projeto
tests/              testes de navegador (Playwright)
docs/               esta documentação
```

## Camadas e ordem de carregamento

Os scripts são clássicos (sem módulos) e compartilham funções globais; por isso **a ordem em `index.html` e `historiador.html` importa**:

1. `js/dados/*`: constantes (`CULTURAS`, `ARMAS`, `ADVERSARIOS`, `TABELAS`…). Não dependem de nada.
2. `js/comum/*`: ferramentas reutilizáveis (`criarVisor`, `Jornada`, `Biblioteca`, `Arte`, `Saber`, `Palco`, `Arrastar`). Os dados 3D são `dados-fisica.js` (`DadosFisica`: simulação, sem DOM) e `dados3d.js` (`Dados3D`: desenho em WebGL, skins e opções), ambos antes de `rolagem.js`.
3. Código do papel: `js/jogador/*` ou `js/mesa/*`.
4. `js/rede/*`: `Rede` (transporte e criptografia), `RedeUI` (janela da sala, feed de rolagens), `Nuvem` (imagens e áudios), e as pontes que ligam a rede ao papel.

Regra de ouro: **um arquivo, uma responsabilidade**, sem depender do que é carregado depois dele. Ao mover ou criar arquivo, acrescente `?v=N` (e aumente o N a cada versão) para o navegador não usar cópia antiga.

## Mensagens da sala (`Rede.enviar(tipo, dados, para?)`)

Tudo passa criptografado (AES-GCM com a chave derivada do código da sala). `para` vazio é para todos.

| Tipo | Quem envia | Para que serve |
|---|---|---|
| `ficha`, `aplicar` | jogador / Historiador | ficha do jogador para a Companhia; mudança aplicada de volta (ex.: Resistência, ou `efeitos`: lista de efeitos ativos do herói) |
| `rolagem` | todos | rolagem que aparece no feed da mesa |
| `cena`, `cena-fim`, `cena-foco` | Historiador | cena atual, esconder cena, levar a vista dos jogadores |
| `cena-pedir`, `cena-img-nuvem`, `cena-img-p` | jogador / Historiador | pedir e entregar imagens da cena (nuvem; pedaços como reserva); `cena-pedir` também aceita `midias: [chave]` |
| `esquiva-pedir`, `esquiva-resposta` | Historiador / jogador | esquivar a favor: o jogador escolhe antes de o dano ser aplicado (livro, p. 98–99) |
| `protecao-pedir`, `protecao-resultado`, `ferimento-gravidade` | Historiador / jogador | Golpe Perfurante: o jogador joga a Proteção e, se falhar no 1º Ferimento, a Gravidade (livro, p. 99 e 101) |
| `cena-midia-ok`, `cena-midia` | Historiador | GIF/vídeo da cena já está inteiro na nuvem; pausar, tocar ou reiniciar para todos (`{key, tocando, t, ver}`) |
| `token-mover` | jogador | mover o próprio token (se o Historiador permitir) |
| `ataque-pedir`, `ataque-ok`, `ataque-negado`, `ataque-cancelar`, `ataque-resultado`, `ataque-aplicado` | jogador / Historiador | ataque pelo token: pedido, autorização, resultado e dano aplicado |
| `jor-pedir`, `jor-estado`, `jor-set` | todos | Jornada compartilhada (estado e alterações) |
| `musica`, `musica-pedir` | Historiador / jogador | faixa tocando e pedido de estado |
| `kick`, `encerrar` | Historiador | expulsar jogador e encerrar a sala |

Para criar um tipo novo: envie com `Rede.enviar('meu-tipo', {…})`, receba com `RedeUI.on('meu-tipo', (env) => …)` (`env.d` é o conteúdo, `env.de` o id de quem mandou, `env.p` o papel) e acrescente uma linha na tabela acima.

## Onde ficam os dados

| Onde | O quê |
|---|---|
| `localStorage` | fichas (`um-anel-2e-ficha-v2`), mesa do Historiador (`um-anel-mesa-v1`), preferências (`um-anel-*`: volume, abas, posições dos painéis, última sala) |
| `IndexedDB` (`zoua-biblioteca`) | biblioteca de imagens e de áudios do Historiador |
| Firebase `um-anel/salas/<CÓDIGO>/…` | `msgs` (apagadas em 30 s), `imgs`, `audio` e `midia` (GIFs e vídeos em pedaços de 512 KB; tudo cifrado; apagados ao encerrar a sala ou quando a sala fica vazia) |

A mesa guardada no navegador **não repete** a imagem de fundo (ela volta da biblioteca ao abrir); o arquivo de "Salvar a mesa inteira" é completo.

## GIF e vídeo nas cenas

`js/comum/midia.js` detecta GIF/WebP/APNG animado (lendo a estrutura do arquivo) e lê os metadados de vídeos. Esses arquivos vão **inteiros** para a biblioteca (`tipo: 'video'`, com `mime`) em vez de passar por `reduzirImagem` (que os transformaria em JPEG parado). O fundo da cena vira `{ tipo: 'video', lib, src, w, h, mime, loop, som }`.

O canvas do visor só mostraria o primeiro quadro de um GIF, então `visor.js` põe um `<img>`/`<video>` numa camada sob o canvas (transparente nesse caso), acompanhando zoom e arrasto. Tokens e desenhos continuam no canvas, por cima. O arquivo sobe uma vez para `midia/<chave>` (`Nuvem.salvarMidia`, com o nó `meta` gravado por último) e cada jogador lê de lá (`Nuvem.lerMidia`). Link direto de .mp4/.webm/.gif não sobe: cada jogador abre o link. A sincronia usa uma `ver` (versão) que o Historiador troca a cada pausar/tocar/reiniciar; quem chega depois recebe o ponto atual.

## Como estender

- **Novo adversário:** inclua em `js/dados/adversarios-data.js` e, para ter arte, mapeie o `id` em `js/comum/arte.js` (`POR_ID`); as ilustrações ficam em `assets/adv/`.
- **Nova tabela do Historiador:** acrescente um objeto em `js/dados/tabelas-data.js` (campos explicados no topo do arquivo); a interface se monta sozinha.
- **Regra nova de combate:** a rolagem do jogador fica em `js/jogador/app.js`; o efeito no adversário, em `aplicarGolpe` (`js/mesa/mesa.js`); o fluxo do token, em `js/mesa/ataque-gm.js` e `js/jogador/cena-jogador.js`.
- **Teste novo:** copie um arquivo de `tests/`, numere e rode `python3 tests/rodar.py`.

## Convenções

- Nomes e textos em português; funções curtas e comentário só onde o motivo não é óbvio.
- Visual do livro: cantos retos, filetes vermelhos, papel liso; nada de sombra suave, degradê ou cantos arredondados (só tokens e rostos são redondos). Os estilos novos vão em `css/livro.css`.
- Acessibilidade: botões com `aria-label`, foco visível por contorno, animações respeitam "reduzir movimento".
- Segurança: nada de `innerHTML` com texto de outra pessoa sem passar por `esc()`; a criptografia usa só a Web Crypto do navegador.

## Dados 3D e tema visual
- **Só exibem.** O resultado vem das regras (`app.js`, `sombra.js`, `mesa.js`). `Dados3D.jogar(null, r, …)` simula o arremesso em `DadosFisica.simular` e, no fim, troca os rótulos das faces para o valor já sorteado ficar em cima. Não há dependência externa (sem `three` nem `cannon-es`).
- A camada `.d3-palco` cobre a janela, tem `pointer-events: none` e dissolve sozinha; qualquer toque ou Esc leva os dados ao fim. `rolagem.js` mostra o cartão de resultado quando eles assentam (classe `.aguardando` enquanto isso).
- Sem WebGL, com a animação desligada ou com "reduzir movimento", `rolagem.js` mostra só os dados 2D (corpo e tinta do mesmo tema).
- Skin (Marfim, Obsidiana, Gondor) e o interruptor de animação ficam no painel de rolagens da barra (`RedeUI`), gravados em `localStorage` (`um-anel-dados-tema`, `um-anel-dados-anim`).
- Imagens, fontes e máscaras de face vêm de `assets/oua/`; os rostos individuais de adversários, de `assets/adv/rosto-livro-*.png` (`ROSTO_PROPRIO` em `arte.js`).
- Os dados 2D (histórico, cartão de resultado, feed) usam a máscara de cada face como imagem embutida (`Dados3D.corrigirTiles`, `data-m`), com nova tentativa se o download falhar, e entram só com fade. Antes, no celular, a tinta de um dado podia ficar em branco quando a máscara terminava de carregar no meio da animação de giro.
- Acessibilidade e contraste (`css/oua.css`): rótulos usam `--rotulo` (legível nos dois temas) e, no tema escuro, os preenchimentos vermelhos usam `--tinta-fill` (≥ 4,5:1 com texto branco). O bloco `:root[data-theme="dark"] … {background:var(--tinta-fill)}` lista os seletores conferidos; ao criar um botão preenchido novo, inclua-o ali. Em telas de toque, campos têm 16 px (o Safari do iPhone dá zoom abaixo disso) e os controles pequenos ganham área de toque maior.
- Painéis fixos da Mesa (`dlg-token`, `dlg-adv`, `dlg-ficha`, `dlg-criar`): não fecham por clique no fundo (lista `PAINEIS_FIXOS` em `mesa.js`); fecham pelo × (`.dlg-x`, botão `sec` dentro de `.dlg-topo`, fixo ao rolar) ou por "Fechar". Para fixar outro painel, acrescente o id à lista e o bloco `.dlg-topo` ao `<dialog>`.

