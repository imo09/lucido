// CATALOGO DEGLI INTERNI: sanitari, cucina, arredi, impianti, simboli di disegno. Motore, senza pagina: si prova con node.
// La forma delle voci e gli aiuti di disegno (libR, libC, ...) sono in 37-libreria.js; "l" è il livello di scala (20, 50, 100, 200).
// Le misure sono quelle correnti in commercio, indicative: prima di un ordine si controllano sul prodotto scelto.

// ---------- pezzi che tornano in più blocchi ----------
// un rubinetto visto dall'alto, con la bocca verso le Y positive
const libRubinetto = (l, x, y, lungo = 0.12) => l <= 20 ? [libRA(x - 0.024, y - 0.024, 0.048, 0.048, 0.012), libL(x - 0.011, y + 0.024, x - 0.011, y + lungo, x + 0.011, y + lungo, x + 0.011, y + 0.024), libL(x, y, x + 0.045, y)] : l <= 100 ? [libC(x, y, 0.025)] : [];
const libPiletta = (l, x, y) => l <= 20 ? [libC(x, y, 0.035), libC(x, y, 0.022)] : l <= 50 ? [libC(x, y, 0.022)] : [];
// maniglia di un'anta: una barretta davanti al fronte
const libManiglia = (x, y, lunga = 0.14) => libR(x - lunga / 2, y, lunga, 0.014);
// una sedia vista dall'alto, con il centro in [x, y]: lo schienale sta verso le Y positive prima della rotazione
const libSedia = (l, x, y, gradi = 0) => libMossi(l >= 200 ? [libR(-0.21, -0.21, 0.42, 0.45)] : [libRA(-0.21, -0.21, 0.42, 0.40, 0.05), libRA(-0.21, 0.17, 0.42, 0.07, 0.03), ...(l <= 20 ? [libRA(-0.17, -0.17, 0.34, 0.31, 0.04)] : [])], gradi, x, y);
function libWc(l, sospeso) {
  if (sospeso) return [libD(0.36, 0.3, 0.54), ...(l <= 100 ? [libE(0, 0.31, 0.12, 0.15)] : []), ...(l <= 50 ? [libL(-0.18, 0.1, 0.18, 0.1)] : []), ...(l <= 20 ? [libE(0, 0.31, 0.14, 0.18), libC(-0.07, 0.06, 0.014), libC(0.07, 0.06, 0.014)] : [])];
  return [libR(-0.19, 0, 0.38, 0.17), ...libMossi([libD(0.36, 0.2, 0.4)], 0, 0, 0.17), ...(l <= 100 ? [libE(0, 0.37, 0.12, 0.14)] : []), ...(l <= 50 ? [libC(0, 0.085, 0.03)] : []), ...(l <= 20 ? [libE(0, 0.37, 0.145, 0.17), libRA(-0.18, 0.01, 0.36, 0.15, 0.02), libC(-0.07, 0.19, 0.012), libC(0.07, 0.19, 0.012)] : [])];
}
const libBidet = (l, h) => [libD(0.36, h - 0.26, h), ...(l <= 100 ? [libE(0, h - 0.23, 0.11, 0.15)] : []), ...libRubinetto(l <= 50 ? l : 200, 0, 0.07, 0.11), ...libPiletta(l, 0, h - 0.23), ...(l <= 20 ? [libE(0, h - 0.23, 0.125, 0.165)] : [])];
const libLavabo = (l, w, h, vasche = 1) => { const passo = w / vasche, raggio = Math.min(0.22, passo / 2 - 0.08);
  return [libRA(-w / 2, 0, w, h, Math.min(0.08, h / 5)), ...(l <= 100 ? Array.from({ length: vasche }, (_, i) => -w / 2 + passo * (i + 0.5)).flatMap(x => [libE(x, h * 0.58, raggio, h * 0.31), ...libRubinetto(l, x, h < 0.4 ? 0.035 : 0.065, h * 0.4), ...libPiletta(l, x, h * 0.58), ...(l <= 20 ? [libE(x, h * 0.58, raggio - 0.02, h * 0.31 - 0.02)] : [])]) : [])]; };
const libDoccia = (l, w, h) => [libR(-w / 2, 0, w, h), ...(l <= 100 ? [libL(-w / 2, 0, w / 2, h), libL(-w / 2, h, w / 2, 0)] : []), ...(l <= 50 ? [libR(-w / 2 + 0.03, 0.03, w - 0.06, h - 0.06)] : []), ...(l <= 100 && l > 20 ? [libC(0, h / 2, 0.04)] : []),
  ...(l <= 20 ? [libC(0, h / 2, 0.045), libC(0, h / 2, 0.03), libC(0, 0.12, 0.1), libR(-0.012, 0, 0.024, 0.12), libR(-w / 2 + 0.03, h - 0.022, (w - 0.06) / 2, 0.008), libR(0, h - 0.034, w / 2 - 0.03, 0.008)] : [])];
const libDocciaAngolo = (l, w) => { const r = w - 0.35, giro = (k, n = 10) => libCurva(-w / 2 + 0.35, 0.35, r - k, r - k, 0, 90, n), piatto = [[-w / 2, 0], [w / 2, 0], ...giro(0), [-w / 2, w]];
  return [{ tipo: 'polilinea', chiusa: true, punti: piatto }, ...(l <= 100 ? [libC(-w / 2 + 0.3, 0.3, 0.04)] : []), ...(l <= 50 ? [{ tipo: 'polilinea', chiusa: false, punti: giro(0.04) }] : []),
    ...(l <= 20 ? [libC(-w / 2 + 0.3, 0.3, 0.025), { tipo: 'polilinea', chiusa: true, punti: [[-w / 2 + 0.03, 0.03], [w / 2 - 0.03, 0.03], ...giro(0.03), [-w / 2 + 0.03, w - 0.03]] }] : [])]; };
