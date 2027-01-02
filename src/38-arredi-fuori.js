// ARREDI, LE FORME DI FUORI: verde, mezzi, persone, arredo urbano, esterni. Motore, senza pagina (prove/arredi.test.mjs).
// Molte voci sono fatte di pezzi dritti che in pianta ci sono già: ARR_PEZZI dice solo da che altezza a che altezza sta ognuno.

// ---------- aiuti ----------
// arrProfilo: una sagoma vista di fianco, [profondità, altezza], tirata da x0 a x1; arrProfiloX: vista di fronte, [x, altezza], tirata da y0 a y1
const arrProfilo = (P, x0, x1, tonda = false) => vstEstrusi(P, [], x0, x1).map(c => ({ ...arrMappa(c, ([a, b, c]) => [c, a, b]), ...(tonda ? { tonda } : {}) }));
const arrProfiloX = (P, y0, y1) => vstEstrusi(P, [], y0, y1).map(c => arrMappa(c, ([a, b, c]) => [a, c, b], true));
const arrRuota = (x0, x1, y, z, r) => ({ ...arrMappa(arrTondo(y, z, r, x0, x1), ([a, b, c]) => [c, a, b]), tonda: true });
// una lama in piedi lungo il tratto da p a q, spessa s
const arrLama = (p, q, s, z0, z1) => { const L = pDist(p, q), n = pPer([p[1] - q[1], q[0] - p[0]], s / 2 / L); return vstPrisma([pMeno(p, n), pMeno(q, n), pSomma(q, n), pSomma(p, n)], z0, z1); };
// arrCupola: un ellissoide, o la sua parte da "da" a "a" gradi (-90 in basso, 90 in cima), a fette. I passi sotto i 20 gradi non danno spigoli
function arrCupola(x, y, rx, ry, zc, rz, da = -90, a = 90) {
  const n = Math.max(1, Math.ceil((a - da) / (rz > rx * 1.2 ? 10 : 18))), giro = g => { const k = Math.max(0.02, Math.cos(g * Math.PI / 180)); return arrOvale(x, y, rx * k, ry * k, 24); }, z = g => zc + rz * Math.sin(g * Math.PI / 180);
  return Array.from({ length: n }, (_, i) => { const g = da + (a - da) * i / n, h = da + (a - da) * (i + 1) / n; return { ...arrTronco(giro(g), z(g), giro(h), z(h)), tonda: true }; });
}
const arrScala = (P, k, c) => { const q = c || rqCentro(rqDaPunti(P)); return P.map(p => [q[0] + (p[0] - q[0]) * k, q[1] + (p[1] - q[1]) * k]); };
// arrSegno(v, i): il segno numero i della pianta come poligono. Un cerchio diventa un poligono, una linea una lama
function arrSegno(v, i, z0, z1, s = 0.04) {
  const o = v.oggetti[i];
  if (o.tipo === 'cerchio') return [arrTondo(o.centro[0], o.centro[1], o.raggio, z0, z1)];
  const P = o.punti || [o.da, o.a];
  return o.chiusa ? (P.length > 12 ? arrGiro(P, z0, z1) : vstEstrusi(P, [], z0, z1)) : P.slice(1).map((q, k) => arrLama(P[k], q, s, z0, z1));
}
const arrRq = (v, i) => { const o = v.oggetti[i]; return o.tipo === 'cerchio' ? { x1: o.centro[0] - o.raggio, x2: o.centro[0] + o.raggio, y1: o.centro[1] - o.raggio, y2: o.centro[1] + o.raggio } : rqDaPunti(o.punti || [o.da, o.a]); };
// ARR_PEZZI.NOME = [[segno della pianta, da, a, materia], ...]. Al posto del segno si può scrivere [x, y, larghezza, profondità]. a: null vuol dire fino in cima
const ARR_PEZZI = {};
function arrPezzi(voci) {
  for (const [nome, pezzi] of Object.entries(voci)) {
    ARR_PEZZI[nome] = pezzi;
    arrForma(nome, v => pezzi.map(([che, z0, z1, materia], i) => arrParte(materia, 'p' + i, Array.isArray(che) ? arrBox(...che, z0, z1 ?? v.z1) : arrSegno(v, che, z0, z1 ?? v.z1))));
  }
}

// ---------- verde ----------
// la chioma sta dove la disegna la pianta
const arrChioma = (v, fai) => { const r = arrRq(v, 0); return fai(rqCentro(r), (r.x2 - r.x1) / 2, (r.y2 - r.y1) / 2); };
arrForma('albero', ({ w, z1, ...v }) => [arrParte('tronco', 'tronco', arrTondo(0, 0, w * 0.022 + 0.02, 0, z1 * 0.35, 20)), arrParte('foglia', 'chioma', arrChioma(v, (c, rx, ry) => arrCupola(...c, rx, ry, z1 * 0.64, z1 * 0.36)))]);
arrForma('conifera', ({ w, z1, ...v }) => [arrParte('tronco', 'tronco', arrTondo(0, 0, w * 0.02, 0, z1 * 0.12, 20)), arrParte('foglia', 'chioma', arrChioma(v, (c, rx, ry) => ({ ...arrTronco(arrOvale(...c, rx, ry, 24), z1 * 0.12, arrOvale(...c, rx * 0.015, ry * 0.015, 24), z1), tonda: true })))]);
arrForma('PALMA', v => [arrParte('tronco', 'tronco', arrTondo(0, 0, 0.16, 0, v.z1 - 0.3, 20)), ...Array.from({ length: 9 }, (_, i) => { const P = v.oggetti[i + 1].punti, c = rqCentro(rqDaPunti(P)), u = pPer(c, 1 / pDist(c, [0, 0])), z = p => v.z1 - 0.35 * (edilScalare(p, u) - 0.16); return arrParte('foglia', 'foglia' + i, vstPrisma(P, p => z(p) - 0.05, z)); })]);
arrForma('arbusto', ({ w, z1 }) => [arrParte('foglia', 'chioma', arrCupola(0, 0, w * 0.47, w * 0.47, z1 * 0.45, z1 * 0.55, -54, 90).filter(Boolean), arrTondo(0, 0, w * 0.27, 0, z1 * 0.02))]);
const arrCespi = (v, da, z0) => v.oggetti.slice(da).map((_, i) => { const r = arrRq(v, i + da), c = rqCentro(r), k = (r.x2 - r.x1) / 2; return arrParte('foglia', 'cespo' + i, arrCupola(c[0], c[1], k, k, z0, v.z1 - z0, 0, 90)); });
arrForma('aiuola', v => [arrParte('pietra', 'bordo', arrSegno(v, 0, 0, 0.12)), ...arrCespi(v, 1, 0.12)]);
arrForma('FIORIERA', v => [arrParte('pietra', 'vaso', arrSegno(v, 0, 0, v.z1 - 0.25)), ...arrCespi(v, 1, v.z1 - 0.25)]);

