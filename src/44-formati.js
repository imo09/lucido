// AIUTO DEI FORMATI: le voci per le "i" di importazione e stampa. I testi dei comandi IMPORTA, ESPORTA e STAMPA stanno nella loro registrazione (65-formati.js, 65-tavole-stampa.js).
Object.assign(AIUTO, {
  formati: {
    titolo: 'DXF e DWG',
    breve: 'DXF e DWG sono i formati dei CAD. Un file importato entra come disegno nuovo, in metri; un DWG si apre sempre in copia e l\'originale resta com\'è.',
    serve: 'Ricevere un disegno fatto con un altro programma e consegnare il proprio in un formato che gli altri aprono.',
    come: 'Il DXF si legge e si scrive direttamente. Il DWG passa da LibreDWG, un convertitore libero che l\'app carica solo quando serve: la prima volta ha bisogno della rete, poi funziona anche senza. Dopo ogni importazione la storia dei comandi dice la versione del file, le unità, quanti oggetti sono entrati e quali no.',
    opzioni: 'Unità: se il file le dichiara si convertono in metri da sole; se non le dichiara, o le dichiara sbagliate, si scelgono con il comando IMP (Auto, M, Cm, Mm). In uscita il DXF è in formato AutoCAD 2004 e il DWG in formato AutoCAD 2000.',
    esempio: 'Un rilievo in centimetri senza unità dichiarate: IMP Tutti Cm Invio, poi scegli il file. Una stanza di 440 unità diventa 4,40 m.',
    attenzione: 'La conversione non è garantita senza perdite. Si leggono linee, polilinee, cerchi, archi, testi, blocchi, quote e tratteggi; ellissi e spline diventano polilinee; solidi, immagini, tabelle e spazio carta restano fuori, e l\'app li conta. In uscita va il Modello intero: tavole, finestre e cartigli restano nel disegno. Prima di consegnare un DWG scritto dall\'app, aprilo in AutoCAD e controllalo.'
  },
  stampa: {
    titolo: 'Stampa e PDF',
    breve: 'Si stampano le tavole, oppure il disegno in scala su un foglio, con le penne in nero. La stampa è quella del browser: da lì si sceglie la stampante oppure "Salva come PDF".',
    come: 'Scegli che cosa stampare (tutto, ciò che vedi, la tavola aperta, più tavole insieme). Le tavole escono in un PDF solo, ognuna con il suo formato. Senza una tavola scegli foglio, orientamento e scala. Con Adatta l\'app prende la scala tonda più grande che fa stare il disegno nel foglio. Se a una scala il disegno non ci sta, lo dice prima di stampare.',
    opzioni: 'Fogli da A4 ad A0. Scale 1:50, 1:100, 1:200. Penne in nero, oppure con gli inchiostri dei lucidi.',
    esempio: 'Una pianta di 12 x 9 m su un A3 orizzontale sta a 1:50: sulla carta misura 24 x 18 cm.',
    attenzione: 'Nella finestra del browser la scala deve restare al 100% e i margini su "Nessuno": solo così un metro del disegno misura sulla carta ciò che dice la scala. I sottofondi si stampano solo nelle finestre delle tavole che li mostrano.'
  }
});
