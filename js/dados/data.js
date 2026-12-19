// ============ DADOS DO JOGO (O Um Anel 2e, livro básico) ============
// Para corrigir ou acrescentar algo, edite apenas este arquivo.
const PADROES = ['Pobre', 'Frugal', 'Comum', 'Próspero', 'Rico', 'Muito Rico'];
const PROFS = ['Machados', 'Arcos', 'Lanças', 'Espadas'];
const SET = 'Fascínio,Atletismo,Vigilância,Caçada,Música,Ofício|Indução,Viagem,Discernimento,Cura,Cortesia,Batalha|Persuasão,Furtividade,Busca,Exploração,Enigma,História';
// níveis iniciais na ordem das três colunas da ficha (Força | Coração | Astúcia)
const nivelP = (s) => { const nomes = SET.split('|').flatMap(c => c.split(',')); const o = {}; s.split(/[,|]/).forEach((v, i) => o[nomes[i]] = +v); return o; };

const CULTURAS = {
  anoes: { nome: 'Anões de Durin', padrao: 'Próspero', base: { res: 22, esp: 8, blo: 10 },
    bencao: ['Formidável', 'Você reduz pela metade (arredondando para cima) a Carga de qualquer armadura e elmo que usar. Escudos não entram.'],
    traco: ['Naugrim', 'Não podem usar Arco Grande, Lança Longa nem Escudo Grande.'],
    proibidos: ['Arco Grande', 'Lança Longa', 'Escudo Grande'],
    conjuntos: [[7,2,5],[7,3,4],[6,3,5],[6,4,4],[5,4,5],[6,2,6]],
    pericias: nivelP('2,1,0,0,1,2|0,3,0,0,1,1|0,0,3,2,2,1'), fav: ['Viagem', 'Ofício'], prof: ['Machados', 'Espadas'],
    tracos: ['Astuto','Cauteloso','Feroz','Nobre','Orgulhoso','Severo','Sigiloso','Teimoso'] },
  bardeses: { nome: 'Bardeses de Vale', padrao: 'Próspero', base: { res: 20, esp: 8, blo: 12 }, favValor: true,
    bencao: ['Coração Forte', 'Suas jogadas de VALOR são Favorecidas.'], traco: null,
    conjuntos: [[5,7,2],[4,7,3],[5,6,3],[4,6,4],[5,5,4],[6,6,2]],
    pericias: nivelP('1,1,0,2,1,1|2,1,2,0,2,2|3,0,1,1,0,1'), fav: ['Indução', 'Atletismo'], prof: ['Arcos', 'Espadas'],
    tracos: ['Alto','Ansioso','Belo','Bravo','Feroz','Generoso','Orgulhoso','Teimoso'] },
  elfos: { nome: 'Elfos de Lindon', padrao: 'Frugal', base: { res: 20, esp: 8, blo: 12 },
    bencao: ['Perícia Élfica', 'Se não estiver Arrasado, gaste 1 Esperança para obter um sucesso Mágico ao usar uma Perícia em que tenha ao menos 1 nível.'],
    traco: ['A Longa Derrota', 'Na Fase de Sociedade você só remove no máximo 1 ponto de Sombra.'],
    conjuntos: [[5,2,7],[4,3,7],[5,3,6],[4,4,6],[5,4,5],[6,2,6]],
    pericias: nivelP('2,2,2,0,2,2|1,0,0,1,0,0|0,3,0,0,0,3'), fav: ['Música', 'História'], prof: ['Arcos', 'Lanças'],
    tracos: ['Ágil','Alegre','Belo','Cauteloso','Nobre','Olhar Aguçado','Paciente','Sutil'] },
  hobbits: { nome: 'Hobbits do Condado', padrao: 'Comum', base: { res: 18, esp: 10, blo: 12 }, favSab: true,
    bencao: ['Bom-senso Hobbit', 'Seus testes de SABEDORIA são Favorecidos e você ganha (1d) nos Testes de Sombra contra Ganância.'],
    traco: ['Pequeninos', 'Só usam: Adaga, Arco, Cassetete, Espada Curta, Lança Curta, Lança, Machado e Tacape. Sem Escudo Grande.'],
    permitidas: ['Adaga','Arco','Cassetete','Espada Curta','Lança Curta','Lança','Machado','Tacape'], proibidos: ['Escudo Grande'],
    conjuntos: [[3,6,5],[3,7,4],[2,7,5],[4,6,4],[4,5,5],[2,6,6]],
    pericias: nivelP('0,0,2,0,2,1|0,0,2,1,2,0|2,3,0,0,3,0'), fav: ['Furtividade', 'Cortesia'], prof: ['Arcos', 'Espadas'],
    tracos: ['Alegre','Ansioso','Eloquente','Fiel','Honrado','Inquisitivo','Olhar Aguçado','Rústico'] },
  bri: { nome: 'Homens de Bri', padrao: 'Comum', base: { res: 20, esp: 10, blo: 10 },
    bencao: ['Sangue de Bri', 'Cada homem de Bri na Companhia aumenta o Nível da Sociedade em 1 ponto.'], traco: null,
    conjuntos: [[2,5,7],[3,4,7],[3,5,6],[4,4,6],[4,5,5],[2,6,6]],
    pericias: nivelP('0,1,1,1,1,2|2,1,2,0,3,0|2,1,1,1,2,0'), fav: ['Discernimento', 'Enigma'], prof: ['Machados', 'Lanças'],
    tracos: ['Astuto','Inquisitivo','Eloquente','Fiel','Generoso','Paciente','Rústico','Sincero'] },
  patrulheiros: { nome: 'Patrulheiros do Norte', padrao: 'Frugal', base: { res: 20, esp: 6, blo: 14 }, bonusAttr: true,
    bencao: ['Reis dos Homens', 'Adicione 1 ponto a um Atributo de sua escolha (use o seletor ao lado).'],
    traco: ['Fidelidade dos Dúnedain', 'Na Fase de Sociedade você recupera no máximo metade do seu CORAÇÃO (arredondado para cima) em Esperança.'],
    conjuntos: [[7,5,2],[7,4,3],[6,5,3],[6,4,4],[5,5,4],[6,6,2]],
    pericias: nivelP('1,2,2,2,0,0|0,2,0,2,0,2|0,2,1,2,0,2'), fav: ['Caçada', 'História'], prof: ['Lanças', 'Espadas'],
    tracos: ['Ágil','Alto','Bravo','Honrado','Severo','Sigiloso','Sincero','Sutil'] },
  // ---- Suplementos: Povos das Terras Ermas e Valfenda ----
  beornings: { nome: 'Beornings', padrao: 'Comum', base: { res: 22, esp: 6, blo: 12 }, suplemento: 'Povos das Terras Ermas, p. 2–4',
    bencao: ['Furioso', 'Quando você está Ferido, todas as suas jogadas de Ataque e PROTEÇÃO são Favorecidas.'], traco: null,
    conjuntos: [[5,7,2],[4,7,3],[5,6,3],[4,6,4],[5,5,4],[6,6,2]],
    pericias: nivelP('3,2,2,2,0,1|1,1,3,1,0,1|0,1,1,0,1,0'), fav: ['Atletismo', 'Busca'], prof: ['Machados', 'Lanças'],
    tracos: ['Bravo','Feroz','Generoso','Honrado','Rústico','Severo','Alto','Cauteloso'] },
  elfosfloresta: { nome: 'Elfos da Floresta das Trevas', padrao: 'Frugal', base: { res: 18, esp: 8, blo: 14 }, suplemento: 'Povos das Terras Ermas, p. 5–7',
    bencao: ['Povo Crepuscular', 'Quando você está em uma floresta, ou à noite, você pode gastar 1 ponto de Esperança para obter um sucesso Mágico em um teste de perícia.'], traco: null,
    conjuntos: [[5,2,7],[4,3,7],[5,3,6],[4,4,6],[5,4,5],[6,2,6]],
    pericias: nivelP('1,2,2,2,2,1|0,0,0,1,0,1|0,3,2,1,0,2'), fav: ['Furtividade', 'Vigilância'], prof: ['Arcos', 'Lanças'],
    tracos: ['Astuto','Belo','Feroz','Olhar Aguçado','Alegre','Orgulhoso','Sigiloso','Ágil'] },
  homensfloresta: { nome: 'Homens da Floresta das Terras Ermas', padrao: 'Frugal', base: { res: 22, esp: 8, blo: 10 }, suplemento: 'Povos das Terras Ermas, p. 8–10',
    bencao: ['Madeira-Goer', 'Adicione +2 ao seu nível de Aparar (Bloqueio) ao lutar em uma floresta.'], traco: null,
    conjuntos: [[2,5,7],[3,4,7],[3,5,6],[4,4,6],[4,5,5],[2,6,6]],
    pericias: nivelP('0,2,3,3,1,1|1,0,0,2,0,1|0,2,0,2,1,0'), fav: ['Caçada', 'Cura'], prof: ['Machados', 'Arcos'],
    tracos: ['Astuto','Ansioso','Fiel','Paciente','Severo','Ágil','Sincero','Cauteloso'] },
  altoselfos: { nome: 'Altos Elfos de Valfenda', padrao: 'Próspero', base: { res: 22, esp: 6, blo: 12 }, bonusAttr: true, suplemento: 'Valfenda, p. 10–12',
    bencao: ['Elfo', 'Se você não estiver Arrasado, você pode gastar 1 ponto de Esperança para obter um sucesso Mágico em um teste de perícia. Além disso, adicione 1 ponto a um atributo de sua escolha (use o seletor ao lado).'],
    traco: ['Atingido pelo Desafio', 'Os Alto Elfos nunca esquecem realmente a marca que a Sombra deixa em seu espírito. Você pode remover os pontos de Sombra acumulados exclusivamente durante uma Fase da Sociedade de Yule.'],
    conjuntos: [[5,2,7],[4,3,7],[5,3,6],[4,4,6],[5,4,5],[6,2,6]],
    pericias: nivelP('2,2,2,0,2,2|0,1,0,2,1,2|0,0,0,0,0,3'), fav: ['Vigilância', 'Cura'], prof: ['Lanças', 'Espadas'],
    tracos: ['Belo','Olhar Aguçado','Nobre','Inquisitivo','Alegre','Orgulhoso','Sutil','Teimoso'] },
};

