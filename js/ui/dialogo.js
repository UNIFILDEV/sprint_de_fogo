'use strict';
/* =========================================================
   UI · Motor de cutscenes e diálogo (estilo RPG)
   - Painel ilustrado e animado acima do texto (fala.cena)
   - "Modo palco": retratos grandes que entram deslizando pelos
     lados; quem fala fica em destaque, o outro escurece
   - Caixa de diálogo com retrato, nome e texto digitado com "voz"
   - Avança com clique, Enter, Espaço ou Z; o 1º toque completa o texto
   - Escolhas com cursor (↑ ↓ e Enter, ou clique); Esc pula
   tocar(falas, { escolha, aoEscolher, palco }) → Promise (índice escolhido ou null)
   ========================================================= */
const Dialogo = (() => {
  const $ = (s) => document.querySelector(s);
  let fila = [], i = 0, escolha = null, sel = 0, fim = null, aoEscolher = null, estado = 'fechado', modoPalco = false;
  let ocupantes = { esq: null, dir: null }, ultimoLado = null;

  const ativo = () => estado !== 'fechado';

  // ---------- painel ilustrado ----------
  function atualizarPainel(f) {
    const p = $('#cs-painel'), box = $('#cutscene');
    if (f.cena && Ilustracoes.existe(f.cena)) {
      p.classList.remove('oculto'); box.classList.add('com-painel');
      if (p.dataset.cena !== f.cena) { p.dataset.cena = f.cena; p.classList.remove('troca'); void p.offsetWidth; p.classList.add('troca'); }
      Ilustracoes.mostrar($('#cs-ilustra'), f.cena);
      if (['queda', 'batida', 'briga', 'apagao'].includes(f.acao)) { p.classList.remove('sacode'); void p.offsetWidth; p.classList.add('sacode'); }
      return true;
    }
    p.classList.add('oculto'); p.dataset.cena = ''; box.classList.remove('com-painel'); Ilustracoes.parar();
    return false;
  }

  // ---------- palco com retratos grandes ----------
  function atualizarPalco(f, temPainel) {
    const palco = $('#cs-palco');
    if (!modoPalco || temPainel) { palco.classList.add('oculto'); return; }
    palco.classList.remove('oculto');
    if (f.quem) {
      let lado = ocupantes.esq === f.quem ? 'esq' : ocupantes.dir === f.quem ? 'dir' : null;
      if (!lado) {
        lado = !ocupantes.esq ? 'esq' : !ocupantes.dir ? 'dir' : (ultimoLado === 'esq' ? 'dir' : 'esq');
        ocupantes[lado] = f.quem;
        // personagem de corpo inteiro entra andando, com sombra no chão e luz de palco
        const r = UI.retrato(f.quem), slot = $('#cs-ator-' + lado);
        slot.innerHTML = `<div class="ator-luz" style="--cor:${UI.fundo(f.quem)}"></div><div class="ator-corpo">${Pixel.tagCorpo(f.quem, 'ator-px', 'andar')}</div><div class="ator-sombra"></div><div class="ator-nome">${r.nome}</div>`;
        slot.classList.remove('entra'); void slot.offsetWidth; slot.classList.add('entra');
        const cv = slot.querySelector('canvas'); cv.dataset.entrando = '1';
        setTimeout(() => { delete cv.dataset.entrando; cv.dataset.pose = cv.dataset.proxPose || 'parado'; }, 750);
        Pixel.animar(); Som.whoosh();
      }
      // pose de quem fala (ex.: 'bravo' na briga); depois de entrar, volta ao normal
      const cv = $('#cs-ator-' + lado + ' canvas');
      if (cv) { cv.dataset.proxPose = f.pose || 'parado'; if (!cv.dataset.entrando) cv.dataset.pose = cv.dataset.proxPose; }
      ultimoLado = lado;
      ['esq', 'dir'].forEach(l => { const s = $('#cs-ator-' + l); s.classList.toggle('falando', l === lado); s.classList.toggle('quieto', l !== lado && !!ocupantes[l]); });
    } else ['esq', 'dir'].forEach(l => { $('#cs-ator-' + l).classList.remove('falando'); $('#cs-ator-' + l).classList.toggle('quieto', !!ocupantes[l]); });
  }

  // efeitos de cena: som + tremor + clarão
  const ACOES_CENA = {
    queda: () => { Som.queda(); FX.tremer(true); Pixel.Cenario.flash(); },
    sino: () => Som.gongo(),
    apagao: () => { Som.apagao(); FX.tremer(); Pixel.Cenario.flash('0,0,0'); },
    batida: () => { Som.batida(); setTimeout(() => { FX.tremer(true); Pixel.Cenario.flash('255,255,255'); }, 650); },
    briga: () => { Som.briga(); FX.tremer(true); Pixel.Cenario.flash('255,230,120'); },
  };
  // se uma fala der erro, registra e deixa o jogador seguir (a cutscene nunca trava)
  function mostrar(f) {
    try { mostrarFala(f); }
    catch (e) { console.error('Erro na fala:', f, e); $('#cd-texto').textContent = f.texto || ''; estado = 'esperando'; $('#cd-seta').classList.remove('oculto'); }
  }
  function mostrarFala(f) {
    estado = 'falando';
    const box = $('#cutscene'), r = f.quem ? UI.retrato(f.quem) : null;
    box.classList.remove('oculto');
    box.classList.toggle('narrador', !f.quem);
    box.classList.toggle('modo-palco', modoPalco);
    const temPainel = atualizarPainel(f);
    atualizarPalco(f, temPainel);
    const titulo = !temPainel && f.titulo;
    $('#cs-titulo').textContent = titulo || '';
    $('#cs-titulo').classList.toggle('oculto', !titulo);
    if (titulo) { const t = $('#cs-titulo'); t.classList.remove('entra'); void t.offsetWidth; t.classList.add('entra'); }
    $('#cd-retrato').innerHTML = f.quem ? Pixel.tag(f.quem) : '';
    $('#cd-retrato').style.background = f.quem ? UI.fundo(f.quem) : 'transparent';
    $('#cd-nome').textContent = r ? r.nome : '';
    $('#cd-opcoes').innerHTML = '';
    $('#cd-seta').classList.add('oculto');
    // trilha da cena (troca com crossfade) e efeitos sonoros de cena
    if (f.trilha) { Musica.tocar(f.trilha); Musica.abaixar(true); }
    if (f.sfx && typeof Som[f.sfx] === 'function') Som[f.sfx]();
    if (f.acao && ACOES_CENA[f.acao]) ACOES_CENA[f.acao]();
    Pixel.animar();
    FX.digitar($('#cd-texto'), f.texto, f.quem || 'narrador', () => { estado = 'esperando'; $('#cd-seta').classList.remove('oculto'); });
  }

  // ---------- escolhas ----------
  function mostrarEscolha() {
    estado = 'escolhendo'; sel = 0;
    $('#cd-seta').classList.add('oculto');
    desenharOpcoes();
  }
  function desenharOpcoes() {
    $('#cd-opcoes').innerHTML = escolha.opcoes.map((o, k) => `<button class="cd-op ${k === sel ? 'sel' : ''}" data-dlg-op="${k}"><span class="cursor">${k === sel ? '<i class="pxi" data-i="play"></i>' : ''}</span>${o.rotulo}</button>`).join('');
  }
  function confirmar(k) {
    if (estado !== 'escolhendo') return;
    escolha._feita = true; escolha._idx = k;
    Som.moeda();
    const op = escolha.opcoes[k];
    if (aoEscolher) aoEscolher(k, op);
    if (op.resposta) { fila.push(op.resposta); i = fila.length - 1; mostrar(op.resposta); }
    else encerrar(k);
  }

  // ---------- fluxo ----------
  function avancar() {
    if (estado === 'falando') { FX.pularTudo(); return; }
    if (estado === 'escolhendo') { confirmar(sel); return; }
    if (estado !== 'esperando') return;
    i++;
    if (i < fila.length) mostrar(fila[i]);
    else if (escolha && !escolha._feita) mostrarEscolha();
    else encerrar(escolha ? escolha._idx : null);
  }
  function pular() {
    if (!ativo()) return;
    FX.pularTudo();
    if (escolha && !escolha._feita) { if (estado !== 'escolhendo') mostrarEscolha(); return; }
    encerrar(escolha ? escolha._idx : null);
  }
  function encerrar(res) {
    estado = 'fechado';
    $('#cutscene').classList.add('oculto');
    $('#cs-painel').classList.add('oculto'); $('#cs-painel').dataset.cena = '';
    $('#cs-palco').classList.add('oculto');
    ['esq', 'dir'].forEach(l => { $('#cs-ator-' + l).innerHTML = ''; $('#cs-ator-' + l).className = 'cs-ator ' + l; });
    Ilustracoes.parar(); Pixel.calar(); Musica.abaixar(false);
    $('#cutscene').classList.remove('cinema');
    const f = fim; fim = null; aoEscolher = null;
    if (f) f(res);
  }

  function tocar(falas, { escolha: esc = null, aoEscolher: cb = null, palco = false } = {}) {
    return new Promise(resolve => {
      fila = falas.slice(); i = 0; fim = resolve; aoEscolher = cb; modoPalco = palco;
      Musica.abaixar(true);   // a música abaixa para o texto ficar em primeiro plano
      $('#cutscene').classList.toggle('cinema', fila.some(f => f.cena));   // faixas pretas de cinema
      ocupantes = { esq: null, dir: null }; ultimoLado = null;
      escolha = esc ? Object.assign({}, esc, { _feita: false, _idx: null }) : null;
      if (!fila.length) { if (escolha) { $('#cutscene').classList.remove('oculto'); mostrarEscolha(); } else encerrar(null); return; }
      mostrar(fila[0]);
    });
  }

  // entrada própria do diálogo (tem prioridade sobre o resto do jogo)
  document.addEventListener('click', (e) => {
    if (!ativo()) return;
    const op = e.target.closest('[data-dlg-op]');
    if (op) { e.stopPropagation(); confirmar(+op.dataset.dlgOp); return; }
    if (e.target.closest('#cd-pular')) { e.stopPropagation(); pular(); return; }
    if (e.target.closest('#cutscene')) { e.stopPropagation(); avancar(); }
  }, true);
  document.addEventListener('keydown', (e) => {
    if (!ativo()) return;
    e.stopPropagation(); e.preventDefault();
    if (e.key === 'Escape') return pular();
    if (estado === 'escolhendo' && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + escolha.opcoes.length) % escolha.opcoes.length;
      Som.hover(); desenharOpcoes(); return;
    }
    if (['Enter', ' ', 'z', 'Z'].includes(e.key)) avancar();
  }, true);

  return { tocar, ativo, pular };
})();
