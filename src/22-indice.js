// INDICE DELLE POSIZIONI: quali oggetti possono toccare un riquadro, senza guardarli tutti. Nucleo, senza pagina (prove/affidabilita.test.mjs).
//   indVicini(doc, riquadro) -> gli oggetti il cui ingombro può toccare il riquadro, nell'ordine del disegno
// Può darne qualcuno di troppo, mai uno di meno: chi chiama fa la sua prova esatta, come se avesse tutto il disegno. Di un arco, di un lato curvo e di un muro curvo conta anche il
// centro, che può stare fuori dall'ingombro e serve agli agganci. Un disegno piccolo torna intero: guardarlo tutto costa meno.
//
// Il disegno è diviso in caselle quadrate; ogni oggetto sta in quelle che il suo ingombro copre, i più grandi in un elenco a parte. L'indice non
// si rifà a ogni passo: legge dal giornale del documento (22-documento.js) gli id toccati e rimette a posto solo quelli, più gli oggetti
// che dipendono da ciò che è cambiato (la scala, i blocchi, i muri vicini): lo dice il campo "dipende" del loro tipo. Si riparte da capo quando il
// giornale ricomincia o quando il disegno è diventato molto diverso da quello su cui si erano misurate le caselle.

const IND_SOGLIA = 400;     // sotto questo numero di oggetti non serve
const IND_CASELLE = 64;     // un oggetto che ne coprirebbe di più sta fra i grandi
const IND_FUORI = 33554432; // oltre questo numero di caselle dall'origine un oggetto sta fra i grandi: la chiave di una casella resta un intero esatto
const IND_DI = new WeakMap(), IND_OCCUPATI = new WeakSet();   // occupati: i disegni di cui l'indice si sta rifacendo proprio adesso

function indVicini(doc, rq) {
  if (doc.oggetti.length < IND_SOGLIA || IND_OCCUPATI.has(doc)) return doc.oggetti;
  if (!(rq.x1 <= rq.x2 && rq.y1 <= rq.y2)) return [];
  if (indPrimaVolta(doc)) return doc.oggetti;
  const x = indPronto(doc);
  if (rqContiene(rq, x.intero)) return doc.oggetti;   // tutto in vista: non c'è nulla da lasciare fuori
  const voci = docVoci(docStato(doc)), trovate = [], giro = ++x.giro;
  const r = rqAllarga(rq, EPS * 2), c = indCaselle(x, r), prova = e => { if (e.giro !== giro) { e.giro = giro; if (rqSiToccano(e.rq, r)) trovate.push(voci.get(e.id)); } };
  if (!((c[2] - c[0] + 1) * (c[3] - c[1] + 1) <= x.di.size)) x.di.forEach(prova);   // una zona più larga dell'indice: si guardano tutti gli ingombri
  else {
    x.grandi.forEach(prova);
    for (let i = c[0]; i <= c[2]; i++) for (let j = c[1]; j <= c[3]; j++) { const casella = x.caselle.get(indChiave(i, j)); if (casella) for (const e of casella) prova(e); }
  }
  if (trovate.length > doc.oggetti.length / 4) return doc.oggetti.filter(o => { const e = x.di.get(o.id); return e && e.giro === giro && rqSiToccano(e.rq, r); });   // quasi tutto: si segue l'elenco, che è già in ordine
  return trovate.sort((a, b) => a.n - b.n).map(v => v.o);
}

// La prima domanda dopo che il disegno si è aperto, o è ricominciato da capo, è quasi sempre "disegnalo tutto": lì l'indice costa e non serve.
// Si costruisce alla seconda, oppure appena la pagina è libera (indPrepara, che la resa chiama dopo aver disegnato).
const IND_CHIESTI = new WeakMap();   // disegno -> l'epoca in cui è arrivata la prima domanda
function indPrimaVolta(doc) {
  const s = docStato(doc), x = IND_DI.get(doc);
  if ((x && x.s === s && x.epoca === s.epoca) || IND_CHIESTI.get(doc) === s.epoca) return false;
  IND_CHIESTI.set(doc, s.epoca);
  return true;
}
// indPrepara(doc): costruisce l'indice, se serve e se il disegno è già stato chiesto una volta
function indPrepara(doc) { if (doc.oggetti.length >= IND_SOGLIA && !IND_OCCUPATI.has(doc) && !indPrimaVolta(doc)) indPronto(doc); }

