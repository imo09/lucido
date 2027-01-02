// ARREDI, PRIMA PARTE: le forme in tre dimensioni di sanitari, cucina e arredi, regolabili per famiglia. Motore, senza pagina (prove/arredi.test.mjs).
//   arrForma('letto', v => [parti])      v: { nome, w, h, l, z0, z1, oggetti }: misure in pianta, livello, da che altezza a che altezza, i segni della pianta
//   parte: { materia, gruppo, celle }    dentro un gruppo i pezzi che continuano sullo stesso piano non hanno linea; fra due gruppi sì
// Le coordinate sono quelle del blocco in pianta, con z da terra. I livelli: 200 il volume, 100 la forma, 50 il dettaglio.
// Il dettaglio rende più precisa la forma, non più fitto il disegno: due linee non stanno mai a meno di 0,30 mm sulla carta.

const ARR_FORME = {}, ARR_LIVELLI = [50, 100, 200];
const arrForma = (chiavi, fai) => { for (const k of [].concat(chiavi)) ARR_FORME[k] = fai; };
const arrLivello = scala => ARR_LIVELLI.find(l => scala <= l) || 200;

// ---------- pezzi ----------
const arrBox = (x, y, w, h, z0, z1) => vstPrisma([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], z0, z1);
const arrTondo = (x, y, r, z0, z1, n = 24) => ({ ...vstPrisma(Array.from({ length: n }, (_, i) => pPolare([x, y], r, 360 / n * i)), z0, z1), tonda: true });
const arrGiro = (punti, z0, z1, fori) => vstEstrusi(punti, fori, z0, z1).map(c => ({ ...c, tonda: true }));
// arrConca: un pieno con un incavo aperto in alto, fino alla quota "fondo"
const arrConca = (punti, foro, z0, fondo, z1) => [...arrGiro(punti, z0, fondo), ...arrGiro(punti, fondo, z1, [foro])];
const arrRett = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const arrSmusso = (x, y, w, h, r, n = 6) => [[x + w - r, y + r, -90], [x + w - r, y + h - r, 0], [x + r, y + h - r, 90], [x + r, y + r, 180]].flatMap(([a, b, g]) => libCurva(a, b, r, r, g, g + 90, n));   // un rettangolo con gli angoli tondi: passi di 15 gradi, che non danno spigoli
const arrOvale = (x, y, rx, ry, n = 28) => Array.from({ length: n }, (_, i) => { const a = 2 * Math.PI * i / n; return [x + rx * Math.cos(a), y + ry * Math.sin(a)]; });
// arrMappa(cella, f): la stessa cella con i punti spostati da f; se f ribalta, le facce si girano
function arrMappa(cella, f, ribalta = false) { const facce = cella.facce.map(x => vstFaccia(ribalta ? x.punti.map(f).reverse() : x.punti.map(f))).filter(Boolean); return { ...cella, facce }; }
// arrTronco: da un rettangolo in basso a uno in alto, con i lati paralleli (la cappa)
function arrTronco(P, z0, Q, z1) {
  if (mdlConvesso(P) < 0) { P = P.slice().reverse(); Q = Q.slice().reverse(); }   // le facce guardano in fuori anche se il contorno gira al contrario
  const giu = P.map(p => [...p, z0]), su = Q.map(p => [...p, z1]);
  return { facce: [vstFaccia(su), vstFaccia(giu.slice().reverse()), ...P.map((_, i) => { const j = (i + 1) % P.length; return vstFaccia([giu[i], giu[j], su[j], su[i]]); })].filter(Boolean) };
}
// arrSvasa: un pieno che verso il basso si stringe, con la schiena che resta contro il muro: di fronte una tazza si riconosce da qui
const arrSvasa = (giro, z0, z1, k = 0.66) => { const rq = rqDaPunti(giro), c = [(rq.x1 + rq.x2) / 2, rq.y1]; return { ...arrTronco(giro.map(p => [c[0] + (p[0] - c[0]) * k, c[1] + (p[1] - c[1]) * k]), z0, giro, z1), tonda: true }; };
// un disco in piedi, con l'asse lungo la profondità (l'oblò)
const arrDisco = (x, z, r, y0, y1) => arrMappa(arrTondo(x, z, r, y0, y1), ([a, b, c]) => [a, c, b], true);
const arrParte = (materia, gruppo, ...celle) => ({ materia, gruppo, celle: celle.flat().filter(Boolean) });
const arrMossi = (parti, gradi, dx, dy, segno = '') => { const m = matComponi(matRuota(gradi), matTrasla(dx, dy)), f = p => [...matPunto(m, [p[0], p[1]]), p[2]]; return parti.map(x => ({ ...x, gruppo: segno + x.gruppo, celle: x.celle.map(c => arrMappa(c, f)) })); };
const arrFila = (n, fai) => Array.from({ length: n }, (_, i) => fai(i)).flat();
const arrGambe = (x, y, w, h, z0, z1, s) => [[x, y], [x + w - s, y], [x + w - s, y + h - s], [x, y + h - s]].map(([a, b]) => arrBox(a, b, s, s, z0, z1));
// le ante: n pannelli uno accanto all'altro, ognuno un gruppo, perché fra un'anta e l'altra c'è la linea
const arrAnte = (segno, materia, x, w, n, y0, y1, z0, z1) => arrFila(n, i => arrParte(materia, segno + i, arrBox(x + w / n * i, y0, w / n, y1 - y0, z0, z1)));

