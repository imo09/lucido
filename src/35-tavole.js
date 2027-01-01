// TAVOLE: il foglio, le finestre e ciò che mostrano. Motore, senza pagina: si prova con node (prove/tavole.test.mjs).
// La forma dei dati è in docs/contratti.md, sezione C6. Qui le misure del foglio sono in millimetri di carta, dall'angolo in basso a
// sinistra, con l'asse Y che sale; quelle del modello restano in metri.
//   forma         tavControlla, tavFoglio, tavUtile, tavFinestra, tavScale
//   finestre      tavCentro, tavZona, tavMatrice, tavDocFinestra, tavOggettiVisibili, tavAdatta
//   disposizioni  TAV_DISPOSIZIONI, tavRettangoli, tavComponi
//   dove si è     tavVai, tavEntra, tavScegli, tavAllinea, tavVieta, tavAlPosto, tavVistaModello
//   il foglio     tavSegni, tavSvg            I cartigli e i loro dati stanno in 35-tavole-cartigli.js.

const TAV_MARGINI = { sx: 20, dx: 10, sopra: 10, sotto: 10 };   // a sinistra c'è posto per la rilegatura [proposta secondo ISO 5457, da verificare]
const TAV_ARIA = 5;              // fra il riquadro e le finestre, e fra una finestra e l'altra
const TAV_MINIMA = 10;           // lato minimo di una finestra
const TAV_PENNE = { riquadro: 0.7, cartiglio: 0.5, celle: 0.25, finestra: 0.25 };

