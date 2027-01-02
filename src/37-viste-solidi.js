// VISTE, PRIMA PARTE: dai piani ai solidi. Motore, senza pagina: si prova con node (prove/viste.test.mjs). Contratti, O.
//   vstSolidi(doc, livello) -> { corpi, avvisi }     corpo: { id, tipo, piano, ruolo, materia, famiglia, lucido, celle }     cella: { facce: [{ n, punti }] }
// Una cella è un poliedro convesso chiuso, con i punti [x, y, z] nelle coordinate dell'edificio e le facce viste da fuori in senso antiorario.
// Un muro con una finestra è fatto di quattro celle: convesse, perché tagliarle con un piano e sapere che cosa coprono sono conti brevi ed esatti.
// Le linee fra una cella e l'altra non si vedono: le toglie vstSpigoli (37-viste-spigoli.js).

const VST_TELAIO = 0.06, VST_VETRO = 0.02, VST_ANTA = 0.045;   // infissi: larghezza del telaio, spessore del vetro e dell'anta. Misure di disegno, non di un prodotto
const VST_SOLETTA = 0.15;   // spessore della soletta di una scala, sotto lo spigolo interno dei gradini. Misura di disegno
const VST_FORME = {};       // tipo -> (oggetto, { doc, piano, tetti, muro }) => [{ ruolo, famiglia, celle }], nelle coordinate del disegno con z vera
const vstForma = (tipo, fai) => { VST_FORME[tipo] = fai; };

// ---------- tre dimensioni ----------
const v3Meno = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const v3Somma = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const v3Per = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const v3Scalare = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const v3Croce = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const v3Lungo = a => Math.hypot(a[0], a[1], a[2]);
const v3Uno = a => v3Per(a, 1 / (v3Lungo(a) || 1));
// vstNormale(punti) -> la normale di un poligono piano (metodo di Newell: regge anche con tre punti in fila)
function vstNormale(punti) {
  const n = [0, 0, 0];
  for (let i = 0; i < punti.length; i++) { const a = punti[i], b = punti[(i + 1) % punti.length]; n[0] += (a[1] - b[1]) * (a[2] + b[2]); n[1] += (a[2] - b[2]) * (a[0] + b[0]); n[2] += (a[0] - b[0]) * (a[1] + b[1]); }
  return v3Lungo(n) < 1e-10 ? null : v3Uno(n);
}
function vstFaccia(punti) {
  const puliti = punti.filter((p, i) => v3Lungo(v3Meno(p, punti[(i + 1) % punti.length])) > 1e-6), n = puliti.length >= 3 ? vstNormale(puliti) : null;
  return n ? { n, punti: puliti } : null;
}

