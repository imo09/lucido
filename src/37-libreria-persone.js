// PERSONE, ACCESSIBILITÀ, SERRAMENTI, NUOVI ARREDI, BICICLETTE, MANOVRE E PARCHEGGI. Voci del catalogo (37-libreria.js). Motore, senza pagina.
// Gli aiuti di disegno libL, libR, libC... e quelli di 37-libreria-urbana.js vengono dopo in ordine di file: qui si usano solo dentro le funzioni.
// Misure dalle fonti citate voce per voce; dove la fonte non le scrive lo dice la nota. Ciò che tocca una norma è "da verificare".

// ---------- figure: sagome fatte di arti ----------
// Un arto è [x1, y1, r1, x2, y2, r2]: la forma che avvolge due cerchi (con tre numeri è un cerchio solo). Una figura è un elenco di strati, dal più
// vicino a chi guarda al più lontano: di ognuno si disegna il contorno unito, senza ciò che gli strati davanti nascondono.
const prsTratto = o => ({ ...o, tipoLinea: 'tratteggiata' });
const prsSpezzata = (punti, chiusa = false) => ({ tipo: 'polilinea', chiusa, punti });
const prsTondo = n => Math.round(n * 100) / 100;
const prsDue = f => [-1, 1].flatMap(f);   // la stessa cosa a sinistra e a destra
// prsProva(arto) -> { box, distanza(x, y) }: il rettangolo che lo contiene, e quanto un punto è lontano dal suo bordo (negativo se è dentro)
function prsProva([x1, y1, r1, x2 = x1, y2 = y1, r2 = r1]) {
  const dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy) || 1e-9, k = d < 1e-6 ? 0 : (r2 - r1) / d, q = k / Math.sqrt(1 - k * k);
  return { box: [Math.min(x1 - r1, x2 - r2), Math.min(y1 - r1, y2 - r2), Math.max(x1 + r1, x2 + r2), Math.max(y1 + r1, y2 + r2)],
    distanza: d < 1e-6 ? (x, y) => Math.sqrt((x - x1) * (x - x1) + (y - y1) * (y - y1)) - r1 : (x, y) => { const u = ((x - x1) * dx + (y - y1) * dy) / d, v = Math.abs((x - x1) * dy - (y - y1) * dx) / d, s = Math.min(d, Math.max(0, u + q * v)); return Math.sqrt((u - s) * (u - s) + v * v) - r1 - k * s; } };
}
function prsGiro([x1, y1, r1, x2 = x1, y2 = y1, r2 = r1], n = 7) {   // il contorno di un arto, in senso antiorario
  const d = Math.hypot(x2 - x1, y2 - y1), a = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI, t = d < 1e-6 ? 90 : Math.acos((r1 - r2) / d) * 180 / Math.PI;
  return [...libCurva(x2, y2, r2, r2, a - t, a + t, n), ...libCurva(x1, y1, r1, r1, a + t, a + 360 - t, n)];
}
// prsFuori(punti, chiusa, [[arto, tolleranza], ...], suo) -> i pezzi della spezzata che stanno fuori da tutti gli arti. Se la spezzata è il contorno
// di un arto (suo), le distanze si contano da quello: dove due arti hanno lo stesso cerchio il conto è zero, e la tolleranza ne sceglie uno
function prsFuori(punti, chiusa, arti, suo) {
  const giro = chiusa ? [...punti, punti[0]] : punti, pezzi = [], tra = (p, q, k) => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k], xx = giro.map(p => p[0]), yy = giro.map(p => p[1]), rq = [Math.min(...xx), Math.min(...yy), Math.max(...xx), Math.max(...yy)];
  const vicini = arti.map(([a, e]) => ({ ...prsProva(a), e })).filter(({ box }) => box[0] <= rq[2] && box[2] >= rq[0] && box[1] <= rq[3] && box[3] >= rq[1]);   // contano solo gli arti che la toccano
  if (!vicini.length) return [giro];
  const mio = suo && prsProva(suo).distanza, fuori = ([x, y]) => { let d; return vicini.every(({ box, distanza, e }) => x < box[0] - 0.01 || x > box[2] + 0.01 || y < box[1] - 0.01 || y > box[3] + 0.01 || distanza(x, y) - (d === undefined ? d = mio ? mio(x, y) : 0 : d) > e); };
  let ora = fuori(giro[0]), pezzo = ora ? [giro[0]] : null;
  for (let i = 1; i < giro.length; i++) {
    const da = giro[i - 1], a = giro[i], n = Math.max(2, Math.ceil(Math.hypot(a[0] - da[0], a[1] - da[1]) / 0.045));
    for (let j = 1; j <= n; j++) {
      if (fuori(j === n ? a : tra(da, a, j / n)) === ora) continue;
      let k1 = (j - 1) / n, k2 = j / n;
      for (let g = 0; g < 10; g++) { const k = (k1 + k2) / 2; if (fuori(tra(da, a, k)) === ora) k1 = k; else k2 = k; }
      const q = tra(da, a, k2);
      if (ora) { pezzo.push(q); pezzi.push(pezzo); pezzo = null; } else pezzo = [q];
      ora = !ora;
    }
    if (pezzo) pezzo.push(a);
  }
  if (pezzo) pezzi.push(pezzo);
  if (chiusa && pezzi.length > 1 && pezzi[0][0] === giro[0] && pezzo) pezzi[0] = [...pezzi.pop(), ...pezzi[0].slice(1)];
  return pezzi;
}
// il contorno unito di uno strato, nascosto dagli arti che ha davanti: i pezzi si riattaccano ognuno al più vicino. "rado": la distanza minima fra i
// punti; da lontano è grande, e spariscono anche i vuoti piccoli
const PRS_SAGOME = new Map();   // le stesse figure tornano a più scale e in più voci: si calcolano una volta
function prsSagoma(arti, davanti = [], n = 6, rado = 0.002) {
  const chiave = JSON.stringify([arti, davanti, n, rado]);
  if (PRS_SAGOME.has(chiave)) return PRS_SAGOME.get(chiave);
  const lontani = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]), capo = rado > 0.01 ? 0.08 : 0.025, fatte = [];
  const pezzi = arti.flatMap((a, i) => prsFuori(prsGiro(a, n), true, [...arti.flatMap((b, j) => j === i ? [] : [[b, j < i ? 1e-5 : -1e-5]]), ...davanti.map(b => [b, 0])], a)).filter(p => p.slice(1).reduce((s, q, i) => s + lontani(q, p[i]), 0) > 0.004);
  while (pezzi.length) {
    let linea = pezzi.shift();
    for (;;) {   // avanti finché c'è un pezzo che comincia dove questo finisce, più vicino del suo stesso inizio; poi indietro
      const [i, d] = pezzi.reduce((m, p, k) => lontani(p[0], linea.at(-1)) < m[1] ? [k, lontani(p[0], linea.at(-1))] : m, [-1, Math.min(capo, lontani(linea[0], linea.at(-1)))]);
      if (i >= 0) { linea = [...linea, ...pezzi.splice(i, 1)[0]]; continue; }
      const [j] = pezzi.reduce((m, p, k) => lontani(p.at(-1), linea[0]) < m[1] ? [k, lontani(p.at(-1), linea[0])] : m, [-1, d]);
      if (j < 0) break;
      linea = [...pezzi.splice(j, 1)[0], ...linea];
    }
    const chiusa = linea.length > 3 && lontani(linea[0], linea.at(-1)) < capo, punti = linea.reduce((v, p, i) => { if (!v.length || lontani(p, v.at(-1)) > rado || (!chiusa && i === linea.length - 1)) v.push(p); return v; }, []);
    if (chiusa && lontani(punti[0], punti.at(-1)) <= rado) punti.pop();
    const giro = punti.slice(1).reduce((s, p, i) => s + lontani(p, punti[i]), 0);
    if (punti.length > 1 && (rado < 0.01 || giro > 0.45)) fatte.push(prsSpezzata(punti, chiusa));
  }
  PRS_SAGOME.set(chiave, fatte);
  return fatte;
}
// gli stessi segni (linee, spezzate, cerchi) senza ciò che gli arti nascondono
const prsDietro = (oggetti, arti) => oggetti.flatMap(o => {
  const chiusa = o.tipo === 'cerchio' || !!o.chiusa, punti = o.tipo === 'linea' ? [o.da, o.a] : o.tipo === 'cerchio' ? libCurva(...o.centro, o.raggio, o.raggio, 0, 350, 35) : o.punti, pezzi = prsFuori(punti, chiusa, arti.map(a => [a, 0]));   // intero: i capi sono i suoi
  return pezzi.length === 1 && pezzi[0][0] === punti[0] && pezzi[0].at(-1) === (chiusa ? punti[0] : punti.at(-1)) ? [o] : pezzi.filter(p => p.length > 2 || Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]) > 0.008).map(p => ({ ...prsSpezzata(p), ...(o.tipoLinea ? { tipoLinea: o.tipoLinea } : {}) }));
});
// prsFigura(l, { strati, lontano, vicino, minuto }, { davanti, dietro }): la figura a quella scala. "lontano" sono gli strati da 1:200 in su, se non basta unirli tutti; "vicino" e "minuto" sono le linee in più da 1:50 e da 1:20;
// "davanti" sono arti che la coprono, "dietro" segni che copre lei
function prsFigura(l, { strati, lontano = [strati.flat()], vicino = [], minuto = [] }, { davanti = [], dietro = [] } = {}) {
  const tutti = [...davanti, ...strati.flat()];
  return [...(l > 100 ? lontano : strati).flatMap((s, i, v) => prsSagoma(s, [...davanti, ...v.slice(0, i).flat()], l <= 20 ? 10 : 6, l > 100 ? 0.03 : 0.002)), ...prsDietro(dietro, tutti), ...(l <= 50 ? prsDietro(vicino, davanti) : []), ...(l <= 20 ? prsDietro(minuto, davanti) : [])];
}
// una catena di arti: [[x, y, r], [x, y, r], ...]
const prsArti = punti => punti.slice(1).map((p, i) => [...punti[i], ...p]);

// di fianco, rivolta verso le X positive. Si danno anca, spalla, gambe [ginocchio, caviglia, punta] e braccia [gomito, polso]: prima quelle vicine a chi guarda
function prsFianco({ anca, spalla, gambe, braccia, capo = 0, cinta = true }) {
  const a = Math.atan2(spalla[1] - anca[1], spalla[0] - anca[0]) * 180 / Math.PI, lungo = (p, d, lato = 0) => pPolare(pPolare(p, d, a), lato, a - 90), petto = lungo(spalla, -0.05, 0.005), vita = lungo(anca, 0.17), collo = lungo(spalla, 0.09), testa = pPolare(pPolare(spalla, 0.26, a + capo), 0.02, a + capo - 90);
  const gamba = ([g, c, p]) => prsArti([[...anca, 0.1], [...g, 0.062], [...c, 0.042]]).concat([[...c, 0.045, ...p, 0.028]]), braccio = ([g, m]) => [...prsArti([[...spalla, 0.055], [...g, 0.043], [...m, 0.033]]), [...m, 0.034, ...pPolare(m, 0.075, Math.atan2(m[1] - g[1], m[0] - g[0]) * 180 / Math.PI), 0.026]];
  const volto = pPolare(testa, -0.055, a + capo), mezzo = (p, q, k) => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
  const traverso = (p, q, k, r) => { const c = mezzo(p, q, k), g = Math.atan2(q[1] - p[1], q[0] - p[0]) * 180 / Math.PI; return libL(...pPolare(c, r, g + 90), ...pPolare(c, r, g - 90)); };   // un orlo di traverso a un arto
  const [g, c] = gambe[0], [go, po] = braccia[0], bt = braccio(braccia[0]);
  return { strati: [bt, [[...volto, 0.07, ...testa, 0.09]], [...prsArti([[...collo, 0.054], [...petto, 0.12], [...vita, 0.095], [...anca, 0.105]]), ...gamba(gambe[0])], ...gambe.slice(1).map(gamba), ...braccia.slice(1).map(braccio)],
    vicino: [...(cinta ? prsDietro([traverso(anca, vita, 0.45, 0.099)], bt) : []), traverso(go, po, 0.85, 0.035)],
    minuto: [traverso(g, c, 0.9, 0.044), prsSpezzata([[0.05, 0.075], [0.042, 0.02], [-0.012, -0.004], [-0.05, -0.075]].map(([su, avanti]) => pPolare(pPolare(testa, su, a + capo), avanti, a + capo - 90)))] };
}
const PRS_IN_PIEDI = { anca: [-0.01, 0.92], spalla: [-0.015, 1.4], gambe: [[[0, 0.48], [-0.03, 0.075], [0.12, 0.028]]], braccia: [[[-0.03, 1.13], [0.025, 0.9]]] };
const PRS_SEDUTA = { anca: [0, 0.56], spalla: [-0.04, 1.04], gambe: [[[0.42, 0.52], [0.4, 0.075], [0.55, 0.028]], [[0.44, 0.5], [0.47, 0.075], [0.62, 0.028]]], braccia: [[[0.02, 0.78], [0.25, 0.68]]] };

// di fronte; "braccio": il polso e il gomito del braccio destro di chi guarda, se non pende; "seduta": ginocchia in avanti
function prsFronte({ k = 1, su = 0, seduta = false, gomito = [0.215, 1.15], polso = [0.215, 0.9] } = {}) {
  const giu = seduta ? -0.37 : 0, s = y => y + giu, arto = (x, g, p) => [...prsArti([[0.195 * x, s(1.42), 0.053], [...g, 0.041], [...p, 0.032]]), [...p, 0.034, ...pPolare(p, 0.075, Math.atan2(p[1] - g[1], p[0] - g[0]) * 180 / Math.PI), 0.027]];
  const busto = [...prsArti([[0, s(1.5), 0.052], [0, s(1.57), 0.05]]), ...prsDue(x => [[0, s(1.47), 0.055, 0.165 * x, s(1.425), 0.05], ...prsArti([[0.1 * x, s(1.37), 0.085], [0.075 * x, s(1.08), 0.075], [0.085 * x, s(0.9), 0.085]])]), [0, s(1.35), 0.1, 0, s(0.92), 0.1], [0, s(0.85), 0.05]];
  const gambe = prsDue(x => seduta ? [[0.1 * x, 0.52, 0.078, 0.1 * x, 0.1, 0.045], [0.1 * x, 0.05, 0.047, 0.125 * x, 0.036, 0.036]] : [...prsArti([[0.088 * x, 0.88, 0.082], [0.095 * x, 0.48, 0.057], [0.1 * x, 0.1, 0.041]]), [0.1 * x, 0.048, 0.045, 0.125 * x, 0.036, 0.036]]);
  const braccia = [...arto(-1, [-0.215, s(1.15)], seduta ? [-0.14, 0.62] : [-0.215, 0.9]), ...arto(1, [gomito[0], s(gomito[1])], seduta ? [0.14, 0.62] : polso)], testa = [[0, s(1.6), 0.07, 0, s(1.665), 0.085]];
  const f = seduta ? { strati: [testa, braccia, gambe, busto] } : { strati: [testa, [...busto, ...gambe, ...braccia]] };
  Object.assign(f, { vicino: [libL(-0.055, s(1.485), 0, s(1.4), 0.055, s(1.485)), ...(seduta ? [] : [libL(-0.157, 1.0, 0.157, 1.0), libL(0, 1.0, 0, 0.84)])],
    minuto: [prsSpezzata([[-0.082, s(1.64)], [-0.05, s(1.69)], [0.02, s(1.7)], [0.082, s(1.64)]]), ...prsDue(x => [libL((0.1 - 0.042) * x, 0.12, 0.142 * x, 0.12)])] });
  return { strati: f.strati.map(g => g.map(a => a.map((n, i) => n * k + (i % 3 === 1 ? su : 0)))), vicino: libMossi(f.vicino, 0, 0, su, k), minuto: libMossi(f.minuto, 0, 0, su, k) };
}

