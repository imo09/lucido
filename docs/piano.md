# lucido - piano dei lavori

Il lavoro diviso in blocchi, con le scelte già prese dall'autore. Un blocco è una sessione di lavoro a sé: chi lo apre legge `CLAUDE.md`, l'ultima voce di `handoff.md`, il blocco qui sotto e le sezioni dei contratti che indica. Le voci segnate [proposto] sono scelte di chi ha steso il piano: si possono cambiare senza chiedere se durante il lavoro si trova di meglio, scrivendolo nell'handoff. Le altre sono decise.

## A. Ordine

Le lettere sono nomi, non l'ordine. A ed E non dipendono da nessuno e si possono fare in qualunque momento.

| Ordine | Blocco | Contenuto | Dipende da | Stato |
|---|---|---|---|---|
| 1 | A | marchio, icone, schermata di avvio | varianti della 6a | fatto: 6a2 per ora, in `marchio.json` |
| 2 | B | interfaccia modificabile, disposizione classica e a schede, spiegazione di "Lettura" | - | fatto: `moduli/disposizione.md` |
| 3 | G | maniglie e comandi mancanti | - | fatto: `moduli/maniglie.md` |
| 4 | C | icone in basso, clic destro, passi e tipi di aggancio | B | fatto: `moduli/disposizione.md` |
| 5 | D | spazio carta: foglio, finestre, cartigli, modelli, vista Tavolo, stampa | - | fatto: `moduli/tavole.md` |
| 6 | E | importazione di un elenco di comandi, elenco degli oggetti di una proposta | - | fatto: `moduli/elenco.md` |
| 7 | P | studio del modello dei dati: disegno, computo, stima e modello informativo insieme [proposto] | - | fatto: `modello-dati.md` |
| 8 | F | libreria: definizione per scala, urbanistica e spazi esterni, famiglie, libreria personale | D, P | fatto: `moduli/libreria.md` |
| 9 | L | geometria, quote, edilizia | G, P | fatto: `moduli/geometria.md`, `moduli/libreria.md` |
| 10 | M | affidabilità e disegni grandi | D | fatto: `moduli/affidabilita.md` |
| 11 | H | sincronizzazione con Dropbox | D, F | fatto, spento finché manca la chiave: `moduli/sincronizza.md` |
| 12 | I | revisione da tablet e telefono | - | fatto: `moduli/revisione.md`; da provare su dispositivi veri |
| 13 | N | computi e stima | F, L, P | da definire, dopo V e Y |
| - | T - Z | skill per la chat, icone, modello dell'edificio, viste e 3D, regole, oggetti in 3D, strutture e impianti | - | decisi, da fare: ordine e scelte in `piattaforma.md` |
| - | Q | legende automatiche per aree, simboli, linee e lucidi | - | fatto: `moduli/legende.md` |
| - | R | stratigrafie, nodi e verifica termica e igrometrica | P, L | fatte stratigrafie, nodi, regole e filtri; la verifica termica aspetta i dati dei materiali |
| - | S | texture: menu, scala libera, editor per crearle | - | fatto: `moduli/texture.md` |
| - | - | attributi dei blocchi e modello informativo | P | sospeso |

## B. Blocco A - marchio

1. **Scelta dell'autore**: per ora la 6a2, Quarto con la L intera. La L fa da anta e da soglia, il quarto pieno ci poggia dentro.
2. **Un punto solo**: `marchio.json`. `node strumenti/marchio.mjs` rifà le icone e le varianti di `docs/marchio/` (su scuro, su chiaro, a un colore); la build mette il segno in testata e nella schermata di avvio. Per cambiarlo si cambia quel file.
3. **Schermata di avvio**: si traccia la L, poi il quarto si apre come una porta. Ferma con "riduci movimento".
4. **A 16 pixel** c'è un'icona a parte, `icone/icona-piccola.svg`, disegnata su pixel interi.

## C. Blocco B - interfaccia modificabile

