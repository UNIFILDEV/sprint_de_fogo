'use strict';
/* =========================================================
   UI · Tutor: o consultor Hélio dá dicas curtas na primeira
   vez que cada situação aparece. Pode ser desligado.
   ========================================================= */
const Tutor = {
  desligado: false, vistos: new Set(), alvo: null,
  dizer(chave, texto, alvoSel) {
    if (this.desligado || this.vistos.has(chave)) return;
    this.vistos.add(chave);
    const box = document.getElementById('tutor');
    box.innerHTML = `${Pixel.tag('helio', 'tutor-px')}<div class="tutor-balao"><b>Hélio, consultor</b><p id="tutor-txt"></p>
      <div class="tutor-btns"><button class="btn mini primario" data-act="tutor-ok">Entendi</button><button class="btn mini" data-act="tutor-off">Desligar dicas</button></div></div>`;
    box.classList.remove('oculto');
    this.limparAlvo();
    setTimeout(() => {
      if (alvoSel) { this.alvo = document.querySelector(alvoSel); if (this.alvo) this.alvo.classList.add('destaque'); }
      Pixel.animar();
      FX.digitar(document.getElementById('tutor-txt'), texto, 'helio');
    }, 150);
  },
  limparAlvo() { if (this.alvo) this.alvo.classList.remove('destaque'); this.alvo = null; },
  fechar() { document.getElementById('tutor').classList.add('oculto'); this.limparAlvo(); },
  reset() { this.vistos.clear(); this.fechar(); },
};
