// PORTE, PORTEFINESTRE E PILASTRI: come si disegnano a ogni scala. Motore, senza pagina: si prova con node (prove/libreria-aperture.test.mjs).
// "anta" dice com'è fatta una porta. "pos" è il capo del vano da cui l'anta si muove, "verso" la parte del muro da cui sta quando è aperta:
//   battente     una, incernierata in pos              doppia       due battenti uguali, incernierati ai due capi
//   scorrevole   corre lungo la faccia del muro e, aperta, sta oltre pos      scomparsa    corre dentro il muro, oltre pos
//   nessuna      un vano senza serramento
// vetrata: true fa di una porta una portafinestra: le stesse ante con il vetro, e la soglia sulle due facce del muro. La scorrevole vetrata non
// esce dal vano: due ante affiancate, una dietro l'altra.
// Livelli di scala e loro definizione: 37-edilizia.js.

const EDIL_ANTE = ['battente', 'doppia', 'scorrevole', 'scomparsa', 'nessuna'];

// Un battente nel sistema locale q del vano: cardine in x, si apre verso "fuori" partendo da f; chiuso coprirebbe la luce nella direzione v (1 o -1)
function edilBattente(q, x, v, luce, f, livello, { telaio, vetrata, maniglia = true }) {
  const cardine = q(x, f), battuta = q(x + v * luce, f), punta = q(x, f + luce), prim = [];
  if (livello === 200) return [{ p: 'linea', punti: [cardine, q(x + v * luce * Math.SQRT1_2, f + luce * Math.SQRT1_2)] }];
  const a1 = pAngolo(cardine, punta), a2 = pAngolo(cardine, battuta), antiorario = Math.abs(aNorma(a2 - a1) - 90) < 1, s = telaio ? EDIL_TELAIO.anta : 0.04, spessa = x + v * s;
  if (livello <= 50) prim.push({ p: 'linea', chiusa: true, punti: [cardine, punta, q(spessa, f + luce), q(spessa, f)] });
  else prim.push({ p: 'linea', punti: [cardine, punta] });
  if (vetrata && livello <= 50) prim.push(...edilVetro((a, b) => q(x + v * b, f + a), 0, luce, 0, s, livello));
  prim.push({ p: 'arco', c: cardine, r: luce, da: antiorario ? a1 : a2, a: antiorario ? a2 : a1 });
  return { prim, dettagli: !telaio ? [] : [{ p: 'cerchio', c: cardine, r: 0.011 }, ...(maniglia ? edilManigliaPorta(q, x, v, f + luce - 0.07, s) : [])] };
}
// la maniglia sta a 7 cm dal bordo dell'anta, sulle sue due facce
const edilManigliaPorta = (q, x, v, m, s) => [[x, -v], [x + v * s, v]].flatMap(([y, w]) => [edilRett(q, y, m - 0.012, y + w * 0.045, m + 0.012), edilRett(q, y + w * 0.045, m + 0.012, y + w * 0.06, m - 0.11)]);
// il vetro dentro un'anta lunga da a1 ad a2 e spessa da b1 a b2: una linea in mezzo; da vicino i due montanti e il vetro doppio
function edilVetro(q, a1, a2, b1, b2, livello) {
  const b = (b1 + b2) / 2, linea = (x1, y1, x2, y2) => ({ p: 'linea', punti: [q(x1, y1), q(x2, y2)] });
  if (livello > 20) return [linea(a1, b, a2, b)];
  const m = 0.07, v = EDIL_TELAIO.vetro / 2;
  return [linea(a1 + m, b1, a1 + m, b2), linea(a2 - m, b1, a2 - m, b2), linea(a1 + m, b - v, a2 - m, b - v), linea(a1 + m, b + v, a2 - m, b + v)];
}
// un'anta che scorre, lunga da a1 ad a2 e spessa da b1 a b2: da 1:100 in su una linea
const edilAntaPiana = (q, a1, a2, b1, b2, livello, vetrata) => (livello >= 100 ? [{ p: 'linea', punti: [q(a1, (b1 + b2) / 2), q(a2, (b1 + b2) / 2)] }]
  : [edilRett(q, a1, b1, a2, b2), ...(vetrata ? edilVetro(q, a1, a2, b1, b2, livello) : [])]);

