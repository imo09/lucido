# lucido - modulo 7: riferimenti esterni e sottofondi

Immagini, pagine di PDF e disegni collegati messi sotto il modello, da leggere o da ricalcare, a mano o con l'assistente. Contratti: C5, H5, H1 punti 6 e 7.

## A. File del modulo

| File | Che cosa contiene |
|---|---|
| `src/18-riferimenti.css` | stile del pannello Sottofondi e della finestra "Collega un disegno" |
| `src/36-riferimenti.js` | motore senza pagina: contenuti letti, messa in scala, allineamento, ritaglio, disegni collegati, unione, tracciati di un PDF, pacco con allegati, allegati inutili |
| `src/48-riferimenti-aiuto.js` | voci di aiuto `sottofondi`, `sottofondi-pdf`, `sottofondi-riferimenti`, `sottofondi-allegati` |
| `src/69-riferimenti-comandi.js` | i 14 comandi, tutti con sigla che comincia per SF; si provano con node |
| `src/69-riferimenti-schermo.js` | lettura dei file, lettore di PDF caricato a richiesta, resa, pannello, trascina e incolla, aggancio, menu |
| `lib/pdfjs/` | il lettore di PDF (pdf.js, licenza Apache 2.0): provenienza e file tenuti in `PROVENIENZA.txt` |
| `prove/riferimenti.test.mjs` | 19 prove senza browser, comprese quelle che leggono un PDF vero con il lettore |
| `prove/riferimenti-schermo.test.mjs` | 4 prove a schermo: immagine, PDF, disegno collegato, file con allegati e telefono |
| `prove/riferimenti-pdf.mjs` | aiuto delle prove: scrive a mano un PDF di cui si conoscono i tracciati |

## B. Come è fatto

