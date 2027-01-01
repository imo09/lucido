# lucido - disposizione dell'interfaccia e clic destro (piano, blocchi B e C)

Note del modulo: che cosa fa, dove sta, come lo usano gli altri, che cosa non fa. Il patto fra i pezzi resta in `docs/contratti.md` (sezioni F2, G, H2, I).

## File

| File | Che cosa contiene |
|---|---|
| `src/12-disposizione.css` | bordi, forme della tavolozza, schede, trascinamento, Personalizza, menu con icone e spunte |
| `src/41-aiuto-disposizione.js` | voci di Guida `disposizione`, `personalizza`, `pannelli-posto`, `clic-destro` |
| `src/55-disposizione.js` | il modello, senza pagina: gruppi e schede dei pulsanti, posto dei pannelli, disposizioni salvate |
| `src/55b-disposizione-bordi.js` | i quattro bordi, le larghezze, il trascinamento dei pannelli e della tavolozza |
| `src/55c-disposizione-pulsanti.js` | tavolozza, fila, nastro con le schede, "Altri strumenti", spostamento dei pulsanti |
| `src/55d-disposizione-personalizza.js` | pannello Personalizza, menu Vista, sezione delle Impostazioni, comando DISPOSIZIONE, finestra "Lettura" |
| `src/58-contesto.js` | il clic destro: menu sul disegno e sull'interfaccia, le voci, `chiediValore` |
| `src/60-comandi-isola.js` | comando ISOLA |
| `src/33-agganci.js`, `src/63-agganci.js` | i tipi tangente, prolungamento e parallela; tipi accesi uno per uno; aggancio per un punto solo |
| `src/56-area.js` | i passi di griglia, snap e polare: `passoDi`, `passoImposta` |
| `prove/disposizione.test.mjs`, `prove/disposizione-schermo.test.mjs`, `prove/contesto-schermo.test.mjs` | le prove senza browser e quelle a schermo |

## Che cosa fa

