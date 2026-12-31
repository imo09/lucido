// AIUTO: l'unica fonte di testo per le "i" e per la Guida (Regole R4 e R5, scheda S10).
// Il riquadro della "i" mostra titolo e breve; la Guida mostra la stessa voce per esteso. Scritti una volta sola, non possono divergere.
//
// Ogni voce:
//   titolo      poche parole
//   breve       una o due frasi: è ciò che si legge nel riquadro della "i"
//   serve, come, opzioni, esempio, attenzione     i paragrafi della Guida (B11); si mostrano solo quelli compilati
//
// Per aggiungere una "i" in una schermata si scrive, per esempio, info('tema'). La chiave deve esistere qui, e una prova lo controlla.
// Un modulo aggiunge le sue voci dal proprio file (da 42 a 49) con Object.assign(AIUTO, { chiave: { titolo, breve, ... } }).
// I comandi non stanno qui: portano i loro testi nella registrazione (25-comandi.js, campo aiuto) e la Guida li legge dal registro.

const PARAGRAFI = [['serve', 'A cosa serve'], ['come', 'Come funziona'], ['opzioni', 'Opzioni'], ['esempio', 'Esempio'], ['attenzione', 'Attenzione']];

// guidaVoci() -> tutte le voci della Guida: quelle scritte qui e, dopo, una per ogni comando, con la chiave "comando-nome".
// È il formato che la schermata della Guida, i suggerimenti e l'assistente leggono (docs/contratti.md, sezione F).
function guidaVoci() {
  return { ...AIUTO, ...Object.fromEntries(comandiElenco().map(def => ['comando-' + def.nome, aiutoComando(def)])) };
}

