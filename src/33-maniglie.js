// MANIGLIE: i punti di un oggetto selezionato che si prendono e si trascinano. Motore, senza pagina: si prova con node (prove/maniglie.test.mjs).
// Una maniglia sa che cosa diventa il suo oggetto quando la si porta in un altro punto; chi scrive nel disegno è il comando MANIGLIA (63-maniglie.js).
//   manDi(doc, oggetto, braccio) -> [{ nome, titolo, p, muovi(q), perno, lato(q), aggiungi(q), togli() }]
//     nome       'da', 'a', 'medio', 'centro', 'pos', 'vertice-2', 'lato-0', 'angolo'...
//     p          dove sta adesso
//     muovi      i campi nuovi dell'oggetto con la maniglia in q (solo quelli che cambiano: gli altri restano come sono)
//     perno      solo per la rotazione: il punto intorno a cui si gira
//     lato       solo per il punto medio di una spezzata: i campi con quel lato spostato e il resto fermo
//     aggiungi   per vertici e punti medi di una spezzata: i campi con un vertice in più in q
//     togli      per i vertici: i campi senza quel vertice
//   braccio: a che distanza dal perno sta la maniglia di rotazione, in metri; chi disegna la calcola dallo zoom. Con zero non c'è.
// Un tipo che qui non ha un caso suo ha una maniglia per ogni campo punto e per ogni vertice.

const MAN_TOLL = 1e-4;   // un decimo di millimetro: due maniglie più vicine di così sono lo stesso punto

// Ellissi, rette e gli altri tipi del modulo dichiarano da soli i loro punti: gli agganci non devono cercarne altri nei tratti con cui si disegnano.
if (typeof AGG_SEMPLICI !== 'undefined' && Array.isArray(AGG_SEMPLICI)) AGG_SEMPLICI.push(...['paragrafo', 'direttrice', 'ellisse', 'punto', 'retta'].filter(t => !AGG_SEMPLICI.includes(t)));

// manSpostato(doc, oggetto, da, q) -> i campi dell'oggetto portato via tutto intero, da un punto a un altro
const manSpostato = (doc, o, da, q) => {
  const nuovo = oggettoTrasformato(doc, o, matTrasla(q[0] - da[0], q[1] - da[1]));
  return Object.fromEntries(Object.entries(TIPI[o.tipo].campi).filter(([k, campo]) => o[k] !== undefined && (campo.tipo === 'punto' || campo.tipo === 'punti')).map(([k]) => [k, nuovo[k]]));
};
const manNiente = testo => { throw erroreUtente(testo); };

// Le maniglie di una spezzata: un vertice per punto e il medio di ogni lato. campo è il nome dei punti; minimo, quanti ne devono restare.
function manSpezzata(doc, o, campo, chiusa, minimo) {
  const punti = o[campo], n = punti.length, con = fai => { const nuovi = punti.slice(); fai(nuovi); return { [campo]: nuovi }; };
  const vertici = punti.map((p, i) => ({ nome: 'vertice-' + i, titolo: 'Vertice', p, muovi: q => con(v => { v[i] = q; }),
    aggiungi: q => con(v => v.splice(i === 0 && !chiusa ? 0 : i + 1, 0, q)),
    togli: () => (n <= minimo ? manNiente('Vertice: ' + modTitolo(o) + ' deve avere almeno ' + conta(minimo, 'vertice', 'vertici')) : con(v => v.splice(i, 1))) }));
  const lati = [];
  for (let i = 0; i < (chiusa ? n : n - 1); i++) {
    const j = (i + 1) % n, p = pMedio(punti[i], punti[j]);
    lati.push({ nome: 'lato-' + i, titolo: 'Punto medio', p, muovi: q => manSpostato(doc, o, p, q), aggiungi: q => con(v => v.splice(i + 1, 0, q)),
      lato: q => con(v => { const d = pMeno(q, p); v[i] = pSomma(v[i], d); v[j] = pSomma(v[j], d); }) });
  }
  return [...vertici, ...lati];
}

