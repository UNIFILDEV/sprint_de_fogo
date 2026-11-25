'use strict';
/* =========================================================
   UI · Base: namespace da interface e utilidades de exibição.
   A interface só LÊ o estado (Jogo.S) e chama a API do núcleo.
   ========================================================= */
const UI = {
  $: (s) => document.querySelector(s),
  r1: (v) => (Math.round(v * 10) / 10).toLocaleString('pt-BR'),
  semAspas: (t) => t.replace(/^"|"$/g, ''),
  prefs(k, v) { try { if (v === undefined) return localStorage.getItem('sdf_' + k); localStorage.setItem('sdf_' + k, v); } catch (e) { return null; } },

  retrato(id) { return PERSONAGENS[id] || Jogo.byId(id) || equipeInicial().find(m => m.id === id) || { nome: '?', papel: '' }; },
  fundo(id) { return (Pixel.CHARS[id] || {}).fundo || '#ffe6ad'; },

  // chips de variação: com Medição mostra números, sem ela só setas
  fmtDeltas(d) {
    if (!d) return '';
    const S = Jogo.S, B = Jogo.BARS, chips = [];
    for (const k in d) {
      const v = d[k];
      if (!v) continue;
      if (k === 'pm') { chips.push(`<span class="chip pmc"><i class="pxi" data-i="estrela"></i> +${v} PM</span>`); continue; }
      if (k === 'medicao') { chips.push(`<span class="chip ${v > 0 ? 'bom' : 'ruim'}"><i class="pxi" data-i="tendencia"></i> Medição ${(v > 0 ? '+' : '') + UI.r1(v)}</span>`); continue; }
      if (k === 'stress' || k.startsWith('st_')) {
        const nome = k === 'stress' ? 'Estresse geral' : 'Estresse ' + k.slice(3);
        chips.push(`<span class="chip ${v < 0 ? 'bom' : 'ruim'}">${nome} ${S.up.med ? (v > 0 ? '+' : '') + Math.round(v) : (v > 0 ? '<i class="pxi" data-i="sobe"></i>' : '<i class="pxi" data-i="desce"></i>')}</span>`); continue;
      }
      if (!(k in B)) continue;
      if (k === 'clareza' && !S.up.req) { chips.push('<span class="chip">Requisitos ?</span>'); continue; }
      if (k === 'qualidade' && Jogo.visQualidade() === 0) { chips.push('<span class="chip">Qualidade ?</span>'); continue; }
      const seta = Math.abs(v) >= 8 ? (v > 0 ? '<i class="pxi" data-i="sobe"></i><i class="pxi" data-i="sobe"></i>' : '<i class="pxi" data-i="desce"></i><i class="pxi" data-i="desce"></i>') : (v > 0 ? '<i class="pxi" data-i="sobe"></i>' : '<i class="pxi" data-i="desce"></i>');
      const exato = k === 'qualidade' ? Jogo.visQualidade() === 3 : S.up.med;
      chips.push(`<span class="chip ${v > 0 ? 'bom' : 'ruim'}">${B[k].curto} ${exato ? (v > 0 ? '+' : '') + UI.r1(v) : seta}</span>`);
    }
    return chips.length ? `<div class="deltas">${chips.join('')}</div>` : '';
  },

  grafico(h, W = 300, H = 130) {
    const N = Jogo.CFG.SEMANAS, pad = 20;
    const x = (s) => pad + (s - 1) * (W - pad * 1.5) / (N - 1), y = (v) => H - pad - (v / 100) * (H - pad * 1.6);
    const linha = (k, cor) => h.length ? `<polyline fill="none" stroke="${cor}" stroke-width="2.5" stroke-linejoin="round" points="${h.map(p => x(p.sem).toFixed(1) + ',' + y(p[k]).toFixed(1)).join(' ')}"/>${h.map(p => `<rect x="${(x(p.sem) - 2.5).toFixed(1)}" y="${(y(p[k]) - 2.5).toFixed(1)}" width="5" height="5" fill="${cor}" stroke="#1a1220"/>`).join('')}` : '';
    const grade = [0, 50, 100].map(v => `<line x1="${pad}" x2="${W - pad / 2}" y1="${y(v)}" y2="${y(v)}" class="grade"/><text x="2" y="${y(v) + 4}" class="eixo">${v}</text>`).join('');
    const fases = Jogo.CFG.FIM_FASE.map(s => `<line x1="${x(s + 0.5)}" x2="${x(s + 0.5)}" y1="${y(100)}" y2="${y(0)}" class="grade tracejada"/>`).join('');
    return `<svg viewBox="0 0 ${W} ${H}" class="grafico" role="img" aria-label="Gráfico do projeto">${grade}${fases}
      <line x1="${pad}" x2="${W - pad / 2}" y1="${y(Jogo.CFG.META_ENTREGA)}" y2="${y(Jogo.CFG.META_ENTREGA)}" class="meta-linha"/>
      ${linha('progresso', '#3d8bfd')}${linha('qualidade', '#2fbf7f')}${linha('retrabalho', '#f0465a')}
      <text x="${x(1)}" y="${H - 4}" class="eixo">dia 1</text><text x="${x(N) - 30}" y="${H - 4}" class="eixo">dia ${Jogo.CFG.DIAS}</text></svg>
      <div class="legenda"><span style="--c:#3d8bfd">Entrega</span><span style="--c:#2fbf7f">Qualidade</span><span style="--c:#f0465a">Retrabalho %</span></div>`;
  },
};
