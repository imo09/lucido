// LINEE, SUPERFICI E PUNTI DELLA LIBRERIA: siepi, recinzioni, strade, confini, curve di livello, prati, acqua, punti quotati. Motore, senza
// pagina: si prova con node (prove/libreria-segni.test.mjs). Che aspetto hanno lo dicono le tabelle di 37-libreria-segni.js.
//   tracciato     { punti, chiusa, segno: 'siepe', larghezza, morbida, ribalta, quota }     una linea con il suo disegno a ogni scala
//   puntoquotato  { pos, quota }                                                            una crocetta con la sua quota
//   tratteggio    il tipo del modulo 1, registrato di nuovo con i motivi in più e con "superficie" ('prato', 'acqua', ...)
// Tutto ciò che dipende dalla scala la riceve come argomento, o la legge dal documento ricevuto: una finestra di tavola passa la sua.

// libFase(tabella, 'siepe', 200) -> la fase che vale a quella scala, null se oltre l'ultima, undefined se l'id non c'è
const libFase = (tabella, id, scala) => tabella[id] ? tabella[id].fasi.find(f => scala <= f.fino) || null : undefined;
const LIB_QUOTA_MM = 2;   // altezza dei testi delle quote, in millimetri sulla carta

// ---------- la linea di base ----------
// libMorbida(punti, chiusa) -> la spezzata ammorbidita, che passa per tutti i punti dati (Catmull-Rom con passo secondo la distanza)
function libMorbida(punti, chiusa, passi = 8) {
  const p = punti.filter((q, i) => !i || !pUguali(q, punti[i - 1], 1e-9)), n = p.length;
  if (n < 3) return p;
  const a = i => chiusa ? p[(i + n) % n] : i < 0 ? pMeno(pPer(p[0], 2), p[1]) : i >= n ? pMeno(pPer(p[n - 1], 2), p[n - 2]) : p[i], fuori = [];
  for (let i = 0; i < (chiusa ? n : n - 1); i++) {
    const [p0, p1, p2, p3] = [a(i - 1), a(i), a(i + 1), a(i + 2)], t1 = Math.sqrt(pDist(p0, p1)) || 1e-6, t2 = t1 + (Math.sqrt(pDist(p1, p2)) || 1e-6), t3 = t2 + (Math.sqrt(pDist(p2, p3)) || 1e-6);
    const mix = (u, v, ta, tb, t) => [0, 1].map(k => u[k] + (v[k] - u[k]) * (t - ta) / (tb - ta));
    for (let j = 0; j < passi; j++) {
      const t = t1 + (t2 - t1) * j / passi, A1 = mix(p0, p1, 0, t1, t), A2 = mix(p1, p2, t1, t2, t), A3 = mix(p2, p3, t2, t3, t);
      fuori.push(j ? mix(mix(A1, A2, 0, t2, t), mix(A2, A3, t1, t3, t), t1, t2, t) : p1);
    }
  }
  if (!chiusa) fuori.push(p[n - 1]);
  return fuori;
}
// libParallela(punti, chiusa, d) -> la spezzata a distanza d, verso sinistra se d è positiva. Gli spigoli molto stretti si smussano.
function libParallela(punti, chiusa, d) {
  const n = punti.length;
  if (!d || n < 2) return punti;
  const versi = punti.map((p, i) => { const q = punti[(i + 1) % n], L = pDist(p, q); return L ? [(q[0] - p[0]) / L, (q[1] - p[1]) / L] : null; });
  return punti.map((p, i) => {
    const prima = i ? versi[i - 1] : chiusa ? versi[n - 1] : null, dopo = i < n - 1 || chiusa ? versi[i] : null, u = prima || dopo || [1, 0], v = dopo || prima || [1, 0];
    const m = [-(u[1] + v[1]), u[0] + v[0]], den = m[0] * -v[1] + m[1] * v[0];   // la bisettrice delle due normali
    const k = den > 0.25 ? d / den : d / Math.max(den, 0.5);
    return [p[0] + m[0] * k, p[1] + m[1] * k];
  });
}
// libLungo(punti, chiusa, passo) -> [{ p, angolo }]: un posto ogni passo, cominciando da mezzo passo; al massimo 4000
function libLungo(punti, chiusa, passo) {
  const giro = chiusa ? [...punti, punti[0]] : punti, posti = [], totale = giro.reduce((s, p, i) => i ? s + pDist(giro[i - 1], p) : 0, 0), salto = Math.max(passo, totale / 4000);
  let manca = totale < salto ? totale / 2 : (totale - Math.floor(totale / salto) * salto) / 2 + salto / 2;
  for (let i = 1; i < giro.length; i++) {
    const a = giro[i - 1], b = giro[i], L = pDist(a, b), angolo = L ? pAngolo(a, b) : 0;
    while (L && manca <= L + 1e-9 && posti.length < 4000) { posti.push({ p: [a[0] + (b[0] - a[0]) * manca / L, a[1] + (b[1] - a[1]) * manca / L], angolo }); manca += salto; }
    manca -= L;
  }
  return posti;
}