// ---------- mezzi ----------
// le ruote a coppie: y dei due assi, raggio; x: la faccia di fuori
const arrRuote = (x, r, assi, s = 0.2) => arrParte('nero', 'ruote', ...assi.flatMap(y => [arrRuota(-x, -x + s, y, r, r), arrRuota(x - s, x, y, r, r)]));
function arrAuto(v) {
  const P = v.oggetti[0].punti, H = v.z1, lungo = arrRq(v, 0), davanti = arrRq(v, 1), dietro = arrRq(v, 2), cinta = H * 0.62, x = lungo.x2, y0 = dietro.y1, y1 = davanti.y2, corto = lungo.y2 - lungo.y1;
  return [arrParte('laccato', 'corpo', arrGiro(P, 0.2, cinta)), arrParte('vetro-scuro', 'vetri', arrTronco(arrRett(-x + 0.08, y0, 2 * x - 0.16, y1 - y0), cinta, arrRett(-x + 0.22, dietro.y2, 2 * x - 0.44, davanti.y1 - dietro.y2), H - 0.04)), arrParte('laccato', 'tetto', arrBox(-x + 0.22, dietro.y2, 2 * x - 0.44, davanti.y1 - dietro.y2, H - 0.04, H)),
    arrRuote(x - 0.02, 0.31, [lungo.y2 - corto * 0.19, lungo.y1 + corto * 0.19])];
}
arrForma('automobile', arrAuto);
arrForma('AUTO-PORTE-APERTE', v => [...arrAuto(v), ...[3, 5].map(i => arrParte('laccato', 'porta' + i, arrSegno(v, i, 0.3, v.z1 * 0.62, 0.04)))]);
// un autocarro: cabina, cassoni sopra il telaio, specchi, ruote. I segni della pianta: cabina c, cassoni, specchi
const arrCamion = (v, c, cassoni, { specchi = [], basso = 1.1, cabina = Math.min(v.z1, 2.95), sopra = v.z1 } = {}) => {
  const r = arrRq(v, c), x = r.x2, lungo = r.y2 - r.y1, assi = [r.y2 - lungo * 0.45];
  for (const i of cassoni) { const q = arrRq(v, i), L = q.y2 - q.y1; assi.push(q.y1 + L * 0.18); if (L > 5) assi.push(q.y1 + L * 0.18 + 1.15); }
  return [arrParte('laccato', 'cabina', arrSegno(v, c, 0.45, cabina)), arrParte('vetro-scuro', 'parabrezza', arrBox(-x + 0.12, r.y2 - 0.02, 2 * x - 0.24, 0.03, cabina * 0.55, cabina * 0.85)), ...cassoni.flatMap((i, k) => { const q = arrRq(v, i); return [arrParte('acciaio', 'cassone' + k, arrSegno(v, i, basso, sopra)), arrParte('nero', 'telaio' + k, arrBox(-0.45, q.y1 + 0.1, 0.9, q.y2 - q.y1 + 0.1, 0.6, basso))]; }),
    ...specchi.map(i => arrParte('nero', 'specchio' + i, arrSegno(v, i, 1.7, Math.min(2.1, cabina - 0.1)))), arrRuote(x - 0.03, 0.48, assi, 0.28)];
};
arrForma('mezzo-pesante', v => {
  const s = { specchi: [2, 3] };
  switch (v.nome) {
    case 'FURGONE': return [arrParte('laccato', 'corpo', arrGiro(v.oggetti[0].punti, 0.25, v.z1)), arrParte('vetro-scuro', 'parabrezza', arrBox(-0.72, 2.74, 1.44, 0.02, 1.2, 1.75)), arrRuote(1, 0.34, [1.75, -1.65])];
    case 'AUTOCARRO': return arrCamion(v, 1, [0], { sopra: v.z1 });
    case 'AUTOCARRO-LEGGERO': return arrCamion(v, 0, [4], { ...s, basso: 0.8, cabina: v.z1 });
    case 'AUTOCARRO-3-ASSI': case 'AUTOARTICOLATO': return arrCamion(v, 0, [4], s);
    case 'AUTOTRENO': return [...arrCamion(v, 0, [4, 5], s), arrParte('nero', 'timone', arrSegno(v, 8, 0.65, 0.75, 0.1))];
    case 'AUTOCARRO-RIFIUTI': return [...arrCamion(v, 0, [4], s), arrParte('acciaio', 'bocca', arrSegno(v, 5, 0.9, v.z1 - 0.25))];
    case 'AUTOPOMPA-CALCESTRUZZO': return [...arrCamion(v, 0, [4], { ...s, sopra: 1.9 }), arrParte('acciaio', 'tramoggia', arrSegno(v, 5, 0.7, 1.5)), ...[8, 9].map(i => arrParte('laccato', 'braccio' + i, arrSegno(v, i, v.z1 - 0.45, v.z1))), arrParte('laccato', 'torretta', arrBox(-0.3, 2.1, 0.6, 0.6, 1.9, v.z1 - 0.45))];
    case 'AUTOSCALA': return [arrParte('laccato', 'cabina', arrBox(-1.22, 2.45, 2.44, 2.3, 0.45, 2.7)), arrParte('vetro-scuro', 'parabrezza', arrBox(-1.1, 4.74, 2.2, 0.02, 1.5, 2.3)), arrParte('laccato', 'corpo', arrBox(-1.25, -5.75, 2.5, 8.1, 0.6, 2.2)), ...[5, 6].map(i => arrParte('nero', 'specchio' + i, arrSegno(v, i, 1.9, 2.3))),
      arrParte('acciaio', 'torretta', arrTondo(0, -3.4, 0.9, 2.2, v.z1 - 0.4)), arrParte('acciaio', 'scala', arrBox(-0.45, -5.2, 0.9, 10.95, v.z1 - 0.4, v.z1)), arrRuote(1.2, 0.48, [3.6, -2.6, -3.75], 0.28)];
    default: {   // autobus: fianchi, finestre, tetto
      const casse = v.nome === 'AUTOBUS-SNODATO' ? [0, 3] : [0], r = arrRq(v, 0), fine = arrRq(v, casse[casse.length - 1]);
      return [...casse.flatMap((i, k) => { const P = v.oggetti[i].punti; return [arrParte('laccato', 'fianco' + k, arrGiro(P, 0.3, v.z1 * 0.4)), arrParte('vetro-scuro', 'vetri' + k, arrGiro(arrScala(P, 0.995), v.z1 * 0.4, v.z1 * 0.82)), arrParte('laccato', 'tetto' + k, arrGiro(P, v.z1 * 0.82, v.z1))]; }), ...(casse.length > 1 ? [arrParte('nero', 'soffietto', arrSegno(v, 4, 0.35, v.z1 - 0.1))] : []), arrRuote(1.25, 0.48, casse.length > 1 ? [r.y2 - 2.7, r.y1 + 2, fine.y1 + 3] : [r.y2 - 2.7, r.y1 + 3.4], 0.28)];
    }
  }
});
// una bicicletta con il centro in c, rivolta dove guarda l'angolo g (0: verso le Y positive)
function arrBici(l, c, g, segno, H = 1.04) {
  const r = 0.33, lama = (y0, z0, y1, z1, s = 0.035) => { const L = Math.hypot(y1 - y0, z1 - z0), n = [(z0 - z1) / L * s / 2, (y1 - y0) / L * s / 2]; return arrProfilo([[y0 - n[0], z0 - n[1]], [y1 - n[0], z1 - n[1]], [y1 + n[0], z1 + n[1]], [y0 + n[0], z0 + n[1]]], -0.015, 0.015); };
  return arrMossi([arrParte('nero', 'ruote', arrRuota(-0.02, 0.02, 0.57, r, r), arrRuota(-0.02, 0.02, -0.57, r, r)), arrParte('laccato', 'telaio', ...(l > 100 ? lama(-0.57, r, 0.4, 0.78) : [...lama(-0.57, r, -0.12, 0.3), ...lama(-0.12, 0.3, 0.4, 0.78), ...lama(-0.24, 0.74, 0.4, 0.78), ...lama(-0.12, 0.3, -0.27, 0.86)]), ...lama(0.57, r, 0.38, H - 0.03)), ...(l > 100 ? [] : [arrParte('nero', 'sella', arrBox(-0.06, -0.4, 0.12, 0.25, 0.86, 0.91))]), arrParte('nero', 'manubrio', arrBox(-0.3, 0.41, 0.6, 0.03, H - 0.04, H))], g, c[0], c[1], segno);
}
// le biciclette di un portabici sono già in pianta: due ruote, il telaio, il manubrio. Il resto è ciò che le regge
function arrBiciDi(v) {
  const parti = [], resto = [], O = v.oggetti, eRuota = o => o && o.chiusa && o.punti.length === 4 && Math.abs(Math.min(pDist(o.punti[0], o.punti[1]), pDist(o.punti[1], o.punti[2])) - 0.05) < 0.02 && Math.abs(Math.max(pDist(o.punti[0], o.punti[1]), pDist(o.punti[1], o.punti[2])) - 0.66) < 0.02;
  for (let i = 0; i < O.length; i++) {
    if (!(eRuota(O[i]) && eRuota(O[i + 1]))) { resto.push(i); continue; }
    const q = O[i + 2].punti || [O[i + 2].da, O[i + 2].a], c = pMedio(q[0], q[q.length - 1]), manubrio = rqCentro(arrRq(v, i + 3)), ruote = [rqCentro(arrRq(v, i)), rqCentro(arrRq(v, i + 1))].sort((a, b) => pDist(a, manubrio) - pDist(b, manubrio));
    parti.push(...arrBici(v.l, c, pAngolo(ruote[1], ruote[0]) - 90, 'b' + i));
    i += 3;
  }
  return { parti, resto };
}
arrForma('due-ruote', v => v.nome === 'BICI' ? arrBici(v.l, [0, 0], 0, '', v.z1) : [arrParte('nero', 'ruote', arrRuota(-0.06, 0.06, 0.755, 0.295, 0.295), arrRuota(-0.08, 0.08, -0.755, 0.295, 0.295)), arrParte('laccato', 'corpo', arrSegno(v, 2, 0.35, v.z1 * 0.78)), arrParte('nero', 'forcella', ...arrProfilo([[0.5, 0.8], [0.62, 0.8], [0.8, 0.3], [0.72, 0.3]], -0.04, 0.04)), arrParte('nero', 'manubrio', arrBox(-0.4, 0.36, 0.8, 0.05, v.z1 - 0.05, v.z1), arrBox(-0.03, 0.38, 0.06, 0.1, v.z1 * 0.78, v.z1 - 0.05))]);
arrForma(['portabici', 'STALLO-BICI', 'tettoia-bici'], v => {
  const { parti, resto } = arrBiciDi(v), tettoia = v.nome === 'TETTOIA-BICI';
  const regge = resto.filter(i => v.oggetti[i].tipoLinea !== 'tratteggiata').map(i => { const o = v.oggetti[i], montante = tettoia && o.chiusa; return arrParte('acciaio', 'regge' + i, montante ? arrSegno(v, i, 0, v.z1 - 0.08) : o.chiusa || o.tipo === 'cerchio' ? arrSegno(v, i, 0, 0.8) : arrSegno(v, i, 0.3, 0.36, 0.02)); });
  return [...parti, ...regge, ...(tettoia ? [arrParte('acciaio', 'tetto', arrSegno(v, 0, v.z1 - 0.08, v.z1))] : [])];
});
arrForma('contenitore', ({ w, h, z1 }) => [arrParte('laccato', 'corpo', arrBox(-w / 2 + 0.05, -h / 2, w - 0.05, h, 0, z1)), ...[0, 1].map(i => arrParte('laccato', 'anta' + i, arrBox(-w / 2, -h / 2 + h / 2 * i, 0.05, h / 2, 0.15, z1 - 0.1)))]);
arrForma('casa-mobile', v => v.nome === 'ROULOTTE'
  ? [arrParte('laccato', 'corpo', arrSegno(v, 0, 0.45, v.z1)), arrParte('vetro-scuro', 'finestra', arrBox(0.99, -2.4, 0.02, 1, 1.3, 1.9), arrBox(-1.01, -2.4, 0.02, 1, 1.3, 1.9)), arrParte('nero', 'timone', arrSegno(v, 1, 0.45, 0.53, 0.07), ...arrSegno(v, 2, 0.45, 0.58)), arrRuote(0.98, 0.32, [-0.6])]
  : [arrParte('laccato', 'corpo', arrSegno(v, 0, 0.4, v.z1)), arrParte('vetro-scuro', 'parabrezza', arrBox(-0.75, 3.29, 1.5, 0.02, 1.3, 2)), arrRuote(1.05, 0.34, [2.3, -1.9])]);
