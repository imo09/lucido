# lucido - progetto

Versione 0.1, aggiornato dopo l'unione dei moduli. Che cosa è l'app, che cosa non è, le scelte prese e i loro motivi, le deroghe a fabbrica, le tappe e i punti aperti. Il patto fra i pezzi è in `contratti.md`.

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
| 17 | Interfaccia modificabile: disposizione classica o a schede, barre e pannelli agganciati ai quattro lati, pulsanti da aggiungere e togliere | chi viene da altri CAD ha abitudini diverse; lo spazio cambia da schermo a schermo |
| 18 | Clic destro: menu a riposo, Invio durante un comando | più funzioni a portata, senza perdere il gesto di chi disegna |
| 19 | Spazio carta: foglio chiaro, più finestre per tavola ognuna con la sua scala e i suoi lucidi, modelli e cartigli da A0 ad A4, vista di più tavole insieme | la tavola si compone una volta e mostra solo ciò che serve |
| 20 | Blocchi, porte e finestre cambiano definizione da una scala all'altra, da 1:20 a 1:5000; in libreria anche urbanistica e spazi esterni | un disegno a 1:20 e uno a 1:200 non dicono le stesse cose |
| 21 | Dropbox: in caso di conflitto restano tutti e due i disegni | non si perde lavoro in silenzio |

## C. Che cosa non fa, di proposito

1. Calcoli strutturali e dimensionamento degli impianti. Tre dimensioni, computi, stima e modelli informativi erano in questo elenco: ora sono un obiettivo deciso dall'autore. Viste, 3D e scrittura IFC ci sono (`moduli/viste.md`), il resto no (`piattaforma.md`).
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
| B27 | l'app non sarà un solo file: i convertitori di formato e la libreria del 3D stanno accanto, in `lib/` | vedi la riga seguente |
| B28, "nessuna libreria" | i convertitori di formato (LibreDWG in WebAssembly per il DWG, un lettore di PDF per i sottofondi) e three.js per la vista 3D sono librerie di terzi, caricate solo quando servono | scrivere a mano un lettore di DWG o di PDF non è ragionevole; three.js l'ha scelta l'autore. Sono le uniche eccezioni: stanno nella repo con licenza e provenienza, non arrivano dalla rete, non entrano nella pagina. Chi le aggiunge allarga la regola di sicurezza della pagina del minimo necessario (contratti, H7) |
| rete | l'assistente chiama un servizio esterno (l'indirizzo è in `docs/moduli/assistente.md`) con la chiave di chi usa l'app: è l'unico indirizzo esterno ammesso dalla regola di sicurezza della pagina | è facoltativo e spento in partenza; l'app resta completa senza rete |
| B28, file di `lib/` | né LibreDWG (11,5 MB) né il lettore di PDF (2,9 MB) né three.js (2,1 MB) stanno nell'installazione: entrano nella memoria dell'app al primo uso, che chiede la rete | il peso non deve gravare su chi non apre quei file; dopo il primo uso funzionano anche senza rete |
| patto sui dati del guscio | `D` tiene solo le preferenze; i disegni stanno in IndexedDB e viaggiano nella copia di sicurezza in un campo a parte (`disegni`) | i disegni sono troppo grandi per localStorage. Le sei funzioni del patto restano, per le preferenze |
| prove della dotazione | `prove/schermo.test.mjs` e `prove/motore.test.mjs` sono quelle del guscio adattate, non intatte | la schermata principale non è una colonna e l'archivio è doppio. Ogni differenza è nei commenti delle prove |

## E. Tappe

Il lavoro è diviso in blocchi, con le scelte e l'ordine in `piano.md`. Le versioni raggruppano i blocchi.

