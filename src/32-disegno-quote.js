// QUOTE: gli stili, i tipi quota-angolare e quota-raggiale, e come una quota segue ciò che misura. Motore, senza pagina: si prova con node
// (prove/disegno-quote.test.mjs). Il tipo quota, fra due punti, sta in 32-disegno.js; i comandi in 63-disegno-quote.js.

const DIS_DIPENDE_QUOTA = ['scala', 'stili'];   // l'altezza sulla carta e lo stile (contratti, C3); ciò che misura è scritto nella quota
const DIS_CAMPI_QUOTA = { altezza: { tipo: 'lunghezza', titolo: 'Altezza del testo', predefinito: 0.15 }, altezzaCarta: CAMPO_CARTA, testo: { tipo: 'testo', titolo: 'Testo', predefinito: '' },
  stile: { tipo: 'testo', titolo: 'Stile', facoltativo: true }, segue: { tipo: 'legami', titolo: 'Segue', facoltativo: true } };
const DIS_MISURATI = { quota: ['da', 'a'], 'quota-angolare': ['vertice', 'da', 'a'], 'quota-raggiale': ['centro'] };   // i punti misurati di ogni tipo di quota
const DIS_SEGNI = ['tratto', 'freccia', 'punto', 'nessuno'], DIS_UNITA = { m: 1, cm: 100, mm: 1000 };

// ---------- stili ----------
// disStili(doc) -> gli stili del disegno che si possono usare; uno scritto male da un altro programma si salta
const disStili = doc => (doc && Array.isArray(doc.stiliQuota) ? doc.stiliQuota : []).filter(s => s && typeof s.nome === 'string' && s.nome.trim() && DIS_SEGNI.includes(s.segno) && DIS_UNITA[s.unita] && Number.isInteger(s.decimali) && s.decimali >= 0 && s.decimali <= 3 && s.altezzaCarta > 0);
// disStile(doc, quota) -> { segno, unita, decimali, ... }: quello della quota, oppure quello di sempre (segno null: tratti, o frecce per angoli e raggi)
const DIS_STILE = { segno: null, unita: 'm', decimali: 2 };
const disStile = (doc, o) => (o.stile && disStili(doc).find(s => s.nome === o.stile)) || DIS_STILE;
// disValore(4.4, stile) -> "4,40"; in centimetri e senza decimali "440"
const disValore = (metri, s) => misura(metri * DIS_UNITA[s.unita], s.decimali);
// disLeggibile(gradi) -> lo stesso angolo o il suo opposto: un testo si legge da sotto o da destra
const disLeggibile = a => { const g = aNorma(a); return g > 90 + 1e-6 && g <= 270 + 1e-6 ? aNorma(g - 180) : g; };
// disSegno(segno, punto, verso, h) -> le primitive del segno in fondo a una linea di quota; la freccia punta in direzione "verso" (gradi)
function disSegno(segno, q, verso, h) {
  if (segno === 'nessuno') return [];
  if (segno === 'punto') return [{ p: 'linea', punti: [pPolare(q, h * 0.2, 0), pPolare(q, h * 0.2, 180)], archi: [1, 1], chiusa: true, riempi: 'pieno' }];
  const coda = pPolare(q, h * 1.1, verso + 180);
  return [{ p: 'linea', punti: [q, pPolare(coda, h * 0.2, verso + 90), pPolare(coda, h * 0.2, verso - 90)], chiusa: true, riempi: 'pieno' }];
}
const disSegnoTondo = stile => (!stile.segno || stile.segno === 'tratto' ? 'freccia' : stile.segno);   // su archi e raggi un tratto a 45 gradi non si legge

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
    const { c, r, da, a, valore } = disAngolare(o), h = altezzaVera(o, doc), stile = disStile(doc, o), segno = disSegnoTondo(stile), prim = [];
    if (r < EPS) return [{ p: 'linea', punti: [o.da, o.vertice, o.a] }];
    for (const p of [o.da, o.a]) {   // il riferimento prolunga il lato fino all'arco, solo dove il lato non ci arriva
      const g = pAngolo(c, p), d = pDist(c, p);
      if (d < r - h * 0.1) prim.push({ p: 'linea', punti: [pPolare(c, d + Math.min(h * 0.5, (r - d) / 2), g), pPolare(c, r + h * 0.5, g)] });
    }
    prim.push({ p: 'arco', c, r, da: aNorma(da), a: aNorma(a) });
    const freccia = disGradi(h * 1.1 / r), strette = segno === 'freccia' && freccia * 2.6 > valore, piega = Math.min(freccia / 2, 40);   // la freccia segue la corda dell'arco, non la tangente
    prim.push(...disSegno(segno, pPolare(c, r, da), strette ? da + 90 - piega : da - 90 + piega, h), ...disSegno(segno, pPolare(c, r, a), strette ? a - 90 + piega : a + 90 - piega, h));
    const mezzo = da + valore / 2, angolo = disLeggibile(mezzo - 90), fuori = Math.cos(disRad(mezzo - 90 - angolo)) > 0;   // il testo sta sopra l'arco, visto da chi legge
    prim.push({ p: 'testo', pos: pPolare(c, fuori ? r + h * 0.35 : r - h * 0.35, mezzo), testo: o.testo || gradi(valore, stile.decimali), h, angolo, all: 'centro' });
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
  const { g, fuori, bordo, opposto, valore } = disRaggiale(o), h = altezzaVera(o, doc), testo = o.testo || (o.diametro ? '⌀ ' : 'R ') + disValore(valore, disStile(doc, o)), largo = h * 0.75 * testo.length;
  const fine = fuori ? pPolare(o.centro, Math.max(pDist(o.centro, o.linea), o.raggio + h * 1.6 + largo), g) : bordo;
  return { testo, largo, fine, medio: fuori ? pPolare(fine, largo / 2, g + 180) : pMedio(o.diametro ? opposto : o.centro, bordo) };
}
tipoOggetto({
  nome: 'quota-raggiale', titolo: 'Quota di raggio', plurale: 'Quote di raggio',
  campi: { centro: { tipo: 'punto', titolo: 'Centro' }, raggio: { tipo: 'lunghezza', titolo: 'Raggio' }, linea: { tipo: 'punto', titolo: 'Posizione del testo' }, diametro: { tipo: 'booleano', titolo: 'Diametro', predefinito: false }, ...DIS_CAMPI_QUOTA },
  dipende: DIS_DIPENDE_QUOTA,
  primitive(o, doc) {
    const { g, bordo, opposto } = disRaggiale(o), h = altezzaVera(o, doc), segno = disSegnoTondo(disStile(doc, o)), { testo, fine, medio } = disRaggialeTesto(o, doc), angolo = disLeggibile(g);
    const prim = [{ p: 'linea', punti: [o.diametro ? opposto : o.centro, fine] }, ...disSegno(segno, bordo, g, h)];
    if (o.diametro) prim.push(...disSegno(segno, opposto, g + 180, h));
    prim.push({ p: 'testo', pos: pPolare(medio, h * 0.35, angolo + 90), testo, h, angolo, all: 'centro' });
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
  return disEsito(o, campi, segue, persi);
};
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
  return disEsito(o, campi, segue, persi);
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
