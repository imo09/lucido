# Modulo 3 - formati DXF e DWG, esportazioni, stampa

File del modulo: `src/14-formati.css`, `src/35-dxf.js`, `src/35-dwg.js`, `src/35-esporta.js`, `src/44-formati.js`, `src/65-formati.js`, `lib/libredwg/`, `strumenti/libredwg/`, `prove/formati.test.mjs`, `prove/formati-schermo.test.mjs`, `prove/esempi/`.

## A. Che cosa fa

1. **DXF, scritto da noi** (`35-dxf.js`, senza librerie). Legge i DXF in testo da R12 a 2018; scrive in formato AutoCAD 2004 (sigla AC1018), in metri, con le sezioni e le tabelle che AutoCAD pretende: testata, classi, tabelle (viste, tipi di linea, lucidi, stili, applicazioni, stili di quota, registri dei blocchi), blocchi, oggetti, dizionari, una maniglia per ogni voce.
2. **DWG con LibreDWG** (`35-dwg.js`, `lib/libredwg/`). LibreDWG, compilata in WebAssembly, traduce fra DWG e DXF; il DXF passa dal nostro lettore e dal nostro scrittore. Legge i DWG da R13 a 2018, scrive in formato 2000. Un DWG si apre sempre in copia.
3. **SVG e PNG** (`35-esporta.js`, `65-formati.js`): tutto il disegno o ciò che si vede. `espImmagine(doc, { zona, largo })` dà il disegno in PNG a una misura data, per chi deve "vederlo" (l'assistente).
4. **Stampa**: sta nel modulo delle tavole (`65-tavole-stampa.js`, `docs/moduli/tavole.md`). Finestra con foglio (da A4 ad A0), orientamento, scala (1:50, 1:100, 1:200, Adatta), che cosa stampare, colori; con le tavole, una o più in un documento solo. Il foglio è un SVG in millimetri veri; la stampa è quella del browser, da cui si salva anche in PDF.
5. **Comandi**: `IMPORTA` (sigla IMP), `ESPORTA` (ESP), `STAMPA` (anche Ctrl+P), nei tre modi. Voci nel menu File: Importa DXF o DWG, Esporta in DXF, in DWG, in SVG, in PNG, Stampa.

## B. Dal DXF al disegno

| Nel file | Nel disegno |
|---|---|
| LINE, CIRCLE, ARC | `linea`, `cerchio`, `arco` |
| LWPOLYLINE, POLYLINE con i VERTEX | `polilinea`. Se ha archi (bulge) si divide in tratti dritti (`linea`, `polilinea`) e in `arco`: la forma è esatta, l'oggetto non è più uno solo |
| ELLIPSE, SPLINE | `polilinea` approssimata (un punto ogni 5 gradi; la spline dai punti di controllo e dai nodi) |
| TEXT, ATTRIB | `testo`, con allineamento a sinistra, al centro, a destra |
| MTEXT | un `testo` per riga, senza i codici di formato; non va a capo da solo sulla larghezza |
| INSERT e BLOCK | `inserimento` e `doc.blocchi`. Un inserimento specchiato o con scale diverse sui due assi diventa oggetti sciolti. Le serie (righe e colonne) diventano tanti inserimenti |
| DIMENSION lineare e allineata | `quota`, se il tipo è registrato e la quota è orizzontale, verticale o allineata; altrimenti il suo disegno (linee e testo), preso dal blocco della quota |
| HATCH, SOLID | `tratteggio` (pieno, linee, incrociato) dal contorno esterno; senza il tipo registrato, il contorno come `polilinea` chiusa |
| LEADER | `polilinea` |
| LAYER | lucido: colore, tipo di linea, penna, spento o congelato (non visibile), bloccato |
| colore numero (ACI) | inchiostro quando corrisponde (1 rosso, 2 giallo, 3 verde, 4 acqua, 5 blu, 6 magenta, 7 nero, 8 grigio, 9 piombo, 30 arancio, 32 marrone, 150 azzurro), altrimenti il suo valore `#rrggbb` |
| colore vero (420) | `#rrggbb` |
| $INSUNITS | pollici, piedi, millimetri, centimetri, decimetri, metri, chilometri diventano metri. Senza unità dichiarate: metri, e l'avviso lo dice. Si possono imporre con `IMP` (Auto, M, Cm, Mm) |

Ciò che non si riconosce si conta per tipo e si dice: "3 oggetti non letti: 2 MULTILEADER, 1 IMAGE". A parte si dicono: polilinee divise, curve approssimate, blocchi aperti, quote lette come disegno, isole dei tratteggi, oggetti dello spazio carta, oggetti invisibili, riferimenti esterni (xref) non caricati, tipi di linea non riconosciuti. Gli avvisi vanno nella storia dei comandi; se qualcosa è rimasto fuori compare anche una finestra con l'elenco.

I tipi `quota` e `tratteggio` sono del modulo 1: questo modulo usa solo la forma del contratto (C2) e guarda al momento della lettura se il tipo è registrato. Un oggetto che il suo tipo rifiuta non fa fallire il file: viene contato fra i non letti.

In scrittura: `linea`, `polilinea`, `cerchio`, `arco`, `testo`, `inserimento`, `quota` (DIMENSION con il suo blocco di disegno), `tratteggio` (HATCH). Ogni altro tipo registrato (muro, porta, finestra) esce come il suo disegno: linee, archi, cerchi, testi. Le primitive con `tipoLinea: 'nessuna'` (la campitura dei muri) non lasciano contorno: in SVG e in stampa resta solo il riempimento, in DXF si scrive solo un riempimento pieno. Un tipo non registrato si conta fra i non scritti. I sottofondi non si scrivono.

## C. DWG: come è fatto

1. `lib/libredwg/libredwg.wasm` (circa 11,5 MB, circa 2,5 MB compressi dal server) e `libredwg.js` sono LibreDWG 0.13.3 compilata con Emscripten. `dwg-lavoratore.js` è il Web Worker che la carica.
2. La pagina non carica nulla finché non si apre o si salva un DWG (una prova lo controlla). Alla prima richiesta crea il lavoratore; il lavoratore carica libreria e wasm, converte e, dopo il primo uso, mette i tre file nella memoria dell'app (quella del service worker): da lì in poi il DWG funziona senza rete. **Senza rete al primo uso il DWG non si apre**, e l'app lo dice. A ogni versione nuova dell'app la memoria riparte vuota: serve di nuovo la rete una volta.
3. Lettura: DWG, poi DXF in memoria (funzione `dwg_write_dxf` di LibreDWG), poi `dxfLeggi`. Scrittura: `dxfScrivi` nel formato 2000 e nel dialetto che LibreDWG legge (`perLibreDWG`), poi `dxf_read_file` e `dwg_write_file` di LibreDWG.
4. Dopo ogni scrittura il DWG viene riletto e gli oggetti contati tipo per tipo: se ne manca qualcuno l'avviso lo dice e consiglia il DXF.
5. Messaggi: versione del file letta ("File DWG di AutoCAD 2013"), "Letto con LibreDWG 0.13.3: la conversione può perdere qualcosa. Lavori su una copia, il file originale resta com'è", oggetti non letti, e in scrittura "DWG in formato 2000; verifica il file in AutoCAD prima di consegnarlo".
6. Il disegno importato ricorda da dove viene (`doc.origine`: formato, nome del file, versione). Esportando in DWG un disegno nato da un DWG con lo stesso nome, il file si chiama `nome (lucido).dwg`: l'originale non si sovrascrive nemmeno per sbaglio nella cartella degli scaricati.

### Correzioni a LibreDWG

La versione 0.13.3 perde dati quando importa un DXF per scriverlo in DWG, ed è lenta a farlo. Quattro correzioni a `src/in_dxf.c`, in `strumenti/libredwg/correzioni.patch`:

1. testi: i bit che dicono "campo assente" erano messi al contrario, e ogni TEXT perdeva rotazione e allineamento;
2. quote: il nome del blocco di disegno della quota non veniva mai collegato;
3. lucidi: penna, blocco e spegnimento non arrivavano nel DWG;
4. velocità: per ogni carattere di ogni testo veniva misurato tutto il resto del file; un disegno di 10000 linee chiedeva mezzo minuto, ora meno di un secondo.

Inoltre lo scrittore DXF, quando lavora per LibreDWG, omette la sezione delle classi (vuota non la accetta) e scrive l'angolo delle quote ruotate dopo il segno `AcDbRotatedDimension` (prima lo prende per un altro campo). Le correzioni andrebbero proposte al progetto LibreDWG: punto aperto.

### Rifare la compilazione

`bash strumenti/libredwg/compila.sh [cartella di lavoro]`. Servono bash, git, curl, tar con xz, make, patch, python3, circa 2 GB liberi e una decina di minuti. I passi che lo script esegue:

1. scarica e attiva Emscripten: `git clone` di `emscripten-core/emsdk`, `./emsdk install latest`, `./emsdk activate latest` (qui: Emscripten 7.0.5);
2. scarica `libredwg-0.13.3.tar.xz` dalle versioni pubblicate di `LibreDWG/libredwg` su GitHub e lo apre (il pacchetto ha già lo script `configure`);
3. applica `correzioni.patch`;
4. `emconfigure ../libredwg-0.13.3/configure --disable-shared --disable-bindings --disable-python --disable-trace --enable-release --disable-werror CFLAGS="-O2"`, poi `emmake make -C src -j4`: nasce `libredwg.a`, con la scrittura compresa;
5. `emcc -O2` compila il ponte `strumenti/libredwg/lucido_dwg.c` con la libreria: `-sMODULARIZE=1 -sEXPORT_NAME=LibreDWG -sENVIRONMENT=web,worker,node -sALLOW_MEMORY_GROWTH=1 -sINITIAL_MEMORY=67108864 -sSTACK_SIZE=5242880 -sFORCE_FILESYSTEM=1 -sEXPORTED_RUNTIME_METHODS=FS,ccall,UTF8ToString`;
6. copia `libredwg.js`, `libredwg.wasm` e la licenza `COPYING` in `lib/libredwg/`.

Il pacchetto npm già compilato `@mlightcad/libredwg-web` (GPL-3.0, 7,9 MB di wasm) è stato provato e scartato: espone solo la lettura.

### Con che cosa è stato provato

1. File scritti dall'app, andata e ritorno per DXF e DWG (prove automatiche).
2. I 30 DWG di esempio dei sorgenti di LibreDWG (`test/test-data/*.dwg` e `test/test-data/2000/*.dwg`, versioni R13, R14, 2000, 2004, 2007, 2010, 2013, 2018): si aprono tutti. Non stanno nella repo perché la loro licenza non è chiara; si riprovano con `DWG_ESEMPI=/cartella node --test prove/formati.test.mjs`.
3. I DXF scritti dall'app sono stati controllati con la verifica di ezdxf 1.4.5 (nessun errore) e riletti da LibreDWG. **Nessuna prova con AutoCAD vero**: va fatta prima dell'uso (punto aperto).

## D. Regola di sicurezza della pagina (H7)

In `src/00-pagina.html` la riga della regola ha due aggiunte: `'wasm-unsafe-eval'` in `script-src` (WebAssembly sì, `eval` no) e `connect-src 'self'` (il lavoratore legge il file wasm dalla cartella dell'app). `worker-src 'self'` c'era già. `prove/regole.test.mjs` controlla le due aggiunte e che non ce ne siano altre.

## E. Per gli altri moduli

| Che cosa | Come |
|---|---|
| leggere un DXF o un DWG | `formatoLeggi(nomeFile, contenuto)` come per ogni formato; con più dettagli `dxfLeggi(contenuto, { unita })` e `dwgLeggi(buffer, { unita })`, che danno `{ doc, avvisi, rapporto }` |
| scrivere | `formatoScrivi('dxf' o 'dwg', doc)`; con gli avvisi `dxfScrivi(doc)` che dà `{ testo, avvisi }` e `dwgScrivi(doc)` che dà `{ dati, avvisi, rapporto }` |
| un'immagine del disegno | `espImmagine(doc, { zona, largo, alto, griglia, vista })` dà `{ dati, mime, largo, alto, zona, pixelPerMetro }`: PNG in base64, reso come sulla tela (tema di adesso, sottofondi compresi). `zona` è `'estensioni'`, `'vista'` o `{ x1, y1, x2, y2 }`. Il punto `[x, y]` sta nel pixel `[(x - zona.x1) * pixelPerMetro, (zona.y2 - y) * pixelPerMetro]` |
| un SVG | `espSvg(doc, { zona, colori, fondo, largoPx })` dà `{ svg, zona, oggetti, avvisi }`; funziona anche senza pagina |
| stampare | `faiComando('stampa', { foglio, orientamento, scala, zona, tavole, colori })`, oppure `stampaFinestra({ tavole })` |
| provare il DWG senza browser | `dwgUsa((fai, dati) => esito)`: vedi `conDwg` in `prove/formati.test.mjs` |

Un modulo che ha un'altra libreria in `lib/` e vuole provarla a schermo può copiare `libreriaNelBanco` da `prove/formati-schermo.test.mjs`: il banco non copia `lib/`.

## F. Limiti e punti aperti

1. **AutoCAD vero**: DXF e DWG scritti dall'app non sono stati aperti con AutoCAD. Va fatto con i file dell'autore prima dell'uso.
2. **Perdite di LibreDWG in lettura**: ciò che LibreDWG non traduce in DXF non arriva al nostro lettore e non può essere contato (per esempio le eliche). L'avviso generale lo dice; il codice di errore di LibreDWG, quando c'è, viene mostrato.
3. **DWG in scrittura**: solo formato 2000; i colori veri diventano il più vicino dei 255 di AutoCAD (l'avviso lo dice). La scrittura di LibreDWG da DXF è la sua parte più giovane: per consegne importanti il DXF resta la via più sicura.
4. **Polilinee con archi**: entrano divise in tratti e archi. Il tipo `polilinea` del contratto non ha archi; se un giorno li avrà, il lettore va aggiornato.
5. **Tratteggi**: un contorno solo per oggetto, le isole restano fuori; i motivi di AutoCAD diventano linee o incrociato con passo e angolo della prima linea del motivo.
6. **Testi**: un carattere solo; i testi lunghi non vanno a capo sulla larghezza; fattore di larghezza e inclinazione non si leggono.
7. **Non si leggono**: punti, solidi e superfici in tre dimensioni, immagini, tabelle, multilinee, richiami multipli, tolleranze, spazio carta e finestre, attributi non ancora compilati (ATTDEF), DXF binari. Gli xref sono dichiarati ma non caricati: vanno collegati come sottofondi (modulo 7).
8. **Tavole**: in DXF e DWG va il Modello intero, senza tavole, finestre né cartigli; una tavola esce in SVG e in stampa. I sottofondi si stampano solo nelle finestre che li mostrano e non entrano in SVG; entrano nel PNG.
9. **Stampa del browser**: scala e margini della finestra del browser non si possono imporre dalla pagina: vanno lasciati al 100% e su "Nessuno" (è scritto nella Guida). Provato con Chromium: una pagina della misura giusta.
10. **Peso**: 11,5 MB di wasm nella repo. Con l'ottimizzazione per la misura (`-Os`) scende solo a 10,7 MB: lasciata `-O2`.
11. **Service worker**: i file di `lib/libredwg/` non stanno nell'elenco `FILE` (peserebbero sull'installazione di tutti): entrano nella memoria dopo il primo uso.
12. **Unione con gli altri moduli**: fatta. La riga della regola di sicurezza somma le aggiunte dei moduli 3, 5 e 7 (contratti, H7 punto 8); le prove usano i tipi `quota` e `tratteggio` veri del modulo 1; `guarda` dell'assistente usa `espImmagine`. Il modulo 7 ha anche fatto copiare `lib/` al banco delle prove: dopo l'unione `libreriaNelBanco` in `prove/formati-schermo.test.mjs` diventa superflua (non fa danni: copia di nuovo la stessa cartella).
13. **File comuni toccati**: la riga della regola di sicurezza in `src/00-pagina.html`, la prova della regola in `prove/regole.test.mjs`, e in `prove/lavoro-schermo.test.mjs` l'esempio di formato non riconosciuto (era `pianta.dwg`, ora che il DWG si legge è `pianta.xyz`). `LEGGIMI.md` e `docs/progetto.md` sono stati aggiornati con l'unione.
