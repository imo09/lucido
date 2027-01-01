// CATALOGO DEGLI ESTERNI: verde, sosta e mezzi, strade, arredo urbano, spazi privati, territorio. Motore, senza pagina: si prova con node.
// La forma delle voci e gli aiuti di disegno sono in 37-libreria.js; "l" è il livello di scala. Da vicino ogni elemento ha la sua misura vera;
// oltre la sua soglia (finoA.misura) diventa un segno di 37-libreria-segni.js, e oltre finoA.segno non si disegna.
// Siepi, recinzioni, strade, confini e superfici non sono blocchi: stanno in 37-libreria-tracciati.js.
// Stalli, corsie, raggi e campi hanno misure correnti, indicative: per un progetto si verificano con la norma che vale in quel luogo.

// ---------- verde ----------
// chioma lobata: un cerchio mosso, sempre uguale a parità di raggio
const libChioma = (r, lobi, dentro = 0.88) => ({ tipo: 'polilinea', chiusa: true, punti: Array.from({ length: lobi * 6 }, (_, i) => { const f = i % 6 / 6, k = dentro + (1 - dentro) * Math.sin(Math.PI * f) * (1 - 0.35 * ((i / 6 | 0) % 3 === 1)); return pPolare([0, 0], r * k, 360 * i / (lobi * 6)); }) });
function libAlbero(l, d) {
  const r = d / 2, lobi = Math.max(9, Math.round(d * 2.2)), tronco = Math.max(0.1, d * 0.02);
  if (l >= 500) return [libC(0, 0, r)];
  if (l === 200) return [libChioma(r, lobi), libC(0, 0, tronco)];
  const rami = [15, 85, 160, 230, 300].map((a, i) => { const p = pPolare([0, 0], tronco, a), q = pPolare([0, 0], r * (0.62 + 0.08 * (i % 3)), a + 6); return libL(p[0], p[1], q[0], q[1]); });
  const rametti = [15, 85, 160, 230, 300].flatMap(a => { const p = pPolare([0, 0], r * 0.38, a + 3); return [a - 32, a + 38].map(b => { const q = pPolare(p, r * 0.3, b); return libL(p[0], p[1], q[0], q[1]); }); });
  return [libChioma(r, lobi), libC(0, 0, tronco), ...rami, ...(l <= 50 ? rametti : []), ...(l <= 20 ? [libChioma(r * 0.93, lobi, 0.9), libC(0, 0, tronco * 0.6)] : [])];
}
function libConifera(l, d) {
  const r = d / 2, punte = 18, stella = (k1, k2) => ({ tipo: 'polilinea', chiusa: true, punti: Array.from({ length: punte * 2 }, (_, i) => pPolare([0, 0], r * (i % 2 ? k2 : k1), 180 / punte * i)) });
  if (l >= 500) return [stella(1, 0.8)];
  return [stella(1, 0.8), libC(0, 0, Math.max(0.08, d * 0.02)), ...(l <= 100 ? Array.from({ length: l <= 50 ? punte : punte / 2 }, (_, i) => { const a = 360 / (l <= 50 ? punte : punte / 2) * i, p = pPolare([0, 0], r * 0.18, a), q = pPolare([0, 0], r * 0.8, a); return libL(p[0], p[1], q[0], q[1]); }) : []), ...(l <= 20 ? [stella(0.62, 0.48)] : [])];
}
function libPalma(l, d) {
  const r = d / 2, fronde = 9;
  return [libC(0, 0, 0.16), ...Array.from({ length: fronde }, (_, i) => 360 / fronde * i).flatMap(a => {
    const da = pPolare([0, 0], 0.16, a), punta = pPolare([0, 0], r, a), m1 = pPolare(pPolare([0, 0], r * 0.55, a), r * 0.13, a + 90), m2 = pPolare(pPolare([0, 0], r * 0.55, a), r * 0.13, a - 90);
    return l >= 200 ? [libL(da[0], da[1], punta[0], punta[1])] : [libP(...da, ...m1, ...punta, ...m2), ...(l <= 50 ? [libL(da[0], da[1], punta[0], punta[1])] : []), ...(l <= 20 ? [0.35, 0.5, 0.65, 0.8].flatMap(k => [1, -1].map(s => { const p = pPolare([0, 0], r * k, a), q = pPolare(p, r * 0.1, a + s * 50); return libL(p[0], p[1], q[0], q[1]); })) : [])];
  })];
}
const libArbusto = (l, d) => l >= 200 ? [libC(0, 0, d / 2)] : [libChioma(d / 2, 8, 0.82), ...(l <= 50 ? [30, 150, 270].map(a => { const p = pPolare([0, 0], d * 0.12, a), q = pPolare([0, 0], d * 0.33, a); return libL(p[0], p[1], q[0], q[1]); }) : []), ...(l <= 20 ? [libChioma(d * 0.32, 7, 0.82)] : [])];
// piantine in fila dentro un'aiuola o una fioriera
const libPiantine = (l, punti, d) => l <= 100 ? punti.flatMap(([x, y]) => libMossi(libArbusto(l <= 20 ? 50 : 100, d), 0, x, y)) : [];

