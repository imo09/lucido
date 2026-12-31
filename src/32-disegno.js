// DISEGNO: la geometria che serve ai comandi di disegno e i due tipi di oggetto del modulo, quota e tratteggio.
// Motore, senza pagina: si prova con node (prove/disegno.test.mjs). I comandi stanno in 62-disegno.js.
//   archi        disArcoTrePunti, disArcoCentro
//   quota        disQuotaGeometria, disQuotaPrimitive, disQuotaModo
//   tratteggio   disTratteggioLinee, disTratteggioPrimitive, disContorni (il contorno chiuso preso dagli oggetti)
//   misure       disArea, disPerimetro

const disScalare = (a, b) => a[0] * b[0] + a[1] * b[1];
const disVettore = (a, b) => a[0] * b[1] - a[1] * b[0];
// disVersore(a, b) -> la direzione da a verso b, lunga 1. Se i punti coincidono vale l'asse X.
const disVersore = (a, b) => { const d = pDist(a, b); return d < EPS ? [1, 0] : [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; };

// ---------- archi ----------
// disArcoTrePunti([1,0], [0,1], [-1,0]) -> { centro: [0,0], raggio: 1, da: 0, a: 180 }
// L'arco parte dal primo punto, passa per il secondo e finisce nel terzo. null se i tre punti sono in fila.
function disArcoTrePunti(p1, p2, p3) {
  const d = 2 * (p1[0] * (p2[1] - p3[1]) + p2[0] * (p3[1] - p1[1]) + p3[0] * (p1[1] - p2[1]));
  const grande = Math.max(pDist(p1, p2), pDist(p2, p3), pDist(p1, p3));
  if (grande < EPS || Math.abs(d) < 1e-9 * grande * grande) return null;
  const q = p => (p[0] - p1[0]) ** 2 + (p[1] - p1[1]) ** 2;   // da p1, non dall'origine: con coordinate di milioni i quadrati perderebbero i centimetri
  const centro = [p1[0] + (q(p1) * (p2[1] - p3[1]) + q(p2) * (p3[1] - p1[1]) + q(p3) * (p1[1] - p2[1])) / d, p1[1] + (q(p1) * (p3[0] - p2[0]) + q(p2) * (p1[0] - p3[0]) + q(p3) * (p2[0] - p1[0])) / d];
  const a1 = pAngolo(centro, p1), a2 = pAngolo(centro, p2), a3 = pAngolo(centro, p3), antiorario = aNorma(a2 - a1) < aNorma(a3 - a1);
  return { centro, raggio: pDist(centro, p1), da: antiorario ? a1 : a3, a: antiorario ? a3 : a1 };
}
// disArcoCentro([0,0], [1,0], [0,5]) -> { centro: [0,0], raggio: 1, da: 0, a: 90 }
// Il raggio è la distanza fra centro e inizio; l'arco va dall'inizio in senso antiorario fino alla direzione della fine. null se non si può.
function disArcoCentro(centro, inizio, fine) {
  const raggio = pDist(centro, inizio);
  if (raggio < EPS || pUguali(centro, fine)) return null;
  const da = pAngolo(centro, inizio), a = pAngolo(centro, fine);
  return Math.abs(da - a) < 1e-9 ? null : { centro, raggio, da, a };
}

// ---------- misure ----------
// disArea([[0,0],[4,0],[4,3],[0,3]]) -> 12     Area di un poligono, senza segno.
function disArea(punti) {
  let somma = 0;
  for (let i = 1; i + 1 < punti.length; i++) somma += disVettore(pMeno(punti[i], punti[0]), pMeno(punti[i + 1], punti[0]));   // dal primo vertice: vale anche lontano dall'origine
  return Math.abs(somma) / 2;
}
// disPerimetro(punti, chiusa) -> la lunghezza della spezzata; con chiusa = true conta anche il lato che torna al primo punto
function disPerimetro(punti, chiusa = true) {
  let lunga = 0;
  for (let i = 0; i + 1 < punti.length; i++) lunga += pDist(punti[i], punti[i + 1]);
  return lunga + (chiusa && punti.length > 2 ? pDist(punti[punti.length - 1], punti[0]) : 0);
}

// ---------- quota ----------
// Una quota misura la distanza fra due punti: lungo la loro congiungente (allineata), oppure solo in orizzontale o in verticale.
// disQuotaGeometria(quota) -> { u, n, q1, q2, valore }: direzione della linea di quota, la sua normale, i due estremi della linea di quota, la misura.
function disQuotaGeometria(o) {
  const u = o.modo === 'orizzontale' ? [1, 0] : o.modo === 'verticale' ? [0, 1] : disVersore(o.da, o.a), n = [-u[1], u[0]];
  const porta = p => pSomma(p, pPer(n, disScalare(pMeno(o.linea, p), n)));
  return { u, n, q1: porta(o.da), q2: porta(o.a), valore: Math.abs(disScalare(pMeno(o.a, o.da), u)) };
}
// disQuotaTesto(quota) -> "4,40": la misura in metri con la virgola, oppure il testo scritto a mano
const disQuotaTesto = o => o.testo || misura(disQuotaGeometria(o).valore);
// disQuotaPrimitive(quota) -> linee di riferimento, linea di quota, due tratti a 45 gradi e il testo sopra la linea.
// Tutte le misure dei segni dipendono dall'altezza del testo, così la quota resta proporzionata. Con l'altezza sulla carta serve doc, per la scala.
function disQuotaPrimitive(o, doc) {
  const { u, q1, q2 } = disQuotaGeometria(o), h = altezzaVera(o, doc), prim = [];
  const dir = pUguali(q1, q2) ? u : disVersore(q1, q2), norm = [-dir[1], dir[0]];
  for (const [p, q] of [[o.da, q1], [o.a, q2]]) {
    const d = pDist(p, q);
    if (d < EPS) continue;
    const v = disVersore(p, q);
    prim.push({ p: 'linea', punti: [d > h ? pSomma(p, pPer(v, h * 0.5)) : p, pSomma(q, pPer(v, h * 0.5))] });
  }
  prim.push({ p: 'linea', punti: [pMeno(q1, pPer(dir, h * 0.5)), pSomma(q2, pPer(dir, h * 0.5))] });
  const tratto = pPer(disVersore([0, 0], pSomma(dir, norm)), h * 0.5);
  for (const q of [q1, q2]) prim.push({ p: 'linea', punti: [pMeno(q, tratto), pSomma(q, tratto)] });
  let angolo = pAngolo([0, 0], dir);
  if (angolo > 90 + 1e-6 && angolo <= 270 + 1e-6) angolo = aNorma(angolo - 180);   // il testo si legge sempre da sotto o da destra
  prim.push({ p: 'testo', pos: pPolare(pMedio(q1, q2), h * 0.35, angolo + 90), testo: disQuotaTesto(o), h, angolo, all: 'centro' });
  return prim;
}
// disQuotaModo(da, a, p) -> 'orizzontale' o 'verticale': quale delle due misure indica il cursore in p (quota lineare)
function disQuotaModo(da, a, p) {
  const r = rqDaPunti([da, a]), dentroX = p[0] >= r.x1 && p[0] <= r.x2, dentroY = p[1] >= r.y1 && p[1] <= r.y2;
  if (dentroX !== dentroY) return dentroX ? 'orizzontale' : 'verticale';
  const c = rqCentro(r);
  return Math.abs(p[1] - c[1]) >= Math.abs(p[0] - c[0]) ? 'orizzontale' : 'verticale';
}

tipoOggetto({
  nome: 'quota', titolo: 'Quota',
  campi: { da: { tipo: 'punto', titolo: 'Primo punto' }, a: { tipo: 'punto', titolo: 'Secondo punto' }, linea: { tipo: 'punto', titolo: 'Linea di quota' },
    modo: { tipo: 'scelta', titolo: 'Modo', valori: ['allineata', 'orizzontale', 'verticale'], predefinito: 'allineata' },
    altezza: { tipo: 'lunghezza', titolo: 'Altezza del testo', predefinito: 0.15 }, altezzaCarta: CAMPO_CARTA, testo: { tipo: 'testo', titolo: 'Testo', predefinito: '' } },
  dipende: ['scala'], primitive: (o, doc) => disQuotaPrimitive(o, doc),
  misure: o => [{ titolo: 'Misura', valore: disQuotaGeometria(o).valore, unita: 'm' }],
  agganci: o => { const g = disQuotaGeometria(o); return [{ tipo: 'estremo', p: o.da }, { tipo: 'estremo', p: o.a }, { tipo: 'estremo', p: g.q1 }, { tipo: 'estremo', p: g.q2 }]; }
});

// ---------- tratteggio ----------
// disTratteggioLinee(contorno, passo, angolo) -> [[a, b], ...]: i tratti paralleli che riempiono il contorno, a distanza "passo" e inclinati di "angolo".
// Le linee passano per l'origine del disegno, così due tratteggi vicini con lo stesso passo combaciano. Dove il contorno si incrocia
// vale la regola del pari e dispari. Oltre "massimo" linee il passo si allarga: un tratteggio fittissimo su un'area grande non blocca il disegno.
function disTratteggioLinee(contorno, passo, angolo, massimo = 1200) {
  if (contorno.length < 3 || !(passo > 0)) return [];
  const m = matRuota(-angolo), torna = matRuota(angolo), punti = contorno.map(p => matPunto(m, p)), r = rqDaPunti(punti);
  const salto = passo * Math.max(1, Math.ceil((r.y2 - r.y1) / passo / massimo)), linee = [];
  for (let k = Math.ceil((r.y1 + 1e-9) / salto); k * salto < r.y2 - 1e-9; k++) {
    const y = k * salto, incroci = [];
    for (let i = 0; i < punti.length; i++) {
      const a = punti[i], b = punti[(i + 1) % punti.length];
      if ((a[1] > y) !== (b[1] > y)) incroci.push(a[0] + (y - a[1]) * (b[0] - a[0]) / (b[1] - a[1]));
    }
    incroci.sort((a, b) => a - b);
    for (let j = 0; j + 1 < incroci.length; j += 2) if (incroci[j + 1] - incroci[j] > 1e-9) linee.push([matPunto(torna, [incroci[j], y]), matPunto(torna, [incroci[j + 1], y])]);
  }
  return linee;
}
// disTratteggioPrimitive(tratteggio) -> pieno: il contorno riempito; linee e incrociato: i tratti (per l'incrociato anche a 90 gradi dai primi).
// Se il contorno è così piccolo che non ci sta nemmeno un tratto si disegna il contorno, perché l'oggetto si veda e si possa scegliere.
function disTratteggioPrimitive(o) {
  if (o.motivo === 'pieno') return [{ p: 'linea', punti: o.contorno, chiusa: true, riempi: 'pieno' }];
  const linee = [...disTratteggioLinee(o.contorno, o.passo, o.angolo), ...(o.motivo === 'incrociato' ? disTratteggioLinee(o.contorno, o.passo, o.angolo + 90) : [])];
  return linee.length ? linee.map(punti => ({ p: 'linea', punti })) : [{ p: 'linea', punti: o.contorno, chiusa: true }];
}

tipoOggetto({
  nome: 'tratteggio', titolo: 'Tratteggio',
  campi: { contorno: { tipo: 'punti', titolo: 'Contorno' }, motivo: { tipo: 'scelta', titolo: 'Motivo', valori: ['linee', 'incrociato', 'pieno'], predefinito: 'linee' },
    passo: { tipo: 'lunghezza', titolo: 'Passo', predefinito: 0.1 }, angolo: { tipo: 'angolo', titolo: 'Angolo', predefinito: 45 } },
  dipende: [], primitive: o => disTratteggioPrimitive(o),
  misure: o => [{ titolo: 'Area', valore: disArea(o.contorno), unita: 'm²' }, { titolo: 'Perimetro', valore: disPerimetro(o.contorno), unita: 'm' }],
  agganci: o => o.contorno.map(p => ({ tipo: 'estremo', p }))
});

// disContorni(doc, ['o3', 'o4']) -> { contorni: [[punti], ...], aperti: 1, scartati: ['o9'] }
// I contorni chiusi che si ricavano dagli oggetti scelti: una polilinea chiusa o un cerchio ne danno uno da soli; linee, archi e
// polilinee aperte si mettono in fila, estremo con estremo, finché il giro si chiude. aperti = quante file non si chiudono;
// scartati = gli oggetti che non possono fare da contorno (testi, quote, altri tratteggi).
function disContorni(doc, ids, tolleranza = 1e-4) {
  const contorni = [], pezzi = [], scartati = [];
  for (const id of ids) {
    const o = docOggetto(doc, id), prim = o && o.tipo !== 'tratteggio' && o.tipo !== 'quota' ? oggettoPrimitive(doc, o).filter(x => x.p !== 'testo') : [];
    if (!prim.length) { scartati.push(id); continue; }
    for (const x of prim) {
      if (x.p === 'cerchio') contorni.push(arcoSpezzata(x.c, x.r, 0, 360, 5).slice(0, -1));
      else if (x.p === 'linea' && x.chiusa && x.punti.length > 2) contorni.push(x.punti.map(p => [p[0], p[1]]));
      else if (x.p === 'arco') pezzi.push(arcoSpezzata(x.c, x.r, x.da, x.a, 5));
      else if (x.punti.length > 1) pezzi.push(x.punti.map(p => [p[0], p[1]]));
    }
  }
  let aperti = 0;
  while (pezzi.length) {
    const fila = pezzi.shift();
    for (let trovato = true; trovato && !pUguali(fila[0], fila[fila.length - 1], tolleranza);) {
      trovato = false;
      const fine = fila[fila.length - 1];
      for (let i = 0; i < pezzi.length && !trovato; i++) {
        const s = pezzi[i];
        if (pUguali(s[0], fine, tolleranza)) fila.push(...s.slice(1));
        else if (pUguali(s[s.length - 1], fine, tolleranza)) fila.push(...s.slice(0, -1).reverse());
        else continue;
        pezzi.splice(i, 1); trovato = true;
      }
    }
    if (fila.length > 3 && pUguali(fila[0], fila[fila.length - 1], tolleranza)) contorni.push(fila.slice(0, -1)); else aperti++;
  }
  return { contorni, aperti, scartati };
}
