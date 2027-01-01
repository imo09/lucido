// QUOTE: i tipi quota-angolare e quota-raggiale, il posto del testo, e come una quota segue ciò che misura. Motore, senza pagina: si prova con node
// (prove/disegno-quote.test.mjs). Il tipo quota, fra due punti, sta in 32-disegno.js, gli stili in 32-disegno-quote-stili.js,
// i comandi in 63-disegno-quote.js.

const DIS_DIPENDE_QUOTA = ['scala', 'stili'];   // l'altezza sulla carta e lo stile (contratti, C3); ciò che misura è scritto nella quota
const DIS_CAMPI_QUOTA = { altezza: { tipo: 'lunghezza', titolo: 'Altezza del testo', predefinito: 0.15 }, altezzaCarta: CAMPO_CARTA, testo: { tipo: 'testo', titolo: 'Testo', predefinito: '' },
  stile: { tipo: 'testo', titolo: 'Stile', facoltativo: true, mostra: (o, doc) => disNomeStile(doc, o), scelte: doc => disStili(doc).map(s => s.nome) }, segue: { tipo: 'legami', titolo: 'Segue', facoltativo: true }, testoIn: { tipo: 'punto', titolo: 'Centro del testo', facoltativo: true, nascosto: true } };
// dove va il testo di una quota fra due punti quando non ci sta: vedi "il posto del testo"
const DIS_CAMPI_POSTO = { lato: { tipo: 'numero', titolo: 'Lato del testo', facoltativo: true, nascosto: true }, riga: { tipo: 'numero', titolo: 'Riga del testo', facoltativo: true, nascosto: true } };
const DIS_MISURATI = { quota: ['da', 'a'], 'quota-angolare': ['vertice', 'da', 'a'], 'quota-raggiale': ['centro'] };   // i punti misurati di ogni tipo di quota
const disEQuota = o => !!o && !!DIS_MISURATI[o.tipo];

// disLeggibile(gradi) -> lo stesso angolo o il suo opposto: un testo si legge da sotto o da destra
const disLeggibile = a => { const g = aNorma(a); return g > 90 + 1e-6 && g <= 270 + 1e-6 ? aNorma(g - 180) : g; };

