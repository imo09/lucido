// SELEZIONE: l'insieme degli oggetti scelti in un disegno aperto. Nucleo, senza pagina.
// Tiene solo gli id. Chi seleziona (clic, riquadri, filtro, comandi) scrive qui; chi mostra o usa la selezione legge da qui.
//   s.elenco() -> [id]        s.quanti()        s.ha(id)
//   s.solo([id])              sostituisce la selezione
//   s.aggiungi([id])          s.togli([id])          s.inverti([id])          s.svuota()
//   s.pulisci(doc)            toglie gli id che nel disegno non ci sono più (dopo un annulla, per esempio)
//   s.ascolta(fn)             fn() a ogni cambiamento vero
// I test geometrici che trovano gli oggetti stanno in 22-documento.js: oggettiNelPunto e oggettiNelRiquadro.
function selezioneNuova() {
  const ids = new Set(), ascoltatori = [];
  const cambia = fai => {
    const prima = [...ids];
    fai();
    let i = 0;
    if (ids.size === prima.length) for (const id of ids) { if (id !== prima[i]) break; i++; }
    if (i < prima.length || ids.size !== prima.length) for (const fn of [...ascoltatori]) fn();
  };
  return {
    elenco: () => [...ids],
    quanti: () => ids.size,
    ha: id => ids.has(id),
    solo: elenco => cambia(() => { ids.clear(); for (const id of elenco) ids.add(id); }),
    aggiungi: elenco => cambia(() => { for (const id of elenco) ids.add(id); }),
    togli: elenco => cambia(() => { for (const id of elenco) ids.delete(id); }),
    inverti: elenco => cambia(() => { for (const id of elenco) if (!ids.delete(id)) ids.add(id); }),
    svuota: () => cambia(() => ids.clear()),
    pulisci: doc => cambia(() => { for (const id of [...ids]) if (!docOggetto(doc, id)) ids.delete(id); }),
    ascolta(fn) { ascoltatori.push(fn); return () => ascoltatori.splice(ascoltatori.indexOf(fn), 1); }
  };
}
