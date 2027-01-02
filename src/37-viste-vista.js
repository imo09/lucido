// VISTE, SECONDA PARTE: dai solidi alle linee. Motore, senza pagina: si prova con node (prove/viste.test.mjs). Contratti, O3 e O4.
//   vstSpigoli(corpi) -> [{ a, b, ruolo, id, liscio }]       gli spigoli veri, senza quelli fra due celle che continuano una nell'altra
//   vstVista(corpi, { verso, alto, taglio, terra, spigoli }) -> { linee, anelli, tagliate, rq }       ciò che si vede guardando in una direzione:
//     taglio   a che distanza, lungo il verso, passa il piano di sezione       terra   sotto questa quota non si vede nulla (viste orizzontali)
//     spigoli  quelli di vstSpigoli(corpi), se chi chiama li ha già

const VST_TOLL = 2e-4;
// vstScatole(cose, riquadro) -> cerca(min, max): le cose la cui scatola tocca quella chiesta. Una griglia, in due o tre dimensioni
function vstScatole(cose, scatola, quante = 3) {
  const S = cose.map(scatola), lati = S.map(([a, b]) => Math.max(...a.slice(0, quante).map((x, i) => b[i] - x))).sort((a, b) => a - b), passo = Math.max(0.5, (lati[Math.floor(lati.length * 0.8)] || 1) * 1.5), grandi = [], celle = new Map();
  const giro = (a, b, fai) => { const da = a.slice(0, quante).map(x => Math.floor(x / passo)), al = b.slice(0, quante).map(x => Math.floor(x / passo)); for (let i = da[0]; i <= al[0]; i++) for (let j = da[1]; j <= al[1]; j++) for (let k = da[2] || 0; k <= (al[2] || 0); k++) fai(i + ',' + j + ',' + k); };
  const tante = (a, b) => a.slice(0, quante).reduce((t, x, i) => t * ((b[i] - x) / passo + 1), 1) > 200;
  S.forEach(([a, b], n) => { if (tante(a, b)) grandi.push(n); else giro(a, b, c => { const v = celle.get(c); if (v) v.push(n); else celle.set(c, [n]); }); });
  const tocca = (n, a, b) => { const s = S[n]; for (let i = 0; i < quante; i++) if (s[0][i] > b[i] || s[1][i] < a[i]) return false; return true; };
  return (a, b) => {
    if (tante(a, b)) return S.map((_, n) => n).filter(n => tocca(n, a, b));
    const visti = new Set(grandi);
    giro(a, b, c => { for (const n of celle.get(c) || []) visti.add(n); });
    return [...visti].filter(n => tocca(n, a, b)).sort((x, y) => x - y);
  };
}
function vstLimiti(punti, quante, aria = 0) {
  const a = Array(quante).fill(Infinity), b = Array(quante).fill(-Infinity);
  for (const p of punti) for (let i = 0; i < quante; i++) { if (p[i] - aria < a[i]) a[i] = p[i] - aria; if (p[i] + aria > b[i]) b[i] = p[i] + aria; }
  return [a, b];
}

