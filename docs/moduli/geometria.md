# Geometria e quote (piano, blocco L, punti 1 e 2)

Polilinee con archi, tratteggi con isole che seguono il contorno, quote di ogni tipo che seguono ciò che misurano. Il patto è in `docs/contratti.md`: C2 (tipi, "Chi segue", "Stili di quota"), C3 (campi `archi`, `isole`, `legami`), E2 (`DOPO_PASSO`, `SEGUE`).

## File

| File | Contenuto |
|---|---|
| `src/21-geometria-archi.js` | lati curvi: `disLati`, `disGiro`, `disSpezzata`; giri dentro altri giri: `disNidi`, `disAreaNetta` |
| `src/33-modifica-archi.js` | taglia, estendi, offset, spezza, unisci e raccorda sui lati curvi |
| `src/32-disegno-contorni.js` | contorni chiusi dagli oggetti, area intorno a un punto (`disAreaNelPunto`) |
| `src/32-disegno-segue.js` | chi segue altri oggetti: ricalcolo alla fine di ogni passo; regola del tratteggio |
| `src/32-disegno-quote-stili.js` | modello degli stili di quota: quelli pronti, i campi, le misure per disegnare (`disVeste`), il passaggio fra disegni |
| `src/35-dxf-quote.js` | stili di quota come voci DIMSTYLE, in scrittura e in lettura |
| `src/32-disegno-quote.js` | tipi `quota-angolare` e `quota-raggiale`, serie e linea di base, legami delle quote |
| `src/63-disegno-quote.js`, `src/63-disegno-quote-schermo.js` | comandi delle quote; icone, menu, clic destro |
| `src/63-disegno-quote-stili.js`, `src/63-disegno-stili-finestra.js`, `src/17-quote.css`, `src/42-aiuto-quote.js` | comando DST; finestra degli stili, il suo aspetto e la sua voce della Guida |
| `prove/disegno-archi`, `disegno-tratteggi`, `disegno-quote`, `disegno-quote-strette`, `disegno-stili` `.test.mjs` | prove senza browser; quelle con il mouse stanno in `prove/disegno-schermo.test.mjs` |

## Comandi

| Comando | Sigla | In breve |
|---|---|---|
| polilinea | PL | opzione Arco: i lati seguenti sono archi tangenti, con Passante passano per un punto; un lato si curva e si raddrizza anche dopo con `MG` |
| tratteggio | H | un clic dentro l'area; opzioni Oggetti, Punti, Isole. SUPERFICIE ha lo stesso clic |
| quotaangolo | DAN | due lati, un arco, oppure opzione Punti: vertice e un punto per lato |
| quotaraggio, quotadiametro | DRA, DDI | cerchio, arco o lato curvo; testo dentro o fuori |
| quoteserie | DCO | continua dall'ultima quota o da quella scelta; opzioni Altra, Nuova, Indietro |
| quotebase | DBA | tutte dallo stesso punto, linee a 7 mm di carta; opzione Passo |
| legaquote | DLE | Lega o Sciogli; serve per i disegni di prima e per quelli letti da DXF e DWG |
| testoquota | DTE | Automatico rimette i testi al loro posto, per tutta la fila; con una quota sola si può dare il punto |
| stilequota | DST | Finestra, Imposta, Cambia, Corrente, Applica, Rinomina, Duplica, Elimina |

Tutte le quote stanno in Inserisci, Quote; quelle nuove anche nel pulsante Altri del gruppo Annota. Con il clic destro su una quota: Continua in serie, Continua dalla linea di base, Segui ciò che misura o Non seguire più, Testo al posto automatico, Stile di quota.

## Come seguono

