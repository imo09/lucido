// AIUTO del modulo di disegno: le voci degli interruttori AGGANCIO e POLARE. I testi dei comandi stanno nelle loro registrazioni
// (62-disegno.js, 63-modifica.js, 63-interroga.js) e la Guida li legge dal registro.
Object.assign(AIUTO, {
  agganci: {
    titolo: 'Agganci agli oggetti',
    breve: 'Mentre un comando chiede un punto, il cursore si porta sui punti notevoli degli oggetti vicini. Un segno dice quale punto è stato preso.',
    serve: 'Disegnare esatto senza scrivere coordinate: una linea parte davvero dall\'estremo di un\'altra, una quota misura davvero da spigolo a spigolo.',
    come: 'Con AGGANCIO acceso (F3) basta avvicinare il cursore: entro pochi pixel il punto viene preso e compare il segno con il nome. Il clic cade sul punto agganciato, non sotto il mouse. Si aggancia anche agli oggetti dei lucidi bloccati; a quelli dei lucidi nascosti no.',
    opzioni: 'Estremo: la fine di linee e archi, i vertici delle polilinee. Medio: la metà di un tratto. Centro: di cerchi e archi, avvicinandosi al centro. Quadrante: i quattro punti cardinali di un cerchio. Intersezione: dove due oggetti si incrociano. Perpendicolare: dove la linea che si sta tirando arriva ad angolo retto. Tangente: dove la linea che si sta tirando sfiora un cerchio o un arco. Vicino: il punto dell\'oggetto più vicino al cursore. Inserimento: il punto di testi e blocchi. Prolungamento e Parallela partono spenti: si ferma un attimo il cursore su un tratto, che resta segnato con due più, poi si va sulla sua retta oltre gli estremi, oppure lungo la sua direzione dal punto di partenza. Con due tratti segnati si prende l\'incontro dei due prolungamenti. I tipi si scelgono uno per uno con il clic destro sull\'icona AGGANCIO.',
    esempio: 'L, clic vicino all\'estremo di una linea, clic vicino al centro di un cerchio: la nuova linea unisce esattamente i due punti.',
    attenzione: 'Un aggancio vince su SNAP e su ORTO. Fra più punti a portata vince il più vicino; Perpendicolare, Tangente, Prolungamento, Parallela e Vicino valgono solo se non c\'è un altro punto notevole. Per mettere un punto libero vicino a un oggetto si spegne AGGANCIO con F3, anche a comando in corso.'
  },
  polare: {
    titolo: 'Guida polare',
    breve: 'Dopo il primo punto, il cursore viene guidato lungo le direzioni a multipli di 45 gradi. Una linea tratteggiata mostra la direzione presa.',
    serve: 'Tirare linee orizzontali, verticali e a 45 gradi senza bloccare il cursore come fa ORTO.',
    come: 'Con POLARE acceso (F10), quando il cursore passa vicino a una di queste direzioni il punto si porta su quella. Lontano dalle direzioni il cursore resta libero. Scrivendo una misura sola, la lunghezza va nella direzione presa.',
    opzioni: 'L\'angolo si cambia con il clic destro sull\'icona POLARE: 15, 22,50, 30, 45, 90 gradi o un altro.',
    esempio: 'L 0;0, cursore verso l\'alto a destra vicino alla diagonale, 3 Invio: nasce una linea lunga 3 m a 45 gradi.',
    attenzione: 'POLARE e ORTO non stanno accesi insieme: accenderne uno spegne l\'altro. Un aggancio a un oggetto vince sulla guida polare.'
  }
});
