'use strict';
/* =========================================================
   DADOS · Roteiro: prólogo, cenas da sprint e epílogo
   ---------------------------------------------------------
   fala: { quem, texto, titulo?, acao? }
     quem   → id do personagem (null = narrador)
     titulo → texto grande no centro da tela (ex.: "ERRO 503")
     acao   → efeito de cena: 'queda' (tremor + alarme), 'sino'
   cena: { id, quando(s), falas (lista ou função s => lista), escolha? }
     escolha: { pergunta, opcoes: [{ rotulo, ef, resposta: fala }] }
     Os efeitos (ef) usam as mesmas chaves das cartas.
   Cada cena aparece no máximo uma vez por partida, no início da rodada.
   ========================================================= */

// cena   → quadro ilustrado e animado (js/motor/ilustracoes.js)
// trilha → faixa de cinema que entra com crossfade (js/motor/audio.js) · sfx → efeito de cena
// Falas sem "cena" aparecem no modo palco (retratos grandes entrando pelos lados).
const PROLOGO = [
  // Ato 1 · a noite da queda
  { quem: null, cena: 'cidade', trilha: 'noite', sfx: 'relogioCena', texto: 'Black Friday do ano passado. Meia-noite em ponto.' },
  { quem: null, cena: 'multidao', trilha: 'agitacao', sfx: 'multidao', texto: 'Milhões de pessoas entram no site da Casas X ao mesmo tempo...' },
  { quem: null, cena: 'servidor', trilha: 'queda', acao: 'queda', texto: '...e o sistema cai.' },
  { quem: null, cena: 'madrugada', trilha: 'queda', texto: '03h17. O escritório inteiro acordado, à luz dos alertas vermelhos.' },
  { quem: 'ana', cena: 'madrugada', texto: 'Quem mexeu no servidor de pagamentos?! Não tem NADA documentado!' },
  { quem: 'diego', cena: 'madrugada', texto: 'Eu só subi uma correçãozinha... eu acho. Qual versão está no ar?' },
  { quem: 'carla', cena: 'madrugada', texto: 'Eu avisei que isso não tinha sido testado. Eu AVISEI.' },
  { quem: null, cena: 'madrugada', texto: 'Nove horas fora do ar. Do lado de fora, só o Seu Osvaldo, da portaria, passando café para quem ficou.' },
  // Ato 2 · a conta chega
  { quem: null, cena: 'manchete', trilha: 'tensao', sfx: 'jornal', texto: 'No dia seguinte, a notícia estava em todo lugar.' },
  { quem: 'raimundo', cena: 'reuniao', texto: 'Nove horas fora do ar! Na maior data de vendas do ano! Sabe quanto isso custou?!' },
  { quem: 'raimundo', cena: 'reuniao', texto: 'Já prometi ao mercado: em 5 semanas, 30 dias de trabalho, teremos um app novo. E ele NÃO vai cair.' },
  // Ato 3 · você chega
  { quem: null, cena: 'chegada', trilha: 'esperanca', texto: 'Um ano depois. Primeiro dia de um novo gerente de projetos na Casas X.' },
  { quem: null, cena: 'chegada', texto: 'Você.' },
  { quem: 'helio', texto: 'Bem-vindo! Sou o Hélio, consultor de processos. Deixa eu te apresentar o time.' },
  { quem: 'ana', texto: 'Ana, back-end. Fui eu que fiquei acordada até as nove da manhã naquele dia. Não quero repetir.' },
  { quem: 'diego', texto: 'Diego, mobile. E sim, eu sou o da "correçãozinha". Aprendi a lição... acho.' },
  { quem: 'bruno', texto: 'Bruno! Júnior, mas aprendo rápido. É meu primeiro projeto grande!' },
  { quem: 'carla', texto: 'Carla, testes. Se ninguém me escutar desta vez, eu juro que mudo de profissão.' },
  { quem: 'helio', cena: 'equipe', texto: 'O problema não foi só o servidor. Ninguém sabia direito os requisitos, ninguém media nada e tudo dependia de duas ou três pessoas.' },
  { quem: 'helio', cena: 'equipe', texto: 'E lembre: processo não é burocracia. É o que impede o incêndio.' },
  { quem: null, cena: 'calendario', trilha: 'titulo', acao: 'sino', texto: 'Faltam 30 dias de trabalho para a Black Friday.' },
];