const libVasca = (l, w, h) => [libR(-w / 2, 0, w, h), ...(l <= 100 ? [libRA(-w / 2 + 0.05, 0.05, w - 0.1, h - 0.1, 0.2)] : []), ...(l <= 50 ? [libRA(-w / 2 + 0.11, 0.11, w - 0.22, h - 0.22, 0.16)] : []), ...(l === 100 ? [libC(-w / 2 + 0.25, h / 2, 0.03)] : libPiletta(l, -w / 2 + 0.25, h / 2)),
  ...(l <= 20 ? [libC(-w / 2 + 0.028, h / 2 - 0.05, 0.016), libC(-w / 2 + 0.028, h / 2 + 0.05, 0.016), libL(-w / 2 + 0.03, h / 2, -w / 2 + 0.15, h / 2)] : l <= 50 ? [libC(-w / 2 + 0.028, h / 2, 0.018)] : [])];
const libOblo = (l, w, h) => { const y = (h + 0.08) / 2, r = Math.min(0.19, (h - 0.12) / 2); return [libR(-w / 2, 0, w, h), ...(l <= 100 ? [libC(0, y, r), libL(-w / 2, 0.08, w / 2, 0.08)] : []), ...(l <= 50 ? [libC(0, y, r * 0.74)] : []), ...(l <= 20 ? [libR(-w / 2 + 0.03, 0.015, 0.16, 0.05), libC(w / 2 - 0.1, 0.04, 0.022), libC(w / 2 - 0.17, 0.04, 0.012), libL(-w / 2, h - 0.02, w / 2, h - 0.02)] : [])]; };
// un mobile da cucina visto dall'alto: il piano, il filo delle ante e, da vicino, ante e maniglie
const libBase = (l, w, ante = w > 0.65 ? 2 : 1) => [libR(-w / 2, 0, w, 0.6), ...(l <= 100 ? [libL(-w / 2, 0.58, w / 2, 0.58)] : []), ...(l <= 50 && ante > 1 ? [libL(0, 0.58, 0, 0.6)] : []), ...(l <= 20 ? [libL(-w / 2, 0.56, w / 2, 0.56), ...Array.from({ length: ante }, (_, i) => libManiglia(-w / 2 + w / ante * (i + 0.5), 0.6, Math.min(0.16, w / ante - 0.08)))] : [])];
const libVaschetta = (l, x, w, y = 0.13, h = 0.38) => l <= 100 ? [libRA(x, y, w, h, 0.04), ...libPiletta(l, x + w / 2, y + h / 2), ...(l <= 20 ? [libRA(x + 0.02, y + 0.02, w - 0.04, h - 0.04, 0.03)] : [])] : [];
const libFuochi = (l, fuochi) => fuochi.flatMap(([x, y, r]) => [libC(x, y, r), ...(l <= 50 ? [libC(x, y, r / 2)] : []), ...(l <= 20 ? [libL(x - r - 0.02, y, x - r / 2, y), libL(x + r / 2, y, x + r + 0.02, y), libL(x, y - r - 0.02, x, y - r / 2), libL(x, y + r / 2, x, y + r + 0.02)] : [])]);
function libLetto(l, w) {
  const segni = [libR(-w / 2, 0, w, 2)];
  if (l > 100) return [...segni, libL(-w / 2, 0.5, w / 2, 0.5)];
  const cuscini = w > 1.3 ? [[-w / 2 + 0.08, w / 2 - 0.12], [0.04, w / 2 - 0.12]] : [[-w / 2 + 0.1, w - 0.2]];
  segni.push(...cuscini.map(([x, lx]) => libRA(x, 0.08, lx, 0.42, 0.08)), libL(-w / 2, 0.62, w / 2, 0.62));
  if (l <= 50) segni.push(libL(w / 2 - 0.42, 0.62, w / 2, 1.04));
  if (l <= 20) segni.push(...cuscini.map(([x, lx]) => libRA(x + 0.03, 0.11, lx - 0.06, 0.36, 0.06)), libL(-w / 2, 0.70, w / 2 - 0.34, 0.70), libL(-w / 2 + 0.04, 0.62, -w / 2 + 0.04, 1.96, w / 2 - 0.04, 1.96, w / 2 - 0.04, 1.04), libL(-w / 2, 0.03, w / 2, 0.03));
  return segni;
}
const libArmadio = (l, w, ante, scorrevole) => [libR(-w / 2, 0, w, 0.6), ...(l <= 100 ? [libL(-w / 2 + 0.05, 0.3, w / 2 - 0.05, 0.3)] : [libL(-w / 2, 0, w / 2, 0.6)]),
  ...(l <= 50 ? Array.from({ length: Math.round(w / 0.15) - 1 }, (_, i) => libL(-w / 2 + 0.15 * (i + 1), 0.08, -w / 2 + 0.15 * (i + 1) + 0.04, 0.52)) : []),
  ...(l <= 20 ? [libL(-w / 2, 0.555, w / 2, 0.555), ...(scorrevole ? [libR(-w / 2 + 0.02, 0.56, w / 2 + 0.02, 0.018), libR(-0.04, 0.58, w / 2 + 0.02, 0.018)]
    : [...Array.from({ length: ante - 1 }, (_, i) => libL(-w / 2 + w / ante * (i + 1), 0.555, -w / 2 + w / ante * (i + 1), 0.6)), ...Array.from({ length: ante }, (_, i) => libManiglia(-w / 2 + w / ante * (i + (i % 2 ? 0.2 : 0.8)), 0.6, 0.08))])] : [])];
