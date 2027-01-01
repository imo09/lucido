// MATERIALI: di che cosa sono fatti gli strati di muri, solai, tetti e pavimenti, e come si disegnano in sezione. Motore, senza pagina: si prova con node.
//   id: [titolo, categoria, texture, { linea, lungo, colore, parole }]
//     texture   il nome in TEX_PRONTE, o null: senza campitura
//     linea     il materiale è un foglio: in sezione è una linea con questo tipo di tratto, non una campitura. Il suo spessore può essere 0
//               (solo i tipi di linea che ci sono già: uno nuovo renderebbe il disegno illeggibile alle versioni di prima)
//     penna     spessore di quella linea, in millimetri di carta
//     lungo     la campitura ha un verso: segue la direzione dello strato
// Le proprietà termiche non ci sono: arriveranno da un testo scelto dall'autore (docs/piano.md, blocco R). Nessun valore presunto.

const MTR_CATEGORIE = [['murature', 'Murature'], ['calcestruzzi', 'Calcestruzzi e massetti'], ['malte', 'Intonaci e malte'], ['legno', 'Legno'], ['lastre', 'Lastre e pannelli'], ['metalli', 'Metalli'],
  ['isolanti', 'Isolanti'], ['teli', 'Guaine e teli'], ['terre', 'Terreno e riempimenti'], ['finiture', 'Finiture'], ['aria', 'Aria e intercapedini'], ['vetro', 'Vetro']];
