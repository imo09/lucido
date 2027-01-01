// SEGNI DEGLI IMPIANTI E DEL DISEGNO, seconda parte. Voci del catalogo (37-libreria.js). Motore, senza pagina.
// Comandi, prese, utenze, schemi elettrici, segnale; scarico, acqua, gas, riscaldamento e aria; alberi da tenere e da togliere; griglia degli assi e rimandi;
// giunti di malta e moderazione del traffico, questi due a misura vera. Gli altri sono in millimetri sulla carta: segni propri di {{NOME}}, non quelli di una
// norma. Gli aiuti smb... sono in 37-libreria-simboli.js, che si legge dopo: qui si usano solo dentro i disegni.

const impNorma = 'Segno proprio: per le tavole ufficiali valgono i segni della norma in uso', impMisure = 'misure indicative, non scritte nella fonte';
// le voci che la pagina citata dal loro gruppo non ha: sono della libreria
const IMP_PROPRIE = new Set(['PULSANTE-TIRANTE', 'COMANDO-TAPPARELLA', 'PRESA-STAGNA', 'PRESA-PAVIMENTO', 'PRESA-USB', 'PRESA-FIBRA', 'RICARICA-AUTO', 'UTENZA-CAPPA', 'FOTOVOLTAICO', 'SCARICATORE-SOVRATENSIONI', 'POZZETTO-SIFONATO', 'POZZETTO-PLUVIALE',
  'CADITOIA', 'CANALETTA-GRIGLIA', 'BOCCHETTONE-TETTO', 'PRESA-SATELLITE', 'TELECAMERA-CUPOLA', 'VIDEOCITOFONO', 'POZZETTO-TERRA', 'NODO-EQUIPOTENZIALE', 'FOSSA-SETTICA', 'VASCA-PRIMA-PIOGGIA', 'CISTERNA-PIOGGIA']);
// impVoci(categoria, altro comune, righe): righe [nome, titolo, largo, alto, disegno, { muro, ...altro }]
const impVoci = (categoria, comune, righe, lucido = 'IMPIANTI') => righe.map(([nome, titolo, w, h, disegno, { muro, ...altro } = {}]) => [nome, titolo, categoria, w, h, lucido, muro ? 'simbolo-muro' : 'simbolo', disegno, { ...comune, ...altro, ...(IMP_PROPRIE.has(nome) ? { fonte: undefined } : {}) }]);
const impMuro = (categoria, comune, righe) => impVoci(categoria, comune, righe.map(([n, t, w, h, d, a]) => [n, t, w, h, d, { muro: true, ...a }]));

// ---------- gli aiuti di questo file ----------
const impOnda = (x1, x2, y, giri = 2, a = 0.35) => ({ tipo: 'polilinea', chiusa: false, punti: Array.from({ length: 8 * giri + 1 }, (_, i) => [x1 + (x2 - x1) * i / (8 * giri), y + a * Math.sin(i / 8 * 2 * Math.PI)]) });
const impFila = (n, fai) => Array.from({ length: n }, (_, i) => fai(i)).flat();
const impBox = (w, h, ...segni) => [libR(-w / 2, 0, w, h), ...segni.flat()];              // un riquadro appoggiato al muro
const impMezzo = (w, h, ...segni) => [libR(-w / 2, -h / 2, w, h), ...segni.flat()];      // lo stesso, centrato
const impStella = (x, y, r, n = 3) => impFila(n, i => { const a = 90 + 180 * i / n; return [libL(...pPolare([x, y], r, a), ...pPolare([x, y], r, a + 180))]; });
// un braccio di comando: dal cerchio in (0, cy), con uno o più denti rivolti in fuori
const impBraccio = (cy, a, denti = 1, verso = -1) => [libL(...pPolare([0, cy], 1.2, a), ...pPolare([0, cy], 4.2, a)), ...impFila(denti, i => { const p = pPolare([0, cy], 4.2 - i * 0.8, a); return [libL(...p, ...pPolare(p, 1, a + 90 * verso))]; })];
const impTubo = (da, a = 4) => [libL(-a, 0, -da, 0), libL(da, 0, a, 0)];                  // il tubo orizzontale, interrotto dal pezzo che sta in mezzo
const impFarfalla = (segni = []) => [...impTubo(1.8), libP(-1.8, -1.1, 1.8, 1.1, 1.8, -1.1, -1.8, 1.1), ...segni];
const impPiega = (a, c, b) => [0.25, 0.5, 0.75, 1].map(t => [0, 1].map(i => (1 - t) * (1 - t) * a[i] + 2 * t * (1 - t) * c[i] + t * t * b[i]));   // una curva da a a b, tirata verso c
const impFiamma = (x, y, k = 1) => libPieno([...libCurva(0, 0.8, 0.95, 0.9, 180, 360, 12), ...impPiega([0.95, 0.8], [0.95, 1.7], [0.1, 2.8]), ...impPiega([0.1, 2.8], [0.2, 1.9], [-0.3, 1.5]), ...impPiega([-0.3, 1.5], [-0.5, 1.7], [-0.5, 2]), ...impPiega([-0.5, 2], [-0.95, 1.5], [-0.95, 0.8]).slice(0, 3)].map(([a, b]) => [x + a * k, y + b * k]));
function impCapsula(w, h, ...segni) { const r = Math.min(w, h) * 0.45, x = w / 2 - r, y = h / 2 - r; return [{ tipo: 'polilinea', chiusa: true, punti: [[x, -y, -90], [x, y, 0], [-x, y, 90], [-x, -y, 180]].flatMap(([a, b, g]) => libCurva(a, b, r, r, g, g + 90, 8)) }, ...segni.flat()]; }
const impVentola = (x, y, r) => [libC(x, y, r), libE(x - r * 0.45, y, r * 0.45, r * 0.24), libE(x + r * 0.45, y, r * 0.45, r * 0.24)];
const impCornetta = (x, y, k = 1) => smbPieno(...[[-0.6, -1.7], [0.7, -1.7], [0.7, -0.8], [0, -0.7], [0, 0.7], [0.7, 0.8], [0.7, 1.7], [-0.6, 1.7]].flatMap(([a, b]) => [x + a * k, y + b * k]));
const impSerpentina = (x, y, w, h, giri) => libL(...impFila(giri * 2 + 1, i => { const v = y + h * i / (giri * 2), lati = i % 2 ? [x + w, x] : [x, x + w]; return [lati[0], v, lati[1], v]; }));

// ---------- schemi elettrici: un contatto verticale, aperto verso sinistra ----------
const impContatto = (...segni) => [libL(0, -4, 0, -1.5, -1.7, 1.2), libL(0, 1.5, 0, 4), ...segni.flat()];
const impAnello = () => [libE(0, -2.8, 1.5, 0.6), ...smbFitto(libL(-1.5, -2.8, -2.4, -2.8, -2.4, 0, -0.9, 0))];
const impTerra = (x, y, k = 1) => [1.8, 1.2, 0.6].map((w, i) => libL(x - w * k, y - i * 0.6 * k, x + w * k, y - i * 0.6 * k));

// ---------- pozzetti, vasche, colonne ----------
const impPozzetto = (...segni) => [libR(-2.5, -2.5, 5, 5), ...impTubo(2.5, 4.5), ...segni.flat()];
const impSeparatore = lettera => [...impMezzo(7, 4), ...impTubo(3.5, 5), impOnda(-3.5, 3.5, 0.9, 3, 0.25), libT(0, -1.3, lettera, 1.8)];
const impColonna = (sale, scende) => [libC(0, 0, 1.2), ...(sale ? smbFreccia(0.85, 0.85, 3.2, 3.2, 1.3) : []), ...(scende ? smbFreccia(-0.85, -0.85, -3.2, -3.2, 1.3) : [])];

// ---------- aria ----------
const impLamelle = (x, y, w, h, n) => impFila(n, i => [libL(x + w * (i + 0.2) / n, y, x + w * (i + 0.8) / n, y + h)]);
const impCanale = (...segni) => [libL(-5, -1.8, 5, -1.8), libL(-5, 1.8, 5, 1.8), ...segni.flat()];
const impQuattro = fai => [0, 90, 180, 270].flatMap(a => libMossi(fai(), a));

// ---------- alberi ----------
const impNodi = (r, n, raggio) => impFila(n, i => [smbPunto(...pPolare([0, 0], r, 90 + 360 * i / n), raggio)]);
const IMP_TRE = [[-2.6, -1.2], [2.6, -1.2], [0, 2]];   // tre chiome unite: di ogni cerchio resta solo l'arco fuori dagli altri due
const impGruppo = () => [libA(-2.6, -1.2, 3, 97.5, 330.1), libA(2.6, -1.2, 3, 209.9, 82.5), libA(0, 2, 3, 355.7, 184.3)];

// ---------- giunti di malta, a misura vera: due mattoni di taglio e la faccia a sinistra ----------
const IMP_GIUNTI = [
  ['CONCAVO', 'concavo', () => libCurva(0, 0.005, 0.004, 0.005, 90, -90, 10), 'Ripara bene dall\'acqua'], ['A-V', 'a V', () => [[0, 0.01], [0.005, 0.005], [0, 0]], 'Ripara bene dall\'acqua'],
  ['INCLINATO', 'inclinato, rientra in alto', () => [[0.005, 0.01], [0, 0]], 'L\'acqua scivola fuori'], ['A-FILO', 'a filo', () => [[0, 0.01], [0, 0]], 'Malta non compressa: assorbe di più'],
  ['ARRETRATO', 'arretrato', () => [[0.01, 0.01], [0.01, 0]], 'Trattiene l\'acqua: da evitare dove piove sulla faccia'],
  ['SPORGENTE', 'sporgente', () => [[0, 0.01], ...libCurva(0, 0.0045, 0.007, 0.0065, 95, 265, 10), [0, 0]], 'Malta non compressa: assorbe di più']
].map(([id, detto, faccia, nota]) => [['GIUNTO-MALTA-' + id, 'Giunto di malta ' + detto, 'nodi', 0.12, 0.12, 'DETTAGLI', 'dettaglio', () => [
  ...[0.005, -0.06].flatMap(y => detRett('MATTONI-PIENI', 0, y, 0.12, 0.055)), ...detPezzo('MALTA', [...faccia().map(([x, y]) => [x, y - 0.005]), [0.12, -0.005], [0.12, 0.005]], { penna: 0.18 })],
  { vista: 'sezione', fonte: ['allen', 161], nota: nota + '. La faccia è a sinistra. Mattone 12 x 5,5 cm, giunto 1 cm; profondità indicativa, non scritta nella fonte', parole: 'mattoni muratura stilatura fuga' }], { profilo: detto.split(',')[0] }]);

