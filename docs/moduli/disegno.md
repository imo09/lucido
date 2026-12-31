# Modulo 1 - disegno, modifica e agganci

Che cosa fa, dove sta, che cosa non fa. Il patto con gli altri pezzi è in `docs/contratti.md` (sezioni C2, C3, C4, D, E1, F2, G3).

## File

| File | Contenuto |
|---|---|
| `src/32-disegno.js` | motore: archi per tre punti e da centro, area e perimetro, geometria e resa della quota, linee del tratteggio, contorni chiusi presi dagli oggetti; registra i tipi `quota` e `tratteggio` |
| `src/33-modifica.js` | motore: offset, taglia, estendi, raccorda, esplodi |
| `src/33-agganci.js` | motore: `aggTrova` (il punto notevole più vicino al cursore) e `aggPolare` |
| `src/42-aiuto-disegno.js` | voci di aiuto `agganci` e `polare` |
| `src/62-disegno.js` | comandi POLILINEA, ARCO, RETTANGOLO, TESTO, QUOTA, TRATTEGGIO |
| `src/63-modifica.js` | comandi SPOSTA, COPIA, RUOTA, SPECCHIA, SCALA, OFFSET, TAGLIA, ESTENDI, RACCORDA, ESPLODI |
| `src/63-interroga.js` | comandi MISURA e AREA, di sola lettura e ammessi al tocco; mette il gruppo Interroga nella tavolozza |
| `src/63-agganci.js` | pagina: collega AGGANCIO e POLARE al mouse, disegna il segno, aggiunge icone e voci di menu |
| `prove/disegno.test.mjs` | 21 prove senza browser: numeri dei motori, ogni comando guidato, in un colpo e descritto |
| `prove/disegno-schermo.test.mjs` | 7 prove nel browser: tavolozza e menu, comandi con il mouse, agganci e guida polare con il loro segno, resa nei due temi, misure al tocco |

Il numero 12 (stile) non è usato: il modulo non aggiunge regole di stile né ruoli di colore. Il segno degli agganci usa il ruolo `--evidenza`, il suo cartellino `--rialzo`, `--contorno` e `--testo`.

## Comandi

| Comando | Sigla | In breve |
|---|---|---|
| polilinea | PL | spezzata aperta o chiusa; opzioni Chiudi e Indietro; Esc tiene i punti già dati |
| arco | A | tre punti, oppure opzione Centro: centro, inizio, fine (antiorario) |
| rettangolo | REC | due angoli opposti, oppure opzione Misure; nasce una polilinea chiusa |
| testo | T | punto, altezza, angolo, testo; l'ultima altezza resta proposta |
| quota | DIM | due punti e la posizione della linea; lineare (orizzontale o verticale secondo il cursore) oppure Allineata, Orizzontale, Verticale |
| tratteggio | H | contorno scelto per oggetti oppure opzione Punti; motivi linee, incrociato, pieno |
| sposta, copia | M, CO | punto base e arrivo; Copia continua finché non si preme Invio |
| ruota | RO | centro e angolo, scritto o con un clic; opzione Copia |
| specchia | MI | asse per due punti; Invio tiene gli originali |
| scala | SC | punto base e fattore; opzione Riferimento |
| offset | O | distanza, poi oggetto e lato quante volte si vuole |
| taglia, estendi | TR, EX | limiti scelti oppure Invio per tutti; un clic per tratto; Indietro |
| raccorda | F | due linee; opzione Raggio (resta per le volte dopo), zero fa lo spigolo |
| esplodi | X | polilinea in linee, blocco inserito nei suoi oggetti, quota e tratteggio in linee e testi |
| misura | DI | distanza, angolo, parti lungo X e Y |
| area | AR | area e perimetro per punti, oppure opzione Oggetto |

Tutti si chiamano anche in un colpo con `comandoEsegui` e hanno lo schema degli argomenti. I comandi che lavorano su più oggetti usano la selezione già fatta, se c'è. Gli oggetti dei lucidi bloccati restano dove sono e il messaggio dice quanti.

## Tipi di oggetto

