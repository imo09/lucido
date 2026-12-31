# lucido - revisione da tablet e telefono

Che cosa fa, come è fatto, che cosa devono sapere gli altri moduli, limiti, che cosa provare a mano.

## A. Che cosa c'è

| File | Contenuto |
|---|---|
| `src/73-revisione-comandi.js` | tipo `nuvola`, lettura delle revisioni, comandi; senza pagina, provati con node |
| `src/73-revisione-schermo.js` | barra al tocco, striscia, mira con la lente, segno della misura, tavole da sfogliare, pannello Revisioni, icone, voci di menu |
| `src/19-revisione.css` | stile |
| `src/49-aiuto-revisione.js` | voci di aiuto `revisioni` e `revMira` |
| `prove/revisione.test.mjs`, `prove/revisione-schermo.test.mjs` | prove senza browser e con tocchi veri, anche a due dita |

Su tablet e telefono:

1. **Barra** (`#rev-barra`): sotto il disegno; su un telefono coricato di fianco. Misura, Area, Nuvola, Nota, Elenco, Annulla per primi; ciò che non ci sta è in Altro.
2. **Striscia** (`#rev-voce`): in alto sul disegno. Dice che cosa chiede il comando, porta opzioni, Fine, campo per la nota e, alla fine, l'esito con Ancora e Annulla. Con una proposta in attesa scende in basso.
3. **Mira**: il dito si appoggia, la lente mostra il doppio di ciò che ha sotto, il punto si mette quando si alza. Per misura e area gli agganci arrivano a 22 pixel. Due dita spostano e ingrandiscono sempre.
4. **Tavole**: si aprono dalle linguette; quando non ci stanno, al loro posto ci sono indietro, nome con l'elenco, avanti, Tavolo. Misura, area, nuvole e note partono anche dal foglio: il primo tocco entra nella finestra, alla fine si torna fuori. La nota sta nel Modello, in metri.

5. **Pressione lunga** a riposo: il menu del posto toccato, con le sole voci che lì si possono usare: Nota qui, Misura da qui, Segna chiusa o Riapri, Tutto il disegno, Torna al foglio, e sul foglio le voci di sola lettura. Se il dito si muove, se ne arriva un altro o uno strumento è attivo il menu non si apre.

Su computer: strumenti Nuvola e Nota nella tavolozza, voce Revisione nel menu Strumenti, Segna chiusa nel clic destro, elenco in un pannello che si sposta come gli altri.

## B. Comandi

| Comando | Sigla | Che cosa fa |
|---|---|---|
| `nuvola` | NV | nuvola da due angoli, o con Contorno da più vertici; poi la nota, facoltativa |
| `nota` | NT | nota su un punto |
| `revisioni` | RVS | apre l'elenco; all'assistente risponde come dati |
| `vairevisione` | VR | porta la vista su una revisione, dal numero o dall'id, e la seleziona |
| `cambiarevisione` | CR | chiudi, riapri, nota, elimina |

Tutti hanno `tocco: true`. Ogni nuvola o nota è un passo solo, anche con il suo testo; Esc alla richiesta della nota tiene la nuvola.

## C. Forma dei dati

1. I campi sono nei contratti, C2. `punti` con un punto solo è una nota, da tre in su una nuvola.
2. Il numero è il primo dopo il più alto. La data è il giorno letto dall'orologio del dispositivo quando la revisione nasce.
3. L'autore c'è solo se qualcuno lo scrive: la firma del pannello sta nelle preferenze di questo dispositivo (`D.imp.firma`) e non vale per ciò che prepara l'assistente.
4. Archi, bollo e testo sono in millimetri di carta: nella finestra di una tavola seguono la sua scala.
5. Tutto va sul lucido REVISIONE. Se manca nasce; se è nascosto si accende nello stesso passo e lo si dice; se è bloccato il comando si ferma.
6. In SVG, stampa, DXF e DWG una revisione esce scomposta in archi, linee, cerchio e testi. Per lasciarla fuori dalla stampa si nasconde il lucido, nel disegno o nella finestra.

## D. Che cosa devono sapere gli altri moduli

