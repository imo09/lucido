// QUOTE, la parte che tocca la pagina: icone, voci del menu Inserisci e del clic destro. I comandi stanno in 63-disegno-quote.js.

Object.assign(ICONE, {
  quotaangolo: 'M4 19L19 5M4 19h17M14 19a10 10 0 0 0-2.7-6.8',
  quotaraggio: 'M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16M12 12l5.6-5.6M14 6.2h3.8V10',
  quotadiametro: 'M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16M6.4 17.6L17.6 6.4M14 6.2h3.8V10M10 17.8H6.2V14',
  quoteserie: 'M3 6v12M12 6v12M21 6v12M3 12h18',
  quotebase: 'M4 4v16M21 4v8M13 12v8M4 7h17M4 16h9',
  legaquote: 'M4 3v7M20 3v7M4 6.5h16M10 14h-2a3 3 0 0 0 0 6h2M14 14h2a3 3 0 0 1 0 6h-2M9.5 17h5',
  testoquota: 'M4 14v6M20 14v6M4 17h16M9 4h6M12 4v7M17 8h4M19 6l2 2-2 2',
  stilequota: 'M4 3v8M20 3v8M4 7h16M8.5 21l3.5-8 3.5 8M9.8 18.2h4.4'
});

voceMenu({ menu: 'Inserisci', id: 'quote', titolo: 'Quote', icona: 'quota', raccoglie: true, ordine: 80 });
['quota', 'quotaangolo', 'quotaraggio', 'quotadiametro', 'quoteserie', 'quotebase', 'legaquote', 'testoquota', 'stilequota'].forEach((nome, i) => voceMenu({ menu: 'Inserisci', comando: nome, dentro: 'quote', ordine: 10 + i * 10 }));

// ---------- clic destro su una quota ----------
const disSoloQuote = ids => ids.length > 0 && ids.every(id => disEQuota(docOggetto(W.doc, id)));
const disUnaQuota = ({ ids }) => ids.length === 1 && docOggetto(W.doc, ids[0]).tipo === 'quota';
voceContesto({ dove: 'selezione', comando: 'quoteserie', titolo: 'Continua in serie', ordine: 30, quando: disUnaQuota });
voceContesto({ dove: 'selezione', comando: 'quotebase', titolo: 'Continua dalla linea di base', ordine: 31, quando: disUnaQuota });
voceContesto({ dove: 'selezione', id: 'quota-lega', comando: 'legaquote', titolo: 'Segui ciò che misura', ordine: 32, quando: ({ ids }) => disSoloQuote(ids) && ids.some(id => !docOggetto(W.doc, id).segue), argomenti: ({ ids }) => ({ oggetti: ids, azione: 'lega' }) });
voceContesto({ dove: 'selezione', id: 'quota-sciogli', comando: 'legaquote', titolo: 'Non seguire più', ordine: 33, quando: ({ ids }) => disSoloQuote(ids) && ids.some(id => docOggetto(W.doc, id).segue), argomenti: ({ ids }) => ({ oggetti: ids, azione: 'sciogli' }) });
voceContesto({ dove: 'selezione', id: 'quota-testo', comando: 'testoquota', titolo: 'Testo al posto automatico', ordine: 33.5, quando: ({ ids }) => disSoloQuote(ids) && (ids.length > 1 || !!docOggetto(W.doc, ids[0]).testoIn), argomenti: ({ ids }) => ({ oggetti: ids }) });
voceContesto({ dove: 'selezione', id: 'quota-stile', titolo: 'Stile di quota', icona: 'stilequota', ordine: 34, quando: ({ ids }) => disSoloQuote(ids),
  sotto: ({ ids }) => [...disStili(W.doc).map(s => ({ titolo: s.nome, segno: ids.every(id => disNomeStile(W.doc, docOggetto(W.doc, id)) === s.nome), fai: () => faiComando('stilequota', { azione: 'applica', oggetti: ids, nome: s.nome }) })),
    { separatore: true }, { titolo: 'Tutti gli stili', icona: 'stilequota', fai: () => disStiliApri(disNomeStile(W.doc, docOggetto(W.doc, ids[0]))) }] });
