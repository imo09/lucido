// SCALE A GRADINI E RAMPE: due oggetti con misure variabili, disegnati in pianta. Motore, senza pagina: si prova con node (prove/scale.test.mjs).
//   scala   "pos" è il mezzo della prima alzata e "angolo" la direzione in cui si sale; per la chiocciola "pos" è il centro e "angolo" va dal centro
//           alla prima alzata. N alzate danno N - 1 pedate: l'ultima alzata è il bordo del piano d'arrivo. Il ripiano vale come una pedata.
//           pozzo: lo spazio fra le due rampe a U; nella chiocciola il diametro del palo, o del vuoto, in mezzo.
//           prima: le alzate prima della svolta; se manca, la svolta sta a metà.
//           piano: partenza (taglio, e il resto tratteggiato), intermedio (taglio, e oltre si vede la scala che arriva da sotto), arrivo (tutta, senza taglio).
//   rampa   "pos" è il mezzo del lato basso. lunghezza è quella in pianta, ripiani compresi; il dislivello si ricava.
// Costruzione: la linea di passo sta in mezzo alla rampa e nelle svolte è un arco intorno allo spigolo interno, o al pozzo. Le pedate si misurano lì e sono
// tutte uguali. Nel ventaglio anche il bordo interno si divide in parti, che si stringono poco alla volta fino a metà della svolta e poi si riallargano:
// ogni gradino unisce il suo punto sul bordo interno con il suo punto sulla linea di passo, e prosegue fino al bordo esterno. Due gradini così non si
// incrociano, e verso l'interno non finiscono in punta. È una costruzione geometrica, non una regola di norma.

const SCA_FORME = ['dritta', 'pianerottolo', 'elle', 'u', 'elle-ventaglio', 'u-ventaglio', 'chiocciola'], SCA_PIANI = ['partenza', 'intermedio', 'arrivo'];
const SCA_TITOLI = { dritta: 'dritta', pianerottolo: 'con pianerottolo a metà', elle: 'a L', u: 'a U', 'elle-ventaglio': 'a L con ventaglio', 'u-ventaglio': 'a U con ventaglio', chiocciola: 'a chiocciola' };
const SCA_TAGLIO = 1.2;   // a che altezza taglia la pianta, in metri
const scaArco = (c, r, da, a, passo = 4) => { const n = Math.max(1, Math.ceil(Math.abs(a - da) / passo)); return Array.from({ length: n + 1 }, (_, i) => pPolare(c, r, da + (a - da) * i / n)); };