// ---------- sanitari ----------
const arrD = (w, dritto, h, y = 0) => libD(w, dritto, h).punti.map(p => [p[0], p[1] + y]);
// la conca del vaso, del bidet: il bordo in alto è un gruppo a sé
const arrTazza = (v, giro, z0, z1, foro) => [arrParte('ceramica', 'tazza', arrSvasa(giro, z0, z1 - 0.12)), arrParte('ceramica', 'bordo', v.l <= 50 ? arrGiro(giro, z1 - 0.12, z1, [foro]) : arrGiro(giro, z1 - 0.12, z1))];
arrForma('vaso', v => {
  if (v.nome === 'WC-SOSPESO') return arrTazza(v, arrD(0.36, 0.3, 0.54), v.z0, v.z1, arrOvale(0, 0.31, 0.12, 0.15));
  if (v.nome === 'WC-ACCESSIBILE') { const giro = arrD(0.38, 0.24, 0.58, 0.22).map(([x, y]) => [x + 0.235, y]); return [...arrTazza(v, giro, 0, 0.48, arrOvale(0.235, 0.57, 0.12, 0.15)), arrParte('ceramica', 'cassetta', arrBox(0.045, 0, 0.38, 0.22, 0, v.z1)), arrParte('metallo', 'maniglione', arrBox(-0.425, 0, 0.035, 0.8, 0.765, 0.8))]; }
  return [...arrTazza(v, arrD(0.36, 0.2, 0.4, 0.17), 0, 0.39, arrOvale(0, 0.37, 0.12, 0.14)), arrParte('ceramica', 'cassetta', arrBox(-0.19, 0, 0.38, 0.17, 0.39, v.z1)), arrParte('ceramica', 'retro', arrBox(-0.12, 0, 0.24, 0.17, 0, 0.39))];
});
arrForma('bidet', v => arrTazza(v, arrD(v.w, v.h - 0.26, v.h), v.z0, v.z1, arrOvale(0, v.h - 0.23, 0.11, 0.15)));
arrForma('lavabo', v => {
  const giro = arrSmusso(-v.w / 2, 0, v.w, v.h, Math.min(0.08, v.h / 5)), vasche = v.nome === 'LAVABO-DOPPIO' ? 2 : 1, passo = v.w / vasche, r = Math.min(0.22, passo / 2 - 0.08);
  const conca = i => arrOvale(-v.w / 2 + passo * (i + 0.5), v.h * 0.58, r, v.h * 0.31), fondo = v.z1 - 0.12;
  return [arrParte('ceramica', 'lavabo', v.l <= 50 ? [arrSvasa(giro, v.z0, fondo, 0.8), ...arrGiro(giro, fondo, v.z1, Array.from({ length: vasche }, (_, i) => conca(i)))] : [arrSvasa(giro, v.z0, fondo, 0.8), ...arrGiro(giro, fondo, v.z1)])];
});
arrForma('doccia', v => {
  const { w, h, l, z1 } = v, angolo = /ANGOLO/.test(v.nome), x = angolo ? -w / 2 + 0.3 : 0, r = w - 0.35, giro = k => (angolo ? [[-w / 2 + k, k], [w / 2 - k, k], ...libCurva(-w / 2 + 0.35, 0.35, r - k, r - k, 0, 90, 10), [-w / 2 + k, w - k]] : arrRett(-w / 2 + k, k, w - 2 * k, h - 2 * k));
  return [arrParte('ceramica', 'piatto', l <= 50 ? arrConca(giro(0), giro(0.05), 0, 0.06, 0.1) : arrGiro(giro(0), 0, 0.1)),
    arrParte('metallo', 'asta', arrBox(x - 0.015, 0, 0.03, 0.03, 1.1, z1 - 0.03), ...(l <= 100 ? [arrBox(x - 0.015, 0.03, 0.03, 0.09, z1 - 0.06, z1 - 0.03)] : [])), arrParte('metallo', 'soffione', arrTondo(x, 0.12, 0.1, z1 - 0.03, z1)), ...(l <= 100 ? [arrParte('metallo', 'comando', arrBox(x - 0.13, 0, 0.26, 0.05, 1.07, 1.13))] : [])];
});
const arrBordo = (w, h) => arrSmusso(-w / 2 + 0.07, 0.07, w - 0.14, h - 0.14, 0.18);
arrForma('vasca', ({ w, h, l, z1 }) => (l > 100 ? [arrParte('ceramica', 'vasca', arrBox(-w / 2, 0, w, h, 0, z1))]
  : [arrParte('laccato', 'pannello', arrBox(-w / 2, 0, w, h, 0, z1 - 0.42), ...arrGiro(arrRett(-w / 2, 0, w, h), z1 - 0.42, z1 - 0.05, [arrBordo(w, h)])), arrParte('ceramica', 'bordo', arrGiro(arrRett(-w / 2, 0, w, h), z1 - 0.05, z1, [arrBordo(w, h)]))]));
