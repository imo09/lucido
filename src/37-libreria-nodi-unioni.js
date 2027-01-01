// NODI COSTRUTTIVI, quarta parte: tenuta, giunti, unioni, finiture. Voci del catalogo (37-libreria.js). Motore, senza pagina.
// Come negli altri nodi lo schema viene dalla fonte e gli strati dalle stratigrafie di {{NOME}}; i giunti che non appartengono a una stratigrafia (fra due
// pannelli, fra due pezzi di legno) non hanno ruoli. Dove la fonte mette a confronto due modi ci sono due voci: "da evitare" e "corretto".
// Si disegna con naltTavola (37-libreria-nodi-alti.js): i richiami vanno in colonna da soli. Le sezioni orizzontali hanno l'esterno in alto, e lo dice la nota.

// nuniNodo(nome, titolo, [largo, alto], ruoli, disegno, pagine della fonte, parole, altro). A 1:50 i nodi piccoli hanno tagli dritti: il segno a zeta
// (sei punti, penna fine) sarebbe più grande del pezzo che interrompe
const nuniDritti = (segni, l) => segni.map(o => { if (o.tipo !== 'polilinea' || o.chiusa || o.penna !== DET_PENNE.fine || o.punti.length !== 6) return o; const a = o.punti[0], b = o.punti[5], v = pPer(detVerso(a, b), detMm(2, l)); return { tipo: 'linea', da: pSomma(a, v), a: pMeno(b, v), penna: o.penna }; });
const nuniNodo = (nome, titolo, misure, ruoli, disegno, pagine, parole, altro = {}) => libNodo(nome, titolo, misure, ruoli, (l, n) => (l > 20 && Math.min(...misure) < 0.35 ? nuniDritti(disegno(l, n), l) : disegno(l, n)), { fonte: [].concat(pagine).map(p => ['allen', p]), nota: NALT_INDICATIVE, parole, ...altro });
const NUNI_PIANTA = { nota: NALT_PIANTA }, NUNI_STRUTTURA = { stato: 'verificare', nota: 'Schema senza dimensionamento; ' + NALT_INDICATIVE };

// ---------- aiuti di segno ----------
// nuniFreccia(t, punti...): il cammino dell'acqua o dell'aria, tratteggiato, con la punta; solo dove ci sono le scritte, e se è lungo almeno 4 mm di carta
function nuniFreccia(t, ...punti) {
  const q = punti.map(t.punto), lungo = q.slice(1).reduce((s, p, i) => s + pDist(p, q[i]), 0);
  if (t.l > 20 || lungo < detMm(4, t.l)) return;
  const fine = q.pop(), u = detVerso(q[q.length - 1], fine), g = detMm(1.8, t.l), n = [-u[1] * g * 0.3, u[0] * g * 0.3], base = pMeno(fine, pPer(u, g));
  t.segni.push({ tipo: 'polilinea', chiusa: false, tipoLinea: 'tratti-fitti', penna: DET_PENNE.vista, punti: [...q, base] }, libPieno([fine, pSomma(base, n), pMeno(base, n)]));
}
// una linea tratteggiata: ciò che sta dietro il taglio, o dentro un pezzo
const nuniNascosta = (t, ...punti) => { t.segni.push({ tipo: 'polilinea', chiusa: false, tipoLinea: 'tratti-fitti', penna: DET_PENNE.vista, punti: punti.map(t.punto) }); };
const nuniLamiera = (t, ...punti) => t.telo('LAMIERA', ...punti);
// nuniSigillo(t, w, { prof, cordone, y }): la sigillatura di un giunto largo w a cavallo di x = 0, dalla faccia y verso il basso: clessidra sopra il cordone di fondo
function nuniSigillo(t, w, { prof = w / 2, cordone = true, y = 0 } = {}) {
  const a = w / 2, r = w * 0.55, c = y - prof - r, su = Array.from({ length: 9 }, (_, i) => -1 + i / 4);
  t.pieno(...su.map(u => [a * u, y - w * (0.05 + 0.1 * (1 - u * u))]), ...(cordone ? su.slice().reverse().map(u => [a * u, c + r * Math.sqrt(1 - u * u * 0.8)]) : [[a, y - prof], [-a, y - prof]]));
  if (cordone) t.pezzo('PUR', libCurva(0, c, a, r, 0, 345, 23));
}
// nuniVite(t, da, a, d, { testa, dado }): vite o bullone visto di fianco, la testa in "da"
function nuniVite(t, da, a, d = 0.01, { testa = true, dado = false, penna = DET_PENNE.vista } = {}) {
  const u = detVerso(da, a), n = [-u[1], u[0]], su = (p, s, k) => pSomma(pSomma(p, pPer(u, s)), pPer(n, k)), sc = (p, s1, s2, k) => t.chiusa(0.25, su(p, s1, -k), su(p, s1, k), su(p, s2, k), su(p, s2, -k));
  t.chiusa(penna, su(da, 0, -d / 2), su(da, 0, d / 2), su(a, 0, d / 2), su(a, 0, -d / 2));
  if (testa) sc(da, 0, -d * 0.65, d * 0.9);
  if (dado) sc(a, -d * 0.35, -d * 1.15, d * 0.9);
}
// nuniProfilato(t, x, y, h, b, { tw, tf }): una trave di acciaio a doppio T tagliata di traverso, con la faccia di sopra a y
const nuniProfilato = (t, x, y, h, b, { tw = 0.008, tf = 0.013 } = {}) => t.pezzo('ACCIAIO', [[-b / 2, 0], [b / 2, 0], [b / 2, -tf], [tw / 2, -tf], [tw / 2, tf - h], [b / 2, tf - h], [b / 2, -h], [-b / 2, -h], [-b / 2, tf - h], [-tw / 2, tf - h], [-tw / 2, -tf], [-b / 2, -tf]].map(([u, v]) => [x + u, y + v]));
// nuniVetro(t, x, y1, y2): vetro doppio in piedi, con il distanziatore in y1
function nuniVetro(t, x, y1, y2, { s = 0.005, aria = 0.016 } = {}) {
  for (const a of [x, x + s + aria]) if (t.l <= 10) t.rett('VETRO', a, y1, a + s, y2, 90); else { t.vista([a, y1], [a, y2]); t.vista([a + s, y1], [a + s, y2]); }
  const v = y2 > y1 ? 1 : -1; t.pieno([x + s, y1 + v * 0.002], [x + s + aria, y1 + v * 0.002], [x + s + aria, y1 + v * 0.01], [x + s, y1 + v * 0.01]);
}

// ---------- acqua ----------
// nuniScossalina: la guaina del tetto sale contro il parapetto e la scossalina la copre, infilata in una fessura del getto o con un profilo applicato
function nuniScossalina(l, n, applicata) {
  const t = naltTavola(l), c = naltTetto(n.tetto.strati), m = naltMuro(n.parete.strati), xe = -m.porta.spessore, xs = -m.porta.a, L = 0.42, alto = 0.4, basso = -c.iso.a, yg = -naltTelo(c.p, c.gua.i, l), k = 0.05, yr = 0.19, yf = 0.23;
  const su = x => yf - x * 0.625, strati = c.p.slice(0, c.iso.i + 1), capo = y => Math.max(0.006, k + 0.008 - (y - yg));
  t.taglio([xs, alto], [0, alto]); t.taglio([xs, basso], [L, basso]); t.taglio([L, 0], [L, basso]);
  t.con(([x, y]) => [x + xs, y]).inpiedi([...m.est, m.iso, ...m.mezzo], basso, alto);
  t.pezzo(m.porta.materiale, applicata ? [[xe, basso], [0, basso], [0, alto], [xe, alto]] : [[xe, basso], [0, basso], [0, yf], [-0.036, su(-0.036)], [-0.036, su(-0.036) + 0.014], [0, yf + 0.014], [0, alto], [xe, alto]]);
  t.stesi(strati, [capo, L], { lunghi: Object.fromEntries(strati.map((s, i) => [i, i < c.gua.i ? [capo, L] : [i === c.gua.i ? k : 0, L]])) });
  t.pezzo('XPS', [[0, yg], [k, yg], [0, yg + k]]); t.telo('GUAINA', [k, yg], [0.004, yg + k], [0.004, yr]);
  if (applicata) {
    t.rett('ALLUMINIO', 0, yf - 0.006, 0.004, yf + 0.04, 90); nuniLamiera(t, [0.004, yf + 0.036], [0.013, yf + 0.046]); nuniLamiera(t, [0.005, yf + 0.006], [0.014, yf + 0.003], [0.02, 0.09], [0.034, 0.076]);
    t.pieno([0, yf + 0.04], [0.006, yf + 0.04], [0.012, yf + 0.047], [0, yf + 0.056]); nuniVite(t, [0.004, yf + 0.022], [-0.05, yf + 0.022], 0.006);
    t.nota('sx', 'Cordone di sigillante in cima al profilo', [0.003, yf + 0.048]);
    t.nota('sx', ['Profilo avvitato al muro: la tenuta', 'dipende tutta dal sigillante'], [-0.03, yf + 0.022]);
  } else {
    nuniLamiera(t, [-0.034, yf + 0.03], [-0.002, yf + 0.008], [0.012, yf + 0.002], [0.018, 0.09], [0.032, 0.076]);
    t.pieno([-0.014, yf + 0.017], [0, yf + 0.0072], [0.002, yf + 0.012], [0, yf + 0.014], [-0.014, yf + 0.0225]);
    t.nota('sx', ['Fessura inclinata verso l\'alto,', 'lasciata nel getto'], [-0.03, yf + 0.026]);
    t.nota('sx', 'Sigillante fra lamiera e fessura', [-0.005, yf + 0.014]);
  }
  t.nota('sx', ['Scossalina staccata dalla guaina:', 'l\'acqua non risale fra le due'], [0.0165, 0.14]);
  t.nota('sx', 'Guaina risvoltata su uno spigolo smussato', [0.02, yg + k - 0.018]);
  t.nota('sx', nosE(m.porta, 'calcestruzzi') ? 'Parapetto in calcestruzzo armato' : 'Parapetto in muratura', [xe * 0.5, basso + 0.05], true);
  return t.fine({ asse: 'o', strati, da: 0, verso: -1, lungo: 0.2, cima: 0.05 });
}

// colmo di lamiera aggraffata: il cappello copre le aggraffature e lascia uscire l'aria
function nuniColmoLamiera(l, n) {
  const t = naltTavola(l), c = naltTetto(n.tetto.strati), D = c.s, S = 0.52 / Math.cos(disRad(NALT_PENDENZA)), F = [1, -1].map(v => naltFalda(t.con(([x, y]) => [v * x, y]), [0, 0], NALT_PENDENZA)), q = F[0].quota, b = 0.07, ga = 0.028, xa = 0.045;
  const aria = c.sopra.findIndex(s => s.materiale === 'ARIA-VENTILATA'), yl = q(0, D);
  for (const f of F) {
    f.taglio([-S, D + ga], [-S, 0]);
    f.stesi(c.p, [-S, f.su(0)], { cima: D, lunghi: Object.fromEntries(c.p.slice(0, aria + 1).map((s, i) => [i, [-S, f.su(-xa)]])) });
    const x = f.su(-xa)(D); nuniLamiera(f, [x, D], [x, D + ga + 0.012]); f.vista([-S, D + ga], [x, D + ga]);
  }
  t.pezzo('LAMELLARE', [[-b, q(-b, 0)], [-b, -0.26], [b, -0.26], [b, q(-b, 0)], [0, 0]]);
  const yc = x => q(x, D) + ga + 0.03, xc = 0.17;
  nuniLamiera(t, [-xc - 0.008, yc(-xc) - 0.034], [-xc, yc(-xc) - 0.026], [-xc, yc(-xc)], [0, yc(0)], [xc, yc(-xc)], [xc, yc(-xc) - 0.026], [xc + 0.008, yc(-xc) - 0.034]);
  for (const v of [-1, 1]) { nuniNascosta(t, [v * xa, q(-xa, D) + ga + 0.01], [v * (xa + 0.02), yc(-xa - 0.02) - 0.002]); nuniFreccia(t, [v * 0.3, q(-0.3, D - c.p[aria].a + 0.02)], [v * 0.03, q(-0.03, D - c.p[aria].a + 0.03)], [v * 0.02, yl + 0.012], [v * 0.1, yc(-0.1) - 0.014], [v * 0.2, yc(-0.2) - 0.045]); }
  t.nota('sx', 'Cappello di lamiera continuo, con gocciolatoio', [-0.015, yc(-0.015)]);
  t.nota('sx', ['Rete contro gli insetti:', 'da qui esce l\'aria'], [-xa - 0.008, q(-xa, D) + ga + 0.018]);
  t.nota('sx', 'Aggraffatura in piedi, dietro il taglio', [-0.3, q(-0.3, D) + ga * 0.6]);
  t.nota('sx', 'Lamiera rialzata contro la pioggia spinta', [-xa - 0.001, q(-xa, D) + 0.01], true);
  t.nota('sx', 'Trave di colmo', [-0.03, -0.18]);
  return t.fine({ asse: 'o', strati: n.tetto.strati, da: q(-0.36, D), verso: -1, lungo: 0.36, cima: yc(0) - 0.02, pendenza: Math.tan(disRad(NALT_PENDENZA)) });
}

// traverso di facciata continua, generico: la camera intorno al vetro raccoglie l'acqua e la ributta fuori
function nuniTraverso(l) {
  const t = naltTavola(l), h = 0.2, g = 0.03;
  for (const v of [-1, 1]) { t.taglio([0.01, v * h], [0.042, v * h]); nuniVetro(t, 0.014, v * 0.02, v * h); }
  t.chiusa(0.5, [0.05, -g], [0.17, -g], [0.17, g], [0.05, g]); t.chiusa(0.25, [0.053, 0.003 - g], [0.167, 0.003 - g], [0.167, g - 0.003], [0.053, g - 0.003]);
  for (const v of [-1, 1]) { nuniLamiera(t, [0.05, v * 0.006], [0.026, v * 0.006]); t.pieno([0.04, v * 0.02], [0.05, v * 0.02], [0.05, v * g], [0.04, v * (g - 0.002)]); t.pieno([0.007, v * 0.02], [0.014, v * 0.02], [0.014, v * (g - 0.002)], [0.007, v * g]); }
  t.rett('PUR', 0.007, -0.006, 0.03, 0.006); t.pieno([0.016, 0.0135], [0.038, 0.0135], [0.038, 0.02], [0.016, 0.02]);
  t.rett('ALLUMINIO', 0.003, -g, 0.007, 0.007, 90); t.rett('ALLUMINIO', 0.003, 0.0125, 0.007, g, 90);
  nuniLamiera(t, [0.003, 0.002 - g], [-0.004, 0.002 - g]); nuniLamiera(t, [-0.01, 0.002 - g], [-0.014, 0.002 - g], [-0.014, g - 0.002], [0.003, g - 0.002]);
  nuniFreccia(t, [0.013, 0.01], [-0.007, 0.01], [-0.007, -0.062]);
  t.nota('sx', 'Coprifilo esterno', [-0.014, 0.022]);
  t.nota('sx', ['Foro nel pressore, in basso', 'nella camera del vetro'], [0.005, 0.01]);
  t.nota('sx', ['Foro di scarico nel coprifilo,', 'al riparo dalla pioggia'], [-0.007, 0.002 - g]);
  t.nota('dx', 'Vetro doppio su tasselli', [0.037, 0.12]);
  t.nota('dx', 'Guarnizione interna: ferma l\'aria', [0.045, 0.0295]);
  t.nota('dx', 'Traverso in alluminio', [0.168, -0.005]);
  t.nota('dx', 'Listello che taglia il ponte termico', [0.02, -0.002]);
  return t.fine();
}

