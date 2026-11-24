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
      <div class="caixa"><b>🔄 Ciclo de vida</b><br>${f.ciclo}</div>
      <div class="caixa"><b>🎯 Conceitos em jogo</b><br>${f.foco.map(k => `<span class="tag">${k}</span> ${CONCEITOS[k].nome}`).join('<br>')}</div>
      <p class="caixa">💡 ${f.dica}</p>
      <div class="modal-acoes"><button class="btn primario grande" data-act="intro-ok">Começar a fase →</button></div></div>`);
    setTimeout(() => FX.digitar($('#intro-fala'), f.texto, 'helio'), 250);
  }

  function desenharLoja() {
    const S = Jogo.S, n = Jogo.nivelAtual();
    const desc = { 'Nível G': 'MR-MPS-SW · nível G (Parcialmente Gerenciado): GPR + REQ', 'Nível F': 'MR-MPS-SW · nível F (Gerenciado) — versão simplificada: exige o nível G', 'Pessoas': 'Práticas de gestão de pessoas (MR-MPS-RH)' };
    const scroll = modalAberto() ? $('#modal-box').scrollTop : 0;
    abrirModal(`<h2>⭐ Loja de Maturidade <small>fim da fase ${S.fase}</small></h2>
      <p>Boas práticas renderam <b>Pontos de Maturidade</b>. Gaste-os para implantar processos que valem pelo resto do projeto.</p>
      <div class="loja-topo"><div class="pm-grande">⭐ ${S.pm} PM</div><div>Nível de maturidade: <b class="nivel-${n}">${n === '—' ? 'nenhum (voando às cegas)' : n}</b></div></div>
      ${Object.keys(desc).map(g => `<h3 class="loja-grupo">${g} <small>${desc[g]}</small></h3><div class="loja-grid">${UPGRADES.filter(u => u.grupo === g).map(u => {
        const comprado = S.up[u.id], bloqueado = u.requer && !u.requer.every(r => S.up[r]), pode = Jogo.podeComprar(u);
        return `<div class="up ${comprado ? 'comprado' : ''} ${bloqueado ? 'bloqueado' : ''}">
          <div class="up-topo"><b>${u.nome}</b><span class="tag">${u.conceito}</span></div>
          <div class="up-desc">${u.desc}</div><div class="up-ef">${u.efeito}</div>
          ${comprado ? '<div class="up-ok">✔ Implantado</div>' : bloqueado ? '<div class="up-lock">🔒 Requer o nível G (GPR + REQ)</div>'
            : `<button class="btn ${pode ? 'primario' : ''}" data-act="comprar:${u.id}" ${pode ? '' : 'disabled'}>Implantar · ⭐ ${u.custo}</button>`}
        </div>`; }).join('')}</div>`).join('')}
      <div class="modal-acoes"><button class="btn primario grande" data-act="loja-ok">Continuar para a fase ${S.fase + 1} →</button></div>`, 'larga');
    $('#modal-box').scrollTop = scroll;
  }
  function abrirLoja() {
    desenharLoja();
    Tutor.dizer('loja', 'Aqui você transforma boas práticas em processo. O nível G (GPR + REQ) tira você do "voo às cegas". Processo implantado vale até o fim do jogo!');
  }

  function abrirSeletor(a) {
    abrirModal(`<h2>${a.icone} ${a.nome}</h2><p>${a.desc()}</p><p><b>Escolha quem:</b></p>
      <div class="seletor">${Jogo.alvosAcao(a).map(m => `<button class="btn membro-btn" data-act="alvo:${a.id}:${m.id}">${Pixel.tag(m.id)}<span><b>${m.nome}</b><small>${m.papel} · estresse ${Math.round(m.stress)}${a.id === 'cross' ? ` · será coberto por ${Jogo.escolherBackup(m).nome}` : ''}</small></span></button>`).join('')}</div>
      <div class="modal-acoes"><button class="btn" data-act="fechar-modal">Cancelar</button></div>`);
  }

  function abrirAjuda() {
    const C = Jogo.CFG;
    abrirModal(`<h2>❓ Como jogar</h2>
    <p>Você gerencia o projeto do novo app da <b>Casas X</b>. Faltam ${C.DIAS} dias úteis (5 semanas de 6 dias) para a Black Friday. Cada rodada cobre 2 dias e tem 4 etapas:</p>
    <div class="caixa"><b>⚡ 1. Imprevisto</b> — pode acontecer algo (atestado, demissão, bug...). A chance depende do estado da equipe e do projeto.</div>
    <div class="caixa"><b>🧰 2. Ações</b> — você tem ${C.PONTOS_ACAO} pontos: refinar requisitos, revisar código, documentar, treinar substitutos, dar folga, hora extra, contratar...</div>
    <div class="caixa"><b>🃏 3. Decisão</b> — um personagem pede algo. Arraste a carta para a esquerda ou direita (ou use os botões). Algumas escolhas só cobram a conta dias depois!</div>
    <div class="caixa"><b>📊 4. Relatório</b> — a equipe produz conforme sua capacidade, a clareza dos requisitos e o retrabalho.</div>
    <p>Boas práticas rendem <b>⭐ Pontos de Maturidade</b>. Ao fim das fases 1 e 2 você implanta processos do <b>MR-MPS-SW</b> (níveis G e F) e práticas de gestão de pessoas, que mudam as regras do jogo.</p>
    <p><b>🏆 Vitória:</b> chegar à Black Friday com ≥ ${C.META_ENTREGA}% de entrega e qualidade efetiva ≥ ${C.META_QUALIDADE}.<br>
    <b>💀 Derrota:</b> moral, cliente, verba ou qualidade chegam a zero, ou o app cai no dia D.</p>
    <p class="sutil">Atalhos: ← e → escolhem na carta · Enter avança · Esc abre o menu.</p>
    <div class="modal-acoes"><button class="btn primario" data-act="fechar-modal">Entendi!</button></div>`);
  }
  function abrirCreditos() {
    abrirModal(`<h2>⭐ Créditos</h2><div class="creditos-lista">
    <p><b>Sprint de Fogo: Deploy ou Morra</b> — jogo original desenvolvido pelo grupo para a disciplina Qualidade de Software: Normas, Modelos e Melhoria Contínua.</p>
    <p>🎨 <b>Arte:</b> personagens, ícones, cenário e fogo em pixel art <b>gerados por código</b> (js/motor/pixel.js). Nenhuma imagem externa.</p>
    <p>🎵 <b>Música e sons:</b> trilha original e efeitos sintetizados em tempo real com a Web Audio API (js/motor/audio.js). Nenhum arquivo de áudio externo.</p>
    <p>🔤 <b>Fontes:</b> Press Start 2P, Fredoka e Inter — Google Fonts (SIL Open Font License).</p>
    <p>🏢 Empresa, personagens e situações são fictícios.</p>
    <p>📚 Conceitos: SOFTEX — Guia Geral MPS de Software e MPS de RH; ISO/IEC/IEEE 12207.</p></div>
    <div class="modal-acoes"><button class="btn primario" data-act="fechar-modal">Fechar</button></div>`);
  }
  function abrirPausa() {
    abrirModal(`<div class="intro-fase"><h2 class="px-titulo">PAUSA</h2>
      <div class="menu-botoes"><button class="btn grande primario" data-act="fechar-modal">▶ Continuar</button>
      <button class="btn grande" data-act="ajuda">❓ Como jogar</button>
      <button class="btn grande" data-act="musicas">🎵 Sala de música</button>
      <label class="volume"><span>♫ Música</span><input type="range" min="0" max="100" value="${Math.round(Som.volMus * 100)}" data-vol="mus"></label>
      <label class="volume"><span>🔊 Efeitos</span><input type="range" min="0" max="100" value="${Math.round(Som.volSfx * 100)}" data-vol="sfx"></label>
      <button class="btn grande" data-act="musica">♫ Música: ${Musica.on ? 'ligada' : 'desligada'}</button>
      <button class="btn grande" data-act="som">🔊 Efeitos: ${Som.on ? 'ligados' : 'desligados'}</button>
      <button class="btn grande" data-act="dicas">💬 Dicas do Hélio: ${Tutor.desligado ? 'desligadas' : 'ligadas'}</button>
      <button class="btn grande" data-act="cenas">🎬 Cenas e diálogos: ${UI.cenas ? 'ligadas' : 'desligadas'}</button>
      <button class="btn grande" data-act="voltar-menu">🏠 Voltar ao menu</button></div></div>`);
  }

  // Sala de música: ouvir cada faixa da trilha separadamente
  const FAIXAS_INFO = [
    ['menu', '🏠 Tema do menu', 'Abertura animada, 128 BPM, Dó maior. Timbre 16/32 bits.'],
    ['fase1', '☀️ Fase 1 — Descoberta', 'Calma e lo-fi, 92 BPM. O projeto ainda está começando.'],
    ['fase2', '🌇 Fase 2 — Construção', 'Mais tensa, 118 BPM, Ré menor. A pressão aumenta.'],
    ['fase3', '🌃 Fase 3 — Go-live', 'Acelerada, 148 BPM, Mi menor. A Black Friday está chegando.'],
    ['climax', '🔥 Reta final (8 bits)', 'Clímax estilo abertura de J-rock: 176 BPM, Fá# menor, onda quadrada com eco. Toca nos últimos dias e na contagem da Black Friday.'],
    ['noite', '🌙 Prólogo — Meia-noite', 'Calma e misteriosa: piano elétrico, cordas ao fundo e o tique-taque do relógio.'],
    ['agitacao', '👥 Prólogo — A multidão', 'Tensão crescendo: pulso grave que abre aos poucos, batida de coração, relógio acelerando e riser.'],
    ['queda', '💥 Prólogo — O sistema cai', 'Impacto grave, drone dissonante e sirene distante. Sem batida: só o silêncio pesado da queda.'],
    ['tensao', '😠 Prólogo — A reunião', 'Ostinato de cordas graves em Ré menor, com pulso de coração.'],
    ['esperanca', '🌅 Prólogo — Esperança', 'Cordas quentes e piano elétrico melódico, enquanto o Hélio apresenta o desafio.'],
    ['titulo', '🥁 Prólogo — 30 dias', 'Tema de abertura: tambores crescendo, metais e cordas épicas.'],
    ['melancolia', '🕯️ Drama — Melancolia', 'Piano lento e esparso em Ré menor, cordas graves e chuva baixinha. Toca em acidentes, despedidas e no luto.'],
    ['tempestade', '⛈️ Drama — Tempestade', 'Drone grave, chuva contínua, trovões ao longe e cordas em trêmolo. O El Niño chegou.'],
    ['conflito', '🥊 Drama — Conflito', 'Tambores secos, baixo em ostinato e metais cortantes, para quando a paciência acaba.'],
  ];
  function abrirSalaMusica() {
    abrirModal(`<h2>🎵 Sala de música</h2><p>Todas as músicas foram compostas para o jogo e são geradas em tempo real pelo navegador. Clique para ouvir.</p>
      <div class="seletor">${FAIXAS_INFO.map(([id, nome, desc]) => `<button class="btn membro-btn ${Musica.atual === id ? 'primario' : ''}" data-act="ouvir:${id}"><span style="font-size:26px">${Musica.atual === id ? '🔊' : '▶'}</span><span><b>${nome}</b><small>${desc}</small></span></button>`).join('')}</div>
      <div class="modal-acoes"><button class="btn" data-act="parar-musica">⏹ Parar</button><button class="btn primario" data-act="sair-sala">Fechar</button></div>`);
  }

  function abrirLancamento() {
    const S = Jogo.S, C = Jogo.CFG, L = S.lanc;
    Pixel.Cenario.definirSemanas(0); Musica.tocar('climax');
    const linhas = [`🚀 Entrega do escopo: <b>${Math.round(S.progresso)}%</b> (meta: ${C.META_ENTREGA}%)`, `🛡️ Qualidade do produto: <b>${Math.round(S.qualidade)}</b>`,
      ...L.ajustes.map(a => `${a.v > 0 ? '✅' : '❌'} ${a.txt} (${a.v > 0 ? '+' : ''}${a.v})`),
      `⚖️ Qualidade efetiva no dia D: <b>${Math.round(L.qEfetiva)}</b> (mínimo: ${C.META_QUALIDADE})`];
    const t0 = 3.2;
    abrirModal(`<div class="bf"><div class="bf-relogio" id="bf-relogio">23:59:57</div><h2>🛒 BLACK FRIDAY</h2>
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
      if (f.tipo === 'vitoria') { titulo = '🏆 O APP AGUENTOU A BLACK FRIDAY!'; texto = 'Vendas recordes, zero quedas. A diretoria quer saber "qual foi o segredo". Spoiler: processo.'; }
      else if (f.tipo === 'parcial') { titulo = '😅 LANÇOU… AOS TRANCOS'; texto = 'O app ficou no ar, mas com funcionalidades faltando e alguns sustos. Dá para melhorar no próximo ciclo.'; }
      else { titulo = '🔥 O APP CAIU NA BLACK FRIDAY. DE NOVO.'; texto = 'Pouca entrega ou qualidade baixa demais para o pico de acessos. A história se repetiu.'; }
    } else { classe = 'derrota'; titulo = '💀 ' + Jogo.DERROTAS[f.motivo][0].toUpperCase(); texto = Jogo.DERROTAS[f.motivo][1]; }
    const n = Jogo.nivelAtual();
    const stats = [['🚀 Entrega', Math.round(S.progresso) + '%'], ['🛡️ Qualidade', Math.round(S.qualidade)], ['❤️ Moral', Math.round(S.moral)], ['😊 Cliente', Math.round(S.cliente)],
      ['🪙 Verba', Math.round(S.orcamento)], ['📋 Requisitos', Math.round(S.clareza)], ['⭐ PM ganhos', S.pmTotal], ['🏅 Nível MPS', n === '—' ? 'nenhum' : n]];
    const conceitos = [...new Set(S.decisoes.map(d => d.conceito))];
    const elenco = S.equipe.filter(m => !m.saiu && Jogo.chegou(m)).map(m => Pixel.tag(m.id)).join('');
    $('#final').innerHTML = `<div class="final-box ${classe}">
      <div class="final-topo">${classe !== 'vitoria' ? '<canvas id="fogo-final"></canvas>' : ''}<div class="logo-mini" style="position:relative">SPRINT DE FOGO</div><h1>${titulo}</h1><div class="selo">${classe === 'vitoria' ? 'FIM' : 'CONTINUA…'}</div><p>${texto}</p>
      ${f.motivo !== 'lancamento' ? `<p class="sutil">Fim de jogo nos ${Jogo.rotulo(S.semana).toLowerCase()}.</p>` : `<p class="sutil">Qualidade efetiva no dia D: ${Math.round(S.lanc.qEfetiva)} · Entrega: ${Math.round(S.progresso)}% (metas: ${C.META_QUALIDADE} e ${C.META_ENTREGA}%)</p>`}
      <p class="sutil">Dificuldade: ${S.dif.nome}</p><div class="final-elenco">${elenco}</div></div>
      <div class="stats">${stats.map(s => `<div><span>${s[0]}</span><b>${s[1]}</b></div>`).join('')}</div>
      <div class="final-grid">
        <section><h3>📈 O que a Medição teria mostrado</h3>${UI.grafico(S.hist, 360, 150)}</section>
        <section><h3>🧠 O que esta partida ensina</h3><ul class="licoes">${Jogo.licoes().map(l => `<li><span class="tag">${l[0]}</span> ${l[1]}</li>`).join('')}</ul></section>
      </div>
      <section><h3>⏰ Relatório de causas — consequências tardias</h3>
        ${S.tardias.length ? `<ul class="causas">${S.tardias.map(t => `<li class="${t.bom ? 'bom' : 'ruim'}"><b>${Jogo.rotulo(t.ocorreu)}:</b> ${t.msg}<br><small>↩️ Causa: ${Jogo.rotulo(t.origem.semana).toLowerCase()}, "${t.origem.titulo}" → ${t.origem.escolha}</small></li>`).join('')}</ul>` : '<p class="sutil">Nenhuma consequência tardia se manifestou.</p>'}
        ${S.pendentes.length ? `<p class="sutil">+ ${S.pendentes.length} consequência(s) que ainda iam acontecer.</p>` : ''}</section>
      <section><h3>🃏 Suas decisões</h3><table class="decisoes"><tr><th>Dias</th><th>Situação</th><th>Escolha</th><th>Conceito</th></tr>
        ${S.decisoes.map(d => `<tr class="${d.boaPratica ? 'bp' : ''}"><td>${Jogo.dias(d.semana).ini}–${Jogo.dias(d.semana).fim}</td><td>${d.titulo}</td><td>${d.escolha}${d.boaPratica ? ' ⭐' : ''}</td><td><span class="tag">${d.conceito}</span></td></tr>`).join('')}</table>
        <p class="sutil">⭐ = boa prática de processo. Processos implantados: ${Object.keys(S.up).map(k => UPGRADES.find(u => u.id === k).nome).join(', ') || 'nenhum'}.</p></section>
      <section><h3>📚 Conceitos que apareceram</h3><div class="conceitos">${conceitos.map(k => `<span><span class="tag">${k}</span> ${CONCEITOS[k].nome} <small>(${CONCEITOS[k].ref})</small></span>`).join('')}</div></section>
      <section class="creditos"><h3>Créditos</h3><p>Jogo original do grupo para a disciplina Qualidade de Software: Normas, Modelos e Melhoria Contínua. Empresa e personagens fictícios.
        Pixel art, música e sons gerados por código (Canvas e Web Audio API). Fontes: Press Start 2P, Fredoka e Inter (Google Fonts, SIL OFL).</p></section>
      <div class="modal-acoes"><button class="btn primario grande" data-act="reiniciar">🔁 Jogar de novo</button>${S.seed ? `<button class="btn grande" data-act="reiniciar-seed">Mesma partida (semente ${S.seed})</button>` : ''}<button class="btn grande" data-act="voltar-menu">🏠 Menu</button></div></div>`;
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
  }

  return { abrirModal, fecharModal, modalAberto, abrirIntroFase, abrirLoja, desenharLoja, abrirSeletor, abrirAjuda, abrirCreditos, abrirPausa, abrirSalaMusica, abrirLancamento, mostrarFinal, mostrarMenu };
})());