// dall'alto, rivolta verso le Y positive, con la testa nell'origine. "piedi" e "mani": dove arrivano; "gambe": ginocchia e piedi di chi è seduto
function prsAlto({ mani = [[-0.2, 0.03], [0.2, 0.03]], gomiti = [[-0.207, -0.01], [0.207, -0.01]], piedi = [[-0.085, 0.145], [0.085, 0.145]], sedute = false }) {
  const braccia = [0, 1].map(i => [...prsArti([[(i ? 1 : -1) * 0.18, -0.01, 0.062], [...gomiti[i], 0.045], [...mani[i], 0.035]]), [...mani[i], 0.036, ...pPolare(mani[i], 0.05, 90), 0.026]]);
  const gambe = piedi.map(([x, y], i) => sedute ? [...prsArti([[(i ? 1 : -1) * 0.09, 0, 0.088], [x, Math.min(y - 0.16, 0.47), 0.064], [x, y - 0.13, 0.045]]), [x, y - 0.13, 0.045, x * 1.12, y, 0.038]] : [[x, y - 0.13, 0.045, x * 1.12, y, 0.038]]);
  const testa = [[0, -0.028, 0.08, 0, 0.022, 0.076]], busto = [[-0.17, -0.01, 0.072, 0.17, -0.01, 0.072], [-0.09, -0.015, 0.108, 0.09, -0.015, 0.108], ...braccia.flat()];
  return { strati: [testa, busto, gambe.flat()], lontano: [testa, sedute ? [...busto, ...gambe.flat()] : [[-0.17, -0.01, 0.08, 0.17, -0.01, 0.08]]],
    vicino: [prsSpezzata(libCurva(0, -0.01, 0.1, 0.095, 25, -205, 12))], minuto: [prsSpezzata(libCurva(0, 0.005, 0.08, 0.035, 8, 172, 8)), libL(-0.014, 0.094, 0, 0.114, 0.014, 0.094)] };
}
const prsFigure = (l, elenco) => elenco.flatMap(([f, dx, gradi = 0]) => libMossi(prsFigura(l, f), gradi, dx, 0));
const PRS_CAMMINA = { piedi: [[-0.085, 0.34], [0.085, -0.2]], mani: [[-0.235, -0.13], [0.235, 0.2]], gomiti: [[-0.225, -0.06], [0.225, 0.08]] };
const PRS_SEDUTA_ALTO = { sedute: true, piedi: [[-0.1, 0.62], [0.1, 0.62]], mani: [[-0.13, 0.27], [0.13, 0.27]], gomiti: [[-0.235, 0.08], [0.235, 0.08]] };
const prsSedie = l => libMossi(libSedia(l > 100 ? 100 : l, 0, 0), 180, 0, 0.03);
// sdraiata sulla schiena, lungo Y, con la testa in alto
const PRS_SDRAIATA = { strati: [[[0, 0.8, 0.07, 0, 0.855, 0.083]], [...prsDue(x => [[0, 0.68, 0.052, 0.165 * x, 0.63, 0.05], ...prsArti([[0.1 * x, 0.57, 0.085], [0.075 * x, 0.28, 0.075], [0.088 * x, 0.08, 0.082], [0.1 * x, -0.38, 0.056], [0.11 * x, -0.8, 0.04]]), [0.115 * x, -0.86, 0.042, 0.14 * x, -0.9, 0.034], ...prsArti([[0.195 * x, 0.62, 0.053], [0.255 * x, 0.35, 0.041], [0.25 * x, 0.1, 0.033]]), [0.25 * x, 0.08, 0.034, 0.245 * x, 0.02, 0.026]]), [0, 0.6, 0.1, 0, 0.1, 0.1], [0, 0.72, 0.05, 0, 0.8, 0.05]]],
  vicino: [[0, 0.2]].map(([x, y]) => ({ tipo: 'linea', da: [-0.155, y], a: [0.155, y] })), minuto: [{ tipo: 'polilinea', chiusa: false, punti: [[-0.08, 0.86], [-0.03, 0.9], [0.03, 0.9], [0.08, 0.86]] }, { tipo: 'linea', da: [-0.06, 0.66], a: [0, 0.58] }, { tipo: 'linea', da: [0, 0.58], a: [0.06, 0.66] }] };
// la sedia e il tavolo di fianco: il sedile a 0,45 e, se c'è, il piano che comincia a "da"
const prsSediaFianco = l => [libL(-0.22, 0, -0.2, 0.45), libL(-0.2, 0.45, 0.22, 0.45), libL(0.22, 0.45, 0.24, 0), libL(-0.2, 0.45, -0.27, 0.88), ...(l <= 100 ? [libL(-0.2, 0.42, 0.22, 0.42)] : []), ...(l <= 50 ? [libL(-0.17, 0, -0.16, 0.42), libL(0.18, 0.42, 0.2, 0), libL(-0.235, 0.47, -0.3, 0.88, -0.27, 0.88)] : [])];
const prsTavoloFianco = (l, da, a, alto) => [libR(da, alto - 0.03, a - da, 0.03), libL(a - 0.06, 0, a - 0.06, alto - 0.03), ...(l <= 50 ? [libL(a - 0.1, 0, a - 0.1, alto - 0.03), libL(da + 0.04, alto - 0.03, da + 0.04, alto - 0.1, a - 0.1, alto - 0.1)] : [])];

// ---------- carrozzina ----------
// Di fianco, rivolta verso le X positive: ruota da 0,60, sedile a 0,48, lunga 1,07. Con "persona" la ruota resta davanti a chi siede
const PRS_IN_CARROZZINA = { anca: [-0.17, 0.585], spalla: [-0.215, 1.06], gambe: [[[0.25, 0.545], [0.38, 0.205], [0.5, 0.165]]], braccia: [[[-0.27, 0.79], [-0.06, 0.655]]] };
function prsRuoteFianco(l, persona, tavolo = []) {
  const ruota = [-0.235, 0.3, 0.3], telaio = [libL(-0.26, 0.48, -0.31, 0.92, -0.43, 0.92), libR(-0.26, 0.45, 0.44, 0.035), libL(0.16, 0.45, 0.24, 0.42, 0.4, 0.13, 0.535, 0.13), ...(l <= 100 ? [libL(-0.28, 0.71, 0.08, 0.71, 0.12, 0.485)] : []), ...(l <= 50 ? [libL(0.1, 0.45, 0.1, 0.2, -0.2, 0.2), libL(0.1, 0.24, 0.2, 0.19, 0.2, 0.095)] : [])];
  return [libC(...ruota), libC(0.2, 0.095, 0.095), ...(l <= 100 ? [libC(-0.235, 0.3, 0.255)] : []), ...(l <= 50 ? [libC(-0.235, 0.3, 0.03), libC(0.2, 0.095, 0.02)] : []),
    ...(l <= 20 ? Array.from({ length: 12 }, (_, i) => libL(...pPolare([-0.235, 0.3], 0.03, i * 30), ...pPolare([-0.235, 0.3], 0.255, i * 30))) : []),
    ...(persona ? prsFigura(l, prsFianco(persona), { davanti: [ruota], dietro: [...telaio, ...tavolo] }) : [...prsDietro(telaio, [ruota]), ...tavolo])];
}
// di fronte, larga 0,66; chiusa 0,28
function prsRuoteFronte(l, persona, larga = 0.66) {
  const r = larga / 2, s = r - 0.1, chiusa = larga < 0.5, sedia = [...prsDue(x => [libL(s * x, 0.42, s * x, 0.9, (s + 0.03) * x, 0.95), ...(l <= 100 ? [libRA(x > 0 ? 0.02 * !chiusa : -0.17 * !chiusa - 0.06 * chiusa, 0.1, chiusa ? 0.06 : 0.15, chiusa ? 0.16 : 0.03, 0.012)] : []), ...(l <= 50 ? [libR(s * x - 0.015, 0, 0.03, 0.19), libL((s - 0.03) * x, 0.45, (chiusa ? 0.03 : 0.1) * x, 0.13)] : [])]),
    ...(chiusa ? [libL(-s, 0.47, 0, 0.56, s, 0.47), ...(l <= 100 ? [libL(-s, 0.85, 0, 0.8, s, 0.85)] : [])] : [libR(-s, 0.45, 2 * s, 0.04), ...(l <= 100 ? [libR(-s, 0.56, 2 * s, 0.34), libL(-s, 0.2, s, 0.45), libL(-s, 0.45, s, 0.2)] : [])])];
  return [...prsDue(x => [libRA(x > 0 ? r - 0.035 : -r, 0, 0.035, 0.6, 0.016), ...(l <= 50 ? [libL((r - 0.05) * x, 0.05, (r - 0.05) * x, 0.55)] : []), ...(l <= 20 ? [libL((r - 0.05) * x, 0.3, (r - 0.1) * x, 0.3)] : [])]), ...(persona ? prsFigura(l, prsFronte({ seduta: true, su: 0.085 }), { dietro: sedia }) : sedia)];
}
// dall'alto, rivolta verso le Y positive, con il centro dell'ingombro nell'origine
function prsRuoteAlto(l, persona, dietro = [], davanti = []) {
  const y = 0.17, sedia = [libRA(-0.21, y - 0.28, 0.42, 0.44, 0.03), libR(-0.22, y - 0.33, 0.44, 0.05), ...prsDue(x => [libL(0.2 * x, y - 0.33, 0.2 * x, y - 0.44), libR(x > 0 ? 0.025 : -0.165, y + 0.4, 0.14, 0.135), libL(0.17 * x, y + 0.16, 0.15 * x, y + 0.4), ...(l <= 50 ? [libR(0.245 * x - 0.02, y - 0.24, 0.04, 0.32), libR(0.25 * x - 0.015, y + 0.12, 0.03, 0.19)] : [])])];
  const ruote = prsDue(x => [libRA(x > 0 ? 0.3 : -0.33, y - 0.535, 0.03, 0.6, 0.013), ...(l <= 20 ? [libL(0.285 * x, y - 0.49, 0.285 * x, y + 0.02)] : [])]);
  const figura = prsAlto({ sedute: true, piedi: [[-0.095, 0.81], [0.095, 0.81]], mani: [[-0.315, 0.1], [0.315, 0.1]], gomiti: [[-0.35, -0.03], [0.35, -0.03]], ...(persona || {}) });
  return libMossi(persona ? prsFigura(l, figura, { davanti, dietro: [...sedia, ...ruote, ...libMossi(dietro, 0, 0, y)] }) : [...sedia, ...ruote], 0, 0, -y);
}
// uno spazio da tenere libero, e una freccia che gira
const prsArea = (x, y, w, h) => prsTratto(libR(x, y, w, h));
const prsDavanti = (x, y, w, h) => prsTratto(libL(x, y, x, y + h, x + w, y + h, x + w, y));   // aperto verso il muro: h negativa dall'altra parte
const prsGira = (r, da, a) => { const p = pPolare([0, 0], r, a), v = a > da ? 90 : -90; return [libA(0, 0, r, Math.min(da, a), Math.max(da, a)), libL(...pPolare(p, 0.12, a + v + 155), ...p, ...pPolare(p, 0.12, a + v - 155))]; };

// ---------- serramenti ----------
// un'anta che gira intorno a [x, y]: da vicino ha il suo spessore
const prsAnta = (l, x, y, lunga, gradi, spessa = 0.04) => libMossi([l <= 50 ? libR(0, -spessa / 2, lunga, spessa) : libL(0, 0, lunga, 0)], gradi, x, y);

// Il vano è largo w, a cavallo dell'origine; l'asse X è l'asse del muro e l'interno sta verso le Y positive. Il telaio sta dentro il vano.
const prsTelaio = (l, w, t = 0.12, y = -t / 2) => l <= 50 ? prsDue(s => [libR(s > 0 ? w / 2 - 0.05 : -w / 2, y, 0.05, t)]) : l <= 100 ? prsDue(s => [libL(s * w / 2, y, s * w / 2, y + t)]) : [];
const prsPomolo = (l, x, y) => l <= 20 ? [libC(x, y, 0.025)] : [];
// a vento: ogni anta gira da tutte e due le parti
const prsAVento = (l, w, ante) => { const r = (w - 0.1) / ante; return [...prsTelaio(l, w), ...(ante > 1 ? [-1, 1] : [-1]).flatMap(s => { const x = s * (w / 2 - 0.05);
  return [...prsAnta(l, x, 0, r, 90), ...(l <= 100 ? [prsTratto(libL(x, 0, x, -r))] : []), s < 0 ? libA(x, 0, r, -90, 90) : libA(x, 0, r, 90, 270), ...prsPomolo(l, x, 0), ...(l <= 20 ? [libR(x - 0.03, r - 0.2, 0.06, 0.1)] : [])]; })]; };
const prsABilico = (l, w) => { const r = w - 0.1, x = -w / 2 + 0.05 + r * 0.25; return [...prsTelaio(l, w), ...prsAnta(l, x, -r * 0.25, r, 90), libA(x, 0, r * 0.75, 0, 90), libA(x, 0, r * 0.25, 180, 270), ...(l <= 100 ? [libC(x, 0, 0.03)] : []), ...(l <= 50 ? [prsTratto(libL(-w / 2 + 0.05, 0, w / 2 - 0.05, 0))] : []), ...(l <= 20 ? [libR(x - 0.05, r * 0.6, 0.1, 0.1)] : [])]; };
// pannelli che si piegano uno sull'altro, da x verso destra (verso = 1) o verso sinistra; "aperti": l'angolo fra il pannello e il binario
const prsPannelli = (l, x, quanti, lungo, gradi, verso = 1, y = 0) => { const c = Math.cos(gradi * Math.PI / 180) * lungo * verso, a = Math.sin(gradi * Math.PI / 180) * lungo;
  return Array.from({ length: quanti }, (_, i) => { const giu = i % 2, da = x + c * i; return prsAnta(l, da, y + (giu ? a : 0), lungo, verso > 0 ? (giu ? -gradi : gradi) : (giu ? 180 + gradi : 180 - gradi)); }).flat(); };
