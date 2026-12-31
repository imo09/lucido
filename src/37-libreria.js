// LIBRERIA EDILIZIA: i blocchi pronti, disegnati in pianta a misure reali (metri). Motore, senza pagina: si prova con node.
// Ogni blocco ha nome, titolo, categoria, misure d'ingombro, lucido consigliato e tre livelli di dettaglio:
//   50   dettagliato, per le scale fino a 1:70        100   medio, fino a 1:150        200   semplificato, oltre
// Nel disegno un blocco della libreria è un blocco come gli altri (docs/contratti.md, C1 punto 6): "oggetti" è il livello medio,
// e in più porta "dettagli": { 50: [...], 200: [...] }. L'inserimento sceglie da solo il livello dalla scala del disegno.
// Due convenzioni di disegno:
//   da parete (muro: true)   il punto d'inserimento è a metà del lato che tocca il muro, sull'asse X; il blocco sta dalla parte delle Y positive
//   simbolo (simbolo: true)  è disegnato in millimetri sulla carta: sul disegno diventa più grande o più piccolo secondo la scala, e sulla carta resta uguale
// Gli altri hanno il punto d'inserimento al centro. Note per gli altri moduli: docs/moduli/libreria.md.

const LIB_CATEGORIE = [['sanitari', 'Sanitari e bagno'], ['cucina', 'Cucina e arredi fissi'], ['arredi', 'Arredi mobili'], ['elettrico', 'Impianto elettrico'],
  ['idrico', 'Impianto idrico e termico'], ['simboli', 'Simboli di disegno'], ['disegno', 'Del disegno']];
const LIB_LIVELLI = [50, 100, 200];
// libLivello(100) -> 100: il livello di dettaglio che vale per una scala
const libLivello = scala => scala <= 70 ? 50 : scala <= 150 ? 100 : 200;

// ---------- i segni con cui sono disegnati i blocchi ----------
const libCoppie = c => { const punti = []; for (let i = 0; i + 1 < c.length; i += 2) punti.push([c[i], c[i + 1]]); return punti; };
const libL = (...c) => c.length === 4 ? { tipo: 'linea', da: [c[0], c[1]], a: [c[2], c[3]] } : { tipo: 'polilinea', chiusa: false, punti: libCoppie(c) };
const libP = (...c) => ({ tipo: 'polilinea', chiusa: true, punti: libCoppie(c) });
const libR = (x, y, w, h) => libP(x, y, x + w, y, x + w, y + h, x, y + h);
const libC = (x, y, r) => ({ tipo: 'cerchio', centro: [x, y], raggio: r });
const libA = (x, y, r, da, a) => ({ tipo: 'arco', centro: [x, y], raggio: r, da, a });
const libT = (x, y, testo, h, all = 'centro') => ({ tipo: 'testo', pos: [x, y], testo, altezza: h, angolo: 0, all });
// i punti di un arco di ellisse, da un angolo all'altro
const libCurva = (x, y, rx, ry, da, a, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const t = (da + (a - da) * i / n) * Math.PI / 180; return [x + rx * Math.cos(t), y + ry * Math.sin(t)]; });
const libE = (x, y, rx, ry) => ({ tipo: 'polilinea', chiusa: true, punti: libCurva(x, y, rx, ry, 0, 345, 23) });
// rettangolo con gli angoli arrotondati
const libRA = (x, y, w, h, r) => ({ tipo: 'polilinea', chiusa: true, punti: [...libCurva(x + w - r, y + r, r, r, -90, 0, 4), ...libCurva(x + w - r, y + h - r, r, r, 0, 90, 4), ...libCurva(x + r, y + h - r, r, r, 90, 180, 4), ...libCurva(x + r, y + r, r, r, 180, 270, 4)] });
// sagoma a D: dritta contro il muro, tonda davanti (vasi sospesi, bidet)
const libD = (w, dritto, h) => ({ tipo: 'polilinea', chiusa: true, punti: [[-w / 2, 0], [w / 2, 0], ...libCurva(0, dritto, w / 2, h - dritto, 0, 180, 14)] });
// libMossi(oggetti, gradi, dx, dy, k): gli stessi segni ruotati, spostati e scalati
const libMossi = (oggetti, gradi = 0, dx = 0, dy = 0, k = 1) => { const m = matComponi(matScala(k), matRuota(gradi), matTrasla(dx, dy)); return oggetti.map(o => oggettoTrasformato(null, o, m)); };
// una sedia vista dall'alto, con il centro in [x, y]: lo schienale sta verso le Y positive prima della rotazione
const libSedia = (liv, x, y, gradi = 0) => libMossi(liv === 200 ? [libR(-0.21, -0.21, 0.42, 0.42)] : [libRA(-0.21, -0.21, 0.42, 0.40, 0.05), libRA(-0.21, 0.17, 0.42, 0.07, 0.03)], gradi, x, y);
// un divano con lo schienale contro il muro: larghezza, numero di cuscini
function libDivano(liv, w, cuscini) {
  const segni = [libRA(-w / 2, 0, w, 0.9, 0.08)], dentro = w - 0.36;
  if (liv <= 100) { segni.push(libL(-dentro / 2, 0.9, -dentro / 2, 0.22, dentro / 2, 0.22, dentro / 2, 0.9)); for (let i = 1; i < cuscini; i++) segni.push(libL(-dentro / 2 + dentro * i / cuscini, 0.22, -dentro / 2 + dentro * i / cuscini, 0.9)); }
  if (liv === 50) segni.push(libL(-dentro / 2, 0.8, dentro / 2, 0.8));
  return segni;
}
function libLetto(liv, w) {
  const segni = [libR(-w / 2, 0, w, 2)];
  if (liv <= 100) {
    if (w > 1.3) segni.push(libRA(-w / 2 + 0.08, 0.08, w / 2 - 0.12, 0.42, 0.08), libRA(0.04, 0.08, w / 2 - 0.12, 0.42, 0.08)); else segni.push(libRA(-w / 2 + 0.1, 0.08, w - 0.2, 0.42, 0.08));
    segni.push(libL(-w / 2, 0.62, w / 2, 0.62));
  }
  if (liv === 50) segni.push(libL(w / 2 - 0.42, 0.62, w / 2, 1.04));
  return segni;
}
const libArmadio = (liv, w) => [libR(-w / 2, 0, w, 0.6), ...(liv <= 100 ? [libL(-w / 2 + 0.05, 0.3, w / 2 - 0.05, 0.3)] : []),
  ...(liv === 50 ? Array.from({ length: Math.round(w / 0.15) - 1 }, (_, i) => libL(-w / 2 + 0.15 * (i + 1), 0.08, -w / 2 + 0.15 * (i + 1) + 0.04, 0.52)) : [])];
