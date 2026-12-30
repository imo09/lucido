# lucido - progetto

Versione 0.1. Che cosa è l'app, che cosa non è, le scelte prese e i loro motivi, le deroghe a fabbrica, le tappe e i punti aperti. Il patto fra i pezzi è in `contratti.md`.

## A. Che cos'è

1. **lucido** è un programma di disegno tecnico in due dimensioni per l'edilizia, di **nautargo**. Il nome è il foglio da disegno: i livelli del disegno si chiamano lucidi.
2. Si usa a mano, come un CAD tradizionale, e con un assistente, che prepara le modifiche e le fa approvare.
3. È un'app web installabile, costruita a partire dal guscio di fabbrica 0.5. Niente applicativo nativo, niente server di **nautargo**: i disegni stanno sul dispositivo di chi li fa.

## B. Scelte prese

| N. | Scelta | Motivo |
|---|---|---|
| 1 | Web app installabile, che funziona senza rete | un solo codice per computer, tablet e telefono; nessuna installazione da mantenere |
| 2 | Computer: lavoro completo. Tablet: lettura, misura, nuvole di revisione, note. Telefono: lettura | su uno schermo piccolo non si disegna con precisione: da lì le modifiche passano solo dall'assistente |
| 3 | JavaScript semplice, senza librerie nell'app; file numerati uniti dalla build; prove nella repo | è il modo di fabbrica; un CAD in due dimensioni sta bene in una tela del browser |
| 4 | Due dimensioni, per l'edilizia: oggetti generici (linea, polilinea, cerchio, arco, testo, quota, tratteggio, blocco) e oggetti edili (muro, porta, finestra), più una libreria di blocchi pronti | un'app, un problema |
| 5 | Un solo registro dei comandi per tavolozza, riga di comando e assistente, con le sigle di AutoCAD | chi sa usare un CAD ritrova i gesti; ciò che fa l'assistente è leggibile e ripetibile a mano |
| 6 | L'assistente non modifica mai direttamente: propone, e la proposta accettata è un solo passo di annulla | chi firma il disegno decide; tutto è reversibile |
| 7 | Selezione come in AutoCAD: clic, finestra da sinistra a destra, interseca da destra a sinistra, poi filtro | abitudine consolidata |
| 8 | Guida completa generata dal registro dei comandi; ogni pulsante dice nome, sigla e scorciatoia | spiegare a richiesta, senza un secondo elenco che invecchia |
| 9 | Numeri con la virgola e due decimali; coordinate `x;y`, relative `@dx;dy`, polari `@d<angolo`; metri | la virgola è il decimale, quindi serve un altro separatore fra le coordinate |
| 10 | Formato proprio in JSON con versione; DXF in lettura e scrittura; DWG in lettura e scrittura tramite LibreDWG | DWG è il formato della prassi; il formato proprio resta leggibile fuori dall'app |
| 11 | Disegni in IndexedDB con salvataggio automatico ed esito dichiarato; Dropbox dopo, facoltativo | i disegni possono essere grandi; la sincronizzazione viene per ultima |
| 12 | Guidabile da un agente che controlla il computer: controlli veri con nome, stato a schermo, tutto raggiungibile da tastiera | l'assistente può anche usare l'app come la userebbe una persona |
| 13 | Sottofondi: disegni esterni collegati, immagini e pagine di PDF messi sotto il modello | servono da riferimento e da base da ricalcare, a mano o con l'assistente, sui lucidi giusti |
| 14 | Licenza GPL-3.0 | LibreDWG è GPL-3.0: un'app che la incorpora si pubblica con la stessa licenza |
| 15 | Un file DWG si lavora sempre in copia e l'app lo dice | la conversione non è garantita senza perdite: l'originale non si sovrascrive mai |
| 16 | La chiave dell'assistente la inserisce chi usa l'app, con i passi scritti in chiaro | nessuna chiave nel codice, nessun server in mezzo |

## C. Che cosa non fa, di proposito

1. Tre dimensioni, modelli informativi, calcoli strutturali, computi.
2. Lavoro a più mani nello stesso momento sullo stesso disegno.
3. Disegno a mano da telefono.
4. Garanzia di fedeltà completa a un DWG: ciò che non si converte viene detto, e il lavoro prosegue su una copia.

## D. Deroghe a fabbrica

Regole e buone prassi da cui l'app si scosta, con il motivo. Tutto il resto delle linee guida 0.5 vale com'è.