1. **Due disposizioni a scelta**: classica (menu e tavolozza, quella di oggi, predefinita) e a schede, cioè un ribbon: File resta un menu, le altre voci diventano schede con i gruppi di pulsanti. Si sceglie nelle Impostazioni e in "Personalizza". Tutte e due nascono dagli stessi registri.
2. **Schede** [proposto]: Inizio (disegna, modifica), Edilizia, Annota, Inserisci (blocchi, sottofondi, file), Tavole, Vista.
3. **Che cosa c'è in partenza**: un pulsante per ogni comando di lavoro; i comandi dei sottofondi stanno raccolti sotto un pulsante solo. Oggi hanno un pulsante 27 comandi su 60; vanno disegnate le icone che mancano.
4. **Posizioni**: tavolozza, Lucidi, Proprietà, Sottofondi, Libreria e assistente si agganciano a sinistra, in alto, a destra o in basso. Niente barre staccate sopra il disegno. In alto e in basso i gruppi si ridistribuiscono in orizzontale; ciò che non ci sta va in un pulsante "altro".
5. **Trascinamento**: barre e pannelli si spostano sempre dalla testata, con l'indicazione di dove si agganciano. Pulsanti e gruppi si spostano solo in modo "Personalizza".
6. **"Personalizza"**: si apre dal menu Vista e dalle Impostazioni. Mostra l'elenco di tutti i comandi con ricerca, da trascinare dentro o fuori; ha "Ripristina". Ogni spostamento ha anche una via da tastiera (contratti, A punto 10).
7. **Disposizioni salvate**: con un nome, per esempio "Disegno" e "Tavole". Stanno nelle preferenze e restano proprie di ogni dispositivo: non si sincronizzano.
8. **Larghezza dei pannelli**: si cambia trascinando il bordo. Cade la regola che tiene aperta una sola colonna laterale alla volta (contratti, G punto 5).
9. **"Lettura"**: la parola nella barra di stato diventa un pulsante. Aprendola si legge perché mancano gli strumenti (finestra sotto 1000 px di larghezza o 560 di altezza, oppure dispositivo solo a tocco) e come riaverli. Su un computer con la finestra stretta c'è "Mostra comunque gli strumenti" [proposto].
10. **Contratti da cambiare prima del codice**: G (registri: posizione, gruppo e scheda di ogni voce), H2 (preferenze: disposizioni).
11. **Leggere**: contratti A, B, G, H2; `src/54-registri.js`, `src/58-pannelli.js`, `src/59-lavoro.js`, `src/11-stile-lavoro.css`.

## D. Blocco G - maniglie e comandi mancanti

1. **Maniglie**: quelle che oggi si vedono si trascinano, con agganci, ORTO, POLARE e valori scritti. Estremi, punti medi (sposta tutto), centri, vertici, punto d'inserimento, rotazione dei blocchi. Muri: le aperture seguono (`edilSegui`). Un trascinamento è un passo solo.
2. **Vertici**: aggiungere e togliere un vertice di una polilinea dalla maniglia.
3. **Comandi**, in quest'ordine: serie rettangolare e polare, stira, unisci, copia proprietà, testo su più righe, direttrice con nota, copia e incolla fra disegni. Poi: spezza, dividi, cima, allinea, ordine di visualizzazione, ellisse, poligono, punto, retta di costruzione.
4. **Regola**: ognuno con sigla di uso comune, uso guidato, uso in un colpo, testo di aiuto e prova.
5. **Leggere**: contratti C2, C3, C4, D, E1, F2; `docs/moduli/disegno.md`.

## E. Blocco C - icone in basso e clic destro

1. **Icone**: sostituiscono le parole GRIGLIA, SNAP, ORTO, POLARE, AGGANCIO, PENNE. Nome accessibile e scheda al passaggio restano.
2. **Clic destro su un'icona**: passo della griglia e dello snap, angolo del polare, tipi di aggancio da accendere uno per uno. Diventano preferenze.
3. **Agganci**: estremo, medio, centro, quadrante, inserimento, intersezione, perpendicolare e vicino ci sono già nel motore (`33-agganci.js`), manca la scelta dalla pagina. Nuovi: tangente, prolungamento, parallela.
4. **Clic destro sul disegno**: a riposo apre il menu; durante un comando vale Invio, come oggi. Maiusc più clic destro durante un comando apre gli agganci per un punto solo [proposto].
5. **Voci nel modello**: ripeti l'ultimo comando; con una selezione: sposta, copia, ruota, specchia, cancella, seleziona simili, porta su un lucido, isola, nascondi, proprietà; nel vuoto: incolla, zoom, seleziona tutto.
6. **Voci nello spazio carta**: su una finestra scala, lucidi, blocca, adatta, duplica, elimina; sul foglio modello, cartiglio, duplica tavola, stampa.
7. **Voci nell'interfaccia**: togli, sposta o aggiungi un pulsante, aggancia altrove; su un lucido, isola, blocca, seleziona i suoi oggetti, rinomina, elimina; su un blocco della libreria, inserisci, varianti, preferito; su una linguetta, rinomina, duplica, sposta, elimina.
8. **Registro nuovo**: `voceContesto({ dove, comando o fai, quando })`, così ogni modulo aggiunge le sue voci [proposto].
9. **Leggere**: contratti F2, G; `src/56-area.js` (il clic destro oggi è alla fine del file), `src/33-agganci.js`, `src/63-agganci.js`.

