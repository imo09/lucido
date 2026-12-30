// ICONE: l'unico corredo dell'app (B18). A tratto, su una griglia di 24, un solo tracciato per icona, nel colore del testo che hanno accanto.
// Un modulo aggiunge le sue con Object.assign(ICONE, { nome: 'tracciato' }) dal proprio file, solo se qui manca davvero.
// Un comando indica la sua icona con il campo icona della registrazione: senza icona non compare nella tavolozza.
const ICONE = {
  // ---- cornice. L'ingranaggio è un ingranaggio vero, a otto denti (R3) ----
  ingranaggio: 'M10.3 4.9L10.6 2.4L13.4 2.4L13.7 4.9A7.3 7.3 0 0 1 15.8 5.8L17.8 4.2L19.8 6.2L18.2 8.2A7.3 7.3 0 0 1 19.1 10.3L21.6 10.6L21.6 13.4L19.1 13.7A7.3 7.3 0 0 1 18.2 15.8L19.8 17.8L17.8 19.8L15.8 18.2A7.3 7.3 0 0 1 13.7 19.1L13.4 21.6L10.6 21.6L10.3 19.1A7.3 7.3 0 0 1 8.2 18.2L6.2 19.8L4.2 17.8L5.8 15.8A7.3 7.3 0 0 1 4.9 13.7L2.4 13.4L2.4 10.6L4.9 10.3A7.3 7.3 0 0 1 5.8 8.2L4.2 6.2L6.2 4.2L8.2 5.8A7.3 7.3 0 0 1 10.3 4.9ZM12 9.1a2.9 2.9 0 1 0 0 5.8a2.9 2.9 0 0 0 0-5.8Z',
  info: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18ZM12 11v5.2M12 7.7v.1',
  indietro: 'M14.5 5.5L8 12l6.5 6.5',
  freccia: 'M6.5 9.5L12 15l5.5-5.5',
  cestino: 'M5 7h14M10 7V4.5h4V7M7 7l.8 12.5h8.4L17 7',
  aggiungi: 'M12 5v14M5 12h14',
  annulla: 'M9 6L4 11l5 5M4 11h10a5 5 0 0 1 0 10h-3',
  ripeti: 'M15 6l5 5-5 5M20 11H10a5 5 0 0 0 0 10h3',
  matita: 'M4.5 19.5l1-4.5L16 4.5l3.5 3.5L9 18.5ZM13.5 7l3.5 3.5',
  scarica: 'M12 3.5v11.5M7.5 10.5l4.5 4.5l4.5-4.5M4.5 16v4h15v-4',
  cartella: 'M3.5 6.5h6l2 2.5h9v10.5h-17Z',
  occhio: 'M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12zM12 9.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5',
  lucchetto: 'M6 11h12v9H6zM9 11V7.5a3 3 0 0 1 6 0V11',
  tutto: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5M9 9h6v6H9z',
  assistente: 'M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z',

  // ---- disegna ----
  linea: 'M4 20L20 4',
  polilinea: 'M3 18l6-9 5 5 7-10',
  cerchio: 'M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16',
  arco: 'M4 18A14 14 0 0 1 20 6',
  rettangolo: 'M4 6h16v12H4z',
  tratteggio: 'M4 4h16v16H4zM4 12l8-8M4 20L20 4M12 20l8-8',
  muro: 'M3 9h18v6H3zM7 15l4-6M13 15l4-6',
  porta: 'M5 20V6a14 14 0 0 1 14 14zM5 20h14',
  finestra: 'M3 9h18v6H3zM3 12h18',

  // ---- modifica ----
  sposta: 'M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3',
  copia: 'M8 8h12v12H8zM4 16V4h12',
  ruota: 'M20 12a8 8 0 1 1-3-6.2M20 4v5h-5',
  specchia: 'M12 3v18M9 7L4 17h5zM15 7l5 10h-5z',
  offset: 'M4 18A14 14 0 0 1 18 4M9 20A11 11 0 0 1 20 9',
  taglia: 'M12 3v18M3 9h9M12 15h9',
  estendi: 'M19 4v16M4 12h11M11 8l4 4-4 4',
  raccorda: 'M5 4v8a8 8 0 0 0 8 8h7',
  scala: 'M4 20V10h10v10zM14 10l6-6M15 4h5v5',

  // ---- annota, interroga, blocchi, vista ----
  testo: 'M5 6V4h14v2M12 4v16M9 20h6',
  quota: 'M4 6v12M20 6v12M4 12h16M7 9l-3 3 3 3M17 9l3 3-3 3',
  misura: 'M3 16L16 3l5 5L8 21zM7 14l2 2M10 11l2 2M13 8l2 2',
  blocco: 'M4 4h7v7H4zM13 13h7v7h-7zM13 4h7v7h-7zM4 13h7v7H4z',
  zoom: 'M10.5 4.5a6 6 0 1 0 0 12a6 6 0 0 0 0-12ZM15 15l5 5M8 10.5h5M10.5 8v5'
};
