// GEOMETRIA DI BASE. Nucleo: nessuna funzione tocca la pagina, si prova da sola con node (prove/nucleo.test.mjs).
// Convenzioni (docs/contratti.md, sezione C):
//   punto      [x, y] in metri; l'asse Y sale
//   angolo     gradi, antiorario a partire dall'asse X; fra 0 e 360
//   riquadro   { x1, y1, x2, y2 } con x1 <= x2 e y1 <= y2 (il riquadro d'ingombro)
//   matrice    [a, b, c, d, e, f]:  x' = a x + c y + e,  y' = b x + d y + f
//   primitiva  il pezzo più semplice in cui si scompone un oggetto: linea spezzata, arco, cerchio, testo (vedi PRIMITIVE)

const EPS = 1e-9;

// ---------- punti ----------
const pSomma = (a, b) => [a[0] + b[0], a[1] + b[1]];
const pMeno = (a, b) => [a[0] - b[0], a[1] - b[1]];
const pPer = (a, k) => [a[0] * k, a[1] * k];
const pDist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const pMedio = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const pUguali = (a, b, tolleranza = 1e-7) => pDist(a, b) <= tolleranza;
const aNorma = gradi => { const a = gradi % 360; return a < 0 ? a + 360 : a; };
// pAngolo([0,0], [1,1]) -> 45     Direzione da a verso b.
const pAngolo = (a, b) => aNorma(Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI);
// pPolare([0,0], 2, 90) -> [0, 2]     Il punto a una distanza e in una direzione.
const pPolare = (p, distanza, gradi) => [p[0] + distanza * Math.cos(gradi * Math.PI / 180), p[1] + distanza * Math.sin(gradi * Math.PI / 180)];
const ePunto = p => Array.isArray(p) && p.length === 2 && Number.isFinite(p[0]) && Number.isFinite(p[1]);

// ---------- riquadri ----------
const rqVuoto = () => ({ x1: Infinity, y1: Infinity, x2: -Infinity, y2: -Infinity });
const rqEVuoto = r => !(r.x1 <= r.x2 && r.y1 <= r.y2);
// rqDaPunti([[3,1],[0,2]]) -> { x1: 0, y1: 1, x2: 3, y2: 2 }     Vale anche per fare un riquadro da due angoli presi in qualsiasi ordine.
function rqDaPunti(punti) {
  const r = rqVuoto();
  for (const p of punti) { r.x1 = Math.min(r.x1, p[0]); r.y1 = Math.min(r.y1, p[1]); r.x2 = Math.max(r.x2, p[0]); r.y2 = Math.max(r.y2, p[1]); }
  return r;
}
const rqUnisci = (a, b) => ({ x1: Math.min(a.x1, b.x1), y1: Math.min(a.y1, b.y1), x2: Math.max(a.x2, b.x2), y2: Math.max(a.y2, b.y2) });
const rqAllarga = (r, d) => ({ x1: r.x1 - d, y1: r.y1 - d, x2: r.x2 + d, y2: r.y2 + d });
const rqContienePunto = (r, p) => p[0] >= r.x1 - EPS && p[0] <= r.x2 + EPS && p[1] >= r.y1 - EPS && p[1] <= r.y2 + EPS;
const rqContiene = (fuori, dentro) => dentro.x1 >= fuori.x1 - EPS && dentro.y1 >= fuori.y1 - EPS && dentro.x2 <= fuori.x2 + EPS && dentro.y2 <= fuori.y2 + EPS;
const rqSiToccano = (a, b) => a.x1 <= b.x2 + EPS && b.x1 <= a.x2 + EPS && a.y1 <= b.y2 + EPS && b.y1 <= a.y2 + EPS;
const rqAngoli = r => [[r.x1, r.y1], [r.x2, r.y1], [r.x2, r.y2], [r.x1, r.y2]];
const rqCentro = r => [(r.x1 + r.x2) / 2, (r.y1 + r.y2) / 2];

