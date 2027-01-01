// AMBIENTI TIPO: bagni, cucine, camere, uffici composti con i blocchi della libreria. Voci del catalogo (37-libreria.js). Motore, senza pagina.
// Un ambiente tipo è un blocco che contiene altri blocchi: inserito e poi esploso (ESPLODI) lascia i pezzi sciolti, da spostare uno per uno.
// Il punto d'inserimento è al centro. I muri non ci sono: il contorno tratteggiato è la faccia interna delle pareti.

// libAmbiente(largo, profondo, pezzi, extra) -> il disegno a ogni livello.
//   pezzi   [blocco, x, y, angolo, specchio]: x, y dall'angolo in basso a sinistra della stanza. Un blocco da parete a 0 gradi ha il muro sotto
//   extra   (livello, W, H) => altri segni, in coordinate con lo zero nell'angolo in basso a sinistra: spazi liberi, porte
const libAmbiente = (W, H, pezzi, extra = () => []) => l => [
  { ...libR(-W / 2, -H / 2, W, H), tipoLinea: 'tratteggiata' },
  ...pezzi.map(([blocco, x, y, angolo = 0, specchio]) => ({ tipo: 'inserimento', blocco, pos: [x - W / 2, y - H / 2], angolo, scala: 1, ...(specchio ? { specchio: true } : {}) })),
  ...libMossi(extra(l, W, H), 0, -W / 2, -H / 2)];
// uno spazio che deve restare libero: cerchio o rettangolo a tratti sottili, con la sua misura fino a 1:50
const libLibero = (l, x, y, w, h = w) => [{ ...libR(x, y, w, h), tipoLinea: 'puntinata', penna: 0.13 }, ...(l <= 50 ? [libT(x + w / 2, y + h / 2 - 0.04, misura(w) + ' x ' + misura(h), 0.08)] : [])];
const libGiro = (l, x, y, d = 1.5) => [{ ...libC(x, y, d / 2), tipoLinea: 'puntinata', penna: 0.13 }, ...(l <= 50 ? [libT(x, y - 0.04, 'diametro ' + misura(d), 0.08)] : [])];

const LIB_AMBIENTI = [
  ['BAGNO-TIPO-VASCA', 'Bagno con vasca', 'ambienti', 1.7, 2.4, 'ARREDI', 'centro', libAmbiente(1.7, 2.4, [['VASCA-170X70', 0.85, 2.4, 180], ['WC', 0, 1.25, 270], ['LAVABO', 0, 0.45, 270]]), { fonte: ['neufert', 160], parole: 'servizio igienico' }]
];