arrForma('lavatrice', ({ w, h, l, z1 }) => l > 100 ? [arrParte('laccato', 'corpo', arrBox(-w / 2, 0, w, h, 0, z1))]
  : [arrParte('laccato', 'corpo', arrBox(-w / 2, 0, w, h - 0.02, 0, 0.73)), arrParte('laccato', 'comandi', arrBox(-w / 2, 0, w, h, 0.73, z1)), arrParte('vetro-scuro', 'oblo', arrDisco(0, 0.42, 0.17, h - 0.02, h)), ...(l <= 50 ? [arrParte('metallo', 'cornice', arrDisco(0, 0.42, 0.21, h - 0.02, h - 0.01))] : [])]);

// ---------- cucina ----------
// una base: zoccolo rientrato, corpo, ante, piano. "sopra" mette ciò che sta nel piano
const ARR_ZOCCOLO = 0.1, ARR_PIANO = 0.04;
function arrBase({ w, h, l, z1 }, { ante = w > 0.65 ? 2 : 1, foro = null, fronte = 'laccato', file = [1], piano = ARR_PIANO } = {}) {
  if (l > 100) return [arrParte('laccato', 'corpo', arrBox(-w / 2, 0, w, h, 0, z1))];
  const alto = z1 - piano, d = alto - ARR_ZOCCOLO, parti = [arrParte('zoccolo', 'zoccolo', arrBox(-w / 2, 0, w, h - 0.06, 0, ARR_ZOCCOLO)), arrParte('laccato', 'corpo', arrBox(-w / 2, 0, w, h - 0.04, ARR_ZOCCOLO, alto))];
  let z = ARR_ZOCCOLO;
  file.forEach((k, i) => { parti.push(...arrAnte('anta' + i + '/', fronte, -w / 2, w, ante, h - 0.04, h - 0.02, z, z + d * k)); z += d * k; });
  parti.push(arrParte('pietra', 'piano', foro && l <= 50 ? arrGiro(arrRett(-w / 2, 0, w, h), alto, z1, foro) : arrBox(-w / 2, 0, w, h, alto, z1)));
  return parti;
}
const arrFuochi = (fuochi, z) => fuochi.map(([x, y, r], i) => arrParte('fuoco', 'fuoco' + i, arrTondo(x, y, r, z - 0.005, z, 20)));
arrForma('base-cucina', v => {
  if (v.nome !== 'BASE-ANGOLO') return arrBase(v);
  const giro = k => [[-0.45, 0], [0.45, 0], [0.45, 0.6 - k], [0.15 - k, 0.6 - k], [0.15 - k, 0.9], [-0.45, 0.9]], z = v.z1 - ARR_PIANO;
  if (v.l > 100) return [arrParte('laccato', 'corpo', arrGiro(giro(0), 0, v.z1))];
  return [arrParte('zoccolo', 'zoccolo', arrGiro(giro(0.06), 0, ARR_ZOCCOLO)), arrParte('laccato', 'corpo', arrGiro(giro(0.02), ARR_ZOCCOLO, z)), arrParte('pietra', 'piano', arrGiro(giro(0), z, v.z1))];
});
arrForma('lavello', v => {
  const conca = (x, w) => arrSmusso(x, 0.13, w, 0.38, 0.05), vasche = v.nome === 'LAVELLO-2-VASCHE' ? [[-0.4, 0.37], [0.03, 0.37]] : v.nome === 'LAVELLO-GOCCIOLATOIO' ? [[-0.55, 0.45]] : [[-0.22, 0.44]];
  return arrBase(v, { foro: vasche.map(c => conca(...c)) });
});
arrForma('piano-cottura', v => {
  const grande = v.w > 0.7, fuochi = grande ? [[-0.24, 0.17, 0.07], [0.24, 0.17, 0.07], [-0.24, 0.4, 0.07], [0.24, 0.4, 0.07], [0, 0.28, 0.1]] : [[-0.13, 0.18, 0.08], [0.13, 0.18, 0.08], [-0.13, 0.4, 0.08], [0.13, 0.4, 0.08]];
  return [...arrBase(v, { ante: 1, fronte: 'vetro-scuro' }), ...(v.l <= 50 ? arrFuochi(fuochi, v.z1 + 0.005) : [])];
});
arrForma('CUCINA-MONOBLOCCO', v => [...arrBase(v, { ante: 3, foro: [arrSmusso(-0.85, 0.12, 0.42, 0.38, 0.05)] }), ...(v.l <= 50 ? arrFuochi([[0.35, 0.17, 0.08], [0.65, 0.17, 0.1], [0.35, 0.42, 0.1], [0.65, 0.42, 0.08]], v.z1 + 0.005) : [])]);
arrForma('lavastoviglie', v => arrBase(v, { ante: 1, piano: 0.03, file: [0.82, 0.18] }));
arrForma('frigorifero', ({ w, h, l, z1 }) => l > 100 ? [arrParte('laccato', 'corpo', arrBox(-w / 2, 0, w, h, 0, z1))]
  : [arrParte('laccato', 'corpo', arrBox(-w / 2, 0, w, h - 0.05, 0, z1)), ...(w > 0.7 ? arrAnte('anta', 'acciaio', -w / 2, w, 2, h - 0.05, h, 0.06, z1) : [arrParte('acciaio', 'anta0', arrBox(-w / 2, h - 0.05, w, 0.05, 0.06, 0.7)), arrParte('acciaio', 'anta1', arrBox(-w / 2, h - 0.05, w, 0.05, 0.7, z1))])]);