function libDivano(l, w, cuscini) {
  if (l > 100) return [libR(-w / 2, 0, w, 0.9), libL(-w / 2, 0.22, w / 2, 0.22)];
  const segni = [libRA(-w / 2, 0, w, 0.9, 0.08)], d = w - 0.36, x = i => -d / 2 + d * i / cuscini;
  segni.push(libL(-d / 2, 0.9, -d / 2, 0.22, d / 2, 0.22, d / 2, 0.9));
  for (let i = 1; i < cuscini; i++) segni.push(libL(x(i), 0.22, x(i), 0.9));
  if (l <= 50) segni.push(libL(-d / 2, 0.8, d / 2, 0.8));
  if (l <= 20) for (let i = 0; i < cuscini; i++) segni.push(libRA(x(i) + 0.02, 0.36, d / cuscini - 0.04, 0.42, 0.05), libRA(x(i) + 0.02, 0.2, d / cuscini - 0.04, 0.15, 0.05));
  return segni;
}
function libDivanoAngolare(l) {   // 2,60 x 2,00 con la penisola a destra
  const giro = libP(-1.3, 0, 1.3, 0, 1.3, 2, 0.35, 2, 0.35, 0.9, -1.3, 0.9);
  if (l > 100) return [giro, libL(-1.3, 0.22, 1.08, 0.22, 1.08, 2)];
  return [giro, libL(-1.12, 0.9, -1.12, 0.22, 1.08, 0.22, 1.08, 2), libL(-0.385, 0.22, -0.385, 0.9), libL(0.35, 0.22, 0.35, 0.9, 1.08, 0.9), ...(l <= 50 ? [libL(-1.12, 0.8, 0.25, 0.8), libL(0.45, 1.9, 1.08, 1.9)] : []),
    ...(l <= 20 ? [libRA(-1.1, 0.24, 0.695, 0.54, 0.05), libRA(-0.365, 0.24, 0.695, 0.54, 0.05), libRA(0.37, 0.24, 0.69, 0.64, 0.05), libRA(0.45, 0.93, 0.61, 0.95, 0.05)] : [])];
}
const libPiano = (l, x, y, w, h, r = 0) => [r ? libRA(x, y, w, h, r) : libR(x, y, w, h), ...(l <= 20 ? [r ? libRA(x + 0.025, y + 0.025, w - 0.05, h - 0.05, r * 0.7) : libR(x + 0.025, y + 0.025, w - 0.05, h - 0.05)] : [])];
// un tavolo rettangolare: sedie sui lati lunghi e, se servono, in testa
const libTavolo = (l, w, h, perLato, inTesta) => [...libPiano(l, -w / 2, -h / 2, w, h), ...Array.from({ length: perLato }, (_, i) => -w / 2 + w / perLato * (i + 0.5)).flatMap(x => [...libSedia(l, x, h / 2 + 0.18), ...libSedia(l, x, -h / 2 - 0.18, 180)]), ...(inTesta ? [...libSedia(l, -w / 2 - 0.18, 0, 90), ...libSedia(l, w / 2 + 0.18, 0, -90)] : [])];
const libTavoloTondo = (l, r, posti) => [libC(0, 0, r), ...(l <= 20 ? [libC(0, 0, r - 0.025)] : []), ...Array.from({ length: posti }, (_, i) => 360 / posti * i).flatMap(a => { const [x, y] = pPolare([0, 0], r + 0.18, a + 90); return libSedia(l, x, y, a); })];
const libScaffale = (l, w) => [libR(-w / 2, 0, w, 0.35), ...(l <= 100 ? [libL(-w / 2, 0, w / 2, 0.35)] : []), ...(l <= 20 ? [libR(-w / 2 + 0.02, 0.01, w - 0.04, 0.34)] : [])];
const libRadiatore = (l, w) => [libR(-w / 2, 0.03, w, 0.1), ...(l <= 100 ? [libL(-w / 2 + 0.1, 0, -w / 2 + 0.1, 0.03), libL(w / 2 - 0.1, 0, w / 2 - 0.1, 0.03)] : []),
  ...(l <= 100 ? Array.from({ length: Math.round(w / (l <= 50 ? 0.08 : 0.16)) - 1 }, (_, i) => { const x = -w / 2 + (l <= 50 ? 0.08 : 0.16) * (i + 1); return libL(x, 0.03, x, 0.13); }) : []),
  ...(l <= 20 ? [libR(w / 2, 0.065, 0.03, 0.03), libC(w / 2 + 0.05, 0.08, 0.022), libR(-w / 2 - 0.025, 0.065, 0.025, 0.03)] : l <= 50 ? [libC(w / 2 + 0.04, 0.08, 0.03)] : [])];

// ---------- le voci ----------
// libFamiglia('letto', [[voce, variante], ...]): le voci di una famiglia; ognuna dice in che cosa è diversa dalle altre
const libFamiglia = (famiglia, voci) => voci.map(([voce, variante]) => { const v = voce.slice(); v[8] = { ...(v[8] || {}), famiglia, variante }; return v; });
const libMuro = (nome, titolo, categoria, w, h, disegno, nota) => [nome, titolo, categoria, w, h, categoria === 'idrico' ? 'IMPIANTI' : 'ARREDI', 'muro', disegno, nota ? { nota } : {}];
const libCentro = (nome, titolo, categoria, w, h, disegno, nota) => [nome, titolo, categoria, w, h, 'ARREDI', 'centro', disegno, nota ? { nota } : {}];