const libRadiatore = (liv, w) => [libR(-w / 2, 0.03, w, 0.1), libL(-w / 2 + 0.1, 0, -w / 2 + 0.1, 0.03), libL(w / 2 - 0.1, 0, w / 2 - 0.1, 0.03),
  ...(liv <= 100 ? Array.from({ length: Math.round(w / (liv === 50 ? 0.08 : 0.16)) - 1 }, (_, i) => { const x = -w / 2 + (liv === 50 ? 0.08 : 0.16) * (i + 1); return libL(x, 0.03, x, 0.13); }) : []),
  ...(liv === 50 ? [libC(w / 2 + 0.04, 0.08, 0.03)] : [])];
// i simboli elettrici sono in millimetri di carta: il muro è l'asse X, il simbolo sta sopra
const libPresa = () => [libL(0, 0, 0, 1.5), libA(0, 4, 2.5, 180, 360), libL(-2.5, 4, 2.5, 4)];
const libComando = (cy, angoli) => [libC(0, cy, 1.2), ...angoli.flatMap(a => { const da = pPolare([0, cy], 1.2, a), fine = pPolare([0, cy], 4.2, a), dente = pPolare(fine, 1, a - 90); return [libL(da[0], da[1], fine[0], fine[1], dente[0], dente[1])]; })];
const libLampada = cy => [libC(0, cy, 2), libL(-1.41, cy - 1.41, 1.41, cy + 1.41), libL(-1.41, cy + 1.41, 1.41, cy - 1.41)];
const libAttacco = lettera => [libL(0, 0, 0, 1), libC(0, 3, 2), libT(0, 2.1, lettera, 1.8)];
function libScalaGrafica(liv) {
  const tacche = { 50: [0, 0.5, 1, 2], 100: [0, 1, 2, 5], 200: [0, 2, 5, 10] }[liv], mm = liv / 1000, lunga = tacche[3];
  return [libR(0, 0, lunga, 1.2 * mm), ...tacche.slice(1, 3).map(x => libL(x, 0, x, 1.2 * mm)), libL(tacche[0], 0.6 * mm, tacche[1], 0.6 * mm), libL(tacche[2], 0.6 * mm, tacche[3], 0.6 * mm),
    ...tacche.map(x => libT(x, 2.2 * mm, String(x).replace('.', ','), 2 * mm)), libT(lunga + 2.5 * mm, 0, 'm', 2 * mm, 'sx')];
}