const prsALibro = (l, w, coppie) => { const r = (w - 0.1) / 2 / coppie; return [...prsTelaio(l, w), ...prsPannelli(l, -w / 2 + 0.05, 2, r, 65), ...(coppie > 1 ? prsPannelli(l, w / 2 - 0.05, 2, r, 65, -1) : []), ...(l <= 100 ? [prsTratto(libL(-w / 2 + 0.05, 0, w / 2 - 0.05, 0))] : []),
  ...(l <= 20 ? (coppie > 1 ? [-1, 1] : [-1]).flatMap(s => { const x = s * (w / 2 - 0.05 - r * 0.845); return [libC(x, 0, 0.025), libC(s * (w / 2 - 0.05 - r * 0.4226), r * 0.906, 0.02)]; }) : [])]; };
const prsPieghevole = (l, w, lungo = 0.25) => { const n = Math.round(w / lungo / 2) * 2, chiusa = w * 0.45; return [...prsTelaio(l, w), ...prsPannelli(l, -w / 2 + 0.05, n, lungo, Math.acos(chiusa / n / lungo) * 180 / Math.PI), prsTratto(libL(-w / 2 + 0.05 + chiusa, 0, w / 2 - 0.05, 0)), libR(w / 2 - 0.05 - 0.02, -0.05, 0.02, 0.1),
  ...(l <= 20 ? Array.from({ length: n / 2 }, (_, i) => libC(-w / 2 + 0.05 + chiusa / n * (2 * i + 2), 0, 0.02)) : [])]; };
// girevole: il tamburo ha due pareti curve ai lati e due aperture, davanti e dietro
const prsGirevole = (l, ante, d = 2.2) => { const r = d / 2, r1 = r - 0.06; return [...[-45, 135].flatMap(g => l <= 50 ? [prsSpezzata([...libCurva(0, 0, r, r, g, g + 90, 16), ...libCurva(0, 0, r1, r1, g + 90, g, 16)], true)] : [libA(0, 0, r, g, g + 90)]),
  ...Array.from({ length: ante }, (_, i) => prsAnta(l, 0, 0, r - 0.08, (ante === 4 ? 45 : ante === 3 ? 90 : 20) + 360 / ante * i)).flat(), ...(l <= 100 ? [libC(0, 0, 0.06), ...prsGira(r * 0.5, ante === 2 ? 50 : 100, ante === 2 ? 130 : 170)] : []), ...(l <= 50 ? prsDue(s => [libR(s > 0 ? r : -r - 0.06, -0.06, 0.06, 0.12)]) : []),
  ...(l <= 20 ? [libC(0, 0, 0.03), libC(0, 0, 0.1)] : [])]; };
// finestra da tetto: la profondità è quella vista in pianta. Le due linee che si aprono dal perno dicono il bilico
const prsDaTetto = (l, w, h) => [libR(-w / 2, -h / 2, w, h), ...(l <= 200 ? [libR(-w / 2 + 0.07, -h / 2 + 0.07, w - 0.14, h - 0.14)] : []), ...(l <= 100 ? [prsTratto(libL(-w / 2 + 0.07, 0, 0, h / 2 - 0.07, w / 2 - 0.07, 0, 0, -h / 2 + 0.07, -w / 2 + 0.07, 0))] : []), ...(l <= 50 ? [libR(-w / 2 + 0.045, -h / 2 + 0.045, w - 0.09, h - 0.09)] : []),
  ...(l <= 20 ? [libR(-w / 2 + 0.02, -h / 2 + 0.02, w - 0.04, h - 0.04), libManiglia(0, h / 2 - 0.065, 0.14)] : [])];
// una finestra in pianta: telaio e due battenti chiusi, con il vetro. y: dove sta il telaio nello spessore del muro
const prsFinestra = (l, w, y, n = 2) => [libR(-w / 2, y, w, 0.07), ...(l <= 100 ? [libL(-w / 2, y + 0.035, w / 2, y + 0.035)] : []), ...(l <= 50 ? [...prsDue(s => [libR(s > 0 ? w / 2 - 0.1 : -w / 2 + 0.05, y + 0.01, 0.05, 0.05)]), libR(-0.05, y + 0.01, 0.1, 0.05)] : []), ...(l <= 20 ? [libL(-w / 2 + 0.1, y + 0.025, -0.05, y + 0.025), libL(0.05, y + 0.025, w / 2 - 0.1, y + 0.025)] : [])];
// battuta: "interna" (il dente sta fuori, l'infisso si monta da dentro), "esterna", "dritta". Porta con sé 0,30 m di muro per parte
function prsBattuta(l, w, tipo, doppia = false) {
  const t = 0.3, d = tipo === 'dritta' ? 0 : 0.0625, v = tipo === 'esterna' ? -1 : 1, y0 = 0.03, fuori = w / 2 + 0.3;
  const spalla = s => [[s * w / 2, -v * t / 2], [s * w / 2, -v * y0], [s * (w / 2 + d), -v * y0], [s * (w / 2 + d), v * t / 2], [s * fuori, v * t / 2], [s * fuori, -v * t / 2]];
  const largo = w + 2 * d, yt = v > 0 ? -y0 : y0 - 0.07;
  return [...[-1, 1].map(s => prsSpezzata(spalla(s), true)), ...(l <= 100 ? prsFinestra(l, largo, tipo === 'dritta' ? -0.035 : yt) : [libR(-largo / 2, tipo === 'dritta' ? -0.035 : yt, largo, 0.07)]), ...(doppia ? [libR(-w / 2, -t / 2 + 0.01, w, 0.05)] : []),
    ...(l <= 100 ? [libL(-w / 2, -v * t / 2, w / 2, -v * t / 2), libL(-largo / 2, v * t / 2, largo / 2, v * t / 2)] : []), ...(l <= 50 ? [-1, 1].map(s => ({ tipo: 'tratteggio', contorno: spalla(s), motivo: 'linee', passo: 0.05, angolo: 45 })) : []), ...(l <= 20 ? [libR(-w / 2, -t / 2, w, 0.03)] : [])];
}
// chiusure esterne in pianta: la faccia esterna del muro da 0,30 è a Y = -0,15, e di fuori ci sono le Y più piccole
function prsPersiana(l, w, tipo) {
  const y = -0.15, segni = prsFinestra(l, w, 0), r = w / 2;
  if (tipo === 'battente') segni.push(...prsDue(s => [l <= 100 ? libR(s > 0 ? w / 2 : -w / 2 - r, y - 0.05, r, 0.04) : libL(s * w / 2, y - 0.03, s * w, y - 0.03), prsTratto(s < 0 ? libA(-w / 2, y - 0.03, r, 180, 360) : libA(w / 2, y - 0.03, r, 180, 360)), ...(l <= 50 ? [libC(s * w / 2, y - 0.03, 0.02)] : []), ...(l <= 20 ? [libL(s * w / 2, y - 0.03, s * w, y - 0.03)] : [])]));
  if (tipo === 'scorrevole') segni.push(...prsDue(s => [libR(s > 0 ? w / 2 : -w / 2 - r - 0.03, y - 0.07, r + 0.03, 0.04), ...(l <= 100 ? [libL(s * (w / 2 + r * 0.7), y - 0.15, s * (w / 2 + r * 0.2), y - 0.15), libL(s * (w / 2 + r * 0.2 + 0.07), y - 0.12, s * (w / 2 + r * 0.2), y - 0.15, s * (w / 2 + r * 0.2 + 0.07), y - 0.18)] : [])]), ...(l <= 50 ? [libL(-w - 0.03, y - 0.02, w + 0.03, y - 0.02)] : []));
  if (tipo === 'avvolgibile') segni.push(prsTratto(libR(-w / 2 - 0.05, -0.15, w + 0.1, 0.26)), libL(-w / 2, -0.09, w / 2, -0.09), ...(l <= 100 ? prsDue(s => [libR(s > 0 ? w / 2 - 0.03 : -w / 2, -0.11, 0.03, 0.04)]) : []), ...(l <= 20 ? [libL(-w / 2, -0.075, w / 2, -0.075)] : []));
  return [...segni, ...(l <= 100 && tipo !== 'avvolgibile' ? prsDue(s => [libL(s * w / 2, -0.15, s * w / 2, 0.15)]) : [])];
}
// le stesse di fronte, sulla finestra larga w e alta h, con il davanzale a Y = 0
function prsPersianaFronte(l, w, h, tipo) {
  const doghe = (x, y, lx, ly) => { const passo = l <= 20 ? 0.05 : l <= 50 ? 0.1 : 0.2, n = Math.round(ly / passo); return l > 100 ? [] : Array.from({ length: n - 1 }, (_, i) => libL(x, y + ly / n * (i + 1), x + lx, y + ly / n * (i + 1))); };
  const anta = (x, lx) => [libR(x, 0, lx, h), ...(l <= 100 ? [libR(x + 0.06, 0.06, lx - 0.12, h - 0.12)] : []), ...doghe(x + 0.06, 0.06, lx - 0.12, h - 0.12)], vetri = alto => [libR(-w / 2, 0, w, h), ...(l <= 100 ? [libL(0, 0, 0, alto)] : []), ...(l <= 50 ? [libR(-w / 2 + 0.07, 0.07, w / 2 - 0.11, alto - 0.14), libR(0.04, 0.07, w / 2 - 0.11, alto - 0.14)] : [])];
  if (tipo === 'battente') return [...vetri(h), ...anta(-w, w / 2), ...anta(w / 2, w / 2), ...(l <= 20 ? prsDue(s => [0.2, h - 0.2].map(y => libR(s * w / 2 - 0.02, y, 0.04, 0.06))) : [])];
  if (tipo === 'scorrevole') return [...vetri(h), ...anta(-w - 0.03, w / 2 + 0.03), ...anta(w / 2, w / 2 + 0.03), libR(-w - 0.05, h + 0.02, 2 * w + 0.1, 0.06)];
  return [...vetri(h * 0.55), libR(-w / 2, h * 0.55, w, h * 0.45), ...doghe(-w / 2, h * 0.55, w, h * 0.45), ...(l <= 100 ? [libR(-w / 2 - 0.05, h, w + 0.1, 0.25)] : [libL(-w / 2, h + 0.25, w / 2, h + 0.25)]), ...(l <= 50 ? [libL(-w / 2 + 0.03, 0, -w / 2 + 0.03, h), libL(w / 2 - 0.03, 0, w / 2 - 0.03, h)] : [])];
}

// ---------- antincendio ----------
// porta tagliafuoco: l'anta è piena. Muro da 0,12, si apre verso le Y positive
const prsPiena = (x, y, lunga, gradi, spessa = 0.06) => { const u = pPolare([0, 0], lunga, gradi), v = pPolare([0, 0], spessa, gradi - 90); return libPieno([[x, y], [x + u[0], y + u[1]], [x + u[0] + v[0], y + u[1] + v[1]], [x + v[0], y + v[1]]]); };
const prsTagliafuoco = (l, w, ante) => { const r = (w - 0.1) / ante, y = 0.06; return [...prsTelaio(l, w), ...(ante > 1 ? [-1, 1] : [-1]).flatMap(s => { const x = s * (w / 2 - 0.05); return [prsPiena(s < 0 ? x : x - 0.06, y, r, 90), s < 0 ? libA(x, y, r, 0, 90) : libA(x, y, r, 90, 180), ...(l <= 50 ? [prsTratto(libL(x, y + 0.03, x - s * r, y + 0.03))] : []), ...(l <= 20 ? [libR(s < 0 ? x + 0.06 : x - 0.1, y + r - 0.2, 0.04, 0.12)] : [])]; })]; };
const prsTagliafuocoScorre = (l, w) => [...prsTelaio(l, w), libPieno([[w / 2 - 0.35, 0.09], [w * 1.5 - 0.25, 0.09], [w * 1.5 - 0.25, 0.17], [w / 2 - 0.35, 0.17]]), prsTratto(libL(-w / 2 - 0.1, 0.2, w * 1.5, 0.2)), ...(l <= 100 ? [libL(w * 0.2, 0.35, -w * 0.2, 0.35), libL(-w * 0.2 + 0.1, 0.4, -w * 0.2, 0.35, -w * 0.2 + 0.1, 0.3)] : []), ...(l <= 50 ? [libR(w * 1.5 - 0.15, 0.07, 0.1, 0.1)] : []), ...(l <= 20 ? [libR(-w / 2 - 0.12, 0.06, 0.06, 0.1)] : [])];

