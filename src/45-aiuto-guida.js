// TESTI DELLA GUIDA (modulo 4): le voci scritte a mano dei capitoli. Solo testo: la forma è quella di 40-aiuto.js.
// Le chiavi cominciano tutte con "gd-", così non si scontrano con le voci che gli altri moduli aggiungono dai loro file.
// In quale capitolo finisce ogni voce lo dice 45b-guida-indice.js. I comandi non stanno qui: la Guida li legge dal registro.
// I dettagli di ogni pezzo stanno nelle voci del suo modulo (file da 42 a 48): qui c'è il quadro d'insieme, con i nomi veri di comandi e voci.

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
    come: 'In alto: menu, nome del disegno con l\'esito del salvataggio, Annulla e Ripeti, Assistente, Libreria, Guida, Disegni e Impostazioni. A sinistra: la tavolozza degli strumenti. Al centro: il disegno, con le linguette del Modello e delle tavole. A destra: i pannelli Lucidi, Proprietà e Sottofondi. In basso: la riga di comando con la sua storia, poi la barra di stato.',
    attenzione: 'Su tablet e telefono restano la barra, il disegno, gli strumenti di revisione e le linguette: vedi il capitolo Tablet e telefono.'
  },
  'gd-area-barra': {
    titolo: 'Barra in alto e menu',
    breve: 'La barra in alto porta i menu, il nome del disegno con l\'esito del salvataggio e i pulsanti Annulla, Ripeti, Disegni e Impostazioni.',
    come: 'I menu sono File, Modifica, Vista, Inserisci, Formato, Strumenti e Aiuto: ne compare uno solo se ha almeno una voce. Accanto a ogni voce c\'è la sigla o la scorciatoia. Un menu si apre con un clic, si scorre con le frecce e si chiude con Esc. Nella disposizione a schede resta il menu File, e gli altri diventano schede con i pulsanti.',
    opzioni: 'Accanto al nome del disegno si legge l\'esito: Salvato con l\'ora, Da salvare, Non salvato. La cartella apre l\'elenco dei disegni, l\'ingranaggio le Impostazioni.',
    attenzione: 'Le voci spente non si possono usare in quel momento: per esempio Annulla quando non c\'è nulla da annullare.'
  },
  'gd-area-tavolozza': {
    titolo: 'Tavolozza degli strumenti',
    breve: 'La tavolozza ha un pulsante per ogni comando: parte a sinistra e si aggancia dove vuoi. Un clic avvia il comando, che poi si guida dalla riga in basso.',
    come: 'Gli strumenti sono raccolti per gruppo. Quello in uso resta evidenziato finché il comando non finisce. Ogni pulsante dice nome e sigla: la sigla scritta nella riga di comando fa la stessa cosa. I comandi dei sottofondi stanno sotto un pulsante solo.',
    attenzione: 'La tavolozza nasce dal registro dei comandi: quando l\'app ne riceve di nuovi compaiono qui da soli. Aggiungere, togliere e spostare i pulsanti: vedi Personalizza.'
  },
  'gd-area-disegno': {
    titolo: 'Area di disegno',
    breve: 'Il disegno sta al centro, in metri, con la griglia a puntini e il mirino che segue il mouse. Si naviga con la rotella e con il tasto centrale.',
    come: 'La rotella ingrandisce e riduce sul punto sotto il cursore. Con il tasto centrale premuto, o tenendo la barra spaziatrice, il disegno si trascina. Un clic indica un punto al comando in corso oppure seleziona un oggetto. Il tasto destro apre un menu; durante un comando vale Invio.',
    opzioni: 'In alto a sinistra un\'etichetta dice che cosa stai guardando e a quale scala. Il pulsante in basso a destra, quando c\'è, mostra tutto il disegno.',
    esempio: 'Z E Invio mostra tutto il disegno; Z seguito da due clic inquadra un riquadro.',
    attenzione: 'Zoom e spostamenti non sono passi di Annulla: la vista si ricorda da sola fra una sessione e l\'altra.'
  },
  'gd-area-linguette': {
    titolo: 'Modello e tavole',
    breve: 'Sotto il disegno ci sono le linguette: il Modello, dove si disegna a grandezza vera, e una linguetta per ogni tavola. Il pulsante con il più crea una tavola nuova.',
    come: 'Il Modello è il disegno in metri. Una tavola è un foglio, per esempio un A3 orizzontale in scala 1:100: con le sue finestre sul disegno e il cartiglio. Doppio clic in una finestra per disegnarci dentro, Esc per uscirne. Il pulsante Tavolo le mostra tutte insieme.',
    esempio: 'TV Invio crea una tavola nuova dalla riga di comando.',
    attenzione: 'Sul foglio, fuori dalle finestre, i comandi di disegno non partono: prima si entra in una finestra, oppure si torna al Modello.'
  },
  'gd-area-pannelli': {
    titolo: 'Pannelli',
    breve: 'Lucidi, Proprietà, Sottofondi, Libreria e assistente partono a destra del disegno e si agganciano da ogni lato. Ogni pannello ha una "i" nella testata che lo spiega.',
    come: 'I pannelli si aggiornano da soli quando cambiano il disegno o la selezione. Ogni gesto fatto in un pannello è un comando come gli altri: si ritrova nella storia e si annulla.',
    attenzione: 'L\'assistente e la Libreria si aprono e si chiudono dalla barra in alto, e possono restare aperti insieme. Gli altri pannelli si mostrano e si nascondono dal menu Vista, Pannelli.'
  },
  'gd-area-stato': {
    titolo: 'Barra di stato',
    breve: 'L\'ultima riga in basso mostra le coordinate del cursore, gli interruttori degli aiuti al disegno e il lucido corrente.',
    come: 'Le coordinate sono in metri e seguono il mouse. Gli interruttori sono icone: griglia, snap, orto, polare, aggancio e penne. Si accendono e si spengono con un clic o con il loro tasto funzione, e quello acceso è evidenziato; il clic destro ne sceglie il passo o i tipi. A destra si legge quanti oggetti sono selezionati e su quale lucido si sta disegnando.',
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
    breve: 'Invio, la barra spaziatrice e il tasto destro confermano una risposta o chiudono il comando. A riga vuota e senza comandi in corso Invio e Spazio ripetono l\'ultimo comando; il tasto destro apre il menu, con Ripeti in cima.',
    come: 'Esc interrompe il comando e tiene ciò che ha già disegnato. Le frecce in su e in giù, nella riga di comando, richiamano le righe già scritte. Una lettera battuta mentre il fuoco è altrove finisce nella riga di comando.',
    opzioni: 'Le opzioni di una richiesta stanno fra parentesi quadre: si scrive la parola, o solo il suo inizio, oppure si tocca il suo pulsante accanto alla riga.',
    attenzione: 'Tenendo premuta la barra spaziatrice il disegno si trascina con il mouse: vale Invio solo se è premuta e lasciata senza muovere.'
  },

  // ----- Selezione -----
  'gd-selezione': {
    titolo: 'Selezionare con un clic',
    breve: 'Un clic su un oggetto lo seleziona, da solo. Con Maiusc premuto il clic aggiunge o toglie dalla selezione.',
    come: 'Gli oggetti selezionati cambiano colore e il pannello Proprietà ne mostra i dati. Un clic nel vuoto o Esc svuota la selezione; Ctrl+A seleziona tutto ciò che è visibile e non bloccato. Mentre un comando chiede di selezionare, ogni clic aggiunge o toglie e Invio conferma.',
    opzioni: 'Si può selezionare prima e dare il comando dopo: Cancella, Sposta, Copia, Ruota, Specchia e Scala usano subito la selezione che trovano. I valori del pannello Proprietà si cambiano con un clic: è il comando PROPRIETA (PR).',
    attenzione: 'Gli oggetti dei lucidi nascosti o bloccati non si selezionano.'
  },
  'gd-selezione-riquadri': {
    titolo: 'Finestra e interseca',
    breve: 'Trascinando un riquadro sul disegno si selezionano più oggetti insieme. Il verso in cui lo trascini decide quali.',
    come: 'Parti da un punto vuoto del disegno, trascinando oppure con due clic. Da sinistra a destra è una finestra, con il contorno continuo: prende solo gli oggetti che stanno per intero dentro il riquadro. Da destra a sinistra è un\'interseca, con il contorno tratteggiato: prende tutti gli oggetti che il riquadro tocca, anche solo in parte. Con Maiusc i pescati si aggiungono alla selezione, e quelli già scelti escono.',
    esempio: 'Per prendere una stanza con i suoi arredi ma non i muri che proseguono oltre: finestra, da sinistra a destra, intorno alla stanza.',
    attenzione: 'È il modo dei programmi di disegno tecnico più diffusi. Esc lascia un riquadro aperto a metà. Senza mouse c\'è il comando SELEZIONA (SE), che chiede i due angoli. I dettagli sono nella voce Selezione a riquadro.'
  },
  'gd-selezione-filtro': {
    titolo: 'Filtro della selezione',
    breve: 'Dopo aver pescato molti oggetti si può tenere solo una parte della selezione. Il filtro sceglie per tipo di oggetto, per lucido e per proprietà.',
    serve: 'Prendere con un riquadro largo e poi restringere: per esempio tenere solo le quote, o solo ciò che sta sul lucido ARREDI.',
    come: 'Con più oggetti selezionati il pannello Proprietà mostra quanti sono per tipo e per lucido, con Tieni e Togli accanto a ogni riga, e una riga per filtrare per colore, lunghezza, raggio o scritta. Dalla riga di comando: FILTRO (FI). SELEZIONA-SIMILI (SS) prende tutti gli oggetti dello stesso tipo e lucido di quelli scelti. Poi si usa il comando che serve, come Cancella o Sposta.',
    attenzione: 'Filtrare cambia la selezione, non il disegno: non è un passo di Annulla. I criteri per esteso sono nella voce Filtro della selezione e nelle voci dei comandi FILTRO e SELEZIONA-SIMILI.'
  },

  // ----- Lucidi -----
  'gd-lucidi-stile': {
    titolo: 'Inchiostri, linee e penne',
    breve: 'Ogni lucido ha un inchiostro, un tipo di linea e una penna, e gli oggetti li prendono da lui. Un oggetto può averne di suoi, che vincono su quelli del lucido.',
    come: 'Gli inchiostri sono dodici e hanno un nome: nero, grigio, piombo, rosso, arancio, giallo, verde, acqua, azzurro, blu, magenta, marrone. I tipi di linea sono continua, tratteggiata, puntinata, tratto-punto, tratto-due-punti, tratti-lunghi e tratti-fitti. Le penne sono spessori in millimetri sulla carta: 0,05, 0,09, 0,13, 0,18, 0,25, 0,35, 0,50, 0,70 e 1,00.',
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
    come: 'GRIGLIA mostra i puntini di riferimento, che si diradano da soli riducendo. SNAP porta il punto ai multipli di un passo, 5 cm in partenza. ORTO, dal punto di partenza, lascia muovere solo in orizzontale o in verticale.',
    esempio: 'I passi di GRIGLIA e SNAP si cambiano con il clic destro sulla loro icona. Con ORTO acceso: L, un clic, poi sposta il mouse verso destra e scrivi 4,40 Invio. La linea è orizzontale e lunga 4,40 m.',
    attenzione: 'Le coordinate scritte nella riga di comando valgono sempre come sono, qualunque aiuto sia acceso.'
  },
  'gd-agganci-oggetti': {
    titolo: 'Agganci agli oggetti e polare',
    breve: 'AGGANCIO porta il punto sui punti notevoli degli oggetti già disegnati. POLARE guida il punto lungo gli angoli di 45 gradi, o di un altro passo.',
    come: 'I punti notevoli sono estremi, punti medi, centri, quadranti, punti di inserimento e intersezioni; se non ce n\'è uno a portata valgono il piede della perpendicolare, il punto di tangenza e il punto più vicino sull\'oggetto. Avvicinando il cursore compare un segno con il nome dell\'aggancio, e il clic prende quel punto esatto. Valgono anche i punti dei disegni collegati e i vertici dei PDF messi come sottofondo. Un aggancio vince su ORTO e su SNAP. I tasti sono F3 per AGGANCIO e F10 per POLARE.',
    attenzione: 'L\'aggancio vale mentre un comando chiede un punto, una distanza o un angolo. I tipi di aggancio si scelgono con il clic destro sull\'icona AGGANCIO. POLARE e ORTO non stanno accesi insieme. Dettagli nelle voci Agganci agli oggetti e Guida polare.'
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
    come: 'Un file DXF si apre con Apri un file o con Importa DXF o DWG (comando IMPORTA, sigla IMP) ed entra come disegno nuovo, con i suoi lucidi, i blocchi, le quote e i tratteggi. Per portare un disegno in un altro programma: menu File, Esporta in DXF, oppure ESPORTA (ESP). Il file scritto è in formato AutoCAD 2004, in metri.',
    attenzione: 'Ciò che non si converte viene detto all\'apertura, con il numero degli oggetti lasciati fuori per tipo. Le polilinee con archi entrano divise in tratti e archi; muri, porte e finestre escono come il loro disegno, fatto di linee e archi. Con IMP si possono imporre le unità del file (Auto, M, Cm, Mm). Vedi la voce DXF e DWG.'
  },
  'gd-file-dwg': {
    titolo: 'DWG, sempre in copia',
    breve: 'Il DWG è il formato della prassi. L\'app lo apre sempre in copia: l\'originale resta com\'è e non viene mai riscritto.',
    serve: 'Leggere e modificare i disegni che arrivano da altri studi, senza rischiare il file ricevuto.',
    come: 'Un file DWG si apre con Apri un file o con Importa DXF o DWG (IMPORTA, sigla IMP): l\'app avvisa che lavori su una copia, e la copia diventa un disegno dell\'elenco. Per restituire il lavoro si esporta un file nuovo dal menu File, Esporta in DWG o in DXF (ESPORTA, sigla ESP). Si leggono i DWG dalle versioni R13 fino a 2018; si scrive nel formato 2000.',
    attenzione: 'La conversione non è garantita senza perdite: ciò che non si converte viene detto. Il DWG scritto è nel formato 2000 e va verificato in AutoCAD prima di consegnarlo; per le consegne importanti il DXF è la via più sicura. La prima volta che si apre o si scrive un DWG serve la rete, per caricare il convertitore: poi funziona anche senza.'
  },
  'gd-file-esporta': {
    titolo: 'Esportazioni e stampa',
    breve: 'Un disegno esce dall\'app come file .lucido, come DXF o DWG, come immagine SVG o PNG, oppure stampato. Tutte le uscite stanno nel menu File.',
    come: 'Scarica il disegno dà il formato proprio; Scarica con allegati porta con sé anche i file dei sottofondi. Esporta in DXF, in DWG, in SVG e in PNG sono il comando ESPORTA (ESP). Stampa (comando STAMPA, Ctrl+P) apre una finestra con foglio da A4 ad A0, orientamento, scala (1:50, 1:100, 1:200 o Adatta), che cosa stampare e colori; con una tavola aperta stampa la tavola, e più tavole vanno in un PDF solo.',
    attenzione: 'La stampa è quella del browser, da cui si salva anche in PDF: nella sua finestra lascia la scala al 100% e i margini su Nessuno, altrimenti le misure sul foglio non tornano. I sottofondi si stampano solo nelle finestre delle tavole che li mostrano; non entrano in SVG, entrano nel PNG. Vedi la voce Stampa e PDF.'
  },

  // ----- Sottofondi e riferimenti esterni -----
  'gd-sottofondi': {
    titolo: 'Sottofondi',
    breve: 'Un sottofondo è qualcosa di esterno messo sotto il modello, da leggere o da ricalcare: un altro disegno, un\'immagine o una pagina di PDF. Non fa parte degli oggetti del disegno.',
    come: 'Si mette dal pannello Sottofondi con il più, dal menu Inserisci, trascinando un file sul disegno, incollando un\'immagine con Ctrl+V oppure con il comando SOTTOFONDO (SF). Si disegna prima di tutto il resto e non entra nella selezione degli oggetti. Ha posizione, scala, rotazione e opacità e segue la visibilità del suo lucido, che di norma è SOTTOFONDI.',
    opzioni: 'SFS lo porta in misura su due punti di cui si conosce la distanza; SFA lo allinea su due coppie di punti; SFM lo sposta, SFR lo ruota, SFT lo ritaglia, SFX lo toglie. Dal pannello si regolano opacità e visibilità, e il lucchetto lo blocca perché non si sposti per sbaglio.',
    attenzione: 'I file messi come sottofondo entrano nella copia di sicurezza solo se lo scegli; per portarli con un disegno solo c\'è Scarica con allegati, nel menu File. Su tablet e telefono i sottofondi si vedono ma non si mettono né si spostano.'
  },
  'gd-sottofondi-collegati': {
    titolo: 'Disegni collegati',
    breve: 'Un disegno collegato è un altro disegno mostrato sotto il modello come riferimento esterno. Quando l\'altro disegno cambia, cambia anche ciò che si vede qui.',
    serve: 'Disegnare gli impianti sopra la pianta architettonica senza copiarla, o tenere allineati i piani di un edificio.',
    come: 'Menu Inserisci, Disegno collegato, oppure SF e l\'opzione Disegno. Il collegamento può puntare a un disegno dell\'elenco, e allora resta vivo e si rilegge quando l\'altro cambia (SFC lo rilegge a richiesta), oppure a un file esterno tenuto in copia: .lucido, DXF o DWG. Dal pannello si spengono i singoli lucidi del riferimento.',
    attenzione: 'Gli oggetti del disegno collegato si vedono, e ci si aggancia ai loro punti, ma non si modificano da qui. SFU (unisci) li fa diventare oggetti veri di questo disegno.'
  },
  'gd-sottofondi-ricalco': {
    titolo: 'Ricalcare immagini e PDF',
    breve: 'Una fotografia di un rilievo, una scansione o una pagina di PDF si mettono sotto il modello e si ricalcano con gli strumenti di disegno, sui lucidi giusti.',
    come: 'Metti il file come sottofondo, portalo in misura con SFS su due punti noti, abbassa l\'opacità dal pannello e disegna sopra: muri sul lucido MURI, aperture su APERTURE, quote su QUOTE. Con AGGANCIO acceso il punto si porta sui vertici dei tracciati di un PDF. Alla fine il sottofondo si nasconde o si toglie.',
    opzioni: 'Se il PDF è vettoriale, SFV ne estrae i tracciati come linee e polilinee su un lucido a scelta. Il ricalco si può chiedere all\'assistente: allega l\'immagine o il PDF, dai una misura nota, e lui lo mette sotto, lo porta in scala e prepara muri, aperture e quote come proposta, sui lucidi appropriati.',
    attenzione: 'Un PDF fatto da una scansione non ha tracciati: si ricalca a mano o con l\'assistente. Le misure valgono quanto la scala data sui due punti noti.'
  },

  // ----- Libreria edilizia -----
  'gd-libreria': {
    titolo: 'Libreria edilizia',
    breve: 'La libreria raccoglie gli elementi più usati già pronti da inserire: muri, porte, finestre e blocchi per impianti, arredi fissi, arredi mobili e sanitari.',
    serve: 'Non ridisegnare ogni volta ciò che è sempre uguale, e avere elementi coerenti fra un disegno e l\'altro.',
    come: 'Muro (MU), porta (PO), finestra (FIN) e apri muro (AM) sono oggetti veri, con le loro misure: spessore e filo per il muro, larghezza, mano e verso per la porta. Porte e finestre aprono da sole il vano nel muro e lo seguono se il muro si sposta. Gli altri elementi sono blocchi raccolti per categoria: si scelgono dal pannello Libreria, che si apre dal pulsante in barra o dal menu Inserisci, oppure con INSERISCI (I). VANI (VA) elenca le stanze chiuse dai muri con la loro superficie, ed EV la scrive nel disegno.',
    attenzione: 'I blocchi cambiano disegno con la scala, da 1:20 a 1:5000: la scala si cambia con SCALADISEGNO (SD). Un blocco inserito resta nel disegno anche se lo apri altrove. BLOCCO (B) salva la selezione come blocco del disegno. Vedi le voci Libreria e Muri, porte e finestre.'
  },

  // ----- Assistente -----
  'gd-assistente': {
    titolo: 'Assistente',
    breve: 'L\'assistente prepara le modifiche al posto tuo a partire da una richiesta scritta. Non cambia mai il disegno direttamente: propone, e decidi tu.',
    serve: 'Fare in fretta le cose ripetitive, ricalcare un rilievo, e modificare il disegno da tablet e telefono, dove a mano non si disegna.',
    come: 'Si apre dal pulsante in barra, dal menu Strumenti o scrivendo ASS. L\'assistente usa gli stessi comandi della tavolozza e della riga di comando, con gli stessi argomenti. Alle domande di sola lettura (misure, conteggi, superfici dei vani) risponde subito. Ciò che modifica compare sul disegno come proposta, da accettare o rifiutare: accettata, è un solo passo di Annulla.',
    opzioni: 'È facoltativo e spento in partenza: senza, l\'app è completa e funziona anche senza rete.',
    attenzione: 'Quando è acceso, la richiesta, gli allegati e i dati del disegno che servono vengono inviati al servizio esterno a cui l\'assistente si collega, e ogni richiesta si paga a consumo. Che cosa esce è scritto nella voce Che cosa esce da qui.'
  },
  'gd-assistente-allegati': {
    titolo: 'Immagini e schizzi',
    breve: 'All\'assistente si possono dare immagini e PDF: la fotografia di uno schizzo, una planimetria con le misure prese a mano, una pianta da ricalcare. Li legge e prepara il disegno come proposta.',
    come: 'Nel pannello dell\'assistente scegli il file con il pulsante Allega, incollalo o trascinalo sul pannello: fino a cinque immagini e un PDF. Scrivi che cosa vuoi, per esempio riportare in pianta le misure dello schizzo, e dai almeno una misura nota. L\'assistente può mettere l\'allegato sotto il disegno come sottofondo, portarlo in scala e ricalcarlo sui lucidi appropriati; tu controlli la proposta prima di accettarla.',
    attenzione: 'Le misure lette da una fotografia vanno sempre controllate. Un sottofondo messo da una proposta si vede subito sul disegno, con la cornice tratteggiata, ma ne fa parte solo dopo averla accettata.'
  },
  'gd-assistente-chiave': {
    titolo: 'La propria chiave',
    breve: 'Per usare l\'assistente serve una chiave personale del servizio a cui si collega. La inserisce chi usa l\'app, una volta, su questo dispositivo.',
    come: 'La chiave si inserisce nelle Impostazioni, sezione Assistente, dove i sei passi sono scritti uno per uno. In breve: si crea un conto nella Console del servizio, si aggiunge un credito, si crea la chiave e la si copia; poi la si incolla nel campo Chiave, si tocca Salva la chiave, poi Prova la chiave, e si accende l\'interruttore Assistente acceso. Per smettere: si spegne l\'interruttore oppure si tocca Togli.',
    opzioni: 'I passi precisi, con i nomi delle voci della Console, sono nella voce Chiave dell\'assistente di questo capitolo e nelle Impostazioni, sezione Assistente.',
    attenzione: 'La chiave resta solo nel browser di questo dispositivo: non entra nei disegni né nella copia di sicurezza e non passa da altri server. Nel codice dell\'app non c\'è nessuna chiave. Chi ha la chiave può spendere a tuo nome: non condividerla.'
  },

  // ----- Tablet e telefono -----
  'gd-tablet-revisione': {
    titolo: 'Revisione da tablet e telefono',
    breve: 'Su tablet e telefono, oltre a leggere, si misurano distanze e aree e si lasciano nuvole di revisione e note sul lucido REVISIONE.',
    come: 'Tocca uno strumento nella barra: la striscia in alto dice che cosa indicare. Appoggia il dito sul disegno, trascina finché la lente mostra il punto giusto e alza il dito. Due dita spostano e ingrandiscono il disegno anche con uno strumento attivo.',
    opzioni: 'Nella barra ci sono i comandi adatti al tocco, gli stessi segnati nella colonna Tocco del Catalogo dei comandi; quelli che non ci stanno sono in Altro.',
    attenzione: 'Tutte le altre modifiche passano dall\'assistente, che le prepara come proposta da accettare.'
  }
});