// ---------- il catalogo ----------
// [nome, titolo, categoria, larghezza, profondità, lucido, tipo ('muro', 'centro', 'simbolo-muro', 'simbolo'), disegno(livello) -> segni, descrizione]
const LIB_CATALOGO = [
  // sanitari e bagno
  ['WC', 'Vaso con cassetta', 'sanitari', 0.38, 0.57, 'ARREDI', 'muro', l => [libR(-0.19, 0, 0.38, 0.17), libE(0, 0.36, 0.18, 0.21), ...(l <= 100 ? [libE(0, 0.38, 0.12, 0.14)] : []), ...(l === 50 ? [libC(0, 0.085, 0.03)] : [])]],
  ['WC-SOSPESO', 'Vaso sospeso', 'sanitari', 0.36, 0.54, 'ARREDI', 'muro', l => [libD(0.36, 0.3, 0.54), ...(l <= 100 ? [libE(0, 0.31, 0.12, 0.15)] : []), ...(l === 50 ? [libL(-0.18, 0.1, 0.18, 0.1)] : [])]],
  ['BIDET', 'Bidet', 'sanitari', 0.36, 0.56, 'ARREDI', 'muro', l => [libD(0.36, 0.3, 0.56), ...(l <= 100 ? [libE(0, 0.33, 0.11, 0.15)] : []), ...(l === 50 ? [libC(0, 0.08, 0.025)] : [])]],
  ['LAVABO', 'Lavabo', 'sanitari', 0.6, 0.48, 'ARREDI', 'muro', l => [libRA(-0.3, 0, 0.6, 0.48, 0.08), ...(l <= 100 ? [libE(0, 0.27, 0.22, 0.15), libC(0, 0.07, 0.025)] : []), ...(l === 50 ? [libC(0, 0.27, 0.02)] : [])]],
  ['LAVABO-DOPPIO', 'Lavabo doppio', 'sanitari', 1.2, 0.5, 'ARREDI', 'muro', l => [libRA(-0.6, 0, 1.2, 0.5, 0.06), ...(l <= 100 ? [-0.3, 0.3].flatMap(x => [libE(x, 0.28, 0.2, 0.15), libC(x, 0.07, 0.025)]) : []), ...(l === 50 ? [libC(-0.3, 0.28, 0.02), libC(0.3, 0.28, 0.02)] : [])]],
  ['DOCCIA-80X80', 'Doccia 0,80 x 0,80', 'sanitari', 0.8, 0.8, 'ARREDI', 'muro', l => [libR(-0.4, 0, 0.8, 0.8), ...(l <= 100 ? [libL(-0.4, 0, 0.4, 0.8), libL(-0.4, 0.8, 0.4, 0), libC(0, 0.4, 0.04)] : []), ...(l === 50 ? [libR(-0.37, 0.03, 0.74, 0.74)] : [])]],
  ['DOCCIA-70X120', 'Doccia 0,70 x 1,20', 'sanitari', 1.2, 0.7, 'ARREDI', 'muro', l => [libR(-0.6, 0, 1.2, 0.7), ...(l <= 100 ? [libL(-0.6, 0, 0.6, 0.7), libL(-0.6, 0.7, 0.6, 0), libC(0, 0.35, 0.04)] : []), ...(l === 50 ? [libR(-0.57, 0.03, 1.14, 0.64)] : [])]],
  ['DOCCIA-ANGOLO-90', 'Doccia ad angolo 0,90', 'sanitari', 0.9, 0.9, 'ARREDI', 'muro', l => [{ tipo: 'polilinea', chiusa: true, punti: [[-0.45, 0], [0.45, 0], ...libCurva(-0.1, 0.35, 0.55, 0.55, 0, 90, 10), [-0.45, 0.9]] }, ...(l <= 100 ? [libC(-0.15, 0.3, 0.04)] : []),
    ...(l === 50 ? [{ tipo: 'polilinea', chiusa: false, punti: libCurva(-0.1, 0.35, 0.51, 0.51, 0, 90, 10) }] : [])]],
  ['VASCA-170X70', 'Vasca 1,70 x 0,70', 'sanitari', 1.7, 0.7, 'ARREDI', 'muro', l => [libR(-0.85, 0, 1.7, 0.7), ...(l <= 100 ? [libRA(-0.8, 0.05, 1.6, 0.6, 0.2), libC(-0.6, 0.35, 0.03)] : []), ...(l === 50 ? [libC(-0.82, 0.35, 0.02), libRA(-0.74, 0.11, 1.48, 0.48, 0.16)] : [])]],
  ['LAVATRICE', 'Lavatrice', 'sanitari', 0.6, 0.6, 'ARREDI', 'muro', l => [libR(-0.3, 0, 0.6, 0.6), ...(l <= 100 ? [libC(0, 0.33, 0.2), libL(-0.3, 0.08, 0.3, 0.08)] : []), ...(l === 50 ? [libC(0, 0.33, 0.14)] : [])]],
  // cucina e arredi fissi
  ['LAVELLO-1-VASCA', 'Lavello a una vasca', 'cucina', 0.6, 0.6, 'ARREDI', 'muro', l => [libR(-0.3, 0, 0.6, 0.6), ...(l <= 100 ? [libRA(-0.22, 0.13, 0.44, 0.38, 0.04), libC(0, 0.07, 0.025)] : []), ...(l === 50 ? [libC(0, 0.32, 0.025)] : [])]],
  ['LAVELLO-2-VASCHE', 'Lavello a due vasche', 'cucina', 0.9, 0.6, 'ARREDI', 'muro', l => [libR(-0.45, 0, 0.9, 0.6), ...(l <= 100 ? [libRA(-0.4, 0.13, 0.37, 0.38, 0.04), libRA(0.03, 0.13, 0.37, 0.38, 0.04), libC(0, 0.07, 0.025)] : []), ...(l === 50 ? [libC(-0.215, 0.32, 0.025), libC(0.215, 0.32, 0.025)] : [])]],
  ['LAVELLO-GOCCIOLATOIO', 'Lavello con gocciolatoio', 'cucina', 1.2, 0.6, 'ARREDI', 'muro', l => [libR(-0.6, 0, 1.2, 0.6), ...(l <= 100 ? [libRA(-0.55, 0.13, 0.45, 0.38, 0.04), libC(-0.325, 0.07, 0.025), ...[0.05, 0.17, 0.29, 0.41, 0.53].map(x => libL(x, 0.14, x, 0.5))] : []), ...(l === 50 ? [libC(-0.325, 0.32, 0.025)] : [])]],
  ['PIANO-COTTURA', 'Piano cottura a quattro fuochi', 'cucina', 0.6, 0.6, 'ARREDI', 'muro', l => [libR(-0.3, 0, 0.6, 0.6), ...[[-0.13, 0.18], [0.13, 0.18], [-0.13, 0.42], [0.13, 0.42]].flatMap(([x, y]) => [libC(x, y, 0.08), ...(l === 50 ? [libC(x, y, 0.04)] : [])]), ...(l <= 100 ? [libR(-0.27, 0.05, 0.54, 0.5)] : [])]],
  ['FRIGORIFERO', 'Frigorifero', 'cucina', 0.6, 0.65, 'ARREDI', 'muro', l => [libR(-0.3, 0, 0.6, 0.65), ...(l <= 100 ? [libL(-0.3, 0.6, 0.3, 0.6), libT(0, 0.24, 'FR', 0.12)] : [])]],
  ['BASE-60', 'Base da cucina 0,60', 'cucina', 0.6, 0.6, 'ARREDI', 'muro', l => [libR(-0.3, 0, 0.6, 0.6), ...(l <= 100 ? [libL(-0.3, 0.58, 0.3, 0.58)] : [])]],
  ['COLONNA-60', 'Colonna da cucina 0,60', 'cucina', 0.6, 0.6, 'ARREDI', 'muro', l => [libR(-0.3, 0, 0.6, 0.6), libL(-0.3, 0, 0.3, 0.6), libL(-0.3, 0.6, 0.3, 0), ...(l === 50 ? [libL(-0.3, 0.58, 0.3, 0.58)] : [])]],
  ['LAVASTOVIGLIE', 'Lavastoviglie', 'cucina', 0.6, 0.6, 'ARREDI', 'muro', l => [libR(-0.3, 0, 0.6, 0.6), ...(l <= 100 ? [libL(-0.3, 0.55, 0.3, 0.55), libT(0, 0.22, 'LS', 0.12)] : [])]],
  ['ARMADIO-A-MURO', 'Armadio a muro', 'cucina', 1.2, 0.6, 'ARREDI', 'muro', l => [libR(-0.6, 0, 1.2, 0.6), libL(-0.6, 0, 0.6, 0.6), ...(l <= 100 ? [libL(-0.55, 0.3, 0.55, 0.3)] : []), ...(l === 50 ? [libL(0, 0.55, 0, 0.6)] : [])]],
  // arredi mobili
  ['LETTO-SINGOLO', 'Letto singolo 0,90 x 2,00', 'arredi', 0.9, 2, 'ARREDI', 'muro', l => libLetto(l, 0.9)],
  ['LETTO-PIAZZA-E-MEZZA', 'Letto a una piazza e mezza', 'arredi', 1.2, 2, 'ARREDI', 'muro', l => libLetto(l, 1.2)],
  ['LETTO-MATRIMONIALE', 'Letto matrimoniale 1,60 x 2,00', 'arredi', 1.6, 2, 'ARREDI', 'muro', l => libLetto(l, 1.6)],
  ['COMODINO', 'Comodino', 'arredi', 0.45, 0.4, 'ARREDI', 'muro', l => [libR(-0.225, 0, 0.45, 0.4), ...(l === 50 ? [libC(0, 0.2, 0.08)] : [])]],
  ['ARMADIO-2-ANTE', 'Armadio a due ante', 'arredi', 1.2, 0.6, 'ARREDI', 'muro', l => libArmadio(l, 1.2)],
  ['ARMADIO-3-ANTE', 'Armadio a tre ante', 'arredi', 1.8, 0.6, 'ARREDI', 'muro', l => libArmadio(l, 1.8)],
  ['TAVOLO-4-POSTI', 'Tavolo a quattro posti', 'arredi', 1.2, 1.64, 'ARREDI', 'centro', l => [libR(-0.6, -0.4, 1.2, 0.8), ...[-0.3, 0.3].flatMap(x => [...libSedia(l, x, 0.58), ...libSedia(l, x, -0.58, 180)])]],
  ['TAVOLO-6-POSTI', 'Tavolo a sei posti', 'arredi', 2.44, 1.74, 'ARREDI', 'centro', l => [libR(-0.8, -0.45, 1.6, 0.9), ...[-0.4, 0.4].flatMap(x => [...libSedia(l, x, 0.63), ...libSedia(l, x, -0.63, 180)]), ...libSedia(l, -0.98, 0, 90), ...libSedia(l, 0.98, 0, -90)]],
  ['TAVOLO-TONDO', 'Tavolo tondo a quattro posti', 'arredi', 1.94, 1.94, 'ARREDI', 'centro', l => [libC(0, 0, 0.55), ...libSedia(l, 0, 0.73), ...libSedia(l, 0, -0.73, 180), ...libSedia(l, -0.73, 0, 90), ...libSedia(l, 0.73, 0, -90)]],
  ['SEDIA', 'Sedia', 'arredi', 0.42, 0.45, 'ARREDI', 'centro', l => libSedia(l, 0, 0)],
  ['DIVANO-2-POSTI', 'Divano a due posti', 'arredi', 1.6, 0.9, 'ARREDI', 'muro', l => libDivano(l, 1.6, 2)],
  ['DIVANO-3-POSTI', 'Divano a tre posti', 'arredi', 2.1, 0.9, 'ARREDI', 'muro', l => libDivano(l, 2.1, 3)],
  ['POLTRONA', 'Poltrona', 'arredi', 0.85, 0.9, 'ARREDI', 'muro', l => libDivano(l, 0.85, 1)],
  ['SCRIVANIA', 'Scrivania con sedia', 'arredi', 1.4, 1.2, 'ARREDI', 'muro', l => [libR(-0.7, 0, 1.4, 0.7), ...libSedia(l, 0, 0.95)]],
  ['TAVOLINO', 'Tavolino', 'arredi', 0.9, 0.5, 'ARREDI', 'centro', l => [libRA(-0.45, -0.25, 0.9, 0.5, 0.05), ...(l === 50 ? [libRA(-0.41, -0.21, 0.82, 0.42, 0.03)] : [])]],
  ['SCAFFALE', 'Scaffale', 'arredi', 0.9, 0.35, 'ARREDI', 'muro', l => [libR(-0.45, 0, 0.9, 0.35), ...(l <= 100 ? [libL(-0.45, 0, 0.45, 0.35)] : [])]],
  ['MOBILE-TV', 'Mobile con televisore', 'arredi', 1.5, 0.45, 'ARREDI', 'muro', l => [libR(-0.75, 0, 1.5, 0.45), ...(l <= 100 ? [libR(-0.5, 0.2, 1, 0.05)] : [])]],
  // impianto elettrico: simboli in millimetri sulla carta
  ['PRESA', 'Presa', 'elettrico', 5, 4, 'IMPIANTI', 'simbolo-muro', () => libPresa()],
  ['PRESA-BIVALENTE', 'Presa bivalente', 'elettrico', 5, 4, 'IMPIANTI', 'simbolo-muro', () => [...libPresa(), libA(0, 4, 1.5, 180, 360)]],
  ['PRESA-TV', 'Presa TV', 'elettrico', 5, 4, 'IMPIANTI', 'simbolo-muro', () => [...libPresa(), libT(0, 4.8, 'TV', 2)]],
  ['PRESA-DATI', 'Presa dati', 'elettrico', 5, 4, 'IMPIANTI', 'simbolo-muro', () => [...libPresa(), libT(0, 4.8, 'D', 2)]],
  ['INTERRUTTORE', 'Interruttore', 'elettrico', 4.2, 4.8, 'IMPIANTI', 'simbolo-muro', () => libComando(2, [60])],
  ['DEVIATORE', 'Deviatore', 'elettrico', 5.9, 7.3, 'IMPIANTI', 'simbolo-muro', () => libComando(4.5, [60, 240])],
  ['PULSANTE', 'Pulsante', 'elettrico', 2.4, 2.4, 'IMPIANTI', 'simbolo-muro', () => [libC(0, 2, 1.2), libC(0, 2, 0.45)]],
  ['PUNTO-LUCE', 'Punto luce a soffitto', 'elettrico', 4, 4, 'IMPIANTI', 'simbolo', () => libLampada(0)],
  ['PUNTO-LUCE-PARETE', 'Punto luce a parete', 'elettrico', 4, 5, 'IMPIANTI', 'simbolo-muro', () => [libL(0, 0, 0, 1), ...libLampada(3)]],
  ['QUADRO-ELETTRICO', 'Quadro elettrico', 'elettrico', 8, 4, 'IMPIANTI', 'simbolo-muro', () => [libR(-4, 0, 8, 4), libL(-4, 0, 4, 4), ...[-2.5, -1, 0.5, 2, 3.5].map(x => libL(x, 0, x, (x + 4) / 2))]],
  ['CAMPANELLO', 'Campanello', 'elettrico', 5, 4, 'IMPIANTI', 'simbolo-muro', () => [libL(0, 0, 0, 1.5), libL(-2.5, 1.5, 2.5, 1.5), libA(0, 1.5, 2.5, 0, 180)]],
  // impianto idrico e termico
  ['ACQUA-FREDDA', 'Attacco acqua fredda', 'idrico', 4, 5, 'IMPIANTI', 'simbolo-muro', () => libAttacco('F')],
  ['ACQUA-CALDA', 'Attacco acqua calda', 'idrico', 4, 5, 'IMPIANTI', 'simbolo-muro', () => libAttacco('C')],
  ['SCARICO', 'Scarico', 'idrico', 4, 5, 'IMPIANTI', 'simbolo-muro', () => [libL(0, 0, 0, 1), libC(0, 3, 2), libC(0, 3, 1)]],
  ['RADIATORE-80', 'Radiatore 0,80', 'idrico', 0.8, 0.13, 'IMPIANTI', 'muro', l => libRadiatore(l, 0.8)],
  ['RADIATORE-120', 'Radiatore 1,20', 'idrico', 1.2, 0.13, 'IMPIANTI', 'muro', l => libRadiatore(l, 1.2)],
  ['CALDAIA', 'Caldaia murale', 'idrico', 0.45, 0.35, 'IMPIANTI', 'muro', l => [libR(-0.225, 0, 0.45, 0.35), ...(l <= 100 ? [libC(0, 0.175, 0.12), libT(0, 0.13, 'C', 0.1)] : [])]],
  ['SCALDABAGNO', 'Scaldabagno', 'idrico', 0.45, 0.47, 'IMPIANTI', 'muro', l => [libC(0, 0.245, 0.225), libL(-0.12, 0, 0.12, 0, 0.12, 0.055), libL(-0.12, 0, -0.12, 0.055), ...(l <= 100 ? [libT(0, 0.2, 'SB', 0.1)] : [])]],
  ['COLLETTORE', 'Collettore in cassetta', 'idrico', 0.6, 0.12, 'IMPIANTI', 'muro', l => [libR(-0.3, 0, 0.6, 0.12), ...(l <= 100 ? [-0.24, -0.16, -0.08, 0, 0.08, 0.16, 0.24].map(x => libL(x, 0.03, x, 0.09)) : [])]],
  ['SPLIT', 'Climatizzatore a parete', 'idrico', 0.85, 0.2, 'IMPIANTI', 'muro', l => [libR(-0.425, 0, 0.85, 0.2), ...(l <= 100 ? [libL(-0.425, 0.16, 0.425, 0.16)] : []), ...(l === 50 ? [libL(-0.38, 0.18, 0.38, 0.18)] : [])]],
  ['UNITA-ESTERNA', 'Unità esterna', 'idrico', 0.8, 0.3, 'IMPIANTI', 'muro', l => [libR(-0.4, 0, 0.8, 0.3), ...(l <= 100 ? [libC(-0.1, 0.15, 0.12)] : []), ...(l === 50 ? [libL(-0.22, 0.15, 0.02, 0.15), libL(-0.1, 0.03, -0.1, 0.27)] : [])]],
  // simboli di disegno
  ['NORD', 'Nord', 'simboli', 12, 12, 'TESTI', 'simbolo', () => [libC(0, 0, 6), libP(0, 6, -2.2, -4, 0, -2.5, 2.2, -4), libL(0, -2.5, 0, 6), libT(0, 7, 'N', 3)]],
  ['QUOTA-ALTIMETRICA', 'Quota altimetrica', 'simboli', 12.5, 5, 'QUOTE', 'simbolo', () => [libC(0, 0, 2.5), libL(-2.5, 0, 2.5, 0), libL(0, -2.5, 0, 2.5), libL(0, 0, 1.77, 1.77), libL(0, 0, -1.77, -1.77), libL(0.9, 0, 0.9, 2.33), libL(-0.9, 0, -0.9, -2.33), libL(2.5, 0, 10, 0)]],
  ['SEZIONE', 'Segno di sezione', 'simboli', 13, 8.2, 'QUOTE', 'simbolo', () => [libC(0, 0, 3), libP(-3, 0, 3, 0, 0, 5.2), libL(-10, 0, -3, 0)]],
  ['ASSE', 'Segno di asse', 'simboli', 6, 15, 'QUOTE', 'simbolo', () => [libC(0, 0, 3), libL(0, -3, 0, -6), libL(0, -7, 0, -7.6), libL(0, -8.6, 0, -12)]],
  ['SCALA-GRAFICA', 'Scala grafica', 'simboli', 5, 0.5, 'TESTI', 'reale', l => libScalaGrafica(l), 'La barra è lunga 2 m a 1:50, 5 m a 1:100, 10 m a 1:200. Il punto d\'inserimento è lo zero.'],
  ['INGRESSO', 'Freccia d\'ingresso', 'simboli', 4, 7, 'TESTI', 'simbolo', () => [libP(0, 0, -2, -3.5, 2, -3.5), libL(0, -3.5, 0, -7)]]
];