const indChiave = (i, j) => (i + IND_FUORI) * 67108864 + j + IND_FUORI;
const indCaselle = (x, r) => [(r.x1 - x.x0) / x.lato, (r.y1 - x.y0) / x.lato, (r.x2 - x.x0) / x.lato, (r.y2 - x.y0) / x.lato].map(Math.floor);
// indCentri(oggetto) -> i centri di un arco, dei lati curvi di una polilinea o di un muro curvo: ci si aggancia anche se stanno fuori dall'ingombro
function indCentri(o) {
  if (o.tipo === 'arco') return [o.centro];
  if (o.tipo === 'polilinea' && o.archi) return disLati(disGiro(o.punti, o.archi, o.chiusa)).filter(x => x.p === 'arco').map(x => x.c);
  const a = o.tipo === 'muro' && o.arco ? edilArco(o) : null;
  return a ? [a.c] : NESSUNO;
}
// l'ingombro con cui un oggetto entra nell'indice, o null se non si vede
function indIngombro(doc, o) {
  const rq = oggettoIngombro(doc, o);
  if (!(rq.x1 <= rq.x2 && rq.y1 <= rq.y2)) return null;
  const centri = indCentri(o);
  return centri.length ? rqUnisci(rq, rqDaPunti(centri)) : rq;
}
function indTogli(x, e) {
  x.di.delete(e.id);
  for (const g of e.gruppi) x.gruppi[g].delete(e.id);
  if (!e.dove) return void x.grandi.delete(e);
  for (const casella of e.dove) { const i = casella.indexOf(e), ultima = casella.pop(); if (ultima !== e) casella[i] = ultima; }
}
function indMetti(doc, x, o) {
  const tipo = TIPI[o.tipo], dipende = tipo && (typeof tipo.dipende === 'function' ? tipo.dipende(o, doc) : tipo.dipende), gruppi = dipende || ['tutto'], rq = indIngombro(doc, o);
  if (!rq) { for (const g of gruppi) x.vuoti[g] = true; x.senza.set(o.id, o); return; }
  const e = { id: o.id, o, rq, gruppi, giro: 0, dove: null }, c = indCaselle(x, rq);
  x.di.set(o.id, e);
  x.intero = rqUnisci(x.intero, rq);   // cresce soltanto: può essere più largo del vero, mai più stretto
  for (const g of gruppi) x.gruppi[g].add(o.id);
  if (!((c[2] - c[0] + 1) * (c[3] - c[1] + 1) <= IND_CASELLE) || Math.max(...c.map(Math.abs)) >= IND_FUORI) return void x.grandi.add(e);
  e.dove = [];
  for (let i = c[0]; i <= c[2]; i++) for (let j = c[1]; j <= c[3]; j++) {
    const k = indChiave(i, j);
    let casella = x.caselle.get(k);
    if (!casella) x.caselle.set(k, casella = []);
    casella.push(e); e.dove.push(casella);
  }
}
function indCostruisci(doc, s) {
  // le caselle sono grandi il doppio dell'oggetto di mezzo, e abbastanza perché nove oggetti su dieci ne coprano poche
  const lati = [], salto = Math.max(1, Math.floor(doc.oggetti.length / 2000)), origine = rqVuoto();
  for (let i = 0; i < doc.oggetti.length; i += salto) { const rq = indIngombro(doc, doc.oggetti[i]); if (rq) { lati.push(Math.max(rq.x2 - rq.x1, rq.y2 - rq.y1)); origine.x1 = Math.min(origine.x1, rq.x1); origine.y1 = Math.min(origine.y1, rq.y1); } }
  lati.sort((a, b) => a - b);
  const lato = lati.length ? Math.max(lati[lati.length >> 1] * 2, lati[Math.floor(lati.length * 0.9)] / 3) : 1;
  const x = { s, epoca: s.epoca, rev: s.rev, letto: s.giornale.length, volte: { ...s.volte }, x0: origine.x1 < Infinity ? origine.x1 : 0, y0: origine.y1 < Infinity ? origine.y1 : 0, lato: lato > 1e-6 && lato < Infinity ? lato : 1,
    caselle: new Map(), grandi: new Set(), di: new Map(), senza: new Map(), vuoti: {}, gruppi: { scala: new Set(), blocchi: new Set(), lucidi: new Set(), muri: new Set(), stili: new Set(), texture: new Set(), tutto: new Set() }, giro: 0, nati: doc.oggetti.length, intero: rqVuoto() };
  for (const o of doc.oggetti) indMetti(doc, x, o);
  IND_DI.set(doc, x);
  return x;
}
// indPronto(doc) -> l'indice, portato a com'è il disegno adesso
function indPronto(doc) { IND_OCCUPATI.add(doc); try { return indAllinea(doc); } catch (e) { IND_DI.delete(doc); throw e; } finally { IND_OCCUPATI.delete(doc); } }
function indAllinea(doc) {
  const s = docStato(doc), x = IND_DI.get(doc);
  if (!x || x.s !== s || x.epoca !== s.epoca || doc.oggetti.length > x.nati * 4) return indCostruisci(doc, s);
  if (x.rev === s.rev) return x;
  const daRifare = new Set(s.giornale.slice(x.letto));
  for (const g in x.gruppi) {
    const ora = g === 'tutto' ? s.rev : s.volte[g];
    if (ora === (g === 'tutto' ? x.rev : x.volte[g])) continue;
    for (const id of x.gruppi[g]) daRifare.add(id);
    if (x.vuoti[g]) for (const id of x.senza.keys()) daRifare.add(id);   // ciò che non si vedeva potrebbe vedersi adesso
    if (g !== 'tutto') x.volte[g] = ora;
  }
  x.rev = s.rev; x.letto = s.giornale.length;
  for (const id of daRifare) {
    const o = docOggetto(doc, id), e = x.di.get(id);
    if (e && e.o === o) { const rq = indIngombro(doc, o); if (rq && rq.x1 === e.rq.x1 && rq.y1 === e.rq.y1 && rq.x2 === e.rq.x2 && rq.y2 === e.rq.y2 && !(typeof TIPI[o.tipo].dipende === 'function')) continue; }
    if (e) indTogli(x, e); else x.senza.delete(id);
    if (o) indMetti(doc, x, o);
  }
  return x;
}

