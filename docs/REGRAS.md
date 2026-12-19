# Âncora de regras: O Um Anel, 2ª edição (livro base em português)

Resumo fiel do livro para consultar **antes** de mexer em qualquer mecânica, sem reabrir o PDF. Páginas são as **impressas no livro** (no PDF, some 3). Tudo aqui foi conferido no texto; o que o livro não diz está em "Lacunas do texto". Cada seção termina com a situação no projeto.

Convenções do livro: **(1d)** = um Dado de Sucesso a mais; **ganhe (1d)** / **perca (1d)**; **ícone ✦** = o símbolo élfico no 6 do Dado de Sucesso (nível extra de sucesso).

## 1. Dados e testes (cap. 2, p. 16–23)

- **Quando rolar** (p. 16): só se há PERIGO (arrisca algo ao falhar), CONHECIMENTO (informação não disponível) ou MANIPULAÇÃO (influenciar personagem não cooperativo). Fora disso, a ação funciona.
- **Dados**: 6 Dados de Sucesso (d6) e 2 Dados de Façanha (d12). No Dado de Façanha físico, **11 é o Olho e 12 é a runa de Gandalf** (p. 16). *No código do projeto o valor interno é o oposto (11 = Runa, 12 = Olho); é só convenção interna, mas cuidado ao digitar um dado físico.*
- **Teste** (p. 17, 23): rola 1 Dado de Façanha + tantos Dados de Sucesso quanto o valor da habilidade (valor 0: só o Dado de Façanha). Soma tudo; sucesso se total ≥ **Número Alvo (NA)**.
- **Runa**: sucesso automático, qualquer que seja o total. **Olho**: o Dado de Façanha vale **0**.
- **Dado de Sucesso**: 1, 2, 3 vazados; 4, 5, 6 cheios; o 6 traz o ícone ✦.
- **NA de Atributo** = 20 − pontuação do Atributo (p. 18); 18 − pontuação em campanhas curtas.
- **Grau de sucesso** (p. 18): sem ✦ = sucesso simples; 1 ✦ = grande sucesso; 2 ou mais ✦ = extraordinário.
- **Sucessos Especiais de Perícia** (p. 18–19): cada ✦ gasto aciona uma opção: cancelar uma falha de outro herói (jogada com vários jogadores), +1 sucesso, adquirir informação, agir em silêncio, se apressar (metade do tempo), ampliar influência. Gastar ✦ **não** reduz o grau de sucesso.
- **Favorecida** (p. 20): 2 Dados de Façanha, vale o **melhor**. **Desfavorecida**: 2 Dados de Façanha, vale o **pior**. Favorecida + Desfavorecida: **se anulam** (rola um só).
- **Heróis Desfavorecidos**: efeito de adversário ou regra pode deixar o herói Desfavorecido em **todas** as jogadas; também quem tem Sombra ≥ Esperança máxima (texto da p. 20).
- **Dados extras** (p. 20–21): bônus ganhe (1d) / perca (1d) somam e subtraem (mínimo 0 dados). **Esperança**: gastar 1 antes da jogada dá ganhe (1d); só **1 ponto por jogada**; **Inspirado**: ganhe (2d). **Suporte**: outro herói com ≥ 1 ponto em Perícia apropriada gasta 1 Esperança e dá ganhe (1d); só um herói apoia.
- **Sucesso Mágico** (p. 21): gastar 1 Esperança antes de teste de Perícia (com talento ou artefato mágico): sucesso automático; rola só os Dados de Sucesso (para o grau), ignora o total.
- **Condições** (p. 22–23, 69–71):
  - **Arrasado**: Sombra ≥ Esperança **atual**. Olho no Dado de Façanha = falha automática.
  - **Exausto**: Resistência atual ≤ Carga total (Carga + Fadiga). Dados de Sucesso 1, 2, 3 valem **0**.
  - **Ferido**: ver combate (§3).
- **Ordem do procedimento** (p. 23): definir objetivo e habilidade, montar dados, rolar (runa = sucesso; Olho + Arrasado = falha), somar (Exausto zera 1–3), comparar ao NA, ler grau e ✦.

**Projeto:** implementado (`rolagem.js`, `sombra.js`, `app.js`). Dado físico: ver nota da convenção.

## 2. Resistência, Esperança e descanso (p. 69–72)

- **Resistência** zero: inconsciente; acorda após 1 hora com 1 ponto (salvo se Ferido, p. 101).
- **Descanso curto**: recupera **FORÇA** pontos (Ferido não recupera nada); no máximo um por dia. **Descanso prolongado**: tudo, ou **FORÇA** pontos se Ferido; um por dia.
- **Esperança zero**: sem energia para ultrapassar limites. Recupera: gastando Sociedade (descanso, distribuição acordada), pausa na Fase de Sociedade (**CORAÇÃO** pontos), ou 1 ponto no descanso prolongado se estiver em zero.
- **Fadiga**: só em jornadas (p. 108); aumenta a Carga.
- **Padrões de Vida** (p. 72): Pobre 0 de Tesouro inicial, Frugal 0, Comum 30, Próspero 90 (Rico e Muito Rico adiante).

