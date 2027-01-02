// ARREDI, LE FORME DEI LUOGHI: pubblici, sport, serramenti, scale e ascensori, accessibilità. Motore, senza pagina (prove/arredi.test.mjs).
// Gli aiuti sono in 38-arredi-forme.js e 38-arredi-fuori.js.

// ---------- pubblici ----------
const arrSgab = (x, y, r, z, segno) => [arrParte('tessuto', 'seduta' + segno, arrTondo(x, y, r, z - 0.05, z)), arrParte('metallo', 'stelo' + segno, arrTondo(x, y, 0.03, 0.03, z - 0.05, 20)), arrParte('metallo', 'base' + segno, arrTondo(x, y, r * 0.85, 0, 0.03))];
const arrPoltrona = (x, y, segno, H, l) => [arrParte('tessuto', 'seduta' + segno, arrBox(x - 0.22, y - 0.24, 0.44, 0.35, 0.36, 0.45)), arrParte('tessuto', 'schienale' + segno, arrBox(x - 0.24, y + 0.12, 0.48, 0.12, 0.3, H)), ...(l > 100 ? [] : [arrParte('metallo', 'piede' + segno, arrBox(x - 0.04, y - 0.12, 0.08, 0.24, 0, 0.36))])];
arrForma('banco-di-scuola', v => [...arrPiano(-v.w / 2, -0.525, v.w, 0.6, 0.76), ...(v.nome === 'BANCO-SCUOLA-2' ? [-0.3, 0.3] : [0]).flatMap((x, i) => arrSedia(v.l, x, 0.28, 0, 's' + i))]);
arrForma('posto-in-sala', v => {
  if (v.nome === 'BANCO-AULA-MAGNA') return [arrParte('legno', 'piano', arrBox(-1.5, -0.45, 3, 0.32, 0.7, 0.73)), arrParte('legno', 'fronte', arrBox(-1.5, -0.45, 3, 0.03, 0.1, 0.7)), arrParte('metallo', 'gambe', ...[-1.48, -0.02, 1.44].map(x => arrBox(x, -0.42, 0.04, 0.22, 0, 0.7))), ...[-1.2, -0.6, 0, 0.6, 1.2].flatMap((x, i) => arrPoltrona(x, 0.2, i, v.z1, v.l))];
  const n = v.nome === 'POLTRONE-IN-FILA' ? 5 : 1, x = i => (i - (n - 1) / 2) * 0.55;
  return [...arrFila(n, i => arrPoltrona(x(i), 0, i, v.z1, v.l)), ...arrFila(n + 1, i => { const c = x(i) - 0.275; return arrParte('legno', 'bracciolo' + i, arrBox(c - 0.03, -0.18, 0.06, 0.32, v.l > 100 ? 0 : 0.3, 0.62)); })];
});
arrForma('letto-di-cura', v => v.nome === 'LETTINO-DA-VISITA'
  ? [arrParte('tessuto', 'piano', arrSegno(v, 0, v.z1 - 0.1, v.z1)), arrParte('metallo', 'gambe', ...arrGambe(-0.28, 0.1, 0.56, 1.75, 0, v.z1 - 0.1, 0.05))]
  : [arrParte('legno', 'testata', arrSegno(v, 1, 0.3, v.z1)), arrParte('legno', 'pediera', arrSegno(v, 2, 0.3, v.z1 - 0.12)), arrParte('acciaio', 'rete', arrBox(-0.46, 0.05, 0.92, 2.1, 0.36, 0.46)), arrParte('tessuto', 'materasso', arrBox(-0.45, 0.05, 0.9, 2.1, 0.46, 0.6)), arrParte('cuscino', 'cuscino', arrSegno(v, 3, 0.6, 0.7)), arrParte('metallo', 'sponde', ...[5, 6].flatMap(i => arrSegno(v, i, 0.72, 0.8))), arrParte('metallo', 'ruote', ...arrGambe(-0.48, 0.08, 0.96, 2.04, 0, 0.36, 0.08))]);