1. **Due aspetti**, dagli stessi registri. Classica: menu e tavolozza. A schede: il menu File e le schede Inizio, Edilizia, Annota, Inserisci, Tavole, Vista. Si sceglie in Impostazioni, nel menu Vista, in Personalizza o con `DISP schede`.
2. **Un pulsante per ogni comando**. In classica, in colonna, ogni gruppo sta su una riga sola: l'ultimo pulsante è un più che apre sul posto tutti gli altri comandi del gruppo, e un meno che li richiude. I gruppi aperti restano aperti (`D.imp.gruppiAperti`). In fila, in alto o in basso, al suo posto ci sono i tre punti con un menu. I gruppi Vista, Tavole, File, Lucidi, Esterni e Sottofondi sono un pulsante solo. A 1280 x 800, con i gruppi chiusi, non si scorre. Con le schede ogni comando ha il suo pulsante; se manca spazio i meno usati restano con la sola icona. Ciò che ancora non ci sta va in "Altri strumenti".
3. **Quattro bordi**. Tavolozza e pannelli si trascinano dalla presa e dalla testata; un riquadro mostra dove si agganciano, Esc rinuncia. In alto e in basso stanno uno accanto all'altro. La larghezza si cambia dal bordo, anche con le frecce; doppio clic: quella di partenza.
4. **Personalizza** (menu Vista, Impostazioni, `DISP`): elenco dei comandi con la ricerca, pulsanti e gruppi che si trascinano, pannelli da mostrare e spostare, disposizioni salvate con un nome, Ripristina (che si annulla dall'avviso). Ogni spostamento ha anche un pulsante con un menu, quindi si fa da tastiera.
5. **Lettura** nella barra di stato è un pulsante: dice perché mancano gli strumenti; su un computer con la finestra piccola offre "Mostra comunque gli strumenti".
6. **Barra di stato a icone**. Il nome resta nell'etichetta e nella scheda. Clic destro: passo di griglia e snap, angolo di POLARE, tipi di aggancio uno per uno. Sono preferenze del dispositivo.
7. **Clic destro**. Sul disegno a riposo apre il menu dell'oggetto o del vuoto; durante un comando è Invio; Maiusc e tasto destro scelgono un aggancio per un punto solo, anche con AGGANCIO spento. Vale anche su lucidi, pulsanti, gruppi, testate dei pannelli, blocchi della Libreria, linguette, carte del Tavolo. Da tastiera: tasto Menu o Maiusc+F10.
   - Su un quadratino della selezione: aggiungi o togli il vertice. Su una legenda: aggiungi o correggi una voce, imposta. Su un blocco: cambia variante.
   - Su una voce della Libreria: inserisci, varianti, al posto dei selezionati, preferiti, blocchi personali.
   - Su una finestra di una tavola: entra, scala, adatta, ruota, bordo, blocco, sottofondi, lucidi solo qui, oggetti nascosti, nome, duplica, elimina.
   - Sul foglio: nuova finestra, disposizione, formato, cartiglio con dati, revisioni, modifica e salvataggio, stampa, Tavolo, Modello.
   - Dentro una finestra: il menu del disegno, con nascondi in questa finestra, mostra i nascosti, torna al foglio.
8. **Tre agganci nuovi**. Tangente parte acceso. Prolungamento e parallela partono spenti e lavorano su segmenti di riferimento: ci si ferma un quarto di secondo su un tratto; restano gli ultimi due, finché il comando non finisce.

## Comandi

| Comando | Sigla | In un colpo |
|---|---|---|
| `disposizione` | DISP | `DISP schede`, `DISP classica`, `DISP salva Rilievo`, `DISP apri Rilievo`, `DISP elimina Rilievo`, `DISP pannello Lucidi sinistra`, `DISP ripristina` |
| `isola` | ISO | `isola { azione: 'isola' o 'nascondi', oggetti }`, oppure `lucido` al posto di `oggetti`; `isola { azione: 'mostra' }` |

DISPOSIZIONE non cambia il disegno e non è un passo di Annulla. ISOLA cambia la visibilità dei lucidi: è un passo di Annulla.

## Forma dei dati

In `D.imp.disposizione` stanno solo le differenze dalla partenza (`aspetto`, `posti`, `misure`, `nascosti`, `strumenti`): la forma è descritta in testa a `src/55-disposizione.js`. `D.imp.disposizioni` è l'elenco di quelle salvate. `D.imp.passi` ha `griglia` (0: automatica), `snap`, `polare`; `D.imp.agganci` ha un sì o un no per tipo, solo per quelli toccati. Dati guasti tornano ai valori di partenza.

## Per chi aggiunge comandi e pannelli

1. Un comando compare da solo, nel gruppo del suo `gruppo` (o in `gruppoPulsanti`). L'icona è quella dichiarata o quella di `ICONE` con il suo nome; senza, il pulsante porta la sigla. `tavolozza: 'altri'` lo mette in "Altri"; `tavolozza: false` lo lascia fuori: si può aggiungere da Personalizza.
2. Un gruppo nuovo va nella scheda Inserisci, se non dice altro con `scheda` e `posto`.
3. Una voce di menu senza comando compare anche nelle schede: nel gruppo detto da `gruppo`, altrimenti in quello del suo menu.
4. Un pannello che serve solo in certi momenti dichiara `quando` (contratti, G): Tavola, Legenda e Proposta lo fanno. Un pannello che si apre e si chiude da sé dichiara `visibile` e `mostra` e avvisa con `notizia('laterale', id)`. Non deve chiudere gli altri. Se un comando porta il suo nome, il pulsante del comando lo apre.
5. Una voce del clic destro si aggiunge con `voceContesto` (contratti, G8). Se `comando` non esiste la voce non compare, quindi si può registrare anche prima del comando. Le voci si separano a ogni centinaio di `ordine`. Oggi, sul disegno: 10 ripeti, 20 vertici, legenda e variante, 100 modifica, 200 appunti, 300 selezione e lucidi, 400 proprietà e zoom, 500 finestra della tavola.
6. I luoghi `tavola` e `finestra` li apre `ctxFoglio` (`58-contesto.js`). Una voce per una finestra rilegge com'è adesso con `ctxFin(dati)`: con le spunte il menu resta aperto. Le voci di menu poco usate vanno in un sottomenu con `dentro`.
7. Un interruttore di stato con `opzioni: () => voci` ha il suo menu con il clic destro. Una domanda con un campo solo: `chiediValore({ titolo, etichetta, valore, controlla, fai })`.

## Limiti dichiarati

1. Nell'aspetto a schede la tavolozza è il nastro in alto e non si sposta; i pannelli sì.
2. Le voci di menu che non sono comandi non si spostano fra i gruppi del nastro.
3. In alto e in basso i pannelli si dividono la larghezza in parti uguali: si cambia solo l'altezza della striscia.
4. Le disposizioni salvate non hanno un ordine da scegliere e non si esportano da sole: entrano nella copia di sicurezza con le preferenze.
5. ISOLA e Nascondi lavorano su lucidi interi: il disegno non sa nascondere un oggetto solo.
6. Cambia variante lavora su un blocco solo: per più blocchi c'è Al posto dei selezionati, dalla Libreria, o SB.
7. Dentro una finestra ISOLA e Nascondi i lucidi valgono per tutto il disegno: per la sola finestra ci sono i suoi Lucidi e Nascondi in questa finestra.
8. Firefox con Maiusc e tasto destro apre il proprio menu: la stessa scelta è nel clic destro su AGGANCIO, "Per un punto solo".
9. Tangente vale dal punto di partenza verso un cerchio o un arco. Non c'è la tangente a due cerchi insieme.
10. Prolungamento e parallela leggono tratti dritti, non archi.
11. Su tablet e telefono al posto del clic destro c'è la pressione lunga sul disegno, con le sole voci ammesse (`docs/moduli/revisione.md`); non vale su pannelli, linguette e pulsanti.
