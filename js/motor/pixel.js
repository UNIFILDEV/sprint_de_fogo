'use strict';
/* =========================================================
   Sprint de Fogo — ARTE GERADA POR CÓDIGO
   Personagens em pixel art 32x32 (piscam e falam), ícones do HUD,
   cenário animado do escritório e fogo estilo "demo 32 bits".
   Tudo original e desenhado em tempo real: sem assets externos.
   ========================================================= */
const Pixel = (() => {
  const OUT = '#1a1220';
  const cl = (v) => Math.max(0, Math.min(255, Math.round(v)));
  const hex2 = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const rgb2 = (r, g, b) => '#' + [r, g, b].map(v => cl(v).toString(16).padStart(2, '0')).join('');
  const shade = (h, f) => { const [r, g, b] = hex2(h); return f < 0 ? rgb2(r * (1 + f), g * (1 + f), b * (1 + f)) : rgb2(r + (255 - r) * f, g + (255 - g) * f, b + (255 - b) * f); };
  const mix = (a, b, t) => { const A = hex2(a), B = hex2(b); return rgb2(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); };

  const grade = (n) => Array.from({ length: n }, () => new Array(n).fill(null));
  const set = (g, x, y, c) => { if (y >= 0 && y < g.length && x >= 0 && x < g[0].length) g[y][x] = c; };
  const rect = (g, x, y, w, h, c) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) set(g, i, j, c); };
  function contorno(g) {
    const n = g.length, w = g[0].length, add = [];
    for (let y = 0; y < n; y++) for (let x = 0; x < w; x++) {
      if (g[y][x]) continue;
      if ((x > 0 && g[y][x - 1]) || (x < w - 1 && g[y][x + 1]) || (y > 0 && g[y - 1][x]) || (y < n - 1 && g[y + 1][x])) add.push([x, y]);
    }
    add.forEach(([x, y]) => { g[y][x] = OUT; });
  }
  function paraCanvas(g) {
    const n = g.length, w = g[0].length, c = document.createElement('canvas'); c.width = w; c.height = n;
    const x = c.getContext('2d');
    for (let j = 0; j < n; j++) for (let i = 0; i < w; i++) if (g[j][i]) { x.fillStyle = g[j][i]; x.fillRect(i, j, 1, 1); }
    return c;
  }

  // ---------------- personagens ----------------
  const CHARS = {
    ana:      { pele: '#b97a56', cabelo: '#2b1a12', estilo: 'longo', roupa: 'moletom', cor: '#7b5cff', acc: ['headset', 'brinco'], fundo: '#cbbcff', voz: 330, olhos: '#6a3cc9' },
    diego:    { pele: '#7a4a2e', cabelo: '#141014', estilo: 'raspado', roupa: 'camiseta', cor: '#e2604a', acc: ['barba', 'headset'], fundo: '#ffc7ae', voz: 190, olhos: '#9a4a1c' },
    bruno:    { pele: '#f1c7a5', cabelo: '#d6a23a', estilo: 'espetado', roupa: 'camiseta', cor: '#3d8bfd', acc: [], fundo: '#bcd9ff', voz: 270, olhos: '#2f7de1' },
    carla:    { pele: '#f4d0b0', cabelo: '#c2442d', estilo: 'coque', roupa: 'jaleco', cor: '#3ecf8e', acc: ['oculos'], fundo: '#c3f1dc', voz: 400, olhos: '#2f9e6a' },
    marina:   { pele: '#f0c9a8', cabelo: '#5a3520', estilo: 'longo', roupa: 'blazer', cor: '#e0457b', acc: ['brinco'], fundo: '#ffc6da', voz: 360, olhos: '#c2357a' },
    raimundo: { pele: '#e8b894', cabelo: '#d0d0d0', estilo: 'careca', roupa: 'terno', cor: '#2d3550', gravata: '#dd3333', acc: ['bigode'], brava: true, fundo: '#ffd27a', voz: 140, olhos: '#4a4a6a' },
    helio:    { pele: '#c58c62', cabelo: '#3a2a20', estilo: 'curto', roupa: 'polo', cor: '#f2a93b', acc: ['oculos', 'barba'], barba: '#77737e', fundo: '#ffe6ad', voz: 220, olhos: '#7a5a2a' },
    juliana:  { pele: '#5c3a24', cabelo: '#1e1414', estilo: 'afro', roupa: 'blazer', cor: '#1fa39a', acc: ['brinco'], fundo: '#aeeee6', voz: 340, olhos: '#d0861c' },
    tiao:     { pele: '#a86f4b', cabelo: '#2b2b2b', estilo: 'raspado', roupa: 'polo', cor: '#556070', acc: ['bone', 'bigode'], bone: '#ff7a1a', fundo: '#d6dde8', voz: 175, olhos: '#3a6a8a' },
    novo1:    { pele: '#f3d2b8', cabelo: '#7a4b2a', estilo: 'coque', roupa: 'camiseta', cor: '#9b59b6', acc: [], fundo: '#e6caf2', voz: 370, olhos: '#b05ad0' },
    novo2:    { pele: '#8d5a3b', cabelo: '#1a1a1a', estilo: 'curto', roupa: 'moletom', cor: '#444c5e', acc: ['oculos'], fundo: '#d0d7e4', voz: 240, olhos: '#2a8a8a' },
  };
  // ---------------- desenho dos retratos em 32x32 ----------------
  const CABECA = { 6: 3, 7: 5, 8: 6, 9: 6, 10: 6, 11: 6, 12: 6, 13: 6, 14: 6, 15: 6, 16: 6, 17: 6, 18: 6, 19: 5, 20: 4, 21: 3 };

  function desenhar(s, quadro, cru) {
    const g = grade(32), pele = s.pele, peleE = shade(pele, -0.16), cab = s.cabelo, cabE = shade(cab, -0.3);
    const cor = s.cor, corE = shade(cor, -0.28), corC = shade(cor, 0.22);
    // cabelo atrás da cabeça
    if (s.estilo === 'longo') { rect(g, 8, 9, 3, 17, cab); rect(g, 21, 9, 3, 17, cabE); }
    if (s.estilo === 'afro') { const w = { 1: 5, 2: 7, 3: 8, 4: 9 }; for (let y = 1; y <= 13; y++) { const k = w[y] || 10; rect(g, 16 - k, y, k * 2, 1, y > 10 ? cabE : cab); } }
    if (s.roupa === 'moletom') rect(g, 10, 21, 12, 3, corE);
    // corpo
    rect(g, 10, 23, 12, 1, cor); rect(g, 7, 24, 18, 1, cor); rect(g, 5, 25, 22, 7, cor);
    rect(g, 22, 24, 3, 1, corE); rect(g, 23, 25, 4, 7, corE); rect(g, 5, 25, 2, 7, corC);
    switch (s.roupa) {
      case 'camiseta': rect(g, 13, 23, 6, 1, peleE); rect(g, 12, 24, 8, 1, corE); break;
      case 'moletom': rect(g, 13, 23, 6, 1, peleE); rect(g, 14, 25, 1, 3, '#ffffff'); rect(g, 17, 25, 1, 3, '#ffffff'); rect(g, 11, 29, 10, 2, corE); break;
      case 'terno': case 'blazer': {
        const dentro = s.roupa === 'terno' ? '#f4f4f4' : '#fff1de';
        [[13, 23, 6], [13, 24, 6], [14, 25, 4], [14, 26, 4], [15, 27, 2], [15, 28, 2]].forEach(([x, y, w]) => rect(g, x, y, w, 1, dentro));
        if (s.gravata) { rect(g, 15, 23, 2, 1, shade(s.gravata, -0.25)); rect(g, 15, 24, 2, 6, s.gravata); set(g, 16, 25, shade(s.gravata, 0.3)); }
        [[12, 24], [13, 25], [13, 26], [19, 24], [18, 25], [18, 26]].forEach(([x, y]) => set(g, x, y, corE));
        break;
      }
      case 'jaleco': {
        const b = '#f3f3f3', bE = '#c6cad3';
        rect(g, 10, 23, 12, 1, b); rect(g, 7, 24, 18, 1, b); rect(g, 5, 25, 22, 7, b); rect(g, 23, 25, 4, 7, bE);
        [[13, 23, 6], [14, 24, 4], [14, 25, 4], [15, 26, 2], [15, 27, 2]].forEach(([x, y, w]) => rect(g, x, y, w, 1, cor));
        rect(g, 16, 28, 1, 4, bE); rect(g, 8, 27, 3, 1, bE); set(g, 9, 26, '#3d8bfd');
        break;
      }
      case 'polo': rect(g, 12, 23, 3, 2, corC); rect(g, 17, 23, 3, 2, corC); rect(g, 15, 23, 2, 1, peleE); set(g, 16, 25, '#ffffff'); set(g, 16, 27, '#ffffff'); break;
    }
    // pescoço, cabeça e orelhas
    rect(g, 14, 21, 4, 2, peleE);
    for (const y in CABECA) { const w = CABECA[y]; rect(g, 16 - w, +y, w * 2, 1, pele); rect(g, 16 + w - 2, +y, 2, 1, peleE); }
    rect(g, 13, 21, 6, 1, peleE);
    rect(g, 9, 12, 1, 3, pele); rect(g, 22, 12, 1, 3, peleE);
    // cabelo da frente
    const topo = () => { rect(g, 12, 5, 8, 1, cab); rect(g, 10, 6, 12, 1, cab); rect(g, 9, 7, 14, 2, cab); };
    switch (s.estilo) {
      case 'curto': topo(); rect(g, 9, 9, 2, 4, cab); rect(g, 13, 9, 10, 1, cab); rect(g, 21, 9, 2, 4, cabE); break;
      case 'longo': topo(); rect(g, 9, 9, 5, 1, cab); rect(g, 9, 10, 3, 1, cab); rect(g, 19, 9, 4, 1, cabE); break;
      case 'coque': topo(); rect(g, 13, 1, 6, 4, cab); set(g, 13, 1, null); set(g, 18, 1, null); rect(g, 9, 9, 2, 3, cab); rect(g, 21, 9, 2, 3, cabE); rect(g, 14, 9, 6, 1, cab); break;
      case 'careca': { rect(g, 9, 10, 3, 6, cab); rect(g, 20, 10, 3, 6, shade(cab, -0.15)); const br = shade(pele, 0.4); set(g, 13, 8, br); set(g, 14, 8, br); set(g, 13, 9, br); break; }
      case 'raspado': rect(g, 11, 6, 10, 1, cabE); rect(g, 10, 7, 12, 2, cabE); rect(g, 10, 9, 1, 3, cabE); rect(g, 21, 9, 1, 3, cabE); break;
      case 'espetado': topo(); [[11, 4], [12, 3], [12, 4], [14, 2], [14, 3], [14, 4], [16, 3], [16, 4], [17, 2], [17, 3], [17, 4], [19, 3], [19, 4], [20, 4]].forEach(([x, y]) => set(g, x, y, cab)); rect(g, 9, 9, 3, 2, cab); rect(g, 15, 9, 3, 1, cab); rect(g, 20, 9, 3, 2, cabE); break;
      case 'afro': rect(g, 10, 6, 12, 3, cab); rect(g, 10, 9, 2, 2, cab); rect(g, 20, 9, 2, 2, cab); break;
    }
    // rosto
    const olho = '#1b1b2a', sb = s.estilo === 'careca' ? shade(cab, -0.35) : cabE;
    if (s.brava) { set(g, 12, 10, sb); set(g, 13, 11, sb); set(g, 19, 10, sb); set(g, 18, 11, sb); }
    else { rect(g, 12, 11, 2, 1, sb); rect(g, 18, 11, 2, 1, sb); }
    if (quadro === 'piscar') { rect(g, 12, 14, 2, 1, olho); rect(g, 18, 14, 2, 1, olho); }
    else { rect(g, 12, 13, 2, 2, olho); rect(g, 18, 13, 2, 2, olho); set(g, 12, 13, '#ffffff'); set(g, 18, 13, '#ffffff'); }
    set(g, 16, 15, peleE); set(g, 15, 16, peleE); set(g, 16, 16, peleE);
    const rubor = mix(pele, '#ff6b6b', 0.35); set(g, 11, 16, rubor); set(g, 20, 16, rubor);
    if (s.acc.includes('barba')) { const b = s.barba || cab; rect(g, 11, 17, 10, 3, b); rect(g, 12, 20, 8, 1, b); rect(g, 13, 21, 6, 1, b); rect(g, 10, 15, 1, 3, b); rect(g, 21, 15, 1, 3, b); }
    if (s.acc.includes('bigode')) rect(g, 13, 17, 6, 1, s.estilo === 'careca' ? shade(cab, -0.2) : cab);
    const lab = '#6b2a2a';
    if (quadro === 'falar') { rect(g, 14, 18, 4, 2, '#4a1515'); set(g, 15, 19, '#e06666'); set(g, 16, 19, '#e06666'); }
    else if (s.brava) { rect(g, 14, 18, 4, 1, lab); set(g, 13, 19, lab); set(g, 18, 19, lab); }
    else { rect(g, 14, 18, 4, 1, lab); set(g, 13, 17, lab); set(g, 18, 17, lab); }
    // acessórios
    if (s.acc.includes('oculos')) { const o = '#2a2a3a'; rect(g, 11, 12, 4, 1, o); rect(g, 17, 12, 4, 1, o); rect(g, 11, 15, 4, 1, o); rect(g, 17, 15, 4, 1, o); rect(g, 11, 13, 1, 2, o); rect(g, 14, 13, 1, 2, o); rect(g, 17, 13, 1, 2, o); rect(g, 20, 13, 1, 2, o); rect(g, 15, 13, 2, 1, o); }
    if (s.acc.includes('headset')) { const h = '#30303c', hc = shade(cor, 0.1); rect(g, 10, 4, 12, 1, h); set(g, 9, 5, h); set(g, 22, 5, h); rect(g, 8, 6, 1, 5, h); rect(g, 23, 6, 1, 5, h); rect(g, 7, 11, 3, 5, h); rect(g, 22, 11, 3, 5, h); rect(g, 8, 12, 1, 3, hc); rect(g, 23, 12, 1, 3, hc); set(g, 9, 16, h); set(g, 10, 17, h); rect(g, 11, 18, 2, 1, h); }
    if (s.acc.includes('brinco')) set(g, 9, 15, '#ffd23f');
    if (s.acc.includes('bone')) { const c = s.bone, cE = shade(c, -0.25); rect(g, 12, 3, 8, 1, c); rect(g, 10, 4, 12, 4, c); rect(g, 20, 4, 2, 4, cE); rect(g, 19, 7, 7, 2, cE); rect(g, 15, 5, 2, 1, '#ffffff'); }
    if (!cru) contorno(g);
    return g;
  }

  const cache = {};
  function quadros(id) {
    if (cache[id]) return cache[id];
    const s = CHARS[id] || CHARS.helio, q = {};
    for (const k of ['normal', 'piscar', 'falar']) q[k] = paraCanvas(desenhar(s, k));
    return (cache[id] = q);
  }
  // ---------------- corpo inteiro (32x56) para cutscenes ----------------
  // O busto 32x32 continua para baixo: tronco, braços, mãos, calça e sapatos.
  // poses: 'parado' · 'andar1' / 'andar2' (passos) · 'bravo' (braços erguidos)
  function desenharCorpo(s, quadro, pose) {
    const busto = desenhar(s, quadro, true);
    const g = Array.from({ length: 56 }, (_, y) => y < 32 ? busto[y].slice() : new Array(32).fill(null));
    const pele = s.pele, peleE = shade(pele, -0.16), cor = s.cor;
    const jaleco = s.roupa === 'jaleco', social = s.roupa === 'terno' || s.roupa === 'blazer';
    const tr = jaleco ? '#f3f3f3' : cor, trE = jaleco ? '#c6cad3' : shade(cor, -0.28), trC = jaleco ? '#ffffff' : shade(cor, 0.22);
    const calca = s.roupa === 'terno' ? shade(cor, -0.12) : s.roupa === 'blazer' ? '#3a3046' : jaleco ? '#4a4f63' : '#34456e';
    const calcaE = shade(calca, -0.3), sapato = '#2a2026', sapatoC = '#4a3e48';
    const mangaCurta = s.roupa === 'camiseta' || s.roupa === 'polo';
    // braços (atrás do tronco nas laterais)
    const braco = (x, lado) => {
      if (pose === 'bravo') {
        rect(g, x, 14, 3, 13, mangaCurta ? pele : tr); if (mangaCurta) rect(g, x, 22, 3, 5, tr);
        rect(g, x - (lado < 0 ? 1 : 0), 10, 4, 4, pele); rect(g, x + (lado < 0 ? 0 : 1), 10, 3, 1, peleE);   // punhos
        return;
      }
      const balanco = pose === 'andar1' ? lado : pose === 'andar2' ? -lado : 0;
      const fim = 38 + balanco;
      rect(g, x, 25, 3, fim - 25, tr); rect(g, x + (lado > 0 ? 2 : 0), 25, 1, fim - 25, lado > 0 ? trE : trC);
      if (mangaCurta) rect(g, x, 31, 3, fim - 31, pele);
      rect(g, x, fim, 3, 3, pele); rect(g, x, fim + 2, 3, 1, peleE);
    };
    braco(3, -1); braco(26, 1);
    // tronco
    rect(g, 6, 32, 20, 8, tr); rect(g, 22, 32, 4, 8, trE); rect(g, 6, 32, 2, 8, trC);
    if (social) { const dentro = s.roupa === 'terno' ? '#f4f4f4' : '#fff1de'; rect(g, 15, 32, 2, 2, dentro); set(g, 15, 35, trE); set(g, 15, 38, trE); if (s.gravata) rect(g, 15, 30, 2, 3, s.gravata); }
    if (s.roupa === 'moletom') { rect(g, 6, 38, 20, 2, trE); rect(g, 11, 32, 10, 2, trE); }
    if (mangaCurta) rect(g, 6, 39, 20, 1, trE);
    // pernas e sapatos (andar: uma perna adiante, a outra levantada)
    const passo = pose === 'andar1' ? 1 : pose === 'andar2' ? -1 : 0;
    rect(g, 8, 40, 16, 3, calca);
    const perna = (x, sobe, dx) => {
      rect(g, x + dx, 40, 7, 12 - sobe, calca); rect(g, x + dx + 5, 40, 2, 12 - sobe, calcaE);
      rect(g, x + dx - (x < 16 ? 1 : 0), 52 - sobe, 8, 3, sapato); rect(g, x + dx - (x < 16 ? 1 : 0), 52 - sobe, 8, 1, sapatoC);
    };
    perna(8, passo > 0 ? 1 : 0, passo > 0 ? -1 : 0); perna(17, passo < 0 ? 1 : 0, passo < 0 ? 1 : 0);
    if (jaleco) { rect(g, 6, 40, 9, 6, '#f3f3f3'); rect(g, 17, 40, 9, 6, '#e3e5ea'); rect(g, 23, 40, 3, 6, '#c6cad3'); }
    if (s.roupa !== 'moletom' && !jaleco) rect(g, 8, 40, 16, 1, social ? '#1a1418' : '#5a3a22');   // cinto
    contorno(g);
    return g;
  }
  const cacheCorpo = {};
  function corpo(id, quadro = 'normal', pose = 'parado') {
    const k = id + '|' + quadro + '|' + pose;
    return cacheCorpo[k] || (cacheCorpo[k] = paraCanvas(desenharCorpo(CHARS[id] || CHARS.helio, quadro, pose)));
  }

  const piscando = {}; let falando = null, tick = 0;
  function animar() {
    if (document.hidden) return;
    tick++;
    for (const id in piscando) { piscando[id]--; if (piscando[id] < -1) piscando[id] = 25 + (Math.random() * 50 | 0); }
    // corpos inteiros das cutscenes: piscam, falam e andam
    document.querySelectorAll('canvas[data-corpo]').forEach(cv => {
      if (cv.offsetParent === null) return;
      const id = cv.dataset.corpo;
      if (!(id in piscando)) piscando[id] = 10 + (Math.random() * 40 | 0);
      let k = piscando[id] <= 0 ? 'piscar' : 'normal';
      if (falando === id && tick % 2 === 0) k = 'falar';
      let pose = cv.dataset.pose || 'parado';
      if (pose === 'andar') pose = (tick >> 1) % 2 ? 'andar1' : 'andar2';
      const c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height); c.drawImage(corpo(id, k, pose), 0, 0, cv.width, cv.height);
    });
    document.querySelectorAll('canvas[data-char]').forEach(cv => {
      if (cv.offsetParent === null) return;
      const id = cv.dataset.char, q = quadros(id);
      if (!(id in piscando)) piscando[id] = 10 + (Math.random() * 40 | 0);
      let k = piscando[id] <= 0 ? 'piscar' : 'normal';
      if (falando === id && tick % 2 === 0) k = 'falar';
      const c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height); c.drawImage(q[k], 0, 0, cv.width, cv.height);
    });
  }
  setInterval(animar, 110);

  // ---------------- ícones do HUD (12x12) ----------------
  const ICONES = {
    foguete: { pal: { k: OUT, w: '#e8eef5', b: '#4da3ff', r: '#ff5c5c', o: '#ff9d2e', y: '#ffe066' }, map: [
      '.....kk.....', '....kwwk....', '...kwwwwk...', '...kwbbwk...', '...kwbbwk...', '...kwwwwk...',
      '..kkwwwwkk..', '.krkwwwwkrk.', '.krkkwwkkrk.', '.kk.koyok.kk', '....koyok...', '.....kyk....'] },
    escudo: { pal: { k: OUT, b: '#2fbf7f', w: '#c9f5df' }, map: [
      '..kkkkkkkk..', '.kbbbbwwwwk.', '.kbbbbwwwwk.', '.kbbbbwwwwk.', '.kbbbbwwwwk.', '.kwwwwbbbbk.',
      '.kwwwwbbbbk.', '..kwwwbbbk..', '..kwwwbbbk..', '...kwwbbk...', '....kwbk....', '.....kk.....'] },
    coracao: { pal: { k: OUT, r: '#ff4f7b', w: '#ffd0dc' }, map: [
      '............', '.kkk....kkk.', 'krrrk..krrrk', 'krwrrkkrrrrk', 'krrrrrrrrrrk', 'krrrrrrrrrrk',
      '.krrrrrrrrk.', '..krrrrrrk..', '...krrrrk...', '....krrk....', '.....kk.....', '............'] },
    sorriso: { pal: { k: OUT, y: '#ffd23f' }, map: [
      '...kkkkkk...', '..kyyyyyyk..', '.kyyyyyyyyk.', 'kyykyyyykyyk', 'kyykyyyykyyk', 'kyyyyyyyyyyk',
      'kyyyyyyyyyyk', 'kykyyyyyykyk', 'kyykkkkkkyyk', '.kyyyyyyyyk.', '..kyyyyyyk..', '...kkkkkk...'] },
    moeda: { pal: { k: OUT, y: '#ffc93c' }, map: [
      '...kkkkkk...', '..kyyyyyyk..', '.kyyykkyyyk.', 'kyyykyykyyyk', 'kyyykyyyyyyk', 'kyyyykkyyyyk',
      'kyyyyyykyyyk', 'kyyykyykyyyk', '.kyyykkyyyk.', '..kyyyyyyk..', '...kkkkkk...', '............'] },
    prancheta: { pal: { k: OUT, w: '#fff4dc', g: '#c9a227' }, map: [
      '....kkkk....', '.kkkkggkkkk.', '.kwwkkkkwwk.', '.kwwwwwwwwk.', '.kwkkkkkwwk.', '.kwwwwwwwwk.',
      '.kwkkkkkkwk.', '.kwwwwwwwwk.', '.kwkkkkwwwk.', '.kwwwwwwwwk.', '.kwwwwwwwwk.', '.kkkkkkkkkk.'] },
  };
  const icCache = {};
  function icone(nome, cinza) {
    const key = nome + (cinza ? '_c' : '');
    if (icCache[key]) return icCache[key];
    const ic = ICONES[nome], g = grade(12);
    ic.map.forEach((row, y) => [...row].forEach((ch, x) => {
      if (ch === '.') return;
      let c = ic.pal[ch];
      if (cinza && ch !== 'k') { const [r, gg, b] = hex2(c); const l = (r * .3 + gg * .59 + b * .11) * 0.35 + 70; c = rgb2(l, l - 4, l + 6); }
      g[y][x] = c;
    }));
    return (icCache[key] = paraCanvas(g).toDataURL());
  }

  // ---------------- fonte 3x5 para o cenário ----------------
  const FONTE = { A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100', I: '111010010010111', K: '101101110101101', L: '100100100100111', R: '110101110101101', Y: '101101010010010', S: '011100010001110', O: '010101101101010', T: '111010010010010', U: '101101101101111', P: '110101110100100',
    0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001', 5: '111100111001111', 6: '111100111101111', 7: '111001001010010', 8: '111101111101111', 9: '111101111001111', '-': '000000111000000', '%': '101001010100101', ' ': '000000000000000',
    G: '011100101101011', H: '101101111101101', J: '001001001101010', M: '101111111101101', N: '110101101101101', Q: '010101101110011',
    V: '101101101101010', W: '101101111111101', X: '101101010101101', Z: '111001010100111',
    '!': '010010010000010', ':': '000010000010000', '.': '000000000000010', '?': '111001010000010', '/': '001001010100100', '+': '000010111010000' };
  // escreve com a fonte 3x5 (esc = tamanho de cada "pixel"); acentos viram a letra sem acento
  function texto3x5(cx, str, x, y, cor, esc = 1) {
    cx.fillStyle = cor;
    [...str.toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '')].forEach((ch, i) => {
      const f = FONTE[ch] || FONTE[' '];
      for (let p = 0; p < 15; p++) if (f[p] === '1') cx.fillRect(x + (i * 4 + p % 3) * esc, y + (p / 3 | 0) * esc, esc, esc);
    });
  }
  const larguraTexto = (str, esc = 1) => (str.length * 4 - 1) * esc;

  // ---------------- cenário animado ----------------
  const Cenario = (() => {
    let cv, cx, W = 0, H = 0, fase = 0, t = 0, semanas = 15, flashT = 0, flashCor = '255,40,40';
    const PAL = {
      0: { ceu: ['#0a0b1f', '#141537', '#221c4a', '#3a2355'], parede: '#3a2f4c', rodape: '#2a2238', piso: ['#2b2338', '#251e31'], cid: '#100f26', cid2: '#1c1a3e', luz: '#ffcf5c', luzes: .35, noite: true, neon: true, tela: '#203a6b' },
      1: { ceu: ['#5fb4ff', '#7ec6ff', '#a3d8ff', '#c9ebff'], parede: '#f0d3a0', rodape: '#c9a46c', piso: ['#d9b98a', '#cfae7d'], cid: '#7f9cc0', cid2: '#a4bddb', luz: '#fff6c4', luzes: .06, sol: true, nuvem: '#ffffff', tela: '#1d3557' },
      2: { ceu: ['#2e2458', '#6b3a78', '#c2507a', '#f2875a', '#ffc46b'], parede: '#d9a77c', rodape: '#a87a55', piso: ['#b98d66', '#ad835d'], cid: '#3a2a4e', cid2: '#5c3d66', luz: '#ffd37a', luzes: .22, poente: true, nuvem: '#ffb3a0', tela: '#1d3557' },
      3: { ceu: ['#07081a', '#0e1030', '#181a45', '#24204f'], parede: '#43365a', rodape: '#2e2540', piso: ['#3a2f4d', '#332944'], cid: '#0c0c22', cid2: '#17173a', luz: '#ffd25c', luzes: .45, noite: true, neon: true, tela: '#203a6b' },
    };
    const hh = (a, b) => { let x = Math.imul(a ^ 0x9e3779b9, 2654435761) ^ Math.imul(b + 0x7f4a7c15, 1597334677); x ^= x >>> 15; x = Math.imul(x, 2246822507); x ^= x >>> 13; return (x >>> 0) / 4294967296; };
    const r = (x, y, w, h, c) => { cx.fillStyle = c; cx.fillRect(Math.floor(x), Math.floor(y), Math.ceil(w), Math.ceil(h)); };
    const circ = (x0, y0, rad, c) => { for (let dy = -rad; dy <= rad; dy++) { const w = Math.floor(Math.sqrt(rad * rad - dy * dy)); r(x0 - w, y0 + dy, w * 2 + 1, 1, c); } };
    const texto = (str, x, y, cor) => { cx.fillStyle = cor; [...str].forEach((ch, i) => { const f = FONTE[ch] || FONTE[' ']; for (let p = 0; p < 15; p++) if (f[p] === '1') cx.fillRect(x + i * 4 + p % 3, y + (p / 3 | 0), 1, 1); }); };

    function iniciar() {
      cv = document.getElementById('cenario'); cx = cv.getContext('2d');
      addEventListener('resize', ajustar); ajustar();
      setInterval(() => { if (document.hidden) return; t++; desenhar(); }, 100);
    }
    function ajustar() {
      const e = Math.max(3, Math.round(innerHeight / 135));
      W = Math.ceil(innerWidth / e); H = Math.ceil(innerHeight / e); cv.width = W; cv.height = H; desenhar();
    }
    function desenhar() {
      if (!cx) return;
      const p = PAL[fase], jy = 4, jh = Math.floor(H * 0.5), base = jy + jh, fy = H - 22;
      r(0, 0, W, H, p.parede);
      const n = p.ceu.length;
      for (let i = 0; i < n; i++) r(0, jy + Math.floor(i * jh / n), W, Math.ceil(jh / n) + 1, p.ceu[i]);
      if (p.noite) {
        for (let i = 0; i < 80; i++) { const x = hh(i, 1) * W, y = jy + hh(i, 2) * jh * 0.55; if (hh(i, (t / 7 | 0) + i) > 0.22) r(x, y, 1, 1, i % 7 === 0 ? '#ffffff' : '#a9b2ff'); }
        circ(Math.floor(W * 0.82), jy + 11, 5, '#f4f1d0'); circ(Math.floor(W * 0.82) + 3, jy + 9, 4, p.ceu[0]);
      }
      if (p.sol) circ(Math.floor(W * 0.78), jy + 12, 6, '#fff1a1');
      if (p.poente) circ(Math.floor(W * 0.25), base - 5, 11, '#ffdd85');
      if (p.nuvem) for (let i = 0; i < 6; i++) {
        const cw = 14 + (hh(i, 3) * 16 | 0), x = ((hh(i, 4) * W * 1.5 + t * (0.12 + (i % 3) * 0.08)) % (W + 50)) - 35, y = jy + 5 + hh(i, 5) * jh * 0.35;
        r(x, y + 2, cw, 3, p.nuvem); r(x + 3, y, cw - 8, 2, p.nuvem); r(x + 7, y - 1, Math.max(3, cw - 16), 1, p.nuvem);
      }
      // prédios (duas camadas)
      [[p.cid2, 0.8, 50, false], [p.cid, 0.55, 90, true]].forEach(([cor, alt, sd, jan]) => {
        let x = -3, i = 0;
        while (x < W) {
          const bw = 7 + (hh(i, sd) * 13 | 0), bh = Math.floor(jh * (0.18 + hh(i, sd + 1) * alt * 0.75)), top = base - bh;
          r(x, top, bw, bh, cor);
          if (hh(i, sd + 2) > 0.72) { r(x + (bw >> 1), top - 4, 1, 4, cor); if (p.noite && (t + i) % 10 < 5) r(x + (bw >> 1), top - 5, 1, 1, '#ff4040'); }
          if (jan) for (let wx = x + 2; wx < x + bw - 1; wx += 3) for (let wy = top + 3; wy < base - 1; wy += 4)
            if (hh(wx * 7 + wy, sd + 3 + ((t / 60 | 0) % 2) * (hh(wx, wy) > 0.93 ? 1 : 0)) < p.luzes) r(wx, wy, 1, 2, p.luz);
          x += bw + 1; i++;
        }
      });
      // letreiro neon
      if (p.neon) {
        const nx = Math.floor(W * 0.08), ny = jy + Math.floor(jh * 0.3), liga = !((t % 31) > 26 && t % 2);
        r(nx - 2, ny - 2, 52, 15, '#140c1e');
        texto('BLACK FRIDAY', nx, ny, liga ? '#ff3fa4' : '#4a1a36');
        texto('-70%', nx + 16, ny + 6, liga ? '#3ff0ff' : '#174a52');
      }
      // moldura das janelas
      const mold = shade(p.parede, -0.38);
      r(0, jy - 2, W, 2, mold); r(0, base, W, 3, mold);
      for (let x = 0; x < W; x += 46) r(x, jy, 2, jh, mold);
      r(0, base + 3, W, 1, shade(p.parede, -0.15));
      // quadro kanban
      const kx = 8, ky = base + 6;
      r(kx - 1, ky - 1, 38, 19, OUT); r(kx, ky, 36, 17, '#f7f3ea');
      ['#e2604a', '#f5c542', '#3ecf8e'].forEach((c, ci) => { r(kx + 1 + ci * 12, ky + 1, 10, 2, c); if (ci) r(kx + ci * 12, ky + 1, 1, 15, '#d8cfbe'); });
      const pal = ['#ffe066', '#ffb3c7', '#a8d8ff', '#c5f5c0'];
      for (let ci = 0; ci < 3; ci++) for (let k = 0; k < 3; k++) if (hh(ci * 3 + k, 77 + fase) > 0.3) r(kx + 2 + ci * 12 + (k % 2) * 4, ky + 5 + k * 4, 3, 3, pal[(ci + k) % 4]);
      // relógio
      const rx = Math.floor(W * 0.5), ry = base + 12;
      circ(rx, ry, 6, OUT); circ(rx, ry, 5, '#ffffff');
      const am = t * 0.08, ah = t * 0.0067;
      for (let k = 1; k <= 4; k++) r(rx + Math.round(Math.sin(am) * k), ry - Math.round(Math.cos(am) * k), 1, 1, '#222');
      for (let k = 1; k <= 2; k++) r(rx + Math.round(Math.sin(ah) * k), ry - Math.round(Math.cos(ah) * k), 1, 1, '#d33');
      // calendário: dias úteis até a Black Friday
      const kx2 = W - 28, num = String(Math.max(0, semanas)).padStart(2, '0');
      r(kx2 - 1, base + 5, 20, 19, OUT); r(kx2, base + 6, 18, 17, '#ffffff'); r(kx2, base + 6, 18, 5, '#e53b3b');
      texto('BF', kx2 + 5, base + 6, '#ffffff'); texto(num, kx2 + 5, base + 13, '#222222');
      // chão
      r(0, fy - 2, W, 2, p.rodape); r(0, fy, W, H - fy, p.piso[0]);
      for (let y = fy; y < H; y += 4) for (let x = ((y - fy) / 4 % 2) * 8; x < W; x += 16) r(x, y, 8, 4, p.piso[1]);
      // mesas com computadores
      for (let dx = 4; dx < W - 30; dx += 62) {
        const yy = H - 12;
        r(dx + 12, yy - 15, 18, 12, OUT); r(dx + 13, yy - 14, 16, 10, p.tela);
        const cores = ['#3ecf8e', '#ffd23f', '#ff7a8a', '#7ec6ff'];
        for (let l = 0; l < 4; l++) r(dx + 14 + (l % 2) * 2, yy - 13 + l * 2, 3 + (hh(l + (t / 4 | 0), dx) * 9 | 0), 1, cores[(l + dx) % 4]);
        r(dx + 20, yy - 3, 2, 2, OUT); r(dx + 11, yy - 1, 16, 1, '#cfd3da');
        r(dx, yy, 46, 3, '#8a5a3c'); r(dx, yy + 3, 46, 1, '#6b4429'); r(dx + 2, yy + 4, 2, 9, '#5a3a22'); r(dx + 42, yy + 4, 2, 9, '#5a3a22');
        r(dx + 35, yy - 3, 4, 3, '#e2604a'); r(dx + 39, yy - 2, 1, 1, '#e2604a');
        for (let s = 0; s < 3; s++) { const sy = yy - 5 - ((t + s * 3 + dx) % 8); r(dx + 36 + (s % 2), sy, 1, 1, 'rgba(255,255,255,0.55)'); }
      }
      // planta
      const px = W - 12, py = H - 10;
      r(px, py, 8, 7, '#c0603a'); r(px, py, 8, 1, '#a04a2a');
      [[3, -6, 2, 6], [0, -4, 3, 2], [5, -5, 3, 2], [1, -8, 2, 3], [5, -9, 2, 4]].forEach(([a, b, w, h], i) => r(px + a, py + b, w, h, i % 2 ? '#2f9e5b' : '#3ecf8e'));
      if (flashT > 0) { cx.fillStyle = `rgba(${flashCor},${flashT / 12})`; cx.fillRect(0, 0, W, H); flashT--; }
    }
    return {
      iniciar,
      definirFase(f) { fase = f; desenhar(); },
      definirSemanas(n) { semanas = n; },
      flash(cor = '255,40,40') { flashCor = cor; flashT = 6; },
    };
  })();

  // ---------------- fogo estilo demo (algoritmo clássico de partículas em grade) ----------------
  function criarFogo(cv, w = 90, h = 34) {
    cv.width = w; cv.height = h;
    const c = cv.getContext('2d'), img = c.createImageData(w, h);
    const stops = ['#000000', '#1f0707', '#5f0f07', '#9f2f07', '#cf5f07', '#e7870f', '#efaf27', '#dfcf5f', '#efefb7', '#ffffff'];
    const N = 36, pal = [];
    for (let i = 0; i <= N; i++) { const tt = i / N * (stops.length - 1), a = Math.floor(tt), b = Math.min(stops.length - 1, a + 1); pal.push(hex2(mix(stops[a], stops[b], tt - a))); }
    const f = new Uint8Array(w * h);
    for (let x = 0; x < w; x++) f[(h - 1) * w + x] = N;
    const id = setInterval(() => {
      if (!document.body.contains(cv)) { clearInterval(id); return; }
      if (document.hidden || cv.offsetParent === null) return;
      for (let x = 0; x < w; x++) for (let y = 1; y < h; y++) {
        const src = y * w + x, p = f[src];
        if (!p) { f[src - w] = 0; continue; }
        const rr = (Math.random() * 4) | 0, dst = src - rr + 1, v = p - 1 - (rr & 1) - (Math.random() < 0.3 ? 1 : 0);
        if (dst - w >= 0) f[dst - w] = v < 0 ? 0 : v;
      }
      for (let i = 0; i < w * h; i++) { const col = pal[f[i]]; img.data[i * 4] = col[0]; img.data[i * 4 + 1] = col[1]; img.data[i * 4 + 2] = col[2]; img.data[i * 4 + 3] = f[i] < 7 ? 0 : Math.min(255, (f[i] - 6) * 22); }
      c.putImageData(img, 0, 0);
    }, 60);
  }

  return {
    CHARS, quadros, corpo, animar, icone, Cenario, criarFogo, texto3x5, larguraTexto, shade, mix,
    falar(id) { falando = id; }, calar(id) { if (!id || falando === id) falando = null; },
    tag: (id, cls = '') => `<canvas class="px ${cls}" data-char="${id}" width="32" height="32"></canvas>`,
    tagCorpo: (id, cls = '', pose = 'parado') => `<canvas class="px ${cls}" data-corpo="${id}" data-pose="${pose}" width="32" height="56"></canvas>`,
  };
})();