// Notícias possíveis no jornal do meio-dia (cena 'previsao'). Cada uma prepara um tipo de problema.
const NOTICIAS = [
  { id: 'tempo', manchete: '"A meteorologia alerta: uma frente fria deve trazer tempestades fortes à região nas próximas semanas."', comentarios: [
    { quem: 'tiao', texto: 'Tempestade e prédio velho... Vou conferir o nobreak. E alguém aqui faz backup do código, né?' },
    { quem: 'diego', texto: '...backup tipo... salvar o arquivo?' } ] },
  { id: 'jogo', manchete: '"Lenda de Aurora 6 chega às lojas na semana que vem. Fãs já acampam na porta dos shoppings."', comentarios: [
    { quem: 'diego', texto: 'Eu já fiz a pré-venda. Só vou jogar à noite, juro.' },
    { quem: 'juliana', texto: 'Engraçado como os atestados sempre aumentam em semana de lançamento de jogo...' } ] },
  { id: 'gripe', manchete: '"Secretaria de Saúde confirma surto de gripe. Procura por atendimento dobrou em uma semana."', comentarios: [
    { quem: 'carla', texto: 'Ótimo. Metade do escritório espirrando e a gente sem ninguém para cobrir ninguém.' },
    { quem: 'juliana', texto: 'Se alguém faltar, quem segura a parte dela? Bom pensar nisso antes.' } ] },
  { id: 'transito', manchete: '"Obras interditam duas faixas da avenida principal até o fim do mês. Motoristas e motoboys devem redobrar a atenção."', comentarios: [
    { quem: 'ana', texto: 'Mais uma hora no trânsito todo dia. E ainda tem gente vindo de moto nessa bagunça.' },
    { quem: 'tiao', texto: 'Quem chegar tarde e sair tarde vai virar zumbi até a Black Friday.' } ] },
  { id: 'rival', manchete: '"Loja rival anuncia app novo para a Black Friday e promete entrega em uma hora."', comentarios: [
    { quem: 'raimundo', texto: 'Estão vendo? Se o nosso cair de novo, o cliente vai embora de vez!' },
    { quem: 'helio', texto: 'Pressa sem processo foi o que derrubou o sistema no ano passado. Calma e plano.' } ] },
];