// ---------- forma ----------
const TAV_FINESTRA = { nome: '', x: 0, y: 0, largo: 100, alto: 100, scala: 100, centro: null, angolo: 0, spenti: [], nascosti: [], sottofondi: false, bordo: true, bloccata: false };
// tavFinestraControlla(dati) -> la finestra completa e in ordine. I campi che non conosce restano.
function tavFinestraControlla(d) {
  const f = { ...copia(TAV_FINESTRA), ...d }, numeri = ['x', 'y', 'angolo'];
  for (const k of numeri) if (!Number.isFinite(f[k])) f[k] = TAV_FINESTRA[k];
  for (const k of ['largo', 'alto']) f[k] = Number.isFinite(f[k]) ? Math.max(TAV_MINIMA, f[k]) : TAV_FINESTRA[k];
  if (!(f.scala > 0)) f.scala = 100;
  if (!ePunto(f.centro)) f.centro = null;
  for (const k of ['spenti', 'nascosti']) f[k] = Array.isArray(f[k]) ? [...new Set(f[k].filter(x => typeof x === 'string'))] : [];
  f.angolo = aNorma(f.angolo);
  return f;
}
// tavControlla(tavola) -> la tavola completa. Una tavola di prima, senza finestre, ne prende una grande come il foglio, alla sua scala:
// sulla carta esce come usciva.
function tavControlla(d) {
  const t = { formato: 'A3', orientamento: 'orizzontale', scala: 100, ...d };
  if (!FOGLI[t.formato]) t.formato = 'A3';
  if (t.orientamento !== 'verticale') t.orientamento = 'orizzontale';
  if (!(t.scala > 0)) t.scala = 100;
  if (!Array.isArray(t.finestre)) {
    const { largo, alto } = tavFoglio(t);
    t.finestre = [{ id: 'f1', x: 0, y: 0, largo, alto, scala: t.scala, centro: ePunto(t.centro) ? t.centro : null, bordo: false }];
    Object.assign(t, { margini: { sx: 0, dx: 0, sopra: 0, sotto: 0 }, riquadro: false, disposizione: null, cartiglio: null });
    delete t.centro;
  }
  t.margini = Object.fromEntries(Object.entries(TAV_MARGINI).map(([k, v]) => [k, t.margini && t.margini[k] >= 0 ? t.margini[k] : v]));
  t.riquadro = t.riquadro !== false;
  t.disposizione = TAV_DISPOSIZIONI[t.disposizione] ? t.disposizione : null;
  t.cartiglio = typeof t.cartiglio === 'string' && t.cartiglio ? t.cartiglio : null;
  t.dati = t.dati && typeof t.dati === 'object' && !Array.isArray(t.dati) ? t.dati : {};
  t.revisioni = Array.isArray(t.revisioni) ? t.revisioni.filter(r => r && typeof r === 'object') : [];
  const visti = new Set();
  let massimo = 0;
  t.finestre = t.finestre.filter(f => f && typeof f === 'object').map(tavFinestraControlla);
  for (const f of t.finestre) massimo = Math.max(massimo, Number((/^f(\d+)$/.exec(f.id || '') || [0, 0])[1]));
  let prossima = Math.max(massimo + 1, Number.isInteger(t.prossima) ? t.prossima : 1);
  for (const f of t.finestre) { if (typeof f.id !== 'string' || !f.id || visti.has(f.id)) f.id = 'f' + prossima++; visti.add(f.id); }
  t.prossima = prossima;
  return t;
}
// tavFoglio(tavola) -> { largo, alto } del foglio, in millimetri
function tavFoglio(t) { const [corto, lungo] = FOGLI[t.formato] || FOGLI.A3; return t.orientamento === 'verticale' ? { largo: corto, alto: lungo } : { largo: lungo, alto: corto }; }
// tavUtile(tavola) -> il riquadro dentro i margini
function tavUtile(t) { const f = tavFoglio(t), m = t.margini || TAV_MARGINI; return { x1: m.sx, y1: m.sotto, x2: f.largo - m.dx, y2: f.alto - m.sopra }; }
const tavRq = f => ({ x1: f.x, y1: f.y, x2: f.x + f.largo, y2: f.y + f.alto });
// tavTrova(doc, 't31' | 'Pianta') -> la tavola, per id o per nome, o undefined
function tavTrova(doc, chi) { const c = String(chi || '').trim().toLowerCase(); return doc.tavole.find(t => t.id === chi) || doc.tavole.find(t => t.nome.toLowerCase() === c); }
// tavFinestra(tavola, 'f2' | '2' | 'Pianta') -> la finestra, per id, per numero d'ordine o per nome, o undefined
function tavFinestra(t, chi) {
  const c = String(chi == null ? '' : chi).trim().toLowerCase();
  return t.finestre.find(f => f.id === c) || t.finestre.find(f => f.nome && f.nome.toLowerCase() === c) || (/^\d+$/.test(c) ? t.finestre[Number(c) - 1] : undefined);
}
const tavNomeFinestra = (t, f) => f.nome || 'Finestra ' + (t.finestre.findIndex(x => x.id === f.id) + 1);
// tavScale(tavola) -> "1:100", "1:100, 1:50", oppure "varie" quando sono più di tre
function tavScale(t) { const s = [...new Set(t.finestre.map(f => f.scala))]; return s.length > 3 ? 'varie' : s.map(x => '1:' + tavNumero(x)).join(', '); }
const tavNumero = n => (Number.isInteger(n) ? String(n) : misura(n));

// ---------- che cosa mostra una finestra ----------
const TAV_INGOMBRI = new WeakMap();   // doc -> { rev, r }: l'ingombro di ciò che si vede, che si chiede più volte a ogni disegno
// tavCentro(doc, finestra) -> il punto del modello al centro della finestra. Senza un centro scritto vale il centro del disegno.
function tavCentro(doc, f) {
  if (f.centro) return f.centro;
  const rev = docRevisione(doc), gia = TAV_INGOMBRI.get(doc);
  let r = gia && gia.rev === rev ? gia.r : rqVuoto();
  if (!gia || gia.rev !== rev) {
    const visibili = new Set(doc.lucidi.filter(l => l.visibile).map(l => l.id));
    for (const o of doc.oggetti) if (visibili.has(o.lucido)) { const rq = oggettoIngombro(doc, o); if (!rqEVuoto(rq)) r = rqUnisci(r, rq); }
    TAV_INGOMBRI.set(doc, { rev, r });
  }
  return rqEVuoto(r) ? [f.largo * f.scala / 2000, f.alto * f.scala / 2000] : rqCentro(r);
}
// tavZona(doc, finestra) -> la parte di modello nella finestra, prima della rotazione: un riquadro intorno al centro
function tavZona(doc, f) { const c = tavCentro(doc, f), x = f.largo * f.scala / 2000, y = f.alto * f.scala / 2000; return { x1: c[0] - x, y1: c[1] - y, x2: c[0] + x, y2: c[1] + y }; }
// tavMatrice(doc, finestra) -> la matrice che porta un punto del modello (metri) sul foglio (millimetri)
function tavMatrice(doc, f) { const c = tavCentro(doc, f); return matComponi(matTrasla(-c[0], -c[1]), matScala(1000 / f.scala), matRuota(f.angolo), matTrasla(f.x + f.largo / 2, f.y + f.alto / 2)); }
// tavModello(doc, finestra, [x, y] del foglio) -> il punto del modello che si vede lì
function tavModello(doc, f, p) { const c = tavCentro(doc, f), q = matPunto(matRuota(-f.angolo), [p[0] - f.x - f.largo / 2, p[1] - f.y - f.alto / 2]); return [c[0] + q[0] * f.scala / 1000, c[1] + q[1] * f.scala / 1000]; }

