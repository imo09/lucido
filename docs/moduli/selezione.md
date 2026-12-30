# lucido - modulo 2: selezione a riquadri, filtro, proprietà modificabili

Note del modulo: che cosa fa, dove sta, che cosa non fa, punti aperti. Il patto fra i pezzi resta in `docs/contratti.md` (sezioni F1, F2, C3, E1, G4).

## File

| File | Che cosa contiene |
|---|---|
| `src/13-selezione.css` | stile del filtro e dei valori modificabili del pannello Proprietà |
| `src/34-filtro.js` | la logica, senza pagina: test geometrici dei riquadri (`riq`), conteggio e criteri del filtro (`filtro`), righe e scrittura delle proprietà (`prop`) |
| `src/43-aiuto-selezione.js` | voci di aiuto `proprieta` (sostituisce quella del nucleo), `riquadri`, `filtro` |
| `src/64-filtro-comandi.js` | i comandi SELEZIONA, FILTRO, SELEZIONA-SIMILI, PROPRIETA e il gruppo di comandi `selezione`; si provano con node |
| `src/64-riquadri.js` | i riquadri con il mouse: gesto, disegno sopra la tela, Esc |
| `src/64-proprieta.js` | il pannello Proprietà (stesso id `proprieta` del nucleo), il filtro nel pannello, le icone `filtro`, `simili`, `proprieta`, le voci del menu Modifica |
| `prove/selezione.test.mjs` | 12 prove senza browser |
| `prove/selezione-schermo.test.mjs` | 6 prove a schermo, a 1440 x 900, in chiaro e in scuro |

## Che cosa fa

### Riquadri

1. Quando nessun comando chiede un punto (nessun comando in corso, oppure un comando che chiede una selezione), trascinando da un punto vuoto del disegno si apre un riquadro. Vale anche a due clic: il primo nel vuoto, il secondo dove si vuole.
2. Da sinistra a destra è la **finestra**: prende solo gli oggetti tutti dentro. Contorno continuo nel tono `--ink-azzurro`. Da destra a sinistra è **interseca**: prende tutti gli oggetti toccati. Contorno tratteggiato nel tono `--ok`. Non sono stati aggiunti ruoli di colore.
3. Senza tasti i pescati sostituiscono la selezione; mentre un comando chiede di selezionare si aggiungono; con Maiusc si aggiungono e quelli già scelti escono (come il clic con Maiusc del nucleo).
4. Esc lascia un riquadro aperto a metà, e solo quello. Anche il tasto destro. Un riquadro aperto si chiude da solo se parte un comando che vuole i clic.
5. Gli oggetti dei lucidi nascosti o bloccati non si prendono. Su tablet e telefono il trascinamento resta lo spostamento del disegno.
6. Lo stato si legge a schermo: `#lavoro[data-riquadro]` vale `finestra` o `interseca` finché il riquadro è aperto; alla chiusura la storia dei comandi riceve una riga, per esempio "Interseca: 2 linee, 1 cerchio".
7. Evidenza degli oggetti scelti, maniglie sui punti notevoli, Ctrl+A ed Esc che svuota sono del nucleo e restano com'erano.

### Test geometrici

`riqOggettoDentro` e `riqOggettoTocca` lavorano sulle primitive di ogni oggetto, quindi valgono per ogni tipo registrato con `tipoOggetto`, anche da altri moduli, senza dipendere dai loro file.

1. Dentro: l'ingombro dell'oggetto sta nel riquadro. L'ingombro di un arco è quello del suo tratto.
2. Tocca: almeno un punto del segno sta nel riquadro. Esatto per cerchi e archi (non una spezzata). Un testo e una figura riempita (`riempi`) valgono per tutta la loro area: un riquadro tracciato dentro un muro campito lo tocca.
3. Un oggetto senza primitive (un tipo sconosciuto, un blocco che manca) non si pesca mai.

Rispetto a `oggettiNelRiquadro` del nucleo cambia solo "tocca" (esatto per i tondi, area per i riempiti); il nucleo non è stato modificato.

### Filtro

