// CONTORNI: le figure chiuse che si ricavano dagli oggetti, per i tratteggi. Motore, senza pagina: si prova con node (prove/disegno-tratteggi.test.mjs).
//   disGiriChiusi     dagli oggetti scelti: figure chiuse, oppure linee e archi messi in fila
//   disRegioni        i giri messi uno dentro l'altro: chi sta fuori fa da contorno, chi sta dentro è un'isola
//   disAreaNelPunto   da un clic: il contorno più stretto intorno a un punto, anche se le linee si incrociano invece di toccarsi
//   disAreaDaOggetti  l'area che certi oggetti chiudono adesso, la più simile a quella di prima: serve ai tratteggi che seguono il contorno
// Un giro è { punti, archi, chi } come in 21-geometria-archi.js, con il primo punto ripetuto in fondo; chi sono gli id degli oggetti da cui viene.
// Un'area è { contorno, archi, isole, chi, chiIsole }, nella forma dei campi del tratteggio.

const DIS_PASSI = 20000;          // oltre, il contorno è un disegno troppo fitto per essere un'area da riempire
const DIS_NON_CONTORNO = ['testo', 'paragrafo', 'direttrice', 'quota', 'quota-angolare', 'quota-raggiale', 'tratteggio', 'legenda', 'nuvola', 'punto', 'puntoquotato', 'retta'];   // ciò che spiega il disegno non lo delimita
const disApertura = o => ['muro', 'porta', 'finestra'].includes(o.tipo);

// disGiriDi(doc, oggetto) -> i giri con cui si disegna, aperti e chiusi
function disGiriDi(doc, o) {
  if (!o || DIS_NON_CONTORNO.includes(o.tipo)) return [];
  const chi = [o.id];
  return oggettoPrimitive(doc, o).filter(x => x.p !== 'testo' && !x.tenue && x.tipoLinea !== 'nessuna').map(x => {
    if (x.p === 'cerchio') { const p = [0, 90, 180, 270, 0].map(a => pPolare(x.c, x.r, a)); return { punti: [...p.slice(0, 4), p[0]], archi: [1, 1, 1, 1].map(() => DIS_QUARTO), chi }; }
    if (x.p === 'arco') return { punti: [pPolare(x.c, x.r, x.da), pPolare(x.c, x.r, x.a)], archi: [disPiega(arcoAmpiezza(x.da, x.a))], chi };
    return { ...disGiroPulito(disGiro(x.punti, x.archi, x.chiusa)), chi };
  }).filter(g => g.archi.length);
}
const disChiuso = (g, tolleranza = DIS_NODO) => pUguali(g.punti[0], g.punti[g.punti.length - 1], tolleranza) && (g.archi.length > 2 || (g.archi.length === 2 && g.archi.some(b => b)));

// disGiriChiusi(doc, ids, tolleranza) -> { giri, aperti, scartati }: una figura chiusa ne dà uno da sola; linee, archi e polilinee aperte
// si mettono in fila, estremo con estremo, finché il giro si chiude. aperti = quante file non si chiudono; scartati = chi non può fare da contorno.
function disGiriChiusi(doc, ids, tolleranza = DIS_NODO) {
  const giri = [], pezzi = [], scartati = [];
  let aperti = 0;
  for (const id of ids) {
    const suoi = disGiriDi(doc, docOggetto(doc, id));
    if (!suoi.length) scartati.push(id);
    for (const g of suoi) (disChiuso(g, 1e-9) ? giri : pezzi).push(g);
  }
  while (pezzi.length) {
    let fila = pezzi.shift();
    for (let trovato = true; trovato && !disChiuso(fila, tolleranza);) {
      trovato = false;
      const fine = fila.punti[fila.punti.length - 1];
      for (let i = 0; i < pezzi.length && !trovato; i++) {
        const s = pezzi[i], contro = pUguali(s.punti[0], fine, tolleranza) ? s : pUguali(s.punti[s.punti.length - 1], fine, tolleranza) ? disInverti(s) : null;
        if (!contro) continue;
        fila = { ...disCuci(fila, contro), chi: [...fila.chi, ...s.chi] };
        pezzi.splice(i, 1); trovato = true;
      }
    }
    if (disChiuso(fila, tolleranza)) giri.push({ ...fila, punti: [...fila.punti.slice(0, -1), fila.punti[0]] }); else aperti++;
  }
  return { giri, aperti, scartati };
}

