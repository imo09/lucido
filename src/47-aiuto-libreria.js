// AIUTO della libreria edilizia: le voci per le "i" e per la Guida. I comandi portano i loro testi nella registrazione (67-edilizia-comandi.js).
Object.assign(AIUTO, {
  libreria: {
    titolo: 'Libreria',
    breve: 'I blocchi pronti e le linee per la pianta e gli spazi esterni, a misure reali. Scegli una categoria o cerca per nome, tocca una voce e poi fai clic sul disegno.',
    serve: 'Mettere nel disegno sanitari, cucina, arredi, simboli degli impianti, alberi, stalli, arredo urbano, piscine, strade e confini senza ridisegnarli ogni volta.',
    come: 'Il pannello si apre e si chiude con il pulsante Libreria in barra, oppure dal menu Inserisci. Le categorie vanno dagli interni agli esterni e al territorio; Disegno raccoglie i blocchi salvati in questo disegno, Personali i tuoi, pronti in ogni disegno, poi ci sono Preferiti e Recenti. Un numero sulla miniatura dice quante varianti ci sono. Un tocco avvia il comando con quella voce e apre in basso la sua scheda, con le altre misure e il disegno a ogni scala: muovendo il mouse se ne vede l\'anteprima, un clic lo posa. Prato, ghiaia, piastrelle e gli altri riempimenti stanno nel menu delle texture. Un blocco da parete, come un lavabo, un letto o una presa, vicino a un muro ci si appoggia e si gira da solo. Il blocco finisce sul lucido consigliato: ARREDI per sanitari e arredi, IMPIANTI per gli impianti, VERDE, STRADE, ESTERNI e altri per il resto, creati quando servono.',
    opzioni: 'Durante l\'inserimento, nella riga di comando: Ruota gira di 90 gradi, Specchia ribalta da destra a sinistra, Angolo e Fattore chiedono un valore, Libero spegne l\'appoggio al muro. Il pulsante con il più nella testata del pannello salva gli oggetti selezionati come blocco del disegno. Nella scheda la stella mette la voce fra i preferiti, e Al posto dei selezionati cambia i blocchi già inseriti.',
    esempio: 'Nella riga di comando: I LAVABO Invio, poi un clic vicino a un muro del bagno.',
    attenzione: 'Il disegno segue la scala (comando SD): più lontana è la scala e più è semplice, poi diventa un segno, poi sparisce; la scheda lo mostra. I segni di alberi, confini e simili sono convenzioni di questa app, non di una legenda ufficiale. Le misure sono indicative e vanno verificate con il prodotto o la norma. I simboli degli impianti e i segni di disegno hanno una misura fissa sulla carta, quindi sul disegno cambiano grandezza con la scala.'
  },
  edilizia: {
    titolo: 'Muri, porte e finestre',
    breve: 'I muri, dritti o curvi, hanno uno spessore e si uniscono da soli agli angoli e negli incontri a T. Porte, finestre e vani stanno dentro un muro, lo aprono e lo seguono quando si sposta.',
    serve: 'Disegnare una pianta con oggetti che sanno che cosa sono, invece che con linee sciolte.',
    come: 'MU disegna i muri, un tratto dopo l\'altro, con lo spessore e il filo scelti. Con l\'opzione Arco il tratto è curvo: un punto per cui passa, poi la fine; dopo, la maniglia di mezzo cambia la curva. PO mette una porta: un clic sul muro per il cardine, un clic dalla parte in cui apre. PF mette una portafinestra e PIL un pilastro, che dentro un vano si toglie dalla superficie. FIN mette una finestra e AM apre un vano senza serramento. VA riconosce i vani chiusi dai muri e ne dà nome e superficie netta; EV scrive nome e superficie dentro ogni vano.',
    opzioni: 'Filo del muro: Asse se i punti che indichi stanno in mezzeria, Sinistra o Destra se stanno su una faccia. Spessori più usati: 0,30 per i muri perimetrali, 0,10 per i tramezzi. Anta, in PO: Battente, Doppia, Scorrevole lungo la parete, Scomparsa dentro il muro. In Proprietà si possono scrivere l\'altezza di muri, porte e finestre e il davanzale: sono dati, in pianta non cambiano nulla e Scala non li moltiplica.',
    esempio: 'MU 0;0 5;0 @0;4 @-5;0 C disegna una stanza di 5 per 4 metri, misurati in asse.',
    attenzione: 'Cancellando un muro, le sue porte e finestre restano nel disegno, tratteggiate: vanno cancellate o rimesse in un muro. Il nome di un vano è il testo scritto al suo interno.'
  }
});
