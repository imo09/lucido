// TIPI DI OGGETTO AGGIUNTI AL DISEGNO: paragrafo, direttrice, ellisse, punto, retta di costruzione. Motore, senza pagina: si prova con node
// (prove/maniglie-comandi.test.mjs). La forma dei dati è in docs/contratti.md, sezione C2; i comandi che li creano in 62-disegno-tipi.js.
// Nei file DXF e DWG, in SVG e in stampa escono con le loro primitive: nessuno di questi tipi ha un convertitore suo.

const DIS_LATI_ELLISSE = 96;    // in quanti tratti si disegna un'ellisse: a 4 m di diametro lo scarto dal vero è di un millimetro
const DIS_MARGINE_RETTA = 0.15; // quanto una retta di costruzione sporge dal resto del disegno, in parti della sua diagonale

// disRighe('Prima\nSeconda') -> ['Prima', 'Seconda']: le righe di un testo, qualunque sia il modo in cui vanno a capo
const disRighe = testo => String(testo).split(/\r\n|\r|\n/);
// disParagrafo(pos, testo, altezza, interlinea, angolo, all) -> una primitiva di testo per ogni riga non vuota
function disParagrafo(pos, testo, altezza, interlinea, angolo, all) {
  const giu = pPolare([0, 0], altezza * interlinea, angolo - 90);
  return disRighe(testo).map((riga, i) => ({ p: 'testo', pos: pSomma(pos, pPer(giu, i)), testo: riga, h: altezza, angolo, all })).filter(x => x.testo.trim());
}

tipoOggetto({
  nome: 'paragrafo', titolo: 'Testo su più righe', plurale: 'testi su più righe',
  campi: { pos: { tipo: 'punto', titolo: 'Posizione' }, testo: { tipo: 'testo', titolo: 'Testo' }, altezza: { tipo: 'lunghezza', titolo: 'Altezza', predefinito: 0.2 }, altezzaCarta: CAMPO_CARTA,
    interlinea: { tipo: 'numero', titolo: 'Interlinea', predefinito: 1.6 }, angolo: { tipo: 'angolo', titolo: 'Angolo', predefinito: 0 },
    all: { tipo: 'scelta', titolo: 'Allineamento', valori: ['sx', 'centro', 'dx'], predefinito: 'sx' } },
  dipende: ['scala', 'caratteri'], primitive: (o, doc) => disParagrafo(o.pos, o.testo, altezzaVera(o, doc), o.interlinea, o.angolo, o.all),
  agganci: o => [{ tipo: 'inserimento', p: o.pos }],
  dopoSpecchio: o => ({ angolo: aNorma(o.angolo + 180), all: { sx: 'dx', dx: 'sx', centro: 'centro' }[o.all] })   // come il testo di una riga: resta leggibile
});

// La nota di una direttrice sta oltre l'ultimo punto, dalla parte verso cui va l'ultimo tratto, su un trattino orizzontale.
// Con più righe la prima è all'altezza del trattino e le altre scendono.
function disDirettricePrimitive(o, doc) {
  const punti = o.punti, ultimo = punti[punti.length - 1], penultimo = punti[punti.length - 2] || ultimo, verso = ultimo[0] < penultimo[0] - 1e-9 ? -1 : 1, h = altezzaVera(o, doc);
  const gomito = pSomma(ultimo, [verso * h, 0]), prim = [{ p: 'linea', punti: [...punti, gomito] }];
  if (o.punta === 'punto') prim.push({ p: 'linea', chiusa: true, riempi: 'pieno', punti: arcoSpezzata(punti[0], h * 0.2, 0, 360, 30).slice(0, -1) });
  else if (o.punta === 'freccia' && punti.length > 1) {
    const a = pAngolo(punti[0], punti[1]);
    prim.push({ p: 'linea', chiusa: true, riempi: 'pieno', punti: [punti[0], pPolare(punti[0], h * 1.1, a - 11), pPolare(punti[0], h * 1.1, a + 11)] });
  }
  return [...prim, ...disParagrafo(pSomma(gomito, [verso * h * 0.4, -h / 2]), o.testo, h, 1.6, 0, verso < 0 ? 'dx' : 'sx')];
}
tipoOggetto({
  nome: 'direttrice', titolo: 'Direttrice', plurale: 'direttrici',
  campi: { punti: { tipo: 'punti', titolo: 'Punti' }, testo: { tipo: 'testo', titolo: 'Nota' }, altezza: { tipo: 'lunghezza', titolo: 'Altezza', predefinito: 0.15 }, altezzaCarta: CAMPO_CARTA,
    punta: { tipo: 'scelta', titolo: 'Punta', valori: ['freccia', 'punto', 'nessuna'], predefinito: 'freccia' } },
  dipende: ['scala', 'caratteri'], primitive: disDirettricePrimitive,
  agganci: o => o.punti.map(p => ({ tipo: 'estremo', p }))
});