## F. Blocco D - spazio carta

1. **Oggi**: una tavola è solo il contorno del foglio sul modello (`tavolaRiquadro`); si crea e si elimina.
2. **Foglio**: bianco su un piano grigio, con gli inchiostri di stampa, anche nel tema scuro. Le misure sono in millimetri di carta.
3. **Finestre**: una tavola ne ha quante servono. Ognuna ha posizione e misure sul foglio, scala, centro, rotazione, lucidi visibili, oggetti nascosti uno per uno, bordo sì o no, blocco dell'inquadratura. Ciò che si nasconde in una finestra resta nel modello.
4. **Testi e quote**: oggi l'altezza di un testo è in metri, quindi a scale diverse esce diversa sulla carta. Serve un'altezza in millimetri di carta, che ogni finestra traduce con la sua scala. È il primo nodo da risolvere, prima delle finestre.
5. **Dettaglio dei blocchi**: ogni finestra usa quello della sua scala (`libOggettiPerScala`), non quello di `doc.scala`.
6. **Modelli**: per ogni formato da A0 ad A4, in orizzontale e in verticale. Disposizioni: una finestra intera, due affiancate, due sovrapposte, una grande con due dettagli, quattro uguali, pianta con prospetti e sezione. Le misure si calcolano dal foglio, non si scrivono dieci volte.
7. **Cartigli pronti**: fascia in basso, colonna a destra, riquadro nell'angolo, ridotto per A4 e A3. Ogni cartiglio sta con ogni disposizione.
8. **Margini** [proposto, da verificare sulle norme ISO 5457 e ISO 7200]: 20 mm a sinistra per la rilegatura, 10 mm sugli altri lati; riquadro delle iscrizioni largo 180 mm, che riempie giusto un A4 in verticale.
9. **Dati del cartiglio** [proposto]: committente, oggetto, indirizzo, titolo, numero della tavola, scala, data, redatto, verificato, revisioni, logo dello studio. I dati comuni si scrivono una volta per disegno; scala, numero e data si compilano da soli.
10. **Editor veloce del cartiglio**: righe e colonne da trascinare, celle con un campo, un testo o un'immagine, altezza e allineamento del testo. Si salva come modello proprio, valido in tutti i disegni.
11. **Vista Tavolo**: tutti i fogli affiancati, da riordinare trascinando; doppio clic per aprirne uno; da qui si scelgono i fogli da stampare.
12. **Stampa**: la tavola aperta, quelle scelte o tutte, in un PDF solo dalla stampa del browser. Da provare per primo: fogli di formato diverso nello stesso documento.
13. **Sottofondi**: oggi non si stampano. In ogni finestra si accendono o si spengono, e se accesi si stampano [proposto].
14. **Formati**: che cosa di una tavola entra in DXF e DWG è da decidere durante il blocco e da dichiarare.
15. **Contratti da cambiare prima del codice**: C1 punto 7 (forma della tavola), C2 (testo e quota), E1, H1.
16. **Leggere**: contratti C1, C2, E1, H1; `src/28-vista.js`, `src/35-esporta.js`, `src/65-formati.js`, `docs/moduli/formati.md`.

## G. Blocco E - importazione di un elenco di comandi

1. Richiesta, forma del file e scelte sono in `docs/importazione-comandi.md`.
2. **Ordine**: prima l'importazione con il controllo degli errori, poi l'elenco degli oggetti proposti, che serve anche all'assistente.

## H. Blocco F - libreria

