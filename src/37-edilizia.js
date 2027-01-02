// EDILIZIA: muri, porte, finestre e vani. Motore, senza pagina: si prova con node (prove/libreria.test.mjs).
// I tre tipi hanno la forma fissata in docs/contratti.md, sezione C2. Qui c'è tutta la loro geometria:
//   muro       un tratto con uno spessore, dritto o ad arco (campo "arco": 37-edilizia-curve.js); "filo" dice da che parte della linea da-a sta il corpo del muro.
//              Si disegna guardando gli altri muri: angoli a quartabuono, incontri a T aperti, vani di porte e finestre tagliati.
//   porta      sta nel muro indicato da "muro" e ne apre il vano; "pos" è il cardine, sulla mezzeria del muro.
//              mano 'sx': il vano va dal cardine nella direzione "angolo"; 'dx': nella direzione opposta.
//              verso 1: apre a sinistra di quella direzione; -1: a destra.  anta: come è fatta (37-edilizia-ante.js); 'nessuna' è un vano senza
//              serramento (APRIMURO). vetrata: true per una portafinestra.
//   finestra   come la porta: "pos" è l'inizio del vano sulla mezzeria, che prosegue nella direzione "angolo".
//   pilastro   rettangolare o circolare, con "pos" al centro: 37-edilizia-ante.js. I bordi dei muri che gli entrano dentro non si disegnano.
// Una primitiva piena senza contorno porta tipoLinea 'nessuna': è il modo in cui il muro ha la campitura unita e i bordi solo dove servono.
// Note per gli altri moduli: docs/moduli/libreria.md.

const EDIL_TOLL = 1e-4;         // un decimo di millimetro: due punti più vicini di così sono lo stesso punto
const EDIL_SONDA = 0.001;       // quanto fuori dal bordo si guarda per sapere se lì c'è un altro muro
const EDIL_APERTURE = ['porta', 'finestra'];

const edilScalare = (a, b) => a[0] * b[0] + a[1] * b[1];
const edilVettore = (a, b) => a[0] * b[1] - a[1] * b[0];
const edilTondo = n => Math.round(n * 10000) / 10000;

// edilMuro(oggetto) -> il muro con ciò che serve per fare i conti:
//   dir, n      direzione da "da" ad "a" e la sua normale a sinistra;   L lunghezza;   t spessore
//   lo, hi      a che distanza dalla linea da-a stanno le due facce, lungo n (hi è la faccia di sinistra);   c la mezzeria
function edilMuro(o) {
  const L = pDist(o.da, o.a), dir = L > EPS ? pPer(pMeno(o.a, o.da), 1 / L) : [1, 0], n = [-dir[1], dir[0]], t = o.spessore;
  const [lo, hi] = o.filo === 'sinistra' ? [-t, 0] : o.filo === 'destra' ? [0, t] : [-t / 2, t / 2];
  const curva = edilArco(o);
  return { o, id: o.id, da: o.da, a: o.a, L: curva ? curva.r * curva.amp : L, dir, n, t, lo, hi, c: (lo + hi) / 2, ang: pAngolo(o.da, o.a), vani: [], curva };
}
// edilPunto(muro, lungo, fuori) -> il punto a "lungo" metri dall'inizio e a "fuori" metri dalla linea da-a, verso sinistra
function edilPunto(m, s, d) {
  if (m.curva) { const { c, r, g, a0 } = m.curva, a = a0 + g * s / r, R = edilRaggioA(m, d); return [c[0] + R * Math.cos(a), c[1] + R * Math.sin(a)]; }
  return [m.da[0] + m.dir[0] * s + m.n[0] * d, m.da[1] + m.dir[1] * s + m.n[1] * d];
}
// edilLungo(muro, punto) -> [lungo, fuori]: dove sta il punto rispetto al muro
function edilLungo(m, p) {
  if (m.curva) {   // l'angolo si conta dal mezzo dell'arco: prima dell'inizio è negativo, oltre la fine supera L
    const { c, r, g, a0, amp } = m.curva, giro = 2 * Math.PI, a = g * (Math.atan2(p[1] - c[1], p[0] - c[0]) - a0) - amp / 2;
    return [(a - giro * Math.floor((a + Math.PI) / giro) + amp / 2) * r, g * (r - pDist(p, c))];
  }
  const v = pMeno(p, m.da);
  return [edilScalare(v, m.dir), edilScalare(v, m.n)];
}

// I due capi di un muro: squadrati, oppure a quartabuono quando in quel punto arriva un altro muro solo, non parallelo.
function edilCapo(m, k, muri) {
  const P = k ? m.a : m.da, s = k ? m.L : 0, dritto = { lo: edilPunto(m, s, m.lo), hi: edilPunto(m, s, m.hi), unito: false };
  const altri = [];
  for (const x of muri) if (x !== m) for (const j of [0, 1]) if (pUguali(j ? x.a : x.da, P, EDIL_TOLL)) altri.push([x, j]);
  if (altri.length !== 1) return dritto;
  const [x, j] = altri[0];
  if (Math.abs(edilVettore(edilDir(m, s), edilDir(x, j ? x.L : 0))) < 0.02) return dritto;
  // guardando via dal nodo, la faccia di sinistra di un muro si incontra con quella di destra dell'altro
  const sx = (y, capo) => capo ? y.lo : y.hi, dx = (y, capo) => capo ? y.hi : y.lo;
  const S = edilIncontro(edilFaccia(m, sx(m, k)), edilFaccia(x, dx(x, j)), P), D = edilIncontro(edilFaccia(m, dx(m, k)), edilFaccia(x, sx(x, j)), P);
  const lontano = 4 * Math.max(m.t, x.t) + 0.01;
  if (!S || !D || pDist(S, P) > lontano || pDist(D, P) > lontano) return dritto;
  return k ? { lo: S, hi: D, unito: true } : { lo: D, hi: S, unito: true };
}

// edilEstremi(apertura) -> i due stipiti sulla mezzeria del muro: per la porta il primo è il cardine
const edilEstremi = o => [o.pos, pPolare(o.pos, o.larghezza * (o.tipo === 'porta' && o.mano === 'dx' ? -1 : 1), o.angolo)];
// edilVano(apertura, muro) -> { s0, s1, id } il tratto di muro che l'apertura apre, oppure null se non sta in quel muro
function edilVano(o, m) {
  const [a, b] = edilEstremi(o).map(p => edilLungo(m, p)), gioco = 0.01;
  if ([a, b].some(([s, d]) => s < -gioco || s > m.L + gioco || d < m.lo - gioco || d > m.hi + gioco)) return null;
  return { s0: Math.max(0, Math.min(a[0], b[0])), s1: Math.min(m.L, Math.max(a[0], b[0])), id: o.id, tipo: o.tipo };
}

