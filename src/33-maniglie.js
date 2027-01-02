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
//     parete     per un pezzo della libreria appoggiato a un muro: i campi con il pezzo contro il muro più vicino a q
//     curva      per il punto medio di un lato: i campi con quel lato fatto passare per q, curvo;  dritto()  solo per un lato curvo: lo raddrizza
//   braccio: a che distanza dal perno sta la maniglia di rotazione, in metri; chi disegna la calcola dallo zoom. Con zero non c'è.
// Un tipo che qui non ha un caso suo ha una maniglia per ogni campo punto e per ogni vertice.

const MAN_TOLL = 1e-4;   // un decimo di millimetro: due maniglie più vicine di così sono lo stesso punto

// Ellissi, rette e gli altri tipi del modulo dichiarano da soli i loro punti: gli agganci non devono cercarne altri nei tratti con cui si disegnano.
if (typeof AGG_SEMPLICI !== 'undefined' && Array.isArray(AGG_SEMPLICI)) AGG_SEMPLICI.push(...['paragrafo', 'direttrice', 'ellisse', 'punto', 'retta'].filter(t => !AGG_SEMPLICI.includes(t)));

// manSpostato(doc, oggetto, da, q) -> i campi dell'oggetto portato via tutto intero, da un punto a un altro
const manSpostato = (doc, o, da, q) => {
  const nuovo = oggettoTrasformato(doc, o, matTrasla(q[0] - da[0], q[1] - da[1]));
  return Object.fromEntries(Object.entries(TIPI[o.tipo].campi).filter(([k, campo]) => o[k] !== undefined && ['punto', 'punti', 'isole'].includes(campo.tipo)).map(([k]) => [k, nuovo[k]]));
};
const manNiente = testo => { throw erroreUtente(testo); };

// Le maniglie di una spezzata: un vertice per punto e il medio di ogni lato. campo è il nome dei punti; minimo, quanti ne devono restare.
// Con curva: true i lati possono essere archi (campo "archi", 21-geometria-archi.js). Un vertice che si sposta non cambia l'ampiezza dei lati
// curvi vicini; uno aggiunto su un arco lo divide, uno tolto fra due archi dello stesso cerchio li riunisce.
// sua: { punti, archi, scrivi(punti, archi), nome } quando la spezzata non è un campo dell'oggetto ma, per esempio, un'isola di un tratteggio.
function manSpezzata(doc, o, campo, chiusa, minimo, curva = false, sua = null) {
  const { punti, archi: numeri, scrivi, nome = '' } = sua || { punti: o[campo], archi: o.archi, scrivi: (v, a) => ({ [campo]: v, ...(curva && (a.some(b => b) || o.archi) ? { archi: a.some(b => b) ? a : undefined } : {}) }) };
  const n = punti.length, archi = (curva && disArchi(punti, numeri)) || punti.map(() => 0), g = disGiro(punti, archi, chiusa);
  const con = fai => { const v = punti.slice(), a = archi.slice(); fai(v, a); return scrivi(v, a); };
  const dividi = (i, q) => (v, a) => { const f = disFrazione(g, i, q), b = Math.atan(archi[i]); v.splice(i + 1, 0, q); a.splice(i, 1, f > 0 && b ? Math.tan(f * b) : 0, f < 1 && b ? Math.tan((1 - f) * b) : 0); };
  // tolto il vertice i, i suoi due lati diventano uno: curvo se erano due archi dello stesso cerchio
  const fuso = i => {
    const h = (i - 1 + n) % n;
    if (!disCurvo(g, h) || !disCurvo(g, i) || archi[h] * archi[i] < 0) return 0;
    const [x, y] = [h, i].map(k => disTondo(g.punti[k], g.punti[k + 1], archi[k])), mezzo = Math.atan(archi[h]) + Math.atan(archi[i]);
    return pUguali(x.c, y.c, MAN_TOLL) && Math.abs(x.r - y.r) < MAN_TOLL && Math.abs(mezzo) < 1.57 ? Math.tan(mezzo) : 0;
  };
  const togli = i => {
    const no = quanti => manNiente('Vertice: ' + modTitolo(o) + ' deve avere almeno ' + conta(quanti, 'vertice', 'vertici')), curve = archi.some(b => b);
    if (n <= (curve && chiusa ? 2 : minimo)) return no(minimo);
    return con((v, a) => {
      if (chiusa || (i > 0 && i < n - 1)) a[(i - 1 + n) % n] = fuso(i); else if (i === n - 1) a[i - 1] = 0;
      v.splice(i, 1); a.splice(i, 1);
      if (chiusa && v.length < 3 && !a.some(b => b)) no(3);
    });
  };
  const vertici = punti.map((p, i) => ({ nome: nome + 'vertice-' + i, titolo: 'Vertice', p, muovi: q => con(v => { v[i] = q; }), togli: () => togli(i),
    aggiungi: q => (i === 0 && !chiusa ? con((v, a) => { v.unshift(q); a.unshift(0); }) : i === n - 1 && !chiusa ? con((v, a) => { v.push(q); a.push(0); }) : con(dividi(i, q))) }));
  const lati = [];
  for (let i = 0; i < (chiusa ? n : n - 1); i++) {
    const j = (i + 1) % n, p = disPuntoLato(g, i, 0.5), curvo = disCurvo(g, i), piega = q => con((v, a) => { a[i] = disPiegaTre(punti[i], q, punti[j]); });
    lati.push({ nome: nome + 'lato-' + i, titolo: curvo ? 'Punto di mezzo' : 'Punto medio', p, muovi: curvo ? piega : q => manSpostato(doc, o, p, q), aggiungi: q => con(dividi(i, q)),
      lato: q => con(v => { const d = pMeno(q, p); v[i] = pSomma(v[i], d); v[j] = pSomma(v[j], d); }), ...(curva ? { curva: piega } : {}), ...(curvo ? { dritto: () => con((v, a) => { a[i] = 0; }) } : {}) });
  }
  // il centro di ogni lato curvo porta via tutta la figura, come quello di un arco
  const centri = lati.map((_, i) => i).filter(i => disCurvo(g, i)).map(i => { const { c } = disTondo(g.punti[i], g.punti[i + 1], archi[i]); return { nome: nome + 'centro-' + i, titolo: 'Centro', p: c, muovi: q => manSpostato(doc, o, c, q) }; });
  return [...vertici, ...lati, ...centri];
}
// manTratteggio(doc, oggetto) -> le maniglie del contorno e delle sue isole
const manTratteggio = (doc, o) => [...manSpezzata(doc, o, 'contorno', true, 3, true), ...(o.isole || []).flatMap((x, k) => manSpezzata(doc, o, '', true, 3, true, {
  punti: x.punti, archi: x.archi, nome: 'isola-' + k + '-', scrivi: (punti, archi) => ({ isole: o.isole.map((y, h) => (h === k ? { punti, ...(archi.some(b => b) ? { archi } : {}) } : y)) }) }))];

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