// ---------- il posto del testo ----------
// Un testo che ci sta va a metà, sopra la linea di quota. Uno che non ci sta va dove dicono due numeri della quota, scritti quando nasce la
// fila di quote (disPosti): valgono a ogni scala, e finché il testo ci sta non contano.
//   riga   0: di fianco, oltre un capo, con la linea di quota che prosegue sotto; 1, 2, ...: fuori dalle linee di riferimento, dalla parte opposta
//          a ciò che si misura, una riga più in là dell'altra, con un filo che parte da metà della linea di quota. Se manca vale 1
//   lato   -1: dalla parte del primo punto; 1: del secondo; 0: a cavallo del filo. Se manca vale 0
// testoIn, il centro del testo, vince su tutto: è il posto scelto a mano. Gli spazi guardano le misure vere dello stile (disVeste): un segno grande,
// un testo basso sulla linea o linee di riferimento lunghe spostano il testo quanto serve; con le misure di sempre valgono i numeri qui sotto.
// disAria(veste) -> quanto spazio serve fra un capo della linea di quota e un testo sopra la linea: di più se il segno arriva all'altezza del testo
const disTocca = w => w.alto + w.h * (w.giu - 0.06) > w.stacco, disAria = w => (disTocca(w) ? Math.max(w.h * DIS_STA, w.dentro + w.h * 0.04) : w.h * DIS_STA);
// disRigaFuori(veste, su) -> a che distanza dalla linea di quota sta la base della prima riga fuori: sopra passa oltre i testi vicini, sotto oltre le linee di riferimento
const disRigaFuori = (w, su) => Math.max(w.h * DIS_RIGA1, (su ? Math.max(w.stacco + w.h * 1.25, Math.max(w.oltre, w.alto) + w.h * 0.3) : Math.max(w.oltre, w.alto) + w.h * 1.1) - 1e-9) + w.cresce;
const DIS_STA = 0.4, DIS_ARIA = 0.25, DIS_RIGA1 = 1.6, DIS_RIGA = 1.3;   // in altezze di testo: l'aria per lato di un testo che ci sta, quella fra testo e filo, la prima riga fuori, il passo fra le righe
// disTelaio(quota) -> { medio, u, n, angolo, lungo, fuori, verso }: il sistema in cui si mette il testo. u è la direzione di lettura, n il
// suo alto; lungo la linea di quota; fuori +1 se ciò che si misura sta sotto (o sulla linea), -1 se sta sopra; verso +1 se u va dal primo punto al secondo
function disTelaio(o) {
  const { u: retta, q1, q2 } = disQuotaGeometria(o), dir = pUguali(q1, q2) ? retta : disVersore(q1, q2), angolo = disLeggibile(pAngolo([0, 0], dir)), u = pPolare([0, 0], 1, angolo), n = [-u[1], u[0]];
  const sopra = disScalare(pMeno(q1, o.da), n) + disScalare(pMeno(q2, o.a), n);
  return { medio: pMedio(q1, q2), u, n, angolo, lungo: pDist(q1, q2), fuori: sopra < -1e-9 ? -1 : 1, verso: disScalare(dir, u) < 0 ? -1 : 1 };
}
// disVesteScritta(quota, doc) -> la veste con quanto scendono e crescono le lettere di prefisso e suffisso (una parentesi va più in basso di una cifra)
function disVesteScritta(o, doc) {
  const w = disVeste(o, doc), { prefisso, suffisso } = w.stile;
  if (o.testo || !(prefisso || suffisso)) return w;
  const [su, giu] = carAlto(disQuotaTesto(o, doc), 1);
  return { ...w, giu, cresce: Math.max(0, su + giu - 1.23) * w.h };
}
// disCiSta(quota, doc) -> { largo, h, testo, sta, w }: quanto è largo il testo, se sta fra le due linee di riferimento, e la sua veste
function disCiSta(o, doc) {
  const w = disVesteScritta(o, doc), h = w.h, testo = disQuotaTesto(o, doc), largo = carLargo(testo, h), { q1, q2 } = disQuotaGeometria(o);
  return { largo, h, testo, sta: largo + 2 * disAria(w) <= pDist(q1, q2), w };
}
// disTestoPosto(telaio, quota, doc) -> { x, y, filo }: il punto di mezzo della linea di base nel telaio, e la linea in più che serve ([[x, y], ...] o null)
function disTestoPosto(t, o, doc) {
  const { largo, h, sta, w } = disCiSta(o, doc), aria = DIS_ARIA * h, mezzo = largo / 2;
  if (ePunto(o.testoIn)) return disTestoLibero(t, o.testoIn, largo, h, true);
  if (sta) return { x: 0, y: w.stacco, filo: null, casa: true };
  const lato = Math.sign(o.lato || 0) * t.verso, riga = o.riga === 0 && lato ? 0 : Math.max(1, Math.round(o.riga || 1));
  const fianco = disTocca(w) ? Math.max(h * 0.6, w.dentro + h * 0.2) : h * 0.6;   // di fianco stanno anche le frecce che puntano da fuori
  if (!riga) return { x: lato * (t.lungo / 2 + fianco + mezzo), y: w.stacco, filo: [[lato * t.lungo / 2, 0], [lato * (t.lungo / 2 + fianco + largo), 0]] };
  const y = t.fuori * (disRigaFuori(w, t.fuori > 0) + (h * DIS_RIGA + w.cresce) * (riga - 1));
  return { x: lato * (mezzo + aria), y, filo: [[0, 0], [0, y + h * (lato ? (t.fuori > 0 ? 1 : -0.1) : t.fuori > 0 ? -Math.max(0.25, w.giu + 0.05) : 1.1 + w.cresce / h)]] };
}
// disTestoLibero(telaio, centro, largo, h, prosegue) -> lo stesso, per un testo messo a mano. Vicino alla linea di quota ma oltre un capo la linea prosegue
// fin sotto il testo; lontano lo raggiunge un filo.
function disTestoLibero(t, centro, largo, h, prosegue) {
  const d = pMeno(centro, t.medio), x = disScalare(d, t.u), y = disScalare(d, t.n), capo = t.lungo / 2, lato = x < 0 ? -1 : 1, dentro = (v, a, b) => Math.max(a, Math.min(b, v));
  const posto = filo => ({ x, y: y - h / 2, filo });
  if (Math.abs(y) < h * 1.6) {
    if (Math.abs(x) + largo / 2 <= capo + 1e-9) return posto(null);
    if (prosegue) return posto([[lato * capo, 0], [lato * (Math.abs(x) + largo / 2), 0]]);
  }
  const arrivo = dentro(0, x - largo / 2, x + largo / 2), parte = prosegue ? dentro(arrivo, -capo, capo) : 0, fianco = Math.abs(y) < h * 1.6;
  return posto([[parte, 0], fianco ? [x - lato * (largo / 2 + h * DIS_ARIA), y] : [arrivo, y - Math.sign(y) * h * 0.75]]);
}
// disTestoMesso(telaio, quota, doc) -> le primitive: il filo, se c'è, e il testo
function disTestoMesso(t, o, doc) {
  const { h, testo, w } = disCiSta(o, doc), { x, y, filo } = disTestoPosto(t, o, doc), qui = ([a, b]) => pSomma(t.medio, pSomma(pPer(t.u, a), pPer(t.n, b)));
  return [...(filo ? [{ p: 'linea', punti: filo.map(qui), ...w.linea }] : []), { p: 'testo', pos: qui([x, y]), testo, h, angolo: t.angolo, all: 'centro', ...w.testo }];
}
// disTestoCentro(quota, doc) -> il centro del testo com'è disegnato: serve alla maniglia e ai file DXF
function disTestoCentro(o, doc) { const x = TIPI[o.tipo].primitive(o, doc).find(p => p.p === 'testo'); return x ? pPolare(x.pos, x.h / 2, x.angolo + 90) : null; }
// disConTesto(quota, campi) -> i campi che cambiano, con il testo messo a mano che resta allo stesso posto rispetto alla linea di quota
function disConTesto(o, campi) {
  if (!ePunto(o.testoIn)) return campi;
  const nuova = { ...o, ...campi };
  if (o.tipo === 'quota-angolare') {
    const v = disAngolare(o), w = disAngolare(nuova), gira = pAngolo(v.c, o.testoIn) - v.da - v.valore / 2;
    return { ...campi, testoIn: pPolare(w.c, Math.max(0, w.r + pDist(v.c, o.testoIn) - v.r), w.da + w.valore / 2 + gira) };
  }
  if (o.tipo !== 'quota' || pUguali(nuova.da, nuova.a)) return campi;
  const v = disQuotaGeometria(o), w = disQuotaGeometria(nuova), d = pMeno(o.testoIn, pMedio(v.q1, v.q2));
  return { ...campi, testoIn: pSomma(pMedio(w.q1, w.q2), pSomma(pPer(w.u, disScalare(d, v.u)), pPer(w.n, disScalare(d, v.n)))) };
}
// disPosti(doc, fila) -> [{ lato, riga }, ...]: dove va il testo di ogni quota di una fila che sta sulla stessa linea, una attaccata all'altra, se non ci
// sta. fila è in ordine lungo la linea. Si guarda chi è stretta a una scala molto piccola (1:200, o la metà di quella del disegno): in un gruppo di
// strette chi sta in fondo alla fila scrive di fianco, fuori; le altre fanno una piramide (o, in una o due accanto a un capo, una scala verso l'interno), metà verso sinistra e metà verso destra, più in alto verso il
// centro. Così nessun filo passa su un testo e nessun testo su un altro, a qualunque scala e anche se alcune intanto ci stanno. Due gruppi divisi da un
// vano piccolo usano righe diverse.
function disPosti(doc, fila) {
  const lontano = { ...doc, scala: Math.max(200, (doc.scala || 100) * 2) }, n = fila.length, posti = fila.map(() => ({ lato: 0, riga: 1 }));
  if (n < 2) return posti;
  const conti = fila.map(q => disCiSta(q, lontano)), geo = fila.map(disQuotaGeometria), lungo = pMeno(pMedio(geo[n - 1].q1, geo[n - 1].q2), pMedio(geo[0].q1, geo[0].q2)), versi = geo.map(g => (disScalare(pMeno(g.q2, g.q1), lungo) < 0 ? -1 : 1));
  const stretta = i => !conti[i].sta && !ePunto(fila[i].testoIn);
  let prima = null;   // il gruppo di prima: { fine, min, max, largo }
  for (let i = 0; i < n; i++) {
    if (!stretta(i)) continue;
    let j = i;
    while (j + 1 < n && stretta(j + 1)) j++;
    let da = i, a = j;
    if (i === 0) posti[da++] = { lato: -1, riga: 0 };
    if (j === n - 1 && a >= da) posti[a--] = { lato: 1, riga: 0 };
    const quante = a - da + 1, inizio = i === 0, capo = quante > 0 && quante < 3 && inizio !== (j === n - 1);
    // accanto a un capo della fila passa la linea di riferimento della quota totale: se la piramide la toccherebbe, una o due strette scrivono verso l'interno
    const mezzi = k => (inizio ? fila.slice(0, k) : fila.slice(k + 1)).reduce((s, q) => s + disQuotaGeometria(q).valore, disQuotaGeometria(fila[k]).valore / 2), sporge = k => conti[k].largo * (quante === 1 ? 0.5 : 1) + conti[k].h * DIS_STA;
    const verso1 = capo && mezzi(inizio ? da : a) < sporge(inizio ? da : a) ? (inizio ? 1 : -1) : 0, righe = verso1 ? quante : Math.ceil(quante / 2);
    if (quante > 0) {
      const largo = Math.max(...conti.slice(da, a + 1).map(c => c.largo + c.h)) * (quante === 1 && !verso1 ? 0.5 : 1);   // quanto può sporgere oltre il gruppo
      const spazio = prima ? fila.slice(prima.fine + 1, da).reduce((s, q) => s + disQuotaGeometria(q).valore, 0) : Infinity, salto = !prima || spazio > largo + prima.largo || righe < prima.min ? 0 : prima.max;
      for (let k = da; k <= a; k++) { const s = k - da, d = a - k; posti[k] = verso1 ? { lato: verso1, riga: salto + (inizio ? d : s) + 1 } : { lato: Math.sign(s - d), riga: salto + Math.min(s, d) + 1 }; }
      prima = { fine: a, min: salto + 1, max: salto + righe, largo };
    }
    i = j;
  }
  return posti.map((p, i) => ({ lato: p.lato * versi[i] || 0, riga: p.riga }));
}
// disFilaDi(doc, quota) -> le quote sulla stessa linea attaccate a quella, una dopo l'altra, lei compresa, in ordine lungo la linea
function disFilaDi(doc, q) {
  const { u, q1, q2 } = disQuotaGeometria(q), s = p => disScalare(pMeno(p, q1), u), capi = o => { const g = disQuotaGeometria(o), x = [g.q1, g.q2].sort((a, b) => s(a) - s(b)); return { u: g.u, da: x[0], a: x[1] }; }, viste = new Set([q.id]);
  const oltre = (punto, dopo) => indVicini(doc, rqAllarga(rqDaPunti([punto]), 1e-6)).find(o => o.tipo === 'quota' && !viste.has(o.id) && lucidoUsabile(doc, o, true) && Math.abs(disVettore(disQuotaGeometria(o).u, u)) < 1e-6 && pUguali(capi(o)[dopo ? 'da' : 'a'], punto, 1e-6));
  const fila = [q], mio = capi(q);
  for (const dopo of [true, false]) for (let qui = dopo ? mio.a : mio.da, o; fila.length < 500 && (o = oltre(qui, dopo));) { viste.add(o.id); if (dopo) fila.push(o); else fila.unshift(o); qui = capi(o)[dopo ? 'a' : 'da']; }
  return fila;
}
// disOrdinaFile(doc, quali) -> [[posto in doc.oggetti, { lato, riga }], ...]: il posto dei testi di quote appena lette, solo per quelle che ne hanno uno loro
function disOrdinaFile(doc, quali) {
  const attesa = new Map(quali.map(i => [doc.oggetti[i].id, i])), esito = [];
  for (const id of [...attesa.keys()]) {
    if (!attesa.has(id)) continue;
    const fila = disFilaDi(doc, docOggetto(doc, id)), posti = disPosti(doc, fila);
    fila.forEach((o, k) => { const i = attesa.get(o.id), campi = Object.fromEntries(Object.entries(disPostoSuo(posti[k])).filter(([, x]) => x !== undefined)); if (i !== undefined && Object.keys(campi).length) esito.push([i, campi]); attesa.delete(o.id); });
  }
  return esito;
}
// disPostoLetto(quota, centro, testo, doc) -> i campi del posto per un testo che un file mette in quel punto: quelli automatici se è uno dei loro posti (con
// il testo com'era scritto nel file), altrimenti testoIn
function disPostoLetto(o, centro, testo, doc) {
  const scritta = { ...o, ...(testo ? { testo } : {}) }, h = altezzaVera(o, doc), vale = campi => { const c = disTestoCentro({ ...scritta, ...campi }, doc); return !!c && pUguali(c, centro, h * 0.12); };
  if (vale({})) return {};
  if (o.tipo === 'quota') for (let riga = 0; riga < 9; riga++) for (const lato of [0, -1, 1]) if (vale({ lato, riga })) return disPostoSuo({ lato, riga });
  return { testoIn: centro };
}
// disPostoSuo({ lato, riga }) -> i campi da scrivere: ciò che vale quando mancano non si scrive
const disPostoSuo = ({ lato, riga }) => ({ lato: lato || undefined, riga: riga === 1 ? undefined : riga });