function edilPortaPrimitive(o, doc, scala = doc ? doc.scala : 100) {
  const ospite = edilOspite(doc, o), t = ospite.muro ? ospite.muro.t : 0, livello = libLivello(scala), L = o.larghezza;
  if (livello >= 500) return [];
  const u = pPolare([0, 0], 1, o.angolo), lungo = pPer(u, o.mano === 'dx' ? -1 : 1), n = pPer([-u[1], u[0]], o.verso < 0 ? -1 : 1);
  const q = edilLocale(o.pos, lungo, n), prim = [], anta = o.anta, vetrata = !!o.vetrata && anta !== 'nessuna';
  // le due facce del muro attraverso il vano: la soglia di una portafinestra, o un segno sottile dove non c'è un'anta che le copra
  if (vetrata && t > 0) prim.push({ p: 'linea', punti: [q(0, t / 2), q(L, t / 2)] }, { p: 'linea', punti: [q(0, -t / 2), q(L, -t / 2)] });
  else if (['nessuna', 'scorrevole', 'scomparsa'].includes(anta) || !ospite.dentro) {
    if (t > 0) prim.push({ p: 'linea', punti: [q(0, t / 2), q(L, t / 2)], tenue: true }, { p: 'linea', punti: [q(0, -t / 2), q(L, -t / 2)], tenue: true });
    else prim.push({ p: 'linea', punti: [q(0, 0), q(L, 0)], tenue: true });
  }
  const telaio = livello === 20 && t > 0, gioco = telaio ? EDIL_TELAIO.largo : 0, spessa = telaio ? EDIL_TELAIO.anta : 0.04, tratteggia = p => p.map(x => ({ ...x, tipoLinea: 'tratteggiata', tenue: true }));
  if (anta === 'battente' || anta === 'doppia') {
    const luce = (L - 2 * gioco) / (anta === 'doppia' ? 2 : 1), ante = [edilBattente(q, gioco, 1, luce, t / 2, livello, { telaio, vetrata }), ...(anta === 'doppia' ? [edilBattente(q, L - gioco, -1, luce, t / 2, livello, { telaio, vetrata, maniglia: false })] : [])];
    if (livello === 200) prim.push(...ante.flat());
    else { for (const a of ante) prim.push(...a.prim); if (telaio) prim.push(...edilTelaio(q, L, t)); for (const a of ante) prim.push(...a.dettagli); }
  } else if (anta === 'scorrevole' && vetrata) {
    const f = telaio ? 0.05 : 0, meta = L / 2, sopra = 0.03, piana = (a1, a2, b) => edilAntaPiana(q, a1, a2, b - spessa / 2, b + spessa / 2, livello, true);
    if (livello === 200) prim.push({ p: 'linea', punti: [q(0, 0), q(L, 0)] });
    else prim.push(...(telaio ? [edilRett(q, 0, -0.06, f, 0.06), edilRett(q, L - f, -0.06, L, 0.06)] : []), ...piana(f, meta + sopra, sopra), ...piana(meta - sopra, L - f, -sopra));
  } else if (anta === 'scorrevole') {
    const b = t / 2 + 0.02;   // aperta sta oltre pos, accostata al muro; il tratteggio dice dove arriva quando chiude
    prim.push(...edilAntaPiana(q, -L, 0, b, b + spessa, livello, false), ...tratteggia([{ p: 'linea', punti: [q(0, b + spessa / 2), q(L, b + spessa / 2)] }]));
    if (telaio) prim.push(...edilTelaio(q, L, t), { p: 'linea', punti: [q(-L - 0.05, b + spessa + 0.015), q(L + 0.05, b + spessa + 0.015)] });
  } else if (anta === 'scomparsa') {
    prim.push(...edilAntaPiana(q, gioco, L - gioco, -spessa / 2, spessa / 2, livello, vetrata));   // chiusa; il tratteggio è il posto che la aspetta nel muro
    if (livello <= 100) prim.push(...tratteggia([edilRett(q, -L, -0.035, 0, 0.035)]));
    if (telaio && !vetrata) prim.push(...edilTelaio(q, L, t));
  }
  return edilSegnala(prim, !!o.muro && !ospite.dentro);
}

