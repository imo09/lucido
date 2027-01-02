# lucido - handoff

Lo stato del lavoro, versione per versione. Chi riprende legge l'ultima voce, poi `contratti.md`.

## Versione 0.1 - fondazione

Costruita con fabbrica 0.5, a partire dal guscio.

### Che cosa c'è

1. [fatto] Guscio adattato: build, versione da un'unica fonte, schermata di avvio, temi chiaro e scuro, Impostazioni, Guida di base, copia di sicurezza, aggiornamento, funzionamento senza rete.
2. [fatto] Nucleo senza pagina: geometria, documento con lucidi, blocchi, tavole e sottofondi, transazioni con annulla e ripeti, proposte, selezione, registro dei comandi nei tre modi, coordinate, strato dei formati con il formato proprio, vista.
3. [fatto] Area di lavoro su computer: barra con menu, tavolozza generata dal registro, tela con griglia, pan, zoom e mirino, pannelli Lucidi e Proprietà, riga di comando con storia, barra di stato, linguette, striscia della proposta.
4. [fatto] Comandi: LINEA, CERCHIO, CANCELLA, ANNULLA, RIPETI, ZOOM, LUCIDO, TAVOLA.
5. [fatto] Disegni in IndexedDB: elenco, nuovo, apri, rinomina, elimina, apri da file, scarica, salvataggio automatico con esito.
6. [parziale] Tablet e telefono: lettura con pan e zoom, proposta da accettare. Mancano misura, nuvole e note.
7. [parziale] Tavole: si creano e mostrano il contorno del foglio. Mancano impaginazione e stampa.
8. [parziale] Interruttori POLARE e AGGANCIO: ci sono, li collega il modulo del disegno.
9. [fatto dopo] I sette moduli della sezione B dei contratti: vedi la voce seguente.

### Regole di fabbrica

R1 schermata di avvio con le tre scelte: sì. R2 versione a vista: sì. R3 ingranaggio: sì. R4 "i": sì, con la deroga per l'area di lavoro. R5 Guida: sì, di base. R6 temi e contrasti: sì, 51 coppie misurate per tema. R7 nome dello studio: sì. R8 schermate basse: deroga per l'area di lavoro, sì per le altre. R9 avviso di versione nuova: sì. R10 esito del salvataggio: sì, per preferenze e disegni. R11 versione da un'unica fonte: sì.

Deroghe: `progetto.md`, sezione D.

### Scelte orizzontali

Scelte nate qui che potrebbero servire ad altre app.

1. Registro unico delle azioni, con tre ingressi (pulsante, riga scritta, chiamata con argomenti) e descrizione leggibile da una macchina: Guida ed elenco degli strumenti per un assistente nascono dallo stesso dato.
2. Proposte: le modifiche di un assistente si provano su una copia, si mostrano come differenze, entrano con un solo passo di annulla.
3. Colori scelti da chi usa l'app come nomi di inchiostro, con un valore per tema misurato dalla prova dei contrasti.
4. Archivio doppio: preferenze in localStorage per averle prima del primo disegno, contenuti grandi in IndexedDB dietro un deposito che nelle prove è una mappa in memoria.
5. Registri dell'interfaccia: ogni modulo aggiunge pannelli, voci e gesti dal proprio file, senza toccare quelli degli altri.
6. Soglia dei bersagli a due misure, 24 px con il mouse e 44 al tocco, misurata dalla stessa prova.

## Versione 0.1 - i sette moduli uniti

I sette moduli della sezione B dei contratti sono stati scritti ognuno nei suoi file e poi uniti, uno alla volta. Il numero di versione non è cambiato: lo cambia chi chiude la versione, dopo le prove a mano.

### Che cosa c'è adesso

1. [fatto] Modulo 1, disegno, modifica, agganci: POLILINEA, ARCO, RETTANGOLO, TESTO, QUOTA, TRATTEGGIO; SPOSTA, COPIA, RUOTA, SPECCHIA, SCALA, OFFSET, TAGLIA, ESTENDI, RACCORDA, ESPLODI; MISURA e AREA; AGGANCIO e POLARE collegati.
2. [fatto] Modulo 2, selezione: riquadri a finestra e a interseca, filtro per tipo, lucido e proprietà, SELEZIONA-SIMILI, pannello Proprietà che scrive con il comando PROPRIETA.
3. [fatto] Modulo 3, formati: DXF letto e scritto, DWG con LibreDWG sempre in copia, SVG e PNG, stampa dal browser con foglio e scala.
4. [fatto] Modulo 4, Guida: indice per capitoli, ricerca, voci dei comandi generate dal registro, catalogo, scheda al passaggio su ogni pulsante, finestra delle scorciatoie.
5. [fatto, mai provato con il servizio vero] Modulo 5, assistente: pannello, chiave inserita da chi usa l'app con sei passi scritti, strumenti generati dal registro, ogni modifica in proposta, immagini e PDF allegati.
6. [fatto] Modulo 6, libreria edilizia: muri, porte, finestre, vani, 63 blocchi pronti in tre livelli di dettaglio, pannello Libreria.
7. [fatto] Modulo 7, riferimenti: immagini, pagine di PDF e disegni collegati sotto il modello; scala su due punti, allineamento, ritaglio, tracciati dei PDF, file con allegati.
8. [parziale] Tablet e telefono: lettura, proposte, assistente. Mancano misura a mano, nuvole e note.
9. [parziale] Tavole: contorno del foglio e stampa con le misure della tavola. Mancano cartiglio e finestre.