// ---------- quota angolare ----------
// disAngolare(quota) -> { c, r, da, a, valore, dritto }: l'arco di quota, da "da" ad "a" in senso antiorario, e i gradi misurati. Fra i due
// angoli che i lati formano (uno e il suo resto a 360) vale quello dove sta il punto "linea".
function disAngolare(o) {
  const g1 = pAngolo(o.vertice, o.da), g2 = pAngolo(o.vertice, o.a), dritto = angoloNellArco(pAngolo(o.vertice, o.linea), g1, g2), [da, a] = dritto ? [g1, g2] : [g2, g1];
  return { c: o.vertice, r: pDist(o.vertice, o.linea), da, a, valore: arcoAmpiezza(da, a), dritto };
}
// disLatiAngolo([a1, b1], [a2, b2], p) -> { vertice, da, a }: l'angolo fra due rette visto da p. Dei quattro che fanno incrociandosi si prende
// quello dove sta p; null se le rette sono parallele. da e a sono estremi dei lati, quando ce n'è uno da quella parte.
function disLatiAngolo([a1, b1], [a2, b2], p) {
  const u = disVersore(a1, b1), v = disVersore(a2, b2), croce = disVettore(u, v), vertice = Math.abs(croce) < 1e-9 ? null : segIncrocio(a1, b1, a2, b2, true);
  if (!vertice) return null;
  const d = pMeno(p, vertice), s1 = disVettore(d, v) / croce, s2 = disVettore(u, d) / croce;   // p = vertice + s1 u + s2 v
  const capo = (a, b, dir, s) => {
    const verso = pPer(dir, s < 0 ? -1 : 1), quanto = q => disScalare(pMeno(q, vertice), verso), lontano = quanto(a) > quanto(b) ? a : b;
    return quanto(lontano) > 1e-6 ? lontano : pSomma(vertice, pPer(verso, pDist(a, b)));
  };
  return { vertice, da: capo(a1, b1, u, s1), a: capo(a2, b2, v, s2) };
}
tipoOggetto({
  nome: 'quota-angolare', titolo: 'Quota angolare', plurale: 'Quote angolari',
  campi: { vertice: { tipo: 'punto', titolo: 'Vertice' }, da: { tipo: 'punto', titolo: 'Primo lato' }, a: { tipo: 'punto', titolo: 'Secondo lato' }, linea: { tipo: 'punto', titolo: 'Arco di quota' }, ...DIS_CAMPI_QUOTA },
  dipende: DIS_DIPENDE_QUOTA,
  primitive(o, doc) {
    const { c, r, da, a, valore } = disAngolare(o), w = disVeste(o, doc, true), h = w.h, prim = [];
    if (r < EPS) return [{ p: 'linea', punti: [o.da, o.vertice, o.a] }];
    for (const p of [o.da, o.a]) {   // il riferimento prolunga il lato fino all'arco, solo dove il lato non ci arriva
      const g = pAngolo(c, p), d = pDist(c, p);
      if (d < r - h * 0.1) prim.push({ p: 'linea', punti: [pPolare(c, Math.max(d + Math.min(w.distacco, (r - d) / 2), r - w.lungoRif), g), pPolare(c, r + w.oltre, g)], ...w.rif });
    }
    prim.push({ p: 'arco', c, r, da: aNorma(da), a: aNorma(a), ...w.linea });
    const freccia = disGradi(w.a * 1.1 / r), strette = w.segno === 'freccia' && freccia * 2.6 > valore, piega = Math.min(freccia / 2, 40);   // la freccia segue la corda dell'arco, non la tangente
    prim.push(...disSegno(w, pPolare(c, r, da), strette ? da + 90 - piega : da - 90 + piega), ...disSegno(w, pPolare(c, r, a), strette ? a - 90 + piega : a + 90 - piega));
    const mezzo = da + valore / 2, angolo = disLeggibile(mezzo - 90), fuori = Math.cos(disRad(mezzo - 90 - angolo)) > 0, testo = o.testo || gradi(valore, w.stile.decimali), largo = carLargo(testo, h), lungo = disRad(valore) * r;
    const u = pPolare([0, 0], 1, angolo), n = [-u[1], u[0]], medio = pPolare(c, r, mezzo), metti = (x, y) => prim.push({ p: 'testo', pos: pSomma(medio, pSomma(pPer(u, x), pPer(n, y))), testo, h, angolo, all: 'centro', ...w.testo });
    if (ePunto(o.testoIn)) {
      const { x, y, filo } = disTestoLibero({ medio, u, n, lungo }, o.testoIn, largo, h, false);
      if (filo) prim.push({ p: 'linea', punti: filo.map(([a, b]) => pSomma(medio, pSomma(pPer(u, a), pPer(n, b)))), ...w.linea });
      metti(x, y);
    } else if (largo + 2 * disAria(w) <= lungo) metti(0, w.stacco);   // sopra l'arco, visto da chi legge
    else metti(0, fuori ? Math.max(h * 0.8, w.stacco, w.oltre + h * 0.3 - 1e-9, w.alto + h * 0.3) : -Math.max(h * 1.85, w.oltre + h * 1.35 - 1e-9, w.alto + h * 1.35));   // non ci sta: fuori dall'arco, oltre la fine delle linee di riferimento
    return prim;
  },
  misure: o => [{ titolo: 'Angolo', valore: disAngolare(o).valore, unita: '°' }],
  agganci: o => { const q = disAngolare(o); return [{ tipo: 'centro', p: q.c }, { tipo: 'estremo', p: pPolare(q.c, q.r, q.da) }, { tipo: 'estremo', p: pPolare(q.c, q.r, q.a) }]; }
});