**Projeto:** implementado.

## 3. Combate (cap. 5, p. 93–104)

### Sequência (p. 94–97)
1. **Saraivadas de abertura** (arcos, armas de arremesso); heróis normalmente atiram primeiro. Escudo: o herói **dobra** o Bloqueio se estiver ciente do ataque.
2. **Rodadas de enfrentamento**: Posição, Engajamento, Resolução de ações (da Vanguarda à Retaguarda; **heróis agem primeiro**, depois o Historiador).
- **Ataque surpresa** (p. 95): emboscada bem-sucedida: inimigos surpreendidos perdem (1d) em todos os testes de combate na 1ª rodada. Companhia emboscada: VIGILÂNCIA; quem falha não faz saraivada nem age na 1ª rodada.
- Cada combatente: **uma ação principal** + **uma ação secundária** (antes ou depois).
- **Engajamento** (p. 96–97): um herói em corpo a corpo enfrenta até **3** criaturas de tamanho humano (ou 2 grandes); até 3 heróis contra um inimigo humano, 5 contra um grande. Retaguarda: só se inimigos ≤ dobro dos heróis, e **2 heróis em corpo a corpo por herói na Retaguarda**.
- **Fugir** (p. 104): assumir a Retaguarda e escapar na vez (sem jogada), ou assumir Defensiva e ter sucesso em ataque (não causa dano, mas sai).

### Posturas (p. 95–96)
| Postura | Efeito | Tarefa de combate |
|---|---|---|
| Vanguarda | seus ataques ganham (1d); ataques corpo a corpo contra você ganham (1d) | Intimidar Inimigo |
| Aberta | nenhum | Inspirar Camaradas |
| Defensiva | ataques corpo a corpo contra você perdem (1d); seus ataques perdem (1d) **por oponente** que o enfrente | Proteger Companheiro |
| Retaguarda | só armas à distância, e só pode ser alvo de armas semelhantes | Preparar Tiro |

### Tarefas de combate (p. 102–103)
- **Intimidar Inimigo** (Vanguarda, FASCÍNIO, ação principal): sucesso: Poder 1 ficam Exaustos na rodada; com 1 ✦, também Poder 2; com 2 ✦ ou mais, todos.
- **Inspirar Camaradas** (Aberta, INDUÇÃO, ação principal; **um herói por rodada**): sucesso: quem está na Vanguarda ganha (1d) no ataque da próxima rodada; 1 ✦: também a Aberta; 2 ✦: todos em corpo a corpo.
- **Proteger Companheiro** (Defensiva, ATLETISMO): sucesso: o próximo ataque contra o herói protegido perde (1d), +(1d) por ✦.
- **Preparar Tiro** (Retaguarda, BUSCA): sucesso: ganhe (1d) no próximo ataque à distância, +(1d) por ✦.
- **BATALHA** (ação principal): impor ou remover complicação/vantagem no próximo ataque (um herói a mais por ✦).
- **Complicações** (p. 102): moderada perca (1d); grave perca (2d). **Vantagens**: moderada ganhe (1d); maior ganhe (2d).

### Ataque e dano (p. 98–99)
- **NA do ataque do herói** = NA de FORÇA + Bloqueio do alvo. **NA do ataque do adversário** = Bloqueio do herói.
- Acerto: perda de Resistência = **Dano** da arma. Heróis Exaustos com Resistência ≤ Carga; zero = inconsciente. Adversários caem ao chegar a zero.
- **Esquivar a favor** (p. 98–99): **uma vez por rodada**, o **herói-jogador pode reduzir pela metade (arredondando para cima)** a perda de Resistência de um ataque bem-sucedido. Em troca, a **próxima ação principal** dele é recuperar a posição de luta. **Adversários não podem** (p. 99, 143).
- **Danos Especiais do herói** (p. 99): cada ✦ do ataque pode ser gasto (vários resultados diferentes, ou o mesmo várias vezes):
  - **Golpe Pesado** (qualquer arma): perda extra igual à **FORÇA**; +1 com arma de duas mãos.
  - **Defender** (corpo a corpo): +Bloqueio **na rodada**: +1 Machados e Briga, +2 Espadas, +3 Lanças.
  - **Perfurar** (Arcos, Lanças, Espadas; **a Adaga perfura como uma Espada**, p. 99 e tabela da p. 100): gaste 1 ✦ para somar ao resultado numérico do Dado de Façanha do ataque **+1 (Espadas), +2 (Arcos) ou +3 (Lanças)**, até o máximo 10, para obter Golpe Perfurante; **Runa e Olho não são alterados** (texto conferido pelo Historiador; o PDF em português só diz "para um máximo de 10"). **Adversários: +2 por ✦, qualquer arma** (p. 144).
  - **Pancada de Escudo** (escudo): se a FORÇA for maior que o Nível de Atributo do alvo (o texto diz "for maior o Nível"), gasta 1 ✦ para empurrá-lo; o adversário perde (1d) no resto da rodada.