// scaMisure(scala) -> { alzate, alzata, somma, curva, giro }: curva è la linea di passo dentro la svolta, giro i gradi della svolta
function scaMisure(o) {
  const N = Math.max(2, Math.min(400, Math.round(o.alzate))), alzata = o.altezza / N, w = o.larghezza, tonda = o.forma === 'chiocciola', giro = o.forma.startsWith('elle') ? 90 : o.forma.startsWith('u') ? 180 : 0;
  const ri = tonda ? Math.max(0.02, (o.pozzo || 0) / 2) : giro === 180 ? Math.max(0.005, (o.pozzo || 0) / 2) : 0, R = ri + w / 2;
  return { alzate: N, alzata, somma: 2 * alzata + o.pedata, giro, ri, R, tonda, ripiano: ['pianerottolo', 'elle', 'u'].includes(o.forma), curva: o.forma === 'pianerottolo' ? w : giro * Math.PI / 180 * R };
}
// scaGeo(scala) -> tutto ciò che serve, nelle misure della scala: X nella direzione di salita, Y a sinistra, svolta sempre a sinistra (chi disegna la ribalta)
//   lungo     la linea di passo, in metri       alzate   a che punto della linea di passo sta ogni alzata       passo(s)   il suo punto e la direzione
//   dx, sx    i due bordi, dalla partenza all'arrivo     bordo(s)  il bordo di un gradino, da dx a sx           piane      i tratti dove i gradini non girano
//   interna   la pedata più stretta, sul bordo interno di un ventaglio o di una chiocciola
function scaGeo(o) {
  const m = scaMisure(o), { alzate: N, R, ri, giro, curva, tonda, ripiano } = m, p = o.pedata, w = o.larghezza, h = w / 2;
  if (tonda) {
    const lungo = (N - 1) * p, gradiDi = s => s / R * 180 / Math.PI, fine = gradiDi(lungo), passo = s => ({ p: pPolare([0, 0], R, gradiDi(s)), g: gradiDi(s) + 90 });
    return { ...m, lungo, passo, alzate: Array.from({ length: N }, (_, i) => i * p), dx: scaArco([0, 0], ri + w, 0, fine), sx: scaArco([0, 0], ri, 0, fine), gradi: fine, interna: p * ri / R, piane: [],
      bordo: s => [ri + w, ri].map(r => pPolare([0, 0], r, gradiDi(s))), area: Math.min(lungo / R, 2 * Math.PI) * R * w };
  }
  const svolta = giro > 0 || ripiano, prima = Math.max(1, Math.min(N - 1, Math.round(o.prima || Math.ceil(N / 2)))), lungo = ripiano ? (N - 2) * p + curva : (N - 1) * p;
  const a = !svolta ? lungo : ripiano ? (prima - 1) * p : Math.max(0, Math.min(lungo - curva, o.prima ? (prima - 1) * p : (lungo - curva) / 2)), dopo = Math.max(0, lungo - a - (svolta ? curva : 0));
  const su = pPolare([0, 0], 1, giro), uscita = giro ? [a + R * Math.sin(giro * Math.PI / 180), R - R * Math.cos(giro * Math.PI / 180)] : [a, 0], verso = (q, d) => [q[0] + su[0] * d, q[1] + su[1] * d];
  const passo = s => { if (s <= a || !giro) return { p: [s, 0], g: 0 }; const g = (s - a) / R * 180 / Math.PI; return g < giro ? { p: pPolare([a, R], R, g - 90), g } : { p: verso(uscita, s - a - curva), g: giro }; };
  // i due bordi
  const X = a + (ripiano ? Math.max(w, R) : ri + w), largo = 2 * (w + ri) - h, pozzo = ripiano ? [[a, h], [a, h + 2 * ri]] : scaArco([a, R], ri, -90, 90, 15);
  const dx = !giro ? [[0, -h], [lungo, -h]] : giro === 90 ? [[0, -h], [a + w, -h], [a + w, h + dopo]] : [[0, -h], [X, -h], [X, largo], [a - dopo, largo]];
  const sx = !giro ? [[0, h], [lungo, h]] : giro === 90 ? [[0, h], [a, h], [a, h + dopo]] : [[0, h], ...pozzo, [a - dopo, h + 2 * ri]];
  // il ventaglio: i gradini girano da a - e1 ad a + curva + e2, con e1 ed e2 di tante pedate quante ne servono perché all'interno ne restino 10 cm, se ci stanno
  const gira = giro * Math.PI / 180;
  let e1 = 0, e2 = 0, k = 1, Z = curva;   // k: quanto si stringe la pedata interna a metà della svolta
  for (let n = 1; svolta && !ripiano && n < 40; n++) {
    [e1, e2] = giro === 180 ? [Math.min(n * p, a, dopo), Math.min(n * p, a, dopo)] : [Math.min(n * p, a), Math.min(n * p, dopo)]; Z = curva + e1 + e2; k = 1.5 * (1 - (ri * gira + e1 + e2) / Z);
    if (p * (1 - k) >= 0.1 || n * p >= (giro === 180 ? Math.min(a, dopo) : Math.max(a, dopo))) break;
  }
  // dentro(s): a che punto del bordo interno, percorso a partire dall'inizio, sta il gradino che passa per s
  const dentro = s => { const x = s - a + e1; if (x <= 0 || !giro) return s; if (x >= Z) return a + ri * gira + (s - a - curva);
    return a - e1 + (k < 1 ? x - k * (2 * x * x / Z - 4 * x * x * x / (3 * Z * Z)) : x * (ri * gira + e1 + e2) / Z); };
  const interno = t => (t <= a || !giro ? [t, h] : t < a + ri * gira ? pPolare([a, R], ri, (t - a) / ri * 180 / Math.PI - 90) : pSomma([a + ri * Math.sin(gira), R - ri * Math.cos(gira)], pPer(su, t - a - ri * gira)));
  const bordo = s => {   // dal bordo interno, passando per la linea di passo, fino a quello esterno
    const { p: q } = passo(s), i = interno(dentro(s)), lontano = pSomma(q, pPer(pMeno(q, i), 100 * (w + R) / (pDist(q, i) || 1))), colpi = dx.slice(1).map((c, j) => segIncrocio(q, lontano, dx[j], c)).filter(Boolean);
    return [colpi.length ? colpi.reduce((x, c) => (pDist(q, c) < pDist(q, x) ? c : x)) : pSomma(q, pMeno(q, i)), i];
  };
  const giroIntero = [...dx, ...[...sx].reverse()], area = Math.abs(giroIntero.reduce((t, c, i) => { const d = giroIntero[(i + 1) % giroIntero.length]; return t + c[0] * d[1] - c[1] * d[0]; }, 0)) / 2;
  return { ...m, lungo, a, dopo, prima, passo, dx, sx, bordo, area, gradi: 0, dritti: [a - e1, a + curva + e2], interna: svolta && !ripiano ? p * (k < 1 ? 1 - k : (ri * gira + e1 + e2) / Z) : 0, spigoli: [...dx, ...(giro === 180 ? [sx[0], sx[1], sx[sx.length - 2], sx[sx.length - 1]] : sx)],
    alzate: Array.from({ length: N }, (_, i) => (ripiano && i >= prima ? (i - 1) * p + curva : i * p)), piane: svolta ? [[0, a - e1], [a + curva + e2, lungo]] : [[0, lungo]] };
}
// scaTratto(geo, da, a) -> la linea di passo fra due suoi punti
const scaTratto = (g, da, a) => { const n = g.giro || g.tonda ? Math.max(1, Math.ceil((a - da) / 0.04)) : 1, tutti = Array.from({ length: n + 1 }, (_, i) => g.passo(da + (a - da) * i / n));
  return tutti.filter((x, i) => i === 0 || i === n || Math.abs(x.g - tutti[i - 1].g) > 1e-9 || Math.abs(x.g - tutti[i + 1].g) > 1e-9).map(x => x.p); };
