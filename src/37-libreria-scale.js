// SCALE, RAMPE, ASCENSORI come blocchi pronti. Voci del catalogo (37-libreria.js). Motore, senza pagina.
// Le scale a gradini e le rampe in pianta non sono qui: hanno misure variabili e sono oggetti (37-scale.js).
// Ascensori e scale mobili hanno le misure di norme tedesche superate: servono per un primo ingombro, poi valgono i dati di chi li fornisce.

const SCALB_SUPERATA = 'Misure da una norma superata, valgono solo per un primo ingombro';
// un impianto in pianta: vano w x d (dentro i muri), cabina cw x cd, porta larga p. lato: -1 porta a sinistra, 1 a destra, 0 in mezzo. La porta è in basso.
// fronte: quanto sta la cabina dal davanti del vano. passante: porte anche dietro
function scalbCabina(l, w, d, cw, cd, p, { lato = 0, fronte = 0.2, passante = false, peso = true } = {}) {
  const gioco = (w - cw) / 2, cx = lato * (gioco - 0.12), x = cx - cw / 2, y = -d / 2 + fronte, px = cx + lato * (cw - p) / 2, s = 0.05, porte = passante ? [1, -1] : [1], segni = [libR(-w / 2, -d / 2, w, d), libR(x, y, cw, cd)];
  if (l > 100) return segni;
  segni.push(libL(x, y, x + cw, y + cd), libL(x, y + cd, x + cw, y));
  for (const v of porte) {   // la porta del piano nel filo del vano; da vicino anche le sue due ante e quella della cabina
    const da = (a, h) => (v > 0 ? -d / 2 + a : d / 2 - a - h), h1 = 0.06, y1 = da(0, h1);
    segni.push(libR(px - p / 2, y1, p, h1));
    if (l <= 50 && fronte > 0.15) segni.push(libR(px - p / 2, da(0.09, 0.04), p, 0.04));
    if (l <= 20) segni.push(libL(px, y1, px, y1 + h1), libL(px - p / 2 - 0.05, y1, px - p / 2 - 0.05, y1 + h1), libL(px + p / 2 + 0.05, y1, px + p / 2 + 0.05, y1 + h1));
  }
  if (l > 50) return segni;
  if (peso) {   // il contrappeso: di fianco alla cabina se è spostata, altrimenti dietro
    const [a, b, c, e] = lato ? [-lato * (w / 2 - 0.1) - 0.07, y + cd / 2 + 0.06, 0.14, 0.7] : [-0.4, d / 2 - 0.2, 0.8, 0.14];
    segni.push(libR(a, b, c, e), libL(a, b, a + c, b + e));
  }
  if (l <= 20) segni.push(libR(x + s, y + s, cw - 2 * s, cd - 2 * s), ...[-1, 1].flatMap(v => [libR(v > 0 ? x + cw + 0.01 : x - 0.05, y + cd / 2 - 0.03, 0.04, 0.06), libL(cx + v * (cw / 2 + 0.05), y + cd / 2, v * w / 2, y + cd / 2)]));
  return segni;
}
const scalbTaglio = (l, ...c) => [{ ...libP(...c) }, ...(l <= 50 ? [{ tipo: 'tratteggio', contorno: libCoppie(c), motivo: 'linee', passo: 0.1, angolo: 45 }] : [])];
// il vano in sezione, fermate a 0 e a 3 m: fossa, testata, cabina da 630 kg al piano di sotto. In [0, 0] c'è il pavimento della prima fermata
function scalbVano(l) {
  const x = -1.05, m = 0.2, dx = x + m + 2.1, fossa = -1.5, alto = 6.8, cab = [x + m + 0.2, 1.4];
  if (l > 100) return [libR(x, fossa - 0.25, 2.5, alto - fossa + 0.45), libR(x + m, fossa, 2.1, alto - fossa), libR(cab[0], 0, cab[1], 2.2), ...[0, 3].map(y => libR(x - 0.4, y - 0.3, 0.4, 0.3))];
  return [...scalbTaglio(l, x, fossa - 0.25, dx + m, fossa - 0.25, dx + m, alto + 0.2, x, alto + 0.2, x, 5, x + m, 5, x + m, alto, dx, alto, dx, fossa, x + m, fossa, x + m, 0, x - 0.4, 0, x - 0.4, -0.3, x, -0.3),
    ...scalbTaglio(l, x, 2, x + m, 2, x + m, 3, x - 0.4, 3, x - 0.4, 2.7, x, 2.7), libR(cab[0], 0, cab[1], 2.2), libL(cab[0], 0, cab[0] + cab[1], 2.2), libL(cab[0], 2.2, cab[0] + cab[1], 0), libL(cab[0] + 0.7, 2.2, cab[0] + 0.7, alto - 0.5), libR(dx - 0.2, 3.6, 0.14, 1.6), libL(dx - 0.13, 5.2, dx - 0.13, alto - 0.5),
    libC(cab[0] + 0.85, alto - 0.35, 0.15), ...[0, 3].map(y => libR(x + 0.03, y, 0.06, 2)), ...(l <= 50 ? [libR(cab[0] + 0.6, fossa, 0.2, 0.7), libR(cab[0] - 0.08, 0, 0.05, 2)] : []),
    ...(l <= 20 ? [libL(cab[0], 0.9, cab[0] + cab[1], 0.9), libL(dx - 0.3, fossa, dx - 0.3, alto), libC(cab[0] + 0.85, alto - 0.35, 0.03)] : [])];
}
// scala mobile in pianta: gradini larghi p, ingombro w, per un dislivello di 4,50 m a 30 gradi. Si sale verso destra
function scalbMobile(l, p, w) {
  const L = 12.22, a = -L / 2, da = a + 2.09, al = L / 2 - 2.34, segni = [libR(a, -w / 2, L, w), libR(a + 0.6, -p / 2, L - 1.2, p)];
  if (l > 100) return segni;
  const passo = l <= 50 ? 0.4 : 0.8;
  for (let x = da; x <= al + 1e-6; x += passo) segni.push(libL(x, -p / 2, x, p / 2));
  segni.push(libL(a + 1, 0, L / 2 - 1, 0), libL(L / 2 - 1.3, 0.12, L / 2 - 1, 0, L / 2 - 1.3, -0.12));
  const b = (w - p) / 4 + p / 2;
  if (l <= 50) for (const v of [-1, 1]) segni.push(libRA(a + 0.23, v * b - 0.05, L - 0.46, 0.1, 0.049));
  if (l <= 20) segni.push(libL(a + 0.7, -p / 2, a + 0.7, p / 2), libL(L / 2 - 0.7, -p / 2, L / 2 - 0.7, p / 2));
  return segni;
}
const scalbTratti = o => ({ ...o, tipoLinea: 'tratteggiata' });
const scalbX = (w, h) => [libL(-w / 2, -h / 2, w / 2, h / 2), libL(-w / 2, h / 2, w / 2, -h / 2)];
// parapetto di fronte, un modulo da 1,20 m con il vuoto fra i montantini di 10 cm al massimo
function scalbParapetto(l) {
  const w = 1.2, h = 1.07, s = 0.014, n = 10, segni = [libR(-w / 2, h - 0.05, w, 0.05), libR(-w / 2, 0, 0.04, h - 0.05), libR(w / 2 - 0.04, 0, 0.04, h - 0.05)], passo = (w - 0.08 + s) / n;
  if (l > 100) return segni;
  segni.push(libR(-w / 2 + 0.04, 0.08, w - 0.08, 0.03));
  for (let i = 1; i < n; i++) { const x = -w / 2 + 0.04 + passo * i - s; segni.push(l <= 50 ? libR(x, 0.11, s, h - 0.16) : libL(x + s / 2, 0.11, x + s / 2, h - 0.05)); }
  if (l <= 20) for (const x of [-w / 2 + 0.02, w / 2 - 0.02]) segni.push(libR(x - 0.05, 0, 0.1, 0.01), libC(x, 0.03, 0.006));
  return segni;
}
// scala a passi alterni: 13 alzate, ogni gradino è largo da una parte e stretto 5 cm dall'altra, a turno
function scalbAlterni(l) {
  const L = 1.9, w = 0.8, p = L / 12, x0 = -L / 2, segni = [libR(x0, -w / 2, L, w)];
  if (l <= 100) for (let i = 1; i < 12; i++) { const x = x0 + p * i, v = (i % 2 ? 1 : -1) * (p - 0.05) / 2; segni.push(libL(x + v, w / 2, x + v, 0.15, x - v, -0.15, x - v, -w / 2)); }
  if (l <= 100) segni.push(libL(x0, 0, L / 2, 0), libL(L / 2 - 0.15, 0.06, L / 2, 0, L / 2 - 0.15, -0.06));
  if (l <= 50) segni.push(libL(x0, w / 2 - 0.04, L / 2, w / 2 - 0.04), libL(x0, 0.04 - w / 2, L / 2, 0.04 - w / 2));
  return segni;
}