- **Danos Especiais do adversário** (p. 144): todos custam 1 ✦; **Golpe Pesado** (perda extra = Nível de Atributo do atacante) sempre disponível. Outros na ficha:
  - **Agarrar**: a vítima só pode lutar em **Vanguarda**, com ataques de **Briga**; liberta-se gastando um ✦ de um ataque bem-sucedido.
  - **Perfurar**: soma **+2** ao Dado de Façanha do ataque.
  - **Quebrar Escudo**: o alvo perde o bônus de Bloqueio do escudo (escudo com Recompensa ou qualidade mágica não quebra).

### Golpe Perfurante (p. 99)
- Acontece com **10 ou runa** no Dado de Façanha do ataque (adversários: 10 ou o ícone que o tema tornar o melhor).
- **Quem é atingido joga imediatamente**: um Dado de Façanha + tantos Dados de Sucesso quanto a **PROTEÇÃO da armadura usada** (armadura + elmo; **escudo não conta**). **NA = valor de Ferimento da arma do atacante**.
- Se o ataque deixou o herói **Exausto**, a Proteção é feita **antes** de a Exaustão valer.
- **Falha**: um **Ferimento**. Heróis: jogador rola. Adversários: o Historiador rola com o valor de **Armadura** da ficha (p. 144).
- Desarmado nunca causa Golpe Perfurante (tabela de armas).

### Ferimentos (p. 101)
- **1º Ferimento**: marca **Ferido** e joga um Dado de Façanha na **Gravidade**: **runa = Moderado** (nenhum dano duradouro; no fim do combate recupera em horas e remove Ferido); **1 a 10 = Grave** (o número é o tempo de recuperação **em dias**, anotado em Ferimento); **Olho = Crítico** (inconsciente, Resistência 0, **Morrendo**).
- **2º Ferimento** (já Ferido): Resistência 0, inconsciente, **Morrendo**; **não** se registra de novo e **não** há teste de Gravidade.
- **Morrendo**: precisa de **sucesso em CURA em cerca de 1 hora** ou morre; com sucesso acorda em ~1 hora com 1 de Resistência; se estiver Ferido, soma **10 dias** à recuperação.
- **Primeiros Socorros**: sucesso em CURA reduz a gravidade em **1 dia + 1 por ✦** (mínimo 1); **uma vez por herói**; se falhar, só repete depois de 1 dia.
- Adversários: a maioria é morta ao ser Ferida; o **Poder** (p. 143) é o nº de Ferimentos para matar.

### Armas e armaduras (p. 100)
| Arma | Dano | Ferimento | Carga | Proficiência |
|---|---|---|---|---|
| Desarmado | 1 | — | 0 | Briga |
| Adaga | 2 | 14 | 0 | Briga |
| Cassetete | 3 | 12 | 0 | Briga |
| Tacape | 4 | 14 | 1 | Briga |
| Espada Curta | 3 | 16 | 1 | Espadas |
| Espada | 4 | 16 | 2 | Espadas |
| Espada Longa | 5 | 16 (1m) / 18 (2m) | 3 | Espadas |
| Lança Curta | 3 | 14 | 2 | Lanças |
| Lança | 4 | 14 (1m) / 16 (2m) | 3 | Lanças |
| Lança Longa | 5 | 16 | 4 | Lanças (2 mãos) |
| Machado | 5 | 18 | 2 | Machado |
| Machado de Haste Longa | 6 | 18 (1m) / 20 (2m) | 3 | Machado |
| Machado Grande | 7 | 20 | 4 | Machado (2 mãos) |
| Picareta | 7 | 18 | 3 | Machado (2 mãos) |
| Arco | 3 | 14 | 2 | Arcos (distância) |
| Arco Grande | 4 | 16 | 4 | Arcos (distância) |

Armaduras (Proteção / Carga): Camisa de Couro 1d/3, Colete de Couro 2d/6, Camisa de Malha 3d/9 (Comum), Cota de Malha 4d/12 (Próspero), Elmo +1d/4. Escudos (Bloqueio / Carga): Broquel +1/2, Escudo +2/4 (Comum), Escudo Grande +3/6 (Próspero).