arrForma('cassa', v => {
  const banco = (i, k, z = v.z1) => [arrParte('legno', 'banco' + k, arrSegno(v, i, 0, z - 0.04)), arrParte('pietra', 'piano' + k, arrSegno(v, i, z - 0.04, z))], parete = i => arrParte('legno', 'parete' + i, arrSegno(v, i, 0, v.z1, 0.02));
  const sgabello = i => { const c = v.oggetti[i]; return arrSgab(c.centro[0], c.centro[1], c.raggio, 0.6, 'c'); };
  switch (v.nome) {
    case 'CASSA-BANCO': case 'CASSA-AD-ANGOLO': return [...banco(0, 0), arrParte('legno', 'mensola', arrSegno(v, 1, 0.74, 0.78))];
    case 'CASSA-AD-ISOLA': return [...banco(0, 0), ...arrSedia(v.l, -0.1, 0.9, -90, 's')];
    case 'CASSA-SUPERMERCATO': return [...[3, 4, 5].flatMap((i, k) => banco(i, k)), arrParte('nero', 'nastro', arrSegno(v, 0, v.z1, v.z1 + 0.005)), parete(6), parete(7), ...sgabello(8)];
    default: return [...[3, 4, 8].flatMap((i, k) => banco(i, k)), ...[0, 5].map(i => arrParte('nero', 'nastro' + i, arrSegno(v, i, v.z1, v.z1 + 0.005))), parete(9), ...sgabello(10)];
  }
});
arrForma('carrello', v => {
  const uno = (y, segno, lungo) => [arrParte('metallo', segno + 'cesto', arrTronco(arrRett(-0.2, y - lungo + 0.18, 0.4, lungo - 0.2), 0.5, arrRett(-0.29, y - lungo, 0.58, lungo), v.z1 - 0.05)), arrParte('metallo', segno + 'maniglia', arrBox(-0.295, y - lungo - 0.03, 0.59, 0.03, v.z1 - 0.04, v.z1))];
  if (v.nome === 'CARRELLO-SPESA') return [...uno(0.485, '', 0.93), arrParte('metallo', 'base', arrBox(-0.24, -0.4, 0.48, 0.85, 0.12, 0.17)), arrParte('metallo', 'montanti', arrBox(-0.24, -0.4, 0.04, 0.04, 0.17, 0.55), arrBox(0.2, -0.4, 0.04, 0.04, 0.17, 0.55)), arrParte('nero', 'ruote', ...[[-0.23, -0.37], [0.2, -0.37], [-0.23, 0.4], [0.2, 0.4]].map(([x, y]) => arrRuota(x, x + 0.03, y, 0.06, 0.06)))];
  return [...uno(1.345, 'a', 0.93), ...arrFila(7, i => arrParte('metallo', 'cesto' + i, arrBox(-0.29, -1.34 + 0.25 * i, 0.58, 0.25, 0.5, v.z1 - 0.05))), arrParte('metallo', 'maniglia', arrBox(-0.295, -1.375, 0.59, 0.03, v.z1 - 0.04, v.z1)), arrParte('metallo', 'base', arrBox(-0.24, -1.3, 0.48, 2.6, 0, 0.17))];
});
// uno scaffale da negozio: schiena, base e ripiani da una parte o da due
function arrGondola(x0, x1, y0, y1, schiena, H, segno, campi) {
  const parti = [arrParte('laccato', segno + 'schiena', arrBox(x0, schiena[0], x1 - x0, schiena[1] - schiena[0], 0, H))], n = H > 1.5 ? 5 : 4;
  for (const [k, a, b] of [['a', y0, schiena[0]], ['b', schiena[1], y1]]) if (b - a > 0.05) { parti.push(arrParte('laccato', segno + k + 'base', arrBox(x0, a, x1 - x0, b - a, 0, 0.2))); for (let i = 1; i < n; i++) { const z = 0.2 + (H - 0.2) / n * i, d = (b - a) * 0.75; parti.push(...arrFila(campi, c => arrParte('laccato', segno + k + 'r' + i + c, arrBox(x0 + (x1 - x0) / campi * c, k === 'a' ? b - d : a, (x1 - x0) / campi, d, z, z + 0.03)))); } }
  return parti;
}
arrForma('scaffale-da-negozio', v => {
  const x = v.w / 2;
  if (/PARETE/.test(v.nome)) return arrGondola(-x, x, 0, 0.7, [0, 0.1], v.z1, '', Math.round(v.w / 1.25));
  if (v.nome === 'GONDOLA-ISOLA-125') return arrGondola(-x, x, -0.65, 0.65, [-0.05, 0.05], v.z1, '', 1);
  const testata = (s, segno) => arrMossi(arrGondola(-0.65, 0.65, 0, 0.6, [0, 0.05], v.z1, '', 1), s < 0 ? 90 : -90, s * 2.5, 0, segno);
  return [...arrGondola(-2.5, 2.5, -0.65, 0.65, [-0.05, 0.05], v.z1, 'c', 1), ...testata(-1, 's'), ...testata(1, 'd')];
});
arrForma('banco-frigo', v => {
  const { w, h, l, z1 } = v, x = w / 2;
  switch (v.nome) {
    case 'BANCO-FRIGO-ISOLA': return [arrParte('laccato', 'vasca', l <= 100 ? arrConca(v.oggetti[0].punti, v.oggetti[1].punti, 0.1, 0.45, z1) : arrGiro(v.oggetti[0].punti, 0.1, z1)), arrParte('nero', 'base', arrBox(-x + 0.15, -h / 2 + 0.15, w - 0.3, h - 0.3, 0, 0.1))];
    case 'BANCO-FRIGO-PARETE': return [arrParte('laccato', 'schiena', arrBox(-x, 0, w, 0.15, 0, z1)), arrParte('laccato', 'vasca', ...arrProfilo([[0.15, 0], [1.17, 0], [1.17, 0.86], [1.1, 0.86], [1.02, 0.45], [0.15, 0.45]], -x, x)), arrParte('laccato', 'tetto', arrBox(-x, 0.15, w, 0.95, z1 - 0.13, z1)), ...[0.95, 1.25, 1.55].map((z, i) => arrParte('acciaio', 'ripiano' + i, arrBox(-x + 0.03, 0.15, w - 0.06, 0.42, z, z + 0.03))), arrParte('vetro-scuro', 'fianchi', ...[-x, x - 0.03].flatMap(a => arrProfilo([[0.15, 0.45], [1, 0.45], [0.75, z1 - 0.13], [0.15, z1 - 0.13]], a, a + 0.03)))];
    case 'ARMADIO-FRIGO': return [arrParte('laccato', 'corpo', arrBox(-x, 0, w, h - 0.08, 0, z1)), ...arrAnte('anta', 'vetro-scuro', -x, w, 2, h - 0.08, h, 0.12, z1 - 0.15)];
    default: return [arrParte('laccato', 'banco', arrBox(-x, -h / 2, w, h, 0.08, 0.86)), arrParte('nero', 'base', arrBox(-x + 0.05, -h / 2 + 0.05, w - 0.1, h - 0.1, 0, 0.08)), arrParte('vetro-scuro', 'vetrina', ...arrProfilo([[-h / 2 + 0.15, 0.86], [0.13, 0.86], [0.13, z1], [-h / 2 + 0.42, z1]], -x, x))];
  }
});
arrForma('ristoro-veloce', v => {
  const H = v.z1, cerchi = z => v.oggetti.map((o, i) => o.tipo === 'cerchio' ? arrSgab(o.centro[0], o.centro[1], o.raggio, z, i) : []).flat();
  switch (v.nome) {
    case 'SEPARE-4-POSTI': return [...[-1, 1].flatMap(s => [arrParte('tessuto', 'schienale' + s, arrBox(s < 0 ? -1.03 : 0.9, -0.575, 0.13, 1.15, 0, H)), arrParte('tessuto', 'seduta' + s, arrBox(s < 0 ? -0.9 : 0.4, -0.575, 0.5, 1.15, 0.12, 0.45))]), arrParte('legno', 'piano', arrSegno(v, 4, 0.72, 0.75)), arrParte('metallo', 'gamba', arrBox(-0.05, -0.3, 0.1, 0.6, 0, 0.72))];
    case 'PANCA-CON-TAVOLINI': return [arrParte('tessuto', 'schienale', arrBox(-1.3, 0, 2.6, 0.13, 0, H)), arrParte('tessuto', 'seduta', arrBox(-1.3, 0.13, 2.6, 0.42, 0.1, 0.45)), ...[-0.975, -0.325, 0.325, 0.975].flatMap((x, i) => [arrParte('legno', 'piano' + i, arrBox(x - 0.25, 0.55, 0.5, 0.7, 0.72, 0.75)), arrParte('metallo', 'gamba' + i, arrBox(x - 0.03, 0.87, 0.06, 0.06, 0.03, 0.72), arrBox(x - 0.2, 0.7, 0.4, 0.4, 0, 0.03)), ...arrSedia(v.l, x, 1.46, 0, 's' + i, { alta: H })])];
    case 'BANCO-FERRO-DI-CAVALLO': return [arrParte('legno', 'banco', arrGiro(v.oggetti[0].punti, 0, H - 0.05)), arrParte('pietra', 'piano', arrGiro(v.oggetti[0].punti, H - 0.05, H)), ...cerchi(0.8)];
    case 'MENSOLA-CON-SGABELLI': return [arrParte('legno', 'mensola', arrSegno(v, 0, H - 0.05, H)), arrParte('metallo', 'staffe', ...[-1.1, -0.02, 1.06].map(x => arrBox(x, 0, 0.04, 0.3, H - 0.2, H - 0.05))), ...cerchi(0.8)];
    default: return [arrParte('acciaio', 'banco', arrBox(-2.5, 0.35, 5, 0.75, 0, 0.9)), arrParte('acciaio', 'guida', arrBox(-2.5, 0, 5, 0.3, 0.83, 0.87)), arrParte('metallo', 'staffe', ...[-2.4, -0.02, 2.36].map(x => arrBox(x, 0.05, 0.04, 0.3, 0.75, 0.83))), arrParte('vetro-scuro', 'vetrina', arrBox(-1.9, 0.6, 2.4, 0.45, 0.9, H))];
  }
});
arrForma('archivio', v => {
  switch (v.nome) {
    case 'ARMADIO-ARCHIVIO': return arrMobile(v, { ante: 2, zoccolo: 0.06, materia: 'acciaio', anta: 0.04 });
    case 'SCAFFALI-ARCHIVIO-CORSIA': return [-0.85, 0.45].flatMap((y, k) => arrFila(3, i => arrMossi(v.l > 100 ? [arrParte('acciaio', 'corpo', arrBox(0, 0, 1, 0.4, 0, v.z1))] : arrRipiani(0, 1, 0.4, 0, v.z1, 0.33), 0, -1.5 + i, y, k + '.' + i)).concat(v.l > 100 ? [] : [arrParte('acciaio', 'schiena' + k, arrBox(-1.47, k ? 0.84 : -0.85, 2.94, 0.01, 0.02, v.z1 - 0.02))]));
    case 'CLASSIFICATORE': return arrMobile({ ...v, h: 0.65 }, { ante: 1, zoccolo: 0.05, file: [1, 2, 3].map(i => 0.05 + (v.z1 - 0.05) / 4 * i), materia: 'acciaio', anta: 0.03 });
    default: return [...v.oggetti.flatMap((o, i) => { if (o.tipo === 'cerchio') return [arrParte('nero', 'volante' + i, arrRuota(1.5, 1.56, o.centro[1], 1.05, 0.16), arrBox(1.56, o.centro[1] - 0.02, o.centro[0] + o.raggio - 1.56, 0.04, 1.03, 1.07))]; const r = o.chiusa && arrRq(v, i); return r && r.x2 - r.x1 > 2.5 ? [arrParte('acciaio', 'armadio' + i, arrSegno(v, i, 0.05, v.z1))] : []; }), arrParte('metallo', 'rotaie', arrBox(-1, -v.h / 2, 0.06, v.h, 0, 0.05), arrBox(0.94, -v.h / 2, 0.06, v.h, 0, 0.05))];
  }
});
// un bancale: piano, tre travetti, tre tavole sotto
const arrBancale = (x, y, w, h, z, segno) => [arrParte('legno', segno + 'piano', arrBox(x, y, w, h, z + 0.122, z + 0.144)), arrParte('legno', segno + 'sotto', ...[0, 0.5, 1].flatMap(k => [arrBox(x, y + (h - 0.1) * k, w, 0.1, z, z + 0.022), arrBox(x, y + (h - 0.1) * k, w, 0.1, z + 0.022, z + 0.122)]))];
arrForma('bancale', v => arrBancale(-0.6, -0.4, 1.2, 0.8, 0, ''));
arrForma('scaffalatura-da-magazzino', v => {
  const H = v.z1;
  if (v.nome === 'SCAFFALE-MAGAZZINO') return v.l > 100 ? [arrParte('acciaio', 'corpo', arrBox(-v.w / 2, 0, v.w, v.h, 0, H))] : arrRipiani(-v.w / 2, v.w, v.h, 0, H, 0.5);
  const piani = [0, 1, 2, 3].map(i => 1.5 * i + (i ? 0.1 : 0)), file = v.nome === 'PORTA-BANCALI' ? [0] : [-0.65, 0.65];
  return file.flatMap((y, k) => [arrParte('acciaio', 'montanti' + k, ...[-2.8, 0, 2.8].flatMap(x => [-0.4, 0.4].map(d => arrBox(x - 0.05, y + d - 0.05, 0.1, 0.1, 0, H)))), arrParte('laccato', 'correnti' + k, ...piani.slice(1).flatMap(z => [-0.4, 0.4].flatMap(d => [arrBox(-2.75, y + d - 0.025, 2.7, 0.05, z - 0.1, z), arrBox(0.05, y + d - 0.025, 2.7, 0.05, z - 0.1, z)]))),
    ...v.oggetti.filter(o => o.chiusa && o.tipo === 'polilinea').map(o => rqDaPunti(o.punti)).filter(r => Math.abs((r.y1 + r.y2) / 2 - y) < 0.1 && r.x2 - r.x1 > 0.5).filter((r, i) => v.l <= 100 || i % 3 === 0).map(r => (v.l <= 100 ? r : { ...r, x2: r.x1 + 2.48 })).flatMap((r, i) => piani.map((z, p) => arrParte('sabbia', 'carico' + k + '.' + i + '.' + p, arrBox(r.x1, r.y1, r.x2 - r.x1, r.y2 - r.y1, z, Math.min(H, z + 1.2)))))]);
});
arrForma('carrello-da-magazzino', v => {
  const H = v.z1;
  if (v.nome === 'TRANSPALLET') return [...[0, 1].map(i => arrParte('laccato', 'forca' + i, arrSegno(v, i, 0.08, 0.2))), arrParte('laccato', 'corpo', arrSegno(v, 2, 0.05, 0.65)), arrParte('nero', 'timone', ...arrProfilo([[-0.5, 0.6], [-0.55, 0.65], [-0.79, H], [-0.75, H]], -0.02, 0.02), arrBox(-0.15, -0.8, 0.3, 0.04, H - 0.05, H)), arrParte('nero', 'ruote', arrRuota(-0.06, 0.06, -0.47, 0.09, 0.09))];
  return [arrParte('laccato', 'corpo', arrSegno(v, 0, 0.15, 0.85)), arrParte('nero', 'sedile', arrBox(-0.24, -0.85, 0.48, 0.45, 0.85, 1), arrBox(-0.24, -0.95, 0.48, 0.1, 0.85, 1.4)), arrParte('nero', 'tetto', arrSegno(v, 4, H - 0.08, H)), arrParte('nero', 'montanti', ...arrGambe(-0.42, -0.95, 0.84, 1, 0.85, H - 0.08, 0.05)), arrParte('metallo', 'colonna', arrBox(-0.4, 0.5, 0.1, 0.12, 0.08, H), arrBox(0.3, 0.5, 0.1, 0.12, 0.08, H), arrBox(-0.48, 0.62, 0.96, 0.08, 0.1, 0.6)), ...[1, 2].map(i => arrParte('metallo', 'forca' + i, arrSegno(v, i, 0.06, 0.11))), arrRuote(0.5, 0.3, [0.25, -1.3], 0.15)];
});
arrPezzi({
  'LAVAGNA-A-PARETE': [[0, 0.85, null, 'laccato'], [1, 0.85, 0.88, 'acciaio']],
  'CATTEDRA-MULTIMEDIALE': [[1, 0, 0.77, 'legno'], [0, 0.77, null, 'legno']]
});