// ---------- moderazione del traffico, a misura vera: la strada corre lungo X ----------
const impDenti = (x, y1, y2, verso, n) => impFila(n, i => { const h = (y2 - y1) / n, y = y1 + h * i; return [smbPieno(x, y + h * 0.15, x + 0.7 * verso, y + h * 0.5, x, y + h * 0.85)]; });   // i triangoli delle rampe: la punta è verso l'alto della rampa
// un allargamento del marciapiede, a trapezio, dal lato s: da -a ad a sul filo, profondo p
const impPenisola = (x, w, a, p, s, smusso = 1.5) => [[x - a, s * w / 2], [x - a + smusso, s * (w / 2 - p)], [x + a - smusso, s * (w / 2 - p)], [x + a, s * w / 2]];
const impCordolo = (lungo, w, s, tratti, fuori = 0) => ({ tipo: 'polilinea', chiusa: false, punti: [[-lungo / 2, s * (w / 2 + fuori)], ...tratti.flat().map(([x, y]) => [x, y + s * fuori]), [lungo / 2, s * (w / 2 + fuori)]] });
function impRestringimento(l, w, lungo, pezzi) {
  const segni = [1, -1].map(s => impCordolo(lungo, w, s, pezzi.filter(p => p[1] === s).map(([x, , a, p]) => impPenisola(x, w, a, p, s))));
  if (l <= 200) segni.push(...pezzi.map(([x, s, a, p]) => ({ ...libL(x - a, s * w / 2, x + a, s * w / 2), tipoLinea: 'tratti-fitti' })));   // dove passava il cordolo
  if (l <= 100) segni.push(...pezzi.flatMap(([x, s, , p]) => [-1.6, 0, 1.6].flatMap(dx => libMossi(l <= 50 ? libArbusto(50, 0.8) : [libC(0, 0, 0.4)], 0, x + dx, s * (w / 2 - p * 0.45)))));
  if (l <= 50) segni.push(...[1, -1].map(s => impCordolo(lungo, w, s, pezzi.filter(p => p[1] === s).map(([x, , a, p]) => impPenisola(x, w, a, p, s)), 0.12)));
  return segni;
}
const impTraffico = (nome, titolo, w, h, disegno, nota = '') => [nome, titolo, 'strade', w, h, 'STRADE', 'centro', disegno, { fonte: ['neufert', 385], stato: 'verificare', nota: (nota ? nota + '; ' : '') + impMisure, lontano: true, finoA: { misura: 1000, segno: 1000 }, parole: 'moderazione traffico velocità zona 30' }];

// ---------- griglia degli assi: i fili sono a misura vera, i cerchi con le sigle restano di 7 mm sulla carta ----------
function impAssi(l, nx, ny, passo) {
  const r = 3.5 * l / 1000, fuori = 5 * l / 1000, W = nx * passo, H = ny * passo, segni = [], filo = (...c) => ({ ...libL(...c), tipoLinea: 'tratto-punto' });
  for (let i = 0; i <= nx; i++) segni.push(filo(i * passo, -fuori, i * passo, H + fuori), libC(i * passo, H + fuori + r, r), libT(i * passo, H + fuori + r - 1.5 * l / 1000, String(i + 1), 3 * l / 1000));
  for (let i = 0; i <= ny; i++) segni.push(filo(-fuori, i * passo, W + fuori, i * passo), libC(-fuori - r, i * passo, r), libT(-fuori - r, i * passo - 1.5 * l / 1000, 'ABCDEFG'[ny - i], 3 * l / 1000));
  return segni;
}
const impGriglia = (nx, ny, passo) => ['GRIGLIA-ASSI-' + nx + 'X' + ny, 'Griglia degli assi, ' + nx + ' x ' + ny + ' campate da ' + misura(passo), 'simboli', nx * passo + 1.7, ny * passo + 1.7, 'QUOTE', 'reale', l => impAssi(l, nx, ny, passo),
  { fonte: ['neufert', 7], finoA: { misura: 500, segno: 500 }, nota: 'Il punto d\'inserimento è l\'incrocio in basso a sinistra; passo d\'esempio, da scalare o da ridisegnare dopo averla esplosa', parole: 'assi fili fissi pilastri maglia struttura' }];