// ---------- quota di raggio e di diametro ----------
// disRaggiale(quota) -> { g, fuori, bordo, opposto, valore }: la direzione in gradi, se il testo sta fuori, i due punti sul cerchio, la misura
function disRaggiale(o) {
  const g = pUguali(o.centro, o.linea, EPS) ? 0 : pAngolo(o.centro, o.linea);
  return { g, fuori: pDist(o.centro, o.linea) > o.raggio, bordo: pPolare(o.centro, o.raggio, g), opposto: pPolare(o.centro, o.raggio, g + 180), valore: o.raggio * (o.diametro ? 2 : 1) };
}
// disRaggialeTesto(quota, doc) -> { testo, largo, fine, medio }: la scritta e quanto è lunga all'incirca, dove finisce la linea, il punto della
// linea sotto il centro del testo. Fuori la linea prosegue sotto il testo; dentro il testo sta a metà della linea.
function disRaggialeTesto(o, doc) {
  const { g, fuori: oltre, bordo, opposto, valore } = disRaggiale(o), h = altezzaVera(o, doc), testo = o.testo || (o.diametro ? '⌀ ' : 'R ') + disValore(valore, disStile(doc, o)), largo = carLargo(testo, h), freccia = disVeste(o, doc, true).a * 1.1;
  const fuori = oltre || largo + (o.diametro ? 2 * freccia + h * 0.6 : freccia + h * 0.5) > valore;   // dentro ci devono stare anche le frecce: se no va fuori
  const fine = fuori ? pPolare(o.centro, Math.max(pDist(o.centro, o.linea), o.raggio + h * 1.6 + largo), g) : bordo;
  return { testo, largo, fine, medio: fuori ? pPolare(fine, largo / 2, g + 180) : pMedio(o.diametro ? opposto : o.centro, bordo) };
}
tipoOggetto({
  nome: 'quota-raggiale', titolo: 'Quota di raggio', plurale: 'Quote di raggio',
  campi: { centro: { tipo: 'punto', titolo: 'Centro' }, raggio: { tipo: 'lunghezza', titolo: 'Raggio' }, linea: { tipo: 'punto', titolo: 'Posizione del testo' }, diametro: { tipo: 'booleano', titolo: 'Diametro', predefinito: false }, ...DIS_CAMPI_QUOTA },
  dipende: DIS_DIPENDE_QUOTA,
  primitive(o, doc) {
    const { g, bordo, opposto } = disRaggiale(o), w = disVeste(o, doc, true), h = w.h, { testo, fine, medio } = disRaggialeTesto(o, doc), angolo = disLeggibile(g);
    const prim = [{ p: 'linea', punti: [o.diametro ? opposto : o.centro, fine], ...w.linea }, ...disSegno(w, bordo, g)];
    if (o.diametro) prim.push(...disSegno(w, opposto, g + 180));
    prim.push({ p: 'testo', pos: pPolare(medio, w.stacco, angolo + 90), testo, h, angolo, all: 'centro', ...w.testo });
    return prim;
  },
  misure: o => [{ titolo: o.diametro ? 'Diametro' : 'Raggio', valore: disRaggiale(o).valore, unita: 'm' }],
  agganci: o => { const q = disRaggiale(o); return [{ tipo: 'centro', p: o.centro }, { tipo: 'estremo', p: q.bordo }, ...(o.diametro ? [{ tipo: 'estremo', p: q.opposto }] : [])]; }
});