// nuniPannelli(l, tipo): giunto orizzontale fra due pannelli prefabbricati, l'esterno a sinistra
//   diritto   la pioggia spinta dal vento passa; labirinto   dente, pendenza, camera e sigillante all'interno; fuori   lo stesso giunto, sigillato sul lato sbagliato
function nuniPannelli(l, tipo) {
  const t = naltTavola(l), s = 0.12, h = 0.24, dritto = tipo === 'diritto';
  t.taglio([0, h], [s, h]); t.taglio([0, -h], [s, -h]);
  if (dritto) {
    t.rett('CLS-ARMATO', 0, -h, s, 0, 90); t.rett('CLS-ARMATO', 0, 0.014, s, h, 90);
    nuniFreccia(t, [-0.1, 0.06], [-0.01, 0.008], [s + 0.09, 0.006]);
    t.nota('sx', ['La pioggia spinta dal vento', 'attraversa il giunto dritto'], [-0.05, 0.031]);
    t.nota('dx', ['Giunto senza dente, senza pendenza', 'e senza tenuta all\'aria'], [s * 0.7, 0.007]);
    t.nota('dx', 'Pannello prefabbricato', [s * 0.6, 0.14]);
    return t.fine();
  }
  t.pezzo('CLS-ARMATO', [[0, -h], [s, -h], [s, 0.06], [0.07, 0.06], [0.064, 0.02], [0, 0]]);
  t.pezzo('CLS-ARMATO', [[0, h], [0, 0.012], [0.008, 0.02], [0.034, 0.026], [0.038, 0.076], [s, 0.076], [s, h]]);
  if (tipo === 'labirinto') {
    nuniSigillo(t.con(([x, y]) => [s + y, 0.068 + x]), 0.016);
    nuniFreccia(t, [-0.1, 0.05], [0.01, 0.012], [0.03, 0.014], [-0.03, -0.05]);
    t.nota('sx', 'Appoggio in pendenza verso l\'esterno', [0.016, 0.004]);
    t.nota('sx', ['Camera larga almeno 6 mm: ferma', 'la risalita e pareggia la pressione'], [0.052, 0.05]);
    t.nota('dx', ['Sigillante dal lato interno: resta', 'asciutto e ferma solo l\'aria'], [s - 0.004, 0.068]);
    t.nota('dx', 'Dente che ferma le gocce', [0.1, 0.045]);
  } else {
    nuniSigillo(t.con(([x, y]) => [0.002 - y, 0.0065 + x]), 0.011, { prof: 0.007 });
    nuniFreccia(t, [-0.09, 0.03], [0.0, 0.008], [0.046, 0.026], [0.052, 0.068], [s + 0.08, 0.068]);
    t.nota('sx', ['Sigillante verso l\'esterno: bagnato e al sole,', 'basta una fessura'], [0.004, 0.005]);
    t.nota('sx', ['La pressione del vento spinge', 'l\'acqua nella fessura'], [-0.05, 0.02]);
    t.nota('dx', 'Dentro il giunto niente ferma l\'aria', [s - 0.02, 0.068]);
  }
  t.nota('dx', 'Pannello prefabbricato', [s * 0.6, 0.16]);
  return t.fine();
}
// giunto verticale fra due pannelli, in pianta: la gola interrompe la fessura capillare, la linguetta ferma le gocce
function nuniPannelliPianta(l, linguetta) {
  const t = naltTavola(l, ([x, y]) => [x, -y]), s = 0.1, L = 0.2, j = linguetta ? 0.006 : 0.002, yc = linguetta ? 0.045 : s / 2, r = 0.012;
  for (const v of [-1, 1]) {
    const q = t.con(([x, y]) => [v * x, y]); q.taglio([L, 0], [L, s]);
    q.pezzo('CLS-ARMATO', [[j, 0], [L, 0], [L, s], [j, s], ...(linguetta ? [[j, yc + 0.006], [0.03, yc + 0.005], [0.03, yc - 0.005], [j, yc - 0.006]] : libCurva(0, yc, r, r, 80.4, -80.4, 12))]);
  }
  if (linguetta) {
    t.pezzo('ALLUMINIO', [[-0.026, yc - 0.0015], [0, yc + 0.0015], [0.026, yc - 0.0015], [0.026, yc + 0.0015], [0, yc + 0.0045], [-0.026, yc + 0.0015]]);
    nuniSigillo(t.con(([x, y]) => [x, s + y]), 0.012);
    nuniFreccia(t, [0.03, -0.07], [0, 0.0], [-0.001, yc - 0.004]);
    t.nota('sx', ['Linguetta rigida, libera nelle', 'scanalature: ferma le gocce'], [-0.018, yc]);
    t.nota('sx', ['Sigillante dal lato interno:', 'tenuta all\'aria'], [-0.003, s - 0.004]);
    t.nota('dx', 'I due bordi sono uguali', [0.07, 0.03]);
  } else {
    nuniFreccia(t, [0.03, -0.07], [0, -0.005], [0, yc - r + 0.001]);
    t.nota('sx', ['Gola larga almeno 6 mm: l\'acqua', 'non la attraversa e scende'], [-0.006, yc]);
    t.nota('dx', ['Fessura stretta: l\'acqua', 'vi entra per capillarità'], [0.002, 0.02]);
    t.nota('dx', 'Pannello prefabbricato', [0.12, 0.06]);
  }
  t.scritta('Esterno', [-0.12, -detMm(6, l)]);
  return t.fine();
}
// parete ventilata divisa in camere: il divisorio chiude la camera e porta fuori l'acqua
function nuniCamere(l, n) {
  const t = naltTavola(l), m = naltMuro(n.parete.strati), { iso, porta } = m, lastra = m.est[0], h = 0.34, g = 0.022, xa = lastra.a, xi = iso.da, xp = porta.da, su = x => 0.01 + (x - xa) * 0.22, orlo = x => su(x) + 0.004;
  t.taglio([0, h], [m.s, h]); t.taglio([0, -h], [m.s, -h]);
  t.rett(lastra.materiale, 0, -h, xa, 0, 90); t.rett(lastra.materiale, 0, g, xa, h, 90);
  for (const s of m.est.slice(1)) { t.rett(s.materiale, s.da, -h, s.a, su(s.da) - 0.004, 90); t.rett(s.materiale, s.da, orlo(s.a), s.a, h, 90); }
  t.pezzo(iso.materiale, [[xi, -h], [xp, -h], [xp, su(xp)], [xi, su(xi)]], 90); t.pezzo(iso.materiale, [[xi, su(xi)], [xp, su(xp)], [xp, h], [xi, h]], 90);
  t.inpiedi([...m.mezzo, porta, ...m.int], -h, h);
  nuniLamiera(t, [xp, 0.13], [xp, su(xp)], [xa, 0.01], [-0.012, 0.004], [-0.02, -0.006]);
  t.telo('FRENO-VAPORE', [xp - 0.003, -h], [xp - 0.003, su(xp) - 0.004]); t.telo('FRENO-VAPORE', [xp - 0.004, su(xp) + 0.03], [xp - 0.004, h]);
  nuniFreccia(t, [xa + 0.006, 0.2], [xa + 0.006, 0.018], [-0.03, 0.01]);
  t.nota('sx', nosDi('Lastre di rivestimento', lastra, 'lastre LASTRE-PIETRA'), [xa / 2, 0.26]);
  t.nota('sx', ['Giunto aperto: dà aria alla camera,', 'che prende la pressione del vento'], [0.008, 0.016]);
  t.nota('sx', ['Scossalina che chiude la camera', 'e porta fuori l\'acqua'], [0.012, 0.007]);
  t.nota('sx', 'Camera di sotto, separata', [(xa + xi) / 2, -0.12], true);
  t.nota('dx', ['Strato continuo di tenuta all\'aria', 'sul muro, da aggiungere agli strati'], [xp - 0.004, 0.19]);
  return t.fine({ strati: n.parete.strati, lungo: -h + 0.08 });
}
// nuniBattuta(l, giusta): il traverso basso di un'anta di legno sul davanzale; la guarnizione sta dentro, all'asciutto, o fuori, sotto la pioggia
function nuniBattuta(l, giusta) {
  const t = naltTavola(l), y = x => x * 0.14, xb = 0.05, x0 = 0, x1 = 0.045, j = 0.006, alto = 0.24, hb = 0.022;
  t.taglio([x0, alto], [x1, alto]); t.taglio([-0.05, -0.16], [0.2, -0.16]);
  t.rett('BLOCCHI-LATERIZIO', -0.05, -0.16, 0.2, -0.062, 90); t.rett('MALTA', 0.1, -0.062, 0.2, -0.018);
  t.pezzo('PUR', [[-0.05, -0.062], [0.1, -0.062], [0.1, -0.05], [-0.05, -0.05]]);
  t.pezzo('LEGNO-TESTA', [[-0.1, y(-0.1) - 0.034], [-0.088, y(-0.1) - 0.034], [-0.088, y(-0.1) - 0.027], [-0.08, y(-0.1) - 0.027], [-0.08, y(-0.1) - 0.034], [-0.05, -0.05], [0.1, -0.05], [0.1, hb], [xb, hb], [xb, y(xb)], [-0.1, y(-0.1)]]);
  t.rett('LEGNO-LUNGO', 0.1, -0.018, 0.23, 0.007); t.pezzo('LEGNO-TESTA', [[0.1, 0.007], [0.118, 0.007], [0.112, 0.022], [0.1, 0.022]]);
  // l'anta, con la gola di sotto e il vetro
  t.pezzo('LEGNO-TESTA', [[x0, y(x0) + j], [0.014, y(0.014) + j], [0.014, 0.024], [0.024, 0.024], [0.024, y(0.024) + j], [x1, y(x1) + j], [x1, 0.1], [0.036, 0.1], [0.036, 0.086], [0.01, 0.086], [0.01, 0.1], [x0, 0.094]]);
  nuniVetro(t, 0.011, 0.09, alto, { s: 0.004, aria: 0.016 }); t.vista([x0, 0.094], [x0, alto]); t.vista([x1, 0.1], [x1, alto]);
  if (giusta) { t.tondo([(x1 + xb) / 2, 0.0155], 0.0028, { pieno: true }); nuniFreccia(t, [-0.07, 0.05], [-0.01, 0.006], [0.017, 0.007], [0.019, 0.02]); } else { t.tondo([0.006, y(0.006) + j / 2], 0.0034, { pieno: true }); nuniFreccia(t, [-0.07, 0.045], [-0.006, 0.0045], [0.019, 0.007], [x1 + 0.0025, 0.012], [x1 + 0.0025, 0.03], [0.14, 0.04]); }
  t.nota('sx', 'Davanzale in pendenza, con gocciolatoio', [-0.06, y(-0.06) - 0.014]);
  if (giusta) {
    t.nota('sx', ['Gola sotto l\'anta: ferma la risalita', 'e pareggia la pressione'], [0.019, 0.019]);
    t.nota('dx', ['Guarnizione dal lato interno: resta asciutta,', 'e l\'acqua non ha spinta per entrare'], [0.0475, 0.0155]);
  } else {
    t.nota('sx', ['Guarnizione verso l\'esterno: bagnata;', 'da un difetto il vento spinge l\'acqua'], [0.006, 0.0038]);
    t.nota('dx', 'L\'acqua arriva sul davanzale interno', [0.1, 0.036]);
  }
  t.nota('dx', 'Anta in legno con vetro doppio', [0.038, 0.06]);
  return t.fine();
}

// ---------- giunti sigillati ----------
// nuniSigilli(l, { w, W, prof, rotto, fondo }): lo stesso giunto appena posato e poi aperto. rotto: dove cede; fondo: c'è una terza faccia, con o senza nastro
function nuniSigilli(l, { w = 0.03, W = 0.042, prof = w / 2, rotto = '', fondo = '', note }) {
  const t = naltTavola(l), L = 0.07, h = 0.08, passo = 0.13, k = prof + 0.001;
  [[-passo, w, false], [passo, W, true]].forEach(([x, g, aperto], i) => {
    const q = t.con(([a, b]) => [x + a, b]), a = g / 2, cede = aperto && rotto;
    q.taglio([-a - L, 0], [-a - L, -h]); q.taglio([a + L, 0], [a + L, -h]); q.taglio([-a - L, -h], [a + L, -h]);
    if (fondo) { q.pezzo('CLS', [[-a - L, 0], [-a, 0], [-a, -k], [a - 0.005, -k], [a - 0.005, -h], [-a - L, -h]]); q.pezzo('CLS', [[a + L, 0], [a, 0], [a, -h], [a + L, -h]]); } else for (const v of [-1, 1]) q.pezzo('CLS', [[v * a, 0], [v * (a + L), 0], [v * (a + L), -h], [v * a, -h]]);
    if (cede === 'mezzo') { for (const v of [-1, 1]) q.pieno([v * a, 0], [v * a * 0.4, -0.002], [v * a * 0.55, -prof * 0.5], [v * a * 0.3, -prof], [v * a, -prof - 0.004]); } else if (cede === 'fianco') { const m = a - g * 0.13; q.pieno([-a, -0.002], [0, -0.006], [m * 0.8, -0.004], [m, -prof * 0.5], [m * 0.85, -prof + 0.002], [0, -prof + 0.004], [-a, -prof - 0.004]); } else if (cede === 'cuneo') q.pieno([-a, 0], [0, -0.004], [a, 0], [a, -prof], [a * 0.5, -prof], [a * 0.1, -prof * 0.45], [-a * 0.3, -prof], [-a, -prof]);
    else if (fondo) q.pieno([-a, 0], [0, aperto ? -0.005 : -0.002], [a, 0], [a, -prof], [0, -prof + (aperto ? 0.004 : 0)], [-a, -prof]); else nuniSigillo(q, g, { prof, cordone: false });
    if (!fondo) q.pezzo('PUR', libCurva(0, -prof - 0.5 * w, a, w * 0.55, 0, 345, 23)); else if (fondo === 'nastro') q.segni.push({ tipo: 'polilinea', chiusa: false, punti: [[-a, -k], [a - 0.005, -k]].map(q.punto), penna: 0.5, tipoLinea: 'puntinata' });
    q.scritta(i ? 'Aperto' : 'Posato', [0, detMm(5, l)]);
    if (aperto) for (const v of [-1, 1]) nuniFreccia(t, [x + v * (a + 0.008), 0.01], [x + v * (a + 0.055), 0.01]);
  });
  const px = (i, u, y) => [(i ? passo + u * W / 2 : -passo + u * w / 2), y];
  for (const [lato, testo, i, u, y, minore] of note) t.nota(lato, testo, px(i, u, y), minore);
  return t.fine();
}
// doppio giunto: se quello esterno cede, l'acqua si ferma nella camera e scola
function nuniSigilloDoppio(l) {
  const t = naltTavola(l, ([x, y]) => [x, -y]), w = 0.02, s = 0.16, L = 0.16;
  for (const v of [-1, 1]) { const q = t.con(([x, y]) => [v * x, y]); q.taglio([L, 0], [L, s]); q.pezzo('CLS-ARMATO', [[w / 2, 0], [L, 0], [L, s], [w / 2, s]]); }
  for (const y of [0, 0.085]) nuniSigillo(t.con(([a, b]) => [a, y - b]), w);
  t.nota('sx', 'Primo sigillante, verso l\'esterno', [-0.005, 0.005]); t.nota('sx', 'Cordone di fondo', [-0.003, 0.022], true);
  t.nota('dx', ['Camera fra i due giunti: in basso', 'ha un foro che scarica l\'acqua'], [0, 0.06]); t.nota('dx', ['Secondo sigillante: tenuta all\'aria,', 'al riparo da sole e pioggia'], [0.005, 0.09]);
  t.nota('sx', ['Giunto largo almeno 19 mm,', 'per poter lavorare in fondo'], [-w / 2, 0.135]);
  t.scritta('Esterno', [-0.1, -detMm(6, l)]);
  return t.fine();
}
// nastro di tenuta annegato nei due getti, a cavallo di un giunto che si muove
function nuniNastroGetto(l, n) {
  const t = naltTavola(l, ([x, y]) => [x, -y]), c = nodParti(n.muro), s = c.porta.spessore, L = 0.3, w = 0.02, ym = s / 2, r = 0.011, y0 = c.porta.da;
  for (const v of [-1, 1]) {
    const q = t.con(([x, y]) => [v * x, y0 + y]); q.taglio([L, -y0], [L, c.s - y0]);
    q.pezzo('CLS-ARMATO', [[w / 2, 0], [L, 0], [L, s], [w / 2, s]]);
    q.pieno([r * 0.9, ym - 0.0025], [0.11, ym - 0.0025], [0.11, ym + 0.0025], [r * 0.9, ym + 0.0025]);
    for (const x of [0.045, 0.075, 0.105]) q.pieno([x - 0.0025, ym - 0.009], [x + 0.0025, ym - 0.009], [x + 0.0025, ym + 0.009], [x - 0.0025, ym + 0.009]);
    for (const y of [0.04, s - 0.04]) { q.vista([0.05, y - 0.005], [L, y - 0.005]); q.vista([0.05, y + 0.005], [L, y + 0.005]); q.vista([0.05, y - 0.005], [0.05, y + 0.005]); }
  }
  const g = t.con(([x, y]) => [x, y0 + y]);
  g.rett('PUR', -w / 2, 0, w / 2, ym - r, 90); g.rett('PUR', -w / 2, ym + r, w / 2, s - 0.033, 90); g.tondo([0, ym], r); g.tondo([0, ym], r * 0.6, { penna: DET_PENNE.vista });
  nuniSigillo(g.con(([x, y]) => [x, s + y]), w, { prof: 0.01 });
  for (const s1 of c.posti.filter(x => x !== c.porta)) { const i = c.posti.indexOf(s1); if (mtrDi(s1.materiale).linea) { const y = (s1.da + s1.a) / 2; t.telo(s1.materiale, [-L, y], [L, y]); } else if (i < c.posti.indexOf(c.porta)) t.rett(s1.materiale, -L, s1.da, L, s1.a); else for (const v of [-1, 1]) t.rett(s1.materiale, v > 0 ? w / 2 : -L, s1.da, v > 0 ? L : -w / 2, s1.a); }
  t.nota('sx', ['Nastro di gomma con nervature,', 'annegato metà in ogni getto'], [-0.06, y0 + ym]);
  t.nota('dx', ['Tubo centrale: lascia che', 'il giunto si apra e si chiuda'], [0.006, y0 + ym]);
  t.nota('sx', 'I ferri si fermano al giunto', [-0.12, y0 + s - 0.04]); t.nota('dx', 'Riempimento comprimibile', [0.004, y0 + s - 0.06], true); t.nota('dx', 'Sigillante sul lato interno', [0.004, y0 + s - 0.005]);
  return t.fine({ asse: 'o', strati: n.muro.strati, da: 0, verso: -1, lungo: 0.2, cima: 0.03 });
}