const TAV_VISTI = new WeakMap();   // finestra -> { doc, rev, visto, oggetti }: si rifà quando il disegno cambia
const TAV_DISEGNI = new WeakMap();  // doc -> (scala e lucidi spenti -> { rev, visto }): due finestre uguali guardano lo stesso, e a ogni passo si rifà solo ciò che è cambiato
function tavVisto(doc, f) {
  const rev = docRevisione(doc), gia = TAV_VISTI.get(f);
  if (gia && gia.doc === doc && gia.rev === rev) return gia;
  if (!TAV_DISEGNI.has(doc)) TAV_DISEGNI.set(doc, new Map());
  const spenti = new Set(f.spenti), pronti = TAV_DISEGNI.get(doc), chiave = f.scala + '|' + [...spenti].sort().join('|'), suo = pronti.get(chiave) || { rev: -1, visto: {} };
  if (suo.rev !== rev) { docVisto(doc, { modello: doc, scala: f.scala, lucidi: doc.lucidi.map(l => (spenti.has(l.id) ? { ...l, visibile: false } : l)) }, suo.visto); suo.rev = rev; }
  pronti.delete(chiave); pronti.set(chiave, suo);
  if (pronti.size > 12) pronti.delete(pronti.keys().next().value);   // l'ultimo usato sta in fondo
  const voce = { doc, rev, visto: suo.visto, oggetti: null };
  TAV_VISTI.set(f, voce);
  return voce;
}
// tavDocFinestra(doc, finestra) -> il disegno come lo vede la finestra: la sua scala (altezze sulla carta, dettaglio dei blocchi) e i suoi
// lucidi. Serve solo a leggere: gli oggetti sono gli stessi del disegno; modello è il disegno da cui viene.
const tavDocFinestra = (doc, f) => tavVisto(doc, f).visto;