// Recompensas: uma na criação (VALOR 1) e uma nova a cada nível de VALOR (máx. 6).
const RECOMPENSAS = [
  { id: 'afiada', nome: 'Afiada', alvo: ['arma'], desc: 'Também causa Golpe Perfurante com 9 no Dado de Façanha.' },
  { id: 'ajustado', nome: 'Ajustado', alvo: ['armadura', 'elmo'], desc: 'Soma +2 ao resultado da jogada de PROTEÇÃO.' },
  { id: 'fabricacao', nome: 'Fabricação Habilidosa', alvo: ['armadura', 'elmo', 'escudo'], desc: 'Reduz a Carga do item em 2 (mínimo 0).' },
  { id: 'cruel', nome: 'Cruel', alvo: ['arma'], desc: 'Soma 2 ao valor de Ferimento da arma.' },
  { id: 'atroz', nome: 'Atroz', alvo: ['arma'], desc: 'Soma 1 ao valor de Dano da arma.' },
  { id: 'reforcado', nome: 'Reforçado', alvo: ['escudo'], desc: 'Soma 1 ao bônus de Bloqueio do escudo.' },
];

// Virtudes: uma na criação (SABEDORIA 1) e uma nova a cada nível de SABEDORIA.
// As Culturais só entram a partir de SABEDORIA 2 e só para a própria Cultura. ef = efeito automático.
const VIRTUDES = [
  { id: 'dom', nome: 'Dom', desc: 'Reduza em 1 o NA de um Atributo à sua escolha (escolha abaixo).' },
  { id: 'confianca', nome: 'Confiança', desc: 'Esperança máxima +2.', ef: { esp: 2 } },
  { id: 'destreza', nome: 'Destreza', desc: 'Bloqueio +1.', ef: { blo: 1 } },
  { id: 'maestria', nome: 'Maestria', desc: 'Escolha duas Perícias e torne-as Favorecidas (escolha abaixo).' },
  { id: 'maos', nome: 'Mãos Inclementes', desc: 'Ao infligir Dano Especial, soma +1 à sua FORÇA num Golpe Pesado e +1 ao resultado numérico do Dado de Façanha num Perfurante.' },
  { id: 'resiliencia', nome: 'Resiliência', desc: 'Resistência máxima +2, ou o valor de SABEDORIA se maior.', ef: { res: 'sab' } },
  // Anões
  { c: 'anoes', id: 'baruk', nome: 'Baruk Khazâd!', desc: 'Uma vez por combate, na Vanguarda: ataque Favorecido e Intimidar Inimigo como ação secundária.' },
  { c: 'anoes', id: 'durin', nome: 'Caminho de Durin', desc: 'Bloqueio +2 ao lutar no subsolo ou em locais apertados.' },
  { c: 'anoes', id: 'duro', nome: 'Duro como Pedra', desc: 'Resistência máxima +1. Jogadas de PROTEÇÃO Favorecidas enquanto não Arrasado.', ef: { res: 1 } },
  { c: 'anoes', id: 'escuro', nome: 'Escuro para Negócios Obscuros', desc: 'No escuro (noite ou subsolo) você está Inspirado em todas as jogadas.' },
  { c: 'anoes', id: 'indomavel', nome: 'Espírito Indomável', desc: 'Esperança máxima +1 e (1d) nos Testes de Sombra contra Feitiçaria.', ef: { esp: 1 } },
  { c: 'anoes', id: 'encantamentos', nome: 'Pedaços de Encantamentos', desc: 'Escolha 3 Perícias com ao menos 1 nível (abaixo); ao usá-las, gaste 1 Esperança para um sucesso Mágico.' },
  // Bardeses
  { c: 'bardeses', id: 'amigo', nome: 'Amigo dos Anões', desc: 'Foco de Sociedade Anão: Proteger Companheiro como ação secundária; anões sempre amigáveis no Conselho.' },
  { c: 'bardeses', id: 'cram', nome: 'Cram', desc: 'Cada evento de Jornada dá 1 Fadiga a menos; no Descanso Curto a Companhia recupera Resistência extra igual à sua SABEDORIA.' },
  { c: 'bardeses', id: 'disparo', nome: 'Disparo Feroz', desc: 'Golpe Perfurante à distância: a jogada de PROTEÇÃO do alvo é Desfavorecida.' },
  { c: 'bardeses', id: 'destino', nome: 'Grande Destino', desc: 'Na primeira vez que receberia um ferimento mortal, você sobrevive Ferido e ganha +1 de Esperança máxima (uma vez).' },
  { c: 'bardeses', id: 'passaros', nome: 'A Língua dos Pássaros', desc: 'Fale com pássaros; ao ar livre, uma vez por Combate, Conselho ou Viagem, fique Inspirado em uma jogada.' },
  { c: 'bardeses', id: 'matador', nome: 'Matador de Dragões', desc: 'Contra criaturas de Poder 2 ou mais, todos os seus ataques são Favorecidos.' },
  // Elfos
  { c: ['elfos', 'elfosfloresta', 'altoselfos'], id: 'arqueria', nome: 'Arqueria Mortal', desc: 'Com Arco (não Grande) na Retaguarda, use Preparar Disparo como ação secundária.' },
  { c: ['elfos', 'elfosfloresta', 'altoselfos'], id: 'invisivel', nome: 'Contra o Invisível', desc: 'Testes de Sombra por Pavor Favorecidos; (1d) contra espíritos malignos e fantasmas.' },
  { c: ['elfos', 'altoselfos'], id: 'elbereth', nome: 'Elbereth Gilthoniel!', desc: 'Esperança máxima +1. Na Fase de Aventura, fique Inspirado em jogadas iguais à sua SABEDORIA.', ef: { esp: 1 } },
  { c: ['elfos', 'elfosfloresta', 'altoselfos'], id: 'luzir', nome: 'Luzir de Ira', desc: 'Ao acertar, o adversário também perde 1 de Ódio/Determinação, mais 1 por ícone de Sucesso.' },
  { c: ['elfos', 'altoselfos'], id: 'memoria', nome: 'Memória dos Tempos Antigos', desc: 'Eventos de Jornada rolam como se a região fosse um nível mais segura; você pode cobrir também o papel de Batedor.' },
  { c: ['elfos', 'elfosfloresta', 'altoselfos'], id: 'sonhos', nome: 'Sonhos Élficos', desc: 'Não precisa dormir; o Descanso Curto vale como Descanso Prolongado.' },
  // Hobbits
  { c: 'hobbits', id: 'desaparecer', nome: 'Arte de Desaparecer', desc: 'Havendo qualquer chance de se esconder, teste FURTIVIDADE: no sucesso você simplesmente desaparece.' },
  { c: 'hobbits', id: 'coragem', nome: 'Coragem no Aperto', desc: 'Arrasado, Exausto ou Ferido, você está Inspirado em todas as jogadas.' },
  { c: 'hobbits', id: 'alvo', nome: 'No Alvo', desc: 'Ataques à distância Favorecidos. Pedra arremessada: Perfurante com a runa, Ferimento 12.' },
  { c: 'hobbits', id: 'povo', nome: 'Povo Pequeno', desc: 'Bloqueio +2 contra criatura maior em corpo a corpo; pode ficar na Retaguarda com apenas um outro lutador na linha de frente.' },
  { c: 'hobbits', id: 'resistente', nome: 'Resistente como Raízes Antigas', desc: 'Gravidade do Ferimento com dois Dados de Façanha (o melhor); dobra a FORÇA ao recuperar Resistência no descanso.' },
  { c: 'hobbits', id: 'tres', nome: 'Três é Companhia', desc: 'Sociedade da Companhia +1 e você pode ter um segundo Foco de Sociedade.' },
  // Homens de Bri
  { c: 'bri', id: 'amigavel', nome: 'Amigável e Familiar', desc: '+1 no máximo de testes de Perícia num Conselho; os povos encontrados são sempre amigáveis.' },
  { c: 'bri', id: 'fumo', nome: 'A Arte do Fumo', desc: 'Sempre que recuperar Esperança, recupere 1 ponto adicional.' },
  { c: 'bri', id: 'coragemdes', nome: 'Coragem Desesperada', desc: 'Ao gastar Esperança numa jogada, pode ganhar 1 de Sombra para ficar Inspirado nela.' },
  { c: 'bri', id: 'estranho', nome: 'Estranho como Notícias de Bri', desc: 'Um boato do Historiador por Fase de Sociedade; em Bri, (1d) em DISCERNIMENTO e ENIGMA.' },
  { c: 'bri', id: 'ponei', nome: 'Pônei de Bri', desc: 'Esperança máxima +1; seu pônei tem Vigor 4.', ef: { esp: 1 } },
  { c: 'bri', id: 'bri_res', nome: 'Resiliência de Bri', desc: 'Resistência máxima +1; ao fim de cada Combate, se não Ferido/Exausto/Arrasado, recupere Resistência (CORAÇÃO ou VALOR, o maior).', ef: { res: 1 } },
  // Patrulheiros
  { c: 'patrulheiros', id: 'vontade', nome: 'Força de Vontade', desc: '(1d) nos Testes de Sombra contra Pavor.' },
  { c: 'patrulheiros', id: 'herdeiro', nome: 'Herdeiro de Arnor', desc: 'Com o Historiador, crie um Artefato Magnífico ou Arma Famosa (1 Recompensa Encantada e até 2 normais).' },
  { c: 'patrulheiros', id: 'premonicao', nome: 'Premonição de Seu Povo', desc: 'Na Fase de Aventura, SABEDORIA vezes, refaça todos os dados de uma jogada (sua, de aliado ou de adversário).' },
  { c: 'patrulheiros', id: 'realeza', nome: 'Realeza Revelada', desc: 'Uma vez por combate, na Posição Aberta, use Inspirar Camaradas; a Companhia fica Inspirada na rodada seguinte.' },
  { c: 'patrulheiros', id: 'patr_res', nome: 'Resistência do Patrulheiro', desc: 'Resistência máxima +1. Sem armadura (ou de couro sem Elmo) e sem escudo, nunca ganha Fadiga de viagem.', ef: { res: 1 } },
  { c: 'patrulheiros', id: 'ermos', nome: 'Vida nos Ermos', desc: 'Em EXPLORAÇÃO, CAÇADA ou VIAGEM, gaste 1 Esperança para sucesso Mágico; pode cobrir mais de um papel na Jornada.' },
  // Beornings (Povos das Terras Ermas, p. 4)
  { c: 'beornings', id: 'encantobeorn', nome: 'O Encantamento de Beorn', desc: 'Escolha três Perícias de FORÇA (Fascínio, Atletismo, Vigilância, Caçada, Música, Ofício) e marque-as com um ponto (ou pata de urso!). Ao usar qualquer uma, gaste 1 Esperança para obter um sucesso Mágico.' },
  { c: 'beornings', id: 'irmaourso', nome: 'Irmão para os Ursos', desc: 'Resistência máxima +1. Você não perde (1d) nos ataques de Briga, e seus ataques desarmados produzem Golpe Perfurante com a runa, com Ferimento 12. Pode se comunicar com ursos por testes de CORTESIA, PERSUASÃO ou MÚSICA.', ef: { res: 1 } },
  { c: 'beornings', id: 'grandeforca', nome: 'Grande Força', desc: 'Ao infligir Dano Especial, adicione +2 ao seu nível de FORÇA em um Golpe Pesado.' },
  { c: 'beornings', id: 'casaco', nome: 'Casaco de Pele', desc: 'Se você usar uma armadura de couro ou nenhuma armadura, ganha (1d) nos testes de PROTEÇÃO.' },
  { c: 'beornings', id: 'ruptor', nome: 'Golpe Ruptor', desc: 'Ao conseguir um Golpe Perfurante em ataque corpo a corpo, a jogada de PROTEÇÃO do alvo é Desfavorecida.' },
  { c: 'beornings', id: 'bolos', nome: 'Bolos de Mel Duas Vezes Assados', desc: 'Cada vez que você ganha Fadiga em um Evento de Jornada, ganha 1 ponto a menos. Além disso, aumente a Sociedade da sua Companhia em 1 ponto.' },
  // Elfos da Floresta das Trevas (Povos das Terras Ermas, p. 7): Contra o Invisível, Arqueria Mortal, Luzir de Ira e Sonhos Élficos são as mesmas dos Elfos de Lindon
  { c: 'elfosfloresta', id: 'luzes', nome: 'Luzes Élficas', desc: 'Gaste 1 Esperança para acender tocha ou lâmpada com chama mágica: o Historiador escolhe um grupo de criaturas que a vejam, de PODER total até sua SABEDORIA, que devem se aproximar. Você controla a luz à vontade, mesmo à distância. Se atacados perto da luz, os inimigos ficam surpresos (sem saraivada de abertura nem ações na primeira rodada de perto) e lutam como Cansados (Exaustos) nas duas primeiras rodadas.' },
  { c: 'elfosfloresta', id: 'tiros', nome: 'Tiros no Escuro', desc: 'Quando você está em uma floresta, ou à noite, você é Inspirado em todas as suas rolagens de combate.' },
  // Homens da Floresta das Terras Ermas (Povos das Terras Ermas, p. 10)
  { c: 'homensfloresta', id: 'cacador', nome: 'A Resolução do Caçador', desc: 'Se você não estiver Ferido ou Arrasado, gaste 1 Esperança para recuperar Resistência igual ao seu CORAÇÃO ou VALOR, o que for maior.' },
  { c: 'homensfloresta', id: 'remedios', nome: 'Remédios Herbais', desc: 'Você ganha (1d) em todos os testes de CURA. No final de uma jornada, pode fazer um teste de CURA para reduzir sua Fadiga acumulada (além de rolar VIAGEM).' },
  { c: 'homensfloresta', id: 'exploracaoflor', nome: 'Exploração Florestal', desc: 'Suas saraivadas de abertura e ataques corpo a corpo feitos na primeira rodada de uma batalha são Favorecidos.' },
  { c: 'homensfloresta', id: 'caoflor', nome: 'Cão da Floresta das Trevas', desc: 'Um cão-lobo o acompanha. Ganhe (1d) em VIGILÂNCIA ou CAÇADA se o cão estiver com você. Em combate o cão conta como outro herói em postura corpo a corpo, e o primeiro ataque corpo a corpo contra você a cada rodada perde (1d). Se você sofrer um Golpe Perfurante, pode cancelá-lo ferindo o cão (fora de combate pelo resto da cena; volta na próxima sessão com sucesso em CURA).' },
  { c: 'homensfloresta', id: 'vignatural', nome: 'Vigilância Natural', desc: 'Em testes de VIGILÂNCIA, EXPLORAÇÃO ou BUSCA, gaste 1 Esperança para obter um sucesso Mágico. Você pode cobrir a função de vigia além de qualquer outra durante uma jornada.' },
  { c: 'homensfloresta', id: 'estancamento', nome: 'Música de Estancamento', desc: 'Esperança máxima +1. Você pode testar MÚSICA para administrar Primeiros Socorros ou salvar heróis Morrendo (além de CURA).', ef: { esp: 1 } },
  // Altos Elfos de Valfenda (Valfenda, p. 12): escolhem também entre as dos Elfos de Lindon
  { c: 'altoselfos', id: 'artifice', nome: 'Artífice de Eregion', desc: 'No próximo Yule, adicione uma Recompensa Encantada de artesanato Élfico a uma arma, ou crie um Artefato Maravilhoso. Em qualquer Fase da Sociedade, teste OFÍCIO ou HISTÓRIA: com sucesso, aprenda tudo sobre as qualidades de um único Artefato ou Item Maravilhoso da Companhia.' },
  { c: 'altoselfos', id: 'belezaestrelas', nome: 'Beleza das Estrelas', desc: 'Esperança máxima +1. Como porta-voz num conselho, aumente seu limite de tempo em 1, OU faça todos os mortais presentes reterem só uma vaga lembrança do que foi dito (efeito mágico menor, que aumenta a Vigilância do Olho).', ef: { esp: 1 } },
  { c: 'altoselfos', id: 'poderprimogenito', nome: 'Poder do Primogênito', desc: 'Quando um adversário gasta um ponto de Ódio ou Determinação para ativar uma Habilidade Mortal, você pode gastar 1 ponto de Esperança para cancelar seus efeitos.' },
  { c: 'altoselfos', id: 'eldar', nome: 'Habilidade dos Eldar', desc: 'Quando rolar a runa no Dado de Façanha, o resultado conta como um sucesso Mágico sem precisar gastar Esperança.' },
];