arrForma('PASSEGGINO', v => [arrParte('tessuto', 'seduta', arrSegno(v, 0, 0.45, 0.62)), ...[1, 2].map(i => arrParte('nero', 'ruota' + i, arrRuota(arrRq(v, i).x1, arrRq(v, i).x2, -0.35, 0.15, 0.15))), arrParte('nero', 'ruota3', arrRuota(-0.03, 0.03, 0.5, 0.1, 0.1)), arrParte('metallo', 'telaio', ...[-0.22, 0.19].flatMap(x => arrProfilo([[-0.6, v.z1 - 0.04], [-0.57, v.z1], [0.45, 0.14], [0.42, 0.1]], x, x + 0.03)), arrBox(-0.25, -0.6, 0.5, 0.03, v.z1 - 0.03, v.z1)), arrParte('tessuto', 'capottina', arrBox(-0.22, -0.4, 0.44, 0.25, 0.62, 0.95))]);
arrForma('carico-merci', v => {
  if (v.nome === 'PIATTAFORMA-DI-CARICO') return [arrParte('acciaio', 'piano', arrSegno(v, 0, v.z1 - 0.08, v.z1)), arrParte('acciaio', 'base', arrSegno(v, 1, 0, 0.08)), arrParte('metallo', 'forbici', ...[-0.5, 0.42].flatMap(y => [[-1.3, 1.3], [1.3, -1.3]].flatMap(([a, b]) => arrProfiloX([[a, 0.08], [a, 0.18], [b, v.z1 - 0.08], [b, v.z1 - 0.18]], y, y + 0.08))))];
  return [arrParte('pietra', 'piano', arrSegno(v, 0, 0, 1.1)), ...[1, 2].map(i => arrParte('nero', 'spalla' + i, arrSegno(v, i, 0, v.z1))), arrParte('nero', 'architrave', arrBox(-1.03, -0.6, 2.06, 0.6, 3.1, v.z1)), arrParte('acciaio', 'labbro', arrSegno(v, 6, 1.02, 1.1))];
});

