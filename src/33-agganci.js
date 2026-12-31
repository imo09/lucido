// AGGANCI AGLI OGGETTI: dato il punto del cursore, il punto notevole più vicino a cui portarlo. Motore, senza pagina:
// si prova con node (prove/disegno.test.mjs). Il collegamento con il mouse e il segno a schermo stanno in 63-agganci.js.
//   estremo, medio, centro, quadrante, inserimento    li dichiara ogni tipo di oggetto (tipoOggetto, campo agganci)
//   intersezione                                      dove due oggetti si incrociano (primIncroci)
//   perpendicolare                                    il piede della perpendicolare dal punto di partenza della richiesta
//   tangente                                          dove la linea che parte dal punto di partenza sfiora un cerchio o un arco
//   prolungamento                                     sulla retta di un segmento di riferimento, oltre i suoi estremi
//   parallela                                         sulla parallela a un segmento di riferimento, dal punto di partenza
//   vicino                                            il punto dell'oggetto più vicino al cursore
//   sottofondo                                        un punto di un disegno collegato o un vertice di un PDF (aggFonte, 36-riferimenti.js)

const AGG_TITOLI = { estremo: 'Estremo', medio: 'Medio', centro: 'Centro', quadrante: 'Quadrante', inserimento: 'Inserimento', intersezione: 'Intersezione', perpendicolare: 'Perpendicolare', tangente: 'Tangente', prolungamento: 'Prolungamento', parallela: 'Parallela', vicino: 'Vicino', sottofondo: 'Sottofondo' };
// A parità di distanza vince chi viene prima. Gli altri valgono solo se non c'è un punto notevole a portata, in quest'ordine:
// perpendicolare e tangente, prolungamento, parallela, vicino.
const AGG_ORDINE = ['intersezione', 'estremo', 'centro', 'medio', 'quadrante', 'inserimento', 'sottofondo'];
const AGG_MUTI = ['testo', 'quota', 'quota-angolare', 'quota-raggiale', 'tratteggio'];   // di questi contano solo i loro punti, non le linee con cui si disegnano
const AGG_SEMPLICI = ['linea', 'polilinea', 'cerchio', 'arco', ...AGG_MUTI];   // i tipi che dichiarano da soli tutti i loro punti

// aggFonte(fn): un'altra fonte di punti notevoli, oltre agli oggetti del disegno. fn(doc, p, tolleranza) -> [{ tipo, p }].
// La usa il modulo dei sottofondi (tipo 'sottofondo': punti dei disegni collegati e vertici dei PDF). A parità di distanza vince l'oggetto del disegno.
const AGG_FONTI = [];
function aggFonte(fn) { AGG_FONTI.push(fn); return fn; }