// libArrotonda(oggetti): numeri a quattro decimali, per non riempire il disegno di cifre
function libArrotonda(oggetti) {
  const tondo = v => typeof v === 'number' ? Math.round(v * 10000) / 10000 : Array.isArray(v) ? v.map(tondo) : v;
  return oggetti.map(o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, tondo(v)])));
}

// libBlocco('LAVABO') -> il blocco pronto, nella forma dei blocchi del documento più i dati della libreria; undefined se non c'è.
//   { nome, base, oggetti, dettagli: { 50, 200 }, titolo, categoria, descrizione, misure: [larghezza, profondità], lucido, muro, simbolo, libreria: true }
// Per un simbolo le misure sono in millimetri sulla carta.
const LIB_PRONTI = {};
function libBlocco(nome) {
  if (LIB_PRONTI[nome]) return LIB_PRONTI[nome];
  const voce = LIB_CATALOGO.find(v => v[0] === nome);
  if (!voce) return undefined;
  const [, titolo, categoria, larghezza, profondita, lucido, tipo, disegno, nota] = voce, simbolo = tipo.startsWith('simbolo');
  const livello = liv => libArrotonda((simbolo ? libMossi(disegno(liv), 0, 0, 0, liv / 1000) : disegno(liv)).map(oggettoControlla));
  const misure = simbolo ? 'simbolo di ' + misura(larghezza, 1) + ' x ' + misura(profondita, 1) + ' mm sulla carta' : misura(larghezza) + ' x ' + misura(profondita) + ' m';
  return LIB_PRONTI[nome] = { nome, base: [0, 0], oggetti: livello(100), dettagli: { 50: livello(50), 200: livello(200) }, titolo, categoria,
    descrizione: titolo + ', ' + misure + (nota ? '. ' + nota : ''), misure: [larghezza, profondita], lucido, muro: tipo === 'muro' || tipo === 'simbolo-muro', simbolo, libreria: true };
}
// libOggettiPerScala(blocco, 50) -> gli oggetti del livello di dettaglio che vale a quella scala (per la resa, e per chi stampa una tavola alla sua scala)
function libOggettiPerScala(blocco, scala) {
  const livello = libLivello(scala), dettagli = blocco.dettagli && blocco.dettagli[livello];
  return livello !== 100 && Array.isArray(dettagli) ? dettagli : blocco.oggetti;
}
// libPerDisegno(doc, blocco) -> il blocco come entra nel documento: i suoi oggetti stanno sul lucido "0", come si usa per i blocchi
function libPerDisegno(doc, blocco) {
  const zero = (docLucido(doc, '0') || doc.lucidi[0]).id, sul = oggetti => oggetti.map(o => ({ ...o, lucido: zero }));
  return { ...copia(blocco), oggetti: sul(blocco.oggetti), dettagli: Object.fromEntries(Object.entries(blocco.dettagli || {}).map(([k, v]) => [k, sul(v)])) };
}