| Voce | Deroga | Motivo |
|---|---|---|
| R8, B5, L6 | la schermata principale è un'area di lavoro a tutto schermo, pensata per il computer, non una colonna; non scorre | un programma di disegno ha bisogno di tutta l'area; Disegni, Impostazioni e Guida restano schermate a colonna, provate a 320, 360 e 390 px |
| B6, B7 | barra alta con menu, nome del disegno e pulsanti; nessuna barra bassa a voci, al suo posto riga di comando e barra di stato | sono i pezzi di ogni CAD; l'ingranaggio resta l'unico accesso alle Impostazioni (R3) |
| bersagli di 44 px | nell'area di lavoro su computer i bersagli sono di almeno 24 px; su tablet e telefono restano di 44 | si usa il mouse, e gli strumenti devono stare in poco spazio. Una prova misura le due soglie |
| R4 | nell'area di lavoro la "i" sta nelle testate dei pannelli, nella riga di comando e nella striscia della proposta; i pulsanti degli strumenti si spiegano con nome e sigla al passaggio | una "i" accanto a ogni strumento raddoppierebbe la tavolozza |
| B14 | le misure non hanno il punto delle migliaia | in ingresso il punto vale come decimale: "1.234" deve restare 1,234 m |
| B15 | oltre all'accento ci sono il colore delle proposte, quello delle rimozioni e gli inchiostri dei lucidi | in un disegno il colore è contenuto, non decorazione. Sono tutti ruoli dei temi, misurati dalla prova dei contrasti |
| B21 | non c'è un Cestino dei disegni: dopo un'eliminazione c'è Annulla per 6 secondi | come nel guscio. Dentro un disegno tutto si annulla, fino a 200 passi |
| B23 | nessun promemoria della copia di sicurezza | come nel guscio; da aggiungere prima dell'uso vero |
| B24 | nessun CSV | non ci sono dati a tabella; il formato aperto è il JSON del disegno, poi DXF |
| B27 | l'app non sarà un solo file: i convertitori di formato stanno accanto, in `lib/` | vedi la riga seguente |
| B28, "nessuna libreria" | i convertitori di formato (LibreDWG in WebAssembly per il DWG, un lettore di PDF per i sottofondi) sono librerie di terzi, caricate solo quando servono | scrivere a mano un lettore di DWG o di PDF non è ragionevole. Sono le uniche eccezioni: stanno nella repo con licenza e provenienza, non arrivano dalla rete, non entrano nella pagina. Chi le aggiunge allarga la regola di sicurezza della pagina del minimo necessario (contratti, H7) |
| rete | l'assistente, quando ci sarà, chiamerà un servizio esterno con la chiave di chi usa l'app | è facoltativo e spento in partenza; l'app resta completa senza rete |
| patto sui dati del guscio | `D` tiene solo le preferenze; i disegni stanno in IndexedDB e viaggiano nella copia di sicurezza in un campo a parte (`disegni`) | i disegni sono troppo grandi per localStorage. Le sei funzioni del patto restano, per le preferenze |
| prove della dotazione | `prove/schermo.test.mjs` e `prove/motore.test.mjs` sono quelle del guscio adattate, non intatte | la schermata principale non è una colonna e l'archivio è doppio. Ogni differenza è nei commenti delle prove |

## E. Tappe

| Versione | Che cosa |
|---|---|
| 0.1 | fondazione: guscio, nucleo, area di lavoro, pochi comandi che provano tutta la catena, contratti. Poi i moduli, ognuno nei suoi file: disegno e modifica, selezione e proprietà, formati, Guida, assistente, libreria edilizia, riferimenti e sottofondi |
| 0.2 | tavole: impaginazione, cartiglio, stampa in PDF |
| 0.3 | revisione da tablet e telefono: misura, nuvole, note, commenti |
| 0.4 | sincronizzazione con Dropbox, facoltativa |
| 1.0 | dopo la prova fisica su computer, tablet e telefono e la revisione indipendente prevista dal Metodo di fabbrica |

## F. Punti aperti

1. **DWG**: deciso LibreDWG (GPL-3.0). Da verificare nel modulo dei formati: peso della libreria compilata, versioni di DWG lette e scritte, che cosa si perde (oggetti proxy, stili di quota, riferimenti). Finché non c'è, un file `.dwg` è "formato non riconosciuto".
2. **Marchio**: quello di adesso è provvisorio (un tratto in diagonale con un angolo). Va rifatto, insieme alle icone in `icone/`.
3. **Regola di sicurezza della pagina e librerie a richiesta**: oggi la pagina esegue solo il codice della build. La prima libreria caricata a richiesta richiede di allargarla (contratti, H7): va fatto con una prova.
4. **Allegati e copia di sicurezza**: gli allegati dei sottofondi non entrano nella copia di sicurezza. Da decidere nel modulo dei riferimenti: un file a parte, oppure un pacchetto unico.
5. **Disegni grandi**: non c'è ancora un indice spaziale; ogni ridisegno passa tutti gli oggetti visibili. Da misurare con un disegno vero di qualche decina di migliaia di oggetti.
6. **Passi di SNAP e griglia**: sono fissi (5 cm, griglia da 5 cm in su secondo lo zoom). Diventeranno preferenze.
7. **Proposta in attesa**: vive in memoria, si perde ricaricando la pagina. Il modulo dell'assistente deciderà se conservarla.
8. **Più schede**: lo stesso disegno aperto in due schede è protetto dal sovrascriversi in silenzio; non c'è un'unione delle modifiche.
9. **Prova fisica**: tocchi, due dita, tastiera italiana, installazione. Non è automatica e non è stata fatta.
10. **Testi nel disegno**: l'ingombro di un testo è stimato dal numero di caratteri, non misurato sul carattere vero.
11. **Indirizzo proprio**: come ogni app con una chiave in localStorage, va pubblicata su un sottodominio suo prima di accendere l'assistente.
