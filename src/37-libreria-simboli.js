// SIMBOLI DI DISEGNO, LUCI E ANTINCENDIO. Voci del catalogo (37-libreria.js). Motore, senza pagina: si prova con node.
// Sono segni propri di {{NOME}}, semplificati: non copiano una norma né le figure dei testi. Quasi tutti sono in millimetri sulla carta; hanno misure vere solo
// le canne, il cavedio e le travi di legno. I tratteggi delle pratiche edilizie (esistente, da demolire, nuovo) sono in 37-texture-tessiture.js.

// ---------- gli aiuti di questo file ----------
const smbTratto = (tipoLinea, ...segni) => segni.flat().map(o => ({ ...o, tipoLinea }));
const smbFitto = (...segni) => smbTratto('tratti-fitti', ...segni);   // a tratti corti: quelli normali, in un segno di pochi millimetri, non si leggerebbero
const smbPieno = (...c) => libPieno(libCoppie(c)), smbPunto = (x, y, r) => libPieno(libCurva(x, y, r, r, 0, 337.5, 15));
// freccia con la punta piena, da un punto all'altro
function smbFreccia(x1, y1, x2, y2, h = 1.4) {
  const L = Math.hypot(x2 - x1, y2 - y1), u = [(x2 - x1) / L, (y2 - y1) / L], b = [x2 - u[0] * h, y2 - u[1] * h], k = h * 0.38;
  return [...(L > h ? [libL(x1, y1, b[0], b[1])] : []), smbPieno(x2, y2, b[0] - u[1] * k, b[1] + u[0] * k, b[0] + u[1] * k, b[1] - u[0] * k)];
}
// onda verticale da y1 a y2, attorno a x
const smbOnda = (x, y1, y2, giri = 1.5, a = 0.4) => ({ tipo: 'polilinea', chiusa: false, punti: Array.from({ length: 17 }, (_, i) => [x + a * Math.sin(i / 16 * giri * 2 * Math.PI), y1 + (y2 - y1) * i / 16]) });
// righe a 45 gradi dentro un rettangolo centrato sullo zero
const smbDiagonali = (w, h, passo) => Array.from({ length: Math.floor((w + h) / passo) }, (_, i) => -(w + h) / 2 + passo * (i + 0.5)).map(c => libL(Math.max(-w / 2, c - h / 2), Math.max(-w / 2, c - h / 2) - c, Math.min(w / 2, c + h / 2), Math.min(w / 2, c + h / 2) - c));
const smbGoccia = (x, y, r) => [[x, y + 2.4 * r], ...libCurva(x, y, r, r, 24, -204, 14)];
const smbCroce = (x, y, r) => [libL(x - r * Math.SQRT1_2, y - r * Math.SQRT1_2, x + r * Math.SQRT1_2, y + r * Math.SQRT1_2), libL(x - r * Math.SQRT1_2, y + r * Math.SQRT1_2, x + r * Math.SQRT1_2, y - r * Math.SQRT1_2)];
// le voci che la pagina citata dal loro gruppo non ha: sono della libreria
const SMB_PROPRIE = new Set(['STATO-DEMOLIRE', 'STATO-NUOVO', 'NICCHIA-TUTTA-ALTEZZA', 'NICCHIA-PARZIALE', 'NICCHIA-PROSPETTO', 'ACQUA-IN-PRESSIONE', 'ACQUA-BATTENTE', 'PUNTO-RUGIADA', 'LIVELLO-FALDA', 'FINESTRA-FISSA', 'LUCE-LAMPADARIO', 'LUCE-INCASSO',
  'LUCE-STRISCIA', 'LUCE-DA-TERRA', 'LUCE-PAVIMENTO', 'LUCE-PARETE-DOPPIA', 'LUCE-SPECCHIO', 'LUCE-SEGNAPASSO', 'LUCE-ESTERNO', 'LUCE-PALO', 'LUCE-PALETTO', 'SENSORE-PRESENZA', 'SENSORE-CREPUSCOLARE']);
// smbVoci(categoria, lucido, altro comune, righe): righe [nome, titolo, largo, alto, disegno, { muro, ...altro }]
const smbVoci = (categoria, lucido, comune, righe) => righe.map(([nome, titolo, w, h, disegno, { muro, ...altro } = {}]) => [nome, titolo, categoria, w, h, lucido, muro ? 'simbolo-muro' : 'simbolo', disegno, { ...comune, ...altro, ...(SMB_PROPRIE.has(nome) ? { fonte: undefined } : {}) }]);

// ---------- quote di altezza e richiami ----------
// Finito: triangolo vuoto; rustico: triangolo pieno. La punta sta sulla quota, la linea porta il numero, che si scrive a parte.
function smbQuota(dove, rustico) {
  const giu = dove === 'intradosso' ? -1 : 1, x = dove === 'prospetto' ? 6 : 0, punti = [x, 0, x + 1.7, 2.4 * giu, x - 1.7, 2.4 * giu];
  return [libP(...punti), ...(rustico ? [smbPieno(...punti)] : []), ...(dove === 'pianta' ? [libL(-2.5, 0, 10, 0)] : dove === 'prospetto' ? [libL(0, 0, 16, 0)] : [libL(1.7, 2.4 * giu, 11, 2.4 * giu)])];
}
const smbQuote = [['sezione', 'in sezione', 12.7, 'Il numero va sopra la linea.'], ['intradosso', 'sotto, in sezione', 12.7, 'Per la faccia di sotto: il numero va sotto la linea.'], ['pianta', 'in pianta', 12.5, 'Il numero va a destra del triangolo, sopra la linea.'], ['prospetto', 'in prospetto', 16, 'Il punto d\'inserimento è sul filo del prospetto; il numero va a destra del triangolo.']]
  .flatMap(([dove, detto, w, come]) => [false, true].map(rustico => ['QUOTA-' + (rustico ? 'RUSTICO-' : 'FINITO-') + dove.toUpperCase(), 'Quota del ' + (rustico ? 'rustico' : 'finito') + ', ' + detto, w, 2.4, () => smbQuota(dove, rustico),
    { famiglia: 'quota-altezza', variante: { livello: rustico ? 'rustico' : 'finito', dove }, vista: dove === 'pianta' ? undefined : dove === 'prospetto' ? 'prospetto' : 'sezione', nota: (rustico ? 'Triangolo pieno: rustico. ' : 'Triangolo vuoto: finito. ') + come, parole: 'altimetrica livello altezza' }]));
