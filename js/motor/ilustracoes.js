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
  // personagem de corpo inteiro (32x56), com sombra no chão
  const pessoa = (id, x, y, esc = 1, quadro = 'normal', pose = 'parado') => { cx.imageSmoothingEnabled = false; cx.fillStyle = 'rgba(0,0,0,0.3)'; cx.fillRect(Math.round(x + 5 * esc), Math.round(y + 54 * esc), Math.round(22 * esc), 2); cx.drawImage(Pixel.corpo(id, quadro, pose), Math.round(x), Math.round(y), Math.round(32 * esc), Math.round(56 * esc)); };
  const passo = () => ((t >> 1) % 2 ? 'andar1' : 'andar2');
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

  // ---------- utilitários das cenas dramáticas ----------
  const chuva = (n, cor = 'rgba(170,190,255,0.55)', vel = 7) => { for (let i = 0; i < n; i++) { const x = (hh(i, 31) * (W + 40) - (t * vel * 0.4) + i * 3) % (W + 40) - 20, y = (hh(i, 32) * H + t * vel * (1 + hh(i, 33))) % H; cx.fillStyle = cor; cx.fillRect(x | 0, y | 0, 1, 4); cx.fillRect((x - 1) | 0, (y + 4) | 0, 1, 2); } };
  const chuvaEm = (x, y, w, h, n, cor, vel) => { cx.save(); cx.beginPath(); cx.rect(x, y, w, h); cx.clip(); chuva(n, cor, vel); cx.restore(); };
  const veu = (cor, a) => { cx.fillStyle = `rgba(${cor},${a})`; cx.fillRect(0, 0, W, H); };
  const relogioDig = (s, x, y, cor) => { r(x - 2, y - 2, Pixel.larguraTexto(s, 1) + 4, 9, OUT); txt(s, x, y, cor); };
  // painel = true: frente fechada da mesa (esconde as pernas de quem está sentado atrás)
  function mesa(x, y, ligado = true, cor = '#3ecf8e', painel = false) {
    r(x, y, 40, 4, '#6b4429');
    if (painel) { r(x + 1, y + 4, 38, 22, '#5a3a22'); r(x + 1, y + 4, 38, 1, '#3a2414'); r(x + 33, y + 4, 6, 22, '#4a2e1a'); r(x + 6, y + 10, 10, 1, '#6b4a30'); }
    else { r(x + 2, y + 4, 3, 16, '#4a2e1a'); r(x + 35, y + 4, 3, 16, '#4a2e1a'); }
    r(x + 10, y - 13, 20, 13, OUT); r(x + 11, y - 12, 18, 11, ligado ? '#1d3557' : '#0b0b12'); if (ligado) for (let k = 0; k < 3; k++) r(x + 13, y - 10 + k * 3, 4 + (hh(k, x + (t >> 2)) * 11 | 0), 1, cor);
    r(x + 18, y - 2, 4, 2, OUT);
  }
  function raio(x0) { let x = x0; cx.fillStyle = '#fffbe0'; for (let y = 0; y < 60; y += 4) { const nx = x + (hh(y, x0 + t) * 10 - 5); cx.fillRect(Math.min(x, nx) | 0, y, Math.abs(nx - x) + 1, 4); x = nx; } }
  function guardaChuva(x, y, cor = '#141418') {
    r(x - 7, y, 15, 2, cor); r(x - 5, y - 2, 11, 2, cor); r(x - 2, y - 3, 5, 1, cor); r(x, y + 2, 1, 6, '#5a5a66');
    r(x - 2, y + 7, 5, 4, '#2a2a33'); r(x - 2, y + 11, 5, 9, '#1b1b22'); r(x - 2, y + 20, 2, 3, OUT); r(x + 1, y + 20, 2, 3, OUT);
  }
  // caneca de chopp com espuma e bolha pulando (11x12)
  function caneca(x, y) {
    r(x, y, 9, 12, OUT);
    r(x + 1, y + 1, 7, 2, '#fff6e0');                                                      // espuma
    r(x + 1, y + 3, 7, 8, '#f0a832'); r(x + 1, y + 3, 2, 8, '#ffc86a'); r(x + 6, y + 5, 2, 6, '#c98420');
    r(x + 9, y + 4, 2, 1, OUT); r(x + 10, y + 5, 1, 3, OUT); r(x + 9, y + 8, 2, 1, OUT);   // alça
    if ((t + x) % 5 < 2) r(x + 3, y - 1, 1, 1, '#fff6e0');
  }
  // nota musical de 5x7, para a música "aparecer" no ar
  const notaMus = (x, y, c) => { r(x, y + 4, 3, 3, c); r(x + 2, y, 1, 5, c); r(x + 3, y, 2, 2, c); };
  const FESTA = ['#ffd23f', '#3ecf8e', '#ff5c8a', '#4da3ff'];

  // nuvem de briga de desenho animado
  function nuvemBriga(x0, y0) {
    for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2 + t * 0.3; circ(x0 + Math.cos(a) * 16, y0 + Math.sin(a) * 10, 9 + (hh(k, t) * 3 | 0), k % 2 ? '#e9e2d4' : '#d4ccbb'); }
    circ(x0, y0, 14, '#f4efe4');
    ['#ffd23f', '#ff7a1a', '#ffffff'].forEach((c, k) => { const a = t * 0.5 + k * 2.1; r(x0 + Math.cos(a) * 24, y0 - 14 + Math.sin(a) * 6, 3, 3, c); r(x0 + Math.cos(a) * 24 - 1, y0 - 13 + Math.sin(a) * 6, 5, 1, c); });
    if (t % 6 < 3) { r(x0 - 10 + (t % 5) * 4, y0 - 4, 4, 3, '#f1c7a5'); } else { r(x0 + 4, y0 + 3, 6, 3, '#2d3550'); }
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
    servidor(...args) {
      faixas(['#0d0b14', '#151221', '#1c1729']);
      r(0, 96, W, 12, '#120f1a');
      [24, 78, 132].forEach((x0, k) => {
        r(x0, 18, 36, 80, OUT); r(x0 + 2, 20, 32, 76, '#2a2a38');
        for (let y = 24; y < 92; y += 6) { r(x0 + 4, y, 28, 4, '#3a3a4c'); for (let l = 0; l < 4; l++) { const verm = t > 8 + k * 3; const pisca = hh(l + y + k * 9, t) > 0.4; r(x0 + 6 + l * 4, y + 1, 2, 2, verm ? (pisca ? '#ff3030' : '#601010') : (pisca ? '#3ecf8e' : '#1a5a3c')); } }
        if (t > 10 + k * 3) for (let s = 0; s < 5; s++) { const vida = (t * 2 + s * 9 + k * 5) % 40; circ(x0 + 18 + Math.sin((vida + s) / 4) * 5, 16 - vida, 2 + (vida / 8 | 0), vida < 20 ? '#5a5a66' : '#3a3a44'); }
        if (t > 14 + k * 3) for (let f = 0; f < 8; f++) r(x0 + 4 + f * 4, 14 - ((t + f * 3) % 5), 3, 4 + ((t + f) % 3), f % 2 ? '#ff7a1a' : '#ffd23f');
      });
      if (t > 6) { const on = (t % 6) < 4; r(48, 2, 96, 14, on ? '#d9263f' : '#5a0f1a'); txtC('ERRO 503', 4, '#ffffff', 2); }
      if (args.length) relogioDig(args.join(':'), 156, 4, (t % 10) < 6 ? '#ff5c5c' : '#7a1a22');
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
        r(x - 2, 72, 36, 6, '#8a5a3c'); r(x - 1, 78, 34, 30, '#6b4429'); r(x - 1, 78, 34, 1, '#4a2e1a'); r(x + 27, 78, 6, 30, '#5a3a22'); r(x + 8, 62, 16, 10, OUT); r(x + 9, 63, 14, 8, '#1d3557'); r(x + 10, 65, 3 + (hh(i, t) * 9 | 0), 1, '#3ecf8e');
      });
      pessoa('helio', 152, 46 + ((t % 8) < 4 ? 0 : -1), 1, t % 4 < 2 ? 'falar' : 'normal');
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
      ['ana', 'diego', 'bruno', 'carla', 'helio'].forEach((id, i) => pessoa(id, 2 + i * 22, 30 - Math.abs(Math.sin((t + i * 2) / 2.5)) * 8, 1, 'falar', Math.sin((t + i * 2) / 2.5) > 0.3 ? 'bravo' : 'parado'));
      confete(60);
    },
    // ===== prólogo e cenas da sprint =====
    // madrugada da queda: escritório escuro, telas vermelhas, cafés e relógio sincronizado com a fala
    madrugada(...args) {
      const hora = args.length ? args.join(':') : '03:17';
      faixas(['#0c0a18', '#141022', '#1a1430']); estrelas(20, 30);
      r(8, 6, 70, 34, OUT); r(10, 8, 66, 30, '#101a3a'); predios(38, '#0b0f26', '#ffd25c', .12, 77);
      r(0, 78, W, 30, '#1a1426');
      const alerta = (t % 8) < 4;
      ['ana', 'diego', 'carla'].forEach((id, i) => {
        const x = 18 + i * 60;
        sprite(id, x + 4, 44 + (Math.sin((t + i * 4) / 4) > 0.7 ? -1 : 0), 1, t % 6 < 3 && i === (t / 12 | 0) % 3 ? 'falar' : 'normal');
        mesa(x, 74, true, alerta ? '#ff5c5c' : '#ff9d9d', true);
        r(x + 32, 69, 3, 5, '#e8e1d0'); r(x + 32, 69, 3, 1, '#5a3a22');   // café
        cx.fillStyle = `rgba(255,40,60,${alerta ? 0.18 : 0.08})`; cx.fillRect(x + 4, 50, 32, 24);
      });
      relogioDig(hora, 150, 10, (t % 10) < 6 ? '#ff5c5c' : '#7a1a22');
      if (alerta) veu('200,20,40', 0.08);
    },
    // primeiro dia do novo gerente: sol nascendo e a sede da Casas X
    chegada() {
      faixas(['#ffcf8a', '#ffb070', '#ff9a6a', '#f08a7a', '#c97a9a']);
      circ(150, 70 - Math.min(20, t * 0.4), 14, '#fff2b0');
      predios(92, '#a06a7a', '#ffe9b0', .2, 12);
      r(46, 30, 100, 64, OUT); r(48, 32, 96, 62, '#f3e6d6');
      r(52, 36, 88, 14, '#d9263f'); txtC('CASAS X', 39, '#ffffff', 2);
      for (let y = 54; y < 86; y += 10) for (let x = 54; x < 138; x += 14) r(x, y, 10, 7, (hh(x, y) > 0.5) ? '#9fd0ff' : '#cfe8ff');
      r(88, 80, 16, 14, '#6b4429');
      r(0, 94, W, 14, '#8a8a96'); r(0, 94, W, 2, '#b0b0bc');
      // você: figura pequena caminhando com crachá
      const x = Math.min(84, -10 + t * 1.2), passo = (t % 4) < 2;
      r(x, 76, 6, 6, '#f1c7a5'); r(x, 74, 6, 3, '#3a2a1a'); r(x - 1, 82, 8, 8, '#2d6cdf'); r(x + 2, 83, 2, 3, '#ffffff');
      r(x, 90, 2, 4, OUT); r(x + 4, 90, 2, 4, OUT); if (passo) r(x + 4, 90, 2, 3, '#2d3550');
      if (t > 70) txtC('BEM-VINDO', 22, (t % 6) < 3 ? '#d9263f' : '#1a1220', 1);
    },
    // jornal na TV: a notícia sorteada (ver NOTICIAS em dados/cenas.js)
    jornaltv(tema = 'tempo') {
      const TV = {
        tempo:    ['ALERTA: FRENTE FRIA', 'TEMPESTADES FORTES NAS PROXIMAS SEMANAS - DEFESA CIVIL EM ALERTA - '],
        jogo:     ['LANCAMENTO DO ANO', 'LENDA DE AURORA 6 CHEGA SEMANA QUE VEM - FILAS NOS SHOPPINGS - '],
        gripe:    ['SURTO DE GRIPE', 'PROCURA POR ATENDIMENTO DOBROU - VACINE-SE - '],
        transito: ['OBRAS NA AVENIDA', 'DUAS FAIXAS INTERDITADAS ATE O FIM DO MES - '],
        rival:    ['CONCORRENCIA', 'LOJA RIVAL LANCA APP PARA A BLACK FRIDAY - '],
      }[tema] || ['PLANTAO', 'ULTIMAS NOTICIAS - '];
      faixas(['#2a2236', '#352b45']); r(0, 92, W, 16, '#4a3a2a');
      r(26, 4, 140, 86, OUT); r(29, 7, 134, 80, '#0e2a4a');
      r(29, 7, 74, 58, '#1d4a7a');                                                    // quadro da notícia
      if (tema === 'tempo') {
        for (let k = 0; k < 6; k++) r(34 + k * 11, 12 + (k % 3) * 14, 9, 7, '#2f6a4a');
        for (let k = 0; k < 40; k++) { const a = k * 0.5 + t * 0.15, rr = k * 0.6; r(66 + Math.cos(a) * rr, 36 + Math.sin(a) * rr * 0.7, 2, 2, k % 3 ? '#e8eef5' : '#9aa8c0'); }
        if ((t % 10) < 5) { r(60, 32, 10, 7, '#ffd23f'); r(63, 39, 4, 6, '#ffd23f'); r(61, 44, 3, 3, '#ffd23f'); }
      } else if (tema === 'jogo') {                                                    // controle de videogame piscando
        r(46, 26, 40, 18, '#e8e1d0'); r(44, 30, 6, 14, '#e8e1d0'); r(82, 30, 6, 14, '#e8e1d0');
        r(52, 32, 8, 2, OUT); r(55, 29, 2, 8, OUT); r(74, 30, 3, 3, (t % 6) < 3 ? '#d9263f' : '#ffd23f'); r(78, 34, 3, 3, '#2fbf7f');
        txt('NOVO', 54, 14, '#ffd23f');
      } else if (tema === 'gripe') {                                                   // termômetro subindo
        r(62, 14, 6, 34, '#e8e1d0'); r(60, 46, 10, 8, '#d9263f'); r(64, 48 - Math.min(30, (t % 40)), 2, Math.min(30, (t % 40)), '#d9263f');
        txt('39', 74, 22, '#ffffff', 2);
      } else if (tema === 'transito') {                                                // cones e faixa interditada
        r(29, 40, 74, 25, '#55555f'); for (let k = 0; k < 6; k++) r(32 + k * 12, 51, 6, 2, '#ffd23f');
        for (let k = 0; k < 3; k++) { const cxk = 42 + k * 20; r(cxk, 30, 4, 4, '#ff7a1a'); r(cxk - 2, 34, 8, 4, '#ffffff'); r(cxk - 3, 38, 10, 4, '#ff7a1a'); }
      } else if (tema === 'rival') {                                                   // celular com app concorrente
        r(56, 12, 22, 40, OUT); r(58, 15, 18, 32, '#8a5cff'); txt('APP', 60, 26, '#ffffff'); r(64, 48, 6, 2, '#888');
        if ((t % 8) < 4) txt('-70', 82, 20, '#ffd23f');
      }
      // apresentadora
      r(118, 24, 18, 18, '#c98e6a'); r(116, 20, 22, 8, '#3a2418'); r(116, 26, 4, 18, '#3a2418'); r(134, 26, 4, 18, '#3a2418');
      r(122, 31, 2, 2, OUT); r(130, 31, 2, 2, OUT); r(124, 37, t % 4 < 2 ? 6 : 4, 2, '#8a3a3a');
      r(110, 44, 34, 21, '#2d3550'); r(124, 44, 6, 8, '#ffffff');
      r(29, 65, 134, 10, '#d9263f'); txt(TV[0], 33, 68, '#ffffff');
      cx.save(); cx.beginPath(); cx.rect(29, 75, 134, 12); cx.clip();
      r(29, 75, 134, 12, '#14141c');
      const tick = TV[1];
      const larg = Pixel.larguraTexto(tick, 1), x0 = 163 - (t * 2) % larg;
      txt(tick, x0, 79, '#ffe066'); txt(tick, x0 + larg, 79, '#ffe066');
      cx.restore();
      r(90, 90, 12, 3, OUT);
    },
    // atestado: quarto escuro, chuva na janela, celular acendendo
    atestado(id = 'ana') {
      faixas(['#14182c', '#1a1f38']);
      r(120, 8, 50, 40, OUT); r(122, 10, 46, 36, '#2a3560'); chuvaEm(122, 10, 46, 36, 40, 'rgba(160,180,255,0.5)', 4);
      r(120, 8, 50, 2, OUT); r(144, 10, 2, 36, OUT); r(122, 26, 46, 2, OUT);
      r(10, 60, 120, 30, '#3a2f4c'); r(10, 56, 30, 14, '#e8e1d0');     // cama e travesseiro
      sprite(id, 12, 34, 1, (t % 30) < 4 ? 'piscar' : 'normal');
      r(36, 62, 96, 26, '#5a4a8a'); for (let x = 40; x < 128; x += 8) r(x, 66 + (x % 16 ? 0 : 2), 4, 2, '#7a6aaa');
      r(140, 74, 30, 4, '#6b4429'); r(144, 78, 3, 20, '#4a2e1a');       // criado-mudo
      const vib = (t % 10) < 5;
      r(148 + (vib ? (t % 2) : 0), 68, 10, 6, OUT); r(149 + (vib ? (t % 2) : 0), 69, 8, 4, vib ? '#9fd0ff' : '#203050');
      if (vib) cx.fillStyle = 'rgba(160,210,255,0.15)', cx.fillRect(130, 50, 46, 30);
      r(162, 64, 2, 10, '#e8e1d0'); r(162, 72, 2, 2, '#d9263f');        // termômetro
      relogioDig('06:12', 150, 92, '#ff5c5c');
      veu('10,10,30', 0.25);
    },
    // despedida: alguém sai com a caixa, a mesa vazia
    despedida(id = 'diego') {
      faixas(['#3a2a48', '#4a3254', '#5a3a5a']); r(0, 84, W, 24, '#2a2034');
      r(10, 10, 60, 40, OUT); r(12, 12, 56, 36, '#5a4a7a'); chuvaEm(12, 12, 56, 36, 40, 'rgba(200,200,255,0.45)', 3);
      mesa(24, 70, false);
      r(150, 20, 30, 64, OUT); r(152, 22, 26, 62, '#6b4429'); r(172, 52, 3, 3, '#ffd23f');
      r(152, 12, 26, 7, '#1a6a3a'); txt('SAIDA', 155, 13, '#ffffff');
      const x = 70 + Math.min(60, t * 0.5);
      pessoa(id, x, 30, 1, 'normal', t * 0.5 < 60 ? passo() : 'parado');
      r(x + 4, 60, 24, 14, '#b9895a'); r(x + 4, 60, 24, 2, '#8a6a3a'); r(x + 4, 60, 1, 14, '#8a6a3a'); r(x + 27, 60, 1, 14, '#8a6a3a');   // caixa nas mãos
      r(x + 8, 56, 5, 5, '#e8e1d0'); r(x + 17, 55, 6, 6, '#ffd23f');      // caneca e foto
      veu('20,10,40', 0.15);
    },
    // tempestade vista da janela do escritório
    tempestade() {
      const flash = (t % 37) < 2 || (t % 53) < 1;
      faixas(flash ? ['#9aa0c0', '#7a80a0'] : ['#141626', '#1c1f34', '#262a42']);
      for (let k = 0; k < 6; k++) circ((k * 40 + t * 0.6) % (W + 40) - 20, 10 + (k % 2) * 6, 18, flash ? '#c0c4dc' : '#2c3048');
      predios(70, flash ? '#4a4e68' : '#10121e', '#ffd25c', .25, 9);
      if (flash) raio(40 + (t * 13) % 110);
      chuva(90, 'rgba(170,190,255,0.6)', 8);
      // árvore curvando no vento
      const vento = Math.sin(t / 3) * 3;
      r(20, 52, 3, 20, '#3a2a1a'); circ(22 + vento, 48, 9, '#1f4a2a'); circ(28 + vento * 1.3, 44, 6, '#2a5a34');
      // moldura da janela + mesa com monitor + relógio 15:40
      r(0, 70, W, 38, '#2a2436'); r(0, 0, W, 3, OUT); r(94, 0, 3, 70, OUT); r(0, 68, W, 3, OUT);
      relogioDig('15:40', 150, 76, '#ff5c5c');
      sprite('tiao', 112, 62, 1, t % 4 < 2 ? 'falar' : 'normal'); mesa(108, 92, true, '#3ecf8e', true);
    },
    // apagão: tudo escuro, só lanternas de celular e relâmpagos
    apagao() {
      const flash = (t % 29) < 2;
      faixas(flash ? ['#5a5a7a', '#3a3a52'] : ['#06060c', '#0a0a14']);
      if (t < 4) veu('255,255,255', 0.5 - t * 0.12);
      ['ana', 'diego', 'bruno', 'carla'].forEach((id, i) => {
        const x = 14 + i * 44;
        sprite(id, x, 46, 1); mesa(x - 4, 76, false, '#3ecf8e', true);
        const lx = x + 16 + Math.sin((t + i * 5) / 5) * 10;
        cx.fillStyle = 'rgba(255,250,200,0.13)'; cx.beginPath(); cx.moveTo(x + 16, 60); cx.lineTo(lx - 14, 0); cx.lineTo(lx + 14, 0); cx.closePath(); cx.fill();
        r(x + 15, 58, 3, 4, '#fffbe0');
      });
      veu('0,0,10', flash ? 0.1 : 0.55);
      chuva(30, 'rgba(120,140,200,0.35)', 8);
      if ((t % 12) < 7) txtC('SEM ENERGIA', 6, '#ff5c5c');
    },
    // acidente: estrada molhada à noite, farol na contramão, depois a batida
    acidente(id = 'diego') {
      faixas(['#05060e', '#0a0c1a', '#101428']);
      r(0, 56, W, 52, '#16161e');
      cx.fillStyle = '#22222c'; cx.beginPath(); cx.moveTo(86, 56); cx.lineTo(106, 56); cx.lineTo(W, H); cx.lineTo(0, H); cx.closePath(); cx.fill();
      for (let k = 0; k < 6; k++) { const z = ((k * 8 + t * 2) % 48), y = 58 + z, w = 1 + z / 10; r(96 - w / 2, y, w, 2 + z / 12, '#e8e1a0'); }
      const bateu = t > 22;
      if (!bateu) {
        const s = 2 + t * 0.6;                                          // farol se aproximando
        circ(96 - s * 0.9, 62 + s * 0.3, 2 + s * 0.35, '#fffbe0'); circ(96 + s * 0.9, 62 + s * 0.3, 2 + s * 0.35, '#fffbe0');
        cx.fillStyle = `rgba(255,250,220,${Math.min(0.5, t * 0.02)})`; cx.fillRect(0, 0, W, H);
        sprite(id, 80, 58, 1); r(60, 84, 72, 24, OUT); r(62, 86, 68, 22, '#2a2a3a'); r(82, 78, 28, 4, OUT); r(80, 80, 4, 6, OUT); r(108, 80, 4, 6, OUT); r(91, 82, 10, 4, OUT);   // motorista atrás do volante e do painel
      } else {
        const sirene = (t % 4) < 2;
        veu(sirene ? '255,30,40' : '40,90,255', 0.18);
        if (t < 26) veu('255,255,255', 0.9 - (t - 22) * 0.2);
        for (let k = 0; k < 14; k++) r(70 + hh(k, 3) * 60, 70 + hh(k, 4) * 30, 2, 1, '#cfe8ff');   // vidro
        r(60, 70, 70, 20, '#3a3a4a'); r(62, 66, 40, 6, '#4a4a5a');
      }
      chuva(70, 'rgba(160,180,255,0.5)', 9);
    },
    // hospital: leito, monitor cardíaco e flores
    hospital(id = 'diego') {
      faixas(['#dff0ee', '#cfe6e4']); r(0, 84, W, 24, '#b8d4d0');
      r(140, 8, 44, 34, OUT); r(142, 10, 40, 30, '#a8d8ff'); circ(170, 18, 5, '#fff2b0');
      r(20, 62, 110, 22, '#ffffff'); r(20, 84, 4, 20, '#8a9a9a'); r(126, 84, 4, 20, '#8a9a9a'); r(16, 50, 4, 54, '#8a9a9a');
      sprite(id, 22, 38, 1, (t % 30) < 3 ? 'piscar' : 'normal');
      r(46, 64, 82, 18, '#9fd0ff'); r(28, 62, 14, 12, '#ffffff'); r(30, 66, 10, 4, '#f4f4f4');   // lençol e gesso no braço
      r(140, 48, 40, 30, OUT); r(142, 50, 36, 26, '#0b1a16');                                  // monitor
      for (let x = 0; x < 34; x++) { const fase = (x + t * 2) % 34, y = fase === 10 ? -8 : fase === 11 ? 6 : fase === 12 ? -3 : 0; r(143 + x, 64 + y, 1, 1, '#3ecf8e'); }
      txt('72', 166, 52, '#3ecf8e');
      r(150, 84, 20, 4, '#6b4429'); r(156, 78, 8, 6, '#3a8adf'); ['#ff5c8a', '#ffd23f', '#ff7a1a'].forEach((c, k) => circ(155 + k * 5, 75, 2, c));
    },
    // portaria vazia: a cadeira do Seu Osvaldo
    portaria() {
      faixas(['#3a3446', '#463e52']); r(0, 80, W, 28, '#2e2838');
      r(40, 56, 90, 26, '#6b4429'); r(40, 56, 90, 3, '#8a5a3c'); txt('PORTARIA', 66, 64, '#e8d8b8');
      r(140, 52, 16, 4, '#3a2a4a'); r(142, 56, 12, 16, '#4a3a5a'); r(144, 72, 2, 10, OUT); r(152, 72, 2, 10, OUT);   // cadeira vazia
      r(100, 48, 6, 8, '#e8e1d0');                                                                                  // café esfriando
      for (let k = 0; k < 3; k++) { const v = (t + k * 6) % 18; if (v < 12) r(101 + Math.sin((v + k) / 2) * 2, 44 - v, 1, 2, 'rgba(255,255,255,0.4)'); }
      r(60, 30, 22, 18, OUT); r(62, 32, 18, 14, '#c9b8a0'); circ(71, 37, 3, '#8a7a6a'); r(66, 41, 10, 5, '#6a5a4a');   // foto
      r(60, 30, 4, 4, '#111111'); r(78, 30, 4, 4, '#111111'); r(62, 30, 18, 2, '#111111');                           // fita de luto
      r(150, 10, 34, 26, OUT); r(152, 12, 30, 22, '#4a5a7a'); chuvaEm(152, 12, 30, 22, 30, 'rgba(200,210,255,0.4)', 3);
      veu('20,15,30', 0.3);
    },
    // velório: chuva fina, guarda-chuvas pretos e flores
    funeral() {
      faixas(['#5a6070', '#6a7080', '#7a8090']); r(0, 74, W, 34, '#3a4a3a'); r(0, 74, W, 2, '#4a5a4a');
      for (let k = 0; k < 5; k++) { const x = 8 + k * 40; r(x, 62, 10, 14, '#8a8a96'); r(x + 1, 60, 8, 2, '#9a9aa6'); }      // lápides ao fundo
      r(80, 54, 33, 26, '#a0a0ac'); r(82, 50, 29, 4, '#b0b0bc'); txt('OSVALDO', 83, 60, '#4a4a56'); r(95, 67, 3, 9, '#7a7a86'); r(92, 70, 9, 2, '#7a7a86');                       // lápide principal
      ['#ffffff', '#ffd23f', '#ff8aa8', '#ffffff'].forEach((c, k) => { circ(88 + k * 5, 80, 2, c); r(88 + k * 5, 82, 1, 4, '#2a5a2a'); });
      [30, 52, 132, 154, 70, 116].forEach((x, k) => guardaChuva(x, 66 - (k > 3 ? 4 : 0) + (Math.sin((t + k * 7) / 9) > 0.9 ? 1 : 0)));
      chuva(60, 'rgba(220,225,240,0.45)', 5);
      veu('40,45,60', 0.2);
    },
    // briga: dois personagens e a nuvem de pancadaria de desenho animado
    briga(a = 'diego', b = 'raimundo') {
      faixas(['#f0d3a0', '#e7c48d']); r(0, 80, W, 28, '#c9a878');
      mesa(6, 84, true); mesa(146, 84, true);
      const tre = (t % 2) ? 1 : -1;
      if (t < 8) { pessoa(a, 36 + t * 3, 30, 1, 'falar', t < 5 ? passo() : 'bravo'); pessoa(b, 124 - t * 3, 30, 1, 'falar', t < 5 ? passo() : 'bravo'); }
      else {
        pessoa(a, 66 + tre, 30, 1, 'falar', 'bravo'); pessoa(b, 94 - tre, 30, 1, 'falar', 'bravo');   // pés e punhos escapando da nuvem
        nuvemBriga(96 + tre, 56);
        for (let k = 0; k < 6; k++) { const a2 = t * 0.4 + k; r(96 + Math.cos(a2) * (30 + k * 4), 50 + Math.sin(a2) * 20 - (t % 20), 6, 7, '#ffffff'); }   // papéis voando
        r(40 + (t % 30), 92 - Math.abs(Math.sin(t / 3)) * 10, 10, 3, '#4a3a2a');   // cadeira caindo
        if (t % 10 < 5) txt('POW!', 128, 20, '#d9263f', 2); else txt('CRASH!', 10, 24, '#ff7a1a', 2);
      }
      if (t > 8 && t % 14 < 2) veu('255,255,255', 0.4);
    },
    // intriga: cochicho na copa e alguém escutando atrás da porta
    intriga(a = 'diego', b = 'ana') {
      faixas(['#e8dcc8', '#dccfb8']); r(0, 82, W, 26, '#b8a68a');
      r(20, 40, 22, 42, OUT); r(22, 42, 18, 38, '#5a5a6a'); r(25, 46, 12, 8, '#1a1a22'); r(28, 62, 6, 6, '#e8e1d0');   // máquina de café
      pessoa(a, 48, 28, 1, t % 6 < 3 ? 'falar' : 'normal'); pessoa('bruno', 82, 28, 1);
      if (t % 12 < 8) { r(64, 34, 26, 12, '#ffffff'); r(64, 34, 26, 1, OUT); r(68, 46, 3, 3, '#ffffff'); txt('PSST', 68, 37, '#5a5a6a'); }
      r(140, 18, 6, 64, '#6b4429'); r(146, 18, 46, 64, '#2a2030');   // porta entreaberta
      pessoa(b, 150, 28, 1, (t % 20) < 2 ? 'piscar' : 'normal'); cx.fillStyle = 'rgba(20,10,30,0.45)'; cx.fillRect(146, 18, 46, 64);
      if (t > 15 && t % 8 < 5) { r(162, 41, 2, 2, '#ffffff'); r(162, 42, 1, 1, OUT); r(168, 41, 2, 2, '#ffffff'); r(168, 42, 1, 1, OUT); txt('!', 176, 30, '#ff5c5c', 2); }
    },

    // happy hour: o escritório vira bar — chopp, caixa de som e gente dançando
    happyhour(...ids) {
      if (!ids.length) ids = ['ana', 'diego', 'bruno', 'carla'];
      faixas(['#2a1b40', '#38214f', '#46275a']);
      r(0, 86, W, 22, '#3a2a48'); r(0, 86, W, 2, '#4e3a60');                               // chão
      // janela: a cidade acesa lá fora, já de noite
      r(8, 12, 54, 36, OUT); r(10, 14, 50, 32, '#15183a');
      cx.save(); cx.beginPath(); cx.rect(10, 14, 50, 32); cx.clip(); estrelas(18, 42); predios(46, '#0d1030', '#ffd25c', .45, 21); cx.restore();
      r(34, 12, 2, 36, OUT); r(8, 28, 54, 2, OUT);
      // cordão de luzinhas piscando no teto
      for (let i = 0; i < 13; i++) {
        const x = i * 16, y = 3 + Math.abs(Math.sin(i * 1.1)) * 4, on = (t + i) % 4 < 2;
        r(x, y, 16, 1, '#5a4a6a'); r(x + 7, y + 1, 2, 3, on ? FESTA[i % 4] : '#4a3a58');
        if (on) circ(x + 8, y + 3, 3, 'rgba(255,230,160,0.08)');
      }
      // mesa de reunião empurrada para o canto: barril de chopp e canecas de reserva
      r(118, 58, 60, 4, '#6b4429'); r(118, 58, 60, 1, '#8a5a3c'); r(122, 62, 3, 26, '#4a2e1a'); r(172, 62, 3, 26, '#4a2e1a');
      r(140, 42, 18, 16, '#b9895a'); r(140, 42, 18, 2, '#8a6a3a'); r(152, 42, 6, 16, '#8a6a3a');
      r(139, 46, 20, 1, '#6b4a30'); r(139, 53, 20, 1, '#6b4a30'); r(136, 50, 4, 2, '#7a7a86');
      caneca(126, 46); caneca(162, 46);
      // caixa de som pulsando no outro canto
      const pulso = (t % 4) < 2 ? 1 : 0;
      r(4, 62, 24, 26, OUT); r(6, 64, 20, 22, '#2a2a36');
      circ(16, 72, 6 + pulso, '#17171f'); circ(16, 72, 3 + pulso, '#4a4a5c'); r(10, 81, 12, 3, '#3a3a48');
      // feixes de luz colorida varrendo a sala
      ['rgba(255,210,63,0.10)', 'rgba(62,207,142,0.10)', 'rgba(255,92,138,0.10)', 'rgba(77,163,255,0.10)'].forEach((c, k) => {
        const x = 96 + Math.sin(t * 0.16 + k * 1.57) * 78;
        cx.fillStyle = c; cx.beginPath(); cx.moveTo(96, 0); cx.lineTo(x - 18, H); cx.lineTo(x + 18, H); cx.closePath(); cx.fill();
      });
      // notas musicais subindo pela sala
      for (let k = 0; k < 4; k++) notaMus(22 + k * 46, 84 - ((t * 2 + k * 13) % 68), FESTA[(k + 1) % 4]);
      // a equipe: metade brindando, metade dançando (braços para cima e passinho)
      ids.slice(0, 4).forEach((id, i) => {
        const danca = i % 2 === 1, onda = Math.sin((t + i * 3) / 2.2);
        const sobe = danca ? Math.abs(onda) * 7 : 0, y = 44 - sobe;
        const pose = danca ? (onda > 0 ? 'bravo' : passo()) : 'parado';
        pessoa(id, 12 + i * 42, y, 1, t % 6 < 3 ? 'falar' : 'normal', pose);
        caneca(12 + i * 42 + (pose === 'bravo' ? 25 : 0), y + (pose === 'bravo' ? 6 : 34));
      });
      if (t % 14 < 3) txtC('TIM-TIM!', 96, '#ffe066', 2);
    },

    // parcial: app no ar, mas remendado
    remendo() {
      faixas(['#2e2458', '#4a2f6a', '#6b3a78']);
      r(70, 6, 52, 98, OUT); r(72, 8, 48, 94, '#22222e'); r(75, 14, 42, 78, '#e8eef5');
      for (let y = 18; y < 88; y += 8) { const quebrado = hh(y, t >> 1) > 0.65; r(78, y, 36, 5, quebrado ? '#ff5c5c' : '#a3c4ff'); if (quebrado) r(78 + (hh(y, t) * 30 | 0), y + 1, 6, 3, '#22222e'); }
      r(84, 44, 26, 8, '#f1c7a5'); r(93, 40, 8, 16, '#f1c7a5'); r(86, 46, 2, 2, '#c99'); r(106, 46, 2, 2, '#c99');
      r(8, 8, 40, 12, '#d9263f'); txt('AO VIVO', 12, 11, (t % 6) < 4 ? '#ffffff' : '#ffb3b3');
      pessoa('marina', 146, 46, 1, t % 4 < 2 ? 'falar' : 'normal');
    },
  };

  // id pode levar argumentos: 'hospital:diego', 'briga:ana:raimundo'
  function desenhar() {
    if (!cx || !atual) return;
    const [nome, ...args] = atual.split(':');
    if (!CENAS[nome]) return;
    cx.clearRect(0, 0, W, H); cx.save(); CENAS[nome](...args); cx.restore(); t++;
  }
  return {
    existe: (id) => !!id && !!CENAS[id.split(':')[0]],
    mostrar(canvas, id) {
      if (cv !== canvas) { cv = canvas; cv.width = W; cv.height = H; cx = cv.getContext('2d'); }
      if (atual !== id) { atual = id; t = 0; }
      desenhar();
      if (!timer) timer = setInterval(desenhar, 100);
    },
    parar() { clearInterval(timer); timer = null; atual = null; },
  };
})();
