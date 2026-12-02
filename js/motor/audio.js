'use strict';
/* =========================================================
   Sprint de Fogo — MOTOR · ÁUDIO GERADO NO NAVEGADOR (Web Audio API)
   - Efeitos, "vozinhas" e trilha 100% original, sintetizada em tempo real
   - Mixagem: cada faixa tem seu próprio canal → troca com crossfade suave
   - Volume de música e efeitos ajustável; a música abaixa sozinha
     enquanto alguém fala (ducking), para o texto ficar em primeiro plano
   - Instrumentos "de cinema": cordas, piano elétrico, drone, batida de
     coração, relógio, riser, sirene, impacto, tambores e metais
   Nenhum arquivo de áudio externo: nada de licença para citar.
   ========================================================= */

const Som = {
  on: true, ctx: null, sfx: null, mus: null, ruido: null,
  volMus: 0.55, volSfx: 0.8, duck: 1,
  init() {
    try {
      if (!this.ctx) {
        const c = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        const comp = c.createDynamicsCompressor(); comp.threshold.value = -20; comp.ratio.value = 3; comp.connect(c.destination);
        // reverb gerado (sala média)
        const rev = c.createConvolver(), sr = c.sampleRate, len = sr * 2.4, ir = c.createBuffer(2, len, sr);
        for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.8); }
        rev.buffer = ir;
        const molhado = c.createGain(); molhado.gain.value = 0.32; rev.connect(molhado).connect(comp);
        this.mus = c.createGain(); this.mus.connect(comp); this.mus.connect(rev);
        this.sfx = c.createGain(); this.sfx.connect(comp); this.sfx.connect(rev);
        // eco da melodia: repete a nota mais baixinho e mais abafada, dá espaço sem embolar
        // Sem realimentação (laço atraso → filtro → atraso): ciclos no grafo de áudio
        // congelam o WebKitGTK, o navegador usado pelo executável no Linux. Em vez do
        // laço, duas repetições fixas (0,3 s e 0,6 s), cada uma mais baixa que a anterior.
        this.eco = c.createGain(); this.eco.gain.value = 0.22;
        const abafa = c.createBiquadFilter(); abafa.type = 'lowpass'; abafa.frequency.value = 2200;
        this.eco.connect(abafa);
        [[0.3, 1], [0.6, 0.3]].forEach(([tempo, vol]) => {
          const atraso = c.createDelay(1), g = c.createGain();
          atraso.delayTime.value = tempo; g.gain.value = vol;
          abafa.connect(atraso).connect(g).connect(this.mus);
        });
        const n = sr * 1, b = c.createBuffer(1, n, sr), d = b.getChannelData(0);
        for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
        this.ruido = b;
        this.aplicarVolumes(true);
      }
      if (this.ctx.state === 'suspended') this.ctx.resume();
    } catch (e) { /* navegador sem áudio */ }
  },
  aplicarVolumes(imediato) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, alvoM = Musica.on ? this.volMus * this.duck : 0, alvoS = this.on ? this.volSfx : 0;
    if (imediato) { this.mus.gain.value = alvoM; this.sfx.gain.value = alvoS; return; }
    this.mus.gain.cancelScheduledValues(t); this.mus.gain.setTargetAtTime(alvoM, t, 0.25);
    this.sfx.gain.cancelScheduledValues(t); this.sfx.gain.setTargetAtTime(alvoS, t, 0.05);
  },

  // ---------- blocos básicos ----------
  tom(f, d = 0.12, tipo = 'sine', v = 0.08, atraso = 0, destino = null, t0 = null) {
    if (!this.ctx) return;
    if (!destino && !this.on) return;
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), t = (t0 ?? c.currentTime) + atraso;
    o.type = tipo; o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(destino || this.sfx); o.start(t); o.stop(t + d + 0.05);
  },
  barulho(d, v, freq, destino, t0, tipo = 'highpass') {
    if (!this.ctx) return;
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = t0 ?? c.currentTime;
    s.buffer = this.ruido; f.type = tipo; f.frequency.value = freq;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(f).connect(g).connect(destino || this.sfx); s.start(t, Math.random() * 0.5); s.stop(t + d + 0.02);
  },
  bumbo(v, destino, t0) {
    if (!this.ctx) return;
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), t = t0 ?? c.currentTime;
    o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.12);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    o.connect(g).connect(destino || this.sfx); o.start(t); o.stop(t + 0.2);
  },

  // ---------- instrumentos ----------
  pad(freqs, dur, v, destino, t0) {
    const c = this.ctx, f = c.createBiquadFilter(), g = c.createGain();
    f.type = 'lowpass'; f.frequency.value = 1100; f.Q.value = 0.7;
    g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(v, t0 + dur * 0.25); g.gain.linearRampToValueAtTime(v * 0.7, t0 + dur * 0.8); g.gain.linearRampToValueAtTime(0.0001, t0 + dur);
    f.connect(g).connect(destino);
    freqs.forEach(fr => [-7, 7].forEach(cents => { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fr; o.detune.value = cents; o.connect(f); o.start(t0); o.stop(t0 + dur + 0.05); }));
  },
  // cordas: 3 dentes-de-serra por nota, vibrato lento e ataque suave
  cordas(freqs, dur, v, destino, t0, brilho = 1400) {
    const c = this.ctx, f = c.createBiquadFilter(), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
    f.type = 'lowpass'; f.frequency.value = brilho; f.Q.value = 0.4;
    const ataque = Math.min(dur * 0.35, 1.4);
    g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(v, t0 + ataque); g.gain.setValueAtTime(v, t0 + dur * 0.72); g.gain.linearRampToValueAtTime(0.0001, t0 + dur);
    lfo.frequency.value = 4.6; lg.gain.value = 7; lfo.connect(lg);
    f.connect(g).connect(destino);
    freqs.forEach(fr => [-11, 0, 11].forEach(det => { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fr; o.detune.value = det; lg.connect(o.detune); o.connect(f); o.start(t0); o.stop(t0 + dur + 0.1); }));
    lfo.start(t0); lfo.stop(t0 + dur + 0.1);
  },
  // piano elétrico: senoide + harmônico com decaimento natural
  epiano(fr, dur, v, destino, t0) {
    const c = this.ctx, g = c.createGain();
    g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(v, t0 + 0.006); g.gain.exponentialRampToValueAtTime(v * 0.35, t0 + 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    g.connect(destino);
    [[fr, 1, 'sine'], [fr * 2.001, 0.22, 'sine'], [fr * 0.999, 0.4, 'triangle']].forEach(([f, a, tp]) => { const o = c.createOscillator(), og = c.createGain(); o.type = tp; o.frequency.value = f; og.gain.value = a; o.connect(og).connect(g); o.start(t0); o.stop(t0 + dur + 0.05); });
  },
  // drone grave com filtro respirando
  drone(fr, dur, v, destino, t0) {
    const c = this.ctx, f = c.createBiquadFilter(), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
    f.type = 'lowpass'; f.frequency.value = 320; f.Q.value = 3;
    lfo.frequency.value = 0.12; lg.gain.value = 180; lfo.connect(lg).connect(f.frequency);
    g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(v, t0 + Math.min(1.5, dur * 0.3)); g.gain.setValueAtTime(v, t0 + dur * 0.8); g.gain.linearRampToValueAtTime(0.0001, t0 + dur);
    f.connect(g).connect(destino);
    [[fr, 'sawtooth'], [fr * 1.005, 'sawtooth'], [fr / 2, 'sine']].forEach(([fq, tp]) => { const o = c.createOscillator(); o.type = tp; o.frequency.value = fq; o.connect(f); o.start(t0); o.stop(t0 + dur + 0.1); });
    lfo.start(t0); lfo.stop(t0 + dur + 0.1);
  },
  baixo(fr, dur, v, destino, t0, abre = 900) {
    const c = this.ctx, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
    o.type = 'sawtooth'; o.frequency.value = fr;
    f.type = 'lowpass'; f.Q.value = 6; f.frequency.setValueAtTime(abre, t0); f.frequency.exponentialRampToValueAtTime(160, t0 + dur);
    g.gain.setValueAtTime(v, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(f).connect(g).connect(destino); o.start(t0); o.stop(t0 + dur + 0.05);
  },
  melodia(fr, dur, tipo, v, destino, t0) {
    const c = this.ctx, g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
    lfo.frequency.value = 5.5; lg.gain.setValueAtTime(0, t0); lg.gain.linearRampToValueAtTime(fr * 0.012, t0 + Math.min(0.25, dur * 0.6));
    lfo.connect(lg);
    g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(v, t0 + 0.015); g.gain.setValueAtTime(v * 0.8, t0 + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    // o filtro abre no ataque e fecha logo: a onda quadrada perde o chiado e fica mais "cantada"
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 2;
    f.frequency.setValueAtTime(fr * 6, t0); f.frequency.exponentialRampToValueAtTime(Math.max(fr * 2.2, 900), t0 + Math.min(0.3, dur));
    g.connect(f).connect(destino); if (this.eco) f.connect(this.eco);
    [[tipo, 0, 1], ['triangle', 1200, 0.5]].forEach(([tp, det, amp]) => { const o = c.createOscillator(), og = c.createGain(); o.type = tp; o.frequency.value = fr; o.detune.value = det; og.gain.value = amp; lg.connect(o.frequency); o.connect(og).connect(g); o.start(t0); o.stop(t0 + dur + 0.05); });
    lfo.start(t0); lfo.stop(t0 + dur + 0.05);
    lfo.onended = () => { try { f.disconnect(); g.disconnect(); lg.disconnect(); } catch (e) {} };
  },
  // caixa: corpo afinado que cai + esteira de ruído
  caixa(v, destino, t0) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(220, t0); o.frequency.exponentialRampToValueAtTime(130, t0 + 0.08);
    g.gain.setValueAtTime(v * 0.6, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.12);
    o.connect(g).connect(destino); o.start(t0); o.stop(t0 + 0.15);
    this.barulho(0.16, v, 1800, destino, t0, 'bandpass');
    this.barulho(0.06, v * 0.5, 5000, destino, t0);
  },
  // chimbal: fechado curtinho, aberto mais longo
  chimbal(v, destino, t0, aberto = false) { this.barulho(aberto ? 0.22 : 0.035, v, 8500, destino, t0); },
  // batida de coração: dois golpes graves
  coracao(v, destino, t0) {
    const c = this.ctx;
    [[0, 1], [0.24, 0.7]].forEach(([dt, a]) => { const o = c.createOscillator(), g = c.createGain(), t = t0 + dt; o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(34, t + 0.16); g.gain.setValueAtTime(v * a, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22); o.connect(g).connect(destino); o.start(t); o.stop(t + 0.25); });
  },
  relogio(v, destino, t0) { this.barulho(0.018, v, 5000, destino, t0); this.tom(2600, 0.02, 'sine', v * 0.6, 0, destino, t0); },
  // riser: ruído com filtro subindo (tensão crescendo)
  riser(dur, v, destino, t0) {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.ruido; s.loop = true; f.type = 'bandpass'; f.Q.value = 2;
    f.frequency.setValueAtTime(250, t0); f.frequency.exponentialRampToValueAtTime(5000, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(v, t0 + dur * 0.95); g.gain.linearRampToValueAtTime(0.0001, t0 + dur + 0.05);
    s.connect(f).connect(g).connect(destino); s.start(t0); s.stop(t0 + dur + 0.1);
  },
  sirene(dur, v, destino, t0) {
    const c = this.ctx, o = c.createOscillator(), lfo = c.createOscillator(), lg = c.createGain(), f = c.createBiquadFilter(), g = c.createGain();
    o.type = 'triangle'; o.frequency.value = 720; lfo.frequency.value = 0.45; lg.gain.value = 140; lfo.connect(lg).connect(o.frequency);
    f.type = 'lowpass'; f.frequency.value = 1100;
    g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(v, t0 + dur * 0.4); g.gain.linearRampToValueAtTime(0.0001, t0 + dur);
    o.connect(f).connect(g).connect(destino); o.start(t0); lfo.start(t0); o.stop(t0 + dur + 0.05); lfo.stop(t0 + dur + 0.05);
  },
  // impacto cinematográfico: golpe sub-grave + ruído com cauda longa
  impacto(destino, t0, v = 0.5) {
    if (!this.ctx) return;
    const c = this.ctx, t = t0 ?? c.currentTime, D = destino || this.sfx;
    const o = c.createOscillator(), g = c.createGain();
    o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(24, t + 1.6);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
    o.connect(g).connect(D); o.start(t); o.stop(t + 2.3);
    this.barulho(2.4, v * 0.5, 500, D, t, 'lowpass');
    this.barulho(0.25, v * 0.4, 2500, D, t);
  },
  tambor(fr, v, destino, t0) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.frequency.setValueAtTime(fr, t0); o.frequency.exponentialRampToValueAtTime(fr * 0.5, t0 + 0.3);
    g.gain.setValueAtTime(v, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.4);
    o.connect(g).connect(destino); o.start(t0); o.stop(t0 + 0.45);
    this.barulho(0.12, v * 0.25, 900, destino, t0, 'lowpass');
  },
  // metais: "stab" de dentes-de-serra com filtro fechando
  metal(freqs, dur, v, destino, t0) {
    const c = this.ctx, f = c.createBiquadFilter(), g = c.createGain();
    f.type = 'lowpass'; f.Q.value = 1.5; f.frequency.setValueAtTime(2600, t0); f.frequency.exponentialRampToValueAtTime(500, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(v, t0 + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    f.connect(g).connect(destino);
    freqs.forEach(fr => [-6, 6].forEach(det => { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fr; o.detune.value = det; o.connect(f); o.start(t0); o.stop(t0 + dur + 0.05); }));
  },

  // ---------- efeitos de interface ----------
  voz(p) { if (this.on && this.ctx) this.tom(p * (0.92 + Math.random() * 0.16), 0.05, 'square', 0.018); },
  carta() { this.tom(380, .06, 'triangle', .07); this.tom(620, .08, 'triangle', .06, .05); this.barulho(.08, .05, 3000); },
  clique() { this.tom(880, .04, 'square', .03); },
  hover() { this.tom(1200, .025, 'square', .012); },
  alerta() { this.tom(440, .12, 'square', .045); this.tom(330, .12, 'square', .045, .13); this.tom(440, .12, 'square', .045, .26); this.tom(330, .2, 'square', .045, .39); },
  sino() { [988, 1319, 1568].forEach((f, i) => this.tom(f, .35, 'triangle', .05, i * .07)); },
  silencio() { this.tom(98, 1.4, 'sine', .1); this.tom(73, 1.6, 'triangle', .05, .1); },
  compra() { [523, 659, 784, 1047].forEach((f, i) => this.tom(f, .12, 'square', .04, i * .06)); },
  moeda() { this.tom(988, .06, 'square', .04); this.tom(1319, .2, 'square', .04, .06); },
  tique() { this.tom(1500, .03, 'square', .03); },
  whoosh() { this.barulho(.18, .05, 1200); },
  vitoria() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => this.tom(f, i === 6 ? .8 : .2, 'square', .05, i * .12)); },
  derrota() { [392, 370, 349, 330, 262].forEach((f, i) => this.tom(f, i === 4 ? 1 : .3, 'triangle', .07, i * .25)); },
  // efeitos de cena (cutscenes)
  multidao() {
    if (!this.on || !this.ctx) return;
    const c = this.ctx, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.ruido; s.loop = true; f.type = 'bandpass'; f.frequency.value = 650; f.Q.value = 0.8;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.09, t + 1.5); g.gain.linearRampToValueAtTime(0.06, t + 3); g.gain.linearRampToValueAtTime(0.0001, t + 4.5);
    s.connect(f).connect(g).connect(this.sfx); s.start(t); s.stop(t + 4.6);
    for (let i = 0; i < 14; i++) this.tom(260 + Math.random() * 300, 0.07, 'triangle', 0.012, 0.4 + Math.random() * 3.5);
  },
  relogioCena() { if (!this.on || !this.ctx) return; for (let i = 0; i < 6; i++) this.relogio(0.05, this.sfx, this.ctx.currentTime + i * 0.5); },
  queda() { if (!this.on || !this.ctx) return; this.impacto(this.sfx, this.ctx.currentTime, 0.6); this.alerta(); },
  jornal() { if (!this.on || !this.ctx) return; this.barulho(0.35, 0.08, 1800); this.tom(3000, 0.05, 'square', 0.03, 0.15); },
  gongo() { if (!this.on || !this.ctx) return; this.impacto(this.sfx, this.ctx.currentTime, 0.35); [220, 330, 440].forEach((f, i) => this.tom(f, 2.5, 'sine', 0.04, i * 0.01)); },
  // ---------- efeitos dos dramas ----------
  // ruído contínuo filtrado (chuva, multidão, vento): dur em segundos
  ambiente(dur, v, freq, tipo = 'bandpass', q = 0.7) {
    if (!this.on || !this.ctx) return;
    const c = this.ctx, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.ruido; s.loop = true; f.type = tipo; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + Math.min(1, dur * 0.3)); g.gain.setValueAtTime(v, t + dur * 0.7); g.gain.linearRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(this.sfx); s.start(t); s.stop(t + dur + 0.05);
  },
  celular() { if (!this.on || !this.ctx) return; for (let i = 0; i < 3; i++) { this.tom(150, 0.32, 'sawtooth', 0.025, i * 0.55); this.tom(1320, 0.08, 'sine', 0.03, i * 0.55 + 0.02); } },
  trovao() {
    if (!this.on || !this.ctx) return;
    const t = this.ctx.currentTime;
    this.barulho(0.12, 0.25, 2500, this.sfx, t);                        // estalo
    this.barulho(3.2, 0.35, 180, this.sfx, t + 0.08, 'lowpass');        // ronco longo
    this.impacto(this.sfx, t + 0.05, 0.3);
  },
  chuva() { this.ambiente(6, 0.06, 3200, 'highpass'); },
  ambulancia() { if (!this.on || !this.ctx) return; this.sirene(4, 0.03, this.sfx, this.ctx.currentTime); },
  sinoFunebre() { if (!this.on || !this.ctx) return; [0, 2.2].forEach(dt => [147, 294, 441, 588].forEach((f, i) => this.tom(f * (i === 2 ? 1.01 : 1), 3.5 - i * 0.5, 'sine', 0.05 / (i + 1), dt))); },
  cochicho() { if (!this.on || !this.ctx) return; for (let i = 0; i < 7; i++) this.barulho(0.09 + Math.random() * 0.08, 0.035, 2500 + Math.random() * 2500, this.sfx, this.ctx.currentTime + i * 0.17); },
  apagao() {
    if (!this.on || !this.ctx) return;
    const c = this.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(18, t + 1.4);
    g.gain.setValueAtTime(0.08, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
    o.connect(g).connect(this.sfx); o.start(t); o.stop(t + 1.6);
    this.barulho(0.05, 0.3, 3000, this.sfx, t);   // estalo do disjuntor
  },
  batida() {
    if (!this.on || !this.ctx) return;
    const c = this.ctx, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    // freada: chiado agudo que desce
    s.buffer = this.ruido; s.loop = true; f.type = 'bandpass'; f.Q.value = 12; f.frequency.setValueAtTime(3400, t); f.frequency.linearRampToValueAtTime(2200, t + 0.6);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.25, t + 0.05); g.gain.linearRampToValueAtTime(0.0001, t + 0.65);
    s.connect(f).connect(g).connect(this.sfx); s.start(t); s.stop(t + 0.7);
    this.impacto(this.sfx, t + 0.65, 0.7);
    for (let i = 0; i < 12; i++) this.tom(2500 + Math.random() * 3000, 0.08, 'triangle', 0.02, 0.7 + Math.random() * 0.5);   // vidro
  },
  // brinde do happy hour: duas canecas batendo e a equipe comemorando ao fundo
  brinde() {
    if (!this.on || !this.ctx) return;
    const t = this.ctx.currentTime;
    [0, 0.13].forEach((dt, i) => { this.tom(2350 + i * 420, 0.45, 'triangle', 0.035, dt); this.tom(3550 + i * 500, 0.3, 'sine', 0.02, dt + 0.01); });
    this.barulho(0.05, 0.09, 6000, this.sfx, t);
    for (let i = 0; i < 12; i++) this.tom(280 + Math.random() * 420, 0.14, 'triangle', 0.014, 0.25 + Math.random() * 0.9);   // "eeeeh!"
  },
  briga() {
    if (!this.on || !this.ctx) return;
    const t = this.ctx.currentTime;
    [0, 0.22, 0.38, 0.7].forEach((dt, i) => { this.bumbo(0.5, this.sfx, t + dt); this.barulho(0.08, 0.2, 1500, this.sfx, t + dt); if (i === 3) this.barulho(0.5, 0.15, 900, this.sfx, t + dt, 'lowpass'); });
  },
};