// ---------- sport ----------
arrPezzi({
  'TAVOLO-PING-PONG': [[0, 0.735, 0.76, 'laccato'], [[-0.01, -0.915, 0.02, 1.83], 0.76, null, 'nero'], ...[[-1.1, -0.6], [1.04, -0.6], [-1.1, 0.54], [1.04, 0.54]].map(p => [[...p, 0.06, 0.06], 0, 0.735, 'metallo'])],
  'TATAMI-JUDO': [[0, 0, 0.8, 'legno'], [1, 0.8, null, 'tessuto']],
  'PALESTRA-VOGATORE': [[0, 0.15, 0.2, 'metallo'], [1, 0.15, 0.2, 'metallo'], [2, 0.25, 0.32, 'nero'], [3, 0.6, 0.64, 'metallo'], [4, 0.6, 0.64, 'metallo'], [5, 0.2, null, 'nero'], [[-0.2, -0.7, 0.4, 0.05], 0, 0.15, 'metallo'], [[-0.2, 0.5, 0.4, 0.05], 0, 0.15, 'metallo']],
  'PALESTRA-CYCLETTE': [[0, 0, 0.08, 'metallo'], [1, 0, 0.08, 'metallo'], [[-0.04, -0.39, 0.08, 0.78], 0.08, 0.14, 'metallo'], [[-0.06, 0.1, 0.12, 0.3], 0.14, 0.65, 'laccato'], [[-0.03, -0.25, 0.06, 0.06], 0.14, 0.9, 'metallo'], [3, 0.9, 1, 'nero'], [[-0.03, 0.18, 0.06, 0.06], 0.65, 1.2, 'metallo'], [[-0.225, 0.1, 0.45, 0.05], 1.15, 1.2, 'nero'], [[-0.12, 0.2, 0.24, 0.05], 1.2, null, 'nero']],
  'PALESTRA-TAPIS-ROULANT': [[0, 0, 0.16, 'nero'], [1, 0.16, 0.2, 'metallo'], [[-0.36, 0.64, 0.06, 0.1], 0.16, 1.15, 'metallo'], [[0.3, 0.64, 0.06, 0.1], 0.16, 1.15, 'metallo'], [3, 0.95, 1, 'nero'], [4, 0.95, 1, 'nero'], [2, 1.15, null, 'nero']],
  'PALESTRA-PANCA': [[0, 0.37, null, 'nero'], ...[2, 3, 4, 5].map(i => [i, 0, 0.37, 'metallo']), [[-0.15, -0.5, 0.3, 0.06], 0.3, 0.37, 'metallo'], [[-0.15, 0.44, 0.3, 0.06], 0.3, 0.37, 'metallo']],
  'PALESTRA-PANCA-BILANCIERE': [[0, 0.37, 0.45, 'nero'], [[-0.12, -0.5, 0.24, 0.06], 0, 0.37, 'metallo'], [[-0.12, 0.4, 0.24, 0.06], 0, 0.37, 'metallo'], [4, 0, null, 'metallo'], [5, 0, null, 'metallo'], [[-1, 0.36, 2, 0.03], 1, 1.03, 'metallo']],
  'PALESTRA-LEG-PRESS': [[3, 0, 0.3, 'metallo'], [4, 0, 0.3, 'metallo'], [0, 0.3, 0.45, 'nero'], [1, 0.35, 1, 'nero'], [2, 0.4, 1.1, 'metallo'], [5, 0, null, 'laccato'], [6, 0.75, 0.8, 'metallo'], [7, 0.75, 0.8, 'metallo']],
  'PALESTRA-CAVI': [[1, 0, null, 'laccato'], [2, 0, null, 'laccato'], [[-0.46, 0.32, 0.92, 0.08], 2.08, null, 'metallo'], [3, 1, 1.02, 'nero'], [5, 1, 1.02, 'nero'], [4, 0.97, 1.05, 'nero'], [6, 0.97, 1.05, 'nero']],
  'PALESTRA-MULTISTAZIONE': [[0, 0, null, 'laccato'], ...[1, 2, 3, 4, 5, 6, 7, 8].map(i => [i, 0.37, 0.47, 'nero']), ...[[0.55, -0.04], [-0.63, -0.04], [-0.04, 0.55], [-0.04, -0.63]].map(p => [[...p, 0.08, 0.08], 0, 0.37, 'metallo'])],
  'PALESTRA-PEDANA-PESI': [[0, 0, 0.05, 'nero'], [[-1, -0.015, 2, 0.03], 0.235, 0.265, 'metallo']],
  'PALESTRA-SPALLIERA': [[0, 0, null, 'legno'], [1, 0, null, 'legno'], ...Array.from({ length: 12 }, (_, i) => [2, 0.18 + 0.18 * i, 0.22 + 0.18 * i, 'legno'])]
});
const arrPanca = ARR_FORME['PALESTRA-PANCA-BILANCIERE'], arrPedana = ARR_FORME['PALESTRA-PEDANA-PESI'], arrDischi = (x, y, z, r) => arrParte('nero', 'dischi', arrRuota(-x - 0.05, -x, y, z, r), arrRuota(x, x + 0.05, y, z, r));
arrForma('PALESTRA-PANCA-BILANCIERE', v => [...arrPanca(v), arrDischi(0.81, 0.375, 1.015, 0.2)]);
arrForma('PALESTRA-PEDANA-PESI', v => [...arrPedana(v), arrDischi(0.81, 0, 0.25, 0.2)]);
arrForma('PALESTRA-RASTRELLIERA', v => [arrParte('metallo', 'fianchi', ...[-0.725, 0.685].flatMap(x => arrProfilo([[0, 0], [0.6, 0], [0.6, 0.1], [0.1, v.z1], [0, v.z1]], x, x + 0.04))), ...[[0.3, 0.4], [0.02, v.z1 - 0.15]].map(([y, z], k) => arrParte('metallo', 'ripiano' + k, arrBox(-0.685, y, 1.37, 0.24, z, z + 0.04))), ...arrFila(7, i => [[0.36, 0.44], [0.08, v.z1 - 0.11]].map(([y, z], k) => arrParte('nero', 'manubrio' + i + k, arrBox(-0.65 + 0.196 * i, y, 0.12, 0.1, z, z + 0.1))))]);
arrForma('RING-PUGILATO', v => [arrParte('legno', 'podio', arrSegno(v, 0, 0, 1)), arrParte('tessuto', 'quadrato', arrSegno(v, 1, 1, 1.02)), arrParte('metallo', 'pali', ...[2, 3, 4, 5].flatMap(i => arrSegno(v, i, 1, v.z1))), ...[0.4, 0.8, 1.3].map((z, k) => arrParte('laccato', 'corda' + k, ...[[-2.75, -2.75, 5.5, 0.04], [-2.75, 2.71, 5.5, 0.04], [-2.75, -2.71, 0.04, 5.42], [2.71, -2.71, 0.04, 5.42]].map(r => arrBox(...r, 1 + z - 0.04, 1 + z)), ...[6, 8, 10, 12].flatMap(i => arrSegno(v, i, 1 + z - 0.04, 1 + z))))]);
arrForma('tavolo-da-gioco', v => v.nome === 'TAVOLO-PING-PONG' ? null : (() => { const r = arrRq(v, 0), P = v.oggetti[1].punti; return [arrParte('legno', 'sponde', arrGiro(v.oggetti[0].punti, v.z1 - 0.2, v.z1 - 0.05), arrGiro(v.oggetti[0].punti, v.z1 - 0.05, v.z1, [P])), arrParte('foglia', 'panno', vstPrisma(P, v.z1 - 0.05, v.z1 - 0.04)), arrParte('legno', 'gambe', ...arrGambe(r.x1 + 0.12, r.y1 + 0.12, r.x2 - r.x1 - 0.24, r.y2 - r.y1 - 0.24, 0, v.z1 - 0.2, 0.15))]; })());
// le barche: scafo che si stringe verso il basso, coperta, tuga, albero. Poggiate sulla chiglia
const arrScafo = (P, z0, z1, segno = '') => { const k = 0.72, r = rqDaPunti(P), c = rqCentro(r); return arrParte('laccato', segno + 'scafo', { ...arrTronco(arrScala(P, k, c), z0, P, z1), tonda: true }); };
arrForma('barca', v => {
  const P = v.oggetti[0].punti, H = v.z1, albero = (c, r, z) => arrParte('metallo', 'albero', arrTondo(c[0], c[1], r, z, H, 20)), boma = (i, z) => arrParte('metallo', 'boma', arrSegno(v, i, z, z + 0.06, 0.06));
  switch (v.nome) {
    case 'BARCA-DERIVA': return [arrScafo(P, 0, 0.5), arrParte('legno', 'pozzetto', arrSegno(v, 3, 0.5, 0.52)), albero([0, 0.75], 0.03, 0.5), boma(2, 1.05)];
    case 'BARCA-CATAMARANO': return [arrScafo(P, 0, 0.55, 'a'), arrScafo(v.oggetti[1].punti, 0, 0.55, 'b'), arrParte('nero', 'rete', arrSegno(v, 2, 0.5, 0.52)), arrParte('metallo', 'traverse', ...[3, 4].flatMap(i => arrSegno(v, i, 0.55, 0.63, 0.08))), albero([0, 0.8], 0.04, 0.63), boma(6, 1.3)];
    case 'BARCA-VELA-9': return [arrScafo(P, 0, 1.1), arrParte('laccato', 'tuga', arrSegno(v, 4, 1.1, 1.5)), arrParte('legno', 'pozzetto', arrSegno(v, 3, 1.1, 1.13)), albero([0, 0.9], 0.06, 1.5), boma(2, 2.1), arrParte('metallo', 'timone', arrBox(-0.35, -3.32, 0.7, 0.04, 1.3, 1.9))];
    case 'BARCA-GOMMONE': return [arrParte('nero', 'tubolari', arrGiro(P, 0.1, 0.55)), arrParte('laccato', 'chiglia', arrTronco(arrScala(P, 0.5), 0, arrScala(P, 0.8), 0.1)), arrParte('laccato', 'consolle', arrSegno(v, 4, 0.55, H)), arrParte('tessuto', 'sedile', arrSegno(v, 5, 0.55, 0.85)), arrParte('nero', 'motore', arrSegno(v, 2, 0.2, 0.95))];
    case 'BARCA-MOTORE-7': return [arrScafo(P, 0, 1.1), arrParte('legno', 'pozzetto', arrSegno(v, 2, 1.1, 1.12)), arrParte('vetro-scuro', 'parabrezza', arrTronco(arrRett(-1, 0.5, 2, 0.8), 1.1, arrRett(-0.85, 0.5, 1.7, 0.25), H)), arrParte('tessuto', 'divano', arrSegno(v, 4, 1.12, 1.5)), arrParte('nero', 'motore', arrSegno(v, 1, 0.5, 1.45))];
    default: return [arrScafo(P, 0, 1.7), arrParte('vetro-scuro', 'salone', arrSegno(v, 1, 1.7, 2.6)), arrParte('laccato', 'ponte', arrScalaSegno(v, 1, 1.02, 2.6, 2.75)), arrParte('laccato', 'flying', arrBox(-1.2, -1.8, 2.4, 2.6, 2.75, 3.1)), arrParte('metallo', 'arco', arrBox(-1.3, -1.9, 0.1, 0.3, 2.75, H), arrBox(1.2, -1.9, 0.1, 0.3, 2.75, H), arrBox(-1.2, -1.9, 2.4, 0.3, H - 0.1, H)), arrParte('tessuto', 'divano', arrSegno(v, 4, 1.7, 2.1))];
  }
});
const arrScalaSegno = (v, i, k, z0, z1) => vstEstrusi(arrScala(v.oggetti[i].punti, k), [], z0, z1);