// ---------- celle ----------
// vstPrisma(poligono convesso, sotto, sopra) -> una cella. sotto e sopra: una quota, oppure una funzione lineare del punto
function vstPrisma(poligono, sotto, sopra) {
  const P = mdlConvesso(poligono) < 0 ? poligono.slice().reverse() : poligono, z = (f, p) => (typeof f === 'function' ? f(p) : f), giu = P.map(p => [p[0], p[1], z(sotto, p)]), su = P.map(p => [p[0], p[1], z(sopra, p)]), n = P.length;
  if (!su.some((p, i) => p[2] - giu[i][2] > 1e-6)) return null;
  const facce = [vstFaccia(su), vstFaccia(giu.slice().reverse()), ...P.map((_, i) => { const j = (i + 1) % n; return vstFaccia([giu[i], giu[j], su[j], su[i]]); })].filter(Boolean);
  return facce.length >= 4 ? { facce } : null;
}
// vstMossa(cella, f): la stessa cella spostata senza girarla: le normali restano quelle
const vstMossa = (c, f) => ({ ...c, facce: c.facce.map(x => ({ ...x, punti: x.punti.map(f) })) });
// vstTaglia(cella, n, d) -> la parte dove n per p <= d, con la faccia del taglio segnata "taglio"; la cella stessa se non si tocca, null se non resta nulla
function vstTaglia(cella, n, d) {
  let tocca = false, resta = false;
  for (const f of cella.facce) for (const p of f.punti) { const k = v3Scalare(n, p) - d; if (k > 1e-7) tocca = true; else if (k < -1e-7) resta = true; }
  if (!tocca) return cella;
  if (!resta) return null;
  const facce = [], bordo = [];
  for (const f of cella.facce) {
    const v = f.punti.map(p => { const k = v3Scalare(n, p) - d; return Math.abs(k) < 1e-7 ? 0 : k; }), nuovi = [];
    f.punti.forEach((p, i) => {
      const j = (i + 1) % f.punti.length, q = f.punti[j];
      if (v[i] <= 0) { nuovi.push(p); if (v[i] === 0) bordo.push(p); }
      if (v[i] * v[j] < 0) { const x = v3Somma(p, v3Meno(q, p), v[i] / (v[i] - v[j])); nuovi.push(x); bordo.push(x); }
    });
    const nuova = nuovi.length >= 3 ? vstFaccia(nuovi) : null;
    if (nuova) facce.push({ ...f, n: f.n, punti: nuova.punti });
  }
  // il taglio di un convesso è convesso: i suoi punti in giro intorno al centro
  const c = v3Per(bordo.reduce((s, p) => v3Somma(s, p), [0, 0, 0]), 1 / (bordo.length || 1)), u = v3Uno(Math.abs(n[2]) < 0.9 ? v3Croce([0, 0, 1], n) : v3Croce([0, 1, 0], n)), w = v3Croce(n, u);
  const giro = bordo.map(p => { const q = v3Meno(p, c); return [Math.atan2(v3Scalare(q, w), v3Scalare(q, u)), p]; }).sort((a, b) => a[0] - b[0]).map(x => x[1]), chiusa = vstFaccia(giro);
  if (chiusa) facce.push({ n: n.slice(), punti: chiusa.punti, taglio: true });
  return facce.length >= 4 ? { ...cella, facce } : null;
}
// vstTriangoli(punti, fori) -> triangoli che riempiono un poligono qualsiasi con i suoi fori
function vstTriangoli(punti, fori = []) {
  const area = g => g.reduce((t, p, i) => t + edilVettore(p, g[(i + 1) % g.length]), 0), verso = (g, s) => (area(g) * s < 0 ? g.slice().reverse() : g.slice());
  let P = verso(punti, 1);
  // ogni foro si unisce al contorno con un ponte, a partire da quello più a destra
  for (const f of fori.map(g => verso(g, -1)).sort((a, b) => Math.max(...b.map(p => p[0])) - Math.max(...a.map(p => p[0])))) {
    const k = f.reduce((m, p, i) => (p[0] > f[m][0] ? i : m), 0), da = f[k], libero = q => [P, ...fori].every(g => g.every((a, i) => { const b = g[(i + 1) % g.length]; return [da, q].some(x => pUguali(x, a, 1e-9) || pUguali(x, b, 1e-9)) || !segIncrocio(da, q, a, b); }));
    const dentro = (i, q) => { const a = P[(i - 1 + P.length) % P.length], b = P[i], c = P[(i + 1) % P.length], s = edilVettore(pMeno(b, a), pMeno(c, b)) >= 0, x = edilVettore(pMeno(b, a), pMeno(q, b)) > 0, y = edilVettore(pMeno(c, b), pMeno(q, b)) > 0; return s ? x && y : x || y; };
    const scelte = P.map((q, i) => [pDist(q, da), i]).sort((a, b) => a[0] - b[0]), t = scelte.find(([, i]) => dentro(i, da) && libero(P[i])) || scelte[0], i = t[1];
    P = [...P.slice(0, i + 1), ...f.slice(k), ...f.slice(0, k + 1), ...P.slice(i)];
  }
  const fuori = [], in_ = (p, a, b, c) => edilVettore(pMeno(b, a), pMeno(p, a)) > 1e-12 && edilVettore(pMeno(c, b), pMeno(p, b)) > 1e-12 && edilVettore(pMeno(a, c), pMeno(p, c)) > 1e-12;
  for (let guardia = P.length * 3; P.length > 3 && guardia > 0; guardia--) {
    let fatto = false;
    for (let i = 0; i < P.length && !fatto; i++) {
      const a = P[(i - 1 + P.length) % P.length], b = P[i], c = P[(i + 1) % P.length], k = edilVettore(pMeno(b, a), pMeno(c, b));
      if (Math.abs(k) < 1e-12) { P.splice(i, 1); fatto = true; } else if (k > 0 && !P.some(p => in_(p, a, b, c))) { fuori.push([a, b, c]); P.splice(i, 1); fatto = true; }
    }
    if (!fatto) break;
  }
  if (P.length === 3 && area(P) > 1e-12) fuori.push(P);
  return fuori;
}
// vstEstrusi(punti, fori, sotto, sopra) -> celle: una se il poligono è convesso e senza fori, altrimenti una per triangolo
const vstEstrusi = (punti, fori, sotto, sopra) => (!(fori && fori.length) && mdlConvesso(punti) ? [punti] : vstTriangoli(punti, fori)).map(p => vstPrisma(p, sotto, sopra)).filter(Boolean);