/* ---------------- Trilha (sequenciador) ----------------
   Faixas de jogo: compassos de 16 passos com acordes, melodia e bateria,
   com variação entre ciclos (seção sem melodia, quebra sem bumbo).
   Faixas de cinema ("cine"): geradas a cada passo com instrumentos
   orquestrais e um pouco de aleatoriedade para não ficarem repetitivas.
   Tudo composto para o jogo (original).                               */
const NOTAS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function midi(n) { const m = /^([A-G])([#b]?)(\d)$/.exec(n); return 12 * (+m[3] + 1) + NOTAS[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); }
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
function acorde(nome) {
  const m = /^([A-G][#b]?)(m7|M7|m|7)?$/.exec(nome);
  const raiz = midi(m[1] + '4') % 12, q = m[2] || '';
  const iv = q === 'm' ? [0, 3, 7] : q === 'm7' ? [0, 3, 7, 10] : q === 'M7' ? [0, 4, 7, 11] : q === '7' ? [0, 4, 7, 10] : [0, 4, 7];
  return { raiz, iv };
}
function parseLead(s) {
  const tk = s.trim().split(/\s+/), ev = [];
  tk.forEach((t, i) => { if (t === '-' || t === '.') return; let len = 1; while (tk[i + len] === '-') len++; ev[i] = { m: midi(t), len }; });
  return { ev, n: tk.length };
}
const notasAc = (ac, oit) => ac.iv.map(x => hz(12 * (oit + 1) + ac.raiz + x));
const sorteia = (a) => a[Math.floor(Math.random() * a.length)];
function acordeDe(f, p) { return acorde(f.acordes[Math.floor(p / (16 * (f.compassos || 1))) % f.acordes.length]); }

const Musica = {
  on: true, atual: null, passo: 0, prox: 0, timer: null, bus: null, ultimaNota: 0,
  FAIXAS: {
    // ===== faixas do jogo =====
    menu: { bpm: 128, acordes: ['C', 'G', 'Am', 'F'], onda: 'square', vl: .03,
      lead: 'E5 - G5 - C6 - - - B5 - G5 - E5 - D5 - | D5 - - - G5 - B5 - D6 - - - B5 - G5 - | C5 - E5 - A5 - - - G5 - E5 - C5 - E5 - | F5 - - - A5 - G5 - F5 - E5 - D5 - - -',
      acordesB: ['Am', 'F', 'C', 'G'],
      leadB: 'A5 - - - G5 - E5 - C5 - - - E5 - G5 - | F5 - - - E5 - D5 - C5 - - - A4 - - - | E5 - G5 - C6 - - - B5 - A5 - G5 - E5 - | D5 - - - - - G5 - B5 - - - D6 - - -',
      baixo: 'x...x...x...x.x.', arp: 'x.x.x.x.x.x.x.x.', k: 'x.......x.......', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' },
    fase1: { bpm: 92, acordes: ['Am7', 'FM7', 'C', 'G'], onda: 'triangle', vl: .05,
      lead: 'A4 - - - C5 - - - E5 - - - D5 - C5 - | A4 - - - - - - - . . . . . . . . | G4 - - - C5 - - - E5 - - - G5 - E5 - | D5 - - - - - - - . . . . B4 - - -',
      acordesB: ['F', 'G', 'Em', 'Am'],
      leadB: 'C5 - - - A4 - C5 - F5 - - - E5 - - - | D5 - - - B4 - D5 - G5 - - - - - - - | E5 - - - B4 - - - G5 - - - E5 - D5 - | C5 - - - - - - - A4 - - - - - - -',
      baixo: 'x.....x.x.......', arp: 'x...x...x...x...', k: 'x.........x.....', s: '....x.......x...', h: '..x...x...x...x.' },
    fase2: { bpm: 118, acordes: ['Dm', 'Bb', 'C', 'A'], onda: 'square', vl: .026,
      lead: 'D5 - F5 - A5 - - - G5 - F5 - E5 - F5 - | D5 - - - Bb4 - D5 - F5 - - - E5 - D5 - | C5 - E5 - G5 - - - F5 - E5 - C5 - E5 - | C#5 - E5 - A5 - - - G5 - E5 - C#5 - - -',
      acordesB: ['Bb', 'C', 'Dm', 'A'],
      leadB: 'F5 - - - D5 - F5 - Bb5 - - - A5 - G5 - | G5 - - - E5 - G5 - C6 - - - Bb5 - A5 - | A5 - - - F5 - D5 - F5 - A5 - D6 - - - | C#6 - - - A5 - - - E5 - - - C#5 - - -',
      baixo: 'x.x.x.x.x.x.x.x.', arp: 'x.x.x.x.x.x.x.x.', k: 'x...x...x...x...', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' },
    fase3: { bpm: 148, acordes: ['Em', 'C', 'D', 'B'], onda: 'square', vl: .026,
      lead: 'E5 - G5 - B5 - E6 - D6 - B5 - G5 - A5 - | G5 - - - E5 - G5 - C6 - B5 - G5 - E5 - | F#5 - A5 - D6 - - - C6 - A5 - F#5 - A5 - | B5 - - - D#5 - F#5 - B5 - - - A5 - F#5 -',
      acordesB: ['C', 'D', 'Em', 'B'],
      leadB: 'G5 - E5 - G5 - C6 - B5 - - - G5 - E5 - | A5 - F#5 - A5 - D6 - C6 - - - A5 - F#5 - | B5 - G5 - E5 - G5 - B5 - E6 - D6 - B5 - | D#6 - - - B5 - - - F#5 - - - D#5 - - -',
      baixo: 'x.xxx.xxx.xxx.xx', arp: 'xxxxxxxxxxxxxxxx', k: 'x...x...x...x.x.', s: '....x.......x..x', h: 'xxxxxxxxxxxxxxxx' },
    // Reta final: faixa 8 bits ORIGINAL no clima de abertura de anime J-rock (não reproduz nenhuma música existente)
    climax: { bpm: 176, chip: true, acordes: ['F#m', 'D', 'E', 'C#', 'D', 'E', 'F#m', 'C#'], onda: 'square', vl: .04,
      lead: 'F#5 - A5 - C#6 - - - B5 A5 B5 - C#6 - E6 - | F#6 - - - E6 - D6 - C#6 - D6 - A5 - - - | G#5 - B5 - E6 - - - D6 C#6 B5 - G#5 - B5 - | C#6 - - - F5 - G#5 - C#6 - B5 - A5 - G#5 - | '
        + 'A5 - D6 - F#6 - E6 - D6 - - - C#6 - D6 - | E6 - - - B5 - E6 - G#6 - - - F#6 - E6 - | C#6 - F#6 - E6 - C#6 - A5 - B5 - C#6 - - - | G#5 - C#6 - F6 - - - G#6 - - - F6 - C#6 -',
      baixo: 'x.xxx.xxx.xxx.xx', arp: 'x.x.x.x.x.x.x.x.', k: 'x.....x.x.....x.', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' },

    // ===== trilha de cinema (prólogo, epílogo e cenas) =====
    // Meia-noite: calma e misteriosa — piano elétrico solto, cordas ao fundo e relógio
    noite: { cine: true, bpm: 72, acordes: ['Am', 'F', 'C', 'G'], compassos: 2,
      gerar(p, t, d, B) {
        const ac = acordeDe(this, p), i = p % 32;
        if (i === 0) { Som.cordas(notasAc(ac, 3), d * 32, .007, B, t, 900); Som.epiano(hz(45 + ac.raiz), d * 28, .05, B, t); }
        if (p % 2 === 0 && Math.random() < 0.5) Som.epiano(hz(72 + ac.raiz + sorteia(ac.iv.concat([2, 14]))), d * 8, .026, B, t);
        if (p % 4 === 0) Som.relogio(.012, B, t);
      } },
    // Multidão chegando: pulso grave crescendo, coração, relógio acelerado e riser
    agitacao: { cine: true, bpm: 116, acordes: ['Am', 'Am', 'F', 'E'], compassos: 2,
      gerar(p, t, d, B) {
        const ac = acordeDe(this, p), i = p % 16, sobe = Math.min(1, p / 128);
        if (p % 64 === 0) Som.drone(hz(33), d * 64, .045, B, t);
        if (p % 32 === 0) Som.cordas([hz(57), hz(58), hz(64)], d * 32, .006 + sobe * .004, B, t, 1000 + sobe * 1200);
        if (p % 2 === 0) Som.baixo(hz(36 + ac.raiz), d * 1.6, .05 + sobe * .05, B, t, 400 + sobe * 1400);
        if (i === 0) Som.coracao(.22, B, t);
        if (p % (sobe > 0.6 ? 1 : 2) === 0) Som.relogio(.008 + sobe * .01, B, t);
        if (p % 64 === 32) Som.riser(d * 32, .05, B, t);
      } },
    // Queda do sistema: impacto, drone dissonante, sirene distante, sem batida
    queda: { cine: true, bpm: 60, acordes: ['Dm'],
      gerar(p, t, d, B) {
        if (p === 0) Som.impacto(B, t, 0.45);
        if (p % 32 === 0) Som.cordas([hz(38), hz(39), hz(45)], d * 32, .011, B, t, 700);
        if (p % 16 === 0) Som.drone(hz(26), d * 16 + 1, .05, B, t);
        if (p % 32 === 8) Som.sirene(d * 22, .012, B, t);
        if (p % 8 === 4 && Math.random() < 0.45) Som.epiano(hz(sorteia([50, 51, 53, 56, 62, 63])), d * 12, .03, B, t);
      } },
    // Reunião tensa: ostinato grave de cordas e pulso
    tensao: { cine: true, bpm: 84, acordes: ['Dm', 'Bb', 'Gm', 'A'],
      gerar(p, t, d, B) {
        const ac = acordeDe(this, p), i = p % 16, pat = [0, 0, 7, 0, 3, 0, 7, 5];
        if (p % 2 === 0) Som.baixo(hz(38 + ((ac.raiz - 2 + 12) % 12) + pat[(i / 2) | 0]), d * 1.8, .06, B, t, 700);
        if (i === 0) Som.cordas(notasAc(ac, 3), d * 16, .008, B, t, 1100);
        if (i === 0 || i === 7) Som.coracao(.16, B, t);
        if (i === 8 && (p / 16 | 0) % 4 === 3) Som.riser(d * 8, .03, B, t);
      } },
    // Esperança: cordas quentes, piano elétrico melódico, shaker suave
    esperanca: { cine: true, bpm: 80, acordes: ['C', 'G', 'Am', 'F'], compassos: 2,
      gerar(p, t, d, B) {
        const ac = acordeDe(this, p), i = p % 32;
        if (i === 0) { Som.cordas(notasAc(ac, 4), d * 32, .008, B, t, 1900); Som.epiano(hz(36 + ac.raiz), d * 30, .055, B, t); }
        if (p % 4 === 0 && Math.random() < 0.65) {
          const opcoes = [0, 2, 4, 5, 7, 9, 11].map(x => 72 + x).filter(m => Math.abs(m - (Musica.ultimaNota || 76)) <= 4);
          const m = sorteia(opcoes.length ? opcoes : [76]); Musica.ultimaNota = m;
          Som.epiano(hz(m), d * 10, .03, B, t);
        }
        if (p % 2 === 0) Som.barulho(.03, .006, 6500, B, t);
      } },
    // Título "30 dias": tambores crescendo, metais e cordas épicas
    titulo: { cine: true, bpm: 96, acordes: ['Am', 'F', 'G', 'E'],
      gerar(p, t, d, B) {
        const ac = acordeDe(this, p), i = p % 16, bar = (p / 16) | 0;
        if (i === 0) { Som.cordas(notasAc(ac, 3).concat(notasAc(ac, 4)), d * 16, .007, B, t, 2200); Som.bumbo(.22, B, t); }
        if (i === 0 || i === 10) Som.metal(notasAc(ac, 3), d * 3, .016, B, t);
        const toms = bar % 4 >= 2 ? [0, 3, 6, 8, 11, 12, 14, 15] : [0, 6, 8, 12];
        if (toms.includes(i)) Som.tambor(i > 11 ? 120 : 90, .18, B, t);
        if (i % 4 === 0) Som.baixo(hz(33 + ac.raiz), d * 3, .08, B, t);
      } },
    // Melancolia (acidente, atestado, despedida, luto): piano lento e esparso em Ré menor,
    // cordas graves sustentadas e uma chuva bem baixinha ao fundo. Sem batida.
    melancolia: { cine: true, bpm: 58, acordes: ['Dm', 'Bb', 'F', 'A', 'Gm', 'Bb', 'Dm', 'A'], compassos: 1,
      gerar(p, t, d, B) {
        const ac = acordeDe(this, p), i = p % 16;
        if (i === 0) { Som.cordas(notasAc(ac, 3), d * 16, .006, B, t, 800); Som.epiano(hz(38 + ac.raiz), d * 15, .05, B, t); }
        // frase descendente: quase sempre desce, às vezes repousa
        if ((i === 0 || i === 6 || i === 10) && Math.random() < 0.8) {
          const esc = [0, 2, 3, 5, 7, 8, 10, 12].map(x => 74 + x), ult = Musica.ultimaNota || 87;
          const op = esc.filter(m => m < ult && m >= ult - 5);   // desce aos poucos; ao chegar embaixo, recomeça no alto
          const nota = op.length ? sorteia(op) : esc[esc.length - 1 - (Math.random() * 3 | 0)];
          Musica.ultimaNota = nota;
          Som.epiano(hz(nota), d * 9, .03, B, t);
        }
        if (p % 2 === 0) Som.barulho(d * 2.2, .004, 3800, B, t);   // chuva
      } },
    // Tempestade: drone grave, chuva contínua, trovões ocasionais e cordas em trêmolo
    tempestade: { cine: true, bpm: 70, acordes: ['Em', 'C', 'Em', 'B'],
      gerar(p, t, d, B) {
        const ac = acordeDe(this, p), i = p % 16;
        if (p % 32 === 0) Som.drone(hz(28), d * 32 + 1, .05, B, t);
        Som.barulho(d * 1.6, .012, 3000, B, t);                            // chuva
        if (i === 0) Som.cordas(notasAc(ac, 3), d * 16, .007, B, t, 900);
        if (i % 2 === 0) Som.tom(hz(52 + ac.raiz), d * 0.9, 'sawtooth', .008, 0, B, t);   // trêmolo
        if (i === 8 && Math.random() < 0.35) { Som.barulho(2.8, .1, 160, B, t, 'lowpass'); Som.barulho(.1, .07, 2500, B, t); }   // trovão
      } },
    // Conflito (briga): tambores secos, baixo em ostinato e metais cortantes
    conflito: { cine: true, bpm: 132, acordes: ['Cm', 'Cm', 'Ab', 'G'],
      gerar(p, t, d, B) {
        const ac = acordeDe(this, p), i = p % 16, pat = [0, 0, 12, 0, 3, 0, 7, 6];
        if (p % 2 === 0) Som.baixo(hz(36 + ac.raiz + pat[(i / 2) | 0]), d * 1.5, .07, B, t, 1200);
        if ([0, 3, 6, 10, 12].includes(i)) Som.tambor(i === 0 ? 80 : 120, .2, B, t);
        if (i === 0 || i === 6) Som.metal(notasAc(ac, 3), d * 2, .014, B, t);
        if (i === 0) Som.cordas(notasAc(ac, 4), d * 16, .005, B, t, 2000);
        if (i % 2 === 1) Som.barulho(.03, .012, 7000, B, t);
      } },
  },
  // troca de faixa com crossfade: a anterior desaparece enquanto a nova entra
  tocar(nome, fade = 1.4) {
    if (this.atual === nome && (this.bus || !Som.ctx || !nome)) return;
    this.atual = nome; this.passo = 0;
    if (!Som.ctx) return;
    const c = Som.ctx, t = c.currentTime, velho = this.bus;
    if (velho) { velho.gain.cancelScheduledValues(t); velho.gain.setValueAtTime(velho.gain.value, t); velho.gain.linearRampToValueAtTime(0.0001, t + fade); setTimeout(() => { try { velho.disconnect(); } catch (e) {} }, (fade + 4) * 1000); }
    if (!nome) { this.bus = null; return; }
    this.bus = c.createGain(); this.bus.connect(Som.mus);
    this.bus.gain.setValueAtTime(velho ? 0.0001 : 1, t); if (velho) this.bus.gain.linearRampToValueAtTime(1, t + fade * 0.8);
    this.prox = t + 0.1;
    if (!this.timer) this.timer = setInterval(() => this.agendar(), 25);
  },
  parar(fade = 1.4) { this.tocar(null, fade); },
  alternar() { this.on = !this.on; Som.aplicarVolumes(); },
  // abaixa a música enquanto há diálogo (menos nas faixas de cinema, que contam a história)
  abaixar(sim) { const f = this.FAIXAS[this.atual]; Som.duck = sim ? (f && f.cine ? 0.8 : 0.45) : 1; Som.aplicarVolumes(); },
  agendar() {
    const c = Som.ctx;
    if (!c || c.state !== 'running' || !this.atual || !this.bus) return;
    const f = this.FAIXAS[this.atual];
    if (!f) return;
    if (!f.cine && !f._lead) f._lead = parseLead(f.lead.replace(/\|/g, ' '));
    if (f.leadB && !f._leadB) f._leadB = parseLead(f.leadB.replace(/\|/g, ' '));
    const dur = 60 / f.bpm / 4;
    if (this.prox < c.currentTime) this.prox = c.currentTime + 0.05;
    // limite de notas por chamada: se o relógio do áudio pular (aba em segundo plano,
    // placa de som travada), o laço não agenda centenas de notas de uma vez
    try {
      for (let n = 0; n < 16 && this.prox < c.currentTime + 0.15; n++) { this.nota(f, this.passo, this.prox, dur); this.passo++; this.prox += dur; }
    } catch (e) { /* evita travar o sequenciador se o backend de áudio falhar */ }
  },
  nota(f, p, t, dur) {
    const D = this.bus;
    if (f.cine) { f.gerar(p, t, dur, D); return; }
    const i = p % 16, bar = Math.floor(p / 16) % f.acordes.length, ac = acorde(f.acordes[bar]);
    // variação: a cada ciclo completo muda o arranjo (seção sem melodia e quebra sem bumbo)
    const ciclo = Math.floor(p / (16 * f.acordes.length)), semMelodia = ciclo % 3 === 2, quebra = ciclo % 4 === 3;
    if (f.chip) {
      if (f.baixo[i] === 'x') Som.tom(hz(36 + ac.raiz + (i % 4 === 2 ? 12 : 0)), dur * 1.5, 'triangle', .18, 0, D, t);
      if (f.arp[i] === 'x') Som.tom(hz(72 + ac.raiz + ac.iv[p % ac.iv.length]), dur * 0.7, 'square', .011, 0, D, t);
      const e = f._lead.ev[p % f._lead.n];
      if (e && !semMelodia) { Som.tom(hz(e.m), dur * e.len * 0.9, 'square', f.vl, 0, D, t); Som.tom(hz(e.m), dur * e.len * 0.8, 'square', f.vl * 0.35, dur * 3, D, t); }
      if (f.k[i] === 'x' && !quebra) Som.bumbo(.24, D, t);
      if (f.s[i] === 'x') Som.caixa(.09, D, t);
      if (f.h[i] === 'x') Som.chimbal(i % 4 === 2 ? .03 : .02, D, t);
      return;
    }
    // forma da música: A · A · B · respiro (sem melodia, piano solto e batida leve).
    // No último compasso antes de mudar de parte entra uma virada de caixa.
    const L = 16 * f.acordes.length, k4 = Math.floor(p / L) % 4;
    const secao = !f.leadB ? (semMelodia ? 'P' : 'A') : ['A', 'A', 'B', 'P'][k4];
    const acS = secao === 'B' ? acorde(f.acordesB[bar]) : ac;
    const ultimoCompasso = (p % L) >= L - 16, virada = ultimoCompasso && i >= 12 && (!f.leadB || k4 >= 1);
    const leve = secao === 'P' && (p % L) < L / 2;
    if (i === 0) Som.pad(acS.iv.map(x => hz(57 + ((acS.raiz + 3) % 12) - 3 + x)), dur * 16, f.vpad ?? .011, D, t);
    if (f.baixo[i] === 'x') Som.baixo(hz(36 + acS.raiz + (f.bpm > 140 && i % 4 === 2 ? 12 : 0) + (secao === 'B' && i % 8 === 6 ? 7 : 0)), dur * 1.8, .12, D, t);
    if (f.arp[i] === 'x') { const m = 72 + acS.raiz + acS.iv[(p >> (f.bpm > 140 ? 0 : 1)) % acS.iv.length] + (secao === 'B' ? 12 : 0); Som.tom(hz(m), dur * 0.8, 'triangle', secao === 'B' ? .009 : .014, 0, D, t); }
    const fonte = secao === 'B' ? f._leadB : f._lead, e = fonte.ev[p % fonte.n];
    if (e && secao !== 'P') Som.melodia(hz(e.m), dur * e.len * 0.95, f.onda, f.vl, D, t);
    if (secao === 'P' && i % 4 === 0 && Math.random() < 0.5) Som.epiano(hz(72 + acS.raiz + sorteia(acS.iv)), dur * 6, .022, D, t);
    if (f.k[i] === 'x' && !leve && !quebra) Som.bumbo(.2, D, t);
    if (virada) Som.caixa(.05 + (i - 12) * .015, D, t);
    else if (f.s[i] === 'x' && !leve) Som.caixa(.07, D, t);
    if (f.h[i] === 'x') Som.chimbal(i % 4 === 2 ? .028 : .016, D, t, secao === 'B' && i === 14);
  },
};
