# lucido - affidabilità e disegni grandi

Che cosa c'è, come è fatto, che cosa devono sapere gli altri moduli, limiti.

## A. Tempi e indice spaziale

| File | Contenuto |
|---|---|
| `src/22-indice.js` | indice delle posizioni: `indVicini(doc, riquadro)`, `indPresso(elenco, rqDi)` |
| `src/22-documento.js` | i conti tenuti da parte (primitive, ingombro) e ciò che li fa rifare: `docStato`, `docVolte`, `docCopia`, `docVisto` |
| `src/56-resa.js` | resa a gruppi (`resaOggetti`, `resaScelti`) e zoom dei disegni pesanti (`resaTela`) |
| `strumenti/misura.mjs` | le misure: `node strumenti/misura.mjs`, oppure con i numeri di oggetti |
| `prove/affidabilita.test.mjs`, `prove/affidabilita-schermo.test.mjs` | prove senza browser e a schermo |

**Misure.** Millisecondi, browser vero a 1440 x 900, senza scheda grafica, su una macchina condivisa: contano i rapporti, non i valori. Disegno misto con seme fisso: linee, polilinee, archi, cerchi, testi, blocchi, quote, tratteggi, muri con porte e finestre. Prima e dopo:

| | 10.000 | 30.000 | 100.000 |
|---|---:|---:|---:|
| apre il disegno (lettura e controllo) | 35 → 36 | 100 → 99 | 226 → 246 |
| primo disegno, tutto in vista (misurato a parte, vedi sotto) | 126 → 107 | 258 → 195 | 1814 → 670 |
| ridisegno, tutto in vista | 34 → 38 | 118 → 112 | 407 → 356 |
| zoom di uno scatto, tutto in vista | 31 | 2,7 | 2,7 |
| ridisegno, vista di lavoro | 5,4 → 2,5 | 10 → 2,3 | 35 → 2,4 |
| una linea in più, fino al disegno | 40 → 5,4 | 159 → 5,1 | 1493 → 5,3 |
| mouse che si muove con gli agganci | 4,9 → < 0,1 | 17 → < 0,1 | 60 → < 0,1 |
| che cosa c'è sotto il mouse | 2,1 → < 0,1 | 9,0 → < 0,1 | 43 → < 0,1 |
| riquadro di selezione | 2,2 → < 0,1 | 9,3 → < 0,1 | 47 → < 0,1 |
| sposta 1.000 oggetti | 1583 → 21 | 3178 → 21 | 12658 → 22 |
| annulla quel passo | 34 → 12 | 135 → 11 | 1398 → 11 |
| seleziona tutto, fino al disegno | 205 → 171 | 543 → 461 | 1861 → 1363 |
| toglie la selezione | 1,9 → 1,5 | 2,7 → 1,7 | 3,7 → 2,0 |
| salva | 38 → 25 | 105 → 69 | 372 → 173 |
| apre una proposta e aggiunge una linea | 33 → 15 | 73 → 21 | 204 → 29 |
| tavola: una linea in più, fino al foglio | 39 → 12 | 146 → 9,7 | 1549 → 11 |
| con una legenda in vista: una linea in più | 44 → 12 | 169 → 18 | 1752 → 41 |

Il primo disegno è rimisurato alternando le due versioni sulla stessa macchina carica (valore di mezzo, pagina nuova ogni volta a 10.000 e 30.000 oggetti): con l'indice costruito subito era più lento di prima. Ora la prima domanda guarda tutto il disegno e l'indice nasce appena la pagina è libera, o alla seconda domanda: 40, 60 e 230 ms circa, una volta sola.

Lo zoom di uno scatto prima costava quanto un ridisegno intero. Con tutto in vista il primo disegno e "seleziona tutto" restano cari: 100.000 oggetti si disegnano davvero. La differenza sta quasi tutta in tre cose:

1. **I conti non si rifanno più tutti a ogni passo.** Ogni tipo dichiara da che cosa dipende (contratti, C3): una linea in più rifà il conto di quella linea.
2. **Chi cerca in una zona guarda solo la zona**: ridisegno, clic, agganci, riquadri, tavole, immagini per l'assistente e in PNG. L'SVG, il DXF e il DWG guardano ancora tutto: succede una volta.
3. **Un comando dà una notizia sola**: spostare mille oggetti rifaceva mille volte i pannelli.

In più: la resa mette insieme i tratti di fila con lo stesso stile; un oggetto più piccolo di un punto diventa un punto, un blocco più piccolo di quattro un riquadro; sopra i 3.000 oggetti la selezione è a tratto continuo; il salvataggio non ricontrolla il disegno già scritto da questa scheda.