### Che cosa è cambiato unendo

1. **Nessuna sigla doppia**: il registro non ha rifiutato nulla e nessuna sigla è stata cambiata. `prove/insieme.test.mjs` controlla che nessuna parola sia di due comandi e che le sigle dell'abitudine restino a chi le aspetta.
2. **Regola di sicurezza della pagina**: somma le aggiunte dei moduli 3, 5 e 7 (contratti, H7 punto 8).
3. **Guida**: tolta da `70-impostazioni.js` la Guida di base; `66-guida.js` registra la schermata in modo normale. Le voci dei capitoli portano i nomi veri di comandi e voci di tutti i moduli.
4. **Impostazioni**: registro nuovo `sezioneImpostazioni` in `54-registri.js`; la sezione dell'assistente entra da lì.
5. **Agganci**: i punti dei sottofondi sono una fonte degli agganci del modulo 1 (`aggFonte`), con il tipo `sottofondo`; il modulo 7 non ha più un suo aggiustatore né un suo segno.
6. **Magazzino**: `allegatiTutti()`; il modulo 7 non legge più il deposito da sé.
7. **Assistente e sottofondi**: `allegato_sotto` usa `rifAllegatoPronto` e il comando SOTTOFONDO, e accetta anche i PDF; l'immagine di una zona di un sottofondo torna al modello come immagine nitida; `guarda` usa `espImmagine` del modulo 3 quando non c'è una proposta e mostra i sottofondi della proposta quando c'è; le istruzioni date al modello spiegano il ricalco.
8. **Incolla e trascina**: un file incollato o trascinato nel pannello dell'assistente è un allegato suo, e non finisce più anche fra i sottofondi.
9. **Colonne laterali**: Libreria e assistente non stanno aperti insieme (notizia `laterale`).
10. **Tavolozza**: tre colonne di pulsanti da 32 px, cinque gruppi (Disegna, Edilizia, Modifica, Annota, Interroga): sta in uno schermo alto 800 px senza scorrere.
11. **Menu**: Inserisci è in ordine (disegno, annotazioni, edilizia, blocchi, sottofondi, con i separatori); Strumenti ha l'assistente in fondo.
12. **Un solo "tocca"**: `primTocca` del nucleo usa il test esatto del modulo 2.
13. **Prove**: gli elenchi chiusi che un modulo allunga per forza (comandi di sola lettura e al tocco, voci di un menu, risposte a una ricerca, estensioni leggibili, testo di un interruttore) sono diventati "contiene". Le prove dei formati usano i tipi `quota` e `tratteggio` veri. Nuove: `prove/insieme.test.mjs` e `prove/insieme-schermo.test.mjs`.

### Stato delle prove

`node prove/tutte.mjs`: 431 prove, 430 passate, nessuna fallita, 1 saltata (i DWG di altri programmi, che si provano solo indicando una cartella con `DWG_ESEMPI`). L'app è stata guardata in un browser vero a 1440 x 900 in scuro e in chiaro, a 820 e a 390 px: area di lavoro, menu, Libreria, assistente, stampa, Guida, catalogo, Impostazioni.

### Da fare per primo

1. Le tre prove a mano dei punti aperti 1, 2 e 3 di `progetto.md`: assistente con una chiave vera, DXF e DWG in AutoCAD, tablet e telefono veri.
2. Confermare con l'autore il modello predefinito dell'assistente (punto aperto 4).
3. Poi le tappe: tavole (0.2), revisione da tablet (0.3), sincronizzazione (0.4).

## Dopo l'unione - pubblicazione e ripresa

### Stato

1. [fatto] In linea su `test2.nautargo.com`, dal ramo main: ciò che si unisce su main va in linea da solo.
2. [fatto] Modello di partenza dell'assistente: Sonnet 5.6, scelto dall'autore; gli altri si scelgono nelle Impostazioni.
3. [fatto] Tappe riviste in `progetto.md`, sezione E: valgono quelle, non l'elenco "Da fare per primo" della voce precedente.

### Da dove riprendere

1. Decidere la lettura su finestre strette (punto aperto 27): è il primo ostacolo che l'autore ha incontrato.
2. Le tre prove a mano (punti aperti 1, 2 e 3): servono la chiave, AutoCAD con file veri e i dispositivi dell'autore.
3. Maniglie e comandi mancanti più usati (punti aperti 11 e 26): da valutare se anticiparli alle tavole della 0.2, perché pesano sull'uso di ogni giorno.
4. Poi le tappe: tavole (0.2), revisione da tablet e telefono (0.3), geometria (0.4), Dropbox (0.5).
5. Marchio e cambio di nome della repo e del sottodominio (punti aperti 5 e 6).