1. Un tratteggio o una quota porta nel campo `segue` gli id di ciò da cui nasce. Alla fine di ogni passo `disDopoPasso` rifà chi segue un oggetto toccato, dentro lo stesso passo: un solo Annulla.
2. Una quota si lega ai punti notevoli (estremi, spigoli, medi, centri, quadranti). Una angolare ai due lati, una di raggio al cerchio. Dopo il passo cerca lo stesso punto dell'oggetto e tiene la distanza della sua linea.
3. Spostare insieme quota e oggetto mantiene il legame. Spostare i punti di una quota da sola lo scioglie; spostare la sua linea no.
4. Se l'oggetto sparisce o cambia forma tanto da perdere quel punto, la quota o il tratteggio resta dov'è, smette di seguire e la riga di comando lo dice.
5. Un tipo nuovo che segue altri registra `SEGUE.nomeTipo = (cx, oggetto) => ({ campi, avviso })` e ha un campo `segue` di tipo `legami`: copie, appunti e blocchi lo trattano già.

## Il posto del testo

1. Un testo che sta fra le due linee di riferimento, con un po' d'aria, va a metà sopra la linea di quota. Lo si guarda alla scala di chi disegna: la stessa quota può starci a 1:50 e non a 1:100.
2. Se non ci sta decidono due campi facoltativi della quota. `riga` 0 è di fianco, oltre un capo, con la linea di quota che prosegue sotto; da 1 in su è fuori dalle linee di riferimento, dalla parte opposta a ciò che si misura, con un filo da metà della quota. `lato` (-1, 0, 1) dice se il testo sta dalla parte del primo punto, a cavallo del filo o dalla parte del secondo. Senza campi: riga 1, a cavallo.
3. I due campi li scrive `disPosti` quando nasce una quota, guardando la fila di quelle attaccate sulla stessa linea; le altre della fila si aggiustano nello stesso passo. Le strette ai capi scrivono di fianco; quelle in mezzo fanno una piramide. L'ordine dei fili è quello delle quote, quindi nessun filo attraversa un testo a nessuna scala. Dopo, ogni quota si disegna da sola con i suoi dati: nessuna guarda il vicino.
4. Da una linea di base le strette scrivono di fianco, oltre il punto di base.
5. `testoIn` è il centro del testo messo a mano, con la maniglia o con DTE. Vince su tutto, segue la quota quando si sposta e si toglie con Testo al posto automatico.
6. Le frecce che non ci stanno passano fuori e puntano verso l'interno. Un raggio o un diametro che dentro non ci sta scrive fuori.
7. Nel DXF e nel DWG il centro del testo sta nei codici 11 e 21, con il segno 128 quando non è a metà. Rileggendo, un posto automatico torna automatico e uno qualsiasi diventa `testoIn`. Le file senza il segno, di altri programmi, si mettono in ordine come quelle nuove.

`prove/disegno-quote-strette.test.mjs` controlla con gli ingombri veri del carattere che nessun testo tocchi un altro testo né una linea.

## Stili di quota

