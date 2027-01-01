# lucido - abaco, e tipologie di porte, finestre e pilastri

Che cosa fa, come è fatto, che cosa devono sapere gli altri moduli, limiti. **Abaco** = tabella che nasce da un singolo disegno ed elenca solo i pezzi usati lì, con la scelta delle categorie. Non è una raccolta di figure.

## A. Che cosa c'è

| File | Contenuto |
|---|---|
| `src/37-tipologie.js` | tipologie di muri, porte, finestre, pilastri: controllo, campi, chi segue e chi no, `tplRicava` |
| `src/67-tipologie-comandi.js` | comando TIPOLOGIA |
| `src/37-m-abaco.js` | motore senza pagina: righe, colonne, figure, disegno, tipo `abaco`, CSV. Dopo `37-legende.js`, di cui usa `legGuarda`, `legRighe`, `legMm`, `datiVoce` |
| `src/67-m-abaco-comandi.js` | comandi, provati con node |
| `src/67-m-abaco-pannello.js`, `src/17-m-abaco.css` | pannello Abaco, voce di menu, voci del clic destro, icone |
| `src/47-aiuto-abaco.js` | voce di aiuto `edil-abaco` |
| `prove/abaco.test.mjs`, `prove/abaco-schermo.test.mjs`, `prove/tipologie.test.mjs` | prove |

## B. Comandi

| Comando | Sigla | Che cosa fa |
|---|---|---|
| `tipologia` | TP | `assegna`, `nuova` (da strati, da campi, o dal primo oggetto indicato), `modifica`, `ricava`, `rovescia`, `libera`, `elimina` |
| `porta`, `finestra` | PO, FIN | `tipologia`: il codice dà le misure. A mano l'opzione compare solo se il disegno ha tipologie di quel genere |
| `abaco` | ABA | mette l'abaco; senza punto cambia quello che c'è (è la via dell'assistente) |
| `abaco-imposta` | ABI | che cosa elenca, colonne, ordine, totali, da dove legge, aspetto |
| `abaco-riga` | ABR | nota, descrizione, nascosta; senza valori elenca righe e chiavi |
| `abaco-esporta` | ABE | file CSV per Excel italiano |

ABI, ABR e ABE non entrano fra gli strumenti dell'assistente, per il peso: titolo, testi, figure, ordine e totali li cambia con PROPRIETA, le note con la tipologia.

## C. Tipologie di porte, finestre, pilastri

1. `{ id: 'k9', di: 'porta', codice: 'P01', titolo, campi: { larghezza, altezza, anta, vetrata }, dati: { materiale: 'legno', note: 'REI 30' } }`. Campi per genere in `TPL_CAMPI`: finestra `larghezza`, `altezza`, `davanzale`; pilastro `forma`, `larghezza`, `profondita`. Sono i campi dell'oggetto, controllati con le sue stesse regole. `dati`: dizionario semplice, facoltativo.
2. Le misure stanno anche sul pezzo. Segue la tipologia chi ha tutti i suoi valori (`tplDelPezzo`); chi ne ha uno diverso è stato cambiato a mano, resta com'è e si conta (`tplDiversi`). Una misura che la tipologia non dice non conta, e quando la si aggiunge non si impone a chi ne ha già una.
3. Larghezza nuova: una porta tiene il cardine, finestre e porte a due ante il centro. Chi non ci sta nel suo muro resta com'era e il messaggio lo dice.
4. `ricava`: pezzi uguali, stessa tipologia; quelle uguali già presenti si riusano. Di un muro senza strati si sa solo lo spessore: la sua tipologia ha `campi: { spessore }` finché non riceve gli strati (`TP Modifica`).
5. Dati liberi letti dalla figura di una finestra: `ante` (numero) e `apertura` (battente, scorrevole, fissa, vasistas, anta ribalta). Se mancano, le ante sono quelle che il disegno mostra a 1:20 per quella larghezza.

## D. L'oggetto abaco

1. Campi: `pos`, `titolo`, `ordina` (`codice`, `misura`), `totali`, `testo` (2), `figura` (24), `larghezza` (0 = quanto serve), in millimetri di carta. Fuori dai campi dichiarati: `generi`, `colonne`, `da` (come nella legenda), `correzioni`. Le righe non si salvano.
2. `generi`: `porte`, `finestre`, `muri`, `pilastri`, `scale`, più le categorie dei blocchi (`LIB_CATEGORIE`), nell'ordine voluto.
3. `colonne`: solo le differenze dalla partenza, `{ lucido: true, figura: false }`. Una colonna che nessuna riga riempie si mostra solo se è chiesta.
4. `correzioni`: `{ [chiave]: { descrizione, note, nascosta } }`. Chiavi: `tipologia:k9`, `tipologia:k9|porta:...` per i modificati a mano, `porta:battente||800|0|a2100`, `muro:l2|300`, `blocco:LAVABO`.
5. Figure: tutte quelle di un genere alla stessa scala, la più grande fra quelle usuali che le fa stare; è scritta nella testata. Il prospetto è visto dalla parte in cui l'anta si apre: base delle linee sulle cerniere. La mano segue la convenzione dei simboli della libreria, scritta sotto la tabella.
6. Un abaco non conta se stesso, gli altri abachi, le legende e i blocchi che ne contengono; una legenda non conta gli abachi.

## E. Limiti

1. Una versione fino alla 0.8 apre il disegno e non disegna l'abaco, ma quando salva perde le tipologie di porte, finestre, pilastri e dei muri senza strati: `tplDocControlla` di allora toglie ciò che non conosce. I pezzi restano con le loro misure.
2. Senza altezza non c'è prospetto: resta la pianta con la larghezza.
3. Nelle porte a due ante, scorrevoli e a scomparsa la mano non si scrive. Di una finestra non si sa il verso di apertura: il prospetto è convenzionale.
4. La superficie dei muri è lorda e c'è solo se tutti i tratti della riga hanno un'altezza.
5. Ciò che sta dentro un blocco conta come quel blocco. La zona non segue il disegno quando lo si sposta.
6. Incollato in un altro disegno, un abaco perde note e righe nascoste delle tipologie, che là hanno un altro id.
7. Una tabella lunga non si divide: si fanno due abachi con generi diversi.
8. PORTAFINESTRA non ha l'argomento `tipologia`: si usa PORTA con una tipologia vetrata.