## Piano dei lavori dopo la 0.1

Nessuna modifica all'app: solo documenti e bozze.

### Stato

1. [fatto] La repo è `lucido` e l'indirizzo è `lucido.nautargo.com`. Dove le voci precedenti dicono test2, vale questo.
2. [fatto] Scelte dell'autore raccolte in `piano.md`: tredici blocchi con ordine, contenuto e che cosa leggere. Tappe e punti aperti di `progetto.md` sono allineati.
3. [fatto] Analisi dell'importazione di un elenco di comandi in `importazione-comandi.md`.
4. [fatto] Dieci bozze del marchio in `marchio/`; l'autore ha scelto la porta (6) e ne vuole una versione più concettuale. Cinque versioni pronte, da `porta-6a` a `porta-6e`: non le ha ancora viste.

### Trovato guardando il codice

1. Nessun comando cambia `doc.scala`: i blocchi si vedono e si stampano sempre con il dettaglio 1:100, anche se gli altri livelli ci sono.
2. Il clic destro sul disegno vale solo Invio (`56-area.js`).
3. L'altezza dei testi è in metri: con finestre a scale diverse uscirebbe diversa sulla carta. Va risolto all'inizio del blocco D.

### Da dove riprendere

1. Un blocco per sessione, nell'ordine di `piano.md`, sezione A. Il primo è A: mostrare le cinque versioni della porta su fondo scuro, su fondo chiaro con il nome e a 16 pixel, far scegliere, poi rifare icone, testata e schermata di avvio.
2. Le tre prove a mano (`progetto.md`, punti aperti 1, 2 e 3) restano da fare e non bloccano nessuno.

## Blocchi dopo la 0.1

Più blocchi del piano svolti in parallelo e uniti uno alla volta. I primi tredici sono usciti come 0.6, gli altri come 0.7. Lo stato di ogni blocco è in `piano.md`, sezione A; limiti e scelte di ognuno nel suo file in `docs/moduli/`.

### Unito

1. [fatto] G, maniglie e comandi mancanti: `moduli/maniglie.md`.
2. [fatto] Q, legende automatiche per muri, aree, simboli, linee e percorsi, anche da una finestra o da una tavola: `moduli/legende.md`.
3. [fatto] E, importazione di un elenco di comandi, con la scelta degli oggetti di una proposta: `moduli/elenco.md`.
4. [fatto] D, spazio carta: foglio, finestre, cartigli, vista Tavolo, stampa: `moduli/tavole.md`.
5. [fatto] H, Dropbox: `moduli/sincronizza.md`. Spento finché in `dropbox.json` manca la chiave dell'app; mai provato con il servizio vero.
6. [fatto] F, libreria per scala, urbanistica e spazi esterni, libreria personale: `moduli/libreria.md`. I segni sono propri dell'app, raccolti in `src/37-libreria-segni.js` per poterli sostituire.
7. [fatto] P, studio del modello dei dati: `modello-dati.md`; scelte dell'autore nel piano, sezione Q.
8. [fatto] B e C, disposizione classica e a schede, personalizzazione, icone in basso, clic destro nel Modello e nello spazio carta: `moduli/disposizione.md`.
9. [fatto] L, parte edilizia: muri curvi, pilastri, porte e portefinestre: `moduli/libreria.md`, sezioni E e F. La libreria personale entra nella copia di sicurezza e nella sincronizzazione.
10. [fatto] I, revisione da tablet e telefono: `moduli/revisione.md`. Mai provata su un dispositivo vero: l'elenco delle cose da guardare è nella sezione G.
11. [fatto] M, affidabilità e disegni grandi: indice spaziale, copia con allegati, ripresa di proposta e conversazione, PDF al primo uso: `moduli/affidabilita.md`.
12. [fatto] L, geometria e quote: polilinee con archi, tratteggi con isole e legati al contorno, quote angolari, di raggio, in serie, con stili: `moduli/geometria.md`.
13. [fatto] A, marchio: la 6a2, disegnata in `marchio.json`; icone, testata, schermata di avvio (piano, sezione B).
14. [fatto] S, texture: menu unico con motivi e superfici, scala libera, editor, texture personali, `.pat`: `moduli/texture.md`.
15. [fatto] Stili di quota: Tratto obliquo e Frecce sempre pronti, finestra con anteprime per scegliere e modificare, andata e ritorno in DXF e DWG: `moduli/geometria.md`.

### Aspetta l'autore

1. R, stratigrafie: serve il testo da cui ricavare strati, nodi e dati termici.
2. N, computi e stima: da definire.
3. Le prove a mano: assistente con il servizio vero, DXF e DWG in AutoCAD, tablet e telefono veri, Dropbox con la chiave.

### Cambiato per tutti

