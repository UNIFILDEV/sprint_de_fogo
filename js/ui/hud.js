'use strict';
/* =========================================================
   UI · HUD e painéis laterais: medidores, trilha dos dias,
   etapas, equipe, ações, medição e diário.
   ========================================================= */
Object.assign(UI, (() => {
  const $ = UI.$;
  let anterior = {};

  // ---- pasta de arquivo: três folhas (Ações, Medição, Diário) e uma aba por folha ----
  const ABAS = ['acoes', 'medicao', 'diario'];
  let abaAtual = 'acoes', logVistos = 0, rodadaDaAba = 0;

  // Troca a folha aberta. A animação gira a folha presa na lombada esquerda.
  function abrirAba(id, calado) {
    if (!ABAS.includes(id)) return;
    const mudou = id !== abaAtual;
    abaAtual = id;
    ABAS.forEach(k => {
      const aba = $('#aba-' + k), folha = $('#folha-' + k), ativa = k === id;
      if (!aba || !folha) return;
      aba.classList.toggle('ativa', ativa);
      aba.setAttribute('aria-selected', ativa ? 'true' : 'false');
      folha.hidden = !ativa;
      folha.classList.remove('virando');
    });
    const folha = $('#folha-' + id);
    if (folha && mudou) { void folha.offsetWidth; folha.classList.add('virando'); if (!calado) Som.whoosh(); }
    if (id === 'diario' && Jogo.S) logVistos = Jogo.S.log.length;
    UI.prefs('aba', id);
    renderSelos();
  }
  // Selos nas abas: o que está escondido precisa se anunciar.
  function renderSelos() {
    const S = Jogo.S; if (!S) return;
    const selo = (id, txt, alerta) => {
      const el = $('#selo-' + id); if (!el) return;
      el.classList.toggle('oculto', !txt);
      el.classList.toggle('alerta', !!txt && !!alerta);
      if (txt) el.textContent = txt;
    };
    selo('acoes', S.etapa === 'acoes' && S.pa > 0 ? String(S.pa) : '');
    selo('medicao', S.medRodada >= Jogo.CFG.MED_LOJA ? '' : '!', true);
    const novos = abaAtual === 'diario' ? 0 : Math.max(0, S.log.length - logVistos);
    selo('diario', novos ? String(novos) : '');
  }

  function construirHUD() {
    const B = Jogo.BARS, N = Jogo.CFG.SEMANAS, [f1, f2] = Jogo.CFG.FIM_FASE;
    anterior = {};
    logVistos = 0; rodadaDaAba = 0;
    abrirAba(ABAS.includes(UI.prefs('aba')) ? UI.prefs('aba') : 'acoes', true);
    $('#barras').innerHTML = Jogo.ORDEM_BARS.map(k => `<div class="gauge" data-k="${k}" title="${B[k].nome}">
      <div class="hint-dot"></div>
      <div class="g-icone"><img src="${Pixel.icone(B[k].icone, true)}" alt=""><div class="g-fill"><img src="${Pixel.icone(B[k].icone)}" alt=""></div><span class="g-q oculto">?</span></div>
      <div class="g-nome">${B[k].curto}</div><div class="g-val"></div></div>`).join('');
    $('#trilha').innerHTML = Array.from({ length: N }, (_, i) => `<span class="f${i < f1 ? 1 : i < f2 ? 2 : 3}${(i + 1) % 3 === 0 ? ' fim-semana' : ''}" title="${Jogo.rotulo(i + 1)}"></span>`).join('') + '<span class="bf" title="Black Friday"></span>';
  }

  const palavra = (v) => v < 25 ? '<b class="mal">crítico</b>' : v < 50 ? 'baixo' : v < 75 ? 'ok' : 'alto';
  // Qualidade é o indicador que só a MEDIÇÃO revela: quanto maior o nível, mais fino o que você vê.
  const qualidadeOculta = () => Jogo.visQualidade() === 0;
  const qualidadeExata = () => Jogo.visQualidade() === 3;
  function valorBarra(k) {
    const S = Jogo.S, v = S[k];
    if (k === 'clareza' && !S.up.req) return '<i class="pxi" data-i="cadeado"></i> REQ';
    if (k === 'qualidade') {
      const vis = Jogo.visQualidade();
      if (vis === 0) return '<i class="pxi" data-i="cadeado"></i> MED';
      if (vis === 1) return palavra(v);
      if (vis === 2) return '<b>≈' + Math.round(v / 10) * 10 + '</b>';
      return '<b>' + Math.round(v) + '</b>';
    }
    if (S.up.med) return '<b>' + Math.round(v) + (k === 'progresso' ? '%' : '') + '</b>';
    if (k === 'progresso') return '<b>≈' + Math.round(v / 10) * 10 + '%</b>';
    return palavra(v);
  }
  function renderBarras() {
    const S = Jogo.S;
    Jogo.ORDEM_BARS.forEach(k => {
      const el = document.querySelector(`.gauge[data-k="${k}"]`); if (!el) return;
      const v = S[k], oculto = (k === 'clareza' && !S.up.req) || (k === 'qualidade' && qualidadeOculta());
      el.querySelector('.g-fill').style.height = (oculto ? 0 : v) + '%';
      el.querySelector('.g-q').classList.toggle('oculto', !oculto);
      let val = valorBarra(k);
      if (k === 'progresso' && S.up.gpr) { const pj = Jogo.projecao(); val += `<br><small>proj. <b class="${pj >= Jogo.CFG.META_ENTREGA ? 'ok' : 'mal'}">${Math.round(pj)}%</b></small>`; }
      if (k === 'qualidade' && qualidadeExata()) { const rt = Jogo.retrabalho(); val += `<br><small>retrab. <b class="${rt > 20 ? 'mal' : 'ok'}">${rt}%</b></small>`; }
      el.querySelector('.g-val').innerHTML = val;
      el.classList.toggle('critico', k !== 'progresso' && k !== 'clareza' && v < 20);
      const antes = anterior[k];
      if (antes !== undefined && Math.abs(v - antes) >= 0.5) {
        const exato = k === 'qualidade' ? qualidadeExata() : S.up.med;
        const dv = v - antes, txt = oculto ? '?' : exato ? (dv > 0 ? '+' : '') + Math.round(dv) : (dv > 0 ? '<i class="pxi" data-i="sobe"></i>' : '<i class="pxi" data-i="desce"></i>');
        FX.flutuar(el.querySelector('.g-icone'), txt, dv > 0 ? 'bom' : 'ruim');
        FX.pulsar(`.gauge[data-k="${k}"]`);
      }
      anterior[k] = v;
    });
  }
  function renderHeader() {
    const S = Jogo.S, N = Jogo.CFG.SEMANAS;
    const dd = Jogo.dias(Math.min(S.semana, N));
    $('#h-semana').textContent = `DIA ${dd.ini}–${dd.fim}/${Jogo.CFG.DIAS}`;
    $('#h-fase').textContent = `Semana ${dd.semana} · Fase ${S.fase}: ${FASES[S.fase].nome} · ${S.dif.nome}`;
    $('#h-pa').innerHTML = Array.from({ length: Jogo.CFG.PONTOS_ACAO }, (_, i) => `<span class="pa ${i < S.pa ? 'on' : ''}"></span>`).join('');
    $('#h-pm').innerHTML = `<i class="pxi" data-i="estrela"></i> ${S.pm}`;
    const n = Jogo.nivelAtual();
    $('#h-nivel').innerHTML = `<b class="nivel-${n}">${n}</b>`;
    const feitas = S.semana - 1 + (S.etapa === 'relatorio' ? 1 : 0);
    document.querySelectorAll('#trilha span').forEach((el, i) => {
      el.classList.toggle('feita', i < feitas);
      el.classList.toggle('agora', i === S.semana - 1 && i >= feitas);
    });
  }
  function renderEtapas() {
    const etapas = ['<i class="pxi" data-i="raio"></i> Imprevisto', '<i class="pxi" data-i="ferramentas"></i> Ações', '<i class="pxi" data-i="carta"></i> Decisão', '<i class="pxi" data-i="grafico"></i> Relatório'];
    const atual = { evento: 0, acoes: 1, carta: 2, resultado: 2, relatorio: 3 }[Jogo.S.etapa];
    $('#etapas').innerHTML = atual === undefined ? '' : etapas.map((e, i) => `<span class="${i < atual ? 'feita' : i === atual ? 'atual' : ''}">${i < atual ? '<i class="pxi" data-i="check"></i> ' : ''}${e}</span>`).join('<i>›</i>');
  }
  function renderEquipe() {
    const S = Jogo.S, numeros = S.flags.mapa || S.up.med;
    $('#equipe').innerHTML = S.equipe.map(m => {
      if (!Jogo.chegou(m)) return `<div class="membro pendente"><div class="m-foto" style="background:#eee">${Pixel.tag(m.id)}</div><div class="m-info"><div class="m-nome">${m.nome}</div><small>Contratação · chega no dia ${Jogo.dias(m.chega).ini}</small></div></div>`;
      const st = m.saiu ? '<span class="estado ruim"><i class="pxi" data-i="porta"></i> saiu</span>' : m.ausente ? `<span class="estado ruim"><i class="pxi" data-i="saude"></i> afastad${m.g}</span>` : m.folga ? '<span class="estado"><i class="pxi" data-i="sol"></i> folga</span>' : '';
      // Quem não está no time nestes 2 dias (atestado, acidente, folga) tem o retrato
      // apagado, para o afastamento ser visível de longe e não só no título ao lado do nome.
      const fora = !m.saiu && (m.ausente || m.folga);
      const quemCobre = m.backup ? Jogo.byId(m.backup) : null;
      const tags = (m.doc ? '<span class="chip bom" title="Conhecimento documentado"><i class="pxi" data-i="papel"></i> doc</span>' : '<span class="chip ruim" title="Conhecimento só na cabeça da pessoa"><i class="pxi" data-i="cabeca"></i> sem doc</span>')
        + (quemCobre ? `<span class="chip bom" title="Substituto treinado"><i class="pxi" data-i="ciclo"></i> ${quemCobre.nome}</span>` : '')
        + (m.treinando && !m.saiu ? '<span class="chip ruim" title="Dividindo estes ${Jogo.nDias()} entre o projeto e o treinamento: entrega menos"><i class="pxi" data-i="ciclo"></i> em treinamento</span>' : '');
      const cor = m.stress >= 75 ? 'vermelho' : m.stress >= 50 ? 'amarelo' : 'verde';
      return `<div class="membro ${m.saiu ? 'saiu' : ''}">
        <div class="m-foto ${fora ? 'fora' : ''} ${!m.saiu && !fora && m.stress >= 75 ? 'alerta' : ''}" style="background:${UI.fundo(m.id)}">${Pixel.tag(m.id)}</div>
        <div class="m-info"><div class="m-nome">${m.nome}${st}</div><small>${m.papel}${numeros && !m.qa ? ` · rende ${UI.r1(m.prod)}` : ''}</small>
          ${m.saiu ? '' : `<div class="m-stress" title="Estresse"><span><i class="pxi" data-i="gota"></i>${numeros ? ' ' + Math.round(m.stress) : ''}</span><div class="b-track"><div class="b-fill ${cor}" style="width:${m.stress}%"></div></div></div>`}
          <div class="m-tags">${tags}</div></div></div>`;
    }).join('');
  }
  function renderAcoes() {
    $('#acoes').innerHTML = Jogo.ACOES.map(a => `<button class="acao" data-act="acao:${a.id}" ${Jogo.acaoDisponivel(a) ? '' : 'disabled'} title="${a.desc()}">
      <span class="a-ic">${a.icone}</span><span class="a-txt"><b>${a.nome}</b><small>${a.desc()}</small></span>
      <span class="a-meta">${a.tag ? `<span class="tag">${a.tag}</span>` : ''}${a.pm ? `<span class="pm">+${a.pm}<i class="pxi" data-i="estrela"></i></span>` : ''}</span></button>`).join('');
  }
  // O painel de Medição é o "termômetro" do quanto você enxerga: as faixas explicam
  // o que cada nível destrava na barra de Qualidade.
  function renderMedicao() {
    const S = Jogo.S, m = Jogo.nivelMedicao(), vis = Jogo.visQualidade(), F = Jogo.CFG.MED_FAIXAS;
    const cor = vis === 0 ? 'vermelho' : vis === 3 ? 'verde' : 'amarelo';
    const faixas = [['Qualidade invisível', 0], ['Qualidade em palavras', F[0]], ['Qualidade aproximada', F[1]], ['Qualidade exata + retrabalho', F[2]]];
    const mediu = S.medRodada >= Jogo.CFG.MED_LOJA;
    $('#medicao').innerHTML = `<div class="med-nivel"><span>nível <b>${Math.round(m)}</b>/100</span><div class="b-track"><div class="b-fill ${cor}" style="width:${m}%"></div></div></div>
      <ul class="med-faixas">${faixas.map(([t, lim], i) => `<li class="${i === vis ? 'atual' : i < vis ? 'feita' : ''}"><i class="pxi" data-i="${i <= vis ? 'check' : 'cadeado'}"></i> ${t}${lim ? ` <small>${lim}+</small>` : ''}</li>`).join('')}</ul>
      <p class="sutil bloqueado-txt">${mediu ? `<i class="pxi" data-i="check"></i> Você mediu <b>${Math.round(S.medRodada)}</b> ponto(s) nestes ${Jogo.nDias()}: a Loja de Maturidade abre inteira.`
        : `<i class="pxi" data-i="alerta"></i> Nenhum ponto de medição nestes ${Jogo.nDias()}: a medição vai cair e a Loja abre só a seção <b>Nível G</b>.`}</p>
      ${vis === 3 ? UI.grafico(S.hist) : `<p class="sutil bloqueado-txt"><i class="pxi" data-i="cadeado"></i> O gráfico dia a dia aparece com medição ${F[2]} ou mais. Medir é o que torna o retrabalho visível.</p>`}`;
  }
  function renderLog() {
    $('#log').innerHTML = Jogo.S.log.slice(-40).reverse().map(l => `<li class="${l.tipo}"><span>S${l.sem}</span> ${l.txt}</li>`).join('');
    if (abaAtual === 'diario') logVistos = Jogo.S.log.length;
  }

  // dicas: GPR mostra quais indicadores mudam; MED mostra a intensidade
  function mostrarHint(lado) {
    limparHint();
    const S = Jogo.S;
    if (!S || !S.up.gpr || S.etapa !== 'carta') return;
    const ef = Jogo.preverEfeitos(S.carta[lado]);
    for (const k in ef) {
      const el = document.querySelector(`.gauge[data-k="${k}"]`);
      if (!el || !ef[k]) continue;
      el.classList.add('hint');
      const dot = el.querySelector('.hint-dot');
      if (S.up.med) { dot.innerHTML = Math.abs(ef[k]) >= 8 ? (ef[k] > 0 ? '<i class="pxi" data-i="sobe"></i><i class="pxi" data-i="sobe"></i>' : '<i class="pxi" data-i="desce"></i><i class="pxi" data-i="desce"></i>') : (ef[k] > 0 ? '<i class="pxi" data-i="sobe"></i>' : '<i class="pxi" data-i="desce"></i>'); dot.className = 'hint-dot seta ' + (ef[k] > 0 ? 'bom' : 'ruim'); }
      else { dot.innerHTML = ''; dot.className = 'hint-dot'; }
    }
  }
  function limparHint() {
    document.querySelectorAll('.gauge.hint').forEach(el => { el.classList.remove('hint'); const d = el.querySelector('.hint-dot'); d.innerHTML = ''; d.className = 'hint-dot'; });
  }

  function renderHUD() {
    renderHeader(); renderBarras(); renderEtapas(); renderEquipe(); renderAcoes(); renderMedicao(); renderLog();
    // começou uma rodada nova: a folha das Ações volta para cima sozinha
    if (Jogo.S.etapa === 'acoes' && rodadaDaAba !== Jogo.S.semana) { rodadaDaAba = Jogo.S.semana; abrirAba('acoes', true); }
    renderSelos();
  }
  return { construirHUD, renderHUD, abrirAba, mostrarHint, limparHint };
})());