// indPresso(elenco, voce => riquadro) -> (riquadro => [voci il cui riquadro lo tocca, nell'ordine dell'elenco]). La stessa idea per un elenco che non cambia:
// serve a chi confronta ogni voce con tutte le altre (i muri, 37-edilizia.js).
function indPresso(elenco, rqDi) {
  const voci = elenco.map((v, i) => ({ v, i, rq: rqDi(v), giro: 0 })), lati = voci.map(e => Math.max(e.rq.x2 - e.rq.x1, e.rq.y2 - e.rq.y1)).sort((a, b) => a - b);
  if (voci.length < 60) return rq => voci.filter(e => rqSiToccano(e.rq, rq)).map(e => e.v);
  const x = { x0: Math.min(...voci.slice(0, 1000).map(e => e.rq.x1)), y0: Math.min(...voci.slice(0, 1000).map(e => e.rq.y1)), lato: lati[lati.length >> 1] || 1 }, caselle = new Map(), grandi = [];
  const chiavi = rq => { const c = indCaselle(x, rqAllarga(rq, EPS * 2)); if (!((c[2] - c[0] + 1) * (c[3] - c[1] + 1) <= IND_CASELLE * 4) || Math.max(...c.map(Math.abs)) >= IND_FUORI) return null; const k = []; for (let i = c[0]; i <= c[2]; i++) for (let j = c[1]; j <= c[3]; j++) k.push(indChiave(i, j)); return k; };
  for (const e of voci) { const k = chiavi(e.rq); if (!k) grandi.push(e); else for (const c of k) { if (!caselle.has(c)) caselle.set(c, []); caselle.get(c).push(e); } }
  let giro = 0;
  return rq => {
    const k = chiavi(rq), trovate = [];
    giro++;
    for (const gruppo of k ? [grandi, ...k.map(c => caselle.get(c) || NESSUNO)] : [voci]) for (const e of gruppo) if (e.giro !== giro) { e.giro = giro; if (rqSiToccano(e.rq, rq)) trovate.push(e); }
    return trovate.sort((a, b) => a.i - b.i).map(e => e.v);
  };
}