// ---------- in serie e da una linea di base ----------
// disSerie(da, punti, linea, modo) -> le quote una di seguito all'altra: ognuna parte dove finisce quella prima, tutte sulla stessa linea.
const disVale = q => !pUguali(q.da, q.a) && disQuotaGeometria(q).valore > 1e-7;
const disSerie = (da, punti, linea, modo) => punti.map((a, i) => ({ da: i ? punti[i - 1] : da, a, linea, modo })).filter(disVale);
// disModoFila(punti, p) -> orizzontale o verticale secondo dove sta la linea di quota; se così la misura fosse zero, l'altro
function disModoFila(punti, p) {
  const modo = disQuotaModo(punti[0], punti[punti.length - 1], p), k = modo === 'verticale' ? 1 : 0;
  return modo !== 'allineata' && punti.every(q => Math.abs(q[k] - punti[0][k]) < 1e-7) ? (k ? 'orizzontale' : 'verticale') : modo;
}
// disBase(da, punti, linea, modo, passo, prima) -> le quote che partono tutte da "da", ognuna con la linea più in fuori di un passo.
// Fuori è la parte opposta ai punti misurati. prima: quanti passi ci sono già (1 se la prima quota esiste).
function disBase(da, punti, linea, modo, passo, prima = 0) {
  if (!punti.length) return [];
  const { n } = disQuotaGeometria({ da, a: punti[punti.length - 1], linea, modo }), verso = disScalare(pMeno(linea, da), n) < 0 ? -1 : 1;
  return punti.map((a, i) => ({ da, a, linea: pSomma(linea, pPer(n, verso * passo * (i + prima))), modo })).filter(disVale);
}
// disCapoLibero(quota, punto) -> l'estremo da cui continua una serie: quello dalla parte del punto nuovo
function disCapoLibero(q, p) {
  const { u } = disQuotaGeometria(q), s = x => disScalare(pMeno(x, q.da), u), a = s(q.a), nuovo = s(p);
  return (a >= 0 ? nuovo < -EPS : nuovo > EPS) ? q.da : q.a;
}