// Equipamento de guerra: nome, Dano, Ferimento, Carga, Proficiência, notas
// m = mãos: 1, 2 ou 12 (pode ser usada com 1 ou 2). f1 e f2 = Ferimento com 1 e com 2 mãos (null = não se aplica).
const ARMAS = [
  ['Desarmado',1,null,null,0,'Briga',1,'Inclui atirar pedras. Não causa Golpe Perfurante'],
  ['Adaga',2,14,null,0,'Briga',1,'Pode Perfurar como uma Espada'], ['Cassetete',3,12,null,0,'Briga',1,''], ['Tacape',4,14,null,1,'Briga',1,''],
  ['Espada Curta',3,16,null,1,'Espadas',1,''], ['Espada',4,16,null,2,'Espadas',1,''], ['Espada Longa',5,16,18,3,'Espadas',12,'1 ou 2 mãos'],
  ['Lança Curta',3,14,null,2,'Lanças',1,'Pode ser jogada'], ['Lança',4,14,16,3,'Lanças',12,'1 ou 2 mãos; pode ser jogada'], ['Lança Longa',5,null,16,4,'Lanças',2,'2 mãos'],
  ['Machado',5,18,null,2,'Machados',1,''], ['Machado de Haste Longa',6,18,20,3,'Machados',12,'1 ou 2 mãos'], ['Machado Grande',7,null,20,4,'Machados',2,'2 mãos'], ['Picareta',7,null,18,3,'Machados',2,'2 mãos'],
  ['Arco',3,null,14,2,'Arcos',2,'À distância; 2 mãos'], ['Arco Grande',4,null,16,4,'Arcos',2,'À distância; 2 mãos'],
].map(([n, d, f1, f2, c, p, m, nt]) => ({ n, d, f1, f2, c, p, m, nt }));
const ARMADURAS = [ // p = dados de Proteção; req = Padrão de Vida mínimo
  { n: 'Camisa de Couro', p: 1, c: 3 }, { n: 'Colete de Couro', p: 2, c: 6 },
  { n: 'Camisa de Malha', p: 3, c: 9, req: 'Comum' }, { n: 'Cota de Malha', p: 4, c: 12, req: 'Próspero' }];
