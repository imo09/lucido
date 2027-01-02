// MURI CURVI: la geometria di un muro ad arco. Motore, senza pagina: si prova con node (prove/libreria-aperture.test.mjs).
// Il campo "arco" di un muro è la tangente di un quarto dell'angolo dell'arco che va da "da" ad "a", positiva in senso antiorario (il "bulge" del DXF, lo stesso numero dei lati curvi in 21-geometria-archi.js:
// 1 mezzo giro, 0,4142 un quarto di giro). Non cambia se il muro si sposta, si ruota o si scala; uno specchio ne inverte il segno. Se manca, il muro è dritto.
// Tutta 37-edilizia.js misura un muro con due numeri: "lungo", quanto si è percorso della linea da-a, e "fuori", quanto si sta a sinistra di quella linea.
// In un muro curvo valgono gli stessi due, seguendo l'arco: per questo angoli, incontri a T, aperture e vani funzionano come nei muri dritti.

const EDIL_FRECCIA = 0.0002;    // di quanto al massimo una spezzata si scosta dall'arco che rappresenta
// edilArco(muro) -> { c, r, g, a0, amp }: centro, raggio della linea da-a, verso (1 antiorario, -1 orario), angolo di partenza e ampiezza in radianti; null se è dritto
function edilArco(o) {
  if (!Number.isFinite(o.arco) || Math.abs(o.arco) < 1e-6 || pUguali(o.da, o.a)) return null;
  const { c, r } = disTondo(o.da, o.a, o.arco);
  return { c, r, g: o.arco > 0 ? 1 : -1, a0: Math.atan2(o.da[1] - c[1], o.da[0] - c[0]), amp: disRad(disAmpiezza(o.arco)) };
}
// edilArcoPer(da, a, p) -> il numero da scrivere in "arco" perché il muro passi per p; 0 se i tre punti sono in fila
const edilArcoPer = (da, a, p) => disPiegaTre(da, p, a);
const edilRaggioA = (m, d) => Math.max(0, m.curva.r - m.curva.g * d);
// edilDir(muro, lungo) -> la direzione del muro in quel punto (la tangente, se è curvo); edilNormale: verso sinistra; edilAngoloIn: in gradi
function edilDir(m, s) {
  if (!m.curva) return m.dir;
  const { g, r, a0 } = m.curva, a = a0 + g * s / r;
  return [-Math.sin(a) * g, Math.cos(a) * g];
}
const edilNormale = (m, s) => { const d = edilDir(m, s); return [-d[1], d[0]]; };
const edilAngoloIn = (m, s) => (m.curva ? pAngolo([0, 0], edilDir(m, s)) : m.ang);
// edilLuce(muro, larghezza) -> quanto muro percorre un'apertura larga così: in un muro curvo il vano è dritto e l'arco sotto è più lungo
const edilLuce = (m, larghezza) => { if (!m.curva) return larghezza; const R = edilRaggioA(m, m.c); return larghezza < 2 * R ? 2 * Math.asin(larghezza / (2 * R)) * m.curva.r : Infinity; };
// edilAngoloVano(muro, s0, s1) -> la direzione del vano che va da s0 a s1
const edilAngoloVano = (m, s0, s1) => (m.curva ? pAngolo(edilPunto(m, s0, m.c), edilPunto(m, s1, m.c)) : m.ang);
// edilMessa(muro, apertura, lungo) -> { pos, angolo } dell'apertura con il suo primo capo in quel punto e dalla stessa parte di prima
function edilMessa(m, o, s, versoPrima) {
  const gira = o.mano === 'dx' && o.tipo === 'porta' ? -1 : 1, avanti = versoPrima || (edilScalare(pPolare([0, 0], gira, o.angolo), edilDir(m, s)) >= 0 ? 1 : -1);
  const pos = edilPunto(m, s, m.c), altro = edilPunto(m, s + avanti * edilLuce(m, o.larghezza), m.c);
  return { pos, angolo: aNorma(pAngolo(pos, altro) + (gira < 0 ? 180 : 0)) };
}