// ---------- portoni da garage ----------
// Muro da 0,30, l'interno verso le Y positive; tratteggiato ciò che sta in alto a portone aperto. h: l'altezza del vano
function prsPortone(l, w, tipo, h = 2.1) {
  const y = 0.15, segni = l <= 100 ? prsDue(s => [libL(s * w / 2, -0.15, s * w / 2, 0.15)]) : [], chiuso = yy => l <= 100 ? libR(-w / 2 - 0.08, yy, w + 0.16, 0.05) : libL(-w / 2, yy + 0.025, w / 2, yy + 0.025), sopra = (da, a) => prsTratto(libR(-w / 2, da, w, a - da));
  if (tipo === 'basculante') segni.push(chiuso(y - 0.05), sopra(y - 0.5, y + h - 0.5), ...(l <= 50 ? prsDue(s => [libR(s * (w / 2 + 0.04) - 0.04, y, 0.08, 0.1)]) : []), ...(l <= 20 ? [libR(-0.1, y - 0.09, 0.2, 0.04)] : []));
  if (tipo === 'sezionale') segni.push(chiuso(y), sopra(y + 0.3, y + h + 0.3), ...(l <= 100 ? prsDue(s => [prsTratto(libL(s * (w / 2 + 0.06), y + 0.05, s * (w / 2 + 0.06), y + h + 0.5))]) : []), ...(l <= 50 ? [1, 2, 3].map(i => prsTratto(libL(-w / 2, y + 0.3 + h / 4 * i, w / 2, y + 0.3 + h / 4 * i))) : []), ...(l <= 20 ? [libR(-0.15, y + h + 0.05, 0.3, 0.35)] : []));
  if (tipo === 'avvolgibile') segni.push(chiuso(y), prsTratto(libR(-w / 2 - 0.12, y, w + 0.24, 0.38)), ...(l <= 100 ? [prsTratto(libL(-w / 2 - 0.12, y + 0.19, w / 2 + 0.12, y + 0.19))] : []), ...(l <= 50 ? prsDue(s => [libR(s > 0 ? w / 2 : -w / 2 - 0.085, y - 0.02, 0.085, 0.09)]) : []));
  if (tipo === 'scorrevole') segni.push(libR(w / 2 - 0.1, y + 0.03, w + 0.1, 0.08), prsTratto(libL(-w / 2 - 0.1, y + 0.14, w * 1.5, y + 0.14)), ...(l <= 100 ? [libL(-w * 0.15, y + 0.35, w * 0.15, y + 0.35), libL(w * 0.15 - 0.15, y + 0.42, w * 0.15, y + 0.35, w * 0.15 - 0.15, y + 0.28)] : []), ...(l <= 50 ? [1, 2].map(i => libL(w / 2 - 0.1 + (w + 0.1) / 3 * i, y + 0.03, w / 2 - 0.1 + (w + 0.1) / 3 * i, y + 0.11)) : []));
  if (tipo === 'laterale') { const x = w / 2 + 0.15, r = 0.35; segni.push(prsTratto(libL(-w / 2, y + 0.06, x - r, y + 0.06)), prsTratto(libA(x - r, y + 0.06 + r, r, -90, 0)), libR(x - 0.025, y + 0.06 + r, 0.05, w), ...(l <= 50 ? Array.from({ length: Math.round(w / 0.5) - 1 }, (_, i) => libL(x - 0.025, y + 0.06 + r + 0.5 * (i + 1), x + 0.025, y + 0.06 + r + 0.5 * (i + 1))) : []), ...(l <= 100 ? [libR(-w / 2 - 0.05, y + 0.03, 0.05, 0.06)] : [])); }
  if (tipo === 'a libro') { const r = w / 4; segni.push(...prsPannelli(l, -w / 2, 2, r, 70, 1, y), ...prsPannelli(l, w / 2, 2, r, 70, -1, y), ...(l <= 100 ? [prsTratto(libL(-w / 2, y, w / 2, y))] : []), ...(l <= 20 ? prsDue(s => [libC(s * (w / 2 - 2 * r * 0.342), y, 0.03), libC(s * (w / 2 - r * 0.342), y + r * 0.94, 0.03)]) : [])); }
  return segni;
}
const prsPortoneFronte = (l, w, h, tipo) => { const righe = tipo === 'avvolgibile' ? (l <= 20 ? 20 : l <= 50 ? 12 : 8) : 4; return [libR(-w / 2, 0, w, h), ...(l <= 100 ? Array.from({ length: righe - 1 }, (_, i) => libL(-w / 2, h / righe * (i + 1), w / 2, h / righe * (i + 1))) : []), ...(l <= 50 ? [libL(-w / 2 - 0.08, 0, -w / 2 - 0.08, h + 0.08, w / 2 + 0.08, h + 0.08, w / 2 + 0.08, 0)] : []),
  ...(l <= 20 ? [libR(-0.08, 0.9, 0.16, 0.04), ...(tipo === 'avvolgibile' ? [] : [0, 1, 2, 3].flatMap(r => Array.from({ length: Math.round(w / 0.6) }, (_, i, n = Math.round(w / 0.6)) => libR(-w / 2 + w / n * i + 0.06, h / 4 * r + 0.06, w / n - 0.12, h / 4 - 0.12))))] : [])]; };

// doccia a filo di pavimento: pendenze verso la canalina, sedile, maniglione
const prsDocciaPavimento = (l, w, h) => [prsTratto(libR(-w / 2, 0, w, h)), ...(l <= 100 ? [libR(-w / 2 + 0.1, 0.05, w - 0.2, 0.07), libR(w / 2 - 0.42, h / 2 - 0.2, 0.42, 0.4)] : []), ...(l <= 50 ? [libL(0, h - 0.1, 0, 0.3), libL(-0.05, 0.4, 0, 0.3, 0.05, 0.4), libC(-w / 4, 0.28, 0.1), libR(-w / 2 + 0.05, 0.3, 0.035, h - 0.5)] : []),
  ...(l <= 20 ? [libL(-w / 2 + 0.12, 0.085, w / 2 - 0.12, 0.085), ...[0.1, 0.2, 0.3].map(x => libL(w / 2 - x - 0.02, h / 2 - 0.2, w / 2 - x - 0.02, h / 2 + 0.2))] : [])];

// ---------- arredi ----------
// abiti appesi: il bastone e, da vicino, le grucce. L'angolo in basso a sinistra è [x, y]
const prsAppesi = (l, x, y, w, h) => [...(l <= 100 ? [libL(x + 0.03, y + h / 2, x + w - 0.03, y + h / 2)] : []), ...(l <= 50 ? Array.from({ length: Math.floor((w - 0.1) / (l <= 20 ? 0.1 : 0.15)) }, (_, i) => { const g = x + 0.1 + (l <= 20 ? 0.1 : 0.15) * i; return libL(g, y + h * 0.1, g + 0.03 * (i % 3 - 1), y + h * 0.9); }) : [])];
// un tratto di armadio aperto con la schiena sull'asse X: bastone e, per il resto, ripiani
const prsModulo = (l, w, h, appesi = 0.62) => { const k = -w / 2 + w * appesi; return [libR(-w / 2, 0, w, h), ...(appesi ? [...prsAppesi(l, -w / 2, 0, w * appesi, h), ...(l <= 100 ? [libL(k, 0, k, h)] : [])] : []), ...(l <= 100 ? [libL(k, 0, w / 2, h)] : []), ...(l <= 50 ? [libL(k, h - 0.03, w / 2, h - 0.03)] : [])]; };
const prsCabina = (l, w, h, tipo) => tipo === 'due lati' ? [...prsModulo(l, w, 0.6), ...libMossi(prsModulo(l, w, 0.6), 180, 0, h)]
  : tipo === 'stretta' ? [...libMossi(prsModulo(l, h, 0.55, 1), -90, -w / 2, h / 2), ...libMossi(prsModulo(l, h, 0.3, 0), 90, w / 2, h / 2)]
    : [...prsModulo(l, w, 0.6), ...libMossi(prsModulo(l, h - 0.6, 0.6, 1), -90, -w / 2, (h + 0.6) / 2), ...(tipo === 'ad angolo' ? [] : libMossi(prsModulo(l, h - 0.6, 0.6, 1), 90, w / 2, (h + 0.6) / 2))];
const prsArmadio = (l, w, ante) => [libR(-w / 2, 0, w, 0.6), ...(l <= 100 ? prsAppesi(l, -w / 2, 0.02, w, 0.56) : [libL(-w / 2, 0, w / 2, 0.6)]), ...(l > 100 ? [libR(-w / 2, 0.6, w, 0.08)] : []),
  ...(l <= 100 ? Array.from({ length: ante }, (_, i) => libR(Math.max(-w / 2, -w / 2 + w / ante * i - 0.02), i % 2 ? 0.645 : 0.605, w / ante + (i && i < ante - 1 ? 0.04 : 0.02), 0.035)) : []), ...(l <= 20 ? [libL(-w / 2, 0.02, w / 2, 0.02), ...Array.from({ length: ante }, (_, i) => libC(-w / 2 + w / ante * (i + (i % 2 ? 0.1 : 0.9)), i % 2 ? 0.663 : 0.623, 0.012))] : [])];
const prsGanci = (l, w) => [libR(-w / 2, 0, w, 0.025), prsTratto(libL(-w / 2, 0.025, -w / 2, 0.3, w / 2, 0.3, w / 2, 0.025)), ...(l <= 100 ? Array.from({ length: Math.round(w / 0.2) }, (_, i) => -w / 2 + 0.1 + 0.2 * i).flatMap(x => [libL(x, 0.025, x, 0.11), ...(l <= 50 ? [libC(x, 0.12, 0.012)] : []), ...(l <= 20 ? [libR(x - 0.015, 0.025, 0.03, 0.01)] : [])]) : [])];
const prsRella = (l, x, y, w) => libMossi([...prsDue(s => [libR(s * (w / 2 - 0.02) - 0.02, -0.275, 0.04, 0.55)]), libL(-w / 2 + 0.04, 0, w / 2 - 0.04, 0), ...(l <= 50 ? prsAppesi(l, -w / 2 + 0.03, -0.24, w - 0.06, 0.48).slice(1) : [])], 0, x, y);
const prsTastiera = (l, y, w) => l > 100 ? [] : [libR(-w / 2, y, w, 0.15), ...(l <= 50 ? Array.from({ length: l <= 20 ? 51 : 12 }, (_, i, n = l <= 20 ? 52 : 13) => libL(-w / 2 + w / n * (i + 1), y, -w / 2 + w / n * (i + 1), y + 0.15)) : [])];
// una curva che passa per i punti dati
const prsPer = (p, n = 5) => p.slice(1).flatMap((b, i) => { const a = p[i], z = p[i - 1] || a, c = p[i + 2] || b; return Array.from({ length: n }, (_, j) => { const t = (j + 1) / n; return [0, 1].map(k => 0.5 * (2 * a[k] + (b[k] - z[k]) * t + (2 * z[k] - 5 * a[k] + 4 * b[k] - c[k]) * t * t + (3 * a[k] - z[k] - 3 * b[k] + c[k]) * t * t * t)); }); });
function prsCoda(l, w, h) {   // la tastiera guarda verso le Y negative, lo sgabello è davanti
  const cassa = k => [[-w / 2, 0], [w / 2, 0], [w / 2, 0.3 * h], ...prsPer([[w / 2, 0.3 * h], [0.46 * w, 0.42 * h], [0.27 * w, 0.58 * h], [0.1 * w, 0.72 * h], [0.02 * w, 0.87 * h], [-0.12 * w, 0.975 * h], [-0.28 * w, h], [-0.43 * w, 0.965 * h], [-w / 2, 0.86 * h]])].map(([x, y]) => [x * k - 0.02 * (1 - k) * w, h * 0.45 + (y - h * 0.45) * k]);
  return libMossi([prsSpezzata(cassa(1), true), libRA(-0.35, -0.52, 0.7, 0.34, 0.03), ...prsTastiera(l, 0.05, 1.23), ...(l <= 100 ? [libL(-w / 2, 0.26, w / 2, 0.26)] : []), ...(l <= 50 ? [libR(-0.45, 0.29, 0.9, 0.03)] : []), ...(l <= 20 ? [prsSpezzata(cassa(0.96), true), libRA(-0.32, -0.49, 0.64, 0.28, 0.02)] : [])], 0, 0, (0.52 - h) / 2);
}
// i posti apparecchiati: [x, y] è il centro del piatto
const prsPosti = (l, posti) => l <= 50 ? posti.flatMap(([x, y]) => [libC(x, y, 0.115), ...(l <= 20 ? [libC(x, y, 0.075)] : [])]) : [];
const prsRistorante = (l, w, h, lato, testa) => [...libTavolo(l, w, h, lato, testa), ...(testa ? [prsArea(-w / 2 - 0.75, -h / 2 - 0.75, w + 1.5, h + 1.5)] : [prsDavanti(-w / 2, h / 2, w, 0.75), prsDavanti(-w / 2, -h / 2, w, -0.75)]),
  ...prsPosti(l, [...Array.from({ length: lato }, (_, i) => -w / 2 + w / lato * (i + 0.5)).flatMap(x => [[x, h / 2 - 0.16], [x, 0.16 - h / 2]]), ...(testa ? [[w / 2 - 0.16, 0], [0.16 - w / 2, 0]] : [])])];

// ---------- biciclette ----------
const prsBiciFianco = l => [...prsDue(s => [libC(s * 0.565, 0.335, 0.335), ...(l <= 50 ? [libC(s * 0.565, 0.335, 0.305), libC(s * 0.565, 0.335, 0.025)] : []), ...(l <= 20 ? Array.from({ length: 12 }, (_, i) => libL(...pPolare([s * 0.565, 0.335], 0.025, i * 30), ...pPolare([s * 0.565, 0.335], 0.305, i * 30))) : [])]),
  libL(0.565, 0.335, 0.4, 0.68, 0.34, 0.9, 0.29, 0.97, 0.42, 1.02), libP(-0.1, 0.29, -0.23, 0.74, 0.385, 0.74), libL(-0.23, 0.74, -0.565, 0.335, -0.1, 0.29), ...(l <= 100 ? [libL(-0.23, 0.74, -0.27, 0.88), libP(-0.4, 0.9, -0.14, 0.88, -0.14, 0.91, -0.38, 0.94)] : []),
  ...(l <= 50 ? [libC(-0.1, 0.29, 0.085), libL(-0.19, 0.16, -0.01, 0.42), libL(-0.24, 0.16, -0.14, 0.16), libL(-0.06, 0.42, 0.04, 0.42)] : []), ...(l <= 20 ? [libL(-0.565, 0.375, -0.1, 0.375), libL(-0.565, 0.295, -0.12, 0.208), prsSpezzata(libCurva(-0.565, 0.335, 0.36, 0.36, 40, 170, 10)), prsSpezzata(libCurva(0.565, 0.335, 0.36, 0.36, 30, 140, 9))] : [])];
function prsPortabici(l, tipo) {
  const fila = (n, passo, fn = () => [0, 0]) => Array.from({ length: n }, (_, i) => { const [gradi, dy, dx = 0] = fn(i); return libMossi(libBici(l), gradi, (i - (n - 1) / 2) * passo + dx, dy); }).flat(), ferma = (w, y) => [l <= 100 ? libR(-w / 2, y - 0.03, w, 0.06) : libL(-w / 2, y, w / 2, y)];
  const ruote = (n, passo, y) => l <= 50 ? Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * passo).flatMap(x => prsDue(s => [libL(x + s * 0.045, y - 0.33, x + s * 0.045, y)])) : [];   // le guide in cui entra la ruota
  if (tipo === 'dritto') return [...fila(5, 0.8), ...ferma(3.9, 0.95), ...ruote(5, 0.8, 0.92)];
  if (tipo === 'alternato') return [...fila(5, 0.5, i => [0, i % 2 ? -0.15 : 0.05]), ...ferma(2.6, 1), ...ruote(5, 0.5, 0.97)];
  if (tipo === 'inclinato') return [...fila(5, 0.92, () => [-45, 0]), ...(l <= 200 ? [libL(-1.25, 0.72, 2.45, 0.72)] : []), ...(l <= 50 ? [libL(-1.25, 0.67, 2.45, 0.67)] : [])];
  if (tipo === 'archi') return [-1.2, 0, 1.2].flatMap(x => [...prsDue(s => libMossi(libBici(l), s > 0 ? 180 : 0, x + s * 0.3, 0)), l <= 100 ? libRA(x - 0.025, -0.5, 0.05, 1, 0.024) : libL(x, -0.5, x, 0.5), ...(l <= 50 ? prsDue(s => [libC(x, s * 0.475, 0.045)]) : [])]);
  if (tipo === 'doppio') return [...fila(4, 0.8, () => [0, -0.7, -0.2]), ...fila(4, 0.8, () => [180, 0.7, 0.2]), ...ferma(3.4, 0)];
  return [...prsDue(s => [...libMossi(fila(5, 0.8), s > 0 ? 0 : 180, 0, s * 1.85), ...libMossi(ferma(3.9, 2.87), s > 0 ? 0 : 180, 0, 0)]), prsTratto(libR(-1.95, -0.9, 3.9, 1.8)), ...(l <= 100 ? [libL(-0.8, 0, 0.8, 0), libL(0.6, 0.12, 0.8, 0, 0.6, -0.12), libL(-0.6, 0.12, -0.8, 0, -0.6, -0.12)] : [])];
}