const ELMOS = [{ n: 'Elmo', p: 1, c: 4 }];
const ESCUDOS = [{ n: 'Broquel', b: 1, c: 2 }, { n: 'Escudo', b: 2, c: 4, req: 'Comum' }, { n: 'Escudo Grande', b: 3, c: 6, req: 'Próspero' }];

// Chamados: duas das três Perícias viram Favorecidas; cada um traz uma Característica Notável e um Caminho das Sombras.
const CHAMADOS = {
  cacador: { nome: 'Caçador de Tesouros', pericias: ['Exploração', 'Busca', 'Furtividade'],
    resumo: 'Você busca recuperar a herança perdida de reis anões e senhores élficos, guardada em masmorras e cavernas, mesmo diante de perigos indescritíveis.',
    traco: ['Ladroagem', 'Punga, arrombamento de fechaduras e qualquer meio discutível de tomar bens alheios ou entrar em áreas protegidas.'],
    caminho: ['Doença do Dragão', 'Quem busca riquezas perdidas corre o risco de ser consumido pela cobiça: conforme a Sombra aperta, o mundo e as posses de quem a sofre encolhem.'] },
  campeao: { nome: 'Campeão', pericias: ['Atletismo', 'Fascínio', 'Caçada'],
    resumo: 'Para você, só há um modo de enfrentar a Sombra: vencê-la pela força das armas. É um guerreiro reconhecido entre seu povo e vai direto aonde os inimigos rondam.',
    traco: ['Conhecimento sobre Inimigos', 'Você conhece hábitos, pontos fortes e fracos de um tipo de inimigo à sua escolha.'],
    inimigos: ['Homens Malignos', 'Orcs', 'Aranhas', 'Trolls', 'Wargs', 'Mortos-Vivos'],
    caminho: ['Maldição da Vingança', 'Quem vive pela espada é tentado a sacá-la quando contrariado ou ofendido; com a corrupção, as reações ficam cada vez mais violentas.'] },
  capitao: { nome: 'Capitão', pericias: ['Batalha', 'Indução', 'Persuasão'],
    resumo: 'Em um mundo à beira da ruína, você escolheu pôr seu julgamento a serviço dos outros e guiá-los, para que o sigam por confiança e não por medo.',
    traco: ['Liderança', 'Capacidade de direcionar os outros para a ação; sob pressão, as pessoas se voltam naturalmente para você.'],
    caminho: ['Tentação do Poder', 'Quem recebe autoridade pode confundir o próprio engrandecimento com o bem de quem deveria proteger; o poder é a porta fácil da Sombra.'] },
  erudito: { nome: 'Erudito', pericias: ['Ofício', 'História', 'Enigma'],
    resumo: 'Para você o conhecimento torna o mundo selvagem menos ameaçador: mapas, livros e canções antigas substituem o medo do desconhecido por curiosidade.',
    traco: ['Rimas de História', 'Versos curtos criados pelas Culturas para guardar fatos da história antiga; muito do conhecimento dos eruditos vem deles.'],
    caminho: ['Tentação dos Segredos', 'A curiosidade é uma virtude, mas o saber pode servir à malícia e levar a desprezar os "ignorantes"; o desejo de descobrir segredos corrompe o coração.'] },
  guardiao: { nome: 'Guardião', pericias: ['Vigilância', 'Cura', 'Discernimento'],
    resumo: 'Você jurou defender quem não pode se defender sozinho, muitas vezes longe das áreas civilizadas, e por isso é um estranho aos olhos do povo comum.',
    traco: ['História da Sombra', 'Você percebe o fio oculto que une grande parte do que é maligno na Terra-média, e que engrossa a cada ano.'],
    caminho: ['Caminho do Desespero', 'A Sombra alcança quem a combate minando a autoconfiança: será que sua força bastará, ou você arrastará os inocentes consigo na derrota?'] },
  mensageiro: { nome: 'Mensageiro', pericias: ['Cortesia', 'Música', 'Viagem'],
    resumo: 'Para manter a esperança, os Povos Livres devem ser como um só. Você assumiu o dever de levar notícias e avisos a terras distantes.',
    traco: ['História dos Povos', 'Conhecimento dos costumes, crenças e tradições das comunidades dos Povos Livres, útil para lidar com estranhos.'],
    caminho: ['Loucura da Vagância', 'O mensageiro corre o risco de nunca encontrar um lugar pelo qual lutar: a estrada segue sempre, mas para onde?'] },
};


