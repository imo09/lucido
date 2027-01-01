// TESSITURE, seconda parte: murature di pietra, murature traforate, pavimenti, parquet, manti, recinzioni, calcestruzzo a vista. Si aggiungono a TEX_PRONTE
// (37-texture-pronte.js). Sono a misura vera, per calcolo, su schemi di Neufert, pag. 74, 76, 84, 88 e 430, e Allen e Rand, pag. 308; le misure sono correnti,
// non scritte nei testi. Una fascia lungo il bordo (parquet con fascia) non è un modulo che si ripete: si fa con due superfici.
// Le recinzioni sono in prospetto e il modulo è alto quanto la recinzione: la superficie va disegnata di quell'altezza, con la partenza in basso a sinistra.

function tsoGiro(v, P) { return ((v % P) + P) % P; }   // texModulo sta in un file che si legge dopo
function tsoTondo(v) { return Math.round(v * 1e6) / 1e6; }
// pezzi dritti di misure diverse, scritti come una mappa: una lettera per quadretto, righe dal basso, e il disegno continua da un bordo all'altro
function tsoMappa(titolo, categoria, w, h, mappa) {
  const g = mappa.split('/'), W = g[0].length, H = g.length, in2 = (x, y) => g[tsoGiro(y, H)][tsoGiro(x, W)], tratti = [];
  const corri = (n, lungo, diverso, linea) => { for (let k = 0; k < n; k++) for (let i = 0, da = -1; i <= lungo; i++) { const c = i < lungo && diverso(i, k); if (c && da < 0) da = i; if (!c && da >= 0) { tratti.push(linea(da, i, k)); da = -1; } } };
  corri(H, W, (x, y) => in2(x, y) !== in2(x, y - 1), (a, b, y) => texLinea(a * w, y * h, b * w, y * h));
  corri(W, H, (y, x) => in2(x, y) !== in2(x - 1, y), (a, b, x) => texLinea(x * w, a * h, x * w, b * h));
  return TEX_D(titolo, categoria, 'vera', W * w, H * h, 0, tratti);
}
// sassi a più lati: i vertici di un muro sfalsato, alzati e abbassati perché vengano cinque o sei lati, e mossi a caso su una griglia fine
function tsoSassi(titolo, categoria, largo, alto, { alza = 0, mosso = 0.4, file = 4, seme = 5 } = {}) {
  const nx = 4, W = largo * nx, H = alto * file, caso = texCaso(seme), nodi = Array.from({ length: file }, (_, r) => Array.from({ length: 2 * nx }, (_, c) => [texIn((c / 2 + (caso() - 0.5) * mosso) / nx, 48), texIn((r + (c % 2 === r % 2 ? alza : -alza) + (caso() - 0.5) * mosso) / file, 48)]));
  const n = (r, c) => { const p = nodi[r % file][c % (2 * nx)]; return [(p[0] + (c >= 2 * nx ? 1 : 0)) * W, (p[1] + (r >= file ? 1 : 0)) * H]; };
  return TEX_D(titolo, categoria, 'vera', W, H, 0, texFila(file, r => texFila(2 * nx, c => [texLinea(...n(r, c), ...n(r, c + 1)), ...(c % 2 === r % 2 ? [texLinea(...n(r, c), ...n(r + 1, c))] : [])])));
}
// un vuoto fra i mattoni: righe a 45 gradi, perché si veda scuro. x, y, w, h sono il vuoto, p la distanza in orizzontale
const tsoVuoto = (x, y, w, h, p) => texFila(Math.round((w + h) / p) - 1, i => { const c = (i + 1) * p - h; return [texLinea(x + Math.max(0, c), y + Math.max(0, -c), x + Math.min(w, c + h), y + Math.min(h, w - c))]; });
const TSO_Q = 0.065, tsoMattone = (x, y, fascia) => texRettangolo(x * TSO_Q, y * TSO_Q, fascia ? 0.25 : 0.12, 0.055);   // x e y in quarti di mattone
const tsoBuco = (x, y, w, h = 1) => tsoVuoto(x * TSO_Q - 0.01, y * TSO_Q, w * TSO_Q + 0.01, h * TSO_Q - 0.01, 0.02);
// listelli stesi o in piedi dentro un rettangolo, con il suo bordo in basso e a sinistra
const tsoListelli = (x, y, w, h, n, inPiedi) => texFila(n, i => [inPiedi ? texLinea(x + w * i / n, y, x + w * i / n, y + h) : texLinea(x, y + h * i / n, x + w, y + h * i / n)]);
// scandole spaccate: larghezze e bordi bassi un po' diversi
function tsoScandole(largo, alto, n, file) {
  const caso = texCaso(23), W = largo * n, righe = Array.from({ length: file }, () => { const tagli = Array.from({ length: n }, (_, i) => texIn((i + 0.1 + caso() * 0.55) / n, 120) * W); return tagli.map(x => ({ x, su: texIn(caso() * 0.12, 24) * alto })); });
  const sopra = (r, x) => { const s = righe[(r + 1) % file]; let i = s.length - 1; for (let k = 0; k < s.length; k++) if (s[k].x <= x + 1e-9) i = k; return s[i].su; };
  return { largo: W, alto: alto * file, oggetti: righe.flatMap((s, r) => s.flatMap((p, i) => { const q = s[(i + 1) % n], fine = i + 1 < n ? q.x : q.x + W, prima = s[(i + n - 1) % n]; return [texLinea(p.x, r * alto + p.su, fine, r * alto + p.su), texLinea(p.x, r * alto + Math.min(p.su, prima.su), p.x, (r + 1) * alto + sopra(r, p.x))]; })) };
}
// un palo o una stecca con la punta
const tsoStecca = (x, y, w, h, punta) => texSpezzata([[x, y], [x + w, y], [x + w, y + h - punta], [x + w / 2, y + h], [x, y + h - punta]], true);
const tsoVera = (titolo, categoria, largo, alto, sfalso, oggetti) => TEX_D(titolo, categoria, 'vera', largo, alto, sfalso, oggetti);
// tratti orizzontali interrotti dove c'è un pezzo davanti: da x1 a x2, saltando [a, b] ogni passo
const tsoDietro = (ys, n, passo, da, a) => ys.flatMap(y => texFila(n, i => [texLinea(i * passo + da, y, i * passo + a, y)]));

