// AIUTO delle texture: le voci per le "i" e per la Guida. I comandi portano i loro testi nella registrazione (67-texture-comandi.js, 67-texture-editor.js).
Object.assign(AIUTO, {
  texture: {
    titolo: 'Texture',
    breve: 'Tutto ciò che riempie un\'area: materiali in sezione, pavimenti, rivestimenti, coperture, verde, tratteggi e le texture disegnate da te. Scegli una categoria o cerca per nome, tocca una voce e poi fai clic dentro l\'area.',
    serve: 'Dire di che cosa è fatta una superficie: una pianta con parquet e piastrelle, una sezione con calcestruzzo e isolante, un tetto con i coppi.',
    come: 'Il pannello si apre con il pulsante Texture in barra, dal menu Inserisci o con TX e l\'opzione Menu. Senza oggetti scelti un tocco avvia il comando: ogni clic dentro un\'area la aggiunge, Invio finisce. Con dei tratteggi scelti il pulsante li cambia; con un contorno scelto lo riempie. Nella scheda si vede un pezzo di foglio alla scala del disegno, che cambia insieme a scala, angolo, misura, partenza, colore, spessore e fondo.',
    opzioni: 'Il clic destro su una voce la mette fra i preferiti, la duplica, la apre nell\'editor, la tiene fra le personali o la esporta. Il clic destro su un tratteggio cambia la texture, la prende per usarla altrove o la modifica. In Proprietà ci sono texture, scala, angolo, misura e fondo.',
    esempio: 'TX PARQUET-SPINA 2;1 Invio riempie con il parquet l\'area intorno al punto 2;1.',
    attenzione: 'La texture usata viaggia dentro il disegno. Se i tratti sarebbero più vicini di circa 0,20 mm sulla carta, o troppi per quell\'area, si vede solo la tinta: lo dicono la riga di comando e Proprietà. Le superfici segnate 1:n cambiano disegno con la scala e a scale lontane spariscono.'
  },
  'texture-misura': {
    titolo: 'Misura vera e misura sulla carta',
    breve: 'Misura vera: il modulo ha una misura nel disegno, e una piastrella 60 x 60 resta 60 x 60 cm a ogni scala. Sulla carta: il modulo ha una misura stampata, e un tratteggio a 2 mm resta a 2 mm sul foglio a ogni scala.',
    serve: 'Usa la misura vera per ciò che si posa e si conta, come piastrelle, listoni e tegole. Usa quella sulla carta per i segni che dicono solo il materiale, come i tratteggi delle sezioni.',
    come: 'Ogni texture nasce con la sua misura; il pulsante la cambia per i prossimi tratteggi. A 1:100 le due misure si vedono uguali.',
    opzioni: 'La scala moltiplica il modulo in tutti e due i casi: 2 lo raddoppia.',
    esempio: 'Le piastrelle 60 x 60 con la misura vera hanno tre fughe ogni 1,80 m, a 1:50 e a 1:200.',
    attenzione: 'In una finestra di tavola con un\'altra scala la misura sulla carta resta quella stampata, quindi nel disegno il modulo è più grande o più piccolo.'
  },
  'texture-editor': {
    titolo: 'Editor delle texture',
    breve: 'A sinistra si disegna il modulo, cioè il pezzo che si ripete; a destra lo si vede ripetuto. Le copie intorno al modulo sono tenui: mostrano se il disegno si chiude.',
    serve: 'Fare una texture che non c\'è, o cambiare le misure di una pronta.',
    come: 'Parti da un modello e cambia le misure, oppure disegna con gli strumenti. La griglia e l\'aggancio portano i punti sui bordi del modulo e sugli estremi degli altri segni, anche delle copie vicine. Lo sfalsamento sposta ogni fila rispetto a quella sotto, come nei mattoni.',
    opzioni: 'Senza mouse: L 0;0 0,60;0 è una linea, PL una spezzata (C in fondo la chiude), REC un rettangolo, C 0,30;0,30 0,10 un cerchio con il raggio, A centro raggio e due angoli un arco, PT un punto. Con un segno scelto la casella lo riscrive. Le frecce spostano i segni scelti di un passo di griglia. La rotella ingrandisce, Alt e trascina sposta la vista.',
    esempio: 'Modulo 0,60 per 0,30, sfalsamento 0,30, un rettangolo di 0,597 per 0,297: piastrelle sfalsate con la fuga di 3 mm.',
    attenzione: 'Annulla e Ripeti valgono per i passi dell\'editor. Uscendo con modifiche non salvate l\'app chiede prima. Disegnando a mano sopra un modello le sue misure non valgono più.'
  }
});