// ---------- spigoli ----------
// Intorno a un punto di uno spigolo ogni cella occupa uno spicchio. Se gli spicchi insieme fanno un giro intero o mezzo giro, lì non c'è nessuno spigolo:
// c'è il pieno, o una faccia che continua.
function vstSpicchio(cella, m, d, u, w) {
  const qui = [];
  for (const f of cella.facce) {
    const k = v3Scalare(f.n, m) - v3Scalare(f.n, f.punti[0]);
    if (k > VST_TOLL) return null;
    if (k > -VST_TOLL && Math.abs(v3Scalare(f.n, d)) < 0.999) { const g = Math.atan2(v3Scalare(f.n, w), v3Scalare(f.n, u)) * 180 / Math.PI; if (!qui.some(x => Math.abs(aNorma(x - g + 180) - 180) < 0.05)) qui.push(g); }
  }
  if (!qui.length) return { da: 0, largo: 360 };
  if (qui.length === 1) return { da: aNorma(qui[0] + 90), largo: 180 };
  // due facce (in un convesso non possono essere di più, lungo uno spigolo): la parte comune ai due mezzi giri
  const [a, b] = qui.map(g => aNorma(g + 90)), k = aNorma(b - a);
  return k <= 180 ? { da: b, largo: 180 - k } : { da: a, largo: k - 180 };
}
// vstGiro(spicchi) -> gli archi coperti, uniti: [{ da, largo }]
function vstGiro(spicchi) {
  if (spicchi.some(s => s.largo >= 359.9)) return [{ da: 0, largo: 360 }];
  const ord = spicchi.filter(s => s.largo > 0.05).sort((a, b) => a.da - b.da), archi = [];
  for (const s of ord) { const u = archi[archi.length - 1]; if (u && s.da <= u.da + u.largo + 0.1) u.largo = Math.max(u.largo, s.da + s.largo - u.da); else archi.push({ ...s }); }
  while (archi.length > 1 && archi[archi.length - 1].da + archi[archi.length - 1].largo >= 360 + archi[0].da - 0.1) { const u = archi[archi.length - 1], p = archi.shift(); u.largo = Math.max(u.largo, p.da + 360 + p.largo - u.da); }
  return archi.length === 1 && archi[0].largo >= 359.9 ? [{ da: 0, largo: 360 }] : archi;
}
// il tratto di a-b che sta nella cella, bordi compresi: [t0, t1] o null
function vstDentro(cella, a, b) {
  let t0 = 0, t1 = 1;
  for (const f of cella.facce) {
    const k = v3Scalare(f.n, f.punti[0]) + VST_TOLL / 2, x = v3Scalare(f.n, a) - k, y = v3Scalare(f.n, b) - k;
    if (x > 0 && y > 0) return null;
    if (Math.abs(x - y) < 1e-12) continue;
    const t = x / (x - y);
    if (x > 0) t0 = Math.max(t0, t); else if (y > 0) t1 = Math.min(t1, t);
  }
  return t1 - t0 > 1e-9 ? [t0, t1] : null;
}
function vstSpigoli(corpi) {
  const famiglie = new Map(), fuori = [];
  for (const c of corpi) {
    // un corpo può portare con sé i suoi spigoli, già cercati: un mobile è una famiglia da solo (38-arredi.js)
    if (c.spigoli) { for (const s of c.spigoli) fuori.push({ ...s, ruolo: c.ruolo, id: c.id }); continue; }
    if (!famiglie.has(c.famiglia)) famiglie.set(c.famiglia, []);
    for (const cella of c.celle) famiglie.get(c.famiglia).push({ cella, c });
  }
  for (const celle of famiglie.values()) {
    const cerca = vstScatole(celle, x => vstLimiti(x.cella.facce.flatMap(f => f.punti), 3, VST_TOLL));
    celle.forEach(({ cella, c }, n) => {
      const visti = new Set();
      for (const f of cella.facce) f.punti.forEach((a, i) => {
        const b = f.punti[(i + 1) % f.punti.length], chiave = [a, b].map(p => p.map(x => Math.round(x * 1e5)).join()).sort().join(';'), L = v3Lungo(v3Meno(b, a));
        if (visti.has(chiave) || L < 1e-4) return;
        visti.add(chiave);
        const d = v3Per(v3Meno(b, a), 1 / L), u = v3Uno(Math.abs(d[2]) < 0.9 ? v3Croce([0, 0, 1], d) : v3Croce([0, 1, 0], d)), w = v3Croce(d, u), vicine = cerca(...vstLimiti([a, b], 3)).filter(k => vstDentro(celle[k].cella, a, b)), tagli = [0, 1];
        for (const k of vicine) for (const t of vstDentro(celle[k].cella, a, b)) tagli.push(t);
        tagli.sort((x, y) => x - y);
        const in_ = t => v3Somma(a, v3Meno(b, a), t);
        let aperto = null;
        const chiudi = () => { if (aperto) { fuori.push({ a: in_(aperto.da), b: in_(aperto.a), ruolo: c.ruolo, id: c.id, ...(aperto.liscio ? { liscio: aperto.liscio } : {}) }); aperto = null; } };
        for (let j = 0; j + 1 < tagli.length; j++) {
          if ((tagli[j + 1] - tagli[j]) * L < 3 * VST_TOLL) continue;
          const m = in_((tagli[j] + tagli[j + 1]) / 2), spicchi = vicine.map(k => ({ k, s: vstSpicchio(celle[k].cella, m, d, u, w) })).filter(x => x.s);
          // lo stesso spigolo di una cella già vista si conta una volta sola
          if (spicchi.some(x => x.k < n && x.s.largo < 179.9)) { chiudi(); continue; }
          const archi = vstGiro(spicchi.map(x => x.s));
          if (archi.length === 1 && (archi[0].largo >= 359.9 || Math.abs(archi[0].largo - 180) < 0.1)) { chiudi(); continue; }
          let liscio = null;
          if (archi.length === 1 && Math.abs(archi[0].largo - 180) < 20 && spicchi.every(x => celle[x.k].cella.tonda)) { const v = g => v3Somma(v3Per(u, Math.cos(g * Math.PI / 180)), w, Math.sin(g * Math.PI / 180)); liscio = [v(archi[0].da - 90), v(archi[0].da + archi[0].largo + 90)]; }
          if (aperto && !!aperto.liscio === !!liscio) aperto.a = tagli[j + 1]; else { chiudi(); aperto = { da: tagli[j], a: tagli[j + 1], liscio }; }
        }
        chiudi();
      });
    });
  }
  return fuori;
}