// ---------- sosta e mezzi ----------
// uno stallo: le strisce laterali e il fondo, aperto dalla parte da cui si entra (Y negative)
const libStallo = (w, h) => [libL(-w / 2, -h / 2, -w / 2, h / 2, w / 2, h / 2, w / 2, -h / 2)];
function libStalloSpina(gradi, w = 2.5, h = 5) {   // le strisce sono inclinate rispetto alla corsia; w si misura di traverso alla striscia
  const passo = w / Math.sin(gradi * Math.PI / 180), dx = h * Math.cos(gradi * Math.PI / 180), alto = h * Math.sin(gradi * Math.PI / 180);
  return { passo, dx, alto, segni: () => [libL(-(passo + dx) / 2, -alto / 2, -(passo + dx) / 2 + dx, alto / 2, (passo + dx) / 2, alto / 2, (passo - dx) / 2, -alto / 2)] };
}
// persona in carrozzina, semplificata: testa, schiena, ruota, gamba
const libCarrozzina = (x, y, k = 1) => libMossi([libC(-0.05, 0.62, 0.11), libL(-0.05, 0.48, -0.02, 0.12, 0.27, 0.12, 0.42, -0.28, 0.54, -0.24), libL(-0.04, 0.32, 0.2, 0.32), libA(0, -0.08, 0.34, 110, 340)], 0, x, y, k);
// un'automobile vista dall'alto, con il muso verso le Y positive
function libAuto(l, largo, lungo, furgone = false) {
  const x = largo / 2, y = lungo / 2, scocca = libP(-x, -y + 0.18, -x + 0.14, -y, x - 0.14, -y, x, -y + 0.18, x, y - 0.42, x - 0.16, y - 0.08, x * 0.45, y, -x * 0.45, y, -x + 0.16, y - 0.08, -x, y - 0.42);
  if (l > 200) return [libR(-x, -y, largo, lungo)];
  if (l === 200) return [scocca, libL(-x, y - lungo * 0.32, x, y - lungo * 0.32)];
  const p1 = y - lungo * (furgone ? 0.14 : 0.29), p2 = y - lungo * (furgone ? 0.24 : 0.42), q1 = -y + lungo * (furgone ? 0.03 : 0.22), q2 = -y + lungo * (furgone ? 0.05 : 0.12);   // parabrezza e lunotto
  const vetri = [libP(-x + 0.1, p1, x - 0.1, p1, x - 0.26, p2, -x + 0.26, p2), ...(furgone ? [] : [libP(-x + 0.24, q1, x - 0.24, q1, x - 0.14, q2, -x + 0.14, q2)])];
  return [scocca, ...vetri, ...(l <= 50 ? [libL(-x + 0.24, p2, -x + 0.22, q1), libL(x - 0.24, p2, x - 0.22, q1), libP(-x, p1 - 0.12, -x - 0.16, p1 - 0.16, -x - 0.16, p1 - 0.28, -x, p1 - 0.24), libP(x, p1 - 0.12, x + 0.16, p1 - 0.16, x + 0.16, p1 - 0.28, x, p1 - 0.24)] : []),
    ...(l <= 20 ? [libP(-x + 0.05, y - 0.4, -x + 0.18, y - 0.13, -x + 0.36, y - 0.1, -x + 0.3, y - 0.32), libP(x - 0.05, y - 0.4, x - 0.18, y - 0.13, x - 0.36, y - 0.1, x - 0.3, y - 0.32), libL(-x + 0.32, y - 0.2, -x + 0.28, p1, x - 0.28, p1, x - 0.32, y - 0.2), libR(-x + 0.06, -y + 0.05, 0.3, 0.1), libR(x - 0.36, -y + 0.05, 0.3, 0.1)] : [])];
}
const libAutobus = (l, da, a, muso) => { const w = 2.55, x = w / 2, segni = [libRA(-x, da, w, a - da, 0.18)];   // un pezzo di autobus lungo Y, da "da" ad "a"
  if (l > 100) return segni;
  if (muso) segni.push(libL(-x + 0.12, a - 0.35, x - 0.12, a - 0.35), libL(-x, a - 1.4, -x + 0.25, a - 1.4, -x + 0.25, a - 2.6, -x, a - 2.6));
  if (l <= 50) segni.push(libR(-0.8, da + (a - da) * 0.3, 1.6, 1.2), libR(-0.8, da + (a - da) * 0.62, 1.6, 1.2));
  if (l <= 20) segni.push(libRA(-x + 0.08, da + 0.08, w - 0.16, a - da - 0.16, 0.12));
  return segni; };
const libBici = l => l > 100 ? [libR(-0.3, -0.9, 0.6, 1.8)] : [libR(-0.025, 0.24, 0.05, 0.66), libR(-0.025, -0.9, 0.05, 0.66), libL(0, 0.24, 0, -0.24), libL(-0.3, 0.42, -0.24, 0.5, 0.24, 0.5, 0.3, 0.42), ...(l <= 50 ? [libP(-0.08, -0.34, 0.08, -0.34, 0.03, -0.06, -0.03, -0.06), libL(-0.13, 0, 0.13, 0)] : [])];
const libMoto = l => l > 100 ? [libR(-0.4, -1.05, 0.8, 2.1)] : [libRA(-0.06, 0.5, 0.12, 0.55, 0.05), libRA(-0.08, -1.05, 0.16, 0.55, 0.05), libP(-0.12, 0.5, 0.12, 0.5, 0.2, 0.15, 0.15, -0.75, -0.15, -0.75, -0.2, 0.15), libL(-0.4, 0.34, -0.3, 0.48, 0.3, 0.48, 0.4, 0.34), ...(l <= 50 ? [libRA(-0.13, -0.6, 0.26, 0.62, 0.1)] : [])];

// ---------- strade ----------
const libFreccia = (l, dove) => {   // lunga 5 m, con la punta verso le Y positive (dritta) o di lato
  const punta = { dritta: [-0.15, -2.5, 0.15, -2.5, 0.15, 1, 0.45, 1, 0, 2.5, -0.45, 1, -0.15, 1], destra: [-0.15, -2.5, 0.15, -2.5, 0.15, 0.7, 0.5, 1.05, 0.5, 0.6, 1.1, 1.35, 0.5, 2.1, 0.5, 1.65, -0.15, 1] }[dove === 'sinistra' ? 'destra' : dove];
  const p = libCoppie(punta).map(([x, y]) => [dove === 'sinistra' ? -x : x, y]);
  return l <= 200 ? [libPieno(p)] : [{ tipo: 'polilinea', chiusa: true, punti: p }]; };
function libRotatoria(l, d) {
  const r = d / 2, corsia = d < 20 ? 6 : d < 35 ? 8 : 9, isola = r - corsia, segni = [libC(0, 0, r), libC(0, 0, isola)];
  if (l <= 500 && d >= 20) segni.push(libC(0, 0, isola - 1.5));   // la fascia sormontabile
  if (l <= 200) segni.push(...[45, 135, 225, 315].map(a => { const c = pPolare([0, 0], isola + corsia / 2, a), t = a + 90, p = pPolare(c, 1.4, t + 180), q = pPolare(c, 1.4, t), s1 = pPolare(q, 0.8, t + 150), s2 = pPolare(q, 0.8, t - 150); return libL(p[0], p[1], q[0], q[1], s1[0], s1[1], q[0], q[1], s2[0], s2[1]); }));
  if (l <= 100) segni.push(libC(0, 0, r - 0.3));
  if (l <= 50) segni.push(libC(0, 0, r + 0.15), libC(0, 0, isola - 0.12));
  return segni;
}