| Versione | Che cosa | Blocchi |
|---|---|---|
| 0.1 | fondazione (guscio, nucleo, area di lavoro, contratti) e i sette moduli, uniti: disegno e modifica, selezione e proprietà, formati DXF e DWG con esportazioni e stampa, Guida, assistente, libreria edilizia, riferimenti e sottofondi. Restano le prove a mano dei punti aperti 1, 2 e 3 | - |
| 0.2 | marchio, interfaccia modificabile, maniglie e comandi mancanti, clic destro | A, B, G, C |
| 0.3 | spazio carta, importazione di un elenco di comandi, studio del modello dei dati, libreria per scala con urbanistica e spazi esterni, legende automatiche | D, E, P, F, Q |
| 0.4 | geometria, quote, edilizia; affidabilità e disegni grandi | L, M |
| 0.5 | sincronizzazione con Dropbox, facoltativa | H |
| 0.6 | revisione da tablet e telefono: misura, nuvole, note. Le versioni da 0.2 a 0.6 escono insieme | I |
| 0.7 | texture con editor, stili di quota da scegliere e modificare | S, L |
| 0.8 | libreria arricchita: fonti e filtri, stratigrafie e muri a strati, nodi costruttivi, ambienti tipo, scale e rampe, regole | R |
| 0.9 | seconda fase della libreria, tipologie di porte e finestre, abaco, nodi che seguono gli strati, barra delle finestre di tavola, scelte su una riga | R, Q |
| 0.10 | motore da terminale, skill per una chat, prove automatiche su GitHub | T |
| 0.11 | icone in tutti i menu | U |
| 0.12 | modello dell'edificio: piani, solai, tetti, travi, vani, descrizione | V |
| 0.13 | sezioni, prospetti, assonometrie, IFC, vista 3D con cubo di navigazione | W |
| 0.14 | regole di progetto come controlli: comando CT, pannello, esiti nel terminale | X |
| 0.15 | sanitari, cucina e arredi in tre dimensioni: viste, 3D, IFC | Y |
| 0.16 | tutti gli altri oggetti in tre dimensioni, altezza regolabile, lucernari sul tetto | Y |
| 0.17 | lato da muro: i pezzi da parete restano contro il muro quando si inseriscono e si spostano | - |
| 0.18 e oltre | computi e costi, tempi (`piattaforma.md`, sezione M) | Z, N |
| 1.0 | dopo la prova fisica su computer, tablet e telefono e la revisione indipendente prevista dal Metodo di fabbrica | - |

## F. Punti aperti

Raccolti dai moduli dopo l'unione. I dettagli di ognuno sono nel file del modulo, in `docs/moduli/`.

### Da provare a mano, prima dell'uso vero

1. **Assistente mai provato contro il servizio vero**: nelle prove risponde un servizio finto. Forma della richiesta, intestazioni e lettura del flusso seguono la documentazione; la prima prova con una chiave vera è da fare a mano, compreso il ricalco di un PDF.
2. **DXF e DWG mai aperti in AutoCAD vero**: i file scritti sono stati controllati con ezdxf e riletti da LibreDWG, non da AutoCAD. Va fatto con i file dell'autore. Il DWG si scrive solo nel formato 2000.
3. **Prova fisica**: tocchi, due dita, tastiera italiana, installazione, dettatura. Non è automatica e non è stata fatta.

### Da decidere con l'autore

4. **Modello predefinito dell'assistente**: scelto dall'autore: Sonnet 5.6, con Opus 5.6, Haiku 5.5 e Fable 5.2 a scelta nelle Impostazioni. Restano da confermare i prezzi usati per la stima della spesa.
5. **Marchio**: fatto, per ora la 6a2 (piano, sezione B). Le altre versioni sono nella storia della repo.
6. **Indirizzo proprio**: fatto. La repo è `lucido` e il sottodominio è `lucido.nautargo.com` (file `CNAME`), da GitHub Pages, ramo main, cartella radice. L'archivio del browser vale per indirizzo: i disegni fatti su `test2.nautargo.com` vanno scaricati da lì e riaperti qui.
7. **Allegati e copia di sicurezza**: fatto, la copia li include a scelta e dice il peso (`moduli/affidabilita.md`).
8. **Peso delle librerie**: fatto, LibreDWG e lettore di PDF si caricano al primo uso.
9. **Correzioni a LibreDWG**: le quattro correzioni in `strumenti/libredwg/correzioni.patch` andrebbero proposte al progetto.
10. **Controllo del computer**: far guidare l'app a un agente che usa mouse e tastiera è fuori dall'assistente di oggi. L'app resta guidabile (controlli veri, stato a schermo, tutto da tastiera).

### Mancanze note

I blocchi di `piano.md` le riprendono, tranne la 23 (più schede), che per ora resta com'è.