const disCampiArea = g => { const { punti, archi } = disDaGiro(g, true); return { punti, ...(archi ? { archi } : {}) }; };
const disFaiArea = (g, isole) => { const { punti, archi } = disCampiArea(g); return { contorno: punti, ...(archi ? { archi } : {}), ...(isole.length ? { isole: isole.map(disCampiArea) } : {}), chi: [...new Set(g.chi)], chiIsole: [...new Set(isole.flatMap(x => x.chi))] }; };
// disRegioni(giri, conIsole) -> [area]: i giri a profondità pari fanno da contorno, quelli che stanno subito dentro sono le loro isole
const disRegioni = (giri, conIsole = true) => (conIsole ? disNidi(giri).map(x => disFaiArea(x.giro, x.isole)) : giri.filter(g => Math.abs(disAreaGiro(g)) > 1e-9).map(g => disFaiArea(g, [])));

// ---------- la rete: linee che si incrociano ----------
// disRete(giri, origine) -> { lati, vicini(riquadro) }: ogni lato per conto suo, con le coordinate prese dall'origine data (un punto vicino:
// con le coordinate di una mappa i conti fatti da lontano perderebbero i decimali), e una griglia per trovare in fretta chi sta vicino.
function disRete(giri, origine) {
  const lati = [];
  for (const g of giri) for (let i = 0; i < g.archi.length; i++) {
    const suo = { punti: [pMeno(g.punti[i], origine), pMeno(g.punti[i + 1], origine)], archi: [g.archi[i]] }, lungo = disLungoLato(suo, 0);
    if (lungo > DIS_NODO) { const prim = disLato(suo, 0); lati.push({ n: lati.length, chi: g.chi, g: suo, prim, lungo, rq: primIngombro(prim) }); }
  }
  const tutto = lati.reduce((r, l) => rqUnisci(r, l.rq), rqVuoto()), quante = Math.max(1, Math.min(150, Math.ceil(Math.sqrt(lati.length)))), celle = new Map();
  const passo = [Math.max(1e-6, (tutto.x2 - tutto.x1) / quante), Math.max(1e-6, (tutto.y2 - tutto.y1) / quante)];
  const caselle = (r, fai) => {
    const da = [Math.floor((r.x1 - tutto.x1) / passo[0]), Math.floor((r.y1 - tutto.y1) / passo[1])].map(n => Math.max(0, n)), a = [Math.floor((r.x2 - tutto.x1) / passo[0]), Math.floor((r.y2 - tutto.y1) / passo[1])].map(n => Math.min(quante, n));
    for (let i = da[0]; i <= a[0]; i++) for (let j = da[1]; j <= a[1]; j++) fai(i * 1000 + j);
  };
  for (const l of lati) caselle(l.rq, c => { if (!celle.has(c)) celle.set(c, []); celle.get(c).push(l); });
  const vicini = r => { const visti = new Set(); caselle(r, c => { for (const l of celle.get(c) || []) if (rqSiToccano(l.rq, r)) visti.add(l); }); return [...visti].sort((a, b) => a.n - b.n); };
  return { lati, vicini, tutto };
}
// disTagli(rete, lato) -> le frazioni del lato, da 0 a 1, dove un altro lato lo incrocia o lo tocca
function disTagli(rete, l) {
  if (l.tagli) return l.tagli;
  const entro = DIS_NODO / l.lungo, f = [0, 1];
  for (const t of rete.vicini(rqAllarga(l.rq, DIS_NODO))) if (t !== l) {
    for (const p of primIncroci(l.prim, t.prim)) f.push(disFrazione(l.g, 0, p));
    for (const p of t.g.punti) { const q = disFrazione(l.g, 0, p); if (pDist(disPuntoLato(l.g, 0, q), p) <= DIS_NODO) f.push(q); }
  }
  const puliti = f.sort((a, b) => a - b).filter((x, i, tutti) => x === 0 ? i === 0 : x === 1 ? tutti.indexOf(1) === i : x > entro && x < 1 - entro).filter((x, i, tutti) => i === 0 || x - tutti[i - 1] > entro);
  return l.tagli = puliti;
}
// Un mezzo lato è { l, k, verso }: il tratto del lato l fra i tagli k e k+1, percorso in avanti (1) o all'indietro (-1).
const disCapi = (rete, m) => { const t = disTagli(rete, m.l); return m.verso > 0 ? [t[m.k], t[m.k + 1]] : [t[m.k + 1], t[m.k]]; };
const disNomeMezzo = m => m.l.n + ':' + m.k + ':' + m.verso;
const disVersoIn = (m, f) => aNorma(disDirezione(m.l.g, 0) + f * disGradi(4 * Math.atan(m.l.g.archi[0])) + (m.verso > 0 ? 0 : 180));
const disCurvaDi = m => (m.l.prim.p === 'arco' ? (m.l.prim.orario ? -1 : 1) * m.verso / m.l.prim.r : 0);   // positiva se gira a sinistra
// disDopo(rete, mezzo) -> il mezzo lato che segue tenendo la figura a sinistra: girando in senso orario da dove si viene, il primo che si incontra
function disDopo(rete, m) {
  const f = disCapi(rete, m)[1], p = disPuntoLato(m.l.g, 0, f), dietro = aNorma(disVersoIn(m, f) + 180), indietro = -disCurvaDi(m), scelte = [];
  for (const t of rete.vicini({ x1: p[0] - DIS_NODO, y1: p[1] - DIS_NODO, x2: p[0] + DIS_NODO, y2: p[1] + DIS_NODO })) {
    const q = disFrazione(t.g, 0, p), tagli = disTagli(rete, t);
    if (pDist(disPuntoLato(t.g, 0, q), p) > DIS_NODO * 1.5) continue;
    const k = tagli.reduce((meglio, x, i) => (Math.abs(x - q) < Math.abs(tagli[meglio] - q) ? i : meglio), 0);
    if (Math.abs(tagli[k] - q) * t.lungo > DIS_NODO * 3) continue;
    for (const o of [{ l: t, k, verso: 1 }, { l: t, k: k - 1, verso: -1 }]) {
      if (o.k < 0 || o.k > tagli.length - 2) continue;
      const curva = disCurvaDi(o);
      let giro = aNorma(dietro - disVersoIn(o, tagli[k]));
      // stessa direzione da cui si viene: è il ritorno, salvo un'altra curva che sta subito in senso orario
      if (giro < 0.01 || giro > 359.99) giro = curva < indietro - 1e-9 ? 0 : curva > indietro + 1e-9 ? 359.995 : 360;
      scelte.push({ ...o, giro, curva });
    }
  }
  scelte.sort((a, b) => (Math.abs(a.giro - b.giro) > 0.01 ? a.giro - b.giro : b.curva - a.curva || a.l.n - b.l.n));
  const { l, k, verso } = scelte[0] || { ...m, verso: -m.verso };
  return { l, k, verso };
}
// disTraccia(rete, mezzo, visti) -> { giro, area }: la figura che sta a sinistra di quel mezzo lato. area positiva: è chiusa intorno; negativa:
// è il bordo di fuori di un gruppo di linee. I rami che non chiudono nulla, percorsi avanti e indietro, si tolgono.
function disTraccia(rete, primo, visti) {
  const pezzi = [], qui = new Set();
  for (let m = primo; !qui.has(disNomeMezzo(m)); m = disDopo(rete, m)) {
    if (pezzi.length > DIS_PASSI) throw erroreUtente('Tratteggio: qui le linee sono troppo fitte per trovare un contorno. Scegli gli oggetti');
    qui.add(disNomeMezzo(m)); visti.add(disNomeMezzo(m));
    const [f1, f2] = disCapi(rete, m);
    pezzi.push({ ...m, f1, f2, da: disPuntoLato(m.l.g, 0, f1), a: disPuntoLato(m.l.g, 0, f2), mezzo: disPuntoLato(m.l.g, 0, (f1 + f2) / 2) });
  }
  const ritorno = (x, y) => pUguali(x.da, y.a, DIS_NODO * 2) && pUguali(x.a, y.da, DIS_NODO * 2) && pUguali(x.mezzo, y.mezzo, DIS_NODO * 2), fila = [];
  for (const x of pezzi) if (fila.length && ritorno(fila[fila.length - 1], x)) fila.pop(); else fila.push(x);
  while (fila.length > 1 && ritorno(fila[0], fila[fila.length - 1])) { fila.shift(); fila.pop(); }
  // tratti dello stesso lato uno di seguito all'altro: uno solo
  const segue = (x, y) => x.l === y.l && x.verso === y.verso && y.k === x.k + x.verso, uniti = [];
  for (const x of fila) { const u = uniti[uniti.length - 1]; if (u && segue(u, x)) Object.assign(u, { k: x.k, f2: x.f2, a: x.a }); else uniti.push({ ...x, inizio: x.k }); }
  if (uniti.length > 1 && segue(uniti[uniti.length - 1], { ...uniti[0], k: uniti[0].inizio })) { const u = uniti.pop(); Object.assign(uniti[0], { f1: u.f1, da: u.da }); }
  if (uniti.length < 2) return { giro: null, area: 0 };
  const intero = f => f === 0 || f === 1, punti = uniti.map((x, i) => { const prima = uniti[(i - 1 + uniti.length) % uniti.length]; return !intero(x.f1) && intero(prima.f2) ? prima.a : x.da; });
  const archi = uniti.map(x => { const b = x.l.g.archi[0]; return b ? Math.tan(Math.abs(x.f2 - x.f1) * Math.atan(b)) * x.verso : 0; });
  // i punti in mezzo a un lato dritto non servono
  for (let i = punti.length - 1; i >= 0 && punti.length > 3; i--) {
    const h = (i - 1 + punti.length) % punti.length, j = (i + 1) % punti.length;
    if (!archi[i] && !archi[h] && segDistanza(punti[i], punti[h], punti[j]) < 1e-7 && disScalare(pMeno(punti[i], punti[h]), pMeno(punti[j], punti[i])) > 0) { punti.splice(i, 1); archi.splice(i, 1); }
  }
  const giro = { punti: [...punti, punti[0]], archi, chi: [...new Set(uniti.flatMap(x => x.l.chi))] };
  return { giro, area: disAreaGiro(giro) };
}
// disIntorno(rete, p) -> il giro chiuso più stretto intorno al punto, o null. Si guarda verso destra: la prima linea che si incontra è del
// contorno, oppure di qualcosa che sta in mezzo (un'isola), e allora si guarda oltre.
function disIntorno(rete, p) {
  const colpi = [], visti = new Set();
  if (rete.vicini({ x1: p[0], y1: p[1], x2: p[0], y2: p[1] }).some(l => primDistanza(l.prim, p) < DIS_NODO / 10)) throw erroreUtente('Tratteggio: il punto sta su una linea. Fai clic dentro l\'area da riempire');
  for (const l of rete.vicini({ x1: p[0], y1: p[1], x2: Math.max(p[0], rete.tutto.x2), y2: p[1] })) for (const x of disTagliaRiga(disMonotoni(l.g), p[1])) {
    if (x <= p[0]) continue;
    const f = disFrazione(l.g, 0, [x, p[1]]), su = aNorma(disVersoIn({ l, verso: 1 }, f)), verso = su > 0 && su < 180 ? 1 : -1, tagli = disTagli(rete, l), entro = DIS_NODO / l.lungo;
    let k = verso > 0 ? tagli.findLastIndex(t => t <= f + entro) : tagli.findIndex(t => t >= f - entro) - 1;
    k = Math.max(0, Math.min(tagli.length - 2, k));
    const verticale = Math.tan(disRad(90 - (verso > 0 ? su : aNorma(su + 180))));   // quanto va a destra salendo: decide fra due linee nello stesso punto
    colpi.push({ l, k, verso, x, verticale });
  }
  colpi.sort((a, b) => (Math.abs(a.x - b.x) > DIS_NODO ? a.x - b.x : a.verticale - b.verticale));
  for (const m of colpi) {
    if (visti.has(disNomeMezzo(m))) continue;
    const { giro, area } = disTraccia(rete, m, visti);
    if (giro && area > 1e-9 && disContiene(giro, p)) return giro;
  }
  return null;
}
// disIsoleIn(rete, giro, visti) -> i bordi di fuori dei gruppi di linee chiuse che stanno dentro il giro senza toccarlo
function disIsoleIn(rete, giro) {
  const r = primIngombro({ p: 'linea', punti: giro.punti, archi: [...giro.archi, 0], chiusa: false }), trovate = [], visti = new Set(), dentro = p => disPosto(giro, p).d > DIS_NODO && disContiene(giro, p);
  for (const l of rete.vicini(r)) {
    if (!rqContiene(rqAllarga(r, DIS_NODO), l.rq)) continue;
    for (let k = 0; k + 1 < disTagli(rete, l).length; k++) for (const verso of [1, -1]) {
      const m = { l, k, verso };
      if (visti.has(disNomeMezzo(m)) || !dentro(disPuntoLato(l.g, 0, (l.tagli[k] + l.tagli[k + 1]) / 2))) continue;
      const { giro: suo, area } = disTraccia(rete, m, visti);
      if (suo && area < -1e-9) trovate.push({ ...disInverti(suo), chi: suo.chi });
    }
  }
  return trovate.filter(a => !trovate.some(b => b !== a && disSta(a, b)));
}