// ---------- aria, calore, suono ----------
// nuniForo(t, [x, y], r): toglie la campitura dentro un tondo, solo ai pezzi che stanno lì
function nuniForo(t, p, r) {
  const c = t.punto(p), dentro = (o, k) => { const v = o.contorno.map(q => q[k]); return Math.min(...v) < c[k] - r * 0.9 && Math.max(...v) > c[k] + r * 0.9; };
  t.segni.forEach((o, i) => { if (o.tipo === 'tratteggio' && o.texture && dentro(o, 0) && dentro(o, 1)) t.segni[i] = { ...o, isole: [...(o.isole || []), { punti: libCurva(c[0], c[1], r, r, 0, 345, 23) }] }; });
}
// il telo antivento passa davanti al bordo del solaio: quello di sopra copre quello di sotto, e il giunto è nastrato
function nuniAriaLegno(l, n) {
  const t = naltTavola(l), p = nodParti(n.parete), f = nodParti(n.solaio), xe = p.porta.da, w = p.porta.spessore, b = 0.045, yu = -f.primi[f.primi.length - 1].da, su = -f.porta.da, giu = -f.porta.a, alto = 0.3, basso = giu - 0.42, dx = p.s + 0.36;
  const telo = nosStrato(p.primi, 'TELO-TRASPIRANTE'), e = detMm(0.5, l), y1 = giu - 0.06, y2 = giu + 0.05;
  t.taglio([0, alto], [p.s, alto]); t.taglio([0, basso], [p.s, basso]); t.taglio([dx, 0], [dx, -f.s]);
  t.inpiedi(p.primi.filter(s => s !== telo), basso, alto);
  t.telo(telo.materiale, [telo.a + e * 0.2, basso], [telo.a + e * 0.2, y2]); t.telo(telo.materiale, [telo.a - e * 1.4, y1], [telo.a - e * 1.4, alto]); t.pieno([telo.a - e * 2.4, y1 - 0.02], [telo.a, y1 - 0.02], [telo.a, y1 + 0.02], [telo.a - e * 2.4, y1 + 0.02]);
  t.rett('LEGNO-TESTA', xe, yu, xe + w, yu + b); t.inpiedi([p.porta], yu + b, alto); t.inpiedi(p.poi, yu, alto);
  for (const k of [1, 2]) t.rett('LEGNO-TESTA', xe, giu - k * b, xe + w, giu - (k - 1) * b);
  t.inpiedi([p.porta], basso, giu - 2 * b); t.inpiedi(p.poi, basso, giu);
  t.rett('LEGNO-LUNGO', xe, giu, xe + 0.05, su, 90); t.stesi([f.porta], [xe + 0.05, dx]); t.stesi(f.primi.slice(-1), [xe, dx]); t.stesi(f.primi.slice(0, -1), [p.s + NOD_FASCIA, dx]); t.stesi(f.poi, [p.s, dx]);
  t.nota('sx', nosStrato(p.primi, 'aria') ? 'Rivestimento ventilato' : nosDi('', p.primi[0]), [telo.da * 0.2, alto - 0.08], true);
  t.nota('sx', ['Telo di sopra: passa davanti', 'al bordo del solaio'], [telo.a - e, su + 0.05]);
  t.nota('sx', ['Sormonto sul telo di sotto,', 'con il giunto nastrato'], [telo.a - e, y1]);
  t.nota('dx', 'Banchina e pannello, con sigillante fra i due', [xe + w * 0.7, yu + b * 0.5]);
  t.nota('dx', 'Trave di bordo', [xe + 0.03, (su + giu) / 2 - 0.03]);
  return t.fine({ strati: n.parete.strati, lungo: basso + 0.1 });
}
// lo strato di tenuta sta fuori dal muro interno; al solaio una striscia di guaina passa sopra il giunto
function nuniAriaMuratura(l, n) {
  const t = naltTavola(l), m = naltMuro(n.parete.strati), f = nodParti(n.solaio), { iso, porta } = m, xp = porta.da, su = -f.porta.da, giu = -f.porta.a, j = 0.02, alto = 0.28, basso = giu - 0.36, dx = m.s + 0.3, e = 0.004;
  t.taglio([0, alto], [m.s, alto]); t.taglio([0, basso], [m.s, basso]); t.taglio([dx, 0], [dx, -f.s]);
  t.inpiedi([...m.est, iso, ...m.mezzo], basso, alto); t.metti(m.paramento ? nodCorsi(l, m.paramento.da, m.paramento.a, basso, alto) : []);
  t.metti(nodPiano(l, f, m.s, dx, { porta: [xp, dx] })); t.metti(detTaglio(libL(xp, giu, xp, su)));
  t.rett(porta.materiale, xp, su, porta.a, alto); t.inpiedi(m.int, su, alto); t.rett(porta.materiale, xp, basso, porta.a, giu - j); t.inpiedi(m.int, basso, giu);
  t.rett('LANA', xp + 0.015, giu - j, porta.a, giu); t.telo('GUAINA', [xp - e * 0.5, basso], [xp - e * 0.5, giu - 0.004 - j]); t.telo('GUAINA', [xp - e * 0.5, giu + 0.004], [xp - e * 0.5, alto]);
  t.telo('GUAINA', [xp - 2 * e, giu - 0.13], [xp - 2 * e, giu - j], [xp + 0.01, giu - j / 2], [xp - 2 * e, giu], [xp - 2 * e, giu + 0.11]);
  t.nota('sx', ['Strato di tenuta all\'aria steso sul muro', 'interno, prima dell\'isolante'], [xp - e * 0.5, alto - 0.06]);
  t.nota('sx', ['Striscia di guaina sul giunto, con una', 'piega che segue i movimenti'], [xp - 2 * e, giu + 0.04]);
  t.nota('sx', 'Paramento staccato dal solaio', [m.p[0].a * 0.4, basso + 0.17], true);
  t.nota('dx', ['Giunto sotto il solaio,', 'riempito e comprimibile'], [xp + 0.1, giu - j / 2]);
  return t.fine({ strati: n.parete.strati, lungo: basso + 0.08 });
}
// nuniMontanti(l, n, { acciaio, tubi, note }): parete a montanti in pianta, con l'esterno in alto: da che parte sta l'isolante continuo
function nuniMontanti(l, n, { acciaio = false, tubi = false, note }) {
  const t = naltTavola(l, ([x, y]) => [x, -y]), p = nodParti(n.parete), v = p.porta, L = 0.42, w = acciaio ? 0.0015 : 0.045, xs = [-0.3, 0.3], s = p.s;
  t.taglio([-L, 0], [-L, s]); t.taglio([L, 0], [L, s]);
  p.posti.forEach((x, i) => { if (x === v) return; if (mtrDi(x.materiale).linea) t.telo(x.materiale, [-L, naltTelo(p.posti, i, l)], [L, naltTelo(p.posti, i, l)]); else t.rett(x.materiale, -L, x.da, L, x.a, 0); });
  if (p.posti[0].materiale === 'MATTONI-PARAMENTO') for (const x of [-0.25, 0, 0.25]) t.vista([x, 0], [x, p.posti[0].a]);
  for (const [a, b] of [[-L, xs[0] - w / 2], [xs[0] + w / 2, xs[1] - w / 2], [xs[1] + w / 2, L]]) t.rett(v.materiale, a, v.da, b, v.a, 0);
  for (const x of xs) if (acciaio) nuniLamiera(t, [x + 0.045, v.da + 0.01], [x + 0.045, v.da + 0.001], [x, v.da + 0.001], [x, v.a - 0.001], [x + 0.045, v.a - 0.001], [x + 0.045, v.a - 0.01]); else t.rett('LEGNO-TESTA', x - w / 2, v.da, x + w / 2, v.a);
  if (tubi) for (const x of [-0.06, 0.06]) { const c = [x, v.a - 0.034]; nuniForo(t, c, 0.024); t.tondo(c, 0.024, { penna: DET_PENNE.vista }); t.tondo(c, 0.013); }
  note(t, p, xs);
  t.scritta('Esterno', [-L + 0.06, -detMm(5, l)]); t.scritta('Interno', [L - 0.06, s + detMm(7, l)]);
  return t.fine({ asse: 'o', strati: n.parete.strati, da: 0, verso: -1, lungo: L - 0.2, cima: 0.03 });
}
// due profili di alluminio a confronto: tutto di metallo, e diviso da due barrette che conducono poco
function nuniTaglioAlluminio(l) {
  const t = naltTavola(l), P = 0.13, h = 0.07, g = 0.0018, alto = 0.17;
  for (const [x0, diviso] of [[-P, false], [P, true]]) {
    const q = t.con(([x, y]) => [x + x0, y]), scatola = (a, b, y1, y2) => { q.chiusa(0.35, [a, y1], [b, y1], [b, y2], [a, y2]); if (l <= 5) q.chiusa(0.13, [a + g, y1 + g], [b - g, y1 + g], [b - g, y2 - g], [a + g, y2 - g]); };
    q.taglio([0.008, alto], [0.04, alto]);
    if (diviso) { scatola(0, 0.026, 0, h); scatola(0.05, 0.08, 0, h); for (const y of [0.014, h - 0.018]) q.pieno([0.0265, y], [0.0495, y], [0.0495, y + 0.004], [0.0265, y + 0.004]); } else scatola(0, 0.08, 0, h);
    nuniLamiera(q, [0.002, h], [0.002, h + 0.024], [0.006, h + 0.024]); scatola(0.054, 0.08, h, h + 0.024);
    nuniVetro(q, 0.012, h + 0.006, alto, { s: 0.006, aria: 0.016 }); q.pieno([0.016, h], [0.036, h], [0.036, h + 0.005], [0.016, h + 0.005]);
    q.pieno([0.006, h + 0.014], [0.012, h + 0.014], [0.012, h + 0.024], [0.006, h + 0.024]); q.pieno([0.04, h + 0.012], [0.054, h + 0.012], [0.054, h + 0.024], [0.04, h + 0.022]);
    if (diviso) nuniFreccia(q, [0.13, h / 2], [0.054, h / 2]); else nuniFreccia(q, [0.13, h / 2], [-0.045, h / 2]);
    q.scritta(diviso ? 'Diviso' : 'Continuo', [0.024, alto + detMm(4, l)]);
  }
  t.nota('sx', ['Il metallo porta fuori il calore:', 'dentro si forma condensa'], [-P + 0.001, 0.05]);
  t.nota('dx', ['Barrette di materiale plastico', 'fra i due gusci'], [P + 0.04, h - 0.016]); t.nota('dx', 'Vetro doppio', [P + 0.037, 0.14]);
  return t.fine();
}
// porta acustica: anta piena, due file di guarnizioni in alto, una guarnizione che scende da sola in basso
function nuniPortaAcustica(l, n) {
  const t = naltTavola(l), p = detPosti(n.parete.strati), s = detSpesso(p), x1 = 0.03, x2 = 0.09, m1 = 0.26, m2 = 0.285, yt = 0.5, yf = 0.506, hf = 0.05, alto = 0.74, basso = -0.12, xb = x2 + 0.004;
  t.taglio([0, alto], [s, alto]); t.taglio([-0.14, basso], [s + 0.14, basso]); t.taglio([-0.14, 0], [-0.14, basso]); t.taglio([s + 0.14, 0], [s + 0.14, basso]); t.taglio([x1, m1], [x2, m1]); t.taglio([x1, m2], [x2, m2]);
  t.rett('CLS', -0.14, basso, s + 0.14, 0); t.inpiedi(p, yf + hf + 0.008, alto); t.rett('PUR', 0, yf + hf, s, yf + hf + 0.008);
  t.pezzo('LEGNO-TESTA', [[0, yf], [xb, yf], [xb, yf - 0.022], [s, yf - 0.022], [s, yf + hf], [0, yf + hf]]);
  t.pezzo('MULTISTRATO', [[x1, m2], [x2, m2], [x2, yt], [x1, yt]], 90);
  const b1 = 0.046, b2 = 0.074, hb = 0.045;
  t.pezzo('MULTISTRATO', [[x1, 0.01], [b1, 0.01], [b1, hb], [b2, hb], [b2, 0.01], [x2, 0.01], [x2, m1], [x1, m1]], 90);
  nuniLamiera(t, [b1, 0.01], [b1, hb], [b2, hb], [b2, 0.01]); t.chiusa(0.25, [b1 + 0.006, 0.016], [b2 - 0.006, 0.016], [b2 - 0.006, 0.03], [b1 + 0.006, 0.03]); t.pieno([b1 + 0.006, 0.004], [b2 - 0.006, 0.004], [b2 - 0.009, 0.016], [b1 + 0.009, 0.016]);
  for (const x of [b1 + 0.008, b2 - 0.008]) t.vista([x, 0.03], [x + 0.002, 0.034], [x - 0.002, 0.038], [x, hb]);
  t.pezzo('ALLUMINIO', [[0, 0], [s, 0], [s - 0.02, 0.004], [0.02, 0.004]]);
  t.tondo([x2 + 0.002, yf - 0.012], 0.0035, { pieno: true }); t.tondo([(x1 + x2) / 2, (yt + yf) / 2], 0.0034, { pieno: true });
  t.nota('sx', 'Guarnizione nella battuta, in testa all\'anta', [(x1 + x2) / 2, (yt + yf) / 2]);
  t.nota('dx', 'Seconda guarnizione, contro la faccia', [x2 + 0.002, yf - 0.012]);
  t.nota('dx', 'Telaio sigillato contro il muro', [s - 0.02, yf + hf + 0.004]);
  t.nota('sx', 'Anta piena e pesante', [x1 + 0.02, 0.37]);
  t.nota('dx', ['Guarnizione a scatto: scende sulla', 'soglia quando la porta si chiude'], [b2 - 0.01, 0.01]);
  t.nota('sx', 'Soglia piana e liscia', [0.03, 0.002]);
  return t.fine({ strati: n.parete.strati, lungo: alto - 0.05 });
}
// nuniCalpestio: il pavimento contro la parete. Rigido: listelli su strisce elastiche, staccato dal muro; morbido: il rivestimento smorza da solo
function nuniCalpestio(l, n, morbido) {
  const t = naltTavola(l), p = detPosti(n.parete.strati), s = detSpesso(p), f = nodParti(n.solaio), su = -f.porta.da, giu = -f.porta.a, dx = s + 0.62, g = NOD_FASCIA, alto = 0.24;
  t.taglio([0, alto], [s, alto]); t.taglio([dx, 0], [dx, -f.s]); t.taglio([-0.04, su], [-0.04, giu]);
  t.inpiedi(p, su, alto); t.stesi([f.porta, ...f.poi], [-0.04, dx]);
  if (morbido) {
    t.stesi(f.primi, [s + g, dx]); t.rett('ANTICALPESTIO', s, su, s + g, -(f.primi[0].a || 0), 90);
    for (let x = s + 0.012; x < dx - 0.002 && l <= 10; x += detMm(1, l)) t.vista([x, 0], [x + detMm(0.2, l), detMm(0.7, l)]);
    t.metti(nodBattiscopa(l, s));
    t.nota('dx', ['Rivestimento morbido: smorza il colpo', 'prima che arrivi alla soletta'], [s + 0.36, 0.002]);
    t.nota('sx', ['Contro le voci aiuta poco:', 'lì conta il peso della soletta'], [0.05, giu + 0.05]);
  } else {
    const [pav, lis, ela] = f.primi;
    t.stesi([pav], [s + g, dx]);
    for (const x of [0.08, 0.38]) { t.rett('LEGNO-TESTA', s + x, -lis.a, s + x + 0.06, -lis.da); t.rett('ANTICALPESTIO', s + x, -ela.a, s + x + 0.06, -ela.da); }
    t.metti(nodBattiscopa(l, s, 1, 0.003));
    t.nota('sx', ['Pavimento staccato dal muro,', 'il battiscopa copre il giunto'], [s + g / 2, -pav.a / 2]);
    t.nota('dx', 'Finitura rigida, che non tocca la soletta', [s + 0.52, -pav.a / 2]);
    t.nota('dx', 'Striscia elastica sotto ogni listello', [s + 0.425, -(ela.da + ela.a) / 2]);
  }
  return t.fine({ asse: 'o', strati: n.solaio.strati, da: 0, verso: -1, lungo: s + 0.18, cima: 0.03 });
}
// soffitto a doghe di legno staccate, con il materassino che assorbe il suono
function nuniSoffittoAcustico(l, n) {
  const t = naltTavola(l), f = nodParti(n.solaio), y = -f.s, a = 0.42, h = 0.05, e = 0.012, w = 0.032, passo = 0.045;
  t.taglio([-a, 0], [-a, y - h - e - 0.03]); t.taglio([a, 0], [a, y - h - e - 0.03]);
  t.stesi(f.posti, [-a, a]);
  for (const [p, q] of [[-a, -0.28], [-0.22, 0.22], [0.28, a]]) t.rett('LANA', p, y - h, q, y, 0);
  for (const x of [-0.25, 0.25]) { t.rett('LEGNO-TESTA', x - 0.03, y - h, x + 0.03, y); nuniVite(t, [x, y - h - e], [x, y - h + 0.03], 0.005); }
  for (let x = -a + 0.0075; x < a - w; x += passo) t.rett('LEGNO-TESTA', x, y - h - e - 0.03, x + w, y - h - e);
  for (const k of [1, 2]) t.rett('MULTISTRATO', -a + (k - 1) * a + (k - 1) * 0.001, y - h - e, -a + k * a, y - h, 0);
  nuniFreccia(t, [0.02, y - h - 0.2], [0.065, y - h - e - 0.034], [0.0725, y - h + 0.03]);
  t.nota('sx', 'Listello avvitato al solaio', [-0.25, y - h * 0.4]);
  t.nota('sx', ['Pannello forato che porta le doghe:', 'il suono entra nelle fessure'], [-0.16, y - h - e / 2]);
  t.nota('dx', 'Materassino che assorbe il suono', [0.15, y - h / 2]);
  t.nota('dx', ['Doghe di legno con fessure:', 'una parte del suono torna nella stanza'], [0.3125, y - h - e - 0.018]);
  return t.fine({ asse: 'o', strati: n.solaio.strati, da: 0, verso: -1, lungo: 0.1, cima: 0.03 });
}
// pavimento sopraelevato su colonnine regolabili: gli impianti passano sotto, i pannelli si sollevano
function nuniSopraelevato(l, n) {
  const t = naltTavola(l), f = nodParti(n.solaio), posti = f.posti.filter(s => !mtrDi(s.materiale).linea), H = 0.3, y0 = -H, e = 0.036, a = 0.72, z = posti[0].da, fondo = y0 - (f.s - z), m = 0.6;
  t.taglio([-a, 0], [-a, fondo]); t.taglio([a, 0], [a, fondo]);
  t.stesi(posti, [-a, a], { cima: y0 + z });
  for (const [p, q] of [[-a, -m], [-m, 0], [0, m], [m, a]]) { const b = p === -a ? p : p + 0.001, c = q === a ? q : q - 0.001; t.rett('OSB', b, -e, c, -0.003, 0); t.telo('RESILIENTE', [b, -0.0015], [c, -0.0015]); }
  for (const x of [-m, 0, m]) {
    t.pieno([x - 0.045, y0], [x + 0.045, y0], [x + 0.045, y0 + 0.004], [x - 0.045, y0 + 0.004]); t.pieno([x - 0.04, -e - 0.004], [x + 0.04, -e - 0.004], [x + 0.04, -e], [x - 0.04, -e]);
    t.chiusa(0.35, [x - 0.011, y0 + 0.004], [x + 0.011, y0 + 0.004], [x + 0.011, -e - 0.07], [x - 0.011, -e - 0.07]); t.chiusa(0.25, [x - 0.017, -e - 0.07], [x + 0.017, -e - 0.07], [x + 0.017, -e - 0.058], [x - 0.017, -e - 0.058]); t.chiusa(0.25, [x - 0.007, -e - 0.058], [x + 0.007, -e - 0.058], [x + 0.007, -e - 0.004], [x - 0.007, -e - 0.004]);
  }
  t.tondo([-0.3, y0 + 0.11], 0.09); t.tondo([-0.3, y0 + 0.11], 0.082, { penna: DET_PENNE.vista });
  t.chiusa(0.35, [0.2, y0 + 0.055], [0.2, y0 + 0.02], [0.4, y0 + 0.02], [0.4, y0 + 0.055]); for (const [i, r] of [0.011, 0.014, 0.009, 0.012, 0.01].entries()) t.tondo([0.222 + i * 0.038, y0 + 0.021 + r], r, { penna: DET_PENNE.vista });
  t.nota('sx', 'Pannelli da 60,00 cm, si sollevano uno per uno', [-0.45, -e * 0.5]); t.nota('sx', 'Canale dell\'aria', [-0.36, y0 + 0.11]); t.nota('sx', 'Colonnina incollata alla soletta', [-m, y0 + 0.06]);
  t.nota('dx', 'Dado che regola l\'altezza', [m + 0.014, -e - 0.064]); t.nota('dx', 'Cavi in canalina', [0.37, y0 + 0.04]);
  t.nota('dx', 'Testa con cuscinetto contro il rumore', [m + 0.03, -e - 0.002], true);
  return t.fine({ asse: 'o', strati: posti.map(({ materiale, spessore, titolo }) => ({ materiale, spessore, titolo })), da: y0, verso: -1, lungo: 0.14, cima: 0.03 });
}