// manQuota(doc, quota, maniglie) -> le stesse, con il testo messo a mano che le segue, e quella del testo
const manQuota = (doc, o, maniglie) => [...maniglie.map(m => ({ ...m, muovi: q => disConTesto(o, m.muovi(q)) })), { nome: 'testo', titolo: 'Testo', p: disTestoCentro(o, doc), muovi: q => ({ testoIn: q }) }].filter(m => m.p);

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
    case 'polilinea': return manSpezzata(doc, o, 'punti', o.chiusa, o.chiusa ? 3 : 2, true);
    case 'tratteggio': return manTratteggio(doc, o);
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
    case 'quota': { const g = disQuotaGeometria(o); return manQuota(doc, o, [campo('da', 'Punto misurato'), campo('a', 'Punto misurato'), ...[g.q1, g.q2].map(p => ({ nome: 'linea', titolo: 'Linea di quota', p, muovi: q => ({ linea: q }) }))]); }
    case 'quota-angolare': { const g = disAngolare(o); return manQuota(doc, o, [campo('vertice', 'Vertice'), campo('da', 'Primo lato'), campo('a', 'Secondo lato'), { nome: 'linea', titolo: 'Arco di quota', p: pPolare(g.c, g.r, g.da + g.valore / 2), muovi: q => (pUguali(q, o.vertice) ? manNiente('L\'arco non può stare sul vertice') : { linea: q }) }]); }
    case 'quota-raggiale': return [campo('linea', 'Posizione del testo')];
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
//          'parete' porta un pezzo contro il muro più vicino ad "a";
//          'curva' fa curvo un lato, che passa per "a";  'dritto' lo raddrizza;
//          'ruota' gira gli oggetti che hanno il perno in "da", perché guardino verso "a"
const MAN_ASSENTE = { maniglia: 'in quel punto gli oggetti scelti non hanno una maniglia', lato: 'in quel punto non c\'è il medio di un lato', aggiungi: 'in quel punto non si può aggiungere un vertice',
  togli: 'in quel punto non c\'è un vertice da togliere', ruota: 'in quel punto non c\'è un oggetto che ruota',
  parete: 'in quel punto non c\'è un pezzo appoggiato a un muro', curva: 'in quel punto non c\'è il medio di un lato che si può curvare', dritto: 'in quel punto non c\'è il punto di mezzo di un lato curvo' };
const MAN_SENZA_ARRIVO = ['togli', 'dritto'];
function manCambi(doc, ids, da, a, modo = 'maniglia') {
  const cambi = [], ruota = modo === 'ruota';
  if (!MAN_SENZA_ARRIVO.includes(modo) && !ePunto(a)) manNiente('Maniglia: manca il punto di arrivo');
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
  const curva = o.tipo !== 'direttrice', tutte = o.tipo === 'tratteggio' ? manTratteggio(doc, o) : manSpezzata(doc, o, campo, chiusa, chiusa ? 3 : 2, curva);
  if (azione === 'togli') return tutte.filter(m => m.togli).sort((x, y) => pDist(x.p, p) - pDist(y.p, p))[0].togli();
  if (tutte.some(m => m.togli && pUguali(m.p, p, MAN_TOLL))) manNiente('Vertice: in quel punto ce n\'è già uno');
  // il lato più vicino, fra quelli del contorno e delle isole
  const giri = [{ nome: '', g: disGiro(o[campo], curva ? o.archi : null, chiusa) }, ...(o.isole || []).map((x, k) => ({ nome: 'isola-' + k + '-', g: disGiro(x.punti, x.archi, true) }))].map(x => ({ ...x, ...disPosto(x.g, p) }));
  const { nome, g, s } = giri.sort((x, y) => x.d - y.d)[0];
  return tutte.find(m => m.nome === nome + 'lato-' + Math.min(Math.floor(s), g.archi.length - 1)).aggiungi(p);
}