// ---------- piazzole di manovra ----------
// Il bordo della carreggiata si dà per vertici [x, y, raggio], con la strada che entra da sinistra lungo X e lo spazio alla sinistra di chi percorre
// il bordo. prsBordo(vertici, d) lo arrotonda e lo sposta in fuori di d: sono paralleli anche i raccordi.
function prsBordo(v, d) {
  const u = v.slice(1).map((p, i) => { const a = p[0] - v[i][0], b = p[1] - v[i][1], m = Math.hypot(a, b); return [a / m, b / m]; }), fuori = ([a, b]) => [b * d, -a * d];
  return v.flatMap(([x, y, r = 0], i) => {
    if (!i || i === v.length - 1) { const [a, b] = fuori(u[i ? i - 1 : 0]); return [[x + a, y + b]]; }
    const [p, q] = [u[i - 1], u[i]], gira = Math.atan2(p[0] * q[1] - p[1] * q[0], p[0] * q[0] + p[1] * q[1]), verso = Math.sign(gira), [a, b] = fuori(p), [e, f] = fuori(q), k = 1 / (1 + p[0] * q[0] + p[1] * q[1]), R = Math.max(0, r + verso * d), t = R * Math.tan(Math.abs(gira) / 2);
    const c = [x + (a + e) * k - p[0] * t - p[1] * verso * R, y + (b + f) * k - p[1] * t + p[0] * verso * R], da = Math.atan2(-p[0] * verso, p[1] * verso) * 180 / Math.PI;
    return R ? libCurva(...c, R, R, da, da + gira * 180 / Math.PI, 8) : [[x + (a + e) * k, y + (b + f) * k]];
  });
}
// il cappio: si allarga a sinistra con due curve raccordate a 50 gradi, e si chiude in tondo o contro un fondo dritto
function prsCappio({ strada, r1, r2, cx, w }, d) {
  const g = 50 * Math.PI / 180, s = cx - r2 * Math.sin(g) - (r2 + r2 * Math.cos(g) - strada - r1 * (1 - Math.cos(g))) / Math.tan(g) - r1 * Math.sin(g);
  return [[0, -d], ...(w ? [...libCurva(w - 1, 1, 1 + d, 1 + d, -90, 0, 6), ...libCurva(w - 1, 2 * r2 - 1, 1 + d, 1 + d, 0, 90, 6), ...libCurva(cx, r2, r2 + d, r2 + d, 90, 140, 10)] : libCurva(cx, r2, r2 + d, r2 + d, -90, 140, 36)), ...libCurva(s, strada + r1, r1 - d, r1 - d, -40, -90, 10), [0, strada + d]];
}
const PRS_MANOVRE = {
  'MARTELLO-AUTO': { titolo: 'Manovra a martello per automobili', tipo: 'martello', w: 11, h: 13.75, strada: 4.75, giro: d => prsBordo([[0, 0], [12.75, 0, 1], [12.75, 4.5, 1], [8.25, 4.5, 3.4], [8.25, 9, 1], [4.25, 9, 1], [4.25, 4.75, 3.2], [0, 4.75]], d) },
  'MARTELLO-8': { titolo: 'Manovra a T, mezzi fino a 8,00', tipo: 'a T', w: 13.5, h: 9, strada: 5.5, giro: d => prsBordo([[0, 0], [2, 0, 1], [5, -3, 1], [8, -3, 1], [8, 8.5, 1], [5, 8.5, 1], [2, 5.5, 1], [0, 5.5]], d) },
  'PIAZZOLA-10': { titolo: 'Piazzola di manovra, mezzi fino a 10,00', tipo: 'piazzola', w: 17, h: 21, strada: 5.5, cerchio: [14, 6, 6], giro: d => prsBordo([[0, 0], [20, 0, 1], [20, 15, 1], [13.7, 15, 1], [12.5, 12.65, 3], [0.84, 5.5, 3], [0, 5.5]], d) },
  'TRAPEZIO-10': { titolo: 'Piazzola simmetrica, mezzi fino a 10,00', tipo: 'piazzola simmetrica', w: 21.34, h: 14, strada: 5.5, cerchio: [7, 2.75, 6], giro: d => prsBordo([[0, 0], [1, 0, 1], [10.5, -7.25, 1], [13, -4.75, 1], [13, 10.25, 1], [10.5, 12.75, 1], [1, 5.5, 1], [0, 5.5]], d) },
  'CAPPIO-7': { titolo: 'Cappio di manovra, raggio 7,00', tipo: 'cappio', w: 16, h: 22.4, strada: 5.5, cerchio: [14.4, 7, 7], giro: d => prsCappio({ strada: 5.5, r1: 7, r2: 7, cx: 14.4, w: 21.4 }, d) },
  'CAPPIO-9': { titolo: 'Cappio di manovra, raggio 9,00', tipo: 'cappio', w: 20, h: 29.16, strada: 5.5, cerchio: [19.16, 9, 9], giro: d => prsCappio({ strada: 5.5, r1: 9, r2: 9, cx: 19.16, w: 28.16 }, d) },
  'CAPPIO-AUTOTRENI': { titolo: 'Cappio per autotreni, raggio 12,50', tipo: 'cappio con isola', w: 28, h: 45.96, strada: 6.5, fascia: 1.5, isola: [26.78, 10.2, 3, 31.96, 12.5, 5.3], giro: d => prsCappio({ strada: 6.5, r1: 20, r2: 12.5, cx: 31.96 }, d) }
};
// la strada entra dal basso, con il suo asse sull'asse Y
const prsManovra = (l, m) => libMossi([prsSpezzata(m.giro(0)), ...(m.isola ? [prsSpezzata(prsGiro(m.isola, 14), true)] : []), ...(l <= 1000 ? [prsTratto(prsSpezzata(m.giro(m.fascia || 1)))] : []), ...(l <= 200 && m.cerchio ? [prsTratto(libC(...m.cerchio))] : []), ...(l <= 200 ? [libL(0.8, m.strada / 4, 2.8, m.strada / 4), libL(2.3, m.strada / 4 + 0.3, 2.8, m.strada / 4, 2.3, m.strada / 4 - 0.3)] : []),
  ...(l <= 100 ? [libL(2.8, m.strada * 0.75, 0.8, m.strada * 0.75), libL(1.3, m.strada * 0.75 + 0.3, 0.8, m.strada * 0.75, 1.3, m.strada * 0.75 - 0.3)] : []), ...(l <= 50 ? [prsSpezzata(m.giro(0.12))] : [])], 90, m.strada / 2, 0);

// ---------- file di stalli ----------
// gradi: l'angolo degli stalli con la corsia (0: in linea); lati: 1 o 2. Gli stalli sono rettangoli veri: le strisce si allungano di quanto serve
function prsPosteggio(gradi, corsia, n, lati) {
  const g = gradi * Math.PI / 180, largo = 2.5, lungo = 5, striscia = gradi ? lungo + (gradi === 90 ? 0 : largo / Math.tan(g)) : 2, passo = gradi ? largo / Math.sin(g) : 6, dx = gradi === 90 || !gradi ? 0 : striscia * Math.cos(g), fondo = gradi ? striscia * Math.sin(g) : 2;
  return { gradi, corsia, n, lati, striscia, passo, dx, fondo, w: prsTondo(n * passo + dx), h: prsTondo(corsia + lati * fondo) };
}
function prsParcheggio(l, { gradi, corsia, n, lati, striscia, passo, dx, fondo }) {
  const x0 = -(n * passo + dx) / 2, yc = lati > 1 ? 0 : fondo / 2, segni = [], su = gradi || 90, mezzo = [x0 + passo / 2, corsia / 2];
  const lato = [libL(x0 + dx, corsia / 2 + fondo, x0 + dx + n * passo, corsia / 2 + fondo), ...Array.from({ length: n + 1 }, (_, i) => { const x = x0 + i * passo; return l <= 50 ? prsSpezzata([[x - 0.06, corsia / 2], [x + 0.06, corsia / 2], [x + dx + 0.06, corsia / 2 + fondo], [x + dx - 0.06, corsia / 2 + fondo]], true) : libL(x, corsia / 2, x + dx, corsia / 2 + fondo); }),
    ...(gradi ? [] : [prsTratto(libL(x0, corsia / 2, x0 + n * passo, corsia / 2))]), ...(l <= 100 && gradi ? Array.from({ length: n }, (_, i) => libMossi([libR(-0.8, striscia / 2 + 1.9, 1.6, 0.12)], su - 90, mezzo[0] + passo * i, mezzo[1])).flat() : []),
    ...(l <= 200 ? gradi ? libMossi(libMossi(libAuto(l, 1.8, 4.3), 0, 0, striscia / 2), su - 90, mezzo[0] + passo, mezzo[1]) : libMossi(libAuto(l, 1.8, 4.3), -90, mezzo[0] + passo, corsia / 2 + 1) : [])];
  const destra = lato.map(o => oggettoTrasformato(null, o, matComponi(matSpecchia([0, 0], [1, 0]), matTrasla(0, yc))));   // un lato solo: quello alla destra di chi guida
  segni.push(...destra, ...(lati > 1 ? lato : [libL(x0, yc + corsia / 2, x0 + n * passo + dx, yc + corsia / 2)]));
  const freccia = (x, y, v) => [libL(x - v * 1.2, y, x + v * 1.2, y), libL(x + v * 0.7, y + 0.3, x + v * 1.2, y, x + v * 0.7, y - 0.3)];
  if (l <= 500) segni.push(...(gradi === 90 ? [...freccia(1.5, yc - corsia / 4, 1), ...freccia(-1.5, yc + corsia / 4, -1)] : freccia(0, yc, 1)));
  return segni;
}

// ---------- le voci ----------
const prsVoce = (nome, titolo, categoria, lucido, w, h, disegno, altro = {}) => [nome, titolo, categoria, w, h, lucido, altro.muro ? 'muro' : 'centro', disegno, altro];
const PRS_A_TERRA = 'Il punto d\'inserimento è a terra, in mezzo', PRS_INDICATIVE = 'misure indicative, non scritte nella fonte';
const prsPersona = (nome, titolo, w, h, disegno, vista, altro = {}) => prsVoce(nome, titolo, 'persone', 'PERSONE', w, h, disegno, { fonte: ['neufert', 28], ...(vista ? { vista, nota: PRS_A_TERRA } : {}), parole: 'figura umana uomo donna ingombro', ...altro });
const prsAccesso = (nome, titolo, w, h, disegno, { lucido = 'PERSONE', ...altro } = {}) => prsVoce(nome, titolo, 'accessibilita', lucido, w, h, disegno, { fonte: ['neufert', 21], stato: 'verificare', parole: 'sedia a ruote disabili barriere', ...altro });
const PRS_MANIGLIONE = { muro: true, lucido: 'ARREDI', fonte: ['propria'], nota: 'Misure indicative' };
const prsScritta = (l, x, y, testo) => l <= 50 ? [libT(x, y - 0.05, testo, 0.1)] : [];
// un tratto di muro da 0,12 con il vano fra x1 e x2
const prsMuriPorta = (mezzo, x1, x2) => [libR(-mezzo, -0.06, mezzo + x1, 0.12), libR(x2, -0.06, mezzo - x2, 0.12)];

const prsSerramento = (nome, titolo, w, h, disegno, altro = {}) => prsVoce(nome, titolo, 'serramenti', 'APERTURE', w, h, disegno, { fonte: ['neufert', 10], lontano: true, finoA: { misura: 500, segno: 500 }, nota: PRS_VANO + '; ' + PRS_INDICATIVE, parole: 'porta infisso vano', ...altro });
const PRS_VANO = 'Il punto d\'inserimento è a metà del vano, sull\'asse del muro';
const prsFuoco = (nome, titolo, w, h, disegno, altro = {}) => prsVoce(nome, titolo, 'antincendio', 'ANTINCENDIO', w, h, disegno, { stato: 'verificare', lontano: true, finoA: { misura: 500, segno: 500 }, ...altro });
const prsPortoni = (nome, titolo, w, h, disegno, altro = {}) => prsVoce(nome, titolo, 'esterni', 'APERTURE', w, h, disegno, { fonte: ['neufert', 116], lontano: true, finoA: { misura: 500, segno: 500 }, nota: PRS_VANO + '. Tratteggiato ciò che sta in alto a portone aperto', parole: 'garage box autorimessa porta serranda', ...altro });
const prsArredo = (nome, titolo, w, h, disegno, altro = {}) => prsVoce(nome, titolo, 'arredi', 'ARREDI', w, h, disegno, { muro: true, ...altro });
const PRS_RISTORANTE = { muro: false, fonte: ['neufert', 174], parole: 'sala pranzo bar coperti', nota: 'Tratteggiato lo spazio per sedie e servizio, 0,75 dal tavolo: la fonte chiede 1,00 se ci si passa' };
const prsMezzi = (nome, titolo, w, h, disegno, altro = {}) => prsVoce(nome, titolo, 'mezzi', 'STRADE', w, h, disegno, altro);

