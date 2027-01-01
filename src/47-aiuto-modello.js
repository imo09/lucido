// AIUTO del modello dell'edificio: piani, solai, tetti, vani, descrizione. Le voci "mdl" vanno nel capitolo Modello dell'edificio (45b-guida-indice.js).
Object.assign(AIUTO, {
  'mdl-piani': {
    titolo: 'Piani dell\'edificio',
    breve: 'Dalle piante si ricava l\'edificio: ogni piano ha quota, altezza e una zona del disegno.',
    serve: 'Non disegnare due volte la stessa cosa: muri, porte e solai della pianta sono già il modello.',
    come: 'Disegna le piante una accanto all\'altra. PI crea un piano: quota del pavimento, altezza fino al soffitto, due angoli della zona che contiene la pianta, e uno spigolo che si ripete in ogni pianta, perché i piani vadano uno sopra l\'altro. PI Copia rifà la pianta di un piano un livello più su. Nel pannello Edificio i piani stanno dall\'alto in basso: un clic sul nome lo inquadra e mostra i suoi dati, che si cambiano lì.',
    opzioni: 'ED dice che cosa c\'è in ogni piano e quali altezze mancano. Un muro senza altezza arriva al soffitto; una porta o una finestra senza altezza prende una misura comune, e il pannello dice quante sono.',
    esempio: 'PI Copia PT Invio',
    attenzione: 'Un oggetto è del piano nella cui zona cade. Sezioni, legende e schizzi vanno fuori dalle zone, e non entrano nel modello.'
  },
  'mdl-solaio-tetto': {
    titolo: 'Solai, travi e tetti',
    breve: 'Ciò che in pianta si vede poco ma chiude l\'edificio: il pavimento di ogni piano, le travi e la copertura.',
    come: 'SOL e un clic dentro la pianta: il contorno è quello esterno dei muri. SOL Foro apre un vuoto, anche dalla scala che ci passa. TET e un clic copre l\'ultimo piano: Piano, Padiglione o Due falde, con pendenza e sporto. TRA mette una trave fra due punti.',
    esempio: 'TET D 4;3',
    attenzione: 'Solai e tetti non seguono i muri: se la pianta cambia, rifalli o sposta i loro punti. Una pianta a L si copre con due tetti.'
  },
  'mdl-vano': {
    titolo: 'Il vano',
    breve: 'Un nome dentro un locale, con la superficie che si aggiorna da sola quando i muri cambiano.',
    come: 'EV li mette in tutti i locali chiusi dai muri. Il nome si cambia da Proprietà, o con EV e il nome di prima. Codice e Uso sono dati facoltativi.',
    esempio: 'EV Invio Invio',
    attenzione: 'Se un locale non è più chiuso resta il nome e la superficie sparisce.'
  },
  'mdl-descrizione': {
    titolo: 'Un edificio da una descrizione',
    breve: 'Un testo breve, scritto da un assistente esterno, diventa un edificio a più piani: muri, porte, finestre, scale, solai e tetto.',
    come: 'Nella finestra Importa un elenco di comandi (EC) incolla la descrizione al posto dell\'elenco. Se qualcosa non va, l\'app dice in quale punto: piani 1, aperture 2. Il risultato è una proposta: la guardi e decidi.',
    attenzione: 'La forma della descrizione la conosce la skill, che si scarica dalle Impostazioni.'
  }
});
