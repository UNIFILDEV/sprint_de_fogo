'use strict';
/* =========================================================
   Sprint de Fogo — MOTOR · EFEITOS VISUAIS
   Texto digitado com "vozinha", números flutuantes, tremor,
   confete e destaques.
   ========================================================= */
const FX = (() => {
  const ativos = new Set();

  // Escreve o texto letra a letra; o personagem mexe a boca e "fala" em bipes.
  function digitar(el, texto, quem, pronto) {
    if (!el) return null;
    const voz = (Pixel.CHARS[quem] || {}).voz || 260;
    const d = { el, texto, quem, pronto, i: 0, timer: null };
    const fim = () => {
      clearInterval(d.timer); el.textContent = texto; el.classList.remove('digitando');
      Pixel.calar(quem); ativos.delete(d); if (pronto) pronto();
    };
    d.fim = fim;
    el.textContent = ''; el.classList.add('digitando');
    Pixel.falar(quem);
    d.timer = setInterval(() => {
      if (!document.body.contains(el)) { clearInterval(d.timer); Pixel.calar(quem); ativos.delete(d); return; }
      d.i++;
      el.textContent = texto.slice(0, d.i);
      const ch = texto[d.i - 1];
      if (ch && /[\wÀ-ú]/.test(ch) && d.i % 2) Som.voz(voz);
      if (d.i >= texto.length) fim();
    }, 24);
    ativos.add(d);
    return d;
  }
  function pularTudo() { [...ativos].forEach(d => d.fim()); }
  function digitando() { return ativos.size > 0; }

  function flutuar(alvo, texto, cls) {
    if (!alvo) return;
    const r = alvo.getBoundingClientRect(), e = document.createElement('div');
    e.className = 'flutua ' + (cls || ''); e.textContent = texto;
    e.style.left = (r.left + r.width / 2) + 'px'; e.style.top = (r.top + r.height * 0.3) + 'px';
    document.body.appendChild(e); setTimeout(() => e.remove(), 1300);
  }
  function tremer(forte) {
    const a = document.getElementById('app');
    a.classList.remove('tremer', 'tremer-forte'); void a.offsetWidth;
    a.classList.add(forte ? 'tremer-forte' : 'tremer');
    setTimeout(() => a.classList.remove('tremer', 'tremer-forte'), 500);
  }
  function confete(n = 120) {
    const cores = ['#ff7a1a', '#ffd23f', '#3ecf8e', '#4da3ff', '#ff4f7b', '#b28dff'];
    for (let i = 0; i < n; i++) {
      const e = document.createElement('div'); e.className = 'confete';
      e.style.left = Math.random() * 100 + 'vw'; e.style.background = cores[i % cores.length];
      e.style.animationDelay = Math.random() * 1.2 + 's'; e.style.animationDuration = 2.2 + Math.random() * 2 + 's';
      const s = 6 + (Math.random() * 6 | 0); e.style.width = s + 'px'; e.style.height = s + 'px';
      document.body.appendChild(e); setTimeout(() => e.remove(), 5000);
    }
  }
  function pulsar(sel) { document.querySelectorAll(sel).forEach(el => { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }); }

  return { digitar, pularTudo, digitando, flutuar, tremer, confete, pulsar };
})();