// edilQuadro(doc) -> { muri, perId, pilastri, presso }: tutti i muri del disegno con capi, contorno e vani, e i pilastri. Si rifà solo quando cambia un
// muro, un'apertura o un pilastro. presso(riquadro) dà i muri e i pilastri che lo toccano.
const EDIL_QUADRI = new WeakMap();
function edilQuadro(doc) {
  const rev = docVolte(doc, 'muri'), fatto = EDIL_QUADRI.get(doc);
  if (fatto && fatto.rev === rev) return fatto;
  const muri = doc.oggetti.filter(o => o.tipo === 'muro' && o.spessore > 0 && !pUguali(o.da, o.a)).map(edilMuro), perId = new Map(muri.map(m => [m.id, m]));
  const pilastri = doc.oggetti.filter(o => o.tipo === 'pilastro').map(o => { const poligono = edilPilastroPunti(o); return { o, id: o.id, pilastro: true, poligono, rq: rqDaPunti(poligono) }; });
  const presso = indPresso(muri, m => rqAllarga(rqDaPunti([m.da, m.a]), EDIL_TOLL));   // solo i muri che possono avere un capo lì: di un muro curvo contano i capi, non l'arco
  for (const m of muri) m.capi = [m.da, m.a].map((p, k) => edilCapo(m, k, presso(rqAllarga(rqDaPunti([p]), EDIL_TOLL))));
  for (const m of muri) { m.poligono = edilContorno(m, [m.capi[0].lo, m.capi[0].hi], [m.capi[1].lo, m.capi[1].hi]); m.rq = rqDaPunti(m.poligono); }
  for (const o of doc.oggetti) if (EDIL_APERTURE.includes(o.tipo) && o.muro && perId.has(o.muro)) { const v = edilVano(o, perId.get(o.muro)); if (v) perId.get(o.muro).vani.push(v); }
  for (const m of muri) m.vani.sort((a, b) => a.s0 - b.s0);
  const quadro = { rev, muri, perId, pilastri, presso: indPresso([...muri, ...pilastri], x => x.rq) };   // qui il riquadro è quello del corpo, che segue l'arco
  EDIL_QUADRI.set(doc, quadro);
  return quadro;
}
// edilOspite(doc, apertura) -> { muro, dentro }: il muro che la ospita (o null) e se l'apertura ci sta davvero dentro
function edilOspite(doc, o) {
  const m = o.muro && doc ? edilQuadro(doc).perId.get(o.muro) : null;
  return { muro: m || null, dentro: !!m && !!edilVano(o, m) };
}

// edilVisibili(a, b, fuori, altri) -> i pezzi del bordo a-b che si vedono: quelli che appena fuori non hanno il corpo di un altro muro
function edilVisibili(a, b, fuori, altri) {
  if (!altri.length) return [[a, b]];
  const a2 = pSomma(a, pPer(fuori, EDIL_SONDA)), b2 = pSomma(b, pPer(fuori, EDIL_SONDA)), lunga = pDist(a, b), tagli = [0, 1];
  if (lunga < EDIL_TOLL) return [];
  for (const x of altri) for (let i = 0; i < x.poligono.length; i++) { const p = segIncrocio(a2, b2, x.poligono[i], x.poligono[(i + 1) % x.poligono.length]); if (p) tagli.push(pDist(a2, p) / lunga); }
  tagli.sort((x, y) => x - y);
  const in_ = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], pezzi = [];
  for (let i = 0; i + 1 < tagli.length; i++) {
    const t0 = tagli[i], t1 = tagli[i + 1];
    if (t1 - t0 < 1e-7) continue;
    const mezzo = pSomma(in_((t0 + t1) / 2), pPer(fuori, EDIL_SONDA));
    if (altri.some(x => rqContienePunto(x.rq, mezzo) && poligonoContiene(x.poligono, mezzo))) continue;
    if (pezzi.length && Math.abs(pezzi[pezzi.length - 1][1] - t0) < 1e-7) pezzi[pezzi.length - 1][1] = t1; else pezzi.push([t0, t1]);
  }
  return pezzi.map(([t0, t1]) => [in_(t0), in_(t1)]);
}

// edilSiVede(doc, oggetto): il suo lucido è acceso. I conti di un muro si tengono da parte: non possono guardare il filtro di una finestra di tavola (docFiltro)
const edilSiVede = (doc, o) => { const l = docLucido(doc, o.lucido); return !!l && l.visibile; };

// Le primitive di un muro: la campitura dei tratti pieni, senza contorno, e i bordi dove il muro finisce davvero.
// Da 1:500 in su il muro è una fascia piena, senza vani; prima ha campitura, bordi e vani, e con una tipologia anche i suoi strati.
function edilMuroPrimitive(o, doc, scala = doc ? doc.scala : 100) {
  const quadro = doc ? edilQuadro(doc) : null;
  let m = quadro && quadro.perId.get(o.id), altri = [];
  if (m && m.o === o) altri = quadro.presso(rqAllarga(m.rq, 0.01)).filter(x => x !== m && (!x.pilastro || edilSiVede(doc, x.o)));
  else { m = edilMuro(o); m.capi = [edilCapo(m, 0, []), edilCapo(m, 1, [])]; }   // un muro di anteprima, o dentro un blocco: da solo
  if (!(m.L > EPS) || !(m.t > 0)) return [];
  if (libLivello(scala) >= 500) return [{ p: 'linea', chiusa: true, riempi: 'pieno', punti: edilContorno(m, [m.capi[0].lo, m.capi[0].hi], [m.capi[1].lo, m.capi[1].hi]) }];
  if (m.curva) return edilMuroCurvoPrimitive(m, altri);
  const tratti = [], prim = [], pieni = [], strati = !!doc && libLivello(scala) <= 50 && (!!o.tipologia || altri.some(x => x.o.tipologia));
  let s = 0;
  for (const v of m.vani) { if (v.s0 > s + EDIL_TOLL) tratti.push([s, v.s0]); s = Math.max(s, v.s1); }
  if (s < m.L - EDIL_TOLL) tratti.push([s, m.L]);
  const angolo = (s, lato) => s <= EDIL_TOLL ? m.capi[0][lato] : s >= m.L - EDIL_TOLL ? m.capi[1][lato] : edilPunto(m, s, m[lato]);
  const bordo = (a, b, fuori) => { for (const pezzo of edilVisibili(a, b, fuori, altri)) prim.push({ p: 'linea', punti: pezzo }); };
  for (const [s0, s1] of tratti) {
    const q = [angolo(s0, 'lo'), angolo(s1, 'lo'), angolo(s1, 'hi'), angolo(s0, 'hi')];
    // dove ci sono strati un muro non entra nel corpo di quello che incontra: la sua campitura li coprirebbe
    const corpo = strati ? [tplFinoA(q[1], q[0], m.capi[0].unito ? [] : altri), tplFinoA(q[0], q[1], m.capi[1].unito ? [] : altri), tplFinoA(q[3], q[2], m.capi[1].unito ? [] : altri), tplFinoA(q[2], q[3], m.capi[0].unito ? [] : altri)] : q;
    pieni.push(corpo);
    prim.push({ p: 'linea', chiusa: true, riempi: 'campitura', tipoLinea: 'nessuna', punti: corpo });
    bordo(q[0], q[1], pPer(m.n, -1)); bordo(q[3], q[2], m.n);
    if (s0 > EDIL_TOLL) prim.push({ p: 'linea', punti: [q[0], q[3]] }); else if (!m.capi[0].unito) bordo(q[0], q[3], pPer(m.dir, -1));
    if (s1 < m.L - EDIL_TOLL) prim.push({ p: 'linea', punti: [q[1], q[2]] }); else if (!m.capi[1].unito) bordo(q[1], q[2], m.dir);
  }
  if (doc && o.tipologia) prim.push(...tplMuroSegni(doc, o, pieni, scala));   // gli strati, a 1:50 e più vicino: 37-tipologie.js
  return prim;
}