// ---------- segmenti, cerchi, archi ----------
// segVicino(p, a, b) -> il punto del segmento a-b più vicino a p
function segVicino(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], lunga = dx * dx + dy * dy;
  const t = lunga < EPS ? 0 : Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / lunga));
  return [a[0] + t * dx, a[1] + t * dy];
}
const segDistanza = (p, a, b) => pDist(p, segVicino(p, a, b));
// segIncrocio(a, b, c, d) -> il punto in cui i segmenti a-b e c-d si incrociano, oppure null (anche se sono paralleli o sovrapposti).
// Con infinite = true i due segmenti valgono come rette intere: serve a estendere e raccordare.
function segIncrocio(a, b, c, d, infinite = false) {
  const r = pMeno(b, a), s = pMeno(d, c), det = r[0] * s[1] - r[1] * s[0];
  if (Math.abs(det) < EPS) return null;
  const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / det, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / det;
  if (!infinite && (t < -EPS || t > 1 + EPS || u < -EPS || u > 1 + EPS)) return null;
  return [a[0] + t * r[0], a[1] + t * r[1]];
}
// segToccaRq(a, b, riquadro) -> true se almeno un punto del segmento sta nel riquadro
function segToccaRq(a, b, r) {
  if (rqContienePunto(r, a) || rqContienePunto(r, b)) return true;
  const q = rqAngoli(r);
  return q.some((angolo, i) => segIncrocio(a, b, angolo, q[(i + 1) % 4]) !== null);
}
// angoloNellArco(30, 0, 90) -> true     L'arco va da "da" ad "a" in senso antiorario; da 350 a 10 passa per lo zero.
function angoloNellArco(gradi, da, a) {
  const ampiezza = aNorma(a - da) || 360, dentro = aNorma(gradi - da);
  return dentro <= ampiezza + 1e-7 || dentro >= 360 - 1e-7;
}
const arcoAmpiezza = (da, a) => aNorma(a - da) || 360;
// arcoSpezzata([0,0], 1, 0, 90) -> i punti di una spezzata che segue l'arco, un tratto ogni 6 gradi al massimo
function arcoSpezzata(c, r, da, a, passo = 6) {
  const ampiezza = arcoAmpiezza(da, a), n = Math.max(2, Math.ceil(ampiezza / passo)), punti = [];
  for (let i = 0; i <= n; i++) punti.push(pPolare(c, r, da + ampiezza * i / n));
  return punti;
}
// cerchioSegmento(c, r, a, b) -> i punti (0, 1 o 2) in cui il cerchio incontra il segmento a-b
function cerchioSegmento(c, r, a, b, infinita = false) {
  const d = pMeno(b, a), f = pMeno(a, c), A = d[0] * d[0] + d[1] * d[1];
  if (A < EPS) return [];
  const B = 2 * (f[0] * d[0] + f[1] * d[1]), C = f[0] * f[0] + f[1] * f[1] - r * r, disc = B * B - 4 * A * C;
  if (disc < -EPS) return [];
  const radice = Math.sqrt(Math.max(0, disc)), soluzioni = radice < 1e-7 ? [-B / (2 * A)] : [(-B - radice) / (2 * A), (-B + radice) / (2 * A)];
  return soluzioni.filter(t => infinita || (t >= -EPS && t <= 1 + EPS)).map(t => [a[0] + t * d[0], a[1] + t * d[1]]);
}
// cerchioCerchio(c1, r1, c2, r2) -> i punti (0, 1 o 2) in cui due cerchi si incontrano
function cerchioCerchio(c1, r1, c2, r2) {
  const d = pDist(c1, c2);
  if (d < EPS || d > r1 + r2 + EPS || d < Math.abs(r1 - r2) - EPS) return [];
  const x = (d * d + r1 * r1 - r2 * r2) / (2 * d), h = Math.sqrt(Math.max(0, r1 * r1 - x * x)), dir = pPer(pMeno(c2, c1), 1 / d);
  const base = pSomma(c1, pPer(dir, x));
  return h < 1e-7 ? [base] : [[base[0] - dir[1] * h, base[1] + dir[0] * h], [base[0] + dir[1] * h, base[1] - dir[0] * h]];
}

// ---------- matrici: sposta, ruota, scala, specchia ----------
const matIdentita = () => [1, 0, 0, 1, 0, 0];
const matTrasla = (dx, dy) => [1, 0, 0, 1, dx, dy];
function matRuota(gradi, centro = [0, 0]) {
  const c = Math.cos(gradi * Math.PI / 180), s = Math.sin(gradi * Math.PI / 180);
  return [c, s, -s, c, centro[0] - c * centro[0] + s * centro[1], centro[1] - s * centro[0] - c * centro[1]];
}
const matScala = (k, centro = [0, 0]) => [k, 0, 0, k, centro[0] * (1 - k), centro[1] * (1 - k)];
// matSpecchia(a, b): lo specchio rispetto alla retta che passa per a e b
function matSpecchia(a, b) {
  const t = 2 * pAngolo(a, b) * Math.PI / 180, c = Math.cos(t), s = Math.sin(t);
  return [c, s, s, -c, a[0] - c * a[0] - s * a[1], a[1] - s * a[0] + c * a[1]];
}
// matComponi(m1, m2, ...): una matrice sola che applica m1, poi m2, e così via
function matComponi(...matrici) {
  return matrici.reduce((m, n) => [n[0] * m[0] + n[2] * m[1], n[1] * m[0] + n[3] * m[1], n[0] * m[2] + n[2] * m[3], n[1] * m[2] + n[3] * m[3],
    n[0] * m[4] + n[2] * m[5] + n[4], n[1] * m[4] + n[3] * m[5] + n[5]]);
}
const matPunto = (m, p) => [m[0] * p[0] + m[2] * p[1] + m[4], m[1] * p[0] + m[3] * p[1] + m[5]];
const matRibalta = m => m[0] * m[3] - m[1] * m[2] < 0;                      // vero per gli specchi
const matFattore = m => Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2]));     // di quanto ingrandisce
// matAngolo(m, gradi) -> la direzione "gradi" dopo la trasformazione (uno specchio la ribalta)
const matAngolo = (m, gradi) => pAngolo(matPunto(m, [0, 0]), matPunto(m, pPolare([0, 0], 1, gradi)));

