'use strict';
/* =========================================================
   NÚCLEO · Barramento de eventos (publish/subscribe)
   O núcleo de regras só "avisa" o que aconteceu; quem quiser
   (interface, sons, testes) escuta. Assim as regras não
   dependem da tela e podem ser testadas sozinhas.
   ========================================================= */
const Eventos = (() => {
  const ouvintes = {};
  return {
    on(nome, fn) { (ouvintes[nome] = ouvintes[nome] || []).push(fn); },
    emitir(nome, dados) { (ouvintes[nome] || []).forEach(fn => fn(dados)); },
    limpar() { for (const k in ouvintes) delete ouvintes[k]; },
  };
})();
