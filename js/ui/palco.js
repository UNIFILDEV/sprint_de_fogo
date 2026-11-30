'use strict';
/* =========================================================
   UI · Palco central: imprevisto, ações, carta de decisão,
   resultado e relatório de cada rodada (2 dias).
   ========================================================= */
Object.assign(UI, (() => {
  const $ = UI.$;
  let chaveAtual = '';

  function cartaPersonagem(id, extra = '', cls = '') {
    const r = UI.retrato(id);
    return `<div id="carta" class="carta ${cls}">${extra}
      <div class="carta-retrato" style="--fundo:${UI.fundo(id)}">${Pixel.tag(id)}</div>
      <div class="placa"><b>${r.nome}</b><small>${r.papel}</small></div></div>`;
  }
  const falar = (texto, quem) => setTimeout(() => FX.digitar($('#fala'), texto, quem), 380);

  function telaEvento(S) {
    const ev = S.evento;
    falar(ev.texto, ev.quem);
    Tutor.dizer('evento', 'Imprevisto depende do estado da equipe: gente estressada adoece e pede as contas. Documentar e treinar substituto diminui o estrago.');
    return `<div class="cena impacto">
      <div class="evento-tag ${ev.tipo}">${ev.tipo === 'ruim' ? '<i class="pxi" data-i="raio"></i> IMPREVISTO!' : '<i class="pxi" data-i="brilho"></i> BOA NOTÍCIA'}</div>
      <div class="balao" data-act="pular"><b class="b-tit">${ev.titulo}</b><p class="fala" id="fala"></p></div>
      ${cartaPersonagem(ev.quem, '', 'evento')}
      <p class="nota"><i class="pxi" data-i="info"></i> ${ev.nota}</p>
      <div class="escolhas">${ev.opcoes.map((o, i) => `<button class="btn ${i === ev.opcoes.length - 1 ? 'primario' : ''}" data-act="evento:${i}">${o.rotulo}</button>`).join('')}</div></div>`;
  }
  function telaAcoes(S) {
    const b = S.banner;
    if (S.etapa === 'acoes') Tutor.dizer('acoes', `2 ações a cada ${Jogo.nDias()}. As com estrela são boas práticas e rendem Pontos de Maturidade. Errou? Use "Trocar".`, '#acoes');
    return `${b ? `<div class="banner ${b.tipo}"><b>${b.titulo}:</b> ${b.txt}</div>` : ''}
      <div class="quadro" style="text-align:center"><div class="fase-num">FASE ${S.fase} · ${FASES[S.fase].nome.toUpperCase()}</div>
      ${S.semana === Jogo.CFG.SEMANAS ? '<div class="evento-tag"><i class="pxi" data-i="fogo"></i> RETA FINAL</div>' : ''}<h2>${Jogo.rotulo(S.semana)}</h2><div class="fase-num">SEMANA ${Jogo.dias(S.semana).semana} DE ${Jogo.CFG.DIAS / Jogo.CFG.DIAS_SEMANA} · FALTAM ${Jogo.dias(S.semana).faltam} DIAS</div>
      ${S.pa > 0 ? `<p>Você tem <b>${S.pa}</b> ponto${S.pa === 1 ? '' : 's'} de ação. Escolha no painel <b>Ações</b> <span class="seta-acoes"><i class="pxi" data-i="play"></i></span></p>` : '<p><b>Pontos de ação usados!</b> Hora de decidir.</p>'}
      ${S.acoesSemana.length ? `<ul class="feitas">${S.acoesSemana.map((x, i) => `<li>${S.etapa === 'acoes'
        ? `<button class="btn mini trocar" data-act="desfazer:${i}" title="Desfazer esta ação e escolher outra">Trocar <i class="pxi" data-i="volta"></i></button>` : ''}${x.icone} ${x.texto}${UI.fmtDeltas(x.d)}</li>`).join('')}</ul>` : ''}
      <button class="btn cheio ${S.pa === 0 ? 'primario pulsar' : ''}" data-act="carta">${S.pa > 0 ? 'Pular ações e ir' : 'Ir'} para a decisão →</button></div>`;
  }
  // O que cada opção mexe na hora, escrito no próprio botão.
  // Sem processo: só a direção · GPR: a intensidade · MED: o número exato.
  // As consequências tardias continuam escondidas: elas são parte da lição.
  const ALTO = 8;
  function previaOpcao(S, op) {
    const e = typeof op.ef === 'function' ? op.ef(S) : (op.ef || {});
    const itens = [];
    const add = (nome, icone, v, bomSeSobe = true) => { if (v) itens.push({ nome, icone, v, bom: (v > 0) === bomSeSobe }); };
    for (const k of Jogo.ORDEM_BARS) if (e[k]) add(Jogo.BARS[k].curto, Jogo.BARS[k].icone, e[k]);
    if (e.medicao) add('Medição', 'tendencia', e.medicao);
    if (e.stressTodos) add('Estresse do time', 'raio', e.stressTodos, false);
    for (const k in e) if (k.startsWith('stress_')) { const m = Jogo.byId(k.slice(7)); if (m) add('Estresse ' + m.nome, 'raio', e[k], false); }
    if (!itens.length) return '<span class="prev neutro">nada muda agora</span>';
    return itens.map(i => {
      const seta = i.v > 0 ? 'sobe' : 'desce';
      const forca = S.up.med ? ` ${i.v > 0 ? '+' : ''}${i.v}`
        : S.up.gpr && Math.abs(i.v) >= ALTO ? `<i class="pxi" data-i="${seta}"></i><i class="pxi" data-i="${seta}"></i>` : `<i class="pxi" data-i="${seta}"></i>`;
      return `<span class="prev ${i.bom ? 'bom' : 'ruim'}"><i class="pxi" data-i="${i.icone}"></i> ${i.nome}${S.up.med ? forca : ' ' + forca}</span>`;
    }).join('');
  }
  function telaCarta(S) {
    const c = S.carta, ct = CONCEITOS[c.conceito];
    falar(UI.semAspas(c.texto), c.quem);
    setTimeout(ativarSwipe, 0);
    Tutor.dizer('carta', 'Embaixo de cada opção aparece o que sobe e o que cai na hora. Clique ou arraste a carta. Cuidado: algumas escolhas só cobram a conta dias depois.');
    return `<div class="cena">
      <div class="balao" data-act="pular"><b class="b-tit">${c.titulo}</b><p class="fala" id="fala"></p></div>
      <div class="brilho brilho-nao"></div><div class="brilho brilho-sim"></div>
      <div class="mesa-carta"><button class="seta-lado seta-nao" data-act="lado:nao" title="${c.nao.rotulo}"><i class="pxi" data-i="seta-esq"></i></button>
      ${cartaPersonagem(c.quem, `<div class="tinta-lado"></div><div class="lbl lbl-nao"><i class="pxi" data-i="seta-esq"></i> ${c.nao.rotulo}</div><div class="lbl lbl-sim">${c.sim.rotulo} <i class="pxi" data-i="play"></i></div>`)}
      <button class="seta-lado seta-sim" data-act="lado:sim" title="${c.sim.rotulo}"><i class="pxi" data-i="play"></i></button></div>
      <div class="escolhas">
        <button class="btn escolha-nao" data-act="lado:nao" data-hint="nao"><b><i class="pxi" data-i="seta-esq"></i> ${c.nao.rotulo}</b><span class="prevs">${previaOpcao(S, c.nao)}</span></button>
        <button class="btn escolha-sim" data-act="lado:sim" data-hint="sim"><b>${c.sim.rotulo} <i class="pxi" data-i="play"></i></b><span class="prevs">${previaOpcao(S, c.sim)}</span></button></div>
      <div class="carta-tag"><span class="tag">${c.conceito}</span> <span style="color:#fff;text-shadow:1px 1px 0 #1a1220">${ct.nome}</span></div>
      <p class="dica">${S.up.med ? '<i class="pxi" data-i="tendencia"></i> Com Medição você vê o número exato de cada efeito.' : S.up.gpr ? '<i class="pxi" data-i="lupa"></i> Com GPR você vê a intensidade (duas setas = efeito forte). Medição mostra o número.' : '<i class="pxi" data-i="cadeado"></i> Sem processo você só vê se sobe ou cai. GPR mostra a força; Medição, o número.'} Algumas escolhas ainda cobram a conta dias depois.</p></div>`;
  }
  function telaResultado(S) {
    const { c, op, d } = S.resultado, ct = CONCEITOS[c.conceito];
    return `<div class="quadro"><div class="fase-num">${Jogo.rotulo(S.semana).toUpperCase()} · ${c.titulo.toUpperCase()}</div>
      <h3>Você escolheu: "${op.rotulo}"</h3><p>${op.res || ''}</p>${UI.fmtDeltas(d)}
      <div class="licao">${Pixel.tag('helio')}<div><b><i class="pxi" data-i="lampada"></i> ${ct.nome}</b> <small>${ct.ref}</small><br>${op.licao || c.licao}</div></div>
      <button class="btn primario cheio" data-act="fechar">Fechar os ${Jogo.rotulo(S.semana).toLowerCase()} →</button></div>`;
  }
  function telaRelatorio(S) {
    const r = S.relatorio, pr = r.prod, N = Jogo.CFG.SEMANAS;
    const prodTxt = S.up.med
      ? `<div class="linha-rel"><b><i class="pxi" data-i="foguete"></i> Entrega nestes ${Jogo.nDias()}: +${UI.r1(pr.ganho)}%</b></div>
         <div class="quebra"><span>Capacidade da equipe: ${UI.r1(pr.bruta)}</span><span class="ruim">− requisitos pouco claros: ${UI.r1(pr.perdaReq)}</span><span class="ruim">− retrabalho (${pr.retr}%): ${UI.r1(pr.perdaRetr)}</span></div>`
      : `<div class="linha-rel"><b><i class="pxi" data-i="foguete"></i> Entrega nestes ${Jogo.nDias()}: ≈ +${Math.round(pr.ganho)}%</b></div><p class="sutil"><i class="pxi" data-i="cadeado"></i> Sem Medição (MED) você não sabe quanto foi perdido com retrabalho e requisitos confusos.</p>`;
    const cliTxt = S.up.gpr
      ? `<div class="linha-rel"><i class="pxi" data-i="pessoas"></i> O plano previa ≈${Math.round(r.cliente.esperado)}% até agora; você está em ${Math.round(S.progresso)}%. ${r.cliente.dc < 0 ? 'A diretoria está preocupada.' : 'A diretoria está tranquila.'}</div>`
      : `<div class="linha-rel"><i class="pxi" data-i="pessoas"></i> ${r.cliente.dc < 0 ? 'A diretoria acha que o projeto está atrasado.' : 'A diretoria parece satisfeita com o ritmo.'}</div>`;
    const tard = r.tardias.map(t => `<div class="tardia ${t.bom ? 'bom' : 'ruim'}"><b><i class="pxi" data-i="relogio"></i> Consequência tardia:</b> ${t.msg}${UI.fmtDeltas(t.d)}
      <div class="origem">${S.up.req ? `<i class="pxi" data-i="volta"></i> Origem (rastreabilidade): ${Jogo.rotulo(t.origem.semana).toLowerCase()} — "${t.origem.titulo}" → ${t.origem.escolha}` : '<i class="pxi" data-i="volta"></i> Origem: ??? <span class="sutil">(sem rastreabilidade você não sabe de onde isso veio)</span>'}</div></div>`).join('');
    const ultima = S.semana === N, fimFase = Jogo.CFG.FIM_FASE.includes(S.semana);
    Tutor.dizer('relatorio', `O relatório dos últimos ${Jogo.nDias()}. Sem Medição tudo é aproximado e as consequências chegam sem origem. A Loja de Maturidade muda isso.`);
    return `<div class="quadro"><h2><i class="pxi" data-i="grafico"></i> Relatório · ${Jogo.rotulo(r.sem).toLowerCase()}</h2>${prodTxt}${cliTxt}${tard}
      ${r.alertas.length ? `<ul class="alertas">${r.alertas.map(a => `<li>${a}</li>`).join('')}</ul>` : ''}
      ${fimFase && !Jogo.lojaLiberada() ? `<p class="sutil"><i class="pxi" data-i="cadeado"></i> A Loja de Maturidade vai abrir só a seção <b>Nível G</b>: ela exige ${Jogo.CFG.MED_LOJA} ponto de Medição nesta rodada e o nível MPS G.</p>` : ''}
      <button class="btn primario cheio" data-act="proxima">${ultima ? '<i class="pxi" data-i="carrinho"></i> Chegou a Black Friday! →' : fimFase ? '<i class="pxi" data-i="estrela"></i> Fim da fase: Loja de Maturidade →' : 'Próximos dias →'}</button></div>`;
  }

  const TELAS = { evento: telaEvento, acoes: telaAcoes, intro: telaAcoes, loja: telaAcoes, carta: telaCarta, resultado: telaResultado, relatorio: telaRelatorio };

  // Só redesenha quando algo visível do palco mudou (evita reiniciar a fala digitada).
  function renderPalco() {
    const S = Jogo.S, tela = TELAS[S.etapa];
    const chave = [S.etapa, S.semana, S.acoesSemana.length, S.pa, !!S.banner].join('|');
    if (chave === chaveAtual) return;
    chaveAtual = chave;
    $('#palco').innerHTML = tela ? tela(S) : '';
  }
  function reiniciarPalco() { chaveAtual = ''; }

  // Arrastar a carta: vermelho à esquerda, verde à direita. A cor só indica o LADO,
  // não a qualidade da escolha: as consequências só aparecem depois.
  const LIMIAR = 40, SOLTAR = 110;
  function pintar(el, dx) {
    const lado = dx > LIMIAR ? 'sim' : dx < -LIMIAR ? 'nao' : '';
    const forca = Math.min(1, Math.abs(dx) / SOLTAR).toFixed(2);
    el.style.transform = `translateX(${dx}px) rotate(${dx / 16}deg)`;
    el.style.setProperty('--forca', forca);
    el.dataset.dir = dx > 0 ? 'sim' : dx < 0 ? 'nao' : '';
    el.classList.toggle('pronta', Math.abs(dx) >= SOLTAR);
    const cena = el.closest('.cena');
    if (cena) { cena.style.setProperty('--forca', forca); cena.dataset.dir = el.dataset.dir; }
    if ((el.dataset.lado || '') !== lado) {
      el.dataset.lado = lado;
      if (lado) { UI.mostrarHint(lado); Som.clique(); } else UI.limparHint();
    }
  }
  function lancar(el, lado) {
    const s = lado === 'sim' ? 1 : -1;
    el.classList.remove('arrastando');
    pintar(el, s * SOLTAR);
    el.classList.add('lancada');
    requestAnimationFrame(() => { el.style.transform = `translateX(${s * 800}px) rotate(${s * 30}deg)`; el.style.opacity = 0; });
    setTimeout(() => { UI.limparHint(); UI.escolher(lado); }, 300);
  }
  function ativarSwipe() {
    const el = $('#carta'); if (!el || el.classList.contains('evento')) return;
    let x0 = null, dx = 0;
    el.addEventListener('pointerdown', (e) => { if (el.classList.contains('lancada')) return; x0 = e.clientX; dx = 0; el.setPointerCapture(e.pointerId); el.classList.add('arrastando'); el.style.animation = 'none'; });
    el.addEventListener('pointermove', (e) => { if (x0 === null) return; dx = e.clientX - x0; pintar(el, dx); });
    const fim = () => {
      if (x0 === null) return;
      el.classList.remove('arrastando');
      if (Math.abs(dx) > SOLTAR) lancar(el, dx > 0 ? 'sim' : 'nao');
      else { pintar(el, 0); el.style.transform = ''; }
      x0 = null; dx = 0;
    };
    el.addEventListener('pointerup', fim); el.addEventListener('pointercancel', fim);
  }
  // Teclado (setas): a carta também sai voando com a cor do lado.
  function lancarCarta(lado) {
    const el = $('#carta');
    if (!el || el.classList.contains('evento')) return false;
    if (!el.classList.contains('lancada')) { el.style.animation = 'none'; lancar(el, lado); }
    return true;
  }

  return { renderPalco, reiniciarPalco, lancarCarta };
})());