// ---------- giunti che si muovono ----------
// nuniGiunto(l, n, tipo): giunto verticale in pianta, con l'esterno in alto. intonaco: profilo a soffietto nei due intonaci; paramento: il giunto è solo nei
// mattoni; cappotto: il giunto del muro continua nell'isolante
function nuniGiunto(l, n, tipo) {
  const t = naltTavola(l, ([x, y]) => [x, -y]), p = nodParti(n.parete), L = tipo === 'paramento' ? 0.36 : 0.28, w = 0.02, s = p.s, k = p.porta, fila = (v, posti, j) => posti.forEach(x => { const i = p.posti.indexOf(x), q = t.con(([a, b]) => [v * a, b]); if (mtrDi(x.materiale).linea) q.telo(x.materiale, [j, naltTelo(p.posti, i, l)], [L, naltTelo(p.posti, i, l)]); else q.rett(x.materiale, j, x.da, L, x.a, 0); });
  t.taglio([-L, 0], [-L, s]); t.taglio([L, 0], [L, s]);
  if (tipo === 'paramento') {
    const b = p.posti[0], yg = b.a * 0.55, d = 0.03;
    for (const x of p.posti.slice(1)) { const i = p.posti.indexOf(x); if (mtrDi(x.materiale).linea) t.telo(x.materiale, [-L, naltTelo(p.posti, i, l)], [L, naltTelo(p.posti, i, l)]); else t.rett(x.materiale, -L, x.da, L, x.a, 0); }
    for (const v of [-1, 1]) {
      const q = t.con(([x, y]) => [v * x, y]); q.pezzo(b.materiale, [[w / 2, 0], [L, 0], [L, b.a], [w / 2, b.a], [w / 2, yg + 0.007], [d, yg + 0.007], [d, yg - 0.007], [w / 2, yg - 0.007]]); q.vista([0.25, 0], [0.25, b.a]);
      const x = 0.13; nuniLamiera(q, [x + 0.02, b.a - 0.045], [x, b.a - 0.045], [x, k.da + 0.05], [x + 0.015, k.da + 0.05]);
    }
    t.pieno([-d + 0.002, yg - 0.0045], [d - 0.002, yg - 0.0045], [d - 0.002, yg + 0.0045], [-d + 0.002, yg + 0.0045]); t.pieno([-0.004, yg - 0.012], [0.004, yg - 0.012], [0.004, yg + 0.012], [-0.004, yg + 0.012]);
    nuniSigillo(t.con(([x, y]) => [x, -y]), w);
    t.nota('sx', 'Sigillante su cordone di fondo', [-0.005, 0.006]); t.nota('sx', ['Profilo di gomma nelle scanalature:', 'tiene allineati i due tratti'], [-0.02, yg]); t.nota('dx', 'Ancoraggi vicini, da tutte e due le parti', [0.13, k.da - 0.06]); t.nota('sx', 'Il muro interno non ha giunto', [-0.15, k.da + 0.12], true);
    return t.fine({ asse: 'o', strati: n.parete.strati, da: 0, verso: -1, lungo: L - 0.12, cima: 0.03 });
  }
  for (const v of [-1, 1]) fila(v, [k], w / 2);
  t.rett('LANA', -w / 2, k.da + (tipo === 'cappotto' ? 0.02 : 0), w / 2, k.a, 90);
  // profilo a soffietto nell'intonaco, lo stesso sulle due facce
  const profilo = (q, e) => { nuniLamiera(q, [-0.05, e - 0.001], [-0.007, e - 0.001], [-0.007, 0.0005], [-0.004, 0.0005], [0, e * 0.7], [0.004, 0.0005], [0.007, 0.0005], [0.007, e - 0.001], [0.05, e - 0.001]); };
  const interno = p.poi.filter(x => nodCat(x) === 'malte');
  for (const x of p.poi) for (const v of [-1, 1]) fila(v, [x], interno.includes(x) ? 0.008 : 0);
  if (interno.length) profilo(t.con(([x, y]) => [x, s - y]), interno[0].spessore);
  if (tipo === 'intonaco') {
    for (const v of [-1, 1]) fila(v, p.primi, 0.008);
    profilo(t, p.primi[0].spessore);
    t.nota('sx', ['Profilo a soffietto: si posa', 'con il nastro, poi si libera'], [-0.0055, 0.0035]); t.nota('dx', 'La rete si ferma ai due lati', [0.035, p.primi[0].a - 0.001]);
  } else {
    const e = p.primi[0], iso = p.isola, r = Math.min(0.06, iso.a - 0.01);   // fin dove intonaco e rete girano nel giunto
    for (const v of [-1, 1]) { const q = t.con(([x, y]) => [v * x, y]); q.pezzo(e.materiale, [[w / 2 - 0.002, 0], [L, 0], [L, e.a], [w / 2 + 0.004, e.a], [w / 2 + 0.004, r], [w / 2 - 0.002, r]]); q.pezzo(iso.materiale, [[w / 2 + 0.004, e.a], [L, e.a], [L, iso.a], [w / 2 + 0.004, iso.a]], 0); for (const x of p.primi.filter(x => x !== e && x !== iso)) fila(v, [x], w / 2); }
    nuniSigillo(t.con(([x, y]) => [x, -y]), w - 0.004);
    t.rett('LANA', -w / 2, r + 0.002, w / 2, k.da - 0.002, 90);
    t.telo('GUAINA', [-0.08, k.da], [-w / 2, k.da], [-0.004, k.da + 0.017], [0.004, k.da + 0.017], [w / 2, k.da], [0.08, k.da]);
    t.nota('sx', 'Sigillante su cordone di fondo', [-0.004, 0.005]); t.nota('sx', ['Intonaco e rete risvoltati', 'nei bordi dell\'isolante'], [-w / 2 - 0.001, r * 0.75]); t.nota('dx', 'Isolante comprimibile', [0.004, (r + 0.002 + k.da) / 2]); t.nota('dx', ['Striscia di guaina a soffietto', 'sul giunto del muro'], [0.05, k.da]);
  }
  t.nota('sx', 'Il giunto attraversa tutto il muro', [-0.004, k.da + k.spessore * 0.6]);
  t.nota('dx', interno.length && 'Profilo a soffietto anche all\'interno', [0.03, s - 0.003], true);
  return t.fine({ asse: 'o', strati: n.parete.strati, da: 0, verso: -1, lungo: L - 0.08, cima: 0.03 });
}
// scuretto orizzontale nel cappotto: poco profondo e smussato, con la rete continua, o tagliato a V fin quasi al muro
function nuniScurettoCappotto(l, n, giusto) {
  const t = naltTavola(l), m = naltMuro(n.parete.strati), { iso, porta } = m, e = m.est[0].spessore, h = 0.2, d = giusto ? 0.018 : iso.a - 0.014 - e, a = giusto ? 0.022 : 0.03, b = giusto ? 0.01 : 0, via = x => [[x, -h], [x, -a], [x + d, -b], ...(b ? [[x + d, b]] : []), [x, a], [x, h]], r = via(e).slice().reverse();
  t.taglio([0, h], [m.s, h]); t.taglio([0, -h], [m.s, -h]);
  if (giusto) t.pezzo(m.est[0].materiale, [...via(0), ...r], 90); else for (const v of [-1, 1]) t.pezzo(m.est[0].materiale, [[0, v * h], [0, v * a], [d, 0], [d + e, 0], [e, v * (a + 0.003)], [e, v * h]], 90);
  t.pezzo(iso.materiale, [...via(e), [iso.a, h], [iso.a, -h]], 90); t.inpiedi([...m.est.slice(1), ...m.mezzo, porta, ...m.int], -h, h);
  if (giusto) { nuniNascosta(t, ...via(e / 2)); t.nota('sx', 'Scuretto smussato e poco profondo', [d, 0]); t.nota('sx', ['Rete continua dentro l\'intonaco,', 'anche nello scuretto'], [e / 2, 0.08]); t.nota('dx', ['Dietro restano almeno 19 mm', 'di isolante, senza giunti'], [(d + e + iso.a) / 2, 0.01]); }
  else { for (const v of [-1, 1]) nuniNascosta(t, [e / 2, v * h], [e / 2, v * (a + 0.012)]); t.nota('sx', ['Scuretto a V tagliato', 'troppo in fondo'], [d * 0.5, -a * 0.5]); t.nota('sx', 'Rete interrotta', [e / 2, a + 0.02]); t.segni.push({ tipo: 'polilinea', chiusa: false, penna: 0.25, punti: [[d + e, 0], [d + e + 0.005, 0.003], [d + e + 0.009, -0.002], [iso.a, 0.001]].map(t.punto) }); t.nota('dx', 'Da qui parte la crepa', [iso.a - 0.005, 0]); }
  return t.fine({ strati: n.parete.strati, lungo: -h + 0.06 });
}
// giunto di controllo nel muro di getto, in pianta: due scanalature decidono dove si fa la crepa
function nuniControlloGetto(l, n) {
  const t = naltTavola(l, ([x, y]) => [x, -y]), p = nodParti(n.parete), k = p.porta, L = 0.32, s = p.s, y1 = k.da, y2 = k.a, d = k.spessore / 8, u = k.spessore / 0.2;
  t.taglio([-L, 0], [-L, s]); t.taglio([L, 0], [L, s]);
  for (const v of [-1, 1]) t.con(([x, y]) => [v * x, y]).pezzo(k.materiale, [[0, y1 + d], [0.009, y1 + d], [0.014, y1], [L, y1], [L, y2], [0.014, y2], [0.009, y2 - d], [0, y2 - d]], 0, { senza: [7] });
  for (const x of [...p.primi, ...p.poi]) { const i = p.posti.indexOf(x); if (mtrDi(x.materiale).linea) t.telo(x.materiale, [-L, naltTelo(p.posti, i, l)], [L, naltTelo(p.posti, i, l)]); else t.rett(x.materiale, -L, x.da, L, x.a, 0); }
  nuniSigillo(t.con(([x, y]) => [x, y1 - y]), 0.021, { prof: 0.008 });
  t.segni.push({ tipo: 'polilinea', chiusa: false, penna: 0.25, punti: [[0, y1 + d], [0.004, y1 + 0.05 * u], [-0.004, y1 + 0.075 * u], [0.003, y1 + 0.11 * u], [-0.003, y2 - 0.045 * u], [0, y2 - d]].map(t.punto) });
  for (const y of [y1 + 0.045 * u, y2 - 0.045 * u]) for (const c of [-0.005, 0.005]) { if (y < k.da + k.spessore / 2) t.vista([-L, y + c], [L, y + c]); else for (const v of [-1, 1]) t.vista([v * L, y + c], [v * 0.05, y + c]); }
  for (const x of [-0.22, -0.11, 0.11, 0.22]) for (const y of [y1 + 0.045 * u + 0.012, y2 - 0.045 * u - 0.012]) t.tondo([x, y], 0.006, { pieno: true });
  t.nota('sx', ['Scanalatura lasciata dal cassero,', 'sigillata all\'esterno'], [-0.005, y1 + 0.005]); t.nota('sx', ['Le due scanalature tolgono almeno', 'un quarto dello spessore'], [-0.005, y2 - d * 0.5]);
  t.nota('dx', 'La crepa si forma qui, diritta', [0.002, y1 + 0.095 * u]); t.nota('dx', 'Un ferro ogni due si interrompe', [0.05, y2 - 0.045 * u]);
  return t.fine({ asse: 'o', strati: n.parete.strati, da: 0, verso: -1, lungo: L - 0.07, cima: 0.03 });
}
// giunto di controllo fra blocchi: un profilo di gomma nelle scanalature tiene i due tratti nello stesso piano
function nuniControlloBlocchi(l, n) {
  const t = naltTavola(l), s = detSpesso(n.parete.strati), mat = n.parete.strati[0].materiale, w = 0.01, u = 0.39, L = 0.5, g = 0.03;
  for (const v of [-1, 1]) {
    const q = t.con(([x, y]) => [v * x, y]), fori = (a, b) => [[a + 0.035, 0.035], [b - 0.035, 0.035], [b - 0.035, s - 0.035], [a + 0.035, s - 0.035]];
    q.taglio([L, 0], [L, s]);
    const a = w / 2, m = s / 2, blocco = [[a, 0], [a + u, 0], [a + u, s], [a, s], [a, m + 0.009], [a + g, m + 0.009], [a + g, m - 0.009], [a, m - 0.009]], isole = [fori(a + 0.025, a + 0.21), fori(a + 0.18, a + u)].map(p => ({ punti: p.map(q.punto) }));
    t.metti(detPezzo(mat, blocco.map(q.punto), { isole })); q.rett('MALTA', a + u, 0, a + u + 0.01, s);
    q.pezzo(mat, [[a + u + 0.01, 0], [L, 0], [L, s], [a + u + 0.01, s]]);
  }
  t.pieno([-0.032, s / 2 - 0.006], [0.032, s / 2 - 0.006], [0.032, s / 2 + 0.006], [-0.032, s / 2 + 0.006]); t.pieno([-0.003, s / 2 - 0.02], [0.003, s / 2 - 0.02], [0.003, s / 2 + 0.02], [-0.003, s / 2 + 0.02]);
  nuniSigillo(t.con(([x, y]) => [x, s + y]), w, { prof: 0.008 }); nuniSigillo(t.con(([x, y]) => [x, -y]), w, { prof: 0.008 });
  t.nota('sx', 'Sigillante su tutte e due le facce', [-0.002, s - 0.004]); t.nota('sx', ['Profilo di gomma nelle scanalature:', 'il muro si accorcia, ma resta in piano'], [-0.025, s / 2]); t.nota('dx', 'Blocco con scanalatura in testa', [0.1, s - 0.015]); t.nota('dx', 'Giunto di malta normale', [w / 2 + u + 0.005, s * 0.4]);
  return t.fine();
}
// copertura di lamiera a listelli, tagliata di traverso alla pendenza: fra lamiera e listello resta lo spazio per dilatarsi
function nuniListelloLamiera(l, n) {
  const t = naltTavola(l), p = detPosti(n.tetto.strati), L = 0.3, s = detSpesso(p), h = 0.05, k = p.findIndex(x => x.materiale === 'LAMIERA'), yl = -p[k].da;
  t.taglio([-L, 0], [-L, -s]); t.taglio([L, 0], [L, -s]);
  t.stesi(p, [-L, L], { salta: [k] });
  t.pezzo('LEGNO-TESTA', [[-0.018, yl], [0.018, yl], [0.026, yl + h], [-0.026, yl + h]]);
  for (const v of [-1, 1]) { const q = t.con(([x, y]) => [v * x, y]); nuniLamiera(q, [L, yl + 0.001], [0.032, yl + 0.001], [0.032, yl + h - 0.006], [0.042, yl + h - 0.006]); nuniFreccia(t, [v * 0.09, yl + 0.02], [v * 0.15, yl + 0.02]); nuniFreccia(t, [v * 0.09, yl + 0.02], [v * 0.04, yl + 0.02]); }
  nuniLamiera(t, [-0.034, yl + h - 0.011], [-0.045, yl + h - 0.011], [-0.045, yl + h + 0.003], [0.045, yl + h + 0.003], [0.045, yl + h - 0.011], [0.034, yl + h - 0.011]);
  nuniVite(t, [0, yl + h], [0, yl - 0.02], 0.005);
  t.nota('sx', 'Cappello aggraffato ai due bordi', [-0.03, yl + h + 0.003]); t.nota('sx', ['Lamiera libera di allargarsi', 'fino al listello'], [-0.032, yl + 0.012]);
  t.nota('sx', 'Listello avvitato al tavolato', [-0.01, yl + 0.03]);
  return t.fine({ asse: 'o', strati: n.tetto.strati, da: 0, verso: -1, lungo: L - 0.08, cima: 0.045 });
}
// doghe orizzontali sovrapposte: ognuna ha un solo chiodo, così il legno si ritira senza spaccarsi
function nuniDoghe(l, n) {
  const t = naltTavola(l), p = nodParti(n.parete), d = p.primi[0], s = d.a, passo = 0.145, H = 0.178, h = 0.3, resto = p.posti.slice(1);
  t.taglio([-0.01, h], [p.s, h]); t.taglio([-0.01, -h], [p.s, -h]); t.inpiedi(resto, -h, h);
  const f = (y, x1, y1, x2) => x1 + (x2 - x1) * (y - y1) / H;
  for (let y0 = -h - 0.06; y0 < h; y0 += passo) {
    const a = Math.max(y0, -h), b = Math.min(y0 + H, h), fuori = y => f(y, -0.01, y0, s - 0.009), dentro = y => f(y, 0.008, y0, s);
    t.pezzo(d.materiale, [[fuori(a), a], [dentro(a), a], [dentro(b), b], [fuori(b), b]], 90);
    const yn = y0 + 0.045; if (yn > -h + 0.02 && yn < h - 0.02) nuniVite(t, [fuori(yn), yn], [p.porta.da + 0.035, yn], 0.003);
  }
  nuniFreccia(t, [-0.03, 0.03], [-0.03, 0.09]);
  t.nota('sx', ['Un chiodo solo per doga, sopra', 'il bordo di quella di sotto'], [-0.002, 0.13]); t.nota('sx', ['Le doghe scorrono una sull\'altra', 'quando il legno si ritira'], [-0.008, -0.055]);
  t.nota('dx', 'Montante, in cui entra il chiodo', [p.porta.da + 0.07, 0.12]);
  return t.fine({ strati: n.parete.strati, lungo: -h + 0.09 });
}
// testa di una vetrina: il telaio scorre in una guida fissata al solaio, che può abbassarsi senza premere sul vetro
function nuniTestaVetrina(l) {
  const t = naltTavola(l), w = 0.1, h = 0.1, x0 = 0.05, L = 0.3, g = 0.016, yt = -0.008, yb = yt - h, yi = yt - 0.006 - g;
  t.taglio([-0.02, 0.18], [L, 0.18]); t.taglio([L, 0.18], [L, 0]); t.taglio([x0 + 0.03, -0.34], [x0 + 0.072, -0.34]);
  t.pezzo('CLS-ARMATO', [[-0.02, 0], [L, 0], [L, 0.18], [-0.02, 0.18]]);
  for (const x of [x0 + 0.008, x0 + w - 0.008]) { t.pieno([x - 0.007, yt + 0.001], [x + 0.007, yt + 0.001], [x + 0.005, 0], [x - 0.005, 0]); }
  nuniVite(t, [x0 + w / 2, yt - 0.003], [x0 + w / 2, 0.07], 0.01); t.pieno([x0 + w / 2 - 0.018, yt], [x0 + w / 2 + 0.018, yt], [x0 + w / 2 + 0.018, 0], [x0 + w / 2 - 0.018, 0]);
  for (const k of [0, 0.003]) nuniLamiera(t, [x0 + k, yb + 0.028], [x0 + k, yt - k], [x0 + w - k, yt - k], [x0 + w - k, yb + 0.028]);
  const a = x0 + 0.012, b = x0 + w - 0.012; t.rett('LANA', a + 0.004, yb + 0.006, b - 0.004, yi - 0.004, 0); t.chiusa(0.5, [a, yb - 0.004], [b, yb - 0.004], [b, yi], [a, yi]);
  for (const [x, v] of [[x0 + 0.0075, 1], [x0 + w - 0.0075, -1]]) t.tondo([x, yb + 0.034], 0.0042, { pieno: true });
  const yv = yb - 0.004; nuniLamiera(t, [x0 + 0.026, yv], [x0 + 0.026, yv - 0.022], [x0 + 0.03, yv - 0.022]); nuniLamiera(t, [x0 + 0.076, yv], [x0 + 0.076, yv - 0.022], [x0 + 0.072, yv - 0.022]);
  nuniVetro(t, x0 + 0.038, yv - 0.008, -0.34, { s: 0.006, aria: 0.016 }); for (const [c, d] of [[x0 + 0.0275, x0 + 0.038], [x0 + 0.066, x0 + 0.0745]]) t.pieno([c, yv - 0.012], [d, yv - 0.012], [d, yv - 0.022], [c, yv - 0.022]);
  nuniFreccia(t, [L - 0.05, -0.02], [L - 0.05, -0.11]);
  t.nota('sx', 'Guida fissata al solaio, su spessori', [x0 + 0.001, yt - 0.03]); t.nota('sx', ['Guarnizioni che tengono l\'aria', 'mentre il telaio scorre'], [x0 + 0.0075, yb + 0.034]); t.nota('sx', 'Telaio che porta il vetro', [x0 + 0.014, yb + 0.008]);
  t.nota('dx', ['Gioco di circa 16 mm: il solaio', 'si abbassa e non tocca il vetro'], [b - 0.015, yi + g / 2]); t.nota('dx', 'Il solaio si inflette', [L - 0.05, -0.055]); t.nota('dx', 'Vetro doppio', [x0 + 0.064, -0.26]);
  return t.fine();
}