// ---------- il disegno di un tracciato ----------
// libTracciatoPrimitive(tracciato, scala) -> le primitive a quella scala. Un segno che questa versione non conosce si vede come linea semplice.
function libTracciatoPrimitive(o, scala) {
  const voce = LIB_LINEE[o.segno], fase = libFase(LIB_LINEE, o.segno, scala), linea = o.morbida ? libMorbida(o.punti, o.chiusa) : o.punti, chiusa = !!o.chiusa && linea.length > 2;
  if (fase === undefined) return [{ p: 'linea', punti: linea, chiusa }];
  if (!fase) return [];
  const k = fase.carta ? scala / 1000 : 1, largo = o.larghezza || voce.larghezza || 0, prim = [], lato = o.ribalta ? -1 : 1;
  const metti = (punti, altro) => prim.push({ p: 'linea', punti, ...altro });
  for (const [che, ...v] of fase.disegno) {
    if (che === 'asse') metti(linea, { chiusa, ...(v[0] ? { tipoLinea: v[0] } : {}) });
    else if (che === 'bordi') for (const s of [1, -1]) { const d = largo / 2 - (v[0] || 0) * k; if (d > 0) metti(libParallela(linea, chiusa, s * d), { chiusa, ...(v[1] ? { tipoLinea: v[1] } : {}) }); }
    else if (che === 'fascia') { const a = libParallela(linea, chiusa, largo / 2), b = libParallela(linea, chiusa, -largo / 2); for (let i = 0; i + 1 < a.length + (chiusa ? 1 : 0); i++) { const j = (i + 1) % a.length; metti([a[i], a[j], b[j], b[i]], { chiusa: true, riempi: 'campitura', tipoLinea: 'nessuna' }); } }
    else if (che === 'strisce') for (const { p, angolo } of libLungo(linea, chiusa, v[0] + v[1])) { const m = matComponi(matRuota(angolo), matTrasla(p[0], p[1])); metti([[-v[0] / 2, -largo / 2], [v[0] / 2, -largo / 2], [v[0] / 2, largo / 2], [-v[0] / 2, largo / 2]].map(q => matPunto(m, q)), { chiusa: true, riempi: 'pieno' }); }
    else if (che === 'onda') {
      for (const s of [1, -1]) {
        const bordo = libParallela(linea, chiusa, s * largo / 2 * 0.82), giro = chiusa ? [...bordo, bordo[0]] : bordo, punti = [];
        for (let i = 1; i < giro.length; i++) {
          const a = giro[i - 1], b = giro[i], L = pDist(a, b), quanti = Math.min(2000, Math.max(1, Math.round(L / v[0]))), n = [-(b[1] - a[1]) / (L || 1) * s, (b[0] - a[0]) / (L || 1) * s];
          for (let j = 0; j < quanti; j++) for (let h = 0; h < 5; h++) { const t = (j + h / 5) / quanti, alza = Math.sin(Math.PI * h / 5) * largo * 0.13 * (j % 3 === 1 ? 0.6 : 1); punti.push([a[0] + (b[0] - a[0]) * t + n[0] * alza, a[1] + (b[1] - a[1]) * t + n[1] * alza]); }
        }
        punti.push(giro[giro.length - 1]); metti(punti, { chiusa: false });
        if (!chiusa) prim.push({ p: 'arco', c: s > 0 ? linea[0] : linea[linea.length - 1], r: largo * 0.41, da: aNorma((s > 0 ? pAngolo(linea[0], linea[1]) : pAngolo(linea[linea.length - 1], linea[linea.length - 2])) + 90), a: aNorma((s > 0 ? pAngolo(linea[0], linea[1]) : pAngolo(linea[linea.length - 1], linea[linea.length - 2])) + 270) });
      }
    } else if (che === 'ripeti') {
      const segno = libSegnoPrimitive(v.slice(1));
      for (const { p, angolo } of libLungo(linea, chiusa, v[0] * k)) prim.push(...libPrimMosse(segno, lato, k, angolo, p));
    }
  }
  if (Number.isFinite(o.quota) && voce.quota) {
    const posti = libLungo(linea, chiusa, Math.max(libLunga(linea, chiusa) / 2, 0.12 * scala)), h = LIB_QUOTA_MM * scala / 1000;
    for (const { p, angolo } of posti.slice(0, 1)) { const a = angolo > 90 && angolo <= 270 ? aNorma(angolo + 180) : angolo; prim.push({ p: 'testo', pos: pPolare(p, h * 0.3, a + 90), testo: misura(o.quota), h, angolo: a, all: 'centro' }); }
  }
  return prim;
}
const libLunga = (punti, chiusa) => punti.reduce((s, p, i) => i ? s + pDist(punti[i - 1], p) : 0, 0) + (chiusa ? pDist(punti[punti.length - 1], punti[0]) : 0);
// i segni di una tabella come primitive, con l'origine nel punto d'inserimento; poi portati al loro posto
const libSegnoPrimitive = segno => libSegnoOggetti(segno).flatMap(o => TIPI[o.tipo].primitive(o, null));
function libPrimMosse(prim, lato, k, angolo, p) {
  const m = matComponi([k, 0, 0, k * lato, 0, 0], matRuota(angolo), matTrasla(p[0], p[1]));
  return prim.map(x => x.p === 'linea' ? { ...x, punti: x.punti.map(q => matPunto(m, q)) } : x.p === 'cerchio' ? { ...x, c: matPunto(m, x.c), r: x.r * k }
    : x.p === 'arco' ? { ...x, c: matPunto(m, x.c), r: x.r * k, da: aNorma(lato > 0 ? x.da + angolo : angolo - x.a), a: aNorma(lato > 0 ? x.a + angolo : angolo - x.da) } : { ...x, pos: matPunto(m, x.pos), h: x.h * k, angolo: aNorma((x.angolo || 0) + angolo) });
}

