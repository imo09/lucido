// AIUTO delle viste: sezioni, prospetti, vista 3D, IFC. Le voci "vst" vanno nel capitolo Modello dell'edificio (45b-guida-indice.js).
Object.assign(AIUTO, {
  'vst-viste': {
    titolo: 'Sezioni e prospetti',
    breve: 'Si ricavano dalle piante e si aggiornano da soli: spostare un muro o una finestra cambia anche le viste.',
    serve: 'Non disegnare a mano ciò che il modello sa già.',
    come: 'SZ: due punti per la linea di taglio, uno per dire da che parte si guarda, e il posto del disegno. VS: i quattro prospetti, uno solo, un\'assonometria, o una sezione già tracciata. Senza un posto indicato le viste vanno in fila sotto al disegno.',
    opzioni: 'Da Proprietà si cambiano titolo, quote dei piani, direzione e quota del terreno. Spostare la linea di sezione cambia la sezione. Fino a 1:200 si vedono telai e ante.',
    esempio: 'VS P Invio',
    attenzione: 'Il dettaglio è quello del modello: muri, solai, tetti, travi, pilastri, scale, porte e finestre. Gli oggetti della libreria, dai sanitari agli alberi, compaiono con la loro altezza, finché il loro lucido è acceso e stanno dentro il riquadro di un piano. Stalli, campi e spazi di manovra restano segni a terra. Parapetti e strati ancora no. La linea di taglio è dritta: una sezione sfalsata non c\'è.'
  },
  'vst-tredi': {
    titolo: 'Vista 3D e cubo di navigazione',
    breve: 'Il cubo in alto a destra dice da che parte si guarda l\'edificio. In pianta mostra Alto; ogni altra faccia apre la vista 3D.',
    come: 'Un clic su una faccia, uno spigolo o un vertice del cubo porta a quella vista; trascinandolo si gira intorno. Nella vista 3D: trascina per girare, tasto destro o due dita per spostare, rotella o pizzico per ingrandire, un clic per scegliere. Il comando 3D apre e chiude.',
    opzioni: 'Il pulsante accanto al cubo elenca le stesse viste e mostra l\'edificio fino a un piano, senza copertura, per guardarci dentro. Si vedono anche arredi, alberi, automobili e persone: per toglierli spegni il loro lucido. L\'altezza di un albero, di un lampione, di un cancello si cambia in Proprietà. Con la tastiera: frecce per girare, + e - per ingrandire.',
    esempio: '3D Invio',
    attenzione: 'Il nord è quello del disegno, in alto sulla pianta; Fronte è il lato sud. In 3D si sceglie e si cambiano le proprietà; si disegna in pianta. La prima volta serve la rete.'
  },
  'vst-ifc': {
    titolo: 'Esportare in IFC',
    breve: 'Il file IFC contiene l\'edificio in tre dimensioni: piani, muri con le aperture, solai, tetti, scale, vani, arredi, tipologie.',
    come: 'Menu File, Esporta in IFC. Il formato è IFC4, misure in metri.',
    attenzione: 'Un\'altezza che nessuno ha scritto esce con la misura comune, e l\'elemento lo dice fra i suoi dati: conviene scriverle prima. lucido non legge i file IFC.'
  }
});
