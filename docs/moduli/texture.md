# lucido - texture

Le campiture disegnate a tratti che riempiono un'area: menu, scala, texture proprie, editor. Che cosa fa, come è fatto, che cosa devono sapere gli altri moduli, limiti.

## A. Che cosa c'è

| File | Contenuto |
|---|---|
| `src/37-texture.js` | motore: controllo di una definizione, famiglie di rette, ripetizione e ritaglio, soglie, tipo `tratteggio` registrato di nuovo con i campi delle texture |
| `src/37-texture-pronte.js` | le 61 texture pronte e i 16 modelli con le misure (`TEX_MODELLI`). Tutte disegnate per l'app: nessuna viene da file di altri |
| `src/37-texture-personale.js` | texture personali, copia di sicurezza, elenco unico delle voci, file `.json` e `.pat` |
| `src/37-texture-file.js` | andata e ritorno con DXF e DWG |
| `src/67-texture-comandi.js` | comandi, provati con node |
| `src/67-texture-pannello.js` | menu delle texture (pannello `texture`), scheda con anteprima, clic destro, voci di menu |
| `src/67-texture-editor.js` | schermata `#texture` |
| `src/67-texture-voce.js` | voce `texture` della sincronizzazione |
| `src/17-texture.css`, `src/47-aiuto-texture.js` | stile e aiuti |
| `prove/texture.test.mjs`, `prove/texture-schermo.test.mjs` | prove senza browser e a schermo |

Il menu è l'elenco unico di ciò che riempie un'area: le texture, i motivi di `tratteggio` e le superfici di `superficie`. Le superfici non compaiono più nella Libreria dei blocchi; i loro preferiti e recenti passano da soli al menu.

## B. Comandi

| Comando | Sigla | Che cosa fa |
|---|---|---|
| `texture` | TX | riempie: punti dentro le aree, contorni scelti, o un contorno per punti; scala, angolo, misura, partenza, fondo, colore, penna. Una texture nuova parte con la penna da 0,05 mm, che a schermo è un segno più leggero: si cambia in Spessore, anche con quella del lucido (`penna` 0) |
| `cambiatexture` | TXC | cambia texture e modi ai tratteggi già fatti; contorno, isole e lucido restano |
| `texturecrea` | TXN | crea o ridefinisce una texture del disegno: da un modello con le misure, da una copia, da oggetti, da una definizione; la toglie se nessuno la usa |
| `editortexture` | TXE | apre l'editor: nuova, una del disegno, o la copia di una pronta |
| `aggiornatexture` | TXA | porta nel disegno la versione personale o pronta più nuova; i tratteggi che la usano si ridisegnano |
| `texturepersonali` | TXP | elenco, salva, togli, esporta (`json` o `pat`), importa |

L'assistente ha `texture`, `texturecrea` e gli altri che non aprono schermate; l'editor no. `cambiatexture` e `aggiornatexture` non stanno negli elenchi di comandi (`elenco: false`): là si usano `texture` e `proprieta`.

## C. Forma dei dati

1. La definizione (`doc.texture[NOME]`) e i campi del `tratteggio` (`texture`, `fattore`, `carta`, `partenza`, `fondo`) sono nei contratti, C1 punto 8 e C2. Un disegno che non usa texture non ha nulla di nuovo, neppure un byte.
2. **Misura**. `vera`: le misure del modulo sono metri. `carta`: sono millimetri stampati. Le due coincidono a 1:100, e `texConMisura(def, come)` passa dall'una all'altra.
3. **Partenza**: il punto del disegno da cui parte il modulo; spostando, ruotando o specchiando il tratteggio lo segue.
4. Una definizione è fatta di `oggetti` in un modulo `largo` per `alto` con `sfalso` fra le file, oppure di `righe`, le famiglie di rette di un file `.pat` o di un DXF. Con `modello` si ricordano le misure da cui è nata.
5. Le personali stanno in `lucido-texture`, con la stessa forma e la stessa unione dei blocchi personali: `{ versione: 1, blocchi: { NOME: { ... } } }`. Gli appunti, i blocchi personali e i riferimenti uniti portano con sé le texture che usano; un omonimo diverso prende un altro nome.

## D. Che cosa devono sapere gli altri moduli

1. **Disegnare**: `oggettoPrimitive` basta a tela, SVG, stampa, finestre e legende. `dipende` di un tratteggio è `scala`, e anche `texture` se ne usa una.
2. **Un campione**: `texCampione(def, oggetto)` dà la funzione che riempie un riquadro, per legende e miniature.
3. **Elenco**: `texVociPronte(doc)` e `texTrova(doc, testo)`. Una voce si indica con `texture:NOME`, `superficie:id` o `motivo:nome`.
4. **Un comando che copia oggetti da un disegno a un altro** porta le definizioni con `texUsate` e `texAccogli`.
5. **Texture pronte nuove**: una riga in `37-texture-pronte.js`. La prova controlla da sé che famiglie di rette e modulo ripetuto diano lo stesso disegno.

## E. Prestazioni

1. Le texture di soli segmenti dritti si disegnano come famiglie di rette tagliate sul contorno, archi e isole compresi: il costo segue i tratti che si vedono, non i moduli.
2. Se i tratti sarebbero in media più vicini di 0,20 mm sulla carta, o più di 30.000 in un'area, si disegna la sola tinta. Lo dicono il comando, la scheda e Proprietà.
3. Sullo schermo, una texture con più di 1.500 tratti che cadrebbero uno sull'altro si vede come tinta finché non ci si avvicina. Stampa ed esportazioni non cambiano.

## F. Formati

1. **DXF e DWG**: una texture di segmenti dritti è un HATCH con le sue righe (`LUCIDO_TV_NOME` con la misura vera, `LUCIDO_TC_NOME` con quella sulla carta) e riaperta torna lei. Con curve, o con tratti che non formano famiglie di rette, si scrive a linee e archi sciolti e il rapporto lo dice. I motivi di altri programmi entrano come texture del disegno.
2. **.pat**: si leggono tutti i motivi del file; le righe che non vanno sono dette una per una con il loro numero. Si scrivono le texture di soli segmenti dritti.

## G. Limiti

1. Un disegno con texture aperto con la 0.6 si legge e si risalva senza perdite, ma là i tratteggi si vedono come righe semplici; spostandoli o specchiandoli con la 0.6 la partenza non si sposta. Per questo `VERSIONE_DOC` resta 2.
2. Il fondo tenue non si scrive in DXF e DWG. Un fondo pieno si scrive come secondo HATCH: riletti, sono due tratteggi.
3. Un file `.pat` non dichiara le unità: si legge in millimetri sulla carta, o in pollici se le misure sono molto piccole. Se non torna, si cambia la scala.
4. Con un modulo nato da righe (`.pat`, DXF) l'editor cambia nome, categoria e misura, non il disegno.
5. Nell'editor non ci sono testi, ellissi né figure piene: solo linee, spezzate, cerchi, archi e punti. Una texture ha un solo inchiostro, più il fondo.
6. Un cubetto o un ciottolo tagliato dal contorno resta tagliato: non si sceglie quali pezzi tenere interi.
7. Su tablet e telefono le texture si guardano; menu ed editor sono del computer.