const SCALB_VANI = [[400, 1.6, 0.95, 'persone con borse'], [630, 2.1, 1.4, 'carrozzine e passeggini'], [1000, 2.6, 2.1, 'barelle e mobili']], SCALB_PORTE = [['C', 0, 'al centro'], ['SX', -1, 'a sinistra'], ['DX', 1, 'a destra']];
const LIB_SCALE_BLOCCHI = [
  ...libFamiglia('ascensore', SCALB_VANI.flatMap(([kg, d, cd, per]) => SCALB_PORTE.map(([sigla, lato, dove]) => [['ASCENSORE-' + kg + '-' + sigla, 'Ascensore ' + kg + ' kg, porta ' + dove, 'scale', 1.6, d, 'SCALE', 'centro', l => scalbCabina(l, 1.6, d, 1.1, cd, 0.8, { lato }),
    { fonte: ['neufert', 130], stato: 'verificare', parole: 'elevatore vano cabina lift', nota: 'Per ' + per + '. Cabina 1,10 x ' + misura(cd) + ', porta 0,80, vano al netto dei muri; il contrappeso è indicativo. ' + SCALB_SUPERATA }], { portata: kg, porta: dove }]))),
  ['ASCENSORE-VANO-SEZIONE', 'Vano ascensore in sezione, 630 kg', 'scale', 2.9, 8.75, 'SCALE', 'centro', scalbVano, { fonte: ['neufert', 130], vista: 'sezione', stato: 'verificare', parole: 'fossa testata elevatore', nota: 'Schema a 1 m/s: fossa 1,50, testata 3,80, vano 2,10, interpiano di 3,00; muri e solai indicativi. Si inserisce sul pavimento della prima fermata. ' + SCALB_SUPERATA }],
  ['MONTACARICHI-1000', 'Montacarichi 1000 kg, passante', 'scale', 2, 2, 'SCALE', 'centro', l => scalbCabina(l, 2, 2, 1.3, 1.87, 1.3, { lato: 1, fronte: 0.065, passante: true }), { fonte: ['neufert', 132], stato: 'verificare', parole: 'elevatore merci', nota: 'Cabina 1,30 x 1,87, vano al netto dei muri. ' + SCALB_SUPERATA }],
  ['MONTAVIVANDE-60', 'Montavivande, cabina 0,60 x 0,60', 'scale', 0.92, 0.78, 'SCALE', 'centro', l => scalbCabina(l, 0.92, 0.78, 0.6, 0.6, 0.6, { fronte: 0.09, peso: false }), { fonte: ['neufert', 132], stato: 'verificare', parole: 'piccolo montacarichi cibo', nota: 'Fino a 100 kg, non per persone. Vano al netto dei muri. ' + SCALB_SUPERATA }],
  ['PIATTAFORMA-ELEVATRICE', 'Piattaforma elevatrice per persone', 'scale', 1.5, 1.6, 'SCALE', 'centro', l => [libR(-0.75, -0.8, 1.5, 1.6), libR(-0.4, -0.7, 1.1, 1.4), ...(l <= 100 ? [libR(-0.3, -0.8, 0.9, 0.05), libL(-0.4, -0.7, 0.7, 0.7), libL(-0.4, 0.7, 0.7, -0.7)] : []),
    ...(l <= 50 ? [libR(-0.68, -0.3, 0.16, 0.6), libL(-0.52, 0, -0.4, 0)] : []), ...(l <= 20 ? [libR(-0.66, -0.34, 0.12, 0.04), libR(-0.66, 0.3, 0.12, 0.04), libR(0.62, -0.1, 0.05, 0.3)] : [])], { fonte: ['neufert', 134], stato: 'verificare', parole: 'ascensore disabili carrozzina accessibilita', nota: 'misure indicative, non scritte nella fonte' }],
  ['FORO-CHIOCCIOLA-TONDO', 'Foro nel solaio per chiocciola, tondo', 'scale', 2.1, 2.1, 'SCALE', 'centro', l => [libC(0, 0, 1.05), ...(l <= 100 ? [scalbTratti(libC(0, 0, 1)), ...libMossi([libL(-1.05, 0, 1.05, 0), libL(0, -1.05, 0, 1.05)], 45)] : []), ...(l <= 50 ? [libC(0, 0, 0.05)] : [])], { fonte: ['neufert', 123], stato: 'verificare', parole: 'scala buco apertura', nota: 'Diametro 2,10 per una scala da 2,00: 5 cm di gioco tutto intorno' }],
  ['FORO-CHIOCCIOLA-QUADRATO', 'Foro nel solaio per chiocciola, quadrato', 'scale', 2, 2, 'SCALE', 'centro', l => [libR(-1, -1, 2, 2), ...(l <= 100 ? [scalbTratti(libC(0, 0, 0.95)), ...scalbX(2, 2)] : []), ...(l <= 50 ? [libC(0, 0, 0.05)] : [])], { fonte: ['neufert', 124], stato: 'verificare', parole: 'scala buco apertura', nota: 'Il lato di 2,00 viene dalla fonte, la scala da 1,90 di diametro è indicativa' }],
  ['SCALA-PASSI-ALTERNI', 'Scala a passi alterni', 'scale', 1.9, 0.8, 'SCALE', 'centro', scalbAlterni, { fonte: ['neufert', 122], stato: 'verificare', parole: 'samba salvaspazio sottotetto', nota: 'Tredici alzate, dislivello di circa 2,10 m. Solo per locali accessori' }],
  ['BOTOLA-RETRATTILE', 'Botola con scala retrattile', 'scale', 0.7, 1.3, 'SCALE', 'centro', l => [libR(-0.35, -0.65, 0.7, 1.3), ...(l <= 100 ? [libR(-0.31, -0.61, 0.62, 1.22), ...[-0.2, 0.2].map(x => scalbTratti(libL(x, -0.61, x, 0.61))), ...[-0.4, -0.2, 0, 0.2, 0.4].map(y => libL(-0.2, y, 0.2, y))] : []),
    ...(l <= 50 ? [libL(0, -0.5, 0, 0.5), libL(-0.06, 0.38, 0, 0.5, 0.06, 0.38)] : []), ...(l <= 20 ? [libC(0, -0.57, 0.02), libR(-0.3, 0.55, 0.06, 0.03), libR(0.24, 0.55, 0.06, 0.03)] : [])], { fonte: ['neufert', 122], parole: 'soffitta sottotetto scala ripiegabile', nota: 'Per locali alti da 2,20 a 3,00 m. Foro nel solaio' }],
  ['SCALA-A-PIOLI', 'Scala a pioli fissa, di fronte', 'scale', 0.4, 4.1, 'SCALE', 'centro', l => [libR(-0.2, 0, 0.04, 4.1), libR(0.16, 0, 0.04, 4.1), ...(l <= 100 ? Array.from({ length: 10 }, (_, i) => 0.28 * (i + 1)).map(y => (l <= 50 ? libR(-0.16, y - 0.012, 0.32, 0.024) : libL(-0.16, y, 0.16, y))) : []), ...(l <= 20 ? [0.5, 1.7, 2.9].flatMap(y => [-0.18, 0.18].map(x => libC(x, y, 0.01))) : [])],
    { fonte: ['neufert', 125], vista: 'prospetto', stato: 'verificare', parole: 'marinara tetto accesso', nota: 'Sale di 3,00 m e sporge di 1,10 oltre lo sbarco, un piolo ogni 28 cm. Si inserisce a terra. Larghezza indicativa, non scritta nella fonte' }],
  ['SCALA-A-PIOLI-PIANTA', 'Scala a pioli con gabbia, in pianta', 'scale', 0.7, 0.85, 'SCALE', 'muro', l => [libA(0, 0.5, 0.35, 304.8, 235.2), libR(-0.22, 0.17, 0.04, 0.06), libR(0.18, 0.17, 0.04, 0.06), libL(-0.18, 0.2, 0.18, 0.2), ...(l <= 100 ? [libL(-0.2, 0, -0.2, 0.17), libL(0.2, 0, 0.2, 0.17)] : []), ...(l <= 50 ? [libL(-0.18, 0.188, 0.18, 0.188), libL(-0.18, 0.212, 0.18, 0.212)] : []), ...(l <= 20 ? [libR(-0.26, 0, 0.12, 0.01), libR(0.14, 0, 0.12, 0.01)] : [])],
    { fonte: ['neufert', 125], stato: 'verificare', parole: 'marinara tetto accesso protezione', nota: 'Gabbia di 0,70 di diametro, pioli a 20 cm dal muro. Larghezza della scala indicativa, non scritta nella fonte' }],
  ['CORRIMANO-SEZIONE', 'Corrimano tondo a muro, in sezione', 'scale', 0.14, 0.24, 'SCALE', 'centro', l => [libC(-0.07, 0, 0.02), libL(-0.07, -0.02, -0.07, -0.06, -0.06, -0.07, 0, -0.07), ...scalbTaglio(20, 0, -0.14, 0.05, -0.14, 0.05, 0.1, 0, 0.1).map(o => (o.passo ? { ...o, passo: 0.015 } : o)), ...(l <= 50 ? [libR(-0.006, -0.1, 0.006, 0.06)] : []), ...(l <= 20 ? [libC(-0.07, 0, 0.017)] : [])],
    { fonte: [['neufert', 122], ['allen', 132]], vista: 'sezione', stato: 'verificare', parole: 'mancorrente scala', finoA: { misura: 150, segno: 150 }, nota: 'Tubo da 4 cm a 5 cm dal muro. In [0, 0] c\'è il filo del muro, all\'altezza dell\'asse del tubo' }],
  ['PARAPETTO-MONTANTI', 'Parapetto a montanti, modulo 1,20', 'scale', 1.2, 1.07, 'SCALE', 'centro', scalbParapetto, { fonte: ['allen', 133], vista: 'prospetto', stato: 'verificare', parole: 'ringhiera balaustra', finoA: { misura: 200, segno: 200 }, nota: 'Alto 1,07, vuoti sotto i 10 cm: valori americani, da confrontare con la norma in uso. Si inserisce sul pavimento' }],
  ...libFamiglia('scala-mobile', [[80, 0.8, 1.42], [100, 1, 1.62]].map(([n, p, w]) => [['SCALA-MOBILE-' + n, 'Scala mobile, gradino da ' + misura(p) + ' m', 'scale', 12.22, w, 'SCALE', 'centro', l => scalbMobile(l, p, w), { fonte: ['neufert', 126], stato: 'verificare', parole: 'tappeto negozio', nota: 'Per un dislivello di 4,50 m a 30 gradi: in pianta 1,732 volte il dislivello più 4,43 m. Si sale verso destra' }], { gradino: p }]))
];