tipoOggetto({
  nome: 'tracciato', titolo: 'Tracciato',
  campi: { segno: { tipo: 'testo', titolo: 'Segno' }, punti: { tipo: 'punti', titolo: 'Punti' }, chiusa: { tipo: 'booleano', titolo: 'Chiusa', predefinito: false }, larghezza: { tipo: 'lunghezza', titolo: 'Larghezza', facoltativo: true },
    morbida: { tipo: 'booleano', titolo: 'Morbida', predefinito: false }, ribalta: { tipo: 'booleano', titolo: 'Ribaltata', predefinito: false }, quota: { tipo: 'numero', titolo: 'Quota', facoltativo: true } },
  dipende: ['scala'], primitive: (o, doc) => libTracciatoPrimitive(o, doc ? doc.scala : 100),
  misure: o => { const linea = o.morbida ? libMorbida(o.punti, o.chiusa) : o.punti, lunga = libLunga(linea, o.chiusa); return [{ titolo: 'Lunghezza', valore: lunga, unita: 'm' }, ...(o.larghezza ? [{ titolo: 'Superficie', valore: lunga * o.larghezza, unita: 'm²' }] : [])]; },
  agganci: o => [...o.punti.map(p => ({ tipo: 'estremo', p })), ...(o.morbida ? [] : o.punti.slice(0, o.chiusa ? undefined : -1).map((p, i) => ({ tipo: 'medio', p: pMedio(p, o.punti[(i + 1) % o.punti.length]) })))],
  dopoSpecchio: o => ({ ribalta: !o.ribalta })
});

tipoOggetto({
  nome: 'puntoquotato', titolo: 'Punto quotato',
  campi: { pos: { tipo: 'punto', titolo: 'Posizione' }, quota: { tipo: 'numero', titolo: 'Quota' } },
  dipende: ['scala'], primitive: (o, doc) => { const scala = doc ? doc.scala : 100, k = scala / 1000; return scala > 10000 ? [] : [...libPrimMosse(libSegnoPrimitive(LIB_SEGNI.puntoquotato.disegno), 1, k, 0, o.pos), { p: 'testo', pos: [o.pos[0] + 1.2 * k, o.pos[1] + 0.6 * k], testo: misura(o.quota), h: LIB_QUOTA_MM * k, angolo: 0, all: 'sx' }]; },
  misure: o => [{ titolo: 'Quota', valore: o.quota, unita: 'm' }],
  agganci: o => [{ tipo: 'centro', p: o.pos }]
});