// ---------- pilastri ----------
// edilPilastroPunti(pilastro) -> il suo contorno; un pilastro circolare è un poligono con la stessa area del cerchio
function edilPilastroPunti(o) {
  const { pos, larghezza: w, profondita: h, angolo } = o;
  if (o.forma === 'circolare') { const n = 48, t = 2 * Math.PI / n, r = w / 2 * Math.sqrt(t / Math.sin(t)); return Array.from({ length: n }, (_, i) => [pos[0] + r * Math.cos(t * i), pos[1] + r * Math.sin(t * i)]); }
  const u = pPolare([0, 0], 1, angolo), q = edilLocale(pos, u, [-u[1], u[0]]);
  return [q(-w / 2, -h / 2), q(w / 2, -h / 2), q(w / 2, h / 2), q(-w / 2, h / 2)];
}
// pieno da 1:200 in su, dove una campitura non si leggerebbe; prima campitura e contorno, come i muri
function edilPilastroPrimitive(o, doc, scala = doc ? doc.scala : 100) {
  const riempi = libLivello(scala) >= 200 ? 'pieno' : 'campitura', punti = edilPilastroPunti(o);
  if (o.forma !== 'circolare') return [{ p: 'linea', chiusa: true, riempi, punti }];
  return [{ p: 'linea', chiusa: true, riempi, tipoLinea: 'nessuna', punti }, { p: 'cerchio', c: o.pos, r: o.larghezza / 2 }];
}
// edilPilastriDentro(doc, contorno) -> { area, ids }: quanto spazio tolgono a un vano i pilastri visibili che ci stanno, del tutto o in parte
function edilPilastriDentro(doc, contorno, buono = o => lucidoUsabile(doc, o, true)) {
  const rq = rqDaPunti(contorno), ids = [];
  let area = 0;
  for (const x of edilQuadro(doc).pilastri) {
    if (!rqSiToccano(rq, x.rq) || !buono(x.o)) continue;
    let dentro = contorno;   // il contorno tagliato con ogni lato del pilastro, che è convesso e gira in senso antiorario
    x.poligono.forEach((a, i) => {
      const b = x.poligono[(i + 1) % x.poligono.length], sta = p => edilVettore(pMeno(b, a), pMeno(p, a)) >= 0, prima = dentro;
      dentro = prima.flatMap((p, j) => { const d = prima[(j + 1) % prima.length], taglio = sta(p) !== sta(d) ? segIncrocio(p, d, a, b, true) : null; return [...(sta(p) ? [p] : []), ...(taglio ? [taglio] : [])]; });
    });
    if (dentro.length < 3) continue;
    let doppia = 0;
    for (let i = 0; i < dentro.length; i++) doppia += edilVettore(pMeno(dentro[i], dentro[0]), pMeno(dentro[(i + 1) % dentro.length], dentro[0]));
    if (doppia / 2 > 1e-6) { area += doppia / 2; ids.push(x.id); }
  }
  return { area, ids };
}
tipoOggetto({
  nome: 'pilastro', titolo: 'Pilastro',
  campi: { pos: { tipo: 'punto', titolo: 'Centro' }, forma: { tipo: 'scelta', titolo: 'Forma', valori: ['rettangolare', 'circolare'], predefinito: 'rettangolare' }, larghezza: { tipo: 'lunghezza', titolo: 'Larghezza', predefinito: 0.3 },
    profondita: { tipo: 'lunghezza', titolo: 'Profondità', predefinito: 0.3 }, angolo: { tipo: 'angolo', titolo: 'Angolo', predefinito: 0 }, altezza: { tipo: 'verticale', titolo: 'Altezza', facoltativo: true },
    tipologia: { tipo: 'tipologia', titolo: 'Tipologia', facoltativo: true, mostra: (o, doc) => tplDetta(doc, o) } },
  dipende: ['scala'], tocca: 'muri', primitive: (o, doc) => edilPilastroPrimitive(o, doc),   // tocca: copre i bordi dei muri
  misure: o => [{ titolo: 'Area', valore: o.forma === 'circolare' ? Math.PI * o.larghezza * o.larghezza / 4 : o.larghezza * o.profondita, unita: 'm²' }],
  agganci: o => [{ tipo: 'centro', p: o.pos }, ...(o.forma === 'circolare' ? [0, 90, 180, 270].map(a => ({ tipo: 'quadrante', p: pPolare(o.pos, o.larghezza / 2, a) })) : edilPilastroPunti(o).flatMap((p, i, tutti) => [{ tipo: 'estremo', p }, { tipo: 'medio', p: pMedio(p, tutti[(i + 1) % 4]) }]))]
});

// edilNome(oggetto) -> come si chiama in un elenco o in una legenda: "Porta a due ante", "Portafinestra scorrevole", "Pilastro circolare"
function edilNome(o) {
  if (o.tipo === 'finestra') return 'Finestra';
  if (o.tipo === 'pilastro') return o.forma === 'circolare' ? 'Pilastro circolare' : 'Pilastro';
  if (o.anta === 'nessuna') return 'Vano';
  return (o.vetrata ? 'Portafinestra' : 'Porta') + ({ doppia: ' a due ante', scorrevole: ' scorrevole', scomparsa: ' a scomparsa' }[o.anta] || '');
}