// ---------- arredo urbano ----------
const libPanchina = (l, schienale) => [libR(-0.9, schienale ? 0 : -0.225, 1.8, schienale ? 0.55 : 0.45), ...(l <= 100 && schienale ? [libL(-0.9, 0.1, 0.9, 0.1)] : []),
  ...(l <= 50 ? (schienale ? [0.2, 0.3, 0.4, 0.5] : [-0.125, -0.025, 0.075, 0.175]).map(y => libL(-0.9, y, 0.9, y)) : []), ...(l <= 20 ? (schienale ? [[-0.75, 0.55], [0.7, 0.55]] : [[-0.75, 0.225], [0.7, 0.225]]).map(([x, y]) => libR(x, y - 0.55 + (schienale ? 0 : 0.1), 0.05, schienale ? 0.55 : 0.45)) : [])];
const libLampione = (l, bracci) => [libC(0, 0, 0.1), ...(l <= 200 ? Array.from({ length: bracci }, (_, i) => i ? -1 : 1).flatMap(s => [libL(s * 0.1, 0, s * 0.9, 0), s > 0 ? libRA(0.9, -0.12, 0.6, 0.24, 0.08) : libRA(-1.5, -0.12, 0.6, 0.24, 0.08)]) : []), ...(l <= 50 ? [libR(-0.2, -0.2, 0.4, 0.4)] : []), ...(l <= 20 ? [libC(0, 0, 0.07), ...[[-0.15, -0.15], [0.15, -0.15], [0.15, 0.15], [-0.15, 0.15]].map(([x, y]) => libC(x, y, 0.015))] : [])];

// ---------- spazi privati e campi ----------
function libPiscina(l, w, h) {
  const segni = [libR(-w / 2, -h / 2, w, h)];
  if (l <= 200) segni.push(libR(-w / 2 - 0.35, -h / 2 - 0.35, w + 0.7, h + 0.7));
  if (l <= 100) segni.push(...[0.3, 0.6, 0.9].map(k => libL(-w / 2 + k, -h / 2, -w / 2 + k, -h / 2 + 1.6)), libL(-w / 2, -h / 2 + 1.6, -w / 2 + 0.9, -h / 2 + 1.6));   // la scala nell'angolo
  if (l <= 50) segni.push(...[-0.2, 0.2].map(x => libL(w / 2 - 0.4, x, w / 2 + 0.2, x)), ...[[0.05, 0.15], [0.2, -0.1], [-0.15, -0.2]].map(([kx, ky]) => { const p = libCurva(w * kx, h * ky, 0.4, 0.12, 0, 180, 6), q = libCurva(w * kx + 0.8, h * ky, 0.4, 0.12, 180, 360, 6); return { tipo: 'polilinea', chiusa: false, punti: [...p.reverse(), ...q.slice(1)] }; }));
  if (l <= 20) segni.push(libR(-w / 2 - 0.3, -h / 2 - 0.3, w + 0.6, h + 0.6), libR(-w / 2 + 0.03, -h / 2 + 0.03, w - 0.06, h - 0.06));
  return segni;
}
const libPergola = (l, w, h) => { const travi = Math.round(w / 0.5) - 1, segni = [libR(-w / 2, -h / 2, w, h)], pali = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [a * (w / 2 - 0.09), b * (h / 2 - 0.09)]);
  if (l <= 200) segni.push(...pali.map(([x, y]) => libR(x - 0.06, y - 0.06, 0.12, 0.12)));
  if (l <= 100) segni.push(...Array.from({ length: travi }, (_, i) => { const x = -w / 2 + w / (travi + 1) * (i + 1); return l <= 50 ? { ...libR(x - 0.04, -h / 2 - 0.15, 0.08, h + 0.3) } : libL(x, -h / 2, x, h / 2); }));
  if (l <= 20) segni.push(libR(-w / 2, -h / 2 + 0.03, w, 0.12), libR(-w / 2, h / 2 - 0.15, w, 0.12));
  return segni; };
function libCancello(l, w, tipo) {   // l'asse X è la linea della recinzione; si apre verso le Y positive
  const pilastro = 0.4, segni = [-1, 1].map(s => l >= 500 ? libR(s > 0 ? w / 2 : -w / 2 - pilastro, -0.2, pilastro, 0.4) : libR(s > 0 ? w / 2 : -w / 2 - pilastro, -0.2, pilastro, 0.4));
  if (l >= 500) return [...segni, libL(-w / 2, 0, w / 2, 0)];
  if (tipo === 'scorrevole') segni.push(libR(-w / 2, -0.04, w, 0.08), { ...libR(w / 2 + pilastro, 0.22, w, 0.08), tipoLinea: 'tratteggiata' }, ...(l <= 100 ? [libL(-w * 0.2, -0.45, w * 0.2, -0.45, w * 0.2 - 0.25, -0.33), libL(w * 0.2, -0.45, w * 0.2 - 0.25, -0.57)] : []));
  else for (const s of tipo === 'doppio' ? [-1, 1] : [-1]) { const r = tipo === 'doppio' ? w / 2 : w, x = s * w / 2; segni.push(l <= 50 ? libR(s < 0 ? x : x - 0.06, 0, 0.06, r) : libL(x, 0, x, r), s < 0 ? libA(x, 0, r, 0, 90) : libA(x, 0, r, 90, 180)); }
  if (l <= 20) segni.push(...[-1, 1].map(s => libR(s > 0 ? w / 2 - 0.05 : -w / 2 - pilastro - 0.05, -0.25, pilastro + 0.1, 0.5)));
  return segni;
}
const libMezzoCampo = segni => [...segni, ...libMossi(segni, 180)];
const LIB_CAMPI = {   // disegnati in lungo, sull'asse X
  tennis: { titolo: 'Campo da tennis', w: 23.77, h: 10.97, dentro: () => [...[-4.115, 4.115].map(y => libL(-11.885, y, 11.885, y)), libL(0, -6.4, 0, 6.4), ...libMezzoCampo([libL(6.4, -4.115, 6.4, 4.115), libL(0, 0, 6.4, 0), libL(11.885, 0, 11.7, 0)])] },
  padel: { titolo: 'Campo da padel', w: 20, h: 10, dentro: () => [libL(0, -5, 0, 5), ...libMezzoCampo([libL(6.95, -5, 6.95, 5), libL(0, 0, 6.95, 0)])] },
  basket: { titolo: 'Campo da pallacanestro', w: 28, h: 15, dentro: () => [libL(0, -7.5, 0, 7.5), libC(0, 0, 1.8), ...libMezzoCampo([libR(8.2, -2.45, 5.8, 4.9), libA(8.2, 0, 1.8, 90, 270), libC(12.425, 0, 0.225), libL(12.8, -0.9, 12.8, 0.9), libL(14, 6.6, 11.01, 6.6), libL(14, -6.6, 11.01, -6.6), libA(12.425, 0, 6.75, 102.1, 257.9)])] },
  pallavolo: { titolo: 'Campo da pallavolo', w: 18, h: 9, dentro: () => [libL(0, -5, 0, 5), ...libMezzoCampo([libL(3, -4.5, 3, 4.5)])] },
  calcetto: { titolo: 'Campo da calcio a cinque', w: 40, h: 20, dentro: () => [libL(0, -10, 0, 10), libC(0, 0, 3), ...libMezzoCampo([libL(14, -1.58, 14, 1.58), libA(20, 1.58, 6, 90, 180), libA(20, -1.58, 6, 180, 270), libR(20, -1.5, 1, 3), libC(14, 0, 0.1)])] },
  calcio: { titolo: 'Campo da calcio', w: 105, h: 68, dentro: () => [libL(0, -34, 0, 34), libC(0, 0, 9.15), ...libMezzoCampo([libR(36, -20.16, 16.5, 40.32), libR(47, -9.16, 5.5, 18.32), libC(41.5, 0, 0.2), libA(41.5, 0, 9.15, 126.9, 233.1), libR(52.5, -3.66, 2, 7.32), libA(52.5, 34, 1, 180, 270), libA(52.5, -34, 1, 90, 180)])] }
};