// Porte e finestre scorrono lungo il loro muro, senza uscirne; senza muro si spostano libere. Dall'altro capo si cambia la larghezza.
function manApertura(doc, o) {
  const [a, b] = edilEstremi(o), m = edilOspite(doc, o).muro, sposta = p => q => {
    if (!m) return manSpostato(doc, o, p, q);
    const [sa, sb] = [a, b].map(x => edilLungo(m, x)[0]), passo = edilLungo(m, q)[0] - edilLungo(m, p)[0];
    return { pos: pSomma(a, pPer(m.dir, Math.max(-Math.min(sa, sb), Math.min(m.L - Math.max(sa, sb), passo)))) };
  };
  const allarga = q => {
    const u = disVersore(a, b), largo = disScalare(pMeno(q, a), u), sa = m ? edilLungo(m, a)[0] : 0, resto = m ? (disScalare(u, m.dir) > 0 ? m.L - sa : sa) : Infinity;
    if (!(largo > 0.05)) manNiente(TIPI[o.tipo].titolo + ': la larghezza deve restare maggiore di 5 cm');
    return { larghezza: Math.min(largo, resto) };
  };
  return [{ nome: 'pos', titolo: 'Posizione', p: a, muovi: sposta(a) }, { nome: 'larghezza', titolo: 'Larghezza', p: b, muovi: allarga }, { nome: 'medio', titolo: 'Punto medio', p: pMedio(a, b), muovi: sposta(pMedio(a, b)) }];
}

function manDi(doc, o, braccio = 0) {
  const tipo = TIPI[o.tipo];
  if (!tipo) return [];
  const tutto = (nome, titolo, p) => ({ nome, titolo, p, muovi: q => manSpostato(doc, o, p, q) });
  const campo = (nome, titolo) => ({ nome, titolo, p: o[nome], muovi: q => ({ [nome]: q }) });
  const raggio = p => ({ nome: 'raggio', titolo: 'Raggio', p, muovi: q => (pDist(o.centro, q) > MAN_TOLL ? { raggio: pDist(o.centro, q) } : manNiente('Il raggio deve essere maggiore di zero')) });
  const gira = perno => (braccio > 0 ? [{ nome: 'angolo', titolo: 'Rotazione', p: pPolare(perno, braccio, o.angolo), perno, muovi: q => ({ angolo: pUguali(perno, q) ? o.angolo : pAngolo(perno, q) }) }] : []);
  const edili = edilManiglie(doc, o, { tutto, campo, gira });   // muri curvi, aperture nei muri curvi, pilastri
  if (edili) return edili;
  switch (o.tipo) {
    case 'linea': case 'muro': return [campo('da', 'Estremo'), campo('a', 'Estremo'), tutto('medio', 'Punto medio', pMedio(o.da, o.a))];
    case 'polilinea': return manSpezzata(doc, o, 'punti', o.chiusa, o.chiusa ? 3 : 2);
    case 'tratteggio': return manSpezzata(doc, o, 'contorno', true, 3);
    case 'direttrice': return manSpezzata(doc, o, 'punti', false, 2).filter(m => m.nome.startsWith('vertice'));
    case 'cerchio': return [tutto('centro', 'Centro', o.centro), ...[0, 90, 180, 270].map(a => raggio(pPolare(o.centro, o.raggio, a)))];
    case 'arco': {
      // un estremo o il punto di mezzo si spostano, gli altri due restano: l'arco passa ancora per tre punti
      const inizio = pPolare(o.centro, o.raggio, o.da), fine = pPolare(o.centro, o.raggio, o.a), mezzo = pPolare(o.centro, o.raggio, o.da + arcoAmpiezza(o.da, o.a) / 2);
      const per = (...tre) => disArcoTrePunti(...tre) || manNiente('Arco: i tre punti sono in fila');
      return [tutto('centro', 'Centro', o.centro), { nome: 'da', titolo: 'Estremo', p: inizio, muovi: q => per(q, mezzo, fine) }, { nome: 'a', titolo: 'Estremo', p: fine, muovi: q => per(inizio, mezzo, q) },
        { nome: 'medio', titolo: 'Punto di mezzo', p: mezzo, muovi: q => per(inizio, q, fine) }];
    }
    case 'ellisse': return [tutto('centro', 'Centro', o.centro), ...[0, 90, 180, 270].map(g => {
      const quale = g % 180 ? 'semiasse2' : 'semiasse1', p = disEllissePunto(o, g), u = disVersore(o.centro, p);
      return { nome: quale, titolo: 'Semiasse', p, muovi: q => { const lungo = Math.abs(disScalare(pMeno(q, o.centro), u)); return lungo > MAN_TOLL ? { [quale]: lungo } : manNiente('Il semiasse deve essere maggiore di zero'); } };
    }), ...gira(o.centro)];
    case 'quota': { const g = disQuotaGeometria(o); return [campo('da', 'Punto misurato'), campo('a', 'Punto misurato'), ...[g.q1, g.q2].map(p => ({ nome: 'linea', titolo: 'Linea di quota', p, muovi: q => ({ linea: q }) }))]; }
    case 'porta': case 'finestra': return manApertura(doc, o);
    case 'testo': case 'paragrafo': case 'inserimento': case 'retta': return [tutto('pos', o.tipo === 'inserimento' ? 'Punto di inserimento' : 'Posizione', o.pos), ...gira(o.pos)];
  }
  return Object.entries(tipo.campi).flatMap(([k, c]) => (c.tipo === 'punto' && ePunto(o[k]) ? [campo(k, c.titolo || k)] : c.tipo === 'punti' && Array.isArray(o[k]) ? manSpezzata(doc, o, k, true, 3).filter(m => m.nome.startsWith('vertice')) : []));
}