// ---------- strutture e fissaggi: solo lo schema, niente dimensionamento ----------
// frangisole a sbalzo: una mensola fissata al bordo del solaio porta un montante con le lamelle, staccato dalla facciata
function nuniFrangisole(l, n) {
  const t = naltTavola(l), m = naltMuro(n.parete.strati), f = nodParti(n.solaio), { iso, porta } = m, xp = porta.da, su = -f.porta.da, giu = -f.porta.a, alto = 0.34, basso = giu - 0.32, dx = m.s + 0.3, xm = -0.72, y1 = giu + 0.03, y2 = su - 0.03;
  t.taglio([0, alto], [m.s, alto]); t.taglio([0, basso], [m.s, basso]); t.taglio([dx, 0], [dx, -f.s]); t.taglio([xm - 0.03, alto], [xm + 0.03, alto]); t.taglio([xm - 0.03, basso], [xm + 0.03, basso]);
  t.inpiedi(m.est, basso, alto); t.rett(iso.materiale, iso.da, basso, iso.a, y1, 90); t.rett(iso.materiale, iso.da, y2, iso.a, alto, 90); t.rett('PUR', iso.da, y1, iso.a, y2, 90); t.inpiedi(m.mezzo, basso, alto);
  t.metti(nodPiano(l, f, m.s, dx, { porta: [xp, dx] })); t.metti(detTaglio(libL(xp, giu, xp, su)));
  for (const [a, b] of [[su, alto], [basso, giu]]) { t.rett(porta.materiale, xp, a, porta.a, b); t.inpiedi(m.int, a, b); }
  const yc = (y1 + y2) / 2;
  t.rett('ACCIAIO', -0.012, y1 + 0.01, 0, y2 - 0.01, 90);
  for (const y of [y1 + 0.035, y2 - 0.035]) nuniVite(t, [-0.012, y], [xp + 0.13, y], 0.014);
  t.chiusa(0.35, [-0.012, y1 + 0.05], [xm + 0.03, yc - 0.02], [xm + 0.03, yc + 0.03], [-0.012, y2 - 0.045]); t.vista([-0.012, y2 - 0.053], [xm + 0.03, yc + 0.022]);
  t.vista([xm - 0.03, basso], [xm - 0.03, alto]); t.vista([xm + 0.03, basso], [xm + 0.03, alto]);
  for (const d of [-0.012, 0.022]) t.tondo([xm, yc + d], 0.006);
  const a = disRad(-35), c = Math.cos(a), s = Math.sin(a); for (let y = basso + 0.07; y < alto - 0.05; y += 0.13) t.pezzo('ALLUMINIO', libCurva(0, 0, 0.07, 0.009, 0, 330, 11).map(([u, v]) => [xm - 0.085 + u * c - v * s, y + u * s + v * c]));
  nuniFreccia(t, [-0.33, yc + 0.2], [-0.33, yc + 0.05]); nuniFreccia(t, [xm - 0.33, yc], [xm - 0.18, yc]);
  t.nota('sx', 'Lamelle inclinate', [xm - 0.1, basso + 0.07 + 0.13 * 4 + 0.012]); t.nota('sx', 'Spinta del vento', [xm - 0.28, yc]); t.nota('sx', 'Montante verticale', [xm - 0.01, basso + 0.05]);
  t.scritta('Peso, neve, ghiaccio', [-0.34, yc + 0.215]); t.nota('dx', 'Mensola di acciaio con piastra', [-0.15, yc + 0.015]);
  t.nota('dx', ['Blocco isolante che porta: le viti', 'arrivano al cordolo'], [(iso.da + iso.a) / 2, y1 + 0.02]);
  return t.fine({ strati: n.parete.strati, lungo: basso + 0.06 });
}
// nuniSoletta(t, p, L): il getto sulla lamiera grecata con le onde vere, una gola al centro; torna la quota sotto la lamiera
const NUNI_GRECA = { passo: 0.2, bassa: 0.055, alta: 0.035, h: 0.055 };
function nuniSoletta(t, p, L) {
  const { passo, bassa, alta, h } = NUNI_GRECA, k = p.findIndex(s => s.materiale === 'CLS-ARMATO'), c = p[k], yb = -c.a, via = [];
  for (let i = -Math.ceil(L / passo); i <= Math.ceil(L / passo); i++) via.push([i * passo - passo + alta * 1.9, yb + h], [i * passo - bassa * 1.15, yb + h], [i * passo - bassa * 0.8, yb], [i * passo + bassa * 0.8, yb], [i * passo + bassa * 1.15, yb + h]);
  const giu = via.filter((q, i) => i % 5), dentro = giu.filter(q => Math.abs(q[0]) < L - 1e-6), ai = x => { for (let i = 1; i < giu.length; i++) if (giu[i - 1][0] <= x && giu[i][0] >= x) return giu[i - 1][1] + (giu[i][1] - giu[i - 1][1]) * (x - giu[i - 1][0]) / (giu[i][0] - giu[i - 1][0] || 1); return yb; };
  const onda = [[-L, ai(-L)], ...dentro, [L, ai(L)]];
  t.stesi(p.slice(0, k), [-L, L]); t.pezzo(c.materiale, [...onda, [L, -c.da], [-L, -c.da]], 0, { senza: onda.map((q, i) => i).slice(0, -1) }); nuniLamiera(t, ...onda);
  const yr = -c.da - 0.03; t.vista([-L, yr], [L, yr]); for (let x = -L + 0.05; x < L; x += 0.15) t.tondo([x, yr - 0.006], 0.004, { pieno: true });
  return yb;
}
// pioli saldati alla trave attraverso la lamiera: acciaio e calcestruzzo lavorano insieme
function nuniPioli(l, n) {
  const t = naltTavola(l), p = detPosti(n.solaio.strati), L = 0.42, c = p.find(s => s.materiale === 'CLS-ARMATO'), H = 0.24, yb = -c.a;
  t.taglio([-L, 0], [-L, yb]); t.taglio([L, 0], [L, yb]);
  nuniSoletta(t, p, L); nuniProfilato(t, 0, yb, H, 0.12, { tw: 0.0062, tf: 0.0098 });
  const d = 0.0095, hp = 0.095; t.chiusa(0.35, [-d, yb], [d, yb], [d, yb + hp - 0.01], [0.016, yb + hp - 0.01], [0.016, yb + hp], [-0.016, yb + hp], [-0.016, yb + hp - 0.01], [-d, yb + hp - 0.01]); t.pieno([-d - 0.004, yb], [d + 0.004, yb], [d, yb + 0.005], [-d, yb + 0.005]);
  t.nota('sx', ['Piolo con la testa, saldato', 'alla trave attraverso la lamiera'], [-0.006, yb + 0.06]); t.nota('sx', 'Lamiera grecata: cassero e armatura', [-0.2, yb]); t.nota('sx', 'Trave di acciaio', [-0.002, yb - 0.13]);
  t.nota('dx', 'Rete contro le fessure', [0.33, -c.da - 0.036], true);
  return t.fine({ asse: 'o', strati: n.solaio.strati, da: 0, verso: -1, lungo: 0.2, cima: 0.03 });
}
// quattro modi di fissarsi al calcestruzzo, uno accanto all'altro
function nuniAncoraggi(l) {
  const t = naltTavola(l), a = 0.5, h = 0.26, [x1, x2, x3, x4] = [-0.38, -0.13, 0.11, 0.36], alto = 0.2;
  t.taglio([-a, 0], [-a, -h]); t.taglio([a, 0], [a, -h]); t.taglio([-a, -h], [a, -h]); t.rett('CLS-ARMATO', -a, -h, a, 0);
  // barra piegata nel getto, con la banchina di legno
  t.rett('LEGNO-TESTA', x1 - 0.06, 0, x1 + 0.06, 0.05); const r = 0.007; t.chiusa(0.35, [x1 - r, 0.075], [x1 - r, -0.19], [x1 - 0.055, -0.19], [x1 - 0.055, -0.19 - 2 * r], [x1 + r, -0.19 - 2 * r], [x1 + r, 0.075]); t.pieno([x1 - 0.022, 0.05], [x1 + 0.022, 0.05], [x1 + 0.022, 0.053], [x1 - 0.022, 0.053]); t.chiusa(0.35, [x1 - 0.013, 0.053], [x1 + 0.013, 0.053], [x1 + 0.013, 0.065], [x1 - 0.013, 0.065]);
  // tassello a espansione
  nuniLamiera(t, [x2 - 0.05, 0.08], [x2 - 0.05, 0.001], [x2 + 0.05, 0.001], [x2 + 0.05, 0.08]); t.chiusa(0.35, [x2 - 0.006, 0.025], [x2 - 0.006, -0.06], [x2 - 0.0095, -0.085], [x2 + 0.0095, -0.085], [x2 + 0.006, -0.06], [x2 + 0.006, 0.025]); t.chiusa(0.25, [x2 - 0.0085, -0.05], [x2 - 0.0105, -0.075], [x2 + 0.0105, -0.075], [x2 + 0.0085, -0.05]); t.chiusa(0.35, [x2 - 0.012, 0.003], [x2 + 0.012, 0.003], [x2 + 0.012, 0.014], [x2 - 0.012, 0.014]);
  // chiodo sparato
  nuniLamiera(t, [x3 - 0.05, 0.08], [x3 - 0.05, 0.001], [x3 + 0.05, 0.001], [x3 + 0.05, 0.08]); t.pieno([x3 - 0.0018, 0.002], [x3 + 0.0018, 0.002], [x3 + 0.0018, -0.026], [x3, -0.032], [x3 - 0.0018, -0.026]); t.pieno([x3 - 0.007, 0.002], [x3 + 0.007, 0.002], [x3 + 0.007, 0.006], [x3 - 0.007, 0.006]);
  // base di pilastro rialzata
  t.taglio([x4 - 0.06, alto], [x4 + 0.06, alto]); t.rett('LEGNO-LUNGO', x4 - 0.06, 0.07, x4 + 0.06, alto, 90); t.chiusa(0.35, [x4 - 0.066, 0.14], [x4 - 0.066, 0.064], [x4 - 0.045, 0.064], [x4 - 0.045, 0.005], [x4 - 0.06, 0.005], [x4 - 0.06, 0], [x4 + 0.06, 0], [x4 + 0.06, 0.005], [x4 + 0.045, 0.005], [x4 + 0.045, 0.064], [x4 + 0.066, 0.064], [x4 + 0.066, 0.14], [x4 + 0.06, 0.14], [x4 + 0.06, 0.07], [x4 - 0.06, 0.07], [x4 - 0.06, 0.14]);
  nuniVite(t, [x4, 0.005], [x4, -0.12], 0.012); nuniVite(t, [x4 - 0.066, 0.11], [x4 + 0.066, 0.11], 0.008, { dado: true });
  t.nota('sx', 'Banchina di legno con barra nel getto', [x1 - 0.05, 0.03]); t.nota('sx', ['Barra piegata, messa', 'prima del getto'], [x1 - 0.03, -0.197]); t.nota('sx', ['Tassello a espansione,', 'in un foro fatto dopo'], [x2 - 0.004, -0.07]);
  t.nota('dx', ['Pilastro rialzato dall\'acqua,', 'con tassello lungo'], [x4 + 0.05, 0.03]); t.nota('dx', ['Chiodo sparato: solo per', 'profili leggeri'], [x3 + 0.0015, -0.02]);
  return t.fine();
}
// nuniPiastre(l, nascosta): una trave lamellare sul suo pilastro, di fianco e in sezione. Piastre ai due lati con bulloni, o dentro il legno con spinotti
function nuniPiastre(l, nascosta) {
  const t = naltTavola(l), h = 0.3, b = 0.14, xv = -0.26, xs = 0.24, L = 0.26, giu = -0.34, p = 0.006;
  const v = t.con(([x, y]) => [x + xv, y]), q = t.con(([x, y]) => [x + xs, y]);
  v.taglio([-L, 0], [-L, h]); v.taglio([L, 0], [L, h]); v.taglio([-b / 2, giu], [b / 2, giu]); q.taglio([-b / 2, giu], [b / 2, giu]);
  v.rett('LAMELLARE', -L, 0, L, h, 0); v.rett('LAMELLARE', -b / 2, giu, b / 2, 0, 90);
  const T = [[-0.15, 0.03], [-0.15, 0.17], [0.15, 0.17], [0.15, 0.03], [0.05, 0.03], [0.05, -0.19], [-0.05, -0.19], [-0.05, 0.03]], fori = nascosta ? [-0.13, -0.08, -0.03, 0.03, 0.08, 0.13].flatMap(x => [0.055, 0.1, 0.145].map(y => [x, y])).concat([-0.032, 0, 0.032].flatMap(x => [-0.06, -0.105, -0.15].map(y => [x, y]))) : [[-0.11, 0.1], [0, 0.1], [0.11, 0.1], [0, -0.06], [0, -0.14]];
  if (nascosta) nuniNascosta(v, ...T, T[0]); else v.chiusa(0.35, ...T);
  for (const c of fori) { v.tondo(c, nascosta ? 0.004 : 0.011, { penna: 0.25 }); if (!nascosta && l <= 10) v.segni.push({ tipo: 'polilinea', chiusa: true, punti: libCurva(c[0] + xv, c[1], 0.014, 0.014, 0, 300, 5), penna: DET_PENNE.vista }); }
  // sezione sull'asse del pilastro
  if (nascosta) {
    const d = 0.022, s = 0.005, z = b / 2; for (const [f, a, g] of [[h, 0.172, 0], [giu, -0.192, 90]]) q.pezzo('LAMELLARE', [[-z, 0], [-d - s, 0], [-d - s, a], [-d, a], [-d, 0], [d, 0], [d, a], [d + s, a], [d + s, 0], [z, 0], [z, f], [-z, f]], g);
    for (const k of [-1, 1]) { q.pezzo('ACCIAIO', [[k * d, -0.19], [k * (d + s), -0.19], [k * (d + s), 0.17], [k * d, 0.17]], 90); }
    for (const y of [0.055, 0.1, 0.145, -0.06, -0.105, -0.15]) q.chiusa(0.25, [-z + 0.012, y - 0.004], [z - 0.012, y - 0.004], [z - 0.012, y + 0.004], [-z + 0.012, y + 0.004]);
    t.nota('dx', ['Spinotti che attraversano legno e piastre:', 'i fori si tappano'], [xs + z - 0.014, 0.1]); t.nota('dx', ['Piastre di 5 mm in tagli fatti a macchina:', 'protette e non in vista'], [xs + d + 0.003, -0.08]);
  } else {
    q.rett('LAMELLARE', -b / 2, 0, b / 2, h, 0); q.rett('LAMELLARE', -b / 2, giu, b / 2, 0, 90);
    for (const k of [-1, 1]) q.pezzo('ACCIAIO', [[k * b / 2, -0.19], [k * (b / 2 + p), -0.19], [k * (b / 2 + p), 0.17], [k * b / 2, 0.17]], 90);
    for (const y of [0.1, -0.06, -0.14]) nuniVite(q, [-b / 2 - p, y], [b / 2 + p, y], 0.014, { dado: true });
    t.nota('dx', 'Piastre di acciaio sui due lati', [xs + b / 2 + p / 2, 0.02]); t.nota('dx', 'Bulloni passanti con rondelle', [xs + b / 2 + p + 0.006, -0.06]);
  }
  t.nota('sx', 'Trave di legno lamellare', [xv - 0.2, 0.24]); t.nota('sx', nascosta ? 'Piastra dentro il legno' : 'Piastra a T', [xv - 0.145, 0.06]); t.nota('sx', 'Pilastro', [xv - 0.06, -0.26]);
  v.scritta('Di fianco', [0, h + detMm(6, l)]); q.scritta('In sezione', [0, h + detMm(6, l)]);
  return t.fine();
}
// travetti di legno appesi a una trave di acciaio con scarpe di lamiera
function nuniScarpe(l) {
  const t = naltTavola(l), H = 0.24, b = 0.12, L = 0.46, lt = 0.045, ht = 0.2, e = 0.02, g = 0.012;
  t.taglio([-L, e], [-L, -ht]); t.taglio([L, e], [L, -ht]);
  t.rett('MULTISTRATO', -L, 0, L, e, 0); t.rett('LEGNO-TESTA', -b / 2, -lt, b / 2, 0); nuniProfilato(t, 0, -lt, H, b, { tw: 0.0065, tf: 0.0098 });
  for (const v of [-1, 1]) {
    const q = t.con(([x, y]) => [v * x, y]), x0 = b / 2 + g;
    q.rett('LEGNO-LUNGO', x0, -ht, L, 0, 0);
    nuniLamiera(q, [0.015, 0.0005], [x0 - 0.002, 0.0005], [x0 - 0.002, -ht - 0.0015], [x0 + 0.06, -ht - 0.0015]); q.vista([x0 + 0.06, -ht], [x0 + 0.045, -0.05], [x0, -0.03]);
    for (const y of [-0.08, -0.12, -0.16]) q.tondo([x0 + 0.025, y], 0.002, { pieno: true });
    nuniVite(q, [b / 2 - 0.022, -0.008], [b / 2 - 0.022, -lt - 0.012], 0.01, { dado: true });
  }
  t.nota('sx', 'Pannello del solaio', [-0.36, e / 2]); t.nota('sx', ['Listello imbullonato all\'ala:', 'vi si inchiodano le scarpe'], [-0.02, -lt / 2]); t.nota('sx', 'Trave di acciaio', [-0.003, -lt - 0.16]);
  t.nota('dx', 'Travetto di legno', [0.3, -0.07]); t.nota('dx', ['Scarpa di lamiera: gira sul listello', 'e regge il travetto da sotto'], [b / 2 + g + 0.04, -ht - 0.001]);
  return t.fine();
}
// base di pilastro che si regola: foro largo, rondella grande, appoggio rialzato
function nuniBasePilastro(l) {
  const t = naltTavola(l), a = 0.06, L = 0.2, h = 0.24, alto = 0.32, y1 = 0.06, e = 0.005;
  t.taglio([-a, alto], [a, alto]); t.taglio([-L, -h], [L, -h]); t.pezzo('CLS-ARMATO', [[-L, -h], [L, -h], [L, -0.01], [L - 0.02, 0], [-L + 0.02, 0], [-L, -0.01]]);
  t.rett('LEGNO-LUNGO', -a, y1 + e, a, alto, 90);
  t.pezzo('ACCIAIO', [[-a - e, 0.17], [-a - e, 0], [-0.016, 0], [-0.016, e], [-a, e], [-a, 0.17]], 90); t.pezzo('ACCIAIO', [[a + e, 0.17], [a + e, 0], [0.022, 0], [0.022, e], [a, e], [a, 0.17]], 90);
  t.pezzo('ACCIAIO', [[-a, y1 - 0.018], [-a + e, y1 - 0.018], [-a + e, y1], [a - e, y1], [a - e, y1 - 0.018], [a, y1 - 0.018], [a, y1 + e], [-a, y1 + e]]);
  nuniVite(t, [0, 0.034], [0, -0.17], 0.014, { testa: false }); t.pieno([-0.036, e], [0.04, e], [0.04, e + 0.004], [-0.036, e + 0.004]); t.chiusa(0.35, [-0.0125, e + 0.004], [0.0125, e + 0.004], [0.0125, e + 0.016], [-0.0125, e + 0.016]); t.chiusa(0.35, [-0.014, -0.17], [0.014, -0.17], [0.014, -0.18], [-0.014, -0.18]);
  for (const y of [0.1, 0.145]) for (const v of [-1, 1]) nuniVite(t, [v * (a + e), y], [v * 0.012, y], 0.006);
  t.nota('sx', ['Piega che regge il pilastro', 'staccato dall\'acqua'], [-a + 0.02, y1 + e / 2]); t.nota('sx', 'Staffa di acciaio zincato', [-a - e / 2, 0.02]); t.nota('sx', 'Barra di ancoraggio nel getto', [-0.005, -0.1]);
  t.nota('dx', 'Viti laterali', [a + e + 0.002, 0.145]); t.nota('dx', ['Foro più largo della barra e rondella grande:', 'il pilastro si sposta fino al posto giusto'], [0.038, e + 0.002]);
  return t.fine();
}
// nuniFuoco(l, n, modo): una struttura di acciaio protetta: 'lastre' o 'intonaco' per una trave, 'getto' per un pilastro in pianta
function nuniFuoco(l, n, modo) {
  const t = naltTavola(l);
  if (modo === 'getto') {
    const b = 0.2, h = 0.2, e = 0.06, z = b / 2 + e, c = 0.02, prof = [[-b / 2, h / 2], [b / 2, h / 2], [b / 2, h / 2 - 0.015], [0.0045, h / 2 - 0.015], [0.0045, 0.015 - h / 2], [b / 2, 0.015 - h / 2], [b / 2, -h / 2], [-b / 2, -h / 2], [-b / 2, 0.015 - h / 2], [-0.0045, 0.015 - h / 2], [-0.0045, h / 2 - 0.015], [-b / 2, h / 2 - 0.015]];
    t.metti(detPezzo('CLS-ARMATO', [[-z + c, -z], [z - c, -z], [z, -z + c], [z, z - c], [z - c, z], [-z + c, z], [-z, z - c], [-z, -z + c]], { isole: [{ punti: prof }] }), detPezzo('ACCIAIO', prof));
    const s = z - 0.025; t.chiusa(0.25, ...libCurva(s - 0.02, s - 0.02, 0.02, 0.02, 0, 90, 3), ...libCurva(-s + 0.02, s - 0.02, 0.02, 0.02, 90, 180, 3), ...libCurva(-s + 0.02, -s + 0.02, 0.02, 0.02, 180, 270, 3), ...libCurva(s - 0.02, -s + 0.02, 0.02, 0.02, 270, 360, 3));
    for (const x of [-1, 1]) for (const y of [-1, 1]) t.tondo([x * (s - 0.014), y * (s - 0.014)], 0.007, { pieno: true });
    t.nota('sx', 'Pilastro di acciaio', [0, 0.02]); t.nota('sx', 'Spigoli smussati', [-z + c / 2, z - c / 2]); t.nota('dx', ['Getto tutto intorno, con uno spessore', 'che dipende dalla resistenza richiesta'], [z - 0.012, 0.05]); t.nota('dx', 'Staffe e ferri che tengono il getto', [s, -0.06]);
    return t.fine();
  }
  const p = detPosti(n.solaio.strati), L = 0.34, H = 0.3, b = 0.15, tf = 0.0107, tw = 0.0071, yb = -p.find(s => s.materiale === 'CLS-ARMATO').a;
  t.taglio([-L, 0], [-L, yb]); t.taglio([L, 0], [L, yb]); nuniSoletta(t, p, L);
  if (modo === 'intonaco') {
    const e = 0.03, B = b / 2 + e, W = tw / 2 + e, lato = [[B, 0], [B, -tf - e], [W + 0.01, -tf - e - 0.006], [W, -tf - e - 0.016], [W, -H + tf + e + 0.016], [W + 0.01, -H + tf + e + 0.006], [B, -H + tf + e], [B, -H - e]], giu = ([x, y]) => [x, yb + y];
    const prof = [[b / 2, 0], [b / 2, -tf], [tw / 2, -tf], [tw / 2, tf - H], [b / 2, tf - H], [b / 2, -H]], anello = [...lato, ...lato.slice().reverse().map(([x, y]) => [-x, y])].map(giu), dentro = [...prof, ...prof.slice().reverse().map(([x, y]) => [-x, y])].map(giu);
    t.metti(detPezzo('INTONACO', anello, { isole: [{ punti: dentro }] }));
    t.nota('sx', ['Intonaco isolante spruzzato', 'sul contorno della trave'], [-W + 0.012, yb - 0.17]); t.nota('dx', 'Arriva fin sotto la lamiera', [B - 0.01, yb - 0.008]);
  } else {
    const g = 0.03, x = b / 2 + g, d = 0.0125, yf = yb - H - g, mat = 'CARTONGESSO';
    for (const v of [-1, 1]) {
      const q = t.con(([a, c]) => [v * a, c]);
      q.rett(mat, x, yf, x + d, yb, 90); q.rett(mat, x + d, yf - 2 * d, x + 2 * d, yb, 90);
      nuniLamiera(q, [x - 0.025, yb - 0.001], [x - 0.001, yb - 0.001], [x - 0.001, yb - 0.026]); nuniLamiera(q, [x - 0.028, yf + 0.001], [x - 0.001, yf + 0.001], [x - 0.001, yf + 0.028]);
      q.pieno([x + 2 * d, yb - 0.006], [x + 2 * d, yb], [x + 2 * d + 0.006, yb]);
    }
    t.rett(mat, -x, yf - d, x, yf, 0); t.rett(mat, -x - d, yf - 2 * d, x + d, yf - d, 0);
    t.nota('sx', ['Due lastre resistenti al fuoco,', 'con i giunti sfalsati'], [-x - d * 1.5, yb - 0.2]); t.nota('sx', 'Profilo leggero che porta le lastre', [-x + 0.002, yf + 0.022]); t.nota('dx', ['Le onde della lamiera sopra le lastre', 'si chiudono con lana minerale'], [x + d, yb + 0.001]);
  }
  nuniProfilato(t, 0, yb, H, b, { tw, tf });
  t.nota('dx', 'Trave di acciaio', [0.003, yb - 0.12]);
  return t.fine({ asse: 'o', strati: n.solaio.strati, da: 0, verso: -1, lungo: 0.1, cima: 0.03 });
}
// parete doppia con gli scarichi, in pianta: due file di montanti lasciano libero il passaggio
function nuniCavedio(l, n) {
  const t = naltTavola(l, ([x, y]) => [x, -y]), p = detPosti(n.parete.strati), v = p.find(s => s.materiale === 'ARIA-TELAIO'), L = 0.44, s = detSpesso(p), c = (v.da + v.a) / 2, w = 0.05;
  t.taglio([-L, 0], [-L, s]); t.taglio([L, 0], [L, s]); for (const x of p) if (x !== v) t.rett(x.materiale, -L, x.da, L, x.a, 0);
  for (const x of [-0.3, 0.3]) for (const [y, k] of [[v.da, 1], [v.a, -1]]) nuniLamiera(t, [x + 0.04, y + k * 0.008], [x + 0.04, y + k * 0.0008], [x, y + k * 0.0008], [x, y + k * w], [x + 0.04, y + k * w], [x + 0.04, y + k * (w - 0.008)]);
  t.tondo([0, c], 0.055); t.tondo([0, c], 0.051, { penna: DET_PENNE.vista }); for (const x of [0.13, 0.19]) { t.tondo([x, c + 0.02], 0.02, { penna: DET_PENNE.vista }); t.tondo([x, c + 0.02], 0.011); }
  t.nota('sx', ['Due file di montanti:', 'il rumore non passa da una all\'altra'], [-0.299, v.a - 0.02]); t.nota('sx', 'Scarico verticale', [-0.05, c - 0.012]); t.nota('dx', 'Adduzioni con la loro guaina', [0.19, c + 0.026]);
  return t.fine({ asse: 'o', strati: n.parete.strati, da: 0, verso: -1, lungo: L - 0.2, cima: 0.03 });
}
// lastra di pietra su un angolare con spina; un foglio isolante separa metalli diversi
function nuniPietra(l, n) {
  const t = naltTavola(l), m = naltMuro(n.parete.strati), { iso, porta } = m, d = m.est[0], h = 0.26, g = 0.01, xp = porta.da, e = 0.006, cx = d.a / 2;
  t.taglio([0, h], [m.s, h]); t.taglio([0, -h], [m.s, -h]);
  t.inpiedi([...m.est.slice(1), iso, ...m.mezzo, porta, ...m.int], -h, h); t.rett(d.materiale, 0, g / 2, d.a, h, 90); t.rett(d.materiale, 0, -h, d.a, -g / 2, 90);
  t.pieno([xp - 0.003, -0.035], [xp, -0.035], [xp, 0.1], [xp - 0.003, 0.1]);
  t.pezzo('ACCIAIO', [[xp - 0.003, -0.03], [xp - 0.003 - e, -0.03], [xp - 0.003 - e, -e / 2], [cx - 0.009, -e / 2], [cx - 0.009, e / 2], [xp - 0.003 - e, e / 2], [xp - 0.003 - e, 0.095], [xp - 0.003, 0.095]]);
  nuniVite(t, [xp - 0.003 - e, 0.06], [xp + 0.09, 0.06], 0.012); t.pieno([cx - 0.0025, -0.028], [cx + 0.0025, -0.028], [cx + 0.0025, 0.028], [cx - 0.0025, 0.028]);
  t.nota('sx', ['Spina nel foro di tutte', 'e due le lastre'], [cx, 0.022]); t.nota('sx', 'Giunto aperto', [0.003, 0]); t.nota('sx', 'Lastra di pietra', [d.a * 0.4, 0.18]);
  t.nota('dx', ['Foglio di plastica fra angolare e muro:', 'niente corrosione fra metalli diversi'], [xp - 0.0015, 0.085]); t.nota('dx', 'Angolare di acciaio inossidabile', [xp - 0.05, 0.001]); t.nota('dx', 'Tassello con rondella isolante', [xp + 0.07, 0.06], true);
  return t.fine({ strati: n.parete.strati, lungo: -h + 0.07 });
}
// nuniPannelliTrave(l, buono): pannelli di facciata appesi al solaio: gli attacchi dietro la trave non si raggiungono, quelli sopra e sotto sì
function nuniPannelliTrave(l, buono) {
  const t = naltTavola(l), s = 0.12, H = 0.34, hs = 0.14, x0 = 0.05, xt = 0.2, L = 0.78, alto = 0.34, basso = -0.78, yg = buono ? -0.6 : -0.1;
  t.taglio([-s, alto], [0, alto]); t.taglio([-s, basso], [0, basso]); t.taglio([L, 0], [L, -hs]);
  t.rett('CLS-ARMATO', x0, -hs, L, 0); nuniProfilato(t, xt, -hs, H, 0.17, { tw: 0.0075, tf: 0.0115 });
  t.pezzo('CLS-ARMATO', [[-s, basso], [0, basso], [0, yg + 0.04], [-0.055, yg + 0.04], [-0.06, yg + 0.012], [-s, yg]], 90); t.pezzo('CLS-ARMATO', [[-s, alto], [-s, yg + 0.014], [-0.075, yg + 0.022], [-0.071, yg + 0.054], [0, yg + 0.054], [0, alto]], 90);
  nuniSigillo(t.con(([x, y]) => [y, yg + 0.047 + x]), 0.014, { prof: 0.008 });
  const e = 0.01;
  if (buono) {
    t.pezzo('ACCIAIO', [[0.002, 0.012], [0.12, 0.012], [0.12, 0.002], [0.002, 0.002]]); t.pezzo('ACCIAIO', [[0.002, 0.012], [0.012, 0.012], [0.012, 0.12], [0.002, 0.12]]);
    nuniVite(t, [0.085, 0.012], [0.085, -0.08], 0.014); nuniVite(t, [0.012, 0.08], [-0.07, 0.08], 0.014);
    const yr = -hs - H - 0.17; t.pezzo('ACCIAIO', [[xt - 0.005, -hs - H], [xt + 0.005, -hs - H], [xt + 0.005, yr - 0.03], [xt - 0.005, yr - 0.03]], 90); t.chiusa(0.35, [xt + 0.005, yr + 0.02], [xt + 0.005, yr - 0.005], [0.62, -hs - 0.012], [0.62, -hs], [0.585, -hs]);
    nuniVite(t, [xt + 0.014, yr], [-0.06, yr], 0.012, { testa: true }); t.chiusa(0.25, [xt - 0.005, yr - 0.011], [xt - 0.014, yr - 0.011], [xt - 0.014, yr + 0.011], [xt - 0.005, yr + 0.011]);
    t.nota('dx', ['Angolare sopra il solaio: si regola', 'e si stringe dall\'alto'], [0.1, 0.008]); t.nota('dx', 'Puntone contro la spinta del vento', [0.42, -hs - 0.17]); t.nota('dx', ['Tirante sotto la trave,', 'a portata di chiave'], [0.1, yr]); t.nota('sx', ['Giunto fra pannelli sotto la trave:', 'si sigilla anche da dentro'], [-0.004, yg + 0.047]);
  } else {
    t.pezzo('ACCIAIO', [[0.002, -0.115], [0.012, -0.115], [0.012, -0.03], [x0, -0.03], [x0, -0.02], [0.002, -0.02]].map(([x, y]) => [x, y - 0.1])); nuniVite(t, [0.012, -0.185], [-0.07, -0.185], 0.014); nuniNascosta(t, [x0, -0.122], [0.1, -0.122]);
    const yr = -hs - H * 0.62; nuniVite(t, [xt + 0.012, yr], [-0.06, yr], 0.012); t.chiusa(0.25, [xt - 0.004, yr - 0.011], [xt - 0.014, yr - 0.011], [xt - 0.014, yr + 0.011], [xt - 0.004, yr + 0.011]);
    t.nota('dx', ['Attacco fra pannello e bordo del solaio:', 'la chiave non ci arriva'], [0.03, -0.125]); t.nota('dx', 'Bullone dietro l\'anima della trave', [0.1, yr]); t.nota('sx', ['Giunto coperto dal solaio:', 'da dentro non si sigilla'], [-0.004, yg + 0.047]);
  }
  t.nota('sx', 'Pannello prefabbricato', [-0.07, 0.25]); t.nota('dx', 'Trave di bordo', [xt + 0.07, -hs - H + 0.006]);
  return t.fine();
}
// telaio appeso al solaio che porta i mattoni sopra una finestra larga
function nuniFinestraLarga(l, n) {
  const t = naltTavola(l), p = detPosti(n.parete.strati), mat = p[0], k = p.findIndex(nodTelaio), v = p[k], f = detPosti(n.solaio.strati), s = detSpesso(p), c = f.find(x => x.materiale === 'CLS-ARMATO'), yb = -c.a, H = 0.3, xt = v.a + 0.15, L = s + 0.62, alto = 0.22, yf = yb - H - 0.42, xa = v.a - 0.008, e = 0.01;
  t.taglio([0, alto], [s, alto]); t.taglio([L, 0], [L, yb]); t.taglio([0, yf - 0.16], [s * 0.72, yf - 0.16]);
  t.inpiedi(p.slice(0, 1), yf, alto); t.metti(nodCorsi(l, 0, mat.a, yf, alto)); t.inpiedi(p.slice(1, k), yf + 0.02, alto); t.inpiedi(p.slice(k), -c.da, alto);
  t.metti(nodPiano(l, { primi: f.slice(0, f.indexOf(c)), porta: c, poi: [] }, s, L, { porta: [v.da, L] })); t.metti(detTaglio(libL(v.da, yb, v.da, -c.da))); nuniLamiera(t, [v.da, yb], [L, yb]);
  nuniProfilato(t, xt, yb, H, 0.15, { tw: 0.0071, tf: 0.0107 });
  // il telaio: montante, angolare di sostegno, diagonale
  t.pezzo('ACCIAIO', [[xa - e, yf - 0.002], [xa, yf - 0.002], [xa, yb], [xa - e, yb]], 90); t.chiusa(DET_PENNE.vista, [xa - 0.07, yf + 0.02], [xa - e, yf + 0.02], [xa - e, yb], [xa - 0.07, yb]);
  t.rett('ACCIAIO', 0.02, yf - e, xa, yf, 0);
  const A = [xt + 0.04, yb - H], B = [xa, yf + 0.05], u = detVerso(B, A), q = [-u[1] * 0.025, u[0] * 0.025]; t.chiusa(0.35, pMeno(B, q), pSomma(B, q), pSomma(A, q), pMeno(A, q)); for (const w of [B, A]) t.tondo(pSomma(w, pPer(pMeno(w === B ? A : B, w), 0.07)), 0.008);
  nuniLamiera(t, [v.da - 0.002, yf + 0.14], [v.da - 0.002, yf + 0.07], [mat.a, yf + 0.004], [-0.012, yf + 0.004], [-0.02, yf - 0.006]);
  // la finestra
  const xw = p[2].da; t.rett('LEGNO-TESTA', xw, yf - 0.08, xw + 0.07, yf - e - 0.006); nuniVetro(t, xw + 0.022, yf - 0.07, yf - 0.16);
  t.nota('sx', ['Scossalina con gocciolatoio', 'sotto il primo corso'], [-0.008, yf + 0.004]); t.nota('sx', 'Angolare che porta i mattoni', [0.05, yf - e / 2]); t.nota('sx', 'Finestra larga, senza appoggi in mezzo', [xw + 0.02, yf - 0.05]);
  t.nota('dx', ['Telaio appeso al solaio: fori asolati', 'per metterlo in quota, poi saldato'], [xa - e / 2, yb - 0.2]); t.nota('dx', 'Diagonale contro la rotazione', pPer(pSomma(A, B), 0.5)); t.nota('dx', 'Trave di bordo', [xt + 0.06, yb - H + 0.005]);
  return t.fine({ strati: n.parete.strati, lungo: alto - 0.06 });
}