// scaTaglio(geo) -> { s, punti }: la linea di taglio, a 45 gradi, dove la scala arriva a 1,20 m; resta nella prima rampa, se ci sta
function scaTaglio(g) {
  const h = g.R - g.ri, fin = g.tonda ? g.lungo : g.a, alto = SCA_TAGLIO / g.alzata * (g.lungo / (g.alzate.length - 1)), limite = fin - h - 0.05;
  const s = g.tonda ? Math.min(alto, g.lungo * 0.6) : limite >= h ? Math.max(h, Math.min(alto, limite)) : g.ripiano && g.dopo > 2 * h ? g.lungo - g.dopo + h : g.lungo / 2;
  const nellaSvolta = !g.tonda && s + h > g.a + 1e-9 && s - h < g.dritti[1] - 1e-9;
  const d = Math.min(g.tonda ? Math.min(h * 0.8, g.R * 0.5) : nellaSvolta ? 0.15 : h, s, g.lungo - s);
  return { s, d, punti: !g.tonda && s + d <= g.a + 1e-9 ? [[s - d, -h], [s + d, h]] : [g.bordo(s - d)[0], g.bordo(s + d)[1]] };
}
// scaSpezza(spezzata, p) -> [prima, dopo]: divisa nel punto che le sta più vicino
function scaSpezza(linea, p) {
  let k = 0;
  for (let i = 1; i + 1 < linea.length; i++) if (segDistanza(p, linea[i], linea[i + 1]) < segDistanza(p, linea[k], linea[k + 1]) - 1e-9) k = i;
  return [[...linea.slice(0, k + 1), p], [p, ...linea.slice(k + 1)]];
}
// scaFuori(a, b, riquadro) -> i pezzi del segmento che non stanno sotto una scritta
function scaFuori(a, b, zona) {
  if (!zona) return [[a, b]];
  const tagli = [a, ...zona.map((p, i) => segIncrocio(a, b, p, zona[(i + 1) % 4])).filter(Boolean), b].sort((x, y) => pDist(a, x) - pDist(a, y));
  return tagli.slice(1).map((x, i) => [tagli[i], x]).filter(([x, y]) => pDist(x, y) > 1e-6 && !poligonoContiene(zona, pMedio(x, y)));
}
// scaScritta(q, centro, gradi, testo, h) -> { prim, zona } la scritta, sempre leggibile, e il posto che occupa. q porta le misure della scala nel disegno
function scaScritta(centro, angolo, testo, h) {
  const a = aNorma(angolo) > 90.01 && aNorma(angolo) <= 270.01 ? aNorma(angolo + 180) : aNorma(angolo), l = carLargo(testo, h) / 2 + h * 0.4, in_ = (x, y) => pPolare(pPolare(centro, x, a), y, a + 90);
  return { prim: { p: 'testo', pos: in_(0, -h / 2), testo, h, angolo: a, all: 'centro' }, zona: [in_(-l, -h * 0.85), in_(l, -h * 0.85), in_(l, h * 0.85), in_(-l, h * 0.85)] };
}
// la punta e il cerchietto sulla linea di salita, in millimetri di carta
const scaPunta = (fine, angolo, mm) => ({ p: 'linea', punti: [pPolare(fine, 2.6 * mm, angolo + 160), fine, pPolare(fine, 2.6 * mm, angolo - 160)] });