// Características Notáveis (24 comuns). Podem ser invocadas para ficar Inspirado em uma jogada de Perícia plausível.
const NOTAVEIS = {
  'Ágil': 'Você se move com velocidade e é rápido para agir.',
  'Alegre': 'Seu espírito não é facilmente desencorajado; você encontra luz até nas sombras mais escuras.',
  'Alto': 'Você se ergue acima da maioria do seu povo.',
  'Ansioso': 'Você se enche de emoção e impaciência quando um empreendimento desperta seu interesse.',
  'Astuto': 'Sua esperteza é aguçada e você está pronto para usá-la a seu favor.',
  'Belo': 'A maioria das pessoas o considera atraente, mesmo as de outros povos.',
  'Bravo': 'Você confia tanto em suas capacidades que não se intimida facilmente e enfrenta o perigo de frente.',
  'Cauteloso': 'Você está sempre atento ao entorno e observa o discurso e o comportamento de estranhos.',
  'Eloquente': 'Seu discurso e suas maneiras são naturalmente agradáveis e respeitosos; suas palavras raramente ofendem.',
  'Feroz': 'Quando provocado, ou quando necessário, você deixa seu lado selvagem aparecer.',
  'Fiel': 'Você é firmemente dedicado aos ideais ou pessoas que escolheu seguir; a lealdade inabalável o sustenta.',
  'Generoso': 'Você dá de mãos e coração abertos, atento às necessidades dos outros.',
  'Honrado': 'Você acredita em agir com justiça e fazer o que é moralmente certo.',
  'Inquisitivo': 'Sua curiosidade desperta fácil, muitas vezes por assuntos que não são da sua conta; por isso não se deixa enganar por aparências.',
  'Nobre': 'Seu porte digno desperta reverência e respeito em quem o vê.',
  'Olhar Aguçado': 'Sua visão supera a da maioria das pessoas.',
  'Orgulhoso': 'Você tem em alta estima os próprios feitos e realizações, ou os do seu povo.',
  'Paciente': 'Você demora a perder a paciência e lida com tolices, atrasos e dificuldades sem reclamar.',
  'Rústico': 'Seus modos são simples, até grosseiros para alguns, mas você sabe que nem tudo que reluz é ouro.',
  'Severo': 'Você tem natureza austera, que transparece no comportamento, na linguagem corporal e na fala.',
  'Sigiloso': 'Você não divide facilmente seus pensamentos e prefere esconder suas intenções, sobretudo de outros povos.',
  'Sincero': 'Você é honesto, e suas palavras e ações mostram suas intenções reais.',
  'Sutil': 'Você pode não ser mago, mas costuma atingir seus objetivos por meios astutos, se não desonestos.',
  'Teimoso': 'Você é firme de temperamento e crenças e costuma agir apenas por seu próprio julgamento.',
};