// Un'apertura che ha perso il suo muro, o che non ci sta più dentro, si vede tratteggiata e tenue: va rimessa a posto.
const edilSegnala = (prim, si) => si ? prim.map(x => ({ ...x, tipoLinea: 'tratteggiata', tenue: true })) : prim;

// Porte e finestre cambiano definizione con la scala (i livelli sono quelli di libLivello, 37-libreria.js):
//   20   telaio, coprifili, anta con il suo spessore, cerniera, maniglia, vetro doppio       50   anta con lo spessore, due linee di vetro
//   100  anta e arco; una linea di vetro       200   segno semplice: l'anta aperta a 45 gradi, senza arco; una linea per la finestra
//   da 500 in su non si disegnano, e il muro è una fascia piena senza vani
const EDIL_TELAIO = { largo: 0.04, coprifilo: 0.07, sporge: 0.012, anta: 0.045, vetro: 0.012 };
// edilLocale(origine, lungo, fuori) -> una funzione che porta [lungo, fuori] nel disegno; edilRett: un rettangolo in quelle misure
const edilLocale = (p, u, n) => (a, b) => [p[0] + u[0] * a + n[0] * b, p[1] + u[1] * a + n[1] * b];
const edilRett = (q, a1, b1, a2, b2) => ({ p: 'linea', chiusa: true, punti: [q(a1, b1), q(a2, b1), q(a2, b2), q(a1, b2)] });
// il telaio fisso ai due capi del vano, con i coprifili sulle due facce del muro
const edilTelaio = (q, L, t) => [0, 1].flatMap(k => { const { largo, coprifilo, sporge } = EDIL_TELAIO, x = k ? L : 0, v = k ? -1 : 1;
  return [edilRett(q, x, -t / 2, x + v * largo, t / 2), edilRett(q, x + v * largo * 0.6, t / 2, x - v * (coprifilo - largo * 0.6), t / 2 + sporge), edilRett(q, x + v * largo * 0.6, -t / 2 - sporge, x - v * (coprifilo - largo * 0.6), -t / 2)]; });

function edilFinestraPrimitive(o, doc, scala = doc ? doc.scala : 100) {
  const ospite = edilOspite(doc, o), livello = libLivello(scala), u = pPolare([0, 0], 1, o.angolo), n = [-u[1], u[0]], t = o.spessore, L = o.larghezza;
  if (livello >= 500) return [];
  const p0 = o.pos, p1 = pSomma(p0, pPer(u, L)), su = d => p => pSomma(p, pPer(n, d)), q = edilLocale(p0, u, n), segnala = !!o.muro && !ospite.dentro;
  if (livello === 200) return edilSegnala([{ p: 'linea', punti: [p0, p1] }, { p: 'linea', punti: [p0, p1].map(su(t / 2)) }, { p: 'linea', punti: [p0, p1].map(su(-t / 2)) }], segnala);
  const prim = [{ p: 'linea', chiusa: true, punti: [su(-t / 2)(p0), su(-t / 2)(p1), su(t / 2)(p1), su(t / 2)(p0)] }];
  if (livello === 100) prim.push({ p: 'linea', punti: [p0, p1] });
  else if (livello === 50) prim.push({ p: 'linea', punti: [p0, p1].map(su(0.02)) }, { p: 'linea', punti: [p0, p1].map(su(-0.02)) });
  else {   // telaio fisso, ante con i loro montanti e vetro doppio: un'anta fino a 0,90, due fino a 2,40, poi una ogni 1,20
    const f = 0.05, m = 0.055, s = 0.035, v = EDIL_TELAIO.vetro / 2, ante = L <= 0.9 ? 1 : L <= 2.4 ? 2 : Math.ceil(L / 1.2), larga = (L - 2 * f) / ante;
    prim.push(edilRett(q, 0, -s, f, s), edilRett(q, L - f, -s, L, s));
    for (let i = 0; i < ante; i++) {
      const x = f + larga * i;
      prim.push(edilRett(q, x, -s, x + m, s), edilRett(q, x + larga - m, -s, x + larga, s), { p: 'linea', punti: [q(x + m, v), q(x + larga - m, v)] }, { p: 'linea', punti: [q(x + m, -v), q(x + larga - m, -v)] },
        { p: 'linea', punti: [q(x + m, s), q(x + larga - m, s)], tenue: true }, { p: 'linea', punti: [q(x + m, -s), q(x + larga - m, -s)], tenue: true });
    }
  }
  return edilSegnala(prim, segnala);
}

