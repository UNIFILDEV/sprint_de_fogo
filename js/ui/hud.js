'use strict';
/* =========================================================
   UI · HUD e painéis laterais: medidores, trilha dos dias,
   etapas, equipe, ações, medição e diário.
   ========================================================= */
Object.assign(UI, (() => {
  const $ = UI.$;
  let anterior = {};

  function construirHUD() {
    const B = Jogo.BARS, N = Jogo.CFG.SEMANAS, [f1, f2] = Jogo.CFG.FIM_FASE;
    anterior = {};
    $('#barras').innerHTML = Jogo.ORDEM_BARS.map(k => `<div class="gauge" data-k="${k}" title="${B[k].nome}">
      <div class="hint-dot"></div>
      <div class="g-icone"><img src="${Pixel.icone(B[k].icone, true)}" alt=""><div class="g-fill"><img src="${Pixel.icone(B[k].icone)}" alt=""></div><span class="g-q oculto">?</span></div>
      <div class="g-nome">${B[k].curto}</div><div class="g-val"></div></div>`).join('');
    $('#trilha').innerHTML = Array.from({ length: N }, (_, i) => `<span class="f${i < f1 ? 1 : i < f2 ? 2 : 3}${(i + 1) % 3 === 0 ? ' fim-semana' : ''}" title="${Jogo.rotulo(i + 1)}"></span>`).join('') + '<span class="bf" title="Black Friday"></span>';
  }

  function valorBarra(k) {
    const S = Jogo.S, v = S[k];
    if (k === 'clareza' && !S.up.req) return '<i class="pxi" data-i="cadeado"></i> REQ';
    if (S.up.med) return '<b>' + Math.round(v) + (k === 'progresso' ? '%' : '') + '</b>';
    if (k === 'progresso') return '<b>≈' + Math.round(v / 10) * 10 + '%</b>';
    return v < 25 ? '<b class="mal">crítico</b>' : v < 50 ? 'baixo' : v < 75 ? 'ok' : 'alto';
  }
  function renderBarras() {
    const S = Jogo.S;
    Jogo.ORDEM_BARS.forEach(k => {
      const el = document.querySelector(`.gauge[data-k="${k}"]`); if (!el) return;
      const v = S[k], oculto = k === 'clareza' && !S.up.req;
      el.querySelector('.g-fill').style.height = (oculto ? 0 : v) + '%';
      el.querySelector('.g-q').classList.toggle('oculto', !oculto);
      let val = valorBarra(k);
      if (k === 'progresso' && S.up.gpr) { const pj = Jogo.projecao(); val += `<br><small>proj. <b class="${pj >= Jogo.CFG.META_ENTREGA ? 'ok' : 'mal'}">${Math.round(pj)}%</b></small>`; }
      if (k === 'qualidade' && S.up.med) { const rt = Jogo.retrabalho(); val += `<br><small>retrab. <b class="${rt > 20 ? 'mal' : 'ok'}">${rt}%</b></small>`; }
      el.querySelector('.g-val').innerHTML = val;
      el.classList.toggle('critico', k !== 'progresso' && k !== 'clareza' && v < 20);
      const antes = anterior[k];
      if (antes !== undefined && Math.abs(v - antes) >= 0.5) {
        const dv = v - antes, txt = oculto ? '?' : S.up.med ? (dv > 0 ? '+' : '') + Math.round(dv) : (dv > 0 ? '<i class="pxi" data-i="sobe"></i>' : '<i class="pxi" data-i="desce"></i>');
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
      const quemCobre = m.backup ? Jogo.byId(m.backup) : null;
      const tags = (m.doc ? '<span class="chip bom" title="Conhecimento documentado"><i class="pxi" data-i="papel"></i> doc</span>' : '<span class="chip ruim" title="Conhecimento só na cabeça da pessoa"><i class="pxi" data-i="cabeca"></i> sem doc</span>')
        + (quemCobre ? `<span class="chip bom" title="Substituto treinado"><i class="pxi" data-i="ciclo"></i> ${quemCobre.nome}</span>` : '');
      const cor = m.stress >= 75 ? 'vermelho' : m.stress >= 50 ? 'amarelo' : 'verde';
      return `<div class="membro ${m.saiu ? 'saiu' : ''}">
        <div class="m-foto ${!m.saiu && m.stress >= 75 ? 'alerta' : ''}" style="background:${UI.fundo(m.id)}">${Pixel.tag(m.id)}</div>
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
  function renderMedicao() {
    $('#medicao').innerHTML = Jogo.S.up.med ? `<h4><i class="pxi" data-i="tendencia"></i> Medição (MED)</h4>${UI.grafico(Jogo.S.hist)}`
      : '<h4><i class="pxi" data-i="tendencia"></i> Medição</h4><p class="sutil bloqueado-txt"><i class="pxi" data-i="cadeado"></i> Sem medição você não enxerga o retrabalho nem a tendência da entrega. Implante <b>MED</b> (nível F) na Loja de Maturidade.</p>';
  }
  function renderLog() {
    $('#log').innerHTML = Jogo.S.log.slice(-40).reverse().map(l => `<li class="${l.tipo}"><span>S${l.sem}</span> ${l.txt}</li>`).join('');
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

  function renderHUD() { renderHeader(); renderBarras(); renderEtapas(); renderEquipe(); renderAcoes(); renderMedicao(); renderLog(); }
  return { construirHUD, renderHUD, mostrarHint, limparHint };
})());