// ---------- persone ----------
// una persona rivolta verso le Y positive, con il centro in [x, y]: forme tonde e poche linee, per dare la misura a un disegno
function arrTesta(x, y, z1) { return arrParte('pelle', 'testa', arrCupola(x, y, 0.08, 0.105, z1 - 0.12, 0.12), arrTondo(x, y - 0.01, 0.05, z1 - 0.3, z1 - 0.2, 20)); }
// un braccio, una gamba, il busto: dall'ovale in basso, stretto di k, a quello in alto; su: dove sta quello in alto, se non sopra l'altro
const arrArto = (x, y, rx, ry, z0, z1, k = 0.75, su = [x, y]) => ({ ...arrTronco(arrOvale(x, y, rx * k, ry * k, 20), z0, arrOvale(...su, rx, ry, 20), z1), tonda: true });
function arrPersona(x, y, H, segno = '', passo = 0) {
  const avanti = s => (s > 0 ? passo : -passo * 1.45);   // il piede dietro resta più lontano di quello davanti
  return arrMossi([arrTesta(0, 0, H), arrParte('tessuto', 'busto', arrArto(0, 0, 0.19, 0.12, H * 0.5, H * 0.82, 0.85)), ...[-1, 1].flatMap(s => [arrParte('tessuto', 'braccio' + s, arrArto(s * (passo ? 0.235 : 0.215), -s * passo * 0.5, 0.045, 0.05, H * 0.44, H * 0.8, 0.77, [s * 0.165, 0])), arrParte('tessuto', 'gamba' + s, arrArto(s * 0.09, avanti(s), 0.085, 0.095, 0.03, H * 0.52, 0.6, [s * 0.08, 0])), arrParte('nero', 'piede' + s, arrBox(s * 0.09 - 0.045, avanti(s) - 0.08, 0.09, 0.26, 0, 0.06))])], 0, x, y, segno);
}
// seduta su un piano a 0,45, con le gambe verso le Y positive. gomito: fin dove si aprono le braccia; piede: la punta
const arrSeduto = (x, y, H, segno = '', { gomito = 0.27, piede = 0.65 } = {}) => arrMossi([arrTesta(0, 0, H), arrParte('tessuto', 'busto', arrArto(0, 0, 0.19, 0.11, 0.47, H - 0.3, 0.9)), ...[-1, 1].flatMap(s => { const mano = s > 0 ? gomito - 0.07 : -gomito, spalla = s > 0 ? 0.17 : -0.24; return [arrParte('tessuto', 'coscia' + s, arrBox(s * 0.1 - 0.07, 0.02, 0.14, piede - 0.17, 0.46, 0.6)), arrParte('tessuto', 'gamba' + s, arrBox(s * 0.1 - 0.05, piede - 0.27, 0.1, 0.12, 0.06, 0.46)), arrParte('nero', 'piede' + s, arrBox(s * 0.1 - 0.045, piede - 0.27, 0.09, 0.27, 0, 0.06)),
  arrParte('tessuto', 'braccio' + s, arrTronco(arrRett(mano, -0.06, 0.07, 0.12), 0.68, arrRett(spalla, -0.06, 0.07, 0.12), H - 0.32), arrBox(mano, 0.06, 0.07, 0.28, 0.68, 0.76))]; })], 0, x, y, segno);
