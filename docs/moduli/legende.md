# lucido - legende automatiche

Che cosa fa, come è fatto, che cosa devono sapere gli altri moduli, limiti.

## A. Che cosa c'è

| File | Contenuto |
|---|---|
| `src/37-legende.js` | motore senza pagina: `datiVoce`, fonti (`legFonte`), raccolta delle voci, correzioni, disegno, tipo `legenda` |
| `src/67-legende-comandi.js` | comandi, provati con node |
| `src/67-legende-pannello.js` | pannello Legenda (compare quando è selezionata una legenda), voce di menu, icone |
| `src/17-legende.css` | stile del pannello |
| `src/47-aiuto-legende.js` | voce di aiuto `legende` |
| `prove/legende.test.mjs`, `prove/legende-schermo.test.mjs` | prove senza browser e a schermo |

## B. Comandi

| Comando | Sigla | Che cosa fa |
|---|---|---|
| `legenda` | LEG | mette una legenda; opzioni Elenca, Titolo, Colonne, Conteggi |
| `legenda-imposta` | LEI | che cosa elenca, da dove legge (lucidi, zona, tutto), aspetto, titolo di un gruppo |
| `legenda-voce` | LEV | riscrive, nasconde, sposta una voce; toglie le correzioni o una voce a mano. Senza `voce` elenca voci e chiavi |
| `legenda-aggiungi` | LEA | aggiunge una voce scritta a mano, con un campione di area, linea o blocco |

Se nel disegno c'è una sola legenda, o una è selezionata, non serve indicarla.

## C. Forma dei dati

1. I campi dell'oggetto sono nei contratti, C2. Le voci non si salvano: si rileggono a ogni revisione del documento: una legenda può leggere tutto il disegno, quindi non dichiara `dipende`.
2. `fonti` è l'elenco ordinato delle fonti; se manca valgono muri, aree, linee e percorsi (`tracciati`), simboli. `da`: `{ lucidi: [id], zona: [[x, y], [x, y]], tavola: 't31', finestra: 'f2' }`; senza `finestra` valgono tutte quelle della tavola, con i segni della scala della prima.
3. `correzioni`: `{ [chiave]: { descrizione, nascosta } }`. `ordine`: elenco di chiavi. `titoli`: `{ [fonte]: titolo }`. `aggiunte`: `[{ id, descrizione, campione, gruppo, blocco, motivo, passo, colore, tipoLinea, valore }]`.
4. Le chiavi sono stabili e cominciano con il genere: `blocco:LAVABO`, `muro:l2|300`, `area:l9|pieno`, `vano:Cucina`, `linea:continua|rosso|0.5`, `lucido:l3`, `categoria:arredi`, `mano:v1`. La stessa chiave vale in tutte le fonti.

## D. Che cosa devono sapere gli altri moduli

1. **Una fonte nuova** si aggiunge dal proprio file con `legFonte({ nome, titolo, ordine, raccogli })` (contratti, C7). Compare da sola nel pannello e nei comandi. Il file va dopo `37-legende.js` nell'ordine dei nomi, per esempio da `37-m` in poi o fra i 60.
2. **Un insieme di oggetti dato**: `legRaccogli(doc, oggetti, legenda)`. `legGuarda(doc, legenda)` dà il disegno e gli oggetti che la legenda legge: con una finestra, `tavOggettiVisibili` e la sua scala, ovunque la legenda si trovi e anche se sta dentro quella finestra.
3. **Che cos'è un oggetto**: `datiVoce(doc, oggetto)` è l'unico punto che decide chiave, titolo, descrizione e categoria. Un blocco senza titolo usa la sua descrizione, poi il nome reso leggibile.
4. **Millimetri di carta**: li converte solo `legMm(doc, mm)`, con `doc.scala`. Quando ci sarà una funzione comune si cambia lì.
5. **Stile proprio di una primitiva**: `colore`, `penna` e `tipoLinea` (contratti, C4) si leggono con `primStile`. Li rispettano tela, SVG, stampa, DXF, DWG, disegni collegati ed Esplodi.

6. **Libreria**: le linee (`tracciato`) e le superfici si chiamano come nella tabella dei segni, con chiavi `tracciato:siepe` e `superficie:prato`; i campioni sono quelli della scala letta, rimpiccioliti se non stanno nella casella. Ciò che a quella scala non si disegna non ha voce.

## E. Modifiche a file comuni

`45b-guida-indice.js`: la parola `legend` nel capitolo Libreria edilizia. `21-geometria.js` (`primStile`), `33-modifica.js` (Esplodi), `35-dxf.js`, `35-esporta.js`, `36-riferimenti.js`, `56-area.js`: una o poche righe ciascuno, solo per lo stile proprio delle primitive.

## F. Limiti

1. La legenda resta dritta: ruotandola o specchiandola si sposta solo il suo angolo. Scalandola non cambia grandezza, perché è in millimetri di carta.
2. La zona non segue il disegno quando lo si sposta.
3. Un oggetto a cavallo della zona si conta intero.
4. Porte, finestre, quote e testi non hanno una fonte loro: si vedono con la fonte Lucidi.
5. La lunghezza dei muri è la somma delle misure dei singoli tratti, sulla linea con cui sono stati disegnati.
6. La fonte Vani dà una voce per nome: cambiando il testo dentro il vano cambia anche la chiave.
7. Una finestra senza un centro scritto (le tavole di versioni vecchie) si legge dal centro del disegno senza le legende: se la legenda è lontana dal resto, i bordi possono non coincidere.
8. In una voce aggiunta a mano il valore non si calcola: è un testo.