const AIUTO = {
  // ----- voci dell'area di lavoro -----
  riga: {
    titolo: 'Riga di comando',
    breve: 'Scrivi la sigla di un comando e premi Invio: L per Linea, C per Cerchio, Z per Zoom. Poi rispondi alle richieste, scrivendo o con un clic sul disegno.',
    serve: 'Fare con la tastiera tutto ciò che si fa con il mouse, e dare misure esatte.',
    come: 'Sopra il campo scorre la storia dei comandi. Prima del campo c\'è la richiesta in corso, con le opzioni fra parentesi quadre: si scrive l\'opzione, o il suo inizio, oppure si tocca il suo pulsante. Più risposte sulla stessa riga si separano con uno spazio. Invio a vuoto, la barra spaziatrice o il tasto destro confermano o chiudono; Esc interrompe. Invio a vuoto senza comandi in corso ripete l\'ultimo. Le frecce su e giù richiamano le righe già scritte.',
    opzioni: 'Un punto si scrive x;y, con la virgola come decimale: 4,40;2. Con @ davanti è relativo all\'ultimo punto: @1,50;0. Con il segno di minore è polare, distanza e angolo: @3<45. Una misura sola, dopo il primo punto, vale nella direzione del cursore. Le misure sono in metri; si può scrivere anche 80cm o 120mm.',
    esempio: 'L 0;0 4,40;0 @0;3 Invio disegna due linee: la prima lunga 4,40 m, la seconda sale di 3 m.',
    attenzione: 'Vale anche il punto come decimale: 4.40;2. Per questo le migliaia non si scrivono mai.'
  },
  lucidi: {
    titolo: 'Lucidi',
    breve: 'I lucidi sono i fogli trasparenti su cui sta il disegno: muri su uno, quote su un altro. Ogni oggetto prende colore, tipo di linea e penna dal suo lucido.',
    come: 'Si disegna sul lucido corrente, evidenziato nell\'elenco: un tocco sul nome lo rende corrente. Il quadratino cambia l\'inchiostro, l\'occhio nasconde o mostra, il lucchetto blocca. Il pulsante con il più ne crea uno nuovo: il nome si scrive nella riga di comando.',
    opzioni: 'Nascosto: non si vede e i suoi oggetti non si selezionano. Bloccato: si vede, ma non si disegna sopra e i suoi oggetti non si cambiano né si cancellano.',
    esempio: 'Con il comando LA: LA N IMPIANTI crea il lucido IMPIANTI e lo rende corrente.',
    attenzione: 'Gli inchiostri hanno un nome, non un valore fisso: ognuno ha la sua tinta sul tavolo scuro e sul foglio chiaro, così il disegno si legge in tutti e due i temi. Un lucido si elimina solo se è vuoto e non è quello corrente.'
  },
  proprieta: {
    titolo: 'Proprietà',
    breve: 'Mostra i dati degli oggetti selezionati: lucido, punti, misure. Senza selezione, i dati del disegno.',
    come: 'Un clic su un oggetto lo seleziona; con Maiusc si aggiunge o si toglie dalla selezione; un clic nel vuoto o Esc la svuota. Lunghezze, aree e angoli sono calcolati dal disegno.',
    attenzione: 'In questa versione le proprietà si leggono soltanto.'
  },
  proposta: {
    titolo: 'Proposte',
    breve: 'Una proposta è una serie di modifiche preparata dall\'assistente e non ancora nel disegno. La vedi evidenziata: finché non la accetti il disegno resta com\'è.',
    come: 'Ciò che la proposta aggiunge è tratteggiato nel colore delle proposte, ciò che toglie o cambia è nel colore delle rimozioni. Accetta porta tutto nel disegno, Rifiuta butta la proposta.',
    opzioni: 'Dalla tastiera: Invio accetta, Esc rifiuta, quando nessun comando è in corso.',
    attenzione: 'Una proposta accettata è un solo passo di Annulla, qualunque sia il numero delle sue operazioni. Con una proposta in attesa non si disegna: prima va accettata o rifiutata. Ricaricando la pagina la proposta in attesa si perde, il disegno no.'
  },
  disegni: {
    titolo: 'Disegni',
    breve: 'I disegni stanno in questo browser, su questo dispositivo. Da qui se ne apre uno, se ne crea uno nuovo, si rinominano e si eliminano.',
    come: 'Apri un file legge un disegno da un file e lo aggiunge all\'elenco. Per portare un disegno fuori dall\'app: menu File, Scarica il disegno. Dopo un\'eliminazione l\'avviso in basso offre Annulla per 6 secondi.',
    attenzione: 'Un disegno che non si legge resta nell\'elenco così com\'è: si può scaricare o eliminare, non viene mai sovrascritto. Per tenere al sicuro tutti i disegni insieme c\'è la copia di sicurezza, nelle Impostazioni.'
  },
  lettura: {
    titolo: 'Tablet e telefono',
    breve: 'Su tablet e telefono il disegno si legge: si trascina con un dito e si ingrandisce con due. A mano si misura e si lasciano nuvole e note; le altre modifiche passano dall\'assistente, che le prepara come proposta da accettare.',
    come: 'Gli strumenti stanno nella barra in basso. Il pulsante in basso a destra mostra tutto il disegno. Le linguette passano dal Modello alle tavole.',
    attenzione: 'Strumenti di disegno, pannello Lucidi e riga di comando ci sono solo su computer.'
  },

  // ----- voci comuni a tutte le app: da tenere, adattando le parole -----
  tema: {
    titolo: 'Tema',
    breve: 'Colori chiari o scuri. Automatico segue la scelta del telefono o del computer.',
    opzioni: 'Automatico: cambia da solo quando il dispositivo passa da chiaro a scuro, anche ad app aperta. Chiaro e Scuro: restano fissi.',
    attenzione: 'La scelta vale solo su questo dispositivo.'
  },
  avvio: {
    titolo: 'Schermata di avvio',
    breve: 'La schermata con marchio e nome che compare aprendo l\'app. Puoi lasciarla breve, farla restare finché non entri, oppure spegnerla.',
    opzioni: 'A tempo: resta circa 1,6 secondi e un tocco la salta. A tocco: resta finché non tocchi lo schermo, in qualsiasi punto, o premi Invio, Spazio o Esc. Spenta: l\'app si apre direttamente.',
    come: 'Compare una sola volta per sessione: ricaricando la pagina non torna.',
    attenzione: 'Se sul dispositivo è attiva l\'opzione "riduci movimento", la schermata a tempo non compare e quella a tocco resta ferma, senza animazione.'
  },
  aiuti: {
    titolo: 'Icone di aiuto',
    breve: 'Le piccole "i" accanto alle etichette aprono una spiegazione breve. Se non ti servono più puoi nasconderle.',
    come: 'Ogni "i" apre un riquadro con una o due frasi e il rimando Approfondisci, che porta al punto giusto della Guida. Il riquadro si chiude toccando fuori, con Esc o toccando di nuovo la "i".',
    attenzione: 'Con le icone nascoste la Guida resta qui, nelle Impostazioni.'
  },
  copia: {
    titolo: 'Copia di sicurezza',
    breve: 'Esporta scarica in un file tutti i disegni, i blocchi personali e le preferenze. Importa li riporta dentro, unendoli a quelli presenti o sostituendoli.',
    serve: 'Tenere al sicuro i disegni e portarli su un altro dispositivo. I disegni stanno solo qui: senza una copia, cancellando i dati del browser si perdono.',
    come: 'Esporta crea un file di testo .json, leggibile anche fuori dall\'app, e lo conferma con un avviso. Se sotto i disegni ci sono immagini, PDF o disegni collegati, prima chiede se portarli e dice quanto pesa il file: con gli allegati è un file .lucidocopia. I blocchi personali ci sono sempre. Importa legge tutti e due i tipi, mostra prima che cosa cambierebbe, poi chiede di scegliere.',
    opzioni: 'Unisci: aggiunge i disegni nuovi e, per quelli presenti da tutte e due le parti, tiene il più recente; aggiunge i blocchi personali che mancano e, se uno è cambiato da tutte e due le parti, li tiene tutti e due; le preferenze restano le tue. Sostituisci: tiene solo il contenuto del file, preferenze comprese.',
    attenzione: 'Prima di importare, l\'app esporta da sola una copia dei dati di adesso. L\'avviso in basso offre Annulla per 6 secondi, e solo finché non cambi altro: dopo, per tornare indietro si importa quella copia. Unisci non conosce le eliminazioni: un disegno o un blocco personale eliminato qui torna, se è nel file. Una copia fatta prima che ci fossero i blocchi personali si apre ancora, e quelli di qui restano. Una copia senza allegati lascia fuori i file messi sotto il disegno: vanno collegati di nuovo.'
  },
  protezione: {
    titolo: 'Archiviazione protetta',
    breve: 'L\'app chiede al browser di non cancellare i dati quando lo spazio scarseggia. È il browser a decidere se concederlo.',
    come: 'Di solito il browser lo concede alle app installate o usate spesso. La richiesta si ripete a ogni apertura e l\'app non ne mostra l\'esito.',
    attenzione: 'Anche con la protezione attiva conviene esportare una copia ogni tanto.'
  },
  salvataggio: {
    titolo: 'Salvataggio',
    breve: 'Il disegno si salva da solo su questo dispositivo, un attimo dopo ogni modifica. Se un salvataggio non riesce, le ultime modifiche restano solo finché l\'app è aperta: esporta una copia per non perderle.',
    come: 'Quando il salvataggio non riesce compare una striscia sotto la barra, che resta finché il problema non è risolto: Esporta scarica una copia con tutte le modifiche, Riprova tenta di nuovo. Accanto al nome del disegno, in alto, c\'è l\'esito: Salvato con l\'ora, Da salvare, Non salvato. La stessa ora è nelle Impostazioni, alla voce Dati.',
    esempio: 'Succede se lo spazio del dispositivo è finito. In certe finestre anonime il browser nega del tutto l\'archivio: la striscia lo dice all\'apertura e nulla resta salvato.',
    attenzione: 'Se all\'apertura le preferenze salvate non si leggono, l\'app non le cancella: le mette da parte, se c\'è spazio, e ti chiede se scaricarle o ricominciare. Un disegno che non si legge resta com\'è nell\'elenco dei disegni. Con lo stesso disegno aperto in due schede, quella che ha modifiche in sospeso chiede quale versione tenere prima di salvare.'
  },
  aggiornamento: {
    titolo: 'Versione e aggiornamenti',
    breve: 'Il numero di versione è in fondo alle Impostazioni. Quando esce una versione nuova compare un avviso con il pulsante Aggiorna.',
    come: 'L\'app controlla all\'apertura e ogni volta che torna in primo piano. L\'avviso resta 10 secondi; dopo, il pulsante per aggiornare si trova in fondo alle Impostazioni. Aggiorna salva i dati, ricarica e conferma la versione; se lo ignori, la versione nuova entra alla prossima apertura.',
    attenzione: 'Dopo la prima apertura l\'app funziona anche senza rete. Il primo PDF e il primo DWG però la chiedono: ciò che serve a leggerli si scarica allora, poi resta sul dispositivo anche dopo gli aggiornamenti.'
  }
};
