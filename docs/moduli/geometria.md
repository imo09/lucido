# Geometria e quote (piano, blocco L, punti 1 e 2)

Polilinee con archi, tratteggi con isole che seguono il contorno, quote di ogni tipo che seguono ciò che misurano. Il patto è in `docs/contratti.md`: C2 (tipi, "Chi segue", "Stili di quota"), C3 (campi `archi`, `isole`, `legami`), E2 (`DOPO_PASSO`, `SEGUE`).

## File

| File | Contenuto |
|---|---|
| `src/21-geometria-archi.js` | lati curvi: `disLati`, `disGiro`, `disSpezzata`; giri dentro altri giri: `disNidi`, `disAreaNetta` |
| `src/33-modifica-archi.js` | taglia, estendi, offset, spezza, unisci e raccorda sui lati curvi |
| `src/32-disegno-contorni.js` | contorni chiusi dagli oggetti, area intorno a un punto (`disAreaNelPunto`) |
| `src/32-disegno-segue.js` | chi segue altri oggetti: ricalcolo alla fine di ogni passo; regola del tratteggio |
| `src/32-disegno-quote.js` | stili, tipi `quota-angolare` e `quota-raggiale`, serie e linea di base, legami delle quote |
| `src/63-disegno-quote.js`, `src/63-disegno-quote-schermo.js` | comandi delle quote; icone, menu, clic destro |
| `prove/disegno-archi`, `disegno-tratteggi`, `disegno-quote` `.test.mjs` | prove senza browser; quelle con il mouse stanno in `prove/disegno-schermo.test.mjs` |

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
| stilequota | DST | Imposta, Corrente, Applica, Elimina |

Tutte le quote stanno in Inserisci, Quote; quelle nuove anche nel pulsante Altri del gruppo Annota. Con il clic destro su una quota: Continua in serie, Continua dalla linea di base, Segui ciò che misura o Non seguire più, Stile di quota.

## Come seguono

1. Un tratteggio o una quota porta nel campo `segue` gli id di ciò da cui nasce. Alla fine di ogni passo `disDopoPasso` rifà chi segue un oggetto toccato, dentro lo stesso passo: un solo Annulla.
2. Una quota si lega ai punti notevoli (estremi, spigoli, medi, centri, quadranti). Una angolare ai due lati, una di raggio al cerchio. Dopo il passo cerca lo stesso punto dell'oggetto e tiene la distanza della sua linea.
3. Spostare insieme quota e oggetto mantiene il legame. Spostare i punti di una quota da sola lo scioglie; spostare la sua linea no.
4. Se l'oggetto sparisce o cambia forma tanto da perdere quel punto, la quota o il tratteggio resta dov'è, smette di seguire e la riga di comando lo dice.
5. Un tipo nuovo che segue altri registra `SEGUE.nomeTipo = (cx, oggetto) => ({ campi, avviso })` e ha un campo `segue` di tipo `legami`: copie, appunti e blocchi lo trattano già.

## Area

`disAreaNetta(oggetto)` dà l'area di una figura chiusa, con archi esatti e isole tolte. La usano AREA, le Proprietà e le legende.

## Muri curvi

Il campo `arco` del muro è lo stesso numero di `archi`: `37-edilizia-curve.js` usa `disTondo`, `disAmpiezza` e `disPiegaTre`. Il tratteggio di un vano con un muro curvo ha l'arco esatto (`disVanoGiro`), mentre `edilVani` continua a dare il contorno a spicchi di 3 gradi. Le facce curve si quotano con DRA.

## DXF e DWG

Le polilinee con archi restano un oggetto solo. I tratteggi si scrivono e si leggono con archi e isole. Angoli, raggi e diametri sono DIMENSION in tutti e due i versi; si legge anche l'angolo fra due lati (tipo 2). Unità e decimali di uno stile vanno nel file come variazione della quota (DIMLFAC, DIMDEC), non nel DWG. Rilette, le quote non hanno stile né legami.

## Disegni grandi

Polilinee e tratteggi hanno `dipende: []`: il contorno di un tratteggio che ne segue altri sta scritto nei suoi campi, e quando cambia arriva come un'operazione dello stesso passo, che l'indice legge come le altre. Le quote dipendono da `scala` e da `stili`, il contatore che sale quando cambiano gli stili di quota. I centri dei lati curvi sono nell'indice (`indCentri`), perché possono stare fuori dall'ingombro. `prove/affidabilita.test.mjs` cambia a caso figure, tratteggi e quote legate e confronta tutto con il disegno riletto da capo.

## Limiti

1. Raccorda e Cima: solo fra lati dritti, non fra una retta e un arco.
2. Offset: nessuna pulizia quando il giro si incrocia con se stesso.
3. In un blocco con due scale diverse gli archi diventano spezzate (lettura DXF).
4. Tratteggio per punti: non segue nulla. Un muro nuovo che divide un vano non cambia il tratteggio che c'era.
5. Quote: non si legano a intersezioni, perpendicolari e punti qualsiasi di una linea. Le quote in serie sono indipendenti fra loro.
6. Il testo di una quota stretta non si sposta: può toccare quello vicino.
7. Angoli e raggi hanno sempre frecce, punti o niente: i tratti a 45 gradi lì non si usano.
8. Gli stili sono del disegno: copiando una quota in un altro disegno resta il nome, e se là non c'è vale l'aspetto di sempre.
9. Un quadrante sta sempre a destra, in alto, a sinistra e in basso: girando un cerchio insieme alla sua quota, la quota può smettere di seguire quel punto.
10. Le ellissi si misurano come spezzate; niente quota di raggio su un'ellisse.
11. Il clic dentro un'area guarda tutte le linee visibili: circa 0,3 secondi con 30.000 oggetti. Seguire il contorno guarda solo gli oggetti legati.