// edilFaccia(muro, fuori) -> la linea che sta a quella distanza: { a, b } una retta, oppure { c, r } un cerchio
const edilFaccia = (m, d) => (m.curva ? { c: m.curva.c, r: edilRaggioA(m, d) } : { a: edilPunto(m, 0, d), b: edilPunto(m, 1, d) });
// edilIncontro(faccia, faccia, punto) -> dove si incontrano, il più vicino al punto; null se non si incontrano
function edilIncontro(x, y, vicino) {
  if (!x.c && !y.c) return segIncrocio(x.a, x.b, y.a, y.b, true);
  const punti = x.c && y.c ? cerchioCerchio(x.c, x.r, y.c, y.r) : x.c ? cerchioSegmento(x.c, x.r, y.a, y.b, true) : cerchioSegmento(y.c, y.r, x.a, x.b, true);
  return punti.reduce((m, p) => (!m || pDist(p, vicino) < pDist(m, vicino) ? p : m), null);
}
// edilPasso(muro) -> ogni quanti metri della linea da-a va messo un punto perché la spezzata segua l'arco della faccia più lontana
const edilPasso = m => { const R = Math.max(edilRaggioA(m, m.lo), edilRaggioA(m, m.hi), 0.01); return Math.max(m.L / 400, 2 * Math.acos(Math.max(0, 1 - EDIL_FRECCIA / R)) * m.curva.r); };
// edilBordo(muro, da, a, fuori) -> i punti di una faccia fra due suoi punti, estremi compresi
function edilBordo(m, da, a, d) {
  if (!m.curva) return [da, a];
  const s0 = edilLungo(m, da)[0], s1 = edilLungo(m, a)[0], n = Math.max(1, Math.ceil(Math.abs(s1 - s0) / edilPasso(m)));
  return Array.from({ length: n + 1 }, (_, i) => (i === 0 ? da : i === n ? a : edilPunto(m, s0 + (s1 - s0) * i / n, d)));
}
// edilContorno(muro, a1, a2, b1, b2) -> il corpo fra due tagli: [lo, hi] di qua e [lo, hi] di là
const edilContorno = (m, [lo0, hi0], [lo1, hi1]) => [...edilBordo(m, lo0, lo1, m.lo), ...edilBordo(m, hi0, hi1, m.hi).reverse()];
// lo stipite di un vano in un muro curvo è perpendicolare al vano, non all'arco: [faccia di destra, faccia di sinistra]
function edilStipite(m, s, dirVano) {
  const p = edilPunto(m, s, m.c), q = pSomma(p, [-dirVano[1], dirVano[0]]);
  return ['lo', 'hi'].map(k => edilIncontro(edilFaccia(m, m[k]), { a: p, b: q }, edilPunto(m, s, m[k])) || edilPunto(m, s, m[k]));
}
// edilArcoPrim(muro, da, a, fuori) -> l'arco di una faccia fra due suoi punti, come primitiva
function edilArcoPrim(m, da, a, d) {
  const { c, g } = m.curva, x = pAngolo(c, da), y = pAngolo(c, a);
  return { p: 'arco', c, r: edilRaggioA(m, d), da: g > 0 ? x : y, a: g > 0 ? y : x };
}
// edilCorpo(muro, [lo, hi], [lo, hi]) -> il corpo fra due tagli con i lati curvi esatti: { punti, archi } (21-geometria-archi.js)
function edilCorpo(m, [lo0, hi0], [lo1, hi1]) {
  const piega = (da, a) => disPiega(disGradi(edilLungo(m, a)[0] - edilLungo(m, da)[0]) / m.curva.r) * m.curva.g;
  return { punti: [lo0, lo1, hi1, hi0], archi: [piega(lo0, lo1), 0, piega(hi1, hi0), 0] };
}
// edilVisibiliArco(muro, da, a, lato, altri) -> i pezzi di una faccia curva che si vedono, come edilVisibili per quelle dritte
function edilVisibiliArco(m, da, a, lato, altri) {
  const d = m[lato], s0 = edilLungo(m, da)[0], s1 = edilLungo(m, a)[0];
  if (s1 - s0 < EDIL_TOLL) return [];
  if (!altri.length) return [edilArcoPrim(m, da, a, d)];
  const sonda = d + (lato === 'hi' ? EDIL_SONDA : -EDIL_SONDA), r = edilRaggioA(m, sonda), tagli = [s0, s1], pezzi = [];
  for (const x of altri) x.poligono.forEach((p, i) => { for (const q of cerchioSegmento(m.curva.c, r, p, x.poligono[(i + 1) % x.poligono.length])) { const s = edilLungo(m, q)[0]; if (s > s0 && s < s1) tagli.push(s); } });
  tagli.sort((x, y) => x - y);
  for (let i = 0; i + 1 < tagli.length; i++) {
    if (tagli[i + 1] - tagli[i] < 1e-6) continue;
    const mezzo = edilPunto(m, (tagli[i] + tagli[i + 1]) / 2, sonda);
    if (altri.some(x => rqContienePunto(x.rq, mezzo) && poligonoContiene(x.poligono, mezzo))) continue;
    if (pezzi.length && Math.abs(pezzi[pezzi.length - 1][1] - tagli[i]) < 1e-6) pezzi[pezzi.length - 1][1] = tagli[i + 1]; else pezzi.push([tagli[i], tagli[i + 1]]);
  }
  return pezzi.map(([x, y]) => edilArcoPrim(m, x === s0 ? da : edilPunto(m, x, d), y === s1 ? a : edilPunto(m, y, d), d));
}
// Le primitive di un muro curvo sotto 1:500: campitura e bordi dei tratti pieni, con gli stipiti dei vani
function edilMuroCurvoPrimitive(m, altri) {
  const capo = k => [m.capi[k].lo, m.capi[k].hi], tratti = [], prim = [];
  let da = capo(0), s = 0, primo = true;
  for (const v of m.vani) {
    const u = pPolare([0, 0], 1, edilAngoloVano(m, v.s0, v.s1));
    if (v.s0 > s + EDIL_TOLL) tratti.push([da, edilStipite(m, v.s0, u), primo, false]);
    if (v.s1 > s) { s = v.s1; da = edilStipite(m, s, u); primo = false; }
  }
  if (s < m.L - EDIL_TOLL) tratti.push([da, capo(1), primo, true]);
  const testa = (a, b, fuori) => { for (const pezzo of edilVisibili(a, b, fuori, altri)) prim.push({ p: 'linea', punti: pezzo }); };
  for (const [a, b, inizio, fine] of tratti) {
    prim.push({ p: 'linea', chiusa: true, riempi: 'campitura', tipoLinea: 'nessuna', ...edilCorpo(m, a, b) });
    prim.push(...edilVisibiliArco(m, a[0], b[0], 'lo', altri), ...edilVisibiliArco(m, a[1], b[1], 'hi', altri));
    if (!inizio) prim.push({ p: 'linea', punti: a }); else if (!m.capi[0].unito) testa(a[0], a[1], pPer(edilDir(m, 0), -1));
    if (!fine) prim.push({ p: 'linea', punti: b }); else if (!m.capi[1].unito) testa(b[0], b[1], edilDir(m, m.L));
  }
  return prim;
}