// una linea che attraversa gli strati e una riga per ognuno
const smbRichiamo = n => [smbPunto(0, 0, 0.5), libL(0, 0, 0, 5 + (n - 1) * 3.5), ...Array.from({ length: n }, (_, i) => libL(0, 5 + i * 3.5, 14, 5 + i * 3.5))];

// ---------- fori, nicchie, tracce ----------
// un pezzo di muro in pianta, con un vano nella faccia di sopra: [da, a, profondità]
const smbMuro = ([a, b, p], spesso = 3, mezzo = 5) => [libL(-mezzo, 0, a, 0, a, -p, b, -p, b, 0, mezzo, 0), libL(-mezzo, -spesso, mezzo, -spesso)];
const smbRighe = (x, y, w, h, n) => Array.from({ length: n }, (_, i) => (h > w ? libL(x, y + h * (i + 0.2) / n, x + w, y + h * (i + 0.8) / n) : libL(x + w * (i + 0.2) / n, y, x + w * (i + 0.8) / n, y + h)));

// ---------- finestre in prospetto ----------
// L'infisso è 7 x 8 mm, l'anta mezzo millimetro più dentro. Le linee dell'apertura: base sulle cerniere, vertice dalla parte della maniglia.
// fuori: true linea continua (si apre verso chi guarda), false a tratti
function smbFinestra(segni, ante = 1) {
  const w = 7 / ante;
  return [libR(-3.5, 0, 7, 8), ...Array.from({ length: ante }, (_, i) => libR(-3.5 + i * w + (i ? 0.15 : 0.5), 0.5, w - (ante > 1 ? 0.65 : 1), 7)), ...segni];
}
const smbAnta = (verso, x1 = -3, x2 = 3, fuori) => { const s = { dx: libL(x2, 0.5, x1, 4, x2, 7.5), sx: libL(x1, 0.5, x2, 4, x1, 7.5), basso: libL(x1, 0.5, (x1 + x2) / 2, 7.5, x2, 0.5), alto: libL(x1, 7.5, (x1 + x2) / 2, 0.5, x2, 7.5) }[verso]; return fuori ? [s] : smbFitto(s); };

// ---------- porte in pianta ----------
// Vano di 6 mm in un muro di 1,20. Cerniera a destra (dx) o a sinistra; verso -1 l'anta si apre in basso, 1 in alto, 0 da tutte e due le parti.
function smbPorta({ mano = 'dx', verso = -1, doppia = false, pieno = false } = {}) {
  const r = doppia ? 3 : 6, segno = m => (m === 'dx' ? 1 : -1), lati = doppia ? ['sx', 'dx'] : [mano];
  const anta = (m, v) => { const x = 3 * segno(m), y = 0.6 * v, da = m === 'dx' ? (v < 0 ? 180 : 90) : (v < 0 ? 270 : 0); const l = [x, y, x - 0.4 * segno(m), y, x - 0.4 * segno(m), y + v * r, x, y + v * r]; return [pieno ? smbPieno(...l) : libP(...l), libA(x, y, r, da, da + 90)]; };
  return [libR(-5, -0.6, 2, 1.2), libR(3, -0.6, 2, 1.2), ...lati.flatMap(m => (verso ? anta(m, verso) : [...anta(m, -1), ...anta(m, 1)]))];
}
const smbPersona = (x, y) => [smbPunto(x, y, 0.55), libA(x, y, 1, 200, 340)];

// ---------- luci ----------
const smbMezzo = (x, y, r, da = 45) => libPieno(libCurva(x, y, r, r, da, da + 180, 12));   // mezzo cerchio pieno
const smbTubo = (x, n = 1) => [libR(x - 5, -0.6 * n, 10, 1.2 * n), ...Array.from({ length: n }, (_, i) => libL(x - 4.4, (i - (n - 1) / 2) * 1.1, x + 4.4, (i - (n - 1) / 2) * 1.1))];
const smbFascio = (x, y, r, l, giro) => { const p = (d, a) => pPolare([x, y], d, a); return [libC(x, y, r), ...[giro - 28, giro + 28].map(a => { const q = [p(r, a), p(r + l, a)]; return libL(...q[0], ...q[1]); })]; };

// ---------- antincendio ----------
// attrezzature in un quadrato di 5 mm appoggiato al muro, rilevatori in un cerchio, vie di fuga con frecce piene
const smbQuadro = (...segni) => [libR(-2.5, 0, 5, 5), ...segni.flat()];
const smbBombola = (x, y, w, h) => [libPieno(libRA(x - w / 2, y, w, h, w * 0.42).punti), libL(x, y + h, x, y + h + 0.5, x + 0.9, y + h + 0.8), libL(x, y + h + 0.5, x - 1.1, y + h + 0.1, x - 1.4, y + h * 0.55)];