const LIB_SEGNI_IMPIANTI = [
  // comandi
  ...impMuro('elettrico', { fonte: ['neufert', 15], nota: impNorma, stato: 'verificare', parole: 'comando luce accensione' }, [
    ['INTERRUTTORE-BIPOLARE', 'Interruttore bipolare', 4.2, 4.8, () => [libC(0, 2, 1.2), ...impBraccio(2, 60, 2)]],
    ['INTERRUTTORE-DOPPIO', 'Interruttore doppio, due accensioni', 5.9, 4.8, () => [libC(0, 2, 1.2), ...impBraccio(2, 60), ...impBraccio(2, 120, 1, 1)], { parole: 'comando luce accensione commutatore' }],
    ['INVERTITORE', 'Invertitore', 7.4, 7.3, () => [libC(0, 4.3, 1.2), ...[45, 135, 225, 315].flatMap(a => impBraccio(4.3, a))]],
    ['INTERRUTTORE-SPIA', 'Interruttore con spia luminosa', 4.2, 4.8, () => [libC(0, 2, 1.2), ...impBraccio(2, 60), ...smbCroce(0, 2, 1.2)]],
    ['INTERRUTTORE-A-TEMPO', 'Interruttore a tempo', 4.2, 4.8, () => [libC(0, 2, 1.2), ...impBraccio(2, 60), libL(0, 2.8, 0, 2, 0.6, 2)], { parole: 'comando luce scale temporizzatore' }],
    ['DIMMER', 'Regolatore di luce', 6.9, 4.8, () => [libC(0, 2, 1.2), ...impBraccio(2, 60), smbPieno(-3.9, 1.2, -1.7, 1.2, -1.7, 2.8)], { parole: 'comando luce variatore' }],
    ['PULSANTE-TIRANTE', 'Pulsante a tirante, per il bagno', 2.4, 5.7, () => [libC(0, 2, 1.2), libC(0, 2, 0.45), libL(0, 3.2, 0, 5.4), smbPunto(0, 5.9, 0.6)], { parole: 'chiamata emergenza cordino doccia vasca' }],
    ['COMANDO-TAPPARELLA', 'Comando della tapparella', 3.4, 5, () => impBox(3.4, 5, smbPieno(-1, 3, 1, 3, 0, 4.4), smbPieno(-1, 2, 1, 2, 0, 0.6)), { parole: 'avvolgibile tenda motore sale scende' }],
    ['COMANDO-SFIORAMENTO', 'Comando a sfioramento', 4, 4, () => impBox(4, 4, smbPunto(0, 1.4, 0.5), libA(0, 1.4, 1.1, 20, 160), libA(0, 1.4, 1.8, 20, 160)), { parole: 'touch prossimità' }]
  ]),
  // prese e uscite
  ...impMuro('elettrico', { fonte: ['neufert', 15], nota: impNorma, stato: 'verificare', parole: 'presa corrente' }, [
    ['PRESA-DOPPIA', 'Presa doppia', 8.4, 3.1, () => [libL(0, 0, 0, 1.1), libL(-2.2, 1.1, 2.2, 1.1), ...[-2.2, 2.2].flatMap(x => [libA(x, 3.1, 2, 180, 360), libL(x - 2, 3.1, x + 2, 3.1)])]],
    ['PRESA-TRIPLA', 'Gruppo di tre prese', 5, 4, () => [...libPresa(), libT(0, 4.8, '3', 2)], { parole: 'presa corrente multipla', nota: impNorma + '. Il numero è quello delle prese' }],
    ['PRESA-COMANDATA', 'Presa con interruttore', 6.1, 6.6, () => [...libPresa(), libL(1.2, 4, 2.7, 6.6, 3.57, 6.1)]],
    ['PRESA-STAGNA', 'Presa protetta, da esterno', 5, 4, () => [...libPresa(), libPieno(libCurva(0, 4, 2.5, 2.5, 180, 360, 16))], { parole: 'presa corrente ip55 umido giardino', nota: impNorma + '. Accanto si scrive il grado di protezione' }],
    ['PRESA-TRIFASE', 'Presa trifase', 5, 6, () => [libL(0, 0, 0, 3.5), libA(0, 6, 2.5, 180, 360), libL(-2.5, 6, 2.5, 6), ...[0.8, 1.5, 2.2].map(y => libL(-0.7, y, 0.7, y + 0.6))], { parole: 'presa corrente industriale forza motrice' }],
    ['PRESA-RASOIO', 'Presa per rasoio, isolata', 5, 6.3, () => [...libPresa(), libC(-0.6, 5.3, 1), libC(0.6, 5.3, 1)], { parole: 'presa corrente bagno trasformatore' }],
    ['PRESA-TELEFONO', 'Presa telefonica', 5, 4, () => [...libPresa(), libT(0, 4.8, 'T', 2)]], ['PRESA-SATELLITE', 'Presa satellitare', 5, 4, () => [...libPresa(), libT(0, 4.8, 'SAT', 2)], { parole: 'presa antenna tv' }],
    ['PRESA-USB', 'Presa USB', 5, 4, () => [...libPresa(), libT(0, 4.8, 'USB', 2)], { parole: 'presa ricarica telefono' }], ['PRESA-FIBRA', 'Borchia della fibra ottica', 5, 4, () => [...libPresa(), libT(0, 4.8, 'FO', 2)], { parole: 'presa internet rete' }],
    ['ALIMENTAZIONE-DIRETTA', 'Uscita diretta, senza presa', 3.4, 5, () => [libL(0, 0, 0, 1.6), libR(-1.7, 1.6, 3.4, 3.4), libT(0, 2.5, 'E', 1.8)], { parole: 'punto alimentazione cavo collegamento' }],
    ['RICARICA-AUTO', 'Punto di ricarica per auto elettrica', 5, 6, () => impBox(5, 6, libL(0, 0, 0, 0.7), libA(0, 2.2, 1.5, 180, 360), libL(-1.5, 2.2, 1.5, 2.2), smbPieno(0.4, 5.6, -1.1, 4.1, -0.1, 4.1, -0.5, 2.7, 1.1, 4.5, 0.1, 4.5)), { parole: 'presa colonnina wallbox garage' }]
  ]),
  ...impVoci('elettrico', { fonte: ['neufert', 15], nota: impNorma, stato: 'verificare' }, [
    ['PRESA-PAVIMENTO', 'Prese a pavimento, torretta', 5, 5, () => impMezzo(5, 5, libL(0, -2.5, 0, -1.3), libA(0, 0.4, 1.7, 180, 360), libL(-1.7, 0.4, 1.7, 0.4)), { parole: 'presa corrente ufficio scatola' }],
    ['SCATOLA-DERIVAZIONE', 'Scatola di derivazione', 6, 4.5, () => [libC(0, 0, 1.5), smbPunto(0, 0, 0.5), libL(-3, 0, -1.5, 0), libL(1.5, 0, 3, 0), libL(0, -1.5, 0, -3)], { parole: 'cassetta giunzione cavi' }]
  ]),
  // utenze: un riquadro di 5 mm appoggiato al muro
  ...impMuro('elettrico', { fonte: ['neufert', 14], nota: impNorma + '. Segna il punto di alimentazione, non l\'ingombro', stato: 'verificare', famiglia: 'utenza-elettrica', parole: 'elettrodomestico alimentazione utilizzatore' }, [
    ['FORNO', 'Forno elettrico', () => [libR(-1.8, 0.7, 3.6, 2.2), libL(-2.5, 3.6, 2.5, 3.6), smbPunto(-1, 4.3, 0.3), smbPunto(1, 4.3, 0.3)]], ['PIANO-COTTURA', 'Piano di cottura elettrico', () => [-1.1, 1.1].flatMap(x => [1.4, 3.6].map(y => smbPunto(x, y, 0.65)))],
    ['MICROONDE', 'Forno a microonde', () => [1.4, 2.5, 3.6].map(y => impOnda(-1.7, 1.7, y))], ['CAPPA', 'Cappa aspirante', () => [libL(-1.8, 1, 1.8, 1, 0.7, 2.2, -0.7, 2.2, -1.8, 1), ...smbFreccia(0, 2.2, 0, 4.5, 1.2)]],
    ['LAVASTOVIGLIE', 'Lavastoviglie', () => [libC(0, 2.5, 1.2), ...[45, 135, 225, 315].map(a => libL(...pPolare([0, 2.5], 1.2, a), ...pPolare([0, 2.5], 2.5 * Math.SQRT2, a)))]], ['LAVATRICE', 'Lavatrice', () => [libC(0, 2.5, 1.7), smbPunto(0, 2.5, 0.5)]],
    ['ASCIUGATRICE', 'Asciugatrice', () => [libC(0, 2.5, 1.7), ...[-0.55, 0.55].map(x => smbOnda(x, 1.5, 3.5, 1, 0.3))]], ['FRIGORIFERO', 'Frigorifero', () => impStella(0, 2.5, 1.6)],
    ['SCALDACQUA', 'Scaldacqua elettrico', () => [libPieno(smbGoccia(-0.9, 1.9, 0.75)), smbPieno(1.3, 4, 0.2, 2.3, 1, 2.3, 0.6, 1, 1.8, 2.8, 1, 2.8)]], ['ASCIUGAMANI', 'Asciugamani ad aria', () => [libL(-1.7, 4, 1.7, 4), ...[-1.3, 0, 1.3].flatMap(x => smbFreccia(x, 3.5, x, 1, 0.9))]],
    ['RADIATORE', 'Radiatore elettrico', () => [-1.5, -0.75, 0, 0.75, 1.5].map(x => libL(x, 0.8, x, 4.2))], ['CLIMATIZZATORE', 'Climatizzatore', () => [libL(-2.5, 3.6, 2.5, 3.6), ...impStella(0, 1.8, 1.2), ...[-1.5, -0.5, 0.5, 1.5].map(x => libL(x, 3.9, x, 4.7))]]
  ].map(([id, titolo, segni]) => ['UTENZA-' + id, 'Alimentazione, ' + titolo[0].toLowerCase() + titolo.slice(1), 5, 5, () => impBox(5, 5, segni()), { variante: { utenza: titolo.toLowerCase() } }])),
  ...impVoci('elettrico', { fonte: ['neufert', 14], nota: impNorma, stato: 'verificare' }, [
    ['MOTORE', 'Motore elettrico', 5, 5, () => [libC(0, 0, 2.5), libT(0, -1.2, 'M', 2.4)], { parole: 'cancello serranda' }], ['GENERATORE', 'Generatore elettrico', 5, 5, () => [libC(0, 0, 2.5), libT(0, -1.2, 'G', 2.4)], { parole: 'gruppo elettrogeno' }],
    ['VENTILATORE-SOFFITTO', 'Ventilatore a soffitto', 6.1, 5.4, () => [libC(0, 0, 0.7), ...[90, 210, 330].flatMap(a => libMossi([libE(2.1, 0, 1.4, 0.55)], a))], { fonte: undefined, parole: 'pale aria' }]
  ]),
  // quadri, contatori, produzione
  ...impMuro('elettrico', { fonte: ['neufert', 14], nota: impNorma, stato: 'verificare', parole: 'quadro corrente' }, [
    ['CONTATORE-ELETTRICO', 'Contatore elettrico', 5, 5, () => impBox(5, 5, libL(-2.5, 3.2, 2.5, 3.2), libT(0, 0.9, 'kWh', 1.5), libL(-1.5, 4.1, 1.5, 4.1)), { parole: 'misura corrente energia kwh' }],
    ['QUADRO-DI-ZONA', 'Quadro di zona, centralino', 5, 3, () => impBox(5, 3, smbPieno(-2.5, 0, 2.5, 0, 2.5, 3)), { fonte: ['neufert', 15], parole: 'quadro corrente centralino appartamento' }],
    ['QUADRO-DATI', 'Quadro dei dati', 6, 4, () => impBox(6, 4, [1, 2, 3].flatMap(y => [libL(-2.4, y, 1, y), smbPunto(1.7, y, 0.2), smbPunto(2.4, y, 0.2)])), { parole: 'rete internet rack armadio telefonia' }],
    ['INVERTER', 'Convertitore di corrente, inverter', 5, 5, () => impBox(5, 5, libL(-2.5, 0, 2.5, 5), libL(-2, 4.1, -0.6, 4.1), libL(-2, 3.5, -0.6, 3.5), impOnda(0.4, 2, 1.2, 1, 0.4)), { fonte: ['neufert', 15], parole: 'fotovoltaico raddrizzatore' }],
    ['BATTERIA-ACCUMULO', 'Batteria di accumulo', 6, 4, () => impBox(6, 4, [-1.9, 0.1].flatMap(x => [libL(x, 0.8, x, 3.2), { ...libL(x + 0.9, 1.4, x + 0.9, 2.6), penna: 0.5 }]), libL(-3, 2, -1.9, 2), libL(-1, 2, 0.1, 2), libL(1, 2, 3, 2)), { fonte: ['neufert', 16], parole: 'fotovoltaico accumulatore' }]
  ]),
  ...impVoci('elettrico', { fonte: ['neufert', 15], nota: impNorma, stato: 'verificare' }, [
    ['FOTOVOLTAICO', 'Pannelli fotovoltaici', 8, 7.6, () => [libR(-4, -2.5, 8, 5), libL(-4, 0, 4, 0), ...[-2, 0, 2].map(x => libL(x, -2.5, x, 2.5)), ...smbFreccia(-0.2, 5.1, -1.5, 3, 1), ...smbFreccia(1.8, 5.1, 0.5, 3, 1)], { parole: 'solare produzione corrente tetto' }],
    ['MESSA-A-TERRA', 'Messa a terra', 3.6, 4.2, () => [libL(0, 0, 0, 3), ...impTerra(0, 0)], { parole: 'dispersore protezione' }],
    ['POZZETTO-TERRA', 'Pozzetto con dispersore di terra', 5, 5, () => impMezzo(5, 5, libL(0, 0, 0, 1.7), impTerra(0, 0, 0.9), smbPunto(0, 1.7, 0.35)), { parole: 'picchetto messa a terra' }],
    ['NODO-EQUIPOTENZIALE', 'Nodo equipotenziale', 8, 4, () => [libR(-4, -0.9, 8, 1.8), ...[-3, -1.5, 0, 1.5, 3].flatMap(x => [smbPunto(x, 0, 0.35), ...(x ? [libL(x, 0.9, x, 2.2)] : [])]), libL(0, -0.9, 0, -1.8)], { parole: 'barra collettore messa a terra' }]
  ]),
  // schemi a una linea
  ...impVoci('elettrico', { fonte: ['neufert', 15], nota: impNorma + '. Per gli schemi a una linea: i pezzi si mettono uno sotto l\'altro', stato: 'verificare', famiglia: 'schema-elettrico', parole: 'schema unifilare quadro protezione' }, [
    ['SEZIONATORE', 'sezionatore', 2.4, 8, () => impContatto(libL(-0.7, 1.5, 0.7, 1.5))], ['MAGNETOTERMICO', 'interruttore automatico', 2.5, 8, () => impContatto(smbCroce(0, 1.5, 1.1))],
    ['DIFFERENZIALE', 'differenziale', 3.9, 8, () => impContatto(impAnello())], ['MAGNETOTERMICO-DIFFERENZIALE', 'automatico differenziale', 3.9, 8, () => impContatto(smbCroce(0, 1.5, 1.1), impAnello())],
    ['FUSIBILE', 'fusibile', 1.8, 8, () => [libR(-0.9, -2, 1.8, 4), libL(0, -4, 0, 4)]], ['RELE', 'bobina di relè', 4, 8, () => [libR(-2, -1.1, 4, 2.2), libL(0, -4, 0, -1.1), libL(0, 1.1, 0, 4)], { parole: 'contattore teleruttore' }],
    ['TRASFORMATORE', 'trasformatore', 3.2, 8, () => [libC(0, 0.9, 1.6), libC(0, -0.9, 1.6), libL(0, 2.5, 0, 4), libL(0, -2.5, 0, -4)], { parole: 'campanello alimentatore' }]
  ].map(([id, titolo, w, h, disegno, altro]) => ['SCHEMA-' + id, 'Schema, ' + titolo, w, h, disegno, { variante: { pezzo: titolo }, ...altro }])),
  ...impVoci('elettrico', { nota: impNorma, stato: 'verificare', famiglia: 'schema-elettrico', parole: 'schema quadro protezione fulmini' }, [['SCARICATORE-SOVRATENSIONI', 'Schema, scaricatore di sovratensione', 3.6, 8.2, () => [libR(-0.9, -1, 1.8, 3.4), libL(0, 2.4, 0, 4), ...smbFreccia(0, 2.1, 0, -0.7, 1), libL(0, -1, 0, -3), ...impTerra(0, -3)], { variante: { pezzo: 'scaricatore' } }]]),
  // segnale, citofono, sicurezza
  ...impMuro('elettrico', { fonte: ['neufert', 14], nota: impNorma, stato: 'verificare' }, [
    ['CITOFONO', 'Citofono interno', 4, 5, () => impBox(4, 5, impCornetta(0, 2.5)), { parole: 'cornetta portone' }], ['VIDEOCITOFONO', 'Videocitofono interno', 6, 5, () => impBox(6, 5, impCornetta(-1.9, 2.5), libR(-0.6, 1.3, 3, 2.4)), { parole: 'schermo cornetta portone' }],
    ['PULSANTIERA-CITOFONO', 'Citofono esterno, pulsantiera', 4, 6, () => impBox(4, 6, libC(0, 4.8, 0.7), [1, 2.2, 3.4].flatMap(y => [smbPunto(-1.2, y, 0.3), libR(-0.5, y - 0.35, 2, 0.7)])), { parole: 'posto esterno campanelli portone' }],
    ['SERRATURA-ELETTRICA', 'Serratura elettrica, apriporta', 6, 3, () => impBox(6, 3, libC(-1.5, 1.5, 0.8), libL(-0.7, 1.5, 2.2, 1.5), libL(1.3, 1.5, 1.3, 0.7), libL(2.1, 1.5, 2.1, 0.7)), { parole: 'porta chiave elettroserratura' }],
    ['TELEFONO', 'Telefono', 5.2, 4.2, () => [libP(-1.7, 0, 1.7, 0, 1.2, 2.3, -1.2, 2.3), libC(0, 1.1, 0.6), smbPieno(-2.6, 2, -1.5, 2, -1.3, 3.1, 1.3, 3.1, 1.5, 2, 2.6, 2, 2.4, 3.7, 1.6, 4.2, -1.6, 4.2, -2.4, 3.7)]],
    ['ALTOPARLANTE', 'Altoparlante a parete', 4.4, 4.4, () => [libR(-1, 0, 2, 1.6), libP(-1, 1.6, 1, 1.6, 2.2, 4.4, -2.2, 4.4)], { parole: 'cassa musica audio diffusore' }],
    ['CONTROLLO-ACCESSI', 'Controllo accessi, con tessera', 4, 5, () => impBox(4, 5, libR(-1.3, 0.7, 2.6, 1.7), ...[0.8, 1.5].map(r => libA(0, 2.9, r, 35, 145))), { fonte: ['neufert', 17], parole: 'badge porta' }],
    ['CENTRALE-ALLARME', 'Centrale antifurto', 6, 5, () => impBox(6, 5, { tipo: 'polilinea', chiusa: true, punti: [[-1.5, 4.2], [0, 4.5], [1.5, 4.2], [1.4, 2.2], [0, 0.6], [-1.4, 2.2]] }, smbPunto(0, 3, 0.45), smbPieno(-0.2, 3, 0.2, 3, 0.3, 1.8, -0.3, 1.8)), { fonte: ['neufert', 17], parole: 'allarme sicurezza intrusione' }],
    ['TASTIERA-ALLARME', 'Tastiera dell\'antifurto', 4, 5, () => impBox(4, 5, libR(-1.4, 3.5, 2.8, 0.9), [-1, 0, 1].flatMap(x => [0.8, 1.7, 2.6].map(y => smbPunto(x, y, 0.28)))), { fonte: ['neufert', 17], parole: 'allarme sicurezza codice' }],
    ['SIRENA-ANTIFURTO', 'Sirena dell\'antifurto', 5.1, 5.1, () => [libP(-1.8, 0, 1.8, 0, 0, 3.2), ...[40, 90, 140].map(a => libL(...pPolare([0, 1.8], 2, a), ...pPolare([0, 1.8], 3.3, a)))], { fonte: ['neufert', 17], parole: 'allarme sicurezza lampeggiante' }],
    ['SENSORE-VOLUMETRICO', 'Sensore volumetrico dell\'antifurto', 7.8, 4, () => [libPieno(libCurva(0, 0, 1.2, 1.2, 0, 180, 12)), ...smbFitto(libL(0.9, 0.9, 3.9, 3.9), libL(-0.9, 0.9, -3.9, 3.9))], { fonte: ['neufert', 17], parole: 'allarme movimento infrarossi' }]
  ]),
  ...impVoci('elettrico', { fonte: ['neufert', 17], nota: impNorma, stato: 'verificare' }, [
    ['CONTATTO-MAGNETICO', 'Contatto magnetico di porta o finestra', 5, 1.4, () => [smbPieno(-2.5, -0.7, -0.3, -0.7, -0.3, 0.7, -2.5, 0.7), libR(0.3, -0.7, 2.2, 1.4)], { parole: 'allarme antifurto apertura' }],
    ['BARRIERA-RAGGI', 'Barriera a raggi', 14, 2.4, () => [libP(-7, -1.2, -7, 1.2, -5.2, 0), libP(7, -1.2, 7, 1.2, 5.2, 0), ...smbFitto(libL(-5.2, 0, 5.2, 0))], { parole: 'allarme antifurto infrarossi fotocellula cancello' }],
    ['TELECAMERA', 'Telecamera', 9, 5, () => [libR(-3, -1, 3.4, 2), smbPieno(0.4, -0.5, 1.4, -1, 1.4, 1, 0.4, 0.5), ...smbFitto(libL(2, 0.7, 6, 2.5), libL(2, -0.7, 6, -2.5))], { parole: 'videosorveglianza sicurezza', nota: impNorma + '. I due raggi dicono dove guarda' }],
    ['TELECAMERA-CUPOLA', 'Telecamera a cupola', 5, 5, () => [libC(0, 0, 2.5), libC(0, 0, 1.4), smbPunto(0, 0, 0.6)], { parole: 'videosorveglianza sicurezza dome' }],
    ['ALTOPARLANTE-SOFFITTO', 'Altoparlante a soffitto', 5, 5, () => [libC(0, 0, 2.5), libR(-1.5, -0.6, 0.9, 1.2), libP(-0.6, -0.6, 0.9, -1.5, 0.9, 1.5, -0.6, 0.6)], { fonte: ['neufert', 14], parole: 'cassa musica audio diffusore' }],
    ['OROLOGIO', 'Orologio', 5, 5, () => [libC(0, 0, 2.5), libL(0, 1.8, 0, 0, 1.2, 0)], { fonte: ['neufert', 14] }],
    ['ANTENNA-TV', 'Antenna TV', 5, 7, () => [libL(0, 0, 0, 7), ...[[6.6, 2.5], [5.4, 2], [4.2, 1.5]].map(([y, w]) => libL(-w, y, w, y))], { fonte: ['neufert', 16], parole: 'tetto palo' }],
    ['ANTENNA-PARABOLICA', 'Antenna parabolica', 3.3, 4.8, () => [libL(0, 0, 0, 2.6), ...libMossi([libA(0, 2.6, 2.6, 215, 325), libL(0, 0, 0, 2), smbPunto(0, 2.2, 0.4)], -40, 0, 2.6)], { fonte: undefined, parole: 'satellite tetto tv' }],
    ['PUNTO-WIFI', 'Punto di accesso senza fili', 5.1, 5, () => [smbPunto(0, 0, 0.6), ...[1.6, 2.9, 4.2].map(r => libA(0, 0.1, r, 52, 128))], { fonte: undefined, parole: 'wifi internet rete dati access point' }]
  ]),

  // scarico: tubi e colonne
  ...impVoci('idrico', { fonte: ['neufert', 12], nota: impNorma, stato: 'verificare', parole: 'scarico fognatura tubo' }, [
    ['COLONNA-SALE', 'Colonna che sale', 4.4, 4.4, () => impColonna(1, 0), { famiglia: 'colonna', variante: { verso: 'sale' }, parole: 'montante tubo piano sopra' }], ['COLONNA-SCENDE', 'Colonna che scende', 4.4, 4.4, () => impColonna(0, 1), { famiglia: 'colonna', variante: { verso: 'scende' }, parole: 'tubo piano sotto' }],
    ['COLONNA-PASSA', 'Colonna che passa', 6.4, 6.4, () => [libC(0, 0, 1.2), libL(-3.2, -3.2, -0.85, -0.85), ...smbFreccia(0.85, 0.85, 3.2, 3.2, 1.3)], { famiglia: 'colonna', variante: { verso: 'passa' }, parole: 'montante tubo verticale' }],
    ['COLONNA-VENTILAZIONE', 'Colonna di ventilazione', 3.6, 3.6, () => [...smbFitto(libC(0, 0, 1.8)), libT(0, -0.9, 'V', 1.8)], { famiglia: 'colonna', variante: { verso: 'ventilazione' }, parole: 'scarico sfiato esalatore' }],
    ['PLUVIALE', 'Pluviale', 4, 4, () => [libC(0, 0, 2), libPieno(smbGoccia(0, -0.5, 0.7))], { parole: 'pioggia discesa gronda colonna' }],
    ['ISPEZIONE-TUBO', 'Ispezione sul tubo', 8, 2, () => [...impTubo(1.5), libR(-1.5, -1, 3, 2), libL(-1.5, 0, 1.5, 0), smbPunto(0, 0, 0.45)], { parole: 'scarico tappo pulizia' }],
    ['TAPPO-TUBO', 'Fine del tubo, con tappo', 5, 2.4, () => [libL(-5, 0, -0.6, 0), libL(-0.6, -1.2, -0.6, 1.2), { ...libL(0, -1.2, 0, 1.2), penna: 0.5 }], { parole: 'chiusura cieco' }],
    ['CAMBIO-DIAMETRO', 'Cambio di diametro', 8, 2, () => [...impTubo(1.2), libP(-1.2, -0.45, 1.2, -1, 1.2, 1, -1.2, 0.45)], { parole: 'riduzione tubo aumento' }],
    ['CAMBIO-MATERIALE', 'Cambio di materiale', 8, 2, () => [libL(-4, 0, 0.8, 0), { ...libL(0.8, 0, 4, 0), penna: 0.5 }, libA(0.8, 0, 1, 90, 270)], { parole: 'giunto raccordo tubo' }],
    ['SIFONE', 'Sifone', 5.6, 3.4, () => [{ tipo: 'polilinea', chiusa: false, punti: [[-1.4, 3], [-1.4, 1], ...libCurva(0, 1, 1.4, 1.4, 180, 360), [1.4, 2], [4.2, 2]] }, impOnda(-1.4, 1.4, 1.2, 1, 0.2)], { vista: 'sezione', parole: 'scarico odori' }],
    ['VALVOLA-ANTIRIFLUSSO', 'Valvola antiriflusso', 8, 3, () => [...impTubo(2), libR(-2, -1.5, 4, 3), libL(-1.1, 1.5, 0.7, -1.3), ...smbFreccia(-0.2, 0.55, 1.8, 0.55, 0.9)], { parole: 'scarico ritorno clapet fognatura' }]
  ]),
  // scarico: raccolte, pozzetti, vasche
  ...impVoci('idrico', { fonte: ['neufert', 12], nota: impNorma, stato: 'verificare', parole: 'scarico fognatura' }, [
    ['PILETTA', 'Piletta a pavimento', 5.8, 3.6, () => [libR(-1.8, -1.8, 3.6, 3.6), libC(0, 0, 1), libL(1.8, 0, 4, 0)], { parole: 'scarico doccia' }], ['PILETTA-SIFONATA', 'Piletta a pavimento, con sifone', 5.8, 3.6, () => [libR(-1.8, -1.8, 3.6, 3.6), libC(0, 0, 1), smbMezzo(0, 0, 1, 180), libL(1.8, 0, 4, 0)], { parole: 'scarico doccia' }],
    ['CANALETTA-GRIGLIA', 'Canaletta con griglia', 15, 1.8, () => [libR(-6, -0.9, 12, 1.8), ...impFila(11, i => [libL(-5 + i, -0.9, -5 + i, 0.9)]), libL(6, 0, 9, 0)], { parole: 'scarico pioggia doccia garage' }],
    ['BOCCHETTONE-TETTO', 'Scarico del tetto piano', 7.6, 7.6, () => [libC(0, 0, 1.4), smbPunto(0, 0, 0.5), ...impQuattro(() => smbFreccia(3.8, 0, 1.7, 0, 1))], { parole: 'pioggia terrazzo copertura bocchettone pluviale' }],
    ['CADITOIA', 'Caditoia', 5, 5, () => impMezzo(5, 5, [-1.5, -0.75, 0, 0.75, 1.5].map(x => libL(x, -1.9, x, 1.9))), { parole: 'pioggia strada griglia pozzetto' }],
    ['POZZETTO-ISPEZIONE', 'Pozzetto di ispezione', 9, 5, () => impPozzetto(libC(0, 0, 1.7)), { famiglia: 'pozzetto', variante: { tipo: 'ispezione' } }], ['POZZETTO-CANALE-APERTO', 'Pozzetto, scorrimento aperto', 9, 5, () => impPozzetto(libL(-2.5, 0.6, 2.5, 0.6), libL(-2.5, -0.6, 2.5, -0.6)), { famiglia: 'pozzetto', variante: { tipo: 'canale aperto' } }],
    ['POZZETTO-TUBO-CHIUSO', 'Pozzetto, tubo chiuso con ispezione', 9, 5, () => impPozzetto(libL(-2.5, 0, 2.5, 0), libR(-1.1, -0.8, 2.2, 1.6), smbPunto(0, 0, 0.35)), { famiglia: 'pozzetto', variante: { tipo: 'tubo chiuso' } }],
    ['POZZETTO-SIFONATO', 'Pozzetto sifonato', 9, 5, () => impPozzetto(libL(-2.5, 0, -1, 0), { tipo: 'polilinea', chiusa: false, punti: [[-1, 0], ...libCurva(0, 0, 1, 1.3, 180, 360)] }, libL(1, 0, 2.5, 0)), { famiglia: 'pozzetto', variante: { tipo: 'sifonato' } }],
    ['POZZETTO-PLUVIALE', 'Pozzetto al piede del pluviale', 7, 5, () => [libR(-2.5, -2.5, 5, 5), libC(0, 0, 1.5), libPieno(smbGoccia(0, -0.35, 0.5)), libL(2.5, 0, 4.5, 0)], { famiglia: 'pozzetto', variante: { tipo: 'pluviale' }, parole: 'pioggia gronda' }],
    ...[['GRASSI', 'di grassi', 'G', 'degrassatore cucina ristorante'], ['OLI', 'di oli e benzina', 'O', 'disoleatore garage officina'], ['SABBIA', 'di sabbia e fango', 'S', 'dissabbiatore']].map(([id, di, lettera, parole]) => ['SEPARATORE-' + id, 'Separatore ' + di, 10, 4, () => impSeparatore(lettera), { famiglia: 'separatore', variante: { di: di.slice(3) }, parole: 'scarico ' + parole }]),
    ['FOSSA-SETTICA', 'Fossa settica a tre camere', 11, 4, () => [...impMezzo(8, 4), ...impTubo(4, 5.5), libL(0, -2, 0, 1.2), libL(2.2, -2, 2.2, 1.2), impOnda(-4, 4, 1.2, 4, 0.2)], { parole: 'scarico depurazione imhoff vasca' }],
    ['VASCA-DEPURAZIONE', 'Piccolo impianto di depurazione', 8, 5, () => [libC(0, 0, 2.5), libC(0, 0, 1.3), ...impTubo(2.5), libL(0, 1.3, 0, 2.5), libL(-1.13, -0.65, -2.17, -1.25), libL(1.13, -0.65, 2.17, -1.25)], { parole: 'scarico imhoff fossa biologica' }],
    ['POZZO-PERDENTE', 'Pozzo perdente', 9.2, 5.9, () => [...smbFitto(libC(0, 0, 2.5)), libL(-5, 0, 0, 0), smbPunto(0, 0, 0.45), ...[45, 0, 315, 135, 225].flatMap(a => smbFreccia(...pPolare([0, 0], 2.7, a), ...pPolare([0, 0], 4.2, a), 1))], { parole: 'scarico dispersione infiltrazione pioggia' }],
    ['VASCA-PRIMA-PIOGGIA', 'Vasca di prima pioggia', 10, 4, () => [...impMezzo(7, 4), ...impTubo(3.5, 5), libPieno(smbGoccia(-1.8, -0.5, 0.65)), libT(1, -1.2, '1', 2.4)], { parole: 'piazzale parcheggio pioggia' }],
    ['CISTERNA-PIOGGIA', 'Cisterna dell\'acqua piovana', 8, 4, () => impCapsula(8, 4, impOnda(-3.9, 3.9, 0.9, 4, 0.2), libPieno(smbGoccia(0, -0.9, 0.5))), { parole: 'serbatoio recupero pioggia giardino' }],
    ['POMPA-SOLLEVAMENTO', 'Stazione di sollevamento', 7, 6.6, () => [libR(-2.5, -2.5, 5, 5), libL(-4.5, -1, -2.5, -1), libC(0, -0.5, 1.5), smbPieno(-1.1, -1.4, 1.1, -1.4, 0, 1), ...smbFreccia(0, 1, 0, 4.1, 1.1)], { parole: 'scarico pompa sommersa cantina' }]
  ]),
  // acqua: valvole e apparecchi sul tubo
  ...impVoci('idrico', { nota: impNorma, stato: 'verificare', parole: 'acqua tubo valvola rubinetto', famiglia: 'valvola' }, [
    ['VALVOLA-SFERA', 'Valvola a sfera', 8, 2.2, () => [...impTubo(2.2), libP(-2.2, -1.1, -2.2, 1.1, -0.62, 0.3, -0.62, -0.3), libP(2.2, -1.1, 2.2, 1.1, 0.62, 0.3, 0.62, -0.3), smbPunto(0, 0, 0.7)]], ['VALVOLA-SARACINESCA', 'Saracinesca', 8, 2.8, () => impFarfalla([libL(0, -1.4, 0, 1.4)])],
    ['VALVOLA-RITEGNO', 'Valvola di ritegno', 8, 2.6, () => [...impTubo(1.3), smbPieno(-1.3, -1.3, -1.3, 1.3, 1, 0), { ...libL(1.3, -1.3, 1.3, 1.3), penna: 0.35 }], { parole: 'acqua non ritorno senso' }],
    ['VALVOLA-SICUREZZA', 'Valvola di sicurezza', 8, 4.6, () => impFarfalla([libL(0, 0, 0, 1, -0.7, 1.3, 0.7, 1.8, -0.7, 2.3, 0.7, 2.8, 0, 3.1, 0, 3.5)]), { parole: 'acqua sfogo pressione molla' }], ['VALVOLA-TRE-VIE', 'Valvola a tre vie', 8, 5.1, () => [...impFarfalla(), libP(0, 0, -1.1, -1.8, 1.1, -1.8), libL(0, -1.8, 0, -4)], { parole: 'acqua deviatrice miscelatrice' }],
    ['ELETTROVALVOLA', 'Elettrovalvola', 8, 5.1, () => impFarfalla([libL(0, 0, 0, 2), libR(-1.1, 2, 2.2, 2), libL(-1.1, 2, 1.1, 4)]), { parole: 'acqua gas motorizzata' }], ['VALVOLA-TERMOSTATICA', 'Valvola termostatica', 8, 5.1, () => impFarfalla([libL(0, 0, 0, 1.6), libC(0, 2.8, 1.2), libT(0, 2.1, 'T', 1.4)]), { parole: 'termosifone radiatore testa' }],
    ['RIDUTTORE-PRESSIONE', 'Riduttore di pressione', 8, 3, () => [...impTubo(2), libR(-2, -1.5, 4, 3), libP(-2, 1.5, -2, -1.5, 2, 0)], { fonte: ['neufert', 18], parole: 'acqua gas regolatore' }]
  ].map(r => [...r.slice(0, 5), { ...r[5], variante: { tipo: r[1].replace(/^Valvola (di |a )?/, '').toLowerCase() } }])),
  ...impVoci('idrico', { nota: impNorma, stato: 'verificare', parole: 'acqua impianto' }, [
    ['CONTATORE-ACQUA', 'Contatore dell\'acqua', 9, 4.4, () => [...impMezzo(5, 4.4), ...impTubo(2.5, 4.5), libPieno(smbGoccia(0, -0.7, 0.9))], { fonte: ['neufert', 16], parole: 'misura' }], ['FILTRO-ACQUA', 'Filtro dell\'acqua', 9, 4, () => [...impTubo(2, 4.5), libP(-2, 0, 0, -2, 2, 0, 0, 2), ...smbFitto(libL(0, -2, 0, 2))], { parole: 'defangatore' }],
    ['ADDOLCITORE', 'Addolcitore', 8, 4.5, () => [...impTubo(1.8), libR(-1.8, -3.5, 3.6, 4.5), libL(-1.8, -1, 1.8, -1), ...[[-1.1, -1.6], [0, -1.8], [1.1, -1.6], [-0.6, -2.4], [0.6, -2.4], [-1.1, -3], [0, -3], [1.1, -3]].map(([x, y]) => smbPunto(x, y, 0.2))], { parole: 'calcare sale' }],
    ['POMPA', 'Pompa, circolatore', 8, 4, () => [...impTubo(2), libC(0, 0, 2), smbPieno(-1, -1.73, -1, 1.73, 2, 0)], { fonte: ['neufert', 12], parole: 'acqua riscaldamento' }],
    ['AUTOCLAVE', 'Autoclave', 7, 6, () => [...impCapsula(4, 6, impOnda(-2, 2, -0.2, 2, 0.2), ...[[-0.9, 1.1], [0.2, 1.6], [0.9, 0.9]].map(([x, y]) => libC(x, y, 0.25))), libL(-3.5, -2, -2, -2), libL(2, -2, 3.5, -2)], { parole: 'pressione serbatoio acqua' }],
    ['BOLLITORE', 'Accumulo di acqua calda, bollitore', 7, 7, () => [...impCapsula(4.4, 7), libL(3.5, -2, -0.9, -2, 0.9, -1.2, -0.9, -0.4, 0.9, 0.4, -0.9, 1.2, 3.5, 1.2), libL(-3.5, -2.4, -2.2, -2.4)], { parole: 'boiler puffer serpentina' }],
    ['VASO-ESPANSIONE', 'Vaso di espansione', 4, 6, () => [libC(0, 4, 2), { tipo: 'polilinea', chiusa: false, punti: libCurva(0, 4, 2, 0.9, 180, 360) }, libL(0, 0, 0, 2)], { parole: 'riscaldamento pressione membrana' }],
    ['MANOMETRO', 'Manometro', 3.6, 5.3, () => [libL(0, 0, 0, 1.7), libC(0, 3.5, 1.8), ...smbFreccia(-0.6, 2.9, 0.9, 4.4, 0.9)], { parole: 'pressione misura' }], ['TERMOMETRO', 'Termometro', 3.6, 5.3, () => [libL(0, 0, 0, 1.7), libC(0, 3.5, 1.8), smbPunto(0, 2.8, 0.5), { ...libL(0, 2.8, 0, 4.7), penna: 0.35 }], { parole: 'temperatura misura' }],
    ['SFIATO-ARIA', 'Sfiato dell\'aria', 2.4, 4.6, () => [libL(0, 0, 0, 1.4), libR(-1.2, 1.4, 2.4, 1.8), ...smbFreccia(0, 3.2, 0, 4.6, 0.9)], { parole: 'valvola sfogo riscaldamento' }],
    ['IRRIGATORE', 'Irrigatore', 8, 8, () => [smbPunto(0, 0, 0.6), ...smbFitto(libC(0, 0, 4)), ...[30, 150, 270].flatMap(a => smbFreccia(...pPolare([0, 0], 1, a), ...pPolare([0, 0], 3.1, a), 0.9))], { parole: 'giardino prato annaffiare', nota: impNorma + '. Il cerchio non è la gittata vera' }]
  ]),
  ...impMuro('idrico', { nota: impNorma, stato: 'verificare', parole: 'acqua attacco' }, [
    ['RUBINETTO', 'Rubinetto a parete', 3, 4.6, () => [libR(-0.5, 0, 1, 2.2), { ...libL(-1.5, 1.1, 1.5, 1.1), penna: 0.35 }, libPieno(smbGoccia(0, 3.1, 0.6))]], ['RUBINETTO-ESTERNO', 'Rubinetto per la gomma, da esterno', 3, 6.4, () => [libR(-0.5, 0, 1, 3), { ...libL(-1.5, 1.1, 1.5, 1.1), penna: 0.35 }, ...[2, 2.5, 3].map(y => libL(-0.9, y, 0.9, y)), smbOnda(0, 3, 6.4, 1.5, 0.6)], { parole: 'acqua giardino terrazzo portagomma' }]
  ]),
  // gas
  ...impVoci('idrico', { fonte: ['neufert', 18], nota: impNorma, stato: 'verificare', parole: 'metano impianto' }, [
    ['CONTATORE-GAS', 'Contatore del gas', 9, 4.4, () => [...impMezzo(5, 4.4), ...impTubo(2.5, 4.5), impFiamma(0, -1.3)], { parole: 'metano misura' }], ['RUBINETTO-GAS', 'Rubinetto del gas', 8, 2.3, () => [...impFarfalla([libL(0, 0, 0, 1.2), libL(-0.9, 1.2, 0.9, 1.2)]), smbPieno(-1.8, -1.1, 0, 0, -1.8, 1.1), libT(0, 1.7, 'G', 1.6)], { parole: 'metano valvola chiusura' }],
    ['GIUNTO-ISOLANTE', 'Giunto isolante', 8, 3, () => [...impTubo(0.5), { ...libL(-0.5, -1.5, -0.5, 1.5), penna: 0.35 }, { ...libL(0.5, -1.5, 0.5, 1.5), penna: 0.35 }], { parole: 'metano dielettrico' }], ['TUBO-FLESSIBILE', 'Tubo flessibile', 9, 1.6, () => [...impTubo(3, 4.5), impOnda(-3, 3, 0, 5, 0.8)], { parole: 'metano acqua' }],
    ['SERBATOIO-GPL', 'Serbatoio di GPL', 9, 4, () => impCapsula(9, 4, libT(0, -1, 'GPL', 2)), { fonte: undefined, parole: 'bombolone interrato' }], ['RILEVATORE-GAS', 'Rilevatore di gas', 5, 5, () => [libC(0, 0, 2.5), impFiamma(0, -1.2)], { fonte: undefined, parole: 'metano sensore fughe allarme' }]
  ]),
  ...impMuro('idrico', { nota: impNorma, stato: 'verificare' }, [['PUNTO-GAS', 'Attacco del gas', 4, 5, () => libAttacco('G'), { fonte: ['neufert', 18], parole: 'metano cucina caldaia' }]]),
  // riscaldamento
  ...impMuro('idrico', { nota: impNorma, parole: 'temperatura regolazione' }, [
    ['TERMOSTATO', 'Termostato', 3.6, 5, () => [libL(0, 0, 0, 1.4), libC(0, 3.2, 1.8), libT(0, 2.3, 'T', 1.8)]], ['CRONOTERMOSTATO', 'Cronotermostato', 6, 4, () => impBox(6, 4, libT(-1.5, 1.1, 'T', 1.8), libC(1.4, 2, 1.2), libL(1.4, 2.8, 1.4, 2, 2, 2)), { parole: 'temperatura regolazione orario' }],
    ['UMIDOSTATO', 'Umidostato', 3.6, 5, () => [libL(0, 0, 0, 1.4), libC(0, 3.2, 1.8), libPieno(smbGoccia(0, 2.8, 0.6))], { parole: 'umidità regolazione' }], ['SONDA-TEMPERATURA', 'Sonda di temperatura', 2, 4, () => [libL(0, 0, 0, 2), libC(0, 3, 1), smbMezzo(0, 3, 1, 180)], { parole: 'esterna sensore' }],
    ['CALDAIA-SEGNO', 'Caldaia, per schemi', 5, 6, () => impBox(5, 6, impFiamma(0, 1, 1.5)), { fonte: ['neufert', 18], parole: 'riscaldamento gas generatore centrale termica' }],
    ['POMPA-DI-CALORE', 'Pompa di calore, per schemi', 6, 6, () => impBox(6, 6, [0, 180].flatMap(g => libMossi([libA(0, 0, 1.9, 20, 145), smbPieno(1.35, 0.7, 2.25, 0.7, 1.9, -0.45)], g, 0, 3))), { parole: 'riscaldamento raffrescamento aria acqua' }],
    ['VENTILCONVETTORE', 'Ventilconvettore a parete', 8, 2.6, () => impBox(8, 2.6, impVentola(-2.3, 1.3, 0.9), impSerpentina(-0.4, 0.7, 3.4, 1.2, 1)), { parole: 'fancoil riscaldamento raffrescamento' }],
    ['COLLETTORE-SEGNO', 'Collettore, per schemi', 10, 4.6, () => impBox(10, 1.5, [-4, -2, 0, 2, 4].flatMap(x => [libL(x, 1.5, x, 4.6), smbPunto(x, 2.7, 0.45)])), { parole: 'riscaldamento distribuzione cassetta pavimento' }]
  ]),
  ...impVoci('idrico', { nota: impNorma, parole: 'riscaldamento' }, [
    ['PAVIMENTO-RADIANTE', 'Pavimento radiante', 10, 8, () => [libL(-5, -4, -5, 4, 5, 4, 5, -3, -3, -3, -3, 2, 3, 2, 3, -1, -1, -1, -1, 0.5, 1.6, 0.5), libL(-4, -4, -4, 3, 4, 3, 4, -2, -2, -2, -2, 1.2, 1.6, 1.2, 1.6, 0.5)], { parole: 'riscaldamento chiocciola pannelli', nota: impNorma + '. Dice dove c\'è, non il passo dei tubi' }],
    ['SOLARE-TERMICO', 'Pannello solare termico', 5, 9.4, () => [libR(-2.5, -4, 5, 7), impSerpentina(-1.7, -3, 3.4, 5, 2), ...smbFreccia(1.2, 5.4, 0, 3.4, 1), ...smbFreccia(-0.9, 5.4, -2.1, 3.4, 1)], { parole: 'acqua calda tetto collettore' }],
    ['SCAMBIATORE', 'Scambiatore a piastre', 7, 5, () => [libR(-2, -2.5, 4, 5), libL(-2, 2.5, 2, -2.5), ...[1.5, -1.5].flatMap(y => impTubo(2, 3.5).map(o => libMossi([o], 0, 0, y)[0]))], { parole: 'riscaldamento piastre' }]
  ]),
  // aria
  ...impMuro('idrico', { nota: impNorma, parole: 'aria ventilazione' }, [
    ['BOCCHETTA-MANDATA', 'Bocchetta a parete, aria che entra', 7, 4.6, () => impBox(7, 1.4, impLamelle(-3.5, 0, 7, 1.4, 6), [-1.8, 1.8].flatMap(x => smbFreccia(x, 1.8, x, 4.6, 1.2))), { famiglia: 'bocchetta', variante: { aria: 'mandata', posto: 'parete' }, parole: 'griglia aria condizionata' }],
    ['BOCCHETTA-RIPRESA', 'Bocchetta a parete, aria che esce', 7, 4.6, () => impBox(7, 1.4, impLamelle(-3.5, 0, 7, 1.4, 6), [-1.8, 1.8].flatMap(x => smbFreccia(x, 4.6, x, 1.8, 1.2))), { famiglia: 'bocchetta', variante: { aria: 'ripresa', posto: 'parete' }, parole: 'griglia aspirazione aria' }],
    ['ESTRATTORE-ARIA', 'Aspiratore d\'aria', 5, 7.4, () => [...impBox(5, 5, impVentola(0, 2.5, 1.9)), ...smbFreccia(0, 7.4, 0, 5.3, 1.1)], { fonte: ['neufert', 14], parole: 'aria ventola bagno estrattore alimentazione' }],
    ['PRESA-ARIA', 'Apertura per l\'aria, nel muro', 7, 5.4, () => impBox(7, 2, [-2.3, 0, 2.3].map(x => libL(x - 0.7, 0.4, x + 0.7, 1.6)), smbFreccia(0, 2.2, 0, 5.4, 1.3)), { stato: 'verificare', parole: 'ventilazione foro griglia gas cucina' }]
  ]),
  ...impVoci('idrico', { nota: impNorma, parole: 'aria ventilazione' }, [
    ['DIFFUSORE-MANDATA', 'Diffusore a soffitto, aria che entra', 9, 9, () => [...impMezzo(4.4, 4.4, smbCroce(0, 0, 3.11)), ...impQuattro(() => smbFreccia(2.5, 0, 4.5, 0, 1.1))], { famiglia: 'bocchetta', variante: { aria: 'mandata', posto: 'soffitto' }, parole: 'anemostato aria condizionata' }],
    ['DIFFUSORE-RIPRESA', 'Griglia a soffitto, aria che esce', 9, 9, () => [...impMezzo(4.4, 4.4, [-1.1, 0, 1.1].map(x => libL(-2.2, x, 2.2, x))), ...impQuattro(() => smbFreccia(4.5, 0, 2.5, 0, 1.1))], { famiglia: 'bocchetta', variante: { aria: 'ripresa', posto: 'soffitto' }, parole: 'aspirazione aria' }],
    ['DIFFUSORE-LINEARE', 'Diffusore lineare', 12, 4.8, () => [...impMezzo(12, 1.2, libL(-6, 0, 6, 0)), ...[-4, 0, 4].flatMap(x => [...smbFreccia(x, 0.9, x, 2.4, 1), ...smbFreccia(x, -0.9, x, -2.4, 1)])], { famiglia: 'bocchetta', variante: { aria: 'mandata', posto: 'lineare' }, parole: 'feritoia aria condizionata' }],
    ['GRIGLIA-TRANSITO', 'Griglia di passaggio, nella porta', 7, 6, () => [...impMezzo(7, 1.4, impLamelle(-3.5, -0.7, 7, 1.4, 6)), libL(0, -3, 0, -0.9), ...smbFreccia(0, 0.9, 0, 3, 1.1)], { parole: 'aria ventilazione transito' }],
    ['VENTILCONVETTORE-SOFFITTO', 'Ventilconvettore a soffitto', 7, 7, () => [...impMezzo(7, 7, impVentola(0, 0, 1.5)), ...impQuattro(() => [libP(2.2, -2, 2.8, -2, 2.8, 2, 2.2, 2)])], { parole: 'cassetta quattro vie fancoil climatizzatore' }],
    ['RECUPERATORE-CALORE', 'Ventilazione con recupero di calore', 10, 6, () => [...impMezzo(6, 6), libP(0, -2, 2, 0, 0, 2, -2, 0), libL(-5, 2, -2, 2, 2, -2), ...smbFreccia(2, -2, 5, -2, 1.1), libL(5, 2, 2, 2, -2, -2), ...smbFreccia(-2, -2, -5, -2, 1.1)], { parole: 'aria vmc scambiatore flusso incrociato' }],
    ['UNITA-TRATTAMENTO-ARIA', 'Unità di trattamento dell\'aria', 16, 5, () => [...impMezzo(12, 5, libL(-3, -2.5, -3, 2.5), libL(0, -2.5, 0, 2.5), smbFitto(libL(-5.7, -2.3, -3.3, 2.3)), libL(-3, -2.5, 0, 2.5), impVentola(3, 0, 1.9)), ...smbFreccia(-8, 0, -6.1, 0, 1), ...smbFreccia(6.1, 0, 8, 0, 1)], { parole: 'uta centrale filtro batteria ventilatore' }],
    ['CANALE-SALE', 'Canale dell\'aria che sale', 6, 4, () => impMezzo(6, 4, libR(-2.6, -1.6, 5.2, 3.2), libL(-2.6, -1.6, 2.6, 1.6), libL(-2.6, 1.6, 2.6, -1.6)), { parole: 'condotto montante', nota: impNorma + '. Con le due diagonali: l\'aria arriva verso chi guarda' }], ['CANALE-SCENDE', 'Canale dell\'aria che scende', 6, 4, () => impMezzo(6, 4, libR(-2.6, -1.6, 5.2, 3.2), libL(-2.6, -1.6, 2.6, 1.6)), { parole: 'condotto montante', nota: impNorma + '. Con una diagonale: l\'aria si allontana da chi guarda' }],
    ['SERRANDA-REGOLAZIONE', 'Serranda di regolazione', 10, 3.6, () => impCanale(libL(-1.3, -1.3, 1.3, 1.3), smbPunto(0, 0, 0.4)), { parole: 'canale aria taratura' }]
  ]),
  ...impVoci('antincendio', { nota: impNorma, stato: 'verificare' }, [['SERRANDA-TAGLIAFUOCO', 'Serranda tagliafuoco', 10, 5, () => impCanale(smbPieno(-1.7, -1.3, -1.3, -1.7, 1.7, 1.3, 1.3, 1.7), { ...libL(0, 1.8, 0, 2.5), penna: 0.5 }, { ...libL(0, -1.8, 0, -2.5), penna: 0.5 }), { parole: 'incendio canale aria compartimento' }]], 'ANTINCENDIO'),

  // verde: si mettono sopra gli alberi disegnati a misura vera
  ...impVoci('verde', { fonte: ['neufert', 8], nota: impNorma + '. Si mette sul tronco dell\'albero a misura vera', stato: 'verificare', famiglia: 'stato-albero', parole: 'pratica rilievo abbattimento paesaggio' }, [
    ['ALBERO-DA-CONSERVARE', 'Albero da conservare', 8.8, 8.8, () => [libC(0, 0, 4), smbPunto(0, 0, 0.6), ...impNodi(4, 8, 0.45)], { variante: { stato: 'da conservare' } }], ['ALBERO-DA-TOGLIERE', 'Albero da togliere', 8.5, 8.5, () => [libC(0, 0, 4), smbPunto(0, 0, 0.6), ...[45, 135].map(a => libL(...pPolare([0, 0], 6, a), ...pPolare([0, 0], 6, a + 180)))], { variante: { stato: 'da togliere' } }],
    ['ALBERO-NUOVO', 'Albero nuovo', 8, 8, () => [...smbFitto(libC(0, 0, 4)), { ...libL(-1.4, 0, 1.4, 0), penna: 0.35 }, { ...libL(0, -1.4, 0, 1.4), penna: 0.35 }], { variante: { stato: 'nuovo' } }], ['ALBERO-DA-SPOSTARE', 'Albero da spostare', 10.5, 8, () => [libC(0, 0, 4), smbPunto(0, 0, 0.6), ...smbFreccia(0.6, 0, 6.5, 0, 1.6)], { fonte: undefined, variante: { stato: 'da spostare' }, parole: 'trapianto' }],
    ['ALBERO-RADICI', 'Albero, zona delle radici da proteggere', 12, 12, () => [libC(0, 0, 4), smbPunto(0, 0, 0.6), ...smbFitto(libC(0, 0, 6))], { fonte: undefined, variante: { stato: 'radici protette' }, parole: 'cantiere rispetto scavo', nota: impNorma + '. Il cerchio a tratti non è a misura: la distanza vera viene dal regolamento del verde' }],
    ['GRUPPO-DA-CONSERVARE', 'Gruppo di alberi da conservare', 11.2, 9.2, () => [...impGruppo(), ...IMP_TRE.map(c => smbPunto(...c, 0.55))], { variante: { stato: 'gruppo da conservare' } }], ['GRUPPO-DA-TOGLIERE', 'Gruppo di alberi da togliere', 11.2, 9.2, () => [...impGruppo(), ...IMP_TRE.flatMap(c => smbCroce(...c, 1.7))], { variante: { stato: 'gruppo da togliere' } }]
  ], 'VERDE'),
  ...impVoci('verde', { fonte: ['neufert', 8], nota: impNorma + '. Si ripete lungo il confine, uno di seguito all\'altro', stato: 'verificare' }, [
    ['LIMITE-ZONA-PROTETTA', 'Limite di zona protetta', 20, 1.4, () => [libL(0, 0, 20, 0), ...[2.5, 7.5, 12.5, 17.5].flatMap(x => [smbPunto(x, 0, 0.7)])], { parole: 'natura vincolo riserva monumento naturale' }],
    ['LIMITE-TERRENO-INQUINATO', 'Limite di terreno inquinato', 20, 1.8, () => [0, 5, 10, 15].flatMap(x => [libL(x, 0, x + 1.2, 0), ...smbCroce(x + 2.5, 0, 1.27), libL(x + 3.8, 0, x + 5, 0)]), { parole: 'bonifica contaminato suolo' }]
  ], 'VERDE'),

  // griglia degli assi, rimandi e altri segni di disegno
  impGriglia(3, 2, 5), impGriglia(5, 3, 5),
  ...impVoci('simboli', {}, [
    ['RIMANDO-DETTAGLIO', 'Rimando a un dettaglio', 23, 10, () => [...smbFitto(libC(0, 0, 5)), libL(5, 0, 10, 0), libC(14, 0, 4), libL(10, 0, 18, 0)], { parole: 'richiamo particolare ingrandimento bolla', nota: 'Nel cerchio pieno: sopra il numero del dettaglio, sotto quello della tavola, da scrivere a parte' }],
    ['RIMANDO-TAVOLA', 'Bolla di rimando a una tavola', 8, 8, () => [libC(0, 0, 4), libL(-4, 0, 4, 0)], { parole: 'richiamo numero', nota: 'Sopra il numero del disegno, sotto quello della tavola, da scrivere a parte' }],
    ['RIMANDO-PROSPETTO', 'Rimando al prospetto di una parete', 8, 9.7, () => [libC(0, 0, 4), smbPieno(-2.83, 2.83, 2.83, 2.83, 0, 5.66), libL(-4, 0, 4, 0)], { parole: 'vista interna alzato', nota: 'La punta guarda la parete disegnata; il numero si scrive a parte' }],
    ['RIMANDO-PROSPETTI-4', 'Rimando ai prospetti di quattro pareti', 11.4, 11.4, () => [libC(0, 0, 4), ...impQuattro(() => [smbPieno(2.83, 2.83, 2.83, -2.83, 5.66, 0)])], { parole: 'vista interna alzato stanza', nota: 'Una punta per parete; i numeri si scrivono a parte' }],
    ['PUNTO-DI-RIPRESA', 'Punto di ripresa di una fotografia', 9, 9.8, () => [smbPunto(0, 0, 0.8), libL(4.5, 9, 0, 0, -4.5, 9), ...smbFitto(libA(0, 0, 10.06 - 1.6, 63.4, 116.6))], { parole: 'foto cono visuale documentazione vista', nota: 'Il punto è chi fotografa, il cono dice dove guarda; il numero della foto si scrive a parte' }],
    ['SIGLA-PORTA', 'Cerchio per la sigla di una porta', 7, 7, () => [libC(0, 0, 3.5)], { famiglia: 'sigla', variante: { di: 'porta' }, parole: 'etichetta abaco numero', nota: 'La sigla si scrive a parte' }], ['SIGLA-FINESTRA', 'Esagono per la sigla di una finestra', 8, 6.93, () => [{ tipo: 'polilinea', chiusa: true, punti: [0, 60, 120, 180, 240, 300].map(a => pPolare([0, 0], 4, a)) }], { famiglia: 'sigla', variante: { di: 'finestra' }, parole: 'etichetta abaco numero infisso', nota: 'La sigla si scrive a parte' }],
    ['SIGLA-MURO', 'Rombo per la sigla di un muro', 8, 8, () => [libP(-4, 0, 0, -4, 4, 0, 0, 4)], { famiglia: 'sigla', variante: { di: 'muro' }, parole: 'etichetta stratigrafia parete', nota: 'La sigla si scrive a parte' }], ['SIGLA-VANO', 'Riquadro per la sigla di un vano', 12, 6, () => [libR(-6, -3, 12, 6), libL(-2.5, -3, -2.5, 3)], { famiglia: 'sigla', variante: { di: 'vano' }, parole: 'etichetta stanza locale', nota: 'A sinistra il numero, a destra nome e superficie, da scrivere a parte' }],
    ['REVISIONE', 'Triangolo di revisione', 7, 6.1, () => [libP(-3.5, 0, 3.5, 0, 0, 6.06)], { parole: 'modifica aggiornamento variante', nota: 'Il numero della revisione si scrive a parte' }], ['NUVOLA-REVISIONE', 'Nuvola di revisione', 30, 20.3, () => { const lato = (x1, y1, x2, y2, n) => impFila(n, i => { const c = [x1 + (x2 - x1) * (i + 0.5) / n, y1 + (y2 - y1) * (i + 0.5) / n], a = pAngolo([x1, y1], [x2, y2]); return [libA(...c, Math.hypot(x2 - x1, y2 - y1) / n / 2, aNorma(a + 180), aNorma(a))]; }); return [...lato(-13, -8, 13, -8, 6), ...lato(13, -8, 13, 8, 4), ...lato(13, 8, -13, 8, 6), ...lato(-13, 8, -13, -8, 4)]; }, { parole: 'modifica aggiornamento variante', nota: 'Si allarga e si stringe con la scala del blocco' }],
    ['INTERRUZIONE', 'Linea di interruzione', 20, 4, () => [libL(-10, 0, -1.2, 0, -0.5, 2, 0.5, -2, 1.2, 0, 10, 0)], { parole: 'taglio spezzato rottura disegno' }], ['SIMMETRIA', 'Asse di simmetria', 3, 16, () => [{ ...libL(0, -8, 0, 8), tipoLinea: 'tratto-punto' }, ...[7, 6.2, -7, -6.2].map(y => libL(-1.5, y, 1.5, y))], { parole: 'mezzeria metà' }],
    ['ORDITURA-SOLAIO', 'Orditura del solaio, un verso', 20, 2, () => [libL(-10, 0, 10, 0), libL(-10, 0, -7.5, 1), libL(10, 0, 7.5, -1)], { parole: 'travetti verso portante struttura' }], ['ORDITURA-SOLAIO-DOPPIA', 'Orditura del solaio, due versi', 20, 20, () => [0, 90].flatMap(a => libMossi([libL(-10, 0, 10, 0), libL(-10, 0, -7.5, 1), libL(10, 0, 7.5, -1)], a)), { parole: 'piastra soletta struttura bidirezionale' }],
    ['PENDENZA', 'Freccia di pendenza', 14, 1.2, () => smbFreccia(-7, 0, 7, 0, 1.6), { parole: 'falda tetto scolo inclinazione', nota: 'La punta va verso il basso; la percentuale si scrive a parte' }], ['PENDENZA-TRIANGOLO', 'Triangolo di pendenza, in sezione', 12, 4, () => [libP(-6, 0, 6, 0, 6, 4)], { vista: 'sezione', parole: 'falda tetto inclinazione percentuale', nota: 'Sui due lati si scrivono base e altezza' }],
    ['CAMBIO-PAVIMENTO', 'Cambio di pavimento', 8, 5, () => [libL(0, -2.5, 0, 2.5), ...impFila(3, i => [libL(0.3, -2.3 + i * 1.5, 1.8, -0.8 + i * 1.5)]), ...smbFreccia(-0.3, 0, -4, 0, 1.2), ...smbFreccia(2.2, 0, 4, 0, 1.2)], { parole: 'materiale finitura confine' }]
  ], 'TESTI'),

  // giunti di malta
  ...libFamiglia('giunto-malta', IMP_GIUNTI),

  // moderazione del traffico
  impTraffico('DOSSO', 'Dosso su strada da 6,00', 3, 6, l => [-1.5, -0.9, 0.9, 1.5].filter((_, i) => l <= 200 || i % 3 === 0).map(x => libL(x, -3, x, 3)).concat(l <= 100 ? [...impDenti(-1.5, -3, 3, 0.75, 8), ...impDenti(1.5, -3, 3, -0.75, 8)] : [], [libL(-1.5, -3, 1.5, -3), libL(-1.5, 3, 1.5, 3)]), 'La strada corre lungo X'),
  impTraffico('DOSSO-A-CUSCINI', 'Dosso a cuscini su strada da 6,00', 3, 4.9, l => [-1.55, 1.55].flatMap(y => [libR(-1.5, y - 0.9, 3, 1.8), ...(l <= 200 ? [libR(-1.05, y - 0.6, 2.1, 1.2)] : []), ...(l <= 100 ? [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => libL(a * 1.5, y + b * 0.9, a * 1.05, y + b * 0.6)) : []), ...(l <= 50 ? [...impDenti(-1.5, y - 0.6, y + 0.6, 0.6, 2), ...impDenti(1.5, y - 0.6, y + 0.6, -0.6, 2)] : [])]), 'Le ruote larghe degli autobus passano ai lati'),
  impTraffico('ATTRAVERSAMENTO-RIALZATO', 'Attraversamento pedonale rialzato', 7, 6, l => [libL(-3.5, -3, 3.5, -3), libL(-3.5, 3, 3.5, 3), ...[-3.5, -2, 2, 3.5].map(x => libL(x, -3, x, 3)), ...(l <= 200 ? impFila(6, i => [smbPieno(-1.8, -2.75 + i, 1.8, -2.75 + i, 1.8, -2.25 + i, -1.8, -2.25 + i)]) : []), ...(l <= 100 ? [...impDenti(-3.4, -3, 3, 1.6, 6), ...impDenti(3.4, -3, 3, -1.6, 6)] : [])], 'Strada da 6,00, tratto in piano 4,00, rampe 1,50'),
  impTraffico('RESTRINGIMENTO-DOPPIO', 'Restringimento dai due lati', 14, 6, l => impRestringimento(l, 6, 14, [[0, 1, 4, 1.25], [0, -1, 4, 1.25]]), 'Strada da 6,00, passaggio 3,50'),
  impTraffico('RESTRINGIMENTO-LATO', 'Restringimento da un lato', 14, 6, l => impRestringimento(l, 6, 14, [[0, 1, 4, 2]]), 'Strada da 6,00, passaggio 4,00'),
  impTraffico('DISASSAMENTO', 'Disassamento della strada', 30, 6, l => impRestringimento(l, 6, 30, [[-7, 1, 5, 2], [7, -1, 5, 2]]), 'Strada da 6,00, allargamenti di 2,00 da un lato e dall\'altro'),
  impTraffico('ISOLA-SALVAGENTE', 'Isola salvagente per i pedoni', 9, 2, l => [...[-3, 3].flatMap(x => libMossi(impCapsula(3, 2), 0, x, 0)), ...(l <= 200 ? [libL(-1.5, -1, 1.5, -1), libL(-1.5, 1, 1.5, 1)].map(o => ({ ...o, tipoLinea: 'tratti-fitti' })) : []), ...(l <= 100 ? [-3.4, 3.4].map(x => libC(x, 0, 0.15)) : []), ...(l <= 50 ? [-3, 3].flatMap(x => libMossi(impCapsula(2.7, 1.7), 0, x, 0)) : [])], 'Nel mezzo il passaggio, largo 3,00')
];
Object.assign(LIB_FAMIGLIE_INTERNI, { 'utenza-elettrica': 'Utenze elettriche', 'schema-elettrico': 'Schemi elettrici', colonna: 'Colonne di tubi', pozzetto: 'Pozzetti', separatore: 'Separatori', valvola: 'Valvole', bocchetta: 'Bocchette e diffusori', 'stato-albero': 'Alberi da tenere e da togliere', sigla: 'Cerchi e riquadri per sigle', 'giunto-malta': 'Giunti di malta' });