// un mobile chiuso: corpo, zoccolo e file di ante una sopra l'altra. file: dove si dividono, da terra
function arrMobile({ w, h, l, z0, z1 }, { ante, zoccolo = 0, file = [], materia = 'legno', anta = 0.04 }) {
  if (l > 100) return [arrParte(materia, 'corpo', arrBox(-w / 2, 0, w, h, z0, z1))];
  const quote = [z0 + zoccolo, ...file, z1];
  return [arrParte(materia, 'corpo', arrBox(-w / 2, 0, w, h - anta, z0, z1)), ...quote.slice(1).flatMap((z, i) => arrAnte('anta' + i + '/', materia, -w / 2, w, ante, h - anta, h, quote[i], z))];
}
arrForma('PENSILE-60', v => arrMobile(v, { ante: 1, materia: 'laccato', anta: 0.02 }));
arrForma('COLONNA-60', v => arrMobile(v, { ante: 1, zoccolo: ARR_ZOCCOLO, file: [1.35], materia: 'laccato', anta: 0.02 }));
arrForma('ARMADIO-A-MURO', v => arrMobile(v, { ante: 2, file: [1.6] }));
arrForma('CONGELATORE-POZZETTO', ({ w, h, l, z1 }) => l > 100 ? [arrParte('laccato', 'corpo', arrBox(-w / 2, 0, w, h, 0, z1))] : [arrParte('laccato', 'corpo', arrBox(-w / 2, 0, w, h - 0.02, 0, z1 - 0.07)), arrParte('laccato', 'coperchio', arrBox(-w / 2, 0, w, h, z1 - 0.07, z1))]);
arrForma('elettrodomestico', v => {
  const { w, h, l, z0, z1 } = v;
  if (/^FORNO/.test(v.nome)) return [arrParte('acciaio', 'corpo', arrBox(-w / 2, 0, w, h - 0.03, z0, z1)), arrParte('vetro-scuro', 'porta', arrBox(-w / 2, h - 0.03, w, 0.03, z0, z1 - 0.12)), arrParte('acciaio', 'comandi', arrBox(-w / 2, h - 0.03, w, 0.03, z1 - 0.12, z1))];
  const giu = arrRett(-w / 2, 0, w, h), su = arrRett(-0.15, 0, 0.3, 0.28);   // la cappa: labbro, tronco, camino
  return [arrParte('acciaio', 'cappa', vstPrisma(giu, z0, z0 + 0.06)), arrParte('acciaio', 'tronco', arrTronco(giu, z0 + 0.06, su, z0 + 0.25)), ...(l <= 200 ? [arrParte('acciaio', 'camino', vstPrisma(su, z0 + 0.25, z1))] : [])];
});