arrForma('persona-pianta', v => {
  const H = v.z1;
  switch (v.nome) {
    case 'PERSONA-CHE-CAMMINA': return arrPersona(0, 0, H, '', 0.2);
    case 'PERSONE-AFFIANCATE': return [...arrPersona(-0.31, 0, H, 'a'), ...arrPersona(0.31, 0, H, 'b')];
    case 'PERSONA-SEDUTA': return [...arrSeduto(0, 0, H), ...arrSedia(v.l, 0, 0.04, 180, 's')];
    case 'PERSONA-AL-TAVOLO': return [...arrSeduto(0, 0, H), ...arrSedia(v.l, 0, 0.04, 180, 's'), ...arrPiano(-0.4, 0.22, 0.8, 0.8, 0.75)];
    case 'PERSONA-SDRAIATA': return [arrParte('pelle', 'testa', arrCupola(0, 0.84, 0.08, 0.105, 0.12, 0.1)), arrParte('tessuto', 'busto', arrGiro(arrOvale(0, 0.4, 0.21, 0.36), 0.02, v.z1)), ...[-1, 1].flatMap(s => [arrParte('tessuto', 'gamba' + s, arrBox(s * 0.1 - 0.08, -0.85, 0.16, 0.98, 0.02, 0.18)), arrParte('nero', 'piede' + s, arrBox(s * 0.1 - 0.05, -0.93, 0.1, 0.08, 0.02, 0.26)), arrParte('tessuto', 'braccio' + s, arrBox(s * 0.26 - 0.04, 0, 0.08, 0.65, 0.02, 0.12))]), arrParte('tessuto', 'sotto', arrBox(-0.2, -0.1, 0.4, 0.8, 0, 0.02))];
    default: return arrPersona(0, 0, H);
  }
});

// ---------- arredo urbano ----------
arrPezzi({
  PANCHINA: [[[-0.9, 0.1, 1.8, 0.45], 0.4, 0.45, 'legno'], [[-0.9, 0, 1.8, 0.1], 0.45, null, 'legno'], [[-0.72, 0.02, 0.08, 0.5], 0, 0.4, 'metallo'], [[0.64, 0.02, 0.08, 0.5], 0, 0.4, 'metallo']],
  PANCA: [[0, 0.4, null, 'legno'], [[-0.72, -0.2, 0.08, 0.4], 0, 0.4, 'metallo'], [[0.64, -0.2, 0.08, 0.4], 0, 0.4, 'metallo']],
  'TAVOLO-PICNIC': [[0, 0.73, null, 'legno'], [1, 0.41, 0.46, 'legno'], [2, 0.41, 0.46, 'legno'], ...[-0.65, 0.57].flatMap(x => [[[x, -0.75, 0.08, 1.5], 0.33, 0.41, 'legno'], [[x, -0.28, 0.08, 0.1], 0, 0.73, 'legno'], [[x, 0.18, 0.08, 0.1], 0, 0.73, 'legno']])],
  CASSONETTO: [[0, 0.15, 1.2, 'laccato'], [[-0.675, 0.03, 1.35, 1], 1.2, null, 'laccato'], [[-0.6, 0.15, 0.12, 0.12], 0, 0.15, 'nero'], [[0.48, 0.15, 0.12, 0.12], 0, 0.15, 'nero'], [[-0.6, 0.8, 0.12, 0.12], 0, 0.15, 'nero'], [[0.48, 0.8, 0.12, 0.12], 0, 0.15, 'nero']],
  DISSUASORE: [[0, 0, null, 'metallo']],
  LETTINO: [[[-0.35, -0.975, 0.7, 1.325], 0.28, 0.35, 'tessuto'], ...[[-0.33, -0.9], [0.27, -0.9], [-0.33, 0.25], [0.27, 0.25]].map(p => [[...p, 0.06, 0.06], 0, 0.28, 'legno'])],
  BARBECUE: [[0, 0, 0.8, 'pietra'], [1, 0.8, null, 'nero']]
});
const arrLettino = ARR_FORME.LETTINO;
arrForma('LETTINO', v => [...arrLettino(v), arrParte('tessuto', 'schienale', ...arrProfilo([[0.35, 0.28], [0.35, 0.35], [0.94, v.z1], [0.975, v.z1 - 0.06]], -0.35, 0.35))]);
arrForma('lampione', v => [arrParte('pietra', 'piede', arrTondo(0, 0, 0.1, 0, 0.2)), arrParte('metallo', 'palo', arrTondo(0, 0, 0.05, 0.2, v.z1 - 0.05, 20)), ...v.oggetti.map((o, i) => o.tipo === 'cerchio' ? null : o.chiusa ? arrParte('acciaio', 'lampada' + i, arrSegno(v, i, v.z1 - 0.12, v.z1)) : arrParte('metallo', 'braccio' + i, arrSegno(v, i, v.z1 - 0.1, v.z1 - 0.05, 0.05))).filter(Boolean)]);
arrForma('CESTINO', ({ w, l, z1 }) => [arrParte('acciaio', 'cesto', l <= 50 ? arrConca(arrOvale(0, 0, w / 2, w / 2), arrOvale(0, 0, w / 2 - 0.05, w / 2 - 0.05), 0.05, z1 - 0.3, z1) : arrTondo(0, 0, w / 2, 0.05, z1)), arrParte('nero', 'base', arrTondo(0, 0, w / 2 - 0.04, 0, 0.05))]);
arrForma('fontana', v => v.nome === 'FONTANELLA' ? [arrParte('metallo', 'colonna', arrSegno(v, 1, 0, v.z1)), arrParte('pietra', 'vasca', arrSvasa(v.oggetti[0].punti, 0, 0.6, 0.6), ...arrGiro(v.oggetti[0].punti, 0.6, 0.72, [arrOvale(0, 0.46, 0.15, 0.15)]))]
  : [arrParte('pietra', 'vasca', arrConca(arrOvale(0, 0, 2, 2, 32), arrOvale(0, 0, 1.75, 1.75, 32), 0, 0.1, 0.45)), arrParte('acqua', 'acqua', arrTondo(0, 0, 1.75, 0.1, 0.35)), arrParte('pietra', 'colonna', arrTondo(0, 0, 0.18, 0.35, v.z1 - 0.15)), arrParte('pietra', 'coppa', { ...arrTronco(arrOvale(0, 0, 0.2, 0.2), v.z1 - 0.15, arrOvale(0, 0, 0.5, 0.5), v.z1), tonda: true })]);
