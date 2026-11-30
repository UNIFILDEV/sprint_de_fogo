'use strict';
/* =========================================================
   MAIN · Controlador: liga o núcleo (Jogo) à interface (UI).
   - Escuta os eventos do núcleo e decide o que redesenhar,
     que som tocar e que efeito mostrar.
   - Traduz cliques e teclas em chamadas da API do núcleo.
   ========================================================= */
(() => {
  const $ = UI.$;
  let etapaAnterior = null;

  // ---------- cenas de diálogo (prólogo, sprint, epílogo) ----------
  UI.cenas = UI.prefs('cenas') !== '0';
  const cenasVistas = new Set();
  let semanaCenaChecada = 0;
  function tocarCena(c, S) {
    cenasVistas.add(c.id);
    const falas = typeof c.falas === 'function' ? c.falas(S) : c.falas;
    // cenas da sprint usam o "modo palco": retratos grandes entrando pelos lados
    return Dialogo.tocar(falas, { palco: true, escolha: c.escolha, aoEscolher: (k, op) => Jogo.escolherNaCena(c.id, op.rotulo, op.ef) });
  }
  // depois de uma cutscene com trilha própria, volta a música da fase
  function restaurarMusica() {
    const S = Jogo.S; if (!S) return;
    Musica.tocar(S.semana === Jogo.CFG.SEMANAS || S.etapa === 'lancamento' ? 'climax' : 'fase' + S.fase);
  }
  function efeitosFinal(f) {
    if (f.tipo === 'vitoria') { Som.vitoria(); FX.confete(); } else if (f.tipo === 'parcial') { Som.vitoria(); FX.confete(40); } else Som.derrota();
  }
  async function mostrarFinal(S) {
    const f = S.fim;
    if (UI.cenas && f.motivo === 'lancamento' && EPILOGO[f.tipo]) {
      await Transicao.passar(() => { UI.fecharModal(); Tutor.fechar(); }, 'iris');
      await Dialogo.tocar(EPILOGO[f.tipo]);
    }
    await Transicao.passar(() => UI.mostrarFinal(), 'pixels');
    efeitosFinal(f);
  }

  // ---------- núcleo → interface ----------
  Eventos.on('mudou', (S) => {
    const e = S.etapa, entrou = e !== etapaAnterior;
    etapaAnterior = e;
    if (e === 'fim') { if (entrou) mostrarFinal(S); return; }
    UI.renderHUD(); Pixel.animar();
    Pixel.Cenario.definirSemanas(Jogo.dias(S.semana).faltam);
    // reta final (dias 29–30, a mais arriscada): trilha 8 bits de clímax
    if (S.semana === Jogo.CFG.SEMANAS && ['evento', 'acoes', 'carta', 'resultado', 'relatorio'].includes(e)) Musica.tocar('climax');
    // no início de cada rodada pode haver uma cena de diálogo e/ou a cutscene do imprevisto
    if ((e === 'evento' || e === 'acoes') && semanaCenaChecada !== S.semana) {
      semanaCenaChecada = S.semana;
      // no modo apresentação uma rodada cobre os dias de várias rodadas normais,
      // então todas as cenas desses dias tocam em sequência
      const novas = UI.cenas ? CENAS.filter(x => !cenasVistas.has(x.id) && x.quando(S)) : [];
      const cenas = S.apresentacao ? novas : novas.slice(0, 1);
      const dr = UI.cenas && e === 'evento' && S.evento.drama && DRAMAS_CENA[S.evento.drama.id];
      if (cenas.length || dr) {
        $('#palco').innerHTML = ''; UI.reiniciarPalco();
        (async () => {
          for (const c of cenas) if (c.quando(Jogo.S)) await tocarCena(c, Jogo.S);   // uma escolha pode mudar o estado
          if (dr) await Dialogo.tocar(dr(S.evento.drama, S), { palco: true });
          restaurarMusica(); UI.renderPalco(); Pixel.animar();
        })();
        return;
      }
    }
    if (Dialogo.ativo()) return;
    UI.renderPalco();
    // transições entre telas: íris no episódio, cortina na loja, pixels na Black Friday
    if (e === 'intro' && entrou) Transicao.passar(() => UI.abrirIntroFase(), 'iris');
    else if (e === 'loja') entrou ? Transicao.passar(() => UI.abrirLoja(), 'cortina') : UI.desenharLoja();
    else if (e === 'lancamento' && entrou) Transicao.passar(() => UI.abrirLancamento(), 'pixels', 500);
  });
  Eventos.on('evento', (ev) => {
    if (ev.tipo === 'ruim') { Som.alerta(); FX.tremer(); Pixel.Cenario.flash(); }
    else { Som.sino(); Pixel.Cenario.flash('60,255,160'); }
  });
  Eventos.on('acao', ({ acao }) => { if (acao.pm) { Som.moeda(); FX.flutuar($('#h-pm'), `+${acao.pm} <i class="pxi" data-i="estrela"></i>`, 'pm'); } else Som.clique(); });
  Eventos.on('crunch', () => Pixel.Cenario.flash('255,140,30'));
  // Happy hour: a cutscene toca no instante em que a ação é usada (não no início da rodada).
  // Enquanto o diálogo está no ar, o 'mudou' seguinte não redesenha o palco; ao fim, voltamos.
  Eventos.on('happyhour', (S) => {
    FX.confete(30); Pixel.Cenario.flash('255,210,80');
    if (!UI.cenas) { Som.brinde(); return; }   // sem cenas, pelo menos o brinde toca
    $('#palco').innerHTML = ''; UI.reiniciarPalco();
    (async () => {
      await Dialogo.tocar(HAPPY_HOUR_CENA(S), { palco: true });
      restaurarMusica(); UI.renderPalco(); Pixel.animar();
    })();
  });
  Eventos.on('desfazer', () => Som.whoosh());
  Eventos.on('carta', () => Som.carta());
  Eventos.on('escolha', ({ d }) => { Som.whoosh(); if (d.pm) { Som.moeda(); FX.flutuar($('#h-pm'), `+${d.pm} <i class="pxi" data-i="estrela"></i>`, 'pm'); } });
  Eventos.on('membro-saiu', () => { Som.silencio(); FX.tremer(true); });
  Eventos.on('semana', (rel) => { if (rel.tardias.some(t => !t.bom)) { Som.alerta(); FX.tremer(); Pixel.Cenario.flash(); } else Som.sino(); });
  Eventos.on('compra', () => { Som.compra(); FX.confete(25); });
  Eventos.on('fim', () => Musica.parar());

  // ---------- partida ----------
  // Depois da primeira partida da sessão, as seguintes começam direto: sem prólogo,
  // sem a cena de boas-vindas e sem repetir as dicas do Hélio que você já viu.
  let jaJogou = false;
  async function novoJogo(seed, apresentacao = false) {
    const rapido = jaJogou; jaJogou = true;
    if (Transicao.coberta) return;
    await Transicao.fechar('pixels', 500);
    $('#final').classList.add('oculto'); $('#menu').classList.add('oculto');
    UI.fecharModal(); if (!rapido) Tutor.reset(); else Tutor.fechar(); UI.reiniciarPalco();
    etapaAnterior = null; cenasVistas.clear(); semanaCenaChecada = 0;
    if (rapido) cenasVistas.add('kickoff');
    UI.construirHUD();
    if (!UI.cenas || rapido) { $('#app').classList.remove('oculto'); await Transicao.abrir('pixels'); Jogo.novo(seed, dificuldade, apresentacao); return; }
    // prólogo ilustrado: a queda da última Black Friday
    $('#app').classList.add('oculto');
    Pixel.Cenario.definirFase(0); Musica.parar(1.2);   // a trilha do prólogo entra com a primeira cena
    const prologo = Dialogo.tocar(PROLOGO, { palco: true });
    await Transicao.abrir('pixels', 500);
    await prologo;
    await Transicao.fechar('iris', 450);
    $('#app').classList.remove('oculto');
    Jogo.novo(seed, dificuldade, apresentacao);   // abre o Episódio 1 (com sua própria transição)
  }
  // dificuldade escolhida no menu (lembrada entre visitas)
  const NIVEIS = Object.keys(Jogo.DIFICULDADES);
  let dificuldade = NIVEIS.includes(UI.prefs('dif')) ? UI.prefs('dif') : 'normal';
  function mostrarDificuldade() {
    const d = Jogo.DIFICULDADES[dificuldade];
    $('#btn-dif-txt').textContent = `Dificuldade: ${d.nome}`;
    $('#dif-desc').textContent = d.desc;
  }
  function trocarDificuldade() {
    dificuldade = NIVEIS[(NIVEIS.indexOf(dificuldade) + 1) % NIVEIS.length];
    UI.prefs('dif', dificuldade); mostrarDificuldade(); Som.clique();
  }
  UI.escolher = (lado) => { FX.pularTudo(); UI.limparHint(); Jogo.escolher(lado); };
  // O navegador só libera o som depois do primeiro gesto: o menu já aparece pronto
  // e a música entra no primeiro clique ou tecla (se não for para sair do menu).
  function liberarAudio(e) {
    if (Som.ctx) return;
    Som.init();
    const noMenu = !$('#menu').classList.contains('oculto');
    if (noMenu && !(e && e.target.closest && e.target.closest('[data-act]'))) { Musica.atual = null; Musica.tocar('menu'); }
  }
  document.addEventListener('pointerdown', liberarAudio, true);
  document.addEventListener('keydown', liberarAudio, true);
  function aplicarPrefsSom() {
    $('#h-mus').classList.toggle('desligado', !Musica.on);
    $('#h-som').classList.toggle('desligado', !Som.on);
    $('#h-som').innerHTML = `<i class="pxi" data-i="${Som.on ? 'som' : 'mudo'}"></i>`;
  }
  const emJogo = () => Jogo.S && $('#menu').classList.contains('oculto') && Jogo.S.etapa !== 'fim';

  // ---------- entrada: cliques ----------
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-act]');
    if (!t || t.disabled) return;
    const [act, a1, a2, a3] = t.dataset.act.split(':');
    Som.init();
    switch (act) {
      case 'dificuldade': trocarDificuldade(); break;
      case 'iniciar': { const sp = new URLSearchParams(location.search).get('seed'); Som.clique(); novoJogo(sp ? +sp : 0); break; }
      case 'iniciar-seed': Som.clique(); novoJogo(0, true); break;
      case 'reiniciar': novoJogo(0, Jogo.S.apresentacao); break;   // joga de novo no mesmo modo
      case 'voltar-menu': Transicao.passar(() => { etapaAnterior = 'menu'; UI.mostrarMenu(); }, 'iris'); break;
      case 'ajuda': UI.abrirAjuda(); break;
      case 'creditos': UI.abrirCreditos(); break;
      case 'cenas': UI.cenas = !UI.cenas; UI.prefs('cenas', UI.cenas ? '1' : '0'); UI.abrirPausa(); break;
      // sala de música
      case 'musicas': UI.abrirSalaMusica(); break;
      case 'ouvir': if (!Musica.on) { Musica.alternar(); UI.prefs('musica', '1'); aplicarPrefsSom(); } Musica.atual = null; Musica.tocar(a1); UI.abrirSalaMusica(); break;
      case 'parar-musica': Musica.parar(); UI.abrirSalaMusica(); break;
      case 'sair-sala': {
        UI.fecharModal(); Musica.atual = null;
        const S = Jogo.S, noMenu = !$('#menu').classList.contains('oculto');
        if (noMenu || !S) Musica.tocar('menu');
        else Musica.tocar(S.etapa === 'lancamento' || (S.semana === Jogo.CFG.SEMANAS && S.etapa !== 'intro') ? 'climax' : 'fase' + S.fase);
        break;
      }
      case 'aba': UI.abrirAba(a1); break;
      case 'pausa': if (emJogo() && !UI.modalAberto()) UI.abrirPausa(); break;
      case 'musica': Musica.alternar(); UI.prefs('musica', Musica.on ? '1' : '0'); aplicarPrefsSom(); if (t.closest('#modal')) UI.abrirPausa(); break;
      case 'som': Som.on = !Som.on; Som.aplicarVolumes(); UI.prefs('som', Som.on ? '1' : '0'); aplicarPrefsSom(); if (t.closest('#modal')) UI.abrirPausa(); break;
      case 'dicas': Tutor.desligado = !Tutor.desligado; if (Tutor.desligado) Tutor.fechar(); UI.abrirPausa(); break;
      case 'fechar-modal': UI.fecharModal(); break;
      case 'intro-ok': UI.fecharModal(); FX.pularTudo(); Jogo.comecarFase(); break;
      case 'loja-ok': UI.fecharModal(); Tutor.fechar(); Jogo.sairDaLoja(); break;
      case 'comprar': Jogo.comprar(a1); break;
      case 'acao': { const a = Jogo.acao(a1); if (a && Jogo.acaoDisponivel(a)) a.alvo ? UI.abrirSeletor(a) : Jogo.usarAcao(a1); break; }
      case 'desfazer': Jogo.desfazerAcao(+a1); break;
      case 'alvo': { const a = Jogo.acao(a1); if (a && a.alvo2) UI.abrirSeletor2(a, a2); else { UI.fecharModal(); Jogo.usarAcao(a1, a2); } break; }
      case 'alvo2': UI.fecharModal(); Jogo.usarAcao(a1, a2, a3); break;
      case 'evento': Jogo.resolverEvento(+a1); break;
      case 'carta': Jogo.irParaCarta(); break;
      case 'escolher': UI.escolher(a1); break;
      case 'lado': if (Jogo.S.etapa === 'carta') UI.lancarCarta(a1) || UI.escolher(a1); break;
      case 'fechar': Jogo.fecharSemana(); break;
      case 'proxima': Jogo.proximaSemana(); break;
      case 'ver-final': Jogo.verFinal(); break;
      case 'pular': FX.pularTudo(); break;
      case 'tutor-ok': FX.pularTudo(); Tutor.fechar(); break;
      case 'tutor-off': Tutor.desligado = true; Tutor.fechar(); break;
    }
  });

  // ---------- entrada: mouse (dicas e som de hover) ----------
  let ultimoHover = null, ultimaDica = null;
  document.addEventListener('mouseover', (e) => {
    const t = e.target.closest('[data-hint]');
    if (t && t !== ultimaDica) UI.mostrarHint(t.dataset.hint);   // só ao entrar num botão novo, senão a dica reinicia a cada ícone
    ultimaDica = t;
    const b = e.target.closest('.btn:not(:disabled), .acao:not(:disabled)');
    if (b && b !== ultimoHover && Som.ctx) Som.hover();
    ultimoHover = b;
  });
  // só limpa a dica quando o mouse sai do botão de verdade (passar entre o texto e os ícones de dentro não conta)
  document.addEventListener('mouseout', (e) => {
    const t = e.target.closest('[data-hint]');
    if (t && !(e.relatedTarget && t.contains(e.relatedTarget))) { UI.limparHint(); ultimaDica = null; }
  });

  // ---------- entrada: controles de volume (menu de pausa) ----------
  document.addEventListener('input', (e) => {
    const r = e.target.closest('[data-vol]'); if (!r) return;
    const v = +r.value / 100;
    if (r.dataset.vol === 'mus') { Som.volMus = v; UI.prefs('volMus', String(v)); }
    else { Som.volSfx = v; UI.prefs('volSfx', String(v)); Som.clique(); }
    Som.aplicarVolumes();
  });

  // ---------- entrada: teclado ----------
  document.addEventListener('keydown', (e) => {
    if (!$('#menu').classList.contains('oculto')) {
      return;
    }
    if (!emJogo()) return;
    if (e.key === 'Escape') { UI.modalAberto() ? UI.fecharModal() : UI.abrirPausa(); return; }
    if (UI.modalAberto()) return;
    const S = Jogo.S;
    if (S.etapa === 'carta' && e.key === 'ArrowLeft') UI.lancarCarta('nao') || UI.escolher('nao');
    else if (S.etapa === 'carta' && e.key === 'ArrowRight') UI.lancarCarta('sim') || UI.escolher('sim');
    else if (e.key === 'Enter' && !e.target.closest('button')) {
      if (FX.digitando()) FX.pularTudo();
      else if (S.etapa === 'acoes') Jogo.irParaCarta();
      else if (S.etapa === 'resultado') Jogo.fecharSemana();
      else if (S.etapa === 'relatorio') Jogo.proximaSemana();
    }
  });

  // ---------- início ----------
  Musica.on = UI.prefs('musica') !== '0';
  Som.on = UI.prefs('som') !== '0';
  { const vm = parseFloat(UI.prefs('volMus')), vs = parseFloat(UI.prefs('volSfx')); if (!isNaN(vm)) Som.volMus = vm; if (!isNaN(vs)) Som.volSfx = vs; }
  aplicarPrefsSom();
  mostrarDificuldade();
  $('#sakura').innerHTML = Array.from({ length: 24 }, (_, i) => `<i style="left:${(i * 4.3 + 2) % 100}%;animation-delay:-${(i * 0.83) % 9}s;animation-duration:${7 + (i % 5)}s"></i>`).join('');
  Pixel.Cenario.iniciar();
  Pixel.criarFogo($('#fogo'), 90, 34);
  UI.mostrarMenu();
})();
