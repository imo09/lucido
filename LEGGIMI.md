# lucido

Disegno tecnico in due dimensioni per l'edilizia, a mano e con un assistente. Un'app web di **nautargo**, nata dal guscio di fabbrica 0.5: ne conserva la dotazione minima (le Regole da R1 a R11 delle linee guida), con le deroghe scritte in `docs/progetto.md`.

Licenza: GPL-3.0 (file `LICENSE`). La scelta viene dal formato DWG, che l'app legge e scrive con LibreDWG, libreria con la stessa licenza.

1. **Costruire**: `node build.mjs`. Nascono `index.html`, `sw.js` e `manifest.webmanifest`. Serve Node 20.11 o più recente, nient'altro.
2. **Guardare**: dalla cartella, `python3 -m http.server 8000`, poi `http://localhost:8000`.
3. **Provare**: `node prove/tutte.mjs` (vedi "Prove").
4. **Pubblicare**: `index.html`, `sw.js`, `manifest.webmanifest`, la cartella `icone/`, la cartella `skill/` e la cartella `lib/` (lettore di PDF e convertitore DWG, caricati solo quando servono). Con la skill anche main è pubblicato: chi la usa scarica quel ramo. Ogni volta: cambia la versione in `versione.json` (l'unico punto in cui nome e versione si scrivono a mano), rifai la build, rifai le prove. Su un indirizzo tutto suo, cioè un sottodominio: l'archivio del browser vale per tutto l'indirizzo.

## Documenti

| File | Che cosa dice |
|---|---|
| `docs/progetto.md` | perimetro, scelte, deroghe a fabbrica, tappe, punti aperti |
| `docs/contratti.md` | il patto fra i pezzi: forma del documento, comandi, transazioni e proposte, registri dell'interfaccia, formati, intervalli dei file per ogni modulo |
| `docs/moduli/*.md` | un file per modulo: che cosa fa, come è fatto, limiti e punti aperti (`disegno`, `selezione`, `formati`, `guida`, `assistente`, `libreria`, `riferimenti`, `maniglie`, `legende`, `abaco`, `elenco`, `tavole`, `sincronizza`, `disposizione`, `revisione`, `affidabilita`, `geometria`, `texture`, `skill`) |
| `docs/piano.md` | i blocchi di lavoro, in ordine, con le scelte già prese per ognuno |
| `docs/piattaforma.md` | dal disegno al modello: idee, decisioni e blocchi per accesso da una chat, 3D, regole, costi e tempi |
| `docs/importazione-comandi.md` | analisi e scelte per importare un elenco di comandi (blocco E) |
| `docs/marchio/` | il marchio su scuro, su chiaro e a un colore |
| `docs/consegna-manuali.md` `docs/misure/` | che cosa cercare nei manuali per regole e altezze, con le tabelle da riempire |
| `docs/bozze/` | bozze dei blocchi che restano (Z, N, N2, Z2, verifica termica): pagina da guardare, dati veri dal motore, scelte da prendere |
| `docs/handoff.md` | lo stato del lavoro, versione per versione |
| `CLAUDE.md` | istruzioni brevi per chi riprende il lavoro: che cosa leggere, comandi, vincoli |

## Come si usa, in breve

1. **Riga di comando**: la sigla e Invio. `L` linea, `PL` polilinea, `C` cerchio, `A` arco, `REC` rettangolo, `H` tratteggio, `T` testo, `DIM` quota, `MU` muro, `PO` porta, `FIN` finestra, `I` inserisci un blocco, `M` sposta, `CO` copia, `RO` ruota, `MI` specchia, `SC` scala, `O` offset, `TR` taglia, `EX` estendi, `F` raccorda, `X` esplodi, `E` cancella, `U` annulla, `RIP` ripeti, `Z` zoom, `LA` lucido, `TV` tavola, `DI` misura, `AR` area, `VA` vani, `SF` sottofondo, `IMP` importa, `ESP` esporta, `STAMPA`, `ASS` assistente, `GU` guida. L'elenco completo è nell'app: menu Aiuto, Catalogo dei comandi (`CMD`). Un punto si scrive `4,40;2`, relativo `@1,50;0`, polare `@3<45`. Più risposte sulla stessa riga: `L 0;0 4,40;0 @0;3` e Invio.
2. **Mouse**: clic per i punti e per selezionare; trascinando da un punto vuoto, un riquadro a finestra (da sinistra a destra: solo ciò che sta tutto dentro) o a interseca (da destra a sinistra: tutto ciò che tocca); rotella per ingrandire sul cursore, tasto centrale o barra spaziatrice per trascinare, tasto destro per confermare. Fermando il cursore su un pulsante compare la scheda con nome, sigla e rimando alla Guida.
3. **Tastiera**: Invio o Spazio confermano e ripetono l'ultimo comando, Esc interrompe, Canc cancella la selezione, Ctrl+Z e Ctrl+Y, Ctrl+P stampa, F1 Guida, Maiusc+F1 scorciatoie, F3 aggancio, F7 griglia, F8 orto, F9 snap, F10 polare.
4. **Disegni**: menu File. Stanno nel browser e si salvano da soli; "Scarica il disegno" li porta in un file `.lucido`, "Scarica con allegati" porta anche i file dei sottofondi, le Impostazioni fanno la copia di sicurezza di tutti. DXF e DWG si importano e si esportano dal menu File; un DWG si lavora sempre in copia.
5. **Assistente**: facoltativo e spento in partenza. La chiave la inserisce chi usa l'app, nelle Impostazioni, sezione Assistente, dove i sei passi sono scritti uno per uno; gli stessi passi sono nella Guida, voce "Chiave dell'assistente".
6. **Tavole**: un clic su una finestra del foglio la sceglie e accanto compare la sua barra, con scala, Adatta, blocco, Entra; doppio clic per disegnarci dentro.
7. **Abaco** (`ABA`): la tabella di porte, finestre, muri, pilastri, scale, sanitari e arredi usati nel disegno, con figura quotata, codice, misure e quantità; si aggiorna da sola e si esporta in CSV per Excel (`ABE`). `TP` Ricava dà i codici P01, F01, M01.
8. **Nodi** (`NOD`): un nodo costruttivo con le stratigrafie scelte; se una tipologia del disegno cambia, il nodo si rifà.

## Cosa c'è dentro

| File | Cosa contiene |
|---|---|
| `versione.json` | nome, versione, descrizione |
| `marchio.json` | il marchio, disegnato solo qui; `node strumenti/marchio.mjs` rifà le icone |
| `build.mjs` | unisce i sorgenti e sostituisce i segnaposto |
| `src/00-pagina.html` | scheletro, barra, schermata di avvio, codice che gira prima del primo disegno |
| `src/10-stile.css` `11-stile-lavoro.css` | caratteri, temi a ruoli, componenti; area di lavoro |
| `src/12` - `19` (css) | stile dei moduli: selezione, formati, Guida, assistente, libreria, riferimenti |
| `src/20-formati.js` | numeri, misure, plurali, ora |
| `src/21-geometria.js` | punti, riquadri, segmenti, archi, matrici, primitive |
| `src/22-documento.js` | forma del disegno, tipi di oggetto, sottofondi, domande a oggetti e documento |
| `src/23-transazioni.js` | operazioni, transazioni, registro di annulla e ripeti, proposte |
| `src/24-selezione.js` | l'insieme degli oggetti scelti |
| `src/25-comandi.js` | registro dei comandi, parametri, esecuzione in un colpo, comandi guidati, descrizioni per Guida e assistente |
| `src/26-coordinate.js` | lettura e scrittura dei punti |
| `src/27-formati-file.js` | convertitori di formato e formato proprio |
| `src/28-vista.js` | dal disegno allo schermo, zoom, fogli delle tavole |
| `src/29-lavoro.js` | un disegno aperto; notizie fra i pezzi |
| `src/30-archivio.js` | preferenze in localStorage, copia di sicurezza |
| `src/31-magazzino.js` | disegni e allegati in IndexedDB |
| `src/32-disegno.js` `33-modifica.js` `33-agganci.js` | modulo 1, motori: archi, quota, tratteggio, offset, taglia, estendi, raccorda, esplodi, punti notevoli e guida polare |
| `src/34-filtro.js` | modulo 2, motore: test dei riquadri, filtro, righe e scrittura delle proprietà |
| `src/35-dxf.js` `35-dwg.js` `35-esporta.js` | modulo 3, motori: lettore e scrittore DXF, ponte con LibreDWG, SVG e foglio di stampa |
| `src/36-riferimenti.js` | modulo 7, motore: contenuti letti, scala e allineamento, disegni collegati, tracciati dei PDF, pacco con allegati |
| `src/37-edilizia.js` `37-libreria.js` | modulo 6, motori: muri, porte, finestre, vani; catalogo dei blocchi pronti |
| `src/38-assistente.js` | modulo 5, motore: richiesta al servizio, strumenti generati dal registro, ciclo, proposta |
| `src/40-aiuto.js` | unica fonte di testo per "i" e Guida |
| `src/42` - `48` | testi di aiuto dei moduli; `45-aiuto-guida.js` e `45b-guida-indice.js` sono capitoli, indice e ricerca della Guida |
| `src/50-interfaccia.js` `52-icone.js` | avviso, striscia, "i", segmenti, interruttore, sezione, finestra; icone |
| `src/53-file-corte.js` | le scelte di un pannello su una riga sola, con il più che apre le altre |
| `src/54-registri.js` | pannelli, menu, pulsanti, interruttori, scorciatoie, schermate, sezioni delle Impostazioni, gesti sul disegno |
| `src/55-stato.js` | preferenze e disegno aperto in memoria, salvataggio con esito, schede aperte insieme, computer o tablet o telefono |
| `src/56-area.js` | le tele: resa, griglia, mirino, puntatore, SNAP e ORTO |
| `src/57-riga.js` | riga di comando e tastiera |
| `src/58-pannelli.js` | pannelli Lucidi e Proprietà, menu a comparsa |
| `src/59-lavoro.js` | area di lavoro: barra, tavolozza, linguette, barra di stato, striscia della proposta, voci dei menu |
| `src/60-comandi-base.js` | LINEA, CERCHIO, CANCELLA, ANNULLA, RIPETI, ZOOM, LUCIDO, TAVOLA |
| `src/61-disegni.js` | elenco dei disegni, file |
| `src/62-disegno.js` `63-modifica.js` `63-interroga.js` `63-agganci.js` | modulo 1: comandi di disegno, di modifica, MISURA e AREA; agganci e polare a schermo |
| `src/64-filtro-comandi.js` `64-riquadri.js` `64-proprieta.js` | modulo 2: SELEZIONA, FILTRO, SELEZIONA-SIMILI, PROPRIETA; riquadri con il mouse; pannello Proprietà |
| `src/65-formati.js` | modulo 3: IMPORTA, ESPORTA, STAMPA, voci del menu File, finestra della stampa, immagine del disegno |
| `src/66-guida.js` `66-scorciatoie.js` `66-suggerimenti.js` | modulo 4: Guida completa, catalogo dei comandi, finestra delle scorciatoie, scheda al passaggio |
| `src/37-libreria-*.js` `37-tipologie.js` `37-dettagli.js` `37-scale.js` | modulo 6, libreria arricchita: fonti, materiali, stratigrafie, nodi, ambienti tipo, persone, simboli, regole; strati dei muri; scale e rampe (`docs/moduli/libreria.md`, sezione G) |
| `src/67-tipologie-comandi.js` `67-scale-comandi.js` `67-libreria-consulta.js` | TIPOLOGIA, SCALAGRADINI, RAMPA, LIBRERIA, REGOLE |
| `src/67-edilizia-comandi.js` `67-libreria-pannello.js` | modulo 6: MURO, PORTA, FINESTRA, APRIMURO, VANI, INSERISCI, BLOCCO; pannello Libreria |
| `src/38-arredi*.js` | oggetti della libreria in tre dimensioni: altezze, forme per famiglia, solidi per viste, 3D e IFC (`docs/moduli/viste.md`) |
| `src/37-controlli-*.js` `67-controlli-*.js` | regole di progetto come controlli sulla pianta: comando CT e pannello (`docs/moduli/controlli.md`) |
| `src/37-modello-*.js` `67-modello-*.js` | modello dell'edificio: piani, solai, tetti, travi, vani, descrizione (`docs/moduli/modello.md`) |
| `src/37-viste-*.js` `67-viste-*.js` | sezioni, prospetti, assonometrie, cubo di navigazione, vista 3D, IFC (`docs/moduli/viste.md`) |
| `src/68-assistente.js` | modulo 5: pannello, allegati, sezione delle Impostazioni con la chiave |
| `src/69-riferimenti-comandi.js` `69-riferimenti-schermo.js` | modulo 7: i comandi SF, lettura dei file, lettore di PDF a richiesta, resa, pannello Sottofondi |
| `src/70-impostazioni.js` | Impostazioni, esporta e importa |
| `src/80-aggiornamento.js` `90-avvio.js` | service worker e versione nuova; percorsi, recupero, partenza |
| `src/servizio/` | service worker e manifest, copiati dalla build |
| `motore/` | il motore usato da terminale, con node: `node motore/lucido.mjs` |
| `skill/` | la skill per una chat e il suo pacchetto, fatto dalla build |
| `.github/workflows/prove.yml` | le prove automatiche su GitHub |
| `font/` `icone/` | caratteri (licenza OFL) e icone |
| `lib/pdfjs/` | lettore di PDF (pdf.js, Apache 2.0), con licenza e provenienza |
| `lib/libredwg/` | LibreDWG compilata in WebAssembly (GPL-3.0) e il suo lavoratore |
| `lib/three/` | three.js (MIT) per la vista 3D, con licenza e provenienza |
| `strumenti/libredwg/` | come rifare la compilazione di LibreDWG, con le correzioni applicate |
| `strumenti/misura.mjs` `strumenti/caratteri.mjs` | tempi su disegni grandi; larghezze delle lettere per l'ingombro dei testi |
| `prove/` | prove automatiche |

La mappa degli intervalli è in `docs/contratti.md`, sezione B, con i moduli venuti dopo i primi sette (disposizione, maniglie, legende, elenco di comandi, tavole, sincronizzazione, revisione, affidabilità, texture): i file di ognuno sono elencati nel suo documento in `docs/moduli/`.

## Come è scritto

1. JavaScript semplice, senza librerie. I file di `src/` sono script comuni: la build li mette in fila, in ordine di nome, in un'unica pagina. Un file può usare ciò che è definito in qualsiasi altro file.
2. Il disegno si cambia solo con le transazioni, e ogni cosa che lo cambia è un comando del registro. Le parti della schermata si aggiornano da sole quando arriva la loro notizia.
3. Dopo una modifica alle preferenze si chiamano `salva()` e `disegna()`.
4. I segnaposto `{{NOME}}`, `{{VERSIONE}}`, `{{DESCRIZIONE}}` si possono usare in qualsiasi file di `src/`: li sostituisce la build.
5. Ogni colore è una variabile a ruolo: nel codice e nello stile non si scrivono colori a mano. Una prova lo controlla.
6. Le notizie brevi passano da `avviso()`, i guasti che riguardano i dati da `striscia()`, le scelte da `finestra()`.
7. Nessuna risorsa arriva dalla rete. La pagina dichiara una regola di sicurezza (CSP) che lascia eseguire il codice messo dalla build e, dalla cartella dell'app, le due librerie di `lib/`. L'unica destinazione esterna è il servizio dell'assistente, e solo con la chiave salvata e l'assistente acceso.

## Prove

`node prove/tutte.mjs` rifà la build ed esegue tutti i file `prove/*.test.mjs`, divisi in parti che girano insieme (al massimo quattro; `PARTI=1` le mette in fila). Di ogni parte scrive l'esito, e di quelle con errori tutto il testo.

| File | Cosa controlla |
|---|---|
| `nucleo.test.mjs` | misure e coordinate, geometria, documento, tipi, blocchi, sottofondi, transazioni, proposte, selezione, comandi nei tre modi, formati, vista |
| `magazzino.test.mjs` | disegni e allegati in archivio: salva, rileggi, guasti, disegni che non si leggono |
| `motore.test.mjs` | dotazione: formati, archivio delle preferenze, copia di sicurezza, patto sui dati, testi di aiuto di "i" e comandi |
| `contrasti.test.mjs` | le coppie colore-fondo dichiarate, nei due temi: 4,50 per i testi, 3,00 per segni, contorni e inchiostri; nessun colore fuori dai ruoli |
| `regole.test.mjs` | lineette e punto mediano, nome dello studio, versione in un solo punto, niente dalla rete, nomi globali unici, nomi dei file, licenza |
| `schermo.test.mjs` | dotazione in un browser vero, a 320, 360, 390 e 1280 px, in chiaro e scuro: avvio, barra, Impostazioni, "i" e Guida, temi, avvisi, salvataggio, copia di sicurezza, due schede, dati illeggibili, senza rete, versione nuova |
| `lavoro-schermo.test.mjs` | area di lavoro a 1440 x 900: riga di comando, mouse, tastiera, lucidi, selezione, proposta, vista, disegni, file, salvataggio che non riesce, due schede, tavole, tablet e telefono, registri dell'interfaccia |
| `disegno.test.mjs` `disegno-schermo.test.mjs` | modulo 1: motori, ogni comando nei tre modi, agganci e polare con il loro segno, misure al tocco |
| `selezione.test.mjs` `selezione-schermo.test.mjs` | modulo 2: test dei riquadri, filtro, proprietà; riquadri con il mouse, pannello |
| `viste.test.mjs` `viste-schermo.test.mjs` | solidi, linee nascoste, sezioni, prospetti, IFC; cubo di navigazione e vista 3D |
| `formati.test.mjs` `formati-schermo.test.mjs` | modulo 3: DXF letto e scritto, DWG con LibreDWG, SVG, PNG, stampa; file di esempio in `prove/esempi/` |
| `guida.test.mjs` `guida-schermo.test.mjs` | modulo 4: capitoli, ricerca, catalogo, suggerimenti, scorciatoie |
| `assistente.test.mjs` `assistente-schermo.test.mjs` | modulo 5, con il servizio finto di `assistente-banco.mjs`: richiesta, flusso, strumenti, proposta, chiave, allegati, tablet e telefono |
| `libreria.test.mjs` `libreria-schermo.test.mjs` | modulo 6: muri, aperture, vani, blocchi, pannello Libreria |
| `riferimenti.test.mjs` `riferimenti-schermo.test.mjs` | modulo 7: immagini, PDF veri letti con il lettore, disegni collegati, pacco con allegati (`riferimenti-pdf.mjs` scrive il PDF di prova) |
| `libreria-indice.test.mjs` `tipologie.test.mjs` `scale.test.mjs` | fonti, filtri e regole; strati dei muri; scale e rampe |
| `controlli.test.mjs` `controlli-schermo.test.mjs` | regole provate su ambienti tipo, piante con difetti e casa d'esempio; pannello Controlli |
| `arredi.test.mjs` `arredi-schermo.test.mjs` | altezze uguali alla tabella, ingombro uguale alla pianta, poche linee, solidi chiusi, sezioni, IFC, 3D |
| `icone-schermo.test.mjs` | un'icona per ogni comando e voce di menu; nessuna scheda sopra un menu aperto |
| `motore-terminale.test.mjs` | il motore da terminale e il pacchetto della skill |
| `insieme.test.mjs` | i moduli insieme, senza browser: andata e ritorno in DXF di muri, porta, quota, tratteggio e blocco di libreria; il DXF collegato come riferimento; nessuna parola di due comandi; strumenti per l'assistente da tutti i moduli |
| `insieme-schermo.test.mjs` | una seduta intera a schermo: muri, porta, blocco, quota, riquadri e filtro, sposta e annulla, Guida da un suggerimento, immagine sotto il disegno in scala, proposta dell'assistente accettata in un passo, DXF esportato, reimportato e collegato, ricarica |
| `banco.mjs`, `carica.mjs` | aiuti comuni delle prove, da usare anche nelle prove dei moduli (contratti, sezione L) |

Le prove a schermo usano Playwright e Chromium, che non fanno parte dell'app. Se node non li trova da solo si indicano così: `PLAYWRIGHT=/percorso/playwright/index.mjs CHROME=/percorso/chrome node prove/tutte.mjs`. Senza Playwright le prove a schermo falliscono dicendolo. `node prove/tutte.mjs --veloci` esegue solo le prove senza browser.

## Limiti dichiarati

Ogni modulo elenca i suoi nel proprio file in `docs/moduli/`. I principali:

1. **Mai provato fuori dalle prove automatiche**: l'assistente non ha mai fatto una richiesta al servizio vero; nessun DXF o DWG scritto dall'app è stato aperto in AutoCAD; nessuna prova fisica su tablet e telefono.
2. **Disegno**: raccordo e cima solo fra lati dritti; dopo la lettura di un DXF o DWG le quote non seguono più ciò che misurano.
3. **Selezione**: mentre si trascina un riquadro non c'è l'anteprima di ciò che verrà preso.
4. **DXF e DWG**: un DWG si apre sempre in copia e si scrive solo nel formato 2000; alla prima apertura o scrittura di un DWG serve la rete, per caricare il convertitore (11,5 MB); muri, porte e finestre escono come il loro disegno; i sottofondi non si scrivono.
5. **Tavole e stampa**: la stampa è quella del browser, con foglio, scala e colori scelti nell'app. I sottofondi si stampano, ma non entrano nella tavola esportata in SVG.
6. **Edilizia**: un muro curvo è un arco solo; dove parte tangente a un muro dritto la superficie del vano può sbagliare di qualche dm²; la superficie scritta nei vani è un testo e non si aggiorna da sola.
7. **Viste e 3D**: parapetti e strati non compaiono; lucernari e porte messe come blocco non bucano tetti e muri; l'IFC si scrive e non si legge; la prima vista 3D chiede la rete, per caricare la sua libreria (2,1 MB).
8. **Sottofondi**: un PDF fatto da una scansione non ha tracciati da estrarre; ritaglio solo rettangolare; il primo PDF chiede la rete, per caricare il lettore (2,9 MB).
9. **Assistente**: la spesa mostrata è una stima.
10. **Tablet e telefono**: si guarda, si misura, si annota e si accettano le proposte; non si disegna. Mai provato su un dispositivo vero.
11. La copia di sicurezza porta preferenze, disegni e blocchi personali; gli allegati a scelta. "Unisci" non conosce le eliminazioni.
12. Dopo un'eliminazione di un disegno c'è Annulla per 6 secondi, poi non si recupera.
13. Lo stesso disegno in due schede: chi ha modifiche in sospeso sceglie quale versione tenere; le modifiche non si uniscono.
14. Gli altri punti aperti sono in `docs/progetto.md`, sezione F.
