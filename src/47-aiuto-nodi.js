// AIUTO dei nodi che seguono gli strati: la voce per la Guida. Il comando porta i suoi testi nella registrazione (67-nodi-comandi.js).
Object.assign(AIUTO, {
  'libreria-nodi': {
    titolo: 'Nodi con gli strati scelti',
    breve: 'Un nodo costruttivo della libreria si può disegnare con le tue stratigrafie: la parete, il solaio o il tetto che hai scelto, al posto di quelli di partenza.',
    serve: 'Avere il dettaglio dell\'incontro fra parete e solaio, della gronda o del davanzale con gli strati del progetto, e ritrovarlo aggiornato quando quegli strati cambiano.',
    come: 'Nel pannello Libreria, reparto Costruzione, categoria Nodi, scegli un nodo: nella sua scheda c\'è un menu per ogni ruolo, con le tipologie di questo disegno e le stratigrafie della libreria che in quel nodo funzionano. Le miniature cambiano con la scelta; poi un clic posa il nodo. Nel disegno nasce un blocco con un nome suo, per esempio NODO-SOLAIO-CAPPOTTO-2. Quando una tipologia del disegno cambia (comando TP, azione modifica), i nodi che la usano si rifanno insieme ai muri, e un solo Annulla riporta tutto.',
    opzioni: 'Strati ai nodi selezionati, nella scheda, cambia i nodi già inseriti. Con NOD si fa lo stesso dalla riga di comando: Cambia per altri strati, Rifai per ridisegnare.',
    esempio: 'NOD NODO-SOLAIO-CAPPOTTO Invio, poi M01 per la parete, Invio per il solaio, e un clic sul disegno.',
    attenzione: 'Solo le tipologie del disegno (M01, S01, ...) si seguono: una stratigrafia della libreria resta com\'è, finché non la si copia nel disegno con Porta nel disegno, nella sua scheda. Se una tipologia cambia in un modo che il nodo non può disegnare, per esempio perde l\'isolante in un nodo di cappotto, il nodo resta com\'era e la riga di comando lo dice; lo stesso se la tipologia viene eliminata. I nodi restano schemi: non sostituiscono il progetto del dettaglio.'
  }
});
