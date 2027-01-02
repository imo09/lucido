// MODELLO DELL'EDIFICIO, SECONDA PARTE: solaio, tetto, trave e vano, gli oggetti che mancavano alla pianta. Motore, senza pagina (prove/modello.test.mjs).
//   solaio   un contorno con i suoi fori; "quota" è la faccia di sopra rispetto al pavimento del piano, "spessore" va verso il basso
//   tetto    piano, con o senza parapetto, oppure a falde: da ogni lato del contorno sale un piano inclinato, e il tetto è il più basso di tutti in ogni
//            punto. I lati in "timpani" non hanno falda. Il contorno è il filo esterno dei muri, e deve essere convesso: per una pianta a L servono due tetti
//   trave    un asse, larghezza e altezza della sezione; "quota" è la faccia di sopra
//   vano     un punto dentro un locale, con il suo nome: contorno e superficie si leggono dai muri, quindi sono sempre quelli di adesso

// I lucidi di questi oggetti nascono quando servono: [inchiostro, penna, tipo di linea]
const MDL_LUCIDI = { VISTE: ['nero', 0.18, 'continua'], SOLAI: ['piombo', 0.18, 'continua'], TETTO: ['marrone', 0.25, 'tratteggiata'], TRAVI: ['piombo', 0.25, 'tratteggiata'] };
function mdlSulLucido(ctx, scelto, nome) {
  if (scelto) return { lucido: scelto };
  const l = docLucido(ctx.doc, nome), [colore, penna, tipoLinea] = MDL_LUCIDI[nome];
  return l ? (l.bloccato ? {} : { lucido: l.id }) : { lucido: ctx.t.lucido.aggiungi({ nome, colore, penna, tipoLinea }) };
}
// mdlInFondo(ctx, id): sotto a tutto il resto, così il filo di un solaio non copre quello dei muri che ci stanno sopra
function mdlInFondo(ctx, id) { const voce = docOggetto(ctx.doc, id); ctx.t.togli(id); ctx.t.op({ su: 'oggetti', fa: 'aggiungi', voce, indice: 0 }); return id; }
// mdlDritto(punti) -> gli stessi, senza doppi e senza quelli in mezzo a un lato
function mdlDritto(punti) {
  const v = punti.filter((p, i) => !pUguali(p, punti[(i + 1) % punti.length], EDIL_TOLL));
  return v.filter((p, i) => { const a = v[(i - 1 + v.length) % v.length], b = v[(i + 1) % v.length]; return Math.abs(edilVettore(pMeno(p, a), pMeno(b, p))) > 1e-6; });
}
const mdlSuoCampo = { tipo: 'tipologia', titolo: 'Tipologia', facoltativo: true, mostra: (o, doc) => tplDetta(doc, o) };

// ---------- solaio ----------
const mdlArea = punti => Math.abs(punti.reduce((t, p, i) => { const q = punti[(i + 1) % punti.length], a = pMeno(p, punti[0]), b = pMeno(q, punti[0]); return t + edilVettore(a, b); }, 0)) / 2;
const mdlPerimetro = punti => punti.reduce((t, p, i) => t + pDist(p, punti[(i + 1) % punti.length]), 0);
const mdlAreaSolaio = o => mdlArea(o.contorno) - (o.fori || []).reduce((t, f) => t + mdlArea(f.punti), 0);
// mdlCroce(punti) -> le due diagonali di un foro, il segno del vuoto: fra i vertici più lontani
function mdlCroce(punti) {
  if (punti.length < 4) return [];
  const m = Math.floor(punti.length / 2), q = Math.floor(punti.length / 4);
  return [[punti[0], punti[m]], [punti[q], punti[(q + m) % punti.length]]].map(punti => ({ p: 'linea', punti, tenue: true }));
}
tipoOggetto({
  nome: 'solaio', titolo: 'Solaio',
  campi: { contorno: { tipo: 'punti', titolo: 'Contorno' }, fori: { tipo: 'isole', titolo: 'Fori', facoltativo: true }, spessore: { tipo: 'verticale', titolo: 'Spessore', predefinito: MDL_SOLAIO }, quota: { tipo: 'numero', titolo: 'Quota dal pavimento', facoltativo: true }, tipologia: mdlSuoCampo },
  dipende: ['scala'], tocca: 'modello',
  primitive: (o, doc) => (libLivello(doc ? doc.scala : 100) >= 500 ? [] : [{ p: 'linea', chiusa: true, punti: o.contorno }, ...(o.fori || []).flatMap(f => [{ p: 'linea', chiusa: true, punti: f.punti, tipoLinea: 'continua' }, ...mdlCroce(f.punti)])]),
  misure: o => [{ titolo: 'Superficie', valore: mdlAreaSolaio(o), unita: 'm²' }, { titolo: 'Perimetro', valore: mdlPerimetro(o.contorno), unita: 'm' }],
  agganci: o => [o.contorno, ...(o.fori || []).map(f => f.punti)].flatMap(punti => punti.flatMap((p, i) => [{ tipo: 'estremo', p }, { tipo: 'medio', p: pMedio(p, punti[(i + 1) % punti.length]) }]))
});