// ---------- serramenti ----------
// Le porte si vedono chiuse, come le altre dell'edificio: in pianta c'è anche il loro movimento
function arrInfisso(x0, x1, y, z0, z1, n, { piena = false, telaio = 0.05, spesso = 0.1, sotto = true } = {}) {
  const t = telaio, parti = [arrParte('acciaio', 'telaio', arrBox(x0, y - spesso / 2, t, spesso, z0, z1), arrBox(x1 - t, y - spesso / 2, t, spesso, z0, z1), arrBox(x0 + t, y - spesso / 2, x1 - x0 - 2 * t, spesso, z1 - t, z1), ...(sotto ? [arrBox(x0 + t, y - spesso / 2, x1 - x0 - 2 * t, spesso, z0, z0 + t)] : []))], a = x0 + t, L = (x1 - x0 - 2 * t) / n, basso = sotto ? z0 + t : z0;
  return [...parti, ...arrFila(n, i => piena ? arrParte('legno', 'anta' + i, arrBox(a + L * i, y - 0.02, L, 0.04, basso, z1 - t)) : [arrParte('acciaio', 'anta' + i, arrBox(a + L * i, y - 0.02, 0.05, 0.04, basso, z1 - t), arrBox(a + L * (i + 1) - 0.05, y - 0.02, 0.05, 0.04, basso, z1 - t), arrBox(a + L * i + 0.05, y - 0.02, L - 0.1, 0.04, z1 - t - 0.05, z1 - t), arrBox(a + L * i + 0.05, y - 0.02, L - 0.1, 0.04, basso, basso + 0.05)), arrParte('vetro', 'vetro' + i, arrBox(a + L * i + 0.05, y - 0.01, L - 0.1, 0.02, basso + 0.05, z1 - t - 0.05))])];
}
arrForma('porta-speciale', v => {
  const x = v.w / 2, porta = (n, piena = true) => arrInfisso(-x, x, 0, 0, v.z1, n, { piena, sotto: false });
  switch (v.nome) {
    case 'PORTA-A-LIBRO-80': return porta(2);
    case 'PORTA-A-LIBRO-160': return porta(4);
    case 'PORTA-A-VENTO-160': return porta(2);
    case 'PORTA-AUTOMATICA-200': return [arrParte('acciaio', 'telaio', ...[0, 1].flatMap(i => arrSegno(v, i, 0, v.z1)), arrBox(-1.95, -0.07, 3.9, 0.14, v.z1 - 0.2, v.z1)), ...[2, 3, 4, 5].map(i => arrParte('vetro', 'anta' + i, arrSegno(v, i, 0, v.z1 - 0.2)))];
    case 'PORTA-TELESCOPICA-300': return [arrParte('acciaio', 'telaio', ...[0, 1].flatMap(i => arrSegno(v, i, 0, v.z1)), arrBox(-1.45, -0.11, 2.9, 0.22, v.z1 - 0.08, v.z1)), ...[2, 3, 4].map(i => arrParte('legno', 'anta' + i, arrSegno(v, i, 0, v.z1 - 0.08)))];
    case 'PARETE-MOBILE-600': return v.oggetti.map((o, i) => { const r = o.chiusa && o.tipoLinea !== 'tratteggiata' && arrRq(v, i); return r && Math.max(r.x2 - r.x1, r.y2 - r.y1) > 0.9 ? arrParte('legno', 'pannello' + i, arrSegno(v, i, 0, v.z1)) : null; }).filter(Boolean);
    default: return porta(1);
  }
});
arrForma('PARETE-PIEGHEVOLE-300', v => arrInfisso(-1.5, 1.5, 0, 0, v.z1, 13, { piena: true, sotto: false }));
arrForma('porta-girevole', v => {
  const archi = v.oggetti.filter(o => o.tipo === 'arco').slice(0, 2), R = archi[0].raggio, H = v.z1, tamburo = H - 0.2;
  const parete = a => { const largo = aNorma(a.a - a.da), n = Math.ceil(largo / 15); return Array.from({ length: n }, (_, i) => { const g = a.da + largo * i / n, h = a.da + largo * (i + 1) / n, p = (r, k) => pPolare([0, 0], r, k); return { ...vstPrisma([p(R - 0.04, g), p(R, g), p(R, h), p(R - 0.04, h)], 0, tamburo), tonda: true }; }); };
  const ante = v.oggetti.map((o, i) => [o, i]).filter(([o]) => (o.tipo === 'linea' || (o.tipo === 'polilinea' && !o.chiusa)) && (o.punti || [o.da, o.a]).some(p => pDist(p, [0, 0]) < 0.01));
  return [...archi.map((a, i) => arrParte('vetro-scuro', 'parete' + i, parete(a))), arrParte('acciaio', 'cielo', arrTondo(0, 0, R, tamburo, H)), arrParte('acciaio', 'perno', arrTondo(0, 0, 0.05, 0, tamburo, 20)), ...ante.map(([, i]) => arrParte('vetro', 'anta' + i, arrSegno(v, i, 0.02, tamburo))),
    ...(v.nome === 'PORTA-GIREVOLE-USCITE' ? [-1, 1].flatMap(s => arrInfisso(s < 0 ? -2.3 : R, s < 0 ? -R : 2.3, 0, 0, tamburo, 1, { sotto: false }).map(p => ({ ...p, gruppo: 'u' + s + p.gruppo }))) : [])];
});
arrForma('finestra-in-pianta', v => arrInfisso(-v.w / 2, v.w / 2, 0, v.z0, v.z1, v.nome === 'FINESTRA-SALISCENDI-100' ? 1 : 2, { spesso: v.nome === 'ALZANTE-SCORREVOLE-300' ? 0.16 : 0.1 }));
arrForma('persiana', v => {
  const giu = v.z0, su = giu + 1.4, finestra = arrInfisso(-0.6, 0.6, 0.035, giu, su, 2, { spesso: 0.07 });
  if (v.nome === 'AVVOLGIBILE-120') return [...finestra, arrParte('laccato', 'telo', arrBox(-0.6, -0.1, 1.2, 0.02, giu + 0.9, su)), arrParte('laccato', 'guide', ...[4, 5].flatMap(i => arrSegno(v, i, giu, su))), arrParte('laccato', 'cassonetto', arrBox(-0.6, -0.14, 1.2, 0.24, su, v.z1))];
  const ante = v.nome === 'PERSIANA-BATTENTE-120' ? [2, 4] : [2, 5];
  return [...finestra, ...ante.map(i => { const r = arrRq(v, i), t = 0.06; return arrParte('foglia', 'persiana' + i, arrBox(r.x1, r.y1, t, 0.04, giu, su), arrBox(r.x2 - t, r.y1, t, 0.04, giu, su), ...[giu, giu + 0.67, su - t].map(z => arrBox(r.x1 + t, r.y1, r.x2 - r.x1 - 2 * t, 0.04, z, z + t)), arrBox(r.x1 + t, r.y1 + 0.01, r.x2 - r.x1 - 2 * t, 0.02, giu + t, su - t)); }), ...(ante[1] === 5 ? [arrParte('metallo', 'binario', arrBox(-1.23, -0.22, 2.46, 0.04, su + 0.03, v.z1))] : [])];
});
// ciò che sta sul tetto: la quota zero è l'estradosso sotto il pezzo (38-arredi.js)
const ARR_SUL_TETTO = /^(LUCERNARIO|FINESTRA-TETTO)/;
arrForma('finestra-da-tetto', v => [arrParte('metallo', 'telaio', vstEstrusi(v.oggetti[0].punti, [v.oggetti[1].punti], 0, v.z1)), arrParte('vetro', 'vetro', vstPrisma(v.oggetti[1].punti, 0, v.z1 - 0.03))]);
arrForma('lucernario', v => {
  const r = arrRq(v, 0), tondo = v.oggetti[0].tipo === 'cerchio', bordo = tondo ? arrOvale(0, 0, 0.75, 0.75, 24) : v.oggetti[0].punti, luce = tondo ? arrOvale(0, 0, 0.6, 0.6, 24) : v.oggetti[1].punti, B = 0.3, q = arrRq(v, 1), c = [0, 0];
  const cordolo = arrParte('metallo', 'cordolo', tondo ? { ...arrTronco(bordo, 0, arrScala(bordo, 0.84, c), B), tonda: true } : arrTronco(arrRett(r.x1, r.y1, r.x2 - r.x1, r.y2 - r.y1), 0, arrRett(q.x1 - 0.02, q.y1 - 0.02, q.x2 - q.x1 + 0.04, q.y2 - q.y1 + 0.04), B));
  if (v.nome === 'LUCERNARIO-A-BOTTE') return [cordolo, ...arrFila(6, i => arrParte('vetro', 'campo' + i, arrProfilo(Array.from({ length: 13 }, (_, k) => [-Math.cos(Math.PI * k / 12) * 1, B + Math.sin(Math.PI * k / 12) * (v.z1 - B)]).reverse(), -3 + i, -2 + i, true)))];
  if (v.nome === 'LUCERNARIO-A-FALDE') return [cordolo, ...arrFila(6, i => arrParte('vetro', 'campo' + i, arrProfilo([[-2.5, B], [2.5, B], [0, v.z1]], -3 + i, -2 + i)))];
  if (v.nome === 'LUCERNARIO-PIRAMIDE-150') return [cordolo, arrParte('vetro', 'piramide', arrTronco(luce, B, arrScala(luce, 0.02, c), v.z1))];
  const k = g => Math.max(0.05, Math.cos(g * Math.PI / 180)), z = g => B + (v.z1 - B) * Math.sin(g * Math.PI / 180);
  return [cordolo, arrParte('vetro', 'cupola', Array.from({ length: 9 }, (_, i) => ({ ...arrTronco(arrScala(luce, k(10 * i), c), z(10 * i), arrScala(luce, k(10 * i + 10), c), z(10 * i + 10)), tonda: true })))];
});