// ---------- Explicações (botões "i") ----------
const INFO = {
  forca: { titulo: 'Força',
    texto: 'A aptidão física do herói: vigor, agilidade e boa forma. Quem tem Força alta costuma ser imponente, ter voz clara, bons sentidos e mãos hábeis.',
    deriva: 'Define a Resistência e o NA das Perícias de Força (NA = 20 − Força).',
    pericias: [
      ['Fascínio', 'Impor respeito e causar a primeira impressão: reverência, admiração ou medo.', 'entrar impressionante num salão; intimidar inimigos'],
      ['Atletismo', 'Atividades físicas em geral: correr, pular, escalar, nadar.', 'subir numa árvore para fugir de lobos'],
      ['Vigilância', 'Prontidão para reagir e notar algo inesperado ou difícil de perceber; essencial para vigiar.', 'ouvir passos durante o turno de vigia'],
      ['Caçada', 'Caçar, seguir rastros, identificar presas, montar armadilhas e treinar cães ou aves.', 'seguir a trilha de uma criatura pela mata'],
      ['Música', 'Recitar poemas, cantar ou tocar instrumentos próprios da sua Cultura.', 'cantar para animar a Companhia'],
      ['Ofício', 'Fazer ou consertar coisas com as mãos.', 'consertar a roda de uma carroça ou acender uma fogueira no vento'] ] },
  coracao: { titulo: 'Coração', 
    texto: 'A força do espírito do herói: coragem, carisma e empatia. Quem tem Coração alto lidera, guia, entende os outros e sabe curar.',
    deriva: 'Define a Esperança e o NA das Perícias de Coração, além de Valor (NA = 20 − Coração).',
    pericias: [
      ['Indução', 'Inflamar sentimentos positivos nos outros pelo exemplo e pela convicção (não por argumentos); funciona bem com multidões.', 'encorajar um grupo assustado a seguir em frente'],
      ['Viagem', 'Suportar e conduzir longas jornadas por terras ermas.', 'guiar a Companhia por uma estrada longa e cansativa'],
      ['Discernimento', 'Ver além das aparências e perceber pensamentos e crenças ocultos (não revela mentiras).', 'avaliar as verdadeiras intenções de um estranho'],
      ['Cura', 'Aliviar a dor e tratar ferimentos: ossos, ervas e pomadas.', 'cuidar de uma ferida grave de um companheiro'],
      ['Cortesia', 'Seguir as normas de decência e as antigas convenções para causar boa impressão.', 'saudar corretamente um anfitrião nobre'],
      ['Batalha', 'Compreensão tática: ganhar vantagem contra grupos e comandar tropas (não é o ataque individual).', 'ler o campo de batalha e posicionar os aliados'] ] },
  astucia: { titulo: 'Astúcia',
    texto: 'A aptidão mental do herói: raciocínio rápido, criatividade e atenção. Quem tem Astúcia alta fala bem, é ladino, observador e estudioso.',
    deriva: 'Define o Bloqueio e o NA das Perícias de Astúcia, além de Sabedoria (NA = 20 − Astúcia).',
    pericias: [
      ['Persuasão', 'Convencer outros com argumentos; mais lenta que as demais Perícias sociais, porém mais duradoura.', 'convencer um mercador a ajudar a Companhia'],
      ['Furtividade', 'Esconder-se, mover-se em silêncio e seguir alguém sem ser notado.', 'passar por um guarda sem ser visto'],
      ['Busca', 'Examinar algo de perto: portas ocultas, inscrições, rastros, uma informação num livro.', 'achar uma passagem secreta'],
      ['Exploração', 'Orientar-se em terra desconhecida, enfrentar clima e perigos naturais, abrir caminho.', 'voltar ao caminho certo depois de se perder'],
      ['Enigma', 'Deduzir ligando informações soltas, resolver charadas e falar sem revelar tudo.', 'decifrar uma charada sem entregar sua identidade'],
      ['História', 'Conhecimento e tradição: terras distantes, genealogias e lendas antigas.', 'reconhecer um símbolo de um reino antigo'] ] },
};

