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
| primo disegno, tutto in vista | 76 → 102 | 262 → 353 | 1830 → 732 |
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

Lo zoom di uno scatto prima costava quanto un ridisegno intero. Con tutto in vista il primo disegno e "seleziona tutto" restano cari: 100.000 oggetti si disegnano davvero. La differenza sta quasi tutta in tre cose:

1. **I conti non si rifanno più tutti a ogni passo.** Ogni tipo dichiara da che cosa dipende (contratti, C3): una linea in più rifà il conto di quella linea.
2. **Chi cerca in una zona guarda solo la zona**: ridisegno, clic, agganci, riquadri, tavole, immagini per l'assistente e in PNG. L'SVG, il DXF e il DWG guardano ancora tutto: succede una volta.
3. **Un comando dà una notizia sola**: spostare mille oggetti rifaceva mille volte i pannelli.

In più: la resa mette insieme i tratti di fila con lo stesso stile; un oggetto più piccolo di un punto diventa un punto, un blocco più piccolo di quattro un riquadro; sopra i 3.000 oggetti la selezione è a tratto continuo; il salvataggio non ricontrolla il disegno già scritto da questa scheda.

**L'indice.** Una griglia di caselle quadrate, larga quanto serve agli oggetti del disegno; quelli molto grandi stanno in un elenco a parte. Non si aggiorna a ogni operazione ma alla prima domanda, leggendo dal giornale del documento gli oggetti toccati, più quelli che dipendono da ciò che è cambiato. Sotto i 400 oggetti non si usa.

**Zoom e trascinamento.** Se l'ultimo ridisegno intero di un disegno con più di 4.000 oggetti è costato più di 60 ms, mentre la vista si muove si vede l'immagine di prima, spostata e ingrandita, e il disegno vero torna 0,13 secondi dopo che ci si ferma.