// ---------- scale e ascensori ----------
// di un ascensore c'è la cabina con la sua porta: il vano sono i muri dell'edificio
arrForma(['ascensore', 'ascensore-pubblico', 'MONTACARICHI-1000', 'MONTAVIVANDE-60'], v => {
  const vetro = v.nome === 'ASCENSORE-PANORAMICO', cabina = vetro ? 3 : 1, porte = v.nome === 'MONTACARICHI-1000' ? [4, 5] : [4], alta = v.nome === 'MONTAVIVANDE-60' ? v.z1 : 2;
  return [arrParte(vetro ? 'vetro-scuro' : 'acciaio', 'cabina', arrSegno(v, cabina, v.z0, v.z1)), ...porte.flatMap(i => { const r = arrRq(v, i), m = (r.x1 + r.x2) / 2; return [[r.x1, m], [m, r.x2]].map(([a, b], k) => arrParte('metallo', 'porta' + i + k, arrBox(a, r.y1, b - a, r.y2 - r.y1, v.z0, alta))); })];
});
arrForma('PIATTAFORMA-ELEVATRICE', v => [arrParte('acciaio', 'piano', arrSegno(v, 1, 0, 0.1)), arrParte('vetro-scuro', 'parapetti', arrBox(-0.4, -0.7, 0.03, 1.4, 0.1, v.z1), arrBox(0.67, -0.7, 0.03, 1.4, 0.1, v.z1), arrBox(-0.37, 0.67, 1.04, 0.03, 0.1, v.z1)), arrParte('vetro-scuro', 'porta', arrSegno(v, 2, 0, v.z1)), arrParte('metallo', 'colonna', arrBox(-0.75, -0.2, 0.3, 0.4, 0, v.z1))]);
arrForma('SCALA-PASSI-ALTERNI', v => { const n = 12, a = v.z1 / n, passo = 0.158, x = i => -0.95 + passo * i; return [arrParte('legno', 'cosciali', ...[-0.4, -0.02, 0.36].flatMap(y => arrProfiloX([[-0.95, 0], [-0.72, 0], [0.95, v.z1 - 0.18], [0.95, v.z1]], y, y + 0.04))), ...arrFila(n - 1, i => arrParte('legno', 'pedata' + i, arrBox(x(i), i % 2 ? -0.36 : 0.02, 0.28, 0.34, a * (i + 1) - 0.04, a * (i + 1))))]; });
arrForma('SCALA-A-PIOLI-PIANTA', v => { const R = v.oggetti[0], giro = z => Array.from({ length: 18 }, (_, i) => { const g = -45 + 270 * i / 18, h = g + 15, p = (r, k) => pPolare(R.centro, r, k); return { ...vstPrisma([p(R.raggio - 0.02, g), p(R.raggio, g), p(R.raggio, h), p(R.raggio - 0.02, h)], z, z + 0.05), tonda: true }; }); return [arrParte('metallo', 'montanti', ...[1, 2].flatMap(i => arrSegno(v, i, 0, v.z1))), arrParte('metallo', 'pioli', ...Array.from({ length: Math.floor((v.z1 - 0.1) / 0.3) }, (_, i) => arrBox(-0.18, 0.185, 0.36, 0.03, 0.3 * (i + 1) - 0.03, 0.3 * (i + 1)))), ...[2.3, 3.1, 3.9].filter(z => z < v.z1).map((z, k) => arrParte('metallo', 'gabbia' + k, giro(z))), arrParte('metallo', 'staffe', ...[0.6, 2.1, 3.6].flatMap(z => [arrBox(-0.22, 0, 0.04, 0.17, z, z + 0.04), arrBox(0.18, 0, 0.04, 0.17, z, z + 0.04)]))]; });
// una scala mobile sale di ciò che resta tolti i due pianerottoli, a 30 gradi; sopra i gradini le balaustre
arrForma('scala-mobile', v => {
  const X = v.w / 2, b = v.h / 2, sale = v.z1 - 0.91, a = -X + 2.32, c = a + sale * 1.732, filo = k => [[-X, k], [a, k], [c, sale + k], [X, sale + k]], sotto = [[X, sale - 1.05], [c + 0.3, sale - 1.05], [a + 0.3 + 1.05 * 1.732, 0], [-X, 0]];
  return [arrParte('acciaio', 'gradini', ...arrProfiloX([...sotto.slice().reverse(), ...filo(0.02).reverse()], -b + 0.2, b - 0.2)), ...[-b, b - 0.2].map((y, i) => arrParte('acciaio', 'fianco' + i, ...arrProfiloX([...sotto.slice().reverse(), ...filo(0.15).reverse()], y, y + 0.2))), ...[-b + 0.08, b - 0.12].map((y, i) => arrParte('vetro-scuro', 'balaustra' + i, ...arrProfiloX([...filo(0.15), ...filo(0.85).reverse()], y, y + 0.04))), ...[-b + 0.05, b - 0.15].map((y, i) => arrParte('nero', 'corrimano' + i, ...arrProfiloX([...filo(0.85), ...filo(0.91).reverse()], y, y + 0.1)))];
});