const CENAS = [
  // ---------- roteiro fixo ----------
  { id: 'kickoff', quando: s => Jogo.naRodada(s, 1), falas: () => [
    { quem: 'marina', texto: 'Oi! Sou a Marina, represento as lojas. Trouxe uma lista ENORME de ideias para o app!' },
    { quem: 'ana', texto: 'Antes de sair programando, a gente precisa entender o que é prioridade, né?' },
    { quem: 'helio', texto: `Exato. A cada ${Jogo.nDias()} tem um imprevisto, duas ações e uma decisão. Boas práticas viram Pontos de Maturidade.` },
  ] },
  // jornal do meio-dia: a notícia é sorteada a cada partida
  { id: 'previsao', quando: s => Jogo.naRodada(s, 2), falas: () => {
    const n = NOTICIAS[Math.floor(Math.random() * NOTICIAS.length)];
    return [
      { quem: null, cena: 'jornaltv:' + n.id, sfx: 'jornal', texto: 'Na TV da copa, o jornal do meio-dia.' },
      { quem: null, cena: 'jornaltv:' + n.id, texto: n.manchete },
      ...n.comentarios,
    ];
  } },
  { id: 'cafe', quando: s => Jogo.naRodada(s, 3) && Jogo.presente(Jogo.byId('bruno')), falas: [
    { quem: 'bruno', texto: 'Ei, chefe... posso falar uma coisa rapidinho?' },
    { quem: 'bruno', texto: 'Às vezes eu não sei se o que estou fazendo é mesmo o que a Marina quer.' },
  ], escolha: { opcoes: [
    { rotulo: 'Vamos combinar validações com ela', ef: { clareza: 4 }, resposta: { quem: 'bruno', texto: 'Valeu! Assim eu fico bem mais seguro.' } },
    { rotulo: 'Faz do jeito que achar melhor', ef: { clareza: -3 }, resposta: { quem: 'bruno', texto: '...tá bom. Vou tentar adivinhar, então.' } },
  ] } },
  { id: 'aniversario', quando: s => Jogo.naRodada(s, 4) && Jogo.presente(Jogo.byId('bruno')), falas: [
    { quem: 'carla', texto: 'Psiu! Hoje é aniversário do Bruno. Ele acha que ninguém lembrou.' },
    { quem: 'bruno', texto: '...ninguém lembrou mesmo. Tudo bem. Projeto apertado, né.' },
  ], escolha: { opcoes: [
    { rotulo: 'Parar 15 minutos para um bolo', ef: { moral: 5, progresso: -1, stress_bruno: -10 }, resposta: { quem: 'bruno', pose: 'bravo', texto: 'Vocês... sério?! Ninguém nunca fez isso por mim num trabalho. Valeu, gente!' } },
    { rotulo: 'Parabéns rápido e de volta ao código', ef: { moral: -2 }, resposta: { quem: 'bruno', texto: 'Valeu, chefe. Vou voltar pro meu bug.' } },
  ] } },
  { id: 'fim-fase1', quando: s => Jogo.naRodada(s, 5), falas: [
    { quem: 'raimundo', texto: 'Já passou um terço do prazo. Quero ver resultado, não reunião!' },
    { quem: 'helio', texto: 'No fim destes dias abre a Loja de Maturidade. Hora de transformar boas práticas em processo.' },
  ] },
  { id: 'nivel-g', quando: s => Jogo.naRodada(s, 6) && s.up.gpr && s.up.req, falas: [
    { quem: 'helio', texto: 'Nível G implantado! Agora você enxerga o plano e os requisitos.' },
    { quem: 'helio', texto: 'Repare: agora cada decisão mostra a força do efeito, e não só se sobe ou cai.' },
  ] },
  { id: 'sem-processo', quando: s => Jogo.naRodada(s, 6) && !s.up.gpr && !s.up.req, falas: [
    { quem: 'helio', texto: 'Você não implantou nenhum processo. Vai continuar vendo só se as coisas sobem ou caem, sem saber quanto.' },
    { quem: 'raimundo', texto: 'Processo, processo... eu só quero o app pronto!' },
  ] },
  { id: 'clima-ruim', quando: s => Jogo.naRodada(s, 8) && s.moral < 60, falas: [
    { quem: 'juliana', texto: 'Preciso te contar: o pessoal está exausto. Ouvi gente falando em pedir as contas.' },
  ], escolha: { opcoes: [
    { rotulo: 'Organizar um dia de folga coletiva', ef: { stressTodos: -10, progresso: -2, moral: 4 }, resposta: { quem: 'juliana', texto: 'Eles vão agradecer. Gente descansada erra menos.' } },
    { rotulo: 'Agora não dá, o prazo está apertado', ef: { moral: -4 }, resposta: { quem: 'juliana', texto: 'Então torça para ninguém sair...' } },
  ] } },
  { id: 'clima-bom', quando: s => Jogo.naRodada(s, 8) && s.moral >= 60, falas: [
    { quem: 'juliana', texto: 'Fiz uma pesquisa rápida: a equipe está motivada e o ritmo está sustentável!' },
    { quem: 'diego', texto: 'Pela primeira vez no ano eu não estou sonhando com bug.' },
  ] },
  { id: 'go-live', quando: s => Jogo.naRodada(s, 11), falas: [
    { quem: 'tiao', texto: 'Começou a reta final. Montei a "sala de guerra" para a Black Friday.' },
    { quem: 'carla', texto: 'E eu montei a lista de testes. Ela é... grande.' },
    { quem: 'helio', texto: 'Agora tudo o que foi feito antes vai cobrar a conta. Para o bem ou para o mal.' },
  ] },
  { id: 'madrugada-sincera', quando: s => Jogo.naRodada(s, 12) && Jogo.presente(Jogo.byId('ana')) && Jogo.presente(Jogo.byId('diego')), falas: [
    { quem: null, cena: 'madrugada:23:40', trilha: 'noite', texto: '23h40. Só duas telas ainda acesas no escritório.' },
    { quem: 'diego', texto: 'Ana... sobre o ano passado. Eu faço piada com a "correçãozinha", mas até hoje eu sonho com aquela noite.' },
    { quem: 'ana', texto: 'Eu sei, Diego. Todo mundo sabe. O erro não foi seu: foi de um processo que deixava qualquer um subir qualquer coisa.' },
    { quem: 'diego', texto: 'Desta vez vai ser diferente.' },
    { quem: 'ana', texto: 'Vai. Agora vai dormir. Gente cansada é que derruba servidor.' },
  ] },
  { id: 'vespera', quando: s => Jogo.naRodada(s, 15), falas: s => [
    { quem: 'raimundo', texto: `Últimos ${Jogo.nDias()}. A imprensa inteira vai estar de olho no nosso app.` },
    { quem: 'ana', texto: 'Seja o que tiver que ser...' },
    { quem: 'helio', texto: Jogo.nivelAtual() === '—' ? 'Sem processo, agora é torcer.' : 'Seja o que o processo garantiu. Vocês se prepararam.' },
  ], escolha: { opcoes: [
    { rotulo: 'Fazer um discurso para a equipe', ef: { moral: 6 }, resposta: { quem: 'diego', texto: 'Bora! Essa Black Friday é nossa!' } },
    { rotulo: 'Pedir mais uma noite de trabalho', ef: { progresso: 2, stressTodos: 10 }, resposta: { quem: 'diego', texto: '...mais café, então.' } },
  ] } },

  // ---------- cenas que reagem ao que aconteceu ----------
  { id: 'primeira-saida', quando: s => s.saidas.length > 0, falas: s => {
    const sd = s.saidas[0], fica = s.equipe.find(m => !m.saiu && !m.qa) || { id: 'helio' };
    return [
      { quem: fica.id, texto: `A mesa de ${sd.nome} ficou vazia... e muita coisa que só estava na cabeça foi embora junto.` },
      { quem: 'helio', texto: sd.doc || sd.coberto ? 'Ainda bem que havia documentação ou alguém treinado para cobrir. O estrago foi menor.' : 'É por isso que documentar e treinar substitutos importa: conhecimento não pode morar numa pessoa só.' },
    ];
  } },
  { id: 'primeira-tardia', quando: s => s.tardias.length > 0, falas: s => [
    { quem: 'helio', texto: 'Percebeu? Uma decisão de dias atrás cobrou a conta agora.' },
    { quem: 'helio', texto: s.up.req ? 'Com a rastreabilidade do REQ, pelo menos você sabe de onde veio.' : 'E sem rastreabilidade, ninguém sabe dizer de onde isso veio.' },
  ] },
  { id: 'no-limite', quando: s => s.equipe.some(m => Jogo.presente(m) && m.stress >= 80), falas: s => {
    const m = s.equipe.filter(x => Jogo.presente(x) && x.stress >= 80).sort((a, b) => b.stress - a.stress)[0];
    return [
      { quem: m.id, texto: 'Desculpa... eu não estou conseguindo dormir direito. Só penso nesse projeto.' },
    ];
  }, escolha: { opcoes: [
    { rotulo: 'Tira uns dias, a gente segura', ef: s => { const m = s.equipe.filter(x => Jogo.presente(x) && x.stress >= 80).sort((a, b) => b.stress - a.stress)[0]; return { ['stress_' + m.id]: -30, progresso: -2 }; },
      resposta: { quem: 'juliana', texto: 'Boa decisão. Cuidar das pessoas também é gerenciar o projeto.' } },
    { rotulo: 'Aguenta só mais um pouco', ef: { moral: -3 }, resposta: { quem: 'juliana', texto: 'Hum... isso costuma terminar em atestado.' } },
  ] } },
];