// ---------- sedute e tavoli ----------
// una sedia con il centro in [x, y] e lo schienale verso le Y positive, come libSedia
function arrSedia(l, x, y, gradi, segno, { seduta = 0.45, alta = 0.9 } = {}) {
  if (l > 100) return arrMossi([arrParte('legno', 'seduta', arrBox(-0.21, -0.21, 0.42, 0.45, 0, seduta)), arrParte('legno', 'schienale', arrBox(-0.21, 0.17, 0.42, 0.07, seduta, alta))], gradi, x, y, segno);
  return arrMossi([arrParte('legno', 'seduta', arrBox(-0.21, -0.21, 0.42, 0.41, seduta - 0.04, seduta)), arrParte('legno', 'gambe', ...arrGambe(-0.21, -0.21, 0.42, 0.41, 0, seduta - 0.04, 0.04)), arrParte('legno', 'schienale', arrBox(-0.21, 0.2, 0.42, 0.04, seduta - 0.04, alta))], gradi, x, y, segno);
}
// un piano con quattro gambe
const arrPiano = (x, y, w, h, z, { spesso = 0.03, gamba = 0.06, materia = 'legno' } = {}) => [arrParte(materia, 'piano', arrBox(x, y, w, h, z - spesso, z)), arrParte(materia, 'gambe', ...arrGambe(x + 0.03, y + 0.03, w - 0.06, h - 0.06, 0, z - spesso, gamba))];
const arrPianoTondo = (x, y, r, z) => [arrParte('legno', 'piano', arrTondo(x, y, r, z - 0.03, z)), arrParte('legno', 'colonna', arrTondo(x, y, 0.05, 0.03, z - 0.03, 20)), arrParte('legno', 'base', arrTondo(x, y, r * 0.5, 0, 0.03))];
const arrPosti = (l, w, h, lato, testa) => [...arrFila(lato, i => { const x = -w / 2 + w / lato * (i + 0.5); return [...arrSedia(l, x, h / 2 + 0.18, 0, 's' + i), ...arrSedia(l, x, -h / 2 - 0.18, 180, 'g' + i)]; }), ...(testa ? [...arrSedia(l, -w / 2 - 0.18, 0, 90, 't0'), ...arrSedia(l, w / 2 + 0.18, 0, -90, 't1')] : [])];
const arrTondoPosti = (l, r, posti) => arrFila(posti, i => { const a = 360 / posti * i, [x, y] = pPolare([0, 0], r + 0.18, a + 90); return arrSedia(l, x, y, a, 's' + i); });
const ARR_TAVOLI = { 'TAVOLO-2-POSTI': [0.7, 0.7, 1], 'TAVOLO-4-POSTI': [1.2, 0.8, 2], 'TAVOLO-6-POSTI': [1.6, 0.9, 2, true], 'TAVOLO-8-POSTI': [2, 0.9, 3, true], 'RISTORANTE-2': [0.63, 0.8, 1], 'RISTORANTE-4': [0.85, 0.85, 1, true], 'RISTORANTE-4-LUNGO': [1.25, 0.8, 2], 'RISTORANTE-6': [1.88, 0.8, 3], 'RISTORANTE-8': [2.5, 0.8, 4] };
const ARR_TAVOLI_TONDI = { 'TAVOLO-TONDO': [0.55, 4], 'TAVOLO-TONDO-6': [0.7, 6], 'RISTORANTE-TONDO-4': [0.45, 4], 'RISTORANTE-TONDO-6': [0.625, 6], 'RISTORANTE-TONDO-8': [0.7, 8], 'RISTORANTE-TONDO-10': [0.775, 10] };
arrForma(['tavolo', 'tavolo-da-ristorante'], v => {
  const z = /^RISTORANTE/.test(v.nome) ? 0.78 : 0.75, d = ARR_TAVOLI[v.nome], t = ARR_TAVOLI_TONDI[v.nome];
  if (t) return [...arrPianoTondo(0, 0, t[0], z), ...arrTondoPosti(v.l, ...t)];
  return d ? [...arrPiano(-d[0] / 2, -d[1] / 2, d[0], d[1], z), ...arrPosti(v.l, ...d)] : arrPiano(-v.w / 2, -v.h / 2, v.w, v.h, z);
});
arrForma('TAVOLO-ALLUNGABILE', v => arrPiano(-0.6, -0.45, 1.2, 0.9, v.z1));   // chiuso: le prolunghe in pianta sono tratteggiate
arrForma('sedia', v => {
  if (v.nome !== 'SEDIA-UFFICIO') return arrSedia(v.l, 0, 0, 0, '', { alta: v.z1 });
  const braccio = (x, s) => arrParte('tessuto', 'braccio' + s, arrBox(x, -0.15, 0.06, 0.28, 0.48, 0.68));
  return [arrParte('tessuto', 'seduta', arrBox(-0.24, -0.25, 0.48, 0.45, 0.4, 0.48)), arrParte('tessuto', 'schienale', arrBox(-0.22, 0.2, 0.44, 0.08, 0.48, v.z1)), braccio(-0.3, 0), braccio(0.24, 1), arrParte('metallo', 'stelo', arrTondo(0, -0.03, 0.03, 0.06, 0.4, 20)), arrParte('metallo', 'base', arrTondo(0, -0.03, 0.22, 0, 0.06))];
});
arrForma('SGABELLO', ({ w, z1 }) => [arrParte('legno', 'seduta', arrTondo(0, 0, w / 2, z1 - 0.04, z1)), arrParte('metallo', 'stelo', arrTondo(0, 0, 0.03, 0.03, z1 - 0.04, 20)), arrParte('metallo', 'base', arrTondo(0, 0, w * 0.4, 0, 0.03))]);
arrForma('scrivania', ({ w, h, l, z1 }) => { const p = h < 1.25 ? 0.7 : 0.8; return [...arrPiano(-w / 2, 0, w, p, 0.72), ...arrSedia(l, 0, h - 0.24, 0, 's', { alta: z1 }), ...(l <= 100 ? [arrParte('legno', 'cassetti', arrBox(w / 2 - 0.5, 0.1, 0.4, p - 0.15, 0.1, 0.69))] : [])]; });
arrForma('tavolino', ({ nome, w, h, z1 }) => nome === 'TAVOLINO-TONDO' ? arrPianoTondo(0, 0, w / 2, z1) : arrPiano(-w / 2, -h / 2, w, h, z1, { gamba: 0.04 }));
arrForma('BANCONE-SGABELLI', ({ w, l, z1 }) => [arrParte('legno', 'corpo', arrBox(-w / 2, 0, w, 0.55, 0, z1 - 0.04)), arrParte('pietra', 'piano', arrBox(-w / 2, 0, w, 0.75, z1 - 0.04, z1)),
  ...[-0.975, -0.325, 0.325, 0.975].flatMap((x, i) => [arrParte('legno', 'seduta' + i, arrTondo(x, 1.05, 0.2, 0.76, 0.8)), ...(l <= 200 ? [arrParte('metallo', 'stelo' + i, arrTondo(x, 1.05, 0.03, 0.03, 0.76, 20)), arrParte('metallo', 'base' + i, arrTondo(x, 1.05, 0.17, 0, 0.03))] : [])])]);