// ---------- dagli oggetti alla rete ----------
// disVanoGiro(doc, vano) -> il giro del vano. edilVani percorre un muro curvo a spicchi di 3 gradi: qui le facce curve tornano archi esatti.
function disVanoGiro(doc, v) {
  const facce = v.muri.map(id => edilQuadro(doc).perId.get(id)).filter(m => m && m.curva).flatMap(m => [m.lo, m.hi].map(d => ({ c: m.curva.c, r: edilRaggioA(m, d) }))).filter(f => f.r > DIS_NODO);
  if (!facce.length) return disGiro(v.contorno, null, true);
  const n = v.contorno.length, p = i => v.contorno[(i + n) % n], sta = (f, q) => Math.abs(pDist(f.c, q) - f.r) < f.r * 1e-3 + 1e-3;
  // la faccia curva di ogni lato: tutti e due i capi vicini al cerchio e una corda non più lunga di uno spicchio
  const su = v.contorno.map((q, i) => facce.find(f => sta(f, q) && sta(f, p(i + 1)) && pDist(q, p(i + 1)) < f.r * 0.06)), via = su.findIndex((f, i) => f !== su[(i - 1 + n) % n]);
  if (via < 0) return disGiro(v.contorno, null, true);
  const pezzi = [];   // lati di fila sulla stessa faccia: uno solo, con quanto si gira intorno al centro
  for (let k = 0; k < n; k++) {
    const i = (via + k) % n, f = su[i], ultimo = pezzi[pezzi.length - 1], gira = f ? aNorma(pAngolo(f.c, p(i + 1)) - pAngolo(f.c, p(i)) + 180) - 180 : 0;
    if (f && ultimo && ultimo.f === f) ultimo.gira += gira; else pezzi.push({ f, gira, da: p(i), a: p(i + 1) });
    pezzi[pezzi.length - 1].a = p(i + 1);
  }
  // gli spigoli stanno dove le facce vere si incontrano, non dove si incontrano gli spicchi
  const linea = x => (x.f ? { c: x.f.c, r: x.f.r } : { a: x.da, b: x.a }), punti = pezzi.map((x, i) => { const y = pezzi[(i - 1 + pezzi.length) % pezzi.length], q = x.f || y.f ? edilIncontro(linea(y), linea(x), x.da) : null; return q && pDist(q, x.da) < 0.02 ? q : x.da; });
  const archi = pezzi.map((x, i) => {
    if (!x.f) return 0;
    const giro = pAngolo(x.f.c, punti[(i + 1) % punti.length]) - pAngolo(x.f.c, punti[i]);
    return disPiega(x.gira > 0 ? aNorma(giro) : -aNorma(-giro));
  });
  return disGiro(punti, archi, true);
}
// disLinee(doc, oggetti, punto) -> i giri da mettere nella rete. Dove i muri chiudono un vano conta il suo contorno netto, non le linee dei
// singoli muri: le aperture non lo interrompono e gli incroci fra muri non lasciano ritagli.
function disLinee(doc, oggetti, punto = null) {
  const muri = oggetti.filter(o => o.tipo === 'muro');
  if (muri.length > 2) {
    const solo = { ...doc, oggetti: oggetti.filter(disApertura) }, vani = edilVani(solo).filter(v => !punto || poligonoContiene(v.contorno, punto));
    if (vani.length) return [...vani.map(v => ({ ...disVanoGiro(solo, v), chi: v.muri })), ...oggetti.filter(o => !disApertura(o)).flatMap(o => disGiriDi(doc, o))];
  }
  return oggetti.flatMap(o => disGiriDi(doc, o));
}
const disRiporta = (g, origine) => ({ ...g, punti: g.punti.map(p => pSomma(p, origine)) });
// disAreaNelPunto(doc, [2, 1], conIsole) -> l'area intorno al punto, fatta da tutto ciò che si vede; errore per chi usa l'app se non si chiude
function disAreaNelPunto(doc, punto, conIsole = true) {
  const rete = disRete(disLinee(doc, doc.oggetti.filter(o => TIPI[o.tipo] && !DIS_NON_CONTORNO.includes(o.tipo) && lucidoUsabile(doc, o, true)), punto), punto), giro = rete.lati.length ? disIntorno(rete, [0, 0]) : null;
  if (!giro) throw erroreUtente('Tratteggio: intorno a quel punto non c\'è un contorno chiuso. Controlla che le linee si tocchino, oppure scegli gli oggetti');
  return disFaiArea(disRiporta(giro, punto), conIsole ? disIsoleIn(rete, giro).map(g => disRiporta(g, punto)) : []);
}
// disAreaDaOggetti(doc, vecchia, contorno, isole) -> l'area che quegli oggetti chiudono adesso, o null. vecchia è il tratteggio com'era: fra più
// aree possibili si prende quella fatta dagli stessi oggetti e, a pari merito, quella che contiene il suo punto o che gli sta più vicina. Se gli
// oggetti non sono gli stessi deve contenere il punto e averne in comune almeno metà: altrimenti sarebbe un'altra area, e il risultato è null.
function disAreaDaOggetti(doc, vecchia, contorno, isole) {
  const oggetti = [...new Set([...contorno, ...isole])].map(id => docOggetto(doc, id)).filter(o => o && TIPI[o.tipo] && !DIS_NON_CONTORNO.includes(o.tipo)), prima = new Set(contorno);
  if (!oggetti.length) return null;
  const centro = g => rqCentro(primIngombro({ p: 'linea', punti: g.punti, archi: [...g.archi, 0], chiusa: false })), giroVecchio = disGiroDi(vecchia), qui = vecchia.seme || disInterno(giroVecchio), la = centro(giroVecchio);
  const voto = a => { const g = disGiro(a.contorno, a.archi, true), comuni = a.chi.filter(id => prima.has(id)).length; const uguali = comuni / new Set([...a.chi, ...prima]).size, dentro = !!qui && disContiene(g, qui); return { a, buona: uguali === 1 || (dentro && comuni * 2 >= prima.size), simile: uguali + (dentro ? 0.1 : 0), lontana: pDist(centro(g), la) }; };
  const scegli = aree => aree.filter(a => a.chi.some(id => prima.has(id))).map(voto).filter(v => v.buona).sort((x, y) => y.simile - x.simile || x.lontana - y.lontana)[0];
  if (!vecchia.seme && !oggetti.some(o => o.tipo === 'muro')) { const r = scegli(disRegioni(disGiriChiusi(doc, oggetti.map(o => o.id)).giri, isole.length > 0)); if (r) return r.a; }
  const origine = la, rete = disRete(disLinee(doc, oggetti), origine), visti = new Set(), facce = [];
  for (const l of rete.lati) for (let k = 0; k + 1 < disTagli(rete, l).length; k++) for (const verso of [1, -1]) {
    if (visti.has(disNomeMezzo({ l, k, verso }))) continue;
    const { giro, area } = disTraccia(rete, { l, k, verso }, visti);
    if (giro && area > 1e-9) facce.push(giro);
  }
  const r = scegli(facce.map(g => ({ ...disFaiArea(disRiporta(g, origine), []), giro: g })));
  if (!r) return null;
  const { giro, ...area } = r.a;
  return isole.length ? disFaiArea(disRiporta(giro, origine), disIsoleIn(rete, giro).map(g => disRiporta(g, origine))) : area;
}
