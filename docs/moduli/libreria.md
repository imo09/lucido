# lucido - modulo 6: oggetti edili e libreria edilizia

Che cosa fa, come è fatto, che cosa devono sapere gli altri moduli, limiti e punti aperti.

## A. Che cosa c'è

| File | Contenuto |
|---|---|
| `src/17-libreria.css` | stile del pannello Libreria |
| `src/37-edilizia.js` | tipi `muro`, `porta`, `finestra`; geometria dei muri (angoli, incontri a T, vani); vani chiusi (`edilVani`); aperture che seguono il muro (`edilSegui`) |
| `src/37-libreria.js` | catalogo dei blocchi pronti (`LIB_CATALOGO`, 63 blocchi), livelli di dettaglio, ricerca; il tipo `inserimento` registrato di nuovo |
| `src/47-aiuto-libreria.js` | voci di aiuto `libreria` ed `edilizia` |
| `src/67-edilizia-comandi.js` | comandi, provati con node |
| `src/67-libreria-pannello.js` | pannello Libreria (colonna laterale che si apre dal pulsante in barra), miniature, voci di menu, icone, agganci alla pagina |
| `prove/libreria.test.mjs` | 13 prove senza browser |
| `prove/libreria-schermo.test.mjs` | 3 prove a schermo (area di lavoro, pannello in chiaro e in scuro) |

## B. Comandi

| Comando | Sigla | Gruppo | Che cosa fa |
|---|---|---|---|
| `muro` | MU | edilizia | muri in fila, con spessore e filo; opzioni Spessore, Filo, Perimetrale, Tramezzo, Chiudi, Indietro |
| `porta` | PO | edilizia | porta in un muro: un clic per il cardine, un clic dalla parte in cui apre |
| `finestra` | FIN | edilizia | finestra in un muro, centrata sul punto |
| `aprimuro` | AM | edilizia | vano senza serramento |
| `etichettavani` | EV | edilizia | scrive nome e superficie dentro i vani; rinomina un vano |
| `vani` | VA | interroga | sola lettura: vani chiusi dai muri, con nome, superficie netta, perimetro, dimensioni, contorno, centro, pareti con il lato |
| `inserisci` | I | blocchi | inserisce un blocco, della libreria o del disegno; anche in un vano, contro una parete |
| `libreria` | LIB | blocchi | sola lettura: l'elenco dei blocchi, leggibile da una macchina |
| `blocco` | B | blocchi | salva la selezione come blocco del disegno |

1. La sigla della finestra è FIN e non FI, per lasciare FI a un eventuale filtro di selezione.
2. Alias: `WALL`, `DOOR`, `WINDOW`, `VANO`, `STANZE`, `ROOMS`, `INSERT`, `LIBRARY`, `BLOCK`. Se all'unione dei rami una parola è già di un altro comando la registrazione fallisce dicendolo: basta togliere l'alias.
3. Per l'assistente: `interroga_vani` dà ciò che serve per richieste come "dividi la camera 2 con un tramezzo a 2,80 m dalla parete est" (la parete est ha `da`, `a` e `muro`; poi `edilizia_muro`). `blocchi_inserisci` con `vano` e, se serve, `parete` mette un blocco in un vano senza calcolare coordinate. `blocchi_libreria` elenca i nomi.

## C. Che cosa devono sapere gli altri moduli