arrForma('PENSILINA', v => [arrParte('acciaio', 'tetto', arrSegno(v, 0, v.z1 - 0.08, v.z1)), arrParte('metallo', 'montanti', ...[3, 4, 5].flatMap(i => arrSegno(v, i, 0, v.z1 - 0.08))), arrParte('vetro-scuro', 'fondo', arrBox(-1.85, 0.07, 3.7, 0.02, 0.25, v.z1 - 0.25)), arrParte('vetro-scuro', 'fianchi', arrBox(-1.91, 0.13, 0.02, 0.97, 0.25, v.z1 - 0.25), arrBox(1.89, 0.13, 0.02, 0.97, 0.25, v.z1 - 0.25)), arrParte('legno', 'panca', arrSegno(v, 2, 0.4, 0.45)), arrParte('metallo', 'piedi', arrBox(-1.2, 0.3, 0.06, 0.1, 0, 0.4), arrBox(0.34, 0.3, 0.06, 0.1, 0, 0.4))]);
// un tetto a due falde sopra un rettangolo, con il colmo lungo la X
const arrFalde = (r, z0, z1) => arrProfilo([[r.y1, z0], [r.y2, z0], [(r.y1 + r.y2) / 2, z1]], r.x1, r.x2);
const arrCasetta = (v, i, segno, z0, gronda, colmo) => { const r = arrRq(v, i); return [arrParte('legno', segno + 'pareti', arrBox(r.x1 + 0.08, r.y1 + 0.08, r.x2 - r.x1 - 0.16, r.y2 - r.y1 - 0.16, z0, gronda)), arrParte('legno', segno + 'tetto', arrFalde(r, gronda, colmo)), ...(z0 > 0 ? [arrParte('legno', segno + 'pali', ...arrGambe(r.x1 + 0.1, r.y1 + 0.1, r.x2 - r.x1 - 0.2, r.y2 - r.y1 - 0.2, 0, z0, 0.1))] : [])]; };
arrForma('gioco', v => {
  const H = v.z1, rampa = (x0, x1, y0, z0, y1, z1, s = 0.08) => arrProfilo([[y0, z0 - s], [y0, z0], [y1, z1], [y1, z1 - s]], x0, x1), rampaX = (x0, z0, x1, z1, y0, y1, s = 0.08) => arrProfiloX([[x0, z0 - s], [x0, z0], [x1, z1], [x1, z1 - s]], y0, y1);
  switch (v.nome) {
    case 'ALTALENA': return [arrParte('legno', 'trave', arrBox(-1.7, -0.06, 3.4, 0.12, H - 0.12, H)), arrParte('legno', 'gambe', ...[-1.7, 1.6].flatMap(x => [[-1, -0.9, -0.05, 0.05], [1, 0.9, 0.05, -0.05]].flatMap(([a, b, c, d]) => arrProfilo([[a, 0], [b, 0], [d, H - 0.12], [c, H - 0.12]], x, x + 0.1)))),
      ...[-0.8, 0.8].flatMap((x, i) => [arrParte('nero', 'sedile' + i, arrBox(x - 0.25, -0.1, 0.5, 0.2, 0.45, 0.49)), arrParte('metallo', 'catene' + i, arrBox(x - 0.23, -0.015, 0.03, 0.03, 0.49, H - 0.12), arrBox(x + 0.2, -0.015, 0.03, 0.03, 0.49, H - 0.12))])];
    case 'SCIVOLO': return [arrParte('acciaio', 'pista', ...rampa(-0.25, 0.25, 0.8, 1.5, -1.5, 0.35), arrBox(-0.25, -1.8, 0.5, 0.3, 0.27, 0.35)), arrParte('legno', 'piano', arrBox(-0.45, 0.8, 0.9, 0.4, 1.42, 1.5)), arrParte('legno', 'pali', ...arrGambe(-0.45, 0.8, 0.9, 0.4, 0, 1.42, 0.08)), arrParte('legno', 'sponde', arrBox(-0.45, 0.8, 0.04, 0.4, 1.5, H), arrBox(0.41, 0.8, 0.04, 0.4, 1.5, H)), arrParte('legno', 'scaletta', ...rampa(-0.3, -0.24, 1.2, 1.5, 1.8, 0.08), ...rampa(0.24, 0.3, 1.2, 1.5, 1.8, 0.08), ...[0.25, 0.5, 0.75, 1, 1.25].map(z => { const y = 1.2 + 0.6 * (1.5 - z) / 1.42; return arrBox(-0.24, y - 0.04, 0.48, 0.1, z - 0.04, z); }))];
    case 'GIOSTRINA': return [arrParte('acciaio', 'pedana', arrTondo(0, 0, 1, 0.1, 0.18)), arrParte('metallo', 'perno', arrTondo(0, 0, 0.05, 0.18, H - 0.05, 20), arrTondo(0, 0, 0.2, 0, 0.1, 20)), arrParte('metallo', 'volante', arrTondo(0, 0, 0.25, H - 0.05, H)), arrParte('metallo', 'maniglie', ...Array.from({ length: 6 }, (_, i) => pPolare([0, 0], 0.9, 60 * i)).map(p => arrBox(p[0] - 0.02, p[1] - 0.02, 0.04, 0.04, 0.18, H - 0.05)))];
    case 'GIOCO-A-MOLLA': return [arrParte('metallo', 'molla', arrTondo(0, -0.05, 0.1, 0, 0.38, 20)), arrParte('laccato', 'sella', arrSegno(v, 0, 0.38, 0.5)), arrParte('laccato', 'sagoma', ...arrProfilo([[0.1, 0.5], [0.42, 0.5], [0.4, H], [0.2, H]], -0.05, 0.05)), arrParte('nero', 'maniglia', arrBox(-0.17, 0.11, 0.34, 0.03, 0.62, 0.65))];
    case 'SABBIERA': case 'SABBIERA-GRANDE': { const P = v.oggetti[1].punti; return [arrParte('legno', 'bordo', vstEstrusi(v.oggetti[0].punti, [P], 0, H)), arrParte('sabbia', 'sabbia', vstPrisma(P, 0, H - 0.15))]; }
    case 'CASETTA-GIOCO': return arrCasetta(v, 0, '', 0, 1.15, H);
    case 'CASETTE-CON-PONTE': return [...[0, 2, 4].flatMap((i, k) => arrCasetta(v, i, 'c' + k, 0.9, 1.75, H)), arrParte('legno', 'ponte', arrSegno(v, 6, 0.82, 0.9)), arrParte('legno', 'corrimano', arrBox(-1.35, 0.4, 2.7, 0.05, 1.5, 1.56), arrBox(-1.35, 1.25, 2.7, 0.05, 1.5, 1.56)), arrParte('legno', 'scaletta', ...rampa(-0.3, 0.3, 0.4, 0.9, -1.6, 0.08))];
    case 'TORRE-GIOCO': { const t = arrRq(v, 2); return [...arrCasetta(v, 0, 'c', 1.4, 2.5, H), arrParte('legno', 'piano', arrSegno(v, 2, 1.42, 1.5)), arrParte('legno', 'pali', ...arrGambe(t.x1, t.y1, t.x2 - t.x1, t.y2 - t.y1, 0, 2.3, 0.1)), arrParte('acciaio', 'pista', ...rampaX(0.85, 1.5, 3.65, 0.3, 0.4, 1)), arrParte('legno', 'rampa', ...rampaX(-2.25, 1.4, -3.65, 0.1, 0.35, 1.05)), arrParte('legno', 'rete', ...rampa(-2.25, -0.95, -0.1, 1.4, -1.9, 0.08, 0.05)), arrParte('legno', 'scaletta', ...rampa(0.35, 0.85, 0.05, 1.5, -1.5, 0.08))]; }
    case 'DONDOLO': return [arrParte('legno', 'asse', arrSegno(v, 0, 0.45, 0.55)), arrParte('legno', 'perno', arrSegno(v, 1, 0, 0.45)), arrParte('metallo', 'maniglie', ...[-1.57, 1.53].flatMap(x => [arrBox(x, -0.02, 0.04, 0.04, 0.55, H - 0.04), arrBox(x, -0.2, 0.04, 0.4, H - 0.04, H)]))];
    default: { const alti = [H, H, H - 0.15, H - 0.34]; return [...alti.map((z, i) => arrParte('legno', 'palo' + i, arrSegno(v, i, 0, z))), arrParte('metallo', 'sbarre', ...[0, 1, 2].map(i => arrBox(-1.8 + 1.2 * i, -0.02, 1.2, 0.04, alti[i + 1] - 0.1, alti[i + 1] - 0.06)))]; }
  }
});
const arrBidone = (P, H, segno = '') => [arrParte('laccato', segno + 'corpo', arrSvasa(P, 0, H - 0.1, 0.78)), arrParte('laccato', segno + 'coperchio', arrGiro(P, H - 0.1, H))];
arrForma('contenitore-per-rifiuti', v => v.nome !== 'ISOLA-PER-RIFIUTI' ? arrBidone(v.oggetti[0].punti, v.z1)
  : [...v.oggetti.flatMap((o, i) => { const r = o.chiusa && o.punti.length > 12 && arrRq(v, i), area = r && (r.x2 - r.x1) * (r.y2 - r.y1); return area > 0.42 && v.oggetti[i - 1] && !(v.oggetti[i - 1].chiusa && arrRq(v, i - 1).x1 < r.x1 && v.oggetti[i - 1].punti.length > 12) ? arrBidone(o.punti, area > 0.8 ? 1.25 : 1.1, 'b' + i) : []; }),
    ...[-1.7, 0.75].flatMap((x, i) => [arrParte('acciaio', 'tetto' + i, arrBox(x, -1.6, 0.95, 3.2, v.z1 - 0.06, v.z1)), arrParte('legno', 'fianchi' + i, arrBox(x, -1.54, 0.95, 0.05, 0, v.z1 - 0.06), arrBox(x, 1.49, 0.95, 0.05, 0, v.z1 - 0.06), arrBox(i ? 1.65 : -1.7, -1.49, 0.05, 2.98, 0, v.z1 - 0.06))])]);