// ---------- accessibilità ----------
// una carrozzina rivolta verso le Y positive, con il centro in [x, y]
const arrCarrozzina = (x, y, gradi, segno, persona) => arrMossi([arrParte('nero', 'seduta', arrBox(-0.21, -0.28, 0.42, 0.44, 0.45, 0.5)), arrParte('nero', 'schienale', arrBox(-0.22, -0.33, 0.44, 0.05, 0.5, 0.92)), arrParte('metallo', 'maniglie', arrBox(-0.215, -0.44, 0.03, 0.11, 0.92, 0.95), arrBox(0.185, -0.44, 0.03, 0.11, 0.92, 0.95)), arrParte('nero', 'ruote', arrRuota(-0.33, -0.3, -0.235, 0.305, 0.305), arrRuota(0.3, 0.33, -0.235, 0.305, 0.305), arrRuota(-0.26, -0.23, 0.22, 0.09, 0.09), arrRuota(0.23, 0.26, 0.22, 0.09, 0.09)),
  arrParte('metallo', 'telaio', arrBox(-0.24, -0.28, 0.03, 0.5, 0.42, 0.45), arrBox(0.21, -0.28, 0.03, 0.5, 0.42, 0.45), arrBox(-0.24, 0.19, 0.03, 0.03, 0.18, 0.42), arrBox(0.21, 0.19, 0.03, 0.03, 0.18, 0.42), ...[-0.17, 0.14].flatMap(x => arrProfilo([[0.38, 0.13], [0.42, 0.13], [0.2, 0.45], [0.16, 0.45]], x, x + 0.03))), arrParte('metallo', 'pedane', arrBox(-0.17, 0.4, 0.14, 0.14, 0.1, 0.13), arrBox(0.03, 0.4, 0.14, 0.14, 0.1, 0.13)), ...(persona ? arrSeduto(0, -0.17, 1.38, 'p', { gomito: 0.395, piede: 0.848 }).map(p => ({ ...p, celle: p.celle.map(c => vstMossa(c, q => [q[0], q[1], q[2] + 0.03])) })) : [])], gradi, x, y, segno);
