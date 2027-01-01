// FILE CORTE: le scelte di un pannello stanno su una riga sola. L'ultimo pulsante, un più, apre le altre; con la fila aperta diventa un meno.
//   filaCorta({ id: 'lib-categorie', etichetta: 'Categorie', pulsanti: [nodi] })
//   filaCorta({ id, etichetta, gruppi: [['Interni', [nodi]], ...], gruppo: 0 })    chiusa mostra solo quel gruppo; aperta tutti, ognuno col titolo
//   classe   altre classi per la fila       molte: true   si sceglie più di una voce: scegliere non richiude
// A fila chiusa le voci scelte (aria-pressed) hanno la precedenza: quella scelta si vede sempre. Contratti: docs/contratti.md, G10.

const FILA_APERTE = new Set();   // le file aperte, per id: un pannello che si rifà le ritrova com'erano
ICONE.meno = ICONE.meno || 'M5 12h14';
const FILA_GUARDA = new ResizeObserver(voci => { for (const v of voci) filaMisura(v.target); });

function filaCorta({ id, etichetta, pulsanti, gruppi = [['', pulsanti]], gruppo = 0, classe = '', molte = false }) {
  const piu = el('button.fila-piu', { type: 'button', id: id + '-piu', 'aria-controls': id, onclick: () => { if (FILA_APERTE.has(id)) FILA_APERTE.delete(id); else FILA_APERTE.add(id); filaMisura(fila); } });
  const fila = el('div.fila' + (classe ? '.' + classe : ''), { id, role: 'group', 'aria-label': etichetta },
    gruppi.flatMap(([titolo, nodi], g) => [titolo && el('h3.fila-titolo', { testo: titolo, 'data-g': g }), ...nodi.map(n => { n.dataset.g = g; return n; })]), piu);
  Object.assign(fila, { filaGruppo: String(gruppo), filaPiu: piu, filaUna: gruppi.length === 1 });
  // scelta una voce la fila si richiude; si fa prima del suo clic, che spesso rifà il pannello
  if (!molte) fila.addEventListener('click', e => { if (e.target.closest('button') && !piu.contains(e.target) && FILA_APERTE.delete(id)) filaMisura(fila); }, true);
  FILA_GUARDA.observe(fila);
  queueMicrotask(() => filaMisura(fila));   // appena è nella pagina; poi a ogni cambio di larghezza
  return fila;
}
// filaMisura(fila): decide che cosa si vede, secondo la larghezza di adesso
function filaMisura(fila) {
  if (!fila.isConnected) return;
  const piu = fila.filaPiu, aperta = FILA_APERTE.has(fila.id), tutti = [...fila.children].filter(n => n !== piu), suoi = tutti.filter(n => n.matches('button') && n.dataset.g === fila.filaGruppo);
  fila.dataset.aperta = aperta ? 'si' : 'no';
  for (const n of tutti) n.hidden = !aperta && !suoi.includes(n);
  piu.hidden = false;
  if (!aperta) {
    const stile = getComputedStyle(fila), spazio = parseFloat(stile.columnGap) || 0, largo = fila.clientWidth - parseFloat(stile.paddingLeft) - parseFloat(stile.paddingRight), misure = suoi.map(n => n.offsetWidth + spazio);
    if (!largo) return;
    if (fila.filaUna && misure.reduce((a, b) => a + b, 0) - spazio <= largo) piu.hidden = true;   // ci stanno tutti: il più non serve
    else {
      const premuta = n => (n.getAttribute('aria-pressed') === 'true' ? 0 : 1), prima = suoi.map((n, i) => [n, misure[i]]).sort((a, b) => premuta(a[0]) - premuta(b[0]));
      let resta = largo - piu.offsetWidth;
      for (const [n, m] of prima) if (m > resta) { resta = 0; n.hidden = true; } else resta -= m;
    }
  }
  const nome = aperta ? 'Mostra meno' : 'Mostra tutte';
  piu.replaceChildren(icona(aperta ? 'meno' : 'aggiungi')); piu.title = nome; piu.setAttribute('aria-label', nome + ': ' + fila.getAttribute('aria-label')); piu.setAttribute('aria-expanded', String(aperta));
}