const scaCm = n => misura(n * 100);
function scaPrimitive(o, doc) {
  const scala = doc && doc.scala > 0 ? doc.scala : 100, livello = libLivello(scala), mm = scala / 1000, g = scaGeo(o), dx = o.svolta === 'dx', u = pPolare([0, 0], 1, o.angolo), q0 = edilLocale(o.pos, u, [-u[1], u[0]]);
  const q = ([x, y]) => q0(x, dx ? -y : y), prim = [], linea = (punti, sopra) => { if (punti.length > 1) prim.push({ p: 'linea', punti: punti.map(q), ...(sopra ? { tipoLinea: 'tratteggiata', tenue: true } : {}) }); };
  const primo = g.bordo(0), ultimo = g.bordo(g.lungo);
  if (livello >= 500) { linea(primo); linea(g.dx); linea(g.sx); linea(ultimo); return prim; }
  const taglio = livello <= 100 && o.piano !== 'arrivo' ? scaTaglio(g) : null, sopra = !!taglio && o.piano === 'partenza';   // sopra: ciò che sta oltre il taglio si vede tratteggiato
  // la scritta: lungo il tratto dritto più lungo, lontano dal taglio; se non ci sta, davanti alla prima alzata, o sotto la chiocciola
  let scritta = null;
  if (livello <= 50) {
    const h = 2 * mm, testo = g.alzate.length + ' x ' + scaCm(g.alzata) + ' / ' + scaCm(o.pedata), serve = carLargo(testo, h) + 2 * h, liberi = g.piane.flatMap(([a, b]) => (taglio && taglio.s > a && taglio.s < b ? [[a, taglio.s - taglio.d], [taglio.s + taglio.d, b]] : [[a, b]]));
    const [a, b] = liberi.reduce((x, y) => (y[1] - y[0] > x[1] - x[0] ? y : x), [0, 0]), mezzo = g.passo((a + b) / 2), verso = o.angolo + (dx ? -mezzo.g : mezzo.g);
    if (b - a >= serve && o.larghezza / 2 > 2.2 * h) scritta = scaScritta(q(pPolare(mezzo.p, o.larghezza / 4, mezzo.g + 90)), verso, testo, h);
    else scritta = g.tonda ? scaScritta([o.pos[0], o.pos[1] - g.ri - o.larghezza - 1.6 * h], 0, testo, h) : scaScritta(q([-1.6 * h, 0]), o.angolo + 90, testo, h);
  }
  const alzata = (a, b, oltre) => { for (const [x, y] of scaFuori(q(a), q(b), scritta && scritta.zona)) prim.push({ p: 'linea', punti: [x, y], ...(oltre ? { tipoLinea: 'tratteggiata', tenue: true } : {}) }); };
  // i gradini. Oltre un giro intero la chiocciola si copre da sola: di sotto si vede il primo giro, dall'arrivo l'ultimo
  const perMetro = g.tonda ? g.gradi / g.lungo : 0;
  g.alzate.forEach((s, i) => {
    const capo = i === 0 || i === g.alzate.length - 1;
    if (!capo && g.gradi > 360 && (o.piano === 'arrivo' && livello <= 100 ? (g.lungo - s) * perMetro >= 360 : s * perMetro >= 360)) return;
    const [a, b] = g.bordo(s), x = sopra && Math.abs(s - taglio.s) < taglio.d ? segIncrocio(a, b, ...taglio.punti) : null;
    if (x && pDist(a, x) > 1e-6 && pDist(b, x) > 1e-6) { alzata(a, x, true); alzata(x, b, false); } else alzata(a, b, sopra && s > taglio.s + 1e-9);
  });
  // i bordi e la linea di salita
  if (sopra) for (const [lato, p] of [[g.dx, taglio.punti[0]], [g.sx, taglio.punti[1]]]) scaSpezza(lato, p).forEach((pezzo, i) => linea(pezzo, i === 1)); else { linea(g.dx); linea(g.sx); }
  if (sopra) { linea(scaTratto(g, 0, taglio.s)); linea(scaTratto(g, taglio.s, g.lungo), true); } else linea(scaTratto(g, 0, g.lungo));
  const fine = g.passo(g.lungo);
  prim.push(scaPunta(q(fine.p), o.angolo + (dx ? -fine.g : fine.g), mm));
  if (livello <= 100) prim.push({ p: 'cerchio', c: q(g.passo(0).p), r: 0.7 * mm });
  if (taglio) {   // la linea di taglio, con la sua spezzatura in mezzo
    const [a, b] = taglio.punti, d = pPer(pMeno(b, a), 1 / (pDist(a, b) || 1)), k = Math.min(1.2 * mm, pDist(a, b) / 9), m = pMedio(a, b), in_ = (x, y) => [m[0] + d[0] * x - d[1] * y, m[1] + d[1] * x + d[0] * y];
    linea([a, in_(-k, 0), in_(-k / 2, 1.4 * k), in_(k / 2, -1.4 * k), in_(k, 0), b]);
  }
  if (scritta) prim.push(scritta.prim);
  return prim;
}
tipoOggetto({
  nome: 'scala', titolo: 'Scala a gradini',
  campi: {
    pos: { tipo: 'punto', titolo: 'Partenza' }, angolo: { tipo: 'angolo', titolo: 'Direzione', predefinito: 0 }, forma: { tipo: 'scelta', titolo: 'Forma', valori: SCA_FORME, predefinito: 'dritta' },
    larghezza: { tipo: 'lunghezza', titolo: 'Larghezza', predefinito: 1 }, altezza: { tipo: 'verticale', titolo: 'Dislivello', predefinito: 3 }, alzate: { tipo: 'numero', titolo: 'Alzate', predefinito: 18 }, pedata: { tipo: 'lunghezza', titolo: 'Pedata', predefinito: 0.3 },
    prima: { tipo: 'numero', titolo: 'Alzate prima della svolta', facoltativo: true, se: o => !['dritta', 'chiocciola'].includes(o.forma) },
    pozzo: { tipo: 'lunghezza', titolo: 'Pozzo', facoltativo: true, se: o => ['u', 'u-ventaglio', 'chiocciola'].includes(o.forma) },
    svolta: { tipo: 'scelta', titolo: 'Svolta', valori: ['sx', 'dx'], predefinito: 'sx', se: o => !['dritta', 'pianerottolo'].includes(o.forma) },
    piano: { tipo: 'scelta', titolo: 'Piano', valori: SCA_PIANI, predefinito: 'partenza' }
  },
  dipende: ['scala'], tocca: 'modello', primitive: scaPrimitive,
  misure: o => { const g = scaGeo(o); return [{ titolo: 'Linea di passo', valore: g.lungo, unita: 'm' }, { titolo: 'Alzata', valore: scaCm(g.alzata) + ' cm', unita: '' }, { titolo: 'Pedata', valore: scaCm(o.pedata) + ' cm', unita: '' }, ...(g.interna ? [{ titolo: 'Pedata sul bordo interno', valore: scaCm(g.interna) + ' cm', unita: '' }] : []),
    { titolo: 'Due alzate più una pedata', valore: scaCm(g.somma) + ' cm', unita: '' }, { titolo: 'Superficie', valore: g.area, unita: 'm²' }]; },
  agganci: o => {
    const g = scaGeo(o), u = pPolare([0, 0], 1, o.angolo), q0 = edilLocale(o.pos, u, [-u[1], u[0]]), q = ([x, y]) => q0(x, o.svolta === 'dx' ? -y : y), estremo = p => ({ tipo: 'estremo', p: q(p) });
    return [{ tipo: 'inserimento', p: q(g.passo(0).p) }, estremo(g.passo(g.lungo).p), ...(g.tonda ? [{ tipo: 'centro', p: o.pos }, ...[...g.bordo(0), ...g.bordo(g.lungo)].map(estremo)] : g.spigoli.map(estremo))];
  },
  dopoSpecchio: o => ({ svolta: o.svolta === 'dx' ? 'sx' : 'dx' })
});