1. Il formato dei disegni è alla versione 2; quelli di versione 1 si aprono.
2. Le prove girano in parallelo, circa due minuti e mezzo. `PARTI=n` cambia quante insieme.
3. Paragrafi, direttrici ed etichette dei vani hanno l'altezza in millimetri di carta.
4. PT è la sigla di PUNTO e PS un altro nome di VAI: togliere e spostare gli oggetti di una proposta sono PTG e PSP.
5. Importando con Sostituisci da collegati a Dropbox, i disegni tolti spariscono anche dagli altri dispositivi: la finestra lo dice.
6. Il testo delle quote nuove è alto 1,80 mm sulla carta, invece di 1,50. Lo stesso vale per le note con freccia. Quelle già disegnate restano com'erano.
7. Una texture nuova parte con la penna da 0,05 mm; fra gli spessori ci sono anche 0,05 e 0,09 mm.

### Da dove riprendere

1. R o N, quando l'autore ha dato il testo o deciso i computi.
2. Prima di aggiungere comandi: accorciare le istruzioni dell'elenco (`progetto.md`, punto 30).

## Versione 0.8 - libreria arricchita

Blocco R, senza la verifica termica, più la libreria filtrabile a mano. Fonti scelte dall'autore: Neufert 2012, Allen e Rand 2016. Le figure non sono state copiate: schemi e misure ridisegnati con segni propri, con la pagina citata.

### Fatto

1. [fatto] **Parte comune**: fonte, vista, stato e parole su ogni voce; livelli di dettaglio 1:10 e 1:5; materiali; tipologie con strati nel disegno; contratti, sezione M.
2. [fatto] **Pannello Libreria**: cinque reparti al posto dell'elenco unico di categorie; filtri per genere, fonte, vista, scala, ingombro e stato; fonte e strati nella scheda; regole e misure da leggere.
3. [fatto] **Voci**: da 182 a 695 nel catalogo, da 61 a 106 texture, 176 regole.
4. [fatto] **Comandi nuovi**: TIPOLOGIA (TP), SCALAGRADINI (GRA), RAMPA (RAM), REGOLE (REG); argomento `tipologia` e opzione Strati in MURO; filtri in LIBRERIA.
5. [fatto] **Assistente**: parte dalla libreria e cita fonte e pagina; gli esiti lunghi di LIBRERIA e REGOLE arrivano accorciati invece di andare persi.

### Cambiato per tutti

1. Un oggetto dentro un blocco tiene la sua penna: prima prendeva quella dell'inserimento. I blocchi dei disegni con penne proprie si vedono ora come sono stati disegnati.
2. `libElenco` non disegna più i blocchi: usa `libDati`.
3. Il formato del disegno resta alla versione 2. Una versione di prima apre i disegni nuovi, ma non mostra strati, scale e rampe.
4. Limite delle istruzioni dell'elenco da 60.000 a 75.000 caratteri (`progetto.md`, punto 30).
5. Le prove a schermo aprono una categoria con `categoria(p, id)` di `prove/banco.mjs`.

### Da dove riprendere

1. Far guardare all'autore nodi e stratigrafie: sono schemi adattati, e vanno corretti dove la sua pratica è diversa.
2. Nodi che seguono gli strati scelti, poi tipologie di porte e finestre e abaco (`progetto.md`, punti 33 e 36).
3. Verifica termica, quando ci sono i dati dei materiali.

## Versione 0.9 - seconda fase della libreria, abaco, finestre delle tavole

Le versioni 0.8 e 0.9 escono insieme.

### Fatto

1. [fatto] **Finestre delle tavole**: passandoci sopra si vede quale si sceglierebbe; quella scelta ha una barra con scala, Adatta, blocco, Entra e il menu con il resto; Proprietà la descrive; Sposta, Copia, Ruota, Scala e Cancella valgono per lei (`moduli/tavole.md`, A2).
2. [fatto] **Scelte su una riga**: `filaCorta` (contratti, G9) in libreria, texture, varianti, parti, temi, legenda e abaco. La tavolozza in colonna ha una riga per gruppo: il più in fondo apre gli altri comandi sul posto e resta aperto.
3. [fatto] **Libreria**: da 695 a 1407 voci, da 106 a 147 texture, da 176 a 448 regole, da 102 a 124 stratigrafie. Categorie nuove: "Scuola, cura, commercio, lavoro" e sport. Nodi e stratigrafie si sfogliano a parti, le regole per tema.
4. [fatto] **Abaco** e **tipologie di porte, finestre e pilastri** (`moduli/abaco.md`).
5. [fatto] **Nodi che seguono gli strati** (contratti, M10), con i menu nella scheda della voce.

### Cambiato per tutti

1. Nelle prove a schermo un pulsante della tavolozza che sta dietro il più si tocca con `p.click(await strumento(p, 'taglia'))`, una voce di una fila corta con `filaVoce`.
2. I comandi meno usati ora sono nella tavolozza come pulsanti nascosti con `data-altri`.
3. Limiti delle prove: strumenti dell'assistente 128.000 caratteri, istruzioni 100.000 (`progetto.md`, punto 30).
4. I codici delle tipologie contro terra sono CT01, perché F01 è delle finestre.

