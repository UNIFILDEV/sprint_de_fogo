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
   Cada cena aparece no máximo uma vez por partida, no início da rodada (a cada 2 dias).
   ========================================================= */

// cena   → quadro ilustrado e animado (js/motor/ilustracoes.js)
// trilha → faixa de cinema que entra com crossfade (js/motor/audio.js) · sfx → efeito de cena
const PROLOGO = [
  { quem: null, cena: 'cidade', trilha: 'noite', sfx: 'relogioCena', texto: 'Black Friday do ano passado. Meia-noite em ponto.' },
  { quem: null, cena: 'multidao', trilha: 'agitacao', sfx: 'multidao', texto: 'Milhões de pessoas entram no site da Casas X ao mesmo tempo...' },
  { quem: null, cena: 'servidor', trilha: 'queda', acao: 'queda', texto: '...e o sistema cai. Por nove horas.' },
  { quem: null, cena: 'manchete', trilha: 'queda', sfx: 'jornal', texto: 'No dia seguinte, a notícia estava em todo lugar.' },
  { quem: 'raimundo', cena: 'reuniao', trilha: 'tensao', texto: 'Nove horas fora do ar! Na maior data de vendas do ano!' },
  { quem: 'raimundo', cena: 'reuniao', trilha: 'tensao', texto: 'Já prometi ao mercado: em 5 semanas, 30 dias de trabalho, teremos um app novo. E ele NÃO vai cair.' },
  { quem: 'helio', cena: 'equipe', trilha: 'esperanca', texto: 'O problema não foi só o servidor. Ninguém sabia direito os requisitos, ninguém media nada e tudo dependia de duas ou três pessoas.' },
  { quem: 'helio', cena: 'equipe', trilha: 'esperanca', texto: 'Você vai gerenciar esse projeto. E lembre: processo não é burocracia. É o que impede o incêndio.' },
  { quem: null, cena: 'calendario', trilha: 'titulo', acao: 'sino', texto: 'Faltam 30 dias de trabalho para a Black Friday.' },
];

const CENAS = [
  // ---------- roteiro fixo ----------
  { id: 'kickoff', quando: s => s.semana === 1, falas: [
    { quem: 'marina', texto: 'Oi! Sou a Marina, represento as lojas. Trouxe uma lista ENORME de ideias para o app!' },
    { quem: 'ana', texto: 'Antes de sair programando, a gente precisa entender o que é prioridade, né?' },
    { quem: 'helio', texto: 'Exato. A cada 2 dias tem um imprevisto, duas ações e uma decisão. Boas práticas viram Pontos de Maturidade.' },
  ] },
  { id: 'cafe', quando: s => s.semana === 3 && Jogo.presente(Jogo.byId('bruno')), falas: [
    { quem: 'bruno', texto: 'Ei, chefe... posso falar uma coisa rapidinho?' },
    { quem: 'bruno', texto: 'Às vezes eu não sei se o que estou fazendo é mesmo o que a Marina quer.' },
  ], escolha: { opcoes: [
    { rotulo: 'Vamos combinar validações com ela', ef: { clareza: 4 }, resposta: { quem: 'bruno', texto: 'Valeu! Assim eu fico bem mais seguro.' } },
    { rotulo: 'Faz do jeito que achar melhor', ef: { clareza: -3 }, resposta: { quem: 'bruno', texto: '...tá bom. Vou tentar adivinhar, então.' } },
  ] } },
  { id: 'fim-fase1', quando: s => s.semana === 5, falas: [
    { quem: 'raimundo', texto: 'Já passou um terço do prazo. Quero ver resultado, não reunião!' },
    { quem: 'helio', texto: 'Daqui a 2 dias abre a Loja de Maturidade. Hora de transformar boas práticas em processo.' },
  ] },
  { id: 'nivel-g', quando: s => s.semana === 6 && s.up.gpr && s.up.req, falas: [
    { quem: 'helio', texto: 'Nível G implantado! Agora você enxerga o plano e os requisitos.' },
    { quem: 'helio', texto: 'Repare: ao analisar uma decisão, os indicadores afetados se destacam. Antes você decidia às cegas.' },
  ] },
  { id: 'sem-processo', quando: s => s.semana === 6 && !s.up.gpr && !s.up.req, falas: [
    { quem: 'helio', texto: 'Você não implantou nenhum processo. Tudo bem... mas vai continuar decidindo às cegas.' },
    { quem: 'raimundo', texto: 'Processo, processo... eu só quero o app pronto!' },
  ] },
  { id: 'clima-ruim', quando: s => s.semana === 8 && s.moral < 60, falas: [
    { quem: 'juliana', texto: 'Preciso te contar: o pessoal está exausto. Ouvi gente falando em pedir as contas.' },
  ], escolha: { opcoes: [
    { rotulo: 'Organizar um dia de folga coletiva', ef: { stressTodos: -10, progresso: -2, moral: 4 }, resposta: { quem: 'juliana', texto: 'Eles vão agradecer. Gente descansada erra menos.' } },
    { rotulo: 'Agora não dá, o prazo está apertado', ef: { moral: -4 }, resposta: { quem: 'juliana', texto: 'Então torça para ninguém sair...' } },
  ] } },
  { id: 'clima-bom', quando: s => s.semana === 8 && s.moral >= 60, falas: [
    { quem: 'juliana', texto: 'Fiz uma pesquisa rápida: a equipe está motivada e o ritmo está sustentável!' },
    { quem: 'diego', texto: 'Pela primeira vez no ano eu não estou sonhando com bug.' },
  ] },
  { id: 'go-live', quando: s => s.semana === 11, falas: [
    { quem: 'tiao', texto: 'Começou a reta final. Montei a "sala de guerra" para a Black Friday.' },
    { quem: 'carla', texto: 'E eu montei a lista de testes. Ela é... grande.' },
    { quem: 'helio', texto: 'Agora tudo o que foi feito antes vai cobrar a conta. Para o bem ou para o mal.' },
  ] },
  { id: 'vespera', quando: s => s.semana === 15, falas: s => [
    { quem: 'raimundo', texto: 'Últimos dois dias. A imprensa inteira vai estar de olho no nosso app.' },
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