const LIB_INTERNI = [
  // sanitari e bagno
  ...libFamiglia('vaso', [
    [libMuro('WC', 'Vaso con cassetta', 'sanitari', 0.38, 0.57, l => libWc(l)), { tipo: 'con cassetta' }],
    [libMuro('WC-SOSPESO', 'Vaso sospeso', 'sanitari', 0.36, 0.54, l => libWc(l, true)), { tipo: 'sospeso' }],
    [libMuro('WC-ACCESSIBILE', 'Vaso accessibile con maniglione', 'sanitari', 0.85, 0.8, l => [libR(0.045, 0, 0.38, 0.22), ...libMossi([libD(0.38, 0.24, 0.58), ...(l <= 100 ? [libE(0, 0.35, 0.12, 0.15)] : []), ...(l <= 20 ? [libE(0, 0.35, 0.145, 0.18)] : [])], 0, 0.235, 0.22), libR(-0.425, 0, 0.035, 0.8), ...(l <= 50 ? [libR(-0.425, 0, 0.09, 0.02)] : [])], 'Misure e posizione dei maniglioni da verificare con la norma in uso'), { tipo: 'accessibile' }]]),
  ...libFamiglia('bidet', [[libMuro('BIDET', 'Bidet', 'sanitari', 0.36, 0.56, l => libBidet(l, 0.56)), { tipo: 'a terra' }], [libMuro('BIDET-SOSPESO', 'Bidet sospeso', 'sanitari', 0.36, 0.52, l => libBidet(l, 0.52)), { tipo: 'sospeso' }]]),
  ...libFamiglia('lavabo', [
    [libMuro('LAVAMANI', 'Lavamani 0,40', 'sanitari', 0.4, 0.3, l => libLavabo(l, 0.4, 0.3)), { larghezza: 0.4 }],
    [libMuro('LAVABO', 'Lavabo', 'sanitari', 0.6, 0.48, l => libLavabo(l, 0.6, 0.48)), { larghezza: 0.6 }],
    [libMuro('LAVABO-80', 'Lavabo 0,80', 'sanitari', 0.8, 0.5, l => libLavabo(l, 0.8, 0.5)), { larghezza: 0.8 }],
    [libMuro('LAVABO-DOPPIO', 'Lavabo doppio', 'sanitari', 1.2, 0.5, l => libLavabo(l, 1.2, 0.5, 2)), { larghezza: 1.2 }]]),
  ...libFamiglia('doccia', [...[['DOCCIA-80X80', 0.8, 0.8], ['DOCCIA-90X90', 0.9, 0.9], ['DOCCIA-70X90', 0.9, 0.7], ['DOCCIA-80X100', 1, 0.8], ['DOCCIA-70X120', 1.2, 0.7], ['DOCCIA-80X120', 1.2, 0.8]].map(([nome, w, h]) =>
    [libMuro(nome, 'Doccia ' + misura(Math.min(w, h)) + ' x ' + misura(Math.max(w, h)), 'sanitari', w, h, l => libDoccia(l, w, h)), { larghezza: w, profondita: h }]),
  ...[0.8, 0.9].map(w => [libMuro('DOCCIA-ANGOLO-' + w * 100, 'Doccia ad angolo ' + misura(w), 'sanitari', w, w, l => libDocciaAngolo(l, w)), { forma: 'angolo', larghezza: w }])]),
  ...libFamiglia('vasca', [[1.5, 0.7], [1.6, 0.7], [1.7, 0.7], [1.8, 0.8]].map(([w, h]) => [libMuro('VASCA-' + Math.round(w * 100) + 'X' + Math.round(h * 100), 'Vasca ' + misura(w) + ' x ' + misura(h), 'sanitari', w, h, l => libVasca(l, w, h)), { larghezza: w, profondita: h }])),
  ...libFamiglia('lavatrice', [[libMuro('LAVATRICE', 'Lavatrice', 'sanitari', 0.6, 0.6, l => libOblo(l, 0.6, 0.6)), { profondita: 0.6 }], [libMuro('LAVATRICE-STRETTA', 'Lavatrice stretta', 'sanitari', 0.6, 0.45, l => libOblo(l, 0.6, 0.45)), { profondita: 0.45 }]]),
  // cucina e arredi fissi
  ...libFamiglia('lavello', [
    [libMuro('LAVELLO-1-VASCA', 'Lavello a una vasca', 'cucina', 0.6, 0.6, l => [libR(-0.3, 0, 0.6, 0.6), ...libVaschetta(l, -0.22, 0.44), ...libRubinetto(l, 0, 0.065, 0.2)]), { tipo: 'una vasca' }],
    [libMuro('LAVELLO-2-VASCHE', 'Lavello a due vasche', 'cucina', 0.9, 0.6, l => [libR(-0.45, 0, 0.9, 0.6), ...libVaschetta(l, -0.4, 0.37), ...libVaschetta(l, 0.03, 0.37), ...libRubinetto(l, 0, 0.065, 0.2)]), { tipo: 'due vasche' }],
    [libMuro('LAVELLO-GOCCIOLATOIO', 'Lavello con gocciolatoio', 'cucina', 1.2, 0.6, l => [libR(-0.6, 0, 1.2, 0.6), ...libVaschetta(l, -0.55, 0.45), ...libRubinetto(l, -0.325, 0.065, 0.2), ...(l <= 100 ? [0.05, 0.17, 0.29, 0.41, 0.53].map(x => libL(x, 0.14, x, 0.5)) : []), ...(l <= 20 ? [libRA(-0.58, 0.02, 1.16, 0.54, 0.03)] : [])]), { tipo: 'gocciolatoio' }]]),
  ...libFamiglia('piano-cottura', [
    [libMuro('PIANO-COTTURA', 'Piano cottura a quattro fuochi', 'cucina', 0.6, 0.6, l => [libR(-0.3, 0, 0.6, 0.6), ...libFuochi(l, [[-0.13, 0.18, 0.08], [0.13, 0.18, 0.08], [-0.13, 0.4, 0.08], [0.13, 0.4, 0.08]]), ...(l <= 100 ? [libR(-0.27, 0.05, 0.54, 0.5)] : []), ...(l <= 20 ? [-0.12, -0.04, 0.04, 0.12].map(x => libC(x, 0.52, 0.018)) : [])]), { larghezza: 0.6 }],
    [libMuro('PIANO-COTTURA-75', 'Piano cottura a cinque fuochi', 'cucina', 0.75, 0.6, l => [libR(-0.375, 0, 0.75, 0.6), ...libFuochi(l, [[-0.24, 0.17, 0.07], [0.24, 0.17, 0.07], [-0.24, 0.4, 0.07], [0.24, 0.4, 0.07], [0, 0.28, 0.1]]), ...(l <= 100 ? [libR(-0.345, 0.05, 0.69, 0.5)] : []), ...(l <= 20 ? [-0.16, -0.08, 0, 0.08, 0.16].map(x => libC(x, 0.52, 0.018)) : [])]), { larghezza: 0.75 }]]),
  ...libFamiglia('frigorifero', [
    [libMuro('FRIGORIFERO', 'Frigorifero', 'cucina', 0.6, 0.65, l => [libR(-0.3, 0, 0.6, 0.65), ...(l <= 100 ? [libL(-0.3, 0.6, 0.3, 0.6), libT(0, 0.24, 'FR', 0.12)] : []), ...(l <= 20 ? [libManiglia(0.18, 0.65), libC(-0.27, 0.625, 0.012)] : [])]), { larghezza: 0.6 }],
    [libMuro('FRIGORIFERO-90', 'Frigorifero a due porte', 'cucina', 0.9, 0.7, l => [libR(-0.45, 0, 0.9, 0.7), ...(l <= 100 ? [libL(-0.45, 0.65, 0.45, 0.65), libT(0, 0.27, 'FR', 0.12)] : []), ...(l <= 50 ? [libL(0, 0.65, 0, 0.7)] : []), ...(l <= 20 ? [libManiglia(-0.1, 0.7), libManiglia(0.1, 0.7), libC(-0.42, 0.675, 0.012), libC(0.42, 0.675, 0.012)] : [])]), { larghezza: 0.9 }]]),
  ...libFamiglia('base-cucina', [...[0.3, 0.45, 0.6, 0.9].map(w => [libMuro('BASE-' + Math.round(w * 100), 'Base da cucina ' + misura(w), 'cucina', w, 0.6, l => libBase(l, w)), { larghezza: w }]),
    [libMuro('BASE-ANGOLO', 'Base ad angolo 0,90', 'cucina', 0.9, 0.9, l => [libP(-0.45, 0, 0.45, 0, 0.45, 0.6, 0.15, 0.6, 0.15, 0.9, -0.45, 0.9), ...(l <= 100 ? [libL(0.45, 0.58, 0.13, 0.58, 0.13, 0.9)] : []), ...(l <= 20 ? [libL(0.45, 0.56, 0.11, 0.56, 0.11, 0.9), libManiglia(0.32, 0.6), libR(0.15, 0.68, 0.014, 0.14)] : [])]), { forma: 'angolo' }]]),
  libMuro('PENSILE-60', 'Pensile da cucina 0,60', 'cucina', 0.6, 0.35, l => [{ ...libR(-0.3, 0, 0.6, 0.35), tipoLinea: 'tratteggiata' }, ...(l <= 20 ? [{ ...libL(-0.3, 0.33, 0.3, 0.33), tipoLinea: 'tratteggiata' }] : [])], 'Sta sopra il piano di sezione, per questo è tratteggiato'),
  libMuro('COLONNA-60', 'Colonna da cucina 0,60', 'cucina', 0.6, 0.6, l => [libR(-0.3, 0, 0.6, 0.6), libL(-0.3, 0, 0.3, 0.6), libL(-0.3, 0.6, 0.3, 0), ...(l <= 50 ? [libL(-0.3, 0.58, 0.3, 0.58)] : []), ...(l <= 20 ? [libManiglia(0.2, 0.6)] : [])]),
  ...libFamiglia('lavastoviglie', [0.6, 0.45].map(w => [libMuro(w === 0.6 ? 'LAVASTOVIGLIE' : 'LAVASTOVIGLIE-45', w === 0.6 ? 'Lavastoviglie' : 'Lavastoviglie 0,45', 'cucina', w, 0.6, l => [libR(-w / 2, 0, w, 0.6), ...(l <= 100 ? [libL(-w / 2, 0.55, w / 2, 0.55), libT(0, 0.22, 'LS', 0.12)] : []), ...(l <= 20 ? [libManiglia(0, 0.6, 0.3)] : [])]), { larghezza: w }])),
  libMuro('ARMADIO-A-MURO', 'Armadio a muro', 'cucina', 1.2, 0.6, l => [libR(-0.6, 0, 1.2, 0.6), libL(-0.6, 0, 0.6, 0.6), ...(l <= 100 ? [libL(-0.55, 0.3, 0.55, 0.3)] : []), ...(l <= 50 ? [libL(0, 0.55, 0, 0.6)] : []), ...(l <= 20 ? [libL(-0.6, 0.555, 0.6, 0.555), libManiglia(-0.1, 0.6, 0.08), libManiglia(0.1, 0.6, 0.08)] : [])]),
  // arredi mobili
  ...libFamiglia('letto', [['LETTO-80', 'Letto singolo 0,80 x 2,00', 0.8], ['LETTO-SINGOLO', 'Letto singolo 0,90 x 2,00', 0.9], ['LETTO-PIAZZA-E-MEZZA', 'Letto a una piazza e mezza', 1.2], ['LETTO-140', 'Letto francese 1,40 x 2,00', 1.4], ['LETTO-MATRIMONIALE', 'Letto matrimoniale 1,60 x 2,00', 1.6], ['LETTO-180', 'Letto matrimoniale 1,80 x 2,00', 1.8]]
    .map(([nome, titolo, w]) => [libMuro(nome, titolo, 'arredi', w, 2, l => libLetto(l, w)), { larghezza: w }])),
  libMuro('CULLA', 'Culla', 'arredi', 0.6, 1.2, l => [libR(-0.3, 0, 0.6, 1.2), ...(l <= 100 ? [libRA(-0.22, 0.07, 0.44, 0.25, 0.05)] : []), ...(l <= 50 ? [libR(-0.27, 0.03, 0.54, 1.14)] : []), ...(l <= 20 ? [libL(-0.27, 0.42, 0.27, 0.42)] : [])]),
  libMuro('COMODINO', 'Comodino', 'arredi', 0.45, 0.4, l => [libR(-0.225, 0, 0.45, 0.4), ...(l <= 50 ? [libC(0, 0.2, 0.08)] : []), ...(l <= 20 ? [libL(-0.225, 0.38, 0.225, 0.38), libManiglia(0, 0.4, 0.1), libC(0, 0.2, 0.03)] : [])]),
  ...libFamiglia('armadio', [...[2, 3, 4].map(n => [libMuro('ARMADIO-' + n + '-ANTE', 'Armadio a ' + ['due', 'tre', 'quattro'][n - 2] + ' ante', 'arredi', n * 0.6, 0.6, l => libArmadio(l, n * 0.6, n)), { ante: n }]),
    [libMuro('ARMADIO-SCORREVOLE', 'Armadio ad ante scorrevoli', 'arredi', 2.4, 0.6, l => libArmadio(l, 2.4, 2, true)), { ante: 'scorrevoli' }]]),
  ...libFamiglia('tavolo', [
    [libCentro('TAVOLO-2-POSTI', 'Tavolo a due posti', 'arredi', 0.7, 1.54, l => libTavolo(l, 0.7, 0.7, 1)), { posti: 2 }],
    [libCentro('TAVOLO-4-POSTI', 'Tavolo a quattro posti', 'arredi', 1.2, 1.64, l => libTavolo(l, 1.2, 0.8, 2)), { posti: 4 }],
    [libCentro('TAVOLO-6-POSTI', 'Tavolo a sei posti', 'arredi', 2.44, 1.74, l => libTavolo(l, 1.6, 0.9, 2, true)), { posti: 6 }],
    [libCentro('TAVOLO-8-POSTI', 'Tavolo a otto posti', 'arredi', 2.84, 1.74, l => libTavolo(l, 2, 0.9, 3, true)), { posti: 8 }],
    [libCentro('TAVOLO-TONDO', 'Tavolo tondo a quattro posti', 'arredi', 1.94, 1.94, l => libTavoloTondo(l, 0.55, 4)), { forma: 'tondo', posti: 4 }],
    [libCentro('TAVOLO-TONDO-6', 'Tavolo tondo a sei posti', 'arredi', 2.13, 2.24, l => libTavoloTondo(l, 0.7, 6)), { forma: 'tondo', posti: 6 }]]),
  ...libFamiglia('sedia', [[libCentro('SEDIA', 'Sedia', 'arredi', 0.42, 0.45, l => libSedia(l, 0, 0)), { tipo: 'da tavolo' }],
    [libCentro('SEDIA-UFFICIO', 'Sedia da ufficio', 'arredi', 0.6, 0.53, l => l > 100 ? [libC(0, 0, 0.27)] : [libRA(-0.23, -0.25, 0.46, 0.44, 0.1), libRA(-0.22, 0.2, 0.44, 0.08, 0.04), libRA(-0.3, -0.15, 0.06, 0.28, 0.02), libRA(0.24, -0.15, 0.06, 0.28, 0.02), ...(l <= 20 ? [libC(0, -0.03, 0.03), libRA(-0.19, -0.21, 0.38, 0.36, 0.08)] : [])]), { tipo: 'da ufficio' }]]),
  ...libFamiglia('divano', [
    [libMuro('POLTRONA', 'Poltrona', 'arredi', 0.85, 0.9, l => libDivano(l, 0.85, 1)), { posti: 1 }],
    [libMuro('DIVANO-2-POSTI', 'Divano a due posti', 'arredi', 1.6, 0.9, l => libDivano(l, 1.6, 2)), { posti: 2 }],
    [libMuro('DIVANO-3-POSTI', 'Divano a tre posti', 'arredi', 2.1, 0.9, l => libDivano(l, 2.1, 3)), { posti: 3 }],
    [libMuro('DIVANO-ANGOLARE', 'Divano ad angolo', 'arredi', 2.6, 2, l => libDivanoAngolare(l)), { forma: 'angolo' }]]),
  ...libFamiglia('scrivania', [1.4, 1.6].map(w => [libMuro(w === 1.4 ? 'SCRIVANIA' : 'SCRIVANIA-160', w === 1.4 ? 'Scrivania con sedia' : 'Scrivania 1,60 con sedia', 'arredi', w, w === 1.4 ? 1.19 : 1.3, l => [...libPiano(l, -w / 2, 0, w, w === 1.4 ? 0.7 : 0.8), ...libSedia(l, 0, w === 1.4 ? 0.95 : 1.06), ...(l <= 20 ? [{ ...libR(w / 2 - 0.42, 0.1, 0.4, 0.55), tipoLinea: 'tratteggiata' }] : [])]), { larghezza: w }])),
  ...libFamiglia('tavolino', [[libCentro('TAVOLINO', 'Tavolino', 'arredi', 0.9, 0.5, l => [libRA(-0.45, -0.25, 0.9, 0.5, 0.05), ...(l <= 50 ? [libRA(-0.41, -0.21, 0.82, 0.42, 0.03)] : [])]), { forma: 'rettangolare' }],
    [libCentro('TAVOLINO-TONDO', 'Tavolino tondo', 'arredi', 0.7, 0.7, l => [libC(0, 0, 0.35), ...(l <= 50 ? [libC(0, 0, 0.31)] : [])]), { forma: 'tondo' }]]),
  ...libFamiglia('scaffale', [0.9, 1.2].map(w => [libMuro(w === 0.9 ? 'SCAFFALE' : 'SCAFFALE-120', w === 0.9 ? 'Scaffale' : 'Scaffale 1,20', 'arredi', w, 0.35, l => libScaffale(l, w)), { larghezza: w }])),
  libMuro('MOBILE-TV', 'Mobile con televisore', 'arredi', 1.5, 0.45, l => [libR(-0.75, 0, 1.5, 0.45), ...(l <= 100 ? [libR(-0.5, 0.2, 1, 0.05)] : []), ...(l <= 20 ? [libL(-0.75, 0.43, 0.75, 0.43), libL(-0.25, 0.43, -0.25, 0.45), libL(0.25, 0.43, 0.25, 0.45), libR(-0.12, 0.15, 0.24, 0.15)] : [])]),
  // impianto elettrico: simboli in millimetri sulla carta
  ['PRESA', 'Presa', 'elettrico', 5, 4, 'IMPIANTI', 'simbolo-muro', () => libPresa()],
  ['PRESA-BIVALENTE', 'Presa bivalente', 'elettrico', 5, 4, 'IMPIANTI', 'simbolo-muro', () => [...libPresa(), libA(0, 4, 1.5, 180, 360)]],
  ['PRESA-TV', 'Presa TV', 'elettrico', 5, 4, 'IMPIANTI', 'simbolo-muro', () => [...libPresa(), libT(0, 4.8, 'TV', 2)]],
  ['PRESA-DATI', 'Presa dati', 'elettrico', 5, 4, 'IMPIANTI', 'simbolo-muro', () => [...libPresa(), libT(0, 4.8, 'D', 2)]],
  ['INTERRUTTORE', 'Interruttore', 'elettrico', 4.2, 4.8, 'IMPIANTI', 'simbolo-muro', () => libComando(2, [60])],
  ['DEVIATORE', 'Deviatore', 'elettrico', 5.9, 7.3, 'IMPIANTI', 'simbolo-muro', () => libComando(4.5, [60, 240])],
  ['PULSANTE', 'Pulsante', 'elettrico', 2.4, 2.4, 'IMPIANTI', 'simbolo-muro', () => [libC(0, 2, 1.2), libC(0, 2, 0.45)]],
  ['PUNTO-LUCE', 'Punto luce a soffitto', 'elettrico', 4, 4, 'IMPIANTI', 'simbolo', () => libLampada(0)],
  ['PUNTO-LUCE-PARETE', 'Punto luce a parete', 'elettrico', 4, 5, 'IMPIANTI', 'simbolo-muro', () => [libL(0, 0, 0, 1), ...libLampada(3)]],
  ['QUADRO-ELETTRICO', 'Quadro elettrico', 'elettrico', 8, 4, 'IMPIANTI', 'simbolo-muro', () => [libR(-4, 0, 8, 4), libL(-4, 0, 4, 4), ...[-2.5, -1, 0.5, 2, 3.5].map(x => libL(x, 0, x, (x + 4) / 2))]],
  ['CAMPANELLO', 'Campanello', 'elettrico', 5, 4, 'IMPIANTI', 'simbolo-muro', () => [libL(0, 0, 0, 1.5), libL(-2.5, 1.5, 2.5, 1.5), libA(0, 1.5, 2.5, 0, 180)]],
  // impianto idrico e termico
  ...[['ACQUA-FREDDA', 'Attacco acqua fredda', () => libAttacco('F')], ['ACQUA-CALDA', 'Attacco acqua calda', () => libAttacco('C')], ['SCARICO', 'Scarico', () => [libL(0, 0, 0, 1), libC(0, 3, 2), libC(0, 3, 1)]]]
    .map(([nome, titolo, disegno]) => [nome, titolo, 'idrico', 4, 5, 'IMPIANTI', 'simbolo-muro', disegno, { finoA: { misura: 0, segno: 200 } }]),
  ...libFamiglia('radiatore', [0.6, 0.8, 1, 1.2].map(w => [libMuro('RADIATORE-' + Math.round(w * 100), 'Radiatore ' + misura(w), 'idrico', w, 0.13, l => libRadiatore(l, w)), { larghezza: w }])),
  libMuro('SCALDASALVIETTE', 'Scaldasalviette', 'idrico', 0.5, 0.12, l => [libR(-0.25, 0.06, 0.5, 0.04), ...(l <= 100 ? [libL(-0.2, 0, -0.2, 0.06), libL(0.2, 0, 0.2, 0.06)] : []), ...(l <= 20 ? [libC(-0.23, 0.08, 0.015), libC(0.23, 0.08, 0.015)] : [])]),
  libMuro('CALDAIA', 'Caldaia murale', 'idrico', 0.45, 0.35, l => [libR(-0.225, 0, 0.45, 0.35), ...(l <= 100 ? [libC(0, 0.175, 0.12), libT(0, 0.13, 'C', 0.1)] : []), ...(l <= 20 ? [libL(-0.225, 0.33, 0.225, 0.33), libC(0, 0.06, 0.04), libC(0, 0.06, 0.03)] : [])]),
  libMuro('SCALDABAGNO', 'Scaldabagno', 'idrico', 0.45, 0.47, l => [libC(0, 0.245, 0.225), libL(-0.12, 0, 0.12, 0, 0.12, 0.055), libL(-0.12, 0, -0.12, 0.055), ...(l <= 100 ? [libT(0, 0.2, 'SB', 0.1)] : []), ...(l <= 20 ? [libC(0, 0.245, 0.185)] : [])]),
  libMuro('COLLETTORE', 'Collettore in cassetta', 'idrico', 0.6, 0.12, l => [libR(-0.3, 0, 0.6, 0.12), ...(l <= 100 ? [-0.24, -0.16, -0.08, 0, 0.08, 0.16, 0.24].map(x => libL(x, 0.03, x, 0.09)) : []), ...(l <= 20 ? [libR(-0.27, 0.045, 0.54, 0.03)] : [])]),
  libMuro('SPLIT', 'Climatizzatore a parete', 'idrico', 0.85, 0.2, l => [libR(-0.425, 0, 0.85, 0.2), ...(l <= 100 ? [libL(-0.425, 0.16, 0.425, 0.16)] : []), ...(l <= 50 ? [libL(-0.38, 0.18, 0.38, 0.18)] : []), ...(l <= 20 ? [libL(-0.4, 0.02, 0.4, 0.02), libR(0.3, 0.05, 0.08, 0.06)] : [])]),
  libMuro('UNITA-ESTERNA', 'Unità esterna', 'idrico', 0.8, 0.3, l => [libR(-0.4, 0, 0.8, 0.3), ...(l <= 100 ? [libC(-0.1, 0.15, 0.12)] : []), ...(l <= 50 ? [libL(-0.22, 0.15, 0.02, 0.15), libL(-0.1, 0.03, -0.1, 0.27)] : []), ...(l <= 20 ? [libL(0.17, 0, 0.17, 0.3), libC(-0.1, 0.15, 0.03), libR(0.4, 0.05, 0.03, 0.08)] : [])]),
  // simboli di disegno
  ['NORD', 'Nord', 'simboli', 12, 12, 'TESTI', 'simbolo', () => [libC(0, 0, 6), libP(0, 6, -2.2, -4, 0, -2.5, 2.2, -4), libL(0, -2.5, 0, 6), libT(0, 7, 'N', 3)]],
  ['QUOTA-ALTIMETRICA', 'Quota altimetrica', 'simboli', 12.5, 5, 'QUOTE', 'simbolo', () => [libC(0, 0, 2.5), libL(-2.5, 0, 2.5, 0), libL(0, -2.5, 0, 2.5), libL(0, 0, 1.77, 1.77), libL(0, 0, -1.77, -1.77), libL(0.9, 0, 0.9, 2.33), libL(-0.9, 0, -0.9, -2.33), libL(2.5, 0, 10, 0)]],
  ['SEZIONE', 'Segno di sezione', 'simboli', 13, 8.2, 'QUOTE', 'simbolo', () => [libC(0, 0, 3), libP(-3, 0, 3, 0, 0, 5.2), libL(-10, 0, -3, 0)]],
  ['ASSE', 'Segno di asse', 'simboli', 6, 15, 'QUOTE', 'simbolo', () => [libC(0, 0, 3), libL(0, -3, 0, -6), libL(0, -7, 0, -7.6), libL(0, -8.6, 0, -12)]],
  ['SCALA-GRAFICA', 'Scala grafica', 'simboli', 5, 0.5, 'TESTI', 'reale', l => libScalaGrafica(l), { nota: 'La lunghezza della barra segue la scala: 1 m a 1:20, 2 a 1:50, 5 a 1:100, 10 a 1:200, 25 a 1:500, 50 a 1:1000. Il punto d\'inserimento è lo zero.', finoA: { misura: 20000, segno: 20000 } }],
  ['INGRESSO', 'Freccia d\'ingresso', 'simboli', 4, 7, 'TESTI', 'simbolo', () => [libP(0, 0, -2, -3.5, 2, -3.5), libL(0, -3.5, 0, -7)]]
];

// Il titolo di ogni famiglia: è il riquadro del pannello che si apre su misure e tipi
const LIB_FAMIGLIE_INTERNI = { vaso: 'Vasi', bidet: 'Bidet', lavabo: 'Lavabi', doccia: 'Docce', vasca: 'Vasche', lavatrice: 'Lavatrici', lavello: 'Lavelli', 'piano-cottura': 'Piani cottura', frigorifero: 'Frigoriferi', 'base-cucina': 'Basi da cucina',
  lavastoviglie: 'Lavastoviglie', letto: 'Letti', armadio: 'Armadi', tavolo: 'Tavoli', sedia: 'Sedie', divano: 'Divani e poltrone', scrivania: 'Scrivanie', tavolino: 'Tavolini', scaffale: 'Scaffali', radiatore: 'Radiatori' };