const LIB_PERSONE = [
  // persone
  ...libFamiglia('persona-pianta', [
    [prsPersona('PERSONA-IN-PIEDI', 'Persona in piedi, pianta', 0.5, 0.31, l => prsFigura(l, prsAlto({}))), { posa: 'in piedi' }],
    [prsPersona('PERSONA-CHE-CAMMINA', 'Persona che cammina, pianta', 0.54, 0.75, l => prsFigura(l, prsAlto(PRS_CAMMINA)), '', { nota: PRS_INDICATIVE }), { posa: 'che cammina' }],
    [prsPersona('PERSONE-AFFIANCATE', 'Due persone affiancate, pianta', 1.13, 0.31, l => prsFigure(l, [[prsAlto({}), -0.3125], [prsAlto({}), 0.3125]]), '', { nota: 'Passo di 0,63 m fra una persona e l\'altra' }), { posa: 'affiancate' }],
    [prsPersona('PERSONA-SEDUTA', 'Persona seduta, pianta', 0.56, 0.87, l => prsFigura(l, prsAlto(PRS_SEDUTA_ALTO), { dietro: prsSedie(l) })), { posa: 'seduta' }],
    [prsPersona('PERSONA-AL-TAVOLO', 'Persona al tavolo, pianta', 0.8, 1.23, l => prsFigura(l, prsAlto({ ...PRS_SEDUTA_ALTO, piedi: [[-0.1, 0.3], [0.1, 0.3]] }), { dietro: [...prsSedie(l), libR(-0.4, 0.22, 0.8, 0.8), ...(l <= 50 ? [libC(0, 0.43, 0.12)] : []), ...(l <= 20 ? [libC(0, 0.43, 0.08), libL(-0.18, 0.33, -0.18, 0.52), libL(0.18, 0.33, 0.18, 0.52)] : [])] })), { posa: 'al tavolo' }],
    [prsPersona('PERSONA-SDRAIATA', 'Persona sdraiata, pianta', 0.58, 1.88, l => prsFigura(l, PRS_SDRAIATA)), { posa: 'sdraiata' }]]),
  ...libFamiglia('persona-fronte', [
    [prsPersona('PERSONA-FRONTE', 'Persona in piedi, di fronte', 0.5, 1.75, l => prsFigura(l, prsFronte()), 'prospetto'), { posa: 'in piedi' }],
    [prsPersona('PERSONA-FRONTE-BRACCIO', 'Persona con il braccio teso di lato', 1.13, 1.75, l => libMossi(prsFigura(l, prsFronte({ gomito: [0.5, 1.43], polso: [0.78, 1.45] })), 0, -0.3125, 0), 'prospetto'), { posa: 'braccio di lato' }],
    [prsPersona('PERSONA-SEDUTA-FRONTE', 'Persona seduta, di fronte', 0.5, 1.38, l => prsFigura(l, prsFronte({ seduta: true }), { dietro: [libL(-0.21, 0, -0.21, 0.45), libL(0.21, 0, 0.21, 0.45), libR(-0.22, 0.42, 0.44, 0.04), libL(-0.2, 0.46, -0.2, 0.88, 0.2, 0.88, 0.2, 0.46), ...(l <= 50 ? [libL(-0.18, 0, -0.18, 0.42), libL(0.18, 0, 0.18, 0.42)] : [])] }), 'prospetto'), { posa: 'seduta' }],
    [prsPersona('PERSONE-FRONTE', 'Due persone affiancate, di fronte', 1.13, 1.75, l => prsFigure(l, [[prsFronte(), -0.3125], [prsFronte({ k: 0.95 }), 0.3125]]), 'prospetto'), { posa: 'affiancate' }]]),
  ...libFamiglia('persona-fianco', [
    [prsPersona('PERSONA-FIANCO', 'Persona in piedi, di fianco', 0.3, 1.75, l => prsFigura(l, prsFianco(PRS_IN_PIEDI)), 'fianco'), { posa: 'in piedi' }],
    [prsPersona('PERSONA-FIANCO-CAMMINA', 'Persona che cammina, di fianco', 0.75, 1.74, l => prsFigura(l, prsFianco({ anca: [0, 0.91], spalla: [0.03, 1.39], gambe: [[[0.14, 0.5], [0.24, 0.085], [0.4, 0.06]], [[-0.02, 0.48], [-0.28, 0.14], [-0.19, 0.028]]], braccia: [[[-0.14, 1.16], [-0.13, 0.92]], [[0.16, 1.15], [0.3, 0.97]]] })), 'fianco', { nota: PRS_INDICATIVE }), { posa: 'che cammina' }],
    [prsPersona('PERSONA-FIANCO-BRACCIO', 'Persona con il braccio teso in avanti', 0.88, 1.75, l => libMossi(prsFigura(l, prsFianco({ ...PRS_IN_PIEDI, braccia: [[[0.3, 1.42], [0.645, 1.44]]] })), 0, -0.31, 0), 'fianco'), { posa: 'braccio avanti' }],
    [prsPersona('PERSONA-SEDUTA-FIANCO', 'Persona seduta, di fianco', 0.93, 1.39, l => prsFigura(l, prsFianco(PRS_SEDUTA), { dietro: prsSediaFianco(l) }), 'fianco'), { posa: 'seduta' }],
    [prsPersona('PERSONA-AL-TAVOLO-FIANCO', 'Persona al tavolo, di fianco', 1.32, 1.39, l => prsFigura(l, prsFianco({ ...PRS_SEDUTA, braccia: [[[0.1, 0.8], [0.32, 0.8]], [[0.14, 0.8], [0.4, 0.82]]] }), { dietro: [...prsSediaFianco(l), ...prsTavoloFianco(l, 0.25, 1.05, 0.76)] }), 'fianco'), { posa: 'al tavolo' }],
    [prsPersona('PERSONA-CHINA-FIANCO', 'Persona china in avanti, di fianco', 0.88, 1.38, l => libMossi(prsFigura(l, prsFianco({ anca: [-0.08, 0.9], spalla: [0.36, 1.2], capo: -12, gambe: [[[0.0, 0.48], [-0.03, 0.075], [0.12, 0.028]]], braccia: [[[0.4, 0.93], [0.42, 0.69]]] })), 0, -0.18, 0), 'fianco'), { posa: 'china' }],
    [prsPersona('PERSONA-ACCOVACCIATA-FIANCO', 'Persona accovacciata, di fianco', 0.68, 1.12, l => prsFigura(l, prsFianco({ cinta: false, anca: [-0.17, 0.32], spalla: [-0.07, 0.78], gambe: [[[0.2, 0.47], [-0.02, 0.09], [0.14, 0.028]], [[0.25, 0.44], [0.06, 0.09], [0.22, 0.028]]], braccia: [[[0.1, 0.6], [0.3, 0.55]]] })), 'fianco'), { posa: 'accovacciata' }],
    [prsPersona('PERSONA-SDRAIATA-FIANCO', 'Persona sdraiata, di fianco', 1.88, 0.3, l => libMossi(prsFigura(l, prsFianco({ anca: [0, 0.11], spalla: [-0.55, 0.125], capo: 6, gambe: [[[0.45, 0.09], [0.87, 0.058], [0.91, 0.24]]], braccia: [[[-0.29, 0.08], [-0.03, 0.065]]] })), 0, 0, 0), 'fianco'), { posa: 'sdraiata' }]]),
  // accessibilità
  ...libFamiglia('carrozzina', [
    [prsAccesso('CARROZZINA', 'Carrozzina, pianta', 0.66, 1.07, l => prsRuoteAlto(l), { nota: 'Con lo spazio per le mani è larga 0,80' }), { vista: 'pianta' }],
    [prsAccesso('CARROZZINA-FRONTE', 'Carrozzina, di fronte', 0.66, 0.95, l => prsRuoteFronte(l), { vista: 'prospetto' }), { vista: 'di fronte' }],
    [prsAccesso('CARROZZINA-FIANCO', 'Carrozzina, di fianco', 1.07, 0.92, l => prsRuoteFianco(l), { vista: 'fianco' }), { vista: 'di fianco' }],
    [prsAccesso('CARROZZINA-CHIUSA', 'Carrozzina chiusa, di fronte', 0.28, 0.95, l => prsRuoteFronte(l, null, 0.28), { vista: 'prospetto' }), { vista: 'chiusa' }]]),
  ...libFamiglia('carrozzina-occupata', [
    [prsAccesso('CARROZZINA-OCCUPATA', 'Persona in carrozzina, pianta', 0.8, 1.22, l => prsRuoteAlto(l, {})), { vista: 'pianta' }],
    [prsAccesso('CARROZZINA-OCCUPATA-FRONTE', 'Persona in carrozzina, di fronte', 0.66, 1.47, l => prsRuoteFronte(l, true), { vista: 'prospetto' }), { vista: 'di fronte' }],
    [prsAccesso('CARROZZINA-OCCUPATA-FIANCO', 'Persona in carrozzina, di fianco', 1.07, 1.41, l => prsRuoteFianco(l, PRS_IN_CARROZZINA), { vista: 'fianco' }), { vista: 'di fianco' }],
    [prsAccesso('CARROZZINA-SPINTA-FIANCO', 'Carrozzina spinta, di fianco', 1.61, 1.74, l => libMossi([...prsRuoteFianco(l, { ...PRS_IN_CARROZZINA, braccia: [[[-0.16, 0.79], [0.08, 0.735]]] }), ...libMossi(prsFigura(l, prsFianco({ anca: [-0.03, 0.91], spalla: [0.02, 1.39], gambe: [[[0.06, 0.49], [-0.02, 0.075], [0.13, 0.028]], [[-0.08, 0.48], [-0.24, 0.11], [-0.11, 0.028]]], braccia: [[[0.1, 1.13], [0.3, 0.99]]] })), 0, -0.79, 0)], 0, 0.27, 0), { vista: 'fianco' }), { vista: 'spinta' }],
    [prsAccesso('CARROZZINA-RAMPA', 'Persona in carrozzina su rampa al 6%', 2, 1.45, l => [...libMossi(prsRuoteFianco(l, PRS_IN_CARROZZINA), 3.434, 0, 0.06), libP(-1, 0, 1, 0, 1, 0.12), ...(l <= 50 ? [libT(0.75, 0.16, '6%', 0.1)] : [])], { vista: 'fianco', nota: 'Pendenza della fonte: la norma italiana ne ammette una diversa, da verificare' }), { vista: 'su rampa' }],
    [prsAccesso('CARROZZINA-SCRIVANIA-FIANCO', 'Persona in carrozzina alla scrivania', 1.49, 1.41, l => libMossi(prsRuoteFianco(l, { ...PRS_IN_CARROZZINA, braccia: [[[-0.1, 0.83], [0.14, 0.85]]] }, prsTavoloFianco(l, 0.15, 0.95, 0.8)), 0, -0.2, 0), { vista: 'fianco', nota: 'Piano a 0,80 da terra' }), { vista: 'alla scrivania' }]]),
  ...libFamiglia('spazio-di-manovra', [
    [prsAccesso('CARROZZINA-ROTAZIONE', 'Spazio di rotazione 1,50, con carrozzina', 1.5, 1.5, l => [prsTratto(libC(0, 0, 0.75)), ...prsRuoteAlto(l, {}), ...(l <= 100 ? prsGira(0.66, 20, 75) : []), ...(l <= 50 ? prsGira(0.66, 200, 255) : [])]), { spazio: 'rotazione, occupato' }],
    [prsAccesso('SPAZIO-ROTAZIONE', 'Spazio di rotazione 1,50 x 1,50', 1.5, 1.5, l => [prsArea(-0.75, -0.75, 1.5, 1.5), prsTratto(libC(0, 0, 0.75)), ...(l <= 100 ? prsGira(0.6, 30, 330) : []), ...prsScritta(l, 0, 0, '1,50')]), { spazio: 'rotazione' }],
    [prsAccesso('SPAZIO-PORTA-BATTENTE', 'Spazio davanti a una porta a battente', 1.5, 2.82, l => [...prsMuriPorta(0.75, -0.25, 0.65), prsDavanti(-0.75, 0.06, 1.5, 1.5), prsDavanti(-0.75, -0.06, 1.5, -1.2), ...prsAnta(l, 0.65, 0.06, 0.9, 90), libA(0.65, 0.06, 0.9, 90, 180), ...(l <= 100 ? [libL(-0.25, -0.06, 0.65, -0.06)] : []), ...prsScritta(l, -0.25, 1.15, '1,50 x 1,50'), ...prsScritta(l, 0, -0.75, '1,50 x 1,20')], { fonte: ['neufert', 22], nota: 'Luce della porta 0,90, con 0,50 libero dalla parte della maniglia' }), { spazio: 'porta a battente' }],
    [prsAccesso('SPAZIO-PORTA-SCORREVOLE', 'Spazio davanti a una porta scorrevole', 1.9, 2.52, l => [...prsMuriPorta(0.95, -0.45, 0.45), prsDavanti(-0.95, 0.06, 1.9, 1.2), prsDavanti(-0.95, -0.06, 1.9, -1.2), l <= 50 ? libR(-0.03, 0.08, 0.95, 0.04) : libL(-0.03, 0.1, 0.92, 0.1), ...(l <= 100 ? [libL(-0.3, 0.3, 0.3, 0.3), libL(0.2, 0.35, 0.3, 0.3, 0.2, 0.25)] : []), ...prsScritta(l, 0, 0.75, '1,90 x 1,20'), ...prsScritta(l, 0, -0.75, '1,90 x 1,20')], { fonte: ['neufert', 22], nota: 'Luce della porta 0,90' }), { spazio: 'porta scorrevole' }],
    [prsAccesso('SPAZIO-WC', 'Accostamento al vaso in carrozzina', 1.63, 2.2, l => [prsTratto(libP(-0.815, 0, 0.135, 0, 0.135, 0.7, 0.685, 0.7, 0.685, 2.2, -0.815, 2.2)), libL(0.815, 0, 0.815, 1), ...libMossi(libWc(l), 0, 0.325, 0), ...(l <= 200 ? [libR(0.74, 0.1, 0.035, 0.7)] : []), ...(l <= 100 ? libMossi(prsRuoteAlto(l), 0, -0.4, 0.55) : []), ...prsScritta(l, -0.1, 1.55, '1,50 x 1,50')], { muro: true, lucido: 'ARREDI', fonte: ['neufert', 23], nota: 'A fianco del vaso 0,95 x 0,70, davanti 1,50 x 1,50, dall\'altra parte 0,30 dalla parete' }), { spazio: 'accostamento al vaso' }],
    [prsAccesso('INCONTRO-CARROZZINE', 'Incontro di due carrozzine 1,80 x 1,80', 1.8, 1.8, l => [prsArea(-0.9, -0.9, 1.8, 1.8), ...libMossi(prsRuoteAlto(l, {}), 0, 0.45, 0.1), ...libMossi(prsRuoteAlto(l, {}), 180, -0.45, -0.1)], { fonte: ['neufert', 22] }), { spazio: 'incontro' }],
    [prsAccesso('POSTO-CARROZZINE', 'Posto per due carrozzine 1,90 x 3,00', 1.9, 3, l => [libR(-0.95, 0, 1.9, 1.5), prsArea(-0.95, 1.5, 1.9, 1.5), ...prsDue(x => libMossi(prsRuoteAlto(l), 0, 0.46 * x, 0.68)), ...prsScritta(l, 0, 2.2, '1,90 x 1,50')], { muro: true }), { spazio: 'posto fermo' }]]),
  prsAccesso('SCRIVANIA-ACCESSIBILE', 'Scrivania accessibile 1,60 x 0,80', 1.6, 1.54, l => { const su = [0, 50.37, 50];   // un cerchio grande quanto basta a nascondere le gambe sotto il piano
    return [...libPiano(l, -0.8, 0, 1.6, 0.8), ...libMossi(prsRuoteAlto(l, { mani: [[-0.13, 0.28], [0.13, 0.28]], gomiti: [[-0.25, 0.08], [0.25, 0.08]] }, [], [su]), 180, 0, 1), ...(l <= 100 ? [prsTratto(libL(-0.45, 0.8, -0.45, 0.2, 0.45, 0.2, 0.45, 0.8))] : []), ...(l <= 20 ? [libR(-0.25, 0.12, 0.5, 0.04), libR(-0.22, 0.42, 0.44, 0.14)] : [])]; }, { muro: true, lucido: 'ARREDI', nota: 'Sotto il piano resta libero uno spazio largo 0,90; ' + PRS_INDICATIVE }),
  ...libFamiglia('doccia-accessibile', [[1.5, 1.5], [1.2, 0.9]].map(([w, h]) => [prsAccesso('DOCCIA-ACCESSIBILE-' + w * 100 + 'X' + h * 100, 'Doccia a pavimento ' + misura(w) + ' x ' + misura(h), w, h, l => prsDocciaPavimento(l, w, h), { muro: true, lucido: 'ARREDI', fonte: w === 1.5 ? ['neufert', 23] : ['propria'], nota: (w === 1.5 ? 'Area di movimento della fonte; s' : 'Misure indicative; s') + 'edile e maniglioni indicativi' }), { larghezza: w, profondita: h }])),
  ...libFamiglia('maniglione', [
    [prsAccesso('MANIGLIONE-60', 'Maniglione dritto 0,60', 0.6, 0.09, (l, w = 0.6) => [libRA(-w / 2, 0.05, w, 0.035, 0.016), ...(l <= 100 ? prsDue(x => [libR((w / 2 - 0.045) * x - 0.02, 0, 0.04, 0.05)]) : []), ...(l <= 20 ? prsDue(x => [libR((w / 2 - 0.045) * x - 0.04, 0, 0.08, 0.01)]) : [])], PRS_MANIGLIONE), { tipo: 'dritto' }],
    [prsAccesso('MANIGLIONE-RIBALTABILE', 'Maniglione ribaltabile 0,80', 0.12, 0.8, l => [libRA(-0.018, 0.02, 0.036, 0.78, 0.017), ...(l <= 100 ? [libR(-0.06, 0, 0.12, 0.02)] : []), ...(l <= 50 ? [libR(-0.035, 0.02, 0.07, 0.09)] : []), ...(l <= 20 ? [libRA(-0.032, 0.5, 0.064, 0.14, 0.02), libC(0, 0.065, 0.015)] : [])], PRS_MANIGLIONE), { tipo: 'ribaltabile' }],
    [prsAccesso('MANIGLIONE-A-L', 'Maniglione ad angolo, di fronte', 0.7, 0.7, l => [libP(-0.35, 0, 0.35, 0, 0.35, 0.7, 0.315, 0.7, 0.315, 0.035, -0.35, 0.035), ...(l <= 100 ? [[-0.31, 0.0175], [0.3325, 0.66]].map(([x, y]) => libC(x, y, 0.035)) : []), ...(l <= 50 ? [libC(0.3325, 0.0175, 0.035)] : [])], { ...PRS_MANIGLIONE, muro: false, vista: 'prospetto' }), { tipo: 'ad angolo' }]]),
  // serramenti da posare in un vano
  ...libFamiglia('porta-speciale', [
    ...[[0.9, 1], [1.6, 2]].map(([w, n]) => [prsSerramento('PORTA-A-VENTO-' + Math.round(w * 100), 'Porta a vento ' + misura(w) + (n > 1 ? ', due ante' : ''), w, prsTondo(2 * (w - 0.1) / n), l => prsAVento(l, w, n)), { tipo: 'a vento', larghezza: w }]),
    [prsSerramento('PORTA-A-BILICO-100', 'Porta a bilico 1,00', 1, 0.9, l => prsABilico(l, 1)), { tipo: 'a bilico', larghezza: 1 }],
    ...[[0.8, 1], [1.6, 2]].map(([w, n]) => [prsSerramento('PORTA-A-LIBRO-' + Math.round(w * 100), 'Porta a libro ' + misura(w) + (n > 1 ? ', due ante doppie' : ''), w, prsTondo((w - 0.1) / 2 / n * 0.906 + 0.08), l => prsALibro(l, w, n)), { tipo: 'a libro', larghezza: w }])]),
  ...libFamiglia('porta-girevole', [2, 3, 4].map(n => [prsSerramento('PORTA-GIREVOLE-' + n, 'Porta girevole a ' + ['due', 'tre', 'quattro'][n - 2] + ' ante 2,20', 2.32, [1.56, 1.8, 1.56][n - 2], l => prsGirevole(l, n)), { ante: n }])),
  prsSerramento('PARETE-PIEGHEVOLE-300', 'Parete pieghevole 3,00', 3, 0.27, l => prsPieghevole(l, 3)),
  ...libFamiglia('finestra-da-tetto', [[0.55, 0.8], [0.8, 1], [0.8, 1.2], [1.15, 1.2]].map(([w, h]) => [prsSerramento('FINESTRA-TETTO-' + Math.round(w * 100) + 'X' + Math.round(h * 100), 'Finestra da tetto ' + misura(w) + ' x ' + misura(h), w, h, l => prsDaTetto(l, w, h), { fonte: ['neufert', 102], nota: 'Misure generiche, in pianta: la profondità lungo la falda è maggiore e cresce con la pendenza', parole: 'lucernario abbaino falda' }), { larghezza: w, profondita: h }])),
  ...libFamiglia('persiana', ['battente', 'scorrevole', 'avvolgibile'].flatMap((tipo, i) => { const fonte = ['allen', 166], parole = 'scuro oscurante tapparella finestra', nome = i === 2 ? 'AVVOLGIBILE-120' : 'PERSIANA-' + tipo.toUpperCase() + '-120', titolo = i === 2 ? 'Avvolgibile 1,20' : 'Persiana ' + (i ? 'scorrevole' : 'a battente') + ' 1,20', w = [2.4, 2.46, 1.3][i];
    return [[prsSerramento(nome, titolo, w, [0.93, 0.48, 0.26][i], l => prsPersiana(l, 1.2, tipo), { fonte, parole }), { tipo, vista: 'pianta' }], [prsSerramento(nome + '-FRONTE', titolo + ', di fronte', [2.4, 2.5, 1.3][i], [1.4, 1.48, 1.65][i], l => prsPersianaFronte(l, 1.2, 1.4, tipo), { fonte, parole, vista: 'prospetto', nota: 'Finestra alta 1,40, con il punto d\'inserimento a metà del davanzale; ' + PRS_INDICATIVE }), { tipo, vista: 'di fronte' }]]; })),
  ...libFamiglia('battuta', [['interna', 98], ['esterna', 98], ['dritta', 98], ['doppia', 10]].map(([tipo, pagina]) => [prsSerramento(tipo === 'doppia' ? 'FINESTRA-DOPPIA-120' : 'BATTUTA-' + tipo.toUpperCase(), tipo === 'doppia' ? 'Finestra doppia 1,20' : 'Finestra 1,20 con battuta ' + tipo, 1.8, 0.3, l => tipo === 'doppia' ? prsBattuta(l, 1.2, 'interna', true) : prsBattuta(l, 1.2, tipo), { fonte: ['neufert', pagina], nota: 'Con 0,30 m di muro da 0,30 per parte, l\'esterno verso il basso' + (tipo === 'dritta' || tipo === 'doppia' ? '' : '; risalto della battuta 0,06') + '. ' + PRS_VANO, parole: 'mazzetta spalla infisso' }), { battuta: tipo }])),
  // antincendio
  ...libFamiglia('porta-tagliafuoco', [...[[0.9, 1], [1.2, 1], [1.8, 2]].map(([w, n]) => [prsFuoco('PORTA-TAGLIAFUOCO-' + Math.round(w * 100), 'Porta tagliafuoco ' + misura(w) + (n > 1 ? ', due ante' : ''), w, prsTondo((w - 0.1) / n + 0.12), l => prsTagliafuoco(l, w, n), { fonte: ['neufert', 517], parole: 'rei ei compartimentazione', nota: PRS_VANO + '. La classe di resistenza si scrive accanto' }), { larghezza: w, ante: n }]),
    [prsFuoco('PORTA-TAGLIAFUOCO-SCORREVOLE', 'Porta tagliafuoco scorrevole 2,00', 4.1, 0.46, l => prsTagliafuocoScorre(l, 2), { fonte: ['neufert', 517], parole: 'rei ei compartimentazione', nota: PRS_VANO + '. La classe di resistenza si scrive accanto' }), { larghezza: 2, ante: 'scorrevole' }]]),
  ...libFamiglia('idrante-a-parete', [
    [prsFuoco('IDRANTE-A-PARETE', 'Idrante a parete in cassetta, pianta', 0.6, 0.15, l => [libR(-0.3, 0, 0.6, 0.15), ...(l <= 200 ? [libPieno(libCoppie([-0.2, 0.04, 0.2, 0.04, 0.2, 0.11, -0.2, 0.11]))] : []), ...(l <= 50 ? [libR(-0.27, 0.15, 0.54, 0.015)] : []), ...(l <= 20 ? [libR(-0.28, 0.015, 0.56, 0.12), libC(0.25, 0.07, 0.02)] : [])], { muro: true, fonte: ['neufert', 518] }), { tipo: 'idrante', vista: 'pianta' }],
    [prsFuoco('IDRANTE-A-PARETE-FRONTE', 'Idrante a parete in cassetta, di fronte', 0.6, 0.7, l => [libR(-0.3, 0, 0.6, 0.7), libC(0, 0.33, 0.22), ...(l <= 100 ? [libR(-0.27, 0.03, 0.54, 0.64), libC(0, 0.33, 0.05)] : []), ...(l <= 50 ? [libC(0, 0.33, 0.15), libL(-0.2, 0.2, -0.2, 0.58, 0.05, 0.58, 0.14, 0.5), libC(0.2, 0.6, 0.035)] : []), ...(l <= 20 ? [libR(-0.215, 0.1, 0.03, 0.14), libL(0.2, 0.67, 0.2, 0.56), libC(0, 0.33, 0.185), libC(0, 0.33, 0.1)] : [])], { fonte: ['neufert', 518], vista: 'prospetto', nota: 'Il punto d\'inserimento è a metà del lato in basso' }), { tipo: 'idrante', vista: 'di fronte' }],
    [prsFuoco('CASSETTA-MANDATA', 'Attacco di mandata in cassetta, pianta', 0.7, 0.3, l => [libR(-0.35, 0, 0.7, 0.3), ...(l <= 200 ? [libC(0, 0.1, 0.05)] : []), ...(l <= 100 ? prsDue(s => [libC(s * 0.09, 0.2, 0.055)]) : []), ...(l <= 50 ? [libL(-0.04, 0.14, -0.06, 0.16), libL(0.04, 0.14, 0.06, 0.16)] : []), ...(l <= 20 ? [libR(-0.33, 0.02, 0.66, 0.26), ...prsDue(s => [libC(s * 0.09, 0.2, 0.04)])] : [])], { muro: true, fonte: ['neufert', 518], parole: 'autopompa colonna secca vigili del fuoco' }), { tipo: 'attacco di mandata', vista: 'pianta' }],
    [prsFuoco('CASSETTA-MANDATA-FRONTE', 'Attacco di mandata, di fronte', 0.7, 0.7, l => [libR(-0.35, 0, 0.7, 0.7), ...prsDue(s => [libC(s * 0.09, 0.4, 0.075)]), ...(l <= 100 ? [libR(-0.055, 0.49, 0.11, 0.21)] : []), ...(l <= 50 ? [...prsDue(s => [libC(s * 0.09, 0.4, 0.05)]), libR(-0.025, 0.24, 0.05, 0.09), libL(0, 0.24, 0, 0.14), libL(-0.07, 0.2, 0.07, 0.2)] : []), ...(l <= 20 ? [libR(-0.32, 0.03, 0.64, 0.64), libR(-0.07, 0.5, 0.14, 0.03)] : [])], { fonte: ['neufert', 518], vista: 'prospetto', nota: 'Il punto d\'inserimento è a metà del lato in basso', parole: 'autopompa colonna secca vigili del fuoco' }), { tipo: 'attacco di mandata', vista: 'di fronte' }]]),
  // portoni da garage
  ...libFamiglia('portone', [['BASCULANTE-250', 'Portone basculante 2,50', 2.5, 'basculante'], ['SEZIONALE-250', 'Portone sezionale 2,50', 2.5, 'sezionale'], ['SEZIONALE-500', 'Portone sezionale doppio 5,00', 5, 'sezionale'], ['AVVOLGIBILE-300', 'Portone avvolgibile 3,00', 3, 'avvolgibile'], ['SCORREVOLE-300', 'Portone scorrevole 3,00', 3, 'scorrevole'], ['LATERALE-250', 'Portone sezionale laterale 2,50', 2.5, 'laterale'], ['A-LIBRO-300', 'Portone a libro 3,00', 3, 'a libro']]
    .map(([nome, titolo, w, tipo]) => [prsPortoni('PORTONE-' + nome, titolo, ...{ basculante: [w + 0.16, 2.1], sezionale: [w + 0.16, 2.9], avvolgibile: [w + 0.24, 0.68], scorrevole: [2 * w + 0.1, 0.72], laterale: [w + 0.23, prsTondo(w + 0.71)], 'a libro': [w, prsTondo(w / 4 * 0.94 + 0.3)] }[tipo], l => prsPortone(l, w, tipo)), { tipo, larghezza: w, vista: 'pianta' }])),
  ...libFamiglia('portone-fronte', [['sezionale', 2.5, 2.25], ['avvolgibile', 3, 3]].map(([tipo, w, h]) => [prsPortoni('PORTONE-' + tipo.toUpperCase() + '-FRONTE', 'Portone ' + tipo + ' ' + misura(w) + ', di fronte', w + 0.16, h + 0.08, l => prsPortoneFronte(l, w, h, tipo), { vista: 'prospetto', nota: PRS_A_TERRA }), { tipo }])),
  // arredi: armadi, guardaroba, pianoforti
  ...libFamiglia('armadio-scorrevole', [1.8, 2.7].map(w => [prsArredo('ARMADIO-SCORREVOLE-' + w * 100, 'Armadio ad ante scorrevoli ' + misura(w), w, 0.68, l => prsArmadio(l, w, w > 2 ? 3 : 2), { fonte: ['propria'], nota: 'Le ante scorrono su due binari: 0,08 in più di profondità. Misure indicative' }), { larghezza: w }])),
  ...libFamiglia('cabina-armadio', [['DUE-LATI', 'due lati', 2, 2.7, 159], ['STRETTA', 'stretta', 1.5, 1.1, 159], ['ANGOLO', 'ad angolo', 2, 2, 0], ['U', 'a ferro di cavallo', 2.4, 2.2, 0]].map(([nome, tipo, w, h, pagina]) => [prsArredo('CABINA-ARMADIO-' + nome, 'Cabina armadio ' + tipo, w, h, l => prsCabina(l, w, h, tipo), pagina ? { fonte: ['neufert', pagina] } : { fonte: ['propria'], nota: 'Misure indicative' }), { tipo }])),
  prsArredo('GUARDAROBA', 'Guardaroba con vano a ripiani 1,03', 1.03, 0.6, l => [libR(-0.515, 0, 1.03, 0.6), libL(0.185, 0, 0.185, 0.6), ...prsAppesi(l, -0.515, 0.02, 0.7, 0.54), ...(l <= 100 ? [libL(0.185, 0, 0.515, 0.6)] : []), ...(l <= 50 ? [libL(0.185, 0.56, 0.515, 0.56)] : []), ...(l <= 20 ? [libManiglia(0.12, 0.6, 0.08), libManiglia(0.25, 0.6, 0.08), libL(-0.515, 0.555, 0.185, 0.555)] : [])], { fonte: ['neufert', 159] }),
  ...libFamiglia('appendiabiti', [
    [prsArredo('APPENDIABITI-100', 'Appendiabiti a parete 1,00', 1, 0.3, l => prsGanci(l, 1), { fonte: ['neufert', 11], nota: 'Un gancio ogni 0,20; tratteggiato lo spazio degli abiti' }), { tipo: 'a parete' }],
    [prsArredo('APPENDIABITI-RELLA', 'Rella per abiti 1,50', 1.5, 0.55, l => prsRella(l, 0, 0, 1.5), { muro: false, fonte: ['propria'], nota: 'Misure indicative' }), { tipo: 'rella' }],
    [prsArredo('APPENDIABITI-FILE', 'File di appendiabiti, 3,00 x 3,00', 3, 3, l => [-1.225, 0, 1.225].flatMap(y => prsRella(l, 0, y, 3)), { muro: false, fonte: ['propria'], nota: 'Tre file, con 0,67 di passaggio libero fra gli abiti. Misure indicative' }), { tipo: 'file' }]]),
  ...libFamiglia('pianoforte', [[prsArredo('PIANOFORTE-VERTICALE', 'Pianoforte verticale, con sgabello', 1.5, 1.1, l => [libR(-0.75, 0, 1.5, 0.6), ...prsTastiera(l, 0.43, 1.23), ...(l <= 100 ? [libL(-0.75, 0.35, 0.75, 0.35)] : []), libR(-0.3, 0.78, 0.6, 0.32), ...(l <= 20 ? [libR(-0.27, 0.81, 0.54, 0.26)] : [])], { fonte: ['neufert', 11], nota: 'Mobile 1,50 x 0,60, da 1,40 a 1,60 nella fonte' }), { tipo: 'verticale' }],
    ...[[1.55, 1.5], [2, 1.5], [2.75, 1.6]].map(([h, w]) => [prsArredo('PIANOFORTE-CODA-' + Math.round(h * 100), 'Pianoforte a coda ' + misura(h) + ', con sgabello', w, h + 0.52, l => prsCoda(l, w, h), { muro: false, fonte: ['neufert', 11], ...(h < 2 ? { nota: 'Largo 1,50: la fonte scrive 1,14, meno di una tastiera' } : {}) }), { tipo: 'a coda', lunghezza: h }])]),
  prsArredo('CASSETTIERA', 'Cassettiera 1,00 x 0,40', 1, 0.4, l => [libR(-0.5, 0, 1, 0.4), ...(l <= 100 ? [libL(-0.5, 0.37, 0.5, 0.37)] : []), ...(l <= 50 ? [libL(0, 0.37, 0, 0.4)] : []), ...(l <= 20 ? prsDue(s => [libManiglia(s * 0.25, 0.4, 0.12)]) : [])], { fonte: ['neufert', 11], nota: 'Nella fonte è larga da 1,00 a 1,50' }),
  prsArredo('SGABELLO', 'Sgabello', 0.45, 0.45, l => [libC(0, 0, 0.225), ...(l <= 50 ? [libC(0, 0, 0.19)] : []), ...(l <= 20 ? [libC(0, 0, 0.03)] : [])], { muro: false, fonte: ['neufert', 11] }),
  prsArredo('FASCIATOIO', 'Fasciatoio 0,80 x 0,90', 0.8, 0.9, l => [libR(-0.4, 0, 0.8, 0.9), ...(l <= 100 ? [libRA(-0.25, 0.08, 0.5, 0.74, 0.08)] : []), ...(l <= 50 ? [libRA(-0.16, 0.12, 0.32, 0.16, 0.05)] : []), ...(l <= 20 ? [libRA(-0.21, 0.12, 0.42, 0.66, 0.06)] : [])], { fonte: ['neufert', 11] }),
  prsArredo('LETTINO-BAMBINO', 'Lettino per bambino 0,70 x 1,40', 0.7, 1.4, l => [libR(-0.35, 0, 0.7, 1.4), ...(l <= 100 ? [libRA(-0.24, 0.07, 0.48, 0.3, 0.06), libL(-0.35, 0.46, 0.35, 0.46)] : []), ...(l <= 50 ? [libL(0.05, 0.46, 0.35, 0.76)] : []), ...(l <= 20 ? [libR(-0.32, 0.03, 0.64, 1.34)] : [])], { fonte: ['neufert', 11] }),
  prsArredo('TAVOLO-ALLUNGABILE', 'Tavolo allungabile, da 1,20 a 1,80', 1.8, 0.9, l => [libRA(-0.6, -0.45, 1.2, 0.9, 0.05), prsTratto(libR(0.6, -0.45, 0.3, 0.9)), prsTratto(libR(-0.9, -0.45, 0.3, 0.9)), ...(l <= 50 ? [libL(0, -0.45, 0, 0.45)] : []), ...(l <= 20 ? prsDue(s => [libC(s * 0.53, 0.38, 0.025), libC(s * 0.53, -0.38, 0.025)]) : [])], { muro: false, fonte: ['neufert', 11], nota: 'Tratteggiate le prolunghe. Profondità 0,90 indicativa' }),
  // ristorante: il tratteggio è lo spazio per la sedia e il servizio, 0,75 dal tavolo
  ...libFamiglia('tavolo-da-ristorante', [
    ...[['2', 0.63, 0.8, 1, false], ['4', 0.85, 0.85, 1, true], ['4-LUNGO', 1.25, 0.8, 2, false], ['6', 1.88, 0.8, 3, false], ['8', 2.5, 0.8, 4, false]].map(([nome, w, h, lato, testa]) => [prsArredo('RISTORANTE-' + nome, 'Ristorante, tavolo per ' + parseInt(nome) + ', ' + misura(w) + ' x ' + misura(h), prsTondo(testa ? w + 1.5 : w), prsTondo(h + 1.5), l => prsRistorante(l, w, h, lato, testa), PRS_RISTORANTE), { posti: parseInt(nome), forma: nome === '4' ? 'quadrato' : 'rettangolare' }]),
    ...[[4, 0.9], [6, 1.25], [8, 1.4], [10, 1.55]].map(([posti, d]) => [prsArredo('RISTORANTE-TONDO-' + posti, 'Ristorante, tondo per ' + posti + ', diametro ' + misura(d), prsTondo(d + 1.5), prsTondo(d + 1.5), l => [...libTavoloTondo(l, d / 2, posti), prsTratto(libC(0, 0, d / 2 + 0.75)), ...prsPosti(l, Array.from({ length: posti }, (_, i) => [...pPolare([0, 0], d / 2 - 0.17, 360 / posti * i + 90), 0]))], PRS_RISTORANTE), { posti, forma: 'tondo' }])]),
  prsArredo('BANCONE-SGABELLI', 'Bancone con quattro sgabelli 2,60', 2.6, 1.25, l => [libR(-1.3, 0, 2.6, 0.75), libL(-1.3, 0.4, 1.3, 0.4), ...[-0.975, -0.325, 0.325, 0.975].flatMap(x => [libC(x, 1.05, 0.2), ...(l <= 50 ? [libC(x, 1.05, 0.16)] : []), ...(l <= 20 ? [libC(x, 0.57, 0.1)] : [])]), ...(l <= 100 ? [libL(-1.3, 0.05, 1.3, 0.05)] : []), ...(l <= 50 ? [libR(-1.2, 0.1, 0.5, 0.25)] : [])], { fonte: ['neufert', 174], nota: 'Uno sgabello ogni 0,65; ' + PRS_INDICATIVE }),
  prsVoce('CONGELATORE-POZZETTO', 'Congelatore a pozzetto 0,90', 'cucina', 'ARREDI', 0.9, 0.65, l => [libR(-0.45, 0, 0.9, 0.65), ...(l <= 100 ? [libL(-0.45, 0.06, 0.45, 0.06), libT(0, 0.27, 'CF', 0.12)] : []), ...(l <= 20 ? [libR(-0.42, 0.08, 0.84, 0.54), libManiglia(0, 0.65, 0.2)] : [])], { muro: true, fonte: ['neufert', 11], nota: PRS_INDICATIVE[0].toUpperCase() + PRS_INDICATIVE.slice(1) }),
  // biciclette
  ...libFamiglia('bicicletta', [
    [prsMezzi('BICI-FIANCO', 'Bicicletta, di fianco', 1.8, 1.04, l => prsBiciFianco(l), { vista: 'fianco', nota: PRS_A_TERRA, fonte: ['neufert', 383] }), { vista: 'di fianco' }],
    [prsMezzi('BICI-FRONTE', 'Bicicletta, di fronte', 0.6, 1.04, l => [libRA(-0.022, 0, 0.044, 0.67, 0.02), libL(0, 0.67, 0, 0.98), libL(-0.3, 0.96, -0.2, 1.02, 0.2, 1.02, 0.3, 0.96), ...(l <= 100 ? [libL(-0.05, 0.335, -0.05, 0.72, 0.05, 0.72, 0.05, 0.335)] : []), ...(l <= 50 ? [libL(-0.17, 0.2, -0.05, 0.2), libL(0.05, 0.36, 0.17, 0.36), libL(-0.06, 0.335, 0.06, 0.335)] : []), ...(l <= 20 ? [libC(0, 0.84, 0.05), libR(-0.2, 0.18, 0.08, 0.03), libR(0.12, 0.34, 0.08, 0.03)] : [])], { vista: 'prospetto', nota: PRS_A_TERRA, fonte: ['neufert', 383] }), { vista: 'di fronte' }]]),
  ...libFamiglia('portabici', [['80', 'Portabici, passo 0,80', 3.9, 1.88, 'dritto'], ['ALTERNATO', 'Portabici a quote alternate, passo 0,50', 2.6, 2.08, 'alternato'], ['45', 'Portabici inclinato a 45 gradi', 5, 1.4, 'inclinato'], ['ARCHI', 'Archetti per biciclette, passo 1,20', 3.6, 1.8, 'archi'], ['DOPPIO', 'Portabici doppio, ruote incrociate', 3.4, 3.2, 'doppio'], ['CORSIA', 'Due file di biciclette con corsia 1,80', 3.9, 5.8, 'corsia']]
    .map(([nome, titolo, w, h, tipo]) => [prsMezzi('PORTABICI-' + nome, titolo, w, h, l => prsPortabici(l, tipo), { fonte: ['neufert', 383] }), { tipo }])),
  ...libFamiglia('tettoia-bici', [
    [prsMezzi('TETTOIA-BICI', 'Tettoia per cinque biciclette', 4.2, 2.5, l => [prsTratto(libR(-2.1, -1.25, 4.2, 2.5)), ...[-1.95, 0, 1.95].map(x => libR(x - 0.05, 0.95, 0.1, 0.1)), ...libMossi(prsPortabici(l, 'dritto'), 0, 0, -0.15), ...(l <= 50 ? [prsTratto(libL(-2.1, 1, 2.1, 1))] : [])], { fonte: ['neufert', 384], nota: 'Tratteggiata la copertura, profonda 2,50' }), { vista: 'pianta' }],
    [prsMezzi('TETTOIA-BICI-FIANCO', 'Tettoia per biciclette, di fianco', 2.5, 2.33, l => [libP(-1.25, 1.95, 1.25, 2.25, 1.25, 2.33, -1.25, 2.03), libR(-1.05, 0, 0.1, 1.974), ...libMossi(prsBiciFianco(l), 0, 0.1, 0), ...(l <= 100 ? [libL(-0.95, 1.45, -0.35, 2.058)] : []), ...(l <= 50 ? [libL(-0.95, 1.38, -0.28, 2.066), libR(1.17, 2.17, 0.1, 0.06)] : [])], { fonte: ['neufert', 384], vista: 'fianco', nota: PRS_A_TERRA + '. Alta 2,00 sotto trave' }), { vista: 'di fianco' }]]),
  // manovre e file di stalli
  ...libFamiglia('piazzola-di-manovra', [...Object.entries(PRS_MANOVRE).map(([nome, m]) => [prsMezzi('MANOVRA-' + nome, m.titolo, m.w, m.h, l => prsManovra(l, m), { lontano: true, finoA: { misura: 2000, segno: 2000 }, fonte: ['neufert', 389], stato: 'verificare', parole: 'inversione ritorno cul de sac strada', nota: 'Il punto d\'inserimento è ' + (m.asse || 'sull\'asse della strada') + ' dove comincia la piazzola. Tratteggiata la fascia da lasciare libera, compresa nelle misure' }), { tipo: m.tipo }]),
    [prsMezzi('MANOVRA-CURVA-AUTO', 'Curva di un\'automobile, raggio 5,85', 6.35, 6.35, l => [libA(0, 0, 5.85, 0, 90), libA(0, 0, 3.5, 0, 90), prsTratto(libA(0, 0, 6.35, 0, 90)), libL(3.5, 0, 5.85, 0), libL(0, 3.5, 0, 5.85), ...libMossi(libAuto(l, 1.76, 4.74), 24, ...pPolare(pPolare([0, 0], 4.38, 24), 1.27, 114)), ...(l <= 100 ? prsGira(4.68, 78, 88) : []), ...(l <= 50 ? [libL(-0.15, 0, 0.15, 0), libL(0, -0.15, 0, 0.15)] : [])], { lontano: true, fonte: ['neufert', 389], stato: 'verificare', nota: 'Il punto d\'inserimento è il centro della curva. Le due curve sono le tracce delle ruote, 3,50 e 5,85; fuori, 0,50 per gli sbalzi' }), { tipo: 'curva' }]]),
  ...libFamiglia('fila-di-stalli', [[90, 6, 5, 2], [60, 4.4, 5, 2], [45, 3, 5, 2], [30, 3, 4, 2], [0, 3.5, 3, 2], [90, 6, 5, 1], [0, 3.5, 3, 1]].map(([gradi, corsia, n, lati]) => { const p = prsPosteggio(gradi, corsia, n, lati);
    return [prsMezzi('PARCHEGGIO-' + (gradi || 'LINEA') + (lati > 1 ? '' : '-UN-LATO'), 'Stalli ' + (gradi ? 'a ' + gradi + ' gradi' : 'in linea') + (lati > 1 ? ', due lati' : ', un lato') + ', corsia ' + misura(corsia), p.w, p.h, l => prsParcheggio(l, p), { lontano: true, finoA: { misura: 2000, segno: 2000 }, fonte: ['neufert', 390], stato: 'verificare', parole: 'posti auto spina pettine corsia', nota: 'Stalli ' + (gradi ? '2,50 x 5,00' : '2,00 x 6,00') + ', ' + (gradi === 90 ? 'doppio senso' : 'senso unico') + ', ' + n * lati + ' posti' }), { angolo: gradi, lati }]; }))
];