// ---------- muri ----------
// vstCima(x, punto) -> { z, piani }: fin dove arriva ciò che non dice la sua altezza: il soffitto, o l'intradosso del tetto che gli sta sopra.
// piani: con un tetto a falde i piani [n, d] che tagliano la cella
function vstCima({ piano, tetti }, punto) {
  const t = tetti.find(x => poligonoContiene(x.o.contorno, punto) || x.o.contorno.some((a, i) => segDistanza(punto, a, x.o.contorno[(i + 1) % x.o.contorno.length]) < 0.01));
  if (!t) return { z: piano.quota + piano.altezza, piani: [] };
  if (t.o.forma !== 'falde') return { z: t.imposta, piani: [] };
  return { z: t.imposta + t.t.alto + 1, piani: t.t.lati.filter(l => l.falda).map(l => { const n = [-l.n[0] * t.t.k, -l.n[1] * t.t.k, 1], L = v3Lungo(n); return [v3Per(n, 1 / L), (t.imposta - edilScalare(l.a, l.n) * t.t.k) / L]; }) };
}
const vstSotto = (celle, piani) => piani.reduce((v, [n, d]) => v.map(c => vstTaglia(c, n, d)).filter(Boolean), celle);
// vstMuro: fra un'apertura e l'altra il muro è pieno; dove c'è un'apertura restano la parte sotto e quella sopra. intero: senza le aperture
function vstMuro(o, x, intero = false) {
  const quadro = edilQuadro(x.doc), m = quadro.perId.get(o.id);
  if (!m || !(m.L > EPS)) return [];
  const Q = x.piano.quota, cima = o.altezza ? { z: Q + o.altezza, piani: [] } : vstCima(x, edilPunto(m, m.L / 2, m.c)), altri = quadro.presso(rqAllarga(m.rq, 0.01)).filter(y => y !== m && !y.pilastro);
  const vani = (intero ? [] : m.vani).map(v => { const a = mdlAlzato(x.doc, docOggetto(x.doc, v.id), x.piano); return { ...v, da: Q + a.da, a: Q + a.a }; }), celle = [];
  const angolo = (s, lato) => (s <= EDIL_TOLL ? m.capi[0][lato] : s >= m.L - EDIL_TOLL ? m.capi[1][lato] : edilPunto(m, s, m[lato]));
  const passi = (s0, s1) => { if (!m.curva) return [s0, s1]; const n = Math.max(1, Math.ceil((s1 - s0) / m.curva.r * 180 / Math.PI / 7.5)); return Array.from({ length: n + 1 }, (_, i) => s0 + (s1 - s0) * i / n); };
  const pezzo = (s0, s1, z0, z1) => {
    if (s1 - s0 < EDIL_TOLL || z1 - z0 < 1e-4) return;
    const v = passi(s0, s1);
    for (let i = 0; i + 1 < v.length; i++) {
      let q = [angolo(v[i], 'lo'), angolo(v[i + 1], 'lo'), angolo(v[i + 1], 'hi'), angolo(v[i], 'hi')];
      // un muro che ne incontra un altro si ferma alla sua faccia
      if (!m.curva) { const a = m.capi[0].unito || v[i] > EDIL_TOLL ? [] : altri, b = m.capi[1].unito || v[i + 1] < m.L - EDIL_TOLL ? [] : altri; q = [tplFinoA(q[1], q[0], a), tplFinoA(q[0], q[1], b), tplFinoA(q[3], q[2], b), tplFinoA(q[2], q[3], a)]; }
      if (mdlArea(q) > 1e-7) celle.push(...vstEstrusi(q, null, z0, z1).map(c => (m.curva ? { ...c, tonda: true } : c)));
    }
  };
  let s = 0;
  for (const v of vani) {
    pezzo(s, v.s0, Q, cima.z);
    const da = Math.max(s, v.s0), a = Math.max(s, v.s1);
    pezzo(da, a, Q, Math.min(v.da, cima.z)); pezzo(da, a, v.a, cima.z);
    s = a;
  }
  pezzo(s, m.L, Q, cima.z);
  return [{ ruolo: 'muro', celle: vstSotto(celle, cima.piani) }];
}
// vstInfisso: telaio, ante e vetri nella mezzeria del muro, chiusi. Un vano senza serramento non ha nulla
function vstInfisso(o, x) {
  const { muro: m, dentro } = edilOspite(x.doc, o);
  if (o.anta === 'nessuna') return [];
  const [a, b] = edilEstremi(o), L = o.larghezza, u = pPer(pMeno(b, a), 1 / (pDist(a, b) || 1)), n = [-u[1], u[0]], z = mdlAlzato(x.doc, o, x.piano), Q = x.piano.quota, T = Math.min(VST_TELAIO, L / 6), H0 = Q + z.da, H1 = Q + z.a;
  if (!(H1 - H0 > 2 * T) || (m && !dentro)) return [];
  const spesso = Math.min(0.08, m ? m.t : o.spessore || 0.1), pezzo = (s0, s1, z0, z1, t) => vstPrisma([[s0, -t / 2], [s1, -t / 2], [s1, t / 2], [s0, t / 2]].map(([s, d]) => pSomma(a, pSomma(pPer(u, s), pPer(n, d)))), z0, z1);
  const finestra = o.tipo === 'finestra', ante = abaQuanteAnte(o, (tplDelPezzo(x.doc, o) || {}).altri), basso = finestra ? H0 + T : H0, telaio = [pezzo(0, T, H0, H1, spesso), pezzo(L - T, L, H0, H1, spesso), pezzo(T, L - T, H1 - T, H1, spesso)], anta = [], vetro = [];
  if (finestra) telaio.push(pezzo(T, L - T, H0, H0 + T, spesso));
  const largo = (L - 2 * T) / ante;
  for (let i = 0; i < ante; i++) {
    const s0 = T + largo * i, s1 = s0 + largo;
    if (!finestra && !o.vetrata) { anta.push([pezzo(s0, s1, basso, H1 - T, VST_ANTA)]); continue; }
    const t = Math.min(T, largo / 5);   // ogni anta vetrata ha il suo telaio
    anta.push([pezzo(s0, s0 + t, basso, H1 - T, VST_ANTA), pezzo(s1 - t, s1, basso, H1 - T, VST_ANTA), pezzo(s0 + t, s1 - t, H1 - T - t, H1 - T, VST_ANTA), pezzo(s0 + t, s1 - t, basso, basso + t, VST_ANTA)]);
    vetro.push(pezzo(s0 + t, s1 - t, basso + t, H1 - T - t, VST_VETRO));
  }
  // ogni anta è una famiglia a sé: fra due ante la linea resta
  return [{ ruolo: 'telaio', famiglia: o.id, celle: telaio }, ...anta.map((celle, i) => ({ ruolo: 'anta', famiglia: o.id + '/' + i, celle })), { ruolo: 'vetro', famiglia: o.id + '/vetro', celle: vetro }];
}
vstForma('muro', (o, x) => vstMuro(o, x));
vstForma('porta', vstInfisso);
vstForma('finestra', vstInfisso);