// ---------- finiture ----------
// la mostrina sta qualche millimetro indietro dallo spigolo del telaio: la riga d'ombra nasconde i piccoli difetti
function nuniMostrina(l, n) {
  const t = naltTavola(l, ([x, y]) => [x, -y]), p = detPosti(n.parete.strati), s = detSpesso(p), L = 0.3, w = 0.035, g = 0.007, m = 0.014, lm = 0.07;
  t.taglio([L, 0], [L, s]); for (const x of p) t.rett(x.materiale, 0.012, x.da, L, x.a, 0);
  t.rett('PUR', 0, 0.006, 0.012, s - 0.006, 90); t.rett('LEGNO-TESTA', -w, -0.0005, 0, s + 0.0005, 90);
  for (const [y, v] of [[0, -1], [s, 1]]) { const a = y + v * 0.0005; t.pezzo('LEGNO-LUNGO', [[-w + g, a], [-w + g + lm, a], [-w + g + lm, a + v * m], [-w + g + 0.003, a + v * m], [-w + g, a + v * (m - 0.003)]], 0); }
  t.nota('sx', ['Arretrata di 7 mm dallo spigolo:', 'la riga d\'ombra nasconde i difetti'], [-w + g * 0.5, -0.001]); t.nota('sx', 'Telaio di legno', [-w * 0.7, s * 0.5]);
  t.nota('dx', 'Mostrina che copre il giunto', [0.03, -m * 0.6]); t.nota('dx', 'Giunto con il muro', [0.006, s * 0.72], true);
  return t.fine({ asse: 'o', strati: n.parete.strati, da: 0, verso: -1, lungo: 0.2, cima: 0.04 });
}
// battiscopa a filo della lastra: incastrato fra due piani che non sono mai perfetti, o con una riga d'ombra sopra e uno zoccolino sotto
function nuniBattiscopaFilo(l, n, giusto) {
  const t = naltTavola(l), p = detPosti(n.parete.strati), s = detSpesso(p), f = nodParti(n.solaio), su = -f.porta.da, dx = s + 0.3, alto = 0.26, lastra = p[p.length - 1], resto = p.slice(0, -1), hb = 0.08, yl = hb + (giusto ? 0.012 : 0.003), xi = lastra.da, yb = giusto ? 0.006 : 0.001;
  t.taglio([0, alto], [s, alto]); t.taglio([dx, 0], [dx, -f.s]); t.taglio([-0.03, su], [-0.03, -f.s]);
  t.stesi([f.porta, ...f.poi], [-0.03, dx]); t.metti(nodPiano(l, { primi: f.primi, porta: { ...f.porta, spessore: 0, a: f.porta.da, materiale: 'SEPARATORE' }, poi: [] }, s, dx));
  const v = resto.find(x => x.da === nodParti({ strati: resto }).porta.da);
  t.inpiedi(resto.filter(x => x !== v), su, alto); t.pezzo(v.materiale, [[v.da, su], [v.a - 0.03, su], [v.a - 0.03, yl + 0.045], [v.a, yl + 0.045], [v.a, alto], [v.da, alto]], 90); t.rett('LEGNO-TESTA', v.a - 0.03, su, v.a, yl + 0.045, 90); t.rett(lastra.materiale, xi, su, s, -0.012, 90);
  t.rett(lastra.materiale, xi, yl, s, alto, 90); nuniLamiera(t, [xi + 0.0005, yl + 0.03], [xi + 0.0005, yl], [s + 0.0005, yl], [s + 0.0005, yl + 0.012]);
  t.rett('LEGNO-LUNGO', xi, yb, s, hb, 90);
  if (giusto) { t.pezzo('LEGNO-TESTA', [[s, 0.0005], [s + 0.012, 0.0005], [s + 0.011, 0.008], [s, 0.018]]); t.nota('dx', ['Scuretto di 12 mm: nasconde una', 'fessura che non è mai uguale'], [s - 0.004, hb + 0.006]); t.nota('dx', ['Zoccolino flessibile: segue', 'le onde del pavimento'], [s + 0.008, 0.007]); }
  else { t.nota('dx', ['Fessura sottile fra lastra e battiscopa:', 'ogni difetto si vede'], [s - 0.002, hb + 0.0015]); t.nota('dx', ['Il battiscopa deve entrare giusto', 'fra due piani mai paralleli'], [s - 0.003, 0.003]); }
  t.nota('sx', 'Tassello di legno per inchiodare', [v.a - 0.02, yl + 0.02]); t.nota('dx', 'Battiscopa a filo della lastra', [s - 0.004, 0.045]); t.nota('sx', 'Profilo di bordo della lastra', [xi + 0.001, yl + 0.026]);
  return t.fine();
}
// nuniSpigolo(l, n, tipo): spigoli in pianta. vivo e smusso: calcestruzzo; intonaco: con il paraspigolo; mattoni: angolo acuto con pezzi speciali
function nuniSpigolo(l, n, tipo) {
  if (tipo === 'mattoni') {
    const t = naltTavola(l), s = 0.12, c = 0.055, L = 0.5, co = Math.cos(disRad(30)), si = 0.5, g = 0.01, out = (d, v) => [v * d * si, -d * co], inn = (d, v) => pSomma(out(d, v), [-v * s * co, -s * si]), a = 0.33;
    const fac = (d1, d2, v) => [out(d1, v), out(d2, v), inn(d2, v), inn(d1, v)];
    for (const v of [-1, 1]) { t.taglio(out(L, v), inn(L, v)); t.pezzo('MALTA', fac(a, a + g, v)); t.pezzo('MATTONI-PARAMENTO', fac(a + g, L, v)); }
    const k = c / co; t.pezzo('MATTONI-PARAMENTO', [out(k, -1), out(k, 1), out(a, 1), inn(a, 1), [0, -s / si], inn(a, -1), out(a, -1)]);
    nuniNascosta(t, out(k, -1), [0, 0], out(k, 1));
    t.nota('sx', ['Spigolo smussato: la punta acuta', 'si romperebbe'], [-0.012, -c]); t.nota('dx', ['Mattone speciale, sagomato per l\'angolo:', 'niente tagli e niente rientranze'], [0.05, -0.2]); t.nota('sx', 'Mattone normale', pPer(pSomma(out(L - 0.05, -1), inn(L - 0.05, -1)), 0.5));
    return t.fine();
  }
  const t = naltTavola(l), L = 0.26;
  if (tipo === 'intonaco') {
    const p = nodParti(n.parete), e = p.primi[0].spessore, r = 0.005;
    t.taglio([-L, 0], [-L, -L]); t.taglio([-L, -L], [0, -L]); t.pezzo(p.porta.materiale, [[-L, -L], [-e, -L], [-e, -e], [-L, -e]]);
    t.pezzo(p.primi[0].materiale, [[-L, -e], [-e, -e], [-e, -L], [0, -L], [0, -r], [-r, 0], [-L, 0]]);
    nuniLamiera(t, [-0.06, -e + 0.001], [-e - 0.002, -e + 0.001], [-r - 0.001, -r - 0.001], [-e + 0.001, -e - 0.002], [-e + 0.001, -0.06]); t.tondo([-r, -r], r, { pieno: true });
    t.nota('sx', ['Paraspigolo: dà lo spessore', 'e protegge l\'angolo'], [-r, -r]); t.nota('sx', 'Alette annegate nell\'intonaco', [-0.05, -e + 0.001]); t.nota('dx', 'Lo stesso spessore fino al bordo', [-e / 2, -0.11]);
    return t.fine();
  }
  const c = 0.022, vivo = tipo === 'vivo';
  t.taglio([-L, 0], [-L, -L]); t.taglio([-L, -L], [0, -L]);
  t.pezzo('CLS-ARMATO', [[-L, -L], [0, -L], ...(vivo ? [[0, -0.042], [-0.008, -0.036], [-0.006, -0.026], [-0.017, -0.019], [-0.021, -0.008], [-0.033, -0.009], [-0.038, 0]] : [[0, -c], [-c, 0]]), [-L, 0]]);
  t.vista([-L, -0.03], [-0.045, -0.03], [-0.03, -0.045], [-0.03, -L]); t.vista([-L, -0.038], [-0.05, -0.038], [-0.038, -0.05], [-0.038, -L]); t.tondo([-0.052, -0.052], 0.008, { pieno: true });
  if (vivo) { nuniNascosta(t, [0, -0.042], [0, 0], [-0.038, 0]); t.tondo([-0.05, -0.012], 0.0035); t.tondo([-0.013, -0.06], 0.003); t.nota('sx', ['Spigolo rotto togliendo il cassero:', 'la riparazione si vede sempre'], [-0.02, -0.01]); t.nota('dx', ['Il getto non riempie l\'angolo:', 'restano vuoti'], [-0.013, -0.06]); }
  else { t.chiusa(DET_PENNE.vista, [0.001, 0.001], [-c + 0.001, 0.001], [0.001, -c + 0.001]); t.nota('sx', 'Smusso di circa 2,00 cm', [-c / 2, -c / 2]); t.nota('dx', ['Listello triangolare messo', 'nell\'angolo del cassero'], [-0.003, -0.003]); }
  t.nota('dx', 'Calcestruzzo armato', [-0.1, -0.16]);
  return t.fine();
}
// vetro fisso in un incasso del getto: si vede solo il vetro
function nuniVetroIncassato(l) {
  const t = naltTavola(l, ([x, y]) => [x, -y]), s = 0.2, L = 0.24, V = 0.26, b = 0.035, yg = 0.05, e = 0.028, j = 0.01;
  t.taglio([L, 0], [L, s]); t.taglio([-V, yg], [-V, yg + e]);
  t.pezzo('CLS-ARMATO', [[0, 0], [L, 0], [L, s], [-b, s], [-b, yg + e + j], [0, yg + e + j]], 0);
  for (const y of [yg, yg + 0.022]) t.rett('VETRO', -V, y, -j, y + 0.006, 0);
  t.pieno([-j - 0.002, yg + 0.006], [-j - 0.012, yg + 0.006], [-j - 0.012, yg + 0.022], [-j - 0.002, yg + 0.022]); t.pieno([-b + 0.002, yg + e], [-b + 0.014, yg + e], [-b + 0.014, yg + e + j], [-b + 0.002, yg + e + j]);
  t.pieno([-j, yg + 0.001], [0, yg - 0.003], [0, yg + 0.008], [-j, yg + 0.006]); t.tondo([-j / 2, yg + 0.0125], 0.0045);
  t.vista([-V, s], [-b, s]);
  t.nota('sx', 'Vetro doppio, senza telaio in vista', [-0.16, yg + 0.003]); t.nota('sx', 'Nastro sigillante nascosto', [-b + 0.006, yg + e + j / 2]); t.nota('dx', 'Sigillante esterno su cordone', [-0.003, yg + 0.002]); t.nota('dx', ['Incasso lasciato nel getto: il cassero', 'deve essere molto preciso'], [0.002, 0.082]);
  t.scritta('Esterno', [-0.13, yg - detMm(6, l)]);
  return t.fine();
}
// parapetto di vetro: una piastra al bordo del solaio fa da fascia, da battuta per i piedi e da morsa per il vetro
function nuniParapettoVetro(l, n) {
  const t = naltTavola(l), f = nodParti(n.solaio), su = -f.porta.da, giu = -f.porta.a, L = 0.5, e = 0.012, xv = -0.055, g = 0.0215, y1 = 0.1, y2 = 0.38, m1 = 0.44, m2 = 0.62;
  t.taglio([L, 0], [L, -f.s]); t.taglio([xv, y2], [xv + g, y2]); t.taglio([xv, m1], [xv + g, m1]);
  t.metti(nodPiano(l, f, 0.004, L, { porta: [0, L] })); t.metti(detTaglio(libL(0, giu, 0, su)));
  t.pezzo('ACCIAIO', [[-e, -f.s - 0.02], [0, -f.s - 0.02], [0, y1], [-e, y1]], 90); t.pezzo('ACCIAIO', [[xv - 0.006 - e, -0.07], [-e, -0.07], [-e, -0.058], [xv - 0.006, -0.058], [xv - 0.006, y1], [xv - 0.006 - e, y1]]);
  t.rett('VETRO', xv, -0.046, xv + g * 0.47, y2, 90); t.rett('VETRO', xv + g * 0.53, -0.046, xv + g, y2, 90); t.rett('VETRO', xv, m1, xv + g * 0.47, m2, 90); t.rett('VETRO', xv + g * 0.53, m1, xv + g, m2, 90);
  t.pieno([xv, -0.058], [xv + g, -0.058], [xv + g, -0.046], [xv, -0.046]); for (const [a, b] of [[xv - 0.006, xv], [xv + g, -e]]) { t.pieno([a, y1 - 0.02], [b, y1 - 0.02], [b, y1 - 0.002], [a, y1 - 0.002]); t.pieno([a, -0.03], [b, -0.03], [b, -0.012], [a, -0.012]); }
  for (const y of [su - 0.06, giu + 0.05]) nuniVite(t, [-e, y], [0.13, y], 0.014);
  t.pezzo('ACCIAIO', [[xv - 0.014, m2 - 0.02], [xv - 0.011, m2 - 0.02], [xv - 0.011, m2 + 0.008], [xv + g + 0.011, m2 + 0.008], [xv + g + 0.011, m2 - 0.02], [xv + g + 0.014, m2 - 0.02], [xv + g + 0.014, m2 + 0.011], [xv - 0.014, m2 + 0.011]]); for (const [a, b] of [[xv - 0.011, xv], [xv + g, xv + g + 0.011]]) t.pieno([a, m2 - 0.016], [b, m2 - 0.016], [b, m2], [a, m2]);
  t.nota('sx', 'Corrimano che lega le lastre', [xv - 0.012, m2]); t.nota('sx', 'Vetro stratificato e temprato', [xv + 0.004, 0.27]); t.nota('sx', ['Morsa con strisce di gomma:', 'il vetro non tocca l\'acciaio'], [xv - 0.003, y1 - 0.011]); t.nota('sx', 'Tassello di appoggio', [xv + 0.006, -0.052], true); t.nota('sx', 'Piastra che fa anche da fascia', [-e / 2, giu + 0.01]);
  t.nota('dx', 'Ancoraggi nel bordo del solaio', [0.1, giu + 0.05]);
  return t.fine({ asse: 'o', strati: n.solaio.strati, da: 0, verso: -1, lungo: 0.25, cima: 0.05 });
}

