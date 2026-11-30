'use strict';
/* =========================================================
   UI · Telas e janelas: menu principal, introdução de fase,
   loja de maturidade, seleção de pessoa, ajuda, pausa,
   créditos, Black Friday e tela final.
   ========================================================= */
Object.assign(UI, (() => {
  const $ = UI.$;

  function abrirModal(html, classe = '') {
    const box = $('#modal-box');
    box.className = 'modal-box ' + classe; box.innerHTML = html;
    $('#modal').classList.remove('oculto'); box.scrollTop = 0;
    Pixel.animar();
  }
  const fecharModal = () => $('#modal').classList.add('oculto');
  const modalAberto = () => !$('#modal').classList.contains('oculto');

  function abrirIntroFase() {
    const n = Jogo.S.fase, f = FASES[n];
    Pixel.Cenario.definirFase(n); Musica.tocar('fase' + n); Som.sino();
    abrirModal(`<div class="intro-fase linhas"><div class="ep-num">EPISÓDIO ${n}</div><div class="fase-num">${f.semanas.toUpperCase()}</div><h2 class="px-titulo">${f.nome.toUpperCase()}</h2>
      <div class="narrador">${Pixel.tag('helio')}<div class="balao"><b class="b-tit">Hélio, consultor</b><p class="fala" id="intro-fala"></p></div></div>
      <div class="modal-acoes"><button class="btn primario grande" data-act="intro-ok">Começar a fase →</button></div></div>`);
    setTimeout(() => FX.digitar($('#intro-fala'), f.texto, 'helio'), 250);
  }

  function desenharLoja() {
    const S = Jogo.S, n = Jogo.nivelAtual();
    const desc = { 'Nível G': 'MR-MPS-SW · nível G (Parcialmente Gerenciado): GPR + REQ', 'Nível F': 'MR-MPS-SW · nível F (Gerenciado) — versão simplificada: exige o nível G', 'Pessoas': 'Práticas de gestão de pessoas (MR-MPS-RH)' };
    // A seção do nível G está sempre aberta (é onde o G se conquista). As outras exigem
    // ter medido nesta rodada e já estar no nível G.
    const liberada = Jogo.lojaLiberada(), mediu = S.medRodada >= Jogo.CFG.MED_LOJA, temG = n !== '—';
    const item = (ok, txt) => `<li class="${ok ? 'feita' : 'falta'}"><i class="pxi" data-i="${ok ? 'check' : 'xis'}"></i> ${txt}</li>`;
    const trava = `<div class="loja-trava"><b><i class="pxi" data-i="cadeado"></i> Seção trancada</b>
      <ul>${item(mediu, `Pelo menos ${Jogo.CFG.MED_LOJA} ponto de Medição na rodada — ${mediu ? `você mediu ${Math.round(S.medRodada)}` : `nenhuma medida foi coletada nestes ${Jogo.nDias()}`}`)}
      ${item(temG, `Nível MR-MPS-SW G — ${temG ? `você está no nível ${n}` : 'implante GPR + REQ na seção acima'}`)}</ul>
      <small>Sem medir, não há dado para decidir onde investir o processo. É assim no MPS.BR também.</small></div>`;
    const scroll = modalAberto() ? $('#modal-box').scrollTop : 0;
    abrirModal(`<h2><i class="pxi" data-i="estrela"></i> Loja de Maturidade <small>fim da fase ${S.fase}</small></h2>
      <p>Boas práticas renderam <b>Pontos de Maturidade</b>. Gaste-os para implantar processos que valem pelo resto do projeto.</p>
      <div class="loja-topo"><div class="pm-grande"><i class="pxi" data-i="estrela"></i> ${S.pm} PM</div><div>Nível de maturidade: <b class="nivel-${n}">${n === '—' ? 'nenhum (voando às cegas)' : n}</b></div></div>
      ${Object.keys(desc).map(g => `<h3 class="loja-grupo">${g} <small>${desc[g]}</small></h3>${g === Jogo.GRUPO_LIVRE || liberada ? '' : trava}<div class="loja-grid">${UPGRADES.filter(u => u.grupo === g).map(u => {
        const comprado = S.up[u.id], travado = Jogo.grupoTravado(u), bloqueado = travado || (u.requer && !u.requer.every(r => S.up[r])), pode = Jogo.podeComprar(u);
        return `<div class="up ${comprado ? 'comprado' : ''} ${bloqueado ? 'bloqueado' : ''}">
          <div class="up-topo"><b>${u.nome}</b><span class="tag">${u.conceito}</span></div>
          <div class="up-desc">${u.desc}</div><div class="up-ef">${u.efeito}</div>
          ${comprado ? '<div class="up-ok"><i class="pxi" data-i="check"></i> Implantado</div>'
            : travado ? '<div class="up-lock"><i class="pxi" data-i="cadeado"></i> Seção trancada (veja os requisitos acima)</div>'
            : bloqueado ? '<div class="up-lock"><i class="pxi" data-i="cadeado"></i> Requer o nível G (GPR + REQ)</div>'
            : `<button class="btn ${pode ? 'primario' : ''}" data-act="comprar:${u.id}" ${pode ? '' : 'disabled'}>Implantar · <i class="pxi" data-i="estrela"></i> ${u.custo}</button>`}
        </div>`; }).join('')}</div>`).join('')}
      <div class="modal-acoes"><button class="btn primario grande" data-act="loja-ok">Continuar para a fase ${S.fase + 1} →</button></div>`, 'larga');
    $('#modal-box').scrollTop = scroll;
  }
  function abrirLoja() {
    desenharLoja();
    Tutor.dizer('loja', 'Aqui boa prática vira processo, e vale até o fim. O nível G (GPR + REQ) acaba com o voo às cegas. As outras seções pedem o G e 1 ponto de Medição na rodada.');
  }

  const membroBtn = (act, m, extra = '') => `<button class="btn membro-btn" data-act="${act}">${Pixel.tag(m.id)}<span><b>${m.nome}</b><small>${m.papel} · estresse ${Math.round(m.stress)}${extra}</small></span></button>`;
  // Passo 1: quem é o alvo da ação. Ações com par (treinar substituto) seguem para o passo 2.
  function abrirSeletor(a) {
    const titulo = a.alvo2 ? 'Quem vai ensinar (a área que ficará coberta):' : 'Escolha quem:';
    abrirModal(`<h2>${a.icone} ${a.nome}</h2><p>${a.desc()}</p><p><b>${titulo}</b></p>
      <div class="seletor">${Jogo.alvosAcao(a).map(m => membroBtn(`alvo:${a.id}:${m.id}`, m, a.alvo2 ? ` · ${m.modulo}` : '')).join('')}</div>
      <div class="modal-acoes"><button class="btn" data-act="fechar-modal">Cancelar</button></div>`);
  }
  // Passo 2: quem da equipe aprende a cobrir. As duas pessoas entregam menos na rodada.
  function abrirSeletor2(a, alvoId) {
    const m = Jogo.byId(alvoId), cands = Jogo.alvos2Acao(a, m);
    abrirModal(`<h2>${a.icone} ${a.nome}</h2>
      <p><b>${m.nome}</b> vai ensinar ${m.modulo}. <b>Quem da equipe vai aprender?</b></p>
      <p class="sutil"><i class="pxi" data-i="info"></i> Nestes ${Jogo.nDias()} as duas pessoas ficam divididas entre o projeto e o treinamento, então as duas entregam menos. O ganho aparece depois: se ${m.nome} faltar ou sair, quem aprendeu cobre ${Math.round(Jogo.cobertura() * 100)}% do trabalho.</p>
      <div class="seletor">${cands.map(x => membroBtn(`alvo2:${a.id}:${m.id}:${x.id}`, x, x.backup ? ` · já cobre ${Jogo.byId(x.backup).nome}` : '')).join('')}</div>
      <div class="modal-acoes"><button class="btn" data-act="acao:${a.id}">← Voltar</button><button class="btn" data-act="fechar-modal">Cancelar</button></div>`);
  }

  function abrirAjuda() {
    const C = Jogo.CFG;
    abrirModal(`<h2><i class="pxi" data-i="ajuda"></i> Como jogar</h2>
    <p>Você gerencia o projeto do novo app da <b>Casas X</b>. Faltam ${C.DIAS} dias úteis (5 semanas de 6 dias) para a Black Friday. Cada rodada cobre ${C.DIAS_RODADA} dias e tem 4 etapas:</p>
    <div class="caixa"><b><i class="pxi" data-i="raio"></i> 1. Imprevisto</b> — pode acontecer algo (atestado, demissão, bug...). A chance depende do estado da equipe e do projeto.</div>
    <div class="caixa"><b><i class="pxi" data-i="ferramentas"></i> 2. Ações</b> — você tem ${C.PONTOS_ACAO} pontos: refinar requisitos, revisar código, documentar, treinar um substituto (duas pessoas da equipe, que entregam menos nesses ${Jogo.nDias()}), dar folga, pagar um happy hour para o time, hora extra, contratar...</div>
    <div class="caixa"><b><i class="pxi" data-i="carta"></i> 3. Decisão</b> — um personagem pede algo. Arraste a carta para a esquerda ou direita (ou use os botões). Algumas escolhas só cobram a conta dias depois!</div>
    <div class="caixa"><b><i class="pxi" data-i="grafico"></i> 4. Relatório</b> — a equipe produz conforme sua capacidade, a clareza dos requisitos e o retrabalho.</div>
    <p>Boas práticas rendem <b><i class="pxi" data-i="estrela"></i> Pontos de Maturidade</b>. Ao fim das fases 1 e 2 você implanta processos do <b>MR-MPS-SW</b> (níveis G e F) e práticas de gestão de pessoas, que mudam as regras do jogo.</p>
    <div class="caixa"><b><i class="pxi" data-i="tendencia"></i> Medição</b> — ações e decisões que coletam dados sobem o seu <b>nível de Medição</b>. É ele que revela a <b>Qualidade</b>: abaixo de ${C.MED_FAIXAS[0]} você não vê nada, a partir de ${C.MED_FAIXAS[0]} vê em palavras, de ${C.MED_FAIXAS[1]} por aproximação e de ${C.MED_FAIXAS[2]} o número exato com o retrabalho. Rodada sem medir, o nível cai.</div>
    <div class="caixa"><b><i class="pxi" data-i="cadeado"></i> Loja de Maturidade</b> — a seção <b>Nível G</b> está sempre aberta. As seções <b>Nível F</b> e <b>Pessoas</b> exigem ${C.MED_LOJA} ponto de Medição na rodada <i>e</i> já estar no nível G.</div>
    <div class="caixa"><b><i class="pxi" data-i="volta"></i> Mudou de ideia?</b> — enquanto estiver na etapa de ações, cada ação já feita tem um botão <b>Trocar</b>: ele desfaz a ação e devolve o ponto. Depois de ir para a decisão, não dá mais.</div>
    <p><b><i class="pxi" data-i="trofeu"></i> Vitória:</b> chegar à Black Friday com ≥ ${C.META_ENTREGA}% de entrega e qualidade efetiva ≥ ${C.META_QUALIDADE}.<br>
    <b><i class="pxi" data-i="caveira"></i> Derrota:</b> moral, cliente, verba ou qualidade chegam a zero, ou o app cai no dia D.</p>
    <p class="sutil">Atalhos: ← e → escolhem na carta · Enter avança · Esc abre o menu.</p>
    <div class="modal-acoes"><button class="btn primario" data-act="fechar-modal">Entendi!</button></div>`);
  }
  function abrirCreditos() {
    abrirModal(`<h2><i class="pxi" data-i="estrela"></i> Créditos</h2><div class="creditos-lista">
    <p><b>Sprint de Fogo: Deploy ou Morra</b> — jogo original desenvolvido pelo grupo para a disciplina Qualidade de Software: Normas, Modelos e Melhoria Contínua.</p>
    <p><i class="pxi" data-i="brilho"></i> <b>Arte:</b> personagens, ícones, cenário e fogo em pixel art <b>gerados por código</b> (js/motor/pixel.js). Nenhuma imagem externa.</p>
    <p><i class="pxi" data-i="nota"></i> <b>Música e sons:</b> trilha original e efeitos sintetizados em tempo real com a Web Audio API (js/motor/audio.js). Nenhum arquivo de áudio externo.</p>
    <p><i class="pxi" data-i="fonte"></i> <b>Fontes:</b> Fredoka e Press Start 2P — Google Fonts (SIL Open Font License).</p>
    <p><i class="pxi" data-i="predio"></i> Empresa, personagens e situações são fictícios.</p>
    <p><i class="pxi" data-i="livros"></i> Conceitos: SOFTEX — Guia Geral MPS de Software e MPS de RH; ISO/IEC/IEEE 12207.</p></div>
    <div class="modal-acoes"><button class="btn primario" data-act="fechar-modal">Fechar</button></div>`);
  }
  function abrirPausa() {
    const ic = (i) => `<i class="pxi" data-i="${i}"></i>`;
    abrirModal(`<div class="intro-fase"><h2 class="px-titulo">PAUSA</h2>
      <div class="menu-botoes">
      <button class="btn grande primario" data-act="fechar-modal">${ic('play')}<span>Continuar</span></button>
      <button class="btn grande" data-act="ajuda">${ic('ajuda')}<span>Como jogar</span></button>
      <button class="btn grande" data-act="musicas">${ic('nota')}<span>Sala de música</span></button>
      <label class="volume">${ic('nota')}<span>Música</span><input type="range" min="0" max="100" value="${Math.round(Som.volMus * 100)}" data-vol="mus"></label>
      <label class="volume">${ic('som')}<span>Efeitos</span><input type="range" min="0" max="100" value="${Math.round(Som.volSfx * 100)}" data-vol="sfx"></label>
      <button class="btn grande" data-act="musica">${ic('nota')}<span>Música: ${Musica.on ? 'ligada' : 'desligada'}</span></button>
      <button class="btn grande" data-act="som">${ic(Som.on ? 'som' : 'mudo')}<span>Efeitos: ${Som.on ? 'ligados' : 'desligados'}</span></button>
      <button class="btn grande" data-act="dicas">${ic('dica')}<span>Dicas do Hélio: ${Tutor.desligado ? 'desligadas' : 'ligadas'}</span></button>
      <button class="btn grande" data-act="cenas">${ic('cena')}<span>Cenas e diálogos: ${UI.cenas ? 'ligadas' : 'desligadas'}</span></button>
      <button class="btn grande" data-act="voltar-menu">${ic('casa')}<span>Voltar ao menu</span></button></div></div>`);
  }

  // Sala de música: ouvir cada faixa da trilha separadamente
  const FAIXAS_INFO = [
    ['menu', '<i class="pxi" data-i="casa"></i> Tema do menu', 'Abertura animada, 128 BPM, Dó maior. Timbre 16/32 bits.'],
    ['fase1', '<i class="pxi" data-i="sol"></i> Fase 1 — Descoberta', 'Calma e lo-fi, 92 BPM. O projeto ainda está começando.'],
    ['fase2', '<i class="pxi" data-i="porsol"></i> Fase 2 — Construção', 'Mais tensa, 118 BPM, Ré menor. A pressão aumenta.'],
    ['fase3', '<i class="pxi" data-i="lua"></i> Fase 3 — Go-live', 'Acelerada, 148 BPM, Mi menor. A Black Friday está chegando.'],
    ['climax', '<i class="pxi" data-i="fogo"></i> Reta final (8 bits)', 'Clímax estilo abertura de J-rock: 176 BPM, Fá# menor, onda quadrada com eco. Toca nos últimos dias e na contagem da Black Friday.'],
    ['noite', '<i class="pxi" data-i="lua"></i> Prólogo — Meia-noite', 'Calma e misteriosa: piano elétrico, cordas ao fundo e o tique-taque do relógio.'],
    ['agitacao', '<i class="pxi" data-i="pessoas"></i> Prólogo — A multidão', 'Tensão crescendo: pulso grave que abre aos poucos, batida de coração, relógio acelerando e riser.'],
    ['queda', '<i class="pxi" data-i="explosao"></i> Prólogo — O sistema cai', 'Impacto grave, drone dissonante e sirene distante. Sem batida: só o silêncio pesado da queda.'],
    ['tensao', '<i class="pxi" data-i="raiva"></i> Prólogo — A reunião', 'Ostinato de cordas graves em Ré menor, com pulso de coração.'],
    ['esperanca', '<i class="pxi" data-i="porsol"></i> Prólogo — Esperança', 'Cordas quentes e piano elétrico melódico, enquanto o Hélio apresenta o desafio.'],
    ['titulo', '<i class="pxi" data-i="tambor"></i> Prólogo — 30 dias', 'Tema de abertura: tambores crescendo, metais e cordas épicas.'],
    ['melancolia', '<i class="pxi" data-i="vela"></i> Drama — Melancolia', 'Piano lento e esparso em Ré menor, cordas graves e chuva baixinha. Toca em acidentes, despedidas e no luto.'],
    ['tempestade', '<i class="pxi" data-i="tempestade"></i> Drama — Tempestade', 'Drone grave, chuva contínua, trovões ao longe e cordas em trêmolo. O El Niño chegou.'],
    ['conflito', '<i class="pxi" data-i="punho"></i> Drama — Conflito', 'Tambores secos, baixo em ostinato e metais cortantes, para quando a paciência acaba.'],
  ];
  function abrirSalaMusica() {
    abrirModal(`<h2><i class="pxi" data-i="nota"></i> Sala de música</h2><p>Todas as músicas foram compostas para o jogo e são geradas em tempo real pelo navegador. Clique para ouvir.</p>
      <div class="seletor">${FAIXAS_INFO.map(([id, nome, desc]) => `<button class="btn membro-btn ${Musica.atual === id ? 'primario' : ''}" data-act="ouvir:${id}"><span style="font-size:26px">${Musica.atual === id ? '<i class="pxi" data-i="som"></i>' : '<i class="pxi" data-i="play"></i>'}</span><span><b>${nome}</b><small>${desc}</small></span></button>`).join('')}</div>
      <div class="modal-acoes"><button class="btn" data-act="parar-musica"><i class="pxi" data-i="parar"></i> Parar</button><button class="btn primario" data-act="sair-sala">Fechar</button></div>`);
  }

  function abrirLancamento() {
    const S = Jogo.S, C = Jogo.CFG, L = S.lanc;
    Pixel.Cenario.definirSemanas(0); Musica.tocar('climax');
    const linhas = [`<i class="pxi" data-i="foguete"></i> Entrega do escopo: <b>${Math.round(S.progresso)}%</b> (meta: ${C.META_ENTREGA}%)`, `<i class="pxi" data-i="escudo"></i> Qualidade do produto: <b>${Math.round(S.qualidade)}</b>`,
      ...L.ajustes.map(a => `${a.v > 0 ? '<i class="pxi" data-i="check"></i>' : '<i class="pxi" data-i="xis"></i>'} ${a.txt} (${a.v > 0 ? '+' : ''}${a.v})`),
      `<i class="pxi" data-i="balanca"></i> Qualidade efetiva no dia D: <b>${Math.round(L.qEfetiva)}</b> (mínimo: ${C.META_QUALIDADE})`];
    const t0 = 3.2;
    abrirModal(`<div class="bf"><div class="bf-relogio" id="bf-relogio">23:59:57</div><h2><i class="pxi" data-i="carrinho"></i> BLACK FRIDAY</h2>
      <p class="sutil">Os acessos sobem 40 vezes em poucos segundos. É agora que o processo mostra o valor que tem.</p>
      <ul class="seq">${linhas.map((l, i) => `<li style="animation-delay:${t0 + 0.7 * i}s">${l}</li>`).join('')}</ul>
      <button class="btn primario grande seq-item" style="animation-delay:${t0 + 0.7 * linhas.length + 0.4}s" data-act="ver-final">Ver o resultado →</button></div>`);
    let s = 57; Som.tique();
    const id = setInterval(() => {
      s++; const el = $('#bf-relogio'); if (!el) { clearInterval(id); return; }
      if (s < 60) { el.textContent = '23:59:' + s; Som.tique(); return; }
      clearInterval(id); el.textContent = '00:00:00'; el.classList.add('zero');
      Som.alerta(); FX.tremer(true); Pixel.Cenario.flash('255,63,164');
      linhas.forEach((_, i) => setTimeout(() => Som.tique(), (0.2 + 0.7 * i) * 1000));
    }, 1000);
  }

  function mostrarFinal() {
    const S = Jogo.S, f = S.fim, C = Jogo.CFG;
    fecharModal(); Tutor.fechar();
    let titulo, texto, classe = f.tipo;
    if (f.motivo === 'lancamento') {
      if (f.tipo === 'vitoria') { titulo = '<i class="pxi" data-i="trofeu"></i> O APP AGUENTOU A BLACK FRIDAY!'; texto = 'Vendas recordes, zero quedas. A diretoria quer saber "qual foi o segredo". Spoiler: processo.'; }
      else if (f.tipo === 'parcial') { titulo = '<i class="pxi" data-i="sorriso"></i> LANÇOU… AOS TRANCOS'; texto = 'O app ficou no ar, mas com funcionalidades faltando e alguns sustos. Dá para melhorar no próximo ciclo.'; }
      else { titulo = '<i class="pxi" data-i="fogo"></i> O APP CAIU NA BLACK FRIDAY. DE NOVO.'; texto = 'Pouca entrega ou qualidade baixa demais para o pico de acessos. A história se repetiu.'; }
    } else { classe = 'derrota'; titulo = '<i class="pxi" data-i="caveira"></i> ' + Jogo.DERROTAS[f.motivo][0].toUpperCase(); texto = Jogo.DERROTAS[f.motivo][1]; }
    const n = Jogo.nivelAtual();
    const stats = [['<i class="pxi" data-i="foguete"></i> Entrega', Math.round(S.progresso) + '%'], ['<i class="pxi" data-i="escudo"></i> Qualidade', Math.round(S.qualidade)], ['<i class="pxi" data-i="coracao"></i> Moral', Math.round(S.moral)], ['<i class="pxi" data-i="sorriso"></i> Cliente', Math.round(S.cliente)],
      ['<i class="pxi" data-i="moeda"></i> Verba', Math.round(S.orcamento)], ['<i class="pxi" data-i="prancheta"></i> Requisitos', Math.round(S.clareza)], ['<i class="pxi" data-i="estrela"></i> PM ganhos', S.pmTotal], ['<i class="pxi" data-i="medalha"></i> Nível MPS', n === '—' ? 'nenhum' : n]];
    const conceitos = [...new Set(S.decisoes.map(d => d.conceito))];
    const elenco = S.equipe.filter(m => !m.saiu && Jogo.chegou(m)).map(m => Pixel.tag(m.id)).join('');
    $('#final').innerHTML = `<div class="final-box ${classe}">
      <div class="final-topo">${classe !== 'vitoria' ? '<canvas id="fogo-final"></canvas>' : ''}<div class="logo-mini" style="position:relative">SPRINT DE FOGO</div><h1>${titulo}</h1><div class="selo">${classe === 'vitoria' ? 'FIM' : 'CONTINUA…'}</div><p>${texto}</p>
      ${f.motivo !== 'lancamento' ? `<p class="sutil">Fim de jogo nos ${Jogo.rotulo(S.semana).toLowerCase()}.</p>` : `<p class="sutil">Qualidade efetiva no dia D: ${Math.round(S.lanc.qEfetiva)} · Entrega: ${Math.round(S.progresso)}% (metas: ${C.META_QUALIDADE} e ${C.META_ENTREGA}%)</p>`}
      <p class="sutil">Dificuldade: ${S.dif.nome}</p><div class="final-elenco">${elenco}</div></div>
      <div class="stats">${stats.map(s => `<div><span>${s[0]}</span><b>${s[1]}</b></div>`).join('')}</div>
      <div class="final-grid">
        <section><h3><i class="pxi" data-i="tendencia"></i> O que a Medição teria mostrado</h3>${UI.grafico(S.hist, 360, 150)}</section>
        <section><h3><i class="pxi" data-i="cabeca"></i> O que esta partida ensina</h3><ul class="licoes">${Jogo.licoes().map(l => `<li><span class="tag">${l[0]}</span> ${l[1]}</li>`).join('')}</ul></section>
      </div>
      <section><h3><i class="pxi" data-i="relogio"></i> Relatório de causas — consequências tardias</h3>
        ${S.tardias.length ? `<ul class="causas">${S.tardias.map(t => `<li class="${t.bom ? 'bom' : 'ruim'}"><b>${Jogo.rotulo(t.ocorreu)}:</b> ${t.msg}<br><small><i class="pxi" data-i="volta"></i> Causa: ${Jogo.rotulo(t.origem.semana).toLowerCase()}, "${t.origem.titulo}" → ${t.origem.escolha}</small></li>`).join('')}</ul>` : '<p class="sutil">Nenhuma consequência tardia se manifestou.</p>'}
        ${S.pendentes.length ? `<p class="sutil">+ ${S.pendentes.length} consequência(s) que ainda iam acontecer.</p>` : ''}</section>
      <section><h3><i class="pxi" data-i="carta"></i> Suas decisões</h3><table class="decisoes"><tr><th>Dias</th><th>Situação</th><th>Escolha</th><th>Conceito</th></tr>
        ${S.decisoes.map(d => `<tr class="${d.boaPratica ? 'bp' : ''}"><td>${Jogo.dias(d.semana).ini}–${Jogo.dias(d.semana).fim}</td><td>${d.titulo}</td><td>${d.escolha}${d.boaPratica ? ' <i class="pxi" data-i="estrela"></i>' : ''}</td><td><span class="tag">${d.conceito}</span></td></tr>`).join('')}</table>
        <p class="sutil"><i class="pxi" data-i="estrela"></i> = boa prática de processo. Processos implantados: ${Object.keys(S.up).map(k => UPGRADES.find(u => u.id === k).nome).join(', ') || 'nenhum'}.</p></section>
      <section><h3><i class="pxi" data-i="livros"></i> Conceitos que apareceram</h3><div class="conceitos">${conceitos.map(k => `<span><span class="tag">${k}</span> ${CONCEITOS[k].nome} <small>(${CONCEITOS[k].ref})</small></span>`).join('')}</div></section>
      <section class="creditos"><h3>Créditos</h3><p>Jogo original do grupo para a disciplina Qualidade de Software: Normas, Modelos e Melhoria Contínua. Empresa e personagens fictícios.
        Pixel art, música e sons gerados por código (Canvas e Web Audio API). Fontes: Fredoka e Press Start 2P (Google Fonts, SIL OFL).</p></section>
      <div class="modal-acoes"><button class="btn primario grande" data-act="reiniciar"><i class="pxi" data-i="ciclo"></i> Jogar de novo</button><button class="btn grande" data-act="voltar-menu"><i class="pxi" data-i="casa"></i> Menu</button></div></div>`;
    $('#final').classList.remove('oculto'); $('#final').scrollTop = 0;
    const fc = $('#fogo-final'); if (fc) Pixel.criarFogo(fc, 120, 40);
    Pixel.animar();
  }

  function mostrarMenu() {
    fecharModal(); Tutor.fechar();
    $('#final').classList.add('oculto'); $('#menu').classList.remove('oculto'); $('#app').classList.add('oculto');
    Pixel.Cenario.definirFase(0); Pixel.Cenario.definirSemanas(Jogo.CFG.DIAS);
    if (Som.ctx) Musica.tocar('menu');
    const elenco = ['raimundo', 'marina', 'ana', 'diego', 'bruno', 'carla', 'juliana', 'helio', 'tiao'];
    const nome = (id) => (PERSONAGENS[id] || equipeInicial().find(m => m.id === id)).nome;
    $('#elenco').innerHTML = elenco.map((id, i) => `<div style="animation-delay:${i * 0.12}s"><canvas class="px" data-char="${id}" width="32" height="32" style="background:${UI.fundo(id)}"></canvas><small>${nome(id)}</small></div>`).join('');
    Pixel.animar();
    digitarMonitor();
  }
  // Monitor de status: a história do jogo contada como log de incidente, em loop.
  const LOG_MONITOR = [
    ['$ status casasx.com.br', ''],
    ['✖ Black Friday passada: 9h fora do ar', 'ruim'],
    ['✖ requisitos documentados: 0', 'ruim'],
    ['✖ quem sabe mexer nos pagamentos: só a Ana', 'ruim'],
    ['✖ versão em produção: ninguém sabe', 'ruim'],
    ['$ novo-projeto --prazo 30d', ''],
    ['✔ gerente de projetos contratado: você', 'bom'],
    ['… faltam 30 dias para a Black Friday', 'alerta'],
  ];
  let monitorTimer = null;
  function digitarMonitor() {
    const el = $('#monitor'); if (!el) return;
    clearTimeout(monitorTimer);
    let linha = 0, letra = 0;
    const passo = () => {
      if ($('#menu').classList.contains('oculto')) return;   // parou de mostrar o menu
      if (linha >= LOG_MONITOR.length) { monitorTimer = setTimeout(() => { linha = 0; letra = 0; passo(); }, 6000); return; }
      const [txt] = LOG_MONITOR[linha];
      letra++;
      const feitas = LOG_MONITOR.slice(0, linha).map(([t, c]) => `<span class="${c}">${t}</span>`);
      const atual = `<span class="${LOG_MONITOR[linha][1]}">${txt.slice(0, letra)}</span><i class="cursor-term">█</i>`;
      el.innerHTML = feitas.concat(atual).join('\n');
      if (letra >= txt.length) { linha++; letra = 0; monitorTimer = setTimeout(passo, txt.startsWith('$') ? 500 : 700); }
      else monitorTimer = setTimeout(passo, txt.startsWith('$') ? 55 : 22);
    };
    passo();
  }

  return { abrirModal, fecharModal, modalAberto, abrirIntroFase, abrirLoja, desenharLoja, abrirSeletor, abrirSeletor2, abrirAjuda, abrirCreditos, abrirPausa, abrirSalaMusica, abrirLancamento, mostrarFinal, mostrarMenu };
})());