// ---------- canne e cavedi, a misura vera ----------
// n fori uguali in un blocco: tondi e mezzi pieni (fumo), o quadrati con la freccia dell'aria
const smbCanna = (l, w, d, xs, r, aria) => [libR(-w / 2, -d / 2, w, d), ...xs.flatMap((x, i) => {
  if (!aria) return [libC(x, 0, r), ...(l <= 100 ? [smbMezzo(x, 0, r)] : []), ...(l <= 50 ? [libC(x, 0, r + 0.025)] : []), ...(l <= 20 ? [libC(x, 0, r + 0.05)] : [])];
  const s = i ? -1 : 1, a = r * 0.7;
  return l > 100 ? [] : [libR(x - r, -r, 2 * r, 2 * r), libL(x, -a * s, x, a * 0.2 * s), smbPieno(x, a * s, x - a * 0.4, a * 0.2 * s, x + a * 0.4, a * 0.2 * s), ...(l <= 50 ? [libR(x - r - 0.01, -r - 0.01, 2 * r + 0.02, 2 * r + 0.02)] : [])];
})];
const smbIndicative = 'misure indicative, non scritte nella fonte';
const smbCannaVoce = (nome, titolo, w, d, xs, r, aria, parole) => [nome, titolo, 'idrico', w, d, 'IMPIANTI', 'centro', l => smbCanna(l, w, d, xs, r, aria), { famiglia: 'canna', variante: { uso: aria ? 'aria' : 'fumi', fori: xs.length }, nota: smbIndicative, fonte: ['neufert', aria ? 11 : 8], parole }];

// ---------- travi di legno in sezione ----------
const smbTrave = (nome, titolo, w, h, disegno, altro) => [nome, titolo, 'nodi', w, h, 'DETTAGLI', 'dettaglio', disegno, { vista: 'sezione', nota: 'misure indicative', ...altro }];

const smbNorma = 'Segno proprio, non di una norma: per le tavole ufficiali valgono i segni della norma in uso';
const smbColori = 'Solo il segno; in Italia si usano anche il giallo per ciò che si demolisce e il rosso per ciò che si costruisce';
const smbVertice = 'Base delle linee sulle cerniere, vertice dalla parte della maniglia; a tratti se si apre dalla parte opposta a chi guarda. C\'è chi usa il contrario: va detto nella legenda';
const smbMano = 'La mano si legge stando dalla parte in cui l\'anta si apre. Gli usi cambiano: va detto nell\'abaco';

