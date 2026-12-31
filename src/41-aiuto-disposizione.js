// AIUTO della disposizione: dove stanno menu, pulsanti, barre e pannelli, e come si cambiano. I testi del comando stanno nella sua registrazione.
Object.assign(AIUTO, {
  disposizione: {
    titolo: 'Classica o a schede',
    breve: 'Due modi di avere gli stessi strumenti: Classica, con i menu in alto e la tavolozza a lato, oppure A schede, con il menu File e sei schede di pulsanti.',
    opzioni: 'Le schede sono Inizio (disegna, seleziona, modifica, lucidi), Edilizia, Annota, Inserisci (blocchi, sottofondi, file), Tavole e Vista. Compaiono solo quelle che hanno pulsanti.',
    come: 'Si sceglie da Impostazioni, dal menu Vista (Disposizione) o da Personalizza. Con le schede, le frecce passano da una all\'altra.',
    attenzione: 'I pulsanti che non ci stanno in larghezza vanno nel pulsante Altri strumenti, in fondo alla fila. La scelta vale solo su questo dispositivo.'
  },
  personalizza: {
    titolo: 'Personalizza',
    breve: 'Aggiunge, toglie e sposta pulsanti, gruppi, barre e pannelli, e salva la disposizione con un nome.',
    come: 'Si apre dal menu Vista o dalle Impostazioni. Finché è aperto i pulsanti si trascinano: su un altro posto per spostarli, fuori dalla tavolozza per toglierli, dall\'elenco dei comandi per aggiungerli. Un gruppo si trascina dal titolo.',
    opzioni: 'Tutto si fa anche senza trascinare: ogni comando dell\'elenco ha un pulsante per aggiungerlo o toglierlo e uno per spostarlo; ogni pannello ha la casella per mostrarlo e il pulsante con il suo posto.',
    esempio: 'Metti i Lucidi a sinistra, scrivi "Rilievo" nel nome e premi Salva: la ritrovi nel menu Vista, Disposizione.',
    attenzione: 'I comandi meno usati stanno nei tre puntini in fondo al gruppo: da lì si mettono fra i pulsanti. Un comando tolto dai pulsanti resta nei menu e nella riga di comando. Ripristina torna alla partenza e si può annullare dall\'avviso. Le disposizioni salvate restano su questo dispositivo.'
  },
  'pannelli-posto': {
    titolo: 'Spostare barre e pannelli',
    breve: 'Tavolozza e pannelli si agganciano a sinistra, in alto, a destra o in basso. Nessuno galleggia sul disegno.',
    come: 'Trascina un pannello dalla testata, o la tavolozza dalla presa sul bordo: un riquadro mostra dove si aggancia. Sopra o sotto un altro pannello si mette nella stessa colonna, di fianco ne apre una nuova. Esc rinuncia.',
    opzioni: 'La larghezza si cambia trascinando il bordo fra il pannello e il disegno; con un doppio clic torna quella di partenza. Da tastiera: si arriva al bordo con Tab e si usano le frecce, con Maiusc a passi più lunghi.',
    attenzione: 'Se lo spazio non basta le colonne si stringono da sole, perché al disegno resti posto.'
  },
  'clic-destro': {
    titolo: 'Clic destro',
    breve: 'Il tasto destro apre il menu delle cose che si possono fare a ciò che sta sotto il puntatore. Mentre un comando è in corso vale Invio.',
    come: 'Nel disegno, su un oggetto: sposta, copia, ruota, specchia, scala, cancella, seleziona simili, porta su un lucido, isola, nascondi, proprietà. Nel vuoto: incolla, seleziona tutto e zoom. Su un quadratino: aggiungi o togli il vertice. In cima c\'è sempre Ripeti con l\'ultimo comando.',
    opzioni: 'Su una tavola: scala, lucidi e bordo della finestra, oppure formato, cartiglio e stampa del foglio. Vale anche su un lucido, un pulsante, la testata di un pannello, un blocco della Libreria (varianti, preferiti), una linguetta. Sulle icone in basso sceglie il passo di griglia e snap, l\'angolo di POLARE e i tipi di aggancio. Mentre un comando chiede un punto, Maiusc e tasto destro scelgono un aggancio che vale solo per quel punto.',
    attenzione: 'Isola e Nascondi lavorano su lucidi interi. Da tastiera si usa il tasto Menu, o Maiusc+F10, sull\'elemento che ha il fuoco. Alcuni browser con Maiusc aprono il loro menu: la stessa scelta è nel clic destro su AGGANCIO, Per un punto solo.'
  }
});
AIUTO.lettura = { ...AIUTO.lettura,
  opzioni: 'La scritta Lettura nella barra di stato è un pulsante: dice perché mancano gli strumenti e come riaverli. Su un computer con la finestra piccola offre anche Mostra comunque gli strumenti.' };