arrForma('tomba', v => v.oggetti.flatMap((_, i) => i % 3 ? [] : [arrParte('pietra', 'bordo' + i, arrSegno(v, i, 0, 0.1)), arrParte('foglia', 'terra' + i, arrSegno(v, i + 2, 0.1, 0.17)), arrParte('pietra', 'lapide' + i, arrSegno(v, i + 1, 0.1, v.z1))]));

// ---------- esterni ----------
arrForma('piscina', v => [arrParte('pietra', 'bordo', vstEstrusi(v.oggetti[1].punti, [v.oggetti[0].punti], 0, v.z1)), arrParte('acqua', 'acqua', vstPrisma(v.oggetti[0].punti, 0, v.z1 * 0.4))]);
arrForma('IDROMASSAGGIO', v => [arrParte('legno', 'vasca', arrConca(v.oggetti[0].punti, arrOvale(0, 0, 0.75, 0.75), 0, 0.3, v.z1)), arrParte('acqua', 'acqua', arrTondo(0, 0, 0.75, 0.3, v.z1 - 0.12))]);
arrForma('pergola', v => { const { w, h, z1 } = v; return [arrParte('legno', 'pali', ...[1, 2, 3, 4].flatMap(i => arrSegno(v, i, 0, z1 - 0.22))), arrParte('legno', 'travi', arrBox(-w / 2, -h / 2 + 0.03, w, 0.12, z1 - 0.22, z1 - 0.08), arrBox(-w / 2, h / 2 - 0.15, w, 0.12, z1 - 0.22, z1 - 0.08)), arrParte('legno', 'travetti', ...v.oggetti.slice(5).flatMap((_, i) => arrSegno(v, i + 5, z1 - 0.08, z1, 0.07)))]; });
arrForma('GAZEBO', v => [arrParte('metallo', 'pali', ...[3, 4, 5, 6].flatMap(i => arrSegno(v, i, 0, 1.95))), arrParte('tessuto', 'telo', arrTronco(arrRett(-1.5, -1.5, 3, 3), 2.05, arrRett(-0.25, -0.25, 0.5, 0.5), v.z1 - 0.18), arrBox(-1.5, -1.5, 3, 3, 1.95, 2.05)), arrParte('tessuto', 'cappello', arrTronco(arrRett(-0.28, -0.28, 0.56, 0.56), v.z1 - 0.18, arrRett(-0.03, -0.03, 0.06, 0.06), v.z1))]);
arrForma('OMBRELLONE', v => [arrParte('legno', 'palo', arrTondo(0, 0, 0.03, 0.08, v.z1 - 0.1, 20)), arrParte('tessuto', 'telo', arrTronco(v.oggetti[0].punti, v.z1 - 0.55, arrScala(v.oggetti[0].punti, 0.03, [0, 0]), v.z1)), arrParte('pietra', 'base', arrTondo(0, 0, 0.28, 0, 0.08))]);
// un'anta di cancello: telaio e, da vicino, le sue stecche
const arrStecche = (l, x0, x1, y, z0, z1, segno) => [arrParte('metallo', segno, arrBox(x0, y - 0.02, x1 - x0, 0.04, z0, z0 + 0.06), arrBox(x0, y - 0.02, x1 - x0, 0.04, z1 - 0.06, z1), arrBox(x0, y - 0.02, 0.06, 0.04, z0 + 0.06, z1 - 0.06), arrBox(x1 - 0.06, y - 0.02, 0.06, 0.04, z0 + 0.06, z1 - 0.06), ...(l <= 100 ? Array.from({ length: Math.round((x1 - x0) / 0.25) - 1 }, (_, i, n = Math.round((x1 - x0) / 0.25)) => arrBox(x0 + (x1 - x0) / n * (i + 1) - 0.015, y - 0.015, 0.03, 0.03, z0 + 0.06, z1 - 0.06)) : []))];
arrForma('cancello', v => { const a = arrRq(v, 0).x2, b = arrRq(v, 1).x1, z = v.z1 - 0.1, pezzi = /CARRAIO/.test(v.nome) ? [[a, 0], [0, b]] : [[a, b]]; return [arrParte('pietra', 'pilastri', ...[0, 1].flatMap(i => arrSegno(v, i, 0, v.z1))), ...pezzi.flatMap(([p, q], i) => arrStecche(v.l, p, q, 0, 0.06, z, 'anta' + i))]; });
// un portone chiuso. righe o colonne: in quanti pannelli si divide
arrForma('portone', v => {
  const k = { 'PORTONE-BASCULANTE-250': [-1.33, 1.33, 0.1, 1, 1], 'PORTONE-SEZIONALE-250': [-1.33, 1.33, 0.15, 1, 4], 'PORTONE-SEZIONALE-500': [-2.58, 2.58, 0.15, 1, 4], 'PORTONE-AVVOLGIBILE-300': [-1.58, 1.58, 0.15, 1, 1], 'PORTONE-SCORREVOLE-300': [-1.55, 1.55, 0.18, 1, 1], 'PORTONE-LATERALE-250': [-1.3, 1.3, 0.18, 4, 1], 'PORTONE-A-LIBRO-300': [-1.5, 1.5, 0.15, 4, 1] }[v.nome], [x0, x1, y, colonne, righe] = k, H = v.nome === 'PORTONE-AVVOLGIBILE-300' ? v.z1 - 0.35 : v.z1;
  return [...arrFila(righe, r => arrAnte('p' + r + '/', 'acciaio', x0, x1 - x0, colonne, y, y + 0.05, H / righe * r, H / righe * (r + 1))), ...(H < v.z1 ? [arrParte('acciaio', 'cassonetto', arrBox(-1.62, 0.15, 3.24, 0.38, H, v.z1))] : [])];
});
// una tenda: due falde che scendono dal colmo, lungo la X, fino a una gronda
arrForma('tenda', v => {
  const casa = v.nome === 'TENDA-CASA', P = v.oggetti[0].punti, r = rqDaPunti(P), c = (r.y1 + r.y2) / 2, b = r.y2 - c, basso = casa ? 1.2 : 0, tetto = s => p => basso + (v.z1 - basso) * (1 - s * (p[1] - c) / b);
  const meta = s => { const Q = []; P.forEach((p, i) => { const q = P[(i + 1) % P.length], a = s * (p[1] - c), d = s * (q[1] - c); if (a >= -1e-9) Q.push(p); if (a * d < -1e-12) Q.push(pSomma(p, pPer(pMeno(q, p), a / (a - d)))); }); return Q; };
  return [arrParte('tessuto', 'telo', ...[1, -1].map(s => vstPrisma(meta(s), 0, tetto(s))))];
});