1. I campi e i valori automatici sono nella tabella di C2. Un campo che manca segue l'altezza del testo: cambiando l'altezza cambiano in proporzione segno, distanze e linee.
2. "Tratto obliquo" e "Frecce" ci sono sempre. Entrano nel disegno quando una quota li porta, quando diventano correnti o quando si cambiano; un disegno che non li tocca resta uguale byte per byte. Non si rinominano; Elimina li riporta ai valori di partenza.
3. Una quota senza stile si presenta come "Tratto obliquo". Cambiando quello stile, le quote senza stile con `altezzaCarta` lo prendono nello stesso passo (tengono l'altezza se non è 1,80) e il messaggio dice quante; quelle con l'altezza in metri no.
4. La finestra lavora su una bozza: l'anteprima la segue, il disegno cambia con Salva modifiche, in un passo solo. Chiudendola senza salvare un avviso la riapre. Le anteprime sono quote vere disegnate in scala 1:100.
5. Il posto automatico dei testi usa le misure vere dello stile, prefisso e suffisso compresi: un segno grande o una linea di riferimento lunga spostano il testo quanto serve. La distanza fra testo e linea è invece quella scelta, anche se è così piccola che una virgola tocca la linea.
6. Cambiando uno stile si rimettono in ordine le file che lo usano, tranne le quote su un lucido bloccato o con il testo messo a mano.

## Area

`disAreaNetta(oggetto)` dà l'area di una figura chiusa, con archi esatti e isole tolte. La usano AREA, le Proprietà e le legende.

## Muri curvi

Il campo `arco` del muro è lo stesso numero di `archi`: `37-edilizia-curve.js` usa `disTondo`, `disAmpiezza` e `disPiegaTre`. Il tratteggio di un vano con un muro curvo ha l'arco esatto (`disVanoGiro`), mentre `edilVani` continua a dare il contorno a spicchi di 3 gradi. Le facce curve si quotano con DRA.

## DXF e DWG

Le polilinee con archi restano un oggetto solo. I tratteggi si scrivono e si leggono con archi e isole. Angoli, raggi e diametri sono DIMENSION in tutti e due i versi; si legge anche l'angolo fra due lati (tipo 2). Rilette, le quote non hanno legami.

Uno stile di quota è una voce DIMSTYLE con lo stesso nome, e la quota la nomina. Le misure sono in millimetri, con DIMSCALE alla scala del disegno: DIMTSZ il tratto, DIMASZ e DIMBLK gli altri segni (`_OPEN30`, `_DOT`, `_NONE`), DIMDLE, DIMEXE, DIMEXO, DIMGAP, DIMTXT, DIMLFAC, DIMDEC, DIMPOST, DIMCLRD, DIMCLRE, DIMCLRT, DIMLWD, DIMLWE. Un'altezza propria della quota è un suo scostamento (DSTYLE). Una quota senza stile resta su Standard, come prima. Lunghezza fissa e spessore del segno non hanno una variabile: stanno nei dati estesi della voce (applicazione LUCIDO) e l'esportazione lo dice. Con LibreDWG i colori di una voce si perdono, quindi nel DWG ci vanno anche loro. Andata e ritorno ridanno gli stessi stili e lo stesso disegno, in DXF e in DWG; tornano anche la scala e lo stile corrente. Da un file di un altro programma entrano gli stili usati da almeno una quota, tranne Standard.

## Disegni grandi

Polilinee e tratteggi hanno `dipende: []`: il contorno di un tratteggio che ne segue altri sta scritto nei suoi campi, e quando cambia arriva come un'operazione dello stesso passo, che l'indice legge come le altre. Le quote dipendono da `scala` e da `stili`, il contatore che sale quando cambiano gli stili di quota. I centri dei lati curvi sono nell'indice (`indCentri`), perché possono stare fuori dall'ingombro. `prove/affidabilita.test.mjs` cambia a caso figure, tratteggi e quote legate e confronta tutto con il disegno riletto da capo.

## Limiti

1. Raccorda e Cima: solo fra lati dritti, non fra una retta e un arco.
2. Offset: nessuna pulizia quando il giro si incrocia con se stesso.
3. In un blocco con due scale diverse gli archi diventano spezzate (lettura DXF).
4. Tratteggio per punti: non segue nulla. Un muro nuovo che divide un vano non cambia il tratteggio che c'era.
5. Quote: non si legano a intersezioni, perpendicolari e punti qualsiasi di una linea. Le quote in serie sono indipendenti fra loro. Più angoli stretti accanto non si guardano: ognuno scrive fuori dal suo arco, e il testo si sposta a mano.
6. Il posto dei testi di una fila si decide quando nasce una sua quota. Se poi un vano diventa stretto come un tramezzo, o si copiano quote accanto ad altre, i testi si rimettono in ordine con Testo al posto automatico. La garanzia vale fino a 1:200, o alla metà della scala del disegno se è più piccola.
7. Angoli e raggi hanno sempre frecce, punti o niente: i tratti a 45 gradi lì non si usano. I raggi non hanno linee di riferimento. Il punto è sempre pieno, e segni propri non se ne possono disegnare.
8. Copiando quote in un altro disegno i loro stili le seguono; una quota senza stile resta senza, anche se là "Tratto obliquo" è stato cambiato: si allinea con Applica o alla prossima modifica di quello stile.
9. Un quadrante sta sempre a destra, in alto, a sinistra e in basso: girando un cerchio insieme alla sua quota, la quota può smettere di seguire quel punto.
10. Le ellissi si misurano come spezzate; niente quota di raggio su un'ellisse.
11. Il clic dentro un'area guarda tutte le linee visibili: circa 0,3 secondi con 30.000 oggetti. Seguire il contorno guarda solo gli oggetti legati.