function tavPrimGira(prim, m, gradi) {
  if (prim.p === 'linea') return { ...prim, punti: prim.punti.map(p => matPunto(m, p)), ...(prim.isole ? { isole: prim.isole.map(x => ({ ...x, punti: x.punti.map(p => matPunto(m, p)) })) } : {}) };
  if (prim.p === 'testo') return { ...prim, pos: matPunto(m, prim.pos), angolo: (prim.angolo || 0) + gradi };
  return prim.p === 'arco' ? { ...prim, c: matPunto(m, prim.c), da: prim.da + gradi, a: prim.a + gradi } : { ...prim, c: matPunto(m, prim.c) };
}
// tavOggettiVisibili(doc, tavola, finestra) -> gli oggetti che la finestra mostra, nell'ordine del disegno: quelli dei lucidi accesi, non
// nascosti, con almeno un segno dentro la finestra. finestra: la voce o il suo id. La usano la resa, la stampa e le legende.
function tavOggettiVisibili(doc, tavola, finestra) {
  const f = finestra && typeof finestra === 'object' ? finestra : tavFinestra(tavola, finestra);
  if (!f) return [];
  const voce = tavVisto(doc, f);
  if (voce.oggetti) return voce.oggetti;
  const visto = voce.visto, nascosti = new Set(f.nascosti), zona = tavZona(doc, f), giro = f.angolo ? matRuota(f.angolo, rqCentro(zona)) : null;
  const intorno = giro ? rqDaPunti(rqAngoli(zona).map(p => matPunto(matRuota(-f.angolo, rqCentro(zona)), p))) : zona;
  const accesi = new Set(visto.lucidi.filter(l => l.visibile).map(l => l.id));
  return voce.oggetti = indVicini(visto, intorno).filter(o => {
    if (nascosti.has(o.id) || !accesi.has(o.lucido)) return false;
    const rq = oggettoIngombro(visto, o);
    if (rqEVuoto(rq) || !rqSiToccano(rq, intorno)) return false;
    return (!giro && rqContiene(zona, rq)) || oggettoPrimitive(visto, o).some(prim => primTocca(giro ? tavPrimGira(prim, giro, f.angolo) : prim, zona));
  });
}
// tavAdatta(doc, finestra) -> { scala, centro }: la scala tonda più grande che fa stare tutto il disegno nella finestra, o null se è vuoto
function tavAdatta(doc, f) {
  const visto = tavDocFinestra(doc, { ...f, scala: f.scala }), nascosti = new Set(f.nascosti), m = matRuota(f.angolo);
  let r = rqVuoto();
  for (const o of visto.oggetti) if (!nascosti.has(o.id) && lucidoUsabile(visto, o, true)) { const rq = oggettoIngombro(visto, o); if (!rqEVuoto(rq)) r = rqUnisci(r, f.angolo ? rqDaPunti(rqAngoli(rq).map(p => matPunto(m, p))) : rq); }
  if (rqEVuoto(r)) return null;
  const lx = r.x2 - r.x1, ly = r.y2 - r.y1, scala = STAMPA_SCALE.find(s => lx * 1000 / s <= f.largo + 1e-9 && ly * 1000 / s <= f.alto + 1e-9) || STAMPA_SCALE[STAMPA_SCALE.length - 1];
  return { scala, centro: matPunto(matRuota(-f.angolo), rqCentro(r)).map(n => Math.round(n * 1e4) / 1e4) };
}

