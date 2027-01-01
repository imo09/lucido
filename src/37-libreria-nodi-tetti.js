// NODI COSTRUTTIVI, terza parte: terreno, umidità, recupero, legno, tetti verdi, vetro, giardino, fuoco. Voci del catalogo (37-libreria.js). Motore, senza pagina.
// Come nelle prime due parti lo schema viene dalla fonte, ridisegnato, e gli strati dalle stratigrafie di {{NOME}} quando il nodo ne ha (i ruoli).
// Molti nodi qui sono strutture o opere esterne: non hanno stratigrafie, le misure sono scritte nel disegno e dichiarate nella nota.
// Si disegna sulla tavola di 37-libreria-nodi-alti.js (naltTavola), che mette da sola i richiami in colonna; qui ha qualche attrezzo in più.

const NTET_INDICATIVE = 'Misure indicative, non scritte nella fonte', NTET_PARTE = 'Le misure che non sono nella fonte sono indicative', NTET_FERRI = 'Armature non indicate, nessun dimensionamento', NTET_PIANTA = 'Sezione orizzontale';
// ntetNodo(nome, titolo, [largo, alto], ruoli, disegno(t, n, l) -> l'elenco degli strati, se c'è, altro): la riga del catalogo
const ntetNodo = (nome, titolo, misure, ruoli, disegno, altro = {}) => naltNodo(nome, titolo, misure, ruoli, (l, n) => { const t = ntetVeste(naltTavola(l)); return t.fine(disegno(t, n, l) || null); }, { nota: NTET_INDICATIVE, ...altro });
// ntetVeste(t): gli attrezzi in più. Le coordinate sono in fila, come in libL: x1, y1, x2, y2, ...
function ntetVeste(t) {
  const { l, punto: f, con } = t, fila = c => libCoppie(c).map(f);
  return Object.assign(t, {
    con: g => ntetVeste(con(g)),
    terra(materiale, ...c) { t.metti(detPezzo(materiale, fila(c), { bordo: false })); },   // campitura senza bordo
    poli(materiale, g, ...c) { t.pezzo(materiale, libCoppie(c), g); },
    linea(penna, ...c) { t.metti({ tipo: 'polilinea', chiusa: false, punti: fila(c), penna }); },
    via(penna, tipoLinea, ...c) { t.metti({ tipo: 'polilinea', chiusa: false, punti: fila(c), penna, tipoLinea }); },
    suolo(...c) { t.linea(0.5, ...c); },
    nero(...c) { t.metti(libPieno(fila(c))); },
    // un'asta di legno o altro, spessa s, lungo la linea da a a b; oltre: quanto si allunga ai due capi
    asta(materiale, a, b, s, { oltre = [0, 0], senza = [] } = {}) {
      const u = detVerso(a, b), n = [-u[1] * s / 2, u[0] * s / 2], p = pSomma(a, pPer(u, -oltre[0])), q = pSomma(b, pPer(u, oltre[1]));
      t.pezzo(materiale, [pMeno(p, n), pMeno(q, n), pSomma(q, n), pSomma(p, n)], pAngolo(a, b), { senza });
    },
    // un ferro o una barra: una linea piena spessa s, mai meno di 0,35 mm di carta
    ferro(s, a, b) { const k = Math.max(s, detMm(0.35, l)), u = detVerso(a, b), n = [-u[1] * k / 2, u[0] * k / 2]; t.pieno(pMeno(a, n), pMeno(b, n), pSomma(b, n), pSomma(a, n)); },
    // un bullone o un connettore passante visto di fianco: gambo e due teste
    bullone(a, b, r = 0.012) { const u = detVerso(a, b), k = Math.max(r, detMm(0.9, l)), n = [-u[1] * k, u[0] * k], s = pPer(u, k * 0.7); t.ferro(r * 0.9, a, b); for (const [p, v] of [[a, -1], [b, 1]]) { const q = pSomma(p, pPer(s, v)); t.pieno(pMeno(p, n), pSomma(p, n), pSomma(q, n), pMeno(q, n)); } },
    quota(a, b, mm) { t.metti(detQuota(f(a), f(b), mm, l)); },
    freccia(a, b) { const u = detVerso(b, a), n = [-u[1], u[0]], k = detMm(1.6, l), q = pSomma(b, pPer(u, k)); t.linea(0.18, ...a, ...b); t.linea(0.18, ...pSomma(q, pPer(n, k * 0.35)), ...b, ...pMeno(q, pPer(n, k * 0.35))); },
    // il livello di un'acqua: la linea, il triangolo e due tratti sotto
    acqua(x1, x2, y, x = (x1 + x2) / 2) { const k = detMm(1.8, l); t.via(0.25, 'tratto-punto', x1, y, x2, y); t.chiusa(0.18, [x - k, y + k * 1.4], [x + k, y + k * 1.4], [x, y]); t.vista([x - k * 0.9, y - k * 0.5], [x + k * 0.9, y - k * 0.5]); t.vista([x - k * 0.45, y - k], [x + k * 0.45, y - k]); },
    tubo(x, y, r) { const [a, b] = f([x, y]); t.foro(x, y, r); t.metti(nodTubo(a, b, r)); },
    foro(x, y, r) { const c = f([x, y]); t.segni.splice(0, t.segni.length, ...t.segni.flatMap(o => (o.tipo === 'tratteggio' && poligonoContiene(o.contorno, c) ? nodForo([o], ...c, r) : [o]))); },
    // buco(x1, y1, ...): toglie quel contorno dalle campiture che ci stanno intorno; sopra: un pezzo messo dentro un altro
    buco(...c) { const q = fila(c), m = q.reduce((a, p) => pSomma(a, pPer(p, 1 / q.length)), [0, 0]); t.segni.splice(0, t.segni.length, ...t.segni.map(o => (o.tipo === 'tratteggio' && o.motivo !== 'pieno' && poligonoContiene(o.contorno, m) ? { ...o, isole: [...(o.isole || []), { punti: q }] } : o))); },
    sopra(materiale, g, ...c) { t.buco(...c); if (materiale) t.poli(materiale, g, ...c); else t.metti({ tipo: 'polilinea', chiusa: true, punti: fila(c), penna: 0.18 }); },
    // un profilo d'acciaio a doppio T con il centro in c; steso: l'anima orizzontale
    doppioT([x, y], h, b, { steso = false, anima = h * 0.045, ala = h * 0.075 } = {}) {
      const a = Math.max(anima, detMm(0.35, l)) / 2, k = Math.max(ala, detMm(0.4, l)), H = h / 2, B = b / 2, p = [-B, -H, B, -H, B, -H + k, a, -H + k, a, H - k, B, H - k, B, H, -B, H, -B, H - k, -a, H - k, -a, -H + k, -B, -H + k];
      t.pieno(...libCoppie(p).map(([u, v]) => (steso ? [x + v, y + u] : [x + u, y + v])));
    },
    // una scritta a un'altra altezza o allineata; solo fino a 1:20
    dice(testo, pos, all = 'centro') { if (l <= 20) t.metti({ tipo: 'testo', pos: f(pos), testo, altezza: detMm(DET_TESTO, l), altezzaCarta: DET_TESTO, angolo: 0, all }); }
  });
}
// ntetCaso(i): un numero fra 0 e 1, sempre lo stesso per lo stesso i: le pietre irregolari sono irregolari, ma uguali a ogni disegno
const ntetCaso = i => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
// ntetSassi(t, sx(y), dx(y), y1, y2, { alta, file, giunto }): un muro di pietre irregolari a corsi, fra due facce che possono essere inclinate
function ntetSassi(t, sx, dx, y1, y2, { alta = 0.2, larga = 0.3, giunto = 0.012, materiale = 'PIETRA', seme = 1 } = {}) {
  const n = Math.max(1, Math.round((y2 - y1) / alta)), quote = Array.from({ length: n + 1 }, (_, i) => y1 + (y2 - y1) * (i + (i && i < n ? (ntetCaso(seme + i) - 0.5) * 0.35 : 0)) / n);
  for (let i = 0; i < n; i++) {
    const a = quote[i] + (i ? giunto / 2 : 0), b = quote[i + 1] - (i < n - 1 ? giunto / 2 : 0), w = dx(a) - sx(a), k = Math.max(1, Math.round(w / larga) + (i % 2 && w / larga > 1.3 ? 1 : 0)), tagli = Array.from({ length: k + 1 }, (_, j) => (j + (j && j < k ? (ntetCaso(seme + i * 7 + j) - 0.5) * 0.4 : 0)) / k);
    for (let j = 0; j < k; j++) {
      const x = (y, u, lato) => sx(y) + (dx(y) - sx(y)) * u + (lato < 0 ? (j ? giunto / 2 : 0) : (j < k - 1 ? -giunto / 2 : 0)), s = Math.min((b - a) * 0.22, 0.03), p = tagli[j], q = tagli[j + 1];
      t.pezzo(materiale, [[x(a, p, -1) + s, a], [x(a, q, 1) - s * 0.6, a], [x(a + s, q, 1), a + s], [x(b - s, q, 1), b - s * 0.7], [x(b, q, 1) - s, b], [x(b, p, -1) + s * 0.8, b], [x(b - s, p, -1), b - s], [x(a + s, p, -1), a + s * 0.8]]);
    }
  }
}
// una linea morbida per i punti dati, coordinate in fila
const ntetMorbida = (...c) => libMorbida(libCoppie(c), false).flat();
// ntetErba(t, x1, x2, y): ciuffi d'erba sul terreno, dove c'è posto per vederli
function ntetErba(t, x1, x2, y, { alta = 0.05, passo = 0.035 } = {}) {
  if (passo * 1000 / t.l < 0.9) passo = 0.9 * t.l / 1000;
  const qui = typeof y === 'function' ? y : () => y;
  for (let x = x1 + passo / 2, i = 0; x < x2; x += passo, i++) { const h = alta * (0.6 + 0.5 * ntetCaso(i + 5)); for (const d of [-0.35, 0, 0.3]) t.linea(0.13, x, qui(x), x + d * h * (0.7 + 0.5 * ntetCaso(i)), qui(x) + h * (d ? 0.8 : 1)); }
}