1. **Oggi**: i blocchi hanno già tre definizioni (1:50, 1:100, 1:200), ma nessun comando cambia la scala del disegno: si vede sempre quella 1:100, anche in stampa.
2. **Definizione per scala**: il disegno del blocco cambia davvero da una scala all'altra. Livelli: 1:20 (spessori, rubinetti, cerniere, maniglie), 1:50, 1:100, 1:200, 1:500 (solo ingombro), 1:1000, 1:2000, 1:5000. Soglie [proposto]: fino a 1:35, 1:70, 1:150, 1:350, 1:700, 1:1500, 1:3500, oltre.
3. **Scala del disegno**: un comando la cambia, e nel modello si vede il dettaglio di quella scala; nella tavola vale quella della finestra.
4. **Anche porte, finestre e muri** cambiano definizione con la scala: a 1:20 telaio e battuta, a 1:200 il segno semplice.
5. **Famiglie**: un riquadro per tipo, che si apre su misure e stili. I nomi dei blocchi di oggi restano validi, così i disegni già fatti non cambiano.
6. **Sostituisci**: un blocco inserito cambia variante e resta al suo posto, con la sua rotazione.
7. **Libreria personale**: un blocco dell'autore vale in tutti i disegni; si esporta e si importa in un file.
8. **Pannello**: anteprima alle varie scale, preferiti, usati di recente.
9. **Urbanistica e spazi esterni**: categorie nuove, a tutte le scale fino a 1:2000 e 1:5000. Contenuto [proposto]:
   - verde: alberi, arbusti, siepi, aiuole, prati;
   - sosta e mezzi: stalli in linea, a pettine e a spina, stalli riservati, moto, bici, automobili, autobus;
   - strade: marciapiedi, attraversamenti, rotatorie, piste ciclabili, fermate;
   - arredo urbano: panchine, lampioni, cestini, fontane, pensiline, giochi;
   - spazi privati: piscine, pergole, recinzioni, cancelli, campi sportivi;
   - scala urbana: edifici pieni, isolati, confini, ferrovia, corsi d'acqua, curve di livello, punti quotati.
10. **Ciò che sparisce**: a 1:5000 una panchina di 2 m è lunga 0,40 mm sulla carta. Ogni elemento dichiara oltre quale scala diventa un segno convenzionale e oltre quale non si disegna più.
11. **Non sono tutti blocchi**: siepi, recinzioni, strade, confini e curve di livello sono linee con un loro tratto; prati e acqua sono campiture. Servono tipi di linea e motivi nuovi, anche in DXF e DWG.
12. **Segni convenzionali**: deciso, segni propri dell'app, dichiarati come tali e fatti per poter essere sostituiti in futuro con quelli di una legenda ufficiale.
13. **Coordinate grandi**: con le coordinate di una carta tecnica vanno verificati precisione, zoom e agganci.
14. **Leggere**: contratti C1 punto 6; `docs/moduli/libreria.md`.

## I. Blocco L - geometria, quote, edilizia

1. **Geometria**: polilinee con archi (oggi quelle di un DXF entrano divise), muri curvi, tratteggi con isole, scelta dell'area con un clic, tratteggio legato al contorno.
2. **Quote**: angolari, di raggio e diametro, in serie, da una linea di base; stili di quota; quota che segue l'oggetto misurato.
3. **Edilizia**: porte scorrevoli e a due ante, portefinestre, pilastri; specchio di un blocco fra le proprietà e verificato in DXF e DWG.
4. **Sospesi**: gli attributi dei blocchi, vedi la sezione O.

## L. Blocco M - affidabilità e disegni grandi

1. **Misura**: tempi di ridisegno con 10.000, 30.000 e 100.000 oggetti, poi indice spaziale.
2. **Copia di sicurezza con gli allegati**: a scelta, con il peso dichiarato prima. Promemoria se la copia è vecchia.
3. **Proposta e conversazione in attesa**: si salvano e tornano dopo una ricarica.
4. **Lettore di PDF**: si carica al primo uso e poi resta sul dispositivo, come il convertitore dei DWG. L'installazione scende di 2,9 MB; al primo PDF serve la rete.
5. **Ingombro dei testi**: misurato sul carattere vero.
6. **Scorciatoia** per aprire l'assistente.
7. **Sottofondi**: si scelgono con un clic sul disegno e si vedono anche in una proposta in attesa.

## M. Blocco H - Dropbox