// ---------- rampe ----------
// scaRampa(rampa) -> { altezza, ripiani, bordi }: il dislivello, quanti ripiani ci stanno davvero, e dove cominciano e finiscono
function scaRampa(o) {
  const r = o.ripiano || 1.5, chiesti = Math.max(0, Math.min(50, Math.round(o.ripiani || 0))), ripiani = chiesti * r < o.lunghezza ? chiesti : 0, tratto = (o.lunghezza - ripiani * r) / (ripiani + 1);
  return { ripiani, tratto, altezza: tratto * (ripiani + 1) * o.pendenza / 100, bordi: Array.from({ length: ripiani }, (_, i) => tratto * (i + 1) + r * i).flatMap(x => [x, x + r]) };
}
function scaRampaPrimitive(o, doc) {
  const scala = doc && doc.scala > 0 ? doc.scala : 100, livello = libLivello(scala), mm = scala / 1000, u = pPolare([0, 0], 1, o.angolo), q = edilLocale(o.pos, u, [-u[1], u[0]]), g = scaRampa(o), L = o.lunghezza, h = o.larghezza / 2;
  const prim = [edilRett(q, 0, -h, L, h)];
  if (livello >= 500) return prim;
  let zona = null, scritta = null;
  if (livello <= 100) {
    const alta = 2 * mm, testo = misura(o.pendenza) + ' %, ' + misura(g.altezza) + ' m', dentro = carLargo(testo, alta) + 2 * alta <= L && h > 2.2 * alta;
    ({ prim: scritta, zona } = scaScritta(dentro ? q(L / 2, h / 2) : q(-1.6 * alta, 0), dentro ? o.angolo : o.angolo + 90, testo, alta));
  }
  for (const x of g.bordi) for (const punti of scaFuori(q(x, -h), q(x, h), zona)) prim.push({ p: 'linea', punti });
  prim.push({ p: 'linea', punti: [q(0, 0), q(L, 0)] }, scaPunta(q(L, 0), o.angolo, mm));
  if (scritta) prim.push({ p: 'cerchio', c: q(0, 0), r: 0.7 * mm }, scritta);
  return prim;
}
tipoOggetto({
  nome: 'rampa', titolo: 'Rampa',
  campi: {
    pos: { tipo: 'punto', titolo: 'Partenza' }, angolo: { tipo: 'angolo', titolo: 'Direzione', predefinito: 0 }, larghezza: { tipo: 'lunghezza', titolo: 'Larghezza', predefinito: 1.5 }, lunghezza: { tipo: 'lunghezza', titolo: 'Lunghezza' },
    pendenza: { tipo: 'numero', titolo: 'Pendenza %', predefinito: 8 }, ripiani: { tipo: 'numero', titolo: 'Ripiani', predefinito: 0 }, ripiano: { tipo: 'lunghezza', titolo: 'Lunghezza di un ripiano', facoltativo: true, se: o => o.ripiani > 0 }
  },
  dipende: ['scala'], tocca: 'modello', primitive: scaRampaPrimitive,
  misure: o => [{ titolo: 'Dislivello', valore: scaRampa(o).altezza, unita: 'm' }, { titolo: 'Superficie', valore: o.lunghezza * o.larghezza, unita: 'm²' }],
  agganci: o => { const u = pPolare([0, 0], 1, o.angolo), q = edilLocale(o.pos, u, [-u[1], u[0]]), h = o.larghezza / 2;
    return [{ tipo: 'inserimento', p: o.pos }, { tipo: 'estremo', p: q(o.lunghezza, 0) }, ...[0, ...scaRampa(o).bordi, o.lunghezza].flatMap(x => [-h, h].map(y => ({ tipo: 'estremo', p: q(x, y) })))]; }
});
