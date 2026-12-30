// TESTI DELLA GUIDA (modulo 4): le voci scritte a mano dei capitoli. Solo testo: la forma è quella di 40-aiuto.js.
// Le chiavi cominciano tutte con "gd-", così non si scontrano con le voci che gli altri moduli aggiungono dai loro file.
// In quale capitolo finisce ogni voce lo dice 45b-guida-indice.js. I comandi non stanno qui: la Guida li legge dal registro.
// Dove un modulo non è ancora unito (sottofondi, libreria, assistente, DWG) qui c'è solo ciò che è deciso in docs/progetto.md:
// i dettagli li aggiunge il modulo, con le sue voci.

Object.assign(AIUTO, {
  // ----- Primi passi -----
  'gd-primi-passi': {
    titolo: 'Primi passi',
    breve: 'Questa app serve a disegnare piante e dettagli in due dimensioni, con il mouse e con la riga di comando. I disegni restano su questo dispositivo e si salvano da soli.',
    serve: 'Fare un disegno tecnico per l\'edilizia in metri, con lucidi, misure esatte e tavole, a mano oppure con l\'aiuto dell\'assistente.',
    come: 'All\'apertura trovi l\'ultimo disegno usato, o uno nuovo. A sinistra ci sono gli strumenti, al centro il disegno, a destra i pannelli, in basso la riga di comando e la barra di stato. Scegli uno strumento con un clic oppure scrivi la sua sigla e premi Invio, poi rispondi alle richieste che compaiono in basso.',
    opzioni: 'Fermati con il cursore su un pulsante: dopo un attimo compare una scheda con nome, sigla e scorciatoia. Da lì, o premendo F1, si arriva alla voce giusta di questa Guida.',
    attenzione: 'I disegni stanno nel browser di questo dispositivo: per tenerli al sicuro c\'è la copia di sicurezza, nelle Impostazioni.'
  },
  'gd-primo-disegno': {
    titolo: 'Il primo disegno',
    breve: 'Una stanza di 4,40 per 3 metri in quattro righe. Serve a prendere la mano con sigle, coordinate e Annulla.',
    come: 'Scrivi nella riga di comando, una riga alla volta, e premi Invio dopo ognuna. L\'ultima riga mostra tutto il disegno.',
    esempio: 'L 0;0 4,40;0 @0;3 @-4,40;0 Chiudi disegna il contorno. C 2,20;1,50 0,50 mette un cerchio al centro. Z E inquadra tutto. U toglie l\'ultimo comando, RIP lo rimette.',
    opzioni: 'Con il mouse è lo stesso: clic su Linea nella tavolozza, poi un clic per ogni punto e il tasto destro per finire.',
    attenzione: 'Tutte le linee di un solo comando sono un solo passo di Annulla.'
  },

  // ----- Area di lavoro -----
  'gd-area': {
    titolo: 'Le zone dello schermo',
    breve: 'L\'area di lavoro ha sei zone: barra in alto, tavolozza, disegno, pannelli, riga di comando e barra di stato. Ognuna ha la sua voce qui sotto.',
    come: 'In alto: menu, nome del disegno con l\'esito del salvataggio, Annulla e Ripeti, Disegni e Impostazioni. A sinistra: la tavolozza degli strumenti. Al centro: il disegno, con le linguette del Modello e delle tavole. A destra: i pannelli Lucidi e Proprietà. In basso: la riga di comando con la sua storia, poi la barra di stato.',
    attenzione: 'Su tablet e telefono restano la barra, il disegno e le linguette: vedi il capitolo Tablet e telefono.'
  },
  'gd-area-barra': {
    titolo: 'Barra in alto e menu',
    breve: 'La barra in alto porta i menu, il nome del disegno con l\'esito del salvataggio e i pulsanti Annulla, Ripeti, Disegni e Impostazioni.',
    come: 'I menu sono File, Modifica, Vista, Inserisci, Formato, Strumenti e Aiuto: ne compare uno solo se ha almeno una voce. Accanto a ogni voce c\'è la sigla o la scorciatoia. Un menu si apre con un clic, si scorre con le frecce e si chiude con Esc.',
    opzioni: 'Accanto al nome del disegno si legge l\'esito: Salvato con l\'ora, Da salvare, Non salvato. La cartella apre l\'elenco dei disegni, l\'ingranaggio le Impostazioni.',
    attenzione: 'Le voci spente non si possono usare in quel momento: per esempio Annulla quando non c\'è nulla da annullare.'
  },
  'gd-area-tavolozza': {
    titolo: 'Tavolozza degli strumenti',
    breve: 'La colonna a sinistra ha un pulsante per ogni comando di disegno, modifica e annotazione. Un clic avvia il comando, che poi si guida dalla riga in basso.',
    come: 'Gli strumenti sono raccolti per gruppo. Quello in uso resta evidenziato finché il comando non finisce. Ogni pulsante dice nome e sigla: la sigla scritta nella riga di comando fa la stessa cosa.',
    attenzione: 'La tavolozza nasce dal registro dei comandi: quando l\'app ne riceve di nuovi compaiono qui da soli. Non tutti i comandi hanno un pulsante: l\'elenco completo è nel Catalogo dei comandi.'
  },
  'gd-area-disegno': {
    titolo: 'Area di disegno',
    breve: 'Il disegno sta al centro, in metri, con la griglia a puntini e il mirino che segue il mouse. Si naviga con la rotella e con il tasto centrale.',
    come: 'La rotella ingrandisce e riduce sul punto sotto il cursore. Con il tasto centrale premuto, o tenendo la barra spaziatrice, il disegno si trascina. Un clic indica un punto al comando in corso oppure seleziona un oggetto. Il tasto destro vale Invio.',
    opzioni: 'In alto a sinistra un\'etichetta dice che cosa stai guardando e a quale scala. Il pulsante in basso a destra, quando c\'è, mostra tutto il disegno.',
    esempio: 'Z E Invio mostra tutto il disegno; Z seguito da due clic inquadra un riquadro.',
    attenzione: 'Zoom e spostamenti non sono passi di Annulla: la vista si ricorda da sola fra una sessione e l\'altra.'
  },
  'gd-area-linguette': {
    titolo: 'Modello e tavole',
    breve: 'Sotto il disegno ci sono le linguette: il Modello, dove si disegna a grandezza vera, e una linguetta per ogni tavola. Il pulsante con il più crea una tavola nuova.',
    come: 'Il Modello è il disegno in metri. Una tavola è un foglio, per esempio un A3 orizzontale in scala 1:100: scegliendola si vede il contorno del foglio sul disegno.',
    esempio: 'TV Invio crea una tavola nuova dalla riga di comando.',
    attenzione: 'Impaginazione, cartiglio e stampa delle tavole arrivano con il modulo dei formati: finché non c\'è, la tavola mostra solo il contorno del foglio.'
  },
  'gd-area-pannelli': {
    titolo: 'Pannelli',
    breve: 'A destra del disegno stanno i pannelli: Lucidi, Proprietà e quelli che i moduli aggiungono. Ogni pannello ha una "i" nella testata che lo spiega.',
    come: 'I pannelli si aggiornano da soli quando cambiano il disegno o la selezione. Ogni gesto fatto in un pannello è un comando come gli altri: si ritrova nella storia e si annulla.',
    attenzione: 'L\'assistente ha una colonna sua, a destra di tutto, che si apre e si chiude dalla barra in alto.'
  },
  'gd-area-stato': {
    titolo: 'Barra di stato',
    breve: 'L\'ultima riga in basso mostra le coordinate del cursore, gli interruttori degli aiuti al disegno e il lucido corrente.',
    come: 'Le coordinate sono in metri e seguono il mouse. Gli interruttori, come GRIGLIA, SNAP e ORTO, si accendono e si spengono con un clic o con il loro tasto funzione: quello acceso è evidenziato. A destra si legge quanti oggetti sono selezionati e su quale lucido si sta disegnando.',
    attenzione: 'Lo stato degli interruttori resta fra una sessione e l\'altra, su questo dispositivo. L\'elenco completo è nel capitolo Agganci e aiuti al disegno.'
  },
  'gd-suggerimenti': {
    titolo: 'Suggerimenti sui pulsanti',
    breve: 'Fermando il cursore su un pulsante compare una scheda con nome, sigla da riga di comando, scorciatoia e una riga di spiegazione. Da lì si apre la voce giusta della Guida.',
    come: 'La scheda compare dopo una breve sosta e sparisce appena il cursore si allontana. In fondo c\'è il rimando Apri nella Guida: si fa clic lì, oppure si preme F1 mentre il cursore è sul pulsante.',
    opzioni: 'Vale anche con la tastiera: portando il fuoco su un pulsante con Tab compare la stessa scheda, e F1 apre la sua voce.',
    attenzione: 'Le schede nascono dal registro dei comandi e dai registri dell\'interfaccia: un comando nuovo ha la sua scheda senza altro lavoro.'
  },

  // ----- Riga di comando e coordinate -----
  'gd-coordinate': {
    titolo: 'Coordinate',
    breve: 'Un punto si scrive x;y, con il punto e virgola fra le due coordinate. Con @ davanti le coordinate partono dall\'ultimo punto.',
    come: 'Assolute: 4,40;2 è il punto a 4,40 m sull\'asse X e 2 m sull\'asse Y. Relative: @1,50;0 è 1,50 m a destra dell\'ultimo punto. Polari: @3<45 è a 3 m dall\'ultimo punto, in direzione 45 gradi.',
    opzioni: 'Gli angoli sono in gradi e crescono in senso antiorario a partire dall\'asse X: 0 a destra, 90 in alto. Una misura sola, dopo il primo punto, vale nella direzione in cui si trova il cursore.',
    esempio: 'L 0;0 @4,40;0 @3<90 Invio disegna una linea di 4,40 m verso destra e una di 3 m verso l\'alto.',
    attenzione: 'La virgola è il segno dei decimali: per questo le due coordinate si separano con il punto e virgola e non con la virgola.'
  },
  'gd-misure': {
    titolo: 'Misure, virgola e punto',
    breve: 'Le misure sono in metri, con la virgola come decimale e due cifre dopo la virgola. Scrivendo vale anche il punto: 4,40 e 4.40 sono la stessa misura.',
    come: 'A schermo l\'app scrive sempre con la virgola: 4,40 m, 6,60; 2,60. In ingresso accetta virgola o punto, e le unità m, cm e mm attaccate al numero.',
    esempio: '80cm vale 0,80 m; 120mm vale 0,12 m; 1.5 vale 1,50 m.',
    attenzione: 'Il punto vale come decimale, quindi le migliaia non si separano mai: 1.234 è 1,234 m, non milleduecento.'
  },
  'gd-ripetere': {
    titolo: 'Confermare e ripetere',
    breve: 'Invio, la barra spaziatrice e il tasto destro confermano una risposta o chiudono il comando. A riga vuota e senza comandi in corso ripetono l\'ultimo comando.',
    come: 'Esc interrompe il comando e tiene ciò che ha già disegnato. Le frecce in su e in giù, nella riga di comando, richiamano le righe già scritte. Una lettera battuta mentre il fuoco è altrove finisce nella riga di comando.',
    opzioni: 'Le opzioni di una richiesta stanno fra parentesi quadre: si scrive la parola, o solo il suo inizio, oppure si tocca il suo pulsante accanto alla riga.',
    attenzione: 'Tenendo premuta la barra spaziatrice il disegno si trascina con il mouse: vale Invio solo se è premuta e lasciata senza muovere.'
  },

  // ----- Selezione -----
  'gd-selezione': {
    titolo: 'Selezionare con un clic',
    breve: 'Un clic su un oggetto lo seleziona, da solo. Con Maiusc premuto il clic aggiunge o toglie dalla selezione.',
    come: 'Gli oggetti selezionati cambiano colore e il pannello Proprietà ne mostra i dati. Un clic nel vuoto o Esc svuota la selezione; Ctrl+A seleziona tutto ciò che è visibile e non bloccato. Mentre un comando chiede di selezionare, ogni clic aggiunge o toglie e Invio conferma.',
    opzioni: 'Si può selezionare prima e dare il comando dopo: Cancella, per esempio, usa subito la selezione che trova.',
    attenzione: 'Gli oggetti dei lucidi nascosti o bloccati non si selezionano.'
  },
  'gd-selezione-riquadri': {
    titolo: 'Finestra e interseca',
    breve: 'Trascinando un riquadro sul disegno si selezionano più oggetti insieme. Il verso in cui lo trascini decide quali.',
    come: 'Da sinistra a destra è una finestra: prende solo gli oggetti che stanno per intero dentro il riquadro. Da destra a sinistra è un\'interseca: prende tutti gli oggetti che il riquadro tocca, anche solo in parte.',
    esempio: 'Per prendere una stanza con i suoi arredi ma non i muri che proseguono oltre: finestra, da sinistra a destra, intorno alla stanza.',
    attenzione: 'È il modo dei programmi di disegno tecnico più diffusi. I riquadri arrivano con il modulo della selezione: se trascinando non compare nulla, quel modulo non è ancora in questa versione.'
  },
  'gd-selezione-filtro': {
    titolo: 'Filtro della selezione',
    breve: 'Dopo aver pescato molti oggetti si può tenere solo una parte della selezione. Il filtro sceglie per tipo di oggetto, per lucido e per proprietà.',
    serve: 'Prendere con un riquadro largo e poi restringere: per esempio tenere solo le quote, o solo ciò che sta sul lucido ARREDI.',
    come: 'Il filtro lavora sugli oggetti già selezionati e lascia selezionati solo quelli che passano. Poi si usa il comando che serve, come Cancella o Sposta.',
    attenzione: 'Il filtro arriva con il modulo della selezione, che porta anche la sua voce di Guida con i dettagli.'
  },

  // ----- Lucidi -----
  'gd-lucidi-stile': {
    titolo: 'Inchiostri, linee e penne',
    breve: 'Ogni lucido ha un inchiostro, un tipo di linea e una penna, e gli oggetti li prendono da lui. Un oggetto può averne di suoi, che vincono su quelli del lucido.',
    come: 'Gli inchiostri sono dodici e hanno un nome: nero, grigio, piombo, rosso, arancio, giallo, verde, acqua, azzurro, blu, magenta, marrone. I tipi di linea sono continua, tratteggiata, puntinata e tratto-punto. Le penne sono spessori in millimetri sulla carta: 0,13, 0,18, 0,25, 0,35, 0,50, 0,70 e 1,00.',
    opzioni: 'L\'interruttore PENNE, nella barra di stato, mostra gli spessori alla scala del disegno.',
    attenzione: 'Un inchiostro è un nome, non una tinta fissa: il nero è chiaro sul tavolo scuro e scuro sul foglio chiaro.'
  },
  'gd-lucidi-partenza': {
    titolo: 'Lucidi di partenza',
    breve: 'Un disegno nuovo nasce con i lucidi più usati in edilizia già pronti. Si possono rinominare, cambiare e aggiungerne altri.',
    come: 'I lucidi di partenza sono 0, MURI, MURI-TRAMEZZI, APERTURE, QUOTE, ARREDI, IMPIANTI, TESTI e REVISIONE. Si disegna su quello corrente, evidenziato nel pannello Lucidi.',
    esempio: 'LA N SCALE crea il lucido SCALE e lo rende corrente.',
    attenzione: 'Un lucido si elimina solo se è vuoto e non è quello corrente.'
  },

  // ----- Comandi -----
  'gd-comandi': {
    titolo: 'Come si dà un comando',
    breve: 'Ogni cosa che cambia il disegno è un comando, e ogni comando si dà in tre modi: con un pulsante, con la sigla nella riga di comando, oppure lo prepara l\'assistente.',
    come: 'Pulsante: un clic nella tavolozza o in un menu, poi le risposte con il mouse. Riga di comando: la sigla e Invio, poi le risposte scritte; anche tutte su una riga, separate da spazi. Assistente: usa gli stessi comandi con gli stessi argomenti, dentro una proposta da accettare.',
    opzioni: 'Sola lettura: il comando non cambia il disegno, come Zoom, e si può usare anche mentre un altro comando è in corso. Al tocco: si può usare a mano anche da tablet e telefono.',
    esempio: 'C 2;2 0,50 Invio disegna un cerchio: è lo stesso comando del pulsante Cerchio, e lo stesso che l\'assistente chiama dando centro e raggio.',
    attenzione: 'Qualunque sia l\'ingresso, il comando scrive lo stesso passo nel registro: si annulla, si ripete e si rilegge nella storia allo stesso modo.'
  },
  'gd-catalogo': {
    titolo: 'Catalogo dei comandi',
    breve: 'Il catalogo è la tabella di tutti i comandi, gruppo per gruppo: sigla, nome, nome dello strumento per l\'assistente, uso al tocco. Si apre dal menu Aiuto o scrivendo CMD.',
    come: 'Il campo in alto cerca per nome, sigla o parola della descrizione. Un clic su una riga apre la voce del comando in questa Guida, con passi, opzioni, esempio e parametri.',
    attenzione: 'Catalogo e voci dei comandi sono letti dal registro mentre l\'app è aperta: non c\'è un secondo elenco che possa restare indietro.'
  },

  // ----- Scorciatoie -----
  'gd-scorciatoie': {
    titolo: 'Scorciatoie da tastiera',
    breve: 'I tasti che fanno partire un comando o cambiano un aiuto al disegno senza passare dal mouse. La tabella qui sotto li elenca tutti, con i gesti del mouse.',
    come: 'Le scorciatoie valgono nell\'area di lavoro. Mentre stai scrivendo nella riga di comando valgono solo quelle con Ctrl e i tasti funzione, così le lettere restano lettere. Maiusc+F1 apre la tabella in una finestra, senza lasciare il disegno.',
    attenzione: 'Non ci sono scorciatoie con i segni di punteggiatura: sulla tastiera italiana non stanno dove ci si aspetta. Su Mac il tasto Cmd vale come Ctrl.'
  },

  // ----- Agganci e aiuti al disegno -----
  'gd-agganci': {
    titolo: 'Griglia, snap e orto',
    breve: 'Tre aiuti per mettere i punti con precisione usando il mouse. Si accendono dalla barra di stato o con il loro tasto: F7, F9 e F8.',
    come: 'GRIGLIA mostra i puntini di riferimento, che si diradano da soli riducendo. SNAP porta il punto ai multipli di 5 cm. ORTO, dal punto di partenza, lascia muovere solo in orizzontale o in verticale.',
    esempio: 'Con ORTO acceso: L, un clic, poi sposta il mouse verso destra e scrivi 4,40 Invio. La linea è orizzontale e lunga 4,40 m.',
    attenzione: 'Le coordinate scritte nella riga di comando valgono sempre come sono, qualunque aiuto sia acceso.'
  },
  'gd-agganci-oggetti': {
    titolo: 'Agganci agli oggetti e polare',
    breve: 'AGGANCIO porta il punto sui punti notevoli degli oggetti già disegnati. POLARE guida il punto lungo gli angoli di 45 gradi.',
    come: 'I punti notevoli sono estremi, punti medi, centri e intersezioni: avvicinando il cursore compare un segno, e il clic prende quel punto esatto. Un aggancio vince su ORTO e su SNAP. I tasti sono F3 per AGGANCIO e F10 per POLARE.',
    attenzione: 'Agganci e polare li collega il modulo del disegno: finché non è in questa versione, i due interruttori ci sono ma la barra di stato li segna come non ancora attivi.'
  },

  // ----- File e formati -----
  'gd-file-lucido': {
    titolo: 'Il formato proprio',
    breve: 'Un disegno scaricato è un file .lucido: testo in formato JSON, leggibile anche fuori dall\'app. Si scarica dal menu File e si riapre con Apri un file.',
    come: 'Scarica il disegno crea il file con tutto: oggetti, lucidi, blocchi, tavole e vista. Apri un file lo legge e lo aggiunge all\'elenco dei disegni come disegno nuovo. Il file porta in testa il nome del formato e la sua versione.',
    attenzione: 'Un file scritto da una versione più nuova dell\'app non si apre: l\'app lo dice e non lo tocca. Per tutti i disegni insieme c\'è la copia di sicurezza.'
  },
  'gd-file-dxf': {
    titolo: 'DXF',
    breve: 'Il DXF è il formato di scambio fra programmi di disegno tecnico. L\'app lo legge e lo scrive.',
    come: 'Un file DXF si apre con Apri un file ed entra come disegno nuovo, con i suoi lucidi. Per portare un disegno in un altro programma lo si esporta in DXF dal menu File.',
    attenzione: 'Lettura e scrittura del DXF arrivano con il modulo dei formati. Ciò che non si converte viene detto all\'apertura, con il numero degli oggetti lasciati fuori.'
  },
  'gd-file-dwg': {
    titolo: 'DWG, sempre in copia',
    breve: 'Il DWG è il formato della prassi. L\'app lo apre sempre in copia: l\'originale resta com\'è e non viene mai riscritto.',
    serve: 'Leggere e modificare i disegni che arrivano da altri studi, senza rischiare il file ricevuto.',
    come: 'Aprendo un DWG l\'app avvisa che lavori su una copia, e la copia diventa un disegno dell\'elenco. Per restituire il lavoro si esporta un file nuovo, in DWG o in DXF.',
    attenzione: 'La conversione non è garantita senza perdite: ciò che non si converte viene detto. Il DWG arriva con il modulo dei formati; finché non c\'è, un file .dwg è un formato non riconosciuto.'
  },
  'gd-file-esporta': {
    titolo: 'Esportazioni e stampa',
    breve: 'Un disegno esce dall\'app come file .lucido, come DXF o DWG, oppure stampato da una tavola. Tutte le uscite stanno nel menu File.',
    come: 'Scarica il disegno dà il formato proprio. Le esportazioni negli altri formati e la stampa delle tavole le aggiunge il modulo dei formati, con le sue voci di menu e di Guida. Si stampa da una tavola: un foglio con formato, orientamento e scala.',
    attenzione: 'La stampa in PDF è prevista dopo la prima versione. Se nel menu File non trovi una voce, quel pezzo non è ancora in questa versione.'
  },

  // ----- Sottofondi e riferimenti esterni -----
  'gd-sottofondi': {
    titolo: 'Sottofondi',
    breve: 'Un sottofondo è qualcosa di esterno messo sotto il modello, da leggere o da ricalcare: un altro disegno, un\'immagine o una pagina di PDF. Non fa parte degli oggetti del disegno.',
    come: 'Il sottofondo si disegna prima di tutto il resto e non entra nella selezione degli oggetti. Ha posizione, scala, rotazione e opacità, segue la visibilità del suo lucido e di norma è bloccato, così non si sposta per sbaglio.',
    opzioni: 'Per portarlo in misura lo si scala su due punti di cui si conosce la distanza. Si può ritagliare per tenerne solo una parte.',
    attenzione: 'I comandi per mettere, scalare, ritagliare e togliere un sottofondo arrivano con il modulo dei riferimenti. I file messi come sottofondo non entrano nella copia di sicurezza.'
  },
  'gd-sottofondi-collegati': {
    titolo: 'Disegni collegati',
    breve: 'Un disegno collegato è un altro disegno mostrato sotto il modello come riferimento esterno. Quando l\'altro disegno cambia, cambia anche ciò che si vede qui.',
    serve: 'Disegnare gli impianti sopra la pianta architettonica senza copiarla, o tenere allineati i piani di un edificio.',
    come: 'Il collegamento può puntare a un disegno dell\'elenco, e allora resta vivo, oppure a un file esterno tenuto in copia.',
    attenzione: 'Gli oggetti del disegno collegato si vedono ma non si modificano da qui.'
  },
  'gd-sottofondi-ricalco': {
    titolo: 'Ricalcare immagini e PDF',
    breve: 'Una fotografia di un rilievo, una scansione o una pagina di PDF si mettono sotto il modello e si ricalcano con gli strumenti di disegno, sui lucidi giusti.',
    come: 'Metti il file come sottofondo, portalo in misura su due punti noti, abbassa l\'opacità e disegna sopra: muri sul lucido MURI, aperture su APERTURE. Alla fine il sottofondo si nasconde o si toglie.',
    opzioni: 'Il ricalco si può chiedere all\'assistente: prepara linee e muri come proposta, sui lucidi appropriati, e tu la accetti o la rifiuti.',
    attenzione: 'Un PDF viene mostrato come immagine della pagina: le sue linee non diventano oggetti da sole. Le misure valgono quanto la scala data sui due punti noti.'
  },

  // ----- Libreria edilizia -----
  'gd-libreria': {
    titolo: 'Libreria edilizia',
    breve: 'La libreria raccoglie gli elementi più usati già pronti da inserire: muri, porte, finestre e blocchi per impianti, arredi fissi, arredi mobili e sanitari.',
    serve: 'Non ridisegnare ogni volta ciò che è sempre uguale, e avere elementi coerenti fra un disegno e l\'altro.',
    come: 'Muro, porta e finestra sono oggetti veri, con le loro misure: spessore e filo per il muro, larghezza, mano e verso per la porta. Gli altri elementi sono blocchi raccolti per categoria, che si inseriscono con posizione, angolo e scala.',
    attenzione: 'La libreria arriva con il suo modulo, che porta comandi e voci di Guida. I blocchi inseriti restano nel disegno anche se lo apri altrove.'
  },

  // ----- Assistente -----
  'gd-assistente': {
    titolo: 'Assistente',
    breve: 'L\'assistente prepara le modifiche al posto tuo a partire da una richiesta scritta. Non cambia mai il disegno direttamente: propone, e decidi tu.',
    serve: 'Fare in fretta le cose ripetitive, ricalcare un rilievo, e modificare il disegno da tablet e telefono, dove a mano non si disegna.',
    come: 'L\'assistente usa gli stessi comandi della tavolozza e della riga di comando, con gli stessi argomenti. Ciò che prepara compare sul disegno come proposta: vedi la voce Proposte.',
    opzioni: 'È facoltativo e spento in partenza: senza, l\'app è completa e funziona anche senza rete.',
    attenzione: 'Quando è acceso, la richiesta e i dati del disegno che servono vengono inviati al servizio esterno a cui l\'assistente si collega. Il pannello dell\'assistente arriva con il suo modulo.'
  },
  'gd-assistente-allegati': {
    titolo: 'Immagini e schizzi',
    breve: 'All\'assistente si possono dare immagini: la fotografia di uno schizzo, una planimetria con le misure prese a mano, una bozza. Le legge e prepara il disegno come proposta.',
    come: 'Allega l\'immagine alla richiesta e scrivi che cosa vuoi: per esempio riportare in pianta le misure dello schizzo. L\'assistente disegna sui lucidi appropriati e tu controlli la proposta prima di accettarla.',
    attenzione: 'Le misure lette da una fotografia vanno sempre controllate. Per ricalcare con precisione conviene mettere l\'immagine come sottofondo e portarla in misura.'
  },
  'gd-assistente-chiave': {
    titolo: 'La propria chiave',
    breve: 'Per usare l\'assistente serve una chiave personale del servizio a cui si collega. La inserisce chi usa l\'app, una volta, su questo dispositivo.',
    come: 'Primo: crea la chiave nel tuo profilo presso il servizio e copiala. Secondo: apri il pannello dell\'assistente nell\'app e incollala nel campo della chiave. Terzo: conferma. Da quel momento l\'assistente risponde; per smettere basta togliere la chiave dallo stesso punto.',
    opzioni: 'I passi precisi, con i nomi dei campi, sono scritti nel pannello dell\'assistente e nella sua voce di Guida.',
    attenzione: 'La chiave resta solo nel browser di questo dispositivo: non entra nei disegni né nella copia di sicurezza e non passa da altri server. Nel codice dell\'app non c\'è nessuna chiave. Chi ha la chiave può spendere a tuo nome: non condividerla.'
  },

  // ----- Tablet e telefono -----
  'gd-tablet-revisione': {
    titolo: 'Revisione da tablet',
    breve: 'Su tablet, oltre a leggere, si potrà misurare e lasciare nuvole di revisione e note sul lucido REVISIONE. Su telefono il disegno si legge soltanto.',
    come: 'I comandi adatti al tocco sono segnati nel Catalogo dei comandi, alla colonna Tocco. Tutte le altre modifiche passano dall\'assistente, che le prepara come proposta da accettare.',
    attenzione: 'Misura, nuvole e note sono previste per una versione successiva: in questa, da tablet e telefono si legge e si accettano o rifiutano le proposte.'
  }
});
