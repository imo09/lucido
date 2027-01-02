# lucido - maniglie e comandi aggiunti (blocco G)

Note del modulo: che cosa fa, dove sta, che cosa non fa. Il patto fra i pezzi resta in `docs/contratti.md` (C2 per i tipi, F2 per maniglie e appunti).

## File

| File | Che cosa contiene |
|---|---|
| `src/32-disegno-tipi.js` | i tipi `paragrafo`, `direttrice`, `ellisse`, `punto`, `retta` |
| `src/33-maniglie.js` | dove stanno le maniglie di ogni tipo e che cosa cambiano; vertici |
| `src/33-modifica-oltre.js` | geometria di serie, stira, unisci, spezza, dividi, cima, allinea; forma degli appunti |
| `src/42-aiuto-maniglie.js` | voce di aiuto `selezione-maniglie` |
| `src/62-disegno-tipi.js` | comandi che creano i tipi nuovi, e il poligono |
| `src/63-maniglie.js`, `src/63-maniglie-schermo.js` | comandi MANIGLIA e VERTICE; gesto con il mouse, segni sopra la tela, icone |
| `src/63-modifica-oltre.js`, `src/63-modifica-appunti.js` | gli altri comandi; appunti |
| `src/63-modifica-schermo.js` | icone, voci dei menu, eventi `copy`, `cut`, `paste` |
| `prove/maniglie*.test.mjs` | prove senza browser e a schermo; `maniglie-difetti` copre quattro errori corretti in Modifica |

## Maniglie

1. I quadratini degli oggetti scelti si trascinano, oppure si prendono con un clic e si posano con un altro. Valgono agganci, ORTO, POLARE e misure scritte. Esc lascia tutto com'era.
2. Ogni spostamento è il comando `maniglia` (`MG`): un solo passo di Annulla, aperture dei muri comprese (le porta `edilSegui`).
3. Estremi, vertici, medi, centri, quadranti, punti di mezzo degli archi, linea di quota, testo delle quote, larghezza e posizione di porte e finestre, semiassi. Un tondino ruota testi, blocchi, ellissi e rette.
4. Ctrl e trascinamento di un punto medio aggiunge un vertice; Ctrl e clic su un vertice lo toglie. Lo stesso con `VE`.
5. Oggetti scelti con una maniglia nello stesso punto si muovono insieme. Una maniglia passa davanti ai riquadri di selezione solo se il cursore ci è sopra.
6. Un pezzo della libreria appoggiato a un muro resta contro un muro, il più vicino al cursore; Libero lo stacca.

## Comandi

| Comando | Sigla | Note |
|---|---|---|
| serie | SR | rettangolare e polare; i numeri contano l'originale; al massimo 5000 oggetti |
| stira | S | riquadro, punto base, arrivo; con una selezione, solo quella |
| unisci | J | linee in fila, pezzi che si toccano, archi dello stesso cerchio |
| copia-proprieta | MA | stile sempre; altezze, motivi e punte fra oggetti dello stesso tipo |
| paragrafo, direttrice | MT, LE | una riga alla volta, Invio a vuoto per finire |
| copia-appunti, taglia-appunti, incolla | CAP, TAP, INC | anche Ctrl+C, Ctrl+X, Ctrl+V; non sono strumenti dell'assistente |
| spezza, dividi, cima, allinea | BR, DIV, CHA, AL | |
| ordine | DR | davanti, fondo, sopra o sotto un oggetto |
| ellisse, poligono, punto, retta | EL, POL, PT, XL | |
| maniglia, vertice | MG, VE | |

Nella tavolozza stanno serie, stira, unisci, testo su più righe e direttrice. Gli altri hanno `tavolozza: 'altri'`: stanno nel pulsante "Altri" del gruppo, nelle schede, nei menu e nella riga di comando. Copia proprietà e ordine sono nel menu Formato.

## Per chi usa il modulo

1. `manDi(doc, oggetto, braccio)` dà le maniglie: `{ nome, titolo, p, muovi(q) }`, dove `muovi` restituisce i campi che cambiano. Un tipo nuovo ne ha una per ogni campo `punto` e per ogni vertice di un campo `punti`.
2. `modAggiungiTutti(ctx, oggetti, altrimenti)` aggiunge copie e rimappa gli id fra loro (una porta copiata con il suo muro sta nel muro nuovo). Un oggetto cambiato o copiato conserva i campi che il programma non conosce (`modEredita`).
3. `modPrendi` e `modPosa` portano oggetti, lucidi e blocchi da un disegno a un altro. Un lucido con lo stesso nome si usa com'è; un blocco con lo stesso nome ma disegnato in un altro modo prende un nome nuovo (`NOME-2`).
4. Un campo di testo su più righe, nel pannello Proprietà, si apre in un riquadro: Invio scrive, Maiusc+Invio va a capo.

## Limiti

1. Le maniglie ci sono solo su computer, fino a 200 oggetti scelti, e non sugli oggetti dei lucidi bloccati.
2. Una porta scorre nel suo muro ma non passa a un altro. Trascinando un muro l'anteprima mostra il muro, non le sue aperture: seguono al rilascio.
3. Paragrafo: niente a capo automatico in una larghezza, niente grassetto. Direttrice: la freccia non segue l'oggetto che indica.
4. La retta di costruzione è lunga quanto il resto del disegno più un margine; dentro un blocco è lunga 10 m. Si stampa come le altre linee.
5. In DXF, DWG, SVG e stampa i tipi nuovi escono scomposti: ellisse in polilinea chiusa di 96 lati, retta in linea, paragrafo e direttrice in linee e testi. Rileggendo il file non tornano oggetti di quel tipo.
6. Un'ellisse non si taglia, non si spezza e non si copia in parallelo; si divide solo con i punti.
7. Unisci: i muri non si uniscono. Cima: solo fra linee e lati dritti.
8. Serie: le copie sono oggetti sciolti, non c'è una serie che si aggiorna.
9. Stira: un arco preso per un estremo si ricalcola per tre punti; cerchi, testi e blocchi si spostano interi.
10. Appunti: da menu e riga di comando si incolla ciò che è stato copiato nella stessa scheda, perché leggere gli appunti del sistema chiederebbe un permesso; Ctrl+V legge anche ciò che viene da un'altra scheda. I sottofondi non si copiano. L'anteprima mostra al massimo 80 oggetti.
11. Esplodi non passa ai pezzi i campi che il programma non conosce.
12. Il menu Modifica è più lungo di uno schermo da 800 px: scorre.