// ---------- disposizioni ----------
// Ogni disposizione divide l'area libera in frazioni: [nome, x, y, largo, alto], con y dal basso. Su un foglio in verticale quelle con una
// finestra grande la mettono in alto e le altre sotto. Le misure si calcolano dal foglio: nessuna è scritta per un formato.
const TAV_DISPOSIZIONI = {
  intera: { titolo: 'Una finestra', parti: () => [['', 0, 0, 1, 1]] },
  affiancate: { titolo: 'Due affiancate', parti: () => [['', 0, 0, 1 / 2, 1], ['', 1 / 2, 0, 1 / 2, 1]] },
  sovrapposte: { titolo: 'Due sovrapposte', parti: () => [['', 0, 1 / 2, 1, 1 / 2], ['', 0, 0, 1, 1 / 2]] },
  dettagli: { titolo: 'Una grande e due dettagli', parti: v => (v ? [['', 0, 1 / 3, 1, 2 / 3], ['Dettaglio 1', 0, 0, 1 / 2, 1 / 3], ['Dettaglio 2', 1 / 2, 0, 1 / 2, 1 / 3]] : [['', 0, 0, 2 / 3, 1], ['Dettaglio 1', 2 / 3, 1 / 2, 1 / 3, 1 / 2], ['Dettaglio 2', 2 / 3, 0, 1 / 3, 1 / 2]]) },
  quattro: { titolo: 'Quattro uguali', parti: () => [['', 0, 1 / 2, 1 / 2, 1 / 2], ['', 1 / 2, 1 / 2, 1 / 2, 1 / 2], ['', 0, 0, 1 / 2, 1 / 2], ['', 1 / 2, 0, 1 / 2, 1 / 2]] },
  prospetti: { titolo: 'Pianta, prospetti e sezione', parti: v => (v ? [['Pianta', 0, 1 / 2, 1, 1 / 2], ['Prospetto 1', 0, 1 / 4, 1 / 2, 1 / 4], ['Prospetto 2', 1 / 2, 1 / 4, 1 / 2, 1 / 4], ['Sezione', 0, 0, 1, 1 / 4]]
    : [['Pianta', 0, 0, 0.6, 1], ['Prospetto 1', 0.6, 2 / 3, 0.4, 1 / 3], ['Prospetto 2', 0.6, 1 / 3, 0.4, 1 / 3], ['Sezione', 0.6, 0, 0.4, 1 / 3]]) }
};
// tavRettangoli(doc, tavola, disposizione) -> [{ nome, x, y, largo, alto }]: i posti delle finestre dentro il riquadro, senza coprire il cartiglio.
// Un cartiglio che occupa tutto un lato toglie una striscia a tutte. Uno nell'angolo accorcia solo la finestra che lo tocca, dalla parte in
// cui si perde meno; se però una finestra perderebbe più di metà, toglie anche lui una striscia in basso.
function tavRettangoli(doc, t, disposizione) {
  const utile = tavUtile(t), aria = Math.min(TAV_ARIA, (utile.x2 - utile.x1) / 20), cart = tavCartiglioRq(doc, t), tondo = n => Math.round(n * 100) / 100;
  const dividi = area => {
    const x0 = area.x1 + aria, y0 = area.y1 + aria, L = area.x2 - area.x1 - aria, A = area.y2 - area.y1 - aria;
    return TAV_DISPOSIZIONI[disposizione].parti(t.orientamento === 'verticale').map(([nome, x, y, l, a]) => ({ nome, x1: x0 + x * L, y1: y0 + y * A, x2: x0 + (x + l) * L - aria, y2: y0 + (y + a) * A - aria }));
  };
  const sotto = () => dividi({ ...utile, y1: cart.y2 });
  let posti;
  if (!cart) posti = dividi(utile);
  else if (cart.x2 - cart.x1 > (utile.x2 - utile.x1) * 0.95) posti = sotto();
  else if (cart.y2 - cart.y1 > (utile.y2 - utile.y1) * 0.95) posti = dividi({ ...utile, x2: cart.x1 });
  else {
    const via = rqAllarga(cart, aria);
    let stretta = false;
    posti = dividi(utile).map(r => {
      if (!(r.x1 < via.x2 && r.x2 > via.x1 && r.y1 < via.y2 && r.y2 > via.y1)) return r;
      const largo = r.x2 - r.x1, alto = r.y2 - r.y1, su = Math.max(0, r.y2 - via.y2) / alto, lato = Math.max(0, via.x1 - r.x1) / largo;
      if (Math.max(su, lato) < 0.5) stretta = true;
      return su >= lato ? { ...r, y1: via.y2 } : { ...r, x2: via.x1 };
    });
    if (stretta) posti = sotto();
  }
  return posti.map(r => ({ nome: r.nome, x: tondo(r.x1), y: tondo(r.y1), largo: tondo(Math.max(TAV_MINIMA, r.x2 - r.x1)), alto: tondo(Math.max(TAV_MINIMA, r.y2 - r.y1)) }));
}
// tavComponi(doc, tavola, disposizione) -> { disposizione, finestre, prossima }: i campi da cambiare per applicarla. Le finestre che ci sono già
// tengono scala, inquadratura e lucidi e prendono il posto nuovo, nell'ordine; quelle in più se ne vanno, quelle che mancano nascono
// alla scala della tavola, sul centro del disegno.
function tavComponi(doc, t, disposizione) {
  const vecchie = t.finestre || [], posti = tavRettangoli(doc, t, disposizione), tutto = docIngombro(doc);
  let prossima = t.prossima || 1;
  const finestre = posti.map((p, i) => {
    const { nome, ...posto } = p, v = vecchie[i];
    return v ? { ...v, ...posto, nome: v.nome || nome } : tavFinestraControlla({ id: 'f' + prossima++, nome, ...posto, scala: t.scala, centro: rqEVuoto(tutto) ? null : rqCentro(tutto).map(n => Math.round(n * 1e4) / 1e4), bordo: posti.length > 1 });
  });
  return { disposizione, finestre, prossima };
}

