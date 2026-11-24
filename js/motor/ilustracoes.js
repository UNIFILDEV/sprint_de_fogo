'use strict';
/* =========================================================
   MOTOR · Ilustrações das cutscenes (pixel art 192x108, animada)
   Cada quadro é desenhado por código a cada 100 ms, usando os
   próprios personagens do jogo. Tudo original.
   Uso: Ilustracoes.mostrar(canvas, 'servidor') / Ilustracoes.parar()
   ========================================================= */
const Ilustracoes = (() => {
  const W = 192, H = 108, OUT = '#1a1220';
  let cv = null, cx = null, atual = null, t = 0, timer = null;

  const hh = (a, b) => { let x = Math.imul(a ^ 0x9e3779b9, 2654435761) ^ Math.imul(b + 0x7f4a7c15, 1597334677); x ^= x >>> 15; x = Math.imul(x, 2246822507); x ^= x >>> 13; return (x >>> 0) / 4294967296; };
  const r = (x, y, w, h, c) => { cx.fillStyle = c; cx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const circ = (x0, y0, rad, c) => { for (let dy = -rad; dy <= rad; dy++) { const w = Math.floor(Math.sqrt(rad * rad - dy * dy)); r(x0 - w, y0 + dy, w * 2 + 1, 1, c); } };
  const txt = (s, x, y, c, e = 1) => Pixel.texto3x5(cx, s, x, y, c, e);
  const txtC = (s, y, c, e = 1) => txt(s, Math.round((W - Pixel.larguraTexto(s, e)) / 2), y, c, e);
  const faixas = (cores, y0 = 0, h = H) => cores.forEach((c, i) => r(0, y0 + Math.floor(i * h / cores.length), W, Math.ceil(h / cores.length) + 1, c));
  const sprite = (id, x, y, esc = 1, quadro = 'normal') => { cx.imageSmoothingEnabled = false; cx.drawImage(Pixel.quadros(id)[quadro], Math.round(x), Math.round(y), 32 * esc, 32 * esc); };
  const estrelas = (n, hMax) => { for (let i = 0; i < n; i++) if (hh(i, (t / 6 | 0) + i) > 0.25) r(hh(i, 1) * W, hh(i, 2) * hMax, 1, 1, i % 6 ? '#a9b2ff' : '#ffffff'); };
  function predios(base, cor, luz, chanceLuz, sd) {
    let x = -2, i = 0;
    while (x < W) {
      const bw = 8 + (hh(i, sd) * 14 | 0), bh = 14 + (hh(i, sd + 1) * 34 | 0), top = base - bh;
      r(x, top, bw, bh, cor);
      for (let wx = x + 2; wx < x + bw - 1; wx += 3) for (let wy = top + 3; wy < base - 2; wy += 4) if (hh(wx * 7 + wy, sd + 3) < chanceLuz) r(wx, wy, 1, 2, luz);
      x += bw + 1; i++;
    }
  }
  function confete(n) {
    const cores = ['#ff7a1a', '#ffd23f', '#3ecf8e', '#4da3ff', '#ff4f7b', '#b28dff'];
    for (let i = 0; i < n; i++) { const x = (hh(i, 9) * W + Math.sin((t + i) / 5) * 4) % W, y = (hh(i, 8) * H + t * (1 + i % 3)) % H; r(x, y, 2, 2, cores[i % cores.length]); }
  }

  const CENAS = {
    // cidade à meia-noite, loja da Casas X e o relógio virando
    cidade() {
      faixas(['#0a0b1f', '#141537', '#231c4a', '#3a2355']); estrelas(60, 50);
      circ(160, 16, 7, '#f4f1d0'); circ(163, 14, 6, '#0a0b1f');
      predios(108, '#17173a', '#ffd25c', .35, 50);
      r(52, 46, 88, 62, OUT); r(54, 48, 84, 60, '#2b2140');
      const liga = (t % 12) < 9;
      r(58, 52, 76, 16, '#140c1e'); txtC('CASAS X', 55, liga ? '#ff9d2e' : '#5a3010', 2);
      for (let i = 0; i < 5; i++) { r(60 + i * 15, 76, 10, 20, (t + i) % 7 ? '#ffd25c' : '#fff3b0'); r(60 + i * 15, 76, 10, 2, '#a86a1c'); }
      r(54, 98, 84, 10, '#3a2f4c');
      const hora = t < 22 ? `23:59` : '00:00';
      r(72, 22, 48, 20, OUT); r(74, 24, 44, 16, '#1b0f12');
      txtC(hora, 27, t < 22 ? '#ff5c5c' : ((t % 4) < 2 ? '#ffffff' : '#ff3fa4'), 2);
    },
    // multidão correndo para o app no celular gigante
    multidao() {
      faixas(['#3b1f5c', '#5a2470', '#8a2d74', '#c2507a']);
      r(74, 6, 44, 96, OUT); r(76, 8, 40, 92, '#22222e'); r(79, 14, 34, 76, '#ff3fa4');
      if ((t % 10) < 7) { txtC('BLACK', 22, '#ffffff', 2); txtC('FRIDAY', 36, '#ffffff', 2); }
      txtC('-70%', 54, '#ffe066', 3);
      const prog = Math.min(99, t * 4);
      r(81, 80, 30, 5, '#5a1036'); r(81, 80, 30 * prog / 100, 5, '#3ecf8e'); txtC(prog + '%', 74, '#ffffff');
      r(92, 92, 8, 3, '#55556a');
      const cores = ['#4da3ff', '#3ecf8e', '#ffd23f', '#ff7a1a', '#b28dff', '#ff5c5c', '#ffffff'];
      for (let i = 0; i < 70; i++) {
        const lado = i % 2 ? 1 : -1, base = hh(i, 3) * 70, x = lado < 0 ? Math.min(66, base - 10 + (t * (0.6 + hh(i, 4))) % 80) : Math.max(122, W - base + 10 - (t * (0.6 + hh(i, 4))) % 80);
        const y = 78 + (hh(i, 5) * 26 | 0) - ((t + i) % 4 < 2 ? 1 : 0);
        r(x, y, 3, 2, '#f1c7a5'); r(x, y + 2, 3, 4, cores[i % cores.length]); r(x, y + 6, 1, 2, OUT); r(x + 2, y + 6, 1, 2, OUT);
      }
    },
    // sala de servidores pegando fogo
    servidor() {
      faixas(['#0d0b14', '#151221', '#1c1729']);
      r(0, 96, W, 12, '#120f1a');
      [24, 78, 132].forEach((x0, k) => {
        r(x0, 18, 36, 80, OUT); r(x0 + 2, 20, 32, 76, '#2a2a38');
        for (let y = 24; y < 92; y += 6) { r(x0 + 4, y, 28, 4, '#3a3a4c'); for (let l = 0; l < 4; l++) { const verm = t > 8 + k * 3; const pisca = hh(l + y + k * 9, t) > 0.4; r(x0 + 6 + l * 4, y + 1, 2, 2, verm ? (pisca ? '#ff3030' : '#601010') : (pisca ? '#3ecf8e' : '#1a5a3c')); } }
        if (t > 10 + k * 3) for (let s = 0; s < 5; s++) { const vida = (t * 2 + s * 9 + k * 5) % 40; circ(x0 + 18 + Math.sin((vida + s) / 4) * 5, 16 - vida, 2 + (vida / 8 | 0), vida < 20 ? '#5a5a66' : '#3a3a44'); }
        if (t > 14 + k * 3) for (let f = 0; f < 8; f++) r(x0 + 4 + f * 4, 14 - ((t + f * 3) % 5), 3, 4 + ((t + f) % 3), f % 2 ? '#ff7a1a' : '#ffd23f');
      });
      if (t > 6) { const on = (t % 6) < 4; r(48, 2, 96, 14, on ? '#d9263f' : '#5a0f1a'); txtC('ERRO 503', 4, '#ffffff', 2); }
      if (t > 6 && t % 8 < 2) { cx.fillStyle = 'rgba(255,40,40,0.25)'; cx.fillRect(0, 0, W, H); }
    },
    // manchete de jornal
    manchete() {
      faixas(['#2a2236', '#352b45']);
      cx.save(); cx.translate(96, 54); cx.rotate(-0.04); cx.translate(-96, -54);
      r(30, 6, 132, 98, OUT); r(32, 8, 128, 94, '#efe8d6');
      txtC('JORNAL DO VAREJO', 11, '#3a3a3a');
      r(36, 18, 120, 1, '#3a3a3a');
      txtC('CASAS X', 22, '#1a1a1a', 3);
      txtC('FORA DO AR!', 40, '#b01e2e', 2);
      r(38, 56, 46, 40, '#9a9488'); r(40, 58, 42, 36, '#6a665e');
      for (let i = 0; i < 3; i++) { r(44 + i * 12, 70, 10, 24, '#3a3834'); r(46 + i * 12, 72, 2, 2, (t + i) % 4 < 2 ? '#d33' : '#622'); }
      circ(60, 64, 5, '#8a867e');
      for (let y = 58; y < 96; y += 4) r(90, y, 60 - (hh(y, 2) * 18 | 0), 2, '#a8a294');
      cx.restore();
      if (t < 6) { cx.fillStyle = `rgba(255,255,255,${0.6 - t * 0.1})`; cx.fillRect(0, 0, W, H); }
    },
    // reunião de emergência com o Sr. Raimundo
    reuniao() {
      faixas(['#f0d3a0', '#e7c48d']); r(0, 74, W, 34, '#b98d66');
      r(130, 10, 50, 34, OUT); r(132, 12, 46, 30, '#ffffff');
      let px = 136, py = 18;
      for (let i = 1; i < 8; i++) { const nx = 136 + i * 5, ny = 18 + i * 3 + (i % 2 ? -2 : 1); for (let k = 0; k < 5; k++) r(px + (nx - px) * k / 5, py + (ny - py) * k / 5, 2, 2, '#d33'); px = nx; py = ny; }
      txt('VENDAS', 134, 13, '#3a3a3a');
      const pula = (t % 6) < 2 ? -2 : 0;
      sprite('raimundo', 64, 8 + pula, 2, t % 4 < 2 ? 'falar' : 'normal');
      r(10, 70, 172, 8, '#6b4429'); r(10, 70, 172, 2, '#8a5a3c'); r(18, 78, 4, 30, '#5a3a22'); r(170, 78, 4, 30, '#5a3a22');
      for (let i = 0; i < 6; i++) { const vida = (t * 2 + i * 7) % 30, x = 30 + i * 24 + Math.sin(vida / 3 + i) * 6, y = 66 - vida * 1.6; if (y > 0) r(x, y, 6, 8, '#ffffff'); }
      r(4, 10, 40, 26, OUT); r(6, 12, 36, 22, '#7ec6ff');
    },
    // a equipe no escritório e o Hélio
    equipe() {
      faixas(['#f0d3a0', '#e7c48d']); r(0, 80, W, 28, '#d9b98a');
      r(10, 8, 60, 30, OUT); r(12, 10, 56, 26, '#f7f3ea');
      ['#e2604a', '#f5c542', '#3ecf8e'].forEach((c, i) => { r(13 + i * 18, 11, 16, 3, c); for (let k = 0; k < 3; k++) if (hh(i, k) > 0.3) r(15 + i * 18 + (k % 2) * 6, 17 + k * 5, 4, 4, ['#ffe066', '#ffb3c7', '#a8d8ff'][k]); });
      ['ana', 'diego', 'bruno', 'carla'].forEach((id, i) => {
        const x = 8 + i * 36, b = Math.sin((t + i * 3) / 3) > 0.6 ? -1 : 0;
        sprite(id, x, 42 + b);
        r(x - 2, 72, 36, 6, '#8a5a3c'); r(x + 8, 62, 16, 10, OUT); r(x + 9, 63, 14, 8, '#1d3557'); r(x + 10, 65, 3 + (hh(i, t) * 9 | 0), 1, '#3ecf8e');
      });
      sprite('helio', 148, 30 + ((t % 8) < 4 ? 0 : -1), 1.4, t % 4 < 2 ? 'falar' : 'normal');
    },
    // calendário: faltam 30 dias
    calendario() {
      faixas(['#3a0f1e', '#5a1426', '#7a1a2c', '#9a2432']);
      for (let f = 0; f < 40; f++) { const x = f * 5, h = 8 + ((t + f * 3) % 7) * 2; r(x, H - h, 4, h, f % 2 ? '#ff7a1a' : '#ffd23f'); r(x + 1, H - h - 3, 2, 3, '#ffe9a0'); }
      r(56, 8, 80, 80, OUT); r(58, 10, 76, 76, '#ffffff'); r(58, 10, 76, 16, '#d9263f');
      txtC('BLACK FRIDAY', 15, '#ffffff');
      const n = t < 10 ? String(Math.max(30, 60 - t * 3)) : '30';
      txtC(n, 32, '#1a1a1a', 6);
      txtC('DIAS', 74, '#d9263f', 2);
    },
    // vitória: festa e vendas recorde
    festa() {
      faixas(['#1d3a6b', '#2a5a9a', '#3f7fc4']); r(0, 82, W, 26, '#2a2440');
      r(118, 8, 66, 44, OUT); r(120, 10, 62, 40, '#ffffff'); txt('VENDAS', 124, 12, '#3a3a3a');
      let px = 124, py = 44;
      for (let i = 1; i <= Math.min(10, t); i++) { const nx = 124 + i * 5.5, ny = 44 - i * 2.8 - (i % 2 ? 1 : 0); for (let k = 0; k < 5; k++) r(px + (nx - px) * k / 5, py + (ny - py) * k / 5, 2, 2, '#2fbf7f'); px = nx; py = ny; }
      if (t > 10) txt('RECORDE!', 140, 40, (t % 4) < 2 ? '#d9263f' : '#ff7a1a');
      ['ana', 'diego', 'bruno', 'carla', 'helio'].forEach((id, i) => sprite(id, 4 + i * 22, 50 - Math.abs(Math.sin((t + i * 2) / 2.5)) * 8, 1, 'falar'));
      confete(60);
    },
    // parcial: app no ar, mas remendado
    remendo() {
      faixas(['#2e2458', '#4a2f6a', '#6b3a78']);
      r(70, 6, 52, 98, OUT); r(72, 8, 48, 94, '#22222e'); r(75, 14, 42, 78, '#e8eef5');
      for (let y = 18; y < 88; y += 8) { const quebrado = hh(y, t >> 1) > 0.65; r(78, y, 36, 5, quebrado ? '#ff5c5c' : '#a3c4ff'); if (quebrado) r(78 + (hh(y, t) * 30 | 0), y + 1, 6, 3, '#22222e'); }
      r(84, 44, 26, 8, '#f1c7a5'); r(93, 40, 8, 16, '#f1c7a5'); r(86, 46, 2, 2, '#c99'); r(106, 46, 2, 2, '#c99');
      r(8, 8, 40, 12, '#d9263f'); txt('AO VIVO', 12, 11, (t % 6) < 4 ? '#ffffff' : '#ffb3b3');
      sprite('marina', 140, 46, 1.6, t % 4 < 2 ? 'falar' : 'normal');
    },
  };

  function desenhar() { if (!cx || !CENAS[atual]) return; cx.clearRect(0, 0, W, H); CENAS[atual](); t++; }
  return {
    existe: (id) => !!CENAS[id],
    mostrar(canvas, id) {
      if (cv !== canvas) { cv = canvas; cv.width = W; cv.height = H; cx = cv.getContext('2d'); }
      if (atual !== id) { atual = id; t = 0; }
      desenhar();
      if (!timer) timer = setInterval(desenhar, 100);
    },
    parar() { clearInterval(timer); timer = null; atual = null; },
  };
})();