1. `quota`: `da`, `a`, `linea`, `modo`, `altezza` (0,15 se manca), `testo`. Si disegna con due linee di riferimento, la linea di quota che sporge di mezza altezza, due tratti a 45 gradi e la misura in metri con virgola sopra la linea, sempre leggibile da sotto o da destra. La misura si ricalcola a ogni resa.
2. `tratteggio`: `contorno`, `motivo`, `passo` (0,10), `angolo` (45). Le linee passano per l'origine del disegno, così due tratteggi vicini con lo stesso passo combaciano. Oltre 1200 linee il passo si allarga da solo.

## Agganci

`aggTrova(doc, p, tolleranza, { da, modi })` guarda gli oggetti dei lucidi visibili, anche bloccati. Estremo, medio, centro, quadrante e inserimento vengono dal campo `agganci` di ogni tipo; per i tipi composti (blocchi inseriti, e i tipi degli altri moduli) estremi, medi e centri si leggono anche dalle primitive. Intersezione usa `primIncroci` fra le primitive vicine al cursore. Fra i punti a portata vince il più vicino; perpendicolare (serve il punto di partenza della richiesta) e vicino valgono solo se non c'è altro.

A schermo l'aggancio vale solo mentre un comando chiede un punto, una distanza o un angolo; ha ordine 20 fra gli aggiustatori e ferma la fila, quindi vince su SNAP e ORTO. La presa è di 10 pixel. Il tipo preso si legge in `#lavoro[data-aggancio]` (`estremo`, `medio`, ..., `polare`). POLARE ha ordine 55, dopo SNAP: guida sulle direzioni a multipli di 45 gradi. POLARE e ORTO si escludono: accenderne uno spegne l'altro.

## Limiti

1. Polilinea: solo tratti dritti. I tratti ad arco chiedono un campo nuovo nel tipo `polilinea` del nucleo e non sono stati fatti.
2. Raccorda (e Cima): solo fra due linee. Per polilinee, archi e cerchi il comando lo dice; una polilinea si può prima esplodere e poi riunire con Unisci.
3. Offset di una polilinea: spigoli vivi, nessuna pulizia degli incroci quando la distanza supera le rientranze.
4. Taglia: un tratto che non incontra limiti, o li tocca solo con un estremo, non viene tolto. Non c'è il taglio a recinto.
5. Estendi: non allunga polilinee chiuse né cerchi; un arco prosegue solo lungo il suo cerchio.
6. Tratteggio: non è legato al contorno, che viene copiato nel momento in cui nasce; niente isole (un contorno dentro l'altro dà due tratteggi sovrapposti); il contorno preso da cerchi e archi è una spezzata a passi di 5 gradi; non c'è la scelta con un clic dentro l'area.
7. Quota: solo lineare e allineata; niente quote in serie, angolari o di raggio. Una quota orizzontale o verticale ruotata resta orizzontale o verticale. Il testo non evita le linee quando lo spazio è poco. Nessuno stile di quota: conta solo l'altezza.
8. Agganci: un interruttore solo per tutti, senza scelta dei singoli tipi dalla pagina (il motore la prevede con `modi`). Niente tangente né parallela. Non c'è il prolungamento degli oggetti. Ai punti dei sottofondi ci si aggancia da quando i moduli sono uniti: sono una fonte in più (`aggFonte`), con il tipo `sottofondo`.
9. Guida polare: passo fisso di 45 gradi.
10. Esplodi: un blocco con oggetti su un lucido bloccato fa fallire tutto il comando, con il motivo.
11. Le anteprime delle trasformazioni mostrano al massimo 80 oggetti.
12. Misura e Area al tocco: i comandi sono ammessi e provati su tablet, ma il pulsante per avviarli lì è del modulo di revisione.

## Punti aperti

1. `prove/nucleo.test.mjs` elencava per nome tutti i comandi di sola lettura e tutti quelli ammessi al tocco: con Misura e Area l'elenco non poteva più essere chiuso. Le due righe ora controllano che quelli del nucleo ci siano.
2. Sigle: dopo l'unione nessuna si è scontrata con quelle degli altri moduli; lo controlla `prove/insieme.test.mjs`.
3. Il gruppo Interroga ora sta nella tavolozza: se un altro modulo vi aggiunge comandi con un'icona compaiono lì.
4. Passo della guida polare, presa degli agganci e scelta dei singoli agganci diventeranno preferenze insieme a SNAP e griglia (progetto, punto F6).