### Da dove riprendere

1. Far guardare all'autore le voci nuove, soprattutto nodi e piante tipo: sono schemi adattati.
2. Verifica termica, quando ci sono i dati dei materiali; computi e stima (blocco N).

## Dopo la 0.9 - decisioni per il passaggio al modello

Solo documenti: nessun codice è cambiato, la versione resta 0.9.0.

### Fatto

1. [fatto] **`piattaforma.md`**: idee, decisioni, prove e blocchi da T a Z per portare lucido dal disegno al modello. È il documento da cui partire.
2. [fatto] **Prova fuori dalla repo**: il motore gira senza browser e, da una descrizione breve, dà piante in DWG. Sezione, prospetto, IFC e 3D venivano da script esterni, da riscrivere nel motore.
3. [fatto] `progetto.md` (sezioni C ed E), `piano.md` e `LEGGIMI.md` rimandano al documento nuovo.

### Trovato

1. Con un menu aperto, la scheda del suggerimento copre le prime voci (`piattaforma.md`, L2). Non corretto.

### Da dove riprendere

1. Blocchi T, U, V, W, X, Y, in quest'ordine (`piattaforma.md`, M). La prova di node, git e rete in una chat vera è riuscita.
2. Un blocco alla volta: contratti, codice, prove, documenti, commit. Ogni blocco deve lasciare l'app funzionante e i disegni di prima leggibili.
3. I blocchi Z, N, N2 e Z2 restano da studiare.

## Blocco T - skill e motore da terminale

### Fatto

1. [fatto] **Motore da terminale** (`motore/`, `moduli/skill.md`): istruzioni a pezzi, ricerca in libreria e fra le regole, disegno da un elenco di comandi in `.lucido`, DWG, DXF, SVG e PNG, lettura di un file.
2. [fatto] **Skill** (`skill/SKILL.md`): un file solo, che scarica il ramo main e fa partire il motore. Il pacchetto lo fa la build e si scarica dalle Impostazioni, anche senza rete.
3. [fatto] **Via IS** dall'app: comando, voce del menu File, pulsante nella finestra di EC, icona.
4. [fatto] **Prove su GitHub** a ogni richiesta di unione e su main (`.github/workflows/prove.yml`).

### Scelte

1. L'anteprima PNG la scrive il motore da sé: non si sa quali programmi ci siano nell'ambiente di una chat.
2. Chi carica il motore senza pagina è uno solo, `motore/carica.mjs`: lo usano le prove e il programma.
3. Con un errore nell'elenco non si scrive nessun file: un disegno a metà si scambia per finito.
4. **Vano N** è il posto fra tutti i vani: dare un nome a uno non rinumera gli altri, come faceva prima. `etichettavani` accetta anche un punto dentro il vano.
5. `inserisci` con `aggancia` e nessun muro entro 0,50 m ora dà errore: prima metteva il blocco in mezzo alla stanza senza dirlo. Con il mouse non cambia nulla.
6. Provata da chi aveva solo la skill, con un bilocale: le istruzioni hanno guadagnato l'ordine di lavoro per un alloggio, la scala da scegliere, che cosa perde il DWG e i valori ammessi dei filtri.
7. Il primo giro delle prove su GitHub ha trovato ciò che qui non si vede: un avviso del DXF lungo quasi quanto la sua riga, ora accorciato, e tre attese mancanti nelle prove a schermo.

### Visto e non fatto

1. Arredi uno sopra l'altro, contro un muro o davanti a un'anta: nessun avviso. È una regola del blocco X.
2. Il nome del vano va al centro e può coprire gli arredi: lo si sposta a mano.
3. Le scritte dentro i simboli (FR, LS) girano con il blocco.

### Da dove riprendere

1. L'autore prova la skill in una chat nuova, e accende nelle impostazioni della repo il blocco dell'unione con le prove rosse.
2. Blocco U. I blocchi V, W e X aggiungono i loro verbi a `VERBI` in `motore/lucido.mjs`: la skill non va ricaricata.

## Blocco U - icone e scheda sui menu

### Fatto

1. [fatto] **Icone**: i menu ora le mostrano, e ne ha una ogni comando, ogni voce di menu e ogni voce del clic destro. Le nuove sono in `src/52-icone.js`, sezione "voci di menu".
2. [fatto] **Prova che lo mantiene** (`prove/icone-schermo.test.mjs`): una voce senza icona, o con la stessa di un'altra nello stesso menu, la fa fallire.
3. [fatto] **Scheda sui menu**: con un menu aperto hanno la scheda solo le sue voci, di lato.

### Scelte

1. L'icona di una voce la dà `voceIcona(voce)` (`55-disposizione.js`): quella dichiarata, oppure quella del suo comando. Chi registra una voce senza comando scrive `icona`.
2. La scheda manca a tutto ciò che sta fuori dal menu aperto, non solo alla barra dei menu: coprirebbe il menu allo stesso modo. F1 sul pulsante sotto il puntatore apre la sua voce della Guida come prima.
3. Le voci con la spunta (pannelli, disposizioni, opzioni) hanno la spunta al posto dell'icona.