1. **Riuso**: il modulo di plico (`src/78-dropbox.js` nella sua repo) ha già collegamento con PKCE, rinnovo dell'accesso, caricamento a pezzi ed errori. Si adatta, non si riscrive.
2. **Che cosa va su Dropbox**: i disegni con i loro allegati e la libreria personale, nella cartella Applicazioni/lucido. Non le disposizioni dell'interfaccia, non la chiave dell'assistente.
3. **Conflitti**: se lo stesso disegno è cambiato su due dispositivi restano tutti e due, il secondo come copia con la data nel nome. Cambia il contratto K punto 4, che oggi fa vincere il più recente.
4. **Eliminazioni**: segnate per 90 giorni, così un disegno eliminato non ricompare da un altro dispositivo.
5. **Si costruisce senza aspettare la chiave**: con la chiave vuota la sezione Sincronizzazione resta visibile, spenta, e dice che cosa manca; nelle prove risponde un servizio finto.
6. **La chiave dell'app** è un identificativo pubblico, non un segreto: con PKCE la "App secret" non serve e non va mai scritta da nessuna parte. Sta in un punto solo, letto dalla build.
7. **Che cosa fa l'autore**: su dropbox.com/developers/apps crea un'app "Scoped access", "App folder", con nome "lucido" (se è preso, un nome che cominci con lucido: la cartella su Dropbox prende quel nome); in "Permissions" accende `files.metadata.read`, `files.metadata.write`, `files.content.read`, `files.content.write` e conferma con "Submit"; in "Settings" aggiunge il Redirect URI `https://lucido.nautargo.com/` e consente i client pubblici; copia la "App key".
8. **Regola di sicurezza della pagina**: si aggiungono solo `https://api.dropboxapi.com` e `https://content.dropboxapi.com`.
9. **Leggere**: contratti H, K; file 39, 49, 72.

## N. Blocchi I e N

1. **I, tablet e telefono**: misura, nuvole di revisione, note, come nei contratti, K punti 1 e 2.
2. **N, computi e stima**: superfici dei vani, conteggio dei blocchi, metri di muro, poi voci e prezzi. Si definisce con l'autore prima di cominciare, sulla base del blocco P.

## O. Blocco P - modello dei dati

1. **Obiettivo dell'autore**: amalgamare disegno, computo, stima e il resto con il modello informativo. Se tutto in lucido o fra più app è ancora da decidere.
2. **Che cos'è il blocco** [proposto]: uno studio, non codice. Produce un documento con la forma dei dati e le scelte da prendere.
3. **Perché prima di F e L** [proposto]: le famiglie della libreria, i muri e le porte sono gli oggetti che un domani porteranno i dati. Decidere prima come si legano evita di cambiarne la forma due volte.
4. **Domande a cui risponde**: tipo e singolo pezzo (cambio il tipo, cambiano tutti); proprietà e materiali; stratigrafia dei muri; altezze e piani, anche restando in due dimensioni; codice di ogni oggetto per legarlo a una voce di computo; prezzari; scambio con altri programmi; che cosa resta in lucido e che cosa va in un'altra app.
5. **Attributi dei blocchi**: sospesi fino a qui. Sono campi di testo legati a un blocco (numero di una porta, lettera di una sezione, quota altimetrica), compilati all'inserimento.
6. **Che cosa non aspetta**: i dati del cartiglio (blocco D) sono della tavola, non attributi di un blocco.
7. **Cautela, da subito**: chi intanto tocca muri, porte, finestre e blocchi conserva i campi che non conosce, così si potranno aggiungere dati senza cambiare i disegni già fatti.

## P. Blocco Q - legende automatiche

1. **Richiesta dell'autore**: un sistema che faccia le legende da solo, per aree, simboli o altro.
2. **Che cos'è** [proposto]: un oggetto del disegno, tipo `legenda`, che si inserisce con un comando e si aggiorna da solo: le voci si leggono dal disegno a ogni cambiamento, non si copiano.
3. **Che cosa può elencare** [proposto]: aree (tratteggi e campiture, per motivo, colore e lucido; vani), simboli (blocchi inseriti, per nome o per categoria), linee (per tipo di linea, colore e penna), lucidi. Una legenda può averne una sola o più, in gruppi con un titolo.
4. **Ogni voce** [proposto]: un campione disegnato con lo stile vero dell'oggetto, la descrizione e, a scelta, il conteggio, la superficie o la lunghezza totale.
5. **Correzioni che restano** [proposto]: descrizione riscritta, ordine cambiato, voce nascosta, voce aggiunta a mano. Restano anche quando la legenda si aggiorna.
6. **Da dove legge** [proposto]: tutto il disegno, una zona, una selezione di lucidi o ciò che si vede in una finestra di una tavola (dopo il blocco D).
7. **Aspetto** [proposto]: titolo, colonne, larghezza, altezza dei testi e misura del campione.
8. **Formati**: in DXF e DWG esce scomposta in linee, campiture e testi.