// ---------- Danos especiais: o que se faz gastando ícones de Sucesso de um ataque que acerta ----------
// ate: 'agora' (resolve na hora), 'rodada' (some sozinho no fim da rodada) ou 'manual' (fica até o Historiador tirar). sigla: selo no token.
const DANOS_ESPECIAIS = {
  pesado: { nome: 'Golpe Pesado', custo: '1 ícone cada', texto: 'o alvo perde Resistência extra, igual ao Nível de FORÇA de quem ataca, por ícone gasto.', ate: 'agora', saber: 'pesado' },
  perfurar: { nome: 'Perfurar', custo: '1 ícone', texto: 'eleva o Dado de Façanha e causa Golpe Perfurante: o alvo faz a Proteção contra o Ferimento da arma.', ate: 'agora', saber: 'perfurar' },
  defender: { nome: 'Defender', custo: '1 ícone', texto: 'o Bloqueio de quem ataca sobe até o fim da rodada.', ate: 'rodada', sigla: 'D', saber: 'defender' },
  pancada: { nome: 'Pancada de Escudo', custo: '1 ícone', texto: 'se a FORÇA superar o Nível do alvo, ele perde 1 dado até o fim da rodada.', ate: 'rodada', sigla: 'P', saber: 'pancada' },
  quebrar: { nome: 'Quebrar Escudo', custo: '1 ícone', texto: 'o alvo perde o bônus de Bloqueio do escudo (escudo com Recompensa ou qualidade mágica não quebra).', ate: 'manual', sigla: 'Q' },
  agarrar: { nome: 'Agarrar', custo: '1 ícone', texto: 'a vítima só pode lutar em Posição de Vanguarda, com ataques de Briga; liberta-se gastando um ícone de Sucesso de um ataque bem-sucedido.', ate: 'manual', sigla: 'G' },
  esquiva: { nome: 'Esquivou a favor', custo: '', texto: 'sua próxima ação principal é recuperar a posição de luta (livro, p. 98–99).', ate: 'manual', sigla: 'E' },
};
const DURA_ROTULO = { agora: 'na hora', rodada: 'até o fim da rodada', manual: 'fica até ser desfeito' };
const DE_ADVERSARIO = { 'Perfurar': 'perfurar', 'Quebrar Escudo': 'quebrar', 'Agarrar': 'agarrar' };