const LIB_NODI_UNIONI = [
  // acqua
  nuniNodo('NODO-SCOSSALINA-FESSURA', 'Scossalina in una fessura del getto', [0.72, 0.62], { parete: 'M-CLS-CAPPOTTO', tetto: 'C-PIANO-CALDO' }, (l, n) => nuniScossalina(l, n, false), [13, 27], 'risvolto guaina parapetto tetto piano faldale', { serve: { parete: 'getto fuori', tetto: 'piano caldo' } }),
  nuniNodo('NODO-SCOSSALINA-PROFILO', 'Scossalina con profilo applicato al muro', [0.72, 0.62], { parete: 'M-CLS-CAPPOTTO', tetto: 'C-PIANO-CALDO' }, (l, n) => nuniScossalina(l, n, true), 13, 'risvolto guaina parapetto tetto piano faldale', { serve: { parete: 'muratura fuori', tetto: 'piano caldo' } }),
  nuniNodo('NODO-COLMO-LAMIERA', 'Colmo ventilato di lamiera aggraffata', [1.16, 0.6], { tetto: 'C-LAMIERA-VENTILATO' }, nuniColmoLamiera, 14, 'tetto inclinato zinco rame doppia aggraffatura ventilazione', { serve: { tetto: 'lamiera isolante aria' } }),
  nuniNodo('NODO-FACCIATA-SCARICO', 'Fori di scarico nella facciata continua', [0.2, 0.4], {}, nuniTraverso, [20, 55], 'traverso drenaggio vetro alluminio taglio termico pressore'),
  nuniNodo('NODO-PANNELLI-DIRITTO', 'Giunto fra pannelli dritto, da evitare', [0.12, 0.48], {}, l => nuniPannelli(l, 'diritto'), 28, 'prefabbricato facciata pioggia giunto orizzontale'),
  nuniNodo('NODO-PANNELLI-LABIRINTO', 'Giunto fra pannelli a labirinto, corretto', [0.12, 0.48], {}, l => nuniPannelli(l, 'labirinto'), ['26', '28', '30'], 'prefabbricato facciata pioggia pressione capillarita giunto orizzontale'),
  nuniNodo('NODO-PANNELLI-SIGILLO-FUORI', 'Sigillante solo all\'esterno, da evitare', [0.12, 0.48], {}, l => nuniPannelli(l, 'fuori'), 30, 'prefabbricato facciata pioggia pressione giunto orizzontale pannelli'),
  nuniNodo('NODO-PANNELLI-GOLA', 'Giunto verticale che ferma la risalita', [0.4, 0.1], {}, l => nuniPannelliPianta(l, false), 26, 'capillarita prefabbricato facciata pannelli pianta', { nota: 'Sezione orizzontale, con l\'esterno in alto; gola di almeno 6 mm dalla fonte, il resto misure indicative' }),
  nuniNodo('NODO-PANNELLI-LINGUETTA', 'Giunto verticale con linguetta', [0.4, 0.1], {}, l => nuniPannelliPianta(l, true), 28, 'labirinto prefabbricato facciata pannelli pianta', NUNI_PIANTA),
  nuniNodo('NODO-VENTILATA-CAMERE', 'Parete ventilata a pressione compensata', [0.4, 0.68], { parete: 'M-VENTILATA-LASTRE' }, nuniCamere, ['29', '31'], 'facciata ventilata schermo pioggia divisorio camera', { serve: { parete: 'muro ventilata' } }),
  nuniNodo('NODO-GUARNIZIONE-DENTRO', 'Guarnizione dal lato interno, corretto', [0.33, 0.4], {}, l => nuniBattuta(l, true), [26, 31], 'finestra legno davanzale battuta pressione capillarita'),
  nuniNodo('NODO-GUARNIZIONE-FUORI', 'Guarnizione dal lato esterno, da evitare', [0.33, 0.4], {}, l => nuniBattuta(l, false), 31, 'finestra legno davanzale battuta pressione'),
  // giunti sigillati
  nuniNodo('NODO-SIGILLO-GIUSTO', 'Giunto sigillato, proporzioni corrette', [0.44, 0.08], {}, l => nuniSigilli(l, { note: [['sx', ['Sigillante profondo la metà', 'della larghezza, a clessidra'], 0, -0.5, -0.009], ['sx', 'Cordone di fondo, compresso', 0, -0.3, -0.034], ['dx', ['Aperto si assottiglia al centro', 'e resta attaccato ai bordi'], 1, 0.4, -0.011]] }), 36, 'sigillatura silicone cordone larghezza profondita dilatazione'),
  nuniNodo('NODO-SIGILLO-STRETTO', 'Giunto sigillato stretto, da evitare', [0.44, 0.08], {}, l => nuniSigilli(l, { w: 0.01, W: 0.024, prof: 0.008, rotto: 'mezzo', note: [['sx', ['Giunto troppo stretto per', 'il movimento che lo aspetta'], 0, -0.4, -0.004], ['dx', 'Il sigillante si strappa', 1, 0.75, -0.004]] }), 36, 'sigillatura silicone cordone larghezza dilatazione'),
  nuniNodo('NODO-SIGILLO-PROFONDO', 'Sigillante troppo profondo, da evitare', [0.44, 0.08], {}, l => nuniSigilli(l, { prof: 0.045, rotto: 'fianco', note: [['sx', ['Più profondo che largo:', 'non si allunga'], 0, -0.4, -0.025], ['dx', 'Si stacca dal bordo', 1, 0.87, -0.022]] }), 36, 'sigillatura silicone cordone profondita dilatazione'),
  nuniNodo('NODO-SIGILLO-TRE-LATI-NASTRO', 'Giunto a tre lati con nastro, corretto', [0.44, 0.08], {}, l => nuniSigilli(l, { prof: 0.016, fondo: 'nastro', note: [['sx', ['Nastro antiaderente sul fondo:', 'il sigillante non vi si attacca'], 0, -0.5, -0.017], ['dx', 'Si allunga su tutta la larghezza', 1, 0.4, -0.006]] }), 37, 'sigillatura silicone fondo dilatazione'),
  nuniNodo('NODO-SIGILLO-TRE-LATI', 'Giunto a tre lati senza nastro, da evitare', [0.44, 0.08], {}, l => nuniSigilli(l, { prof: 0.016, rotto: 'cuneo', fondo: 'nudo', note: [['sx', 'Sigillante attaccato anche al fondo', 0, -0.5, -0.015], ['dx', 'Si apre uno strappo sul fondo', 1, 0.05, -0.011]] }), 37, 'sigillatura silicone fondo dilatazione'),
  nuniNodo('NODO-SIGILLO-DOPPIO', 'Doppio giunto sigillato con camera', [0.32, 0.16], {}, nuniSigilloDoppio, 38, 'sigillatura silicone pannelli drenaggio pianta', { nota: 'Sezione orizzontale, con l\'esterno in alto; larghezza minima del giunto dalla fonte, il resto misure indicative' }),
  nuniNodo('NODO-NASTRO-GETTO', 'Nastro di tenuta nel giunto del getto', [0.6, 0.37], { muro: 'M-CANTINA' }, nuniNastroGetto, 40, 'waterstop calcestruzzo interrato dilatazione pianta', { serve: { muro: 'controterra getto grosso' }, nota: 'Sezione orizzontale, con il terreno in alto; armature solo accennate, ' + NALT_INDICATIVE }),
  // aria, calore, suono
  nuniNodo('NODO-TENUTA-ARIA-LEGNO', 'Tenuta all\'aria su telaio di legno', [0.6, 1.1], { parete: 'M-LEGNO-TELAIO', solaio: 'S-LEGNO-TRAVETTI' }, nuniAriaLegno, 46, 'telo antivento nastro solaio interpiano', { serve: { parete: 'telaio telo leggero', solaio: 'telaio finito alto' } }),
  nuniNodo('NODO-TENUTA-ARIA-MURATURA', 'Tenuta all\'aria su muratura, al solaio', [0.85, 1], { parete: 'M-DOPPIO-ARIA', solaio: 'S-SOLETTA-GALLEGGIANTE' }, nuniAriaMuratura, 46, 'guaina cassavuota giunto sotto solaio tamponamento', { serve: { parete: 'paramento', solaio: 'soletta finito alto' } }),
  nuniNodo('NODO-ISOLANTE-CONTINUO', 'Isolante continuo sui montanti di legno', [0.84, 0.23], { parete: 'M-TELAIO-PANNELLO-FUORI' }, (l, n) => nuniMontanti(l, n, { note: (t, p, xs) => { t.nota('sx', ['Pannello continuo: passa', 'davanti ai montanti'], [-0.12, nodMezzo(p.primi.find(nosIsola))]); t.nota('sx', 'Montante di legno', [xs[0], nodMezzo(p.porta)]); } }), 55, 'ponte termico telaio legno pianta', { serve: { parete: 'telaio continuo' }, ...NUNI_PIANTA }),
  nuniNodo('NODO-MONTANTI-ISOLATI', 'Montanti con taglio termico, corretto', [0.84, 0.31], { parete: 'M-ACCIAIO-TAGLIO-TERMICO' }, (l, n) => nuniMontanti(l, n, { acciaio: true, note: (t, p, xs) => { t.nota('sx', ['Isolante continuo fuori dai', 'montanti: il calore si ferma qui'], [-0.1, nodMezzo(p.primi.find(nosIsola))]); t.nota('sx', 'Montante di acciaio', [xs[0] + 0.001, nodMezzo(p.porta)]); } }), [54, 55], 'ponte termico acciaio leggero pianta', { serve: { parete: 'telaio continuo' }, ...NUNI_PIANTA }),
  nuniNodo('NODO-MONTANTI-NUDI', 'Montanti senza taglio termico, da evitare', [0.84, 0.26], { parete: 'M-ACCIAIO-LEGGERO' }, (l, n) => nuniMontanti(l, n, { acciaio: true, note: (t, p, xs) => { const x = xs[0] + 0.012; nuniFreccia(t, [x, p.s + 0.05], [x, p.porta.a], [x, p.porta.da - 0.035]); t.nota('sx', ['L\'acciaio attraversa l\'isolante', 'e porta fuori il calore'], [xs[0] + 0.001, nodMezzo(p.porta)]); t.nota('sx', 'Lastra interna fredda davanti al montante', [xs[0] + 0.03, p.s - 0.004]); } }), 54, 'ponte termico acciaio leggero pianta condensa', { serve: { parete: 'telaio isolante nudo' }, ...NUNI_PIANTA }),
  nuniNodo('NODO-TUBI-LATO-CALDO', 'Tubi nella parete esterna, dal lato caldo', [0.84, 0.23], { parete: 'M-TELAIO-PANNELLO-FUORI' }, (l, n) => nuniMontanti(l, n, { tubi: true, note: (t, p) => { t.nota('sx', ['Tubi dell\'acqua contro la lastra interna,', 'con la loro guaina'], [-0.07, p.porta.a - 0.03]); t.nota('sx', nosDi('L\'isolante sta tutto verso l\'esterno', p.porta, 'isolanti'), [-0.14, p.porta.da + 0.045]); } }), 122, 'impianti idrico gelo montanti pianta', { serve: { parete: 'telaio isolante alto' }, ...NUNI_PIANTA }),
  nuniNodo('NODO-TAGLIO-TERMICO', 'Taglio termico in un profilo di alluminio', [0.34, 0.17], {}, nuniTaglioAlluminio, 55, 'serramento infisso telaio condensa poliammide'),
  nuniNodo('NODO-PORTA-ACUSTICA', 'Porta acustica, testa e soglia', [0.45, 0.87], { parete: 'T-BLOCCHI-15' }, nuniPortaAcustica, 82, 'guarnizione ghigliottina isolamento rumore', { serve: { parete: 'largo' } }),
  nuniNodo('NODO-CALPESTIO-RIGIDO', 'Finitura rigida su strisce elastiche', [0.76, 0.55], { parete: 'T-FORATI-12', solaio: 'S-LISTELLI-PARQUET' }, (l, n) => nuniCalpestio(l, n, false), 84, 'rumore acustica parquet listelli pavimento', { serve: { parete: '', solaio: 'soletta listelli' } }),
  nuniNodo('NODO-CALPESTIO-MORBIDO', 'Finitura morbida sulla soletta', [0.76, 0.55], { parete: 'T-FORATI-12', solaio: 'S-MASSETTO-SEPARATO' }, (l, n) => nuniCalpestio(l, n, true), 84, 'rumore acustica moquette tappeto pavimento calpestio', { serve: { parete: '', solaio: 'soletta resiliente' } }),
  nuniNodo('NODO-SOFFITTO-ACUSTICO', 'Soffitto acustico a doghe di legno', [0.84, 0.46], { solaio: 'S-SOLETTA-GALLEGGIANTE' }, nuniSoffittoAcustico, 87, 'fonoassorbente controsoffitto listelli riverbero', { serve: { solaio: '' } }),
  nuniNodo('NODO-SOPRAELEVATO', 'Pavimento sopraelevato', [1.44, 0.55], { solaio: 'S-MASSETTO-ADERENTE' }, nuniSopraelevato, 126, 'galleggiante uffici impianti colonnine plenum cavi', { serve: { solaio: 'soletta grezzo' }, nota: 'Il rivestimento della soletta non si posa. Altezza del vano nell\'intervallo della fonte, da 75 a 460 mm' }),
  // giunti che si muovono
  nuniNodo('NODO-GIUNTO-INTONACO', 'Giunto di dilatazione nell\'intonaco', [0.56, 0.39], { parete: 'M-MONOSTRATO-LEGGERO' }, (l, n) => nuniGiunto(l, n, 'intonaco'), ['103', '108'], 'profilo soffietto pianta muratura', { serve: { parete: 'muro intonacato nudo solo' }, ...NUNI_PIANTA }),
  nuniNodo('NODO-GIUNTO-PARAMENTO', 'Giunto di dilatazione nel paramento', [0.72, 0.52], { parete: 'M-DOPPIO-ARIA' }, (l, n) => nuniGiunto(l, n, 'paramento'), 103, 'mattoni faccia a vista gomma sigillante pianta', { serve: { parete: 'paramento faccia' }, ...NUNI_PIANTA }),
  nuniNodo('NODO-GIUNTO-CAPPOTTO', 'Giunto di dilatazione nel cappotto', [0.56, 0.41], { parete: 'M-CAPPOTTO-LATERIZIO' }, (l, n) => nuniGiunto(l, n, 'cappotto'), 105, 'isolamento esterno sigillante pianta', { serve: { parete: 'cappotto' }, ...NUNI_PIANTA }),
  nuniNodo('NODO-SCURETTO-CAPPOTTO', 'Scuretto nel cappotto, corretto', [0.42, 0.4], { parete: 'M-CAPPOTTO-LATERIZIO' }, (l, n) => nuniScurettoCappotto(l, n, true), 108, 'bugnato fuga rete isolamento esterno', { serve: { parete: 'cappotto' }, nota: 'Isolante di almeno 19 mm dietro lo scuretto dalla fonte; il resto misure indicative' }),
  nuniNodo('NODO-SCURETTO-CAPPOTTO-FONDO', 'Scuretto troppo profondo, da evitare', [0.42, 0.4], { parete: 'M-CAPPOTTO-LATERIZIO' }, (l, n) => nuniScurettoCappotto(l, n, false), 108, 'bugnato fuga rete isolamento esterno cappotto crepa', { serve: { parete: 'cappotto' } }),
  nuniNodo('NODO-CONTROLLO-GETTO', 'Giunto di controllo nel muro di getto', [0.64, 0.3], { parete: 'M-CLS-ISOLATO-DENTRO' }, nuniControlloGetto, 107, 'calcestruzzo ritiro crepa scanalatura pianta', { serve: { parete: 'dentro alto' }, stato: 'verificare', nota: 'Sezione orizzontale, con l\'esterno in alto; armature solo accennate, ' + NALT_INDICATIVE }),
  nuniNodo('NODO-CONTROLLO-BLOCCHI', 'Giunto di controllo fra blocchi', [1, 0.15], { parete: 'T-BLOCCHI-15' }, nuniControlloBlocchi, 107, 'muratura calcestruzzo ritiro gomma pianta', { serve: { parete: 'monostrato alto' }, nota: 'Sezione orizzontale; ' + NALT_INDICATIVE }),
  nuniNodo('NODO-LAMIERA-LISTELLO', 'Lamiera a listelli, libera di dilatarsi', [0.6, 0.36], { tetto: 'C-LAMIERA-VENTILATO' }, nuniListelloLamiera, 105, 'tetto zinco rame aggraffatura dilatazione', { serve: { tetto: 'lamiera' } }),
  nuniNodo('NODO-DOGHE', 'Doghe di legno che scorrono', [0.23, 0.6], { parete: 'M-LEGNO-TELAIO' }, nuniDoghe, 109, 'rivestimento tavole sovrapposte ritiro chiodo', { serve: { parete: 'telaio tavole' } }),
  nuniNodo('NODO-TESTA-VETRINA', 'Testa di una vetrina con gioco', [0.33, 0.52], {}, nuniTestaVetrina, 110, 'facciata negozio solaio freccia guida telaio', { stato: 'verificare', nota: 'Gioco di 16 mm dalla fonte, da calcolare; il resto misure indicative' }),
  // strutture e fissaggi
  nuniNodo('NODO-FRANGISOLE-SBALZO', 'Frangisole a sbalzo dal solaio', [1.6, 1.1], { parete: 'M-CAPPOTTO-LATERIZIO', solaio: 'S-SOLETTA-GALLEGGIANTE' }, nuniFrangisole, 114, 'lamelle schermo sole brise soleil mensola', { serve: { parete: 'cappotto muratura', solaio: 'soletta finito grosso' }, ...NUNI_STRUTTURA }),
  nuniNodo('NODO-LAMIERA-PIOLI', 'Solaio in lamiera con pioli sulla trave', [0.84, 0.43], { solaio: 'S-ACCIAIO-LAMIERA' }, nuniPioli, 116, 'acciaio calcestruzzo collaborante connettori grecata', { serve: { solaio: 'greca alto' }, ...NUNI_STRUTTURA }),
  nuniNodo('NODO-ANCORAGGI-GETTO', 'Ancoraggi nel calcestruzzo', [1, 0.46], {}, nuniAncoraggi, 116, 'tassello tirafondo chiodo sparato barra bullone', NUNI_STRUTTURA),
  nuniNodo('NODO-LEGNO-PIASTRE', 'Trave e pilastro di legno con piastre', [0.84, 0.64], {}, l => nuniPiastre(l, false), 119, 'lamellare bulloni acciaio connessione', NUNI_STRUTTURA),
  nuniNodo('NODO-LEGNO-SPINOTTI', 'Trave e pilastro con piastre nascoste', [0.84, 0.64], {}, l => nuniPiastre(l, true), 119, 'legno lamellare spinotti acciaio connessione', { stato: 'verificare', nota: 'Schema senza dimensionamento; al massimo tre piastre da 5 mm secondo la fonte, il resto misure indicative' }),
  nuniNodo('NODO-LEGNO-SCARPE', 'Travetti su scarpe, contro una trave', [0.92, 0.31], {}, nuniScarpe, 117, 'legno acciaio solaio lamiera connessione staffa', NUNI_STRUTTURA),
  nuniNodo('NODO-LEGNO-BASE-PILASTRO', 'Base regolabile di un pilastro di legno', [0.4, 0.56], {}, nuniBasePilastro, 201, 'staffa ancoraggio plinto portico pergola', NUNI_STRUTTURA),
  nuniNodo('NODO-FUOCO-TRAVE-LASTRE', 'Trave di acciaio protetta con lastre', [0.68, 0.54], { solaio: 'S-ACCIAIO-LAMIERA' }, (l, n) => nuniFuoco(l, n, 'lastre'), 138, 'resistenza incendio cartongesso cassonetto', { serve: { solaio: 'greca alto' }, ...NUNI_STRUTTURA }),
  nuniNodo('NODO-FUOCO-TRAVE-INTONACO', 'Trave di acciaio con intonaco spruzzato', [0.68, 0.53], { solaio: 'S-ACCIAIO-LAMIERA' }, (l, n) => nuniFuoco(l, n, 'intonaco'), 138, 'resistenza incendio protezione fuoco', { serve: { solaio: 'greca alto' }, ...NUNI_STRUTTURA }),
  nuniNodo('NODO-FUOCO-PILASTRO-GETTO', 'Pilastro di acciaio protetto dal getto', [0.32, 0.32], {}, l => nuniFuoco(l, null, 'getto'), 138, 'resistenza incendio calcestruzzo fuoco pianta', { stato: 'verificare', nota: 'Sezione orizzontale. Schema senza dimensionamento; ' + NALT_INDICATIVE }),
  nuniNodo('NODO-PARETE-SCARICHI', 'Parete doppia per gli scarichi', [0.88, 0.2], { parete: 'T-IMPIANTI' }, nuniCavedio, [122, 123], 'cavedio impianti tubi montanti bagno pianta', { serve: { parete: 'scarichi' }, nota: 'Sezione orizzontale; ' + NALT_INDICATIVE }),
  nuniNodo('NODO-PIETRA-ANCORAGGIO', 'Ancoraggio di lastre di pietra', [0.4, 0.52], { parete: 'M-VENTILATA-PIETRA' }, nuniPietra, 160, 'facciata ventilata marmo spina angolare corrosione', { serve: { parete: 'muratura ventilata pietra' }, ...NUNI_STRUTTURA }),
  nuniNodo('NODO-PANNELLI-ATTACCO', 'Attacco dei pannelli a portata, corretto', [0.92, 1.12], {}, l => nuniPannelliTrave(l, true), 184, 'facciata prefabbricata solaio acciaio montaggio', NUNI_STRUTTURA),
  nuniNodo('NODO-PANNELLI-ATTACCO-NASCOSTO', 'Attacco dietro la trave, da evitare', [0.92, 1.12], {}, l => nuniPannelliTrave(l, false), 184, 'facciata prefabbricata solaio acciaio montaggio pannelli', NUNI_STRUTTURA),
  nuniNodo('NODO-PARAMENTO-FINESTRA-LARGA', 'Paramento sopra una finestra larga', [0.95, 1.3], { parete: 'M-ACCIAIO-TAGLIO-TERMICO', solaio: 'S-ACCIAIO-LAMIERA' }, nuniFinestraLarga, 203, 'mattoni angolare architrave telaio acciaio staffe', { serve: { parete: 'telaio faccia', solaio: 'greca alto finito' }, ...NUNI_STRUTTURA }),
  // finiture
  nuniNodo('NODO-MOSTRINA-OMBRA', 'Mostrina arretrata, con riga d\'ombra', [0.34, 0.13], { parete: 'T-FORATI-8' }, nuniMostrina, 204, 'scuretto telaio porta finestra coprifilo pianta', { serve: { parete: '' }, nota: 'Sezione orizzontale; ' + NALT_INDICATIVE }),
  nuniNodo('NODO-BATTISCOPA-FILO', 'Battiscopa a filo, corretto', [0.4, 0.62], { parete: 'T-LASTRE-LANA', solaio: 'S-SOLETTA-GALLEGGIANTE' }, (l, n) => nuniBattiscopaFilo(l, n, true), 222, 'zoccolino scuretto cartongesso incassato', { serve: { parete: 'telaio interna', solaio: 'finito' } }),
  nuniNodo('NODO-BATTISCOPA-FILO-INCASTRATO', 'Battiscopa a filo incastrato, da evitare', [0.4, 0.62], { parete: 'T-LASTRE-LANA', solaio: 'S-SOLETTA-GALLEGGIANTE' }, (l, n) => nuniBattiscopaFilo(l, n, false), 222, 'cartongesso incassato zoccolino', { serve: { parete: 'telaio interna', solaio: 'finito' } }),
  nuniNodo('NODO-SPIGOLO-SMUSSATO', 'Spigolo di calcestruzzo smussato, corretto', [0.26, 0.26], {}, l => nuniSpigolo(l, null, 'smusso'), 209, 'angolo cassero listello pianta pilastro', { nota: 'Sezione orizzontale; ' + NALT_INDICATIVE }),
  nuniNodo('NODO-SPIGOLO-VIVO', 'Spigolo vivo di calcestruzzo, da evitare', [0.26, 0.26], {}, l => nuniSpigolo(l, null, 'vivo'), 209, 'angolo cassero pianta pilastro', { nota: 'Sezione orizzontale; ' + NALT_INDICATIVE }),
  nuniNodo('NODO-SPIGOLO-INTONACO', 'Spigolo di intonaco con paraspigolo', [0.26, 0.26], { parete: 'M-MONOSTRATO-INTONACATO' }, (l, n) => nuniSpigolo(l, n, 'intonaco'), 210, 'angolo profilo pianta', { serve: { parete: 'muro intonacato nudo solo' }, nota: 'Sezione orizzontale; ' + NALT_INDICATIVE }),
  nuniNodo('NODO-SPIGOLO-MATTONI', 'Angolo acuto di mattoni, corretto', [0.5, 0.45], {}, l => nuniSpigolo(l, null, 'mattoni'), 210, 'spigolo faccia a vista pezzo speciale pianta', { nota: 'Sezione orizzontale; ' + NALT_INDICATIVE }),
  nuniNodo('NODO-VETRO-INCASSATO', 'Vetro fisso incassato nel muro', [0.5, 0.2], {}, nuniVetroIncassato, 237, 'finestra calcestruzzo senza telaio pianta', NUNI_PIANTA),
  nuniNodo('NODO-PARAPETTO-VETRO', 'Parapetto di vetro al bordo del solaio', [0.57, 1], { solaio: 'S-SOLETTA-GALLEGGIANTE' }, nuniParapettoVetro, 248, 'balaustra ballatoio atrio stratificato corrimano', { serve: { solaio: 'soletta finito grosso' }, ...NUNI_STRUTTURA })
];