1. **Forma dei dati**: quella del contratto C5, con due campi in più sui sottofondi di genere `disegno`: `origine` (il punto del disegno esterno che sta nell'angolo in basso a sinistra del suo ingombro: è quello che finisce su `pos`) e `spenti` (nomi dei lucidi del riferimento spenti da qui). `docControlla` li conserva.
2. **Contenuti letti**: `RIF_CONTENUTI` tiene in memoria ciò che è già stato letto, per chiave (id dell'allegato, oppure id del disegno collegato). I comandi sono sincroni e lavorano solo su ciò che è lì: se un contenuto manca rispondono con il codice `non-pronto`, chiedono alla pagina di leggerlo (`RIF_GANCI.prepara`) e non scrivono nulla. Chi chiama riprova.
3. **Misure di partenza**: un'immagine vale come una scansione a 150 punti per pollice alla scala del disegno; una pagina di PDF prende le misure del suo foglio alla scala letta dal testo (per esempio "SCALA 1:100"), oppure alla scala del disegno. In tutti i casi il messaggio dice di verificare con SFS.
4. **Lucido**: i sottofondi nascono sul lucido `SOTTOFONDI`, creato la prima volta; nasconderlo li nasconde tutti. Nascono liberi (non bloccati), perché vanno subito scalati: il lucchetto del pannello li blocca.
5. **Resa**: il modulo registra la resa di tutti e tre i generi, anche di `immagine` (sostituisce quella del nucleo, che è stata provata a schermo e funziona: rotazione, opacità e ritaglio corretti; non mostrava però un contenuto mancante). Un contenuto che manca o non si legge ha una cornice tratteggiata con il suo nome e lo stato.
6. **PDF**: la pagina intera si rende una volta a 2400 pixel di lato lungo. Quando si ingrandisce oltre, la parte visibile viene rifatta alla risoluzione dello schermo dopo 160 millesimi di quiete, entro 12 milioni di pixel e 4096 per lato. I tracciati si leggono dalla lista delle operazioni del lettore subito dopo la prima resa.
7. **Disegni collegati**: gli oggetti del disegno esterno si trasformano con `oggettoTrasformato` e si disegnano con le loro primitive, nel colore del loro lucido attenuato verso il tavolo. I riferimenti dentro un riferimento si seguono fino a 8 livelli; un giro o un contenuto mancante finisce negli avvisi, mostrati nel pannello.
8. **Aggancio**: i punti dei sottofondi (estremi, medi e centri dei disegni collegati, vertici dei tracciati dei PDF) sono una fonte degli agganci del modulo del disegno (`aggFonte`, in `36-riferimenti.js`), con il tipo `sottofondo`: stesso interruttore AGGANCIO, stessa presa, stesso segno con il nome. A parità di distanza vince un punto di un oggetto del disegno.

## C. Comandi

| Sigla | Nome | Che cosa fa | Sola lettura |
|---|---|---|---|
| SF, XREF | `sottofondo` | mette sotto un allegato (immagine, PDF, disegno in copia) o un disegno dell'archivio | |
| SFL | `sottofondi` | elenco dei sottofondi e degli allegati disponibili | sì |
| SFS, SCALA-SOTTOFONDO | `sottofondo-scala` | due punti sul sottofondo e la distanza vera | |
| SFA, ALLINEA-SOTTOFONDO | `sottofondo-allinea` | due coppie di punti: sposta, ruota, scala | |
| SFM | `sottofondo-sposta` | da un punto a un altro | |
| SFR | `sottofondo-ruota` | intorno a un punto | |
| SFT | `sottofondo-ritaglia` | riquadro da tenere, oppure via il ritaglio | |
| SFI | `sottofondo-imposta` | opacità, visibile, bloccato, ordine, nome, pagina, lucido, lucidi di un riferimento, nuovo allegato | |
| SFX | `sottofondo-togli` | toglie il sottofondo | |
| SFQ | `sottofondo-inquadra` | porta la vista sul sottofondo | sì |
| SFC | `sottofondo-ricarica` | rilegge un disegno collegato e ne aggiorna l'ingombro | |
| SFU, UNISCI-RIFERIMENTO, XBIND | `sottofondo-unisci` | il riferimento diventa oggetti veri | |
| SFV, ESTRAI-VETTORI | `sottofondo-vettori` | i tracciati di un PDF diventano linee e polilinee | |
| SFZ | `sottofondo-immagine` | immagine di una zona, con le coordinate | sì |

Il parametro `sottofondo` è l'id (`s12`) o il nome; si può omettere se ce n'è uno solo.

## D. Per l'assistente

Tutto passa dai comandi in un colpo, con argomenti JSON, anche in proposta. In più la pagina offre tre funzioni asincrone, perché leggere un file richiede tempo:

| Funzione | Che cosa dà |
|---|---|
| `rifAllegatoPronto({ nome, tipo, dati })` | promessa dell'id di un allegato nuovo già letto (`dati`: Blob o ArrayBuffer); `null` se non si legge |
| `rifPrepara(chiave, pagina, { vettori })` | promessa del contenuto letto; non fallisce, lo stato è `pronto`, `manca` o `guasto` |
| `rifImmagineZona({ sottofondo, da, a, lato, disegno })` | promessa dell'esito di SFZ già nitido; guarda il disegno com'è nella proposta in attesa, se c'è |

### Esempio completo: PDF sotto, scala con una misura, ricalco su MURI, APERTURE, QUOTE

Chi usa l'app ha dato all'assistente la pianta in PDF e ha detto: "la parete in basso del soggiorno è 4,40 m".

1. L'allegato. Il modulo dell'assistente ha il file fra le mani:

```js
const id = await rifAllegatoPronto({ nome: 'pianta.pdf', tipo: 'application/pdf', dati: file });
```

2. La proposta, e il PDF sotto. Tutto ciò che segue lavora sulla copia della proposta.

```js
const proposta = propostaApri(W.registro, { titolo: 'Ricalco della pianta', fonte: 'assistente' });
const opz = { fonte: 'assistente', proposta };
const messo = comandoEsegui(W, 'sottofondo', { allegato: id, pos: [0, 0] }, opz);
// messo.esito = { sottofondo: 's12', genere: 'pdf', larghezza: 42, altezza: 29.7, scalaLetta: 100 }
```

3. Guardare. L'immagine intera serve a capire dove sta la parete nota; l'esito dice come tornare dai pixel ai metri.

```js
const tutto = await rifImmagineZona({ sottofondo: 's12', lato: 1600 });
// tutto.esito = { immagine: 'data:image/jpeg;base64,...', largo: 1600, alto: 1131, da: [0, 0], a: [42, 29.7], pixelPerMetro: 38.1, nitida: true }
// un punto a (px, py) pixel dall'angolo in alto a sinistra sta in:  x = da[0] + px / pixelPerMetro,  y = a[1] - py / pixelPerMetro
```

4. La scala con la misura nota. I due capi della parete, letti nell'immagine e riportati in metri; conviene prima ingrandire la zona per leggerli meglio.

```js
const zona = await rifImmagineZona({ sottofondo: 's12', da: [3, 3], a: [19, 9], lato: 1600 });
comandoEsegui(W, 'sottofondo-scala', { sottofondo: 's12', da: [3.53, 3.53], a: [17.64, 3.53], misura: 4.4 }, opz);
comandoEsegui(W, 'sottofondo-imposta', { sottofondo: 's12', bloccato: true }, opz);
```

Dopo la scala le coordinate cambiano: il primo punto resta fermo, tutto il resto si stringe o si allarga intorno. Si chiede di nuovo l'elenco (`sottofondi`) o l'immagine prima di ricalcare.

5. Il ricalco, a zone, sui lucidi giusti. Per ogni zona: guardare, disegnare, riguardare con `disegno: true` per controllare che i segni cadano sul sottofondo.

```js
const z = await rifImmagineZona({ sottofondo: 's12', da: [3, 3], a: [9, 7], lato: 1600 });
comandoEsegui(W, 'linea', { punti: [[3.53, 3.53], [7.93, 3.53], [7.93, 6.53], [3.53, 6.53]], chiudi: true, lucido: 'MURI' }, opz);
comandoEsegui(W, 'linea', { punti: [[5.2, 3.53], [6.0, 3.53]], lucido: 'APERTURE' }, opz);
// le quote, con il comando del modulo del disegno, sul lucido QUOTE
const controllo = await rifImmagineZona({ sottofondo: 's12', da: [3, 3], a: [9, 7], lato: 1600, disegno: true });
```

6. Se il PDF è vettoriale si può partire dai suoi tracciati, su un lucido di appoggio, e poi spostare gli oggetti sui lucidi giusti:

```js
await rifPrepara(id, 1, { vettori: true });
comandoEsegui(W, 'lucido', { azione: 'nuovo', nome: 'DA-PDF' }, opz);
comandoEsegui(W, 'sottofondo-vettori', { sottofondo: 's12', lucido: 'DA-PDF', da: [3, 3], a: [19, 9] }, opz);
```

7. Chi usa l'app vede la striscia della proposta e sceglie: con Accetta il sottofondo, la sua scala e gli oggetti entrano in un solo passo di Annulla.

Note per chi scrive il modulo dell'assistente:

1. Un comando che risponde `non-pronto` ha già avviato la lettura: basta riprovare dopo un momento, oppure usare prima le tre funzioni qui sopra.
2. Il sottofondo messo in proposta si vede sul disegno solo dopo Accetta (il nucleo disegna i sottofondi del disegno vero). `sottofondi` e `sottofondo-immagine` chiamati con la proposta lo vedono già.
3. Per un PDF la prima risposta di `sottofondo-immagine` può avere `nitida: false`: la zona si sta rifacendo alla risoluzione giusta. `rifImmagineZona` aspetta da sola.
4. Un'immagine o uno schizzo dato all'assistente segue la stessa strada, con `tipo: 'image/png'` o `'image/jpeg'`.

## E. Modifiche a file comuni

1. `src/00-pagina.html`, riga della regola di sicurezza: a `script-src` è stato aggiunto `'self'`, per caricare `lib/pdfjs/pdf.min.mjs` quando serve. Non è servito altro: il lettore prende caratteri e decodificatori dal suo processo a parte (`useWorkerFetch`), che non dipende dalla regola della pagina.
2. `build.mjs`, elenco `LIBRERIE`: i nove file di `lib/pdfjs/` che servono senza rete, tenuti dal service worker dopo il primo PDF.
3. `prove/banco.mjs`: il banco copia anche la cartella `lib/` e serve `.mjs` e `.wasm` con il loro tipo.
4. `prove/nucleo.test.mjs`: la prova sugli strumenti di sola lettura ora controlla che `vista_zoom` ci sia, non che sia l'unico.
5. `prove/lavoro-schermo.test.mjs`: la prova dei registri guarda solo i pannelli Lucidi, Proprietà e Prova, non tutto l'elenco, perché ora c'è anche il pannello Sottofondi.

## F. Limiti dichiarati

1. **Proposta**: i sottofondi di una proposta in attesa si vedono sul disegno (`docs/moduli/affidabilita.md`, G); nelle finestre delle tavole senza cornice.
2. **PDF, tracciati**: si leggono solo le forme. Non si leggono spessori, colori, tratteggi, livelli del PDF, ritagli e motivi; le curve diventano polilinee di dodici tratti, anche quando sono archi di cerchio; le scritte si estraggono solo a richiesta, una per pezzo di testo. Oltre 150.000 tracciati per pagina la lettura si ferma e lo dice; un'estrazione oltre 30.000 oggetti chiede una zona.
3. **PDF, scala**: dalle misure della pagina si deduce il foglio, non la scala. La scala si legge solo se è scritta nel testo; un PDF fatto da una scansione non ha testo né tracciati.
4. **PDF, lettore**: mancano le mappe dei caratteri orientali. I decodificatori in WebAssembly (JBIG2, JPEG 2000) girano nel processo a parte del lettore: non è stato provato un PDF che li usi. PDF protetti da parola chiave non si aprono.
5. **Disegni collegati**: i sottofondi di genere immagine o PDF dentro un disegno collegato non si vedono; si vedono solo i disegni annidati. Un file tenuto in copia non si rilegge: va scelto di nuovo ("Collega un altro file"). DXF e DWG passano dallo strato dei formati: un DXF scritto dall'app collegato come riferimento è nelle prove d'insieme; un DWG collegato non ha una prova sua.
6. **Ritaglio**: solo rettangolare. Per un disegno collegato taglia a schermo; l'unione porta comunque tutti gli oggetti dei lucidi accesi.
7. **Aggancio**: è un tipo solo (`sottofondo`), al punto più vicino: non distingue estremo, medio e centro del sottofondo.
8. **Allegati**: quelli di un sottofondo tolto restano in archivio finché esiste il loro disegno. La pulizia (una volta per sessione, venti secondi dopo l'avvio) toglie solo gli allegati di disegni eliminati, non usati da nessun altro disegno e vecchi di un giorno; l'elenco viene da `allegatiTutti()` del magazzino.
9. **Copia di sicurezza**: porta gli allegati se lo si sceglie (`docs/moduli/affidabilita.md`, B). Per un disegno solo c'è "Scarica con allegati" (formato `lucidopacco`).
10. **Tablet e telefono**: i sottofondi si vedono; il pannello non c'è e a mano non si mettono né si spostano.
11. **Selezione con il mouse**: un sottofondo si sceglie dal pannello o con un clic sul disegno (`docs/moduli/affidabilita.md`, G); non si trascina con il mouse, si sposta con SFM.

## G. Punti aperti

1. (chiuso con l'unione) `allegatiTutti()` è nel magazzino.
2. (chiuso) I sottofondi di una proposta in attesa si vedono.
3. Riconoscere archi e cerchi fra i tracciati di un PDF, e offrire l'estrazione per colore o spessore.
4. (chiuso) La copia di sicurezza può includere gli allegati.
5. (chiuso) Il lettore di PDF non si scarica all'installazione: entra nella memoria al primo PDF (`docs/moduli/affidabilita.md`, D).