// ---------- dove si è: Modello, foglio, dentro una finestra ----------
// lavoro.vista è sempre la vista dell'area di disegno. Nel Modello e dentro una finestra è in metri; sul foglio in millimetri.
//   lavoro.vistaModello   la vista del Modello, messa da parte mentre si sta su una tavola: è quella che si salva
//   lavoro.foglio         la vista del foglio, in millimetri, mentre si sta su una tavola
//   lavoro.derivata       dentro una finestra: la vista in metri ricavata dal foglio l'ultima volta. Se lavoro.vista è diversa, chi guarda
//                         ha ingrandito o trascinato, e il foglio la segue (tavAllinea)
const tavTre = v => ({ cx: v.cx, cy: v.cy, zoom: v.zoom });
const tavVistaModello = lavoro => tavTre(lavoro.vistaModello || lavoro.vista);
const tavAperta = lavoro => (lavoro.tavola ? lavoro.doc.tavole.find(t => t.id === lavoro.tavola) || null : null);
// lavoro.mossa = { id, campi }: mentre si trascina, la finestra come sarà. tavFinestre la mette al posto di quella scritta nel disegno.
const tavFinestre = (lavoro, t) => (lavoro.mossa ? t.finestre.map(f => (f.id === lavoro.mossa.id ? { ...f, ...lavoro.mossa.campi } : f)) : t.finestre);
const tavDentro = lavoro => { const t = lavoro.finestra && tavAperta(lavoro); return (t && tavFinestre(lavoro, t).find(f => f.id === lavoro.finestra)) || null; };
// tavInquadra(lavoro): mostra tutto il foglio
function tavInquadra(lavoro) {
  const t = tavAperta(lavoro);
  if (!t) return;
  const { largo, alto } = tavFoglio(t), v = { ...lavoro.vista };
  vistaInquadra(v, { x1: 0, y1: 0, x2: largo, y2: alto }, 0.04);
  lavoro.foglio = tavTre(v); lavoro.derivata = null;
  if (!lavoro.finestra) Object.assign(lavoro.vista, lavoro.foglio);
  tavAllinea(lavoro);
}
// tavVai(lavoro, 't31' | null): apre una tavola, oppure torna al Modello. Ogni tavola ricorda come la si guardava.
function tavVai(lavoro, id) {
  const t = id ? lavoro.doc.tavole.find(v => v.id === id) : null;
  if (id && !t) throw erroreUtente('La tavola ' + id + ' non esiste');
  if (lavoro.finestra) tavEntra(lavoro, null);
  lavoro.viste = lavoro.viste || {};
  if (lavoro.tavola && lavoro.foglio) lavoro.viste[lavoro.tavola] = tavTre(lavoro.vista); else lavoro.vistaModello = tavTre(lavoro.vista);
  lavoro.scelta = null; lavoro.tavola = t ? t.id : null;
  if (!t) { Object.assign(lavoro.vista, lavoro.vistaModello); lavoro.foglio = lavoro.vistaModello = null; }
  else if (lavoro.viste[t.id]) Object.assign(lavoro.vista, lavoro.foglio = { ...lavoro.viste[t.id] });
  else tavInquadra(lavoro);
  notizia('tavola'); notizia('vista');
}
// tavEntra(lavoro, 'f1' | null): entra in una finestra della tavola aperta per disegnare nel modello, oppure ne esce
function tavEntra(lavoro, id) {
  const t = tavAperta(lavoro), f = t && id ? tavFinestra(t, id) : null;
  if (id && !f) throw erroreUtente(t ? 'La finestra ' + id + ' non c\'è in questa tavola' : 'Apri prima una tavola');
  if (!t) return;
  if (lavoro.finestra) { tavAllinea(lavoro); docFiltro(lavoro.doc, null); lavoro.finestra = null; lavoro.derivata = null; Object.assign(lavoro.vista, lavoro.foglio, { giro: 0 }); }
  if (f) { lavoro.selezione.svuota(); lavoro.foglio = tavTre(lavoro.vista); lavoro.finestra = f.id; lavoro.scelta = null; lavoro.derivata = null; tavAllinea(lavoro); }
  notizia('tavola'); notizia('vista');
}
function tavScegli(lavoro, id) { if (lavoro.scelta === id) return; lavoro.scelta = id; notizia('tavola'); }
// tavVistaFinestra(doc, finestra, foglio) -> la vista in metri con cui il disegno cade al suo posto dentro la finestra, dato come si guarda il foglio
function tavVistaFinestra(doc, f, g) { const [cx, cy] = tavModello(doc, f, [g.cx, g.cy]); return { cx, cy, zoom: g.zoom * 1000 / f.scala, giro: f.angolo }; }
// tavAllinea(lavoro): rimette d'accordo la vista del foglio e quella in metri della finestra in cui si è, e il filtro di ciò che si può
// scegliere. Se la tavola o la finestra non ci sono più (un annulla) torna indietro. Si chiama prima di disegnare e quando il disegno cambia.
function tavAllinea(lavoro) {
  if (!lavoro.tavola) return;
  const t = tavAperta(lavoro);
  if (!t) { lavoro.finestra = null; docFiltro(lavoro.doc, null); lavoro.tavola = null; lavoro.scelta = null; if (lavoro.vistaModello) Object.assign(lavoro.vista, lavoro.vistaModello, { giro: 0 }); lavoro.vistaModello = lavoro.foglio = lavoro.derivata = null; notizia('tavola'); return; }
  if (lavoro.scelta && !t.finestre.some(f => f.id === lavoro.scelta)) lavoro.scelta = null;
  if (!lavoro.finestra) { lavoro.foglio = tavTre(lavoro.vista); return; }
  const f = tavDentro(lavoro), v = lavoro.vista;
  if (!f) { docFiltro(lavoro.doc, null); lavoro.finestra = null; lavoro.derivata = null; Object.assign(v, lavoro.foglio, { giro: 0 }); notizia('tavola'); return; }
  const d = lavoro.derivata;
  if (d && (Math.abs(d.cx - v.cx) > 1e-9 || Math.abs(d.cy - v.cy) > 1e-9 || Math.abs(d.zoom / v.zoom - 1) > 1e-9)) { const [cx, cy] = matPunto(tavMatrice(lavoro.doc, d.f), [v.cx, v.cy]); lavoro.foglio = { cx, cy, zoom: v.zoom * d.f.scala / 1000 }; }
  Object.assign(v, tavVistaFinestra(lavoro.doc, f, lavoro.foglio));
  lavoro.derivata = { ...tavTre(v), f };
  const nascosti = new Set(f.nascosti), spenti = new Set(f.spenti);
  docFiltro(lavoro.doc, nascosti.size || spenti.size ? o => !nascosti.has(o.id) && !spenti.has(o.lucido) : null);
}
// tavVistaFoglio(lavoro) -> la vista in millimetri con cui si disegna il foglio, dentro o fuori da una finestra
const tavVistaFoglio = lavoro => ({ ...lavoro.vista, ...(lavoro.finestra ? lavoro.foglio : {}), giro: 0 });
// tavVieta(lavoro, comando) -> perché quel comando non parte a mano da qui, o ''. Sul foglio, fuori dalle finestre, i punti sono millimetri
// di carta: un comando che lavora sul modello scriverebbe nel posto sbagliato.
const TAV_GRUPPI = ['tavole', 'vista', 'lucidi', 'file', 'aiuto'];
function tavVieta(lavoro, def) {
  if (!lavoro.tavola || lavoro.finestra || def.senzaPasso || def.foglio || TAV_GRUPPI.includes(def.gruppo)) return '';
  return 'Sei sul foglio: per usare ' + def.titolo + (TAV_AL_POSTO[def.nome] ? ' scegli prima una finestra con un clic' : ' fai doppio clic in una finestra') + ', oppure torna al Modello';
}
// tavAlPosto(lavoro, comando) -> l'opzione di FT che fa la stessa cosa alla finestra scelta sul foglio, o ''
const TAV_AL_POSTO = { cancella: 'Elimina', sposta: 'Sposta', copia: 'Copia', ruota: 'Ruota', scala: 'Scala' };
const tavAlPosto = (lavoro, def) => (lavoro.tavola && !lavoro.finestra && lavoro.scelta && TAV_AL_POSTO[def.nome]) || '';