1. **Primitive piene senza contorno**. Il muro si scompone in quadrilateri con `riempi: 'campitura'` e `tipoLinea: 'nessuna'`, più i bordi come linee a parte. `'nessuna'` vuol dire: solo campitura, niente tratto. Sulla tela lo fa una voce aggiunta a `TRATTI` da `67-libreria-pannello.js`. Chi rende le primitive per conto suo (stampa, DXF) deve saltare il tratto di queste primitive, altrimenti agli angoli e nei muri con aperture compaiono linee in più.
2. **Inserimento registrato di nuovo**. `37-libreria.js` registra di nuovo il tipo `inserimento` del nucleo, con gli stessi campi, per due cose: il livello di dettaglio e lo specchio. `specchio` è un campo facoltativo dell'oggetto (`true`: il blocco è ribaltato da destra a sinistra prima della rotazione); non è fra i campi dichiarati, quindi non compare nelle Proprietà. In DXF corrisponde a una scala X negativa: il modulo dei formati oggi non lo sa.
3. **Blocchi della libreria nel documento**. Sono blocchi come gli altri (`doc.blocchi[nome]`), con in più `libreria: true`, `titolo`, `categoria`, `misure`, `lucido`, `muro`, `simbolo` e `dettagli: { 50: [...], 200: [...] }`. `oggetti` è il livello medio (1:100): chi non conosce `dettagli` disegna quello. Gli oggetti dentro il blocco stanno sul lucido `0`.
4. **Livello di dettaglio**. `libLivello(scala)`: 50 fino a 1:70, 100 fino a 1:150, 200 oltre. A schermo vale la scala del disegno (`doc.scala`). Nelle finestre delle tavole vale la scala della finestra (`tavDocFinestra`).
5. **Porta**. Oltre ai campi del contratto ha `anta` (`battente` o `nessuna`): con `nessuna` è il vano di APRIMURO. `mano: 'sx'` vuol dire che dal cardine il vano prosegue nella direzione `angolo`, `'dx'` nella direzione opposta. `pos` sta sulla mezzeria del muro.
6. **Aperture che seguono il muro**. `edilSegui(registro, di)` ascolta i passi: se un passo cambia `da`, `a` o `spessore` di un muro e non tocca le sue aperture, aggiunge allo stesso passo le operazioni che le spostano (un solo Annulla). Un comando che sposta insieme muro e aperture non viene corretto una seconda volta. La pagina lo collega a ogni disegno aperto; le proposte aperte su quel registro sono seguite da sole. Chi crea un registro fuori dalla pagina lo chiama a mano.
7. **Aiuti di geometria riusabili**: `edilQuadro(doc)` (muri con facce, capi e vani), `edilMuroVicino`, `edilAggancioMuro` (faccia di muro più vicina, con l'angolo per appoggiarci un blocco), `edilVani`, `edilVanoDi`.

## D. Modifiche a file comuni

Una sola, in `prove/nucleo.test.mjs`: la prova delle descrizioni elencava per esteso i comandi di sola lettura e ammetteva solo lo zoom. Ora controlla che lo zoom ci sia. Senza questa modifica nessun modulo può aggiungere un comando di sola lettura.

## E. Limiti

1. Muri solo dritti. Angolo a quartabuono quando in un punto arrivano due muri; con tre o più muri nello stesso punto i corpi si sovrappongono e i bordi interni spariscono, senza quartabuono.
2. Un incontro a T si pulisce se il muro che arriva finisce sull'asse o sulla faccia dell'altro, o comunque dentro il suo spessore.
3. I muri dei lucidi nascosti contano ancora per angoli e incontri di quelli visibili.
4. Cancellato un muro, le sue aperture restano tratteggiate e la riga di comando lo dice: non vengono cancellate da sole.
5. Vani: un tramezzo che non chiude e un pilastro o un'isola in mezzo al vano non vengono tolti dalla superficie netta. Il nome è il primo testo trovato dentro il vano, esclusi quelli che finiscono con "m²". La superficie scritta da EV è un testo e non si aggiorna da sola.
6. Il dettaglio nel Modello segue la scala del disegno; in una finestra di tavola quella della finestra.
7. I blocchi sono fatti di linee, polilinee, cerchi, archi e testi: nessuna campitura piena (non c'è ancora un tipo che la porti dentro un blocco). I simboli elettrici seguono l'uso corrente dei disegni italiani, non sono una copia delle tavole di una norma.
8. I blocchi non hanno attributi: il segno di sezione e la quota altimetrica non portano lettera e numero, che si scrivono a parte.
9. Durante l'inserimento un blocco da parete si appoggia al muro anche se il punto è stato scritto: per un punto esatto si usa l'opzione Libero.
10. `vani` e `libreria` non hanno `tocco: true`: da tablet e telefono si usano lo stesso, perché sono di sola lettura, ma non compariranno in una barra fatta dei soli comandi "tocco".

## F. Punti aperti

1. Specchio degli inserimenti in DXF e DWG (C2): da verificare.
2. Stampa: il modulo dei formati salta già il tratto delle primitive `'nessuna'`, e il dettaglio dei blocchi segue la scala della finestra (C6).
3. Proprietà modificabili: `specchio` non è un campo dichiarato; `verso` della porta è un numero, 1 o -1.
4. Porte scorrevoli, a due ante, portefinestre; muri curvi; pilastri.
5. Pannello: è una colonna laterale larga 248 px, chiusa in partenza, che si apre dal pulsante Libreria in barra (`#azione-libreria`) o dal menu Inserisci; se è aperta lo ricordano le preferenze (`D.imp.stati.libreria`). Libreria e assistente non stanno aperti insieme: chi si apre chiude l'altro (notizia `laterale`, contratti G).