tipoOggetto({
  nome: 'muro', titolo: 'Muro',
  campi: { da: { tipo: 'punto', titolo: 'Da' }, a: { tipo: 'punto', titolo: 'A' }, spessore: { tipo: 'lunghezza', titolo: 'Spessore', predefinito: 0.3 },
    filo: { tipo: 'scelta', titolo: 'Filo', valori: ['asse', 'sinistra', 'destra'], predefinito: 'asse' }, arco: { tipo: 'numero', titolo: 'Curva', facoltativo: true }, altezza: { tipo: 'verticale', titolo: 'Altezza', facoltativo: true },
    tipologia: { tipo: 'tipologia', titolo: 'Tipologia', facoltativo: true, mostra: (o, doc) => tplDetta(doc, o) }, rovescio: { tipo: 'booleano', titolo: 'Strati rovesciati', facoltativo: true } },
  dipende: ['scala', 'muri', 'lucidi'], tocca: 'muri', primitive: (o, doc) => edilMuroPrimitive(o, doc),
  misure: o => { const m = edilMuro(o); return [{ titolo: 'Lunghezza', valore: m.L, unita: 'm' }, m.curva ? { titolo: 'Raggio', valore: m.curva.r, unita: 'm' } : { titolo: 'Angolo', valore: pAngolo(o.da, o.a), unita: '°' }]; },
  agganci: o => { const m = edilMuro(o); return [{ tipo: 'estremo', p: o.da }, { tipo: 'estremo', p: o.a }, { tipo: 'medio', p: edilPunto(m, m.L / 2, 0) }, ...(m.curva ? [{ tipo: 'centro', p: m.curva.c }] : [])]; },
  dopoSpecchio: o => ({ filo: { asse: 'asse', sinistra: 'destra', destra: 'sinistra' }[o.filo], ...(o.arco ? { arco: -o.arco } : {}), ...(o.tipologia ? { rovescio: !o.rovescio } : {}) })
});
tipoOggetto({
  nome: 'porta', titolo: 'Porta',
  campi: { pos: { tipo: 'punto', titolo: 'Cardine' }, larghezza: { tipo: 'lunghezza', titolo: 'Larghezza', predefinito: 0.8 }, angolo: { tipo: 'angolo', titolo: 'Angolo', predefinito: 0 },
    mano: { tipo: 'scelta', titolo: 'Mano', valori: ['sx', 'dx'], predefinito: 'sx' }, verso: { tipo: 'numero', titolo: 'Verso', predefinito: 1 },
    anta: { tipo: 'scelta', titolo: 'Anta', valori: EDIL_ANTE, predefinito: 'battente' }, vetrata: { tipo: 'booleano', titolo: 'Vetrata', facoltativo: true }, altezza: { tipo: 'verticale', titolo: 'Altezza', facoltativo: true }, tipologia: { tipo: 'tipologia', titolo: 'Tipologia', facoltativo: true, mostra: (o, doc) => tplDetta(doc, o) }, muro: { tipo: 'rif', titolo: 'Muro', predefinito: null } },
  dipende: ['scala', 'muri'], tocca: 'muri', primitive: (o, doc) => edilPortaPrimitive(o, doc),
  agganci: o => { const [a, b] = edilEstremi(o); return [{ tipo: 'inserimento', p: a }, { tipo: 'estremo', p: b }, { tipo: 'medio', p: pMedio(a, b) }]; },
  dopoSpecchio: o => ({ verso: o.verso < 0 ? 1 : -1 })
});
tipoOggetto({
  nome: 'finestra', titolo: 'Finestra',
  campi: { pos: { tipo: 'punto', titolo: 'Inizio' }, larghezza: { tipo: 'lunghezza', titolo: 'Larghezza', predefinito: 1.2 }, angolo: { tipo: 'angolo', titolo: 'Angolo', predefinito: 0 },
    spessore: { tipo: 'lunghezza', titolo: 'Spessore', predefinito: 0.3 }, altezza: { tipo: 'verticale', titolo: 'Altezza', facoltativo: true }, davanzale: { tipo: 'verticale', titolo: 'Davanzale', facoltativo: true, zero: true }, tipologia: { tipo: 'tipologia', titolo: 'Tipologia', facoltativo: true, mostra: (o, doc) => tplDetta(doc, o) }, muro: { tipo: 'rif', titolo: 'Muro', predefinito: null } },
  dipende: ['scala', 'muri'], tocca: 'muri', primitive: (o, doc) => edilFinestraPrimitive(o, doc),
  agganci: o => { const [a, b] = edilEstremi(o); return [{ tipo: 'inserimento', p: a }, { tipo: 'estremo', p: b }, { tipo: 'medio', p: pMedio(a, b) }]; }
});

// ---------- cercare i muri ----------

// edilMuroVicino(doc, punto, tolleranza) -> il muro il cui corpo è più vicino al punto, entro la tolleranza; oppure null
function edilMuroVicino(doc, p, tolleranza = 0.5) {
  let scelto = null, minima = tolleranza;
  for (const m of edilQuadro(doc).muri) {
    if (!lucidoUsabile(doc, m.o, true)) continue;
    const d = primDistanza({ p: 'linea', chiusa: true, riempi: 'pieno', punti: m.poligono }, p);
    if (d <= minima) { minima = d; scelto = m; }
  }
  return scelto;
}
// edilAggancioMuro(doc, punto, tolleranza, sporge) -> { pos, angolo, muro }: il punto più vicino su una faccia di un muro e l'angolo
// con cui un blocco "da parete" ci si appoggia (il suo asse Y esce dal muro); oppure null.
// sporge: [a sinistra, a destra], quanto è largo ciò che si appoggia ai due lati del punto: così negli angoli si ferma a filo
function edilAggancioMuro(doc, p, tolleranza = 0.5, sporge = null) {
  let scelto = null, minima = tolleranza;
  for (const x of edilFacce(doc, p)) if (x.dista <= minima) { minima = x.dista; scelto = x; }
  return scelto && { pos: sporge ? edilAFilo(doc, scelto, sporge) : scelto.pos, angolo: scelto.angolo, muro: scelto.muro };
}
// edilFacce(doc, punto) -> per ogni muro che si vede, la faccia dalla parte del punto: { pos, angolo, muro, lato, dista, s }; s: dove cade il punto lungo il muro, anche oltre i suoi capi
const edilFacce = (doc, p) => edilQuadro(doc).muri.filter(m => lucidoUsabile(doc, m.o, true)).map(m => {
  const [s, d] = edilLungo(m, p), lato = d >= m.c ? 'hi' : 'lo', lungo = Math.max(0, Math.min(m.L, s)), pos = edilPunto(m, lungo, m[lato]);
  return { pos, angolo: aNorma(edilAngoloIn(m, lungo) + (lato === 'hi' ? 0 : 180)), muro: m.id, lato, dista: pDist(p, pos), s };
});
// edilAFilo(doc, faccia, [sinistra, destra]) -> il punto sulla faccia spostato quanto basta perché il pezzo non entri nei muri e nei pilastri
// che la interrompono: l'angolo della stanza, un tramezzo, un pilastro. Se fra due ostacoli non ci sta, il punto resta dov'era
function edilAFilo(doc, { pos, muro, lato, s }, [sinistra, destra]) {
  const quadro = edilQuadro(doc), m = quadro.perId.get(muro);
  if (m.curva) return pos;
  const alto = lato === 'hi', fuori = p => (edilLungo(m, p)[1] - m[lato]) * (alto ? 1 : -1), [prima, dopo] = alto ? [sinistra, destra] : [destra, sinistra];   // sulla faccia di sotto il pezzo guarda dall'altra parte
  const ostacoli = quadro.presso(rqAllarga(m.rq, 0.1)).filter(x => x !== m && lucidoUsabile(doc, x.o, true)).map(x => mdlTaglia(mdlTaglia(x.poligono, p => fuori(p) - 0.01), p => 0.05 - fuori(p))).filter(P => P.length > 2).map(P => P.map(p => edilLungo(m, p)[0])).map(v => [Math.min(...v), Math.max(...v)]).sort((a, b) => a[0] - b[0]);
  const liberi = []; let da = -Infinity;
  for (const [a, b] of ostacoli) { if (a > da) liberi.push([da, a]); da = Math.max(da, b); }
  liberi.push([da, Infinity]);
  const lontano = ([a, b]) => Math.max(a - s, s - b, 0), [a, b] = liberi.reduce((x, y) => (lontano(y) < lontano(x) ? y : x)), qui = edilLungo(m, pos)[0];
  return b - a < prima + dopo - 1e-6 ? pos : edilPunto(m, Math.max(a + prima, Math.min(b - dopo, qui)), m[lato]);
}