// ---------- il foglio ----------
// tavSegni(doc, tavola) -> la squadratura, i bordi delle finestre e il cartiglio, come primitive in millimetri con la loro penna:
//   [{ p: 'linea' | 'testo' | 'immagine', ..., penna, tenue }]     immagine: { p, x, y, largo, alto, src }, x e y dell'angolo in basso a sinistra
function tavSegni(doc, t) {
  const segni = t.finestre.filter(f => f.bordo).map(f => ({ p: 'linea', chiusa: true, punti: rqAngoli(tavRq(f)), penna: TAV_PENNE.finestra }));
  if (t.riquadro) segni.push({ p: 'linea', chiusa: true, punti: rqAngoli(tavUtile(t)), penna: TAV_PENNE.riquadro });
  return [...segni, ...tavCartiglioSegni(doc, t)];
}
// tavSegnoSvg(segno, alto, colore) -> un segno del foglio in SVG, in un'area alta quei millimetri
function tavSegnoSvg(s, alto, colore) {
  if (s.p === 'immagine') return `<image x="${espN(s.x)}" y="${espN(alto - s.y - s.alto)}" width="${espN(s.largo)}" height="${espN(s.alto)}" preserveAspectRatio="xMidYMid meet" href="${espXml(s.src)}"/>`;
  return `<g stroke="${colore}" stroke-width="${espN(s.penna || 0.25)}">${espPrimitiva(s, { X: p => espN(p[0]), Y: p => espN(alto - p[1]), k: 1, mm: 1, colore, tipoLinea: 'continua' })}</g>`;
}
// tavSvg(doc, tavola, { colori, sottofondi }) -> l'SVG del foglio intero, in millimetri veri.
//   colori       come in espSvg: nome di inchiostro -> colore; senza, tutto nel colore del testo
//   sottofondi   (finestra) -> l'indirizzo data: di un'immagine grande come la finestra, da mettere sotto il disegno, o null
function tavSvg(doc, t, opzioni = {}) {
  const { largo, alto } = tavFoglio(t), tinta = nome => (opzioni.colori && opzioni.colori(nome)) || 'currentColor', pezzi = [], ritagli = [];
  let quanti = 0;
  for (const f of t.finestre) {
    const visto = tavDocFinestra(doc, f), zona = tavZona(doc, f), k = 1000 / f.scala, su = alto - f.y - f.alto, chi = 'tv-' + t.id + '-' + f.id;
    const dentro = espOggetti(visto, tavOggettiVisibili(doc, t, f), { X: p => espN((p[0] - zona.x1) * k), Y: p => espN((zona.y2 - p[1]) * k), k, mm: 1, tinta });
    const immagine = f.sottofondi && opzioni.sottofondi ? opzioni.sottofondi(f) : null;
    quanti += dentro.quanti;
    ritagli.push(`<clipPath id="${chi}"><rect x="${espN(f.x)}" y="${espN(su)}" width="${espN(f.largo)}" height="${espN(f.alto)}"/></clipPath>`);
    pezzi.push(`<g clip-path="url(#${chi})">` + (immagine ? `<image x="${espN(f.x)}" y="${espN(su)}" width="${espN(f.largo)}" height="${espN(f.alto)}" preserveAspectRatio="none" href="${espXml(immagine)}"/>` : '')
      + `<g transform="translate(${espN(f.x)} ${espN(su)})${f.angolo ? ` rotate(${espN(-f.angolo)} ${espN(f.largo / 2)} ${espN(f.alto / 2)})` : ''}">${dentro.pezzi.join('')}</g></g>`);
  }
  const nero = tinta('nero');
  for (const s of tavSegni(doc, t)) pezzi.push(tavSegnoSvg(s, alto, nero));
  const svg = `<svg xmlns="${ESP_SPAZIO}" viewBox="0 0 ${espN(largo)} ${espN(alto)}" width="${espN(largo)}mm" height="${espN(alto)}mm" fill="none" stroke-linecap="round" stroke-linejoin="round" font-family="${ESP_CARATTERE}">`
    + `<title>${espXml(doc.nome + ' - ' + t.nome)}</title><defs>${ritagli.join('')}</defs>${pezzi.join('')}</svg>`;
  return { svg, largo, alto, oggetti: quanti };
}