// ---------- Posturas e Tarefas de Combate ----------
const POSTURAS = [
  { id: 'van', nome: 'Vanguarda', tipo: 'corpo a corpo', mod: 1, efeito: 'Seus ataques ganham (1d). Ataques corpo a corpo contra você também ganham (1d).',
    tarefa: { nome: 'Intimidar Inimigo', per: 'Fascínio', atr: 'forca', texto: 'Sucesso: oponentes de Poder 1 ficam Exaustos na rodada; com 1 ícone ✦ também os de Poder 2; com 2 ou mais, todos.' } },
  { id: 'aberta', nome: 'Aberta', tipo: 'corpo a corpo', mod: 0, efeito: 'Sem vantagem nem desvantagem.',
    tarefa: { nome: 'Inspirar Camaradas', per: 'Indução', atr: 'coracao', texto: 'Sucesso: quem está na Vanguarda ganha (1d) no ataque da rodada seguinte; 1 ícone ✦ inclui a Aberta; 2 ou mais, todos em corpo a corpo. Um herói por rodada.' } },
  { id: 'def', nome: 'Defensiva', tipo: 'corpo a corpo', mod: -1, efeito: 'Ataques corpo a corpo contra você perdem (1d). Seus ataques perdem (1d) para cada oponente que o enfrentar.',
    tarefa: { nome: 'Proteger Companheiro', per: 'Atletismo', atr: 'forca', texto: 'Sucesso: o próximo ataque contra o herói protegido perde (1d), mais (1d) por ícone ✦.' } },
  { id: 'retag', nome: 'Retaguarda', tipo: 'à distância', mod: 0, efeito: 'Só ataca com armas à distância e só pode ser alvo de ataques à distância.',
    tarefa: { nome: 'Preparar Tiro', per: 'Busca', atr: 'astucia', texto: 'Sucesso: seu próximo ataque à distância ganha (1d), mais (1d) por ícone ✦.' } },
];
const REGRAS_COMBATE = [
  'Sequência do combate: 1) Saraivadas de Abertura; 2) Rodadas de Enfrentamento, cada uma com Posição, Engajamento e Resolução das ações (da Vanguarda à Retaguarda).',
  'Cada rodada: uma ação principal (ataque ou Tarefa de Combate) e uma secundária, antes ou depois. Os Heróis agem primeiro.',
  'Retaguarda: só se os inimigos não passarem do dobro dos aventureiros, e cada herói na Retaguarda exige dois lutando corpo a corpo.',
  'Engajamento: um herói enfrenta até 3 criaturas humanas (ou 2 grandes); até 3 heróis contra um oponente humano (5 contra um grande).',
  'Emboscar inimigos: todos da Companhia passam em FURTIVIDADE e os surpreendidos perdem (1d) em todos os testes da 1ª rodada.',
  'Batalha (ação principal): com sucesso, ganha vantagem no próximo ataque, remove uma complicação ou impõe uma a quem o ataca; +1 herói por ícone ✦. Vantagem: ganha (1d) ou (2d). Complicação: perde (1d) ou (2d).',
];