**Con la libreria per scala e la disposizione dell'interfaccia** (misura rifatta sull'insieme, macchina più carica della prima: i tempi fissi, come aprire e salvare, sono più alti per questo): una linea in più 7,5, 5,9 e 8,0; sposta 1.000 oggetti 32, 38 e 39; tavola 21, 12 e 13; mouse con gli agganci 0,1; ridisegno di tutto 55, 149 e 376; seleziona tutto 283, 871 e 2.056. Una legenda in vista costa 19, 69 e 52 per linea aggiunta. Una legenda che legge una finestra di tavola rifaceva da capo tutto il disegno a ogni passo: 39 → 16, 155 → 25, 558 → 31. Ora tiene una copia senza legende che riceve solo le differenze (`legSenzaLegende`, `37-legende.js`).

I tipi che cambiano disegno con la scala (muri, porte, finestre, pilastri, blocchi, tracciati, punti quotati, superfici) lo dichiarano in `dipende`: cambiare scala rifà quelli, non le linee.

**Muri e pilastri.** Un muro dipende anche dai `lucidi`: un pilastro ne copre i bordi solo finché il suo lucido è acceso. Un pilastro dipende solo dalla scala, ma tocca i `muri`. `edilQuadro(doc).presso(riquadro)` dà i muri e i pilastri vicini, con il riquadro del corpo, che in un muro curvo segue l'arco. L'indice conta anche il centro di un muro curvo, a cui ci si aggancia. Un pilastro nascosto in una sola finestra di tavola con OGGETTIFINESTRA copre ancora i bordi del muro: lì conta il lucido, non il singolo oggetto.

**L'indice.** Una griglia di caselle quadrate, larga quanto serve agli oggetti del disegno; quelli molto grandi stanno in un elenco a parte. Non si aggiorna a ogni operazione ma alla domanda dopo, leggendo dal giornale del documento gli oggetti toccati, più quelli che dipendono da ciò che è cambiato. Sotto i 400 oggetti non si usa.

**Zoom e trascinamento.** Se l'ultimo ridisegno intero di un disegno con più di 4.000 oggetti è costato più di 60 ms, mentre la vista si muove si vede l'immagine di prima, spostata e ingrandita, e il disegno vero torna 0,13 secondi dopo che ci si ferma.

## B. Copia di sicurezza con gli allegati

`src/31-copia.js` (motore), `src/70-copia.js` (schermo), aiuto in `src/46-aiuto-affidabilita.js`.

1. **Esporta**, nelle Impostazioni o dal menu File: se sotto i disegni ci sono allegati, una finestra dice quanti sono e quanto pesa il file con e senza, poi si sceglie. Senza allegati non chiede nulla: il file è il `.json` di sempre.
2. **Il file** `.lucidocopia`: la riga `LUCIDOCOPIA 1 <n>`, il JSON della copia di sempre lungo n byte con in più `allegati: [{ id, disegno, nome, tipo, creato, peso, da }]`, poi i contenuti uno dopo l'altro. Entrano gli allegati messi per un disegno dell'archivio o nominati da un suo sottofondo; quelli di disegni eliminati no.
3. **Importa** legge i due tipi di file. Gli allegati tengono il loro id, entrano prima dei disegni e solo se qui mancano: uno che c'è già non si riscrive. Se non ci stanno tutti non ne entra nessuno e i disegni non cambiano. Unisci rimette anche solo gli allegati, se è ciò che manca.
4. **I blocchi personali** (`libreria`, `37-libreria-unione.js`) sono sempre nella copia, con o senza allegati: pesano poco e senza di loro la libreria si perderebbe. Unisci e Sostituisci li trattano con le regole della libreria; Annulla rimette disegni, preferenze e libreria. Una copia che non li porta lascia quelli di qui, anche con Sostituisci. Si aprono tutte le copie di prima: senza niente, con i soli blocchi, con i soli allegati.
5. **Sostituisci** esporta prima una copia con gli allegati, perché i disegni che toglie li perderebbero alla prima pulizia; Unisci ne esporta una senza.
6. **Con la sincronizzazione**: gli allegati si scrivono con `allegatoMetti`, stesso id e stessa data, come quelli che arrivano da Dropbox. Le scritture condizionate dei disegni non cambiano.
7. **Promemoria**: preferenza `promemoria` (14, 7, 30 giorni, 0 mai). Sei secondi dopo l'avvio, al massimo una volta al giorno, se si è disegnato dopo l'ultima copia ed è passato il tempo scelto; se una copia non si è mai fatta contano i giorni dal primo disegno.

## C. Proposta e conversazione in attesa

`src/31-attesa.js` (motore), `src/68-attesa.js` (schermo).

