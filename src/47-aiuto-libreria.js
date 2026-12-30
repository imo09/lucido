// AIUTO della libreria edilizia: le voci per le "i" e per la Guida. I comandi portano i loro testi nella registrazione (67-edilizia-comandi.js).
Object.assign(AIUTO, {
  libreria: {
    titolo: 'Libreria',
    breve: 'I blocchi pronti dell\'edilizia, disegnati in pianta a misure reali. Scegli una categoria o cerca per nome, tocca un blocco e poi fai clic sul disegno.',
    serve: 'Mettere nel disegno sanitari, cucina, arredi, simboli degli impianti e segni di disegno senza ridisegnarli ogni volta.',
    come: 'Il pannello si apre e si chiude con il pulsante Libreria in barra, oppure dal menu Inserisci. Le categorie sono Sanitari, Cucina, Arredi, Elettrico, Idrico, Simboli e Disegno, che raccoglie i blocchi salvati in questo disegno. Un tocco su una miniatura avvia il comando Inserisci con quel blocco: muovendo il mouse se ne vede l\'anteprima, un clic lo posa. Un blocco da parete, come un lavabo, un letto o una presa, vicino a un muro ci si appoggia e si gira da solo. Il blocco finisce sul lucido consigliato: ARREDI per sanitari e arredi, IMPIANTI per gli impianti.',
    opzioni: 'Durante l\'inserimento, nella riga di comando: Ruota gira di 90 gradi, Specchia ribalta da destra a sinistra, Angolo e Fattore chiedono un valore, Libero spegne l\'appoggio al muro. Il pulsante con il più nella testata del pannello salva gli oggetti selezionati come blocco del disegno.',
    esempio: 'Nella riga di comando: I LAVABO Invio, poi un clic vicino a un muro del bagno.',
    attenzione: 'Il dettaglio segue la scala del disegno: ricco fino a 1:70, medio fino a 1:150, semplificato oltre. I simboli degli impianti e i segni di disegno hanno una misura fissa sulla carta, quindi sul disegno cambiano grandezza con la scala.'
  },
  edilizia: {
    titolo: 'Muri, porte e finestre',
    breve: 'I muri hanno uno spessore e si uniscono da soli agli angoli e negli incontri a T. Porte, finestre e vani stanno dentro un muro, lo aprono e lo seguono quando si sposta.',
    serve: 'Disegnare una pianta con oggetti che sanno che cosa sono, invece che con linee sciolte.',
    come: 'MU disegna i muri, un tratto dopo l\'altro, con lo spessore e il filo scelti. PO mette una porta: un clic sul muro per il cardine, un clic dalla parte in cui apre. FIN mette una finestra e AM apre un vano senza serramento. VA riconosce i vani chiusi dai muri e ne dà nome e superficie netta; EV scrive nome e superficie dentro ogni vano.',
    opzioni: 'Filo del muro: Asse se i punti che indichi stanno in mezzeria, Sinistra o Destra se stanno su una faccia. Spessori più usati: 0,30 per i muri perimetrali, 0,10 per i tramezzi.',
    esempio: 'MU 0;0 5;0 @0;4 @-5;0 C disegna una stanza di 5 per 4 metri, misurati in asse.',
    attenzione: 'Cancellando un muro, le sue porte e finestre restano nel disegno, tratteggiate: vanno cancellate o rimesse in un muro. Il nome di un vano è il testo scritto al suo interno.'
  }
});