// ---------- gli altri elementi ----------
vstForma('pilastro', (o, x) => {
  const cima = o.altezza ? { z: x.piano.quota + o.altezza, piani: [] } : vstCima(x, o.pos), p = o.forma === 'circolare' ? edilPilastroPunti(o).filter((_, i) => i % 2 === 0) : edilPilastroPunti(o);
  return [{ ruolo: 'pilastro', celle: vstSotto([vstPrisma(p, x.piano.quota, cima.z)].filter(Boolean).map(c => (o.forma === 'circolare' ? { ...c, tonda: true } : c)), cima.piani) }];
});
vstForma('trave', (o, x) => { const z = mdlAlzato(x.doc, o, x.piano); return [{ ruolo: 'trave', celle: [vstPrisma(mdlTravePunti(o), x.piano.quota + z.da, x.piano.quota + z.a)] }]; });
vstForma('solaio', (o, x) => { const z = mdlAlzato(x.doc, o, x.piano); return [{ ruolo: 'solaio', celle: vstEstrusi(o.contorno, (o.fori || []).map(f => f.punti), x.piano.quota + z.da, x.piano.quota + z.a) }]; });
vstForma('tetto', (o, x) => {
  const qui = x.tetti.find(t => t.o === o);
  if (!qui) return [];
  const { t, imposta } = qui, alto = mdlTettoSpesso(o), z = p => imposta + t.z(p);
  if (o.forma === 'falde') return [{ ruolo: 'tetto', famiglia: 'tetto', celle: t.falde.map(f => { const l = t.lati.find(y => y.i === f.lato), piana = p => imposta + edilScalare(pMeno(p, l.a), l.n) * t.k; return vstPrisma(f.punti, piana, p => piana(p) + alto); }) }];
  const celle = [vstPrisma(t.contorno, imposta, imposta + alto)];
  if (o.parapetto && o.muretto) { const dentro = mdlRientra(t.contorno, o.muretto), n = dentro.length; t.contorno.forEach((p, i) => celle.push(vstPrisma([p, t.contorno[(i + 1) % n], dentro[(i + 1) % n], dentro[i]], imposta + alto, imposta + alto + o.parapetto))); }
  return [{ ruolo: 'tetto', celle }];
});
// Una scala è fatta di un pezzo per gradino. Nei tratti dritti la soletta è inclinata, nelle svolte e nei ripiani è piana
vstForma('scala', (o, x) => {
  if (o.piano === 'arrivo') return [];   // è la scala del piano di sotto, vista dall'alto
  const g = scaGeo(o), u = pPolare([0, 0], 1, o.angolo), q0 = edilLocale(o.pos, u, [-u[1], u[0]]), q = ([a, b]) => q0(a, o.svolta === 'dx' ? -b : b), Q = x.piano.quota, sp = VST_SOLETTA * Math.hypot(1, g.alzata / o.pedata), celle = [];
  const lungoDi = (linea, p) => { let fatto = 0, meglio = [Infinity, 0]; for (let i = 0; i + 1 < linea.length; i++) { const d = segDistanza(p, linea[i], linea[i + 1]), L = pDist(linea[i], linea[i + 1]); if (d < meglio[0] - 1e-9) meglio = [d, fatto + Math.min(L, pDist(linea[i], segVicino(p, linea[i], linea[i + 1])))]; fatto += L; } return meglio[1]; };
  const fra = (linea, a, b) => { const da = lungoDi(linea, a), fino = lungoDi(linea, b); let fatto = 0; return linea.filter((p, i) => { if (i) fatto += pDist(linea[i - 1], p); return fatto > da + 1e-4 && fatto < fino - 1e-4; }); };
  for (let i = 0; i + 1 < g.alzate.length; i++) {
    const a = g.bordo(g.alzate[i]), b = g.bordo(g.alzate[i + 1]), su = Q + (i + 1) * g.alzata, giro = [a[0], ...fra(g.dx, a[0], b[0]), b[0], b[1], ...fra(g.sx, a[1], b[1]).reverse(), a[1]];
    const ripiano = g.alzate[i + 1] - g.alzate[i] > o.pedata + 1e-6, da = pMedio(a[0], a[1]), d = pMeno(pMedio(b[0], b[1]), da), dritto = !ripiano && Math.abs(edilVettore(pMeno(a[1], a[0]), pMeno(b[1], b[0]))) < 1e-9, L2 = edilScalare(d, d);
    const sotto = dritto ? p => su - g.alzata - sp + edilScalare(pMeno(p, da), d) / L2 * g.alzata : su - g.alzata - VST_SOLETTA, netti = mdlDritto(giro);
    // la pendenza si misura nelle coordinate della scala: il punto del disegno torna indietro
    const pezzi = mdlConvesso(netti) ? [netti] : vstTriangoli(netti);
    for (const p of pezzi) { const alte = new Map(p.map(v => [q(v), typeof sotto === 'function' ? sotto(v) : sotto])), vere = [...alte.keys()], z = v => alte.get(v), c = vstPrisma(vere, z, su), sopra = c && vstTaglia(c, [0, 0, -1], -Q); if (sopra) celle.push(sopra); }
  }
  return [{ ruolo: 'scala', famiglia: 'scala', celle }];
});
vstForma('rampa', (o, x) => {
  const g = scaRampa(o), u = pPolare([0, 0], 1, o.angolo), q = edilLocale(o.pos, u, [-u[1], u[0]]), h = o.larghezza / 2, s = [0, ...g.bordi, o.lunghezza], celle = [];
  for (let i = 0, z = x.piano.quota; i + 1 < s.length; i++) { const sale = i % 2 === 0 ? (s[i + 1] - s[i]) * o.pendenza / 100 : 0, p = [q(s[i], -h), q(s[i + 1], -h), q(s[i + 1], h), q(s[i], h)], z0 = z; celle.push(vstPrisma(p, x.piano.quota, v => (v === p[0] || v === p[3] ? z0 : z0 + sale))); z += sale; }
  return [{ ruolo: 'scala', famiglia: 'scala', celle }];
});