// aggDaPrimitive(primitive) -> estremi, medi e centri letti dal disegno di un oggetto composto (un blocco inserito, un muro)
function aggDaPrimitive(primitive) {
  const punti = [];
  for (const x of primitive) {
    if (x.p === 'cerchio') punti.push({ tipo: 'centro', p: x.c });
    else if (x.p === 'arco') punti.push({ tipo: 'centro', p: x.c }, { tipo: 'estremo', p: pPolare(x.c, x.r, x.da) }, { tipo: 'estremo', p: pPolare(x.c, x.r, x.a) });
    else if (primCurva(x)) for (const lato of primLati(x)) punti.push(...aggDaPrimitive([lato]));
    else if (x.p === 'linea') {
      const s = primSpezzata(x);
      for (let i = 0; i < s.length; i++) { punti.push({ tipo: 'estremo', p: s[i] }); if (i + 1 < s.length) punti.push({ tipo: 'medio', p: pMedio(s[i], s[i + 1]) }); }
    }
  }
  return punti;
}
// aggVicino(primitiva, p) -> il punto del segno più vicino a p
function aggVicino(x, p) {
  if (x.p === 'cerchio' || x.p === 'arco') {
    if (pUguali(p, x.c)) return pPolare(x.c, x.r, x.p === 'arco' ? x.da : 0);
    const ang = pAngolo(x.c, p);
    if (x.p === 'cerchio' || angoloNellArco(ang, x.da, x.a)) return pPolare(x.c, x.r, ang);
    const e1 = pPolare(x.c, x.r, x.da), e2 = pPolare(x.c, x.r, x.a);
    return pDist(p, e1) <= pDist(p, e2) ? e1 : e2;
  }
  if (primCurva(x)) return primLati(x).map(lato => aggVicino(lato, p)).reduce((a, b) => (pDist(b, p) < pDist(a, p) ? b : a));
  const s = primSpezzata(x);
  let meglio = s[0], minima = Infinity;
  for (let i = 0; i + 1 < s.length; i++) { const v = segVicino(p, s[i], s[i + 1]), d = pDist(p, v); if (d < minima) { minima = d; meglio = v; } }
  return meglio;
}
// aggPerpendicolari(primitiva, da) -> i punti del segno in cui arriva ad angolo retto una linea che parte da "da"
function aggPerpendicolari(x, da) {
  if (x.p === 'cerchio' || x.p === 'arco') {
    if (pUguali(da, x.c)) return [];
    const ang = pAngolo(x.c, da);
    return [ang, ang + 180].filter(a => x.p === 'cerchio' || angoloNellArco(aNorma(a), x.da, x.a)).map(a => pPolare(x.c, x.r, a));
  }
  if (primCurva(x)) return primLati(x).flatMap(lato => aggPerpendicolari(lato, da));
  const s = primSpezzata(x), piedi = [];
  for (let i = 0; i + 1 < s.length; i++) {
    const a = s[i], b = s[i + 1], lunga = pDist(a, b);
    if (lunga < EPS) continue;
    const f = ((da[0] - a[0]) * (b[0] - a[0]) + (da[1] - a[1]) * (b[1] - a[1])) / (lunga * lunga);
    if (f >= -1e-9 && f <= 1 + 1e-9) piedi.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
  }
  return piedi;
}
// aggTangenti(primitiva, da) -> i punti di un cerchio o di un arco in cui una linea che parte da "da" lo sfiora
function aggTangenti(x, da) {
  if (x.p !== 'cerchio' && x.p !== 'arco') return [];
  const d = pDist(x.c, da);
  if (d <= x.r + 1e-9) return [];
  const ang = pAngolo(x.c, da), mezzo = Math.acos(x.r / d) * 180 / Math.PI;
  return [ang + mezzo, ang - mezzo].filter(a => x.p === 'cerchio' || angoloNellArco(aNorma(a), x.da, x.a)).map(a => pPolare(x.c, x.r, a));
}
// aggSegmenti(doc, p, tolleranza) -> [{ da, a }]: i tratti dritti più vicini al punto, al massimo due (uno spigolo ne ha due).
// Sono i segmenti di riferimento che la pagina raccoglie fermando il cursore, per il prolungamento e la parallela.
function aggSegmenti(doc, p, tolleranza) {
  const zona = rqAllarga(rqDaPunti([p]), tolleranza), trovati = [];
  for (const o of doc.oggetti) {
    if (!TIPI[o.tipo] || AGG_MUTI.includes(o.tipo) || !lucidoUsabile(doc, o, true) || !rqSiToccano(oggettoIngombro(doc, o), zona)) continue;
    for (const x of oggettoPrimitive(doc, o)) {
      if (x.p !== 'linea') continue;
      const s = primSpezzata(x);
      for (let i = 0; i + 1 < s.length; i++) { const d = pDist(p, segVicino(p, s[i], s[i + 1])); if (d <= tolleranza && pDist(s[i], s[i + 1]) > EPS) trovati.push({ da: s[i], a: s[i + 1], d }); }
    }
  }
  trovati.sort((a, b) => a.d - b.d);
  return trovati.filter(t => t.d <= trovati[0].d + 1e-6).slice(0, 2).map(({ da, a }) => ({ da: [da[0], da[1]], a: [a[0], a[1]] }));
}
const aggVersore = s => { const l = pDist(s.da, s.a); return [(s.a[0] - s.da[0]) / l, (s.a[1] - s.da[1]) / l]; };
// aggProlunga(presi, p, tolleranza) -> { p, d, rif } o null: il punto più vicino a p sulla retta di un segmento, fuori dai suoi estremi.
// Con due segmenti vale anche l'incontro dei due prolungamenti, e se è a portata vince.
function aggProlunga(presi, p, tolleranza) {
  const rette = presi.map(s => ({ s, u: aggVersore(s), lunga: pDist(s.da, s.a) })), lungo = (r, q) => (q[0] - r.s.da[0]) * r.u[0] + (q[1] - r.s.da[1]) * r.u[1];
  const fuori = (r, q) => { const t = lungo(r, q); return t < -1e-7 || t > r.lunga + 1e-7; }, estremo = (r, q) => (lungo(r, q) < 0 ? r.s.da : r.s.a);
  for (let i = 0; i < rette.length; i++) for (let j = i + 1; j < rette.length; j++) {
    const a = rette[i], b = rette[j], det = a.u[0] * b.u[1] - a.u[1] * b.u[0];
    if (Math.abs(det) < 1e-9) continue;
    const w = [b.s.da[0] - a.s.da[0], b.s.da[1] - a.s.da[1]], k = (w[0] * b.u[1] - w[1] * b.u[0]) / det, q = [a.s.da[0] + a.u[0] * k, a.s.da[1] + a.u[1] * k], d = pDist(q, p);
    if (d <= tolleranza && (fuori(a, q) || fuori(b, q))) return { p: q, d, rif: [a, b].filter(r => fuori(r, q)).map(r => estremo(r, q)) };
  }
  return rette.map(r => { const t = lungo(r, p), q = [r.s.da[0] + r.u[0] * t, r.s.da[1] + r.u[1] * t]; return { p: q, d: pDist(q, p), rif: [estremo(r, q)], fuori: fuori(r, q) }; })
    .filter(v => v.fuori && v.d <= tolleranza).sort((a, b) => a.d - b.d).map(({ p: q, d, rif }) => ({ p: q, d, rif }))[0] || null;
}
// aggParallela(presi, da, p, tolleranza) -> { p, d, rif } o null: il punto portato sulla retta che passa per "da" ed è parallela a un segmento
function aggParallela(presi, da, p, tolleranza) {
  return presi.map(s => { const u = aggVersore(s), t = (p[0] - da[0]) * u[0] + (p[1] - da[1]) * u[1], q = [da[0] + u[0] * t, da[1] + u[1] * t]; return { p: q, d: pDist(q, p), rif: [da], lontano: Math.abs(t) }; })
    .filter(v => v.d <= tolleranza && v.lontano > tolleranza).sort((a, b) => a.d - b.d).map(({ p: q, d, rif }) => ({ p: q, d, rif }))[0] || null;
}