### Da dove riprendere

1. Blocco V: prima i contratti (B, H6, M), poi il codice. `VERBI` in `motore/lucido.mjs` è il posto dei verbi nuovi.

## Blocco V - modello dell'edificio

### Fatto

1. [fatto] **Piani, solai, tetti, travi, vani** (`moduli/modello.md`): comandi PI, ED, SOL, TET, TRA; EV crea oggetti `vano` con la superficie viva. Pannello Edificio.
2. [fatto] **Descrizione dell'edificio**: un JSON breve diventa un edificio a più piani, dal terminale (`node motore/lucido.mjs edificio`), dalla skill e dalla finestra EC.
3. [fatto] **Altezze**: ogni misura che nessuno ha scritto è dichiarata.

### Scelte

1. **Piani come zone affiancate** nello spazio modello, non come disegni o lucidi separati: le piante restano visibili insieme, e un disegno già fatto entra nel modello senza toccarlo. Il piano di un oggetto è dove sta.
2. **Forma della descrizione** cambiata rispetto alla prova di `piattaforma.md`, C5: il perché e le differenze sono in `moduli/modello.md`, D6.
3. **EV crea oggetti, non testi**: una superficie scritta invecchia. I testi di prima valgono ancora come nomi.
4. **Tetti solo convessi**: il metodo è esatto e corto. Una pianta a L si copre con due tetti.
5. **Strumenti dell'assistente** sotto i 128.000 caratteri senza alzare il limite: non si ripete più, a ogni punto, che ha due numeri (`assPuntoCorto`).

### File di altri moduli toccati

`22-documento` (controllo dei piani), `34-elenco` e `64-elenco-schermo` (descrizione, `dove`), `37-edilizia` (contorni divisi dai nomi, contorno esterno), `37-edilizia-ante` e `67-edilizia-pilastri` (altezza del pilastro), `37-legende`, `37-tipologie` e `67-tipologie-comandi` (strati di solai e tetti), `67-edilizia-comandi` (EV, altezza di un vano aperto), `38-assistente`, `45b-guida-indice` (capitolo).

### Da dove riprendere

1. Blocco W. I solidi partono da `mdlQuadro` e `mdlAlzato`.
2. **Manuali**: dal Drive si leggono solo le prime 80 pagine di Neufert, e di Allen nulla, perché i file superano i 10 MB che il collegamento concede. Serve una scelta dell'autore prima dei blocchi X e Y.

## Blocco W - viste e tre dimensioni

Versione 0.13.0. Documento: `moduli/viste.md`; contratto: sezione O.

### Fatto

1. [fatto] **Sezioni, prospetti, assonometrie**: comandi SZ e VS. Sono oggetti del disegno, seguono il modello, vanno in tavola, DXF e DWG.
2. [fatto] **Vista 3D e cubo di navigazione**: comando 3D, stessa selezione e stesse proprietà della pianta, edificio fino a un piano scelto.
3. [fatto] **IFC4** in scrittura, dall'app e dal terminale, con identificativi che non cambiano rifacendo il file.
4. [fatto] **Descrizione dell'edificio**: chiavi `viste` e `sezioni`.

### Scelte sulle voci [proposto] di `piattaforma.md`

1. **D2, trascinare il cubo per ruotare**: com'era proposto. In più si scelgono spigoli e vertici.
2. **D3, la pianta resta quella di oggi**: com'era proposto. Alto sul cubo riporta alla pianta com'era, con zoom e posizione.
3. **D4, in 3D si guarda, si sceglie e si cambiano le proprietà**: com'era proposto. Un comando che chiede un punto riporta alla pianta e lo dice.
4. **D5, tablet e telefono**: si guarda, si gira e si sceglie, come sul computer.

### Altre scelte

1. **Cubo senza three.js**: disegnato su una tela propria, c'è anche in pianta senza scaricare la libreria.
2. **Linee nascoste esatte** e non da un'immagine: le viste si quotano e vanno in DWG come linee.
3. **three.js non minificata**: il pacchetto di npm non ha più la versione minificata di `three.module.js`, e i file restano quelli originali.
4. **Viste che costano**: nell'app si rifanno quando ci si ferma (`VST_PIGRO`).
5. **Strumenti dell'assistente**: restano sotto i 128.000 caratteri (127.705). La sigla sta fra parentesi senza la parola "sigla". Il margine è quasi finito: il prossimo comando dovrà guadagnarsi il posto, o si cambia il modo di mandarli.

### File di altri moduli toccati

`22-documento` (contatori `modello` e `sezioni`), `37-modello-elementi` e `37-scale` (`tocca`), `37-modello-descrizione` (viste e sezioni), `37-m-abaco` (`abaQuanteAnte`), `38-assistente` (sigla), `45b-guida-indice` (capitolo), `servizio/sw.js` e `build.mjs` (three.js in memoria al primo uso), `motore/` (formato ifc, istruzioni, segno ±).

