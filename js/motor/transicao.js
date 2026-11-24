'use strict';
/* =========================================================
   MOTOR · Transições de tela em pixel art
   - 'pixels' : blocos se dissolvem em diagonal com borda de fogo
   - 'cortina': faixas horizontais fecham alternando os lados
   - 'iris'   : círculo fecha/abre no centro da tela
   await Transicao.fechar('pixels')  → tela coberta
   await Transicao.abrir('pixels')   → tela revelada
   await Transicao.passar(fn, tipo)  → fecha, executa fn, abre
   ========================================================= */
const Transicao = (() => {
  const BLOCO = 16, COR = '#120d1c', BORDA = ['#ff7a1a', '#ffc24a', '#d9263f'];
  let cv = null, cx = null, sorteio = null, coberta = false;

  function preparar() {
    cv = cv || document.getElementById('transicao');
    cx = cv.getContext('2d');
    const W = Math.ceil(innerWidth / BLOCO), H = Math.ceil(innerHeight / BLOCO);
    if (cv.width !== W || cv.height !== H || !sorteio) {
      cv.width = W; cv.height = H;
      sorteio = new Float32Array(W * H);
      for (let i = 0; i < W * H; i++) sorteio[i] = Math.random();
    }
    return [W, H];
  }
  function desenhar(tipo, p, W, H, ruido) {
    cx.clearRect(0, 0, W, H);
    if (tipo === 'cortina') {
      for (let y = 0; y < H; y++) {
        const w = Math.ceil(p * W), esq = (Math.floor(y / 2) % 2) === 0;
        cx.fillStyle = COR; cx.fillRect(esq ? 0 : W - w, y, w, 1);
        if (p > 0 && p < 1) { cx.fillStyle = BORDA[y % 3]; cx.fillRect(esq ? w - 1 : W - w, y, 1, 1); }
      }
      return;
    }
    if (tipo === 'iris') {
      const cxm = W / 2, cym = H / 2, max = Math.hypot(cxm, cym) + 1, raio = (1 - p) * max;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const d = Math.hypot(x + 0.5 - cxm, y + 0.5 - cym);
        if (d > raio) { cx.fillStyle = d < raio + 1.2 ? BORDA[(x + y) % 3] : COR; cx.fillRect(x, y, 1, 1); }
      }
      return;
    }
    // pixels: limiar diagonal + ruído; uma faixa de fogo acompanha a frente
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const lim = ((x / W) + (y / H)) / 2 * 0.65 + (ruido[y * W + x] || 0) * 0.35;
      const q = p * 1.12;
      if (lim < q - 0.06) { cx.fillStyle = COR; cx.fillRect(x, y, 1, 1); }
      else if (lim < q) { cx.fillStyle = BORDA[(x * 3 + y) % 3]; cx.fillRect(x, y, 1, 1); }
    }
  }
  function animar(tipo, fechando, dur) {
    return new Promise(res => {
      if (fechando) sorteio = null;   // novo padrão de ruído a cada fechamento
      const [W, H] = preparar(), ruido = sorteio;   // cópia local: outra transição não interfere
      cv.classList.remove('oculto');
      if (fechando && typeof Som !== 'undefined') Som.whoosh();
      const t0 = performance.now();
      let feito = false;
      const concluir = () => {
        if (feito) return; feito = true;
        try { desenhar(tipo, fechando ? 1 : 0, W, H, ruido); } catch (e) { console.error(e); }
        coberta = fechando; if (!fechando) cv.classList.add('oculto');
        res();   // sempre resolve: a tela nunca fica presa coberta
      };
      const passo = (agora) => {
        if (feito) return;
        const k = Math.min(1, (agora - t0) / dur);
        try { desenhar(tipo, fechando ? k : 1 - k, W, H, ruido); } catch (e) { console.error(e); }
        if (k < 1) requestAnimationFrame(passo); else concluir();
      };
      requestAnimationFrame(passo);
      setTimeout(concluir, dur + 400); // garante o fim mesmo com a aba em segundo plano
    });
  }
  const fechar = (tipo = 'pixels', dur = 420) => animar(tipo, true, dur);
  const abrir = (tipo = 'pixels', dur = 420) => coberta ? animar(tipo, false, dur) : Promise.resolve();
  async function passar(fn, tipo = 'pixels', dur = 380) {
    if (!coberta) await fechar(tipo, dur);
    try { await fn(); } catch (e) { console.error(e); }   // mesmo com erro, a tela volta a abrir
    await new Promise(r => setTimeout(r, 80)); await abrir(tipo, dur);
  }
  return { fechar, abrir, passar, get coberta() { return coberta; } };
})();