1. **Che cosa si salva**, una voce per disegno, nell'archivio `lucido-attesa`: `{ id, quando, impronta, proposta: { titolo, fonte, creata, passi: [{ nome, fonte, ops }] }, sotto: [id di allegati], conversazione: { messaggi, allegati, verifiche, titolo }, voci, aMeta }`. Si scrive 0,15 secondi dopo ogni novità e quando la pagina va in secondo piano.
2. **La proposta torna** solo se il contenuto del disegno è lo stesso (l'impronta della sincronizzazione, che non guarda vista e ora). Altrimenti non si applica nulla, si dice nella storia e nel filo, e gli allegati che portava si tolgono. Vale per ogni proposta, anche quella di un elenco di comandi.
3. **La conversazione torna** com'era, compresi i blocchi del servizio, che vanno rimandati identici. Se la pagina si ricarica a metà di una risposta torna quella di prima, con una nota; ciò che era già pronto resta nella proposta.
4. **La chiave non c'è**: sta solo nell'intestazione delle richieste. Se qualcuno la incolla in un messaggio, prima di scrivere viene tolta.
5. **Si cancella** con Nuova conversazione (quella del disegno aperto), con "Cancella le conversazioni" nelle Impostazioni (tutte) ed eliminando il disegno. Non scade da sola.

## D. Lettore di PDF al primo uso

1. Il lettore (`lib/pdfjs/`, 2,9 MB) non si scarica più all'installazione: arriva con il primo PDF e poi resta nella memoria dell'app, come il convertitore dei DWG.
2. **Senza rete al primo PDF** l'avviso dice "Per il primo PDF serve la rete: riprova" e non resta nulla a metà. In un disegno che ha già un PDF la frase sta nel riquadro del sottofondo; quando la rete torna si rilegge da solo.
3. **Aggiornamento**: il service worker nuovo copia le librerie dalla memoria vecchia prima che venga cancellata, file per file, solo se l'impronta è quella della versione nuova; se la libreria è cambiata la riscarica. Vale per tutte e due le librerie. Le impronte le scrive `build.mjs` (`LIBRERIE`): una libreria nuova si aggiunge lì, e una prova controlla che non manchi nessun file.

## E. Ingombro dei testi sul carattere vero

1. `src/22-caratteri.js`: `carLargo(testo, altezza)` e `carAlto(testo, altezza)` → `[sopra, sotto]`, nella stessa unità dell'altezza. Prima ogni carattere valeva 0,60 dell'altezza: "illi" era largo quasi il doppio del vero e "MWMW" usciva dal suo riquadro.
2. Le usano `testoAngoli` (quindi ingombri, scelta con un clic e con il riquadro, zoom, stampa, esportazioni, indice), le legende per andare a capo e la resa dei testi molto piccoli.
3. La tabella viene dal file del carattere: cambiandolo, `node strumenti/caratteri.mjs` la ristampa. Una prova la confronta con il file, un'altra con i punti disegnati nel browser.
4. **Limiti**: gli avvicinamenti fra coppie di lettere non si contano (riquadro più largo fino al 5% circa, quasi sempre intorno all'1%); i segni che il carattere non ha li mette il sistema e si contano a stima. Nel DXF la larghezza dipende dal carattere scelto in AutoCAD.

## F. Scorciatoia dell'assistente

F4 apre il pannello con il cursore nel campo della richiesta e lo richiude, anche da dentro il campo e a comando avviato; ciò che era scritto resta. Sta accanto alla voce del menu Strumenti e nella tabella delle scorciatoie. È un tasto funzione come gli altri dell'app (F1, F3, F7, F8, F9, F10): si raggiunge con una mano, non è punteggiatura e il browser non lo usa. Su Mac serve anche il tasto fn, se i tasti funzione non sono stati liberati.

## G. Sottofondi sul disegno

`src/69-sottofondi-clic.js`. "Scelto" è quello del pannello Sottofondi (`lavoro.sottofondoScelto`): cornice, pulsanti e comandi guidati valgono allo stesso modo.

1. **Clic a riposo**: `sclicTrova(doc, punto, tolleranza, dentro)` rende `{ s, bordo }` per il sottofondo più in alto. Prima vengono sempre gli oggetti.
   - Sul bordo, o su un tratto di un disegno collegato: lo sceglie, libero o bloccato, e il clic finisce lì.
   - All'interno di uno libero: lo sceglie, e il clic fa anche ciò che faceva prima (comincia un riquadro di selezione).
   - All'interno di uno bloccato: niente, perché di solito è quello su cui si sta ricalcando.
   - Un clic nel vuoto o su un oggetto, una selezione ed Esc lasciano il sottofondo scelto.
2. **Clic destro** nel vuoto sopra un sottofondo, anche bloccato: una voce con il suo nome e le azioni dei tre puntini del pannello.
3. **In una proposta** i sottofondi si vedono come li lascia lei: quelli messi o cambiati con la cornice tratteggiata nel colore della proposta, quelli tolti e il posto di prima con la cornice nel colore della rimozione. Li dà `sclicDaRendere(lavoro)` all'area di disegno; le finestre delle tavole li mostrano senza cornice.
4. **Limiti**: il clic non sceglie i sottofondi nel foglio di una tavola, su tablet e telefono, e non prende i tratti di un PDF (solo il bordo e l'interno). Un sottofondo non si trascina con il mouse: si sposta con SFM. Due clic nello stesso punto non passano a quello sotto: si sceglie dal pannello.