// ---------- le voci ----------
const libFuori = (nome, titolo, categoria, lucido, w, h, disegno, altro = {}) => [nome, titolo, categoria, w, h, lucido, altro.muro ? 'muro' : 'centro', disegno, altro];
const libVerde = (nome, titolo, w, h, disegno, misuraFino, segnoFino, segno) => libFuori(nome, titolo, 'verde', 'VERDE', w, h, disegno, { finoA: { misura: misuraFino, segno: segnoFino }, segno, lontano: true });
const libMezzo = (nome, titolo, w, h, disegno, altro) => libFuori(nome, titolo, 'mezzi', 'STRADE', w, h, disegno, altro);
const libUrbano = (nome, titolo, w, h, disegno, altro = {}) => libFuori(nome, titolo, 'urbano', 'ARREDO-URBANO', w, h, disegno, { finoA: { misura: altro.segno ? 200 : 500, segno: altro.segno ? 1000 : 500 }, ...altro });
const libEsterno = (nome, titolo, w, h, disegno, altro) => libFuori(nome, titolo, 'esterni', 'ESTERNI', w, h, disegno, altro);

const LIB_URBANA = [
  // verde
  ...libFamiglia('albero', [4, 6, 8, 10].map(d => [libVerde('ALBERO-' + d, 'Albero, chioma ' + misura(d), d, d, l => libAlbero(l, d), 500, 2000, 'albero'), { chioma: d }])),
  ...libFamiglia('conifera', [4, 6].map(d => [libVerde('CONIFERA-' + d, 'Conifera, chioma ' + misura(d), d, d, l => libConifera(l, d), 500, 2000, 'conifera'), { chioma: d }])),
  libVerde('PALMA', 'Palma', 5, 5, l => libPalma(l, 5), 500, 2000, 'palma'),
  ...libFamiglia('arbusto', [1, 1.5, 2].map(d => [libVerde('ARBUSTO-' + Math.round(d * 100), 'Arbusto ' + misura(d), d, d, l => libArbusto(l, d), 200, 1000, 'arbusto'), { chioma: d }])),
  ...libFamiglia('aiuola', [
    [libVerde('AIUOLA-TONDA', 'Aiuola tonda 3,00', 3, 3, l => [libC(0, 0, 1.5), ...(l <= 50 ? [libC(0, 0, 1.38)] : []), ...libPiantine(l, [[0, 0], ...[0, 60, 120, 180, 240, 300].map(a => pPolare([0, 0], 0.85, a))], 0.62)], 1000, 1000), { forma: 'tonda' }],
    [libVerde('AIUOLA-RETTANGOLARE', 'Aiuola 4,00 x 1,50', 4, 1.5, l => [libR(-2, -0.75, 4, 1.5), ...(l <= 50 ? [libR(-1.88, -0.63, 3.76, 1.26)] : []), ...libPiantine(l, [-1.45, -0.72, 0, 0.72, 1.45].flatMap((x, i) => [[x, i % 2 ? 0.22 : -0.22]]), 0.7)], 1000, 1000), { forma: 'rettangolare' }]]),
  libVerde('FIORIERA', 'Fioriera 1,20 x 0,45', 1.2, 0.45, l => [libR(-0.6, -0.225, 1.2, 0.45), ...(l <= 50 ? [libR(-0.56, -0.185, 1.12, 0.37)] : []), ...libPiantine(l, [[-0.36, 0], [0, 0], [0.36, 0]], 0.32)], 200, 200),
  // sosta e mezzi
  ...libFamiglia('stallo', [
    [libMezzo('STALLO-PETTINE', 'Stallo a pettine 2,50 x 5,00', 2.5, 5, () => libStallo(2.5, 5), { lontano: true, finoA: { misura: 1000, segno: 1000 } }), { tipo: 'a pettine' }],
    [libMezzo('STALLO-LINEA', 'Stallo in linea 2,00 x 5,00', 5, 2, () => [libL(-2.5, -1, -2.5, 1, 2.5, 1, 2.5, -1)], { lontano: true, finoA: { misura: 1000, segno: 1000 } }), { tipo: 'in linea' }],
    ...[60, 45].map(g => { const s = libStalloSpina(g); return [libMezzo('STALLO-SPINA-' + g, 'Stallo a spina, ' + g + ' gradi', libDue(s.passo + s.dx), libDue(s.alto), () => libStalloSpina(g).segni(), { lontano: true, finoA: { misura: 1000, segno: 1000 }, nota: 'Lo stallo accanto sta a ' + misura(s.passo) + ' m lungo la corsia' }), { tipo: 'a spina', angolo: g }]; }),
    [libMezzo('STALLO-RISERVATO', 'Stallo riservato 3,20 x 5,00', 3.2, 5, l => [...libStallo(3.2, 5), ...(l <= 200 ? [libL(0.95, -2.5, 0.95, 2.5), ...libCarrozzina(-0.35, 0, 1.2)] : []), ...(l <= 100 ? Array.from({ length: 6 }, (_, i) => libL(0.95, -2.3 + i * 0.75, 1.6, -1.65 + i * 0.75)) : [])], { lontano: true, finoA: { misura: 1000, segno: 1000 }, nota: 'Stallo per chi ha il contrassegno, con la fascia di manovra: misure da verificare con la norma in uso' }), { tipo: 'riservato' }],
    [libMezzo('STALLO-RISERVATO-LINEA', 'Stallo riservato in linea 2,00 x 6,00', 6, 2, l => [libL(-3, -1, -3, 1, 3, 1, 3, -1), ...(l <= 200 ? libCarrozzina(0, -0.1, 1.1) : [])], { lontano: true, finoA: { misura: 1000, segno: 1000 }, nota: 'Misure da verificare con la norma in uso' }), { tipo: 'riservato in linea' }],
    [libMezzo('STALLO-MOTO', 'Stallo per moto 1,00 x 2,20', 1, 2.2, () => libStallo(1, 2.2), { lontano: true }), { tipo: 'moto' }],
    [libMezzo('STALLO-BICI', 'Rastrelliera per cinque biciclette', 2.8, 1.8, l => [libL(-1.375, 0.75, 1.375, 0.75), ...(l <= 200 ? [-1.1, -0.55, 0, 0.55, 1.1].flatMap(x => l <= 100 ? libMossi(libBici(l), 0, x, 0) : [libL(x, -0.9, x, 0.9)]) : [libR(-1.375, -0.9, 2.75, 1.8)]), ...(l <= 50 ? [libL(-1.375, 0.71, 1.375, 0.71)] : [])], { lontano: true }), { tipo: 'biciclette' }]]),
  ...libFamiglia('automobile', [['AUTO-PICCOLA', 'Automobile piccola', 1.65, 3.6], ['AUTO', 'Automobile', 1.8, 4.3], ['AUTO-GRANDE', 'Automobile grande', 1.9, 4.9]].map(([nome, titolo, w, h]) => [libMezzo(nome, titolo + ' ' + misura(w) + ' x ' + misura(h), w, h, l => libAuto(l, w, h)), { lunghezza: h }])),
  ...libFamiglia('mezzo-pesante', [
    [libMezzo('FURGONE', 'Furgone 2,05 x 5,50', 2.05, 5.5, l => libAuto(l, 2.05, 5.5, true)), { tipo: 'furgone' }],
    [libMezzo('AUTOCARRO', 'Autocarro 2,50 x 8,00', 2.5, 8, l => [libR(-1.25, -4, 2.5, 5.9), libRA(-1.2, 2.1, 2.4, 1.9, 0.2), ...(l <= 100 ? [libL(-1.05, 3.65, 1.05, 3.65), libL(-0.4, 1.9, -0.4, 2.1), libL(0.4, 1.9, 0.4, 2.1)] : []), ...(l <= 50 ? [libR(-1.17, -3.92, 2.34, 5.74)] : [])]), { tipo: 'autocarro' }],
    [libMezzo('AUTOBUS', 'Autobus 2,55 x 12,00', 2.55, 12, l => libAutobus(l, -6, 6, true)), { tipo: 'autobus' }],
    [libMezzo('AUTOBUS-SNODATO', 'Autobus snodato 2,55 x 18,00', 2.55, 18, l => [...libAutobus(l, -1.4, 9, true), ...libAutobus(l, -9, -2.6), ...(l <= 200 ? [libR(-1.1, -2.6, 2.2, 1.2)] : []), ...(l <= 100 ? [-2.3, -2, -1.7].map(y => libL(-1.1, y, 1.1, y)) : [])]), { tipo: 'autobus snodato' }]]),
  ...libFamiglia('due-ruote', [[libMezzo('MOTO', 'Moto', 0.8, 2.1, l => libMoto(l), { finoA: { misura: 200, segno: 200 } }), { tipo: 'moto' }], [libMezzo('BICI', 'Bicicletta', 0.6, 1.8, l => libBici(l), { finoA: { misura: 200, segno: 200 } }), { tipo: 'bicicletta' }]]),
  libMezzo('PARCHEGGIO', 'Segno di parcheggio', 1, 1, l => [libR(-0.5, -0.5, 1, 1), libT(0, -0.3, 'P', 0.6), ...(l <= 20 ? [libR(-0.47, -0.47, 0.94, 0.94)] : [])], { finoA: { misura: 200, segno: 5000 }, segno: 'sosta' }),
  // strade
  ...libFamiglia('rotatoria', [16, 24, 32, 40].map(d => [libFuori('ROTATORIA-' + d, 'Rotatoria, diametro ' + misura(d), 'strade', 'STRADE', d, d, l => libRotatoria(l, d), { lontano: true, finoA: { misura: 5000, segno: 5000 } }), { diametro: d }])),
  ...libFamiglia('freccia', ['dritta', 'destra', 'sinistra'].map(v => [libFuori('FRECCIA-' + v.toUpperCase(), 'Freccia a terra, ' + v, 'strade', 'STRADE', v === 'dritta' ? 0.9 : 1.25, v === 'dritta' ? 5 : 4.6, l => libFreccia(l, v), { finoA: { misura: 500, segno: 500 } }), { verso: v }])),
  libFuori('FERMATA', 'Fermata dell\'autobus', 'strade', 'STRADE', 18, 2.5, l => [libR(-9, 0, 18, 2.5), ...(l <= 200 ? [{ tipo: 'polilinea', chiusa: false, punti: Array.from({ length: 9 }, (_, i) => [-9 + i * 0.75, i % 2 ? 0.55 : 0]) }, { tipo: 'polilinea', chiusa: false, punti: Array.from({ length: 9 }, (_, i) => [3 + i * 0.75, i % 2 ? 0.55 : 0]) }, libT(0, 0.8, 'BUS', 1)] : [])], { lontano: true, muro: true, finoA: { misura: 500, segno: 5000 }, segno: 'fermata' }),
  ...libFamiglia('segnale', [
    [libFuori('SEGNALE', 'Segnale stradale', 'strade', 'STRADE', 0.6, 0.1, l => [libC(0, 0, 0.04), libR(-0.3, 0.05, 0.6, 0.03), ...(l <= 20 ? [libC(0, 0, 0.03)] : [])], { finoA: { misura: 100, segno: 1000 }, segno: 'segnale' }), { tipo: 'segnale' }],
    [libFuori('SEMAFORO', 'Semaforo', 'strade', 'STRADE', 0.36, 0.49, l => [libC(0, 0, 0.07), libR(-0.18, 0.12, 0.36, 0.3), ...(l <= 50 ? [libL(0, 0.07, 0, 0.12), libL(-0.18, 0.3, 0.18, 0.3)] : [])], { finoA: { misura: 100, segno: 1000 }, segno: 'semaforo' }), { tipo: 'semaforo' }]]),
  // arredo urbano
  ...libFamiglia('panchina', [[libUrbano('PANCHINA', 'Panchina con schienale', 1.8, 0.55, l => libPanchina(l, true), { muro: true }), { tipo: 'con schienale' }], [libUrbano('PANCA', 'Panca senza schienale', 1.8, 0.45, l => libPanchina(l, false)), { tipo: 'senza schienale' }]]),
  libUrbano('TAVOLO-PICNIC', 'Tavolo con panche', 1.8, 1.6, l => [libR(-0.9, -0.38, 1.8, 0.76), libR(-0.9, 0.55, 1.8, 0.25), libR(-0.9, -0.8, 1.8, 0.25), ...(l <= 50 ? [-0.19, 0, 0.19].map(y => libL(-0.9, y, 0.9, y)) : []), ...(l <= 100 ? [-0.6, 0.6].flatMap(x => [libL(x, 0.38, x, 0.55), libL(x, -0.38, x, -0.55)]) : [])]),
  ...libFamiglia('lampione', [[libUrbano('LAMPIONE', 'Lampione', 1.6, 0.24, l => libLampione(l, 1), { segno: 'lampione', nota: 'Il punto d\'inserimento è il palo' }), { bracci: 1 }], [libUrbano('LAMPIONE-DOPPIO', 'Lampione a due bracci', 3, 0.24, l => libLampione(l, 2), { segno: 'lampione', nota: 'Il punto d\'inserimento è il palo' }), { bracci: 2 }]]),
  libUrbano('CESTINO', 'Cestino', 0.45, 0.45, l => [libC(0, 0, 0.225), ...(l <= 100 ? [libC(0, 0, 0.16)] : []), ...(l <= 20 ? [libC(0, 0, 0.21), libC(0, 0.0, 0.03)] : [])], { finoA: { misura: 200, segno: 200 } }),
  libUrbano('CASSONETTO', 'Cassonetto', 1.35, 1.05, l => [libRA(-0.675, 0, 1.35, 1.05, 0.08), ...(l <= 100 ? [libL(-0.675, 0.25, 0.675, 0.25)] : []), ...(l <= 50 ? [libRA(-0.6, 0.32, 1.2, 0.65, 0.06)] : []), ...(l <= 20 ? [libR(-0.3, 1.05, 0.6, 0.04), libC(-0.6, 0.06, 0.05), libC(0.6, 0.06, 0.05)] : [])], { muro: true }),
  libUrbano('DISSUASORE', 'Dissuasore', 0.2, 0.2, l => [libC(0, 0, 0.1), ...(l <= 50 ? [libC(0, 0, 0.06)] : [])], { finoA: { misura: 200, segno: 200 } }),
  ...libFamiglia('fontana', [
    [libUrbano('FONTANELLA', 'Fontanella', 0.6, 0.7, l => [libRA(-0.3, 0.22, 0.6, 0.48, 0.08), libR(-0.12, 0, 0.24, 0.22), ...(l <= 100 ? [libC(0, 0.46, 0.15)] : []), ...(l <= 20 ? [libR(-0.015, 0.22, 0.03, 0.14), libC(0, 0.46, 0.03)] : [])], { segno: 'fontana' }), { tipo: 'fontanella' }],
    [libUrbano('FONTANA', 'Fontana, diametro 4,00', 4, 4, l => [libC(0, 0, 2), libC(0, 0, 0.5), ...(l <= 200 ? [libC(0, 0, 1.75)] : []), ...(l <= 100 ? [libC(0, 0, 0.12)] : []), ...(l <= 50 ? [libC(0, 0, 1.1), libC(0, 0, 1.4)] : [])], { segno: 'fontana', finoA: { misura: 500, segno: 5000 } }), { tipo: 'vasca tonda' }]]),
  libUrbano('PENSILINA', 'Pensilina 4,00 x 1,50', 4, 1.5, l => [libR(-2, 0, 4, 1.5), ...(l <= 200 ? [libL(-2, 0.08, 2, 0.08)] : []), ...(l <= 100 ? [libR(-1.4, 0.15, 2, 0.4), ...[-1.9, 0, 1.9].map(x => libC(x, 0.08, 0.05))] : []), ...(l <= 50 ? [libR(-1.92, 0.05, 3.84, 0.03), libL(-1.9, 0.08, -1.9, 1.1), libL(1.9, 0.08, 1.9, 1.1)] : []), ...(l <= 20 ? [libL(-1.4, 0.28, 0.6, 0.28), libL(-1.4, 0.41, 0.6, 0.41)] : [])], { muro: true }),
  ...libFamiglia('gioco', [
    [libUrbano('ALTALENA', 'Altalena a due posti', 3.4, 2, l => [libL(-1.7, 0, 1.7, 0), libL(-1.7, -1, -1.7, 1), libL(1.7, -1, 1.7, 1), ...(l <= 200 ? [-0.8, 0.8].map(x => libR(x - 0.25, -0.1, 0.5, 0.2)) : []), ...(l <= 50 ? [libR(-1.7, -0.03, 3.4, 0.06)] : [])], { segno: 'gioco' }), { tipo: 'altalena' }],
    [libUrbano('SCIVOLO', 'Scivolo', 0.9, 3.6, l => [libR(-0.45, 0.8, 0.9, 1), libR(-0.25, -1.8, 0.5, 2.6), ...(l <= 100 ? [libL(-0.17, -1.8, -0.17, 0.8), libL(0.17, -1.8, 0.17, 0.8), ...[0.95, 1.1, 1.25, 1.4, 1.55, 1.7].map(y => libL(-0.25, y, 0.25, y))] : [])], { segno: 'gioco' }), { tipo: 'scivolo' }],
    [libUrbano('GIOSTRINA', 'Giostrina', 2, 2, l => [libC(0, 0, 1), libC(0, 0, 0.25), ...(l <= 100 ? [0, 60, 120, 180, 240, 300].map(a => { const p = pPolare([0, 0], 0.25, a), q = pPolare([0, 0], 1, a); return libL(p[0], p[1], q[0], q[1]); }) : []), ...(l <= 50 ? [libC(0, 0, 0.92)] : [])], { segno: 'gioco' }), { tipo: 'giostrina' }],
    [libUrbano('GIOCO-A-MOLLA', 'Gioco a molla', 0.35, 0.9, l => [libP(-0.12, -0.4, 0.12, -0.4, 0.14, 0.2, 0, 0.45, -0.14, 0.2), libC(0, -0.05, 0.12), ...(l <= 100 ? [libL(-0.17, 0.12, 0.17, 0.12)] : [])], { segno: 'gioco' }), { tipo: 'a molla' }],
    [libUrbano('SABBIERA', 'Sabbiera 3,00 x 3,00', 3, 3, l => [libR(-1.5, -1.5, 3, 3), ...(l <= 200 ? [libR(-1.3, -1.3, 2.6, 2.6)] : []), ...(l <= 100 ? [[-0.8, 0.5], [0.2, 0.9], [0.7, -0.2], [-0.3, -0.4], [-0.9, -0.9], [0.5, -0.9], [-0.1, 0.3], [1, 0.5]].map(([x, y]) => libC(x, y, 0.03)) : [])], { segno: 'gioco' }), { tipo: 'sabbiera' }]]),
  // spazi privati
  ...libFamiglia('piscina', [[8, 4], [10, 5], [12, 6]].map(([w, h]) => [libEsterno('PISCINA-' + w + 'X' + h, 'Piscina ' + misura(w) + ' x ' + misura(h), w, h, l => libPiscina(l, w, h), { finoA: { misura: 1000, segno: 5000 }, segno: 'piscina', lontano: true }), { larghezza: w, profondita: h }])),
  libEsterno('IDROMASSAGGIO', 'Idromassaggio 2,10', 2.1, 2.1, l => [libRA(-1.05, -1.05, 2.1, 2.1, 0.25), ...(l <= 200 ? [libC(0, 0, 0.75)] : []), ...(l <= 100 ? [0, 60, 120, 180, 240, 300].map(a => { const p = pPolare([0, 0], 0.85, a); return libC(p[0], p[1], 0.035); }) : []), ...(l <= 50 ? [libRA(-0.95, -0.95, 1.9, 1.9, 0.2)] : [])], { finoA: { misura: 500, segno: 500 } }),
  ...libFamiglia('pergola', [[4, 3], [5, 3], [6, 4]].map(([w, h]) => [libEsterno('PERGOLA-' + w + 'X' + h, 'Pergola ' + misura(w) + ' x ' + misura(h), w, h, l => libPergola(l, w, h), { finoA: { misura: 500, segno: 500 } }), { larghezza: w, profondita: h }])),
  libEsterno('GAZEBO', 'Gazebo 3,00 x 3,00', 3, 3, l => [libR(-1.5, -1.5, 3, 3), libL(-1.5, -1.5, 1.5, 1.5), libL(-1.5, 1.5, 1.5, -1.5), ...(l <= 100 ? [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => libR(a * 1.42 - 0.05, b * 1.42 - 0.05, 0.1, 0.1)) : []), ...(l <= 50 ? [libR(-0.25, -0.25, 0.5, 0.5)] : [])], { finoA: { misura: 500, segno: 500 } }),
  libEsterno('OMBRELLONE', 'Ombrellone 3,00', 3, 3, l => [{ tipo: 'polilinea', chiusa: true, punti: libCurva(0, 0, 1.5, 1.5, 0, 315, 7) }, libC(0, 0, 0.06), ...(l <= 200 ? [0, 45, 90, 135, 180, 225, 270, 315].map(a => { const p = pPolare([0, 0], 0.06, a), q = pPolare([0, 0], 1.5, a); return libL(p[0], p[1], q[0], q[1]); }) : [])], { finoA: { misura: 200, segno: 200 } }),
  libEsterno('LETTINO', 'Lettino da sole', 0.7, 1.95, l => [libR(-0.35, -0.975, 0.7, 1.95), ...(l <= 100 ? [libL(-0.35, 0.35, 0.35, 0.35)] : []), ...(l <= 50 ? [libRA(-0.22, 0.6, 0.44, 0.28, 0.05)] : []), ...(l <= 20 ? [libR(-0.31, -0.935, 0.62, 1.87)] : [])], { finoA: { misura: 200, segno: 200 } }),
  libEsterno('BARBECUE', 'Barbecue 1,00 x 0,60', 1, 0.6, l => [libR(-0.5, 0, 1, 0.6), ...(l <= 200 ? [libR(-0.3, 0.12, 0.6, 0.38)] : []), ...(l <= 50 ? [-0.2, -0.1, 0, 0.1, 0.2].map(x => libL(x, 0.12, x, 0.5)) : [])], { muro: true, finoA: { misura: 200, segno: 200 } }),
  ...libFamiglia('cancello', [['CANCELLO-PEDONALE', 'Cancello pedonale 1,00', 1, 'singolo'], ['CANCELLO-CARRAIO-3', 'Cancello carraio 3,00 a due ante', 3, 'doppio'], ['CANCELLO-CARRAIO-4', 'Cancello carraio 4,00 a due ante', 4, 'doppio'], ['CANCELLO-SCORREVOLE-4', 'Cancello scorrevole 4,00', 4, 'scorrevole']]
    .map(([nome, titolo, w, tipo]) => [libEsterno(nome, titolo, tipo === 'scorrevole' ? 2 * w + 0.8 : w + 0.8, tipo === 'scorrevole' ? 0.87 : (tipo === 'doppio' ? w / 2 : w) + 0.2, l => libCancello(l, w, tipo), { lontano: true, finoA: { misura: 500, segno: 500 }, nota: 'Il punto d\'inserimento è a metà della luce, sulla linea della recinzione' }), { luce: w, tipo }])),
  ...libFamiglia('campo', Object.entries(LIB_CAMPI).map(([id, c]) => [libEsterno('CAMPO-' + id.toUpperCase(), c.titolo + ' ' + misura(c.w) + ' x ' + misura(c.h), c.w, c.h, l => [libR(-c.w / 2, -c.h / 2, c.w, c.h), ...(l <= 1000 ? c.dentro() : [libL(0, -c.h / 2, 0, c.h / 2)])], { lontano: true, finoA: { misura: 5000, segno: 5000 }, nota: 'Solo le righe di gioco: le fasce libere intorno si aggiungono' }), { sport: id }])),
  // territorio
  ...libFamiglia('segno-del-territorio', [
    [libFuori('TRALICCIO', 'Traliccio 4,00 x 4,00', 'territorio', 'TERRITORIO', 4, 4, l => [libR(-2, -2, 4, 4), libL(-2, -2, 2, 2), libL(-2, 2, 2, -2), ...(l <= 100 ? [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => libR(a * 2 - 0.3, b * 2 - 0.3, 0.6, 0.6)) : [])], { finoA: { misura: 200, segno: 10000 }, segno: 'traliccio' }), { tipo: 'traliccio' }],
    [libFuori('POZZO', 'Pozzo, diametro 1,50', 'territorio', 'TERRITORIO', 1.5, 1.5, l => [libC(0, 0, 0.75), libC(0, 0, 0.55), ...(l <= 50 ? [libL(-0.75, 0, 0.75, 0)] : [])], { finoA: { misura: 200, segno: 5000 }, segno: 'pozzo' }), { tipo: 'pozzo' }],
    [['CAPOSALDO', 'Caposaldo', 'territorio', 3, 2.4, 'TERRITORIO', 'simbolo', () => libSegnoOggetti(LIB_SEGNI.caposaldo.disegno), { finoA: { misura: 0, segno: 10000 } }], { tipo: 'caposaldo' }]])
];
// libDue(2.8867) -> 2.89
function libDue(n) { return Math.round(n * 100) / 100; }