// Cutscenes dos imprevistos (dramas): tocam antes da tela de decisão do imprevisto.
// Cada função recebe ev.drama ({ id, quem?, alvo?, n? }) e devolve a lista de falas.
const nomeDe = (id) => (Jogo.byId(id) || PERSONAGENS[id] || { nome: id }).nome;
const DRAMAS_CENA = {
  atestado: (d) => [
    { quem: null, cena: 'atestado:' + d.quem, trilha: 'melancolia', sfx: 'celular', texto: '06h12. O celular vibra no escuro.' },
    { quem: d.quem, cena: 'atestado:' + d.quem, texto: d.n > 1 ? 'Eu tentei levantar... e o corpo não obedeceu. Acho que eu passei do limite.' : ((ATESTADOS.find(a => a.id === d.motivo) || ATESTADOS[0]).fala) },
  ],
  demissao: (d) => [
    { quem: null, cena: 'despedida:' + d.quem, trilha: 'melancolia', texto: `Fim do expediente. ${nomeDe(d.quem)} esvazia a gaveta em silêncio.` },
    { quem: null, cena: 'despedida:' + d.quem, texto: 'Uma caneca, um post-it com uma senha antiga, a foto da equipe no último churrasco.' },
    { quem: d.quem, cena: 'despedida:' + d.quem, texto: 'Não é nada pessoal. Eu só... não consigo mais.' },
  ],
  proposta: (d) => [
    { quem: null, sfx: 'celular', texto: `Hora do almoço. Uma notificação acende a tela do celular de ${nomeDe(d.quem)}.` },
    { quem: d.quem, texto: '"Salário 30% maior, trabalho remoto e nenhuma Black Friday." Difícil dizer não...' },
  ],
  bug: () => [
    { quem: null, cena: 'servidor:02:47', trilha: 'queda', sfx: 'alerta', texto: '02h47. O telefone do plantão toca.' },
    { quem: 'tiao', cena: 'servidor:02:47', texto: 'O SAC está lotado. Cliente reclamando que pagou o frete duas vezes!' },
  ],
  tempestade: () => [
    { quem: null, cena: 'tempestade', trilha: 'tempestade', sfx: 'trovao', texto: '15h40. O céu ficou preto como se fosse noite.' },
    { quem: 'tiao', cena: 'tempestade', texto: 'Frente fria chegando de uma vez. A Defesa Civil fala em rajadas de 90 km/h.' },
    { quem: null, cena: 'apagao', acao: 'apagao', texto: 'Um estalo. Um zumbido. E então... escuridão.' },
    { quem: ['ana', 'diego', 'bruno'].find(id => Jogo.presente(Jogo.byId(id))) || 'tiao', cena: 'apagao', texto: 'NÃO! Eu não tinha feito commit!' },
  ],
  acidente: (d) => [
    { quem: null, cena: 'acidente:' + d.quem, trilha: 'melancolia', sfx: 'chuva', texto: `22h48. Chuva forte. ${nomeDe(d.quem)} volta para casa depois de mais um dia longo.` },
    { quem: null, cena: 'acidente:' + d.quem, acao: 'batida', texto: 'Um farol na contramão. Uma freada. Barulho de vidro.' },
    { quem: null, cena: 'hospital:' + d.quem, sfx: 'ambulancia', texto: 'Na manhã seguinte, o grupo da equipe recebe uma foto do hospital.' },
    { quem: d.quem, cena: 'hospital:' + d.quem, texto: 'Tô bem, gente. Braço quebrado e um susto enorme. Desculpa deixar vocês na mão.' },
  ],
  funeral: () => [
    { quem: null, cena: 'portaria', trilha: 'melancolia', texto: 'Segunda-feira. A cadeira da portaria estava vazia.' },
    { quem: null, cena: 'portaria', texto: 'Seu Osvaldo trabalhou 31 anos na Casas X. Sabia o nome de cada pessoa do prédio.' },
    { quem: 'ana', cena: 'portaria', texto: 'Na noite da queda, foi ele que trouxe pão e café para a gente às cinco da manhã.' },
    { quem: null, cena: 'funeral', sfx: 'sinoFunebre', texto: 'Ele partiu no domingo, dormindo. O coração.' },
    { quem: 'juliana', cena: 'funeral', texto: 'O velório é hoje à tarde. Eu queria que a gente pudesse ir.' },
  ],
  briga: (d) => {
    const chefe = d.alvo === 'raimundo';
    return [
      { quem: d.alvo, trilha: 'conflito', pose: 'bravo', texto: chefe ? 'Mais um atraso?! Eu pago salário para quê, para ver vocês tomando café?' : `${nomeDe(d.quem)}, você mexeu de novo no meu código sem avisar! Quebrou tudo!` },
      { quem: d.quem, pose: 'bravo', texto: chefe ? 'Café?! Eu não durmo direito há dias! Eu MORO nesse escritório!' : 'Se você tivesse documentado, eu não precisava adivinhar!' },
      { quem: d.alvo, pose: 'bravo', texto: chefe ? 'Então talvez este não seja o lugar para você.' : 'Repete isso. Repete na minha cara.' },
      { quem: null, cena: `briga:${d.quem}:${d.alvo}`, acao: 'briga', texto: 'E então... aconteceu.' },
      { quem: null, cena: `briga:${d.quem}:${d.alvo}`, texto: 'Um empurrão, uma cadeira no chão, café voando. A sala inteira congelou.' },
      { quem: 'juliana', cena: `briga:${d.quem}:${d.alvo}`, texto: 'CHEGA! Os dois. Na minha sala. AGORA.' },
    ];
  },
  intriga: (d) => [
    { quem: null, cena: `intriga:${d.quem}:${d.alvo}`, trilha: 'tensao', sfx: 'cochicho', texto: 'Copa do escritório, dez da manhã. Conversa baixa perto da máquina de café.' },
    { quem: d.quem, cena: `intriga:${d.quem}:${d.alvo}`, texto: `Vocês viram? Na demo quem apareceu foi ${nomeDe(d.alvo)}. Mas o trabalho pesado fui eu que fiz...` },
    { quem: null, cena: `intriga:${d.quem}:${d.alvo}`, texto: `O que ninguém percebeu: ${nomeDe(d.alvo)} estava logo atrás da porta.` },
    { quem: d.alvo, cena: `intriga:${d.quem}:${d.alvo}`, texto: 'Interessante. Então é isso que falam de mim pelas costas.' },
  ],
};

