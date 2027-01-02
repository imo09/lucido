// VISTE, TERZA PARTE: la linea di sezione e la vista come oggetti del disegno. Motore, senza pagina: si prova con node (prove/viste.test.mjs).
// La vista non ha linee sue: le ricava dal modello ogni volta che cambia. "pos" è il punto del disegno dove cade lo 0;0;0 dell'edificio.

const VST_LATI = { sud: 90, ovest: 0, nord: 270, est: 180 };   // il prospetto sud si guarda verso nord
const VST_GENERI = ['prospetto', 'sezione', 'assonometria'];
const VST_PENNE = { taglio: 0.5, vista: 0.18, fine: 0.13, terra: 0.7 };   // millimetri sulla carta

// vstPianoSezione(doc, sezione) -> { verso, taglio, direzione }: il piano di taglio nelle coordinate dell'edificio; null se la linea non passa da nessun piano
function vstPianoSezione(doc, s) {
  const piani = mdlPiani(doc), rq = rqDaPunti([s.da, s.a]), m = pMedio(s.da, s.a), p = !piani.length ? MDL_PROVVISORIO : piani.find(x => mdlDentro(x, m)) || piani.find(x => rqSiToccano(mdlRq(x), rq));
  if (!p || pUguali(s.da, s.a)) return null;
  const direzione = aNorma(pAngolo(s.da, s.a) + 90 * (s.verso === 'destra' ? -1 : 1)), verso = vstVerso(direzione), da = pMeno(s.da, p.origine);
  return { verso, direzione, taglio: verso[0] * da[0] + verso[1] * da[1], piano: p };
}
// vstLato(direzione) -> 'sud' se è uno dei quattro lati, altrimenti null
const vstLato = g => Object.keys(VST_LATI).find(k => Math.abs(aNorma(g - VST_LATI[k] + 180) - 180) < 0.01) || null;
function vstTitolo(doc, o) {
  if (o.titolo) return o.titolo;
  if (o.genere === 'sezione') { const s = doc && docOggetto(doc, o.sezione); return s ? 'Sezione ' + s.nome + '-' + s.nome : 'Sezione'; }
  if (o.genere === 'assonometria') return 'Assonometria';
  const lato = vstLato(o.direzione);
  return lato ? 'Prospetto ' + lato : 'Prospetto, verso ' + gradi(o.direzione);
}
// vstCalcola(doc, vista) -> { linee, anelli, tagliate, rq, destra, terra } in metri, con lo 0;0 in pos. Ogni vista diversa si calcola una volta sola
const VST_VISTE = new WeakMap();
// Con un edificio grande rifare le viste a ogni gesto costa: VST_PIGRO.fa(doc), se la pagina la dà (67-viste-3d.js) e risponde vero, lascia per un
// momento quelle di prima. Chi scrive un file o lavora da terminale ha sempre quelle giuste.
const VST_PIGRO = { fa: null, ultime: new Map(), tempo: 0 };
function vstSpigoliDi(solidi) { return solidi.spigoli || (solidi.spigoli = vstSpigoli(solidi.corpi)); }
function vstCalcola(doc, o) {
  const solidi = vstSolidi(doc, arrLivello(doc.scala));
  let dette = VST_VISTE.get(solidi);
  if (!dette) VST_VISTE.set(solidi, dette = new Map());
  const s = o.genere === 'sezione' ? docOggetto(doc, o.sezione) : null, p = s && s.tipo === 'sezione' ? vstPianoSezione(doc, s) : null;
  if (!solidi.corpi.length || (o.genere === 'sezione' && !p)) return null;
  const direzione = p ? p.direzione : o.direzione, alzata = o.genere === 'assonometria' ? o.alzata : 0, terra = o.genere === 'prospetto' ? o.terra || 0 : undefined, chiave = [o.genere, direzione, alzata, p ? p.taglio : '', terra].join('/');
  if (!dette.has(chiave)) {
    if (VST_PIGRO.fa && o.id && VST_PIGRO.ultime.has(o.id) && VST_PIGRO.fa(doc)) return VST_PIGRO.ultime.get(o.id);
    const inizio = Date.now(), verso = vstVerso(direzione, alzata), v = vstVista(solidi.corpi, { verso, ...(p ? { taglio: p.taglio } : { spigoli: vstSpigoliDi(solidi), terra }) });
    dette.set(chiave, rqEVuoto(v.rq) ? null : { ...v, destra: vstAssi(verso).destra });
    solidi.tempo = VST_PIGRO.tempo = (solidi.tempo || 0) + Date.now() - inizio;
  }
  const v = dette.get(chiave);
  if (v && o.id && VST_PIGRO.fa) VST_PIGRO.ultime.set(o.id, v);
  return v;
}
const VST_ARIA = 0.3;   // millimetri sulla carta: due linee di un arredo più vicine di così sono una linea sola
// vstSfoltisci(linee, fisse, passo) -> le linee, senza quelle degli arredi che stanno a meno di un passo da un'altra che corre accanto. Vincono
// l'edificio e le linee più lunghe: a ogni scala un mobile resta fatto di poche linee, e nessuna si impasta
function vstSfoltisci(linee, fisse, passo) {
  const arredi = linee.filter(l => l.ruolo === 'arredo'), altre = linee.filter(l => l.ruolo !== 'arredo'), fasci = new Map(), fuori = altre.slice();
  if (!arredi.length) return linee;
  const dir = l => { const L = pDist(l.a, l.b); let u = pPer(pMeno(l.b, l.a), 1 / L); if (u[0] < -1e-9 || (Math.abs(u[0]) <= 1e-9 && u[1] < 0)) u = pPer(u, -1); return { u, L, g: Math.round(Math.atan2(u[1], u[0]) * 180 / Math.PI) }; };
  const metti = (l, d) => { const k = d.g, v = fasci.get(k); if (v) v.push(l); else fasci.set(k, [l]); };
  for (const l of [...altre, ...fisse]) if (pDist(l.a, l.b) > 1e-6) metti(l, dir(l));
  for (const { l, d } of arredi.map(l => ({ l, d: dir(l) })).sort((a, b) => b.d.L - a.d.L)) {
    if (d.L < passo / 3) continue;   // un puntino
    const { u, L, g } = d, o = edilVettore(u, l.a), a = edilScalare(l.a, u), b = edilScalare(l.b, u), da = Math.min(a, b), via = [];
    for (const k of [g - 1, g, g + 1, g - 180, g + 180]) for (const x of fasci.get(k) || []) {
      const p = edilVettore(u, x.a) - o, q = edilVettore(u, x.b) - o;
      if (Math.min(Math.abs(p), Math.abs(q)) >= passo - 1e-6 && p * q > 0) continue;
      const s = [edilScalare(x.a, u), edilScalare(x.b, u)].sort((m, n) => m - n), t = [(s[0] - da) / L, (s[1] - da) / L];
      if (t[1] > 0 && t[0] < 1) via.push([Math.max(0, t[0]), Math.min(1, t[1])]);
    }
    for (const [x, y] of vstMeno([0, 1], via)) {
      if ((y - x) * L < passo && (x > 0 || y < 1)) continue;   // un pezzo breve di una curva resta: toglierlo la aprirebbe
      const punto = s => [u[0] * s - u[1] * o, u[1] * s + u[0] * o], resto = { a: punto(da + x * L), b: punto(da + y * L), ruolo: 'arredo' };
      fuori.push(resto); metti(resto, d);
    }
  }
  return fuori;
}
const VST_MINUTI = ['telaio', 'anta', 'vetro', 'arredo'];   // linea fine
function vstPrimitive(o, doc) {
  if (!doc || !doc.oggetti) return [];
  const v = vstCalcola(doc, o), mm = doc.scala / 1000, [X, Y] = o.pos, q = p => [p[0] + X, p[1] + Y], liv = libLivello(doc.scala);
  if (!v) return [{ p: 'testo', pos: o.pos, testo: vstTitolo(doc, o) + ': ' + (o.genere === 'sezione' ? 'la linea di sezione non taglia nessun piano' : 'nessun elemento da mostrare'), h: 2.5 * mm, angolo: 0, all: 'sx' }];
  const { x1, x2, y1, y2 } = v.rq, prim = [], riga = (a, b, penna, altro) => ({ p: 'linea', punti: [q(a), q(b)], penna, tipoLinea: 'continua', ...altro });
  for (const a of v.anelli) if (a.ruolo !== 'arredo') prim.push({ p: 'linea', chiusa: true, riempi: 'campitura', tipoLinea: 'nessuna', punti: a.punti.map(q), ...(a.isole.length ? { isole: a.isole.map(i => ({ punti: i.punti.map(q) })) } : {}) });
  for (const l of vstSfoltisci(v.linee, v.tagliate, VST_ARIA * mm)) { const minuto = VST_MINUTI.includes(l.ruolo); if (!minuto || l.ruolo === 'arredo' || liv <= 200) prim.push(riga(l.a, l.b, minuto ? VST_PENNE.fine : VST_PENNE.vista)); }
  for (const l of v.tagliate) prim.push(riga(l.a, l.b, VST_MINUTI.includes(l.ruolo) ? VST_PENNE.vista : VST_PENNE.taglio));
  if (o.genere === 'prospetto') prim.push(riga([x1 - 8 * mm, o.terra || 0], [x2 + 8 * mm, o.terra || 0], VST_PENNE.terra));
  if (o.quote && o.genere !== 'assonometria') prim.push(...vstQuote(doc, o, v, mm).map(x => (x.punti ? { ...x, punti: x.punti.map(q) } : { ...x, pos: q(x.pos) })));
  prim.push({ p: 'testo', pos: q([(x1 + x2) / 2, Math.min(y1, o.genere === 'prospetto' ? o.terra || 0 : y1) - 9 * mm]), testo: vstTitolo(doc, o), h: 3.5 * mm, angolo: 0, all: 'centro' });
  return prim;
}
// le quote di livello a sinistra: i pavimenti e il punto più alto. Due troppo vicine non si scrivono una sull'altra: resta la prima
function vstQuote(doc, o, v, mm) {
  const piani = mdlPiani(doc), alti = [...(piani.length ? piani : [MDL_PROVVISORIO]).map(p => p.quota), v.rq.y2].filter(z => z <= v.rq.y2 + 1e-6 && (o.genere !== 'prospetto' || z >= (o.terra || 0) - 1e-6)), prim = [], messi = [], x = v.rq.x1 - 12 * mm;
  for (const z of alti) {
    if (messi.some(y => Math.abs(y - z) < 3.5 * mm)) continue;
    messi.push(z);
    prim.push({ p: 'linea', punti: [[x - 14 * mm, z], [v.rq.x1 - 2 * mm, z]], penna: VST_PENNE.fine, tipoLinea: 'continua' }, { p: 'linea', chiusa: true, riempi: 'pieno', punti: [[x, z], [x - 1.2 * mm, z + 2 * mm], [x + 1.2 * mm, z + 2 * mm]], penna: VST_PENNE.fine }, { p: 'testo', pos: [x - 2 * mm, z + 0.8 * mm], testo: (Math.abs(z) < 0.005 ? '±' : '') + vstQuotaDetta(z), h: 2.5 * mm, angolo: 0, all: 'dx' });
  }
  return prim;
}
const vstQuotaDetta = q => (q >= 0.005 ? '+' : q <= -0.005 ? '-' : '') + misura(Math.abs(q));

