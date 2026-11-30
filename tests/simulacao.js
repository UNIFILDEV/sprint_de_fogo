'use strict';
/* =========================================================
   TESTES AUTOMATIZADOS do núcleo de regras (sem interface).
   Verificação e Validação na prática: o jogo testa a si mesmo.
   - Integridade dos dados (cartas, personagens, upgrades)
   - Invariantes (indicadores sempre entre 0 e 100, partida sempre termina)
   - Determinismo (mesma semente = mesma partida)
   - Balanceamento (boas práticas vencem; ignorar processo perde)
   ========================================================= */
const Testes = (() => {
  const resultados = [];
  const testar = (nome, fn) => { try { const r = fn(); resultados.push({ nome, ok: r.ok, det: r.det }); } catch (e) { resultados.push({ nome, ok: false, det: 'ERRO: ' + e.message }); } };

  // ---------- jogadores robôs ----------
  const efOf = (op) => typeof op.ef === 'function' ? op.ef(Jogo.S) : (op.ef || {});
  const ESTRATEGIAS = {
    // aplica boas práticas e implanta processos
    processo: { loja: ['gpr', 'req', 'gqa', 'med', 'gco', 'cross', 'carreira', 'talentos'], carta: 'pm', acoes: 'boas' },
    // só implanta o nível G
    nivelG: { loja: ['gpr', 'req', 'carreira'], carta: 'pm', acoes: 'boas' },
    aleatorio: { loja: [], carta: 'aleatorio', acoes: 'aleatorio' },
    // ignora processo: só hora extra e atalhos
    heroismo: { loja: [], carta: 'atalho', acoes: 'crunch' },
  };
  function jogarAcoes(est) {
    const S = Jogo.S, P = Jogo.presente;
    const usar = (id, m, b) => Jogo.usarAcao(id, m && m.id, b && b.id);
    for (let k = 0; k < 6 && S.pa > 0; k++) {
      if (est.acoes === 'crunch') { if (!usar('crunch')) break; continue; }
      if (est.acoes === 'aleatorio') {
        const a = Jogo.ACOES[Math.floor(Math.random() * Jogo.ACOES.length)];
        if (a.alvo) { const ms = Jogo.alvosAcao(a); if (ms.length) usar(a.id, ms[0], a.alvo2 ? Jogo.alvos2Acao(a, ms[0])[0] : null); } else usar(a.id);
        continue;
      }
      // na rodada que fecha a fase, medir é obrigatório: sem 1 ponto de Medição a Loja
      // abre só a seção do nível G (e sem medir também não se enxerga a qualidade)
      if (Jogo.CFG.FIM_FASE.includes(S.semana) && !S.medRodada && usar('plano')) continue;
      const tenso = S.equipe.filter(m => P(m) && m.stress >= 65 && !m.folga).sort((a, b) => b.stress - a.stress)[0];
      const semDoc = S.equipe.find(m => P(m) && !m.doc && !m.qa);
      const semBk = S.equipe.find(m => Jogo.noTime(m) && !m.backup && !m.treinando && !m.qa && Jogo.escolherBackup(m));
      if (tenso && usar('folga', tenso)) continue;
      if (S.clareza < 65 && usar('refinar')) continue;
      if (S.qualidade < 65 && usar('revisar')) continue;
      if (S.semana >= 4 && usar('promover')) continue;
      if (semDoc && usar('documentar', semDoc)) continue;
      if (semBk && usar('cross', semBk, Jogo.escolherBackup(semBk))) continue;
      if (S.cliente < 55 && usar('plano')) continue;
      if (S.semana >= 3 && S.semana <= 8 && S.contratados < 1 && usar('contratar')) continue;
      if (usar('revisar')) continue;
      break;
    }
  }
  function partida(seed, nomeEst, aoPasso, dif = 'normal', apresentacao = false) {
    const est = ESTRATEGIAS[nomeEst];
    Jogo.novo(seed, dif, apresentacao);
    let passos = 0;
    while (Jogo.S.etapa !== 'fim') {
      if (++passos > 800) throw new Error(`partida travou na etapa "${Jogo.S.etapa}" (semente ${seed})`);
      const S = Jogo.S;
      switch (S.etapa) {
        case 'intro': Jogo.comecarFase(); break;
        case 'loja': est.loja.forEach(id => Jogo.comprar(id)); Jogo.sairDaLoja(); break;
        case 'evento': Jogo.resolverEvento(nomeEst === 'processo' && S.evento.opcoes.length > 1 && S.orcamento > 30 ? 0 : S.evento.opcoes.length - 1); break;
        case 'acoes': jogarAcoes(est); Jogo.irParaCarta(); break;
        case 'carta': {
          const c = S.carta, ps = efOf(c.sim).pm || 0, pn = efOf(c.nao).pm || 0;
          const lado = est.carta === 'pm' ? (ps > pn ? 'sim' : pn > ps ? 'nao' : (Math.random() < .5 ? 'sim' : 'nao'))
            : est.carta === 'atalho' ? (ps > pn ? 'nao' : 'sim') : (Math.random() < .5 ? 'sim' : 'nao');
          Jogo.escolher(lado); break;
        }
        case 'resultado': Jogo.fecharSemana(); break;
        case 'relatorio': Jogo.proximaSemana(); break;
        case 'lancamento': Jogo.verFinal(); break;
        default: throw new Error('etapa desconhecida: ' + S.etapa);
      }
      if (aoPasso) aoPasso(Jogo.S);
    }
    const S = Jogo.S;
    return { tipo: S.fim.tipo, motivo: S.fim.motivo, semana: S.semana, entrega: Math.round(S.progresso), qualidade: Math.round(S.qualidade), nivel: Jogo.nivelAtual(), pm: S.pmTotal };
  }

  function rodar(seeds = 40) {
    resultados.length = 0;
    const orig = Math.random;

    testar('Dados: toda carta tem fases, personagem, conceito e duas opções completas', () => {
      const erros = [];
      const ids = new Set(Object.keys(PERSONAGENS).concat(equipeInicial().map(m => m.id)));
      CARTAS.forEach(c => {
        if (!c.fases || !c.fases.length) erros.push(c.id + ': sem fases');
        if (!ids.has(c.quem)) erros.push(c.id + ': personagem inexistente ' + c.quem);
        if (!CONCEITOS[c.conceito]) erros.push(c.id + ': conceito inexistente ' + c.conceito);
        ['sim', 'nao'].forEach(l => { if (!c[l] || !c[l].rotulo) erros.push(c.id + ': opção ' + l + ' incompleta'); });
        if (!c.licao && !(c.sim.licao && c.nao.licao)) erros.push(c.id + ': sem lição');
      });
      if (new Set(CARTAS.map(c => c.id)).size !== CARTAS.length) erros.push('ids de carta repetidos');
      return { ok: !erros.length, det: erros.length ? erros.join('; ') : `${CARTAS.length} cartas válidas` };
    });
    testar('Dados: cada fase tem pelo menos o dobro de cartas das semanas (variedade entre partidas)', () => {
      const cont = [1, 2, 3].map(f => CARTAS.filter(c => c.fases.includes(f)).length);
      return { ok: cont.every(n => n >= 8), det: `${CARTAS.length} cartas · por fase: ` + cont.join(' / ') };
    });
    testar('Dados: pré-requisitos de upgrades existem e todo personagem tem sprite', () => {
      const ids = new Set(UPGRADES.map(u => u.id)), erros = [];
      UPGRADES.forEach(u => (u.requer || []).forEach(r => { if (!ids.has(r)) erros.push(u.id + ' requer ' + r); }));
      if (typeof Pixel !== 'undefined') Object.keys(PERSONAGENS).concat(['ana', 'diego', 'bruno', 'carla', 'novo1', 'novo2']).forEach(id => { if (!Pixel.CHARS[id]) erros.push('sem sprite: ' + id); });
      return { ok: !erros.length, det: erros.join('; ') || 'ok' };
    });

    testar('Dramas: todo imprevisto com drama tem cutscene, personagens e ilustrações válidos', () => {
      const ids = new Set(Object.keys(PERSONAGENS).concat(equipeInicial().map(m => m.id))), erros = [], vistos = new Set();
      const cenaOk = (f, onde) => { if (f.quem && !ids.has(f.quem)) erros.push(onde + ': personagem ' + f.quem); if (!f.texto) erros.push(onde + ': fala vazia'); if (f.cena && typeof Ilustracoes !== 'undefined' && !Ilustracoes.existe(f.cena)) erros.push(onde + ': ilustração ' + f.cena); };
      PROLOGO.forEach(f => cenaOk(f, 'prólogo'));
      for (let seed = 1; seed <= 300; seed++) {
        Jogo.novo(seed, 'dificil');
        let g = 0;
        while (Jogo.S.etapa !== 'fim' && g++ < 400) {
          const S = Jogo.S;
          if (S.etapa === 'intro') Jogo.comecarFase();
          else if (S.etapa === 'evento') {
            const d = S.evento.drama;
            if (d) { vistos.add(d.id); if (!DRAMAS_CENA[d.id]) erros.push('sem cutscene: ' + d.id); else DRAMAS_CENA[d.id](d, S).forEach(f => cenaOk(f, d.id)); }
            Jogo.resolverEvento(seed % S.evento.opcoes.length);
          }
          else if (S.etapa === 'acoes') { const a = Jogo.ACOES.find(x => x.id === 'crunch'); if (seed % 2 && Jogo.acaoDisponivel(a)) Jogo.usarAcao('crunch'); Jogo.irParaCarta(); }
          else if (S.etapa === 'carta') Jogo.escolher(seed % 3 ? 'sim' : 'nao');
          else if (S.etapa === 'resultado') Jogo.fecharSemana();
          else if (S.etapa === 'relatorio') Jogo.proximaSemana();
          else if (S.etapa === 'loja') Jogo.sairDaLoja();
          else if (S.etapa === 'lancamento') Jogo.verFinal();
        }
      }
      ['tempestade', 'acidente', 'funeral', 'briga', 'intriga'].forEach(id => { if (!vistos.has(id)) erros.push('drama nunca sorteado: ' + id); });
      return { ok: !erros.length, det: [...new Set(erros)].slice(0, 8).join('; ') || `dramas vistos: ${[...vistos].join(', ')}` };
    });

    testar('Roteiro: falas do prólogo, cenas e epílogo usam personagens existentes e escolhas completas', () => {
      const ids = new Set(Object.keys(PERSONAGENS).concat(equipeInicial().map(m => m.id))), erros = [];
      const checar = (f, onde) => { if (f.quem && !ids.has(f.quem)) erros.push(onde + ': personagem ' + f.quem); if (!f.texto) erros.push(onde + ': fala vazia'); };
      Jogo.novo(1);
      PROLOGO.forEach(f => checar(f, 'prólogo'));
      Object.keys(EPILOGO).forEach(k => EPILOGO[k].forEach(f => checar(f, 'epílogo ' + k)));
      CENAS.forEach(c => { if (typeof c.falas !== 'function') c.falas.forEach(f => checar(f, c.id)); (c.escolha ? c.escolha.opcoes : []).forEach(o => { if (!o.rotulo) erros.push(c.id + ': opção sem rótulo'); if (o.resposta) checar(o.resposta, c.id); }); });
      return { ok: !erros.length, det: erros.join('; ') || `${CENAS.length} cenas, ${PROLOGO.length} falas no prólogo` };
    });

    const estats = {};
    testar(`Invariantes: ${seeds} partidas × 4 estratégias terminam e indicadores ficam em 0..100`, () => {
      let violacoes = 0, partidas = 0;
      for (const nome of Object.keys(ESTRATEGIAS)) {
        estats[nome] = { vitoria: 0, parcial: 0, derrota: 0 };
        for (let s = 1; s <= seeds; s++) {
          Math.random = mulberry(s * 101);
          const r = partida(s * 7, nome, (S) => {
            for (const k of Jogo.ORDEM_BARS) if (!(S[k] >= 0 && S[k] <= 100)) violacoes++;
            if (S.pa < 0 || S.pm < 0) violacoes++;
            S.equipe.forEach(m => { if (m.stress < 0 || m.stress > 100) violacoes++; });
          });
          estats[nome][r.tipo]++; partidas++;
        }
      }
      return { ok: violacoes === 0, det: `${partidas} partidas, ${violacoes} violações` };
    });
    testar('Determinismo: mesma semente e mesmas escolhas geram a mesma partida', () => {
      const a = JSON.stringify((Math.random = mulberry(9), partida(2026, 'processo')));
      const b = JSON.stringify((Math.random = mulberry(9), partida(2026, 'processo')));
      return { ok: a === b, det: a };
    });
    const taxa = (n) => { const e = estats[n]; const t = e.vitoria + e.parcial + e.derrota; return { v: e.vitoria / t, p: e.parcial / t, e }; };
    testar('Balanceamento: quem aplica processo vence na maioria (≥ 80%)', () => { const t = taxa('processo'); return { ok: t.v >= 0.8, det: JSON.stringify(t.e) }; });
    testar('Balanceamento: só nível G termina pelo menos parcial na maioria (≥ 70%)', () => { const t = taxa('nivelG'); return { ok: t.v + t.p >= 0.7, det: JSON.stringify(t.e) }; });
    testar('Balanceamento: jogar aleatoriamente raramente vence (≤ 20%)', () => { const t = taxa('aleatorio'); return { ok: t.v <= 0.2, det: JSON.stringify(t.e) }; });
    testar('Balanceamento: heroísmo (só hora extra e atalhos) nunca vence', () => { const t = taxa('heroismo'); return { ok: t.v === 0, det: JSON.stringify(t.e) }; });
    testar('Dificuldade: Fácil ≥ Normal ≥ Difícil em vitórias (processo e só nível G), e heroísmo não vence em nenhuma', () => {
      const porDif = {}, n = Math.max(10, Math.round(seeds / 2));
      for (const dif of Object.keys(Jogo.DIFICULDADES)) {
        porDif[dif] = {};
        for (const est of ['processo', 'nivelG', 'heroismo']) {
          let v = 0;
          for (let s = 1; s <= n; s++) { Math.random = mulberry(s * 31); if (partida(s * 13, est, null, dif).tipo === 'vitoria') v++; }
          porDif[dif][est] = Math.round(v / n * 100);
        }
      }
      const P = (d, e) => porDif[d][e];
      const ok = P('facil', 'processo') >= P('normal', 'processo') && P('normal', 'processo') >= P('dificil', 'processo')
        && P('facil', 'nivelG') >= P('normal', 'nivelG') && P('normal', 'nivelG') >= P('dificil', 'nivelG')
        && ['facil', 'normal', 'dificil'].every(d => P(d, 'heroismo') === 0) && P('dificil', 'processo') >= 50;
      return { ok, det: '% de vitórias ' + JSON.stringify(porDif) };
    });
    testar('Modo apresentação: 6 rodadas de 5 dias, decisões do roteiro e imprevistos sorteados', () => {
      const erros = [], cartas = [], dramas = new Set();
      partida(2026, 'processo', (S) => { if (S.etapa === 'carta' && !cartas.includes(S.carta.id)) cartas.push(S.carta.id); }, 'normal', true);
      const C = Jogo.CFG, S = Jogo.S;
      if (S.hist.length !== 6 || C.FIM_FASE.join() !== '2,4' || Jogo.rotulo(6) !== 'Dias 26–30') erros.push(`calendário: ${S.hist.length} rodadas, fases ${C.FIM_FASE}, última "${Jogo.rotulo(6)}"`);
      const esperadas = Jogo.ROTEIRO.map(r => r.carta);
      if (cartas.join() !== esperadas.join()) erros.push(`cartas ${cartas.join(', ')} (esperado ${esperadas.join(', ')})`);
      const conceitos = new Set(cartas.map(id => CARTAS.find(c => c.id === id).conceito));
      ['REQ', 'GPR', 'RH', 'MED', 'VV', 'CICLO'].forEach(k => { if (!conceitos.has(k)) erros.push('faltou o conceito ' + k); });
      // as catástrofes continuam aparecendo nas partidas curtas
      for (let s = 1; s <= 60; s++) partida(s, 'processo', (S) => { if (S.etapa === 'evento' && S.evento.drama) dramas.add(S.evento.drama.id); }, 'normal', true);
      ['tempestade', 'acidente', 'funeral'].forEach(id => { if (!dramas.has(id)) erros.push('catástrofe nunca sorteada: ' + id); });
      // cada cena da história cabe em alguma das 6 rodadas
      CENAS.filter(c => /naRodada\(s, \d+\)/.test(c.quando.toString())).forEach(c => {
        const n = +c.quando.toString().match(/naRodada\(s, (\d+)\)/)[1];
        if (![1, 2, 3, 4, 5, 6].some(t => Jogo.naRodada({ semana: t }, n))) erros.push('cena fora do calendário: ' + c.id);
      });
      Jogo.novo(1);
      if (Jogo.CFG.SEMANAS !== 15) erros.push('o calendário curto vazou para a partida normal');
      return { ok: !erros.length, det: erros.join('; ') || `dramas vistos em 60 partidas: ${[...dramas].join(', ')}` };
    });
    testar('Modo apresentação: processo vence e heroísmo perde', () => {
      const r = {};
      ['processo', 'heroismo'].forEach(e => { r[e] = 0; for (let s = 1; s <= 40; s++) if (partida(s, e, null, 'normal', true).tipo === 'vitoria') r[e]++; });
      Jogo.novo(1);
      return { ok: r.processo >= 36 && r.heroismo === 0, det: `vitórias em 40: processo ${r.processo}, heroísmo ${r.heroismo}` };
    });
    testar('Calendário: 30 dias úteis (5 semanas de 6 dias) em 15 rodadas de 2 dias, 3 fases de 5 rodadas', () => {
      const C = Jogo.CFG; return { ok: C.SEMANAS === 15 && C.FIM_FASE.join() === '5,10' && C.DIAS === 30 && Jogo.rotulo(1) === 'Dias 1–2' && Jogo.rotulo(15) === 'Dias 29–30' && Jogo.dias(4).semana === 2 && Jogo.dias(15).semana === 5, det: `${C.DIAS} dias em ${C.SEMANAS} rodadas de ${C.DIAS_RODADA} dias; fases terminam nas rodadas ${C.FIM_FASE.join(' e ')}` };
    });
    testar('Regras: ação que exige pessoa não executa sem alvo', () => {
      Jogo.novo(1); Jogo.comecarFase();
      if (Jogo.S.etapa !== 'acoes') return { ok: true, det: 'semana 1 sem evento: ' + Jogo.S.etapa };
      const pa = Jogo.S.pa, ok = Jogo.usarAcao('documentar') === false && Jogo.S.pa === pa;
      return { ok, det: 'pontos de ação preservados' };
    });
    testar('Happy hour: custa verba, acalma a equipe e tem cutscene curta e válida', () => {
      const ids = new Set(Object.keys(PERSONAGENS).concat(equipeInicial().map(m => m.id))), erros = [];
      const C = Jogo.CFG, estMedio = () => Jogo.media(Jogo.S.equipe.filter(Jogo.presente).map(m => m.stress));
      Jogo.novo(1); Jogo.comecarFase();
      if (Jogo.S.etapa === 'evento') Jogo.resolverEvento(0);
      const S = Jogo.S, verba = S.orcamento, moral = S.moral, antes = estMedio();
      if (!Jogo.usarAcao('happyhour')) return { ok: false, det: 'ação indisponível na primeira rodada' };
      if (S.orcamento !== verba - C.HH_CUSTO) erros.push(`verba ${verba} → ${S.orcamento} (esperado −${C.HH_CUSTO})`);
      if (S.moral <= moral) erros.push('o moral não subiu');
      if (estMedio() >= antes) erros.push('o estresse não caiu');
      if (Jogo.acaoDisponivel(Jogo.acao('happyhour'))) erros.push('deu para repetir na mesma rodada');
      // cutscene: personagens e ilustração existem, e cabe em 15 s (FX.digitar usa 24 ms por caractere)
      const falas = HAPPY_HOUR_CENA(S);
      if (falas.length < 2) erros.push('cutscene curta demais');
      falas.forEach((f, i) => {
        if (f.quem && !ids.has(f.quem)) erros.push('cutscene: personagem ' + f.quem);
        if (!f.texto) erros.push(`cutscene: fala ${i} vazia`);
        if (f.cena && typeof Ilustracoes !== 'undefined' && !Ilustracoes.existe(f.cena)) erros.push('cutscene: ilustração ' + f.cena);
      });
      const seg = falas.reduce((n, f) => n + f.texto.length, 0) * 0.024;
      if (seg > 15) erros.push(`cutscene longa: ${seg.toFixed(1)} s`);
      // desfazer devolve a verba, e o segundo happy hour da partida sai mais caro
      Jogo.desfazerAcao(S.acoesSemana.length - 1);
      if (S.orcamento !== verba) erros.push('trocar a ação não devolveu a verba');
      Jogo.usarAcao('happyhour');
      Jogo.irParaCarta(); Jogo.escolher('sim'); Jogo.fecharSemana(); Jogo.proximaSemana();
      if (Jogo.S.etapa === 'evento') Jogo.resolverEvento(0);
      const v2 = Jogo.S.orcamento;
      if (Jogo.usarAcao('happyhour') && Jogo.S.orcamento !== v2 - (C.HH_CUSTO + C.HH_EXTRA)) erros.push('o segundo happy hour não encareceu');
      return { ok: !erros.length, det: erros.join('; ') || `−${C.HH_CUSTO} de verba (+${C.HH_EXTRA} por repetição), moral +${C.HH_MORAL}, estresse ${C.HH_STRESS}, cutscene ~${seg.toFixed(1)} s` };
    });
    testar('Treinar substituto: exige um par da equipe e tira entrega das duas pessoas', () => {
      Jogo.novo(1); Jogo.comecarFase();
      const S = Jogo.S, passos = [];
      if (S.etapa !== 'acoes') return { ok: true, det: 'semana 1 com evento: ' + S.etapa };
      const a = Jogo.acao('cross');
      const quemEnsina = Jogo.alvosAcao(a)[0];
      if (!quemEnsina) return { ok: false, det: 'ninguém disponível para ensinar' };
      const cands = Jogo.alvos2Acao(a, quemEnsina);
      if (!cands.length) passos.push('nenhum candidato da equipe para aprender');
      if (cands.includes(quemEnsina)) passos.push('a própria pessoa aparece como substituta');
      if (cands.some(x => !Jogo.noTime(x))) passos.push('candidato fora da equipe');
      // sem o segundo alvo a ação não acontece e o ponto não é gasto
      const pa = S.pa;
      if (Jogo.usarAcao('cross', quemEnsina.id)) passos.push('executou sem escolher quem aprende');
      if (S.pa !== pa) passos.push('gastou ponto de ação sem o par');
      // capacidade da equipe antes (semana 1 não tem histórico: projeção = produção bruta)
      const antes = Jogo.projecao();
      const aprendiz = cands[0];
      if (!Jogo.usarAcao('cross', quemEnsina.id, aprendiz.id)) passos.push('não deu para treinar com o par escolhido');
      if (quemEnsina.backup !== aprendiz.id) passos.push('a cobertura não ficou com quem aprendeu');
      if (!quemEnsina.treinando || !aprendiz.treinando) passos.push('as duas pessoas deveriam estar em treinamento');
      if (!(Jogo.projecao() < antes)) passos.push('a entrega prevista não caiu com as duas divididas');
      // quem já está em treinamento não pode entrar em outro par na mesma rodada
      if (Jogo.alvos2Acao(a, quemEnsina).includes(aprendiz)) passos.push('quem já treina continua disponível');
      if (Jogo.alvosAcao(a).includes(aprendiz)) passos.push('quem já treina pode ensinar na mesma rodada');
      // a rodada seguinte zera o treinamento, mas a cobertura fica
      Jogo.irParaCarta(); Jogo.escolher('nao'); Jogo.fecharSemana(); Jogo.proximaSemana();
      if (Jogo.S.equipe.some(m => m.treinando)) passos.push('o treinamento não acabou na rodada seguinte');
      if (Jogo.byId(quemEnsina.id).backup !== aprendiz.id) passos.push('a cobertura não ficou para as próximas rodadas');
      return { ok: !passos.length, det: passos.join('; ') || `${Math.round((1 - Jogo.CFG.TREINO_ENTREGA) * 100)}% menos de entrega para quem ensina e quem aprende` };
    });
    testar('Medição: a qualidade só aparece quando o nível de medição sobe, e cai sem medir', () => {
      Jogo.novo(5); Jogo.comecarFase();
      const S = Jogo.S, F = Jogo.CFG.MED_FAIXAS, passos = [];
      if (S.etapa !== 'acoes') return { ok: true, det: 'semana 1 com evento: ' + S.etapa };
      if (Jogo.visQualidade() !== 0) passos.push('começou enxergando a qualidade sem medir');
      S.medicao = F[0]; if (Jogo.visQualidade() !== 1) passos.push('faixa ' + F[0] + ' deveria mostrar em palavras');
      S.medicao = F[1]; if (Jogo.visQualidade() !== 2) passos.push('faixa ' + F[1] + ' deveria mostrar aproximado');
      S.medicao = F[2]; if (Jogo.visQualidade() !== 3) passos.push('faixa ' + F[2] + ' deveria mostrar exato');
      // o processo MED implantado dá um bônus permanente
      S.medicao = 0; S.up.med = true;
      if (Jogo.nivelMedicao() !== Jogo.CFG.MED_BONUS_UP) passos.push('bônus do processo MED não aplicado');
      S.up.med = false;
      // rodada sem medir derruba a medição
      S.medicao = 50; S.medRodada = 0;
      Jogo.irParaCarta(); Jogo.escolher('nao'); Jogo.fecharSemana();
      if (Jogo.S.medicao >= 50) passos.push('medição não caiu numa rodada sem medir');
      return { ok: !passos.length, det: passos.join('; ') || `faixas ${F.join('/')} + bônus ${Jogo.CFG.MED_BONUS_UP} e decaimento ok` };
    });
    testar('Loja: nível F e Pessoas exigem 1 ponto de medição na rodada e o nível G', () => {
      Jogo.novo(7);
      const S = Jogo.S, passos = [];
      const up = (id) => UPGRADES.find(u => u.id === id);
      S.pm = 30; S.medRodada = 0; S.etapa = 'loja';
      if (Jogo.lojaLiberada()) passos.push('liberou sem medir e sem nível G');
      if (Jogo.grupoTravado(up('gpr'))) passos.push('seção do nível G deveria estar sempre aberta');
      if (!Jogo.grupoTravado(up('carreira'))) passos.push('Pessoas deveria estar trancada sem medir');
      if (Jogo.comprar('carreira')) passos.push('comprou em seção trancada');
      if (!Jogo.comprar('gpr') || !Jogo.comprar('req')) passos.push('não deu para conquistar o nível G');
      if (Jogo.lojaLiberada()) passos.push('liberou com nível G mas sem medir na rodada');
      S.medRodada = Jogo.CFG.MED_LOJA;
      if (!Jogo.lojaLiberada()) passos.push('não liberou com nível G e medição na rodada');
      if (!Jogo.comprar('carreira')) passos.push('não deu para comprar depois de liberar');
      return { ok: !passos.length, det: passos.join('; ') || 'trava e liberação da Loja ok' };
    });
    testar('Trocar ação: desfazer devolve o ponto e desfaz os efeitos', () => {
      Jogo.novo(3); Jogo.comecarFase();
      const S = Jogo.S, passos = [];
      if (S.etapa !== 'acoes') return { ok: true, det: 'semana 1 com evento: ' + S.etapa };
      const antes = { pa: S.pa, pm: S.pm, cliente: S.cliente, medicao: S.medicao, clareza: S.clareza, log: S.log.length };
      if (!Jogo.usarAcao('plano')) return { ok: false, det: 'ação "plano" indisponível' };
      if (S.pa !== antes.pa - 1) passos.push('ponto de ação não foi gasto');
      if (!Jogo.desfazerAcao(0)) passos.push('desfazer recusado');
      ['pa', 'pm', 'cliente', 'medicao', 'clareza'].forEach(k => { if (S[k] !== antes[k]) passos.push(k + ' não voltou (' + antes[k] + ' → ' + S[k] + ')'); });
      if (S.log.length !== antes.log) passos.push('o diário não voltou');
      if (S.acoesSemana.length) passos.push('a ação continua na lista da rodada');
      // depois de sair da etapa de ações, não dá mais para trocar
      Jogo.usarAcao('refinar'); Jogo.irParaCarta();
      if (Jogo.desfazerAcao(0)) passos.push('deixou trocar depois de ir para a decisão');
      return { ok: !passos.length, det: passos.join('; ') || 'ação desfeita e bloqueada fora da etapa' };
    });
    testar('Regras: ações fora da etapa certa são ignoradas', () => {
      Jogo.novo(1);
      Jogo.escolher('sim'); Jogo.fecharSemana(); Jogo.proximaSemana();
      return { ok: Jogo.S.etapa === 'intro' && Jogo.S.semana === 1, det: 'etapa=' + Jogo.S.etapa };
    });

    Math.random = orig;
    return { resultados: resultados.slice(), estats };
  }
  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  return { rodar, partida };
})();
