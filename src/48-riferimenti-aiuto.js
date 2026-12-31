// AIUTO DEI SOTTOFONDI: le voci scritte del modulo dei riferimenti (immagini, PDF, disegni collegati). I comandi portano i loro
// testi nella registrazione (69-riferimenti-comandi.js); qui stanno le spiegazioni che non sono di un comando solo.
Object.assign(AIUTO, {
  sottofondi: {
    titolo: 'Sottofondi',
    breve: 'Un sottofondo è un\'immagine, una pagina di PDF o un altro disegno messo sotto il tuo, da leggere o da ricalcare. Non fa parte degli oggetti: non entra nelle selezioni e non si cancella per sbaglio.',
    serve: 'Ricalcare una planimetria scansionata o fotografata, riportare in pulito un PDF ricevuto, tenere sotto gli occhi il disegno di un altro piano o di un collega mentre si lavora al proprio.',
    come: 'Il più del pannello fa scegliere un file oppure un altro disegno dell\'archivio; un file si può anche trascinare sul disegno, e un\'immagine copiata si incolla con Ctrl+V. Ogni riga ha l\'occhio per mostrare e nascondere, il lucchetto per bloccare e i tre puntini con le altre azioni. Un sottofondo si sceglie toccandone il nome, oppure con un clic sul disegno: compaiono la cornice sul disegno, l\'opacità, la pagina per i PDF e i lucidi per i disegni collegati. In alto nell\'elenco sta quello disegnato sopra agli altri.',
    opzioni: 'Scala: due punti e la distanza vera (SFS). Allinea: due coppie di punti, per raddrizzare e sovrapporre (SFA). Sposta (SFM), Ruota (SFR), Ritaglia (SFT). Porta sopra e Porta sotto cambiano l\'ordine fra i sottofondi. Inquadra porta la vista sul sottofondo (SFQ). Togli lo leva dal disegno (SFX). Le stesse azioni sono nel menu del clic destro sopra il sottofondo.',
    esempio: 'Trascini sul disegno la scansione di un rilievo, fai Scala e indichi i due capi di una parete che sai lunga 4,40 m, blocchi il sottofondo con il lucchetto e ricalchi i muri sul lucido MURI.',
    attenzione: 'I sottofondi nascono sul lucido SOTTOFONDI: nasconderlo li nasconde tutti. La misura di partenza è solo una stima: va sempre corretta con una misura nota. Un sottofondo bloccato non si sposta, non si scala e non si ritaglia, e si sceglie solo dal bordo o da un suo tratto: così un clic mentre disegni non lo prende.'
  },
  'sottofondi-pdf': {
    titolo: 'PDF sotto il disegno',
    breve: 'Una pagina di PDF si mette sotto il disegno come un\'immagine, ma resta nitida quando si ingrandisce. Se il PDF è vettoriale ci si aggancia ai suoi vertici e le sue linee si possono trasformare in oggetti.',
    serve: 'Riportare in lucidi ordinati una tavola ricevuta in PDF, o ricalcarla solo dove serve.',
    come: 'La pagina entra con la misura del suo foglio. Se nel testo c\'è scritta una scala, per esempio 1:100, viene letta e usata; altrimenti vale la scala del disegno. In tutti e due i casi l\'app propone di verificarla con due punti e una misura. Ingrandendo molto, la parte che si vede viene ridisegnata alla risoluzione dello schermo dopo un attimo. Con AGGANCIO acceso, mentre un comando chiede un punto il cursore si ferma sui vertici delle linee del PDF. Estrai i vettori (SFV) crea linee e polilinee sul lucido scelto, per tutta la pagina o per una zona.',
    opzioni: 'Pagina: le frecce nel pannello passano da una pagina all\'altra. Estrai i vettori: con una zona prende solo i tracciati che vi stanno dentro per intero.',
    esempio: 'Metti sotto la pianta in PDF, la scali su una quota, accendi AGGANCIO e ridisegni i muri con il comando Linea toccando i vertici del PDF; oppure estrai tutto su un lucido di appoggio e sposti gli oggetti sui lucidi giusti.',
    attenzione: 'Al primo PDF serve la rete: il lettore si scarica allora e poi resta sul dispositivo. Un PDF nato da una scansione non ha tracciati: non c\'è aggancio e non c\'è nulla da estrarre. Dei tracciati si leggono solo le forme: non spessori, colori, tratteggi né i livelli del PDF. Le curve diventano polilinee. Il lettore di PDF si carica la prima volta che serve.'
  },
  'sottofondi-riferimenti': {
    titolo: 'Disegni collegati',
    breve: 'Un disegno collegato è un altro disegno che si vede sotto il tuo, più tenue, e si aggiorna quando l\'origine cambia. È ciò che in altri programmi si chiama riferimento esterno.',
    serve: 'Disegnare gli impianti sopra la pianta architettonica, il piano primo sopra il piano terra, o lavorare in più persone su file diversi.',
    come: 'Un disegno dell\'archivio resta legato all\'origine: ogni volta che viene salvato, anche in un\'altra scheda, qui si rilegge da solo. Un file scelto dal computer (un disegno di lucido o di un altro formato che l\'app legge) viene tenuto in copia dentro il disegno. Scegliendo il riferimento nel pannello compaiono i suoi lucidi, da accendere e spegnere uno per uno. Con AGGANCIO acceso ci si aggancia ai suoi estremi, punti medi e centri. Unisci (SFU) lo trasforma in oggetti veri di questo disegno.',
    opzioni: 'Ricarica (SFC): rilegge l\'origine e aggiorna l\'ingombro. Unisci con Prefisso: i lucidi entrano come NOME-LUCIDO. Unisci con Uniti: gli oggetti vanno sui lucidi con lo stesso nome.',
    esempio: 'Nel disegno degli impianti colleghi la pianta del piano terra: la vedi in grigio, ti agganci agli spigoli dei muri e disegni sul lucido IMPIANTI. Quando la pianta cambia, qui cambia con lei.',
    attenzione: 'Un riferimento può contenerne altri: si vedono anche quelli. Se due disegni si collegano a vicenda il giro si ferma e il pannello lo dice. Se l\'origine viene eliminata il riferimento resta, vuoto, con la scritta "non trovato": si toglie oppure si collega di nuovo.'
  },
  'sottofondi-allegati': {
    titolo: 'Allegati dei sottofondi',
    breve: 'Immagini e PDF messi sotto un disegno stanno nell\'archivio del browser, accanto al disegno. Per portarli su un altro dispositivo si usa Scarica con allegati, nel menu File.',
    serve: 'Spostare un disegno con i suoi sottofondi su un altro computer, o tenerne una copia completa.',
    come: 'Scarica con allegati scrive un solo file con il disegno, le immagini, i PDF e i disegni collegati. Apri un file lo riconosce e rimette tutto al suo posto. Il file scaricato con Scarica il disegno porta invece solo il disegno: aperto altrove, i sottofondi risultano "non trovati" finché non si collegano di nuovo i file.',
    attenzione: 'La copia di sicurezza delle Impostazioni porta gli allegati di tutti i disegni, se lo scegli. I disegni collegati che viaggiano nel file con allegati diventano copie: sul nuovo dispositivo non seguono più l\'origine. Gli allegati di un disegno eliminato vengono tolti dall\'archivio dopo un giorno, se nessun altro disegno li usa.'
  }
});