// ---------- pezzi da parete ----------
// Il lato da muro di un pezzo è il suo asse X: chi lo ha (muro: true) in un edificio sta sempre contro una parete, a qualsiasi distanza
// sia il cursore. Letti, divani e scrivanie, che stanno anche in mezzo a una stanza, e i pezzi di fuori si appoggiano solo se il muro è vicino.
const EDIL_VICINO = 0.5;
const EDIL_ANCHE_LIBERI = ['letto', 'letto-di-cura', 'divano', 'scrivania', 'CULLA', 'LETTINO-BAMBINO', 'LETTO-A-CASTELLO', 'LETTO-ESTRAIBILE', 'SCRIVANIA-ACCESSIBILE'];
const edilEntro = b => (['urbano', 'esterni'].includes(b.categoria) || EDIL_ANCHE_LIBERI.includes(b.famiglia) || EDIL_ANCHE_LIBERI.includes(b.nome) ? EDIL_VICINO : Infinity);
// edilSporge(pezzi, perno, verso) -> [a sinistra, a destra] del perno, lungo una parete con l'angolo "verso". pezzi: [{ b: blocco, pos, angolo, scala }].
// I simboli hanno una misura sulla carta, non nell'edificio: contano come un punto
function edilSporge(pezzi, perno, verso) {
  const v = pezzi.flatMap(({ b, pos, angolo, scala = 1 }) => { const [w, h] = b.simbolo ? [0, 0] : b.misure.map(x => x * scala); return [[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]].map(([x, y]) => edilScalare(pMeno(pSomma(pos, pSomma(pPolare([0, 0], x, angolo), pPolare([0, 0], y, angolo + 90))), perno), pPolare([0, 0], 1, verso))); });
  return [Math.max(0, -Math.min(...v)), Math.max(0, ...v)];
}
// edilAttacco(doc, oggetto) -> { muro, lato, giro } se è un pezzo da parete appoggiato a un muro, altrimenti null. giro: quanto è girato rispetto alla parete
function edilAttacco(doc, o) {
  const b = o.tipo === 'inserimento' && libDi(doc, o.blocco);
  if (!b || !b.muro) return null;
  const storto = x => { const g = aNorma(o.angolo - x.angolo); return Math.min(g, 360 - g); };   // in un angolo della stanza il suo muro è quello a cui dà le spalle
  const suoi = edilFacce(doc, o.pos).filter(x => x.dista < 0.02).sort((x, y) => storto(x) - storto(y));
  return suoi.length ? { muro: suoi[0].muro, lato: suoi[0].lato, angolo: suoi[0].angolo, giro: aNorma(o.angolo - suoi[0].angolo), entro: edilEntro(b), b } : null;
}
// edilLungoParete(doc, oggetti, da, a) -> la matrice che porta i pezzi da un punto a un altro restando contro un muro, il più vicino all'arrivo;
// null se non sono tutti sulla stessa parete, o se non c'è un muro. Una fila di pezzi resta in fila: conta quello preso, il più vicino a "da"
function edilLungoParete(doc, oggetti, da, a) {
  const attacchi = oggetti.map(o => edilAttacco(doc, o)), primo = attacchi[0];
  if (!primo || attacchi.some(x => !x || x.muro !== primo.muro || x.lato !== primo.lato)) return null;
  const i = oggetti.reduce((m, o, k) => (pDist(o.pos, da) < pDist(oggetti[m].pos, da) ? k : m), 0), o = oggetti[i];
  const sporge = edilSporge(oggetti.map((x, k) => ({ ...x, b: attacchi[k].b })), o.pos, attacchi[i].angolo), posto = edilAggancioMuro(doc, pSomma(o.pos, pMeno(a, da)), attacchi[i].entro, sporge);
  return posto && matComponi(matTrasla(-o.pos[0], -o.pos[1]), matRuota(posto.angolo + attacchi[i].giro - o.angolo), matTrasla(...posto.pos));
}