**Projeto:** posturas, tarefas, danos especiais, Golpe Perfurante (jogador rola), Gravidade e Morrendo: implementados (etapas 2 e 3). **Esquivar a favor:** implementado (etapa 3): o jogador escolhe antes de o dano ser aplicado; uma vez por rodada; vira o efeito "Esquivou a favor". Perfurar do herói: ver Lacunas. Proteção contra Golpe Perfurante: o jogador rola (`js/jogador/protecao.js`); o Historiador só rola se o jogador não estiver conectado.

## 4. Adversários (cap. 8, p. 142–145)

- **Nível de Atributo** (valor único) substitui os 3 Atributos; soma-se a Golpe Pesado e Habilidades Mortais.
- **Resistência**: zero tira do combate. **Poder**: nº de Ferimentos para matar e nº máximo de **ataques por rodada**.
- **Ódio** (asseclas e monstros) ou **Determinação** (inimigos não jurados; podem se render; matá-los pode ser Transgressão, p. 138). **Gastar 1 ponto** dá ganhe (1d) em ataque ou Proteção. Máximo gasto por rodada = **Poder**. Sem Ódio/Determinação no início da rodada: o adversário fica **Exausto**.
- **Bloqueio**: somado ao NA de FORÇA de quem ataca o adversário. **Armadura**: Dados para a Proteção do adversário.
- **Habilidades Mortais**: podem gastar o último ponto de Ódio; uma por rodada além do ataque, se houver pontos.
- **Dado de Façanha do adversário** (p. 144, tema opcional): ícone (Olho) vira o melhor resultado e sucesso automático; a runa vira o pior (0). Padrão: 10 ou runa dá Golpe Perfurante.

## 5. Lacunas do texto em português e escolhas do projeto

1. **Perfurar do herói** (p. 99): o PDF em português omite o valor do aumento; o Historiador forneceu o texto completo (+1 Espadas, +2 Arcos, +3 Lanças, máximo 10, Runa e Olho inalterados). **Vale o texto do Historiador.** Mãos Inclementes soma +1 ao resultado num Perfurante.
2. **Agarrar e Quebrar Escudo** só aparecem para adversários (p. 144); heróis não têm.
3. **Esquivar a favor**: o livro dá a regra em duas frases (p. 98–99); o projeto não a tinha.
4. A página 98 menciona a perda de Resistência dos **heróis** só até zero; adversários "normalmente não ficam Exaustos por perda de Resistência".

## 5b. Culturas dos suplementos (já no projeto)

Fonte: *Povos das Terras Ermas* (Beornings p. 2–4, Elfos da Floresta das Trevas p. 5–7, Homens da Floresta das Terras Ermas p. 8–10) e *Valfenda* (Altos Elfos p. 10–12). Cada cultura segue o mesmo molde das do livro base: Padrão de Vida, 6 conjuntos de Atributos (FORÇA, CORAÇÃO, ASTÚCIA), Resistência = FORÇA + n, Esperança = CORAÇÃO + n, Bloqueio = ASTÚCIA + n, 18 Perícias (2 favoritas possíveis), Proficiência 2 (uma de duas) + 1 (qualquer), 8 Características Notáveis, Bênção Cultural e 6 Virtudes.

| Cultura | Padrão | Res / Esp / Blo | Bênção |
|---|---|---|---|
| Beornings | Comum | +22 / +6 / +12 | Furioso (Ferido: ataques e PROTEÇÃO Favorecidos) |
| Elfos da Floresta das Trevas | Frugal | +18 / +8 / +14 | Povo Crepuscular (floresta ou noite: 1 Esperança = sucesso Mágico) |
| Homens da Floresta das Terras Ermas | Frugal | +22 / +8 / +10 | Madeira-Goer (título como impresso; +2 em Aparar/Bloqueio numa floresta) |
| Altos Elfos de Valfenda | Próspero | +22 / +6 / +12 | Elfo (sucesso Mágico se não Arrasado; +1 num atributo); traço Atingido pelo Desafio |

Altos Elfos escolhem Virtudes também entre as dos Elfos de Lindon; Elfos da Floresta compartilham Contra o Invisível, Arqueria Mortal, Luzir de Ira e Sonhos Élficos. O nome "Madeira-Goer" aparece assim no PDF (provável tradução de "Woodland-goer"); conferir no original se necessário.

## 6. Ainda não destilado (ler no livro quando precisar, e acrescentar aqui)

Jornada (p. 108–116), Conselho (p. 104–108), Fases de Sociedade (p. 117–123), Sombra e Loucura (p. 136–141), Olho de Mordor (p. 169–172), Tesouro (p. 158–168), criação de personagem e Culturas (cap. 3, p. 27–58), Virtudes e Recompensas (p. 78–89).