Object.assign(TEX_PRONTE, {
  // murature di pietra, in prospetto
  'PIETRA-A-SECCO': tsoSassi('Muro di pietra a secco', 'rivestimenti', 0.32, 0.11, { mosso: 0.55, file: 6, seme: 9 }),
  'PIETRA-POLIGONALE': tsoSassi('Pietra poligonale', 'rivestimenti', 0.42, 0.34, { alza: 0.16, mosso: 0.26, seme: 4 }),
  'PIETRA-A-CORSI-REGOLARI': TEX_M('Pietra a corsi regolari', 'rivestimenti', 'vera', { tipo: 'corsi', largo: 0.34, alto: 0.2, file: 4, varia: 0 }),
  'PIETRA-A-CORSI-INTERROTTI': tsoMappa('Pietra squadrata, corsi interrotti', 'rivestimenti', 0.1, 0.08, 'AABBBCCCDDEEEEAA/AABBBCCCFFFFGGAA/HHHHIIIIFFFFGGJJ/HHHHIIIIKKLLLMMM/NNNOOOPPPPLLLMMM/QQQOOOPPPPRRRRQQ/QQQSSTTTUURRRRQQ/VWWSSTTTUUXXXVVV/YWWZZTTTaaabbbYY/YcccddddaaabbbYY/ecccfffggggbbbee/ecccfffhhhEEEEee'),
  'PIETRA-SQUADRATA': TEX_M('Conci squadrati 60 x 30', 'rivestimenti', 'vera', { tipo: 'piastrelle', largo: 0.595, alto: 0.295, fuga: 0.005, sfalso: 0.5 }),
  BUGNATO: tsoVera('Bugnato, conci 80 x 40', 'rivestimenti', 0.8, 0.4, 0.4, [texLinea(0, 0, 0.8, 0), texLinea(0, 0, 0, 0.4), texRettangolo(0.04, 0.04, 0.72, 0.32)]),
  'PIETRA-E-MATTONI': tsoVera('Pietra listata, con ricorsi di mattoni', 'rivestimenti', 1.3, 0.78, 0, [...texFila(2, r => texFila(5, i => [texRettangolo(tsoTondo((i + r / 2) * 0.26), r * TSO_Q, 0.25, 0.055)])), ...tsoPietrame(1.3, 0.13, 0.767)]),
  // murature traforate: mattone 25 x 12 x 5,5 cm, giunto 1 cm
  'MATTONI-TRAFORATI': tsoVera('Mattoni traforati, a nido d\'ape', 'rivestimenti', 6 * TSO_Q, 2 * TSO_Q, 0, [tsoMattone(0, 0, true), ...tsoBuco(4, 0, 2), tsoMattone(3, 1, true), ...tsoBuco(1, 1, 2)]),
  'MATTONI-TRAFORATI-A-CORSI': tsoVera('Mattoni traforati, un corso sì e uno no', 'rivestimenti', 4 * TSO_Q, 2 * TSO_Q, 0, [tsoMattone(0, 0, true), tsoMattone(1, 1, false), ...tsoBuco(3, 1, 2)]),
  'MATTONI-TRAFORATI-IN-PIEDI': tsoVera('Mattoni in piedi, traforati', 'rivestimenti', 4 * TSO_Q, 5 * TSO_Q, 0, [tsoMattone(0, 0, true), ...[0, 2].flatMap(x => [texRettangolo((x + 1) * TSO_Q, TSO_Q, 0.055, 0.25), ...tsoBuco(x + 2, 1, 1, 4)])]),
  // blocchi
  'BLOCCHI-FACCIA-A-VISTA': TEX_M('Blocchi a vista 40 x 20', 'rivestimenti', 'vera', { tipo: 'piastrelle', largo: 0.39, alto: 0.19, fuga: 0.01, sfalso: 0.5 }),
  'BLOCCHI-A-INCASTRO': tsoVera('Blocchi a incastro in pianta, muro da 30', 'materiali', 0.25, 0.3, 0, [texLinea(0, 0, 0.25, 0), texSpezzata([[0, 0], [0, 0.06], [0.0125, 0.06], [0.0125, 0.12], [0, 0.12], [0, 0.18], [0.0125, 0.18], [0.0125, 0.24], [0, 0.24], [0, 0.3]]), ...texFila(5, r => texFila(r % 2 ? 2 : 3, i => [texRettangolo(r % 2 ? 0.05 + i * 0.0875 : 0.025 + i * 0.075, 0.03 + r * 0.05, r % 2 ? 0.0625 : 0.05, 0.03)]))]),
  // calcestruzzo a vista
  'CASSERI-PANNELLI': tsoVera('Calcestruzzo a vista, pannelli 120 x 240', 'rivestimenti', 1.2, 2.4, 0, [texLinea(0, 0, 1.2, 0), texLinea(0, 0, 0, 2.4), ...[0.3, 0.9].flatMap(x => [0.4, 1.2, 2].map(y => texCerchio(x, y, 0.015)))]),
  'CASSERI-TAVOLE': tsoVera('Calcestruzzo a vista, tavole in piedi', 'rivestimenti', 0.96, 2.4, 0, [...texFila(8, i => [texLinea(i * 0.12, 0, i * 0.12, 2.4)]), ...[0, 1.5, 0.6, 2.1, 0.9, 1.8, 0.3, 1.2].map((y, i) => texLinea(i * 0.12, y, (i + 1) * 0.12, y)), ...[0.4, 1.2, 2].map(y => texCerchio(0.18, y, 0.015))]),
  // pavimenti di pietra e mosaico
  'OPUS-ROMANO': tsoMappa('Opera romana, lastre di quattro misure', 'pavimenti', 0.2, 0.2, 'AABBBCCDDEEA/FGBBBCCHHHFF/FIIIJJJHHHFF/KIIIJJJLLMMK/KNNOOPPLLMMK/KNNOOPPLLQQK/RNNSTTUUUQQR/VVVSTTUUUWXX/VVVYTTZZaWXX/bbbYccZZddXX/bbbeccZZfEEg/AAhhcciDDEEA'),
  'LASTRE-A-CORRERE': TEX_M('Lastre di pietra a correre', 'pavimenti', 'vera', { tipo: 'corsi', largo: 0.65, alto: 0.3, file: 5, varia: 0.7 }),
  'PIASTRELLE-DUE-MISURE': tsoVera('Quadri 20 x 20 con tozzetto', 'pavimenti', 0.5, 0.1, 0.2, [texRettangolo(0, 0, 0.2, 0.2)]),
  'MOSAICO-ESAGONI': TEX_M('Mosaico di esagoni da 5', 'pavimenti', 'vera', { tipo: 'esagoni', lato: 0.029 }),
  'MOSAICO-AD-ARCHI': tsoVera('Mosaico di pezzi ad archi', 'pavimenti', 0.1, 0.05, 0.05, [texSpezzata([[0, 0], [0.05, 0]], false, [0.5, 0]), texSpezzata([[0.05, 0], [0.1, 0]], false, [-0.5, 0]), texSpezzata([[0, 0], [0, 0.05]], false, [0.5, 0]), texSpezzata([[0.05, 0], [0.05, 0.05]], false, [-0.5, 0])]),
  'MOSAICO-PENTAGONI': tsoPentagoni('Mosaico di pentagoni', 0.045),
  'TERRAZZO-VENEZIANO': TEX_D('Terrazzo alla veneziana', 'pavimenti', 'carta', 12, 12, 0, tsoScaglie(12, 12, 6)),
  // parquet
  'PARQUET-A-CESTO': tsoVera('Parquet a cesto, tre listelli', 'pavimenti', 0.84, 0.21, 0.21, [...tsoListelli(0, 0, 0.42, 0.21, 3), texLinea(0, 0, 0, 0.21), ...tsoListelli(0.42, -0.21, 0.21, 0.42, 3, true), texLinea(0.42, -0.21, 0.63, -0.21)]),
  'PARQUET-A-SCALA': tsoVera('Parquet a scala', 'pavimenti', 0.07, 0.57, 0, [texLinea(0, 0, 0.07, 0), texLinea(0, 0.07, 0.07, 0.07), texLinea(0, 0.07, 0, 0.57)]),
  'PARQUET-INTRECCIATO': tsoVera('Parquet intrecciato', 'pavimenti', 0.56, 0.14, 0.28, [texLinea(0, 0, 0.56, 0), texLinea(0, 0.07, 0.42, 0.07), ...[0, 0.42, 0.49].map(x => texLinea(x, 0, x, 0.14))]),
  'PARQUET-A-QUADRI-FASCIA': tsoVera('Parquet a quadri con fascia', 'pavimenti', 0.84, 0.42, 0.42, [[0, false], [0.42, true]].flatMap(([x, inPiedi]) => [texLinea(x, 0.07, x + 0.35, 0.07), ...tsoListelli(x, 0.07, 0.35, 0.35, 5, inPiedi), texLinea(x, 0.07, x, 0.42), texLinea(x, 0.42, x + 0.42, 0.42), texLinea(x + 0.35, 0, x + 0.35, 0.42)])),
  'PARQUET-VERSAILLES': tsoVera('Parquet a pannelli, alla Versailles', 'pavimenti', 1, 1, 0, tsoVersailles()),
  // manti di copertura, visti di fronte alla falda
  'ARDESIA-RETTANGOLARE': TEX_M('Ardesia rettangolare', 'coperture', 'vera', { tipo: 'piastrelle', largo: 0.3, alto: 0.26, sfalso: 0.5 }),
  'ARDESIA-A-PUNTA': tsoVera('Ardesia a punta', 'coperture', 0.24, 0.16, 0.12, [texSpezzata([[0, 0.08], [0.12, 0], [0.24, 0.08]]), texLinea(0, 0.08, 0, 0.16)]),
  'ARDESIA-A-ROMBI': tsoVera('Ardesia a rombi', 'coperture', 0.4, 0.2, 0.2, [texSpezzata([[0, 0.2], [0.17, 0], [0.23, 0], [0.4, 0.2]])]),
  'ARDESIA-A-TAGLIO-TONDO': tsoVera('Ardesia a taglio tondo, corsi in salita', 'coperture', 0.25, 0.18, 0.06, [texLinea(0, 0, 0.25, 0), texSpezzata([[0.1, 0], [0, 0.1], [0, 0.18]], false, [-0.4, 0, 0])]),
  'COPPI-E-EMBRICI': tsoVera('Coppi ed embrici', 'coperture', 0.3, 0.35, 0, [texLinea(0, 0, 0, 0.35), texLinea(0.15, 0, 0.15, 0.35), texSpezzata([[0, 0.07], [0.15, 0.07]], false, [0.6, 0]), texLinea(0.15, 0, 0.3, 0)]),
  'SCANDOLE-SPACCATE': { ...TEX_D('Scandole spaccate', 'coperture', 'vera', 1, 1, 0, []), ...tsoScandole(0.13, 0.2, 10, 5) },
  PAGLIA: TEX_D('Paglia o canna', 'coperture', 'carta', 8, 12, 4, tsoPaglia()),
  // recinzioni in prospetto
  'RECINZIONE-STECCHE': tsoVera('Steccato, alto 1,10', 'esterni', 1.96, 1.2, 0, [...texFila(14, i => [tsoStecca(i * 0.14 + 0.03, i % 14 ? 0.05 : 0, 0.08, i % 14 ? 1 : 1.1, 0.06)]), ...tsoDietro([0.2, 0.28, 0.76, 0.84], 14, 0.14, 0.11, 0.17)]),
  'RECINZIONE-DOGHE': tsoVera('Doghe orizzontali, alte 1,50', 'esterni', 2, 1.6, 0, [texRettangolo(0, 0, 0.09, 1.55), ...texFila(10, i => [texRettangolo(0.09, 0.05 + i * 0.145, 1.91, 0.125)])]),
  'RECINZIONE-TRAVERSI': tsoVera('Staccionata a tre traversi, alta 1,20', 'esterni', 2, 1.4, 0, [texRettangolo(0, 0, 0.12, 1.2), ...[0.3, 0.62, 0.94].map(y => texRettangolo(0.12, y, 1.88, 0.12))]),
  'RETE-A-ROMBI': TEX_M('Rete metallica a rombi, maglia 5', 'esterni', 'vera', { tipo: 'losanghe', largo: 0.07, alto: 0.07 }),
  'RETE-A-ESAGONI': TEX_M('Rete metallica a esagoni, maglia 5', 'esterni', 'vera', { tipo: 'esagoni', lato: 0.029 }),
  'RECINZIONE-PANNELLI': tsoVera('Pannelli di tondini, alti 1,60', 'esterni', 2.5, 1.7, 0, [texRettangolo(0, 0, 0.06, 1.65), ...[0.05, 0.25, 0.45, 0.65, 0.85, 1.05, 1.25, 1.45].flatMap(y => [texLinea(0.06, y, 2.5, y), texLinea(0.06, y + 0.02, 2.5, y + 0.02)]), ...texFila(48, i => [texLinea(0.1 + i * 0.05, 0.03, 0.1 + i * 0.05, 1.63)])]),
  'RECINZIONE-RINGHIERA': tsoVera('Ringhiera metallica, alta 1,50', 'esterni', 1.92, 1.6, 0, [...texFila(16, i => [tsoStecca(i * 0.12 + (i ? 0.05 : 0.03), i ? 0.08 : 0, i ? 0.02 : 0.06, i ? 1.42 : 1.55, i ? 0.08 : 0.04)]), ...tsoDietro([0.15, 0.19, 1.25, 1.29], 1, 1, 0.09, 0.17), ...[0.15, 0.19, 1.25, 1.29].flatMap(y => texFila(15, i => [texLinea(0.19 + i * 0.12, y, i < 14 ? 0.29 + i * 0.12 : 1.95, y)]))]),
  'SIEPE-PROSPETTO': tsoVera('Siepe, in prospetto', 'esterni', 0.9, 0.9, 0, tsoFoglie(0.9, 7))
});
// le pietre fra i ricorsi di mattoni: tre file di sassi fra due corsi dritti
function tsoPietrame(W, y0, y1) {
  const caso = texCaso(31), n = 5, file = 3, h = (y1 - y0) / file, y = r => y0 + r * h;
  const nodi = Array.from({ length: file + 1 }, (_, r) => Array.from({ length: 2 * n }, (_, c) => [texIn((c / 2 + (caso() - 0.5) * 0.35) / n, 60) * W, tsoTondo(r === 0 || r === file ? y(r) : Math.round((y(r) + (caso() - 0.5) * h * 0.5) / 0.013) * 0.013)]));
  const p = (r, c) => { const q = nodi[r][c % (2 * n)]; return [q[0] + (c >= 2 * n ? W : 0), q[1]]; };
  return [texLinea(0, y0, W, y0), texLinea(0, y1, W, y1), ...texFila(file, r => texFila(2 * n, c => [...(r ? [texLinea(...p(r, c), ...p(r, c + 1))] : []), ...(c % 2 === r % 2 ? [texLinea(...p(r, c), ...p(r + 1, c))] : [])]))];
}
// pentagoni a quattro a quattro: una rete di trattini, uno steso e uno in piedi, con i capi uniti a metà strada
function tsoPentagoni(titolo, lato) {
  const q = lato / 1.1, m = q * 0.55, bracci = (x, y, steso) => [1, -1].flatMap(a => [1, -1].map(b => (steso ? texLinea(x + a * m, y, x + a * q, y + b * q) : texLinea(x, y + a * m, x + b * q, y + a * q))));
  return TEX_D(titolo, 'pavimenti', 'vera', 4 * q, 2 * q, 2 * q, [texLinea(-m, 0, m, 0), ...bracci(0, 0, true), texLinea(2 * q, -m, 2 * q, m), ...bracci(2 * q, 0, false)]);
}
// scaglie di marmo sparse: piccoli poligoni, con i vertici su una griglia fine
function tsoScaglie(W, H, n) {
  const caso = texCaso(41), g = v => texIn(v, 5);
  return texFila(n, r => texFila(n, c => { const x = (c + (r % 2) / 2 + 0.3 * caso()) * W / n, y = (r + 0.3 + 0.3 * caso()) * H / n, R = 0.45 + caso() * 0.5, lati = 3 + Math.floor(caso() * 3), giro = caso() * 360; return [texSpezzata(texFila(lati, i => { const p = pPolare([x, y], R, giro + i * 360 / lati); return [[g(p[0]), g(p[1])]]; }), true)]; }));
}
function tsoPaglia() { const caso = texCaso(13); return texFila(5, r => texFila(6, c => { const x = texIn((c + caso() * 0.7) * 8 / 6, 3), y = texIn((r + caso() * 0.8) * 2.4, 2), dx = [0, 0, 0.5, -0.5][Math.floor(caso() * 4)]; return [texLinea(x, y, x + dx, y + (dx ? 3 : 2 + Math.round(caso() * 2)))]; })); }
// un pannello di un metro: cornice e fasce diagonali larghe 7 cm che passano una volta sopra e una sotto
function tsoVersailles() {
  const a = 0.1, b = 0.9, segni = [texLinea(0, 0, 1, 0), texLinea(0, 0, 0, 1), texLinea(0, a, 1, a), texLinea(0, b, 1, b), texLinea(a, a, a, b), texLinea(b, a, b, b)];
  const fascia = v => { const k = Math.round(v / 0.4); return Math.abs(v - 0.4 * k) < 0.05 ? k : null; }, dispari = k => Math.abs(k) % 2 === 1;
  for (let k = -2; k <= 2; k++) for (const v of [0.4 * k - 0.05, 0.4 * k + 0.05]) for (let t = a; t < b - 1e-9; t += 0.025) {   // a pezzi, saltando quelli che stanno sotto
    const mezzo = t + 0.0125, sale = x => x + v, scende = x => 1 - x + v, dentro = y => y > a && y < b, altra = fascia(mezzo + sale(mezzo) - 1), altro = fascia(scende(mezzo) - mezzo);
    if (dentro(sale(mezzo)) && !(altra !== null && dispari(altra + k))) segni.push(texLinea(t, sale(t), t + 0.025, sale(t + 0.025)));
    if (dentro(scende(mezzo)) && !(altro !== null && !dispari(altro + k))) segni.push(texLinea(t, scende(t), t + 0.025, scende(t + 0.025)));
  }
  return segni;
}
// foglie: archetti rivolti in su, sparsi
function tsoFoglie(W, n) { const caso = texCaso(19), p = W / n; return texFila(n, r => texFila(n, c => { const x = (c + (r % 2) / 2 + caso() * 0.7) * p, y = (r + caso() * 0.8) * p, R = p * (0.35 + caso() * 0.3), g = (caso() - 0.5) * 110; return [texArco(x, y, R, g + 10, g + 170)]; })); }
