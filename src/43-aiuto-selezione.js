// AIUTO della selezione: riquadri, filtro, pannello Proprietà. Le voci dei comandi stanno nelle loro registrazioni (64-filtro-comandi.js).
// La voce "proprieta" sostituisce quella del nucleo, scritta quando il pannello si leggeva soltanto.
Object.assign(AIUTO, {
  proprieta: {
    titolo: 'Proprietà',
    breve: 'Mostra e cambia i dati degli oggetti selezionati: lucido, punti, misure, colore. Con più oggetti dice che cosa hai preso e lo filtra.',
    serve: 'Correggere un oggetto senza ridisegnarlo, portare più oggetti su un altro lucido, restringere una selezione troppo larga.',
    come: 'Un clic su un valore lo apre: scrivi quello nuovo e premi Invio, Esc lascia com\'era. Lucido, colore, tipo di linea e penna si scelgono da un elenco. Con più oggetti selezionati compaiono i dati che hanno in comune; dove i valori differiscono c\'è scritto "vari", e il valore nuovo vale per tutti.',
    opzioni: 'Un punto si scrive x;y, per esempio 4,40;2; con @ davanti si sposta da dov\'è: @0;1 lo alza di un metro. Le misure sono in metri, ma vale anche 80cm. "da lucido" fa tornare colore, tipo di linea e penna a quelli del lucido.',
    esempio: 'Seleziona tre cerchi, fai clic sul valore di Raggio, scrivi 0,50 e Invio: i tre cerchi prendono lo stesso raggio, in un solo passo di Annulla.',
    attenzione: 'Lunghezze, aree e angoli calcolati si leggono soltanto. I punti di una polilinea si cambiano con il comando PR. Gli oggetti dei lucidi bloccati restano come sono.'
  },
  riquadri: {
    titolo: 'Selezione a riquadro',
    breve: 'Trascina in un punto vuoto del disegno: da sinistra a destra prendi solo gli oggetti tutti dentro, da destra a sinistra tutti quelli toccati.',
    serve: 'Prendere molti oggetti con un gesto solo, scegliendo con il verso quanto essere larghi.',
    come: 'Il riquadro a tratto continuo è la finestra, quello tratteggiato è interseca. Si può anche fare un clic nel vuoto, muovere il mouse e fare un secondo clic. Senza altri tasti i pescati sostituiscono la selezione; mentre un comando chiede di selezionare si aggiungono.',
    opzioni: 'Con Maiusc premuto i pescati si aggiungono alla selezione, e quelli già selezionati ne escono. Esc lascia il riquadro a metà. Ctrl+A seleziona tutto. Dalla riga di comando: SE e i due angoli.',
    esempio: 'SE 0;0 5;4 Invio seleziona a finestra ciò che sta fra i due angoli; SE 5;4 0;0 Invio seleziona a interseca.',
    attenzione: 'Gli oggetti dei lucidi nascosti o bloccati non si prendono. Un trascinamento che parte sopra un oggetto non apre il riquadro.'
  },
  filtro: {
    titolo: 'Filtro della selezione',
    breve: 'Dice quanti oggetti hai preso, per tipo e per lucido, e permette di tenerne o toglierne una parte.',
    serve: 'Dopo un riquadro largo, restare solo con le linee, o solo con ciò che sta su un lucido, o solo con i cerchi piccoli.',
    come: 'Accanto a ogni tipo e a ogni lucido ci sono Tieni e Togli. L\'ultima riga filtra per proprietà: colore, lunghezza oltre o sotto una misura, raggio oltre o sotto una misura, scritta contenuta.',
    opzioni: 'Dalla riga di comando FI fa lo stesso e cerca anche in tutto il disegno; SS seleziona gli oggetti simili a quelli scelti.',
    esempio: 'FI S T cerchio L IMPIANTI R S 0,10 Invio seleziona i cerchi del lucido IMPIANTI con raggio sotto 0,10 m.',
    attenzione: 'Il filtro cambia la selezione, non il disegno: non è un passo di Annulla.'
  }
});