// ---------- vista ----------
// vstAssi(verso, alto) -> { v, destra, su }: il piano di chi guarda. Guardando a nord la destra è l'est
function vstAssi(verso, alto = [0, 0, 1]) { const v = v3Uno(verso), destra = v3Uno(v3Croce(v, alto)); return { v, destra, su: v3Croce(destra, v) }; }
// vstVerso(direzione, alzata) -> da che parte si guarda: 90 verso nord, 0 verso est; alzata: quanto si guarda dall'alto, in gradi
const vstVerso = (g, alzata = 0) => { const a = alzata * Math.PI / 180, d = pPolare([0, 0], Math.cos(a), g); return [d[0], d[1], -Math.sin(a)]; };
// vstLati(poligono) -> i suoi lati come [ex, ey, d]: un punto sta dentro se ex y - ey x - d non è negativo per nessuno
const vstLati = P => P.flatMap((p, i) => { const q = P[(i + 1) % P.length], L = pDist(p, q); if (L < 1e-9) return []; const ex = (q[0] - p[0]) / L, ey = (q[1] - p[1]) / L; return [[ex, ey, ex * p[1] - ey * p[0] - 1e-5]]; });
// il tratto [t0, t1] di a-b dentro un poligono convesso dato con i suoi lati, bordi compresi, o null
function vstNelPoligono(lati, a, b) {
  let t0 = 0, t1 = 1;
  for (const [ex, ey, d] of lati) {
    const x = ex * a[1] - ey * a[0] - d, y = ex * b[1] - ey * b[0] - d;
    if (x < 0 && y < 0) return null;
    if (Math.abs(x - y) < 1e-12) continue;
    const t = x / (x - y);
    if (x < 0) t0 = Math.max(t0, t); else if (y < 0) t1 = Math.min(t1, t);
    if (t1 <= t0) return null;
  }
  return [t0, t1];
}
function vstVista(corpi, { verso, alto, taglio, terra, spigoli } = {}) {
  const { v, destra, su } = vstAssi(verso, alto), piano = p => [v3Scalare(p, destra), v3Scalare(p, su)], taglia = (c, n, d) => { const celle = c.celle.map(x => vstTaglia(x, n, d)); return celle.every((x, i) => x === c.celle[i]) ? c : { ...c, celle: celle.filter(Boolean), spigoli: undefined }; };   // ciò che il taglio tocca cerca di nuovo i suoi spigoli
  let qui = corpi;
  if (taglio !== undefined) qui = qui.map(c => taglia(c, v3Per(v, -1), -taglio));
  qui = qui.filter(c => c.celle.length);
  // le facce rivolte a chi guarda, con la loro profondità come funzione del punto: profondità = k0 + k1 x + k2 y
  const facce = [];
  for (const c of qui) for (const cella of c.celle) for (const f of cella.facce) {
    const k = v3Scalare(f.n, v);
    if (k > -1e-6) continue;
    facce.push({ P: f.punti.map(piano).reverse(), vicina: Math.min(...f.punti.map(p => v3Scalare(p, v))) + 1e-3, k: [v3Scalare(f.n, f.punti[0]) / k, -v3Scalare(f.n, destra) / k, -v3Scalare(f.n, su) / k] });
  }
  for (const f of facce) { if (mdlConvesso(f.P) < 0) f.P.reverse(); f.lati = vstLati(f.P); }
  const cerca = vstScatole(facce, f => vstLimiti(f.P, 2, 1e-4), 2), linee = [];
  for (const s of (taglio === undefined && spigoli) || vstSpigoli(qui)) {
    if (s.liscio && (v3Scalare(s.liscio[0], v) < -1e-6) === (v3Scalare(s.liscio[1], v) < -1e-6)) continue;   // uno spigolo di una superficie curva si vede solo di profilo
    const a = piano(s.a), b = piano(s.b), za = v3Scalare(s.a, v), zb = v3Scalare(s.b, v), L = pDist(a, b), nascosti = [];
    if (L < 1e-4) continue;
    if (terra !== undefined) { const x = a[1] - terra - 1e-4, y = b[1] - terra - 1e-4; if (x <= 0 && y <= 0) continue; if (x < 0) nascosti.push([0, x / (x - y)]); else if (y < 0) nascosti.push([x / (x - y), 1]); }
    for (const n of cerca(...vstLimiti([a, b], 2))) {
      const { lati, k, vicina } = facce[n];
      if (vicina >= za && vicina >= zb) continue;   // la faccia è tutta più lontana
      const t = vstNelPoligono(lati, a, b);
      if (!t) continue;
      const dietro = x => za + (zb - za) * x - k[0] - k[1] * (a[0] + (b[0] - a[0]) * x) - k[2] * (a[1] + (b[1] - a[1]) * x) - 1e-3, d0 = dietro(t[0]), d1 = dietro(t[1]);
      if (d0 <= 0 && d1 <= 0) continue;
      nascosti.push(d0 > 0 && d1 > 0 ? t : d0 > 0 ? [t[0], t[0] + (t[1] - t[0]) * d0 / (d0 - d1)] : [t[0] + (t[1] - t[0]) * d0 / (d0 - d1), t[1]]);
    }
    for (const [t0, t1] of vstMeno([0, 1], nascosti)) if ((t1 - t0) * L > 1e-3) linee.push({ a: pSomma(a, pPer(pMeno(b, a), t0)), b: pSomma(a, pPer(pMeno(b, a), t1)), ruolo: s.ruolo });
  }
  const anelli = [], tagliate = [];
  if (taglio !== undefined) {
    const famiglie = new Map(), voce = c => { if (!famiglie.has(c.famiglia)) famiglie.set(c.famiglia, { ruolo: c.ruolo, P: [], inizia: [], finisce: [] }); return famiglie.get(c.famiglia); };
    // una faccia che sta già sul piano è tagliata solo se il pieno continua anche dall'altra parte
    const sul = f => Math.abs(v3Scalare(f.punti[0], v) - taglio) < 1e-5;
    for (const c of qui) for (const cella of c.celle) for (const f of cella.facce) if (v3Scalare(f.n, v) < -0.99999 && sul(f)) voce(c)[f.taglio ? 'P' : 'inizia'].push(f.punti.map(piano));
    for (const c of corpi) for (const cella of c.celle) for (const f of cella.facce) if (v3Scalare(f.n, v) > 0.99999 && sul(f)) voce(c).finisce.push(f.punti.map(piano));
    for (const x of famiglie.values()) for (const P of x.inizia) { const c = pPer(P.reduce(pSomma, [0, 0]), 1 / P.length); if (x.finisce.some(y => poligonoContiene(y, c))) x.P.push(P); }
    for (const { ruolo, P } of famiglie.values()) { const u = vstUnisci(P); for (const x of u.anelli) anelli.push({ ...x, ruolo }); tagliate.push(...vstFondi(u.bordi.map(x => ({ a: x[0], b: x[1], ruolo })))); }
  }
  const sopra = l => tagliate.some(t => { const u = pMeno(t.b, t.a), L = pDist(t.a, t.b); return [l.a, l.b].every(p => { const q = pMeno(p, t.a), s = edilScalare(q, u) / L; return s > -1e-3 && s < L + 1e-3 && Math.abs(edilVettore(u, q)) / L < 1e-3; }); });
  const pulite = vstFondi(linee).filter(l => !sopra(l)), punti = [...pulite, ...tagliate].flatMap(l => [l.a, l.b]);
  return { linee: pulite, anelli, tagliate, rq: rqDaPunti(punti) };
}
// vstMeno([0, 1], intervalli) -> ciò che resta
function vstMeno([da, a], via) {
  const resta = [];
  for (const [x, y] of via.sort((p, q) => p[0] - q[0])) { if (x > da + 1e-9) resta.push([da, Math.min(x, a)]); da = Math.max(da, y); if (da >= a) break; }
  if (da < a - 1e-9) resta.push([da, a]);
  return resta;
}
// vstFondi(linee) -> le stesse senza doppioni, con i tratti in fila uniti: due spigoli uno davanti all'altro cadono sulla stessa riga
function vstFondi(linee) {
  const righe = new Map(), fuori = [];
  for (const l of linee) {
    let u = pPer(pMeno(l.b, l.a), 1 / pDist(l.a, l.b));
    if (u[0] < -1e-6 || (Math.abs(u[0]) <= 1e-6 && u[1] < 0)) u = pPer(u, -1);
    const o = edilVettore(u, l.a), k = [Math.round(Math.atan2(u[1], u[0]) * 2000), Math.round(o * 500)].join(), s = [edilScalare(l.a, u), edilScalare(l.b, u)].sort((x, y) => x - y);
    if (!righe.has(k)) righe.set(k, { u, o, tratti: [] });
    righe.get(k).tratti.push([...s, l.ruolo]);
  }
  for (const { u, o, tratti } of righe.values()) {
    const punto = s => [u[0] * s - u[1] * o, u[1] * s + u[0] * o];
    let qui = null;
    for (const t of tratti.sort((x, y) => x[0] - y[0])) { if (qui && t[0] <= qui[1] + 2e-3) qui[1] = Math.max(qui[1], t[1]); else { if (qui) fuori.push({ a: punto(qui[0]), b: punto(qui[1]), ruolo: qui[2] }); qui = t.slice(); } }
    if (qui) fuori.push({ a: punto(qui[0]), b: punto(qui[1]), ruolo: qui[2] });
  }
  return fuori;
}
// vstUnisci(poligoni convessi) -> { bordi: [[a, b]], anelli: [{ punti, isole }] }: il contorno di tutti insieme
function vstUnisci(poligoni) {
  const P = poligoni.map(p => (mdlConvesso(p) < 0 ? p.slice().reverse() : p)), lati = P.map(vstLati), rq = P.map(p => rqAllarga(rqDaPunti(p), 1e-3)), bordi = [], sonda = 4e-4;
  P.forEach((p, n) => p.forEach((a, i) => {
    const b = p[(i + 1) % p.length], L = pDist(a, b);
    if (L < 1e-5) return;
    const d = pPer(pMeno(b, a), 1 / L), fuori = [d[1] * sonda, -d[0] * sonda], dentro = pPer(fuori, -1), q = rqDaPunti([a, b]), via = [];
    P.forEach((x, k) => {
      if (k === n || !rqSiToccano(rq[k], q)) return;
      const t = vstNelPoligono(lati[k], pSomma(a, fuori), pSomma(b, fuori));   // al di là del bordo c'è altro pieno
      if (t) via.push(t);
      if (k < n) { const s = vstNelPoligono(lati[k], pSomma(a, dentro), pSomma(b, dentro)); if (s && !t && vstSulBordo(x, a, b)) via.push(s); }   // lo stesso bordo, già preso
    });
    for (const [t0, t1] of vstMeno([0, 1], via)) if ((t1 - t0) * L > 1e-3) bordi.push([pSomma(a, pPer(d, t0 * L)), pSomma(a, pPer(d, t1 * L))]);
  }));
  return { bordi, anelli: vstCatena(bordi) || P.map(punti => ({ punti, isole: [] })) };
}
const vstSulBordo = (P, a, b) => P.some((p, i) => { const q = P[(i + 1) % P.length], L = pDist(p, q); return L > 1e-6 && [a, b].every(x => Math.abs(edilVettore(pMeno(q, p), pMeno(x, p))) / L < 1e-4); });
// i bordi, tutti con il pieno a sinistra, messi uno dietro l'altro fino a chiudere; null se non tornano
function vstCatena(bordi) {
  const resta = bordi.map(b => b.slice()), giri = [];
  while (resta.length) {
    const giro = resta.shift(), primo = giro[0];
    for (let guardia = bordi.length + 1; pDist(giro[giro.length - 1], primo) > 3e-3 || giro.length < 4; guardia--) {
      if (guardia < 0) return null;
      const fine = giro[giro.length - 1], u = pMeno(fine, giro[giro.length - 2]), vicini = resta.map((b, i) => [i, pDist(b[0], fine)]).filter(x => x[1] < 3e-3);
      if (!vicini.length) { if (pDist(fine, primo) <= 3e-3) break; return null; }
      const svolta = i => { const w = pMeno(resta[i][1], resta[i][0]); return Math.atan2(edilVettore(u, w), edilScalare(u, w)); };
      const [i] = vicini.reduce((m, x) => (svolta(x[0]) < svolta(m[0]) ? x : m));
      giro.push(resta.splice(i, 1)[0][1]);
    }
    giro.pop();
    const netto = giro.length > 3 ? mdlDritto(giro) : giro;
    if (netto.length >= 3) giri.push(netto);
  }
  const area = g => g.reduce((t, p, i) => t + edilVettore(p, g[(i + 1) % g.length]), 0), pieni = giri.filter(g => area(g) > 0), vuoti = giri.filter(g => area(g) < 0);
  return pieni.map(punti => ({ punti, isole: vuoti.filter(v => poligonoContiene(punti, pMedio(v[0], v[1]))).map(v => ({ punti: v })) }));
}