// ---------- scavi e sostegni ----------
// la struttura da costruire dentro lo scavo: fondazione e muro con i casseri; x è il filo esterno della fondazione, y il fondo
function ntetNuovo(t, x, y, alto) {
  t.taglio([x + 0.15, alto], [x + 0.45, alto]);
  t.rett('CLS', x - 0.1, y - 0.08, x + 0.7, y); t.rett('CLS-ARMATO', x, y, x + 0.6, y + 0.3); t.pezzo('CLS-ARMATO', [[x + 0.15, y + 0.3], [x + 0.45, y + 0.3], [x + 0.45, alto], [x + 0.15, alto]], 0, { senza: [0] });
  for (const a of [x + 0.12, x + 0.45]) t.rett('LEGNO-LUNGO', a, y + 0.3, a + 0.03, alto - 0.12, 90);
}
function ntetScarpata(t, n, l, { banca = false } = {}) {
  const g = 60, tg = Math.tan(disRad(g)), passi = banca ? [3, 3] : [2.5], H = passi.reduce((a, b) => a + b), y0 = -H, xf = 0, piede = xf - 0.5, via = [[piede, y0]];
  passi.forEach((h, i) => { const [x, y] = via[via.length - 1]; if (i) via.push([x - 1.5, y]); via.push([via[via.length - 1][0] - h / tg, y + h]); });
  const [cx] = via[via.length - 1], sx = cx - 1.9, dx = xf + (banca ? 1.6 : 1.3), sotto = y0 - 0.45;
  t.terra('TERRENO', sx, sotto, dx, sotto, dx, y0, ...via.flat(), sx, 0);
  t.suolo(dx, y0, ...via.flat(), sx, 0);
  t.terra('RIPORTO', sx, 0, cx - 0.6, 0, cx - 1.0, 0.42, cx - 1.35, 0.55, sx, 0.5); t.linea(0.35, cx - 0.6, 0, cx - 1.0, 0.42, cx - 1.35, 0.55, sx, 0.5);
  t.telo('GUAINA', [cx - 0.35, 0.03], [cx - 0.02, 0.03], ...via.slice(0, -1).reverse().map(([x, y], i, a) => [x - 0.03, y + (i === a.length - 1 ? 0.04 : 0.03)]));
  ntetNuovo(t, xf, y0, y0 + 1.6);
  const r = 0.55, arco = libCurva(piede, y0, r, r, 180, 180 - g, 10); t.metti({ tipo: 'polilinea', chiusa: false, punti: arco, penna: 0.13 }); t.linea(0.13, piede, y0, piede - 0.8, y0);
  t.dice(g + '°', [piede - 0.33, y0 + 0.13]);
  t.quota([piede, y0 + 0.3], [xf, y0 + 0.3], 6); t.quota([cx, 0], [cx - 0.6, 0], -5);
  if (banca) { t.quota([via[2][0], -3], [via[1][0], -3], 5); t.quota([dx - 0.25, y0], [dx - 0.25, -3], 0); t.quota([dx - 0.25, -3], [dx - 0.25, 0], 0); t.via(0.13, 'tratteggiata', via[1][0], -3, dx, -3); t.via(0.13, 'tratteggiata', cx, 0, dx, 0); t.nota('dx', ['Banca larga almeno 1,50 m,', 'che ferma ciò che frana'], [via[1][0] - 0.4, -3]); }
  else { t.quota([dx - 0.25, y0], [dx - 0.25, 0], 0); t.via(0.13, 'tratteggiata', cx, 0, dx, 0); }
  t.nota('sx', ['Terra di scavo, lontana', 'dal ciglio almeno 0,60 m'], [cx - 1.3, 0.25]); t.nota('sx', 'Telo contro la pioggia', [cx + 0.2, -0.2 * tg + 0.03], true);
  t.nota('sx', ['Scarpa: fino a 45° terreni sciolti,', '60° terreni coesivi, 80° roccia'], [piede - 0.45 * 1, y0 + 0.31]); t.nota('dx', 'Cassero', [xf + 0.465, y0 + 1]); t.nota('sx', 'Spazio di lavoro, almeno 0,50 m', [piede + 0.25, y0]);
}
function ntetPalancole(t) {
  const H = 3.2, giu = -4.9, dx = 1.7, sx = -4.1, a = -18, testa = [-0.1, -0.9], u = [-Math.cos(disRad(a)), Math.sin(disRad(a))], su = d => pSomma(testa, pPer(u, d));
  t.terra('TERRENO', sx, giu - 0.3, dx, giu - 0.3, dx, -H, 0.2, -H, 0.2, giu, 0, giu, 0, 0, sx, 0); t.suolo(sx, 0, -0.01, 0); t.suolo(0.21, -H, dx, -H);
  t.ferro(0.012, [0.006, 0.1], [0.006, giu]); t.linea(0.18, 0.2, 0.1, 0.2, giu); t.linea(0.18, 0.1, 0.1, 0.1, giu); t.linea(0.18, 0, 0.1, 0.2, 0.1); t.linea(0.18, 0, giu, 0.2, giu);
  // tirante: barra nella parte libera, bulbo iniettato in fondo
  const b = su(2.1), c = su(3.9), n = [u[1] * 0.09, -u[0] * 0.09];
  t.sopra('CLS', 0, ...pSomma(b, n), ...pSomma(c, n), ...pMeno(c, n), ...pMeno(b, n)); t.ferro(0.03, su(-0.5), c);
  // trave di ripartizione: due profili a C e la piastra
  for (const d of [-0.16, 0.16]) { const y = -0.775 + d, v = Math.sign(d); t.pieno([0.2, y - 0.09 * v], [0.36, y - 0.09 * v], [0.36, y - 0.075 * v], [0.215, y - 0.075 * v], [0.215, y + 0.075 * v], [0.36, y + 0.075 * v], [0.36, y + 0.09 * v], [0.2, y + 0.09 * v]); }
  t.pieno([0.37, -0.9], [0.41, -0.9], [0.41, -0.6], [0.37, -0.6]);
  t.quota([1.2, -H], [1.2, 0], 0); t.via(0.13, 'tratteggiata', 0.2, 0, dx, 0);
  t.nota('sx', 'Tirante, parte libera', su(1.2)); t.nota('sx', 'Tirante, bulbo iniettato', su(2.6)); t.nota('dx', 'Trave di ripartizione', [0.36, -0.54]); t.nota('dx', ['Palancole di acciaio', 'infisse una nell\'altra'], [0.1, -2.2]); t.nota('dx', 'Parte infissa sotto il fondo', [0.1, -4.2]); t.nota('dx', 'Fondo dello scavo', [1, -H], true);
}
function ntetBerlinese(t) {
  const passo = 1.5, sx = -0.55, dx = 2 * passo + 0.55, h = 0.24, tav = 0.08, x = i => i * passo;
  for (const i of [0, 1, 2]) t.doppioT([x(i), 0], h, 0.24);
  // tavole infilate fra le ali, contro l'ala verso il terreno; zeppe dall'altra parte
  const ala = h / 2 - 0.02, tratti = [[sx, x(0) - 0.02], [x(0) + 0.02, x(1) - 0.02], [x(1) + 0.02, x(2) - 0.02], [x(2) + 0.02, dx]];
  t.taglio([sx, -0.2], [sx, 0.75]); t.taglio([dx, -0.2], [dx, 0.75]);
  for (const [a, b] of tratti) { const s = a === sx ? a : a + 0.01, d = b === dx ? b : b - 0.01; t.rett('LEGNO-LUNGO', s, ala - tav, d, ala, 0); for (const [z, v, c] of [[s, 1, a !== sx], [d, -1, b !== dx]]) if (c) t.poli('LEGNO-TESTA', 0, z + v * 0.02, ala - tav, z + v * 0.02, -ala + 0.005, z + v * 0.06, -ala + 0.005, z + v * 0.085, ala - tav); }
  t.terra('TERRENO', sx, ala, ...[0, 1, 2].flatMap(i => [x(i) - 0.12, ala, x(i) - 0.12, h / 2, x(i) + 0.12, h / 2, x(i) + 0.12, ala]), dx, ala, dx, 0.75, sx, 0.75);
  t.quota([x(0), -0.12], [x(1), -0.12], -8); t.quota([x(1), -0.12], [x(2), -0.12], -8);
  t.nota('sx', 'Terreno', [sx + 0.2, 0.5]); t.nota('dx', ['Tavole o travi di legno,', 'infilate mentre si scava'], [x(1) + 0.9, ala - tav / 2]); t.nota('dx', 'Zeppa', [x(2) - 0.07, 0], true); t.nota('sx', ['Profili di acciaio infissi', 'prima dello scavo'], [x(0), -0.05]); t.dice('Scavo', [passo / 2, -0.17]);
}
function ntetTrincea(t) {
  const w = 1, H = 2.2, s = 0.05, q = 0.12, sx = -1.1, dx = w + 1.1, sotto = -H - 0.55, in1 = s, in2 = w - s;
  t.terra('TERRENO', sx, sotto, dx, sotto, dx, 0, w, 0, w, -H - 0.3, w - s, -H - 0.3, w - s, -H, s, -H, s, -H - 0.3, 0, -H - 0.3, 0, 0, sx, 0); t.suolo(sx, 0, 0, 0); t.suolo(w, 0, dx, 0);
  t.terra('SABBIA', s, -H, w - s, -H, w - s, -H + 0.45, s, -H + 0.45); t.linea(0.25, s, -H + 0.45, w - s, -H + 0.45); t.suolo(0, -H, w, -H);
  for (const x of [0, w - s]) t.rett('LEGNO-LUNGO', x, -H - 0.3, x + s, 0.1, 90);
  for (const y of [-0.45, -1.35]) { t.rett('LEGNO-TESTA', in1, y - q / 2, in1 + q, y + q / 2); t.rett('LEGNO-TESTA', in2 - q, y - q / 2, in2, y + q / 2); t.rett('LEGNO-LUNGO', in1 + q, y - 0.05, in2 - q, y + 0.05); }
  t.tubo(w / 2, -H + 0.22, 0.1);
  t.quota([0, 0.1], [w, 0.1], 5); t.quota([w + 0.45, -H], [w + 0.45, 0], 0); t.quota([w + 0.45, -H - 0.3], [w + 0.45, -H], 0);
  t.nota('sx', 'Tavole verticali, oltre il ciglio', [s / 2, -0.15]); t.nota('sx', 'Trave orizzontale', [in1 + q / 2, -0.45]); t.nota('sx', 'Puntello', [w / 2 - 0.1, -1.35]); t.nota('sx', 'Tubo su letto di sabbia', [w / 2 - 0.1, -H + 0.22]); t.nota('sx', ['Tavole infisse almeno', '0,30 m sotto il fondo'], [s / 2, -H - 0.2]);
}
function ntetSottomurazione(t) {
  const B = 0.5, basso = -1.7, scavo = -1.2, sx = -3.3, dx = 1.6, sotto = basso - 0.95, alto = 1.25, cant = 0.4, banca = 0.5, xs = -0.06;
  t.taglio([0.06, alto], [B - 0.06, alto]); t.taglio([dx, cant], [dx, cant - 0.1]);
  // terreno: fuori fino al fondo dello scavo, dentro sotto il pavimento della cantina
  t.terra('TERRENO', sx, sotto, dx, sotto, dx, cant - 0.1, B - 0.06, cant - 0.1, B - 0.06, 0.25, B, 0.25, B, basso, 0, basso, 0, scavo, sx, scavo); t.suolo(sx, scavo, 0, scavo);
  t.via(0.25, 'tratteggiata', sx, 1, -2.35, 1, -2, banca, 0, banca);
  t.pezzo('MATTONI-PIENI', [[0.06, 0.25], [B - 0.06, 0.25], [B - 0.06, alto], [0.06, alto]]); t.rett('CLS', 0, 0, B, 0.25); t.pezzo('CLS', [[B - 0.06, cant - 0.1], [dx, cant - 0.1], [dx, cant], [B - 0.06, cant]]);
  t.rett('CLS-ARMATO', 0, basso, B, -0.05); t.rett('MALTA', 0, -0.05, B, 0);
  t.via(0.25, 'tratto-due-punti', xs, alto, xs, scavo - 0.35); t.via(0.25, 'tratto-due-punti', xs, scavo - 0.35, -0.9, scavo - 0.35); t.via(0.25, 'tratto-due-punti', -0.36, alto, -0.36, scavo); t.acqua(sx, dx, sotto + 0.25, sx + 0.7);
  t.quota([-2, banca], [0, banca], 4); t.quota([-1.2, 0], [-1.2, banca], 0); t.via(0.13, 'tratteggiata', -1.35, 0, 0, 0); t.quota([0.9, basso], [0.9, scavo], 0); t.via(0.13, 'tratteggiata', 0, scavo, 1.05, scavo); t.via(0.13, 'tratteggiata', B, basso, 1.05, basso);
  t.nota('sx', 'Nuovo edificio', [-0.36, 0.95], true); t.nota('sx', ['Primo scavo: resta una banca alta', 'almeno 0,50 m e larga 2,00 m'], [-1.9, banca]); t.nota('sx', 'Scavo finale, dopo la sottomurazione', [-2.4, scavo]); t.nota('sx', 'Falda', [sx + 0.45, sotto + 0.25], true);
  t.nota('dx', 'Edificio esistente', [B - 0.15, 0.85]); t.nota('dx', 'Pavimento della cantina', [1.2, cant - 0.05], true); t.nota('dx', 'Fondazione esistente', [B - 0.1, 0.12]); t.nota('dx', 'Giunto riempito a forza con malta', [B - 0.1, -0.025]); t.nota('dx', 'Sottomurazione a tratti', [B - 0.1, -0.7]);
}
function ntetSottoFasi(t) {
  const b = 1.25, ordine = [1, 3, 2, 4, 1], W = b * ordine.length, H = 1.6;
  t.taglio([0, -H], [0, 0.95]); t.taglio([W, -H], [W, 0.95]); t.taglio([0, 0.95], [W, 0.95]);
  t.terra('TERRENO', 0, -H - 0.35, W, -H - 0.35, W, -H, 0, -H);
  t.rett('MATTONI-PIENI', 0, 0.3, W, 0.95); t.rett('CLS', 0, 0, W, 0.3);
  ordine.forEach((k, i) => { if (k === 1) t.rett('CLS-ARMATO', i * b, -H, (i + 1) * b, 0); else { t.terra('TERRENO', i * b, -H, (i + 1) * b, -H, (i + 1) * b, 0, i * b, 0); } t.metti({ ...libC(i * b + b / 2, -H / 2, 0.17), penna: 0.25 }); t.foro(i * b + b / 2, -H / 2, 0.17); t.dice(String(k), [i * b + b / 2, -H / 2 - detMm(0.9, t.l)]); });
  for (let i = 1; i < ordine.length; i++) t.via(0.35, 'tratteggiata', i * b, -H, i * b, 0);
  t.suolo(0, -H, W, -H); t.quota([0, -H], [b, -H], -6); t.quota([b, -H], [4 * b, -H], -6);
  t.nota('sx', 'Muro esistente', [0.5, 0.65]); t.nota('sx', 'Fondazione esistente', [0.3, 0.15]); t.nota('sx', ['Tratti di prima fase, larghi', 'al massimo 1,25 m'], [0.3, -0.5]); t.nota('dx', ['I tratti 2, 3 e 4 si scavano quando', 'i primi portano: fra due scavi aperti', 'insieme, tre larghezze'], [3.3 * b, -0.35]); t.nota('dx', 'Nuova quota di posa', [W - 0.3, -H]);
}
// ---------- muri di sostegno ----------
function ntetMensola(t) {
  const H = 2.4, sotto = -1.1, top = H, b = 0.3, piede = 0.45, tallone = 1.35, s1 = 0.25, xb = b + tallone, sx = -1.1, dx = 2.9, base = sotto + 0.35, x = y => (y - base) / (top - base) * (b - s1);
  t.terra('TERRENO', sx, sotto - 0.4, dx, sotto - 0.4, dx, 2.2, 2.55, 2.2, xb + 0.15, sotto, -piede - 0.1, sotto, -piede - 0.1, 0, sx, 0); t.terra('RIPORTO', -piede - 0.1, base, 0, base, 0, 0, -piede - 0.1, 0);
  t.terra('RIPORTO', b + 0.3, base, xb, base, xb, sotto, xb + 0.15, sotto, 2.55, 2.2, b + 0.3, 2.2); t.terra('GHIAIA', b, base, b + 0.3, base, b + 0.3, 2.0, b, 2.0); t.terra('TERRA-COLTIVO', b, 2.0, b + 0.3, 2.0, b + 0.3, 2.2, b, 2.2);
  t.telo('FILTRO', [b, 2.0], [b + 0.3, 2.0], [b + 0.3, base]); t.rett('CLS', -piede - 0.1, sotto - 0.1, xb + 0.1, sotto);
  t.pezzo('CLS-ARMATO', [[-piede, sotto], [xb, sotto], [xb, base], [b, base], [b, top], [b - s1, top], [0, base], [-piede, base]]); t.linea(0.18, 0, base, b, base);
  t.suolo(sx, 0, x(0), 0); t.suolo(b, 2.2, dx, 2.2); ntetErba(t, b + 0.05, dx, 2.2); t.telo('GUAINA', [b + 0.01, 2.15], [b + 0.01, base]); t.tubo(b + 0.15, base + 0.12, 0.08);
  t.sopra(null, 0, x(0.12) - 0.05, 0.1, b, 0.17, b, 0.21, x(0.12) - 0.05, 0.14);
  t.quota([-0.75, 0], [-0.75, 2.2], 0); t.quota([-piede, sotto - 0.1], [xb, sotto - 0.1], -5);
  t.nota('sx', 'Parete, più sottile in alto', [0.17, 1.9]); t.nota('sx', 'Foro di scarico', [0.02, 0.14]); t.nota('sx', 'Suola, sotto la quota del gelo', [-0.25, sotto + 0.17]); t.nota('sx', 'Calcestruzzo magro', [-0.3, sotto - 0.05], true);
  t.nota('dx', 'Guaina o pittura bituminosa', [b + 0.01, 1.7]); t.nota('dx', 'Ghiaia drenante, con telo filtrante', [b + 0.17, 1.2]); t.nota('dx', 'Riporto', [1.3, 0.6], true); t.nota('dx', 'Tubo drenante', [b + 0.19, base + 0.12]); t.nota('dx', ['Tallone: la terra che ci sta', 'sopra tiene fermo il muro'], [1.3, sotto + 0.17]);
}
function ntetGravita(t) {
  const H = 1.9, sotto = -0.8, b = 1, top = 0.4, sx = -0.9, dx = 2.3, x = y => (y - sotto) / (H - sotto) * (b - top) * 0.25, xr = y => b - (y - sotto) / (H - sotto) * (b - top) * 0.75, pend = [1.95, 1.75];
  t.terra('TERRENO', sx, sotto - 0.35, dx, sotto - 0.35, dx, 1.75, pend[0], pend[1], b + 0.1, sotto, 0, sotto, x(0), 0, sx, 0);
  t.terra('RIPORTO', b, sotto, b + 0.1, sotto, ...pend, 1.1, 1.75, 1.1, 0.25, xr(0) + 0.3, 0.1, b, -0.1); t.terra('GHIAIA', xr(0) - 0.02, 0, b, -0.1, 1.1, 0.25, 1.1, 1.55, xr(1.55), 1.55, xr(0.1), 0.1); t.telo('FILTRO', [xr(1.55), 1.55], [1.1, 1.55], [1.1, 0.25], [b + 0.05, -0.08], [b - 0.08, -0.08]); t.terra('TERRA-COLTIVO', xr(1.55), 1.55, 1.1, 1.55, 1.1, 1.75, xr(1.75), 1.75);
  t.pezzo('CLS', [[0, sotto], [b, sotto], [xr(H), H], [x(H), H]]); t.suolo(sx, 0, x(0), 0); t.suolo(xr(1.75), 1.75, dx, 1.75); ntetErba(t, xr(1.75) + 0.05, dx, 1.75);
  t.sopra(null, 0, x(0.1) - 0.05, 0.05, xr(0.15), 0.12, xr(0.18), 0.17, x(0.12) - 0.05, 0.1);
  t.quota([-0.55, 0], [-0.55, 1.75], 0); t.quota([0, sotto], [b, sotto], -5);
  t.nota('sx', 'Sommità in pendenza o coperta', [x(H) + 0.1, H], true); t.nota('sx', 'Calcestruzzo o muratura di pietra', [0.5, 1.1]); t.nota('sx', 'Foro di scarico, ogni 2,00-3,00 m', [x(0.1) - 0.03, 0.08]); t.nota('sx', 'Base sotto la quota del gelo', [0.2, sotto + 0.15]);
  t.nota('dx', 'Ghiaia drenante, con telo filtrante', [1, 1.0]); t.nota('dx', 'Ghiaia argillosa o riporto', [1.3, 0.9], true); t.nota('dx', 'Il peso del muro regge la spinta', [0.75, 0.2]);
}
function ntetSecco(t) {
  const H = 2, sotto = -0.6, sx = -0.9, dx = 1.9, a = y => 0.06 + Math.max(0, y) * 0.09, b = y => 0.66 - Math.max(0, y) * 0.04;
  t.terra('TERRENO', sx, sotto - 0.3, dx, sotto - 0.3, dx, H - 0.04, 1.7, H - 0.04, 1.05, sotto, -0.08, sotto, -0.08, 0, sx, 0);
  t.terra('GHIAIA', b(0), 0, 0.72, 0, 0.72, sotto, 1.05, sotto, 1.05, 0, 1.0, H - 0.25, b(H - 0.25), H - 0.25); t.terra('RIPORTO', 1.05, sotto, 1.7, H - 0.04, 1.0, H - 0.04, 1.0, H - 0.25, 1.05, 0); t.terra('TERRA-COLTIVO', b(H), H - 0.25, 1.0, H - 0.25, 1.0, H - 0.04, b(H), H - 0.04); t.telo('FILTRO', [b(H), H - 0.25], [1.0, H - 0.25], [1.05, 0], [1.05, sotto]);
  t.rett('CLS', -0.08, sotto, 0.72, 0); t.suolo(sx, 0, -0.08, 0); ntetSassi(t, a, b, 0.0, H, { alta: 0.19, larga: 0.28 }); t.suolo(b(H), H - 0.04, dx, H - 0.04); ntetErba(t, b(H) + 0.05, dx, H - 0.04); t.tubo(0.88, sotto + 0.12, 0.08);
  t.quota([-0.45, 0], [-0.45, H], 0);
  t.nota('sx', 'Pietre in chiave, che passano il muro', [0.4, H - 0.1]); t.nota('sx', 'Pietre a secco, a corsi', [0.2, 1.25]); t.nota('sx', ['Faccia inclinata di 7-8 cm', 'ogni metro'], [a(0.55), 0.55]); t.nota('sx', 'Fondazione sotto la quota del gelo', [0.2, sotto + 0.25]);
  t.nota('dx', 'Ghiaia con telo filtrante', [0.9, 1.3]); t.nota('dx', 'Tubo drenante', [0.92, sotto + 0.12]);
}
function ntetElementoL(t) {
  const H = 1.25, s = 0.12, L = 0.8, int = -0.3, sx = -0.75, dx = 1.75, letto = int - 0.05 - 0.15, fondo = letto - 0.25, zo = int;
  t.terra('TERRENO', sx, fondo - 0.25, dx, fondo - 0.25, dx, H - 0.1, 1.55, H - 0.1, L + 0.15, fondo, -0.15, fondo, -0.15, 0, sx, 0);
  t.terra('RIPORTO', 0.32, zo + 0.1, L + 0.03, zo + 0.1, L + 0.03, zo - 0.02, L + 0.15, letto, L + 0.15, fondo, 1.55, H - 0.1, 0.32, H - 0.1); t.terra('GHIAIA', s, zo + s, 0.32, zo + s, 0.32, H - 0.3, s, H - 0.3); t.terra('TERRA-COLTIVO', s, H - 0.3, 0.32, H - 0.3, 0.32, H - 0.1, s, H - 0.1); t.telo('FILTRO', [s, H - 0.3], [0.32, H - 0.3], [0.32, zo + s + 0.02]);
  t.rett('GHIAIA', -0.15, fondo, L + 0.15, letto); t.rett('CLS', -0.1, letto, L + 0.1, zo - 0.03); t.rett('MALTA', 0, zo - 0.03, L, zo);
  t.pezzo('CLS-ARMATO', [[0, zo], [L, zo], [L, zo + 0.1], [s + 0.1, zo + s], [s, zo + s + 0.1], [s, H], [0, H]]); t.terra('RIPORTO', -0.15, letto, -0.1, letto, -0.1, zo - 0.03, 0, zo, 0, 0, -0.15, 0); t.suolo(sx, 0, 0, 0); t.suolo(s, H - 0.1, dx, H - 0.1); ntetErba(t, s + 0.03, dx, H - 0.1);
  t.tubo(L + 0.16, letto + 0.1, 0.06);
  t.quota([-0.4, 0], [-0.4, H], 0); t.quota([-0.4, zo], [-0.4, 0], 0);
  t.nota('sx', 'Elemento prefabbricato a L', [s / 2, 0.85]); t.nota('sx', 'Interrato circa 30,00 cm', [0.02, -0.15]); t.nota('sx', 'Calcestruzzo di posa', [-0.02, letto + 0.07]); t.nota('sx', 'Strato contro il gelo', [0.1, fondo + 0.1]);
  t.nota('dx', 'Ghiaia con telo filtrante', [0.25, 0.7]); t.nota('dx', 'Giunti coperti da dietro', [s, 0.3], true); t.nota('dx', 'Tubo drenante', [L + 0.19, letto + 0.1]);
}
const NTET_VERIFICARE = { stato: 'verificare', nota: NTET_FERRI + '. ' + NTET_PARTE };
const NTET_NODI_SCAVI = [
  ntetNodo('NODO-SCAVO-SCARPATA', 'Scavo a scarpata', [5.15, 3.45], {}, ntetScarpata, { ...NTET_VERIFICARE, fonte: ['neufert', 67], parole: 'sbancamento scarpa terreno cantiere' }),
  ntetNodo('NODO-SCAVO-BANCA', 'Scavo profondo con banca intermedia', [8.95, 6.95], {}, (t, n, l) => ntetScarpata(t, n, l, { banca: true }), { ...NTET_VERIFICARE, fonte: ['neufert', 67], parole: 'sbancamento gradone berma cantiere' }),
  ntetNodo('NODO-SCAVO-PALANCOLE', 'Scavo con palancole e tiranti', [5.8, 5.25], {}, ntetPalancole, { ...NTET_VERIFICARE, fonte: ['neufert', 67], parole: 'sostegno paratia ancoraggio' }),
  ntetNodo('NODO-SCAVO-BERLINESE', 'Parete berlinese, in pianta', [4.25, 1.15], {}, ntetBerlinese, { ...NTET_VERIFICARE, nota: NTET_PIANTA + '. ' + NTET_VERIFICARE.nota, fonte: ['neufert', 67], parole: 'sostegno paratia profili legno scavo' }),
  ntetNodo('NODO-SCAVO-TRINCEA', 'Trincea puntellata per un tubo', [3.2, 2.8], {}, ntetTrincea, { ...NTET_VERIFICARE, fonte: [['neufert', 67], ['neufert', 68]], parole: 'sbadacchi fognatura scavo armatura' }),
  ntetNodo('NODO-SOTTOMURAZIONE', 'Sottomurazione di un edificio vicino', [5, 3.95], {}, ntetSottomurazione, { ...NTET_VERIFICARE, fonte: ['neufert', 68], parole: 'scavo fondazione esistente consolidamento' }),
  ntetNodo('NODO-SOTTOMURAZIONE-FASI', 'Sottomurazione, ordine dei tratti', [6.45, 2.95], {}, ntetSottoFasi, { ...NTET_VERIFICARE, nota: 'Sezione lungo il muro. ' + NTET_VERIFICARE.nota, fonte: ['neufert', 68], parole: 'scavo campioni cantieri fondazione esistente' }),
  ntetNodo('NODO-SOSTEGNO-MENSOLA', 'Muro di sostegno a mensola', [4, 3.85], {}, ntetMensola, { ...NTET_VERIFICARE, fonte: ['neufert', 70], parole: 'controterra contenimento giardino drenaggio' }),
  ntetNodo('NODO-SOSTEGNO-GRAVITA', 'Muro di sostegno a gravità', [3.2, 3], {}, ntetGravita, { ...NTET_VERIFICARE, fonte: [['neufert', 70], ['neufert', 431]], parole: 'controterra contenimento giardino drenaggio' }),
  ntetNodo('NODO-SOSTEGNO-SECCO', 'Muro di sostegno a secco', [2.8, 2.85], {}, ntetSecco, { ...NTET_VERIFICARE, fonte: ['neufert', 431], parole: 'pietra contenimento terrazzamento giardino' }),
  ntetNodo('NODO-SOSTEGNO-PREFABBRICATO', 'Muro di sostegno a elementi a L', [2.5, 2.2], {}, ntetElementoL, { ...NTET_VERIFICARE, fonte: ['neufert', 431], parole: 'contenimento giardino prefabbricato angolare' })
];
// ---------- contro terra e umidità ----------
function ntetBocca(t, n, l) {
  const m = naltMuro(n.cantina.strati), { porta, iso } = m, alto = 0.42, basso = -1.5, top = -0.35, giu = -0.95, sx = -1.3, xi = -0.51, xe = xi - 0.115, fondo = giu - 0.1, sol = fondo - 0.04, h = 0.08, xs = xe - 0.05, xf = -0.27, dren = m.est[0], fuori = m.est.filter(s => s !== dren);
  t.taglio([0, alto], [m.s, alto]); t.taglio([0, basso], [m.s, basso]);
  t.terra('RIPORTO', sx, basso, 0, basso, 0, sol - h - 0.15, xs - 0.05, sol - h - 0.15, xs - 0.05, sol, xe - 0.015, sol, xe - 0.015, 0, sx, 0); t.terra('GHIAIA', xs - 0.05, sol - h - 0.15, 0, sol - h - 0.15, 0, sol - h, xs - 0.05, sol - h); t.suolo(sx, 0, xe - 0.015, 0);
  for (const [a, b] of [[basso, giu], [top, alto]]) { t.inpiedi(a === top ? [...fuori, ...m.mezzo, porta, iso].filter(s => s.spessore > 0) : [...m.est, iso, ...m.mezzo, porta].filter(s => s.spessore > 0), a, b); t.inpiedi(m.int, a, b); }
  t.telo('GUAINA', [porta.da, basso], [porta.da, giu], [porta.da + 0.05, giu]); t.telo('GUAINA', [porta.da + 0.05, top], [porta.da, top], [porta.da, alto]);
  t.rett('INTONACO', -0.01, 0.03, iso.da, alto, 90); t.rett('INTONACO', -0.01, top - 0.01, porta.da, top); 
  // il pozzetto: soletta, muretto di mattoni intonacato, massetto in pendenza, scarico
  t.poli('CLS-ARMATO', 0, xs, sol - h, -0.015, sol - h, -0.015, sol, xs, sol); t.rett('PUR', -0.015, sol - h, 0, fondo + 0.04);
  for (let y = sol; y < -0.16; y += 0.065) { const su = Math.min(y + 0.065, -0.15); if (su - y > 0.02) t.rett('MATTONI-PIENI', xe, y, xi, su); }
  t.rett('INTONACO', xe - 0.015, sol, xe, -0.15, 90); t.rett('INTONACO', xi, sol, xi + 0.02, -0.15, 90); t.telo('GUAINA', [xe - 0.017, -0.12], [xe - 0.017, sol], [xs - 0.005, sol], [xs - 0.005, sol - h]);
  t.pezzo('CLS', [[xe - 0.015, -0.15], [xi + 0.02, -0.15], [xi + 0.02, -0.03], [xi - 0.015, -0.03], [xi - 0.015, 0.005], [xe + 0.03, 0.03], [xe - 0.015, -0.01]]);
  t.poli('MASSETTO', 0, xi + 0.02, sol, xf - 0.05, sol, xf - 0.05, sol + 0.015, xi + 0.02, fondo + 0.01); t.poli('MASSETTO', 0, xf + 0.05, sol, -0.015, sol, -0.015, fondo + 0.01, xf + 0.05, sol + 0.015);
  t.buco(xf - 0.05, sol - h, xf + 0.05, sol - h, xf + 0.05, sol, xf - 0.05, sol); for (const x of [-0.05, 0.05]) t.linea(0.35, xf + x, sol - h, xf + x, sol + 0.015);
  // griglia
  t.chiusa(0.35, [xi - 0.01, -0.03], [-0.015, -0.03], [-0.015, 0.0], [xi - 0.01, 0.0]); for (let x = xi + 0.02; x < -0.03; x += Math.max(0.033, detMm(1, l))) t.linea(0.18, x, -0.03, x, 0); t.nero(-0.012, -0.06, 0, -0.06, 0, 0.0, -0.012, 0);
  // finestra
  for (const g of [([x, y]) => [x + porta.da + 0.05, y + giu + 0.03], ([x, y]) => [x + porta.da + 0.05, top - y]]) naltInfisso(t.con(g), 0.3 - (g([0, 0])[1] < -0.5 ? 0.015 : 0.015), { basso: g([0, 0])[1] < -0.5 });
  t.pezzo('CLS', [[porta.da, giu], [porta.a, giu], [porta.a, giu - 0.04], [porta.a, giu], [porta.da + 0.19, giu + 0.03], [porta.da, giu + 0.03]]); t.linea(0.5, porta.da + 0.05, giu + 0.055, -0.03, giu + 0.03, -0.03, giu + 0.01); t.poli('PUR', 0, 0, giu, porta.da, giu, porta.da, giu + 0.03, 0, giu + 0.028);
  t.quota([xi, 0], [0, 0], 7); t.quota([xi + 0.1, giu], [xi + 0.1, top], 0);
  t.nota('sx', 'Griglia calpestabile, che non si sfila', [xi + 0.08, -0.015]); t.nota('sx', 'Cordolo con angolare di acciaio', [xe + 0.05, -0.08]); t.nota('sx', 'Muretto di mattoni intonacato', [xe + 0.06, -0.5]); t.nota('sx', 'Guaina', [xe - 0.017, -0.75], true); t.nota('sx', 'Massetto in pendenza', [xi + 0.06, sol + 0.02]); t.nota('sx', 'Soletta su ghiaia, staccata dal muro', [xs + 0.08, sol - 0.05]); t.nota('sx', 'Scarico, diametro 10,00 cm', [xf, sol - 0.06]);
  t.nota('dx', 'Muro di cantina', [(porta.da + porta.a) / 2, 0.2]); t.nota('dx', 'Finestra di cantina', [porta.da + 0.09, top - 0.08]); t.nota('dx', 'Davanzale 10,00 cm sopra il fondo', [porta.da + 0.03, giu + 0.045]);
}
function ntetVascaNera(t) {
  const g = 0, alto = 0.55, s = 0.25, cp = 0.12, xe = 0, xg = -0.02, pav = -2.2, plat = 0.3, su = pav - 0.06, giu = su - plat, sx = -1.0, dx = s + 0.95, mag = giu - 0.06, base = mag - 0.1, sotto = base - 0.25, r = 0.06;
  t.taglio([xe, alto], [s + 0.01, alto]); t.taglio([dx, pav], [dx, base]);
  t.terra('TERRENO', sx, sotto, dx, sotto, dx, base, xg - cp - 0.15, base, xg - cp - 0.15, giu, sx, giu); t.terra('RIPORTO', sx, giu, xg - cp - 0.15, giu, xg - cp - 0.15, mag, xg - cp, mag, xg - cp, g, sx, g); t.suolo(sx, g, xg - cp, g);
  t.rett('CLS', xg - cp - 0.15, base, dx, mag, 0); for (let y = mag; y < 0.3 - 0.01; y += 0.065) t.rett('MATTONI-PIENI', xg - cp, y, xg, Math.min(y + 0.065, 0.3));
  t.pezzo('CLS-ARMATO', [[xe, alto], [xe, giu + r], [xe + r, giu], [dx, giu], [dx, su], [s, su], [s, alto]]); t.rett('INTONACO', s, su, s + 0.01, alto, 90); t.rett('MASSETTO', s + 0.01, su, dx, pav);
  t.rett('MASSETTO', xg, mag, dx, giu - 0.02); t.poli('MASSETTO', 0, xg, giu - 0.02, xe + r, giu - 0.02, xg, giu + r);
  t.telo('GUAINA', [xe - 0.01, 0.3], [xe - 0.01, giu + r], [xe + r - 0.005, giu - 0.01], [dx, giu - 0.01]); t.linea(0.35, xg - cp - 0.02, 0.31, xe, 0.31 + 0.02, xe, 0.36); 
  const xm = s / 2; t.nero(xm - 0.003, su - 0.12, xm + 0.003, su - 0.12, xm + 0.003, su + 0.12, xm - 0.003, su + 0.12); t.vista([xe, su], [s, su]);
  t.acqua(sx, xg - cp, -0.5, sx + 0.25); t.quota([xg - cp - 0.25, g], [xg - cp - 0.25, 0.3], 0);
  t.nota('sx', 'Scossalina sulla testa della guaina', [xg - 0.06, 0.32]); t.nota('sx', ['Guaina fino a 30,00 cm', 'sopra il terreno'], [xe - 0.01, 0.12]); t.nota('sx', 'Falda, livello massimo', [sx + 0.42, -0.5]); t.nota('sx', 'Muro che regge e protegge la guaina', [xg - cp / 2, -1.2]); t.nota('sx', 'Guaina continua, anche sotto la platea', [xe - 0.01, -1.9]); t.nota('sx', 'Spigolo arrotondato', [xe + 0.02, giu + 0.01]); t.nota('sx', 'Calcestruzzo di base', [xg - 0.15, base + 0.05], true);
  t.nota('dx', 'Muro di calcestruzzo armato', [s - 0.06, -0.4]); t.nota('dx', 'Lamierino di tenuta nella ripresa', [xm, su + 0.06]); t.nota('dx', ['Platea: con il peso della casa', 'non si solleva'], [0.8, su - 0.13]); t.nota('dx', 'Strato di protezione', [0.95, mag + 0.02], true);
}
// un muro vecchio, di pietra o di mattoni: x da 0 a s, da basso ad alto, con gli intonaci
function ntetMuroVecchio(t, s, basso, alto, { pietra = true, int = [], est = [] } = {}) {
  if (pietra) { ntetSassi(t, () => 0, () => s, basso, alto, { alta: 0.17, larga: 0.27, giunto: 0.014, seme: 3 }); t.terra('MALTA', 0, basso, s, basso, s, alto, 0, alto); const malta = t.segni.pop(); t.segni.unshift({ ...malta, isole: t.segni.filter(o => o.tipo === 'tratteggio' && o.texture === mtrDi('PIETRA').texture).map(o => ({ punti: o.contorno })) }); t.linea(0.35, 0, basso, 0, alto); t.linea(0.35, s, basso, s, alto); }
  else t.rett('MATTONI-PIENI', 0, basso, s, alto);
  for (const [a, b, m = 'INTONACO'] of est) t.rett(m, -0.02, a, 0, b, 90); for (const [a, b, m = 'INTONACO'] of int) t.rett(m, s, a, s + 0.02, b, 90);
}
function ntetPavimentoVecchio(t, n) {
  const s = 0.5, g = -0.15, basso = -0.85, alto = 0.75, sx = -0.55, dx = s + 0.95, f = detPosti(n.pavimento.strati), aria = f.find(x => x.materiale === 'ARIA-VENTILATA'), sp = detSpesso(n.pavimento.strati), x0 = s + 0.02, gua = f.find(x => x.materiale === 'GUAINA'), iso = f.find(x => mtrDi(x.materiale).categoria === 'isolanti');
  t.taglio([0, alto], [s, alto]); t.taglio([0, basso], [s, basso]); t.taglio([dx, 0], [dx, -sp]);
  ntetMuroVecchio(t, s, basso, alto, { est: [[g + 0.05, alto]], int: [[0, alto]] });
  t.terra('TERRENO', sx, basso, 0, basso, 0, g, sx, g); t.terra('TERRENO', s, basso, dx, basso, dx, -sp, s, -sp); t.suolo(sx, g, 0, g);
  t.stesi(f.filter(x => x !== aria), [x0, dx]); if (aria) {
    const y1 = -aria.a, y2 = -aria.da, k = 0.5; for (let x = s + 0.06, i = 0; x < dx - 0.03; x += k, i++) { const d = Math.min(x + k, dx), q = v => Math.min(v, dx); t.linea(0.18, x, y1, q(x + 0.05), y1, ...libCurva(x + k / 2, y2 - 0.16, k / 2 - 0.05, 0.13, 180, 0, 8).filter(p => p[0] <= dx).flat(), ...(d < dx ? [d - 0.05, y1, d, y1] : [])); t.terra('CLS', x - 0.05, y1 + 0.001, x + 0.05, y1 + 0.001, x + 0.05, y2 - 0.16, x + 0.09, y2 - 0.06, x + 0.2, y2, x - 0.05, y2); }
    const y = (y1 + y2) / 2 - 0.02, c = g + 0.14; for (const d of [-0.05, 0.05]) t.via(0.25, 'tratteggiata', -0.02, c + d, s * 0.45, c + d, s + 0.02, y + d); t.nero(-0.03, c - 0.07, -0.02, c - 0.07, -0.02, c + 0.07, -0.03, c + 0.07); t.freccia([s, y], [s * 0.5, c]);
    t.nota('sx', ['Presa d\'aria con griglia,', 'sopra il terreno'], [-0.025, c]); t.nota('dx', 'Vespaio aerato su casseri', [s + 0.55, y]);
  } else { t.nota('dx', nosDi('Strato che ferma la risalita', f[f.length - 1], 'GHIAIA'), [s + 0.6, -f[f.length - 1].da - 0.1]); }
  if (iso) { t.buco(s + 0.001, -iso.a, x0, -iso.a, x0, 0, s + 0.001, 0); t.rett('ANTICALPESTIO', s + 0.002, -iso.a, x0, -0.012, 90); }
  if (gua) t.telo('GUAINA', [x0, -gua.da], [s + 0.003, -gua.da], [s + 0.003, 0.0]); t.rett('LEGNO-LUNGO', s + 0.02, 0.004, s + 0.033, 0.084, 90);
  t.nota('sx', 'Muro di pietra esistente', [0.2, 0.45]); t.nota('sx', 'Intonaco traspirante, dentro e fuori', [-0.01, alto - 0.12]); t.nota('sx', ['Non si scava sotto il piano', 'di posa della fondazione'], [0.15, basso + 0.1]); t.nota('dx', gua ? (iso ? 'Guaina risvoltata e striscia isolante' : 'Guaina risvoltata') : iso && 'Striscia isolante', [s + 0.003, -0.05]);
  return { strati: n.pavimento.strati, asse: 'o', da: 0, verso: -1, lungo: s + 0.4, cima: 0.05 };
}
function ntetBarriera(t, n, l, { fori = false } = {}) {
  const s = 0.38, g = -0.25, basso = -0.65, alto = 0.75, sx = -0.5, dx = s + 0.75, yb = 0.06, sp = [['PIASTRELLE', 0.012], ['MASSETTO', 0.05], ['CLS', 0.1]], x0 = s + 0.02;
  t.taglio([0, alto], [s, alto]); t.taglio([0, basso], [s, basso]); t.taglio([dx, 0], [dx, -0.162]);
  const corsi = 0.065;
  for (const [a, b] of fori ? [[basso, alto]] : [[basso, yb - 0.006], [yb + 0.014, alto]]) t.rett('MATTONI-PIENI', 0, a, s, b);
  if (corsi * 1000 / l > 2) for (let y = basso + corsi; y < alto; y += corsi) if (fori || Math.abs(y - yb) > 0.02) t.linea(0.13, 0, y, s, y);
  t.terra('TERRENO', sx, basso, 0, basso, 0, g, sx, g); t.suolo(sx, g, 0, g); t.terra('TERRENO', x0, basso, dx, basso, dx, -0.162, x0, -0.162); t.stesi(detPosti(sp.map(([materiale, spessore]) => ({ materiale, spessore }))), [x0, dx]);
  t.rett('INTONACO', -0.02, yb + 0.02, 0, alto, 90); t.rett('INTONACO', s, yb + 0.02, s + 0.02, alto, 90); t.rett('MALTA', -0.02, g, 0, yb, 90); t.linea(0.5, x0, -0.162, s, -0.162, s, yb);
  if (fori) {
    for (let i = 0; i < 2; i++) { const y0 = yb + 0.07 - i * 0.1, a = [0, y0], b = [s - 0.06, y0 - 0.12], u = [0.0, 0.012]; if (!i) t.sopra(null, 0, ...pSomma(a, u), ...pSomma(b, u), ...pMeno(b, u), ...pMeno(a, u)); else { t.via(0.18, 'tratteggiata', ...pSomma(a, u), ...pSomma(b, u), ...pMeno(b, u), ...pMeno(a, u)); } }
    t.via(0.25, 'puntinata', 0, yb + 0.09, s * 0.5, yb + 0.06, s, yb - 0.01); t.via(0.25, 'puntinata', 0, yb - 0.1, s * 0.5, yb - 0.17, s, yb - 0.15); 
    t.nota('sx', ['Fori inclinati su due file sfalsate,', 'riempiti di resina o silicati'], [0.09, yb + 0.035]); t.nota('dx', 'Fascia impregnata, che ferma la risalita', [s - 0.05, yb - 0.09]);
  } else { t.rett('MALTA', 0, yb - 0.006, s, yb + 0.014); t.telo('GUAINA', [-0.025, yb], [s + 0.025, yb]); t.nota('sx', ['Taglio a tratti del muro,', 'con la lastra impermeabile'], [0.1, yb]); t.nota('dx', 'Malta che non si ritira, messa a forza', [s - 0.1, yb + 0.008]); }
  t.nota('sx', 'Intonaco risanante, che asciuga', [-0.01, 0.55]); t.nota('sx', 'Zoccolo impermeabile', [-0.01, g + 0.1]); t.nota('dx', 'Muro di mattoni esistente', [s - 0.12, 0.45]); t.nota('dx', ['Guaina del pavimento, unita', 'alla barriera nel muro'], [s, -0.09]);
  t.freccia([s / 2, basso + 0.08], [s / 2, basso + 0.28]); t.nota('sx', 'Umidità di risalita', [s / 2, basso + 0.14], true);
}
function ntetControterra(t, n, l, { vano = false } = {}) {
  const s = 0.5, alto = 0.65, pav = -1.0, basso = -1.55, sx = vano ? -1.45 : -1.3, dx = s + 0.6, g = 0;
  t.taglio([0, alto], [s, alto]); t.taglio([dx, pav], [dx, pav - 0.15]);
  ntetMuroVecchio(t, s, basso, alto, { est: [[0.12, alto]], int: [[pav, alto]] });
  t.terra('TERRENO', s, basso, dx, basso, dx, pav - 0.15, s, pav - 0.15); t.terra('TERRENO', sx, basso - 0.25, dx, basso - 0.25, dx, basso, sx, basso); t.stesi(detPosti([{ materiale: 'PIASTRELLE', spessore: 0.02 }, { materiale: 'CLS', spessore: 0.13 }]), [s + 0.02, dx], { cima: pav });
  if (vano) {
    const w = 0.6, m = 0.15, xv = -w, f = basso + 0.1, x1 = xv - m; 
    t.terra('RIPORTO', sx, basso, x1 - 0.1, basso, x1 - 0.1, f, x1, f, x1, g - 0.05, sx, g - 0.05); t.suolo(sx, g, x1, g); t.terra('RIPORTO', sx, g - 0.05, x1, g - 0.05, x1, g, sx, g);
    t.pezzo('CLS-ARMATO', [[x1 - 0.1, basso], [-0.02, basso], [-0.02, f], [xv, f], [xv, g - 0.1], [x1, g - 0.1], [x1, f], [x1 - 0.1, f]]); t.poli('MASSETTO', 0, xv + 0.1, f, -0.02, f, -0.02, f + 0.06, xv + 0.1, f + 0.04); t.telo('GUAINA', [x1 - 0.005, g - 0.1], [x1 - 0.005, f]);
    t.rett('CLS-ARMATO', x1, g - 0.1, -0.015, g - 0.02); t.rett('PUR', -0.015, g - 0.1, 0, g - 0.02); t.poli('LASTRE-PIETRA', 0, x1 - 0.03, g - 0.02, 0, g - 0.01, 0, g + 0.02, x1 - 0.03, g + 0.01); t.buco(xv + 0.18, g - 0.1, xv + 0.42, g - 0.1, xv + 0.42, g + 0.02, xv + 0.18, g + 0.02); t.chiusa(0.35, [xv + 0.18, g - 0.03], [xv + 0.42, g - 0.03], [xv + 0.42, g + 0.017], [xv + 0.18, g + 0.014]); for (let x = xv + 0.21; x < xv + 0.42; x += Math.max(0.03, detMm(1, l))) t.linea(0.18, x, g - 0.03, x, g + 0.014);
    t.linea(0.35, xv + 0.18, g - 0.1, xv + 0.18, g - 0.03); t.linea(0.35, xv + 0.42, g - 0.1, xv + 0.42, g - 0.03); t.freccia([-0.3, -0.75], [-0.3, -0.35]);
    t.quota([xv, -0.9], [0, -0.9], 0); t.nota('sx', 'Griglia di aerazione', [xv + 0.3, g]); t.nota('sx', 'Soletta con pavimento in pendenza', [x1 + 0.08, g - 0.06]); t.nota('sx', 'Muro di contenimento, con guaina', [x1 + 0.08, -0.6]); t.nota('sx', 'Canaletta di scarico', [xv + 0.05, f + 0.01]); t.nota('dx', 'Intercapedine aerata', [-0.15, -0.5]); t.nota('dx', 'Muro esistente, che ora si asciuga', [s - 0.1, 0.3]);
  } else {
    const xt = -1.15; t.terra('TERRENO', sx, basso, -0.6, basso, xt, g, sx, g); t.terra('GHIAIA', -0.6, basso, -0.03, basso, -0.03, -0.35, -0.95, -0.35); t.terra('RIPORTO', -0.95, -0.35, -0.03, -0.35, -0.03, -0.14, -1.07, -0.14); t.telo('FILTRO', [-0.03, -0.35], [-0.95, -0.35], [-0.6, basso], [-0.03, basso]);
    t.rett('MALTA', -0.02, basso, 0, 0.1, 90); t.telo('GUAINA', [-0.022, 0.1], [-0.022, basso]); t.rett('DRENANTE', -0.045, basso, -0.024, 0.0, 90); t.tubo(-0.25, basso + 0.12, 0.08); t.suolo(sx, g, xt, g);
    t.poli('SABBIA', 0, -1.07, -0.14, -0.045, -0.1, -0.045, -0.05, -1.1, -0.09); t.poli('PIETRA', 0, -1.1, -0.09, -0.045, -0.05, -0.045, 0.03, -1.15, 0.0);
    t.nota('sx', 'Marciapiede in pendenza verso fuori', [-0.7, -0.03]); t.nota('sx', 'Ghiaia con telo filtrante', [-0.5, -0.8]); t.nota('sx', 'Tubo drenante, non sotto la fondazione', [-0.21, basso + 0.12]); t.nota('dx', ['Intonaco di cemento, guaina', 'e strato drenante'], [-0.022, -0.45]); t.nota('dx', 'Fondazione di pietra esistente', [s - 0.1, -1.25]); t.nota('dx', 'Intonaco traspirante', [s + 0.01, 0.35]);
  }
}
function ntetFodera(t) {
  const s = 0.5, alto = 0.55, basso = -0.65, sx = -0.45, dx = s + 1.05, xa = s + 0.04, xb = xa + 0.08, can = 0.1, su = -0.06, giu = -0.16;
  t.taglio([0, alto], [xb + 0.01, alto]); t.taglio([0, basso], [s, basso]); t.taglio([dx, 0], [dx, giu - 0.15]);
  t.terra('TERRENO', sx, basso, 0, basso, 0, 0.3, sx, 0.3); t.suolo(sx, 0.3, 0, 0.3); t.terra('TERRENO', s, basso, dx, basso, dx, giu - 0.15, s, giu - 0.15); ntetMuroVecchio(t, s, basso, alto);
  t.rett('GHIAIA', s, giu - 0.15, dx, giu); t.pezzo('CLS', [[s, giu], [dx, giu], [dx, su], [xb + can, su], [xb + can, giu + 0.03], [s, giu + 0.03]]); t.rett('DRENANTE', s + 0.001, giu + 0.03, s + 0.021, alto, 90); t.rett('CLS', xa, giu + 0.03, xb, 0, 0); t.rett('FORATI', xa, 0, xb, alto, 90); t.rett('INTONACO', xb, 0.0, xb + 0.01, alto, 90);
  t.telo('GUAINA', [xb + can + 0.004, su], [dx, su]); t.rett('MASSETTO', xb + can, su, dx, 0); t.chiusa(0.35, [xb + 0.012, -0.02], [xb + can, -0.02], [xb + can, 0], [xb + 0.012, 0]); t.tubo(s + 0.55, giu - 0.085, 0.05); t.freccia([s + 0.03, 0.42], [s + 0.03, 0.2]);
  t.nota('sx', 'Muro che da fuori non si raggiunge', [0.25, 0.4]); t.nota('sx', 'Terreno umido', [sx + 0.15, -0.2], true); t.nota('dx', 'Foglio bugnato: l\'acqua scende dietro', [s + 0.01, 0.45]); t.nota('dx', 'Aria, aperta in alto e in basso', [s + 0.031, 0.32]); t.nota('dx', 'Fodera di forati intonacata', [xb - 0.03, 0.18]); t.nota('dx', 'Canaletta ispezionabile', [xb + can / 2 + 0.005, -0.08]); t.nota('dx', 'Guaina sotto il massetto', [dx - 0.25, su]); t.nota('dx', 'Ghiaia con tubi drenanti', [s + 0.57, giu - 0.085]);
}
const NTET_RISANARE = { nota: NTET_INDICATIVE + '. Prima si cerca e si toglie la causa dell\'umidità' };
const NTET_NODI_CONTROTERRA = [
  ntetNodo('NODO-BOCCA-DI-LUPO', 'Bocca di lupo con finestra di cantina', [1.75, 2.05], { cantina: 'M-CANTINA' }, ntetBocca, { serve: { cantina: 'controterra fuori' }, fonte: ['neufert', 60], nota: NTET_FERRI + '. ' + NTET_PARTE, parole: 'scannafosso griglia interrato luce' }),
  ntetNodo('NODO-CANTINA-VASCA-NERA', 'Cantina con guaina contro la falda', [2.3, 3.55], {}, ntetVascaNera, { ...NTET_VERIFICARE, fonte: ['neufert', 72], parole: 'acqua in pressione impermeabilizzazione vasca interrato platea' }),
  ntetNodo('NODO-UMIDITA-PAVIMENTO', 'Nuovo pavimento contro muro vecchio', [2.1, 1.75], { pavimento: 'F-VESPAIO-GHIAIA' }, ntetPavimentoVecchio, { serve: { pavimento: 'soletta finito' }, ...NTET_RISANARE, fonte: ['neufert', 73], parole: 'risanamento risalita recupero pietra controterra' }),
  ntetNodo('NODO-UMIDITA-VESPAIO-AERATO', 'Vespaio aerato contro muro vecchio', [2.1, 1.75], { pavimento: 'F-VESPAIO-AERATO' }, ntetPavimentoVecchio, { serve: { pavimento: 'soletta finito aerato' }, ...NTET_RISANARE, fonte: [['propria'], ['neufert', 73]], parole: 'risanamento risalita recupero casseri igloo pietra' }),
  ntetNodo('NODO-UMIDITA-TAGLIO', 'Barriera contro la risalita, per taglio', [1.7, 1.55], {}, ntetBarriera, { ...NTET_RISANARE, fonte: ['neufert', 73], parole: 'risanamento umidità muro lastra recupero' }),
  ntetNodo('NODO-UMIDITA-INIEZIONI', 'Barriera contro la risalita, a iniezioni', [1.7, 1.55], {}, (t, n, l) => ntetBarriera(t, n, l, { fori: true }), { ...NTET_RISANARE, fonte: ['neufert', 73], parole: 'risanamento umidità muro resina recupero' }),
  ntetNodo('NODO-UMIDITA-DRENAGGIO', 'Risanamento esterno di muro contro terra', [2.5, 2.5], {}, ntetControterra, { ...NTET_RISANARE, fonte: ['neufert', 73], parole: 'drenaggio fondazione pietra marciapiede recupero' }),
  ntetNodo('NODO-UMIDITA-INTERCAPEDINE', 'Intercapedine aerata contro terra', [2.65, 2.5], {}, (t, n, l) => ntetControterra(t, n, l, { vano: true }), { ...NTET_RISANARE, fonte: [['propria'], ['neufert', 73]], parole: 'scannafosso risanamento cavedio recupero griglia' }),
  ntetNodo('NODO-UMIDITA-FODERA', 'Fodera interna drenante di cantina', [2.1, 1.35], {}, ntetFodera, { ...NTET_RISANARE, fonte: ['neufert', 73], parole: 'risanamento controparete umidità interrato' })
];
// ---------- recupero di solai di legno ----------
// teste di travi: centri in xs, faccia di sopra in y, larghe b e alte h; toglie le campiture di ciò che sta dietro
function ntetTeste(t, xs, y, b, h, materiale = 'LEGNO-TESTA') {
  for (const x of xs) {
    const p = x - b / 2, q = x + b / 2, giu = y - h;
    t.segni.splice(0, t.segni.length, ...t.segni.flatMap(o => {
      const v = o.punti || [], c = o.contorno || [];
      if (o.tipo === 'tratteggio') {   // gli strati, che sono rettangoli, lasciano il posto alla trave
        const X = c.map(u => u[0]), Y = c.map(u => u[1]), x1 = Math.max(p, Math.min(...X)), x2 = Math.min(q, Math.max(...X)), y1 = Math.max(giu, Math.min(...Y)), y2 = Math.min(y, Math.max(...Y));
        return c.length !== 4 || o.motivo === 'pieno' || x2 - x1 < 1e-6 || y2 - y1 < 1e-6 ? [o] : [{ ...o, isole: [...(o.isole || []), { punti: [[x1, y1], [x2, y1], [x2, y2], [x1, y2]] }] }];
      }
      const [a, z] = v.length === 2 ? v.slice().sort((m, n) => m[0] - n[0]) : [];
      return !a || Math.abs(a[1] - z[1]) > 1e-9 || a[1] > y - 1e-6 || a[1] < giu + 1e-6 || a[0] > p || z[0] < q ? [o] : [{ ...o, punti: [a, [p, a[1]]] }, { ...o, punti: [[q, a[1]], z] }];
    }));
    t.rett(materiale, p, giu, q, y);
  }
}
// un profilo a C: x è il dorso, verso 1 le ali vanno a destra
function ntetC(t, x, y1, y2, b, verso = 1) { const k = Math.max(0.008, detMm(0.35, t.l)), v = d => x + verso * d; t.pieno([v(0), y1], [v(b), y1], [v(b), y1 + k], [v(k), y1 + k], [v(k), y2 - k], [v(b), y2 - k], [v(b), y2], [v(0), y2]); }
function ntetRinforzo(t) {
  const dx = 1.5, b = 0.16, h = 0.2, y = -0.028, xs = [0.38, 1.12], sotto = y - h;
  t.taglio([0, 0.0], [0, sotto]); t.taglio([dx, 0.0], [dx, sotto]);
  t.rett('LEGNO-LUNGO', 0, y, dx, 0); ntetTeste(t, xs, y, b, h);
  // a sinistra tavoloni di legno, a destra profili di acciaio
  for (const v of [-1, 1]) { const x = xs[0] + v * b / 2; t.rett('LEGNO-TESTA', Math.min(x, x + v * 0.05), y - h, Math.max(x, x + v * 0.05), y - 0.005); ntetC(t, xs[1] + v * b / 2, y - 0.19, y - 0.01, 0.07, v); }
  for (const d of [-0.055, -0.145]) t.bullone([xs[0] - b / 2 - 0.05, y + d], [xs[0] + b / 2 + 0.05, y + d], 0.01); t.bullone([xs[1] - b / 2 - 0.008, y - 0.1], [xs[1] + b / 2 + 0.008, y - 0.1], 0.01);
  t.quota([xs[0], sotto], [xs[1], sotto], -5);
  t.nota('sx', 'Tavolato esistente', [0.1, -0.014]); t.nota('sx', 'Tavoloni ai lati della trave', [xs[0] - b / 2 - 0.03, y - 0.1]); t.nota('sx', 'Bulloni passanti, sfalsati', [xs[0] - b / 2 - 0.055, y - 0.145]); t.nota('dx', 'Trave esistente, pulita e sana', [xs[1] + 0.03, y - 0.05]); t.nota('dx', 'Profili a C ai lati della trave', [xs[1] + b / 2 + 0.006, y - 0.13]);
  t.dice('Con il legno', [xs[0], 0.02 + detMm(1, t.l)]); t.dice('Con l\'acciaio', [xs[1], 0.02 + detMm(1, t.l)]);
}
// ntetStrati(t, strati, sx, dx, xs, { b, h }): un solaio di legno tagliato di traverso: gli strati, e le travi dove comincia lo strato che le contiene
function ntetStrati(t, strati, sx, dx, xs, { b = 0.16, h = null } = {}) {
  const f = detPosti(strati), tr = f.find(s => /travi|travetti/i.test(s.titolo || '')) || f.find(s => s.materiale === 'ARIA-TELAIO');
  t.taglio([sx, 0], [sx, -detSpesso(strati)]); t.taglio([dx, 0], [dx, -detSpesso(strati)]); t.stesi(f, [sx, dx]); ntetTeste(t, xs, -tr.da, b, h || tr.spessore);
  return { f, tr, s: detSpesso(strati) };
}
function ntetSolettaLegno(t, n, l) {
  const sx = 0, dx = 1.4, xs = [0.35, 1.05], { f, tr } = ntetStrati(t, n.solaio.strati, sx, dx, xs), c = f.find(s => s.materiale === 'CLS-ARMATO'), ym = -(c.da + c.a) / 2;
  for (const x of xs) { t.ferro(0.012, [x, -tr.da - 0.09], [x, -c.da - 0.015]); const k = Math.max(0.014, detMm(0.8, l)); t.pieno([x - k, -c.da - 0.018], [x + k, -c.da - 0.018], [x + k, -c.da - 0.01], [x - k, -c.da - 0.01]); t.ferro(0.004, [x - 0.03, -c.a], [x + 0.03, -c.a]); }
  t.via(0.35, 'tratteggiata', sx, ym, dx, ym);
  t.nota('sx', 'Rete nella soletta', [0.12, ym]); t.nota('sx', 'Connettore avvitato nella trave', [xs[0], -tr.da - 0.06]); t.nota('sx', 'Telo che ferma l\'acqua del getto', [0.2, -c.a], true); t.nota('dx', 'Trave esistente', [xs[1] + 0.04, -tr.a + 0.05]); t.nota('dx', 'Puntelli finché il getto non è duro', [xs[1] + 0.02, -tr.a], true);
  return { strati: n.solaio.strati, asse: 'o', da: 0, verso: -1, lungo: 0.7, cima: 0.03 };
}
function ntetSolaioAcustico(t, n, l) {
  const sx = 0, dx = 1.4, xs = [0.35, 1.05], { f, tr, s } = ntetStrati(t, n.solaio.strati, sx, dx, xs, { h: 0.17 }), lastra = f[f.length - 1], y = -lastra.da, yt = -tr.da - 0.17;
  for (const x of xs) { t.buco(x - 0.03, y, x + 0.03, y, x + 0.03, yt, x - 0.03, yt); t.linea(0.5, x - 0.03, y + 0.002, x - 0.03, y + 0.014, x + 0.03, y + 0.014, x + 0.03, y + 0.002); t.linea(0.35, x - 0.012, yt, x - 0.012, yt - 0.006, x + 0.012, (yt + y + 0.014) / 2, x - 0.012, y + 0.018, x - 0.012, y + 0.014); }
  t.nota('sx', nosDi('Lana minerale distesa', f[f.length - 2], 'LANA LANA-PANNELLO'), [0.13, y + 0.05]); t.nota('sx', 'Ganci con molla o gomma', [xs[0], yt - 0.015]); t.nota('dx', 'Trave esistente', [xs[1] + 0.04, yt + 0.06]); t.nota('dx', 'Giunti fra le lastre sfalsati', [1.3, y - 0.012], true);
  return { strati: n.solaio.strati, asse: 'o', da: 0, verso: -1, lungo: 0.7, cima: 0.03 };
}
function ntetSolaioAcciaio(t) {
  const dx = 1.55, xs = [0.425, 1.125], xi = [0.075, 0.775, 1.475], top = -0.075, yv = -0.17, h = 0.18, sof = yv - h;
  t.taglio([0, 0], [0, sof - 0.045]); t.taglio([dx, 0], [dx, sof - 0.045]);
  t.rett('PARQUET', 0, -0.015, dx, 0); t.rett('OSB', 0, -0.04, dx, -0.015); t.rett('ANTICALPESTIO', 0, -0.053, dx, -0.04); t.rett('MULTISTRATO', 0, top, dx, -0.053);
  for (const x of xi) t.doppioT([x, top - 0.1], 0.2, 0.1); ntetTeste(t, xs, yv, 0.14, h);
  t.rett('LEGNO-LUNGO', 0, sof - 0.02, dx, sof); t.rett('INTONACO', 0, sof - 0.045, dx, sof - 0.02); t.poli('INTONACO', 0, 0.62, sof - 0.085, 0.93, sof - 0.085, 0.99, sof - 0.045, 0.56, sof - 0.045); t.rett('LANA', 0.5, sof, 1.05, sof + 0.05);
  t.quota([xi[0], 0], [xi[1], 0], 4);
  t.nota('sx', 'Nuovo pavimento, staccato dal vecchio', [0.2, -0.03]); t.nota('sx', 'Nuova trave di acciaio', [xi[0], top - 0.1]); t.nota('sx', ['La trave vecchia porta', 'solo il soffitto'], [xs[0] - 0.03, yv - 0.1]); t.nota('dx', 'Spazio fra le travi e il pavimento', [xs[1], (yv + top) / 2]); t.nota('dx', 'Lana minerale', [1.03, sof + 0.025], true); t.nota('dx', 'Soffitto con stucchi, conservato', [0.9, sof - 0.07]);
}
function ntetSolaioBagno(t, n, l) {
  const f = detPosti(n.solaio.strati), s = detSpesso(n.solaio.strati), w = 0.25, dx = 1.15, x0 = 0.03, alto = 0.5, tr = f.find(nodTelaio), gua = f.find(x => x.materiale === 'GUAINA'), ml = f.find(x => x.materiale === 'MULTISTRATO'), g = 0.01;
  t.taglio([-w, alto], [0.025, alto]); t.taglio([-w, -s - 0.12], [0, -s - 0.12]); t.taglio([dx, 0], [dx, -s]);
  t.rett('MATTONI-PIENI', -w, -s - 0.12, 0, alto); t.rett('INTONACO', 0, 0.0, 0.015, alto, 90); t.rett('PIASTRELLE', 0.017, 0.006, 0.025, alto, 90);
  const lunghi = {}; f.forEach((x, i) => { lunghi[i] = x.da < gua.da - 1e-9 ? [x.materiale === 'PIASTRELLE' ? 0.03 : x0, dx] : [x.materiale === 'ANTICALPESTIO' ? x0 : g, dx]; }); t.stesi(f, [0, dx], { lunghi, salta: [f.indexOf(gua)] });
  ntetTeste(t, [0.14, 0.72], -tr.da, 0.12, tr.spessore); t.rett('ANTICALPESTIO', 0.002, -ml.da, x0 - 0.008, -0.012, 90); t.telo('GUAINA', [0.016, 0.07], [0.016, 0.002], [x0 - 0.003, -0.01], [x0 - 0.003, -gua.da], [dx, -gua.da]); t.metti(nodSigilla(t.punto([0.0275, 0.006]), 0.008, [0, -1]));
  t.nota('sx', ['Piastrelle con collante', 'impermeabile'], [0.021, 0.3]); t.nota('sx', ['Guaina risvoltata, almeno', '5,00 cm sopra il pavimento'], [0.016, 0.045]); t.nota('sx', 'Giunto elastico', [0.027, 0.003]); t.nota('sx', 'Striscia isolante', [0.012, -0.04], true); t.nota('sx', 'Muro esistente', [-0.12, -0.2]); t.nota('dx', 'Trave di legno', [0.75, -tr.a + 0.05]);
  return { strati: n.solaio.strati, asse: 'o', da: 0, verso: -1, lungo: 0.5, cima: 0.04 };
}
function ntetVolta(t, n, l) {
  const strati = n.solaio.strati, f = detPosti(strati), v = f[f.length - 1], rin = f[f.length - 2], W = 2.2, m = 0.35, fr = 0.45, R = (W * W / 4 + fr * fr) / (2 * fr), yc = -v.a - R, a0 = disGradi(Math.asin(W / 2 / R)), arco = r => libCurva(W / 2, yc, r, r, 90 + a0, 90 - a0, 24), basso = -v.a - fr - 0.35, sopra = f.slice(0, f.indexOf(rin));
  const est = arco(R + v.spessore), int = arco(R), yi = int[0][1];
  t.taglio([-m, basso], [0, basso]); t.taglio([W, basso], [W + m, basso]); t.taglio([-m, 0], [-m, basso]); t.taglio([W + m, 0], [W + m, basso]);
  const [xe, ye] = est[0]; for (const v of [x => x, x => W - x]) t.pezzo('MATTONI-PIENI', [[v(-m), basso], [v(0), basso], [v(0), yi], [v(xe), ye], [v(-m), ye]]);
  t.pezzo(rin.materiale, [[-m, ye], ...est, [W + m, ye], [W + m, -rin.da], [-m, -rin.da]]);
  t.pezzo(v.materiale, [...est, ...int.slice().reverse()]); if (0.065 * 1000 / l > 1.5) { const k = Math.round(2 * a0 * Math.PI / 180 * R / 0.065); for (let i = 1; i < k; i++) { const a = 90 + a0 - 2 * a0 * i / k; t.linea(0.13, ...pPolare([W / 2, yc], R, a), ...pPolare([W / 2, yc], R + v.spessore, a)); } }
  t.stesi(sopra, [-m, W + m]);
  t.nota('sx', 'Muro della cantina', [-m / 2, basso + 0.15]); t.nota('dx', 'Volta di mattoni esistente', pPolare([W / 2, yc], R + 0.05, 62)); t.nota('dx', ['Al posto della vecchia sabbia,', 'un riempimento leggero e asciutto'], [W - 0.05, -rin.da - 0.1]);
  return { strati, asse: 'o', da: 0, verso: -1, lungo: W / 2, cima: 0.04 };
}
function ntetTesta(t, n, l) {
  const f = detPosti(n.solaio.strati), tr = f.find(nodTelaio), c = f.find(s => s.materiale === 'CLS-ARMATO'), tav = f.find(s => s.materiale === 'LEGNO-LUNGO'), s = 0.5, dx = s + 0.95, alto = 0.5, basso = -detSpesso(n.solaio.strati) - 0.4, e = 0.24, x0 = s - e, y1 = -tr.a, y2 = -tr.da;
  t.taglio([0, alto], [s, alto]); t.taglio([0, basso], [s, basso]); t.taglio([dx, 0], [dx, -tr.a]);
  ntetMuroVecchio(t, s, basso, y1 - 0.06, {}); const sotto = t.segni.splice(0); ntetMuroVecchio(t, s, y2 + 0.03, alto, {}); t.segni.push(...sotto);
  t.terra('MALTA', 0, y1 - 0.06, x0 - 0.03, y1 - 0.06, x0 - 0.03, y2 + 0.03, 0, y2 + 0.03); ntetSassi(t, () => 0, () => x0 - 0.03, y1 - 0.06, y2 + 0.03, { alta: 0.15, seme: 8 }); t.linea(0.35, 0, y1 - 0.06, 0, y2 + 0.03); t.linea(0.35, x0 - 0.03, y1 - 0.06, s, y1 - 0.06); t.linea(0.35, x0 - 0.03, y1 - 0.06, x0 - 0.03, y2 + 0.03, s, y2 + 0.03);
  for (const [a, b] of [[y1 - 0.06, basso], [alto, 0]]) { t.rett('INTONACO', s, Math.min(a, b), s + 0.015, Math.max(a, b), 90); } t.rett('INTONACO', -0.02, basso, 0, alto, 90);
  t.rett('LEGNO-LUNGO', x0, y1 - 0.06, s - 0.02, y1); t.rett('LEGNO-LUNGO', x0, y1, dx, y2);
  t.stesi(f, [s + 0.015, dx], { salta: [f.indexOf(tr)], lunghi: { [f.indexOf(c)]: [s, dx], [f.indexOf(tav)]: [s, dx] } });
  const yt = -c.a + 0.008, y = -c.da - 0.025; t.ferro(0.016, [-0.045, yt], [s + 0.55, yt]); t.pieno([-0.045, yt - 0.14], [-0.02, yt - 0.14], [-0.02, yt + 0.14], [-0.045, yt + 0.14]);
  for (const x of [s + 0.12, s + 0.3, s + 0.48, s + 0.72]) { t.ferro(0.01, [x, y2 - 0.08], [x, -c.da - 0.012]); } t.via(0.35, 'tratteggiata', s + 0.01, y, dx, y); 
  t.nota('sx', 'Capochiave', [-0.03, yt + 0.1]); t.nota('sx', 'Aria intorno alla testa della trave', [x0 - 0.015, y2 - 0.06]); t.nota('sx', 'Appoggio di legno durevole', [x0 + 0.05, y1 - 0.03]); t.nota('sx', 'Muro di pietra esistente', [0.15, basso + 0.12]);
  t.nota('dx', 'Tirante piatto, avvitato alla trave', [s + 0.2, yt]); t.nota('dx', 'Connettori e rete', [s + 0.72, y2 - 0.05]); t.nota('dx', 'Trave esistente', [s + 0.6, y1 + 0.05]);
  return { strati: n.solaio.strati, asse: 'o', da: 0, verso: -1, lungo: s + 0.4, cima: 0.03 };
}
const NTET_LEGNO_VECCHIO = { stato: 'verificare', nota: 'Nessun dimensionamento. ' + NTET_INDICATIVE };
const NTET_NODI_RECUPERO = [
  ntetNodo('NODO-SOLAIO-LEGNO-RINFORZO', 'Rinforzo di travi di legno ai lati', [1.65, 0.45], {}, ntetRinforzo, { ...NTET_LEGNO_VECCHIO, fonte: ['neufert', 81], parole: 'recupero consolidamento travetti affiancare profili acciaio' }),
  ntetNodo('NODO-SOLAIO-LEGNO-SOLETTA', 'Soletta collaborante su travi di legno', [1.55, 0.55], { solaio: 'S-LEGNO-CLS' }, ntetSolettaLegno, { serve: { solaio: 'collaborante' }, ...NTET_LEGNO_VECCHIO, fonte: ['propria'], parole: 'recupero consolidamento connettori calcestruzzo' }),
  ntetNodo('NODO-SOLAIO-LEGNO-ACUSTICO', 'Isolamento acustico di un solaio di legno', [1.55, 0.5], { solaio: 'S-LEGNO-FONOISOLATO' }, ntetSolaioAcustico, { serve: { solaio: 'sospeso' }, fonte: ['neufert', 81], parole: 'recupero controsoffitto ganci elastici calpestio' }),
  ntetNodo('NODO-SOLAIO-LEGNO-ACCIAIO', 'Nuove travi di acciaio fra le vecchie', [1.7, 0.6], {}, ntetSolaioAcciaio, { ...NTET_LEGNO_VECCHIO, fonte: ['neufert', 81], parole: 'recupero consolidamento soffitto stucchi' }),
  ntetNodo('NODO-SOLAIO-LEGNO-BAGNO', 'Bagno su solaio di legno', [1.6, 1.05], { solaio: 'S-LEGNO-BAGNO' }, ntetSolaioBagno, { serve: { solaio: 'bagno' }, fonte: ['neufert', 81], parole: 'recupero locali umidi doccia impermeabile' }),
  ntetNodo('NODO-SOLAIO-VOLTA', 'Pavimento isolato sopra una volta', [3.1, 1.3], { solaio: 'S-SU-VOLTA' }, ntetVolta, { serve: { solaio: 'volta' }, ...NTET_LEGNO_VECCHIO, fonte: ['neufert', 81], parole: 'recupero cantina mattoni cotto riempimento' }),
  ntetNodo('NODO-SOLAIO-LEGNO-MURO', 'Testa di una trave di legno nel muro', [1.65, 1.4], { solaio: 'S-LEGNO-CLS' }, ntetTesta, { serve: { solaio: 'collaborante' }, ...NTET_LEGNO_VECCHIO, fonte: ['propria'], parole: 'recupero consolidamento appoggio tirante capochiave pietra' })
];
// ---------- blocchi e vetromattone ----------
// corsi di blocchi fra due quote: i giunti orizzontali, sottili
const ntetCorsi = (t, x1, x2, y1, y2, passo = 0.25) => { for (let y = y1 + passo; y < y2 - 0.01; y += passo) t.linea(0.18, x1, y, x2, y); };
function ntetBlocchiCordolo(t, n, l) {
  const m = naltMuro(n.parete.strati), p = m.p, k = p.find(s => mtrDi(s.materiale).categoria === 'murature'), est = p.slice(0, p.indexOf(k)), int = p.slice(p.indexOf(k) + 1), f = detPosti(n.solaio.strati), so = f.find(s => s.materiale === 'PIGNATTE') || f[naltPorta(f, -1).i], su = -so.da, giu = -so.a, alto = 0.5, basso = giu - 0.45, dx = m.s + 0.75, faccia = 0.07, iso = 0.06, xc = k.da + faccia + iso;
  t.taglio([0, alto], [m.s, alto]); t.taglio([0, basso], [m.s, basso]); t.taglio([dx, 0], [dx, -detSpesso(n.solaio.strati)]);
  t.rett(k.materiale, k.da, basso, k.a, giu); t.rett(k.materiale, k.da, su, k.a, alto); ntetCorsi(t, k.da, k.a, basso - 0.05, giu); ntetCorsi(t, k.da, k.a, su, alto);
  t.rett(k.materiale, k.da, giu, k.da + faccia, su); t.rett('XPS', k.da + faccia, giu, xc, su, 90); t.pezzo('CLS-ARMATO', [[xc, giu], [k.a + 0.1, giu], [k.a + 0.1, su], [xc, su]], 0, { senza: [1] }); t.metti(nodFerri(l, ...[[xc + 0.04, giu + 0.04], [k.a - 0.04, giu + 0.04], [xc + 0.04, su - 0.04], [k.a - 0.04, su - 0.04]].flatMap(q => t.punto(q)))); t.chiusa(0.18, [xc + 0.03, giu + 0.03], [k.a - 0.03, giu + 0.03], [k.a - 0.03, su - 0.03], [xc + 0.03, su - 0.03]);
  t.inpiedi(est, basso, alto); t.inpiedi(int, basso, -detSpesso(n.solaio.strati)); t.inpiedi(int, 0, alto);
  const lunghi = {}; f.forEach((s, i) => { lunghi[i] = s === so ? [k.a + 0.1, dx] : s.da < so.da ? [m.s + 0.01, dx] : [k.a, dx]; }); t.stesi(f, [m.s, dx], { lunghi }); t.rett('ANTICALPESTIO', m.s + 0.001, su, m.s + 0.01, -0.004, 90); t.rett('ANTICALPESTIO', k.a, su, m.s + 0.001, -0.004, 90);
  t.via(0.35, 'tratteggiata', k.da, giu, k.a, giu);
  t.nota('sx', nosDi('Blocchi leggeri', k, 'BLOCCHI-LEGGERI'), [k.da + 0.15, alto - 0.08]); t.nota('sx', 'Mezzo blocco a filo della facciata', [k.da + faccia / 2, su - 0.06]); t.nota('sx', 'Isolante davanti al cordolo', [k.da + faccia + iso / 2, (su + giu) / 2]); t.nota('sx', 'Rete nell\'intonaco, sul cambio di materiale', [0.007, giu + 0.05], true); t.nota('sx', 'Cordolo armato, su tutti i muri', [xc + 0.1, giu + 0.07]); t.nota('sx', 'Strato di ripartizione', [k.da + 0.2, giu], true);
  return { strati: n.solaio.strati, asse: 'o', da: 0, verso: -1, lungo: m.s + 0.3, cima: 0.06 };
}
function ntetBlocchiArchitrave(t, n, l) {
  const m = naltMuro(n.parete.strati), p = m.p, k = p.find(s => mtrDi(s.materiale).categoria === 'murature'), alto = 0.6, h = 0.25, basso = -0.42, c = 0.055, iso = 0.06, u0 = k.da + 0.11, f = 0.02;
  t.taglio([0, alto], [m.s, alto]);
  t.rett(k.materiale, k.da, h, k.a, alto); ntetCorsi(t, k.da, k.a, h, alto);
  t.pezzo(k.materiale, [[k.da, 0], [k.a, 0], [k.a, h], [k.a - c, h], [k.a - c, c], [k.da + c, c], [k.da + c, h], [k.da, h]]); t.rett('XPS', k.da + c, c, k.da + c + iso, h, 90); t.rett('CLS-ARMATO', k.da + c + iso, c, k.a - c, h);
  const a = k.da + c + iso + 0.035, b = k.a - c - 0.035; t.chiusa(0.18, [a - 0.01, c + 0.025], [b + 0.01, c + 0.025], [b + 0.01, h - 0.025], [a - 0.01, h - 0.025]); t.metti(nodFerri(l, ...[[a, c + 0.035], [(a + b) / 2, c + 0.035], [b, c + 0.035], [a, h - 0.035], [b, h - 0.035]].flatMap(q => t.punto(q))));
  for (const s of p) if (s !== k && !mtrDi(s.materiale).linea) t.rett(s.materiale, s.da, -0.012, s.a, alto, 90); t.rett('INTONACO', k.da, -0.012, u0, 0); t.rett('INTONACO', u0 + 0.07, -0.012, k.a, 0);
  naltInfisso(t.con(([x, y]) => [u0 + x, -f - y + 0.008]), -basso - f); t.taglio([u0 - 0.01, basso], [u0 + 0.1, basso]); t.rett('PUR', u0, -0.012, u0 + 0.07, 0); t.vista([0, -0.012], [0, basso]); t.vista([m.s, -0.012], [m.s, basso]);
  t.nota('sx', nosDi('Blocchi leggeri', k, 'BLOCCHI-LEGGERI'), [k.da + 0.12, alto - 0.16]); t.nota('sx', 'Canaletta: fa da cassero', [k.da + c / 2, 0.16]); t.nota('sx', 'Isolante dentro la canaletta', [k.da + c + iso / 2, 0.1]); t.nota('sx', 'Infisso', [u0 + 0.03, -0.05], true); t.nota('dx', 'Getto armato', [(a + b) / 2, 0.17]); t.nota('dx', ['Appoggio sui muri almeno', '20,00 cm per parte'], [k.a - c / 2, 0.06]); t.nota('dx', 'Doppio vetro', [u0 + 0.061, -0.3], true);
}
function ntetBlocchiIncrocio(t, n, l) {
  const m = naltMuro(n.parete.strati), p = m.p, k = p.find(s => mtrDi(s.materiale).categoria === 'murature'), q = detPosti(n.tramezzo.strati), kt = q.find(s => mtrDi(s.materiale).categoria === 'murature'), sp = detSpesso(n.tramezzo.strati), W = 1.3, lung = 0.6, iso = 0.05, d = 0.12, xa = W / 2 - sp / 2, y = v => -v, fi = y(m.s) - lung, a = xa + kt.da, b = xa + kt.a;
  t.taglio([0, 0], [0, y(m.s)]); t.taglio([W, 0], [W, y(m.s)]); t.taglio([xa, fi], [xa + sp, fi]);
  t.pezzo(k.materiale, [[0, y(k.a)], [a - 0.005, y(k.a)], [a - 0.005, y(k.a - d)], [b + 0.005, y(k.a - d)], [b + 0.005, y(k.a)], [W, y(k.a)], [W, y(k.da)], [0, y(k.da)]]);
  t.pezzo(kt.materiale, [[a, fi], [b, fi], [b, y(k.a - d + iso)], [a, y(k.a - d + iso)]], 90); t.rett('XPS', a, y(k.a - d + iso), b, y(k.a - d)); t.rett('MALTA', a - 0.005, y(k.a), a, y(k.a - d)); t.rett('MALTA', b, y(k.a), b + 0.005, y(k.a - d));
  for (const s of p) if (s !== k && !mtrDi(s.materiale).linea) for (const [x1, x2] of s.a <= k.da + 1e-6 ? [[0, W]] : [[0, xa], [xa + sp, W]]) t.rett(s.materiale, x1, y(s.a), x2, y(s.da));
  for (const s of q) if (s !== kt && !mtrDi(s.materiale).linea) t.rett(s.materiale, xa + s.da, fi, xa + s.a, y(m.s), 90);
  // giunti verticali a maschio e femmina fra i blocchi
  for (const x of [0.15, 1.15]) { const g = (k.a - k.da) / 4, v = [[x, y(k.da)]]; for (let i = 0; i < 4; i++) { const z = k.da + g * i; v.push([x, y(z + g * 0.3)], [x + (i % 2 ? -0.018 : 0.018), y(z + g * 0.4)], [x + (i % 2 ? -0.018 : 0.018), y(z + g * 0.7)], [x, y(z + g * 0.8)]); } v.push([x, y(k.a)]); t.linea(0.25, ...v.flat()); }
  for (const c of [0.35, 0.65]) t.via(0.35, 'tratteggiata', a + (b - a) * c, fi + 0.12, a + (b - a) * c, y(k.da + 0.08));
  t.linea(0.25, a, y(m.s) - 0.34, b, y(m.s) - 0.34);
  t.nota('sx', k.materiale === 'BLOCCHI-LEGGERI' ? 'Muro esterno di blocchi leggeri' : 'Muro esterno', [0.3, y(k.da + 0.15)]); t.nota('sx', 'Giunto a secco, a maschio e femmina', [0.15, y(k.a - 0.05)]); t.nota('dx', 'Isolante in testa al muro interno', [b - 0.02, y(k.a - d + iso / 2)]); t.nota('dx', 'Ferri piatti nei giunti, ogni due corsi', [a + (b - a) * 0.65, y(k.a) - 0.1]); t.nota('dx', 'Muro interno', [b - 0.03, fi + 0.12]); t.nota('sx', ['Il blocco entra nel muro esterno', 'un corso sì e uno no'], [a + 0.02, y(k.a) + 0.01]);
}
const NTET_VM = { lato: 0.19, spesso: 0.08, giunto: 0.01, c: 0.085, d: 0.065 };   // vetromattone: blocco, spessore, giunto; fasce di bordo: le misure sono della fonte
// un mattone di vetro in sezione: due gusci saldati, con il vuoto dentro; lungo X, con una faccia a y = 0
function ntetMattoneVetro(t, x, lato = NTET_VM.lato) {
  const g = NTET_VM.spesso, s = 0.009, q = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]];
  t.metti(detPezzo('VETRO', [[x, 0], [x + lato, 0], [x + lato, g * 0.35], [x + lato - 0.006, g / 2], [x + lato, g * 0.65], [x + lato, g], [x, g], [x, g * 0.65], [x + 0.006, g / 2], [x, g * 0.35]].map(t.punto), { penna: 0.25, isole: [{ punti: q(x + 0.016, s, x + lato - 0.016, g - s).map(t.punto) }] })); t.vista([x + 0.006, g / 2], [x + 0.016, g / 2]); t.vista([x + lato - 0.016, g / 2], [x + lato - 0.006, g / 2]);
}
// la fila: n mattoni da x in poi, con i giunti di malta e i due ferri; prima e dopo, le fasce di bordo
function ntetFilaVetro(t, x0, n, l, { prima, dopo = null, ferri = true }) {
  const { lato, spesso: g, giunto: a, c } = NTET_VM; let x = x0; t.rett('CLS', x, 0, x + prima - a, g); x += prima - a; const inizio = x0;
  for (let i = 0; i < n; i++) { t.rett('MALTA', x, 0.0, x + a, g); ntetMattoneVetro(t, x + a); x += a + lato; }
  if (dopo) { t.rett('MALTA', x, 0, x + a, g); x += a; t.rett('CLS', x, 0, x + dopo - a, g); x += dopo - a; }
  if (ferri) for (const y of [0.018, g - 0.018]) t.via(0.35, 'tratteggiata', inizio + 0.02, y, x - (dopo ? 0.02 : 0), y);
  return x;
}
function ntetVetroPianta(t, n, l) {
  const m = naltMuro(n.parete.strati), p = m.p, k = p.find(s => mtrDi(s.materiale).categoria === 'murature'), { spesso: g, c } = NTET_VM, prof = 0.05, y0 = -k.da - 0.12 - g, sx = -0.45, r = 0.012, e = 0.006;
  // il muro finisce a x = 0, con una gola profonda 5 cm; fuori sta in alto
  const Y = v => -v, gola = [[0, Y(k.da)], [0, y0 + g + e], [-prof, y0 + g + e], [-prof, y0 - e], [0, y0 - e], [0, Y(k.a)]];
  t.taglio([sx, 0], [sx, -m.s]); t.pezzo(k.materiale, [[sx, Y(k.a)], ...gola.slice().reverse(), [sx, Y(k.da)]]);
  for (const s of p) if (s !== k) { const f = s.a <= k.da + 1e-6; t.pezzo(s.materiale, [[sx, Y(s.a)], [f ? 0 : 0.012, Y(s.a)], [f ? 0.012 : 0.012, Y(s.da)], [sx, Y(s.da)]]); } t.rett('INTONACO', 0, y0 + g + e + 0.006, 0.012, Y(k.da), 90); t.rett('INTONACO', 0, Y(k.a), 0.012, y0 - e - 0.006, 90);
  const x1 = -prof + r, h = t.con(([x, y]) => [x, y0 + y]); t.rett('PUR', -prof, y0, x1, y0 + g, 90); for (const y of [y0 - e, y0 + g]) { t.chiusa(0.18, [-prof, y], [0, y], [0, y + e], [-prof, y + e]); } for (const [y, v] of [[y0 - e, 1], [y0 + g + e, -1]]) t.nero(0.0, y - v * 0.006, 0.012, y - v * 0.006, 0.02, y + v * e, 0.0, y + v * e);
  const fine = ntetFilaVetro(h, x1, 3, l, { prima: c }); t.taglio([fine, y0 - 0.02], [fine, y0 + g + 0.02]);
  t.quota([x1 + c, y0], [x1 + c + 0.19, y0], -9); t.nota('sx', 'Fascia di bordo, 8,50 cm', [0.01, y0 + 0.02]); t.dice('Esterno', [0.35, Y(k.da) - 0.02]); t.dice('Interno', [0.35, Y(k.a) + 0.01]);
  t.nota('sx', 'Muro con la gola', [-0.2, y0 + 0.06]); t.nota('sx', 'Striscia elastica di dilatazione', [-prof + r / 2, y0 + 0.03]); t.nota('sx', 'Giunto che scorre', [-prof * 0.4, y0 - e / 2]); t.nota('dx', 'Sigillatura elastica', [0.01, y0 + g + 0.004]); t.nota('dx', 'Ferri nei giunti, che non toccano il vetro', [x1 + c + 0.45, y0 + g - 0.018]); t.nota('dx', 'Malta', [x1 + c + 0.395, y0 + 0.035], true); t.nota('dx', 'Mattone di vetro', [x1 + c + 0.5, y0 + 0.004]);
}
function ntetVetroSezione(t, n, l) {
  const m = naltMuro(n.parete.strati), p = m.p, k = p.find(s => mtrDi(s.materiale).categoria === 'murature'), { lato, spesso: g, giunto: a, c, d } = NTET_VM, H = d + 4 * lato + 3 * a + c, x0 = k.da + 0.12, alto = H + 0.33, basso = -0.3, prof = 0.05, e = 0.006, r = 0.012, tetto = H - prof + r;
  t.taglio([0, alto], [m.s, alto]); t.taglio([0, basso], [m.s, basso]);
  t.rett(k.materiale, k.da, basso, k.a, 0); t.pezzo('CLS-ARMATO', [[k.da, tetto], [x0 - e, tetto], [x0 - e, tetto + prof], [x0 + g + e, tetto + prof], [x0 + g + e, tetto], [k.a, tetto], [k.a, tetto + 0.24], [k.da, tetto + 0.24]]); t.rett(k.materiale, k.da, tetto + 0.24, k.a, alto);
  for (const s of p) if (s !== k) { const f = s.a <= k.da + 1e-6; t.rett(s.materiale, s.da, basso, s.a, f ? -0.03 : 0, 90); t.rett(s.materiale, s.da, tetto - 0.012, s.a, alto, 90); } t.rett('INTONACO', k.da, tetto - 0.012, x0 - e - 0.006, tetto); t.rett('INTONACO', x0 + g + e + 0.006, tetto - 0.012, k.a, tetto);
  t.telo('GUAINA', [x0, 0.003], [x0 + g, 0.003]); t.rett('PUR', x0, tetto + prof - r, x0 + g, tetto + prof); for (const x of [x0 - e, x0 + g]) t.chiusa(0.18, [x, tetto], [x + e, tetto], [x + e, tetto + prof], [x, tetto + prof]); for (const [x, v] of [[x0 - e, 1], [x0 + g + e, -1]]) t.nero(x - v * 0.006, tetto, x + v * e, tetto, x + v * e, tetto - 0.014, x - v * 0.006, tetto - 0.008);
  const h = t.con(([x, y]) => [x0 + y, 0.006 + x]); ntetFilaVetro(h, 0, 4, l, { prima: d, dopo: c });
  t.poli('MALTA', 0, k.da, 0, x0, 0, x0, 0.035, k.da, 0.02); t.linea(0.5, x0 - 0.002, 0.06, x0 - 0.002, 0.042, k.da - 0.045, 0.022, k.da - 0.045, -0.02); t.rett('LASTRE-PIETRA', x0 + g, 0, m.s + 0.03, 0.03); t.vista([0, 0.02], [0, tetto]); t.vista([m.s, 0.03], [m.s, tetto]);
  t.quota([m.s + 0.12, 0.006 + d + lato + a], [m.s + 0.12, 0.006 + d + 2 * lato + a], 0); t.nota('dx', 'Fascia di bordo, 6,50 cm sotto e 8,50 sopra', [x0 + g - 0.03, 0.04]);
  t.nota('sx', 'Architrave, che non grava sul vetro', [k.da + 0.06, tetto + 0.16]); t.nota('sx', 'Sigillatura elastica', [x0 - e, tetto - 0.008]); t.nota('sx', 'Davanzale di alluminio, in pendenza', [k.da + 0.03, 0.03]); t.nota('dx', 'Striscia elastica di dilatazione', [x0 + g - 0.015, tetto + prof - r / 2]); t.nota('dx', 'Ferri nei giunti, che non toccano il vetro', [x0 + g - 0.018, 0.006 + d + 2.5 * lato + 2 * a]); t.nota('dx', 'Mattone di vetro', [x0 + g - 0.004, 0.006 + d + 1.2 * lato]); t.nota('dx', 'Appoggio su un foglio che scorre', [x0 + g - 0.01, 0.003]);
}
const NTET_NODI_BLOCCHI = [
  ntetNodo('NODO-BLOCCHI-CORDOLO', 'Cordolo e solaio su muro di blocchi', [1.3, 1.5], { parete: 'M-MONOSTRATO-LEGGERO', solaio: 'S-INTERPIANO-PIGNATTE' }, ntetBlocchiCordolo, { serve: { parete: 'blocchi solo nudo intonacato', solaio: 'soletta finito alto' }, fonte: ['neufert', 77], stato: 'verificare', nota: 'Armature solo accennate. ' + NTET_INDICATIVE, parole: 'muratura cordolo interpiano ponte termico' }),
  ntetNodo('NODO-BLOCCHI-ARCHITRAVE', 'Architrave in canaletta di blocchi', [0.6, 1.15], { parete: 'M-MONOSTRATO-LEGGERO' }, ntetBlocchiArchitrave, { serve: { parete: 'blocchi solo nudo' }, fonte: ['neufert', 77], stato: 'verificare', nota: 'Armature solo accennate. ' + NTET_INDICATIVE, parole: 'muratura piattabanda finestra cassero' }),
  ntetNodo('NODO-BLOCCHI-INCROCIO', 'Innesto di un muro interno di blocchi', [1.45, 1.15], { parete: 'M-MONOSTRATO-LEGGERO', tramezzo: 'T-BLOCCHI-LEGGERI' }, ntetBlocchiIncrocio, { serve: { parete: 'blocchi solo nudo', tramezzo: 'muro solo' }, fonte: ['neufert', 77], nota: NTET_PIANTA + ', con l\'esterno in alto. ' + NTET_INDICATIVE, parole: 'muratura angolo ammorsatura collegamento' }),
  ntetNodo('NODO-VETROMATTONE-PIANTA', 'Vetromattone, attacco nella gola', [1.25, 0.6], { parete: 'M-MONOSTRATO-INTONACATO' }, ntetVetroPianta, { serve: { parete: 'blocchi solo nudo' }, fonte: ['neufert', 110], stato: 'verificare', nota: NTET_PIANTA + ', con l\'esterno in alto. ' + NTET_PARTE, parole: 'vetrocemento parete di vetro mattone' }),
  ntetNodo('NODO-VETROMATTONE-SEZIONE', 'Vetromattone, sopra e sotto', [0.6, 1.7], { parete: 'M-MONOSTRATO-INTONACATO' }, ntetVetroSezione, { serve: { parete: 'blocchi solo nudo' }, fonte: ['neufert', 110], stato: 'verificare', nota: NTET_PARTE, parole: 'vetrocemento parete di vetro mattone finestra' })
];
// ---------- strutture di tetto in legno ----------
// retta contro retta: dove si incontrano p + u e q + v
const ntetIncontro = (p, u, q, v) => { const d = u[0] * v[1] - u[1] * v[0], k = ((q[0] - p[0]) * v[1] - (q[1] - p[1]) * v[0]) / d; return [p[0] + u[0] * k, p[1] + u[1] * k]; };
// ntetLegno(t, a, b, s, capoA, capoB): un'asta lungo la linea a-b, spessa s, tagliata ai capi dalla retta [punto, direzione]; senza, a squadra. Dà le sue facce.
// Le aste della struttura si vedono di fianco: bordo di 0,25
function ntetLegno(t, a, b, s, capoA = null, capoB = null, materiale = 'LEGNO-LUNGO') {
  const u = detVerso(a, b), n = [-u[1] * s / 2, u[0] * s / 2], lato = v => [capoA ? ntetIncontro(pSomma(a, v), u, ...capoA) : pSomma(a, v), capoB ? ntetIncontro(pSomma(b, v), u, ...capoB) : pSomma(b, v)], [p, q] = lato(pPer(n, -1)), [m, k] = lato(n), punti = [p, q, k, m];
  t.metti(nodP(t.l, materiale, punti.map(t.punto), { angolo: (Math.round(pAngolo(t.punto(a), t.punto(b))) + 360) % 180, penna: 0.25, spesso: s }));
  return { u, n: pPer(n, 2 / s), sotto: [p, q], sopra: [m, k], punto: (d, su = 0) => pSomma(pSomma(a, pPer(u, d)), pPer(n, 2 * su / s)) };
}
const NTET_SU = [0, 1], NTET_PIANO = [1, 0];
// l'appoggio: muro di mattoni con il cordolo e il dormiente; x è il filo esterno, y la faccia di sopra del cordolo. Il muro va verso l'interno (verso 1)
function ntetAppoggio(t, x, y, { verso = 1, s = 0.35, alto = 0.55, cordolo = 0.25 } = {}) {
  const [a, b] = verso > 0 ? [x, x + s] : [x - s, x]; t.taglio([a, y - alto], [b, y - alto]); t.rett('MATTONI-PIENI', a, y - alto, b, y - cordolo); t.rett('CLS-ARMATO', a, y - cordolo, b, y);
}
// ntetTravetto(t, x1, x2, sotto(x), sv, appoggi): un travetto che sale verso destra, da x1 a squadra fino a x2 a piombo, con l'intaglio su ogni appoggio
// { x, y }: lo spigolo esterno e la faccia di sopra dell'arcareccio. sv: lo spessore misurato in verticale
function ntetTravetto(t, x1, x2, sotto, sv, appoggi, penna = 0.25) {
  const tg = sotto(1) - sotto(0), k = sv * tg / (1 + tg * tg), via = [[x1, sotto(x1)]];
  for (const a of appoggi) { const fine = a.x + (a.y - sotto(a.x)) / tg; via.push([a.x, sotto(a.x)], [a.x, a.y], [Math.min(fine, x2), a.y]); }
  if (via[via.length - 1][0] < x2 - 1e-9) via.push([x2, sotto(x2)]);
  via.push([x2, sotto(x2) + sv], [x1 - k, sotto(x1 - k) + sv]); t.metti(nodP(t.l, 'LEGNO-LUNGO', via.map(t.punto), { angolo: (Math.round(pAngolo(t.punto([0, sotto(0)]), t.punto([1, sotto(1)]))) + 360) % 180, penna, spesso: sv }));
  return { sopra: [[x1 - k, sotto(x1 - k) + sv], [x2, sotto(x2) + sv]], punto: x => [x, sotto(x) + sv / 2] };
}
// i due lati di un tetto simmetrico: disegna(t, 1) a sinistra e, specchiato, a destra
const ntetDue = (t, disegna) => { disegna(t, 1); disegna(t.con(([x, y]) => [-x, y]), -1); };
// il pacchetto di copertura sopra i travetti: due linee, perché gli strati li dice la stratigrafia
function ntetManto(t, a, b, s = 0.14, capoB = [[0, 0], NTET_SU]) {
  const u = detVerso(a, b), n = [-u[1], u[0]], p = pSomma(a, pPer(n, s)), q = ntetIncontro(b, u, ...capoB), k = ntetIncontro(p, u, ...capoB); t.chiusa(0.25, a, q, k, p); const d = pPer(n, s * 0.6); t.linea(0.18, ...pSomma(a, d), ...ntetIncontro(pSomma(a, d), u, ...capoB)); return pSomma(a, pPer(n, s / 2));
}
function ntetTettoLegno(t, tipo) {
  const tipi = { puntoni: { L: 8, g: 38 }, arcarecci: { L: 9, g: 30 }, controcatena: { L: 9, g: 42 } }, c = tipi[tipo], R = c.L / 2, tg = Math.tan(disRad(c.g)), cos = Math.cos(disRad(c.g)), h = 0.18, sv = h / cos, appoggio = tipo === 'arcarecci', trave = 0.2;
  // y = 0: la faccia di sopra del cordolo. La linea di sotto dei travetti passa per il piede
  const y0 = appoggio ? 0.11 : trave, xp = appoggio ? -R + 0.12 : -R + 0.08 + h / Math.sin(disRad(c.g)), sotto = x => y0 + (x - xp) * tg, asse = x => sotto(x) + sv / 2, colmo = [0, asse(0)], sale = appoggio ? -R - 0.5 : xp;
  let falda;
  if (!appoggio) ntetLegno(t, [-R + 0.02, trave / 2], [R - 0.02, trave / 2], trave);
  ntetDue(t, (d, v) => {
    ntetAppoggio(d, -R, 0);
    if (appoggio) {
      const xa = -R * 0.5, ya = sotto(xa - 0.08) + 0.03, yc = sotto(-0.08) + 0.03; falda = ntetTravetto(d, sale, 0, sotto, sv, [{ x: -R + 0.12, y: 0.14 }, { x: xa - 0.08, y: ya }, { x: -0.08, y: yc }]);
      d.rett('LEGNO-TESTA', -R + 0.12, 0, -R + 0.28, 0.14); d.rett('LEGNO-TESTA', xa - 0.08, ya - 0.22, xa + 0.08, ya); ntetLegno(d, [xa, 0], [xa, ya - 0.22], 0.14);
      const m = ntetManto(d, ...falda.sopra); if (v > 0) { t.nota('sx', 'Manto e isolante', m); t.nota('sx', 'Travetti, appoggiati sugli arcarecci', falda.punto(-3.2)); t.nota('sx', 'Arcareccio di mezzo', [xa - 0.04, ya - 0.1]); t.nota('sx', 'Dormiente, ancorato al cordolo', [-R + 0.2, 0.07]); }
    } else {
      const a = [xp, asse(xp)]; falda = ntetLegno(d, a, colmo, h, [[0, trave], NTET_PIANO], [[0, 0], NTET_SU]);
      // falso puntone: porta la falda oltre il muro, con una pendenza più dolce
      const xf = xp + 1.5, su = asse(xf) + sv / 2, piede = [-R - 0.45, trave + 0.02], f = ntetLegno(d, piede, [xf, su], 0.1, null, [falda.sopra[0], falda.u]); const q = ntetManto(d, f.sopra[0], f.sopra[1], 0.12, [f.sopra[1], [-falda.u[1], falda.u[0]]]); ntetManto(d, f.sopra[1], [0, f.sopra[1][1] + (0 - f.sopra[1][0]) * tg], 0.12);
      if (v > 0) { t.nota('sx', 'Manto e isolante', q); t.nota('sx', 'Travetti: spingono sul solaio', falda.punto(2.4)); t.nota('sx', 'Falso puntone', f.punto(0.9)); t.nota('sx', 'Solaio o catena, che tiene la spinta', [-R + 0.5, trave / 2]); }
    }
  });
  if (appoggio) { const yc = sotto(-0.08) + 0.03; t.rett('LEGNO-TESTA', -0.08, yc - 0.26, 0.08, yc); ntetLegno(t, [0, 0], [0, yc - 0.26], 0.16); t.rett('CLS-ARMATO', -R + 0.35, -0.2, R - 0.35, 0); t.nota('dx', 'Arcareccio di colmo', [0.04, yc - 0.12]); t.nota('dx', 'Montante, sopra un muro', [0.04, yc * 0.45]); t.nota('dx', 'Solaio', [R * 0.6, -0.1]); t.taglio([-0.15, -0.75], [0.15, -0.75]); t.rett('MATTONI-PIENI', -0.15, -0.75, 0.15, -0.2); }
  if (tipo === 'controcatena') { const yk = asse(0) * 0.62, xk = (yk - y0 - sv / 2) / tg + xp, e = 0.25; ntetLegno(t, [xk - e * 0.2, yk], [-xk + e * 0.2, yk], 0.18); for (const v of [1, -1]) for (const d of [-0.04, 0.05]) t.metti(libPieno(libCurva(...t.punto([v * (xk + 0.05 + d), yk + d * tg * 0.9]), 0.015, 0.015, 0, 330, 11))); t.nota('dx', ['Controcatena: due tavoloni', 'ai lati dei travetti, imbullonati'], [0.9, yk]); t.quota([-R, -0.55], [R, -0.55], -6); }
  else t.quota([-R, appoggio ? -0.75 : -0.55], [R, appoggio ? -0.75 : -0.55], -6);
  t.nota('dx', 'Cordolo', [R - 0.1, -0.12], true);
}
function ntetCapriata(t, tipo) {
  const R = tipo === 'saette' ? 4.5 : 3, g = 24, tg = Math.tan(disRad(g)), cos = Math.cos(disRad(g)), c = 0.22, h = 0.2, sv = h / cos, mw = 0.16, piede = -R + 0.3, asse = x => c + (x - piede) * tg + 0.02, yc = c / 2, colmo = asse(0);
  ntetLegno(t, [-R + 0.02, yc], [R - 0.02, yc], c);
  const luce = 0.06, testa = colmo + sv / 2 + 0.06, m = [[-mw / 2, c + luce], [mw / 2, c + luce], [mw / 2, testa], [-mw / 2, testa]];
  t.metti(nodP(t.l, 'LEGNO-LUNGO', m.map(t.punto), { angolo: 90, penna: 0.25 }));
  let p; const arc = tipo === 'saette' ? [0.12, 1.55, 3.1, 4.5] : [0.12, 1.55, 2.98];
  ntetDue(t, (d, v) => {
    ntetAppoggio(d, -R - 0.03, 0, { s: 0.4 });
    p = ntetLegno(d, [piede, asse(piede)], [0, colmo], h, [[0, c], NTET_PIANO], [[-mw / 2, 0], NTET_SU]);
    if (tipo === 'saette') { const q = -R * 0.5; ntetLegno(d, [0, c + 0.32], [q, asse(q)], 0.15, [[-mw / 2, 0], NTET_SU], [p.sotto[0], p.u]); }
    // arcarecci con il gattello che li ferma, travetti, manto
    const L = pDist(...p.sopra);
    for (const k of arc.slice(0, -1).concat(arc[arc.length - 1] / cos * 0.985 - 0.14)) { const b = pSomma(p.sopra[0], pPer(p.u, k)), s = (x, y) => pSomma(pSomma(b, pPer(p.u, x)), pPer(p.n, y)); d.pezzo('LEGNO-TESTA', [s(0, 0), s(0.12, 0), s(0.12, 0.16), s(0, 0.16)]); if (k > 0.1 || k < L - 0.3) d.pezzo('LEGNO-TESTA', [s(-0.09, 0), s(0, 0), s(0, 0.08)]); }
    const a = pSomma(pSomma(p.sopra[0], pPer(p.u, -0.85)), pPer(p.n, 0.2)), b = ntetIncontro(a, p.u, [0, 0], NTET_SU), tr = ntetLegno(d, a, b, 0.08, null, [[0, 0], NTET_SU]), q = ntetManto(d, tr.sopra[0], tr.sopra[1], 0.12);
    if (v > 0) { t.nota('sx', 'Manto e isolante', q); t.nota('sx', 'Travetti', tr.punto(0.5)); t.nota('sx', 'Arcareccio con il gattello', pSomma(pSomma(p.sopra[0], pPer(p.u, 1.61)), pPer(p.n, 0.08))); t.nota('sx', 'Puntone', p.punto(1.0)); t.nota('sx', 'Appoggio su cordolo, testa all\'aria', [-R + 0.1, 0.0]); }
  });
  // la staffa che tiene la catena appesa al monaco
  for (const x of [-mw / 2 - 0.006, mw / 2 + 0.006]) t.ferro(0.008, [x, -0.01], [x, c + luce + 0.3]); t.ferro(0.008, [-mw / 2 - 0.01, -0.008], [mw / 2 + 0.01, -0.008]);
  t.nota('dx', 'Monaco, staccato dalla catena', [0.03, colmo * 0.72]); t.nota('dx', 'Staffa', [mw / 2 + 0.006, c + 0.24]); t.nota('dx', 'Catena, che tiene la spinta', [R * 0.55, yc]); if (tipo === 'saette') t.nota('dx', 'Saetta', [R * 0.3, c + 0.32 + (asse(-R * 0.5) - c - 0.32) * 0.6]); t.nota('dx', 'Cordolo', [R - 0.15, -0.1], true);
  t.quota([-R - 0.03, -0.55], [R + 0.03, -0.55], -6);
}
function ntetReticolare(t) {
  const R = 4.5, g = 18, tg = Math.tan(disRad(g)), h = 0.14, s = 0.1, x0 = -R + 0.12, cos = Math.cos(disRad(g)), asse = x => h / 2 + (x - x0) * tg + 0.06, colmo = asse(0);
  const piastra = (d, x, y, w = 0.26, a = 0.16) => { d.buco(x - w / 2, y - a / 2, x + w / 2, y - a / 2, x + w / 2, y + a / 2, x - w / 2, y + a / 2); d.chiusa(0.35, [x - w / 2, y - a / 2], [x + w / 2, y - a / 2], [x + w / 2, y + a / 2], [x - w / 2, y + a / 2]); };
  ntetLegno(t, [x0 - 0.1, h / 2], [-x0 + 0.1, h / 2], h); let p;
  ntetDue(t, (d, v) => {
    ntetAppoggio(d, -R, 0); p = ntetLegno(d, [x0 - 0.75, asse(x0 - 0.75)], [0, colmo], h, null, [[0, 0], NTET_SU]); const bassa = [[0, h], NTET_PIANO], alta = [p.sotto[0], p.u], xm = -R * 0.55, xg = -R * 0.33;
    ntetLegno(d, [xg - 0.05, h / 2], [xm, asse(xm)], s, bassa, alta); ntetLegno(d, [xg + 0.05, h / 2], [-0.03, colmo], s, bassa, alta);
    piastra(d, xg, h * 0.9, 0.4, 0.2); piastra(d, x0 + 0.12, h * 0.95, 0.46, 0.2); piastra(d.con(([x, y]) => pSomma([xm, asse(xm) - 0.03], [x * cos - y * Math.sin(disRad(g)), x * Math.sin(disRad(g)) + y * cos])), 0, 0, 0.34, 0.2);
    const m = ntetManto(d, p.sopra[0], [0, p.sopra[1][1]], 0.12); if (v > 0) { t.nota('sx', 'Manto e arcarecci', m); t.nota('sx', 'Corrente superiore', p.punto(1.3)); t.nota('sx', 'Diagonali', [(xm + xg) / 2, (asse(xm) + h) / 2]); t.nota('sx', 'Cordolo', [-R + 0.15, -0.1], true); }
  });
  piastra(t, 0, colmo - 0.08, 0.36, 0.26); t.nota('dx', 'Piastre chiodate o bullonate', [0.15, colmo - 0.1]); t.nota('dx', 'Corrente inferiore', [1, h / 2]); t.nota('dx', 'Capriate ogni 0,80-1,20 m, controventate', [1.6, asse(-1.6)]);
  t.quota([-R, -0.55], [R, -0.55], -6);
}
const NTET_TETTO = { stato: 'verificare', nota: 'Nessun dimensionamento. ' + NTET_INDICATIVE, parole: 'copertura legno falda struttura orditura' };
const NTET_NODI_STRUTTURE = [
  ntetNodo('NODO-TETTO-PUNTONI', 'Tetto a travetti contrapposti', [9.05, 4.05], {}, t => ntetTettoLegno(t, 'puntoni'), { ...NTET_TETTO, fonte: [['neufert', 86], ['neufert', 87]] }),
  ntetNodo('NODO-TETTO-CONTROCATENA', 'Tetto a travetti con controcatena', [10.1, 4.95], {}, t => ntetTettoLegno(t, 'controcatena'), { ...NTET_TETTO, fonte: [['neufert', 86], ['neufert', 87]], parole: NTET_TETTO.parole + ' sottotetto mansarda' }),
  ntetNodo('NODO-TETTO-ARCARECCI', 'Tetto ad arcarecci su montanti', [10.3, 3.85], {}, t => ntetTettoLegno(t, 'arcarecci'), { ...NTET_TETTO, fonte: ['neufert', 86] }),
  ntetNodo('NODO-TETTO-CAPRIATA', 'Capriata semplice con monaco', [7.85, 2.55], {}, t => ntetCapriata(t, 'semplice'), { ...NTET_TETTO, fonte: ['neufert', 86], parole: NTET_TETTO.parole + ' puntone catena arcarecci' }),
  ntetNodo('NODO-TETTO-CAPRIATA-SAETTE', 'Capriata con monaco e saette', [10.85, 3.25], {}, t => ntetCapriata(t, 'saette'), { ...NTET_TETTO, fonte: [['neufert', 86], ['propria']], parole: NTET_TETTO.parole + ' puntone catena arcarecci palladiana' }),
  ntetNodo('NODO-TETTO-RETICOLARE', 'Capriata reticolare con piastre', [10.4, 2.4], {}, ntetReticolare, { ...NTET_TETTO, fonte: ['neufert', 87], parole: NTET_TETTO.parole + ' prefabbricata travatura' })
];
// ---------- giunti di carpenteria ----------
function ntetPuntoneCatena(t) {
  const g = 26, c = 0.22, h = 0.2, A = [0.1, c], prof = 0.05, a = disRad(270 + g / 2), u = [Math.cos(disRad(g)), Math.sin(disRad(g))], n = [-u[1], u[0]], B = pSomma(A, pPer([Math.cos(a), Math.sin(a)], prof / -Math.sin(a))), C = [A[0] + h / Math.sin(disRad(g)), c], L = 1.25, sx = -0.12, dx = 1.15, P = pSomma(A, pPer(u, L)), Q = pMeno(P, pPer(n, h)), s = (x, y) => pSomma(pSomma(A, pPer(u, x)), pPer(n, y));
  t.taglio([dx, 0], [dx, c]); t.taglio(P, Q); t.taglio([0, -0.55], [0.4, -0.55]);
  t.rett('MATTONI-PIENI', 0, -0.55, 0.4, -0.25); t.rett('CLS-ARMATO', 0, -0.25, 0.4, -0.05); t.rett('LEGNO-TESTA', 0.05, -0.05, 0.35, 0);
  t.pezzo('LEGNO-LUNGO', [[sx, 0], [dx, 0], [dx, c], C, B, A, [sx, c]]); t.pezzo('LEGNO-LUNGO', [A, B, C, Q, P], g);
  t.bullone(s(0.3, 0), [s(0.3, 0)[0] + 0.105, 0], 0.012); t.ferro(0.012, [0.2, 0.06], [0.2, -0.2]);
  t.pezzo('LEGNO-TESTA', [s(0.62, 0), s(0.78, 0), s(0.78, 0.2), s(0.62, 0.2)], g); t.pezzo('LEGNO-TESTA', [s(0.5, 0), s(0.62, 0), s(0.62, 0.11)], g);
  t.nota('sx', 'Arcareccio con il gattello', s(0.66, 0.14)); t.nota('sx', 'Puntone', s(0.42, -0.06)); t.nota('sx', 'Dente, sulla bisettrice dell\'angolo', pMedio(A, B)); t.nota('sx', 'La catena sporge oltre il dente', [0, c * 0.4]); t.nota('sx', 'Appoggio di legno durevole', [0.1, -0.025]); t.nota('sx', 'Cordolo', [0.15, -0.17]);
  t.nota('dx', 'Catena', [0.95, c / 2]); t.nota('dx', 'Bullone: tiene unito, non porta', [0.42, 0.1]);
}
function ntetMonacoCatena(t) {
  const c = 0.22, m = 0.16, luce = 0.05, alto = 1, w = 0.75, g = 32, u = [-Math.cos(disRad(g)), Math.sin(disRad(g))], h = 0.15, e = 0.03;
  t.taglio([-w, 0], [-w, c]); t.taglio([w, 0], [w, c]); t.taglio([-m / 2, alto], [m / 2, alto]);
  t.rett('LEGNO-LUNGO', -w, 0, w, c);
  // la saetta entra nel monaco con un dente; il monaco ha l'intaglio
  const y0 = c + luce + 0.16, pi = [-m / 2, y0], ps = [-m / 2, y0 + h / Math.cos(disRad(g))], d = [-m / 2 + e, y0 + 0.03], L = 0.68, n = [u[1], -u[0]], fs = pSomma(ps, pPer(u, L)), q = ntetIncontro(pi, u, fs, n), sp = ([x, y]) => [-x, y];
  t.pezzo('LEGNO-LUNGO', [[-m / 2, c + luce], [m / 2, c + luce], sp(pi), sp(d), sp(ps), [m / 2, alto], [-m / 2, alto], ps, d, pi], 90);
  for (const v of [p => p, sp]) { t.taglio(v(fs), v(q)); t.pezzo('LEGNO-LUNGO', [pi, d, ps, fs, q].map(v), v([1, 0])[0] > 0 ? 180 - g : g); }
  const k = 0.008, ya = c + luce + 0.1; for (const x of [-m / 2 - k / 2, m / 2 + k / 2]) t.ferro(k, [x, -k], [x, y0 - 0.02]); t.ferro(k, [-m / 2 - k, -k / 2], [m / 2 + k, -k / 2]); t.bullone([-m / 2 - k, ya], [m / 2 + k, ya], 0.01);
  t.nota('sx', 'Saetta', pSomma(pMedio(ps, pi), pPer(u, 0.35))); t.nota('sx', 'Dente nel monaco', [-m / 2 + 0.012, y0 + 0.08]); t.nota('sx', ['Il monaco non tocca la catena:', 'la tiene appesa'], [-m / 2 + 0.03, c + luce / 2]); t.nota('sx', 'Catena', [-0.5, c / 2]); t.nota('dx', 'Monaco', [0.04, 0.85]); t.nota('dx', 'Staffa di acciaio, imbullonata al monaco', [m / 2 + k / 2, ya + 0.05]); t.nota('dx', 'Staffa che passa sotto la catena', [m / 2 + k / 2, 0.06]);
}
function ntetMonacoColmo(t) {
  const g = 26, m = 0.16, h = 0.2, u = [-Math.cos(disRad(g)), -Math.sin(disRad(g))], sv = h / Math.cos(disRad(g)), testa = 0.14, e = 0.03, L = 0.75, y1 = 0, y2 = sv, basso = -0.5, sp = ([x, y]) => [-x, y], pi = [-m / 2, y1], ps = [-m / 2, y2], n = [-u[1], u[0]], fs = pSomma(ps, pPer(u, L)), q = ntetIncontro(pi, u, fs, n), d = [-m / 2 + e, y2 - 0.035], top = y2 + testa;
  t.taglio([-m / 2, basso], [m / 2, basso]); t.pezzo('LEGNO-LUNGO', [[-m / 2, basso], [m / 2, basso], sp(pi), sp(d), sp(ps), [m / 2, top], [-m / 2, top], ps, d, pi], 90);
  for (const v of [p => p, sp]) { t.taglio(v(fs), v(q)); t.pezzo('LEGNO-LUNGO', [pi, d, ps, fs, q].map(v), v([1, 0])[0] > 0 ? g : 180 - g); }
  t.rett('LEGNO-TESTA', -0.09, top, 0.09, top + 0.2);
  // piastra a tre vie, sulle due facce, con i bulloni
  const asse = pMedio(pi, ps), b = pSomma(asse, pPer(u, 0.3)), w = 0.03, o = (p, v, k) => pSomma(p, pPer([-v[1], v[0]], k)), a1 = ntetIncontro(o(b, u, -w), u, [0, 0], NTET_SU), a2 = ntetIncontro(o(b, u, w), u, [-w, 0], NTET_SU); t.chiusa(0.35, a1, o(b, u, -w), o(b, u, w), a2, [-w, -0.3], [w, -0.3], sp(a2), sp(o(b, u, w)), sp(o(b, u, -w)));
  for (const p of [pSomma(asse, pPer(u, 0.1)), pSomma(asse, pPer(u, 0.24))].flatMap(p => [p, sp(p)]).concat([[0, -0.08], [0, -0.24]])) t.tondo(p, Math.max(0.009, detMm(0.5, t.l)), { pieno: true });
  t.nota('sx', 'Arcareccio di colmo', [-0.05, top + 0.12]); t.nota('sx', 'Dente nel monaco', [-m / 2 + 0.012, y2 - 0.05]); t.nota('sx', 'Puntone', pSomma(pSomma(asse, pPer(u, 0.5)), [0, 0.02])); t.nota('dx', 'Testa del monaco, oltre i puntoni', [0.03, top - 0.05]); t.nota('dx', 'Piastra a tre vie sulle due facce', [0.02, -0.16]); t.nota('dx', 'Monaco', [0.05, -0.4]);
}
function ntetColmoTravetti(t) {
  const g = 35, h = 0.18, c = Math.cos(disRad(g)), sv = h / c, L = 0.75, u = [Math.cos(disRad(g)), Math.sin(disRad(g))], sp = ([x, y]) => [-x, y], n = [-u[1], u[0]];
  // a mezzo legno: il travetto di sinistra arriva fino alla faccia di sopra dell'altro; quello di destra gli passa dietro
  const cima = [0, sv], giu = [0, 0], da = ntetIncontro(giu, u, cima, [u[0], -u[1]]), fs = pSomma(cima, pPer(u, -L)), fi = ntetIncontro(giu, u, fs, n);
  t.taglio(fs, fi); t.taglio(sp(fs), sp(fi)); t.pezzo('LEGNO-LUNGO', [fi, da, cima, fs], g); t.pezzo('LEGNO-LUNGO', [sp(fi), giu, da, sp(fs)], 180 - g); t.via(0.18, 'tratteggiata', ...giu, ...sp(da), ...cima);
  t.tondo([0, sv / 2], 0.018, { penna: 0.35 }); t.foro(0, sv / 2, 0.018); t.metti({ tipo: 'polilinea', chiusa: true, tipoLinea: 'tratteggiata', penna: 0.25, punti: [[-0.62, -0.38], [0.62, -0.38], [0.62, -0.24], [-0.62, -0.24]].map(t.punto) }); for (const v of [1, -1]) for (const q of [0.03, -0.03]) t.tondo([v * (0.45 + q * 0.6), -0.31 + q], Math.max(0.008, detMm(0.45, t.l)), { pieno: true });
  t.nota('sx', 'Giunto a mezzo legno', [-0.05, sv * 0.55]); t.nota('sx', 'Travetto', [-0.42, -0.2]); t.nota('dx', 'Cavicchio di legno duro o bullone', [0.016, sv / 2]); t.nota('dx', 'Travetto', [0.38, -0.17]); t.nota('dx', 'Tavola di collegamento, sul retro', [0.25, -0.31]);
}
function ntetArcareccio(t) {
  const g = 30, tg = Math.tan(disRad(g)), c = Math.cos(disRad(g)), h = 0.18, sv = h / c, b = 0.16, H = 0.24, prof = 0.035, sotto = x => (x + b / 2) * tg - prof, x1 = -0.6, x2 = 0.62, k = sv * tg * c * c, basso = -0.75, fine = -b / 2 + prof / tg, pend = [c, c * tg];
  const A = [x1, sotto(x1)], As = [x1 - k, sotto(x1 - k) + sv], B = [x2, sotto(x2)], Bs = [x2 - k, sotto(x2 - k) + sv]; t.taglio(A, As); t.taglio(B, Bs); t.taglio([-0.07, basso], [0.07, basso]);
  t.pezzo('LEGNO-LUNGO', [A, [-b / 2, -prof], [-b / 2, 0], [fine, 0], B, Bs, As], g); t.rett('LEGNO-TESTA', -b / 2, -H, b / 2, 0); t.rett('LEGNO-LUNGO', -0.07, basso, 0.07, -H, 90); t.linea(0.13, -0.025, -H, -0.025, -H + 0.07, 0.025, -H + 0.07, 0.025, -H);
  const q = [-0.055, sotto(-0.055) + sv], v = [pend[1], -pend[0]]; t.ferro(0.008, q, pSomma(q, pPer(v, 0.26))); for (const z of [-1, 1]) { t.chiusa(0.25, [z * 0.07, -H - 0.17], [z * b / 2 + z * 0.0, -H - 0.17], [z * b / 2, -H + 0.08], [z * 0.07, -H + 0.08]); }
  t.nota('sx', 'Travetto', [-0.38, sotto(-0.38) + sv / 2]); t.nota('sx', ['Intaglio sull\'arcareccio,', 'non oltre un quinto dell\'altezza'], [-b / 2 + 0.02, 0]); t.nota('sx', 'Piastre ai lati del montante', [-0.075, -H - 0.1]); t.nota('dx', 'Vite o chiodo lungo', pSomma(q, pPer(v, 0.02))); t.nota('dx', 'Arcareccio', [0.05, -0.1]); t.nota('dx', 'Tenone del montante', [0.02, -H + 0.04]); t.nota('dx', 'Montante', [0.03, basso + 0.12]);
}
const NTET_GIUNTO = { stato: 'verificare', nota: 'Nessun dimensionamento. ' + NTET_INDICATIVE, parole: 'carpenteria legno tetto incastro capriata unione' };
const NTET_NODI_GIUNTI_LEGNO = [
  ntetNodo('NODO-GIUNTO-PUNTONE-CATENA', 'Puntone e catena, con il dente', [1.5, 1.5], {}, ntetPuntoneCatena, { ...NTET_GIUNTO, fonte: [['neufert', 87], ['propria']] }),
  ntetNodo('NODO-GIUNTO-MONACO-CATENA', 'Monaco, saette e catena con staffa', [1.65, 1.2], {}, ntetMonacoCatena, { ...NTET_GIUNTO, fonte: [['neufert', 86], ['propria']] }),
  ntetNodo('NODO-GIUNTO-MONACO-PUNTONI', 'Monaco e puntoni al colmo', [1.6, 1.15], {}, ntetMonacoColmo, { ...NTET_GIUNTO, fonte: [['neufert', 87], ['propria']] }),
  ntetNodo('NODO-GIUNTO-COLMO-TRAVETTI', 'Travetti al colmo, a mezzo legno', [1.35, 0.65], {}, ntetColmoTravetti, { ...NTET_GIUNTO, fonte: ['neufert', 87] }),
  ntetNodo('NODO-GIUNTO-ARCARECCIO', 'Travetto, arcareccio e montante', [1.4, 1.45], {}, ntetArcareccio, { ...NTET_GIUNTO, fonte: [['neufert', 86], ['neufert', 87]] })
];
// ---------- tetti verdi ----------
// gli strati di un tetto verde, divisi alla guaina: sopra c'è ciò che si toglie lungo i bordi
function ntetVerde(strati) { const c = naltTetto(strati), gua = Math.max(0, c.gua.i); return { ...c, gua: c.p[gua], iso: c.p[c.iso.i], porta: c.p[c.porta.i], terra: c.p.filter((s, i) => i < gua), base: c.p.filter((s, i) => i >= gua), dren: c.p.find(s => s.materiale === 'DRENANTE'), suolo: c.p.find(s => s.materiale === 'TERRA-COLTIVO') }; }
// una lamiera forata piegata a L, che tiene la terra e lascia passare l'acqua: x è la faccia, y il piede, alta h
function ntetBordoForato(t, x, y, h, verso = 1) { t.linea(0.35, x + verso * 0.1, y + 0.004, x, y + 0.004, x, y + h); for (let k = y + 0.03; k < y + h - 0.02; k += 0.025) t.nero(x - 0.004, k, x + 0.004, k, x + 0.004, k + 0.01, x - 0.004, k + 0.01); }
function ntetVerdeParete(t, n, l) {
  const m = naltMuro(n.parete.strati), c = ntetVerde(n.tetto.strati), X = v => -v, xp = X(m.porta.da), xq = X(m.porta.a), hz = 0.15, xz = xp + 0.1, alto = 0.55, dx = 1.05, basso = -c.s - 0.2, xg = xz + 0.5, yg = -c.gua.da, q = t.con(([x, y]) => [-x, y]);
  t.taglio([0, alto], [X(m.s), alto]); t.taglio([xp, basso], [X(m.s), basso]); t.taglio([dx, 0], [dx, -c.s]);
  q.inpiedi(m.p.filter(s => s.da < m.porta.da - 1e-6), hz + 0.02, alto); t.rett(m.porta.materiale, xq, -c.porta.da, xp, alto, 90); t.rett(m.porta.materiale, xq, basso, xp, -c.porta.a, 90); q.inpiedi(m.int, basso, -c.porta.a); q.inpiedi(m.int, -c.porta.da, alto);
  t.rett('XPS', xp, -c.porta.da, xz, hz, 90); c.base.forEach((s, i) => { if (s === c.porta) t.rett(s.materiale, xq, -s.a, dx, -s.da); else if (mtrDi(s.materiale).linea) { if (i) t.telo(s.materiale, [xz, -s.da], [dx, -s.da]); } else t.rett(s.materiale, s.da > c.porta.da ? xp : xz, -s.a, dx, -s.da); });
  const r = 0.03; t.poli('XPS', 0, xz, yg, xz + r, yg, xz, yg + r); t.telo('GUAINA', [xz + 0.002, hz], [xz + 0.002, yg + r], [xz + r, yg + 0.002], [dx, yg + 0.002]);
  const d = c.dren; t.terra('GHIAIA', xz + r, yg, xg, yg, xg, 0, xz + 0.004, 0, xz + 0.004, yg + r); t.linea(0.18, xz + 0.004, 0, xg, 0);
  for (const s of c.terra) if (mtrDi(s.materiale).linea) t.telo(s.materiale, [xz + 0.05, -s.da], [dx, -s.da]); else t.rett(s.materiale, xg, -s.a, dx, -s.da);
  ntetBordoForato(t, xg, -d.da, d.da + 0.01); t.suolo(xg, 0, dx, 0); ntetErba(t, xg + 0.02, dx, 0, { alta: 0.09 });
  t.telo('LAMIERA', [xp, hz + 0.02], [0.015, hz + 0.02], [0.015, hz - 0.05], [0.025, hz - 0.06]);
  t.quota([xz, hz - 0.02], [xg, hz - 0.02], 10); t.quota([xg - 0.1, 0], [xg - 0.1, hz], 0);
  t.nota('sx', 'Parete con cappotto', [X(m.porta.a) + 0.08, alto - 0.08]); t.nota('sx', 'Scossalina sopra il risvolto', [0.015, hz - 0.02]); t.nota('sx', ['Guaina risvoltata almeno', '15,00 cm sopra la ghiaia'], [xz + 0.002, 0.07]); t.nota('sx', 'Fascia di ghiaia, larga 50,00 cm', [xz + 0.12, -0.05]); t.nota('sx', 'Zoccolo di isolante che non assorbe', [xp + 0.05, yg - 0.05]); t.nota('dx', 'Bordo di lamiera forata', [xg, -0.03]);
  return { strati: n.tetto.strati, asse: 'o', da: 0, verso: -1, lungo: xg + 0.22, cima: 0.2 };
}
function ntetVerdeScarico(t, n, l) {
  const c = ntetVerde(n.tetto.strati), L = 0.75, r = 0.05, k = 0.006, w = 0.16, g = w + 0.25, yg = -c.gua.da, iso = c.iso, bar = c.p.find((s, i) => s.da >= iso.a - 1e-9 && mtrDi(s.materiale).linea) || iso, yb = -bar.da, basso = -c.s - 0.16, f = 0.11;
  for (const v of [-1, 1]) {
    const q = t.con(([x, y]) => [v * x, y]); q.taglio([L, 0], [L, -c.s]);
    for (const s of c.terra) if (mtrDi(s.materiale).linea) q.telo(s.materiale, [g, 0.01], [g, -s.da], [L, -s.da]); else q.rett(s.materiale, s === c.dren ? w : g, -s.a, L, -s.da);
    q.terra('GHIAIA', w, -c.dren.da, g, -c.dren.da, g, 0, w, 0); q.linea(0.18, w, 0, g, 0);
    for (const s of c.base) { if (s === c.gua) q.telo(s.materiale, [r + 0.03, yg], [L, yg]); else if (mtrDi(s.materiale).linea) q.telo(s.materiale, [r + 0.03, -s.da], [L, -s.da]); else q.rett(s.materiale, s.da >= bar.da - 1e-6 ? f : r + k, -s.a, L, -s.da); }
    q.rett('PUR', r + k, -c.s, f, yb - k); q.nero(r, basso, r + k, basso, r + k, yb - k, 0.17, yb - k, 0.17, yb, r, yb); q.nero(r - 0.01, yb - 0.06, r - 0.004, yb - 0.06, r - 0.004, yb + 0.02, r + k, yb + 0.04, r + k, yg - k, 0.17, yg - k, 0.17, yg, r - 0.01, yg);
    // pozzetto di ispezione: pareti forate fino al drenaggio, coperchio
    q.linea(0.5, w - 0.04, yg + 0.006, w, yg + 0.006, w, 0.01); for (let y = yg + 0.03; y < -c.dren.da - 0.005; y += 0.02) q.nero(w - 0.006, y, w + 0.006, y, w + 0.006, y + 0.009, w - 0.006, y + 0.009);
    ntetErba(q, g + 0.02, L, 0, { alta: 0.09 }); q.suolo(g, 0, L, 0);
  }
  t.rett('CLS-ARMATO', -w - 0.01, 0.01, w + 0.01, 0.05); t.taglio([-r - 0.01, basso], [r + 0.01, basso]); t.chiusa(0.25, [-r + 0.012, yg + 0.002], [r - 0.012, yg + 0.002], [r - 0.02, yg + 0.04], [-r + 0.02, yg + 0.04]); for (const x of [-0.02, 0, 0.02]) t.vista([x, yg + 0.002], [x, yg + 0.04]); t.via(0.13, 'tratto-punto', 0, basso - 0.03, 0, 0.08);
  t.quota([-w, 0.05], [w, 0.05], 5);
  t.nota('sx', 'Coperchio, sempre raggiungibile', [-0.1, 0.03]); t.nota('sx', 'Ghiaia intorno al pozzetto', [-w - 0.1, -0.03]); t.nota('sx', 'Pozzetto con pareti forate', [-w, -c.dren.da - 0.03]); t.nota('sx', 'Griglia contro le foglie', [-0.02, yg + 0.03]); t.nota('sx', ['Imbuto doppio: sulla guaina', 'e sulla barriera al vapore'], [-0.15, yg - 0.003]); t.nota('sx', 'Isolante intorno al tubo', [-(r + f) / 2, (yb - c.s) / 2 - 0.05]); t.nota('sx', 'Tubo di scarico', [-r, basso + 0.05], true);
  return { strati: n.tetto.strati, asse: 'o', da: 0, verso: -1, lungo: L - 0.12, cima: 0.2 };
}
function ntetVerdeGronda(t, n, l) {
  const g = 15, c = ntetVerde(n.tetto.strati), f = c.p, D = c.s, h = 0.2, x1 = -0.62, S = 1.15, F = naltFalda(t, [0, 0], g), muro = 0.3, q = (x, y) => F.quota(x, y), basso = -0.75, tav = f[f.length - 1], iso = c.iso, xb = x1 + 0.05;
  // Y = 0: la faccia di sopra del travetto; sopra il tavolato e gli altri strati. Il muro ha il filo esterno a x = 0
  t.taglio([0, basso], [muro, basso]); F.taglio([S, D], [S, -h]);
  const yc = q(0, -h) - 0.1; t.rett('BLOCCHI-LATERIZIO', 0, basso, muro, yc - 0.2); t.rett('CLS-ARMATO', 0, yc - 0.2, muro, yc); t.pezzo('LEGNO-TESTA', [[0.07, yc], [0.21, yc], [0.21, q(0.21, -h)], [0.07, q(0.07, -h)]]);
  F.pezzo('LEGNO-LUNGO', [[x1, -0.1], [-0.3, -h], [S, -h], [S, 0], [x1, 0]]);
  F.stesi([tav], [x1, S], { cima: D }); const top = tav.da, su = y => D - y; 
  for (const s of f) { if (s === tav) continue; if (mtrDi(s.materiale).linea) { if (s.materiale !== 'FILTRO') F.telo(s.materiale, [s === c.gua ? xb : x1 + 0.1, su(s.da)], [S, su(s.da)]); } else if (s === iso) F.rett(s.materiale, xb, su(s.a), S, su(s.da)); else F.rett(s.materiale, xb + 0.3, su(s.a), S, su(s.da)); }
  // bordo: tavola contro la spinta, guaina risvoltata, ghiaia con il tubo che raccoglie l'acqua
  F.rett('LEGNO-TESTA', x1, su(top), xb, D + 0.02, 90); F.terra('GHIAIA', xb, su(c.gua.da), xb + 0.3, su(c.gua.da), xb + 0.3, D, xb, D); F.telo('GUAINA', [xb + 0.002, su(c.gua.da)], [xb + 0.002, D + 0.022], [x1 - 0.005, D + 0.022]); F.telo('LAMIERA', [xb + 0.02, D + 0.03], [x1 - 0.01, D + 0.03], [x1 - 0.01, su(top) - 0.04], [x1 - 0.025, su(top) - 0.05]);
  F.telo('FILTRO', [xb + 0.01, D - 0.005], [xb + 0.3, D - 0.005], [xb + 0.3, su(c.dren.da)], [S, su(c.dren.da)]); F.tubo(xb + 0.1, su(c.gua.da) + 0.055, 0.04); F.linea(0.18, xb, D, xb + 0.3, D); F.suolo(xb + 0.3, D, S, D); 
  ntetErba(t, F.punto([xb + 0.33, D])[0] - t.punto([0, 0])[0], F.punto([S - 0.02, D])[0] - t.punto([0, 0])[0], x => q(x, D), { alta: 0.09 });
  F.rett('LEGNO-TESTA', 0.45, su(c.gua.da), 0.5, su(c.gua.da) + c.dren.spessore + 0.04);
  t.nota('sx', 'Scossalina del bordo', F.punto([x1 + 0.02, D + 0.03])); t.nota('sx', 'Ghiaia, con il tubo che raccoglie', F.punto([xb + 0.2, D - 0.04])); t.nota('sx', ['Tavola di bordo, ancorata:', 'regge la terra'], F.punto([x1 + 0.025, su(top) + 0.06])); t.nota('sx', 'Travetto', F.punto([-0.25, -0.1])); t.nota('dx', 'Dormiente e cordolo', [0.17, yc + 0.04]); t.nota('dx', 'Traverse contro lo scivolamento', F.punto([0.475, su(c.gua.da) + 0.03]));
  const X = F.punto([S - 0.14, D])[0]; return { strati: f, asse: 'o', da: q(X, D), verso: -1, lungo: X, cima: F.punto([S, D])[1] + 0.16, pendenza: Math.tan(disRad(g)) };
}
function ntetVerdePercorso(t, n, l) {
  const c = ntetVerde(n.tetto.strati), sx = -0.95, dx = 0.85, yd = -c.dren.da, s = 0.08, alto = 0.05, H = -yd + alto, las = 0.05, sab = 0.04;
  t.taglio([sx, 0], [sx, -c.s]); t.taglio([dx, 0], [dx, -c.s]); t.stesi(c.base, [sx, dx]); t.stesi([c.dren], [sx, dx]); t.telo('FILTRO', [sx, yd], [dx, yd]);
  // elemento a L: il piede sta sotto il percorso, che lo tiene fermo
  const y0 = yd + 0.002; t.pezzo('CLS-ARMATO', [[-0.3, y0], [0, y0], [0, y0 + H], [-s, y0 + H], [-s, y0 + s + 0.04], [-s - 0.04, y0 + s], [-0.3, y0 + s]]);
  const ys = -las - sab; t.terra('GHIAIA', sx, yd, -0.3, yd, -0.3, y0 + s, -s - 0.04, y0 + s, -s, y0 + s + 0.04, -s, ys, sx, ys); t.linea(0.18, sx, ys, -s, ys); t.rett('SABBIA', sx, ys, -s, -las); for (let x = -s; x > sx + 0.01; x -= 0.4) t.rett('LASTRE-PIETRA', Math.max(sx, x - 0.395), -las, x - 0.005, 0);
  t.terra('TERRA-COLTIVO', 0, yd, dx, yd, dx, 0, 0, 0); t.suolo(0, 0, dx, 0); ntetErba(t, 0.03, dx, 0, { alta: 0.16, passo: 0.05 });
  t.nota('sx', 'Lastre su letto di sabbia', [-0.35, -0.03]); t.nota('sx', 'Ghiaia', [-0.6, (yd + ys) / 2], true); t.nota('sx', ['Elemento a L, con il piede', 'sotto il percorso'], [-0.2, y0 + 0.04]); t.nota('sx', 'Il drenaggio passa sotto il bordo', [-0.1, yd - c.dren.spessore / 2]);
  return { strati: n.tetto.strati, asse: 'o', da: 0, verso: -1, lungo: 0.4, cima: 0.25 };
}
// ---------- lucernari ----------
function ntetCupola(t, n, l) {
  const c = naltTetto(n.tetto.strati), w = 0.5, L = 1.05, h = 0.3, e = 0.09, yg = -naltTelo(c.p, c.gua.i, l), base = -c.porta.da;
  ntetDue(t, (d, v) => {
    d.taglio([-L, 0], [-L, -c.s]); c.p.forEach((s, i) => { if (i === c.gua.i) return; const fine = s.da >= c.porta.da - 1e-6 ? -w : -w - e; if (mtrDi(s.materiale).linea) d.telo(s.materiale, [-L, -naltTelo(c.p, i, l)], [fine, -naltTelo(c.p, i, l)]); else d.rett(s.materiale, -L, -s.a, fine, -s.da); });
    d.rett('PUR', -w - e, base, -w, h, 90); d.rett('LEGNO-LUNGO', -w, base, -w + 0.018, h, 90); d.rett('INTONACO', -w, -c.s, -w + 0.012, base, 90); d.telo('GUAINA', [-L, yg], [-w - e - 0.03, yg], [-w - e, yg + 0.03], [-w - e, h], [-w - 0.02, h]); d.poli('XPS', 0, -w - e - 0.03, yg, -w - e, yg, -w - e, yg + 0.03);
    // telaio della cupola e guarnizione
    d.nero(-w - 0.06, h + 0.004, -w - 0.03, h + 0.004, -w - 0.03, h + 0.014, -w - 0.06, h + 0.014); d.chiusa(0.35, [-w - 0.1, h - 0.05], [-w - 0.094, h - 0.05], [-w - 0.094, h + 0.014], [-w - 0.005, h + 0.014], [-w - 0.005, h + 0.045], [-w - 0.1, h + 0.045]); if (v < 0) d.quota([-w - e - 0.1, 0], [-w - e - 0.1, h], 0);
  });
  const R = (w + 0.05), frec = 0.2, r = (R * R + frec * frec) / (2 * frec), yc = h + 0.045 + frec - r, a = disGradi(Math.asin(R / r)); for (const [k, p] of [[0, 0.35], [-0.004, 0.18], [-0.03, 0.18], [-0.034, 0.35]]) t.metti({ tipo: 'polilinea', chiusa: false, penna: p, punti: libCurva(0, yc, r + k, r + k, 90 + a, 90 - a, 24).filter(q => q[1] > h + 0.03).map(t.punto) });
  t.vista([-w + 0.018, h], [w - 0.018, h]); t.vista([-w, -c.s], [w, -c.s]); t.quota([-w, -c.s], [w, -c.s], -6);
  t.nota('sx', 'Cupola a doppia parete', [-0.2, yc + Math.sqrt(r * r - 0.04)]); t.nota('sx', 'Telaio che si apre, con guarnizione', [-w - 0.05, h + 0.03]); t.nota('sx', ['Guaina risvoltata sul cordolo', 'e fermata sotto il telaio'], [-w - e, 0.15]); t.nota('dx', 'Cordolo isolato, prefabbricato', [w + 0.05, 0.1]); t.nota('dx', 'Rivestimento interno', [w - 0.01, -0.15], true); t.nota('dx', 'Foro nel solaio', [w, -c.s + 0.1], true);
  return { strati: n.tetto.strati, asse: 'o', da: 0, verso: -1, lungo: -L + 0.12, cima: h + 0.15, lato: 'sx' };
}
function ntetFinestraTetto(t, n, l) {
  const g = 35, tg = Math.tan(disRad(g)), c = naltTetto(n.tetto.strati), D = c.s, W = 1.0, L1 = 0.62, L2 = 0.85, y1 = D - c.iso.a, y2 = D - c.iso.da, F = naltFalda(t, [0, 0], g), top = D - c.p[0].da, sotto = c.p.slice(c.iso.i + 1), b = 0.08, K = W + L2, yt = y2 - 0.02, H = 0.14, s = 0.0125;
  // X lungo la falda: il vano va da 0 a W; Y = 0 è la faccia interna del pacchetto. L'imbotte di sotto scende a piombo, quello di sopra va in piano:
  // x1(y) e x2(y) dicono dove stanno, e le traverse fra i travetti si tengono fuori
  const x1 = y => 0.03 - (yt - y) * tg - s / Math.cos(disRad(g)), x2 = y => W - 0.03 + (yt - y) / tg + s / Math.sin(disRad(g)), t1 = x1(y1) - 0.01, t2 = x2(y1) + 0.01, iso = c.iso.materiale;
  F.taglio([-L1, D], [-L1, 0]); F.taglio([K, D], [K, 0]);
  F.rett(iso, -L1, y1, t1 - b, y2); F.rett('LEGNO-TESTA', t1 - b, y1, t1, y2); F.pezzo(iso, [[t1, y1], [x1(y1), y1], [x1(yt), yt], [0.005, yt], [0.005, y2], [t1, y2]]);
  F.rett(iso, t2 + b, y1, K, y2); F.rett('LEGNO-TESTA', t2, y1, t2 + b, y2); F.pezzo(iso, [[t2, y1], [x2(y1), y1], [x2(yt), yt], [W - 0.005, yt], [W - 0.005, y2], [t2, y2]]);
  naltManto(F, c.sopra, D, -L1, -0.06, -L1 - 0.1, { fine: -0.14, sinistra: -L1, primo: false }); naltManto(F, c.sopra, D, W + 0.06, K, W + 0.1, { fine: K, sinistra: W + 0.1, primo: false });
  sotto.forEach(x => { const ya = D - x.a, yb = D - x.da, ym = (ya + yb) / 2; if (mtrDi(x.materiale).linea) { F.telo(x.materiale, [-L1, ym], [x1(ym), ym], [x1(yt), yt]); F.telo(x.materiale, [K, ym], [x2(ym), ym], [x2(yt), yt]); } else { F.pezzo(x.materiale, [[-L1, ya], [x1(ya), ya], [x1(yb), yb], [-L1, yb]]); F.pezzo(x.materiale, [[x2(ya), ya], [K, ya], [K, yb], [x2(yb), yb]]); } });
  // telaio, anta e vetro
  for (const [x, v] of [[0.005, 1], [W - 0.005, -1]]) { const R = (m, a, y, z, w) => F.rett(m, Math.min(x + v * a, x + v * z), y, Math.max(x + v * a, x + v * z), w, 90); R('LEGNO-TESTA', 0, yt, 0.045, yt + H); R('LEGNO-TESTA', 0.05, yt + 0.055, 0.11, yt + H - 0.005); F.telo('LAMIERA', [x + v * 0.1, yt + H + 0.022], [x - v * 0.02, yt + H + 0.022], [x - v * 0.02, yt + H - 0.02]); }
  for (const y of [yt + H - 0.03, yt + H - 0.006]) { F.vista([0.115, y], [W - 0.115, y]); F.vista([0.1, y + 0.005], [W - 0.1, y + 0.005]); } F.vista([0.115, yt + 0.055], [W - 0.115, yt + 0.055]);
  // converse: sotto esce sopra le tegole, sopra porta l'acqua ai lati
  F.telo('LAMIERA', [0.003, yt + H - 0.01], [-0.012, yt + H - 0.02], [-0.012, top + 0.002], [-0.24, top - 0.012]); F.telo('LAMIERA', [W - 0.003, yt + H - 0.01], [W + 0.012, yt + H - 0.02], [W + 0.012, y2 + 0.045], [W + 0.19, y2 + 0.05], [W + 0.19, y2 + 0.07]); F.telo('TELO-TRASPIRANTE', [0.003, yt + 0.03], [-0.01, y2 + 0.03], [-0.1, y2 + 0.028]); F.telo('TELO-TRASPIRANTE', [W - 0.003, yt + 0.03], [W + 0.01, y2 + 0.03], [W + 0.1, y2 + 0.028]);
  const k = s / Math.cos(disRad(g)), q = s / Math.sin(disRad(g)); F.pezzo('CARTONGESSO', [[x1(0), 0], [x1(0) + k, 0], [x1(yt) + k, yt], [x1(yt), yt]], 90 - g); F.pezzo('CARTONGESSO', [[x2(0), 0], [x2(0) - q, 0], [x2(yt) - q, yt], [x2(yt), yt]], -g);
  t.nota('sx', 'Conversa che esce sopra le tegole', F.punto([-0.15, top - 0.008])); t.nota('sx', 'Telo raccordato al telaio', F.punto([-0.05, y2 + 0.029])); t.nota('sx', 'Traversa fra i travetti', F.punto([t1 - 0.05, (y1 + y2) / 2])); t.nota('sx', 'Conversa di sopra', F.punto([W + 0.05, y2 + 0.046]), true); t.nota('dx', 'Doppio vetro', F.punto([0.55, yt + H - 0.02])); t.nota('dx', 'Anta e telaio', F.punto([W - 0.08, yt + 0.08])); t.nota('dx', 'Imbotte di sopra in piano', F.punto([x2(y1 + 0.05) - q / 2, y1 + 0.05])); t.nota('dx', 'Imbotte di sotto a piombo', F.punto([x1(0.05) + k / 2, 0.05]));
  const X = F.punto([K - 0.1, D])[0]; return { strati: n.tetto.strati, asse: 'o', da: F.quota(X, D), verso: -1, lungo: X, cima: F.punto([K, D])[1] + 0.05, pendenza: tg };
}
const NTET_NODI_VERDI = [
  ntetNodo('NODO-TETTO-VERDE-PARETE', 'Tetto verde contro una parete', [1.65, 1.45], { parete: 'M-CAPPOTTO-LATERIZIO', tetto: 'C-VERDE-PRATO' }, ntetVerdeParete, { serve: { parete: 'cappotto', tetto: 'piano caldo verde' }, fonte: ['neufert', 95], nota: NTET_PARTE, parole: 'giardino pensile bordo ghiaia risvolto guaina' }),
  ntetNodo('NODO-TETTO-VERDE-SCARICO', 'Scarico del tetto verde, con pozzetto', [1.65, 0.9], { tetto: 'C-VERDE-PRATO' }, ntetVerdeScarico, { serve: { tetto: 'piano caldo verde' }, fonte: ['neufert', 95], nota: NTET_PARTE, parole: 'giardino pensile pluviale ispezione' }),
  ntetNodo('NODO-TETTO-VERDE-GRONDA', 'Gronda di un tetto verde inclinato', [1.9, 1.55], { tetto: 'C-VERDE-INCLINATO' }, ntetVerdeGronda, { serve: { tetto: 'verde isolante tavolato' }, fonte: ['neufert', 95], parole: 'giardino pensile falda legno bordo' }),
  ntetNodo('NODO-TETTO-VERDE-PERCORSO', 'Tetto verde intensivo e percorso', [1.95, 1.1], { tetto: 'C-VERDE-GIARDINO' }, ntetVerdePercorso, { serve: { tetto: 'piano caldo verde fonda' }, fonte: ['neufert', 95], parole: 'giardino pensile camminamento bordo' }),
  ntetNodo('NODO-LUCERNARIO-CUPOLA', 'Lucernario a cupola sul tetto piano', [2.25, 1.15], { tetto: 'C-PIANO-CALDO' }, ntetCupola, { serve: { tetto: 'piano caldo' }, fonte: ['neufert', 103], nota: NTET_PARTE, parole: 'oblò luce zenitale cordolo' }),
  ntetNodo('NODO-FINESTRA-TETTO', 'Finestra nel tetto inclinato', [2.35, 1.9], { tetto: 'C-INCLINATO-VENTILATO' }, ntetFinestraTetto, { serve: { tetto: 'telaio tegole' }, fonte: ['neufert', 102], parole: 'lucernario sottotetto mansarda abbaino falda' })
];
// ---------- serramenti e facciate: profili generici, non di un produttore ----------
// un tubo di metallo o di plastica a pareti sottili: il contorno di fuori e quello di dentro; k: lo spessore
function ntetProfilo(t, k, ...c) { const p = libCoppie(c), dentro = libParallela(p, true, k); for (const [i, q] of p.entries()) { const j = (i + 1) % p.length; t.pieno(q, p[j], dentro[j], dentro[i]); } }
const ntetScatola = (t, k, x, y, w, h) => (t.l > 20 ? t.chiusa(0.25, [x, y], [x + w, y], [x + w, y + h], [x, y + h]) : ntetProfilo(t, Math.max(k, detMm(0.3, t.l)), x, y, x + w, y, x + w, y + h, x, y + h));
// il vetro: lastre fra x1 e x2, da y in su; canalina e sigillatura in basso
function ntetVetri(t, xs, y, alto, s = 0.004) { for (const x of xs) { t.vista([x, alto], [x, y], [x + s, y], [x + s, alto]); } for (let i = 1; i < xs.length; i++) t.pieno([xs[i - 1] + s, y + 0.004], [xs[i], y + 0.004], [xs[i], y + 0.014], [xs[i - 1] + s, y + 0.014]); }
const ntetGuarnizione = (t, x, y, w, h) => t.nero(x, y, x + w, y, x + w, y + h, x, y + h);
// il traverso di sotto di una finestra: fuori a sinistra, X = 0 il filo esterno del telaio, Y = 0 l'appoggio
function ntetTelaio(t, n, l, tipo) {
  const alto = 0.32, muro = -0.16, P = tipo === 'pvc' ? 0.07 : tipo === 'legno' ? 0.078 : 0.065, xv = [P * 0.5, P * 0.5 + 0.02], yv = 0.098;
  t.taglio([-0.1, muro], [P + 0.16, muro]); t.taglio([xv[0] - 0.02, alto], [xv[1] + 0.03, alto]);
  t.pezzo('CLS', [[-0.1, muro], [P + 0.16, muro], [P + 0.16, -0.03], [0.02, -0.03], [-0.1, -0.05]]); t.rett('PUR', 0.02, -0.03, P - 0.005, 0); t.telo('LAMIERA', [0.012, 0.022], [0.012, 0.004], [-0.13, -0.022], [-0.13, -0.05]); t.rett('LASTRE-PIETRA', P - 0.005, -0.03, P + 0.19, -0.003);
  ntetGuarnizione(t, P - 0.005, -0.003, 0.005, 0.005);
  if (tipo === 'alluminio') {
    // telaio fisso e anta: due camere di alluminio unite da barrette isolanti
    ntetScatola(t, 0.0016, 0, 0, 0.02, 0.05); ntetScatola(t, 0.0016, 0.043, 0, 0.022, 0.036); for (const y of [0.006, 0.026]) t.rett('PUR', 0.02, y, 0.043, y + 0.003);
    ntetScatola(t, 0.0016, 0.006, 0.056, 0.02, 0.04); ntetScatola(t, 0.0016, 0.049, 0.042, 0.024, 0.042); for (const y of [0.06, 0.078]) t.rett('PUR', 0.026, y, 0.049, y + 0.003); ntetScatola(t, 0.0014, 0.061, 0.086, 0.012, 0.022);
    t.nero(0.024, 0.03, 0.034, 0.03, 0.031, 0.056, 0.027, 0.056); ntetGuarnizione(t, 0.055, 0.0365, 0.008, 0.005); ntetGuarnizione(t, 0.003, 0.051, 0.008, 0.004);
    ntetGuarnizione(t, 0.026, 0.09, xv[0] - 0.026, 0.012); ntetGuarnizione(t, xv[1] + 0.004, 0.09, 0.061 - xv[1] - 0.004, 0.012); t.rett('PUR', xv[0] + 0.002, 0.083, xv[1] + 0.002, 0.0965);
    t.nota('sx', 'Anta', [0.016, 0.074]); t.nota('sx', 'Barrette isolanti: taglio termico', [0.03, 0.0275]); t.nota('sx', 'Telaio fisso', [0.01, 0.014]); t.nota('dx', 'Guarnizione centrale', [0.03, 0.045]); t.nota('dx', 'Fermavetro a scatto', [0.066, 0.1]);
  } else if (tipo === 'pvc') {
    // plastica: pareti spesse, più camere, un rinforzo di acciaio
    const k = 0.0026, due = (x, y, w, h, xs) => { ntetScatola(t, k, x, y, w, h); for (const z of xs) t.linea(0.18, z, y + k, z, y + h - k); }; due(0, 0, 0.07, 0.044, [0.012, 0.05]); due(0, 0.044, 0.012, 0.014, []); due(0.008, 0.062, 0.07, 0.034, [0.02, 0.058]); due(0.064, 0.096, 0.014, 0.02, []);
    for (const [x, y, w, h] of [[0.016, 0.006, 0.03, 0.03], [0.024, 0.067, 0.03, 0.024]]) t.pieno([x, y + h], [x, y], [x + w, y], [x + w, y + h], [x + w - 0.002, y + h], [x + w - 0.002, y + 0.002], [x + 0.002, y + 0.002], [x + 0.002, y + h]);
    for (const x of [0.004, 0.06]) ntetGuarnizione(t, x, x < 0.01 ? 0.058 : 0.045, 0.008, x < 0.01 ? 0.005 : 0.017);
    ntetGuarnizione(t, 0.026, 0.098, xv[0] - 0.026, 0.01); ntetGuarnizione(t, xv[1] + 0.004, 0.1, 0.064 - xv[1] - 0.004, 0.01); ntetScatola(t, k, 0.008, 0.096, 0.018, 0.012);
    t.nota('sx', 'Anta a più camere', [0.014, 0.075]); t.nota('sx', 'Telaio fisso a più camere', [0.006, 0.02]); t.nota('dx', 'Rinforzo di acciaio', [0.053, 0.08]); t.nota('dx', 'Fermavetro', [0.071, 0.106]); t.nota('dx', 'Due guarnizioni', [0.064, 0.053]);
  } else {
    // legno con una pelle di alluminio staccata
    t.poli('LEGNO-TESTA', 0, 0.012, 0, 0.078, 0, 0.078, 0.032, 0.05, 0.032, 0.05, 0.05, 0.012, 0.05); t.poli('LEGNO-TESTA', 0, 0.018, 0.055, 0.054, 0.055, 0.054, 0.037, 0.096, 0.037, 0.096, 0.096, 0.03, 0.096, 0.03, 0.1, 0.018, 0.1);
    t.poli('LEGNO-TESTA', 0, 0.071, 0.096, 0.096, 0.096, 0.096, 0.114, 0.09, 0.12, 0.071, 0.12); t.linea(0.5, 0.002, 0, 0.002, 0.048, 0.012, 0.048); t.linea(0.5, 0.018, 0.058, 0.006, 0.058, 0.006, 0.112, 0.036, 0.112); for (const y of [0.012, 0.036, 0.072, 0.09]) t.nero(y > 0.05 ? 0.007 : 0.003, y, y > 0.05 ? 0.018 : 0.012, y, y > 0.05 ? 0.018 : 0.012, y + 0.005, y > 0.05 ? 0.007 : 0.003, y + 0.005);
    ntetGuarnizione(t, 0.05, 0.04, 0.004, 0.008); ntetGuarnizione(t, 0.078, 0.033, 0.01, 0.004); ntetGuarnizione(t, 0.034, 0.1, xv[0] - 0.034, 0.012); ntetGuarnizione(t, xv[1] + 0.004, 0.102, 0.071 - xv[1] - 0.004, 0.012);
    t.nota('sx', 'Pelle di alluminio, ventilata', [0.006, 0.08]); t.nota('sx', 'Telaio fisso di legno', [0.03, 0.02]); t.nota('dx', 'Anta di legno', [0.08, 0.07]); t.nota('dx', 'Fermavetro', [0.085, 0.11]); t.nota('dx', 'Due guarnizioni', [0.083, 0.035]);
  }
  ntetVetri(t, xv, yv, alto); t.vista([0.006, 0.112], [0.006, alto]); t.vista([P + 0.008, 0.12], [P + 0.008, alto]);
  t.nota('dx', 'Doppio vetro con canalina isolante', [xv[1] + 0.002, 0.24]); t.nota('sx', 'Davanzale di metallo', [-0.08, -0.013]); t.nota('dx', 'Davanzale interno', [P + 0.12, -0.016]); t.nota('sx', 'Giunto riempito di isolante', [0.03, -0.015]);
}
function ntetFinestraDoppia(t) {
  const P = 0.25, alto = 0.38, muro = -0.16, anta = (x, v) => { const q = t.con(([a, b]) => [x + v * a, b]); q.poli('LEGNO-TESTA', 0, 0, 0.0, 0.06, 0.0, 0.06, 0.025, 0.035, 0.025, 0.035, 0.05, 0, 0.05); q.poli('LEGNO-TESTA', 0, 0.006, 0.054, 0.039, 0.054, 0.039, 0.029, 0.066, 0.029, 0.066, 0.088, 0.045, 0.088, 0.045, 0.105, 0.02, 0.105, 0.006, 0.09); };
  t.taglio([-0.14, muro], [P + 0.16, muro]); t.taglio([0.02, alto], [P - 0.02, alto]); t.pezzo('MATTONI-PIENI', [[-0.14, muro], [P + 0.16, muro], [P + 0.16, -0.03], [-0.14, -0.03]]); t.poli('LASTRE-PIETRA', 0, -0.17, -0.045, 0.005, -0.03, 0.005, 0.012, -0.17, -0.005); t.rett('LEGNO-LUNGO', 0.005, -0.03, P + 0.2, 0);
  anta(0.015, 1); anta(P, -1);
  // fra le due finestre: la fascia assorbente, dietro una lamiera forata
  const a = 0.09, b = P - 0.07; t.rett('LANA', a, 0, b, 0.05); t.linea(0.35, a, 0, a, 0.052, b, 0.052, b, 0); for (let x = a + 0.01; x < b - 0.008; x += 0.016) t.nero(x, 0.049, x + 0.005, 0.049, x + 0.005, 0.055, x, 0.055);
  t.poli('LEGNO-TESTA', 0, 0.015, 0.078, 0.003, 0.07, 0.003, 0.058, 0.021, 0.064); ntetVetri(t, [0.045], 0.09, alto, 0.006); ntetVetri(t, [P - 0.061, P - 0.041], 0.09, alto);
  for (const x of [0.02, 0.06, P - 0.07, P - 0.02]) t.vista([x, 0.107], [x, alto]); t.quota([0.051, 0.3], [P - 0.061, 0.3], 0);
  t.nota('sx', 'Finestra esterna, vetro semplice', [0.048, 0.25]); t.nota('sx', 'Gocciolatoio', [0.008, 0.068]); t.nota('sx', 'Davanzale di pietra', [-0.1, -0.015]); t.nota('dx', 'Finestra interna, doppio vetro', [P - 0.039, 0.2]); t.nota('dx', ['Fascia che assorbe il rumore', 'lungo tutto il vano'], [b - 0.02, 0.025]); t.nota('dx', 'Imbotte di legno', [P + 0.12, -0.015]);
}
// facciata a montanti e traversi, in pianta: fuori in alto. strutturale: il vetro è incollato e da fuori non si vedono profili
function ntetMontante(t, n, l, strutturale) {
  const w = 0.05, p = 0.13, L = 0.2, g = 0.008, v = 0.026, k = 0.0025;
  t.taglio([-L, -0.01], [-L, g + v + 0.01]); t.taglio([L, -0.01], [L, g + v + 0.01]);
  ntetScatola(t, k, -w / 2, -p, w, p); t.pieno([-0.005, 0], [-0.002, 0], [-0.002, g + v], [-0.005, g + v]); t.pieno([0.002, 0], [0.005, 0], [0.005, g + v], [0.002, g + v]); 
  for (const s of [-1, 1]) {
    const q = t.con(([x, y]) => [s * x, y]), x0 = strutturale ? 0.006 : 0.012, e = strutturale ? 0.008 : 0.006; if (!strutturale) q.nero(0.013, 0, 0.022, 0, 0.022, g, 0.013, g);
    for (const [y, sp, da] of [[g, 0.006, strutturale ? 0.016 : x0], [g + v - e, e, x0]]) q.chiusa(0.25, [da, y], [L, y], [L, y + sp], [da, y + sp]);
    q.nero(x0 + 0.014, g + 0.006, x0 + 0.022, g + 0.006, x0 + 0.022, g + v - e, x0 + 0.014, g + v - e);
    if (strutturale) { q.nero(0.016, g - 0.006, 0.03, g - 0.006, 0.03, g, 0.016, g); q.chiusa(0.25, [0.012, 0], [0.034, 0], [0.034, g - 0.006], [0.012, g - 0.006]); q.nero(x0 + 0.002, g + 0.006, x0 + 0.012, g + 0.006, x0 + 0.012, g + v - e, x0 + 0.002, g + v - e); }
    else q.nero(0.013, g + v, 0.022, g + v, 0.022, g + v + 0.004, 0.013, g + v + 0.004);
    q.vista([w / 2, -p + 0.004], [w / 2 + 0.1, -p + 0.004]); q.vista([w / 2, -0.004], [L, -0.004]); q.vista([w / 2 + 0.1, -p + 0.004], [L, -p + 0.004]);
  }
  const y = g + v + 0.004;
  if (strutturale) { t.nero(-0.006, g + v - 0.008, 0.006, g + v - 0.008, 0.006, g + v - 0.001, -0.006, g + v - 0.001); t.nota('sx', 'Giunto di silicone, a filo del vetro', [-0.004, g + v - 0.004]); t.nota('sx', ['Silicone strutturale: il vetro', 'è incollato al telaio'], [-0.022, g - 0.003]); t.nota('dx', 'Vetro esterno sporgente', [0.12, g + v - 0.004]); }
  else { t.pieno([-w / 2, y], [w / 2, y], [w / 2, y + 0.004], [-w / 2, y + 0.004]); ntetScatola(t, 0.0015, -w / 2, y + 0.005, w, 0.015); t.ferro(0.005, [0, 0.002], [0, y + 0.006]); t.nero(-0.006, y + 0.004, 0.006, y + 0.004, 0.006, y + 0.009, -0.006, y + 0.009); t.nota('sx', 'Copertina a scatto', [-0.015, y + 0.019]); t.nota('sx', 'Pressore avvitato al montante', [-0.02, y + 0.002]); t.nota('sx', 'Guarnizioni', [-0.018, 0.004]); t.nota('dx', 'Doppio vetro', [0.12, g + 0.02]); }
  t.nota('dx', 'Traverso, dietro', [0.14, -p * 0.45]); t.nota('dx', 'Montante, regge il vento', [w / 2 - 0.001, -p * 0.75]); t.nota('sx', 'Separatore isolante', [-0.0035, 0.018], true); if (l <= 5) { t.quota([-w / 2, -p], [w / 2, -p], -5); t.quota([-w / 2, -p], [-w / 2, 0], 6); }
}
const NTET_NODI_SERRAMENTI = [
  ...[['ALLUMINIO', 'Finestra di alluminio, traverso di sotto', 'taglio termico'], ['PVC', 'Finestra di plastica, traverso di sotto', 'pvc camere'], ['LEGNO-ALLUMINIO', 'Finestra di legno e alluminio, di sotto', 'legno alluminio rivestito']].map(([id, titolo, parole]) => ntetNodo('NODO-FINESTRA-' + id, titolo, [0.55, 0.65], {}, (t, n, l) => ntetTelaio(t, n, l, id === 'LEGNO-ALLUMINIO' ? 'legno' : id.toLowerCase()), { fonte: ['neufert', 100], nota: 'Profilo generico, non di un produttore. ' + NTET_INDICATIVE, parole: 'infisso serramento telaio anta davanzale ' + parole })),
  ntetNodo('NODO-FINESTRA-DOPPIA', 'Doppia finestra di legno', [0.75, 0.7], {}, ntetFinestraDoppia, { fonte: ['neufert', 100], nota: 'Profilo generico, non di un produttore. ' + NTET_INDICATIVE, parole: 'infisso serramento cassa rumore acustica recupero' }),
  ntetNodo('NODO-FACCIATA-MONTANTE', 'Facciata continua con copertina', [0.55, 0.25], {}, (t, n, l) => ntetMontante(t, n, l, false), { fonte: ['neufert', 112], nota: NTET_PIANTA + ', con l\'esterno in alto. Profilo generico, non di un produttore. ' + NTET_INDICATIVE, parole: 'curtain wall montanti traversi vetro pressore' }),
  ntetNodo('NODO-FACCIATA-STRUTTURALE', 'Facciata continua a vetro incollato', [0.55, 0.25], {}, (t, n, l) => ntetMontante(t, n, l, true), { fonte: ['neufert', 112], stato: 'verificare', nota: NTET_PIANTA + ', con l\'esterno in alto. Profilo generico, non di un produttore. ' + NTET_INDICATIVE, parole: 'curtain wall strutturale silicone vetro' })
];
// ---------- giardino ----------
// corsi di mattoni: y da y1 a y2, con i giunti; largo da x1 a x2, in due teste se largo
function ntetMattoni(t, x1, x2, y1, y2, h = 0.065) { const n = Math.round((y2 - y1) / h), k = (y2 - y1) / n; for (let i = 0; i < n; i++) { const tagli = x2 - x1 > 0.18 ? (i % 2 ? [x1, x2] : [x1, (x1 + x2) / 2, x2]) : [x1, x2]; if (k * 1000 / t.l < 2) continue; for (let j = 0; j < tagli.length - 1; j++) t.rett('MATTONI-PARAMENTO', tagli[j] + (j ? 0.005 : 0), y1 + i * k, tagli[j + 1] - (j < tagli.length - 2 ? 0.005 : 0), y1 + (i + 1) * k - 0.01); } if (k * 1000 / t.l < 2) t.rett('MATTONI-PARAMENTO', x1, y1, x2, y2); }
// la copertina di un muro: 'due' due spioventi, 'uno' uno solo, 'lamiera'; x1 e x2 sono le facce del muro, y la sua testa
function ntetCopertina(t, tipo, x1, x2, y) {
  const o = 0.04, h = 0.07, a = x1 - o, b = x2 + o, m = (x1 + x2) / 2, g = (x, v) => [x + v * 0.012, y + 0.01, x + v * 0.012, y + 0.02, x + v * 0.022, y + 0.02, x + v * 0.022, y + 0.01];
  t.telo('GUAINA', [x1, y + 0.002], [x2, y + 0.002]);
  if (tipo === 'lamiera') { t.poli('CLS', 0, x1, y + 0.004, x2, y + 0.004, x2, y + 0.03, x1, y + 0.06); t.telo('LAMIERA', [x1 - 0.04, y - 0.045], [x1 - 0.03, y - 0.035], [x1 - 0.03, y + 0.068], [x2 + 0.03, y + 0.036], [x2 + 0.03, y - 0.035], [x2 + 0.04, y - 0.045]); return; }
  t.rett('MALTA', x1, y + 0.002, x2, y + 0.01); t.poli('CLS', 0, a, y + 0.01, ...g(a, 1), x1, y + 0.01, x2, y + 0.01, ...libCoppie(g(b, -1)).reverse().flat(), b, y + 0.01, ...(tipo === 'due' ? [b, y + 0.01 + h * 0.7, m, y + 0.01 + h * 1.4, a, y + 0.01 + h * 0.7] : [b, y + 0.01 + h * 0.6, a, y + 0.01 + h * 1.5]));
}
function ntetMuroGiardino(t, pietra) {
  const s = pietra ? 0.4 : 0.24, H = 1.2, base = -0.6, sx = -0.75, dx = s + 0.75, b = 0.1, sotto = base - 0.3;
  t.terra('TERRENO', sx, sotto, dx, sotto, dx, 0, s + b, 0, s + b, base, -b, base, -b, 0, sx, 0); t.terra('RIPORTO', -b, base + 0.35, 0, base + 0.35, 0, 0, -b, 0); t.terra('RIPORTO', s, base + 0.35, s + b, base + 0.35, s + b, 0, s, 0);
  t.rett('CLS', -b, base, s + b, base + 0.35); t.suolo(sx, 0, 0, 0); t.suolo(s, 0, dx, 0); ntetErba(t, sx, -0.02, 0); ntetErba(t, s + 0.02, dx, 0);
  if (pietra) { ntetSassi(t, () => 0, () => s, base + 0.35, 0.16, { alta: 0.2, larga: 0.22, seme: 4 }); t.telo('GUAINA', [0, 0.166], [s, 0.166]); ntetSassi(t, () => 0, () => s, 0.172, H, { alta: 0.17, larga: 0.22, seme: 9 }); t.rett('LASTRE-PIETRA', -0.05, H + 0.012, s + 0.05, H + 0.08); t.rett('MALTA', 0, H, s, H + 0.012); }
  else { ntetMattoni(t, 0, s, base + 0.35, 0.14); t.telo('GUAINA', [0, 0.137], [s, 0.137]); ntetMattoni(t, 0, s, 0.14, H); ntetCopertina(t, 'due', 0, s, H); }
  t.quota([-0.4, 0], [-0.4, H], 0); t.quota([-0.4, base], [-0.4, 0], 0);
  t.nota('sx', pietra ? 'Lastra di copertina, sporge ai lati' : 'Copertina a due spioventi', [s * 0.35, H + 0.05]); t.nota('sx', 'Fondazione sotto la quota del gelo', [0.02, base + 0.12]); t.nota('dx', pietra ? 'Muratura di pietra a corsi' : 'Mattoni che resistono al gelo', [s - 0.06, 0.7]); t.nota('dx', 'Guaina contro la risalita', [s - 0.03, pietra ? 0.166 : 0.137]); if (!pietra) t.nota('dx', 'Gocciolatoio, 3-5 cm fuori dal muro', [s + 0.025, H + 0.015]);
}
function ntetCopertine(t) {
  const s = 0.24, passo = 0.75, H = 0.42; [['due', 'A due spioventi'], ['uno', 'A uno spiovente'], ['lamiera', 'Di lamiera']].forEach(([tipo, nome], i) => { const x = i * passo; t.taglio([x, 0], [x + s, 0]); ntetMattoni(t, x, x + s, 0, H); ntetCopertina(t, tipo, x, x + s, H); t.dice(nome, [x + s / 2, H + 0.15]); });
  t.nota('sx', 'Calcestruzzo o pietra', [0.06, H + 0.045]); t.nota('sx', 'Gocciolatoio', [-0.023, H + 0.014]); t.nota('sx', 'Guaina sotto la copertina', [0.04, H + 0.002]); t.nota('dx', 'Strato di pendenza', [2 * passo + 0.16, H + 0.02]); t.nota('dx', 'Lamiera con il bordo piegato', [2 * passo + s + 0.03, H - 0.01]);
}
function ntetPalo(t, interrato) {
  const b = 0.12, alto = 0.75, luce = 0.06, sx = -0.65, dx = 0.65, c = 0.17, base = interrato ? -0.75 : -0.55, su = interrato ? -0.1 : 0.02;
  t.taglio([-b / 2, alto], [b / 2, alto]); t.terra('TERRENO', sx, base - 0.2, dx, base - 0.2, dx, 0, c, 0, c, base, -c, base, -c, 0, sx, 0); t.suolo(sx, 0, -c, 0); t.suolo(c, 0, dx, 0);
  if (interrato) {
    t.terra('GHIAIA', -c, base, c, base, c, 0, b / 2, 0, b / 2, base + 0.15, -b / 2, base + 0.15, -b / 2, 0, -c, 0); t.suolo(-c, 0, -b / 2, 0); t.suolo(b / 2, 0, c, 0); t.rett('LEGNO-LUNGO', -b / 2, base + 0.15, b / 2, alto, 90); t.quota([-0.4, base + 0.15], [-0.4, 0], 0);
    t.nota('sx', 'Palo di legno durevole, lavorato tondo', [-0.03, 0.5]); t.nota('sx', 'Ghiaia costipata a strati', [-0.12, -0.3]); t.nota('sx', 'Ghiaia anche sotto: l\'acqua scende', [0, base + 0.07]); t.nota('dx', ['Interrato da un terzo a metà', 'della lunghezza totale'], [0.03, -0.45]); t.nota('dx', 'Il punto che marcisce per primo', [b / 2, 0]); ntetErba(t, sx, -c, 0); ntetErba(t, c, dx, 0); return;
  }
  t.pezzo('CLS', [[-c, base], [c, base], [c, 0.0], [0.07, su], [-0.07, su], [-c, 0.0]]); t.rett('LEGNO-LUNGO', -b / 2, luce + su, b / 2, alto, 90);
  // staffa a U con il gambo annegato
  const k = 0.008, y = su + luce; t.ferro(k, [-b / 2 - k / 2, y - k], [-b / 2 - k / 2, y + 0.16]); t.ferro(k, [b / 2 + k / 2, y - k], [b / 2 + k / 2, y + 0.16]); t.ferro(k, [-b / 2 - k, y - k / 2], [b / 2 + k, y - k / 2]); t.ferro(0.02, [0, y - k], [0, -0.28]); t.ferro(0.01, [-0.05, -0.28], [0.05, -0.28]); for (const z of [0.05, 0.12]) t.bullone([-b / 2 - k, y + z], [b / 2 + k, y + z], 0.008);
  ntetErba(t, sx, -c, 0); ntetErba(t, c, dx, 0); t.quota([0.35, 0], [0.35, y], 0); t.quota([-0.4, base], [-0.4, 0], 0);
  t.nota('sx', 'Palo di legno', [-0.03, 0.55]); t.nota('sx', 'Bulloni passanti', [-b / 2 - k, y + 0.12]); t.nota('sx', 'Plinto, sotto la quota del gelo', [-0.08, -0.4]); t.nota('dx', 'Staffa di acciaio zincato', [b / 2 + k / 2, y + 0.09]); t.nota('dx', ['Testa del legno staccata', 'da terra almeno 5 cm'], [0.04, y]); t.nota('dx', 'Testa del plinto in pendenza', [0.13, 0.008]);
}
function ntetPergola(t) {
  const L = 3, H = 2.3, b = 0.12, sb = 0.5, sx = -0.85, dx = L + 0.85;
  t.terra('TERRENO', sx, -0.75, dx, -0.75, dx, 0, L + 0.17, 0, L + 0.17, -0.55, L - 0.17, -0.55, L - 0.17, 0, 0.17, 0, 0.17, -0.55, -0.17, -0.55, -0.17, 0, sx, 0); t.suolo(sx, 0, -0.17, 0); t.suolo(0.17, 0, L - 0.17, 0); t.suolo(L + 0.17, 0, dx, 0);
  for (const x of [0, L]) { const v = x ? -1 : 1; t.rett('CLS', x - 0.17, -0.55, x + 0.17, 0.02); t.rett('LEGNO-LUNGO', x - b / 2, 0.08, x + b / 2, H, 90); t.ferro(0.01, [x - b / 2, 0.074], [x + b / 2, 0.074]); t.ferro(0.02, [x, 0.07], [x, -0.25]); for (const z of [-1, 1]) t.ferro(0.008, [x + z * b / 2, 0.07], [x + z * b / 2, 0.22]); t.rett('LEGNO-TESTA', x - 0.06, H, x + 0.06, H + 0.16); ntetLegno(t, [x + v * b / 2, H - 0.5], [x + v * 0.52, H], 0.08, [[x + v * b / 2, 0], NTET_SU], [[0, H + 0.16], NTET_PIANO]); }
  t.poli('LEGNO-LUNGO', 0, -sb, H + 0.16, L + sb, H + 0.16, L + sb, H + 0.26, L + sb - 0.05, H + 0.3, -sb + 0.05, H + 0.3, -sb, H + 0.26); for (let x = -sb + 0.1; x < L + sb; x += 0.3) t.rett('LEGNO-TESTA', x, H + 0.3, x + 0.045, H + 0.345);
  // un rampicante, appena accennato
  const via = ntetMorbida(-0.14, 0, -0.1, 0.5, -0.05, 1.0, 0.09, 1.5, 0.05, 2.0, 0.12, 2.5, 0.6, H + 0.37, 1.1, H + 0.4); t.linea(0.35, ...via); for (let i = 0; i < 26; i++) { const k = Math.floor(ntetCaso(i) * (via.length / 2 - 1)), x = via[2 * k], y = via[2 * k + 1], a = ntetCaso(i + 40) * 360; t.metti({ ...libE(0, 0, 0.05, 0.025), penna: 0.18 }); const o = t.segni.pop(); t.segni.push(...libMossi([o], a, ...t.punto([x + 0.05 * Math.cos(disRad(a)), y + 0.05 * Math.sin(disRad(a))]))); }
  ntetErba(t, sx, -0.2, 0); ntetErba(t, L + 0.2, dx, 0); t.quota([0, 0], [L, 0], -12); t.quota([L * 0.62, 0], [L * 0.62, H + 0.16], 0);
  t.nota('sx', 'Travetto', [-0.3, H + 0.23]); t.nota('sx', 'Trave', [-0.02, H + 0.08]); t.nota('sx', 'Piede staccato da terra', [-0.03, 0.05]); t.nota('dx', 'Listelli per il rampicante', [L + 0.35, H + 0.32]); t.nota('dx', 'Saetta', [L - 0.3, H - 0.27]); t.nota('dx', 'Montante', [L + 0.02, 1.2]); t.nota('dx', 'Plinto', [L + 0.05, -0.35]);
}
function ntetGradini(t, tipo) {
  const a = 0.15, p = 0.35, n = 3, sx = -0.75, dx = p * n + 0.75, top = a * n, x = i => i * p, legno = tipo === 'legno', lastre = tipo === 'lastre';
  const gh = (x1, x2, y) => { t.terra('GHIAIA', x1, y - 0.2, x2, y - 0.2, x2, y - 0.09, x1, y - 0.09); t.rett('SABBIA', x1, y - 0.09, x2, y - 0.05); for (let z = x1; z < x2 - 0.02; z += 0.4) t.rett('LASTRE-PIETRA', z + 0.004, y - 0.05, Math.min(z + 0.396, x2), y); };
  if (legno) {
    const pr = 0.5, X = i => i * pr, W = n * pr + 0.5; t.terra('TERRENO', sx, -0.5, W, -0.5, W, top, ...[2, 1, 0].flatMap(i => [X(i) + 0.14, a * (i + 1), X(i) + 0.14, a * i]), sx, 0); t.suolo(sx, 0, -0.005, 0); ntetErba(t, sx, -0.02, 0);
    for (let i = 0; i < n; i++) { const y = a * (i + 1), fine = i < n - 1 ? X(i + 1) : W; t.terra('GHIAIA', X(i) + 0.14, y - 0.07, fine, y - 0.07, fine, y, X(i) + 0.14, y); t.linea(0.35, X(i) + 0.14, y, fine, y); t.linea(0.18, X(i) + 0.14, y - 0.07, fine, y - 0.07); t.sopra('LEGNO-LUNGO', 90, X(i) - 0.06, y - 0.05, X(i) - 0.045, y - 0.5, X(i) - 0.015, y - 0.5, X(i), y - 0.05); t.metti(detPezzo('LEGNO-TESTA', libCurva(...t.punto([X(i) + 0.07, y - 0.07]), 0.07, 0.07, 0, 345, 23), { penna: 0.35 })); }
    t.quota([X(1), a], [X(2), a], 14); t.quota([X(2) + 0.35, a * 2], [X(2) + 0.35, a * 3], 0); t.nota('sx', 'Tondo di legno, 12-16 cm', [X(0) + 0.07, a * 0.6]); t.nota('sx', 'Paletti infissi 30 cm o più', [X(0) - 0.03, -0.15]); t.nota('dx', 'Ghiaia compattata, in pendenza lieve', [X(2) + 0.5, top - 0.03]); t.nota('dx', 'Terreno naturale', [X(2) + 0.6, top - 0.3]); return;
  }
  // blocchi o lastre su una soletta a gradoni; in testa e al piede un taglione contro i cedimenti
  const h = lastre ? 0.05 : a, letto = 0.02, sp = 0.14, yb = i => a * (i + 1) - (lastre ? a : h) - letto, W = x(n), pr = 0.72, st = lastre ? 0 : 0.03;
  const su = []; for (let i = 0; i < n; i++) su.push([x(i) + (i ? st : -0.05), yb(i)], [i < n - 1 ? x(i + 1) + st : W + 0.12, yb(i)]); const fondo = [[W + 0.12, -pr * 0.45], [W - 0.13, -pr * 0.45], [W - 0.13, yb(n - 1) - sp - 0.02], [0.2, yb(0) - sp - 0.02], [0.2, -pr], [-0.05, -pr]];
  t.terra('TERRENO', sx, -pr - 0.2, dx, -pr - 0.2, dx, top - 0.2, W + 0.12, top - 0.2, ...fondo.flat(), -0.05, -0.2, sx, -0.2); t.metti(detPezzo('CLS-ARMATO', [...su, ...fondo].map(t.punto)));
  gh(sx, -0.05, 0); gh(W + 0.12, dx, top); 
  for (let i = 0; i < n; i++) {
    const y = a * (i + 1), o = 0.04, z2 = i < n - 1 ? x(i + 1) : W + 0.12, pe = 0.004;
    if (lastre) { t.rett('PIETRA', x(i), yb(i) + letto, x(i) + 0.16, y - h - 0.01); t.terra('GHIAIA', x(i) + 0.16, yb(i), z2, yb(i), z2, y - h - 0.01, x(i) + 0.16, y - h - 0.01); t.rett('MALTA', x(i), yb(i), x(i) + 0.16, yb(i) + letto); t.poli('LASTRE-PIETRA', 0, x(i) - o, y - h - 0.01 - pe, z2, y - h - 0.01, z2, y, x(i) - o, y - pe); }
    else { const z3 = i < n - 1 ? z2 + st : z2; t.rett('MALTA', x(i) + (i ? st : 0), yb(i), z3, yb(i) + letto); t.poli('PIETRA', 0, x(i), yb(i) + letto, z3, yb(i) + letto, z3, y, x(i), y - pe); }
  }
  t.quota([x(1), a * 2], [x(2), a * 2], 12); t.quota([x(0) - 0.25, 0], [x(0) - 0.25, a], 0);
  t.nota('sx', lastre ? 'Lastra, in pendenza verso fuori' : 'Blocco di pietra o di calcestruzzo', [x(1) + 0.1, a * 2 - 0.03]); t.nota('sx', lastre ? 'Blocco di sostegno' : 'Letto di malta', lastre ? [x(0) + 0.07, 0.04] : [x(0) + 0.1, yb(0) + 0.01]); t.nota('sx', 'Taglione contro i cedimenti', [0.07, -0.5]); t.nota('dx', 'Soletta a gradoni', [x(2) + 0.1, yb(2) - 0.1]); t.nota('dx', 'Pavimento su sabbia e ghiaia', [W + 0.4, top - 0.025]); t.nota('dx', 'Alzata 15,00, pedata 35,00 cm', [x(2) + 0.2, top - 0.004], true);
}
// i bordi dei percorsi: 'cubetti' con la fondazione di bordo, 'lama' con il nastro di acciaio, 'canaletta' con la cunetta fra percorso e prato
function ntetCordolo(t, n, l, tipo) {
  const f = detPosti(n.percorso.strati), s = detSpesso(n.percorso.strati), L = 0.95, sx = -0.65, sotto = -s - 0.25, pend = 0.025, P = t.con(([x, y]) => [x, y + x * pend]);
  if (tipo === 'canaletta') {
    const w = 0.4; t.taglio([L + w, 0.03], [L + w, -s + 0.03]); t.terra('TERRENO', sx, sotto, L + w, sotto, L + w, -s, 0, -s, -0.06, -s, -0.06, 0, sx, 0.0); const Q = t.con(([x, y]) => [x + w, y + x * pend]); Q.stesi(f, [0, L]);
    t.rett('CLS', -0.06, -s, w, -0.17); const r = 0.5, yc = r - 0.06, arco = (k, a1, a2, m) => libCurva(w / 2, yc, r + k, r + k, a1, a2, m), am = disGradi(Math.asin(w / 2 / (r + 0.08))); t.poli('MALTA', 0, 0, -0.17, w, -0.17, w, -0.03, ...arco(0, 270 + am, 270 + am, 1)[0], ...arco(0.08, 270 + am, 270 - am, 10).flat(), ...arco(0, 270 - am, 270 - am, 1)[0], 0, -0.03); const pz = 4; for (let i = 0; i < pz; i++) { const a1 = 270 - am + 2 * am * i / pz + 0.6, a2 = 270 - am + 2 * am * (i + 1) / pz - 0.6; t.pezzo('LASTRE-PIETRA', [...arco(0, a1, a2, 3), ...arco(0.08, a2, a1, 3)]); }
    t.rett('CLS', -0.06, -0.17, 0, -0.02); t.suolo(sx, 0, -0.06, 0); ntetErba(t, sx, -0.06, 0); t.freccia([w + 0.7, 0.1], [w + 0.35, 0.1]);
    t.nota('sx', 'Prato', [sx + 0.2, -0.05]); t.nota('sx', 'Cordolo a filo del prato', [-0.03, -0.1]); t.nota('sx', 'Cunetta di pietra, in pendenza verso lo scarico', [0.1, -0.06]); t.nota('sx', 'Base di calcestruzzo', [0.1, -0.22]); t.nota('dx', 'Pendenza verso la cunetta, 2,50%', [w + 0.65, 0.1]);
    return { strati: n.percorso.strati, asse: 'o', da: 0.55 * pend, verso: -1, lungo: w + 0.55, cima: 0.16 };
  }
  const lama = tipo === 'lama', b = lama ? 0.006 : 0.1, yp = lama ? -0.12 : -s + 0.02; t.taglio([L, L * pend], [L, L * pend - s]);
  t.terra('TERRENO', sx, sotto, L, sotto, L, L * pend - s, 0.12, -s + 0.003, 0.12, -s - 0.02, -b - 0.16, -s - 0.02, -b - 0.16, -0.12, -b, -0.05, -b, 0, sx, 0);
  const yl = -f[f.length - 1].da; f.forEach((x, i) => P.rett(x.materiale, i < f.length - 1 ? 0 : 0.12, -x.a, L, -x.da));   // il sottofondo si ferma contro il calcestruzzo del bordo
  if (lama) { t.poli('CLS', 0, -b - 0.16, -s - 0.02, 0.12, -s - 0.02, 0.12, yl + 0.003, 0, yl, -b, yl, -b - 0.16, -0.12); t.nero(-b, yp - 0.05, 0, yp - 0.05, 0, 0.0, -b, 0.0); t.ferro(0.01, [-b / 2, yp - 0.05], [-b / 2 - 0.05, -s]); }
  else { t.poli('CLS', 0, -b - 0.16, -s - 0.02, 0.12, -s - 0.02, 0.12, yl + 0.003, 0, yl, 0, -0.17, -b, -0.17, -b, -0.07, -b - 0.16, -0.14); t.rett('PIETRA', -b, -0.17, 0, 0.02); }
  if (/cubetti/i.test(f[0].titolo || '')) for (let x = 0.1; x < L; x += 0.1) P.linea(0.35, x, 0, x, -f[0].a);
  t.suolo(sx, 0, -b, 0); ntetErba(t, sx, -b, 0); t.freccia([0.72, 0.09], [0.42, 0.08]);
  t.nota('sx', 'Prato', [sx + 0.2, -0.05]); t.nota('sx', lama ? 'Nastro di acciaio, 120 x 6 mm' : 'Cordolo di pietra', [-b / 2, lama ? -0.05 : -0.04]); t.nota('sx', lama ? 'Ancoraggio nel calcestruzzo' : 'Rinfianco di calcestruzzo', lama ? [-b / 2 - 0.02, yp - 0.1] : [-b - 0.06, -0.2]); t.nota('dx', 'Pendenza dall\'1,00 al 2,50%', [0.65, 0.088]);
  return { strati: n.percorso.strati, asse: 'o', da: 0.55 * pend, verso: -1, lungo: 0.55, cima: 0.15 };
}
function ntetCisterna(t) {
  const R = 1, s = 0.1, top = -0.75, base = -2.95, sx = -2.3, dx = 2.1, sotto = base - 0.5, col = 0.3, pelo = -1.35, xe = R + s;
  t.terra('TERRENO', sx, sotto, dx, sotto, dx, 0, xe + 0.35, 0, xe + 0.25, base - 0.15, -xe - 0.25, base - 0.15, -xe - 0.35, 0, sx, 0); t.terra('RIPORTO', -xe - 0.25, base, -xe, base, -xe, top, -R * 0.55, top + 0.22, -col - 0.08, top + 0.22, -col - 0.08, 0, -xe - 0.35, 0); t.terra('RIPORTO', xe + 0.25, base, xe, base, xe, top, R * 0.55, top + 0.22, col + 0.08, top + 0.22, col + 0.08, 0, xe + 0.35, 0);
  t.rett('GHIAIA', -xe - 0.25, base - 0.15, xe + 0.25, base); t.pezzo('CLS-ARMATO', [[-xe, base], [xe, base], [xe, top], [R * 0.55, top + 0.22], [col + 0.08, top + 0.22], [col + 0.08, -0.06], [col, -0.06], [col, top + 0.12], [R * 0.5, top + 0.12], [R, top - 0.05], [R, base + s], [-R, base + s], [-R, top - 0.05], [-R * 0.5, top + 0.12], [-col, top + 0.12], [-col, -0.06], [-col - 0.08, -0.06], [-col - 0.08, top + 0.22], [-R * 0.55, top + 0.22], [-xe, top]]);
  t.rett('CLS-ARMATO', -col - 0.1, -0.06, col + 0.1, 0.02); t.suolo(sx, 0, -col - 0.1, 0); t.suolo(col + 0.1, 0, dx, 0); ntetErba(t, sx, -col - 0.12, 0); ntetErba(t, col + 0.12, dx, 0);
  // acqua
  t.acqua(-R, R, pelo, -0.35); for (const [y, k] of [[pelo - 0.25, 0.8], [pelo - 0.55, 0.55], [pelo - 0.85, 0.75]]) for (const x of [-0.45, 0.35]) t.linea(0.13, x - 0.2 * k, y, x + 0.2 * k, y);
  const tubo = (c, d = 0.055) => { const v = libCoppie(c), a = libParallela(v, false, d), b = libParallela(v, false, -d); t.buco(...a.flat(), ...b.slice().reverse().flat()); t.linea(0.35, ...a.flat()); t.linea(0.35, ...b.flat()); };
  // arrivo dal filtro, fino al fondo, con l'uscita verso l'alto: l'acqua non muove il deposito
  t.buco(-R - s - 0.02, -1.12, -R + 0.02, -1.11, -R + 0.02, -0.99, -R - s - 0.02, -1.0); tubo([-2.0, -0.95, -0.7, -1.06, -0.7, base + 0.35, -0.5, base + 0.3, -0.5, base + 0.45]);
  const xf = -1.85; t.sopra('CLS', 0, xf - 0.2, -1.2, xf + 0.2, -1.2, xf + 0.2, 0.02, xf - 0.2, 0.02); t.sopra(null, 0, xf - 0.14, -1.14, xf + 0.14, -1.14, xf + 0.14, -0.04, xf - 0.14, -0.04); t.linea(0.35, xf - 0.14, -0.62, xf + 0.14, -0.78); for (let k = 0.03; k < 0.27; k += 0.03) t.linea(0.18, xf - 0.14 + k, -0.62 - k * 0.57 - 0.015, xf - 0.14 + k, -0.62 - k * 0.57 + 0.015); tubo([sx, -0.42, xf - 0.14, -0.44]);
  // troppo pieno con il sifone, pompa con la presa che galleggia
  t.buco(R - 0.02, -1.35, R + s + 0.02, -1.36, R + s + 0.02, -1.24, R - 0.02, -1.23); tubo([0.82, pelo - 0.25, 0.82, pelo + 0.05, 1.3, pelo + 0.03, 1.38, pelo - 0.12, 1.5, pelo - 0.12, 1.58, pelo, dx, pelo - 0.02], 0.05);
  t.tondo([0.25, pelo - 0.02], 0.07); t.linea(0.35, 0.25, pelo - 0.09, 0.2, pelo - 0.3, 0.32, base + 0.5, 0.15, base + 0.35); t.rett('ACCIAIO', -0.02, base + s, 0.16, base + 0.4); t.linea(0.5, 0.07, base + 0.4, 0.07, -0.9, 0.2, -0.5, dx, -0.5);
  t.quota([-R, -2.35], [R, -2.35], 0);
  t.nota('sx', 'Dal pluviale', [sx + 0.12, -0.42]); t.nota('sx', 'Pozzetto con il filtro', [xf - 0.03, -0.69]); t.nota('sx', 'Arrivo calmato, sul fondo', [-0.7, -2.0]); t.nota('sx', 'Cisterna prefabbricata', [-R - 0.05, -1.7]); t.nota('sx', 'Letto di ghiaia', [-0.9, base - 0.08]);
  t.nota('dx', 'Chiusino di ispezione', [0.15, -0.02]); t.nota('dx', 'Mandata alla casa e al giardino', [1.5, -0.5]); t.nota('dx', 'Troppo pieno con sifone', [1.44, pelo - 0.12]); t.nota('dx', 'Presa che galleggia', [0.3, pelo - 0.02]); t.nota('dx', 'Pompa', [0.12, base + 0.3]);
}
function ntetAlbero(t) {
  const r = 0.35, buca = 0.55, prof = 0.72, sx = -1.35, dx = 1.35, yz = -0.02;
  t.terra('TERRENO', sx, -1.2, dx, -1.2, dx, 0, buca + 0.06, 0, buca, -prof, -buca, -prof, -buca - 0.06, 0, sx, 0);
  const zolla = [...libCurva(0, yz, r, 0.5, 180, 360, 14)]; t.terra('TERRA-COLTIVO', -buca, -prof, buca, -prof, buca + 0.06, 0, r, yz, ...zolla.slice().reverse().flat(), -buca - 0.06, 0); t.linea(0.35, -buca - 0.06, 0, -buca, -prof, buca, -prof, buca + 0.06, 0); t.linea(0.35, ...zolla.flat()); t.segni.push({ tipo: 'polilinea', chiusa: false, tipoLinea: 'tratti-fitti', penna: 0.18, punti: libCurva(0, yz, r - 0.03, 0.46, 185, 355, 12).map(t.punto) });
  // conca per l'acqua e pacciamatura
  const conca = [-0.72, 0, -0.6, 0.11, -0.5, 0.12, -0.38, 0.03, 0.38, 0.03, 0.5, 0.12, 0.6, 0.11, 0.72, 0]; t.terra('TERRA-COLTIVO', ...conca); t.linea(0.5, ...conca); t.suolo(sx, 0, -0.72, 0); t.suolo(0.72, 0, dx, 0); ntetErba(t, sx, -0.74, 0); ntetErba(t, 0.74, dx, 0);
  // radici, tronco, rami
  for (let i = 0; i < 9; i++) { const a = 195 + i * 18.5, q = pPolare([0, yz - 0.03], 0.3 + 0.12 * ntetCaso(i) * (Math.abs(a - 270) < 45 ? 1 : 0), a), m = pSomma(pMedio([0, yz], q), [0.03 * (ntetCaso(i + 3) - 0.5), 0.02]); t.linea(0.18, 0, yz, ...m, ...q); }
  t.linea(0.35, -0.045, 0.03, -0.03, 0.2, -0.028, 1.6, -0.06, 1.75); t.linea(0.35, 0.045, 0.03, 0.03, 0.2, 0.028, 1.6, 0.05, 1.75); const ramo = (p, a, L, k) => { const q = pPolare(p, L, a); t.linea(k ? 0.25 : 0.18, ...p, ...q); if (k) for (const d of [-32, 6, 34]) ramo(pPolare(p, L * (0.55 + 0.4 * ntetCaso(a + d)), a), a + d, L * 0.55, k - 1); }; for (const [x, y, a, L] of [[-0.03, 1.55, 140, 0.45], [0.03, 1.6, 42, 0.48], [0, 1.7, 92, 0.6], [-0.03, 1.62, 112, 0.5], [0.03, 1.66, 66, 0.52]]) ramo([x, y], a, L * 0.62, 2);
  // tutori fuori dalla zolla
  for (const x of [-0.45, 0.45]) { t.sopra('LEGNO-LUNGO', 90, x - 0.03, -0.8, x, -0.95, x + 0.03, -0.8, x + 0.03, 1.4, x - 0.03, 1.4); } t.rett('LEGNO-LUNGO', -0.5, 1.28, 0.5, 1.35); t.linea(0.5, -0.1, 1.27, -0.03, 1.22, 0.03, 1.28, 0.1, 1.24); 
  t.quota([-buca, -prof], [buca, -prof], -6); t.quota([-r, yz - 0.25], [r, yz - 0.25], 0);
  t.nota('sx', 'Traversa fra i tutori', [-0.3, 1.31]); t.nota('sx', 'Tutori tondi, fuori dalla zolla', [-0.45, 0.7]); t.nota('sx', 'Conca per l\'acqua', [-0.55, 0.115]); t.nota('sx', 'Terra di coltivo', [-0.47, -0.35]); t.nota('sx', 'Fondo smosso', [-0.3, -prof]); t.nota('dx', 'Legatura elastica, che non stringe', [0.03, 1.27]); t.nota('dx', 'Il colletto resta fuori terra', [0.04, 0.05]); t.nota('dx', 'Zolla', [0.2, -0.2]); t.nota('dx', ['Buca larga una volta e mezza', 'la zolla'], [buca + 0.01, -0.55]);
}
const NTET_GIARDINO = { nota: NTET_PARTE };
const NTET_NODI_GIARDINO = [
  ntetNodo('NODO-MURO-GIARDINO-MATTONI', 'Muro da giardino di mattoni', [1.75, 2.15], {}, t => ntetMuroGiardino(t, false), { ...NTET_GIARDINO, fonte: ['neufert', 431], parole: 'recinzione cinta copertina fondazione' }),
  ntetNodo('NODO-MURO-GIARDINO-PIETRA', 'Muro da giardino di pietra', [1.9, 2.15], {}, t => ntetMuroGiardino(t, true), { ...NTET_GIARDINO, fonte: ['neufert', 431], parole: 'recinzione cinta copertina fondazione' }),
  ntetNodo('NODO-COPERTINE-MURO', 'Copertine per muri, tre modi', [1.95, 0.6], {}, ntetCopertine, { ...NTET_GIARDINO, fonte: ['neufert', 431], parole: 'cimasa gocciolatoio recinzione cinta lamiera' }),
  ntetNodo('NODO-PALO-STAFFA', 'Palo di legno su staffa di acciaio', [1.3, 1.55], {}, t => ntetPalo(t, false), { ...NTET_GIARDINO, fonte: ['neufert', 432], parole: 'pergola recinzione plinto pilastro' }),
  ntetNodo('NODO-PALO-INTERRATO', 'Palo di legno interrato nella ghiaia', [1.3, 1.75], {}, t => ntetPalo(t, true), { ...NTET_GIARDINO, fonte: ['neufert', 432], parole: 'pergola recinzione traliccio' }),
  ntetNodo('NODO-PERGOLA', 'Pergola di legno, in sezione', [4.7, 3.5], {}, ntetPergola, { ...NTET_LEGNO_VECCHIO, fonte: ['neufert', 432], parole: 'rampicante giardino travetti plinti' }),
  ntetNodo('NODO-GRADINI-LASTRE', 'Gradini esterni di lastre', [2.55, 1.3], {}, t => ntetGradini(t, 'lastre'), { ...NTET_GIARDINO, fonte: ['neufert', 435], parole: 'scala giardino pietra' }),
  ntetNodo('NODO-GRADINI-BLOCCHI', 'Gradini esterni di blocchi di pietra', [2.55, 1.3], {}, t => ntetGradini(t, 'blocchi'), { ...NTET_GIARDINO, fonte: ['neufert', 435], parole: 'scala giardino calcestruzzo' }),
  ntetNodo('NODO-GRADINI-LEGNO', 'Gradini esterni con tondi di legno', [2.75, 0.9], {}, t => ntetGradini(t, 'legno'), { ...NTET_GIARDINO, fonte: ['neufert', 435], parole: 'scala giardino sentiero pali' }),
  ntetNodo('NODO-BORDO-CUBETTI', 'Bordo di un percorso di cubetti', [1.7, 0.7], { percorso: 'F-CUBETTI' }, (t, n, l) => ntetCordolo(t, n, l, 'cubetti'), { serve: { percorso: 'esterno profondo elementi' }, ...NTET_GIARDINO, fonte: ['neufert', 435], parole: 'cordolo vialetto porfido pavimentazione' }),
  ntetNodo('NODO-BORDO-LAMA', 'Bordo di un percorso di ghiaia', [1.7, 0.55], { percorso: 'F-GHIAIA' }, (t, n, l) => ntetCordolo(t, n, l, 'lama'), { serve: { percorso: 'esterno profondo ghiaietto' }, ...NTET_GIARDINO, fonte: [['neufert', 435], ['neufert', 445]], parole: 'cordolo vialetto acciaio nastro pavimentazione' }),
  ntetNodo('NODO-CUNETTA', 'Cunetta fra percorso e prato', [2.1, 0.65], { percorso: 'F-LASTRE-SU-SABBIA' }, (t, n, l) => ntetCordolo(t, n, l, 'canaletta'), { serve: { percorso: 'esterno profondo' }, ...NTET_GIARDINO, fonte: ['neufert', 445], parole: 'canaletta scolo acqua piovana vialetto' }),
  ntetNodo('NODO-CISTERNA', 'Cisterna per l\'acqua piovana', [4.4, 3.45], {}, ntetCisterna, { stato: 'verificare', nota: NTET_INDICATIVE, fonte: ['neufert', 436], parole: 'recupero acqua serbatoio filtro giardino' }),
  ntetNodo('NODO-ALBERO-PIANTAGIONE', 'Piantagione di un albero', [2.7, 3.45], {}, ntetAlbero, { ...NTET_GIARDINO, fonte: ['neufert', 438], parole: 'buca zolla tutore giardino verde' })
];
// ---------- piscina ----------
// le onde dell'acqua sotto il pelo
function ntetAcqua(t, x1, x2, y, giu) { const k = detMm(1.3, t.l); t.linea(0.25, x1, y, x2, y); for (let i = 1, z = y - k * 1.6; z > giu; z -= k * (2 + i * 0.5), i++) { const a = (x2 - x1) * (0.12 + 0.3 * ntetCaso(i)), b = (x2 - x1) * (0.55 + 0.4 * ntetCaso(i + 9)); t.linea(0.13, x1 + a, z, x1 + b, z); } }
function ntetPiscinaBordo(t) {
  const s = 0.25, pelo = -0.15, basso = -0.95, dx = 1.15, sx = -0.5, e = 0.006;
  t.taglio([0, basso], [s, basso]); t.taglio([dx, 0.01], [dx, -0.33]); t.terra('RIPORTO', s, basso, dx, basso, dx, -0.33, s, -0.33); ntetAcqua(t, sx, -0.016, pelo, basso);
  t.rett('CLS-ARMATO', 0, basso, s, -0.1); t.rett('GHIAIA', s, -0.33, dx, -0.18); t.rett('CLS', s + 0.01, -0.18, dx, -0.1); t.rett('PUR', s, -0.18, s + 0.01, -0.1, 90); t.rett('MALTA', 0, -0.1, dx, -0.05);
  t.pezzo('LASTRE-PIETRA', [[-0.06, -0.05], [0.495, -0.05], [0.495, 0.01], [-0.06, 0], ...libCurva(-0.06, -0.025, 0.025, 0.025, 90, 270, 6)]); for (let x = 0.5; x < dx - 0.05; x += 0.4) t.rett('LASTRE-PIETRA', x + 0.005, -0.05, Math.min(x + 0.395, dx), 0.01);
  t.telo('FILTRO', [-e, basso], [-e, -0.18]); t.linea(0.5, 0.12, -0.105, -0.004, -0.105, -0.004, -0.2); t.bullone([0.07, -0.1], [0.07, -0.17], 0.005); t.telo('GUAINA', [-0.014, basso], [-0.014, -0.11], [-0.006, -0.105]);
  t.quota([sx + 0.1, pelo], [sx + 0.1, 0], 0);
  t.nota('sx', 'Bordo arrotondato, che non scivola', [-0.06, -0.02]); t.nota('sx', 'Pelo dell\'acqua', [sx + 0.25, pelo]); t.nota('sx', 'Telo della vasca', [-0.014, -0.5]); t.nota('sx', 'Feltro contro il muro', [-e, -0.62]); t.nota('dx', 'Pavimento in pendenza verso fuori', [0.75, -0.02]); t.nota('dx', ['Lamiera rivestita, avvitata:', 'il telo ci si salda sopra'], [0.1, -0.105]); t.nota('dx', 'Giunto fra vasca e pavimento', [s + 0.005, -0.15]); t.nota('dx', 'Parete della vasca', [s - 0.07, -0.65]);
}
function ntetPiscinaSfioro(t) {
  const s = 0.3, basso = -1.25, sx = -0.5, dx = 1.65, c1 = 0.28, c2 = 0.52, fondo = -0.3, L = 0.95;
  t.taglio([0, basso], [s, basso]); t.taglio([dx, 0], [dx, -0.25]); t.terra('RIPORTO', s, basso, dx, basso, dx, -0.25, L + 0.15, -0.25, L + 0.15, -0.45, s, -0.9); ntetAcqua(t, sx, 0.02, -0.03, basso);
  // parete con la mensola che porta il canale
  const can = [[c1 - 0.02, -0.06], [c1 - 0.02, fondo - 0.05], [c2 + 0.02, fondo - 0.05], [c2 + 0.02, -0.04]]; t.pezzo('CLS-ARMATO', [[0, basso], [s, basso], [s, -0.9], [L + 0.15, -0.45], [L + 0.15, -0.3], [L, -0.3], [L, -0.04], ...can.slice().reverse(), [0.0, -0.1]]);
  t.rett('CLS-ARMATO', L + 0.02, -0.25, dx, -0.04); t.rett('PUR', L, -0.25, L + 0.02, -0.04, 90); t.rett('PUR', L, -0.3, L + 0.15, -0.28); t.terra('MALTA', L + 0.02, -0.28, L + 0.15, -0.28, L + 0.15, -0.25, L + 0.02, -0.25);
  // verso l'acqua il bordo è basso, e l'acqua lo scavalca per entrare nel canale
  t.poli('MALTA', 0, -0.02, -0.11, 0, -0.1, c1 - 0.02, -0.06, c1 - 0.02, -0.045, 0, -0.085, -0.02, -0.095); t.poli('PIASTRELLE', 0, -0.03, -0.095, 0, -0.085, c1 - 0.02, -0.045, c1 - 0.02, -0.033, 0, -0.073, -0.03, -0.075); t.rett('MALTA', -0.02, basso, 0, -0.11, 90); t.rett('PIASTRELLE', -0.03, basso, -0.02, -0.095, 90);
  // canale: guscio, scarico, griglia
  t.pezzo('CLS', [can[0], can[1], can[2], [can[3][0], -0.06], [c2, -0.06], [c2, fondo + 0.04], ...libCurva(c2 - 0.04, fondo + 0.04, 0.04, 0.04, 0, -90, 4), ...libCurva(c1 + 0.04, fondo + 0.04, 0.04, 0.04, 270, 180, 4), [c1, -0.06]]);
  const xm = (c1 + c2) / 2, v = libParallela([[xm, fondo], [xm, -0.48], [xm + 0.26, -0.72]], false, 0.035), w = libParallela([[xm, fondo], [xm, -0.48], [xm + 0.26, -0.72]], false, -0.035); t.buco(...v.flat(), ...w.slice().reverse().flat()); t.linea(0.35, ...v.flat()); t.linea(0.35, ...w.flat()); t.tubo(xm + 0.33, -0.78, 0.09);
  t.rett('PIASTRELLE', c2 + 0.005, -0.012, dx, 0.0); t.rett('MALTA', c2 + 0.005, -0.04, dx, -0.012); t.chiusa(0.35, [c1 - 0.015, -0.055], [c2, -0.035], [c2, 0.0], [c1 - 0.015, -0.025]); for (let x = c1; x < c2 - 0.01; x += Math.max(0.02, detMm(0.9, t.l))) { const k = (x - c1 + 0.015) / (c2 - c1 + 0.015); t.linea(0.18, x, -0.055 + k * 0.02, x, -0.025 + k * 0.025); } t.sopra('PUR', 90, L, -0.04, L + 0.015, -0.04, L + 0.015, 0, L, 0);
  t.freccia([0.05, 0.02], [0.24, 0.05]); t.freccia([0.95, 0.06], [0.7, 0.05]);
  t.nota('sx', 'Piastrella con la presa per le mani', [0.02, -0.075]); t.nota('sx', 'Acqua a filo del bordo', [sx + 0.2, -0.03]); t.nota('sx', 'Malta impermeabile e piastrelle', [-0.015, -0.5]); t.nota('sx', 'Parete della vasca', [0.1, -1]); t.nota('dx', 'Griglia che si toglie', [c2 - 0.03, -0.015]); t.nota('dx', 'Pavimento che non scivola', [1.3, -0.006]); t.nota('dx', 'Giunto con nastro di tenuta', [L + 0.01, -0.16]); t.nota('dx', 'Canale di sfioro', [c2 - 0.03, -0.2]); t.nota('dx', 'Appoggio che scorre', [L + 0.1, -0.29]); t.nota('dx', 'Collettore verso la vasca di compenso', [xm + 0.38, -0.78]);
}
function ntetPiscinaFondo(t) {
  const s = 0.25, h = 0.2, alto = 0.75, dx = s + 1, r = 0.06, mag = 0.08, sx = -0.45, base = -h - mag;
  t.taglio([0, alto], [s, alto]); t.taglio([dx, 0], [dx, base - 0.15]); t.terra('RIPORTO', sx, -h - 0.02, 0, -h - 0.02, 0, alto, sx, alto); t.terra('TERRENO', sx, base - 0.35, dx, base - 0.35, dx, base - 0.15, -0.25, base - 0.15, -0.25, -h - 0.02, sx, -h - 0.02);
  t.rett('GHIAIA', -0.25, base - 0.15, dx, base); t.rett('CLS', -0.15, base, dx, -h); t.pezzo('CLS-ARMATO', [[-0.1, -h], [dx, -h], [dx, 0], [s, 0], [s, alto], [0, alto], [0, 0], [-0.1, 0]]); t.vista([0, 0], [s, 0]); t.nero(s / 2 - 0.002, -0.1, s / 2 + 0.002, -0.1, s / 2 + 0.002, 0.1, s / 2 - 0.002, 0.1);
  t.pezzo('MASSETTO', [[s, 0], [s + r, 0], ...libCurva(s + r, r, r, r, 270, 180, 6)]); const e = 0.006, via = k => [[s + k, alto], [s + k, r], ...libCurva(s + r, r, r - k, r - k, 180, 270, 6), [dx, k]]; t.telo('FILTRO', ...via(e)); t.telo('GUAINA', ...via(0.014)); ntetAcqua(t, s + 0.03, dx, alto - 0.08, 0.1); t.tubo(-0.17, base - 0.08, 0.05);
  t.freccia([dx - 0.25, 0.08], [dx - 0.5, 0.08]);
  t.nota('sx', 'Parete della vasca', [0.1, 0.5]); t.nota('sx', 'Nastro di tenuta nella ripresa di getto', [s / 2, 0.07]); t.nota('sx', 'Tubo drenante intorno alla vasca', [-0.2, base - 0.08]); t.nota('dx', 'Telo saldato, su feltro', [s + 0.014, 0.4]); t.nota('dx', 'Raccordo curvo, raggio 4-10 cm', [s + 0.022, 0.03]); t.nota('dx', 'Pendenza del fondo, 5-10%', [dx - 0.35, 0.08]); t.nota('dx', 'Platea', [dx - 0.2, -h / 2]);
}
// ---------- fuoco ----------
function ntetFuocoTetto(t, n, l) {
  const g = 15, c = naltTetto(n.tetto.strati), D = c.s, m = 0.15, L = 0.95, tg = Math.tan(disRad(g)), co = Math.cos(disRad(g)), basso = -0.5, yo = D / co;
  // il muro passa fra due falde che salgono verso destra: Y = 0 del nodo è la faccia di sotto del tetto sull'asse del muro
  const F = naltFalda(t, [0, 0], g), ym = yo + m * tg + 0.3; t.taglio([-m, basso], [m, basso]);
  for (const v of [-1, 1]) { const a = v < 0 ? -L : m + 0.02, b = v < 0 ? -m - 0.02 : L; const s1 = v < 0 ? -L / co : F.su(a), s2 = v < 0 ? F.su(b) : L / co; if (v < 0) F.taglio([s1, D], [s1, 0]); else F.taglio([s2, D], [s2, 0]);
    naltManto(F, c.sopra, D, s1, s2, v < 0 ? s1 - 0.1 : F.su(m + 0.05), { fine: v < 0 ? F.su(b - 0.02) : s2, sinistra: v < 0 ? s1 : -Infinity, primo: false }); F.stesi([c.iso], [s1, s2], { cima: D }); naltFodera(F, c.p.slice(c.iso.i + 1), D, s1, s2); }
  t.rett('CLS-ARMATO', -m, basso, m, ym); for (const v of [-1, 1]) t.pezzo('LANA-PANNELLO', [[v * m, F.quota(v * m, 0)], [v * (m + 0.02), F.quota(v * (m + 0.02), 0)], [v * (m + 0.02), F.quota(v * (m + 0.02), D - c.iso.da)], [v * m, F.quota(v * m, D - c.iso.da)]], 90);
  t.telo('LAMIERA', [-m - 0.045, ym - 0.05], [-m - 0.035, ym - 0.04], [-m - 0.035, ym + 0.035], [m + 0.035, ym + 0.02], [m + 0.035, ym - 0.04], [m + 0.045, ym - 0.05]); t.poli('CLS', 0, -m, ym, m, ym, m, ym + 0.012, -m, ym + 0.03);
  for (const v of [-1, 1]) { const y = F.quota(v * m, D); t.telo('LAMIERA', [v * (m + 0.003), y + 0.16], [v * (m + 0.003), y + 0.012], F.punto([F.su(v * (m + 0.17))(D + 0.012), D + 0.012])); }
  t.quota([m + 0.12, F.quota(m, D)], [m + 0.12, ym], 0);
  t.nota('sx', 'Muro tagliafuoco, senza interruzioni', [-0.05, basso + 0.15]); t.nota('sx', ['Lana di roccia nel giunto:', 'i travetti si fermano prima'], [-m - 0.01, F.quota(-m, D * 0.35)]); t.nota('sx', ['Il muro esce dal tetto', 'almeno 30,00 cm'], [-0.04, ym - 0.12]); t.nota('sx', 'Scossalina e conversa', [-m - 0.035, ym - 0.02]);
  const X = L - 0.14; return { strati: n.tetto.strati, asse: 'o', da: F.quota(X, D), verso: -1, lungo: X, cima: Math.max(ym, F.quota(L, D)) + 0.05, pendenza: tg };
}
function ntetFuocoSoletta(t) {
  const m = 0.12, h = 0.16, o = 0.5, L = 1, basso = -0.65, tr = 0.18, tav = 0.024;
  t.taglio([-m, basso], [m, basso]); t.taglio([-L, tav + 0.06], [-L, -tr - 0.025]); t.taglio([L, tav + 0.06], [L, -tr - 0.025]);
  // y = 0 è la faccia di sopra della soletta; i travetti ci si fermano contro
  t.pezzo('CLS-ARMATO', [[-m - o, -h], [-m, -h], [-m, basso], [m, basso], [m, -h], [m + o, -h], [m + o, 0], [-m - o, 0]]);
  for (const v of [-1, 1]) { const a = v * (m + o + 0.015), q = (mat, y1, y2, z = a) => t.rett(mat, Math.min(z, v * L), y1, Math.max(z, v * L), y2); q('LANA', -tr, 0); q('CARTONGESSO', -tr - 0.025, -tr); t.rett('LANA-PANNELLO', Math.min(v * (m + o), a), -h, Math.max(v * (m + o), a), 0, 90); q('LEGNO-LUNGO', 0, tav); }
  t.rett('LANA-PANNELLO', -m - o - 0.015, 0, m + o + 0.015, tav); t.telo('GUAINA', [-L, tav + 0.003], [L, tav + 0.003]); t.rett('GHIAIA', -L, tav + 0.006, L, tav + 0.06);
  t.quota([-m - o, -h], [-m, -h], -5); t.quota([m, -h], [m + o, -h], -5); t.quota([-m, basso + 0.15], [m, basso + 0.15], 0);
  t.nota('sx', 'Manto che non propaga il fuoco', [-0.75, tav + 0.03]); t.nota('sx', 'Tetto di legno, interrotto', [-L + 0.15, -0.09]); t.nota('sx', 'Muro tagliafuoco', [-0.05, -0.4]); t.nota('dx', 'Lana di roccia al posto del tavolato', [0.3, tav / 2]); t.nota('dx', ['Soletta al fuoco, sporge almeno', '50,00 cm per parte'], [0.35, -0.08]); t.nota('dx', 'Giunto di lana di roccia', [m + o + 0.008, -0.12]);
}
function ntetFuocoPilastro(t, n, l, tipo) {
  const h = 0.2, b = 0.2, a = 0.02, e = 0.025;
  if (tipo === 'lastre') {
    t.doppioT([0, 0], h, b); const x = b / 2, y = h / 2; for (const v of [-1, 1]) { t.rett('CARTONGESSO', -x - e, v > 0 ? y : -y - e, x + e, v > 0 ? y + e : -y, 0); t.rett('CARTONGESSO', v > 0 ? x : -x - e, -y, v > 0 ? x + e : -x, y, 90); for (const w of [-1, 1]) { const q = [v * (x + e / 2), w * (y + e)]; t.ferro(0.003, q, [q[0], q[1] - w * 0.065]); } }
    for (const v of [-1, 1]) t.rett('CARTONGESSO', Math.min(v * 0.008, v * 0.088), -0.012, Math.max(v * 0.008, v * 0.088), 0.012);
    t.nota('sx', ['Lastra al fuoco: lo spessore', 'dipende dal profilo'], [-x - e / 2, 0.05]); t.nota('sx', 'Traversa dietro il giunto', [-0.06, 0]); t.nota('dx', 'Viti o graffe', [x + e / 2, y - 0.02]); t.nota('dx', 'Pilastro di acciaio', [0.003, -0.05]); t.nota('dx', 'Giunti sfalsati fra una faccia e l\'altra', [x + e / 2, -0.08]);
  } else {
    const k = 0.055, x = b / 2 + 0.012, y = h / 2 + 0.012, R = (d, pen, tl) => t.metti({ tipo: 'polilinea', chiusa: true, penna: pen, ...(tl ? { tipoLinea: tl } : {}), punti: [[-x - d, -y - d], [x + d, -y - d], [x + d, y + d], [-x - d, y + d]].map(t.punto) });
    t.metti(detPezzo('INTONACO', [[-x - k, -y - k], [x + k, -y - k], [x + k, y + k], [-x - k, y + k]].map(t.punto), { isole: [{ punti: [[-x, -y], [x, -y], [x, y], [-x, y]].map(t.punto) }] })); for (const v of [-1, 1]) t.terra('CLS', Math.min(v * 0.006, v * b / 2), -h / 2 + 0.017, Math.max(v * 0.006, v * b / 2), -h / 2 + 0.017, Math.max(v * 0.006, v * b / 2), h / 2 - 0.017, Math.min(v * 0.006, v * b / 2), h / 2 - 0.017); t.doppioT([0, 0], h, b);
    R(0.006, 0.35, 'tratti-fitti'); R(0.042, 0.25, 'tratteggiata'); for (const v of [-1, 1]) for (const w of [-1, 1]) { t.tondo([v * (x + 0.002), w * (y + 0.002)], 0.005, { pieno: true }); t.linea(0.5, v * (x + k - 0.03), w * (y + k), v * (x + k), w * (y + k), v * (x + k), w * (y + k - 0.03)); }
    t.nota('sx', 'Paraspigolo', [-x - k, y + k - 0.01]); t.nota('sx', 'Intonaco leggero, 35 mm o più', [-x - 0.024, 0.06]); t.nota('sx', 'Rete porta intonaco su tondini', [-x - 0.006, 0.01]); t.nota('sx', 'Finitura, 5 mm o più', [-x - 0.049, -0.05]); t.nota('dx', 'Rete di armatura', [x + 0.042, 0.06]); t.nota('dx', ['Riempimento contro gli urti,', 'almeno fino a 1,50 m'], [0.06, 0]); t.nota('dx', 'Pilastro di acciaio', [0.003, -0.05]);
  }
}
function ntetFuocoControsoffitto(t, n, l) {
  const so = n.solaio.strati, f = detPosti(so), k = detPosti(n.controsoffitto.strati), s = detSpesso(so), sk = detSpesso(n.controsoffitto.strati), w = 0.2, dx = 1.35, lastra = k[k.length - 1], yl = -s - lastra.da, basso = -s - sk - 0.3, alto = 0.3;
  t.taglio([-w, alto], [0, alto]); t.taglio([-w, basso], [0, basso]); t.taglio([dx, 0], [dx, -s - sk]); const po = f.find(x => x.materiale === 'CLS-ARMATO') || f[f.length - 1];
  t.pezzo('CLS-ARMATO', [[-w, basso], [0, basso], [0, -po.a], [dx, -po.a], [dx, -po.da], [0, -po.da], [0, alto], [-w, alto]]); t.stesi(f.filter(x => x !== po), [0.01, dx]); t.rett('ANTICALPESTIO', 0, -po.da, 0.01, 0, 90);
  t.stesi(k.slice(1), [0.006, dx], { cima: -s }); t.nero(0, yl - lastra.spessore, 0.006, yl - lastra.spessore, 0.006, yl, 0, yl); t.nero(0, yl, 0.04, yl, 0.04, yl + 0.003, 0.003, yl + 0.003, 0.003, yl + 0.04, 0, yl + 0.04);
  for (const x of [0.35, 0.975]) { t.buco(x - 0.03, yl, x + 0.03, yl, x + 0.03, yl + 0.032, x - 0.03, yl + 0.032); t.linea(0.5, x - 0.03, yl + 0.026, x - 0.03, yl + 0.002, x + 0.03, yl + 0.002, x + 0.03, yl + 0.026); t.ferro(0.004, [x, yl + 0.004], [x, -po.a]); t.nero(x - 0.012, -po.a, x + 0.012, -po.a, x + 0.012, -po.a - 0.012, x - 0.012, -po.a - 0.012); }
  t.linea(0.18, 0.66, yl - lastra.spessore / 2, dx, yl - lastra.spessore / 2); t.linea(0.18, 0.006, yl - lastra.spessore / 2, 0.66, yl - lastra.spessore / 2); t.linea(0.35, 0.66, yl, 0.66, yl - lastra.spessore / 2); t.linea(0.35, 0.975, yl - lastra.spessore / 2, 0.975, yl - lastra.spessore);
  t.quota([0.35, yl - lastra.spessore], [0.975, yl - lastra.spessore], -5); t.sopra(null, 0, 0.55, -s - 0.13, 0.82, -s - 0.13, 0.82, -s - 0.03, 0.55, -s - 0.03);
  t.nota('sx', 'Muro', [-w / 2, 0.15]); t.nota('sx', 'Angolare e sigillatura al fuoco', [0.002, yl - 0.008]); t.nota('dx', 'Canale di aria o impianti', [0.8, -s - 0.08]); t.nota('dx', 'Pendini di acciaio, in alto tasselli al fuoco', [0.975, -s - 0.03]); t.nota('dx', nosDi('Lana di roccia', k[1], 'LANA-PANNELLO'), [1.2, yl + 0.02]); t.nota('dx', 'Lastre a giunti sfalsati', [1.25, yl - lastra.spessore * 0.7]);
  return { strati: so, asse: 'o', da: 0, verso: -1, lungo: 1.15, cima: 0.05 };
}
const NTET_FUOCO = { stato: 'verificare', nota: 'La resistenza al fuoco la dà una prova o un calcolo, non questo disegno. ' + NTET_PARTE };
const NTET_NODI_FUOCO = [
  ntetNodo('NODO-PISCINA-BORDO', 'Bordo di piscina con telo', [1.75, 1.15], {}, ntetPiscinaBordo, { fonte: ['neufert', 370], nota: NTET_FERRI + '. ' + NTET_INDICATIVE, parole: 'vasca liner rivestimento nuoto' }),
  ntetNodo('NODO-PISCINA-SFIORO', 'Piscina con canale di sfioro', [2.25, 1.45], {}, ntetPiscinaSfioro, { fonte: ['neufert', 370], nota: NTET_FERRI + '. ' + NTET_INDICATIVE, parole: 'vasca bordo griglia nuoto troppo pieno' }),
  ntetNodo('NODO-PISCINA-FONDO', 'Piscina, attacco fra parete e fondo', [1.75, 1.4], {}, ntetPiscinaFondo, { fonte: ['neufert', 370], nota: NTET_FERRI + '. ' + NTET_PARTE, parole: 'vasca platea telo nuoto' }),
  ntetNodo('NODO-FUOCO-MURO-TETTO', 'Muro tagliafuoco che esce dal tetto', [2.05, 1.35], { tetto: 'C-INCLINATO-VENTILATO' }, ntetFuocoTetto, { serve: { tetto: 'telaio tegole' }, ...NTET_FUOCO, fonte: ['neufert', 513], parole: 'antincendio compartimento rei parapetto' }),
  ntetNodo('NODO-FUOCO-MURO-SOLETTA', 'Muro tagliafuoco con soletta a sbalzo', [2.15, 0.9], {}, ntetFuocoSoletta, { ...NTET_FUOCO, fonte: ['neufert', 513], parole: 'antincendio compartimento rei tetto piano' }),
  ntetNodo('NODO-FUOCO-PILASTRO-LASTRE', 'Pilastro di acciaio dentro lastre', [0.25, 0.25], {}, (t, n, l) => ntetFuocoPilastro(t, n, l, 'lastre'), { ...NTET_FUOCO, nota: NTET_PIANTA + '. ' + NTET_FUOCO.nota, fonte: ['neufert', 514], parole: 'antincendio protezione rei hea heb' }),
  ntetNodo('NODO-FUOCO-PILASTRO-INTONACO', 'Pilastro di acciaio dentro l\'intonaco', [0.35, 0.35], {}, (t, n, l) => ntetFuocoPilastro(t, n, l, 'intonaco'), { ...NTET_FUOCO, nota: NTET_PIANTA + '. ' + NTET_FUOCO.nota, fonte: ['neufert', 514], parole: 'antincendio protezione rei hea heb' }),
  ntetNodo('NODO-FUOCO-CONTROSOFFITTO', 'Controsoffitto al fuoco, contro il muro', [1.75, 1.3], { solaio: 'S-SOLETTA-SECCO', controsoffitto: 'K-FUOCO-LASTRE' }, ntetFuocoControsoffitto, { serve: { solaio: 'getto finito', controsoffitto: 'plenum' }, ...NTET_FUOCO, fonte: ['neufert', 515], parole: 'antincendio rei pendini membrana' })
];
// ---------- canne, altezze di piano, rumore ----------
function ntetCanna(t) {
  const P = 3, H = 2.7, w = 0.2, d = 0.05, v = 0.12, m = 0.08, X = [-m, 0, w, w + d, w + d + v, w + d + v + m], sx = -0.9, dx = 2.6, n = 3, cima = n * P + 1.1, B = 'BLOCCHI-LEGGERI', xp = 1.9, top = k => k * P + H;
  t.taglio([sx, 0], [sx, -0.3]); t.taglio([dx, 0], [dx, -0.3]); t.rett('CLS-ARMATO', sx, -0.3, dx, 0);
  for (let k = 0; k < n; k++) { t.taglio([sx, top(k)], [sx, top(k) + 0.3]); t.taglio([dx, top(k)], [dx, top(k) + 0.3]); t.rett('CLS-ARMATO', sx, top(k), X[0], top(k) + 0.3); t.rett('CLS-ARMATO', X[5], top(k), dx, top(k) + 0.3); }
  // pareti della canna; a destra le griglie dei bagni, in alto in ogni piano
  const gr = k => [k * P + 2.3, k * P + 2.5], uscita = [cima - 0.45, cima - 0.15]; t.rett(B, X[0], 0, 0, uscita[0], 90); let y = 0; for (let k = 0; k < n; k++) { t.rett(B, X[4], y, X[5], gr(k)[0], 90); y = gr(k)[1]; } t.rett(B, X[4], y, X[5], uscita[0], 90); t.rett('CLS-ARMATO', X[0] - 0.1, cima - 0.15, X[5] + 0.1, cima - 0.05); for (const x of [X[0], X[4]]) for (let z = uscita[0] + 0.04; z < uscita[1] - 0.02; z += 0.06) t.linea(0.35, x, z + 0.03, x + m, z);
  // la canna secondaria sale di un piano, poi entra nella principale; un fondello la divide da quella di sopra
  let da = 0; for (let k = 0; k < n; k++) { const e = k < n - 1 ? (k + 1) * P + 2.05 : uscita[0]; t.rett(B, X[2], k ? da : 0, X[3], e, 90); da = e + 0.2; const f = gr(k)[0] - 0.05; t.rett(B, k < 1 ? X[3] : X[2] + d, f - 0.05, X[4], f); }
  for (let k = 0; k < n; k++) {
    const [a, b] = gr(k); for (let z = a + 0.03; z < b - 0.01; z += 0.045) t.linea(0.35, X[4], z + 0.02, X[5], z); t.freccia([1.25, (a + b) / 2], [X[5] + 0.06, (a + b) / 2]); t.freccia([X[3] + v / 2, b + 0.1], [X[3] + v / 2, b + 0.5]); if (k < n - 1) t.freccia([X[3] + v / 2, a + P - 0.4], [0.1, a + P - 0.1]);
    t.rett('FORATI', xp, k * P + 2.1, xp + 0.1, top(k), 90); t.chiusa(0.25, [xp + 0.03, k * P + 0.05], [xp + 0.07, k * P + 0.05], [xp + 0.07, k * P + 2.1], [xp + 0.03, k * P + 2.1]); t.freccia([xp + 0.45, k * P + 0.1], [xp - 0.4, k * P + 0.1]); t.dice('Bagno cieco', [1.1, k * P + 1.3]);
  }
  t.freccia([w / 2, 4.2], [w / 2, 5]); t.freccia([w / 2, 7.2], [w / 2, 8]); for (const [a, b] of [[X[0] - 0.05, X[0] - 0.5], [X[5] + 0.05, X[5] + 0.5]]) t.freccia([a, cima - 0.3], [b, cima - 0.3]);
  t.quota([dx - 0.2, 0], [dx - 0.2, P], 0);
  t.nota('sx', 'Uscita su due lati opposti', [X[0] + 0.04, cima - 0.3]); t.nota('sx', 'Isolante fuori dal tetto', [X[0] + 0.02, n * P + 0.3], true); t.nota('sx', 'Canna principale', [0.06, 5.6]); t.nota('sx', ['La secondaria entra nella', 'principale un piano più su'], [X[2] + d / 2, P + 2.15]); t.nota('sx', 'Solaio', [sx + 0.2, top(0) + 0.15], true); t.nota('dx', 'Griglia in alto', [X[5] - 0.03, 2.4]); t.nota('dx', 'Fondello fra due canne', [X[3] + 0.08, gr(1)[0] - 0.075]); t.nota('dx', 'Aria dalla fessura sotto la porta', [xp + 0.2, 0.1]);
}
function ntetCannaPianta(t) {
  const m = 0.05, a = 0.2, b = 0.09, h = 0.17, W = 2 * a + 2 * b + 5 * m, B = 'BLOCCHI-LEGGERI', f = 0.1, L = 0.35, y1 = h + 2 * m; let x = m; const vani = []; for (const w of [a, b, a, b]) { vani.push([x, x + w]); x += w + m; }
  t.taglio([-L, -f], [-L, 0]); t.taglio([W + L, -f], [W + L, 0]); t.metti(detPezzo(B, [[0, 0], [W, 0], [W, y1], [0, y1]].map(t.punto), { isole: vani.map(([p, q]) => ({ punti: [[p, m], [q, m], [q, m + h], [p, m + h]].map(t.punto) })) })); t.linea(0.35, vani[1][1] + m / 2, 0, vani[1][1] + m / 2, y1);
  const g = [vani[1][0], vani[1][1]]; t.rett('FORATI', -L, -f, g[0], 0); t.rett('FORATI', g[1], -f, W + L, 0); t.rett('INTONACO', -L, -f - 0.012, g[0], -f); t.rett('INTONACO', g[1], -f - 0.012, W + L, -f); t.buco(g[0], 0.0, g[1], 0.0, g[1], m, g[0], m); for (const q of g) t.linea(0.35, q, -f - 0.012, q, m); for (let z = -f; z < -f + 0.05; z += 0.012) t.linea(0.25, g[0], z, g[1], z); for (const [p, q] of vani) { t.linea(0.13, p, m, q, m + h); t.linea(0.13, p, m + h, q, m); }
  t.freccia([(g[0] + g[1]) / 2, -0.35], [(g[0] + g[1]) / 2, -f - 0.03]); t.quota([vani[0][1], y1], [vani[0][0], y1], -5); t.quota([vani[1][1], y1], [vani[1][0], y1], -5); t.quota([0, m], [0, m + h], 5); t.dice('Bagno', [0.05, -0.28]);
  t.nota('sx', 'Canna principale', [vani[0][0] + 0.03, m + 0.13]); t.nota('sx', 'Canna secondaria, una per bagno', [g[0] + 0.02, m + 0.04]); t.nota('dx', 'Canne di un altro gruppo di bagni', [vani[2][0] + 0.1, m + 0.1]); t.nota('dx', 'Griglia, o aspiratore', [g[1] - 0.01, -f + 0.025]); t.nota('dx', 'Parete del bagno', [W + 0.15, -f / 2]);
}
// ntetInterpiano(t, { netta, vuoto, soletta, pav, rialzo, canali }): la sezione vicino alla facciata, da un pavimento finito a quello di sopra
function ntetInterpiano(t, { netta, vuoto, soletta, pav, rialzo = 0, canali }) {
  const dx = 2.3, s = 0.25, piano = netta + vuoto + soletta + pav + rialzo, par = 0.85, alto = piano + 0.35, basso = -pav - rialzo - soletta - 0.25, sof = netta, int = netta + vuoto, xs = s;
  t.taglio([0, alto], [s, alto]); t.taglio([0, basso], [s, basso]);
  for (const y of [0, piano]) { t.taglio([dx, y], [dx, y - pav - rialzo - soletta]); const ys = y - pav - rialzo; t.pezzo('CLS-ARMATO', [[s * 0.4, ys - soletta], [dx, ys - soletta], [dx, ys], [s * 0.4, ys]]); t.rett('XPS', 0, ys - soletta, s * 0.4, ys, 90);
    if (rialzo) { t.rett('OSB', xs, y - 0.04, dx, y); for (let x = xs + 0.05; x < dx; x += 0.6) { t.ferro(0.02, [x, ys], [x, y - 0.045]); t.nero(x - 0.05, ys, x + 0.05, ys, x + 0.05, ys + 0.006, x - 0.05, ys + 0.006); t.nero(x - 0.04, y - 0.046, x + 0.04, y - 0.046, x + 0.04, y - 0.04, x - 0.04, y - 0.04); } for (const x of [0.62, 0.7, 1.35]) t.tondo([x, ys + 0.03], 0.02, { penna: 0.25 }); }
    else { t.rett('ANTICALPESTIO', xs, ys, dx, ys + 0.02); t.rett('MASSETTO', xs, ys + 0.02, dx, y); } }
  // parapetto, finestra, architrave
  t.rett('BLOCCHI-LATERIZIO', 0, 0 - pav - rialzo, s, par); t.rett('BLOCCHI-LATERIZIO', 0, piano - pav - rialzo, s, alto); t.rett('BLOCCHI-LATERIZIO', 0, basso, s, -pav - rialzo - soletta); const arc = vuoto > 0.05 ? sof + 0.02 : int - 0.01; if (int - arc > 0.06) t.rett('CLS-ARMATO', 0, arc, s, int);
  const ya = Math.min(arc, int), x = 0.09; t.rett('LEGNO-TESTA', x, par, x + 0.07, par + 0.07); t.rett('LEGNO-TESTA', x, ya - 0.07, x + 0.07, ya); t.vista([x + 0.025, par + 0.07], [x + 0.025, ya - 0.07]); t.vista([x + 0.045, par + 0.07], [x + 0.045, ya - 0.07]); t.vista([0, par], [0, ya]); t.vista([s, par], [s, ya]); t.rett('LASTRE-PIETRA', x + 0.07, par, s + 0.04, par + 0.025);
  t.chiusa(0.25, [s + 0.05, 0.12], [s + 0.13, 0.12], [s + 0.13, par - 0.15], [s + 0.05, par - 0.15]);
  if (vuoto) {
    t.rett('CARTONGESSO', s, sof, dx, sof + 0.015); for (const q of [0.6, 1.66, 2.2]) t.ferro(0.004, [q, sof + 0.02], [q, int]); t.chiusa(0.35, [0.95, sof], [1.5, sof], [1.5, sof + 0.08], [0.95, sof + 0.08]);
    if (canali) { const h = Math.min(0.3, vuoto - 0.25), y0 = int - h - 0.06; t.chiusa(0.35, [0.75, y0], [1.55, y0], [1.55, y0 + h], [0.75, y0 + h]); t.linea(0.13, 0.75, y0, 1.55, y0 + h); t.linea(0.13, 0.75, y0 + h, 1.55, y0); t.nota('dx', 'Canali dell\'aria', [1.4, y0 + h / 2]); } for (const q of [1.8, 1.92, 2.04]) t.tondo([q, int - 0.1], 0.03, { penna: 0.25 });
    t.nota('dx', ['Controsoffitto: ' + misura(vuoto * 100) + ' cm', 'per gli impianti'], [1.7, sof + 0.008]); t.nota('dx', 'Lampada nel controsoffitto', [1.45, sof + 0.04], true); t.nota('dx', 'Cavi e tubi', [2.06, int - 0.1], true);
  }
  t.quota([1.15, 0], [1.15, netta], 0); t.quota([-0.25, 0], [-0.25, piano], 0); t.via(0.13, 'tratteggiata', -0.3, 0, 0, 0); t.via(0.13, 'tratteggiata', -0.3, piano, 0, piano);
  t.nota('dx', rialzo ? 'Pavimento sopraelevato' : 'Massetto galleggiante', [2, piano - 0.02]); t.nota('dx', 'Soletta', [2.1, int + soletta / 2]); t.nota('sx', 'Finestra', [x + 0.03, 1.7]); t.nota('sx', 'Radiatore o convettore', [s + 0.09, 0.5]); t.nota('sx', 'Altezza di interpiano', [-0.25, piano * 0.72], true); if (rialzo) t.nota('dx', 'Cavi sotto il pavimento', [1.35, -pav - rialzo + 0.03]);
}
function ntetAcusticaTubo(t) {
  const r = 0.055, g = 0.008, k = Math.max(0.0025, detMm(0.35, t.l)), x = 0.16, mx = -0.25, h = 0.3; t.taglio([mx, h], [0, h]); t.taglio([mx, -h], [0, -h]); t.rett('FORATI', mx + 0.012, -h, -0.012, h, 90); t.rett('INTONACO', mx, -h, mx + 0.012, h, 90); t.rett('INTONACO', -0.012, -h, 0, h, 90);
  const anello = (a, b) => [...libCurva(x, 0, a, a, 0, 360, 36), ...libCurva(x, 0, b, b, 360, 0, 36)]; t.pieno(...anello(r + g, r)); t.pieno(...anello(r + g + 0.006 + k, r + g + 0.006)); t.tondo([x, 0], r); t.tondo([x, 0], r - 0.005, { penna: 0.18 });
  for (const v of [-1, 1]) { const y = v * (r + g + 0.006); t.nero(x - 0.004 - k, y, x - 0.004, y, x - 0.004, y + v * 0.025, x - 0.004 - k, y + v * 0.025); t.nero(x + 0.004, y, x + 0.004 + k, y, x + 0.004 + k, y + v * 0.025, x + 0.004, y + v * 0.025); t.bullone([x - 0.008, y + v * 0.014], [x + 0.008, y + v * 0.014], 0.004); }
  t.ferro(0.01, [-0.1, 0], [x - r - g - 0.006, 0]); t.sopra('PUR', 0, -0.11, -0.012, -0.012, -0.012, -0.012, 0.012, -0.11, 0.012); t.ferro(0.01, [-0.1, 0], [0.02, 0]);
  t.nota('sx', 'Parete pesante', [mx + 0.1, 0.18]); t.nota('sx', 'Tassello', [-0.08, 0.008]); t.nota('dx', 'Gomma fra tubo e collare', [x + 0.03, r]); t.nota('dx', 'Collare in due metà', [x + r + g + 0.008, 0.01]); t.nota('dx', 'Tubo di scarico', [x + 0.03, -0.045]); t.nota('dx', 'Vite del collare', [x, -(r + g + 0.02)], true);
}
function ntetAcusticaBase(t) {
  const w = 0.9, sx = -0.45, dx = w + 0.45, h = 0.12, su = 0.05, e = 0.02, sl = 0.2, tot = 2 * h + su, y0 = 0.15 - tot;
  // pavimento a y = 0; il basamento sporge e sta dentro una vasca, staccato dai lati
  t.taglio([sx, 0], [sx, -0.45]); t.taglio([dx, 0], [dx, -0.45]); const f = y0; t.pezzo('CLS-ARMATO', [[sx, -sl], [-e - 0.12, -sl], [-e - 0.12, f - 0.12], [w + e + 0.12, f - 0.12], [w + e + 0.12, -sl], [dx, -sl], [dx, 0], [w + e, 0], [w + e, f], [-e, f], [-e, 0], [sx, 0]]); t.terra('TERRENO', sx, -0.45, dx, -0.45, dx, -sl, w + e + 0.12, -sl, w + e + 0.12, f - 0.12, -e - 0.12, f - 0.12, -e - 0.12, -sl, sx, -sl);
  t.rett('CLS-ARMATO', 0, y0, w, y0 + h); t.rett('SUGHERO', 0, y0 + h, w, y0 + h + su); t.rett('CLS-ARMATO', 0, y0 + h + su, w, y0 + tot); t.telo('GUAINA', [0, y0 + h], [w, y0 + h]); t.telo('GUAINA', [0, y0 + h + su], [w, y0 + h + su]); for (const x of [-e, w]) t.rett('ANTICALPESTIO', x, f, x + e, 0, 90);
  for (const x of [0.15, w - 0.19]) { t.rett('ACCIAIO', x, y0 + tot + 0.01, x + 0.04, y0 + tot + 0.08); t.rett('ANTICALPESTIO', x - 0.02, y0 + tot, x + 0.06, y0 + tot + 0.01); } t.taglio([0.08, 0.55], [w - 0.08, 0.55]); t.linea(0.35, 0.08, 0.55, 0.08, y0 + tot + 0.08, w - 0.08, y0 + tot + 0.08, w - 0.08, 0.55);
  t.quota([0, f - 0.12], [w, f - 0.12], -5);
  t.nota('sx', 'Macchina su piedini di gomma', [0.12, y0 + tot + 0.3]); t.nota('sx', 'Giunto elastico lungo i lati', [-e / 2, -0.05]); t.nota('sx', 'Soletta', [sx + 0.12, -0.12]); t.nota('dx', 'Calcestruzzo, 12,00 cm', [w - 0.1, y0 + tot - 0.05]); t.nota('dx', 'Sughero, 5,00 cm, fra due fogli', [w - 0.15, y0 + h + su / 2]); t.nota('dx', 'Calcestruzzo, 12,00 cm', [w - 0.1, y0 + 0.05]);
}
function ntetAcusticaCanale(t) {
  const L = 1, h = 0.25, e = 0.1, sx = -0.35, dx = L + 0.35; t.taglio([sx, h / 2 + 0.05], [sx, -h / 2 - 0.05]); t.taglio([dx, h / 2 + 0.05], [dx, -h / 2 - 0.05]);
  for (const v of [-1, 1]) { const a = v * h / 2, b = v * (h / 2 + e); t.rett('LANA-PANNELLO', 0, Math.min(a, b), L, Math.max(a, b)); t.linea(0.5, sx, a, 0, a, 0, b, L, b, L, a, dx, a); for (let x = 0.02; x < L - 0.01; x += Math.max(0.03, detMm(1.2, t.l))) t.linea(0.35, x, a, Math.min(x + Math.max(0.018, detMm(0.7, t.l)), L), a); for (const x of [-0.06, L + 0.06]) t.nero(x - 0.004, a, x + 0.004, a, x + 0.004, a + v * 0.035, x - 0.004, a + v * 0.035); }
  t.freccia([sx + 0.1, 0], [0.2, 0]); t.freccia([L * 0.55, 0], [L - 0.05, 0]); t.linea(0.18, 0.02, 0.03, 0.12, 0.11, 0.22, 0.0, 0.32, 0.09, 0.42, 0.02, 0.5, 0.06);
  t.nota('sx', 'Flangia con guarnizione', [-0.06, h / 2 + 0.025]); t.nota('sx', 'Canale di lamiera', [sx + 0.15, -h / 2]); t.nota('dx', 'Materiale che assorbe il rumore', [L - 0.15, h / 2 + 0.05]); t.nota('dx', 'Lamiera forata o velo', [L - 0.3, -h / 2]); t.nota('dx', 'Più è spesso, più basse le frequenze', [L - 0.2, -h / 2 - 0.06]);
}
// ---------- capannoni ----------
// schemi di struttura: le parti si vedono di fianco, senza campiture, perché il disegno è grande. Il terreno si campisce da 1:20 in su
function ntetCapannone(t, n, l, tipo) {
  const c = { trave: { L: 20, H: 6 }, reticolare: { L: 24, H: 6 }, portale: { L: 24, H: 4.5 }, shed: { L: 22.5, H: 5 } }[tipo], { L, H } = c, sx = -2, dx = L + 2, f = (...q) => t.chiusa(0.35, ...libCoppie(q)), v = (...q) => t.chiusa(0.25, ...libCoppie(q)), plinti = [0, L];
  const asta = (a, b, s, p = 0.25) => { const u = detVerso(a, b), m = [-u[1] * s / 2, u[0] * s / 2]; t.chiusa(p, pMeno(a, m), pMeno(b, m), pSomma(b, m), pSomma(a, m)); };
  if (l >= 20) t.terra('TERRENO', sx, -1.9, dx, -1.9, dx, 0, ...plinti.slice().reverse().flatMap(x => [x + 0.8, 0, x + 0.8, -1.4, x - 0.8, -1.4, x - 0.8, 0]), sx, 0);
  for (const x of plinti) { f(x - 0.8, -1.4, x + 0.8, -1.4, x + 0.8, -1.0, x + 0.4, -1.0, x + 0.4, -0.25, x - 0.4, -0.25, x - 0.4, -1.0, x - 0.8, -1.0); } f(0.4, -0.25, L - 0.4, -0.25, L - 0.4, 0, 0.4, 0); t.suolo(sx, 0, -0.4, 0); t.suolo(L + 0.4, 0, dx, 0);
  const pilastro = (x, s, h) => f(x - s / 2, -0.95, x + s / 2, -0.95, x + s / 2, h, x - s / 2, h), pareti = (x1, x2, h) => { f(x1 - 0.25, -0.1, x1, -0.1, x1, h, x1 - 0.25, h); f(x2, -0.1, x2 + 0.25, -0.1, x2 + 0.25, h, x2, h); };
  if (tipo === 'trave') {
    for (const x of plinti) pilastro(x, 0.5, H);
    const x1 = -0.25, x2 = L + 0.25, m = L / 2, h1 = 0.8, h2 = 0.8 + L * 0.05; f(x1, H, x2, H, x2, H + h1, m, H + h2, x1, H + h1); t.linea(0.18, x1, H + 0.2, x2, H + 0.2); t.linea(0.18, x1, H + h1 - 0.15, m, H + h2 - 0.15, x2, H + h1 - 0.15); t.linea(0.25, x1, H + h1 + 0.35, m, H + h2 + 0.35, x2, H + h1 + 0.35); for (let x = x1; x < x2 - 0.1; x += (x2 - x1) / 8) { const y = H + h1 + (h2 - h1) * (1 - Math.abs(x - m) / (m - x1)); t.linea(0.18, x, y, x, y + 0.35); }
    pareti(-0.25, L + 0.25, H + 1.5); t.nota('dx', 'Trave a doppia pendenza', [L * 0.7, H + 0.5]); t.nota('sx', 'Tegoli e manto', [L * 0.2, H + 1.4]); t.nota('sx', 'Pannello di parete', [-0.4, H * 0.5]); t.nota('dx', 'Pilastro incastrato alla base', [L, H * 0.6]);
  } else if (tipo === 'reticolare') {
    for (const x of [0, L]) { pilastro(x, 0.3, H + 1.3); t.linea(0.18, x - 0.1, 0, x - 0.1, H + 1.3); t.linea(0.18, x + 0.1, 0, x + 0.1, H + 1.3); } const y = x => H + 1.2 + (1 - Math.abs(x - L / 2) / (L / 2)) * 0.9, k = 12, p = (L - 0.3) / k, X = i => 0.15 + i * p; asta([0.15, H], [L - 0.15, H], 0.16, 0.35); asta([0.15, y(0.15)], [L / 2, y(L / 2)], 0.16, 0.35); asta([L / 2, y(L / 2)], [L - 0.15, y(L - 0.15)], 0.16, 0.35);
    for (let i = 0; i <= k; i++) { if (i && i < k) asta([X(i), H + 0.08], [X(i), y(X(i)) - 0.08], 0.08); if (i < k) asta(i < k / 2 ? [X(i), y(X(i)) - 0.08] : [X(i), H + 0.08], i < k / 2 ? [X(i + 1), H + 0.08] : [X(i + 1), y(X(i + 1)) - 0.08], 0.08); v(X(i) - 0.06, y(X(i)) + 0.08, X(i) + 0.06, y(X(i)) + 0.08, X(i) + 0.06, y(X(i)) + 0.26, X(i) - 0.06, y(X(i)) + 0.26); }
    for (const d of [0.26, 0.4]) t.linea(0.25, -0.4, y(0) + d, L / 2, y(L / 2) + d, L + 0.4, y(L) + d); pareti(-0.15, L + 0.15, H + 1.45); t.nota('sx', 'Arcarecci, lamiera e isolante', [L * 0.2, y(L * 0.2) + 0.3]); t.nota('dx', 'Trave reticolare di acciaio', [L * 0.7, H]); t.nota('dx', 'Pilastro di acciaio', [L, H * 0.6]); t.nota('sx', 'Pannello di parete', [-0.28, H * 0.5]);
  } else if (tipo === 'portale') {
    // tre cerniere: al piede e al colmo; l'arco è più alto dove piega
    const met = s => { const x = q => (s < 0 ? q : L - q), y = H + 3; f(...[[-0.15, 0.25], [0.3, 0.25], [1.0, H - 0.9], [1.5, H - 0.2], [L / 2 - 0.02, y - 0.35], [L / 2 - 0.02, y + 0.15], [0.2, H + 0.75], [-0.15, H + 0.55]].flatMap(([a, b]) => [x(a), b])); t.linea(0.18, ...[[0.05, 0.25], [0.3, H - 0.3], [0.8, H + 0.35], [L / 2 - 0.02, y]].flatMap(([a, b]) => [x(a), b])); v(...[[-0.2, 0], [0.35, 0], [0.22, 0.25], [-0.07, 0.25]].flatMap(([a, b]) => [x(a), b])); t.tondo([x(0.075), 0.2], 0.07, { pieno: true }); for (let i = 0; i < 7; i++) { const a = 0.4 + i * (L / 2 - 0.7) / 6, b = H + 0.75 + (a - 0.2) / (L / 2 - 0.22) * 2.4; v(...[[a - 0.08, b], [a + 0.08, b + 0.03], [a + 0.08, b + 0.25], [a - 0.08, b + 0.22]].flatMap(([p, q]) => [x(p), q])); } for (const d of [0.27, 0.42]) t.linea(0.25, x(-0.6), H + 0.62 + d, x(L / 2), y + 0.17 + d); f(...[[-0.45, -0.1], [-0.2, -0.1], [-0.2, H + 0.8], [-0.45, H + 0.8]].flatMap(([p, q]) => [x(p), q])); };
    met(-1); met(1); t.tondo([L / 2, H + 2.9], 0.09, { pieno: true }); t.nota('sx', 'Arcarecci e copertura', [L * 0.25, H + 2.35]); t.nota('sx', 'Cerniera al piede, sopra il pavimento', [0.075, 0.2]); t.nota('dx', 'Cerniera al colmo', [L / 2 + 0.06, H + 2.9]); t.nota('dx', 'Portale di legno lamellare', [L - 1.5, H + 0.5]);
  } else {
    const p = L / 3, a = 2.6; for (const x of [0, L]) pilastro(x, 0.45, H); for (let i = 0; i <= 3; i++) { f(i * p - 0.2, H - 0.7, i * p + 0.2, H - 0.7, i * p + 0.2, H, i * p - 0.2, H); }
    for (let i = 0; i < 3; i++) { const x = i * p; asta([x + 0.2, H + 0.1], [x + p - 0.25, H + a], 0.3, 0.35); t.linea(0.18, x + 0.15, H + 0.38, x + p - 0.25, H + a + 0.28); f(x + p - 0.3, H, x + p - 0.1, H, x + p - 0.1, H + 0.5, x + p - 0.3, H + 0.5); for (const d of [-0.22, -0.16]) t.linea(0.25, x + p + d, H + 0.5, x + p + d, H + a - 0.05); f(x + p - 0.3, H + a - 0.05, x + p + 0.1, H + a - 0.05, x + p + 0.1, H + a + 0.25, x + p - 0.3, H + a + 0.25); t.freccia([x + p + 1.6, H + a + 0.6], [x + p - 0.05, H + a * 0.6]); if (i) v(x - 0.18, 0, x + 0.18, 0, x + 0.18, H - 0.7, x - 0.18, H - 0.7); }
    pareti(-0.22, L + 0.22, H + 0.4); t.quota([0, H + a + 0.25], [p, H + a + 0.25], 8); t.nota('sx', 'Falda con isolante', [p * 0.5, H + a * 0.5 + 0.1]); t.nota('sx', 'Trave di bordo e gronda', [0, H - 0.35]); t.nota('dx', 'Vetrata, rivolta a nord', [L - 0.19, H + a * 0.6]); t.nota('dx', 'Pilastri in fondo, sotto le travi', [2 * p + 0.1, H * 0.5]);
  }
  t.quota([0, -1.4], [L, -1.4], -6); t.quota([L * 0.42, 0], [L * 0.42, tipo === 'portale' ? H + 2.2 * 0.84 : H - (tipo === 'shed' ? 0.0 : 0)], 0); t.nota('dx', 'Plinto', [L + 0.5, -1.2], true);
}
const NTET_CAPANNONE = { stato: 'verificare', nota: 'Schema di struttura, nessun dimensionamento. ' + NTET_PARTE, parole: 'industria magazzino struttura capannone prefabbricato' };
const NTET_NODI_IMPIANTO = [
  ntetNodo('NODO-VENTILAZIONE-CANNA', 'Canna di ventilazione di bagni ciechi', [3.65, 10.45], {}, ntetCanna, { stato: 'verificare', fonte: ['neufert', 539], nota: NTET_PARTE, parole: 'collettore shunt aspirazione aria piani' }),
  ntetNodo('NODO-VENTILAZIONE-PIANTA', 'Canne di ventilazione, in pianta', [1.7, 0.6], {}, ntetCannaPianta, { stato: 'verificare', fonte: ['neufert', 539], nota: NTET_PIANTA + '. Misure interne dalla fonte', parole: 'collettore shunt aspirazione aria bagno' }),
  ntetNodo('NODO-INTERPIANO-CONTROSOFFITTO', 'Interpiano di 3,40 m, controsoffitto', [2.7, 4.5], {}, t => ntetInterpiano(t, { netta: 2.75, vuoto: 0.32, soletta: 0.25, pav: 0.08 }), { stato: 'verificare', fonte: ['neufert', 242], nota: NTET_PARTE, parole: 'altezza di piano uffici sezione facciata' }),
  ntetNodo('NODO-INTERPIANO-ARIA', 'Interpiano di 3,70 m, aria condizionata', [2.7, 4.8], {}, t => ntetInterpiano(t, { netta: 2.75, vuoto: 0.62, soletta: 0.25, pav: 0.08, canali: true }), { stato: 'verificare', fonte: ['neufert', 242], nota: NTET_PARTE, parole: 'altezza di piano uffici sezione facciata canali controsoffitto' }),
  ntetNodo('NODO-INTERPIANO-SOPRAELEVATO', 'Interpiano con pavimento sopraelevato', [2.7, 4.7], {}, t => ntetInterpiano(t, { netta: 2.75, vuoto: 0.32, soletta: 0.25, pav: 0, rialzo: 0.18 }), { stato: 'verificare', fonte: [['propria'], ['neufert', 242]], nota: NTET_PARTE, parole: 'altezza di piano uffici sezione facciata cavi controsoffitto' }),
  ntetNodo('NODO-ACUSTICA-TUBO', 'Collare di un tubo, con la gomma', [0.6, 0.75], {}, ntetAcusticaTubo, { fonte: ['neufert', 480], parole: 'rumore scarico impianti staffa isolamento' }),
  ntetNodo('NODO-ACUSTICA-BASAMENTO', 'Basamento staccato per una macchina', [1.95, 1.2], {}, ntetAcusticaBase, { fonte: ['neufert', 480], nota: NTET_FERRI + '. ' + NTET_PARTE, parole: 'rumore caldaia vibrazioni sughero centrale termica' }),
  ntetNodo('NODO-ACUSTICA-CANALE', 'Silenziatore in un canale dell\'aria', [1.85, 0.55], {}, ntetAcusticaCanale, { fonte: ['neufert', 480], parole: 'rumore ventilazione impianti fonoassorbente' }),
  ...[['TRAVE', 'Capannone a una campata, prefabbricato', [24, 10]], ['RETICOLARE', 'Capannone con trave reticolare', [28, 10.4]], ['PORTALE', 'Capannone con portali di legno', [28, 9.9]], ['SHED', 'Capannone a shed', [26.5, 10.05]]].map(([id, titolo, misure]) => ntetNodo('NODO-CAPANNONE-' + id, titolo, misure, {}, (t, n, l) => ntetCapannone(t, n, l, id.toLowerCase()), { ...NTET_CAPANNONE, fonte: ['neufert', 265] }))
];
const LIB_NODI_TETTI = [...NTET_NODI_SCAVI, ...NTET_NODI_CONTROTERRA, ...NTET_NODI_RECUPERO, ...NTET_NODI_BLOCCHI, ...NTET_NODI_STRUTTURE, ...NTET_NODI_GIUNTI_LEGNO, ...NTET_NODI_VERDI, ...NTET_NODI_SERRAMENTI, ...NTET_NODI_GIARDINO, ...NTET_NODI_FUOCO, ...NTET_NODI_IMPIANTO];
