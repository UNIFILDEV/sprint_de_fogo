'use strict';
/* =========================================================
   NÚCLEO · Regras do jogo (sem DOM, sem som, sem arte)
   ---------------------------------------------------------
   Máquina de estados de cada semana:
     intro → evento? → acoes → carta → resultado → relatorio
           → (loja → intro) | lancamento → fim
   Cada ação pública valida a etapa, altera o estado e emite:
     'mudou' (sempre) + eventos específicos para efeitos visuais/sonoros.
   Depende apenas de: dados/conteudo.js e nucleo/eventos.js
   ========================================================= */
const Jogo = (() => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const media = (a) => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  let rand = Math.random;
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = (a) => a[Math.floor(rand() * a.length)];
  const emit = (n, d) => Eventos.emitir(n, d);

  // ---------- parâmetros de balanceamento (um lugar só) ----------
  const CFG = {
    SEMANAS: 15, FIM_FASE: [5, 10], PONTOS_ACAO: 2,   // SEMANAS = nº de rodadas (cada rodada = 2 dias úteis)
    TREINO_ENTREGA: 0.7,   // quem ensina e quem aprende dividem os 2 dias entre projeto e treinamento
    DIAS: 30, DIAS_SEMANA: 6, DIAS_RODADA: 2,        // calendário: 5 semanas de 6 dias úteis
    META_ENTREGA: 85, META_QUALIDADE: 55, PARCIAL_ENTREGA: 65, PARCIAL_QUALIDADE: 35,
    INICIO: { progresso: 0, qualidade: 55, moral: 70, cliente: 60, orcamento: 80, clareza: 35, medicao: 0 },
    // MEDIÇÃO (MED): quanto maior, mais você enxerga a qualidade do produto.
    //   abaixo de MED_FAIXAS[0] → qualidade invisível · [0] palavras · [1] aproximada · [2] número exato + retrabalho
    MED_FAIXAS: [25, 50, 75],   // limiares das faixas de visibilidade
    MED_BONUS_UP: 30,           // bônus permanente de quem implanta o processo MED
    MED_DECAI: 2,               // medição envelhece quando a rodada passa sem medir nada
    MED_LOJA: 1,                // pontos de medição na rodada para liberar a Loja além do nível G
    // HAPPY HOUR (RH): chopp no fim do dia. Sobe o moral e derruba o estresse de todo mundo,
    //   mas sai do bolso do projeto — e cada repetição fica mais cara (o bar não é de graça).
    HH_CUSTO: 12, HH_EXTRA: 4, HH_MORAL: 8, HH_STRESS: -14, HH_ENTREGA: -1,
  };
  // calendário da partida normal e do modo apresentação (mesmos 30 dias, rodadas maiores)
  const CALENDARIO = {
    // PRODUCAO: quanto a equipe entrega por rodada em relação à rodada de 2 dias
    normal:       { SEMANAS: 15, FIM_FASE: [5, 10], DIAS_RODADA: 2, PRODUCAO: 1 },
    apresentacao: { SEMANAS: 6,  FIM_FASE: [2, 4],  DIAS_RODADA: 5, PRODUCAO: 3.15 },
  };
  // Modo apresentação: a mesma história em 6 rodadas de 5 dias. Cenas, catástrofes e
  // imprevistos continuam sorteados como na partida normal; só a decisão de cada rodada
  // é fixa, para garantir que a demonstração passe por todos os conteúdos da disciplina.
  const ROTEIRO = [
    { carta: 'pular-req' },    // REQ: atalho que volta como retrabalho
    { carta: 'estimativa' },   // GPR: estimar com o time
    { carta: 'ana-doc' },      // RH: conhecimento concentrado
    { carta: 'medir' },        // MED: dados abrem o nível F
    { carta: 'carga' },        // V&V: teste não funcional
    { carta: 'ensaio' },       // 12207: transição para operação
  ];
  // rodadas de 5 dias: a chance de catástrofe por rodada sobe para elas aparecerem na demo
  const DRAMA_CHANCE = { normal: 0.18, apresentacao: 0.5 };
  const PM_APRESENTACAO = 2;   // folga para mostrar uma escolha ruim e ainda comprar o nível G
  // ritmo: multiplica a produção semanal · eventos: multiplica a chance de imprevistos ruins
  const DIFICULDADES = {
    facil:   { nome: 'Fácil',   ritmo: 1.15, eventos: 0.6,  verba: 10,  metaEntrega: 80, metaQualidade: 50, desc: 'Para conhecer o jogo: menos imprevistos, mais verba e metas menores.' },
    normal:  { nome: 'Normal',  ritmo: 1.05, eventos: 1,    verba: 0,   metaEntrega: 85, metaQualidade: 55, desc: 'O equilíbrio pensado para a aula.' },
    dificil: { nome: 'Difícil', ritmo: 1.0, eventos: 1.35, verba: -10, metaEntrega: 90, metaQualidade: 60, desc: 'Equipe frágil, verba curta e metas altas. Sem processo, não dá.' },
  };
  const BARS = {
    progresso: { nome: 'Entrega do escopo', curto: 'Entrega', icone: 'foguete' },
    qualidade: { nome: 'Qualidade', curto: 'Qualidade', icone: 'escudo' },
    moral:     { nome: 'Moral da equipe', curto: 'Moral', icone: 'coracao' },
    cliente:   { nome: 'Confiança do cliente', curto: 'Cliente', icone: 'sorriso' },
    orcamento: { nome: 'Orçamento', curto: 'Verba', icone: 'moeda' },
    clareza:   { nome: 'Clareza dos requisitos', curto: 'Requisitos', icone: 'prancheta' },
  };
  const ORDEM_BARS = Object.keys(BARS);

  let S = null;
  let undoPilha = [];   // instantâneos para trocar uma ação da rodada
  const byId = (id) => S ? S.equipe.find(m => m.id === id) : undefined;   // seguro antes de a partida começar (prólogo)
  const chegou = (m) => !m.chega || m.chega <= S.semana;
  const noTime = (m) => !!m && !m.saiu && chegou(m);
  const presente = (m) => noTime(m) && m.ausente === 0;
  const fatorStress = (m) => m.stress >= 85 ? 0.5 : m.stress >= 65 ? 0.8 : 1;
  const cobertura = () => S.up.cross ? 0.85 : 0.5;
  // o happy hour encarece a cada vez: a primeira rodada de chopp é mais barata que a quarta
  const custoHH = () => CFG.HH_CUSTO + CFG.HH_EXTRA * (S ? S.hhTotal : 0);
  const faseDa = (sem) => sem <= CFG.FIM_FASE[0] ? 1 : sem <= CFG.FIM_FASE[1] ? 2 : 3;
  const nivelAtual = () => (S.up.gpr && S.up.req) ? ((S.up.med && S.up.gqa && S.up.gco) ? 'F' : 'G') : '—';
  // ---------- medição: o quanto o projeto é medido (e, por isso, enxergado) ----------
  // Nível efetivo = o que foi medido na prática + o bônus de quem implantou o processo MED.
  const nivelMedicao = () => !S ? 0 : clamp(S.medicao + (S.up.med ? CFG.MED_BONUS_UP : 0), 0, 100);
  // Visibilidade da qualidade: 0 = invisível · 1 = palavras · 2 = aproximada · 3 = exata (com retrabalho)
  const visQualidade = () => { const m = nivelMedicao(), F = CFG.MED_FAIXAS; return m >= F[2] ? 3 : m >= F[1] ? 2 : m >= F[0] ? 1 : 0; };
  // Loja de Maturidade: o grupo do nível G está sempre aberto (é onde se conquista o G).
  // Os demais grupos exigem ter medido nesta rodada E já estar no nível G.
  const GRUPO_LIVRE = 'Nível G';
  const lojaLiberada = () => !!S && S.medRodada >= CFG.MED_LOJA && nivelAtual() !== '—';
  const grupoTravado = (u) => u.grupo !== GRUPO_LIVRE && !lojaLiberada();
  // calendário: a rodada t cobre DIAS_RODADA dias úteis (normal: rodada 1 = dias 1–2 ... rodada 15 = dias 29–30)
  function dias(t) { const ini = (t - 1) * CFG.DIAS_RODADA + 1, fim = ini + CFG.DIAS_RODADA - 1; return { ini, fim, semana: Math.ceil(fim / CFG.DIAS_SEMANA), faltam: CFG.DIAS - ini + 1 }; }
  // a rodada atual contém o dia em que começaria a rodada n da partida normal?
  // (as cenas foram escritas para as 15 rodadas de 2 dias)
  const naRodada = (s, n) => { const d = dias(s.semana), dia = 2 * n - 1; return dia >= d.ini && dia <= d.fim; };
  const rotulo = (t) => { const d = dias(t); return `Dias ${d.ini}–${d.fim}`; };
  // os atrasos das cartas foram escritos em rodadas de 2 dias
  const rodadasDe = (n) => Math.max(1, Math.round(n * 2 / CFG.DIAS_RODADA));
  const nDias = (n = 1) => `${n * CFG.DIAS_RODADA} dias`;
  const logar = (txt, tipo = '') => S.log.push({ sem: S.semana, txt, tipo });
  const mudou = () => emit('mudou', S);

  // ---------- efeitos ----------
  function aplicar(ef) {
    const d = {};
    if (!ef) return d;
    const e = typeof ef === 'function' ? ef(S) : ef;
    for (const k in e) {
      const v = e[k];
      if (k === 'extra') { v(S); continue; }
      if (k === 'flag') { S.flags[v] = true; continue; }
      if (k === 'pm') { S.pm += v; S.pmTotal += v; d.pm = v; continue; }
      if (k === 'stressTodos') { S.equipe.filter(noTime).forEach(m => { m.stress = clamp(m.stress + v, 0, 100); }); d.stress = v; continue; }
      if (k.startsWith('stress_')) { const m = byId(k.slice(7)); if (noTime(m)) { m.stress = clamp(m.stress + v, 0, 100); d['st_' + m.nome] = v; } continue; }
      if (k === 'medicao') { const antes = S.medicao; S.medicao = clamp(S.medicao + v, 0, 100); d.medicao = S.medicao - antes; if (d.medicao > 0) S.medRodada += d.medicao; continue; }
      if (k in BARS) { const antes = S[k]; S[k] = clamp(S[k] + v, 0, 100); d[k] = S[k] - antes; }
    }
    return d;
  }
  function preverEfeitos(op) {
    const e = typeof op.ef === 'function' ? op.ef(S) : (op.ef || {});
    const out = {};
    for (const k in e) {
      if (k in BARS) out[k] = e[k];
      if (k === 'stressTodos') out.moral = (out.moral || 0) - Math.sign(e[k]) * 3;
    }
    return out;
  }

  // ---------- produção ----------
  function producaoBruta() {
    let p = 0;
    for (const m of S.equipe) {
      if (m.qa || !chegou(m)) continue;
      if (!m.saiu && m.ausente === 0) p += m.prod * fatorStress(m) * (m.folga ? 0.5 : 1) * (m.treinando ? CFG.TREINO_ENTREGA : 1);
      else if (m.backup && presente(byId(m.backup))) p += m.prod * cobertura();
    }
    return p;
  }
  const retrabalho = () => Math.round(clamp((100 - S.qualidade) * 0.3 + (100 - S.clareza) * 0.2, 0, 70));
  const fatorReq = () => 0.6 + 0.4 * S.clareza / 100;
  const stressMedio = () => media(S.equipe.filter(presente).map(m => m.stress));
  function projecao() {
    const ult = S.hist.slice(-2).map(h => h.ganho);
    const g = ult.length ? media(ult) : producaoBruta() * S.dif.ritmo * CFG.PRODUCAO * fatorReq() * (1 - retrabalho() / 100);
    return clamp(S.progresso + g * (CFG.SEMANAS - S.hist.length), 0, 100);
  }

  // ---------- ações ----------
  // Quem já está na equipe e pode aprender a cobrir a área de m.
  // Fica de fora quem já está em treinamento nesta rodada (ninguém se divide em três).
  function candidatosBackup(m) {
    return S.equipe.filter(x => x !== m && presente(x) && !x.treinando && (m.qa || !x.qa));
  }
  // Sugestão (menos estressada) usada só como dica/atalho; a escolha é do jogador.
  function escolherBackup(m) {
    return candidatosBackup(m).sort((a, b) => a.stress - b.stress)[0] || null;
  }
  function contratar() {
    const nomes = [{ nome: 'Júlia', g: 'a' }, { nome: 'Pedro', g: 'o' }];
    const n = nomes[S.contratados]; S.contratados++;
    const chega = S.semana + (S.up.talentos ? 1 : 2);
    S.equipe.push({ id: 'novo' + S.contratados, nome: n.nome, g: n.g, papel: 'Dev Pleno · reforço', prod: 2.2 + (S.flags.onboarding ? 0.5 : 0), stress: 20,
      doc: false, backup: null, ausente: 0, saiu: false, folga: false, treinando: false, modulo: 'o reforço geral', chega, novo: true });
    return aplicar({ orcamento: S.up.talentos ? -10 : -18 });
  }
  const ACOES = [
    { id: 'refinar', icone: '<i class="pxi" data-i="prancheta"></i>', nome: 'Refinar requisitos', tag: 'REQ', pm: 1,
      desc: () => 'Oficina com a Marina para decidir o que entra primeiro.',
      fazer: () => aplicar({ clareza: 12, cliente: 3 }), txt: () => 'Requisitos refinados com a Marina.' },
    { id: 'revisar', icone: '<i class="pxi" data-i="lupa"></i>', nome: 'Revisão por pares', tag: 'VV', pm: 1,
      desc: () => `Revisar o código e contar os defeitos. Qualidade +${S.up.gqa ? 8 : 5}, Medição +3, entrega −1.`,
      fazer: () => aplicar({ qualidade: S.up.gqa ? 8 : 5, progresso: -1, medicao: 3 }), txt: () => 'Revisão por pares feita (defeitos contados).' },
    { id: 'plano', icone: '<i class="pxi" data-i="agenda"></i>', nome: 'Atualizar o plano', tag: 'GPR', pm: 1,
      desc: () => 'Rever prazos e riscos com dados e alinhar com a diretoria. Medição +6.',
      fazer: () => aplicar({ cliente: 6, stressTodos: -5, medicao: 6 }), txt: () => 'Plano atualizado, medidas coletadas e expectativas alinhadas.' },
    { id: 'documentar', icone: '<i class="pxi" data-i="papel"></i>', nome: 'Documentar', tag: 'RH', pm: 1,
      desc: () => 'Alguém escreve como funciona a parte dela. Se sair, dói menos.',
      alvo: (m) => presente(m) && !m.doc,
      fazer: (m) => { m.doc = true; return aplicar({ progresso: -1 }); }, txt: (m) => `${m.nome} documentou ${m.modulo}.` },
    // Precisa de DUAS pessoas da equipe: quem ensina (dona da área) e quem aprende.
    // Nos 2 dias da rodada as duas dividem o tempo entre o projeto e o treinamento,
    // então as duas entregam menos (ver CFG.TREINO_ENTREGA em producaoBruta).
    { id: 'cross', icone: '<i class="pxi" data-i="ciclo"></i>', nome: 'Treinar substituto', tag: 'RH', pm: 1,
      desc: () => `Uma pessoa ensina a outra. Se a primeira faltar, a segunda cobre ${Math.round(cobertura() * 100)}%. Agora as duas entregam ${Math.round((1 - CFG.TREINO_ENTREGA) * 100)}% menos.`,
      alvo: (m) => noTime(m) && !m.backup && !m.treinando && candidatosBackup(m).length > 0,
      alvo2: (m, x) => !!m && !!x && candidatosBackup(m).includes(x),
      fazer: (m, b) => { m.backup = b.id; m.treinando = true; b.treinando = true; return aplicar({ ['stress_' + m.id]: 5, ['stress_' + b.id]: 5 }); },
      txt: (m, b) => `${b.nome} está aprendendo a cobrir ${m.modulo} com ${m.nome}: as duas pessoas entregam menos nestes ${nDias()}.` },
    { id: 'folga', icone: '<i class="pxi" data-i="sol"></i>', nome: 'Folga / conversa 1:1', tag: 'RH', pm: 1,
      desc: () => `Derruba o estresse de uma pessoa. Ela rende metade nestes ${nDias()}.`,
      alvo: (m) => presente(m) && !m.folga,
      fazer: (m) => { m.stress = clamp(m.stress - 25, 0, 100); m.folga = true; return aplicar({ moral: 4 }); },
      txt: (m) => `${m.nome} teve folga e uma boa conversa.` },
    // Happy hour: cuidar do clima custa dinheiro, e é por isso que ele é uma DECISÃO de gestão.
    // Dispara a cutscene do happy hour (ver HAPPY_HOUR_CENA em dados/cenas.js).
    { id: 'happyhour', icone: '<i class="pxi" data-i="caneca"></i>', nome: 'Happy hour', tag: 'RH', pm: 1,
      desc: () => `Chopp com o time. Verba −${custoHH()}, moral +${CFG.HH_MORAL}, estresse ${CFG.HH_STRESS} para todos. 1x por rodada.`,
      ok: () => !S.hhSemana && S.orcamento > custoHH() + 5 && S.equipe.filter(presente).length >= 2,
      fazer: () => {
        S.hhSemana = true;
        const d = aplicar({ orcamento: -custoHH(), moral: CFG.HH_MORAL, stressTodos: CFG.HH_STRESS, progresso: CFG.HH_ENTREGA });
        S.hhTotal++; emit('happyhour', S);
        return d;
      },
      txt: () => 'Happy hour no escritório: caneca de chopp, música alta e ninguém falando de bug.' },
    { id: 'crunch', icone: '<i class="pxi" data-i="fogo"></i>', nome: 'Hora extra (crunch)', tag: '', pm: 0,
      desc: () => 'Entrega +5% agora. Estresse sobe e qualidade cai. 1x por rodada.',
      ok: () => !S.crunchSemana,
      fazer: () => { S.crunchSemana = true; S.crunchTotal++; emit('crunch'); return aplicar({ progresso: 5, stressTodos: 15, qualidade: -4, moral: -4 }); },
      txt: () => 'Hora extra para todo mundo.' },
    { id: 'contratar', icone: '<i class="pxi" data-i="pessoa"></i>', nome: 'Contratar dev', tag: 'RH', pm: 0,
      desc: () => `Custa ${S.up.talentos ? 10 : 18} de verba; chega em ${nDias(S.up.talentos ? 1 : 2)}. Máx. 2.`,
      ok: () => S.contratados < 2 && S.semana <= CFG.SEMANAS - 2 && S.orcamento > (S.up.talentos ? 10 : 18) + 10,
      fazer: () => contratar(), txt: () => { const n = S.equipe[S.equipe.length - 1]; return `Vaga aberta: ${n.nome} chega no dia ${dias(n.chega).ini}.`; } },
    { id: 'promover', icone: '<i class="pxi" data-i="medalha"></i>', nome: 'Promover o Bruno', tag: 'RH', pm: 1,
      desc: () => 'Bruno vira pleno e rende mais. Verba −8. A partir do dia 7.',
      ok: () => !S.promovido && dias(S.semana).ini >= 7 && presente(byId('bruno')),
      fazer: () => { const b = byId('bruno'); b.prod += 1; b.papel = 'Dev Pleno · Front-end'; b.stress = clamp(b.stress - 10, 0, 100); S.promovido = true; return aplicar({ moral: 6, orcamento: -8 }); },
      txt: () => 'Bruno promovido a Dev Pleno!' },
  ];
  const acao = (id) => ACOES.find(a => a.id === id);
  function acaoDisponivel(a) {
    if (!S || S.etapa !== 'acoes' || S.pa <= 0) return false;
    if (a.alvo) return S.equipe.some(a.alvo);
    return a.ok ? a.ok() : true;
  }
  const alvosAcao = (a) => S.equipe.filter(a.alvo);
  const alvos2Acao = (a, m) => a.alvo2 ? S.equipe.filter(x => a.alvo2(m, x)) : [];

  // ---------- perdas de pessoas ----------
  function perderMembro(m, motivo) {
    m.saiu = true; m.ausente = 0;
    let perda = m.qa ? 2 : (m.doc ? 2 : 7);
    const b = m.backup ? byId(m.backup) : null;
    const coberto = b && presente(b);
    if (coberto) perda = Math.max(0, perda - 3);
    if (S.flags.riscos) perda = Math.ceil(perda / 2);
    aplicar({ progresso: -perda, moral: -8 });
    S.saidas.push({ nome: m.nome, doc: m.doc, coberto, semana: S.semana });
    emit('membro-saiu', m);
    let t = `${m.nome} saiu (${motivo}). `;
    t += m.doc ? 'O conhecimento estava documentado, então a transição foi menos dolorosa. ' : `Ninguém documentou ${m.modulo}: a equipe vai ter que redescobrir tudo. `;
    t += coberto ? `${b.nome} já tinha sido treinad${b.g} e assume parte do trabalho. ` : 'Ninguém foi treinado para cobrir essa área. ';
    if (S.flags.riscos) t += 'O plano de contingência (riscos mapeados) reduziu o estrago. ';
    t += `Entrega −${perda}%, moral em queda.`;
    logar(`<i class="pxi" data-i="porta"></i> ${m.nome} saiu da equipe.`, 'ruim');
    return t;
  }

  // ---------- dramas da vida real ----------
  // Acontecem no máximo uma vez por partida e vêm com cutscene (o roteiro de cada
  // um fica em dados/cenas.js → DRAMAS_CENA, ligado pelo campo ev.drama).
  const avisarCobertura = (m) => {
    const b = m.backup ? byId(m.backup) : null;
    return b && presente(b) ? `${b.nome} foi treinad${b.g} para cobrir e vai segurar parte do trabalho.` : 'Ninguém foi treinado para cobrir: essa parte do trabalho fica parada.';
  };
  const DRAMAS = {
    tempestade: () => ({ quem: 'tiao', tipo: 'ruim', titulo: 'Tempestade e apagão', drama: { id: 'tempestade' },
      texto: 'Caiu a luz do bairro! O nobreak aguenta uns 20 minutos.',
      nota: 'Sem GCO, o código que só existia nas máquinas vai embora com a luz.',
      opcoes: [
        { rotulo: 'Mandar todos para casa em segurança', fn: () => {
          aplicar({ progresso: -2, moral: 4, stressTodos: -5 }); logar('<i class="pxi" data-i="tempestade"></i> Tempestade: equipe liberada para casa.', 'ruim');
          if (S.up.gco || S.flags.versionamento) return 'Todos chegaram bem em casa. E como o código estava versionado (GCO), nada se perdeu.';
          aplicar({ progresso: -3, qualidade: -2 });
          return 'Todos chegaram bem em casa. Mas sem versionamento, o código que só existia nas máquinas se perdeu no apagão.';
        } },
        { rotulo: 'Ligar o gerador e seguir (−8 verba)', fn: () => { aplicar({ orcamento: -8, stressTodos: 8 }); logar('<i class="pxi" data-i="tempestade"></i> Tempestade: gerador ligado a noite toda.', 'ruim'); return 'O gerador roncou a noite inteira. O trabalho seguiu, com a equipe ilhada no escritório.'; } },
      ] }),
    acidente: (pres, devs) => {
      const m = pick(devs);
      return { quem: m.id, tipo: 'ruim', titulo: 'Acidente na volta para casa', drama: { id: 'acidente', quem: m.id },
        texto: 'Estou no hospital... quebrei o braço. O médico disse que fico fora por uns 6 dias.',
        nota: S.crunchTotal ? 'Cansaço de hora extra e volante à noite não combinam. Risco com pessoas também é risco do projeto (GPR).' : 'Imprevistos com pessoas acontecem. Por isso o plano precisa de folga e de alguém treinado para cobrir.',
        opcoes: [
          { rotulo: 'Visitar e replanejar com a diretoria', fn: () => { m.ausente = 2; aplicar({ moral: 5, cliente: -2 }); logar(`<i class="pxi" data-i="saude"></i> ${m.nome} afastad${m.g} por ${nDias(2)} (acidente).`, 'ruim'); return 'A visita ao hospital emocionou a equipe, e o plano foi ajustado com a diretoria. ' + avisarCobertura(m); } },
          { rotulo: 'A equipe compensa no esforço', fn: () => { m.ausente = 2; aplicar({ stressTodos: 10, moral: -3 }); logar(`<i class="pxi" data-i="saude"></i> ${m.nome} afastad${m.g} por ${nDias(2)} (acidente).`, 'ruim'); return 'Cada um assumiu um pedaço a mais. O cansaço vai cobrar. ' + avisarCobertura(m); } },
        ] };
    },
    funeral: () => ({ quem: 'juliana', tipo: 'ruim', titulo: 'Luto na Casas X', drama: { id: 'funeral' },
      texto: 'O velório do Seu Osvaldo é hoje à tarde. Muita gente quer ir se despedir.',
      nota: 'Cuidar das pessoas na hora difícil também é gestão (MR-MPS-RH).',
      opcoes: [
        { rotulo: 'Liberar a equipe para a despedida', fn: () => { aplicar({ progresso: -2, moral: 6, stressTodos: -6 }); logar('<i class="pxi" data-i="vela"></i> A equipe se despediu do Seu Osvaldo.'); return 'Foi uma tarde de silêncio e abraços. No dia seguinte, a equipe voltou mais unida.'; } },
        { rotulo: 'Mandar flores e manter o ritmo', fn: () => { aplicar({ moral: -7, stressTodos: 6 }); logar('<i class="pxi" data-i="vela"></i> Flores enviadas; ninguém foi liberado.', 'ruim'); return 'As flores chegaram. Mas o clima no escritório ficou pesado pelo resto da semana.'; } },
      ] }),
    briga: (pres) => {
      const m = pres.filter(x => !x.novo && x.stress >= 60).sort((a, b) => b.stress - a.stress)[0];
      const outros = pres.filter(x => x !== m && !x.novo);
      const alvo = S.cliente < 55 || !outros.length || rand() < 0.5 ? 'raimundo' : pick(outros).id;
      const nomeAlvo = alvo === 'raimundo' ? 'o Sr. Raimundo' : byId(alvo).nome;
      return { quem: m.id, tipo: 'ruim', titulo: 'Briga no escritório', drama: { id: 'briga', quem: m.id, alvo },
        texto: `Eu perdi a cabeça com ${nomeAlvo}. Eu sei. Mas eu não aguentava mais.`,
        nota: 'Estresse acumulado vira briga. Gestão de pessoas age antes de explodir.',
        opcoes: [
          { rotulo: 'Mediação com a Juliana (RH)', fn: () => {
            m.stress = clamp(m.stress - 20, 0, 100); if (alvo !== 'raimundo') { const o = byId(alvo); o.stress = clamp(o.stress - 10, 0, 100); }
            aplicar({ moral: 2, progresso: -1, cliente: alvo === 'raimundo' ? -3 : 0 }); logar(`<i class="pxi" data-i="punho"></i> Briga entre ${m.nome} e ${nomeAlvo}, mediada pelo RH.`, 'ruim');
            return 'Uma conversa longa e difícil. Houve pedidos de desculpa, e o motivo real (a sobrecarga) foi finalmente dito em voz alta.';
          } },
          { rotulo: 'Demitir por justa causa', fn: () => perderMembro(m, `demitid${m.g} depois da briga`) },
          { rotulo: 'Advertência por escrito', fn: () => { m.stress = clamp(m.stress + 8, 0, 100); aplicar({ moral: -5 }); logar(`<i class="pxi" data-i="punho"></i> ${m.nome} levou advertência depois da briga.`, 'ruim'); return 'Advertência assinada. A briga acabou, mas a causa continua lá.'; } },
        ] };
    },
    intriga: (pres, devs) => {
      const [a, b] = shuffle(devs.slice()).slice(0, 2);
      return { quem: b.id, tipo: 'ruim', titulo: 'Intriga na equipe', drama: { id: 'intriga', quem: a.id, alvo: b.id },
        texto: `Estão dizendo que eu levo o crédito pelo trabalho dos outros. Foi ${a.nome} que começou, eu ouvi.`,
        nota: 'Conflito ignorado vira falta de conversa, e falta de conversa vira bug.',
        opcoes: [
          { rotulo: 'Conversa franca com os dois', fn: () => { [a, b].forEach(x => { x.stress = clamp(x.stress - 8, 0, 100); }); aplicar({ moral: 3, progresso: -1 }); logar(`<i class="pxi" data-i="dica"></i> Intriga entre ${a.nome} e ${b.nome} resolvida na conversa.`); return 'Foi desconfortável, mas os dois colocaram tudo na mesa. Combinaram dividir os créditos das próximas demos.'; } },
          { rotulo: 'Fingir que não viu', fn: () => { aplicar({ moral: -6, qualidade: -3 }); logar(`<i class="pxi" data-i="dica"></i> Intriga entre ${a.nome} e ${b.nome} ignorada.`, 'ruim'); return `A fofoca cresceu. ${a.nome} e ${b.nome} pararam de revisar o código um do outro.`; } },
        ] };
    },
  };
  function sortearDrama(pres) {
    const dia = dias(S.semana).ini, chance = DRAMA_CHANCE[S.apresentacao ? 'apresentacao' : 'normal'];
    if (dia < 5 || rand() >= chance * Math.min(1.2, S.dif.eventos)) return null;
    const devs = pres.filter(m => !m.qa && !m.novo), nunca = (id) => !S.flags['drama_' + id], ops = [];
    if (nunca('tempestade')) ops.push('tempestade');
    if (nunca('acidente') && dia >= 7 && devs.length >= 2) ops.push('acidente');
    if (nunca('funeral') && dia >= 9) ops.push('funeral');
    if (nunca('briga') && pres.some(m => !m.novo && m.stress >= 60)) ops.push('briga');
    if (nunca('intriga') && devs.length >= 2 && S.moral < 75) ops.push('intriga');
    if (!ops.length) return null;
    const id = pick(ops); S.flags['drama_' + id] = true;
    return DRAMAS[id](pres, devs);
  }

  // ---------- imprevistos ----------
  const IMPREVISTOS = {
    demissao: (m) => ({ quem: m.id, tipo: 'ruim', titulo: 'Pedido de demissão', texto: 'Não aguento mais esse ritmo. Estou saindo.', drama: { id: 'demissao', quem: m.id },
      nota: 'Estresse alto por muito tempo vira pedido de demissão.',
      opcoes: [{ rotulo: 'Entendi...', fn: () => perderMembro(m, 'esgotamento') }] }),
    proposta: (m) => ({ quem: m.id, tipo: 'ruim', titulo: 'Proposta de outra empresa', drama: { id: 'proposta', quem: m.id },
      texto: 'Um banco digital me chamou. Pagam mais e o clima é melhor...',
      nota: 'Moral baixo abre a porta para propostas de fora.',
      opcoes: [
        { rotulo: 'Cobrir a proposta (−15 verba)', fn: () => { aplicar({ orcamento: -15, moral: 3 }); m.stress = clamp(m.stress - 10, 0, 100); logar(`<i class="pxi" data-i="moeda"></i> Proposta coberta: ${m.nome} ficou.`); return `${m.nome} ficou. Saiu caro, mas o conhecimento continua aqui.`; } },
        { rotulo: 'Deixar ir', fn: () => perderMembro(m, 'proposta de outra empresa') },
      ] }),
    atestado: (m) => {
      const n = m.stress > 80 ? 2 : 1, mot = n > 1 ? null : pick(ATESTADOS);
      return { quem: m.id, tipo: 'ruim', titulo: 'Atestado médico', drama: { id: 'atestado', quem: m.id, n, motivo: mot && mot.id },
        texto: `${mot ? mot.texto : `Acordei péssim${m.g}... acho que é esgotamento.`} Vou ficar fora por ${nDias(n)}.`,
        nota: (mot && mot.nota) || 'Mais estresse, mais afastamento.',
        opcoes: [{ rotulo: 'Melhoras!', fn: () => {
          m.ausente = n; logar(`<i class="pxi" data-i="saude"></i> ${m.nome} afastad${m.g} por ${nDias(n)}.`, 'ruim');
          const b = m.backup ? byId(m.backup) : null;
          return b && presente(b) ? `${b.nome} foi treinad${b.g} para cobrir e vai segurar parte do trabalho.` : 'Ninguém foi treinado para cobrir: o trabalho dessa pessoa fica parado.';
        } }] };
    },
    bug: () => ({ quem: 'tiao', tipo: 'ruim', titulo: 'Bug em produção!', drama: { id: 'bug' }, texto: 'O carrinho está cobrando o frete duas vezes na versão que está no ar!',
      nota: 'Qualidade baixa deixa defeito escapar para produção.',
      opcoes: [{ rotulo: S.up.gco ? 'Fazer rollback' : 'Corrigir às pressas', fn: () => {
        if (S.up.gco) { aplicar({ cliente: -2 }); logar('<i class="pxi" data-i="volta"></i> Rollback em 10 minutos (GCO).'); return 'Com GCO, a versão estável anterior voltou ao ar em 10 minutos.'; }
        aplicar({ cliente: -8, progresso: -3, qualidade: -3 }); logar('<i class="pxi" data-i="bug"></i> Bug em produção corrigido às pressas.', 'ruim');
        return 'Sem baseline nem rollback, a noite foi corrigindo direto em produção.';
      } }] }),
    versaoErrada: () => ({ quem: 'carla', tipo: 'ruim', titulo: 'Versão errada no ar', texto: 'Subiram uma versão antiga. Metade das correções sumiu!',
      nota: 'Sem controle de versões (GCO), isso se repete.',
      opcoes: [{ rotulo: 'Ai...', fn: () => { aplicar({ progresso: -4, qualidade: -3 }); logar('<i class="pxi" data-i="ciclo"></i> Deploy da versão errada.', 'ruim'); return 'Dias perdidos reaplicando correções.'; } }] }),
    demo: () => ({ quem: 'marina', tipo: 'bom', titulo: 'Demo elogiada', texto: 'A diretoria viu a demo e adorou. É isso que a gente pediu!',
      nota: 'Requisito claro faz a entrega bater com o que o cliente espera.',
      opcoes: [{ rotulo: 'Boa!', fn: () => { aplicar({ cliente: 6, moral: 3 }); logar('<i class="pxi" data-i="brilho"></i> Demo elogiada pela diretoria.', 'bom'); return 'Confiança do cliente e moral da equipe em alta.'; } }] }),
  };

  // sorteio da partida normal: a chance de cada imprevisto depende do estado
  function sortearEvento() {
    if (S.semana === 1) return null;
    const pres = shuffle(S.equipe.filter(presente));
    for (const m of pres) {
      if (m.stress > 75) {
        let p = (m.stress - 65) / 90 * S.dif.eventos; if (S.up.carreira) p /= 2;
        if (rand() < p) return IMPREVISTOS.demissao(m);
      }
    }
    if (S.fase >= 2 && S.moral < 55 && rand() < 0.3 * S.dif.eventos) {
      const alvos = pres.filter(m => !m.novo);
      if (alvos.length) return IMPREVISTOS.proposta(pick(alvos));
    }
    const drama = sortearDrama(pres);
    if (drama) return drama;
    for (const m of pres) {
      if (rand() < clamp((m.stress - 35) / 180, 0, 0.35) * S.dif.eventos) return IMPREVISTOS.atestado(m);
    }
    if (S.fase === 3 && rand() < (100 - S.qualidade) / 130 * S.dif.eventos) return IMPREVISTOS.bug();
    if (S.fase >= 2 && !S.up.gco && !S.flags.versionamento && rand() < 0.2 * S.dif.eventos && noTime(byId('carla'))) return IMPREVISTOS.versaoErrada();
    if (S.clareza >= 70 && rand() < 0.25) return IMPREVISTOS.demo();
    return null;
  }
  // Embaralha aleatoriamente qual opção fica na esquerda ('nao') e na direita ('sim')
  // para que o lado da carta nunca dê dica de qual escolha é melhor.
  function embaralharLados(c) {
    return rand() < 0.5 ? { ...c, nao: c.sim, sim: c.nao } : c;
  }
  function sortearCarta() {
    const ok = (c) => !S.usadas.has(c.id) && (!c.cond || c.cond(S));
    if (S.apresentacao) {
      const c = CARTAS.find(x => x.id === (ROTEIRO[S.semana - 1] || {}).carta);
      if (c && ok(c)) return embaralharLados(c);
    }
    let pool = CARTAS.filter(c => c.fases.includes(S.fase) && ok(c));
    if (!pool.length) pool = CARTAS.filter(ok);
    if (!pool.length) { S.usadas.clear(); pool = CARTAS.filter(c => c.fases.includes(S.fase) && (!c.cond || c.cond(S))); }
    return embaralharLados(pick(pool));
  }

  const DERROTAS = {
    moral: ['A equipe debandou', 'O moral chegou a zero. Ninguém aguentava mais o ritmo e a equipe se desfez antes do lançamento.'],
    cliente: ['Contrato cancelado', 'A confiança da diretoria acabou. O projeto foi entregue a outra empresa.'],
    orcamento: ['Acabou o dinheiro', 'A verba zerou antes do lançamento. Projeto congelado.'],
    qualidade: ['Sistema irrecuperável', 'A qualidade chegou a zero: cada correção quebra duas coisas. O projeto foi cancelado.'],
    equipe: ['Não sobrou ninguém', 'Todas as pessoas desenvolvedoras saíram. Não há quem termine o sistema.'],
  };
  function checarDerrota() {
    let motivo = null;
    if (S.moral <= 0) motivo = 'moral';
    else if (S.cliente <= 0) motivo = 'cliente';
    else if (S.orcamento <= 0) motivo = 'orcamento';
    else if (S.qualidade <= 0) motivo = 'qualidade';
    else if (!S.equipe.some(m => !m.saiu && !m.qa)) motivo = 'equipe';
    if (!motivo) return false;
    encerrar('derrota', motivo);
    return true;
  }
  function encerrar(tipo, motivo) { S.etapa = 'fim'; S.fim = { tipo, motivo }; emit('fim', S.fim); }

  // =================== API PÚBLICA (ações do jogador) ===================
  function novo(seed, dificuldade = 'normal', apresentacao = false) {
    rand = seed ? mulberry32(seed) : Math.random;
    const dif = DIFICULDADES[dificuldade] || DIFICULDADES.normal;
    CFG.META_ENTREGA = dif.metaEntrega; CFG.META_QUALIDADE = dif.metaQualidade;
    Object.assign(CFG, CALENDARIO[apresentacao ? 'apresentacao' : 'normal']);
    const pm = apresentacao ? PM_APRESENTACAO : 0;
    S = {
      seed, dificuldade: DIFICULDADES[dificuldade] ? dificuldade : 'normal', dif, apresentacao,
      semana: 1, fase: 1, etapa: 'intro', pa: CFG.PONTOS_ACAO, pm, pmTotal: pm, ...CFG.INICIO, orcamento: CFG.INICIO.orcamento + dif.verba,
      medRodada: 0,
      equipe: equipeInicial(), up: {}, flags: {}, pendentes: [], decisoes: [], tardias: [], log: [], hist: [],
      usadas: new Set(), crunchSemana: false, crunchTotal: 0, hhSemana: false, hhTotal: 0, promovido: false, contratados: 0,
      acoesSemana: [], evento: null, banner: null, carta: null, resultado: null, relatorio: null, saidas: [], lanc: null, fim: null,
    };
    undoPilha = [];
    mudou();
    return S;
  }
  function comecarFase() {
    if (S.etapa !== 'intro') return;
    iniciarSemana();
  }
  function iniciarSemana() {
    S.fase = faseDa(S.semana);
    S.pa = CFG.PONTOS_ACAO; S.crunchSemana = false; S.hhSemana = false; S.acoesSemana = []; S.banner = null;
    S.medRodada = 0; undoPilha = [];
    S.equipe.forEach(m => { m.folga = false; m.treinando = false; });
    S.equipe.filter(m => m.chega === S.semana).forEach(m => logar(`<i class="pxi" data-i="pessoa"></i> ${m.nome} chegou para reforçar a equipe.`, 'bom'));
    const ev = sortearEvento();
    if (ev) { S.evento = ev; S.etapa = 'evento'; emit('evento', ev); } else S.etapa = 'acoes';
    mudou();
  }
  function resolverEvento(i) {
    if (S.etapa !== 'evento' || !S.evento.opcoes[i]) return;
    const ev = S.evento;
    S.banner = { titulo: ev.titulo, txt: ev.opcoes[i].fn(), tipo: ev.tipo };
    S.evento = null; S.etapa = 'acoes';
    checarDerrota(); mudou();
  }
  // alvoId é obrigatório nas ações que exigem escolher uma pessoa;
  // alvo2Id nas que exigem um par (ex.: treinar substituto = quem ensina + quem aprende)
  function usarAcao(id, alvoId, alvo2Id) {
    const a = acao(id);
    if (!a || !acaoDisponivel(a)) return false;
    let m = null, b = null;
    if (a.alvo) { m = byId(alvoId); if (!m || !a.alvo(m)) return false; }
    if (a.alvo2) { b = byId(alvo2Id); if (!a.alvo2(m, b)) return false; }
    undoPilha.push(instantaneo());
    const d = a.fazer(m, b);
    S.pa--;
    if (a.pm) { S.pm += a.pm; S.pmTotal += a.pm; d.pm = (d.pm || 0) + a.pm; }
    const texto = a.txt(m, b);
    S.acoesSemana.push({ id: a.id, icone: a.icone, texto, d });
    logar(`${a.icone} ${texto}`, a.pm ? 'bom' : '');
    emit('acao', { acao: a, d });
    checarDerrota(); mudou();
    return true;
  }
  // ---------- trocar uma ação já escolhida (só durante a etapa de ações) ----------
  // Guardamos um instantâneo do que uma ação pode mexer e voltamos a ele.
  const CAMPOS_UNDO = ['pa', 'pm', 'pmTotal', 'medicao', 'medRodada', 'contratados', 'promovido', 'crunchSemana', 'crunchTotal', 'hhSemana', 'hhTotal'];
  function instantaneo() {
    const s = { equipe: S.equipe.map(m => Object.assign({}, m)), flags: Object.assign({}, S.flags), log: S.log.length };
    ORDEM_BARS.forEach(k => { s[k] = S[k]; });
    CAMPOS_UNDO.forEach(k => { s[k] = S[k]; });
    return s;
  }
  function restaurar(s) {
    ORDEM_BARS.forEach(k => { S[k] = s[k]; });
    CAMPOS_UNDO.forEach(k => { S[k] = s[k]; });
    S.flags = Object.assign({}, s.flags);
    S.equipe = s.equipe.map(m => Object.assign({}, m));
    S.log.length = s.log;
  }
  const podeDesfazer = (i) => !!S && S.etapa === 'acoes' && i >= 0 && i < undoPilha.length && i < S.acoesSemana.length;
  // Desfaz a ação i e todas as que vieram depois dela, devolvendo os pontos de ação.
  function desfazerAcao(i) {
    if (!podeDesfazer(i)) return false;
    const trocada = S.acoesSemana[i];
    restaurar(undoPilha[i]);
    undoPilha.length = i; S.acoesSemana.length = i;
    emit('desfazer', trocada); mudou();
    return true;
  }

  function irParaCarta() {
    if (S.etapa !== 'acoes') return;
    S.carta = sortearCarta(); S.etapa = 'carta';
    emit('carta', S.carta); mudou();
  }
  function escolher(lado) {
    if (S.etapa !== 'carta' || (lado !== 'sim' && lado !== 'nao')) return;
    const c = S.carta, op = c[lado];
    const d = aplicar(op.ef);
    (op.atraso || []).forEach(a => S.pendentes.push({ sem: S.semana + rodadasDe(a.sem), ef: a.ef, msg: a.msg, origem: { semana: S.semana, titulo: c.titulo, escolha: op.rotulo } }));
    S.usadas.add(c.id);
    S.decisoes.push({ semana: S.semana, titulo: c.titulo, escolha: op.rotulo, conceito: c.conceito, boaPratica: !!d.pm });
    S.resultado = { c, op, d };
    S.etapa = 'resultado';
    logar(`<i class="pxi" data-i="carta"></i> ${c.titulo} → "${op.rotulo}"`, d.pm ? 'bom' : '');
    emit('escolha', { d });
    checarDerrota(); mudou();
  }
  function fecharSemana() {
    if (S.etapa !== 'resultado') return;
    const rel = { sem: S.semana, tardias: [], alertas: [] };
    // 1) produção: capacidade × clareza dos requisitos × (1 − retrabalho)
    const bruta = producaoBruta(), fR = fatorReq(), retr = retrabalho();
    const rit = S.dif.ritmo * CFG.PRODUCAO, ganho = bruta * rit * fR * (1 - retr / 100);
    S.progresso = clamp(S.progresso + ganho, 0, 100);
    rel.prod = { bruta: bruta * rit, ganho, retr, perdaReq: bruta * rit * (1 - fR), perdaRetr: bruta * rit * fR * retr / 100 };
    // 2) qualidade: pressão do prazo puxa para baixo; QA e GQA seguram
    const carla = S.equipe.find(m => m.qa);
    let dq = -2.5;
    if (carla && presente(carla)) dq += 2;
    else if (carla && carla.backup && presente(byId(carla.backup))) dq += 1;
    if (S.up.gqa) dq += 2;
    const est = stressMedio();
    if (est > 65) dq -= 2;
    S.qualidade = clamp(S.qualidade + dq, 0, 100);
    // 3) requisitos envelhecem sem gerência de requisitos
    if (!S.up.req) S.clareza = clamp(S.clareza - 3, 0, 100);
    // 3b) medição também envelhece: rodada sem medir nada é rodada perdendo visibilidade
    if (!S.medRodada) S.medicao = clamp(S.medicao - CFG.MED_DECAI, 0, 100);
    // 4) cliente compara a entrega real com o esperado
    const esperado = S.semana / CFG.SEMANAS * 90, diff = S.progresso - esperado;
    let dc = diff < -15 ? -6 : diff < -5 ? -3 : diff >= 0 ? 2 : 0;
    if (dc < 0 && S.up.gpr) dc = Math.round(dc / 2);
    S.cliente = clamp(S.cliente + dc, 0, 100);
    rel.cliente = { esperado, dc };
    // 5) moral acompanha o estresse; 6) custos fixos
    S.moral = clamp(S.moral + (est > 70 ? -5 : est > 55 ? -2 : 1), 0, 100);
    S.orcamento = clamp(S.orcamento - (1 + 0.8 * S.equipe.filter(m => m.novo && noTime(m)).length), 0, 100);
    // 7) estresse e afastamentos
    const inc = S.fase === 3 ? 8 : 5;
    S.equipe.forEach(m => {
      if (!noTime(m)) return;
      if (m.ausente > 0) {
        m.ausente--; m.stress = clamp(m.stress - 20, 0, 100);
        if (m.ausente === 0) rel.alertas.push(`<i class="pxi" data-i="volta"></i> ${m.nome} volta daqui a ${nDias()}.`);
      } else if (!m.folga) m.stress = clamp(m.stress + inc, 0, 100);
    });
    // 8) consequências tardias de decisões antigas
    const vencidas = S.pendentes.filter(p => p.sem <= S.semana);
    S.pendentes = S.pendentes.filter(p => p.sem > S.semana);
    vencidas.forEach(p => {
      const d = aplicar(p.ef);
      const soma = Object.keys(d).filter(k => k in BARS).reduce((t, k) => t + d[k], 0);
      const t = Object.assign({}, p, { d, ocorreu: S.semana, bom: soma > 0 });
      S.tardias.push(t); rel.tardias.push(t);
      logar(`<i class="pxi" data-i="relogio"></i> ${p.msg}`, t.bom ? 'bom' : 'ruim');
    });
    // 9) alertas qualitativos (o que dá para "sentir" sem medição)
    S.equipe.filter(m => presente(m) && m.stress >= 75).forEach(m => rel.alertas.push(`<i class="pxi" data-i="alerta"></i> ${m.nome} está no limite. Risco de atestado ou demissão.`));
    if (!S.up.req && S.clareza < 40) rel.alertas.push('<i class="pxi" data-i="ajuda"></i> A equipe parece confusa sobre o que construir...');
    if (!S.up.med && retr >= 25) rel.alertas.push('<i class="pxi" data-i="ciclo"></i> Parece que muita coisa está sendo refeita...');
    if (visQualidade() === 0) rel.alertas.push('<i class="pxi" data-i="cadeado"></i> Medição baixa: ninguém sabe dizer como está a qualidade do produto.');
    else if (!S.medRodada) rel.alertas.push(`<i class="pxi" data-i="desce"></i> Nenhuma medida coletada nestes ${nDias()}: a medição caiu.`);
    S.hist.push({ sem: S.semana, progresso: S.progresso, qualidade: S.qualidade, clareza: S.clareza, retrabalho: retr, ganho, moral: S.moral, cliente: S.cliente, medicao: nivelMedicao() });
    S.relatorio = rel; S.etapa = 'relatorio';
    emit('semana', rel);
    checarDerrota(); mudou();
  }
  function proximaSemana() {
    if (S.etapa !== 'relatorio') return;
    if (S.semana >= CFG.SEMANAS) { calcularLancamento(); mudou(); return; }
    if (CFG.FIM_FASE.includes(S.semana)) { S.semana++; S.etapa = 'loja'; mudou(); return; }
    S.semana++;
    iniciarSemana();
  }
  function comprar(id) {
    const u = UPGRADES.find(x => x.id === id);
    if (S.etapa !== 'loja' || !u || !podeComprar(u)) return false;
    S.pm -= u.custo; S.up[id] = true;
    if (id === 'carreira') aplicar({ moral: 10 });
    logar(`<i class="pxi" data-i="estrela"></i> Processo implantado: ${u.nome}.`, 'bom');
    emit('compra', u); mudou();
    return true;
  }
  const podeComprar = (u) => !S.up[u.id] && S.pm >= u.custo && !grupoTravado(u) && (!u.requer || u.requer.every(r => S.up[r]));
  function sairDaLoja() {
    if (S.etapa !== 'loja') return;
    S.fase = faseDa(S.semana); S.etapa = 'intro'; mudou();
  }
  function calcularLancamento() {
    let q = S.qualidade;
    const L = [];
    const ajuste = (cond, v, txt) => { if (cond) { q += v; L.push({ txt, v }); } };
    ajuste(S.flags.semTesteCarga, -15, 'Ninguém testou a carga: o servidor sofreu no pico');
    ajuste(S.flags.escala, 5, 'Servidores extras reservados para o pico');
    ajuste(S.flags.ensaioDeploy, 5, 'Implantação ensaiada: a virada foi tranquila');
    ajuste(S.flags.semEnsaio && !S.up.gco, -5, 'Implantação sem ensaio e sem controle de configuração');
    ajuste(S.up.gco, 5, 'GCO: versão certa no ar e rollback pronto');
    ajuste(S.up.gqa, 3, 'GQA: auditoria de qualidade antes de liberar');
    ajuste(S.flags.checklist, 3, 'Checklist de liberação seguido em cada deploy');
    const p = S.progresso;
    const tipo = (p >= CFG.META_ENTREGA && q >= CFG.META_QUALIDADE) ? 'vitoria' : (p >= CFG.PARCIAL_ENTREGA && q >= CFG.PARCIAL_QUALIDADE) ? 'parcial' : 'derrota';
    S.lanc = { ajustes: L, qEfetiva: q, tipo };
    S.etapa = 'lancamento';
  }
  function verFinal() { if (S.etapa === 'lancamento') { encerrar(S.lanc.tipo, 'lancamento'); mudou(); } }
  // escolha feita numa cena de diálogo (início da semana): pequenos efeitos, registrados no diário
  function escolherNaCena(cenaId, rotulo, ef) {
    if (!S || !['evento', 'acoes'].includes(S.etapa)) return {};
    const d = aplicar(ef);
    S.decisoesCena = S.decisoesCena || [];
    S.decisoesCena.push({ semana: S.semana, cena: cenaId, escolha: rotulo });
    logar(`<i class="pxi" data-i="dica"></i> ${rotulo}`);
    checarDerrota(); mudou();
    return d;
  }

  // ---------- leitura para relatório final ----------
  function licoes() {
    const L = [];
    const semDoc = S.saidas.filter(s => !s.doc && !s.coberto);
    const nomes = semDoc.map(s => s.nome), lista = nomes.length > 1 ? nomes.slice(0, -1).join(', ') + ' e ' + nomes[nomes.length - 1] : nomes[0];
    if (semDoc.length) L.push(['RH', `${lista} ${nomes.length > 1 ? 'saíram' : 'saiu'} sem deixar o conhecimento documentado nem um substituto treinado — e isso custou entrega. Documentar e fazer cross-training reduz a dependência de "heróis".`]);
    else if (S.saidas.length) L.push(['RH', 'Alguém saiu, mas o conhecimento estava documentado ou coberto: o impacto foi bem menor. Isso é gestão de pessoas reduzindo risco.']);
    const est = S.hist.length ? media(S.hist.map(h => h.clareza)) : S.clareza;
    L.push(['REQ', est < 50 ? `A clareza média dos requisitos foi ${Math.round(est)}/100. Requisitos confusos reduziram a produção o tempo todo e aumentaram o retrabalho.` : `A clareza média dos requisitos foi ${Math.round(est)}/100: a equipe sabia o que construir e desperdiçou menos esforço.`]);
    if (S.hist.length) {
      const m = Math.round(nivelMedicao()), vis = visQualidade();
      const comoViu = vis === 3 ? `Com medição ${m}/100 você acompanhou a qualidade e o retrabalho em números, dia a dia.`
        : vis === 2 ? `Com medição ${m}/100 você só via a qualidade por aproximação: dava para sentir a tendência, não o número.`
        : vis === 1 ? `Com medição ${m}/100 a qualidade aparecia só em palavras ("baixo", "ok"): decisão quase no feeling.`
        : `Com medição ${m}/100 a qualidade do produto ficou invisível a partida inteira — você só está vendo esses números agora.`;
      L.push(['MED', `Em média, ${Math.round(media(S.hist.map(h => h.retrabalho)))}% do esforço virou retrabalho. ${comoViu} Medir é o que transforma achismo em decisão.`]);
    }
    if (S.tardias.length) L.push(['GPR', `${S.tardias.length} consequência(s) chegaram dias depois da decisão (${S.tardias.filter(t => !t.bom).length} negativa(s)). Atalhos agradam hoje e cobram depois; registrar decisões (rastreabilidade) ajuda a entender causa e efeito.`]);
    const crunchCarta = S.decisoes.some(d => d.titulo === 'Fim de semana? Que isso?' && d.escolha.startsWith('Aprovar'));
    if (S.crunchTotal + (crunchCarta ? 3 : 0) >= 3) L.push(['RH', 'Muita hora extra: produtividade de curto prazo trocada por estresse, afastamentos e defeitos.']);
    const n = nivelAtual();
    L.push(['MELHORIA', n === '—' ? 'Você não institucionalizou nenhum processo: tudo dependeu de esforço individual e sorte — exatamente o cenário de baixa maturidade que o MR-MPS-SW ajuda a evitar.'
      : `Você chegou ao nível ${n} (simplificado). Cada processo implantado deu visibilidade ou estabilidade: é a ideia de evolução gradual da maturidade do MR-MPS-SW.`]);
    return L;
  }

  return {
    get S() { return S; }, CFG, DIFICULDADES, BARS, ORDEM_BARS, DERROTAS, ACOES,
    novo, comecarFase, resolverEvento, usarAcao, desfazerAcao, irParaCarta, escolher, fecharSemana, proximaSemana, comprar, sairDaLoja, verFinal, escolherNaCena,
    acao, acaoDisponivel, alvosAcao, alvos2Acao, escolherBackup, candidatosBackup, podeComprar, podeDesfazer, preverEfeitos, projecao, retrabalho, nivelAtual, licoes,
    nivelMedicao, visQualidade, lojaLiberada, grupoTravado, GRUPO_LIVRE,
    byId, chegou, noTime, presente, cobertura, media, dias, rotulo, nDias, naRodada, ROTEIRO,
  };
})();
