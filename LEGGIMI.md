# lucido

Disegno tecnico in due dimensioni per l'edilizia, a mano e con un assistente. Un'app web di **nautargo**, nata dal guscio di fabbrica 0.5: ne conserva la dotazione minima (le Regole da R1 a R11 delle linee guida), con le deroghe scritte in `docs/progetto.md`.

Licenza: GPL-3.0 (file `LICENSE`). La scelta viene dal formato DWG, che l'app leggerà e scriverà con LibreDWG, libreria con la stessa licenza.

1. **Costruire**: `node build.mjs`. Nascono `index.html`, `sw.js` e `manifest.webmanifest`. Serve Node 20.11 o più recente, nient'altro.
2. **Guardare**: dalla cartella, `python3 -m http.server 8000`, poi `http://localhost:8000`.
3. **Provare**: `node prove/tutte.mjs` (vedi "Prove").
4. **Pubblicare**: `index.html`, `sw.js`, `manifest.webmanifest`, la cartella `icone/` e, quando ci sarà, la cartella `lib/`. Ogni volta: cambia la versione in `versione.json` (l'unico punto in cui nome e versione si scrivono a mano), rifai la build, rifai le prove. Su un indirizzo tutto suo, cioè un sottodominio: l'archivio del browser vale per tutto l'indirizzo.

## Documenti

| File | Che cosa dice |
|---|---|
| `docs/progetto.md` | perimetro, scelte, deroghe a fabbrica, tappe, punti aperti |
| `docs/contratti.md` | il patto fra i pezzi: forma del documento, comandi, transazioni e proposte, registri dell'interfaccia, formati, intervalli dei file per ogni modulo |
| `docs/handoff.md` | lo stato del lavoro, versione per versione |
| `CLAUDE.md` | istruzioni brevi per chi riprende il lavoro: che cosa leggere, comandi, vincoli |

## Come si usa, in breve

1. **Riga di comando**: la sigla e Invio. `L` linea, `C` cerchio, `E` cancella, `U` annulla, `RIP` ripeti, `Z` zoom, `LA` lucido, `TV` tavola. Un punto si scrive `4,40;2`, relativo `@1,50;0`, polare `@3<45`. Più risposte sulla stessa riga: `L 0;0 4,40;0 @0;3` e Invio.
2. **Mouse**: clic per i punti e per selezionare, rotella per ingrandire sul cursore, tasto centrale o barra spaziatrice per trascinare, tasto destro per confermare.
3. **Tastiera**: Invio o Spazio confermano e ripetono l'ultimo comando, Esc interrompe, Canc cancella la selezione, Ctrl+Z e Ctrl+Y, F7 griglia, F8 orto, F9 snap.
4. **Disegni**: menu File. Stanno nel browser e si salvano da soli; "Scarica il disegno" li porta in un file `.lucido`, le Impostazioni fanno la copia di sicurezza di tutti.

## Cosa c'è dentro

| File | Cosa contiene |
|---|---|
| `versione.json` | nome, versione, descrizione |
| `build.mjs` | unisce i sorgenti e sostituisce i segnaposto |
| `src/00-pagina.html` | scheletro, barra, schermata di avvio, codice che gira prima del primo disegno |
| `src/10-stile.css` `11-stile-lavoro.css` | caratteri, temi a ruoli, componenti; area di lavoro |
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
| `src/40-aiuto.js` | unica fonte di testo per "i" e Guida |
| `src/50-interfaccia.js` `52-icone.js` | avviso, striscia, "i", segmenti, interruttore, sezione, finestra; icone |
| `src/54-registri.js` | pannelli, menu, pulsanti, interruttori, scorciatoie, schermate, gesti sul disegno |
| `src/55-stato.js` | preferenze e disegno aperto in memoria, salvataggio con esito, schede aperte insieme, computer o tablet o telefono |
| `src/56-area.js` | le tele: resa, griglia, mirino, puntatore, SNAP e ORTO |
| `src/57-riga.js` | riga di comando e tastiera |
| `src/58-pannelli.js` | pannelli Lucidi e Proprietà, menu a comparsa |
| `src/59-lavoro.js` | area di lavoro: barra, tavolozza, linguette, barra di stato, striscia della proposta, voci dei menu |
| `src/60-comandi-base.js` | LINEA, CERCHIO, CANCELLA, ANNULLA, RIPETI, ZOOM, LUCIDO, TAVOLA |
| `src/61-disegni.js` | elenco dei disegni, file |
| `src/70-impostazioni.js` | Impostazioni, Guida di base, esporta e importa |
| `src/80-aggiornamento.js` `90-avvio.js` | service worker e versione nuova; percorsi, recupero, partenza |
| `src/servizio/` | service worker e manifest, copiati dalla build |
| `font/` `icone/` | caratteri (licenza OFL) e icone provvisorie |
| `prove/` | prove automatiche |

I numeri liberi sono dei moduli: la mappa è in `docs/contratti.md`, sezione B.

## Come è scritto

1. JavaScript semplice, senza librerie. I file di `src/` sono script comuni: la build li mette in fila, in ordine di nome, in un'unica pagina. Un file può usare ciò che è definito in qualsiasi altro file.
2. Il disegno si cambia solo con le transazioni, e ogni cosa che lo cambia è un comando del registro. Le parti della schermata si aggiornano da sole quando arriva la loro notizia.
3. Dopo una modifica alle preferenze si chiamano `salva()` e `disegna()`.
4. I segnaposto `{{NOME}}`, `{{VERSIONE}}`, `{{DESCRIZIONE}}` si possono usare in qualsiasi file di `src/`: li sostituisce la build.
5. Ogni colore è una variabile a ruolo: nel codice e nello stile non si scrivono colori a mano. Una prova lo controlla.
6. Le notizie brevi passano da `avviso()`, i guasti che riguardano i dati da `striscia()`, le scelte da `finestra()`.
7. Nessuna risorsa arriva dalla rete. La pagina dichiara una regola di sicurezza (CSP) che lascia eseguire solo il codice messo dalla build.

## Prove

`node prove/tutte.mjs` rifà la build ed esegue tutti i file `prove/*.test.mjs`: prima quelli senza browser, poi quelli a schermo.

| File | Cosa controlla |
|---|---|
| `nucleo.test.mjs` | misure e coordinate, geometria, documento, tipi, blocchi, sottofondi, transazioni, proposte, selezione, comandi nei tre modi, formati, vista |
| `magazzino.test.mjs` | disegni e allegati in archivio: salva, rileggi, guasti, disegni che non si leggono |
| `motore.test.mjs` | dotazione: formati, archivio delle preferenze, copia di sicurezza, patto sui dati, testi di aiuto di "i" e comandi |
| `contrasti.test.mjs` | le coppie colore-fondo dichiarate, nei due temi: 4,50 per i testi, 3,00 per segni, contorni e inchiostri; nessun colore fuori dai ruoli |
| `regole.test.mjs` | lineette e punto mediano, nome dello studio, versione in un solo punto, niente dalla rete, nomi globali unici, nomi dei file, licenza |
| `schermo.test.mjs` | dotazione in un browser vero, a 320, 360, 390 e 1280 px, in chiaro e scuro: avvio, barra, Impostazioni, "i" e Guida, temi, avvisi, salvataggio, copia di sicurezza, due schede, dati illeggibili, senza rete, versione nuova |
| `lavoro-schermo.test.mjs` | area di lavoro a 1440 x 900: riga di comando, mouse, tastiera, lucidi, selezione, proposta, vista, disegni, file, salvataggio che non riesce, due schede, tavole, tablet e telefono, registri dell'interfaccia |
| `banco.mjs`, `carica.mjs` | aiuti comuni delle prove, da usare anche nelle prove dei moduli (contratti, sezione L) |

Le prove a schermo usano Playwright e Chromium, che non fanno parte dell'app. Se node non li trova da solo si indicano così: `PLAYWRIGHT=/percorso/playwright/index.mjs CHROME=/percorso/chrome node prove/tutte.mjs`. Senza Playwright le prove a schermo falliscono dicendolo. `node prove/tutte.mjs --veloci` esegue solo le prove senza browser.

## Limiti dichiarati

1. Sono pronti pochi comandi: gli altri arrivano con i moduli. Le proprietà si leggono soltanto; la selezione è a clic, senza riquadri.
2. Tavole: si creano e mostrano il contorno del foglio sul disegno. Non c'è ancora la stampa.
3. Tablet e telefono: sola lettura, più le proposte da accettare.
4. DXF e DWG non ci sono ancora: l'app legge e scrive solo il formato proprio.
5. La copia di sicurezza porta preferenze e disegni, non gli allegati dei sottofondi. "Unisci" non conosce le eliminazioni.
6. Dopo un'eliminazione di un disegno c'è Annulla per 6 secondi, poi non si recupera. Non c'è promemoria della copia di sicurezza.
7. Lo stesso disegno in due schede: chi ha modifiche in sospeso sceglie quale versione tenere; le modifiche non si uniscono.
8. Una proposta in attesa si perde ricaricando la pagina.
9. La prova fisica su tablet e telefono non è automatica e non è stata fatta.
10. Gli altri punti aperti sono in `docs/progetto.md`, sezione F.