1. Con più oggetti selezionati il pannello Proprietà mostra il conteggio ("12 linee, 3 cerchi, 2 testi") e, se i tipi o i lucidi sono più d'uno, una riga per ognuno con **Tieni** e **Togli**.
2. Una riga filtra per proprietà: colore (quello che vale: dell'oggetto, altrimenti del lucido), lunghezza oltre o sotto una misura, raggio oltre o sotto una misura, scritta contenuta.
3. Comando **FILTRO** (`FI`): azioni `seleziona` (cerca in tutto il disegno), `aggiungi`, `tieni`, `escludi`; criteri `tipo`, `lucido`, `colore`, `lunghezzaOltre`, `lunghezzaSotto`, `raggioOltre`, `raggioSotto`, `testo`, più `oggetti` per dare l'elenco su cui lavorare. Esempio per l'assistente: `{ "azione": "seleziona", "tipo": "cerchio", "lucido": "IMPIANTI", "raggioSotto": 0.1 }`. Dalla riga: `FI S T cerchio L IMPIANTI R S 0,10 Invio`.
4. Comando **SELEZIONA-SIMILI** (`SS`): stesso tipo sullo stesso lucido dei campioni; `criterio` vale anche `tipo` o `lucido`.
5. Comando **SELEZIONA** (`SE`): il riquadro fra due angoli senza mouse, con `modo` (`verso`, `finestra`, `interseca`) e `azione` (`sostituisci`, `aggiungi`, `togli`).
6. I tre comandi sono di sola lettura: cambiano la selezione, non il disegno. Non lasciano passi di Annulla, passano sopra a un comando in corso (per esempio mentre CANCELLA chiede che cosa cancellare) e si possono usare con una proposta in attesa.

### Proprietà

1. Ogni valore del pannello è un pulsante. Un clic (o Invio) lo apre: si scrive il valore nuovo, Invio lo scrive, Esc lascia com'era, uscire dal campo scrive se è cambiato. Lucido, colore, tipo di linea, penna, scelte e sì/no si scelgono da un elenco.
2. Con più oggetti restano i dati che tutti hanno con lo stesso genere di valore; dove differiscono c'è "vari" e il valore nuovo vale per tutti. La riga "Lunghezze" è la somma, quando tutti hanno una lunghezza.
3. Ogni modifica è il comando **PROPRIETA** (`PR`, anche `CH` e `CAMBIA`): una transazione, un passo di Annulla. Argomenti: `oggetti` (se mancano, la selezione), `lucido`, `colore`, `tipoLinea`, `penna`, `campo` e `valore` per un dato proprio del tipo, `campi` per più dati insieme come oggetto JSON scritto in un testo.
4. I valori si scrivono all'italiana: `0,50`, `50cm`, `4,40;2`, `45°`. Un punto con `@` davanti è relativo al valore di adesso: `@0;1` lo alza di un metro.
5. Gli oggetti dei lucidi bloccati restano come sono e vengono contati nel messaggio; chi non ha il dato chiesto pure. Un valore che non va è un errore detto a parole e non cambia nulla.

## Limiti

1. I punti di una polilinea non si cambiano dal pannello (riga di sola lettura): si cambiano con `PR` e `campi`, per esempio `{"punti": [[0,0],[4,0],[4,3]]}`.
2. Non ci sono maniglie da trascinare: i quadratini sugli oggetti scelti sono quelli del nucleo, solo da vedere.
3. Il filtro per proprietà conosce colore, lunghezza, raggio e scritta. Altri dati (altezza di un testo, spessore di un muro, area) non hanno un criterio.
4. Mentre si trascina non c'è l'anteprima degli oggetti che verranno presi: si vedono solo a riquadro chiuso.
5. Un clic nel vuoto apre il riquadro a due clic, come in AutoCAD: il clic seguente lo chiude, anche se cade su un oggetto. Per selezionare quell'oggetto con un clic, prima Esc.
6. `campi` è un testo che contiene JSON, perché i tipi di parametro del registro non hanno un oggetto libero.
7. I plurali dei tipi nel conteggio nascono da una regola semplice sul titolo; un tipo con un plurale irregolare lo dichiara con il campo `plurale` della sua registrazione (campo nuovo, facoltativo, letto solo da qui).

## Punti lasciati a chi univa i rami

Chiusi con l'unione: documenti comuni aggiornati, nessuna sigla doppia, `primTocca` del nucleo usa `riqPrimTocca`. Restano qui come memoria.

1. `prove/nucleo.test.mjs`: la prova chiedeva che l'unico comando di sola lettura fosse ZOOM. È stata cambiata in "ZOOM è fra i comandi di sola lettura": una riga, riportata nel resoconto del modulo.
2. `LEGGIMI.md`, limite 1 ("Le proprietà si leggono soltanto; la selezione è a clic, senza riquadri") e la tabella dei file e delle prove vanno aggiornati; lo stesso per `docs/handoff.md`. Non sono stati toccati.
3. Sigle prese: `SE`, `FI`, `SS`, `PR`; alias `SELECT`, `RIQUADRO`, `FILTER`, `FILTRA`, `SIMILI`, `SELECTSIMILAR`, `CH`, `CAMBIA`, `PROPS`. Se un altro modulo ha registrato la stessa parola, la registrazione che arriva dopo fallisce dicendolo.
4. PROPRIETA ha un'icona e compare nella tavolozza, gruppo Modifica; FILTRO e SELEZIONA-SIMILI stanno nel gruppo `selezione`, che non ha la tavolozza: si raggiungono dal pannello, dal menu Modifica e dalla riga.
5. Contratto F1: il modulo usa i suoi `riqPesca`, `riqOggettoDentro`, `riqOggettoTocca` al posto di `oggettiNelRiquadro`. Se si vuole un solo test per tutti, il nucleo può adottare `riqPrimTocca` in `primTocca`.