// ---------- motivi e superfici ----------
// libTratteggioPerScala(tratteggio, 500) -> il tratteggio con motivo, passo e angolo di quella scala; null se lì non si disegna
function libTratteggioPerScala(o, scala) {
  const fase = o.superficie ? libFase(LIB_SUPERFICI, o.superficie, scala) : undefined;
  if (fase === undefined) return o.passoCarta > 0 ? { ...o, passo: o.passoCarta * scala / 1000 } : o;
  return fase && { ...o, motivo: fase.motivo, passo: fase.passo ? fase.passo * (fase.carta ? scala / 1000 : 1) * (o.fattore || 1) : o.passo, angolo: o.angolo + (fase.angolo || 0) };
}
// libMotivoRette(motivo, passo, angolo) -> le famiglie di rette in misure vere: [{ angolo, base, salto, tratti }], come le vuole un DXF
const libMotivoRette = (motivo, passo, angolo) => LIB_MOTIVI[motivo].famiglie.map(([a, x, y, dx, dy, tratti]) => ({ angolo: aNorma(a + angolo), base: matPunto(matRuota(angolo), [x * passo, y * passo]), salto: matPunto(matRuota(angolo), [dx * passo, dy * passo]), tratti: tratti.map(t => t * passo) }));
// libMotivoTratti(contorno, motivo, passo, angolo, { archi, isole }) -> [[a, b], ...]: i tratti dentro il contorno e fuori dalle isole. Il disegno parte dall'origine,
// così due campiture vicine combaciano. Oltre 6000 passi quadrati il passo si allarga, per non bloccare il disegno.
function libMotivoTratti(contorno, motivo, passo, angolo, { archi = null, isole = [] } = {}) {
  if (contorno.length < (disArchi(contorno, archi) ? 2 : 3) || !(passo > 0)) return [];
  const rq = primIngombro({ p: 'linea', punti: contorno, archi, chiusa: true }), celle = (rq.x2 - rq.x1) * (rq.y2 - rq.y1) / (passo * passo), vero = passo * Math.max(1, Math.ceil(Math.sqrt(celle / 6000)));
  return libRetteTratti(libMotivoRette(motivo, vero, angolo), { contorno, archi, isole }, vero * 1e-3);
}
// libRetteTratti(famiglie, { contorno, archi, isole }, minimo) -> [[a, b], ...]: le famiglie di rette tagliate esatte sul contorno; i pezzi più corti di minimo cadono
function libRetteTratti(rette, { contorno, archi = null, isole = [] }, minimo) {
  const fuori = [];
  for (const { angolo: a, base, salto, tratti } of rette) {
    const rad = a * Math.PI / 180, u = [Math.cos(rad), Math.sin(rad)], n = [-u[1], u[0]], lungo = p => p[0] * u[0] + p[1] * u[1], fuoriAsse = p => p[0] * n[0] + p[1] * n[1];
    const giri = [{ punti: contorno, archi }, ...isole].map(x => disGiro(x.punti.map(p => [lungo(p), fuoriAsse(p)]), x.archi, true)), pezzi = giri.flatMap(disMonotoni), r = giri.reduce((q, g) => rqUnisci(q, primIngombro({ p: 'linea', punti: g.punti, archi: [...g.archi, 0], chiusa: false })), rqVuoto()), alto = fuoriAsse(salto), sposta = lungo(salto), v0 = fuoriAsse(base), u0 = lungo(base), periodo = tratti.reduce((s, t) => s + t, 0);
    if (Math.abs(alto) < 1e-12) continue;
    const [k1, k2] = [(r.y1 - v0) / alto, (r.y2 - v0) / alto].sort((x, y) => x - y);
    for (let k = Math.ceil(k1 + 1e-9); k < k2 - 1e-9; k++) {
      const y = v0 + k * alto, incroci = disTagliaRiga(pezzi, y).sort((x, z) => x - z);
      const metti = (x1, x2) => { if (x2 - x1 > minimo) fuori.push([[u[0] * x1 + n[0] * y, u[1] * x1 + n[1] * y], [u[0] * x2 + n[0] * y, u[1] * x2 + n[1] * y]]); };
      for (let j = 0; j + 1 < incroci.length; j += 2) {
        const [x1, x2] = [incroci[j], incroci[j + 1]];
        if (!periodo) { metti(x1, x2); continue; }
        const inizio = u0 + k * sposta;
        for (let giro = Math.floor((x1 - inizio) / periodo); inizio + giro * periodo < x2; giro++) { let x = inizio + giro * periodo; for (let t = 0; t < tratti.length; t++) { if (t % 2 === 0) metti(Math.max(x, x1), Math.min(x + tratti[t], x2)); x += tratti[t]; } }
      }
    }
  }
  return fuori;
}
const LIB_TRATTEGGIO = TIPI.tratteggio;
if (LIB_TRATTEGGIO) tipoOggetto({
  ...LIB_TRATTEGGIO,
  campi: { ...LIB_TRATTEGGIO.campi, motivo: { ...LIB_TRATTEGGIO.campi.motivo, valori: [...LIB_TRATTEGGIO.campi.motivo.valori, ...Object.keys(LIB_MOTIVI)] }, superficie: { tipo: 'testo', titolo: 'Superficie', facoltativo: true } },
  dipende: ['scala'], primitive: (o, doc) => {
    const v = libTratteggioPerScala(o, doc ? doc.scala : 100);
    if (!v) return [];
    if (!LIB_MOTIVI[v.motivo]) return LIB_TRATTEGGIO.primitive(v, doc);
    const tratti = libMotivoTratti(v.contorno, v.motivo, v.passo, v.angolo, v);
    return tratti.length ? tratti.map(punti => ({ p: 'linea', punti })) : disTratteggioBordo(v);
  }
});