// ---------- vani ----------
// edilVani(doc) -> i vani chiusi dai muri, ognuno con nome, superficie netta, perimetro, dimensioni, contorno netto, centro, muri, pareti e aperture.
// Di un vano che ha il suo oggetto (37-modello-elementi.js) "vano" ne è l'id.
// Come li trova: le mezzerie dei muri, allungate di poco, si tagliano a vicenda e formano una rete; ogni maglia chiusa è un vano.
// Il contorno netto è fatto dalle facce dei muri che guardano dentro. Il nome è il testo scritto dentro il vano, se c'è; altrimenti "Vano 1", "Vano 2".
const EDIL_LATI = ['est', 'nord', 'ovest', 'sud'];
// edilMaglie(doc, buono) -> gli stessi vani senza nome; buono(oggetto) dice quali muri e pilastri contano.
// Con fuori: true dà invece i contorni esterni delle costruzioni, dalle facce dei muri che guardano fuori
function edilMaglie(doc, buono = o => lucidoUsabile(doc, o, true), fuori = false) {
  const veri = edilQuadro(doc).muri.filter(m => buono(m.o)), muri = veri.flatMap(edilSpicchi);
  if (muri.length < 3) return [];
  const allunga = Math.max(...muri.map(m => m.t)) / 2 + 0.02;
  // gli spicchi di un muro curvo si toccano nei loro vertici e si allungano solo ai due capi del muro
  const assi = muri.map(m => {
    const [a, b] = m.asse || [edilPunto(m, 0, m.c), edilPunto(m, m.L, m.c)], prima = !(m.pezzo > 0), dopo = !m.intero || m.ultimo, fuori = pPer(m.dir, allunga);
    const inizio = prima ? pMeno(a, fuori) : a, fine = dopo ? pSomma(b, fuori) : b;
    return { m, a: inizio, b: fine, rq: rqAllarga(rqDaPunti([inizio, fine]), 0.02), tagli: [...(prima ? [] : [a]), ...(dopo ? [] : [b])] };
  });
  const nodi = [], nodo = p => { let i = nodi.findIndex(q => pUguali(q, p, 0.002)); if (i < 0) { i = nodi.length; nodi.push(p); } return i; };
  for (let i = 0; i < assi.length; i++) for (let j = i + 1; j < assi.length; j++) {
    const A = assi[i], B = assi[j];
    if (!rqSiToccano(A.rq, B.rq) || (A.m.intero && A.m.intero === B.m.intero)) continue;
    const p = segIncrocio(A.a, A.b, B.a, B.b);
    if (p) { A.tagli.push(p); B.tagli.push(p); continue; }
    if (Math.abs(edilVettore(A.m.dir, B.m.dir)) > 1e-6) continue;
    // due muri sulla stessa retta che si toccano in testa: il nodo è il capo dell'uno che cade nell'altro
    for (const [X, Y] of [[A, B], [B, A]]) for (const s of [0, Y.m.L]) {
      const capo = edilPunto(Y.m, s, Y.m.c), [lungo, fuori] = edilLungo(X.m, capo);
      if (Math.abs(fuori - X.m.c) < 0.002 && lungo > -0.01 && lungo < X.m.L + 0.01) { X.tagli.push(capo); Y.tagli.push(capo); }
    }
  }
  // lati della rete, senza doppioni
  const lati = new Map();
  for (const A of assi) {
    const fila = [...new Set(A.tagli.map(nodo))].sort((x, y) => edilScalare(pMeno(nodi[x], A.a), A.m.dir) - edilScalare(pMeno(nodi[y], A.a), A.m.dir));
    for (let i = 0; i + 1 < fila.length; i++) { const chiave = Math.min(fila[i], fila[i + 1]) + '-' + Math.max(fila[i], fila[i + 1]); if (!lati.has(chiave)) lati.set(chiave, { u: fila[i], v: fila[i + 1], m: A.m }); }
  }
  // via i rami che non chiudono nulla
  for (let tolto = true; tolto;) {
    tolto = false;
    const grado = new Map();
    for (const l of lati.values()) { grado.set(l.u, (grado.get(l.u) || 0) + 1); grado.set(l.v, (grado.get(l.v) || 0) + 1); }
    for (const [chiave, l] of lati) if (grado.get(l.u) < 2 || grado.get(l.v) < 2) { lati.delete(chiave); tolto = true; }
  }
  // le maglie: da ogni lato, in ognuno dei due versi, si gira sempre dalla stessa parte finché si torna al punto di partenza
  const uscite = new Map();
  for (const l of lati.values()) for (const [u, v] of [[l.u, l.v], [l.v, l.u]]) { if (!uscite.has(u)) uscite.set(u, []); uscite.get(u).push({ u, v, m: l.m, ang: pAngolo(nodi[u], nodi[v]) }); }
  for (const elenco of uscite.values()) elenco.sort((a, b) => a.ang - b.ang);
  const visti = new Set(), maglie = [];
  for (const elenco of uscite.values()) for (const primo of elenco) {
    if (visti.has(primo.u + '>' + primo.v)) continue;
    const giro = [];
    let e = primo;
    for (let passi = 0; passi < 10000 && !visti.has(e.u + '>' + e.v); passi++) {
      visti.add(e.u + '>' + e.v); giro.push(e);
      const da = uscite.get(e.v), gemello = da.findIndex(x => x.v === e.u);
      e = da[(gemello - 1 + da.length) % da.length];
    }
    let area = 0;   // le aree si contano dal primo punto, non dall'origine: valgono anche con coordinate di milioni di metri
    for (const x of giro) area += edilVettore(pMeno(nodi[x.u], nodi[giro[0].u]), pMeno(nodi[x.v], nodi[giro[0].u]));
    if ((fuori ? -area : area) / 2 > 0.01) maglie.push(giro);   // le maglie interne girano in senso antiorario; quella di fuori no
  }
  return maglie.map(giro => edilVanoDaMaglia(doc, giro, nodi, buono)).filter(Boolean);
}
function edilVani(doc) {
  const vani = edilMaglie(doc);
  if (!vani.length) return [];
  // i nomi: l'oggetto vano, poi il testo scritto dentro, altrimenti un numero, dall'alto in basso e da sinistra a destra
  const nomi = doc.oggetti.filter(o => o.tipo === 'vano' && o.nome.trim() && lucidoUsabile(doc, o, true)), testi = doc.oggetti.filter(o => o.tipo === 'testo' && lucidoUsabile(doc, o, true) && !/m²\s*$/.test(o.testo) && o.testo.trim());
  vani.sort((a, b) => Math.round((b.centro[1] - a.centro[1]) * 2) || a.centro[0] - b.centro[0]);
  // il numero è il posto fra tutti i vani: dare un nome a uno non rinumera gli altri. Un numero già scritto in un altro vano si salta
  const usati = new Set(), scritti = new Set();
  for (const v of vani) {
    const suo = nomi.find(o => !usati.has(o.id) && poligonoContiene(v.contorno, o.pos));
    if (suo) { usati.add(suo.id); v.nome = suo.nome.trim(); v.etichetta = v.vano = suo.id; v.superficieScritta = true; scritti.add(v.nome.toLowerCase()); continue; }
    const dentro = testi.find(o => !usati.has(o.id) && poligonoContiene(v.contorno, o.pos));
    if (dentro) { usati.add(dentro.id); v.nome = dentro.testo.trim(); v.etichetta = dentro.id; scritti.add(v.nome.toLowerCase()); }
    v.superficieScritta = doc.oggetti.some(o => o.tipo === 'testo' && /m²\s*$/.test(o.testo) && poligonoContiene(v.contorno, o.pos));
  }
  vani.forEach((v, i) => {
    if (v.nome) return;
    let n = i + 1;
    if (scritti.has('vano ' + n)) for (n = vani.length + 1; scritti.has('vano ' + n);) n++;
    v.nome = 'Vano ' + n; scritti.add('vano ' + n);
  });
  return vani;
}
function edilVanoDaMaglia(doc, giro, nodi, buono) {
  // una retta per ogni muro del giro: la faccia che guarda dentro (il vano sta a sinistra di chi percorre il giro)
  const rette = [];
  for (const e of giro) {
    const concorde = edilScalare(pMeno(nodi[e.v], nodi[e.u]), e.m.dir) > 0, fuori = concorde ? e.m.hi : e.m.lo, ultima = rette[rette.length - 1];
    if (ultima && ultima.m === e.m) { ultima.fine = e.v; continue; }
    rette.push({ m: e.m, a: edilPunto(e.m, 0, fuori), b: edilPunto(e.m, 1, fuori), fine: e.v, verso: concorde ? 1 : -1 });
  }
  if (rette.length > 1 && rette[0].m === rette[rette.length - 1].m) rette[0] = { ...rette.pop(), fine: rette[0].fine };
  if (rette.length < 3) return null;
  if (rette.some(r => r.m.intero)) edilCunei(rette);
  const contorno = [], pareti = [];
  rette.forEach((r, i) => {
    if (r.cuneo) { r.spigoli = [r.cuneo]; return; }
    const dopo = rette[(i + 1) % rette.length], incrocio = segIncrocio(r.a, r.b, dopo.a, dopo.b, true);
    // due facce quasi in fila (un muro curvo che continua un dritto) si incrociano chissà dove: lo spigolo sta di fronte al nodo, oppure lì c'è
    // uno scalino, se i due muri hanno le facce a distanza diversa. Gli spicchi dello stesso muro curvo invece si incrociano sempre bene.
    const spicchi = r.m.intero && r.m.intero === dopo.m.intero, fila = !spicchi && Math.abs(edilVettore(r.m.dir, dopo.m.dir)) < 0.06 && (r.m.intero || dopo.m.intero);
    if (incrocio && !fila) { r.spigoli = [incrocio]; return; }
    const intero = r.m.intero || dopo.m.intero, capi = intero ? [0, intero.L].map(s => edilPunto(intero, s, intero.c)) : [nodi[r.fine]], nodo = capi.reduce((x, y) => (pDist(y, nodi[r.fine]) < pDist(x, nodi[r.fine]) ? y : x));
    const piedi = [r, dopo].map(x => { const d = pMeno(x.b, x.a); return pSomma(x.a, pPer(d, edilScalare(pMeno(nodo, x.a), d))); });
    r.spigoli = pDist(...piedi) > 0.01 ? piedi : [piedi[r.m.intero ? 1 : 0]];
  });
  rette.forEach((r, i) => {
    const prima = rette[(i - 1 + rette.length) % rette.length], da = prima.spigoli[prima.spigoli.length - 1], a = r.spigoli[0];
    for (const p of r.spigoli) if (!contorno.length || !pUguali(contorno[contorno.length - 1], p, EDIL_TOLL)) contorno.push(p.map(edilTondo));
    const fuori = aNorma(pAngolo(da, a) - 90), sa = edilLungo(r.m, da)[0], sb = edilLungo(r.m, a)[0];
    if (pDist(da, a) > EDIL_TOLL) pareti.push({ ...(r.m.intero ? { intero: r.m.intero, pezzo: r.m.pezzo } : {}), muro: r.m.id, lato: EDIL_LATI[Math.round(fuori / 90) % 4], da: da.map(edilTondo), a: a.map(edilTondo), lunghezza: edilTondo(pDist(da, a)),
      aperture: r.m.vani.filter(v => v.s1 > Math.min(sa, sb) && v.s0 < Math.max(sa, sb)).map(v => v.id) });
  });
  if (contorno.length > 1 && pUguali(contorno[0], contorno[contorno.length - 1], EDIL_TOLL)) contorno.pop();
  // via i punti in mezzo a un lato dritto (due muri in fila con la stessa faccia)
  for (let i = contorno.length - 1; i >= 0 && contorno.length > 3; i--) { const prima = contorno[(i - 1 + contorno.length) % contorno.length], dopo = contorno[(i + 1) % contorno.length]; if (Math.abs(edilVettore(pMeno(contorno[i], prima), pMeno(dopo, contorno[i]))) < 1e-9) contorno.splice(i, 1); }
  if (contorno.length < 3) return null;
  let doppia = 0, cx = 0, cy = 0, perimetro = 0;
  contorno.forEach((v, i) => { const p = pMeno(v, contorno[0]), q = pMeno(contorno[(i + 1) % contorno.length], contorno[0]), k = edilVettore(p, q); doppia += k; cx += (p[0] + q[0]) * k; cy += (p[1] + q[1]) * k; perimetro += pDist(p, q); });
  if (!(Math.abs(doppia) / 2 > 0.01)) return null;
  const dentro = edilPilastriDentro(doc, contorno, buono), unite = edilPareteUnite(pareti);
  const rq = rqDaPunti(contorno), retto = contorno.length === 4 && contorno.every((p, i) => Math.abs(edilScalare(pMeno(contorno[(i + 1) % 4], p), pMeno(contorno[(i + 3) % 4], p))) < 1e-6);
  let centro = pSomma(contorno[0], [cx / (3 * doppia), cy / (3 * doppia)]);
  if (!poligonoContiene(contorno, centro)) {   // un vano a L: il baricentro può cadere fuori; si prende il punto interno più lontano dai bordi
    let migliore = -1;
    for (let i = 1; i < 12; i++) for (let j = 1; j < 12; j++) {
      const p = [rq.x1 + (rq.x2 - rq.x1) * i / 12, rq.y1 + (rq.y2 - rq.y1) * j / 12];
      if (!poligonoContiene(contorno, p)) continue;
      const d = primDistanza({ p: 'linea', chiusa: true, punti: contorno }, p);
      if (d > migliore) { migliore = d; centro = p; }
    }
  }
  const dritto = Math.abs((rq.x2 - rq.x1) * (rq.y2 - rq.y1) - doppia / 2) < 1e-6;   // un rettangolo con i lati lungo gli assi: larghezza lungo X, poi profondità lungo Y
  const dimensioni = retto && !dritto ? [pDist(contorno[0], contorno[1]), pDist(contorno[1], contorno[2])] : [rq.x2 - rq.x1, rq.y2 - rq.y1];
  return { nome: '', area: doppia / 2 - dentro.area, perimetro, rettangolare: retto, dimensioni: dimensioni.map(edilTondo), centro: centro.map(edilTondo), contorno, muri: [...new Set(rette.map(r => r.m.id))], pilastri: dentro.ids, pareti: unite,
    aperture: [...new Set(pareti.flatMap(p => p.aperture))] };
}
// edilVanoDi(doc, 'camera 1') -> il vano con quel nome; lancia un errore che elenca i nomi che ci sono
function edilVanoDi(doc, nome) {
  const vani = edilVani(doc), cercato = String(nome).trim().toLowerCase(), trovato = vani.find(v => v.nome.toLowerCase() === cercato);
  if (!trovato) throw erroreUtente(vani.length ? 'Il vano ' + nome + ' non c\'è. Vani del disegno: ' + vani.map(v => v.nome).join(', ') : 'Nel disegno non ci sono vani chiusi da muri');
  return trovato;
}
// edilVanoTesto(vano) -> "Camera 1: 12,34 m² (3,20 x 3,86 m)"
const edilVanoTesto = v => v.nome + ': ' + misura(v.area) + ' m² (' + (v.rettangolare ? '' : 'ingombro ') + misura(v.dimensioni[0]) + ' x ' + misura(v.dimensioni[1]) + ' m)';