// ---------- primitive ----------
// Ogni tipo di oggetto si scompone in primitive (22-documento.js, tipoOggetto). Su queste lavorano la resa a schermo,
// l'ingombro, i test di selezione e, per chi li aggiungerà, le esportazioni e gli agganci.
//   { p: 'linea',   punti: [[x,y], ...], chiusa: false, riempi: null | 'campitura' | 'pieno' }     facoltativi: archi (un numero per punto,
//                   21-geometria-archi.js) e isole [{ punti, archi }] (i vuoti di una figura piena)
//   { p: 'arco',    c: [x,y], r, da, a }                      da "da" ad "a" in senso antiorario
//   { p: 'cerchio', c: [x,y], r }
//   { p: 'testo',   pos: [x,y], testo, h, angolo: 0, all: 'sx' | 'centro' | 'dx' }     h = altezza delle maiuscole, in metri
// Una primitiva può portare tipoLinea ('continua', 'tratteggiata', ...) e tenue: true (linee di costruzione, più leggere).
// Può portare anche colore e penna suoi (contratti, C4): servono a un oggetto che ne mostra più d'uno, come una legenda.
// primStile(prim, { colore, tipoLinea, penna }) -> lo stile che vale: quello della primitiva, altrimenti quello dell'oggetto
const primStile = (prim, stile) => ({ colore: prim.colore || stile.colore, tipoLinea: prim.tipoLinea || stile.tipoLinea, penna: prim.penna || stile.penna });
const LARGHEZZA_CARATTERE = 0.6;   // larghezza media di un carattere rispetto all'altezza: basta per ingombro e selezione dei testi