### Da dove riprendere

1. L'autore ha guardato e approvato 3D, sezioni e prospetti: si passa al blocco X.
2. **Manuali**: che cosa cercare e in quale forma sta in `consegna-manuali.md`; le tabelle da riempire in `misure/`. Le riempie chi può aprire i manuali interi.
3. **Blocco X**, poi **blocco Y** da sanitari, cucina e arredi: esempi in pianta, prospetto, sezione e 3D, e le altre categorie dopo l'ok dell'autore.
4. Le richieste di unione si uniscono solo con l'ok dell'autore. Z, N, N2 e Z2 non si toccano.
5. **Da provare a mano**: un IFC in un programma BIM, il 3D su un telefono vero.

## Strumenti dell'assistente a richiesta

Versione 0.13.1. Documento: `moduli/assistente.md`, D7 e D8; contratto: D1, punto 5.

### Fatto

1. [fatto] **Strumenti a richiesta**: sempre presenti 30 strumenti (30.783 caratteri), gli altri 98 comandi si caricano con `cerca_strumenti`. Il limite non riguarda più i comandi nuovi.
2. [fatto] **Conversazioni riprese dopo un aggiornamento**: il servizio può rifiutare il ragionamento nato con altri strumenti o istruzioni. Ora si toglie, e la conversazione continua.

### Scelte

1. **Ricerca di lucido e non del servizio**: cerca in italiano nel registro, e si prova senza rete.
2. **Elenco dei nomi nella descrizione della ricerca**: il modello sa che cosa esiste e di solito carica per nome, senza tentativi.

### Da dove riprendere

1. I punti della voce "Blocco W": manuali, blocco X, blocco Y.
2. **Da provare con la chiave vera**: una richiesta che usa un tetto o una tavola; che la ricerca parta, e la spesa prima e dopo.

## Manuali e blocco X: le regole come controlli

Versione 0.14.0. Documento: `moduli/controlli.md`; contratto: P. Tabelle: `misure/`, istruzioni in `consegna-manuali.md`.

### Fatto

1. [fatto] **Tabelle dei manuali**: 116 altezze con la loro fonte, 234 regole controllate sulla pagina (due corrette: ACCESSIBILITA-03 e 04) e 18 nuove.
2. [fatto] **Regole in libreria** allineate alla tabella: 46 non sono più da verificare.
3. [fatto] **Controlli**: comando CT, pannello Controlli, voce nella Guida, esiti nella descrizione che dà il terminale.
4. [fatto] **Banco di prova**: 178 ambienti tipo senza errori; otto avvisi spiegati in `moduli/controlli.md`, D.

### Scelte