// divani: schienale lungo il muro, braccioli ai lati, un cuscino per posto
function arrDivano({ w, l, z1 }, cuscini, { seduta = 0.43, bracciolo = 0.62 } = {}) {
  const d = w - 0.36, parti = [arrParte('tessuto', 'schienale', arrBox(-w / 2, 0, w, 0.22, 0, z1)), arrParte('tessuto', 'braccio0', arrBox(-w / 2, 0.22, 0.18, 0.68, 0, bracciolo)), arrParte('tessuto', 'braccio1', arrBox(w / 2 - 0.18, 0.22, 0.18, 0.68, 0, bracciolo))];
  if (l > 100) return [...parti, arrParte('tessuto', 'seduta', arrBox(-d / 2, 0.22, d, 0.68, 0, seduta))];
  return [...parti, arrParte('tessuto', 'base', arrBox(-d / 2, 0.22, d, 0.66, 0, seduta - 0.16)), ...arrAnte('cuscino', 'tessuto', -d / 2, d, cuscini, 0.22, 0.9, seduta - 0.16, seduta)];
}
arrForma('divano', v => {
  if (v.nome !== 'DIVANO-ANGOLARE') return arrDivano(v.nome === 'DIVANO-LETTO' ? { ...v, h: 0.9 } : v, v.w < 1.2 ? 1 : v.w < 2.05 ? 2 : 3, v.w < 1.2 ? { seduta: 0.38, bracciolo: 0.65 } : {});
  const z = 0.43, posti = [[-1.12, 0.22, 0.735, 0.68], [-0.385, 0.22, 0.735, 0.68], [0.35, 0.22, 0.73, 1.78]], parti = [arrParte('tessuto', 'schienale', arrBox(-1.3, 0, 2.6, 0.22, 0, v.z1), arrBox(1.08, 0.22, 0.22, 1.78, 0, v.z1)), arrParte('tessuto', 'braccio', arrBox(-1.3, 0.22, 0.18, 0.68, 0, 0.62))];
  if (v.l > 100) return [...parti, arrParte('tessuto', 'seduta', ...posti.map(([x, y, w, h]) => arrBox(x, y, w, h, 0, z)))];
  return [...parti, arrParte('tessuto', 'base', ...posti.map(([x, y, w, h], i) => arrBox(x + (i === 2 ? 0.02 : 0), y, w - (i === 2 ? 0.02 : 0), h - 0.02, 0, z - 0.16))), ...posti.map(([x, y, w, h], i) => arrParte('tessuto', 'cuscino' + i, arrBox(x, y, w, h, z - 0.16, z)))];
});

// ---------- letti ----------
function arrLetto(l, w, { testa = 0.9, piano = 0.5, sotto = 0.1, lungo = 2 } = {}) {
  const parti = [arrParte('legno', 'testiera', arrBox(-w / 2, 0, w, 0.05, 0, testa))];
  if (l > 100) return [...parti, arrParte('tessuto', 'letto', arrBox(-w / 2, 0.05, w, lungo - 0.05, 0, piano))];
  const cuscini = w > 1.3 ? [[-w / 2 + 0.08, w / 2 - 0.12], [0.04, w / 2 - 0.12]] : [[-w / 2 + 0.1, w - 0.2]];
  return [...parti, arrParte('legno', 'giro', arrBox(-w / 2, 0.05, w, lungo - 0.05, sotto, piano - 0.2)), ...(sotto ? [arrParte('legno', 'piedi', ...arrGambe(-w / 2, 0.05, w, lungo - 0.05, 0, sotto, 0.06))] : []), arrParte('tessuto', 'materasso', arrBox(-w / 2 + 0.02, 0.05, w - 0.04, lungo - 0.07, piano - 0.2, piano)),
    ...cuscini.map(([x, lx], i) => arrParte('cuscino', 'cuscino' + i, arrBox(x, 0.08, lx, 0.42, piano, piano + 0.1)))];
}
arrForma('letto', v => arrLetto(v.l, v.w, { testa: v.z1, lungo: v.h }));
// sponde tutt'intorno e materasso dentro: culla e lettino
arrForma(['CULLA', 'LETTINO-BAMBINO'], ({ w, h, l, z1 }) => l > 100 ? [arrParte('legno', 'corpo', arrBox(-w / 2, 0, w, h, 0, z1))]
  : [arrParte('legno', 'sponde', arrBox(-w / 2, 0, w, 0.03, 0.25, z1), arrBox(-w / 2, h - 0.03, w, 0.03, 0.25, z1), arrBox(-w / 2, 0.03, 0.03, h - 0.06, 0.25, z1), arrBox(w / 2 - 0.03, 0.03, 0.03, h - 0.06, 0.25, z1)), arrParte('legno', 'piedi', ...arrGambe(-w / 2, 0, w, h, 0, 0.25, 0.05)), arrParte('tessuto', 'materasso', arrBox(-w / 2 + 0.03, 0.03, w - 0.06, h - 0.06, 0.33, 0.45))]);
arrForma('letto-salvaspazio', v => {
  const { w, h, l, z1 } = v;
  if (v.nome === 'LETTO-ESTRAIBILE') return arrMossi([...arrLetto(l, 0.9, { sotto: 0.27, testa: z1 }).filter(p => p.gruppo !== 'piedi'), ...(l <= 100 ? [arrParte('legno', 'estraibile', arrBox(-0.45, 0.05, 0.9, 1.95, 0.04, 0.25))] : [])], 90, w / 2, 0.45);
  if (v.nome !== 'LETTO-A-CASTELLO') return arrMobile({ ...v, h: 0.35 }, { ante: w > 1.3 && z1 > 1.5 ? 2 : 1, anta: 0.04 });   // chiuso: il letto aperto in pianta è tratteggiato
  const letto = (k, z) => [arrParte('legno', 'giro' + k, arrBox(-w / 2 + 0.02, 0.02, w - 0.04, 1.96, z - 0.25, z - 0.15)), arrParte('tessuto', 'materasso' + k, arrBox(-w / 2 + 0.06, 0.06, w - 0.12, 1.88, z - 0.15, z))];
  return [arrParte('legno', 'montanti', ...[[-w / 2, 0], [w / 2 - 0.06, 0], [-w / 2, 1.94], [w / 2 - 0.06, 1.94]].map(([x, y]) => arrBox(x, y, 0.06, 0.06, 0, z1))), ...letto(0, 0.35), ...letto(1, 1.1), arrParte('legno', 'sponda', arrBox(-w / 2 + 0.01, 0.06, 0.03, 1.88, 1.32, 1.42), arrBox(w / 2 - 0.04, 0.06, 0.03, 1.88, 1.32, 1.42)),
    arrParte('legno', 'scaletta', arrBox(0.05, 1.98, 0.04, 0.04, 0, 1.42), arrBox(0.34, 1.98, 0.04, 0.04, 0, 1.42), ...(l <= 100 ? [0.28, 0.56, 0.84, 1.12].map(z => arrBox(0.09, 1.98, 0.25, 0.04, z, z + 0.03)) : []))];
});