// libChiave('Letto matrimoniale') -> 'LETTO-MATRIMONIALE': un nome senza accenti, spazi e maiuscole diverse
const libChiave = testo => String(testo).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-+|-+$/g, '');
// libVoce(blocco, delDisegno) -> la riga dell'elenco leggibile da una macchina
const libVoce = (b, nelDisegno) => ({ nome: b.nome, titolo: b.titolo || b.nome, categoria: b.libreria ? b.categoria : 'disegno', descrizione: b.descrizione || '', misure: b.misure || null,
  lucido: b.lucido || null, daParete: !!b.muro, simbolo: !!b.simbolo, nelDisegno });
// libCorrisponde(voce, 'letto matr') -> true se ogni parola cercata è l'inizio di una parola del nome o del titolo
const libCorrisponde = (v, cerca) => { const parole = libChiave(v.nome + ' ' + v.titolo).split('-'); return libChiave(cerca).split('-').filter(Boolean).every(p => parole.some(x => x.startsWith(p))); };
// libElenco(doc, { categoria, cerca }) -> tutti i blocchi che si possono inserire: quelli della libreria e quelli salvati nel disegno
function libElenco(doc, { categoria, cerca } = {}) {
  const suoi = doc ? Object.values(doc.blocchi).filter(b => !b.libreria || !LIB_CATALOGO.some(v => v[0] === b.nome)) : [];
  const tutti = [...LIB_CATALOGO.map(v => libVoce(libBlocco(v[0]), !!(doc && doc.blocchi[v[0]]))), ...suoi.map(b => libVoce({ ...b, libreria: false }, true))];
  return tutti.filter(v => (!categoria || v.categoria === categoria) && libCorrisponde(v, cerca || ''));
}
// libTrova(doc, 'letto matrimoniale') -> il blocco, del disegno o della libreria, dal nome, dal titolo o da un loro pezzo che ne indichi uno solo
function libTrova(doc, testo) {
  if (doc && doc.blocchi[testo]) return doc.blocchi[testo];
  const chiave = libChiave(testo), tutti = libElenco(doc), prendi = v => v && ((doc && doc.blocchi[v.nome]) || libBlocco(v.nome));
  if (!chiave) return undefined;
  const esatto = tutti.find(v => libChiave(v.nome) === chiave) || tutti.find(v => libChiave(v.titolo) === chiave);
  if (esatto) return prendi(esatto);
  const inizio = tutti.filter(v => libChiave(v.nome).startsWith(chiave)), dentro = tutti.filter(v => libCorrisponde(v, testo));
  return prendi(inizio.length === 1 ? inizio[0] : dentro.length === 1 ? dentro[0] : null) || undefined;
}

