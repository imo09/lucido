# Modulo tavole - foglio, finestre, cartigli, stampa

File: `src/14-tavole.css`, `src/35-tavole.js` (motore), `src/35-tavole-cartigli.js`, `src/44-aiuto-tavole.js`, `src/65-tavole-comandi.js` (comandi, senza pagina), `src/65-tavole-schermo.js` (foglio, gesti, pannello, dati), `src/65-tavole-stampa.js`, `src/65-tavole-tavolo.js`, `src/65-tavole-editor.js`, `prove/tavole.test.mjs`, `prove/tavole-schermo.test.mjs`.

## A. Che cosa c'è

1. **Foglio**: bianco sul piano grigio, inchiostri di stampa anche nel tema scuro, misure in millimetri di carta. Un disegno di prima apre le sue tavole con una finestra grande come il foglio: sulla carta escono come uscivano.
2. **Finestre**: posto, misure, scala, centro, rotazione, lucidi spenti, oggetti nascosti, sottofondi, bordo, blocco. Un clic sceglie, si trascina per spostare, i quadratini ridimensionano, i bordi si attaccano a margini e finestre vicine, le frecce spostano di 1 mm (con Maiusc 10), Canc elimina. Passandoci sopra il contorno si vede tratteggiato. Accanto alla finestra scelta, o a quella in cui si è, sta una barra (`tavBarra`): scala con le misure solite o una da scrivere, Adatta, blocco, Entra o Torna al foglio, e i tre punti con lo stesso menu del clic destro. Proprietà descrive la finestra scelta. Con una finestra scelta gli strumenti Sposta, Copia, Ruota, Scala e Cancella valgono per lei: diventano l'opzione corrispondente di FT (`tavAlPosto`). Doppio clic entra: i comandi di disegno lavorano nel Modello, visto da lì. Esc torna al foglio.
3. **Testi e quote** in millimetri di carta (`altezzaCarta`), dettaglio dei blocchi secondo la scala della finestra.
4. **Sei disposizioni** calcolate dal foglio, da A4 ad A0, in orizzontale e in verticale: intera, affiancate, sovrapposte, dettagli, quattro, prospetti.
5. **Quattro cartigli**: `riquadro` (180 mm nell'angolo), `fascia`, `colonna`, `ridotto` (A4 e A3). Ognuno va con ogni disposizione; tutti tranne `ridotto` hanno le revisioni. In più i propri.
6. **Dati**: committente, oggetto, indirizzo, redatto, verificato e logo una volta per disegno; titolo, numero, scala e data si compilano da soli e si possono scrivere; revisioni per tavola.
7. **Editor del cartiglio** (`#cartiglio/<id tavola>`): bordi da trascinare o con le frecce, caselle con dato, testo o immagine, altezza, allineamento, etichetta. Salvato con un nome, vale in tutti i disegni del dispositivo (`D.imp.cartigli`); il disegno che lo usa lo porta con sé (`doc.cartigli`).
8. **Tavolo**: miniature, ordine trascinando o con i pulsanti, doppio clic apre, caselle per la stampa.
9. **Stampa**: la tavola aperta, alcune o tutte, in un PDF solo dalla stampa del browser, ogni pagina del suo formato. Provato con Chromium.

## B. Comandi

| Comando | Sigla | Che cosa fa |
|---|---|---|
| `tavola` | TV | azione nuova, cambia, duplica, sposta, elimina |
| `finestratavola` | FT | azione nuova, cambia, adatta, duplica, elimina |
| `lucidifinestra` | FTL | spegni, accendi, solo, tutti |
| `oggettifinestra` | FTO | nascondi, mostra, tutti |
| `vai` | VAI | modello, tavola, finestra, foglio |
| `datitavola` | DT | un dato del cartiglio |
| `revisione` | REV | aggiunge o toglie una revisione |
| `salvacartiglio` | SCART | mette un cartiglio proprio nel disegno |
| `tavolo` | TAVOLO | apre e chiude il Tavolo |
| `stampa` | STAMPA | con `tavole`: tutte, oppure i nomi separati da virgole |

## C. Per chi usa il modulo

La forma dei dati è in `docs/contratti.md`, C6.

| Serve | Si chiama |
|---|---|
| gli oggetti che una finestra mostra (legende) | `tavOggettiVisibili(doc, tavola, finestra)`: senza pagina |
| il disegno alla scala della finestra | `tavDocFinestra(doc, finestra)`, poi `oggettoPrimitive` |
| dal modello al foglio e ritorno | `tavMatrice(doc, finestra)`, `tavModello(doc, finestra, punto)` |
| dove si è | `tavAperta(W)`, `tavDentro(W)`, `W.scelta`; notizia `tavola` |
| cambiare posto | `tavApri(id o null)`, `tavEntra(W, id o null)` |
| disegnare il foglio su una tela | `tavConCarta(() => tavFoglioRendi(c, doc, tavola, vista, opzioni))` |
| il foglio in SVG | `tavSvg(doc, tavola)` |
| un dato del cartiglio | `tavValore(doc, tavola, campo)` |

## D. Da verificare e limiti

1. **[proposta] Margini** 20 mm a sinistra e 10 sugli altri lati, riquadro delle iscrizioni largo 180 mm: presi dal piano, che cita ISO 5457 e ISO 7200. Il testo delle norme non è stato consultato.
2. **DXF e DWG**: va il Modello intero. Tavole, finestre e cartigli non si scrivono. Le altezze in millimetri di carta escono in metri alla scala del disegno.
3. Sul foglio non si disegna: niente linee o testi liberi fuori dalle finestre, tranne il cartiglio.
4. Le finestre sono rettangolari.
5. I sottofondi vanno in stampa a 8 punti per millimetro (meno, se la finestra è molto grande); non entrano nella tavola esportata in SVG.
6. Nell'editor le caselle hanno le proporzioni vere del cartiglio e possono essere più basse di 44 punti: è una schermata da computer.