## Q. Scelte dell'autore sul modello dei dati

Rispondono alla sezione F di `modello-dati.md`.

1. **Stima**: in lucido quantità, voci e totale del disegno; prezzari e commesse fuori. Se in un'altra app o in un modulo si vede dopo.
2. **Piani**: di norma uno per disegno, più piani ammessi.
3. **Codici delle tipologie**: li propone lucido (M01, P01, F01) e si riscrivono.
4. **Pezzi modificati a mano**: quando la tipologia cambia restano come sono, e l'app li conta come diversi.
5. **Strati**: un elenco modificabile, che comprende anche i raccordi ad angolo e i casi particolari, in particolare i nodi con ponte termico. Vedi il blocco R.
6. **Prezzari**: per cominciare voci proprie, a mano o da CSV; poi anche i prezzari regionali.
7. **Modello informativo, dati in DXF e DWG**: da decidere.

## R. Blocco R - stratigrafie, nodi, verifica termica e igrometrica

1. **Richiesta dell'autore**: strati dei muri con raccordi ad angolo, casi particolari e ponti termici; poi i dati tecnici e ambientali: andamento della temperatura dall'esterno all'interno, diagramma di Glaser per l'umidità, punto di rugiada.
2. **Fonti** (scelte dall'autore): Neufert, Architects' Data, quarta edizione inglese, 2012; Allen e Rand, Architectural Detailing, terza edizione, 2016. Servono per schemi e misure; le figure non si copiano, ogni voce cita la pagina.
3. **Fatto**: materiali, tipologie con strati, muri che le usano, stratigrafie pronte, nodi, ambienti tipo, regole, scale e rampe, filtri della libreria. Com'è fatto: `contratti.md`, sezione M; `moduli/libreria.md`, sezione G.
4. **Scelte dell'autore**:
   - "tipologia" è di che cosa è fatto un pezzo (M01, P01); "ambiente tipo" è un bagno o una cucina già composti;
   - i nodi prendono lo schema dalla fonte e gli strati dalle stratigrafie della libreria, con la scritta "Schema adattato";
   - il nodo **segue gli strati scelti** (fatto nella 0.9, comando NODO);
   - niente norme per ora: le misure che ne dipendono sono segnate da verificare;
   - la verifica termica si vede più avanti.
5. **Mancano per la verifica termica**: conducibilità, densità, calore specifico e resistenza al vapore dei materiali, da un testo europeo che darà l'autore. I due testi non le hanno in una forma utilizzabile: Allen e Rand ha valori americani, Neufert solo quelli dei suoi esempi. Nell'app i materiali non hanno nessun valore presunto.
6. **Due casi di prova pronti**, da usare quando si farà il calcolo (Neufert, pag. 471, rifatti a mano: tornano):
   - parete con cappotto: intonaco 1,00 cm, isolante 12,00 cm (0,040 W/mK), muratura 24,00 cm (0,990 W/mK), intonaco 1,00 cm (0,700 W/mK), resistenze superficiali 0,040 e 0,130: resistenza totale 3,427 m²K/W, trasmittanza 0,29 W/m²K;
   - tetto con travetti: resistenza totale 3,393 m²K/W, trasmittanza 0,295 W/m²K;
   - nella tabella della parete il peso dell'isolante è un errore di stampa: 32,6 invece di 3,6 kg/m².
7. **Passi che restano** [proposto]: (1) trasmittanza e temperature negli strati; (2) Glaser e punto di rugiada; (3) valore dei ponti termici preso da una fonte o scritto a mano. Il calcolo agli elementi di un ponte termico resta fuori finché non si decide altrimenti.
8. **Norme** [da verificare sui testi]: UNI EN ISO 6946 per la trasmittanza, UNI EN ISO 13788 per la condensa, UNI EN ISO 14683 e 10211 per i ponti termici.