11. **Maniglie**: fatto (`moduli/maniglie.md`).
12. **Polilinee con archi**: fatto (`moduli/geometria.md`). Raccorda e Cima lavorano solo fra lati dritti.
13. **Quote**: fatte angolari, di raggio, di diametro, in serie, da una linea di base, con gli stili da scegliere e modificare (`moduli/geometria.md`). Seguono ciò che misurano; dopo la lettura di un DXF o DWG no. Gli stili stanno nel disegno: una raccolta personale è da decidere.
14. **Tratteggi**: fatte isole, scelta con un clic e legame al contorno. Un muro nuovo che divide un vano non cambia il tratteggio già fatto.
15. **Agganci**: fatto, con i tipi scelti uno per uno, tangente, prolungamento e parallela (`moduli/disposizione.md`).
16. **Edilizia**: fatti muri curvi, pilastri, porte a più ante, scorrevoli e a scomparsa, portefinestre, specchio dei blocchi (`moduli/libreria.md`, con i limiti). Mancano gli attributi dei blocchi, sospesi.
17. **Sottofondi**: archi e cerchi dei PDF diventano spezzate; con un clic non si scelgono sul foglio di una tavola né al tocco.
18. **Tavole**: fatto, con cartigli e finestre (`moduli/tavole.md`).
19. **Tablet e telefono**: fatti barra al tocco, misura, area, nuvole e note (`moduli/revisione.md`). Da provare a mano: sezione G di quel file.
20. **Proposta e conversazione in attesa**: fatto, restano dopo una ricarica.
21. **Disegni grandi**: fatto l'indice spaziale, tempi in `moduli/affidabilita.md`. Misurato con disegni di prova: manca un disegno vero.
22. **Passi di SNAP e griglia, passo polare**: fatto, dal clic destro sulle icone in basso. Resta fissa la presa degli agganci.
23. **Più schede**: lo stesso disegno aperto in due schede è protetto dal sovrascriversi in silenzio; non c'è un'unione delle modifiche.
24. **Testi nel disegno**: fatto, l'ingombro è misurato sul carattere vero; non conta gli avvicinamenti fra lettere.
25. **Scorciatoia dell'assistente**: fatto, F4.
26. **Comandi di un CAD**: fatti quelli del blocco G (`moduli/maniglie.md`, con ciò che resta fuori).
27. **Lettura su finestre strette**: sotto 1000 px di larghezza o 560 di altezza, o su un dispositivo solo a tocco, tavolozza e menu spariscono e lo dice solo la parola "Lettura" nella barra di stato. L'autore ha creduto che i pulsanti mancassero. Fatto: la parola è un pulsante che spiega perché e come riavere gli strumenti. Resta da decidere il lavoro completo su tablet con tastiera o penna.
28. **Computi**: l'autore li vuole; come farli è da definire con lui (piano, blocco N). Superfici dei vani, conteggio dei blocchi, metri di muro, da esportare in foglio di calcolo.
29. **Attributi dei blocchi e modello informativo**: l'autore vuole amalgamare disegno, computo, stima e modello informativo. Se qui o in più app si decide nel blocco P del piano; fino ad allora gli attributi sono sospesi.
30. **Peso delle istruzioni per gli assistenti**: l'elenco degli strumenti dell'assistente non cresce più con i comandi: la parte sempre presente sta sotto 32.000 caratteri e gli altri si caricano a richiesta (`piattaforma.md`, L3). Da provare con la chiave vera. Le istruzioni per la skill si leggono a pezzi: l'indice sta sotto 16.000.
31. **Vani fra muri curvi**: negli angoli molto acuti la superficie può sbagliare fino allo 0,90%.
32. **Texture**: il fondo tenue non va in DXF; un motivo fatto di righe (`.pat`, DXF) non si ridisegna nell'editor; la sola tinta prende il posto dei tratti troppo fitti (`moduli/texture.md`).
33. **Nodi e strati**: il nodo segue le tipologie del disegno (comando NODO). Un nodo accetta solo le stratigrafie che rispettano i suoi criteri; quando una tipologia cambia in un modo che non si può disegnare, il nodo resta com'era e la riga di comando lo dice.
34. **Verifica termica**: aspetta i dati dei materiali da un testo europeo. Due casi di prova pronti (piano, blocco R).
35. **Norme**: per ora nessuna. Le misure che ne dipendono sono segnate da verificare, nella libreria e nelle regole.
36. **Abaco, limiti**: PORTAFINESTRA non ha un argomento tipologia, si usa PORTA con una tipologia vetrata. Il verso di apertura di una finestra non è un dato del disegno: il prospetto è convenzionale. La mano di una porta segue la convenzione dei simboli della libreria, da verificare. Senza altezza c'è solo la pianta. La superficie dei muri è lorda. Una tabella lunga non si divide in due colonne. Incollato in un altro disegno, l'abaco perde le note legate alle tipologie.
37. **Seconda fase della libreria, che cosa resta fuori**: piante riconoscibili di architetti, profili e sistemi di un produttore, particolari poco usati in Italia, tabelle con dati termici (punto 34). Misure spesso indicative, dichiarate nella nota di ogni voce; campi sportivi, scuole, sanità, strade, fuoco e strutture sono da verificare.
38. **Versioni di prima e tipologie**: la 0.7 e quelle prima aprono un disegno con tipologie di porte, finestre e pilastri e lo disegnano, ma se lo salvano quelle tipologie si perdono; i pezzi restano con le loro misure.
39. **Altezze tipiche senza fonte**: finestra 1,40 m e davanzale 0,90 m, usate nel modello quando il disegno non le dice. Ogni volta l'app dichiara quante sono; da confermare con una fonte (`moduli/modello.md`, C7).
40. **Viste, che cosa manca**: parapetti, strati e tratteggi nelle sezioni; linee di taglio sfalsate; nessun IFC aperto in un programma BIM (`moduli/viste.md`, F).