// edilSpicchi(muro) -> il muro così com'è se è dritto; se è curvo, in tanti muri dritti in fila di 3 gradi al massimo, che edilVani sa percorrere.
// I vertici stanno appena fuori dall'arco, di quanto basta perché l'area del poligono sia quella vera; il perimetro sbaglia di un decimillesimo.
function edilSpicchi(m) {
  if (!m.curva) return [m];
  const { c, r, g, a0, amp } = m.curva, n = Math.max(2, Math.ceil(amp * 180 / Math.PI / 3)), t = amp / n, largo = Math.sqrt(t / Math.sin(t)), k = largo * Math.cos(t / 2);
  const vertice = (i, R = r) => [c[0] + R * largo * Math.cos(a0 + g * t * i), c[1] + R * largo * Math.sin(a0 + g * t * i)], quanto = m.L / n, asse = edilRaggioA(m, m.c);
  return Array.from({ length: n }, (_, i) => {
    const da = vertice(i), a = vertice(i + 1), L = pDist(da, a), dir = pPer(pMeno(a, da), 1 / L), scala = L / quanto;
    return { o: m.o, id: m.id, da, a, L, dir, n: [-dir[1], dir[0]], t: m.t, lo: m.lo * k, hi: m.hi * k, c: m.c * k, ang: pAngolo(da, a), intero: m, pezzo: i, ultimo: i === n - 1, asse: [vertice(i, asse), vertice(i + 1, asse)],
      vani: m.vani.filter(v => v.s1 > i * quanto && v.s0 < (i + 1) * quanto).map(v => ({ ...v, s0: Math.max(0, (v.s0 - i * quanto) * scala), s1: Math.min(L, (v.s1 - i * quanto) * scala) })) };
  });
}
// edilCunei(rette): dove un muro curvo si stacca di fianco da un muro dritto, quasi parallelo, il vano finisce a punta: non davanti al nodo, ma
// più in là, dove le due facce si separano davvero. Toglie dal giro gli spicchi che stanno ancora dentro il muro dritto e segna lo spigolo ("cuneo").
function edilCunei(rette) {
  for (let i = 0; i < rette.length; i++) {
    const n = rette.length, r = rette[i], dopo = rette[(i + 1) % n], avanti = !!dopo.m.intero, muro = avanti ? r : dopo, torna = edilScalare(r.m.dir, dopo.m.dir) * r.verso * dopo.verso;
    if (r.cuneo || !r.m.intero === !dopo.m.intero || torna > -0.99) continue;
    for (let k = 0; k < n - 2; k++) {
      const j = avanti ? (i + 1 + k) % n : (i - k + n) % n, x = rette[j];
      if (x.m.intero !== (avanti ? dopo : r).m.intero) break;
      const p = segIncrocio(muro.a, muro.b, x.a, x.b, true), s = p && edilLungo(x.m, p)[0];
      if (!p || s < -0.03 * x.m.t || s > x.m.L + 0.03 * x.m.t) continue;
      (avanti ? r : x).cuneo = p;
      const via = new Set(Array.from({ length: k }, (_, q) => rette[avanti ? (i + 1 + q) % n : (i - q + n) % n]));
      for (let q = n - 1; q >= 0; q--) if (via.has(rette[q])) rette.splice(q, 1);
      if (via.size) i = -1;
      break;
    }
  }
}
// edilPareteUnite(pareti) -> gli spicchi dello stesso muro curvo tornano una parete sola, con il suo punto di mezzo e la direzione che ha lì
function edilPareteUnite(pareti) {
  const gruppi = [];
  for (const p of pareti) { const g = gruppi[gruppi.length - 1]; if (g && p.intero && g[0].intero === p.intero && Math.abs(g[g.length - 1].pezzo - p.pezzo) === 1) g.push(p); else gruppi.push([p]); }
  const primo = gruppi[0], ultimo = gruppi[gruppi.length - 1];
  if (gruppi.length > 1 && primo[0].intero && primo[0].intero === ultimo[0].intero && Math.abs(ultimo[ultimo.length - 1].pezzo - primo[0].pezzo) === 1) { gruppi.pop(); primo.unshift(...ultimo); }
  return gruppi.map(g => {
    const { intero, pezzo, ...una } = g[0];
    if (!intero) return una;
    const lunga = g.reduce((s, p) => s + p.lunghezza, 0), da = g[0].da, a = g[g.length - 1].a, fuori = aNorma(pAngolo(da, a) - 90);
    const meta = g[Math.floor(g.length / 2)], angolo = pAngolo(meta.da, meta.a), medio = g.length % 2 ? pMedio(meta.da, meta.a) : meta.da;
    return { ...una, lato: EDIL_LATI[Math.round(fuori / 90) % 4], da, a, lunghezza: edilTondo(lunga), curva: true, medio: medio.map(edilTondo), angolo, aperture: [...new Set(g.flatMap(p => p.aperture))] };
  });
}