// ---------- tetto ----------
// mdlConvesso(punti) -> 1 se gira in senso antiorario, -1 se orario, 0 se non è convesso
function mdlConvesso(punti) {
  let verso = 0;
  for (let i = 0; i < punti.length; i++) {
    const a = punti[i], b = punti[(i + 1) % punti.length], c = punti[(i + 2) % punti.length], k = edilVettore(pMeno(b, a), pMeno(c, b));
    if (Math.abs(k) < 1e-9) continue;
    if (verso && Math.sign(k) !== verso) return 0;
    verso = Math.sign(k);
  }
  return verso;
}
// mdlTetto(tetto) -> { contorno, lati: [{ a, n, falda }], falde: [{ lato, punti }], alto, z }, o null se il contorno non va
//   contorno   quello del tetto, sporto compreso          falde   i pezzi in pianta: [x, y] di ogni punto; la quota la dà z
//   z(p)       quanto l'intradosso sta sopra l'imposta in quel punto: zero sul filo dei muri, sotto zero nello sporto
function mdlTetto(o) {
  const P = o.contorno, n = P.length, verso = n >= 3 ? mdlConvesso(P) : 0, k = o.forma === 'falde' ? o.pendenza / 100 : 0, s = o.sporto || 0;
  if (!verso) return null;
  const lati = P.map((a, i) => { const b = P[(i + 1) % n], d = pMeno(b, a), L = pDist(a, b); return L < EPS ? null : { i, a, d: pPer(d, 1 / L), n: pPer([-d[1], d[0]], verso / L), falda: o.forma === 'falde' && !(o.timpani || []).includes(i) }; }).filter(Boolean);
  const dista = (l, p) => edilScalare(pMeno(p, l.a), l.n), inclinati = lati.filter(l => l.falda);
  // il contorno con lo sporto: ogni lato si porta in fuori, e i vertici sono gli incroci
  const fuori = lati.map(l => pSomma(l.a, pPer(l.n, -s))), contorno = s ? lati.map((l, i) => { const j = (i - 1 + lati.length) % lati.length, x = lati[j]; return segIncrocio(fuori[j], pSomma(fuori[j], x.d), fuori[i], pSomma(fuori[i], l.d), true) || fuori[i]; }) : lati.map(l => l.a);
  const z = p => (inclinati.length ? Math.min(...inclinati.map(l => dista(l, p))) * k : 0);
  const falde = !inclinati.length ? [{ lato: -1, punti: contorno }] : inclinati.map(l => ({ lato: l.i, punti: inclinati.reduce((poli, x) => (x === l ? poli : mdlTaglia(poli, p => dista(x, p) - dista(l, p))), contorno) })).filter(f => f.punti.length >= 3 && mdlArea(f.punti) > 1e-6);
  return { contorno, lati, falde, z, k, alto: Math.max(...falde.flatMap(f => f.punti.map(z))) };
}
// mdlTaglia(poligono convesso, f) -> la parte in cui f non è negativa; f è lineare
function mdlTaglia(punti, f) {
  const fuori = [], v = punti.map(f);
  punti.forEach((p, i) => {
    const j = (i + 1) % punti.length, q = punti[j];
    if (v[i] >= -1e-9) fuori.push(p);
    if ((v[i] > 1e-9 && v[j] < -1e-9) || (v[i] < -1e-9 && v[j] > 1e-9)) { const t = v[i] / (v[i] - v[j]); fuori.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
  });
  return fuori;
}
// lo spessore del tetto misurato in verticale
const mdlTettoSpesso = o => (o.forma === 'falde' ? o.spessore * Math.hypot(1, o.pendenza / 100) : o.spessore);
const mdlTettoAlto = o => { const t = mdlTetto(o); return (t ? t.alto : 0) + mdlTettoSpesso(o) + (o.forma === 'piano' ? o.parapetto || 0 : 0); };
function mdlTettoPrimitive(o, doc) {
  const t = mdlTetto(o), scala = doc ? doc.scala : 100;
  if (!t) return [{ p: 'linea', chiusa: true, punti: o.contorno, tenue: true }];
  const prim = [{ p: 'linea', chiusa: true, punti: t.contorno }], mm = scala / 1000;
  if (o.forma !== 'falde') return [...prim, ...(o.parapetto && o.muretto ? [{ p: 'linea', chiusa: true, punti: mdlRientra(t.contorno, o.muretto) }] : [])];
  // colmi, displuvi e timpani: i lati delle falde che non stanno sul contorno, una volta sola
  const visti = new Set(), chiave = (a, b) => [a, b].map(p => p.map(x => Math.round(x * 1e4)).join()).sort().join(';'), bordo = (a, b) => t.contorno.some((c, i) => { const d = t.contorno[(i + 1) % t.contorno.length], m = pMedio(a, b); return segDistanza(m, c, d) < 1e-4; });
  for (const f of t.falde) f.punti.forEach((a, i) => { const b = f.punti[(i + 1) % f.punti.length], c = chiave(a, b); if (pDist(a, b) < 1e-3 || bordo(a, b) || visti.has(c)) return; visti.add(c); prim.push({ p: 'linea', punti: [a, b] }); });
  // una freccia per falda, nel verso in cui scende l'acqua
  if (libLivello(scala) <= 200) for (const f of t.falde) {
    const l = t.lati.find(x => x.i === f.lato), c = pPer(f.punti.reduce(pSomma, [0, 0]), 1 / f.punti.length), largo = Math.min(6 * mm, mdlArea(f.punti) ** 0.5 / 3), a = pSomma(c, pPer(l.n, largo / 2)), b = pSomma(c, pPer(l.n, -largo / 2));
    prim.push({ p: 'linea', punti: [a, b], tipoLinea: 'continua' }, { ...scaPunta(b, pAngolo(a, b), mm), tipoLinea: 'continua' });
  }
  return prim;
}
// mdlRientra(contorno convesso, d) -> il contorno portato dentro di d
function mdlRientra(punti, d) {
  const verso = mdlConvesso(punti) || 1, n = punti.length, r = punti.map((a, i) => { const b = punti[(i + 1) % n], L = pDist(a, b) || 1, u = pPer(pMeno(b, a), 1 / L), k = pPer([-u[1], u[0]], d * verso); return [pSomma(a, k), pSomma(b, k)]; });
  return r.map((l, i) => { const x = r[(i - 1 + n) % n]; return segIncrocio(x[0], x[1], l[0], l[1], true) || l[0]; });
}
tipoOggetto({
  nome: 'tetto', titolo: 'Tetto',
  campi: { contorno: { tipo: 'punti', titolo: 'Contorno' }, forma: { tipo: 'scelta', titolo: 'Forma', valori: ['piano', 'falde'], predefinito: 'piano' }, spessore: { tipo: 'verticale', titolo: 'Spessore', predefinito: MDL_SOLAIO },
    pendenza: { tipo: 'numero', titolo: 'Pendenza %', predefinito: 30, se: o => o.forma === 'falde' }, sporto: { tipo: 'verticale', titolo: 'Sporto', predefinito: 0, zero: true }, quota: { tipo: 'numero', titolo: 'Imposta dal pavimento', facoltativo: true },
    parapetto: { tipo: 'verticale', titolo: 'Parapetto', facoltativo: true, zero: true, se: o => o.forma === 'piano' }, muretto: { tipo: 'verticale', titolo: 'Spessore del parapetto', facoltativo: true, se: o => o.forma === 'piano' }, tipologia: mdlSuoCampo },
  dipende: ['scala'], tocca: 'modello', primitive: mdlTettoPrimitive,
  misure: o => { const t = mdlTetto(o); if (!t) return [{ titolo: 'Contorno', valore: 'non convesso', unita: '' }]; return [{ titolo: 'Superficie in pianta', valore: mdlArea(t.contorno), unita: 'm²' }, ...(o.forma === 'falde' ? [{ titolo: 'Superficie delle falde', valore: mdlArea(t.contorno) * Math.hypot(1, t.k), unita: 'm²' }, { titolo: 'Colmo sopra l\'imposta', valore: t.alto, unita: 'm' }] : [])]; },
  agganci: o => { const t = mdlTetto(o); return [...new Map((t ? t.falde.flatMap(f => f.punti) : o.contorno).map(p => [p.map(x => Math.round(x * 1e4)).join(), p])).values()].map(p => ({ tipo: 'estremo', p })); }
});

// ---------- trave ----------
const mdlTravePunti = o => { const L = pDist(o.da, o.a) || 1, n = pPer([o.da[1] - o.a[1], o.a[0] - o.da[0]], o.larghezza / 2 / L); return [pMeno(o.da, n), pMeno(o.a, n), pSomma(o.a, n), pSomma(o.da, n)]; };
tipoOggetto({
  nome: 'trave', titolo: 'Trave',
  campi: { da: { tipo: 'punto', titolo: 'Da' }, a: { tipo: 'punto', titolo: 'A' }, larghezza: { tipo: 'lunghezza', titolo: 'Larghezza', predefinito: 0.3 }, altezza: { tipo: 'verticale', titolo: 'Altezza', predefinito: 0.3 }, quota: { tipo: 'numero', titolo: 'Faccia di sopra dal pavimento', facoltativo: true } },
  dipende: [], tocca: 'modello', primitive: o => [{ p: 'linea', chiusa: true, punti: mdlTravePunti(o) }],
  misure: o => [{ titolo: 'Lunghezza', valore: pDist(o.da, o.a), unita: 'm' }],
  agganci: o => [{ tipo: 'estremo', p: o.da }, { tipo: 'estremo', p: o.a }, { tipo: 'medio', p: pMedio(o.da, o.a) }]
});

// ---------- vano ----------
// mdlMaglie(doc) -> i vani senza nomi, tenuti da parte finché non cambiano muri e lucidi. Non guarda il filtro di una finestra di tavola.
const MDL_MAGLIE = new WeakMap();
function mdlMaglie(doc) {
  const chiave = docVolte(doc, 'muri') + '/' + docVolte(doc, 'lucidi'), fatto = MDL_MAGLIE.get(doc);
  if (fatto && fatto.chiave === chiave && fatto.lucidi === doc.lucidi) return fatto.maglie;
  const maglie = edilMaglie(doc, o => edilSiVede(doc, o));
  MDL_MAGLIE.set(doc, { chiave, lucidi: doc.lucidi, maglie });
  return maglie;
}
const mdlVanoDi = (doc, o) => (doc && doc.oggetti && doc.lucidi ? mdlMaglie(doc).find(v => poligonoContiene(v.contorno, o.pos)) || null : null);
function mdlVanoPrimitive(o, doc) {
  const v = mdlVanoDi(doc, o), h = altezzaVera(o, doc), riga = (testo, h, giu) => ({ p: 'testo', pos: [o.pos[0], o.pos[1] - giu], testo, h, angolo: 0, all: 'centro' });
  return [riga((o.codice ? o.codice + ' ' : '') + o.nome, h, v ? -0.3 * h : h / 2), ...(v ? [riga(misura(v.area) + ' m²', h * 0.8, 1.1 * h)] : [])];
}
tipoOggetto({
  nome: 'vano', titolo: 'Vano', senzaLegenda: true,
  campi: { pos: { tipo: 'punto', titolo: 'Posizione' }, nome: { tipo: 'testo', titolo: 'Nome', predefinito: 'Vano' }, codice: { tipo: 'testo', titolo: 'Codice', facoltativo: true }, uso: { tipo: 'testo', titolo: 'Uso', facoltativo: true },
    altezza: { tipo: 'lunghezza', titolo: 'Altezza del testo', predefinito: 0.2 }, altezzaCarta: CAMPO_CARTA },
  dipende: ['scala', 'muri', 'lucidi'], primitive: mdlVanoPrimitive,
  misure: (o, doc) => { const v = mdlVanoDi(doc, o); return v ? [{ titolo: 'Superficie', valore: v.area, unita: 'm²' }, { titolo: 'Perimetro', valore: v.perimetro, unita: 'm' }] : [{ titolo: 'Superficie', valore: 'non sta in un vano chiuso', unita: '' }]; },
  agganci: o => [{ tipo: 'inserimento', p: o.pos }]
});