arrForma(['carrozzina', 'carrozzina-occupata'], v => arrCarrozzina(0, 0, 0, '', v.nome === 'CARROZZINA-OCCUPATA'));
arrForma('SCRIVANIA-ACCESSIBILE', v => [...arrPiano(-0.8, 0, 1.6, 0.8, 0.75, { gamba: 0.05 }), ...arrCarrozzina(0, 1, 180, 'c', true)]);
arrForma('doccia-accessibile', v => [arrParte('metallo', 'canalina', arrSegno(v, 1, 0, 0.01)), arrParte('laccato', 'sedile', arrSegno(v, 2, 0.44, 0.48)), arrParte('metallo', 'asta', arrBox(-0.015, 0, 0.03, 0.03, 1, v.z1 - 0.03), arrBox(-0.015, 0.03, 0.03, 0.09, v.z1 - 0.06, v.z1 - 0.03)), arrParte('metallo', 'soffione', arrTondo(0, 0.12, 0.1, v.z1 - 0.03, v.z1)), arrParte('metallo', 'comando', arrBox(-0.13, 0, 0.26, 0.05, 0.97, 1.03))]);
arrForma('maniglione', v => v.nome === 'MANIGLIONE-60' ? [arrParte('metallo', 'barra', arrSegno(v, 0, v.z0, v.z1)), arrParte('metallo', 'attacchi', ...[1, 2].flatMap(i => arrSegno(v, i, v.z0, v.z1)))] : [arrParte('metallo', 'barra', arrSegno(v, 0, v.z1 - 0.04, v.z1), arrSegno(v, 0, v.z0 + 0.02, v.z0 + 0.06)), arrParte('metallo', 'piastra', arrSegno(v, 1, v.z0, v.z1))]);