// ---------- ciò che una quota misura ----------
// disAncore(doc, oggetto) -> i suoi punti notevoli, sempre nello stesso ordine: quelli a cui una quota si lega
const disAncore = (doc, o) => (!o || !TIPI[o.tipo] ? [] : [...(TIPI[o.tipo].agganci ? TIPI[o.tipo].agganci(o, doc) : []), ...(AGG_SEMPLICI.includes(o.tipo) ? [] : aggDaPrimitive(oggettoPrimitive(doc, o)))]);
const disMisurabile = o => !!TIPI[o.tipo] && !TIPI[o.tipo].senzaAgganci && !AGG_MUTI.includes(o.tipo) && !['paragrafo', 'direttrice', 'legenda', 'nuvola', 'retta'].includes(o.tipo);
// disChiSta(doc, punto, fra) -> gli id degli oggetti che hanno lì un punto notevole, dal più recente
function disChiSta(doc, p, fra = doc.oggetti) {
  // il punto di inserimento e i centri possono stare fuori da ciò che si vede: l'ingombro si allarga di quanto è grande l'oggetto
  const vicino = o => { const q = oggettoIngombro(doc, o); if (!q) return true; const m = Math.max(q.x2 - q.x1, q.y2 - q.y1) + 1; return p[0] >= q.x1 - m && p[0] <= q.x2 + m && p[1] >= q.y1 - m && p[1] <= q.y2 + m; };
  const presso = fra === doc.oggetti ? new Set(indVicini(doc, rqAllarga(rqDaPunti([p]), 1e-6))) : null;   // l'indice conosce i centri di archi e lati curvi
  return fra.filter(o => o && disMisurabile(o) && lucidoUsabile(doc, o, true) && (AGG_SEMPLICI.includes(o.tipo) ? !presso || presso.has(o) : vicino(o)) && disAncore(doc, o).some(a => pUguali(a.p, p, 1e-6))).map(o => o.id).reverse();
}
// disTondi(doc, oggetto) -> i cerchi e gli archi con cui si disegna; disTondoDi -> il numero d'ordine di quello che la quota misura, o -1
const disTondi = (doc, o) => oggettoPrimitive(doc, o).flatMap(x => (primCurva(x) ? primLati(x) : [x])).filter(x => x.p === 'cerchio' || x.p === 'arco');
const disTondoDi = (doc, o, q) => disTondi(doc, o).findIndex(x => pUguali(x.c, q.centro, 1e-6) && Math.abs(x.r - q.raggio) < 1e-6);
// disLatoSotto(doc, punto, vertice) -> l'id dell'oggetto più recente con un lato dritto che passa per il punto e guarda il vertice
function disLatoSotto(doc, p, vertice) {
  const zona = { x1: p[0] - 1e-6, y1: p[1] - 1e-6, x2: p[0] + 1e-6, y2: p[1] + 1e-6 };
  const o = [...indVicini(doc, zona)].reverse().find(x => disMisurabile(x) && lucidoUsabile(doc, x, true) && rqSiToccano(oggettoIngombro(doc, x), zona) && disLatiDritti(doc, x).some(l => !pUguali(...l) && segDistanza(p, ...l) < 1e-6 && disSullaRetta(l, vertice)));
  return o ? o.id : null;
}
// disLega(doc, quota) -> il campo segue della quota, o undefined. Per una quota di raggio il cerchio o l'arco; per un angolo i due lati, se ci
// sono; negli altri casi, per ogni punto, l'oggetto che lì ha un punto notevole. Se uno solo li ha tutti vince lui: la quota di un muro segue
// il muro, anche dove il muro ne tocca un altro.
function disLega(doc, q) {
  if (q.tipo === 'quota-raggiale') { const o = [...doc.oggetti].reverse().find(x => disMisurabile(x) && lucidoUsabile(doc, x, true) && disTondoDi(doc, x, q) >= 0); return o ? { oggetto: [o.id] } : undefined; }
  if (q.tipo === 'quota-angolare') { const lato1 = disLatoSotto(doc, q.da, q.vertice), lato2 = disLatoSotto(doc, q.a, q.vertice); if (lato1 && lato2) return { lato1: [lato1], lato2: [lato2] }; }
  const nomi = DIS_MISURATI[q.tipo], chi = nomi.map(k => disChiSta(doc, q[k])), tutti = chi[0].find(id => chi.every(x => x.includes(id)));
  const coppie = nomi.map((k, i) => [k, tutti || chi[i][0]]).filter(([, id]) => id);
  return coppie.length ? Object.fromEntries(coppie.map(([k, id]) => [k, [id]])) : undefined;
}