// ---------- l'inserimento sceglie il dettaglio dalla scala ----------
// Il tipo "inserimento" del nucleo viene registrato di nuovo con due cose in più:
//   il livello di dettaglio dei blocchi della libreria, preso dalla scala del disegno;
//   "specchio" (facoltativo, true o false): il blocco ribaltato da destra a sinistra prima di essere ruotato.
// Un blocco della libreria non ancora nel disegno si vede lo stesso: serve all'anteprima mentre lo si inserisce.
tipoOggetto({
  ...TIPI.inserimento,
  campi: { ...TIPI.inserimento.campi, specchio: { tipo: 'booleano', titolo: 'Specchio', facoltativo: true } },
  primitive: (o, doc, livello = 0) => {
    const blocco = (doc && doc.blocchi[o.blocco]) || libBlocco(o.blocco);
    if (!blocco || livello > 8) return [];
    const base = blocco.base || [0, 0];
    const m = matComponi(matTrasla(-base[0], -base[1]), matScala(o.scala), o.specchio ? [-1, 0, 0, 1, 0, 0] : matIdentita(), matRuota(o.angolo), matTrasla(o.pos[0], o.pos[1]));
    return libOggettiPerScala(blocco, doc ? doc.scala : 100).flatMap(dentro => { const messo = oggettoTrasformato(doc, dentro, m), tipo = TIPI[messo.tipo]; return tipo ? tipo.primitive(messo, doc, livello + 1) : []; });
  },
  dopoSpecchio: o => ({ specchio: !o.specchio, angolo: aNorma(o.angolo + 180) })
});