// ---------- contenitori ----------
arrForma('armadio', v => {
  if (v.nome !== 'ARMADIO-SCORREVOLE') return arrMobile(v, { ante: Math.max(1, Math.round(v.w / 0.6)), zoccolo: 0.06, anta: 0.045 });
  return arrScorrevole(v, 2);
});
// ante scorrevoli su due binari: una davanti all'altra
function arrScorrevole({ w, h, l, z1 }, ante) {
  if (l > 100) return [arrParte('legno', 'corpo', arrBox(-w / 2, 0, w, h, 0, z1))];
  return [arrParte('legno', 'corpo', arrBox(-w / 2, 0, w, h - 0.08, 0, z1)), ...arrFila(ante, i => arrParte('legno', 'anta' + i, arrBox(-w / 2 + w / ante * i, h - (i % 2 ? 0.04 : 0.08), w / ante, 0.04, 0.06, z1)))];
}
arrForma('armadio-scorrevole', v => arrScorrevole(v, v.w > 2 ? 3 : 2));
arrForma('COMODINO', v => arrMobile(v, { ante: 1, file: [v.z1 / 2], anta: 0.02 }));
arrForma('CASSETTIERA', v => arrMobile(v, { ante: 2, file: [1, 2].map(i => v.z1 * i / 3), anta: 0.03 }));
arrForma('GUARDAROBA', ({ w, l, h, z1 }) => l > 100 ? [arrParte('legno', 'corpo', arrBox(-w / 2, 0, w, h, 0, z1))] : [arrParte('legno', 'corpo', arrBox(-w / 2, 0, w, h - 0.045, 0.09, z1)), arrParte('legno', 'anta0', arrBox(-w / 2, h - 0.045, 0.7, 0.045, 0.09, z1)), arrParte('legno', 'anta1', arrBox(-w / 2 + 0.7, h - 0.045, w - 0.7, 0.045, 0.09, z1)), arrParte('legno', 'piedi', ...arrGambe(-w / 2, 0, w, h - 0.045, 0, 0.09, 0.05))]);
// una libreria aperta: fianchi, schiena e ripiani
function arrRipiani(x, w, h, z0, z1, passo, segno = '') {
  const n = Math.max(1, Math.round((z1 - z0) / passo)), s = 0.03;
  return [arrParte('legno', segno + 'cassa', arrBox(x, 0, s, h, z0, z1), arrBox(x + w - s, 0, s, h, z0, z1), arrBox(x + s, 0, w - 2 * s, 0.015, z0, z1), ...Array.from({ length: n + 1 }, (_, i) => { const z = Math.min(z1 - s, z0 + (z1 - z0) / n * i); return arrBox(x + s, 0.015, w - 2 * s, h - 0.015, z, z + s); }))];
}
arrForma('scaffale', ({ w, h, l, z1 }) => l > 100 ? [arrParte('legno', 'corpo', arrBox(-w / 2, 0, w, h, 0, z1))] : [arrParte('legno', 'zoccolo', arrBox(-w / 2, 0, w, h - 0.02, 0, 0.06)), ...arrRipiani(-w / 2, w, h, 0.06, z1, 0.35)]);
// un tratto di cabina armadio: bastone a 1,60 e ripiani per il resto, con la schiena sull'asse X
function arrModulo(w, h, z1, appesi = 0.62) {
  const k = w * appesi, s = 0.03, parti = [];
  if (appesi) parti.push(arrParte('legno', 'cassa', arrBox(-w / 2, 0, s, h, 0, z1), arrBox(-w / 2 + k - s, 0, s, h, 0, z1), arrBox(-w / 2 + s, 0, k - 2 * s, h, z1 - s, z1), arrBox(-w / 2 + s, 0, k - 2 * s, h, 1.7, 1.73), arrBox(-w / 2 + s, 0, k - 2 * s, h, 0, 0.06)), arrParte('metallo', 'bastone', arrBox(-w / 2 + s, h / 2 - 0.015, k - 2 * s, 0.03, 1.585, 1.615)));
  return appesi < 1 ? [...parti, ...arrRipiani(-w / 2 + k, w - k, h, 0, z1, 0.42, 'r')] : parti;
}
arrForma('cabina-armadio', ({ nome, w, h, l, z1 }) => {
  const pezzo = (lungo, p, appesi, gradi, x, y, segno) => arrMossi(l > 100 ? [arrParte('legno', 'corpo', arrBox(-lungo / 2, 0, lungo, p, 0, z1))] : arrModulo(lungo, p, z1, appesi), gradi, x, y, segno);
  if (/DUE-LATI/.test(nome)) return [...pezzo(w, 0.6, 0.62, 0, 0, 0, 'a'), ...pezzo(w, 0.6, 0.62, 180, 0, h, 'b')];
  if (/STRETTA/.test(nome)) return [...pezzo(h, 0.55, 1, -90, -w / 2, h / 2, 'a'), ...pezzo(h, 0.3, 0, 90, w / 2, h / 2, 'b')];
  return [...pezzo(w, 0.6, 0.62, 0, 0, 0, 'a'), ...pezzo(h - 0.6, 0.6, 1, -90, -w / 2, (h + 0.6) / 2, 'b'), ...(/-U$/.test(nome) ? pezzo(h - 0.6, 0.6, 1, 90, w / 2, (h + 0.6) / 2, 'c') : [])];
});
arrForma('appendiabiti', v => {
  const { w, h, z0, z1 } = v;
  if (v.nome === 'APPENDIABITI-100') return [arrParte('legno', 'asse', arrBox(-w / 2, 0, w, 0.025, z0, z1)), arrParte('metallo', 'ganci', ...Array.from({ length: Math.round(w / 0.2) }, (_, i) => arrBox(-w / 2 + 0.085 + 0.2 * i, 0.025, 0.03, 0.085, z0 + 0.06, z0 + 0.1)))];
  const fila = (y, segno) => [arrParte('metallo', segno + 'telaio', ...[-w / 2, w / 2 - 0.04].flatMap(x => [arrBox(x, y - 0.275, 0.04, 0.55, 0, 0.04), arrBox(x, y - 0.02, 0.04, 0.04, 0.04, z1)]), arrBox(-w / 2 + 0.04, y - 0.02, w - 0.08, 0.04, z1 - 0.07, z1 - 0.03))];
  return v.nome === 'APPENDIABITI-FILE' ? [-1.225, 0, 1.225].flatMap((y, i) => fila(y, 'f' + i)) : fila(0, '');
});
arrForma('MOBILE-TV', ({ w, h, l, z1 }) => [...arrMobile({ w, h, l, z0: 0, z1: 0.45 }, { ante: 3, zoccolo: 0.06, anta: 0.02 }), arrParte('vetro-scuro', 'schermo', arrBox(-0.5, 0.2, 1, 0.05, 0.51, z1)), arrParte('metallo', 'piede', arrBox(-0.12, 0.15, 0.24, 0.15, 0.45, 0.51))]);
arrForma('FASCIATOIO', ({ w, h, l, z1 }) => [...arrMobile({ w, h, l, z0: 0, z1: z1 - 0.07 }, { ante: 1, file: [0.27, 0.54], anta: 0.03 }), arrParte('tessuto', 'materassino', arrBox(-0.25, 0.08, 0.5, 0.74, z1 - 0.07, z1))]);
arrForma('pianoforte', v => {
  const { w, l, z1, oggetti } = v, sgabello = (x, y, sw, sh) => [arrParte('tessuto', 'sgabello', arrBox(x, y, sw, sh, 0.42, 0.5)), arrParte('legno', 'sgabello-gambe', ...arrGambe(x, y, sw, sh, 0, 0.42, 0.04))];
  if (v.nome === 'PIANOFORTE-VERTICALE') return [arrParte('nero', 'cassa', arrBox(-w / 2, 0, w, 0.35, 0, z1)), arrParte('nero', 'mensola', arrBox(-w / 2, 0.35, w, 0.25, 0.6, 0.72)), arrParte('nero', 'gambe', arrBox(-w / 2, 0.52, 0.08, 0.08, 0, 0.6), arrBox(w / 2 - 0.08, 0.52, 0.08, 0.08, 0, 0.6)), arrParte('laccato', 'tasti', arrBox(-0.615, 0.43, 1.23, 0.15, 0.72, 0.74)), ...sgabello(-0.3, 0.78, 0.6, 0.32)];
  const giro = oggetti.find(o => o.tipo === 'polilinea' && o.chiusa && o.punti.length > 20).punti, rq = rqDaPunti(giro), y0 = rq.y1, k = y0 + 0.26, coda = giro.filter(p => p[1] > k + 1e-6);   // in pianta la cassa è già lì: si prende da quei segni
  const sgab = rqDaPunti(oggetti.find(o => o.tipo === 'polilinea' && o.chiusa && o !== oggetti[0] && Math.min(...o.punti.map(p => p[1])) < y0 - 0.1).punti);
  return [arrParte('nero', 'cassa', arrGiro([[-w / 2, k], [w / 2, k], ...coda], 0.65, z1)), arrParte('nero', 'mensola', arrBox(-w / 2, y0, w, 0.26, 0.6, 0.72)), ...(l <= 100 ? [arrParte('laccato', 'tasti', arrBox(-0.615, y0 + 0.05, 1.23, 0.15, 0.72, 0.74))] : []),
    arrParte('nero', 'gambe', arrBox(-w / 2 + 0.06, k + 0.03, 0.1, 0.1, 0, 0.65), arrBox(w / 2 - 0.16, k + 0.03, 0.1, 0.1, 0, 0.65), arrBox(-w / 2 + 0.2, rq.y2 - 0.35, 0.1, 0.1, 0, 0.65)), ...sgabello(sgab.x1, sgab.y1, sgab.x2 - sgab.x1, sgab.y2 - sgab.y1)];
});