// Cutscene do happy hour (ação "happyhour"): toca na hora em que o jogador paga a rodada
// de chopp. Curta de propósito — cerca de 10 segundos de leitura.
const HAPPY_HOUR_CENA = (S) => {
  const time = S.equipe.filter(Jogo.presente);
  const ids = time.map(m => m.id);
  const cena = 'happyhour' + (ids.length ? ':' + ids.slice(0, 4).join(':') : '');
  const dancarino = time.find(m => m.id === 'diego') || time.find(m => !m.qa) || time[0];
  const curioso = time.find(m => m.id === 'bruno' && m !== dancarino) || time.find(m => m !== dancarino) || dancarino;
  const falas = [{ quem: null, cena, trilha: 'menu', sfx: 'brinde', texto: '18h30. Monitores desligados, caixa de som ligada e o chopp chegando.' }];
  if (curioso) falas.push({ quem: curioso.id, cena, texto: 'Chopp gelado no escritório? Isso pode, chefe?' });
  falas.push({ quem: 'juliana', cena, texto: 'Pode, e deveria ser mais vezes. Equipe que ri junto aguenta junto.' });
  falas.push({ quem: null, cena, texto: 'Caneca na mão, música alta e dois ou três arriscando um passinho.' });
  if (dancarino) falas.push({ quem: dancarino.id, cena, texto: 'Hoje ninguém fala de bug! Sobe o som!' });
  falas.push({ quem: 'helio', cena, texto: 'Clima não é mimo: é gestão de pessoas reduzindo o risco do projeto.' });
  return falas;
};