// ---------- le aperture seguono il loro muro ----------
// edilSegueCurva: un muro curvo cambiato, o un muro dritto diventato curvo. Se l'arco è lo stesso le aperture restano dove sono; se il muro è
// diventato più lungo o più corto restano alla stessa parte della lunghezza, e girano con lui.
function edilSegueCurva(vecchio, nuovo, o, metti) {
  const [sa, sb] = edilEstremi(o).map(p => edilLungo(vecchio, p)[0]), avanti = sb >= sa ? 1 : -1, luce = edilLuce(nuovo, o.larghezza), v = vecchio.curva, n = nuovo.curva;
  const stesso = v && n && v.g === n.g && Math.abs(v.r - n.r) < EDIL_TOLL && pUguali(v.c, n.c, EDIL_TOLL), centro = stesso ? edilLungo(nuovo, pMedio(...edilEstremi(o)))[0] : (sa + sb) / 2 * nuovo.L / vecchio.L;
  metti(o, { ...edilMessa(nuovo, o, centro - avanti * luce / 2, avanti), ...(o.tipo === 'finestra' && Math.abs(o.spessore - vecchio.t) < EDIL_TOLL ? { spessore: nuovo.t } : {}) });
}
// edilSegui(registro, di): da ora, quando un passo sposta o cambia un muro, porte e finestre che ospita lo seguono nello stesso passo
// (un solo Annulla riporta tutto com'era); quando un muro viene tolto, le aperture rimaste senza muro vengono segnalate con di(testo).
// Chi apre un disegno lo chiama una volta sul suo registro; le proposte aperte su quel registro vengono seguite da sole.
const EDIL_SEGUITI = new WeakSet();
function edilSegui(registro, di = () => {}) {
  if (EDIL_SEGUITI.has(registro)) return;
  EDIL_SEGUITI.add(registro);
  registro.ascolta(e => {
    if (e.tipo === 'proposta') { if (e.proposta && e.proposta.stato === 'aperta') edilSegui(e.proposta.registro, di); return; }
    if (e.tipo === 'passo' && edilDopoPasso(registro.doc, e.passo, di)) registro.avvisa({ tipo: 'vivo' });
  });
}
// edilDopoPasso(doc, passo, di) -> true se ha aggiunto operazioni al passo
function edilDopoPasso(doc, passo, di) {
  const toccati = new Set(), prima = new Map(), tolti = new Set(), mosse = new Set();
  passo.ops.forEach((op, i) => {
    if (op.su !== 'oggetti') return;
    const id = op.fa === 'aggiungi' ? op.voce.id : op.id, inversa = passo.inverse[passo.inverse.length - 1 - i];
    toccati.add(id);
    if (op.fa === 'togli' && inversa && inversa.voce && inversa.voce.tipo === 'muro') tolti.add(id);
    if (op.fa === 'aggiungi') tolti.delete(id);
    if (op.fa === 'cambia' && inversa && ['pos', 'larghezza', 'angolo'].some(k => k in inversa.campi)) mosse.add(id);
    if (op.fa === 'cambia' && inversa) { const v = prima.get(id) || {}; for (const k of ['da', 'a', 'spessore', 'filo', 'arco']) if (k in inversa.campi && !(k in v)) v[k] = inversa.campi[k]; prima.set(id, v); }
  });
  let aggiunte = 0, ferme = 0;
  const metti = (o, cambi) => {
    if (pUguali(cambi.pos, o.pos) && Math.abs(cambi.angolo - o.angolo) < 1e-9 && (cambi.spessore === undefined || cambi.spessore === o.spessore)) return;
    const l = docLucido(doc, o.lucido);
    if (l && l.bloccato) { ferme++; return; }
    const op = { su: 'oggetti', fa: 'cambia', id: o.id, campi: cambi };
    passo.inverse.unshift(opApplica(doc, op)); passo.ops.push(op); aggiunte++;
  };
  for (const [id, campi] of prima) {
    const ora = docOggetto(doc, id);
    if (!ora || ora.tipo !== 'muro' || !Object.keys(campi).length) continue;
    const vecchio = edilMuro({ ...ora, ...campi }), nuovo = edilMuro(ora), giro = nuovo.ang - vecchio.ang;
    for (const o of doc.oggetti.filter(x => EDIL_APERTURE.includes(x.tipo) && x.muro === id && !toccati.has(x.id))) {
      if (!edilVano(o, vecchio)) continue;   // era già fuori posto: non la si sposta alla cieca
      // un muro allungato o accorciato sulla sua retta non porta via le aperture: restano dove sono
      const stessaRetta = edilScalare(vecchio.dir, nuovo.dir) > 1 - 1e-9 && Math.abs(edilLungo(vecchio, nuovo.da)[1]) < EDIL_TOLL;
      if (vecchio.curva || nuovo.curva) { edilSegueCurva(vecchio, nuovo, o, metti); continue; }
      const [s, d] = edilLungo(vecchio, o.pos), cambi = { pos: edilPunto(nuovo, stessaRetta ? edilLungo(nuovo, o.pos)[0] : s, nuovo.c + (d - vecchio.c)), angolo: aNorma(o.angolo + giro) };
      if (o.tipo === 'finestra' && Math.abs(o.spessore - vecchio.t) < EDIL_TOLL) cambi.spessore = nuovo.t;
      metti(o, cambi);
    }
  }
  // un'apertura spostata o allargata dentro un muro curvo gira quanto serve per restare sull'arco
  for (const id of mosse) {
    const o = docOggetto(doc, id), m = o && EDIL_APERTURE.includes(o.tipo) ? edilOspite(doc, o).muro : null;
    if (!m || !m.curva) continue;
    const [s, d] = edilLungo(m, o.pos);
    if (s > -0.01 && s < m.L + 0.01 && d > m.lo - 0.01 && d < m.hi + 0.01) metti(o, edilMessa(m, o, Math.max(0, Math.min(m.L, s))));
  }
  if (ferme) di(conta(ferme, 'apertura su un lucido bloccato non ha seguito il muro', 'aperture su lucidi bloccati non hanno seguito il muro'));
  const orfane = tolti.size ? doc.oggetti.filter(o => EDIL_APERTURE.includes(o.tipo) && tolti.has(o.muro)) : [];
  if (orfane.length) di(conta(orfane.length, 'apertura è rimasta senza muro', 'aperture sono rimaste senza muro') + ' (' + orfane.map(o => o.id).join(', ') + '): si vedono tratteggiate, vanno cancellate o rimesse in un muro');
  return aggiunte > 0;
}