// ---------- linea di sezione ----------
// La linea a tratto e punto, grossa ai due capi, con una freccia verso ciò che si guarda e la lettera
function vstLineaPrimitive(o, doc) {
  const mm = (doc ? doc.scala : 100) / 1000, L = pDist(o.da, o.a), u = L > EPS ? pPer(pMeno(o.a, o.da), 1 / L) : [1, 0], n = pPer([-u[1], u[0]], o.verso === 'destra' ? -1 : 1), k = Math.min(8 * mm, L / 3), h = altezzaVera(o, doc), prim = [{ p: 'linea', punti: [o.da, o.a], tipoLinea: 'tratto-punto' }];
  for (const [p, s] of [[o.da, 1], [o.a, -1]]) {
    const in_ = (x, y) => pSomma(p, pSomma(pPer(u, x * s), pPer(n, y)));
    prim.push({ p: 'linea', punti: [p, in_(k, 0)], penna: 0.5, tipoLinea: 'continua' }, { p: 'linea', punti: [p, in_(0, 5 * mm)], tipoLinea: 'continua' }, { p: 'linea', chiusa: true, riempi: 'pieno', punti: [in_(0, 8 * mm), in_(-1.3 * mm, 5 * mm), in_(1.3 * mm, 5 * mm)], tipoLinea: 'continua' },
      { p: 'testo', pos: pSomma(in_(0, 8 * mm + h), [0, -h / 2]), testo: o.nome, h, angolo: 0, all: 'centro' });
  }
  return prim;
}
tipoOggetto({
  nome: 'sezione', titolo: 'Linea di sezione', plurale: 'Linee di sezione', senzaLegenda: true,
  campi: { da: { tipo: 'punto', titolo: 'Da' }, a: { tipo: 'punto', titolo: 'A' }, verso: { tipo: 'scelta', titolo: 'Guarda a', valori: ['sinistra', 'destra'], predefinito: 'sinistra' }, nome: { tipo: 'testo', titolo: 'Nome', predefinito: 'A' },
    altezza: { tipo: 'lunghezza', titolo: 'Altezza della lettera', facoltativo: true }, altezzaCarta: { tipo: 'numero', titolo: 'Altezza (mm carta)', facoltativo: true } },
  dipende: ['scala'], tocca: 'sezioni', primitive: vstLineaPrimitive,
  dopoSpecchio: o => ({ verso: o.verso === 'destra' ? 'sinistra' : 'destra' }),
  misure: o => [{ titolo: 'Lunghezza', valore: pDist(o.da, o.a), unita: 'm' }],
  agganci: o => [{ tipo: 'estremo', p: o.da }, { tipo: 'estremo', p: o.a }, { tipo: 'medio', p: pMedio(o.da, o.a) }]
});
// ---------- vista ----------
tipoOggetto({
  nome: 'vista', titolo: 'Vista', plurale: 'Viste', senzaLegenda: true,
  campi: { pos: { tipo: 'punto', titolo: 'Zero dell\'edificio' }, genere: { tipo: 'scelta', titolo: 'Genere', valori: VST_GENERI, predefinito: 'prospetto' },
    direzione: { tipo: 'numero', titolo: 'Si guarda verso, gradi', predefinito: 90, se: o => o.genere !== 'sezione' }, alzata: { tipo: 'numero', titolo: 'Dall\'alto, gradi', predefinito: 30, se: o => o.genere === 'assonometria' },
    sezione: { tipo: 'rif', titolo: 'Linea di sezione', facoltativo: true, se: o => o.genere === 'sezione' }, terra: { tipo: 'numero', titolo: 'Quota del terreno', facoltativo: true, se: o => o.genere === 'prospetto' },
    titolo: { tipo: 'testo', titolo: 'Titolo', facoltativo: true, mostra: (o, doc) => vstTitolo(doc, o) }, quote: { tipo: 'booleano', titolo: 'Quote dei piani', predefinito: true, se: o => o.genere !== 'assonometria' } },
  dipende: ['scala', 'muri', 'modello', 'arredi', 'blocchi', 'lucidi', 'sezioni'], primitive: vstPrimitive,
  agganci: (o, doc) => (doc ? oggettoPrimitive(doc, o) : []).filter(x => x.p === 'linea' && !x.riempi && x.punti.length === 2).flatMap(x => x.punti.map(p => ({ tipo: 'estremo', p })))
});
if (typeof DIS_NON_CONTORNO !== 'undefined') { DIS_NON_CONTORNO.push('vista', 'sezione'); MOD_NON_LIMITI.push('vista', 'sezione'); }   // senza il modulo del disegno non servono

// vstPosto(doc, riquadri) -> dove mettere viste nuove, in fila sotto a tutto ciò che c'è: il punto dello zero di ognuna
function vstPosto(doc, riquadri, punto) {
  const mm = doc.scala / 1000, aria = 20 * mm, tutto = mdlPiani(doc).filter(p => p.zona).reduce((r, p) => rqUnisci(r, mdlRq(p)), docIngombro(doc) || rqVuoto()), vuoto = rqEVuoto(tutto), alto = Math.max(...riquadri.map(r => r.y2));
  let [x, y] = punto || [vuoto ? 0 : tutto.x1, (vuoto ? 0 : tutto.y1) - aria - alto];
  return riquadri.map(r => { const sinistra = punto && r === riquadri[0] ? 0 : 30 * mm, p = [x + sinistra - r.x1, y]; x = p[0] + r.x2 + aria; return p.map(edilTondo); });
}