// testoAngoli(primitiva) -> i quattro angoli del riquadro, ruotato, che contiene il testo
function testoAngoli(t) {
  const largo = Math.max(1, String(t.testo).length) * t.h * LARGHEZZA_CARATTERE, x0 = t.all === 'centro' ? -largo / 2 : t.all === 'dx' ? -largo : 0;
  const m = matComponi(matRuota(t.angolo || 0), matTrasla(t.pos[0], t.pos[1]));
  return [[x0, -t.h * 0.2], [x0 + largo, -t.h * 0.2], [x0 + largo, t.h], [x0, t.h]].map(p => matPunto(m, p));
}
// primSpezzata(primitiva) -> i punti di una spezzata che la segue (per archi e cerchi è un'approssimazione)
function primSpezzata(prim) {
  if (prim.p === 'linea' && prim.archi && primCurva(prim)) return disSpezzata(disGiro(prim.punti, prim.archi, prim.chiusa));
  if (prim.p === 'linea') return prim.chiusa && prim.punti.length > 2 ? [...prim.punti, prim.punti[0]] : prim.punti;
  if (prim.p === 'arco') return arcoSpezzata(prim.c, prim.r, prim.da, prim.a);
  if (prim.p === 'cerchio') return arcoSpezzata(prim.c, prim.r, 0, 360);
  if (prim.p === 'testo') { const q = testoAngoli(prim); return [...q, q[0]]; }
  return [];
}
// primIngombro(primitiva) -> il riquadro che la contiene, esatto anche per gli archi
function primIngombro(prim) {
  if (prim.p === 'cerchio') return { x1: prim.c[0] - prim.r, y1: prim.c[1] - prim.r, x2: prim.c[0] + prim.r, y2: prim.c[1] + prim.r };
  if (prim.p === 'arco') {
    const punti = [pPolare(prim.c, prim.r, prim.da), pPolare(prim.c, prim.r, prim.a)];
    for (const quadrante of [0, 90, 180, 270]) if (angoloNellArco(quadrante, prim.da, prim.a)) punti.push(pPolare(prim.c, prim.r, quadrante));
    return rqDaPunti(punti);
  }
  if (prim.archi && primCurva(prim)) return primLati({ ...prim, isole: null }).reduce((r, x) => rqUnisci(r, primIngombro(x)), rqVuoto());
  return rqDaPunti(prim.p === 'testo' ? testoAngoli(prim) : prim.punti || []);
}
// primDistanza(primitiva, punto) -> quanto dista il punto dal segno. Un testo e una figura riempita valgono per tutta la loro area.
function primDistanza(prim, p) {
  if (prim.p === 'cerchio') return Math.abs(pDist(p, prim.c) - prim.r);
  if (prim.p === 'arco') {
    if (angoloNellArco(pAngolo(prim.c, p), prim.da, prim.a)) return Math.abs(pDist(p, prim.c) - prim.r);
    return Math.min(pDist(p, pPolare(prim.c, prim.r, prim.da)), pDist(p, pPolare(prim.c, prim.r, prim.a)));
  }
  if (primCurva(prim)) return prim.riempi && disDentroPrim(prim, p) ? 0 : primLati(prim).reduce((d, x) => Math.min(d, primDistanza(x, p)), Infinity);
  const punti = primSpezzata(prim);
  if ((prim.p === 'testo' || prim.riempi) && punti.length > 3 && poligonoContiene(punti, p)) return 0;
  if (punti.length === 1) return pDist(p, punti[0]);
  let minima = Infinity;
  for (let i = 0; i + 1 < punti.length; i++) minima = Math.min(minima, segDistanza(p, punti[i], punti[i + 1]));
  return minima;
}
// poligonoContiene(punti, p) -> true se p sta dentro il poligono (punti in fila, l'ultimo lato torna al primo)
function poligonoContiene(punti, p) {
  let dentro = false;
  for (let i = 0, j = punti.length - 1; i < punti.length; j = i++) {
    const a = punti[i], b = punti[j];
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) dentro = !dentro;
  }
  return dentro;
}
// primDentro(primitiva, riquadro) -> true se sta tutta nel riquadro (selezione a finestra)
const primDentro = (prim, r) => rqContiene(r, primIngombro(prim));
// primTocca(primitiva, riquadro) -> true se almeno un punto del segno sta nel riquadro (selezione a interseca).
// Un cerchio che contiene tutto il riquadro senza toccarlo non conta: conta il segno, non l'area.
function primTocca(prim, r) {
  // con il modulo della selezione il test è il suo, esatto per cerchi e archi e per area nelle figure riempite: un solo test per tutti
  if (typeof riqPrimTocca === 'function') return riqPrimTocca(prim, r);
  if (!rqSiToccano(primIngombro(prim), r)) return false;
  if (primCurva(prim)) return primLati(prim).some(x => primTocca(x, r));
  const punti = primSpezzata(prim);
  if (punti.length === 1) return rqContienePunto(r, punti[0]);
  for (let i = 0; i + 1 < punti.length; i++) if (segToccaRq(punti[i], punti[i + 1], r)) return true;
  return false;
}
// primIncroci(A, B) -> i punti in cui due primitive si incontrano (i testi non contano). Serve ad agganci, taglia, estendi.
function primIncroci(A, B) {
  const tonda = x => x.p === 'cerchio' || x.p === 'arco', sulArco = (x, p) => x.p === 'cerchio' || angoloNellArco(pAngolo(x.c, p), x.da, x.a);
  if (A.p === 'testo' || B.p === 'testo') return [];
  if (primCurva(A) || primCurva(B)) {   // lato per lato: gli archi di una spezzata si incrociano esatti
    const lati = x => (primCurva(x) ? primLati(x) : [x]), punti = [];
    for (const a of lati(A)) for (const b of lati(B)) for (const p of primIncroci(a, b)) if (!punti.some(u => pUguali(u, p, 1e-6))) punti.push(p);
    return punti;
  }
  if (tonda(A) && tonda(B)) return cerchioCerchio(A.c, A.r, B.c, B.r).filter(p => sulArco(A, p) && sulArco(B, p));
  if (tonda(A)) return primIncroci(B, A);
  const a = primSpezzata(A), b = tonda(B) ? null : primSpezzata(B), unici = [];
  for (let i = 0; i + 1 < a.length; i++) {
    const trovati = b ? [] : cerchioSegmento(B.c, B.r, a[i], a[i + 1]).filter(p => sulArco(B, p));
    if (b) for (let j = 0; j + 1 < b.length; j++) { const p = segIncrocio(a[i], a[i + 1], b[j], b[j + 1]); if (p) trovati.push(p); }
    for (const p of trovati) if (!unici.some(u => pUguali(u, p, 1e-6))) unici.push(p);
  }
  return unici;
}