// manVicina(doc, ids, punto, tolleranza, braccio) -> { id, m }: la maniglia più vicina al punto fra quelle degli oggetti dati, o null.
// A pari distanza vince la prima: un estremo prima di un punto medio, e la rotazione per ultima.
function manVicina(doc, ids, p, tolleranza, braccio = 0) {
  let scelta = null, minima = tolleranza;
  for (const id of ids) {
    const o = docOggetto(doc, id);
    if (o) for (const m of manDi(doc, o, braccio)) { const d = pDist(m.p, p); if (d < minima - 1e-9 || (!scelta && d <= minima)) { minima = d; scelta = { id, m }; } }
  }
  return scelta;
}

// manCambi(doc, ids, da, a, modo) -> [{ id, campi }]: che cosa cambia portando in "a" la maniglia che sta in "da".
// Se più oggetti scelti hanno una maniglia nello stesso punto si muovono insieme: due muri che si toccano restano uniti.
//   modo   'maniglia' il caso normale;  'lato' sposta il lato di una spezzata;  'aggiungi' e 'togli' un vertice;
//          'ruota' gira gli oggetti che hanno il perno in "da", perché guardino verso "a"
const MAN_ASSENTE = { maniglia: 'in quel punto gli oggetti scelti non hanno una maniglia', lato: 'in quel punto non c\'è il medio di un lato', aggiungi: 'in quel punto non si può aggiungere un vertice',
  togli: 'in quel punto non c\'è un vertice da togliere', ruota: 'in quel punto non c\'è un oggetto che ruota' };
function manCambi(doc, ids, da, a, modo = 'maniglia') {
  const cambi = [], ruota = modo === 'ruota';
  if (modo !== 'togli' && !ePunto(a)) manNiente('Maniglia: manca il punto di arrivo');
  for (const id of ids) {
    const o = docOggetto(doc, id);
    if (!o || !TIPI[o.tipo]) continue;
    const m = manDi(doc, o, ruota ? 1 : 0).find(x => (ruota ? !!x.perno && pUguali(x.perno, da, MAN_TOLL) : pUguali(x.p, da, MAN_TOLL)) && (modo === 'maniglia' || ruota || x[modo]));
    if (!m) continue;
    const campi = modo === 'maniglia' || ruota ? m.muovi(a) : m[modo](a), dopo = { ...o, ...campi };
    if (ePunto(dopo.da) && ePunto(dopo.a) && pUguali(dopo.da, dopo.a, MOD_FINE)) manNiente(TIPI[o.tipo].titolo + ': i due estremi non possono coincidere');
    cambi.push({ id, campi });
  }
  if (!cambi.length) manNiente('Maniglia: ' + MAN_ASSENTE[modo]);
  return cambi;
}

// manVertice(doc, oggetto, 'aggiungi' | 'togli', punto) -> i campi della spezzata con un vertice in più, sul lato più vicino al punto,
// oppure senza il vertice più vicino al punto
function manVertice(doc, o, azione, p) {
  const campo = o.tipo === 'tratteggio' ? 'contorno' : 'punti', chiusa = o.tipo === 'tratteggio' || !!o.chiusa;
  if (!['polilinea', 'tratteggio', 'direttrice'].includes(o.tipo)) manNiente('Vertice vale per polilinee, tratteggi e direttrici: ' + modTitolo(o) + ' non ha vertici da aggiungere o togliere');
  const tutte = manSpezzata(doc, o, campo, chiusa, chiusa ? 3 : 2), vicina = (prefisso, distanza) => tutte.filter(m => m.nome.startsWith(prefisso)).sort((x, y) => distanza(x) - distanza(y))[0];
  if (azione === 'togli') return vicina('vertice', m => pDist(m.p, p)).togli();
  if (o[campo].some(v => pUguali(v, p, MAN_TOLL))) manNiente('Vertice: in quel punto ce n\'è già uno');
  return vicina('lato', m => { const i = Number(m.nome.slice(5)); return segDistanza(p, o[campo][i], o[campo][(i + 1) % o[campo].length]); }).aggiungi(p);
}