const LIB_FAMIGLIE = { ...LIB_FAMIGLIE_INTERNI, albero: 'Alberi', conifera: 'Conifere', arbusto: 'Arbusti', aiuola: 'Aiuole', stallo: 'Stalli', automobile: 'Automobili', 'mezzo-pesante': 'Furgoni e autobus', 'due-ruote': 'Moto e bici', rotatoria: 'Rotatorie', freccia: 'Frecce a terra',
  segnale: 'Segnali', panchina: 'Panchine', lampione: 'Lampioni', fontana: 'Fontane', gioco: 'Giochi', piscina: 'Piscine', pergola: 'Pergole', cancello: 'Cancelli', campo: 'Campi sportivi', 'segno-del-territorio': 'Segni del territorio',
  'ambiente-bagno': 'Bagni', 'ambiente-cucina': 'Cucine', 'ambiente-camera': 'Camere', 'ambiente-soggiorno': 'Soggiorni', 'ambiente-ingresso': 'Ingressi', 'ambiente-balcone': 'Balconi e logge', 'ambiente-garage': 'Garage e tettoie', 'ambiente-ufficio': 'Uffici',
  'ambiente-servizi': 'Servizi igienici', 'ambiente-autorimessa': 'Autorimesse', 'ambiente-rampa': 'Rampe per auto', ascensore: 'Ascensori', 'scala-mobile': 'Scale mobili',
  'persona-pianta': 'Persone in pianta', 'persona-fronte': 'Persone di fronte', 'persona-fianco': 'Persone di fianco', carrozzina: 'Carrozzine', 'carrozzina-occupata': 'Persone in carrozzina', 'spazio-di-manovra': 'Spazi di manovra', 'doccia-accessibile': 'Docce accessibili', maniglione: 'Maniglioni',
  'porta-speciale': 'Porte speciali', 'porta-girevole': 'Porte girevoli', 'finestra-da-tetto': 'Finestre da tetto', persiana: 'Persiane', battuta: 'Battute di finestra', 'porta-tagliafuoco': 'Porte tagliafuoco', 'idrante-a-parete': 'Idranti a parete', portone: 'Portoni', 'portone-fronte': 'Portoni di fronte',
  'armadio-scorrevole': 'Armadi scorrevoli', 'cabina-armadio': 'Cabine armadio', appendiabiti: 'Appendiabiti', pianoforte: 'Pianoforti', 'tavolo-da-ristorante': 'Tavoli da ristorante', bicicletta: 'Biciclette', portabici: 'Portabici', 'tettoia-bici': 'Tettoie per bici', 'piazzola-di-manovra': 'Piazzole di manovra', 'fila-di-stalli': 'File di stalli',
  'campo-sportivo': 'Altri campi sportivi', 'pista-di-atletica': 'Piste di atletica', 'pedana-di-atletica': 'Pedane di atletica', 'pedana-da-combattimento': 'Pedane e ring', 'tavolo-da-gioco': 'Tavoli da gioco', 'macchina-da-palestra': 'Attrezzi da palestra', barca: 'Barche',
  'banco-di-scuola': 'Banchi di scuola', 'posto-in-sala': 'Posti in sala', 'letto-di-cura': 'Letti di cura', cassa: 'Casse', carrello: 'Carrelli per la spesa', 'scaffale-da-negozio': 'Scaffali da negozio', 'banco-frigo': 'Banchi frigo', 'ristoro-veloce': 'Ristoro veloce',
  archivio: 'Archivi', bancale: 'Bancali', 'scaffalatura-da-magazzino': 'Scaffalature da magazzino', 'carrello-da-magazzino': 'Carrelli da magazzino', 'mezzo-di-fianco': 'Mezzi di fianco e di fronte', contenitore: 'Contenitori', 'casa-mobile': 'Roulotte e camper',
  'carico-merci': 'Ribalte di carico', 'fermata-del-bus': 'Fermate', 'contenitore-per-rifiuti': 'Contenitori per rifiuti', tomba: 'Tombe', tenda: 'Tende', lucernario: 'Lucernari e shed', 'finestra-in-pianta': 'Finestre in pianta', 'infisso-di-fronte': 'Porte e finestre di fronte',
  'ascensore-pubblico': 'Ascensori per uffici e ospedali', 'scala-salvaspazio': 'Scale salvaspazio', 'letto-salvaspazio': 'Letti salvaspazio', elettrodomestico: 'Elettrodomestici', 'cucina-di-fronte': 'Cucine di fronte', convettore: 'Convettori', 'fossa-settica': 'Fosse settiche', camino: 'Camini', gronda: 'Gronde e pluviali',
  'ambiente-alloggio': 'Alloggi', 'ambiente-casa': 'Case', 'ambiente-piano': 'Piani con scala', 'ambiente-ripostiglio': 'Dispense', 'ambiente-lavanderia': 'Lavanderie', 'ambiente-residenza': 'Residenza assistita', 'ambiente-albergo': 'Camere d\'albergo',
  'ambiente-sala': 'Sale ristorante', 'ambiente-riunioni': 'Sale riunioni', 'ambiente-aula': 'Aule', 'ambiente-negozio': 'Ingressi di negozi', 'ambiente-docce': 'Lavatoi e docce', 'ambiente-spogliatoio': 'Spogliatoi', 'ambiente-ambulatorio': 'Ambulatori',
  'ambiente-degenza': 'Camere di degenza', 'ambiente-palestra': 'Palestre', 'ambiente-piscina': 'Piscine di casa', 'ambiente-sauna': 'Saune', tetto: 'Forme di tetto', abbaino: 'Abbaini', 'sezione-stradale': 'Sezioni stradali', incrocio: 'Incroci'
};