// Le maniglie dei muri curvi, delle loro aperture e dei pilastri; null per tutto il resto (33-maniglie.js)
function edilManiglie(doc, o, { tutto, campo, gira }) {
  if (o.tipo === 'muro' && edilArco(o)) {
    const m = edilMuro(o), mezzo = edilPunto(m, m.L / 2, 0);
    return [campo('da', 'Estremo'), campo('a', 'Estremo'), { nome: 'curva', titolo: 'Punto di mezzo', p: mezzo, muovi: q => { const arco = edilArcoPer(o.da, o.a, q); if (Math.abs(arco) > 20) manNiente('Muro: l\'arco non può passare di lì'); return { arco: arco || undefined }; } }, tutto('centro', 'Centro', m.curva.c)];
  }
  if (o.tipo === 'pilastro') {
    // il centro resta fermo: dal mezzo di un lato si cambia una misura, da uno spigolo tutte e due, da un pilastro circolare il diametro
    const lungo = pPolare([0, 0], 1, o.angolo), largo = [-lungo[1], lungo[0]], tondo = o.forma === 'circolare', misura = v => (v < 0.02 ? manNiente('Pilastro: la misura deve restare maggiore di 2 cm') : v);
    const sulla = { larghezza: q => ({ larghezza: misura(2 * Math.abs(edilScalare(pMeno(q, o.pos), lungo))) }), profondita: q => ({ profondita: misura(2 * Math.abs(edilScalare(pMeno(q, o.pos), largo))) }) };
    if (tondo) return [tutto('pos', 'Centro', o.pos), ...[0, 90, 180, 270].map(a => ({ nome: 'larghezza', titolo: 'Diametro', p: pPolare(o.pos, o.larghezza / 2, a), muovi: q => ({ larghezza: misura(2 * pDist(o.pos, q)) }) }))];
    const punti = edilPilastroPunti(o), lati = punti.map((p, i) => ['profondita', 'larghezza'].map(nome => ({ nome, titolo: nome === 'larghezza' ? 'Larghezza' : 'Profondità', p: pMedio(p, punti[(i + 1) % 4]), muovi: sulla[nome] }))[i % 2]);
    return [tutto('pos', 'Centro', o.pos), ...punti.map(p => ({ nome: 'spigolo', titolo: 'Larghezza e profondità', p, muovi: q => ({ ...sulla.larghezza(q), ...sulla.profondita(q) }) })), ...lati, ...gira(o.pos)];
  }
  // un pezzo appoggiato a un muro: "parete" lo fa scorrere da un muro all'altro, senza staccarlo
  if (o.tipo === 'inserimento' && edilAttacco(doc, o)) return [{ ...tutto('pos', 'Punto di inserimento', o.pos), parete: q => { const n = oggettoTrasformato(doc, o, edilLungoParete(doc, [o], o.pos, q) || matTrasla(q[0] - o.pos[0], q[1] - o.pos[1])); return { pos: n.pos, angolo: n.angolo }; } }, ...gira(o.pos)];
  const m = EDIL_APERTURE.includes(o.tipo) ? edilOspite(doc, o).muro : null;
  if (!m || !m.curva) return null;
  const [a, b] = edilEstremi(o), [sa, sb] = [a, b].map(p => edilLungo(m, p)[0]), avanti = sb >= sa ? 1 : -1, luce = edilLuce(m, o.larghezza), mezzo = pMedio(a, b);
  const sposta = da => q => { const s = sa + edilLungo(m, q)[0] - da, primo = avanti > 0 ? s : s - luce, buono = Math.max(0, Math.min(m.L - luce, primo)); return edilMessa(m, o, avanti > 0 ? buono : buono + luce, avanti); };
  return [{ nome: 'pos', titolo: 'Posizione', p: a, muovi: sposta(sa) }, { nome: 'larghezza', titolo: 'Larghezza', p: b, muovi: q => {
    const s = Math.max(0, Math.min(m.L, edilLungo(m, q)[0])), larghezza = pDist(a, edilPunto(m, s, m.c));
    if ((s - sa) * avanti <= 0 || larghezza < 0.05) manNiente(TIPI[o.tipo].titolo + ': la larghezza deve restare maggiore di 5 cm');
    return { larghezza, angolo: edilMessa(m, { ...o, larghezza }, sa, avanti).angolo };
  } }, { nome: 'medio', titolo: 'Punto medio', p: mezzo, muovi: sposta(edilLungo(m, mezzo)[0]) }];
}
