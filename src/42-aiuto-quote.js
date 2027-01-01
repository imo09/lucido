// AIUTO delle quote: la voce degli stili. I testi dei comandi stanno nelle loro registrazioni (62-disegno.js, 63-disegno-quote.js, 63-disegno-quote-stili.js).
Object.assign(AIUTO, {
  'dis-stili-quota': {
    titolo: 'Stili di quota',
    breve: 'Uno stile dice come si presentano le quote: segno, spessori, lunghezze, colori e scritta. Tratto obliquo e Frecce ci sono sempre; gli altri si creano nel disegno.',
    serve: 'Dare lo stesso aspetto a tutte le quote di un genere, per esempio a frecce quelle generali e a tratti quelle di dettaglio, e cambiarle tutte insieme.',
    come: 'Inserisci, Quote, Stili di quota apre la finestra (sigla DST). Un clic su uno stile lo mostra a destra; Usa lo rende corrente per le quote nuove. I valori si cambiano guardando l\'anteprima, e Salva modifiche li porta su tutte le quote di quello stile, con un passo solo di Annulla. Applica lo dà alle quote scelte prima di aprire la finestra. Mentre si quota l\'opzione Stile cambia quello corrente; a quota fatta si cambia dal clic destro o da Proprietà.',
    opzioni: 'Segno: tratto obliquo, freccia piena o aperta, punto, nessuno, con lunghezza e spessore. Linee: spessore e colore della linea di quota e di quelle di riferimento, quanto queste la passano, il distacco dall\'oggetto, una lunghezza fissa. Scritta: altezza, unità, decimali, distanza dalla linea, prefisso, suffisso e colore.',
    esempio: 'Nuovo stile, nome Generali, segno Freccia piena, spessore 0,35, unità Centimetri, decimali 0, Salva modifiche, Usa: le quote nuove hanno le frecce e scrivono 440.',
    attenzione: 'Le misure sono in millimetri sulla carta; un campo vuoto segue l\'altezza del testo. Prefisso e suffisso non si mettono sugli angoli né su un testo scritto a mano. Su angoli e raggi al posto del tratto obliquo c\'è una freccia. Una quota con un\'altezza sua la tiene. Gli stili viaggiano con le quote copiate in un altro disegno: se là il nome è già di uno stile diverso, entrano con un numero in più. In DXF e DWG ogni stile diventa uno stile di quota con lo stesso nome, e riaprendo il file torna com\'era; lunghezza fissa e spessore del segno negli altri programmi restano finché non rigenerano la quota.'
  }
});