// disEllissePunto(ellisse, 90) -> il punto a quell'angolo di giro (0 = fine del primo semiasse, 90 = fine del secondo)
function disEllissePunto(o, giro) {
  const g = giro * Math.PI / 180, x = o.semiasse1 * Math.cos(g), y = o.semiasse2 * Math.sin(g), a = o.angolo * Math.PI / 180;
  return [o.centro[0] + x * Math.cos(a) - y * Math.sin(a), o.centro[1] + x * Math.sin(a) + y * Math.cos(a)];
}
tipoOggetto({
  nome: 'ellisse', titolo: 'Ellisse',
  campi: { centro: { tipo: 'punto', titolo: 'Centro' }, semiasse1: { tipo: 'lunghezza', titolo: 'Primo semiasse' }, semiasse2: { tipo: 'lunghezza', titolo: 'Secondo semiasse' },
    angolo: { tipo: 'angolo', titolo: 'Angolo', predefinito: 0 } },
  dipende: [], primitive: o => [{ p: 'linea', chiusa: true, punti: Array.from({ length: DIS_LATI_ELLISSE }, (_, i) => disEllissePunto(o, i * 360 / DIS_LATI_ELLISSE)) }],
  misure: o => {
    const a = o.semiasse1, b = o.semiasse2, h = ((a - b) / (a + b)) ** 2;   // perimetro: formula di Ramanujan
    return [{ titolo: 'Area', valore: Math.PI * a * b, unita: 'm²' }, { titolo: 'Perimetro', valore: Math.PI * (a + b) * (1 + 3 * h / (10 + Math.sqrt(4 - 3 * h))), unita: 'm' }];
  },
  agganci: o => [{ tipo: 'centro', p: o.centro }, ...[0, 90, 180, 270].map(g => ({ tipo: 'quadrante', p: disEllissePunto(o, g) }))]
});

tipoOggetto({
  nome: 'punto', titolo: 'Punto',
  campi: { pos: { tipo: 'punto', titolo: 'Posizione' }, segno: { tipo: 'lunghezza', titolo: 'Segno', predefinito: 0.1 } },
  dipende: [], primitive: o => [45, 135].map(a => ({ p: 'linea', punti: [pPolare(o.pos, o.segno / 2, a), pPolare(o.pos, o.segno / 2, a + 180)] })),
  agganci: o => [{ tipo: 'inserimento', p: o.pos }]
});

// ---------- retta di costruzione ----------
// Una retta non ha fine, ma il disegno sì: si disegna lunga quanto tutto il resto (le altre rette non contano) più un margine.
// Così passa per ogni parte del disegno e lo zoom alle estensioni resta quello del disegno. Dentro un blocco è lunga 10 m.
const DIS_CAMPI_RETTA = new WeakMap();
function disCampoRetta(doc) {
  const rev = docRevisione(doc), fatto = DIS_CAMPI_RETTA.get(doc);
  if (fatto && fatto.rev === rev) return fatto.rq;
  let rq = rqVuoto();
  for (const o of doc.oggetti) if (o.tipo !== 'retta') { const suo = oggettoIngombro(doc, o); if (!rqEVuoto(suo)) rq = rqUnisci(rq, suo); }
  DIS_CAMPI_RETTA.set(doc, { rev, rq });
  return rq;
}
function disRettaPrimitive(o, doc, livello = 0) {
  const tratto = (da, a) => [{ p: 'linea', punti: [pPolare(o.pos, da, o.angolo), pPolare(o.pos, a, o.angolo)], tipoLinea: 'tratto-punto', tenue: true }];
  if (!doc || !Array.isArray(doc.oggetti) || livello > 0) return tratto(-5, 5);
  const campo = disCampoRetta(doc), qui = rqDaPunti([o.pos]), tutto = rqEVuoto(campo) ? qui : rqUnisci(campo, qui);
  const margine = Math.max(1, DIS_MARGINE_RETTA * Math.hypot(tutto.x2 - tutto.x1, tutto.y2 - tutto.y1)), u = pPolare([0, 0], 1, o.angolo), rq = rqAllarga(tutto, margine);
  let da = -Infinity, a = Infinity;   // il tratto di retta dentro il riquadro: pos ci sta sempre, quindi il tratto c'è
  for (const [p, v, min, max] of [[o.pos[0], u[0], rq.x1, rq.x2], [o.pos[1], u[1], rq.y1, rq.y2]]) {
    if (Math.abs(v) < 1e-9) continue;
    const [t1, t2] = [(min - p) / v, (max - p) / v].sort((x, y) => x - y);
    da = Math.max(da, t1); a = Math.min(a, t2);
  }
  return tratto(da, a);
}
tipoOggetto({
  nome: 'retta', titolo: 'Retta di costruzione', plurale: 'rette di costruzione',
  campi: { pos: { tipo: 'punto', titolo: 'Passa per' }, angolo: { tipo: 'angolo', titolo: 'Angolo', predefinito: 0 } },
  primitive: disRettaPrimitive,
  agganci: o => [{ tipo: 'inserimento', p: o.pos }]
});
