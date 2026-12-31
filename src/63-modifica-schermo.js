// COMANDI DI MODIFICA E DI DISEGNO AGGIUNTI, LA PARTE IN PAGINA: icone, voci dei menu, appunti del sistema (Ctrl+C, Ctrl+X, Ctrl+V).

Object.assign(ICONE, {
  serie: 'M3.5 3.5h3.5v3.5h-3.5zM10.25 3.5h3.5v3.5h-3.5zM17 3.5h3.5v3.5h-3.5zM3.5 10.25h3.5v3.5h-3.5zM10.25 10.25h3.5v3.5h-3.5zM17 10.25h3.5v3.5h-3.5zM3.5 17h3.5v3.5h-3.5zM10.25 17h3.5v3.5h-3.5zM17 17h3.5v3.5h-3.5z',
  stira: 'M4 7h9v10H4zM16 7v10M13 12h8M18 9l3 3-3 3',
  unisci: 'M3 12h7M7 9l3 3-3 3M21 12h-7M17 9l-3 3 3 3M12 5v14',
  copiaproprieta: 'M5 4h12v5H5zM17 6.5h3V12h-8v3M10 15h4v5h-4z',
  spezza: 'M3 16L10 12.5M14 10.5L21 7M10 8v9M14 6v9',
  dividi: 'M3 12h18M7.5 8.5v7M12 8.5v7M16.5 8.5v7',
  cima: 'M5 4v9l6 7h9',
  allinea: 'M3 21L21 12M5 14l9-4.5-3-6L2 8z',
  ordine: 'M4 4h10v10H4zM17 10h3v10H10v-3',
  copiaappunti: 'M8 5H5v15h14V5h-3M9 3h6v4H9zM8 12h8M8 16h5',
  tagliaappunti: 'M5 4l11 12M19 4L8 16M6 15a3 3 0 1 0 0 6a3 3 0 0 0 0-6ZM18 15a3 3 0 1 0 0 6a3 3 0 0 0 0-6Z',
  incolla: 'M8 5H5v15h14V5h-3M9 3h6v4H9zM12 10v7M9 14l3 3 3-3',
  paragrafo: 'M4 5h16M4 10h16M4 15h16M4 20h9',
  direttrice: 'M4 20L11 9h4M4 20l.6-5M4 20l4.3-2.6M17 6h4M17 9h4M17 12h3',
  ellisse: 'M12 6a9 6 0 1 0 0 12a9 6 0 1 0 0-12',
  poligono: 'M12 3l8 4.6v8.8L12 21l-8-4.6V7.6z',
  punto: 'M12 5v14M5 12h14M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6',
  retta: 'M3 21L21 3M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6'
});

// ---------- menu ----------
[['retta', 12], ['ellisse', 35], ['poligono', 45], ['punto', 55]].forEach(([nome, ordine]) => voceMenu({ menu: 'Inserisci', comando: nome, dentro: 'figure', ordine }));
[['paragrafo', 72], ['direttrice', 85]].forEach(([nome, ordine]) => voceMenu({ menu: 'Inserisci', comando: nome, ordine }));
[['taglia-appunti', 32], ['copia-appunti', 34], ['incolla', 36]].forEach(([nome, ordine]) => voceMenu({ menu: 'Modifica', comando: nome, ordine }));
[['serie', 152], ['stira', 154], ['allinea', 156], ['unisci', 242], ['cima', 244], ['spezza', 246], ['dividi', 248]]
  .forEach(([nome, ordine]) => voceMenu({ menu: 'Modifica', comando: nome, dentro: 'altre', ordine }));

[['copia-proprieta', 40], ['ordine', 50]].forEach(([nome, ordine]) => voceMenu({ menu: 'Formato', comando: nome, ordine }));

// ---------- appunti del sistema ----------
// Si ascoltano gli eventi copy, cut e paste del browser, che non chiedono permessi: Ctrl+C, Ctrl+X e Ctrl+V arrivano da qui e non da
// scorciatoia(), che fermerebbe anche l'incolla delle immagini (69-riferimenti-schermo.js) e la copia di un testo scritto in un campo.
// Avviati dal menu o dalla riga di comando, Copia e Taglia provano a scrivere negli appunti del sistema; Incolla usa la memoria dell'app,
// perché leggere gli appunti del sistema senza Ctrl+V chiederebbe un permesso.
MOD_APPUNTI.scrivi = testo => { try { navigator.clipboard.writeText(testo).catch(() => {}); } catch (e) { /* senza permesso resta la memoria dell'app */ } };
// in un campo di testo copia e incolla restano quelli del browser; la riga di comando conta come campo solo se dentro c'è del testo scelto
function modAppuntiQui(e) {
  if (e.defaultPrevented || !W || W.lettura || document.body.dataset.vista !== 'lavoro' || document.body.dataset.modo !== 'desktop' || document.querySelector('dialog[open]') || !e.clipboardData) return false;
  const dove = document.activeElement, riga = document.getElementById('comando');
  if (dove && dove !== riga && dove.matches('input, textarea, select, [contenteditable]')) return false;
  return e.type === 'paste' || ((dove !== riga || riga.selectionStart === riga.selectionEnd) && String(getSelection()) === '' && W.selezione.quanti() > 0 && !W.sessione.attiva());
}
for (const [evento, nome] of [['copy', 'copia-appunti'], ['cut', 'taglia-appunti']]) addEventListener(evento, e => {
  if (!modAppuntiQui(e)) return;
  // il testo va nell'evento, che lo porta negli appunti senza permessi: la scrittura diretta qui non serve
  const { scrivi } = MOD_APPUNTI;
  MOD_APPUNTI.scrivi = testo => e.clipboardData.setData('text/plain', testo);
  try { faiComando(nome, { oggetti: W.selezione.elenco() }, 'tasto'); } finally { MOD_APPUNTI.scrivi = scrivi; }
  e.preventDefault();
});
addEventListener('paste', e => {
  if (!modAppuntiQui(e)) return;
  let dati = null;
  try { dati = modAppuntiLeggi(e.clipboardData.getData('text/plain')); } catch (errore) { if (!errore.utente) throw errore; e.preventDefault(); return void W.sessione.scrivi('errore', errore.message); }
  if (!dati) return;   // un testo qualunque, o un'immagine: non è cosa di questo modulo
  e.preventDefault();
  MOD_APPUNTI.dati = dati;
  avviaComando('incolla', 'tasto');
});
if (typeof scorcGesto === 'function') for (const [tasti, titolo, comando] of [['Ctrl+C', 'Copia gli oggetti scelti negli appunti', 'copia-appunti'], ['Ctrl+X', 'Porta gli oggetti scelti negli appunti e li toglie dal disegno', 'taglia-appunti'], ['Ctrl+V', 'Incolla gli oggetti copiati, anche da un altro disegno; un\'immagine va fra i sottofondi', 'incolla']])
  scorcGesto({ tasti, titolo, gruppo: 'tastiera', guida: 'comando-' + comando });

// Gli oggetti che ne seguono altri (32-disegno-segue.js) si rifanno da soli: se qualcosa non riesce, lo si legge nella riga di comando.
const MOD_AVVISATI = new WeakSet();
alla('aperto', () => {
  if (MOD_AVVISATI.has(W.registro)) return;
  MOD_AVVISATI.add(W.registro);
  W.registro.ascolta(e => { for (const testo of e.avvisi || []) W.sessione.scrivi('nota', testo); });
});