1. **Un comando nella barra**: `tocco: true` nel suo `comando({...})`. Con un'icona può avere un pulsante, senza sta in Altro. Le sue richieste passano da sole nella striscia.
2. **Partire dal foglio e lavorare nel Modello**: `foglio: 'finestra'` (contratti, C6).
3. **Un punto da non agganciare**: `chiedi.punto(messaggio, { agganci: false })`.
4. **Un tipo sopra il disegno**: `senzaAgganci` e `senzaLegenda` (contratti, C3).
5. **Una misura che resta segnata**: `lavoro.misurato = { punti, chiusa, testo }` (contratti, K2).
6. **Una voce nel menu della pressione lunga**: `voceContesto` con un comando `tocco: true`, oppure con `tocco: true` nella voce (contratti, G8). Nei dati c'è anche `schermo`, il punto in pixel; `revQui(nome, dati)` avvia un comando da lì. Mentre un comando è in corso il dito mira e il menu non si apre.

## E. Modifiche a file comuni

- `56-area.js`: al secondo dito finisce anche il trascinamento del primo, e parte la notizia `pizzico`. Prima, dopo aver ingrandito, un dito rimasto giù faceva saltare il disegno.
- `55-stato.js`: girare il dispositivo non interrompe più il comando in corso; lo interrompe solo il passaggio da computer a lettura.
- `63-agganci.js`: agganci del dito, `agganci: false`, nome dell'aggancio solo nella lente quando si usa un dito.
- `63-interroga.js`: `foglio: 'finestra'` e `lavoro.misurato` per misura e area.
- `33-agganci.js`, `37-legende.js`: i due campi nuovi del tipo. `68-assistente.js`: il pannello si apre anche dal foglio.
- `58-contesto.js`: con il dito il menu mostra solo le voci ammesse.
- `40-aiuto.js`, `45-aiuto-guida.js`: i testi che dicevano la revisione prevista per dopo.

## F. Limiti

1. Con il dito non si accende, non si nasconde e non si sblocca un lucido: serve un computer.
2. Una nuvola si sposta e si modifica nella forma solo su computer, con le maniglie.
3. Eliminata l'ultima revisione, il suo numero torna libero. Copiando una revisione il numero si ripete: il salto per numero va alla prima.
4. Il testo di una nota va a capo ogni 32 caratteri e non evita ciò che ha intorno.
5. Le nuvole si scrivono per riquadro o per vertici, non a mano libera.
6. In DXF e DWG una revisione non torna una revisione quando si riapre il file: restano archi, linee e testi.
7. Le prove usano i tocchi del browser, non un dispositivo vero.
8. Con i tocchi simulati, un pulsante toccato subito dopo aver trascinato il disegno a volte non risponde. Succede anche su una pagina vuota (11 volte su 192), ma nell'app di più (35 su 192), quasi solo se il tocco arriva entro pochi centesimi di secondo da un trascinamento cominciato appena chiusa la striscia (24 su 64, contro 5 su 64). La causa della differenza non è stata trovata. Senza trascinamento prima: 0 su 30.

## G. Da provare a mano su dispositivi veri

1. iPhone e iPad con Safari, un telefono e un tablet Android con Chrome, anche con l'app installata sullo schermo.
2. Dopo il punto di Nota la tastiera si apre da sola? Se no, si apre toccando il campo? La striscia resta visibile sopra la tastiera?
3. Misura: la lente si vede bene intorno al dito, segue senza ritardo su un disegno grande, e non lampeggia nei tocchi brevi.
4. Due dita con uno strumento attivo: spostano e ingrandiscono, senza punti messi per sbaglio. Lo stesso con il palmo appoggiato.
5. Dito fermo a lungo: mentre si mira non si apre nessun menu; a riposo si apre quello dell'app, una volta sola, e non quello del sistema.
6. Penna su iPad e su tablet Android: la mira funziona come con il dito.
7. Girare il dispositivo mentre si scrive una nota: il testo resta.
8. Bordi: su un telefono senza tasto, la barra in basso non finisce sotto la riga del sistema.
9. Trascinare il disegno e toccare subito un pulsante della barra: risponde al primo tocco?
10. All'aperto, al sole: lente, segno della misura e nuvole si leggono in tema chiaro.