// Epílogo: poucas falas antes da tela final, conforme o resultado
const EPILOGO = {
  vitoria: [
    { quem: null, cena: 'multidao', trilha: 'agitacao', sfx: 'multidao', texto: 'Black Friday. Meia-noite. Os acessos explodem...' },
    { quem: null, cena: 'festa', trilha: 'menu', acao: 'sino', texto: '...e o app aguenta firme. Nenhuma queda.' },
    { quem: 'raimundo', cena: 'festa', trilha: 'menu', texto: 'Recorde de vendas! Qual foi o segredo?' },
    { quem: 'helio', cena: 'festa', trilha: 'menu', texto: 'Nenhum segredo. Requisitos claros, plano realista, medição e uma equipe cuidada.' },
  ],
  parcial: [
    { quem: null, cena: 'multidao', trilha: 'agitacao', sfx: 'multidao', texto: 'Black Friday. Meia-noite. Os acessos explodem...' },
    { quem: null, cena: 'remendo', trilha: 'esperanca', texto: '...e o app fica no ar. Aos trancos.' },
    { quem: 'marina', cena: 'remendo', trilha: 'esperanca', texto: 'Funcionou, mas faltou muita coisa que os clientes pediram.' },
    { quem: 'helio', cena: 'remendo', trilha: 'esperanca', texto: 'Dá para melhorar no próximo ciclo. Vamos registrar as lições aprendidas.' },
  ],
  derrota: [
    { quem: null, cena: 'multidao', trilha: 'agitacao', sfx: 'multidao', texto: 'Black Friday. Meia-noite. Os acessos explodem...' },
    { quem: null, cena: 'servidor', trilha: 'queda', acao: 'queda', texto: '...e o sistema cai. De novo.' },
    { quem: 'raimundo', cena: 'reuniao', trilha: 'tensao', texto: 'NÃO ACREDITO! A mesma história do ano passado!' },
    { quem: 'helio', cena: 'equipe', trilha: 'noite', texto: 'Sem processo, a história se repete. Que tal tentar de novo?' },
  ],
};