// ---------- tutto l'edificio ----------
// vstSolidi(doc, livello) -> { corpi, avvisi }. Si rifà solo quando cambiano muri, aperture, piani, solai, tetti, scale o arredi.
// livello: quanto sono precisi gli arredi, 50, 100 o 200 (38-arredi-forme.js); l'edificio è sempre lo stesso
const VST_FATTI = new WeakMap(), VST_FAMIGLIA = 'opera';   // muri, solai, pilastri, travi: la stessa famiglia, perché su una facciata piana non c'è una linea a ogni solaio
// ciò che una forma può guardare: il piano e i tetti che ha sopra
const vstContesto = (doc, piano, oggetti, livello = 50) => ({ doc, piano, livello, tetti: oggetti.filter(o => o.tipo === 'tetto').map(o => ({ o, t: mdlTetto(o), imposta: piano.quota + (o.quota ?? piano.altezza) })).filter(t => t.t) });
const vstChiave = doc => docVolte(doc, 'muri') + '/' + docVolte(doc, 'modello');
// gli arredi che hanno una forma, tenuti finché non cambia nulla che li riguardi: se sono gli stessi oggetti, i solidi non si rifanno
const VST_ARREDI = new WeakMap();
function vstArredi(doc) {
  const k = ['arredi', 'blocchi', 'lucidi'].map(c => docVolte(doc, c)).join(), prima = VST_ARREDI.get(doc.oggetti);
  if (prima && prima.k === k) return prima.suoi;
  const blocchi = doc.blocchi, trovati = arrSuoi(doc), uguali = prima && prima.suoi.length === trovati.length && trovati.every((o, i) => o === prima.suoi[i] && blocchi[o.blocco] === prima.di[i]), suoi = uguali ? prima.suoi : trovati;
  VST_ARREDI.set(doc.oggetti, { k, suoi, di: suoi.map(o => blocchi[o.blocco]) });
  return suoi;
}
function vstSolidi(doc, livello = 50) {
  const chiave = vstChiave(doc), arredi = vstArredi(doc);
  let fatto = VST_FATTI.get(doc.oggetti);
  if (!(fatto && fatto.chiave === chiave && fatto.piani === doc.piani && fatto.arredi === arredi)) VST_FATTI.set(doc.oggetti, fatto = { chiave, piani: doc.piani, arredi, livelli: {} });
  const quale = arredi.length ? livello : 50;   // senza arredi i livelli sono uguali
  return fatto.livelli[quale] || (fatto.livelli[quale] = vstSolidiNuovi(doc, quale));
}
function vstSolidiNuovi(doc, livello) {
  const quadro = mdlQuadro(doc), corpi = [], mancano = [];
  for (const { piano, oggetti } of quadro.piani) {
    const contesto = vstContesto(doc, piano, oggetti, livello), O = piano.origine;
    for (const o of oggetti) {
      const fai = VST_FORME[o.tipo];
      if (!fai) continue;
      let pezzi = [];
      try { pezzi = fai(o, contesto); } catch (e) { mancano.push(o.id); }   // una misura impossibile lascia fuori quel pezzo, non tutto l'edificio
      for (const { ruolo, materia, famiglia = VST_FAMIGLIA, celle, spigoli } of pezzi) {
        const qui = p => [p[0] - O[0], p[1] - O[1], p[2]], vere = celle.filter(Boolean).map(c => vstMossa(c, qui));
        if (vere.length) corpi.push({ id: o.id, tipo: o.tipo, piano: piano.id, ruolo, ...(materia ? { materia } : {}), famiglia, lucido: o.lucido, celle: vere, ...(spigoli ? { spigoli: spigoli.map(s => ({ ...s, a: qui(s.a), b: qui(s.b) })) } : {}) });
      }
    }
  }
  return { corpi, avvisi: [...mdlAvvisi(doc), ...(mancano.length ? [conta(mancano.length, 'elemento senza', 'elementi senza') + ' forma: le misure non vanno'] : [])] };
}
// vstScatola(corpi) -> [[x, y, z] minimo, massimo], null se non c'è nulla
function vstScatola(corpi) {
  const a = [Infinity, Infinity, Infinity], b = [-Infinity, -Infinity, -Infinity];
  for (const c of corpi) for (const x of c.celle) for (const f of x.facce) for (const p of f.punti) for (let i = 0; i < 3; i++) { if (p[i] < a[i]) a[i] = p[i]; if (p[i] > b[i]) b[i] = p[i]; }
  return a[0] <= b[0] ? [a, b] : null;
}