const LIB_MATERIALI = {
  'MATTONI-PIENI': ['Mattoni pieni', 'murature', 'MURATURA-PIENA'],
  'MATTONI-PARAMENTO': ['Mattoni a vista', 'murature', 'MURATURA-PARAMENTO', { parole: 'faccia a vista paramento' }],
  'FORATI': ['Laterizio forato', 'murature', 'MURATURA-FORATA', { parole: 'tramezzo' }],
  'BLOCCHI-LATERIZIO': ['Blocchi di laterizio alveolato', 'murature', 'BLOCCHI-LATERIZIO'],
  'BLOCCHI-LEGGERI': ['Blocchi leggeri', 'murature', 'BLOCCHI-LEGGERI', { parole: 'calcestruzzo aerato autoclavato' }],
  'BLOCCHI-CLS': ['Blocchi di calcestruzzo', 'murature', 'BLOCCHI-CALCESTRUZZO'],
  'PIETRA': ['Pietra', 'murature', 'PIETRA-SEZIONE'],
  'PIGNATTE': ['Solaio a pignatte e travetti', 'murature', 'SOLAIO-PIGNATTE', { lungo: true, parole: 'latero cemento laterocemento' }],
  'CLS-ARMATO': ['Calcestruzzo armato', 'calcestruzzi', 'CALCESTRUZZO-ARMATO'],
  'CLS': ['Calcestruzzo', 'calcestruzzi', 'CALCESTRUZZO', { parole: 'magrone magro' }],
  'CLS-LEGGERO': ['Calcestruzzo leggero', 'calcestruzzi', 'CALCESTRUZZO-LEGGERO', { parole: 'pendenza alleggerito' }],
  'MASSETTO': ['Massetto', 'calcestruzzi', 'MASSETTO'],
  'INTONACO': ['Intonaco', 'malte', 'INTONACO-MALTA'],
  'MALTA': ['Malta', 'malte', 'INTONACO-MALTA'],
  'LEGNO-TESTA': ['Legno, di testa', 'legno', 'LEGNO-DI-TESTA', { parole: 'travetto montante massiccio' }],
  'LEGNO-LUNGO': ['Legno, in lungo', 'legno', 'LEGNO-IN-LUNGO', { lungo: true, parole: 'tavolato assito' }],
  'LAMELLARE': ['Legno lamellare', 'legno', 'LEGNO-LAMELLARE', { lungo: true }],
  'XLAM': ['Pannello di legno a strati incrociati', 'legno', 'LEGNO-INCROCIATO', { lungo: true, parole: 'x-lam clt' }],
  'MULTISTRATO': ['Multistrato', 'lastre', 'LEGNO-MULTISTRATO', { lungo: true, parole: 'compensato' }],
  'OSB': ['Pannello OSB', 'lastre', 'PANNELLO-SCAGLIE', { lungo: true, parole: 'scaglie' }],
  'CARTONGESSO': ['Cartongesso', 'lastre', 'CARTONGESSO', { lungo: true, parole: 'gesso rivestito' }],
  'FIBROCEMENTO': ['Lastra di fibrocemento', 'lastre', 'FIBROCEMENTO', { lungo: true }],
  'ACCIAIO': ['Acciaio', 'metalli', 'ACCIAIO'],
  'ALLUMINIO': ['Alluminio', 'metalli', 'ALLUMINIO'],
  'LAMIERA': ['Lamiera', 'metalli', null, { linea: 'continua', penna: 0.35, parole: 'zinco rame scossalina' }],
  'LANA': ['Lana minerale, materassino', 'isolanti', 'ISOLANTE-MORBIDO', { lungo: true, parole: 'vetro roccia' }],
  'LANA-PANNELLO': ['Lana minerale, pannello', 'isolanti', 'ISOLANTE-LANA-PANNELLO', { lungo: true, parole: 'roccia' }],
  'FIBRA-LEGNO': ['Fibra di legno', 'isolanti', 'ISOLANTE-FIBRA-LEGNO', { lungo: true }],
  'SUGHERO': ['Sughero', 'isolanti', 'ISOLANTE-SUGHERO'],
  'EPS': ['Polistirene espanso', 'isolanti', 'ISOLANTE-RIGIDO', { lungo: true, parole: 'eps cappotto' }],
  'XPS': ['Polistirene estruso', 'isolanti', 'ISOLANTE-ESTRUSO', { lungo: true, parole: 'xps' }],
  'PUR': ['Poliuretano', 'isolanti', 'ISOLANTE-SCHIUMA', { parole: 'pir schiuma' }],
  'VETRO-CELLULARE': ['Vetro cellulare', 'isolanti', 'ISOLANTE-VETRO-CELLULARE'],
  'ANTICALPESTIO': ['Isolante contro il calpestio', 'isolanti', 'ISOLANTE-CALPESTIO', { lungo: true, parole: 'acustico' }],
  'GUAINA': ['Guaina impermeabile', 'teli', null, { linea: 'continua', penna: 0.7, parole: 'bituminosa membrana' }],
  'BARRIERA-VAPORE': ['Barriera al vapore', 'teli', null, { linea: 'tratto-punto', penna: 0.35 }],
  'FRENO-VAPORE': ['Freno al vapore', 'teli', null, { linea: 'tratto-due-punti', penna: 0.25 }],
  'TELO-TRASPIRANTE': ['Telo traspirante', 'teli', null, { linea: 'tratteggiata', penna: 0.25, parole: 'sottotetto antivento' }],
  'SEPARATORE': ['Strato separatore', 'teli', null, { linea: 'puntinata', penna: 0.18, parole: 'scorrimento polietilene' }],
  'FILTRO': ['Tessuto filtrante', 'teli', null, { linea: 'tratti-fitti', penna: 0.25, parole: 'tessuto non tessuto geotessile' }],
  'DRENANTE': ['Strato drenante', 'teli', 'STRATO-DRENANTE', { lungo: true, parole: 'bugnato' }],
  'TERRENO': ['Terreno naturale', 'terre', 'TERRENO'],
  'RIPORTO': ['Terreno di riporto', 'terre', 'TERRENO-RIPORTO'],
  'TERRA-COLTIVO': ['Terra di coltivo', 'terre', 'TERRA-COLTIVO', { parole: 'substrato giardino' }],
  'GHIAIA': ['Ghiaia', 'terre', 'RIEMPIMENTO', { parole: 'vespaio riempimento' }],
  'SABBIA': ['Sabbia', 'terre', 'SABBIA-SEZIONE', { parole: 'allettamento' }],
  'PIASTRELLE': ['Piastrelle', 'finiture', 'PIASTRELLE-SEZIONE', { lungo: true, parole: 'gres ceramica' }],
  'LASTRE-PIETRA': ['Lastre di pietra', 'finiture', 'PIETRA-SEZIONE', { parole: 'marmo' }],
  'PARQUET': ['Parquet', 'finiture', 'LEGNO-IN-LUNGO', { lungo: true }],
  'RESILIENTE': ['Pavimento resiliente', 'finiture', null, { linea: 'continua', penna: 0.5, parole: 'linoleum gomma moquette' }],
  'TEGOLE': ['Tegole', 'finiture', 'TEGOLE-SEZIONE', { lungo: true, parole: 'coppi manto' }],
  'ARIA': ['Intercapedine d\'aria', 'aria', null],
  'ARIA-VENTILATA': ['Intercapedine ventilata', 'aria', 'ARIA-VENTILATA', { lungo: true, parole: 'camera ventilazione' }],
  'ARIA-LISTELLI': ['Listelli e aria', 'aria', 'LISTELLI-SEZIONE', { lungo: true, parole: 'controlistelli orditura' }],
  'ARIA-TELAIO': ['Montanti e aria', 'aria', null, { parole: 'orditura profili' }],
  'VETRO': ['Vetro', 'vetro', 'VETRO']
};
// mtrDi('EPS') -> { id, titolo, categoria, texture, linea, penna, lungo }; undefined se non c'è
function mtrDi(id) {
  const v = Object.hasOwn(LIB_MATERIALI, id) ? LIB_MATERIALI[id] : null;
  return v ? { id, titolo: v[0], categoria: v[1], texture: v[2], linea: null, penna: 0.25, lungo: false, parole: '', ...(v[3] || {}) } : undefined;
}