const LIB_SIMBOLI = [
  ...smbVoci('simboli', 'QUOTE', { fonte: ['neufert', 6] }, smbQuote),
  ...smbVoci('simboli', 'QUOTE', { fonte: ['neufert', 7] }, [3, 4, 5, 6].map(n => ['RICHIAMO-STRATI-' + n, 'Richiamo a ' + n + ' strati', 14.5, 5.5 + (n - 1) * 3.5, () => smbRichiamo(n),
    { famiglia: 'richiamo-strati', variante: { strati: n }, vista: 'sezione', nota: 'Il punto va sull\'ultimo strato attraversato; una riga per strato, da scrivere a parte', parole: 'direttrice stratigrafia etichetta' }])),
  // pratiche edilizie: le etichette per la legenda, con gli stessi segni dei tratteggi
  ...smbVoci('simboli', 'TESTI', { fonte: ['neufert', 8], nota: smbColori, parole: 'pratica edilizia stato di fatto progetto confronto' }, [
    ['STATO-ESISTENTE', 'Esistente, da conservare', 8, 5, () => [libR(-4, -2.5, 8, 5), ...smbDiagonali(8, 5, 3.25)]],
    ['STATO-DEMOLIRE', 'Da demolire', 8, 5, () => [...smbFitto(libR(-4, -2.5, 8, 5)), ...smbCroce(-2, 0, 1.6), ...smbCroce(2, 0, 1.6)]],
    ['STATO-NUOVO', 'Nuovo', 8, 5, () => [libR(-4, -2.5, 8, 5), ...smbDiagonali(8, 5, 1.3)]],
    ['STATO-PREVISTO', 'Edificio previsto', 8, 5, () => [libR(-4, -2.5, 8, 5), ...[-2.4, 0, 2.4].map(x => libL(x - 0.8, 0.8, x + 0.8, -0.8))]]
  ]),
  // fori, nicchie e tracce
  ...smbVoci('simboli', 'TESTI', { fonte: ['neufert', 8] }, [
    ['FORO-SOLAIO', 'Foro nel solaio, resta aperto', 7, 5, () => [libR(-3.5, -2.5, 7, 5), libL(-3.5, -2.5, 3.5, 2.5), libL(-3.5, 2.5, 3.5, -2.5)], { parole: 'apertura passaggio vuoto' }],
    ['FORO-SOLAIO-DA-CHIUDERE', 'Foro nel solaio, da chiudere dopo', 7, 5, () => [libR(-3.5, -2.5, 7, 5), libL(-3.5, -2.5, 3.5, 2.5)], { parole: 'apertura passaggio' }],
    ['FORO-SOLAIO-SOPRA', 'Foro nel solaio di sopra', 7, 5, () => smbFitto(libR(-3.5, -2.5, 7, 5), libL(-3.5, -2.5, 3.5, 2.5), libL(-3.5, 2.5, 3.5, -2.5)), { parole: 'apertura proiezione' }],
    ['FORO-TONDO', 'Foro tondo per un tubo', 6, 6, () => [libC(0, 0, 2), libL(-3, 0, 3, 0), libL(0, -3, 0, 3)], { parole: 'passaggio manicotto carotaggio' }],
    ['FORO-PARETE', 'Foro nella parete, in pianta', 10, 3, () => [libL(-5, 0, -3, 0, -3, -3, -5, -3), libL(5, 0, 3, 0, 3, -3, 5, -3), libL(-3, 0, 3, -3), libL(-3, -3, 3, 0)], { nota: 'Il punto d\'inserimento è sulla faccia di sopra del muro' }],
    ['FORO-PARETE-PROSPETTO', 'Foro nella parete, in prospetto', 7, 5, () => [libR(-3.5, -2.5, 7, 5), smbPieno(-3.5, 2.5, -3.5, -2.5, -2.7, -2.5, -2.7, 1.7, 3.5, 1.7, 3.5, 2.5)], { vista: 'prospetto', nota: 'Il bordo pieno fa da ombra: il foro passa' }],
    ['NICCHIA-TUTTA-ALTEZZA', 'Nicchia a tutta altezza, in pianta', 10, 3, () => [...smbMuro([-3, 3, 1.6]), libL(-3, -1.6, 3, 0)], { nota: 'Il punto d\'inserimento è a metà della nicchia, sulla faccia del muro' }],
    ['NICCHIA-PARZIALE', 'Nicchia ad altezza parziale, in pianta', 10, 3, () => [libL(-5, 0, 5, 0), libL(-5, -3, 5, -3), ...smbFitto(libL(-3, 0, -3, -1.6, 3, -1.6, 3, 0), libL(-3, -1.6, 3, 0))], { nota: 'Davanti il muro continua, sopra o sotto la nicchia: per questo la faccia non si interrompe' }],
    ['NICCHIA-PROSPETTO', 'Nicchia in prospetto', 7, 5, () => [libR(-3.5, -2.5, 7, 5), libL(-2.6, -2.5, -2.6, 1.6, 3.5, 1.6), libL(-3.5, 2.5, -2.6, 1.6)], { vista: 'prospetto' }],
    ['TRACCIA-VERTICALE', 'Traccia verticale, in prospetto', 1.6, 9, () => [libR(-0.8, 0, 1.6, 9), ...smbRighe(-0.8, 0, 1.6, 9, 6)], { vista: 'prospetto', parole: 'scanalatura impianti' }],
    ['TRACCIA-ORIZZONTALE', 'Traccia orizzontale, in prospetto', 9, 1.6, () => [libR(0, -0.8, 9, 1.6), ...smbRighe(0, -0.8, 9, 1.6, 6)], { vista: 'prospetto', parole: 'scanalatura impianti' }],
    ['TRACCIA-VERTICALE-PIANTA', 'Traccia verticale, in pianta', 10, 3, () => [...smbMuro([-0.9, 0.9, 1]), smbPieno(-0.9, 0, -0.9, -1, 0.9, -1, 0.9, 0)], { parole: 'scanalatura impianti' }],
    ['TRACCIA-SOLAIO', 'Traccia nel solaio, in pianta', 9, 1.6, () => [libL(0, -0.8, 9, -0.8), libL(0, 0.8, 9, 0.8), ...[0.9, 2.1, 3.3, 4.5, 5.7, 6.9, 8.1].map(x => libL(x, -0.8, x, 0.8))], { parole: 'scanalatura impianti pavimento' }]
  ]),
  ['CAVEDIO', 'Cavedio', 'idrico', 0.8, 0.4, 'IMPIANTI', 'centro', l => [libR(-0.4, -0.2, 0.8, 0.4), ...(l <= 100 ? [libL(-0.4, -0.2, 0.4, 0.2), libL(-0.4, 0.2, 0.4, -0.2)] : []), ...(l <= 50 ? [libC(-0.25, 0, 0.055), libC(0.2, 0, 0.03), libC(0.29, 0, 0.03)] : []), ...(l <= 20 ? [libC(-0.25, 0, 0.065), libC(0.2, 0, 0.04), libC(0.29, 0, 0.04)] : [])], { nota: 'misure indicative', parole: 'vano tecnico impianti colonna montante asola' }],
  ...[smbCannaVoce('CANNA-FUMARIA', 'Canna fumaria', 0.4, 0.4, [0], 0.1, false, 'camino'), smbCannaVoce('CANNA-FUMARIA-DOPPIA', 'Canna fumaria doppia', 0.7, 0.4, [-0.16, 0.16], 0.1, false, 'camino'),
    smbCannaVoce('CANNA-VENTILAZIONE', 'Canna di ventilazione', 0.3, 0.3, [0], 0.1, true, 'aria aerazione esalazione'), smbCannaVoce('CANNA-VENTILAZIONE-DOPPIA', 'Canna doppia, aria che esce ed entra', 0.55, 0.3, [-0.13, 0.13], 0.1, true, 'ventilazione aerazione esalazione')],
  // acqua e umidità
  ...smbVoci('simboli', 'TESTI', { fonte: ['neufert', 9], vista: 'sezione', parole: 'acqua umidità impermeabilizzazione' }, [
    ['ACQUA-IN-PRESSIONE', 'Acqua in pressione', 5, 8, () => [{ ...libL(0, 0, 0, 8), penna: 0.5 }, libL(0, 8, -5, 0, 0, 0), ...smbFreccia(-1.8, 4.4, -0.3, 4.4, 1), ...smbFreccia(-2.9, 2.6, -0.3, 2.6, 1), ...smbFreccia(-4, 0.8, -0.3, 0.8, 1)], { nota: 'La spinta cresce con la profondità; la linea a destra è la faccia della parete' }],
    ['ACQUA-NON-IN-PRESSIONE', 'Acqua non in pressione', 4, 8, () => [{ ...libL(0, 0, 0, 8), penna: 0.5 }, ...[[-1.2, 7.6, 3.4], [-2.6, 6, 1.8], [-3.7, 4.2, 0]].flatMap(([x, a, b]) => smbFreccia(x, a, x, b, 1.1))], { nota: 'L\'acqua scende lungo la parete senza spingere', parole: 'percolazione infiltrazione' }],
    ['ACQUA-BATTENTE', 'Pioggia battente', 5, 8, () => [{ ...libL(0, 0, 0, 8), penna: 0.5 }, ...[6, 3.5, 1].flatMap(y => smbFreccia(-5, y + 2, -0.3, y, 1.1))], { parole: 'vento facciata' }],
    ['UMIDITA-RISALITA', 'Umidità di risalita', 7, 6, () => [{ ...libL(-3.5, 0, 3.5, 0), penna: 0.5 }, ...[[-2, 3.6], [0, 5], [2, 3.6]].flatMap(([x, y]) => [smbOnda(x, 0.4, y), smbPieno(x, y + 1, x - 0.5, y - 0.1, x + 0.5, y - 0.1)])], { parole: 'capillare muro' }],
    ['UMIDITA-SUPERFICIALE', 'Umidità superficiale, condensa', 2.9, 8, () => [{ ...libL(0, 0, 0, 8), penna: 0.5 }, ...[6.1, 3.6, 1.1].map(y => libPieno(smbGoccia(0.85, y, 0.5))), ...[6.8, 4.6, 2.4, 0.2].map(y => libL(0, y, -1.6, y + 1))], { parole: 'muffa gocce', nota: 'Le gocce stanno sulla faccia bagnata' }],
    ['DRENAGGIO', 'Drenaggio', 7.4, 6, () => [libC(0, 1.6, 1.6), ...smbFitto(libC(0, 1.6, 1.1)), ...[[-2.7, 0.8, 0.6], [2.6, 1, 0.7], [-2.3, 3.1, 0.7], [2.2, 3.2, 0.5], [0.1, 4.3, 0.6], [-3.1, 4.6, 0.6], [1.9, 5.2, 0.6], [-1.3, 5.4, 0.5], [3.2, 4.4, 0.4]].map(c => libC(...c))], { parole: 'tubo drenante ghiaia' }],
    ['PUNTO-RUGIADA', 'Punto di rugiada', 6, 5, () => [libPieno(smbGoccia(0, 0, 1.1)), libL(-3, 0, -1.6, 0), libL(1.6, 0, 3, 0), libL(0, -1.6, 0, -2.4)], { nota: 'La goccia segna dove il vapore condensa: la posizione viene da un calcolo', parole: 'condensa interstiziale glaser' }],
    ['LIVELLO-FALDA', 'Livello della falda', 10, 4, () => [libP(0, 0, 1.4, 2.2, -1.4, 2.2), libL(-5, 0, 5, 0), libL(-2, -0.9, 2, -0.9), libL(-1, -1.8, 1, -1.8)], { parole: 'pelo libero' }]
  ]),
  // finestre in prospetto
  ...smbVoci('simboli', 'APERTURE', { fonte: ['neufert', 98], vista: 'prospetto', stato: 'verificare', nota: smbVertice, famiglia: 'apertura-finestra', parole: 'finestra infisso serramento anta' }, [
    ['battente-destra', 'Finestra battente, cerniere a destra', () => smbFinestra(smbAnta('dx'))], ['battente-sinistra', 'Finestra battente, cerniere a sinistra', () => smbFinestra(smbAnta('sx'))],
    ['due-ante', 'Finestra a due ante', () => smbFinestra([...smbAnta('sx', -3, -0.15), ...smbAnta('dx', 0.15, 3)], 2)], ['vasistas', 'Finestra a vasistas', () => smbFinestra(smbAnta('basso'))],
    ['anta-ribalta', 'Finestra ad anta e ribalta', () => smbFinestra([...smbAnta('dx'), ...smbAnta('basso')])], ['sporgere', 'Finestra a sporgere', () => smbFinestra(smbAnta('alto', -3, 3, true))],
    ['bilico-orizzontale', 'Finestra a bilico orizzontale', () => smbFinestra([...smbFitto(libL(-3, 4, 0, 7.5, 3, 4)), libL(-3, 4, 0, 0.5, 3, 4)])], ['bilico-verticale', 'Finestra a bilico verticale', () => smbFinestra([...smbFitto(libL(0, 7.5, -3, 4, 0, 0.5)), libL(0, 7.5, 3, 4, 0, 0.5)])],
    ['scorrevole', 'Finestra scorrevole', () => smbFinestra([...smbFreccia(-0.6, 4, -2.6, 4, 1), ...smbFreccia(0.6, 4, 2.6, 4, 1)], 2)], ['saliscendi', 'Finestra a saliscendi', () => [libR(-3.5, 0, 7, 8), libR(-3, 0.5, 6, 3.5), libR(-3, 4, 6, 3.5), ...smbFreccia(0, 0.9, 0, 3.6, 1.1)]],
    ['fissa', 'Finestra fissa', () => smbFinestra([libL(-0.9, 4, 0.9, 4), libL(0, 3.1, 0, 4.9)])]
  ].map(([tipo, titolo, disegno]) => ['FINESTRA-' + tipo.toUpperCase(), titolo, 7, 8, disegno, { variante: { apertura: tipo.replace('-', ' ') }, ...(/scorr|salis|fissa/.test(tipo) ? { nota: '', stato: undefined } : {}) }])),
  // porte in pianta
  ...smbVoci('simboli', 'APERTURE', { fonte: ['neufert', 113], parole: 'porta mano verso cerniere' }, [
    ['PORTA-MANO-DESTRA', 'Porta destra', 10, 7.2, () => [...smbPorta(), libT(0.2, -3.9, 'D', 2)], { stato: 'verificare', nota: smbMano }], ['PORTA-MANO-SINISTRA', 'Porta sinistra', 10, 7.2, () => [...smbPorta({ mano: 'sx' }), libT(-0.2, -3.9, 'S', 2)], { stato: 'verificare', nota: smbMano }],
    ['PORTA-TIRARE', 'Porta a tirare', 10, 9.2, () => [...smbPorta(), ...smbFreccia(0.4, -1.4, 0.4, -4.4), ...smbPersona(0.4, -7.6)], { nota: 'Chi passa sta dalla parte in cui l\'anta si apre' }],
    ['PORTA-SPINGERE', 'Porta a spingere', 10, 10.4, () => [...smbPorta({ verso: 1 }), ...smbFreccia(0.4, 1.4, 0.4, 4.4), ...smbPersona(0.4, -2.8)], { nota: 'Chi passa sta dalla parte opposta a quella in cui l\'anta si apre' }],
    ['PORTA-A-VENTO', 'Porta a vento', 10, 13.2, () => smbPorta({ verso: 0 })], ['PORTA-A-VENTO-DOPPIA', 'Porta a vento a due ante', 10, 7.2, () => smbPorta({ verso: 0, doppia: true })],
    ['PORTA-SOGLIA', 'Porta con soglia', 10, 7.2, () => [...smbPorta(), libL(-3, 0.6, 3, 0.6), libL(-3, -0.6, 3, -0.6)], { nota: 'Linea continua: dislivello nel pavimento' }], ['PORTA-ARCHITRAVE', 'Porta con architrave', 10, 7.2, () => [...smbPorta(), ...smbFitto(libL(-3, 0.6, 3, 0.6), libL(-3, -0.6, 3, -0.6))], { nota: 'Linea a tratti: l\'architrave, sopra il piano di taglio' }]
  ]),
  // corpi illuminanti, oltre a PUNTO-LUCE e PUNTO-LUCE-PARETE
  ...smbVoci('elettrico', 'IMPIANTI', { fonte: ['neufert', 501], parole: 'luce lampada apparecchio illuminazione' }, [
    ['LUCE-PLAFONIERA', 'Plafoniera', 5, 5, () => [libC(0, 0, 2.5), libC(0, 0, 1.5), ...smbCroce(0, 0, 1.5)]], ['LUCE-PANNELLO', 'Pannello quadrato', 5, 5, () => [libR(-2.5, -2.5, 5, 5), libC(0, 0, 1.5), ...smbCroce(0, 0, 1.5)]],
    ['LUCE-SOSPENSIONE', 'Lampada a sospensione', 5, 5, () => [libC(0, 0, 2.5), smbPunto(0, 0, 0.6)]], ['LUCE-LAMPADARIO', 'Lampadario a più luci', 6, 5.5, () => [smbPunto(0, 0, 0.5), ...[90, 210, 330].flatMap(a => { const c = pPolare([0, 0], 2.2, a), q = pPolare([0, 0], 1.1, a); return [libL(0, 0, ...q), libC(...c, 1.1)]; })]],
    ['LUCE-INCASSO', 'Faretto a incasso', 3.6, 3.6, () => [libR(-1.8, -1.8, 3.6, 3.6), libC(0, 0, 1.2), smbPunto(0, 0, 0.4)]], ['LUCE-FARETTO', 'Faretto orientabile', 4.8, 3.8, () => [...smbFascio(0, 0, 1.3, 2.7, 0), smbMezzo(0, 0, 1.3, 90)]],
    ['LUCE-BINARIO', 'Binario con faretti', 16, 2.4, () => [libR(-8, -0.4, 16, 0.8), ...[-5, 0, 5].flatMap(x => [libC(x, 0, 1.2), ...smbCroce(x, 0, 1.2)])]], ['LUCE-TUBO', 'Lampada lineare', 10, 1.2, () => smbTubo(0)], ['LUCE-TUBO-DOPPIO', 'Lampada lineare a due tubi', 10, 2.4, () => smbTubo(0, 2)],
    ['LUCE-TUBI-IN-FILA', 'Fila di lampade lineari', 30, 1.2, () => [-10, 0, 10].flatMap(x => smbTubo(x))], ['LUCE-STRISCIA', 'Striscia luminosa', 12, 0.8, () => [libL(-6, -0.4, 6, -0.4), libL(-6, 0.4, 6, 0.4), ...[-5, -3, -1, 1, 3, 5].map(x => smbPunto(x, 0, 0.25))], { parole: 'luce led nastro gola' }],
    ['LUCE-EMERGENZA', 'Lampada di emergenza', 6, 3, () => [libR(-3, -1.5, 6, 3), smbPieno(-3, -1.5, 0, 0, -3, 1.5), smbPieno(3, -1.5, 0, 0, 3, 1.5)], { parole: 'luce sicurezza' }],
    ['LUCE-DA-TERRA', 'Lampada da terra', 4, 5, () => [...libLampada(0), libL(0, -2, 0, -3), libL(-1.5, -3, 1.5, -3)], { parole: 'piantana luce' }], ['LUCE-PAVIMENTO', 'Incasso a pavimento', 3.6, 3.6, () => [libC(0, 0, 1.8), libC(0, 0, 1.2), ...smbFreccia(0, -0.9, 0, 0.9, 1)], { parole: 'luce calpestabile' }],
    ['LUCE-PARETE-DOPPIA', 'Applique, luce in alto e in basso', 5, 3.4, () => [libL(-2.5, 0, 2.5, 0), libA(0, 0, 2, 0, 180), smbPieno(0, 2.2, -0.6, 3.4, 0.6, 3.4), smbPieno(0, 1.6, -0.6, 0.4, 0.6, 0.4)], { muro: true, parole: 'luce parete biemissione' }],
    ['LUCE-PROIETTORE', 'Proiettore a parete', 3.2, 5.3, () => [libL(0, 0, 0, 1), ...smbFascio(0, 2.3, 1.3, 2.1, 90), smbMezzo(0, 2.3, 1.3, 180)], { muro: true, parole: 'luce faro esterno' }], ['LUCE-SPECCHIO', 'Luce sopra lo specchio', 6, 1.2, () => [libR(-3, 0, 6, 1.2), ...smbCroce(0, 0.6, 0.8), libL(-3, 0.6, -0.6, 0.6), libL(0.6, 0.6, 3, 0.6)], { muro: true }],
    ['LUCE-SEGNAPASSO', 'Segnapasso', 3, 2.4, () => [libR(-1.5, 0, 3, 1), ...[-1, 0, 1].map(x => libL(x * 0.7, 1.3, x * 1.3, 2.4))], { muro: true, parole: 'luce scala gradino' }], ['LUCE-ESTERNO', 'Lampada a parete, da esterno', 4, 5, () => [libL(0, 0, 0, 1), ...libLampada(3), libPieno(libCurva(0, 3, 2, 2, 45, 135, 8).concat([[0, 3]]))], { muro: true, parole: 'luce stagna' }],
    ['LUCE-PALO', 'Lampada su palo', 6.6, 2.4, () => [smbPunto(0, 0, 0.6), libL(0, 0, 3.6, 0), libC(4.8, 0, 1.2), ...smbCroce(4.8, 0, 1.2)], { parole: 'luce lampione esterno' }], ['LUCE-PALETTO', 'Paletto luminoso', 3.6, 3.6, () => [smbPieno(-0.7, -0.7, 0.7, -0.7, 0.7, 0.7, -0.7, 0.7), ...[0, 90, 180, 270].map(a => libL(...pPolare([0, 0], 1.1, a), ...pPolare([0, 0], 1.8, a)))], { parole: 'luce giardino esterno' }],
    ['SENSORE-PRESENZA', 'Sensore di presenza', 5.5, 3.2, () => [libA(0, 0, 1.2, 0, 180), libL(-1.2, 0, 1.2, 0), libA(0, 0, 2.2, 30, 150), libA(0, 0, 3.2, 30, 150)], { muro: true, parole: 'movimento rilevatore luce' }], ['SENSORE-CREPUSCOLARE', 'Interruttore crepuscolare', 4, 4, () => [libC(0, 0, 2), libPieno(libCurva(0, 0, 2, 2, 180, 360, 12)), ...smbFreccia(0, 1.7, 0, 0.3, 0.7)], { parole: 'sensore luce esterno' }]
  ]),
  // antincendio
  ...smbVoci('antincendio', 'ANTINCENDIO', { nota: smbNorma, stato: 'verificare', parole: 'incendio fuoco' }, [
    ['ESTINTORE', 'Estintore', 5, 5, () => smbQuadro(smbBombola(0, 0.6, 1.5, 2.8)), { muro: true }], ['ESTINTORE-CARRELLATO', 'Estintore carrellato', 5, 5, () => smbQuadro(smbBombola(0, 1.1, 1.5, 2.4), libC(1, 0.9, 0.6), smbPunto(1, 0.9, 0.2)), { muro: true }],
    ['IDRANTE-A-MURO', 'Idrante a muro', 5, 5, () => smbQuadro({ tipo: 'polilinea', chiusa: false, punti: [[-1.8, 4.2], [-1.8, 1.9], [-0.9, 1.9], [-0.9, 4.2], [0, 4.2], [0, 1.9], [0.9, 1.9], [0.9, 4.2], [1.8, 4.2], [1.8, 1.5]] }, smbPieno(1.45, 1.6, 2.15, 1.6, 1.95, 0.5, 1.65, 0.5)), { muro: true, parole: 'incendio manichetta lancia' }],
    ['NASPO', 'Naspo', 5, 5, () => smbQuadro(libC(0, 2.7, 1.8), libC(0, 2.7, 1.2), smbPunto(0, 2.7, 0.5), libL(1.8, 2.7, 1.8, 0.6), smbPieno(1.5, 1.3, 2.1, 1.3, 1.95, 0.4, 1.65, 0.4)), { muro: true, parole: 'incendio tubo bobina' }],
    ['ATTACCO-MANDATA', 'Attacco di mandata', 5, 5, () => smbQuadro(libC(-1.2, 3.7, 0.75), libC(1.2, 3.7, 0.75), libL(-1.2, 2.95, -1.2, 2.3, 1.2, 2.3, 1.2, 2.95), smbFreccia(0, 2.3, 0, 0.4, 1)), { muro: true, parole: 'incendio autopompa vigili' }],
    ['PULSANTE-ALLARME', 'Pulsante di allarme', 5, 5, () => smbQuadro(libC(0, 2.5, 1.7), smbPunto(0, 2.5, 0.8)), { muro: true }], ['SIRENA-ALLARME', 'Allarme sonoro', 5, 5, () => smbQuadro(smbPieno(-1.8, 1.9, -1, 1.9, 0.2, 1, 0.2, 4, -1, 3.1, -1.8, 3.1), libA(0, 2.5, 1, -50, 50), libA(0, 2.5, 1.8, -50, 50)), { muro: true, parole: 'incendio campana' }],
    ['SGANCIO-CORRENTE', 'Sgancio della corrente', 5, 5, () => smbQuadro(smbPieno(0.5, 4.3, -1.3, 2.2, -0.1, 2.2, -0.6, 0.6, 1.3, 2.9, 0.1, 2.9)), { muro: true, parole: 'incendio interruttore generale' }],
    ['RILEVATORE-FUMO', 'Rilevatore di fumo', 5, 5, () => [libC(0, 0, 2.5), ...[-0.9, 0, 0.9].map(x => smbOnda(x, -1.3, 1.3, 1, 0.3))], { parole: 'incendio sensore' }], ['RILEVATORE-CALORE', 'Rilevatore di calore', 5, 5, () => [libC(0, 0, 2.5), smbPunto(0, -1, 0.6), { ...libL(0, -1, 0, 1.6), penna: 0.35 }, ...[0.2, 0.8, 1.4].map(y => libL(0.4, y, 0.9, y))], { parole: 'incendio sensore temperatura' }],
    ['SPRINKLER', 'Erogatore a pioggia', 5, 5, () => [smbPunto(0, 0, 0.8), ...[0, 45, 90, 135, 180, 225, 270, 315].map(a => libL(...pPolare([0, 0], 1.3, a), ...pPolare([0, 0], 2.5, a)))], { parole: 'incendio sprinkler testina spegnimento' }],
    ['EVACUATORE-FUMO', 'Evacuatore di fumo', 6, 6, () => [...smbFitto(libR(-3, -3, 6, 6)), ...[-1.2, 1.2].flatMap(x => [smbOnda(x, -2, 1, 1, 0.35), smbPieno(x, 2.2, x - 0.6, 0.9, x + 0.6, 0.9)])], { parole: 'incendio lucernario' }],
    ['VALVOLA-INTERCETTAZIONE', 'Valvola di intercettazione', 6, 3.5, () => [smbPieno(-1.8, -0.9, 0, 0, -1.8, 0.9), smbPieno(1.8, -0.9, 0, 0, 1.8, 0.9), libL(-3, 0, -1.8, 0), libL(1.8, 0, 3, 0), libL(0, 0, 0, 2.6), libL(-0.9, 2.6, 0.9, 2.6)], { parole: 'incendio gas chiusura' }],
    ['USCITA-SICUREZZA', 'Uscita di sicurezza', 9, 4.4, () => [libR(-4.5, -2.2, 9, 4.4), ...smbFreccia(-3.8, 0, 0.9, 0, 1.8), libL(1.6, -1.4, 1.6, 1.6, 3.7, 1.6, 3.7, -1.4), smbPieno(3.7, 1.6, 2.5, 1.2, 2.5, -1.8, 3.7, -1.4)], { parole: 'emergenza esodo fuga' }],
    ['PERCORSO-ESODO', 'Percorso di esodo', 12, 2.2, () => [smbPieno(-6, -0.35, -3.9, -0.35, -3.9, 0.35, -6, 0.35), smbPieno(-3.1, -0.35, -1, -0.35, -1, 0.35, -3.1, 0.35), smbPieno(-0.2, -0.35, 3.2, -0.35, 3.2, -1.1, 6, 0, 3.2, 1.1, 3.2, 0.35, -0.2, 0.35)], { parole: 'via fuga freccia emergenza' }],
    ['SCALA-ESODO', 'Scala di esodo', 7, 5, () => [libL(-3.5, 1, -2.1, 1, -2.1, 0, -0.7, 0, -0.7, -1, 0.7, -1, 0.7, -2, 2.1, -2, 2.1, -3, 3.5, -3), ...smbFreccia(-1.9, 2, 3, -1.5, 1.6)], { parole: 'via fuga scende emergenza' }],
    ['PUNTO-RACCOLTA', 'Punto di raccolta', 7, 7, () => [libR(-3.5, -3.5, 7, 7), smbPunto(0, 0, 0.7), ...[45, 135, 225, 315].flatMap(a => smbFreccia(...pPolare([0, 0], 4.3, a), ...pPolare([0, 0], 1.3, a), 1.4))], { parole: 'emergenza luogo sicuro' }],
    ['PORTA-TAGLIAFUOCO', 'Porta tagliafuoco', 10, 7.2, () => [...smbPorta({ pieno: true }), libT(0.2, -3.9, 'EI', 2)], { nota: smbNorma + '. Accanto si scrivono i minuti di resistenza', parole: 'incendio resistente rei' }],
    ['COMPARTIMENTO', 'Limite di compartimento', 20, 1.6, () => [{ ...libL(0, 0, 20, 0), penna: 0.5 }, ...[2.5, 7.5, 12.5, 17.5].map(x => smbPieno(x - 0.8, 0, x, -0.8, x + 0.8, 0, x, 0.8))], { nota: smbNorma + '. Si ripete lungo il confine, uno di seguito all\'altro', parole: 'incendio separazione' }]
  ]),
  // travi di legno in sezione: come i nodi hanno i livelli dei dettagli
  smbTrave('TRAVE-LEGNO-MASSICCIO', 'Trave di legno massiccio', 0.12, 0.24, () => [...detRett('LEGNO-TESTA', -0.06, -0.12, 0.12, 0.24), ...detVista(libL(-0.06, -0.12, 0.06, 0.12), libL(-0.06, 0.12, 0.06, -0.12))], { fonte: ['allen', 91], nota: smbIndicative }),
  smbTrave('TRAVE-LEGNO-LAMELLARE', 'Trave di legno lamellare', 0.16, 0.4, () => Array.from({ length: 10 }, (_, i) => detRett('LEGNO-TESTA', -0.08, -0.2 + i * 0.04, 0.16, 0.04, { penna: DET_PENNE.vista, partenza: [-0.08 + (i % 3) * 0.05, -0.2 + i * 0.04] })).flat().concat(detTaglio(libR(-0.08, -0.2, 0.16, 0.4))), { fonte: ['allen', 91], nota: smbIndicative }),
  smbTrave('TRAVE-LEGNO-DOPPIO-T', 'Trave di legno a doppio T', 0.06, 0.24, () => [...detRett('OSB', -0.005, -0.095, 0.01, 0.19, { angolo: 90 }), ...[1, -1].flatMap(v => detPezzo('LEGNO-TESTA', [[-0.03, 0.12], [-0.03, 0.08], [-0.005, 0.08], [-0.005, 0.095], [0.005, 0.095], [0.005, 0.08], [0.03, 0.08], [0.03, 0.12]].map(([x, y]) => [x, y * v])))], { parole: 'trave a i anima sottile' }),
  smbTrave('TRAVE-LEGNO-CASSONE', 'Trave di legno a cassone', 0.11, 0.3, () => [-0.15, 0.1].flatMap(y => detRett('LEGNO-TESTA', -0.04, y, 0.08, 0.05)).concat([-0.055, 0.04].flatMap(x => detRett('MULTISTRATO', x, -0.15, 0.015, 0.3, { angolo: 90 }))), { parole: 'scatolare' })
];
Object.assign(LIB_FAMIGLIE_INTERNI, { 'quota-altezza': 'Quote di altezza', 'richiamo-strati': 'Richiami a più strati', 'apertura-finestra': 'Aperture delle finestre', canna: 'Canne' });