// ---------- seguire ----------
// disMossa(vecchio, nuovo, prima, dopo) -> la trasformazione che porta tutti i punti notevoli di prima su quelli di dopo, o null se la forma è
// cambiata. Serve perché uno specchio cambia l'ordine dei punti. La danno due punti dell'oggetto, o uno con angolo e misura; se vanno bene
// tutte e due, conta quella senza specchio: un oggetto simmetrico specchiato e uno girato sono la stessa cosa.
function disMossa(vecchio, nuovo, prima, dopo) {
  const punti = o => Object.entries(TIPI[o.tipo].campi).flatMap(([k, c]) => (c.tipo === 'punto' && ePunto(o[k]) ? [o[k]] : c.tipo === 'punti' ? o[k] : [])), v = punti(vecchio), n = punti(nuovo);
  if (!v.length || v.length !== n.length || prima.length !== dopo.length) return null;
  const k = v.findIndex(q => pDist(q, v[0]) > DIS_NODO), misura1 = o => o.raggio || o.larghezza || o.scala || 1, giro = o => o.angolo || 0;
  const capi = k > 0 ? [{ s: pDist(n[0], n[k]) / pDist(v[0], v[k]), a: pAngolo(v[0], v[k]), b: pAngolo(n[0], n[k]) }] : [0, 180].map(piu => ({ s: misura1(nuovo) / misura1(vecchio), a: giro(vecchio), b: giro(nuovo) + piu }));
  for (const specchio of [1, -1]) for (const { s, a, b } of capi) {
    const m = q => pPolare(n[0], pDist(v[0], q) * s, b + specchio * (pAngolo(v[0], q) - a));
    if (prima.every(x => { const q = m(x.p); return dopo.some(y => y.tipo === x.tipo && pUguali(y.p, q, 1e-5)); })) return m;
  }
  return null;
}
// disPortato(cx, id, punto) -> dove è finito quel punto dell'oggetto dopo il passo; null se l'oggetto non c'è più o quel punto non era suo
function disPortato(cx, id, p) {
  const vecchio = cx.prima(id), nuovo = docOggetto(cx.doc, id);
  if (!vecchio || !nuovo) return null;
  const prima = disAncore(cx.docPrima(), vecchio), dopo = disAncore(cx.doc, nuovo), i = prima.findIndex(a => pUguali(a.p, p, 1e-6));
  if (i < 0) return null;
  const mossa = disMossa(vecchio, nuovo, prima, dopo);
  if (mossa) { const q = mossa(p), vicini = dopo.filter(a => a.tipo === prima[i].tipo).sort((x, y) => pDist(x.p, q) - pDist(y.p, q)); return vicini[0].p; }
  if (prima.length === dopo.length && prima[i].tipo === dopo[i].tipo) return dopo[i].p;
  if (nuovo.tipo === 'muro' && vecchio.tipo === 'muro') {   // gli incroci con gli altri muri cambiano i suoi spigoli: conta il posto rispetto all'estremo più vicino
    const da = pDist(p, vecchio.da) <= pDist(p, vecchio.a), u = disVersore(vecchio.da, vecchio.a), v = disVersore(nuovo.da, nuovo.a), d = pMeno(p, da ? vecchio.da : vecchio.a), k = nuovo.spessore / vecchio.spessore;
    const q = pSomma(da ? nuovo.da : nuovo.a, pSomma(pPer(v, disScalare(d, u)), pPer([-v[1], v[0]], disVettore(u, d) * k))), vicino = dopo.filter(a => a.tipo === 'estremo').sort((x, y) => pDist(x.p, q) - pDist(y.p, q))[0];
    return vicino && pDist(vicino.p, q) < nuovo.spessore ? vicino.p : q;
  }
  const fermo = dopo.find(a => pUguali(a.p, p, 1e-6));   // un vertice in più o in meno: gli altri non si sono mossi
  return fermo ? fermo.p : null;
}
// disLegami(cx, quota, nomi) -> { vecchia, punti, segue, persi }: per ogni punto dove deve stare adesso e che cosa segue. Un punto che chi
// disegna ha spostato da solo resta dove l'ha messo, e si lega a ciò che trova lì.
function disLegami(cx, o, nomi) {
  const vecchia = cx.prima(o.id) || o, punti = {}, segue = {};
  let persi = 0;
  for (const k of nomi) {
    let suo = (o.segue[k] || [])[0];
    if (!suo) continue;
    const prima = vecchia[k];
    let q = disPortato(cx, suo, prima);
    if (!q) {   // l'oggetto è sparito o ha perso quel punto: vale chi è nato nello stesso passo e ha un punto lì
      suo = disChiSta(cx.doc, prima, cx.creati.map(x => docOggetto(cx.doc, x)))[0]; q = suo ? prima : null;
    }
    if (!pUguali(o[k], prima, 1e-9) && !(q && pUguali(o[k], q, 1e-6))) { suo = disChiSta(cx.doc, o[k])[0]; q = null; } else if (!q) persi++;
    if (suo) segue[k] = [suo];
    if (q && !pUguali(q, o[k], 1e-9)) punti[k] = q;
  }
  return { vecchia, punti, segue: Object.keys(segue).length ? segue : undefined, persi };
}
const DIS_PERSA = 'Una quota non trova più ciò che misurava: resta dov\'è e non lo segue più';
function disEsito(o, campi, segue, persi) {
  if (JSON.stringify(segue) !== JSON.stringify(o.segue)) campi = { ...campi, segue };
  const cambia = Object.keys(campi).length > 0;
  return cambia || persi ? { ...(cambia ? { campi } : {}), ...(persi ? { avviso: DIS_PERSA } : {}) } : null;
}
SEGUE.quota = (cx, o) => {
  const { vecchia, punti, segue, persi } = disLegami(cx, o, DIS_MISURATI.quota), campi = { ...punti };
  if (Object.keys(punti).length && pUguali(o.linea, vecchia.linea, 1e-9)) {   // la linea di quota tiene la sua distanza da ciò che misura
    const nuova = { ...o, ...punti }, { n } = disQuotaGeometria(vecchia);
    if (o.modo === 'allineata') { if (!pUguali(nuova.da, nuova.a)) campi.linea = pSomma(pMedio(nuova.da, nuova.a), pPer(disQuotaGeometria(nuova).n, disScalare(pMeno(vecchia.linea, vecchia.da), n))); }
    else { const s1 = disScalare(pMeno(nuova.da, vecchia.da), n), s2 = disScalare(pMeno(nuova.a, vecchia.a), n); if (Math.abs(s1 - s2) < 1e-9 && Math.abs(s1) > 1e-9) campi.linea = pSomma(o.linea, pPer(n, s1)); }
  }
  return disEsito(o, disTestoSegue(o, vecchia, campi), segue, persi);
};
// disTestoSegue: un testo messo a mano va con la sua quota, se nello stesso passo non l'ha spostato chi disegna
const disTestoSegue = (o, vecchia, campi) => (Object.keys(campi).length && ePunto(o.testoIn) && ePunto(vecchia.testoIn) && pUguali(o.testoIn, vecchia.testoIn, 1e-9) ? disConTesto(vecchia, { ...campi }) : campi);
// disLatiDritti(doc, oggetto) -> i lati dritti con cui si disegna, sempre nello stesso ordine: [[a, b], ...]
const disLatiDritti = (doc, o) => (!o || !TIPI[o.tipo] ? [] : oggettoPrimitive(doc, o).filter(x => x.p === 'linea' && x.tipoLinea !== 'nessuna' && !x.tenue).flatMap(primLati).filter(x => x.p === 'linea').map(x => x.punti));
const disSullaRetta = ([a, b], p) => Math.abs(disVettore(disVersore(a, b), pMeno(p, a))) < 1e-6;
// disLatoPortato(cx, id, punto, vertice) -> [a, b]: il lato dell'oggetto su cui stavano quel punto e il vertice, com'è adesso, girato in modo
// che da a verso b si vada come prima dal vertice al punto; null se non c'è più
function disLatoPortato(cx, id, punto, vertice) {
  const vecchio = cx.prima(id), nuovo = docOggetto(cx.doc, id);
  if (!vecchio || !nuovo) return null;
  const prima = disLatiDritti(cx.docPrima(), vecchio), dopo = disLatiDritti(cx.doc, nuovo), i = prima.findIndex(l => !pUguali(...l) && disSullaRetta(l, punto) && disSullaRetta(l, vertice));
  if (i < 0 || dopo.length !== prima.length || pUguali(...dopo[i])) return null;
  return disScalare(pMeno(punto, vertice), pMeno(prima[i][1], prima[i][0])) > 0 ? dopo[i] : [dopo[i][1], dopo[i][0]];
}
// disPosaArco(vecchia, nuova) -> il punto "linea" di una quota angolare dopo che i lati si sono mossi: stesso raggio, stessa parte dell'angolo
function disPosaArco(vecchia, nuova) {
  const v = disAngolare(vecchia), parte = arcoAmpiezza(v.da, pAngolo(v.c, vecchia.linea)) / v.valore, [da, a] = (v.dritto ? [nuova.da, nuova.a] : [nuova.a, nuova.da]).map(p => pAngolo(nuova.vertice, p));
  return pPolare(nuova.vertice, v.r, da + arcoAmpiezza(da, a) * (parte > 1 ? 0.5 : parte));
}
SEGUE['quota-angolare'] = (cx, o) => {
  const { lato1, lato2 } = o.segue;
  let vecchia, punti, segue, persi = 0;
  if (lato1 && lato2) {   // l'angolo fra due rette: si ritrova il lato di ognuna e si incrociano di nuovo
    vecchia = cx.prima(o.id) || o; punti = {}; segue = o.segue;
    const lati = [disLatoPortato(cx, lato1[0], vecchia.da, vecchia.vertice), disLatoPortato(cx, lato2[0], vecchia.a, vecchia.vertice)], vertice = lati.every(Boolean) && Math.abs(disVettore(disVersore(...lati[0]), disVersore(...lati[1]))) > 1e-9 ? segIncrocio(...lati[0], ...lati[1], true) : null;
    if (vertice) {
      const verso = ([a, b]) => (disScalare(pMeno(b, vertice), pMeno(b, a)) > 1e-6 ? b : pSomma(vertice, pMeno(b, a))), nuovi = { vertice, da: verso(lati[0]), a: verso(lati[1]) }, uguali = q => Object.keys(nuovi).every(k => pUguali(q[k], nuovi[k], 1e-9));
      if (!uguali(o)) { if (Object.keys(nuovi).some(k => !pUguali(o[k], vecchia[k], 1e-9))) segue = undefined; else punti = nuovi; }   // l'hanno cambiata da sola: resta com'è
    } else { segue = undefined; persi = 1; }
  } else ({ vecchia, punti, segue, persi } = disLegami(cx, o, DIS_MISURATI['quota-angolare']));
  const campi = { ...punti };
  if (Object.keys(punti).length && pUguali(o.linea, vecchia.linea, 1e-9)) campi.linea = disPosaArco(vecchia, { ...o, ...punti });
  return disEsito(o, disTestoSegue(o, vecchia, campi), segue, persi);
};
SEGUE['quota-raggiale'] = (cx, o) => {
  const id = (o.segue.oggetto || [])[0], vecchia = cx.prima(o.id) || o, vecchio = cx.prima(id), nuovo = docOggetto(cx.doc, id), i = vecchio ? disTondoDi(cx.docPrima(), vecchio, vecchia) : -1;
  const uguale = (x, y) => pUguali(x.centro, y.centro, 1e-9) && Math.abs(x.raggio - y.raggio) < 1e-9, tondo = nuovo && i >= 0 ? disTondi(cx.doc, nuovo)[i] : null, sua = tondo && { centro: tondo.c, raggio: tondo.r };
  if (sua && uguale(o, sua)) return null;
  if (!uguale(o, vecchia)) return { campi: { segue: disLega(cx.doc, o) } };
  if (!sua) { const altro = cx.creati.map(x => docOggetto(cx.doc, x)).find(x => x && disMisurabile(x) && disTondoDi(cx.doc, x, o) >= 0); return altro ? { campi: { segue: { oggetto: [altro.id] } } } : { campi: { segue: undefined }, avviso: DIS_PERSA }; }
  const { g, fuori } = disRaggiale(vecchia), d = pDist(vecchia.centro, vecchia.linea);   // il testo tiene la sua direzione, e la distanza dal bordo se sta fuori
  return { campi: { ...sua, ...(pUguali(o.linea, vecchia.linea, 1e-9) ? { linea: pPolare(sua.centro, fuori ? sua.raggio + d - vecchia.raggio : d * sua.raggio / vecchia.raggio, g) } : {}) } };
};