1. **Tre esiti**: errore se non si può usare, avviso sotto il minimo, consiglio se si può fare meglio. L'anta che si apre solo in parte ma lascia passare è un consiglio.
2. **Nessuna misura nel codice dei controlli**: si leggono dal testo della regola.
3. **Altezze presunte fuori dai controlli**: l'app dice quali sono.
4. **Regola corretta dal banco**: STANZE-01 e 02 valgono per il letto matrimoniale; per due letti singoli c'è STANZE-07, dalla stessa pagina.
5. **Accessibilità solo a richiesta**, con le misure di Neufert segnate da verificare: andranno cambiate con quelle della norma italiana.
6. **File di altri moduli toccati**: `37-libreria-regole.js` (regole), `45b-guida-indice.js` (una voce), `motore/lucido.mjs` e `motore/istruzioni.js` (esiti dei controlli), `prove/disposizione-schermo.test.mjs` (l'elenco dei pannelli è più lungo di una riga: la prova ora scorre fino alla voce).

### Da dove riprendere

1. **Blocco Y**: sanitari, cucina e arredi in tre dimensioni, con le altezze di `misure/altezze.csv`. Le altre categorie dopo l'ok dell'autore.
2. Regole che ancora non si provano: `moduli/controlli.md`, C.

## Blocco Y, prima parte: sanitari, cucina e arredi in tre dimensioni

Versione 0.15.0. Documento: `moduli/viste.md`, C9-C14; contratto: O6.

### Fatto

1. [fatto] **Forme** per 111 voci, una funzione per famiglia, con le altezze di `misure/altezze.csv`. Doccia: piatto, asta e soffione a 2,10, niente cabina.
2. [fatto] **Ovunque dalla stessa forma**: sezioni, prospetti, assonometrie, vista 3D, IFC (apparecchi sanitari, elettrodomestici, mobili). In Proprietà compare l'altezza; se non ha una fonte si chiama "Altezza tipica".
3. [fatto] **Prove**: ingombro uguale al simbolo in pianta, altezza uguale alla tabella, solidi chiusi, massimo di linee, distanza minima sulla carta.

### Scelte

1. **Tre livelli**: 1:50 dettaglio, 1:100 forma, oltre volume.
2. **Due linee di arredo a meno di 0,30 mm sulla carta diventano una**: il conto si fa nella vista, così vale a ogni scala e per ogni pezzo accanto a un altro.
3. **Lucido spento, arredo tolto** da viste, 3D e IFC. Per muri e tetti resta com'era: un prospetto non li perde.
4. **Niente rubinetti e maniglie**: nessuna misura trovata, e sulla carta si impastano.
5. **Ciò che in pianta è tratteggiato non ha forma**: letti a scomparsa chiusi, tavolo allungabile chiuso.
6. **Le voci di fronte** (BASE-60-FRONTE e le altre quattro) restano disegni.
7. **File di altri moduli toccati**: `22-documento.js` (un contatore in più, `arredi`), `37-viste-*.js` e `67-viste-3d.js` (livelli, sfoltimento, materie, spigoli pronti, classi IFC), `47-aiuto-viste.js`.

### Da dove riprendere

1. **Ok dell'autore sugli esempi**, poi le altre categorie: verde, mezzi, persone, serramenti, sport, pubblici, urbano, esterni, scale, accessibilità. Per ognuna servono prima le altezze con la fonte.
2. **Accessibilità**: le misure della norma italiana al posto di quelle di Neufert.

## Blocco Y, seconda parte: tutti gli altri oggetti in tre dimensioni

Versione 0.16.0. Documento: `moduli/viste.md`, C9-C18; contratto: O6.

### Fatto

1. [fatto] **Forme** per altre 229 voci: verde, mezzi, persone, serramenti, sport, luoghi pubblici, arredo urbano, esterni, scale e ascensori, accessibilità. In tutto 340.
2. [fatto] **Altezze** con la loro fonte in `misure/altezze.csv`: 345 righe, 92 tipiche.
3. [fatto] **Altezza regolabile** in Proprietà per alberi, lampioni, cancelli, porte speciali e portoni.
4. [fatto] **Lucernari e finestre da tetto** sul manto, con la sua pendenza.
5. [fatto] **IFC**: verde, ascensori e scale mobili hanno la loro classe; mezzi, persone e serramenti messi come simbolo sono elementi generici con il loro nome.
6. [fatto] **Prove** estese a tutte le categorie: ogni voce ha un'altezza, oppure è piana o disegnata in alzato per una ragione scritta.

### Scelte

1. **Aperto in pianta, chiuso in 3D**: porte, cancelli, portoni. Per queste voci la prova chiede che la forma stia dentro il simbolo, non che sia uguale.
2. **Linee contate come si leggono**: i tratti in fila di una curva sono una linea sola. Una fila di biciclette o un'aiuola sono più pezzi, e il massimo cresce con loro.
3. **Alberi a forma semplice**: chioma tonda o a cono, senza foglie.
4. **Persone stilizzate**: servono a dare la misura.
5. **Ascensori**: cabina e porte, il vano sono i muri.
6. **File di altri moduli toccati**: `67-viste-3d.js` (tinte delle materie nuove), `37-viste-ifc.js` (un'altezza data a mano non è presunta), `47-aiuto-viste.js`.

### Da dove riprendere

1. **Lato da muro**: oggi un pezzo da parete si appoggia al muro solo quando il cursore gli è vicino. Proposta all'autore: che ci stia sempre, e che ci torni quando si sposta.
2. **Accessibilità**: le misure della norma italiana al posto di quelle di Neufert.
3. **IFC** da aprire in un programma BIM.

## Bozze dei blocchi che restano

Solo documenti e strumenti in `docs/bozze/`: nessun file dell'app è cambiato, la versione resta quella.

### Fatto

1. [fatto] **`bozze/bozze.html`**: una scheda per Z, N, N2, Z2, verifica termica e voci piccole, con finte finestre dell'app, comandi, dati, file e contratti proposti.
2. [fatto] **Dati veri sotto le bozze**: computo di 52 righe dagli strati, piante per tema, assonometrie per fase, quattro immagini dalla vista 3D, trasmittanza del muro M01 uguale al caso di prova.
3. [fatto] **`bozze/computo-casa-di-prova.xlsx`**: il computo con le formule; prezzi e rese da scrivere.
4. [fatto] **`bozze/LEGGIMI.md`**: che cosa è vero e che cosa è bozza, che cosa ha mostrato la prova, le 27 scelte da prendere con il loro codice.

### Scelte

1. **Una casa sola** per tutte le bozze: quella dell'esempio del motore, con strati della libreria, pilastri, travi e simboli degli impianti.
2. **Niente prezzi e niente rese inventati**: i prezzi sono vuoti, le rese sono segnaposto dichiarati.
3. **Fuori dall'app**: gli strumenti stanno in `docs/bozze/` e usano il motore com'è.

### Da dove riprendere

1. L'autore guarda la pagina e risponde alle scelte (`bozze/LEGGIMI.md`, D). Poi si aggiorna `piattaforma.md` e si parte dal blocco Z.
2. I punti della voce "Blocco Y, seconda parte" restano aperti: lato da muro, accessibilità, IFC.