// aggTrova(doc, [x, y], tolleranza, { da, modi, presi }) -> { tipo, titolo, p, id } oppure null. Per prolungamento e parallela c'è anche rif: da dove si tira la guida
//   tolleranza   entro quale distanza dal cursore, in metri, un punto notevole viene preso (a schermo: qualche pixel diviso lo zoom)
//   da           il punto di partenza della richiesta in corso: serve a perpendicolare, tangente e parallela
//   presi        [{ da, a }, ...]: i segmenti di riferimento per prolungamento e parallela (aggSegmenti)
//   modi         { estremo: false, ... } per escludere alcuni agganci; se manca valgono tutti
// Guarda gli oggetti dei lucidi visibili, anche bloccati: a un oggetto bloccato ci si aggancia, non lo si cambia.
function aggTrova(doc, p, tolleranza, { da = null, modi = null, presi = [] } = {}) {
  const ammesso = tipo => !modi || modi[tipo] !== false, zona = rqAllarga(rqDaPunti([p]), tolleranza);
  const notevoli = [], presso = [];
  for (const o of indVicini(doc, zona)) {
    const tipo = TIPI[o.tipo];
    if (!tipo || tipo.senzaAgganci || !lucidoUsabile(doc, o, true)) continue;
    const tocca = rqSiToccano(oggettoIngombro(doc, o), zona);
    if (!tocca && !indCentri(o).length) continue;   // il centro di un arco, di un lato curvo o di un muro curvo può stare fuori dal suo ingombro
    const suoi = [...(tipo.agganci ? tipo.agganci(o, doc) : []), ...(tocca && !AGG_SEMPLICI.includes(o.tipo) ? aggDaPrimitive(oggettoPrimitive(doc, o)) : [])];
    for (const a of suoi) { const d = pDist(a.p, p); if (d <= tolleranza && ammesso(a.tipo)) notevoli.push({ tipo: a.tipo, p: a.p, d, id: o.id }); }
    if (tocca && !AGG_MUTI.includes(o.tipo)) for (const x of oggettoPrimitive(doc, o)) if (x.p !== 'testo' && primDistanza(x, p) <= tolleranza) presso.push({ id: o.id, x });
  }
  for (const fonte of AGG_FONTI) for (const a of fonte(doc, p, tolleranza) || []) { const d = pDist(a.p, p); if (d <= tolleranza && ammesso(a.tipo)) notevoli.push({ tipo: a.tipo, p: a.p, d, id: null }); }
  if (ammesso('intersezione') && presso.length <= 40) for (let i = 0; i < presso.length; i++) for (let j = i + 1; j < presso.length; j++) {
    if (presso[i].id === presso[j].id) continue;
    for (const q of primIncroci(presso[i].x, presso[j].x)) { const d = pDist(q, p); if (d <= tolleranza) notevoli.push({ tipo: 'intersezione', p: q, d, id: presso[i].id }); }
  }
  const scegli = elenco => elenco.sort((a, b) => (Math.abs(a.d - b.d) > 1e-9 ? a.d - b.d : AGG_ORDINE.indexOf(a.tipo) - AGG_ORDINE.indexOf(b.tipo)))[0];
  let scelto = scegli(notevoli);
  const daPartenza = [['perpendicolare', aggPerpendicolari], ['tangente', aggTangenti]].filter(([tipo]) => ammesso(tipo));
  if (!scelto && da) scelto = scegli(presso.flatMap(v => daPartenza.flatMap(([tipo, fn]) => fn(v.x, da).filter(q => !pUguali(q, da, 1e-7)).map(q => ({ tipo, p: q, d: pDist(q, p), id: v.id })))).filter(v => v.d <= tolleranza));
  if (!scelto && presi.length && ammesso('prolungamento')) { const v = aggProlunga(presi, p, tolleranza); if (v) scelto = { tipo: 'prolungamento', id: null, ...v }; }
  if (!scelto && presi.length && da && ammesso('parallela')) { const v = aggParallela(presi, da, p, tolleranza); if (v) scelto = { tipo: 'parallela', id: null, ...v }; }
  if (!scelto && ammesso('vicino')) scelto = scegli(presso.map(v => { const q = aggVicino(v.x, p); return { tipo: 'vicino', p: q, d: pDist(q, p), id: v.id }; }).filter(v => v.d <= tolleranza));
  return scelto ? { tipo: scelto.tipo, titolo: AGG_TITOLI[scelto.tipo] || scelto.tipo, p: [scelto.p[0], scelto.p[1]], id: scelto.id, ...(scelto.rif ? { rif: scelto.rif } : {}) } : null;
}

// aggPolare([3.02, 2.9], [0, 0], 0.1) -> { p: [2.96, 2.96], angolo: 45 }
// Se il cursore p sta entro la tolleranza da una delle direzioni a multipli di "passo" gradi che partono da "da", lo porta su quella direzione.
function aggPolare(p, da, tolleranza, passo = 45) {
  const d = pDist(da, p);
  if (d < EPS) return null;
  const angolo = Math.round(pAngolo(da, p) / passo) * passo, scarto = (pAngolo(da, p) - angolo) * Math.PI / 180;
  if (Math.abs(scarto) > 0.35 || Math.abs(d * Math.sin(scarto)) > tolleranza) return null;
  return { p: pPolare(da, d * Math.cos(scarto), angolo), angolo: aNorma(angolo) };
}
