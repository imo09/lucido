// ANTEPRIMA IN PNG, senza browser e senza programmi esterni (contratti, H8): chi prepara un disegno in una chat deve poterlo guardare.
// Non è la resa dell'app: linee, campiture e scritte sono quelle, ma i caratteri sono a tratti, larghi come quelli veri.
//   immaginePng(m, doc, { largo, colori, fondo }) -> Buffer      m è il motore (carica.mjs)
import { deflateSync } from 'node:zlib';

// Le lettere a tratti: coppie di cifre x y su una griglia larga 4; la linea di base è a y 2, le maiuscole arrivano a 8, sotto sta ciò che scende.
// Il trattino verticale stacca la penna. Le lettere con un accento si disegnano senza.
const LETTERE = {
  A: '022842|0444', B: '02083847463505|3544433202', C: '473818070312324343', D: '02082847433202', E: '48080242|0535', F: '480802|0535',
  G: '47381807031232434525', H: '0208|4248|0545', I: '2228', J: '4843321203', K: '0208|4805|1642', L: '080242', M: '0208254842', N: '02084248',
  O: '180703123243473818', P: '02083847463505', Q: '180703123243473818|2441', R: '02083847463505|2542', S: '473818070615354443321203',
  T: '0848|2822', U: '080312324348', V: '082248', W: '0812253248', X: '0248|0842', Y: '082548|2522', Z: '08480242', a: '0616364542|441403123243',
  b: '0802|0516364543321203', c: '4536160503123243', d: '4842|4536160503123243', e: '04444536160503123243', f: '38281712|0636',
  g: '4536160503123243|4641301001', h: '0802|0516364542', i: '2226|2728', j: '262110|2728', k: '0802|4604|1542', l: '2822',
  m: '0602|05162522|25364542', n: '0602|0516364542', o: '160503123243453616', p: '0600|0516364543321203', q: '4640|4536160503123243',
  r: '1612|152646', s: '45361605143443321203', t: '18133242|0636', u: '0603123243|4642', v: '062246', w: '0612253246', x: '0642|0246',
  y: '0622|4610', z: '06460242', 0: '180703123243473818', 1: '072822', 2: '07183847460242', 3: '071838474635154443321203', 4: '32380444',
  5: '48080515354443321203', 6: '3818070312324344351504', 7: '084812', 8: '180706153546473818|1504031232434435', 9: '1232434738180706153546',
  '.': '2223', '-': '0545', '+': '0545|2327', '±': '0646|2428|0242', '/': '0248', '=': '0444|0646', '%': '0248|0717|3343', '°': '1728372617', '²': '182837261535',
  '³': '183826163514', "'": '2826', '"': '1816|3836', '×': '0347|0743', '*': '0347|0743', '#': '1218|3238|0444|0646', '<': '470543', '>': '074503',
  '?': '071838473524|2223', '!': '2824|2223', '_': '0242', '[': '38181232', ']': '18383212', '(': '38161432', '&': '42071828260403123244',
  ',': '2311', ':': '2223|2526', ';': '2311|2526', ')': '18363412'
};
const tratti = c => (LETTERE[c] || LETTERE[c.normalize('NFD')[0]] || '0242480802').split('|').map(t => (t.match(/\d\d/g) || []).map(x => [Number(x[0]) / 4, (Number(x[1]) - 2) / 6]));

// una tela di punti: colore su colore, con i bordi sfumati
function tela(largo, alto, fondo) {
  const d = new Uint8Array(largo * alto * 3);
  for (let i = 0; i < d.length; i++) d[i] = fondo[i % 3];
  const metti = (x, y, c, quanto) => { const i = (y * largo + x) * 3; for (let k = 0; k < 3; k++) d[i + k] += (c[k] - d[i + k]) * quanto; };
  return { d,
    segmento([ax, ay], [bx, by], spesso, c) {
      const r = Math.max(spesso, 1) / 2, forza = Math.min(1, spesso), dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy, orlo = r + 1;
      for (let y = Math.max(0, Math.floor(Math.min(ay, by) - orlo)); y <= Math.min(alto - 1, Math.ceil(Math.max(ay, by) + orlo)); y++) {
        // di ogni riga solo il pezzo vicino al segmento
        let da = Math.min(ax, bx), a = Math.max(ax, bx);
        if (Math.abs(dy) > 1e-6) { const t1 = Math.max(0, Math.min(1, (y - orlo - ay) / dy)), t2 = Math.max(0, Math.min(1, (y + orlo - ay) / dy)), x1 = ax + dx * t1, x2 = ax + dx * t2; da = Math.min(x1, x2); a = Math.max(x1, x2); }
        for (let x = Math.max(0, Math.floor(da - orlo)); x <= Math.min(largo - 1, Math.ceil(a + orlo)); x++) {
          const t = l2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2)) : 0, q = r + 0.5 - Math.hypot(x - ax - dx * t, y - ay - dy * t);
          if (q > 0) metti(x, y, c, Math.min(1, q) * forza);
        }
      }
    },
    riempi(giri, c, quanto) {
      const ys = giri.flat().map(p => p[1]), SOTTO = 4, riga = new Float64Array(largo);
      for (let y = Math.max(0, Math.floor(Math.min(...ys))); y <= Math.min(alto - 1, Math.ceil(Math.max(...ys))); y++) {
        riga.fill(0);
        let sporca = false;
        for (let s = 0; s < SOTTO; s++) {
          const v = y - 0.5 + (s + 0.5) / SOTTO, tagli = [];
          for (const g of giri) for (let i = 0; i < g.length; i++) { const p = g[i], q = g[(i + 1) % g.length]; if ((p[1] <= v) !== (q[1] <= v)) tagli.push(p[0] + (v - p[1]) / (q[1] - p[1]) * (q[0] - p[0])); }
          tagli.sort((a, b) => a - b);
          for (let i = 0; i + 1 < tagli.length; i += 2) for (let x = Math.max(0, Math.floor(tagli[i])); x <= Math.min(largo - 1, Math.ceil(tagli[i + 1])); x++) { const q = Math.min(x + 0.5, tagli[i + 1]) - Math.max(x - 0.5, tagli[i]); if (q > 0) { riga[x] += q / SOTTO; sporca = true; } }
        }
        if (sporca) for (let x = 0; x < largo; x++) if (riga[x]) metti(x, y, c, Math.min(1, riga[x]) * quanto);
      }
    } };
}
const CRC = Uint32Array.from({ length: 256 }, (_, n) => { for (let i = 0; i < 8; i++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; });
const crc32 = dati => { let c = 0xffffffff; for (const x of dati) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function png(largo, alto, d) {
  const righe = Buffer.alloc((largo * 3 + 1) * alto);
  for (let y = 0; y < alto; y++) righe.set(d.subarray(y * largo * 3, (y + 1) * largo * 3), y * (largo * 3 + 1) + 1);
  const pezzo = (nome, dati) => { const b = Buffer.alloc(dati.length + 12); b.writeUInt32BE(dati.length, 0); b.write(nome, 4, 'latin1'); dati.copy(b, 8); b.writeUInt32BE(crc32(b.subarray(4, 8 + dati.length)), 8 + dati.length); return b; };
  const testa = Buffer.alloc(13);
  testa.writeUInt32BE(largo, 0); testa.writeUInt32BE(alto, 4); testa.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), pezzo('IHDR', testa), pezzo('IDAT', deflateSync(righe)), pezzo('IEND', Buffer.alloc(0))]);
}
const rgb = esa => [1, 3, 5].map(i => parseInt(esa.slice(i, i + 2), 16));
// a tratti: la linea spezzata secondo il tipo di linea, in punti
function spezza(punti, passi) {
  const fatti = []; let i = 0, resta = passi[0], ora = [punti[0]];
  for (let k = 1; k < punti.length; k++) {
    let p = punti[k - 1]; const q = punti[k];
    for (let l = Math.hypot(q[0] - p[0], q[1] - p[1]); l > 1e-9;) {
      const u = Math.min(l, resta), v = [p[0] + (q[0] - p[0]) * u / l, p[1] + (q[1] - p[1]) * u / l];
      if (i % 2 === 0) ora.push(v);
      l -= u; resta -= u; p = v;
      if (resta <= 1e-9) { if (i % 2 === 0) fatti.push(ora); i++; resta = passi[i % passi.length]; ora = [v]; }
    }
  }
  if (i % 2 === 0 && ora.length > 1) fatti.push(ora);
  return fatti;
}

export function immaginePng(m, doc, { largo = 1800, colori, fondo = '#FFFFFF' }) {
  const zona = m('espZona')(doc, 'estensioni') || { x1: 0, y1: 0, x2: 10, y2: 7 }, k = Math.min(largo / (zona.x2 - zona.x1), largo * 1.2 / (zona.y2 - zona.y1)), W = Math.max(1, Math.ceil((zona.x2 - zona.x1) * k)), H = Math.max(1, Math.ceil((zona.y2 - zona.y1) * k));
  const T = tela(W, H, rgb(fondo)), in2 = p => [(p[0] - zona.x1) * k, (zona.y2 - p[1]) * k], mm = k * doc.scala / 1000, accesi = new Set(doc.lucidi.filter(l => l.visibile).map(l => l.id));
  const linea = (punti, c, spesso, passi) => { for (const t of passi ? spezza(punti, passi) : [punti]) for (let i = 1; i < t.length; i++) T.segmento(t[i - 1], t[i], spesso, c); };
  const spezzata = m('primSpezzata'), TRATTI = m('ESP_TRATTI');
  for (const o of doc.oggetti) {
    if (!accesi.has(o.lucido)) continue;
    const stile = m('oggettoStile')(doc, o);
    for (const prim of m('oggettoPrimitive')(doc, o)) {
      const s = m('primStile')(prim, stile), c = rgb(colori(s.colore)), tipo = prim.tipoLinea || stile.tipoLinea, spesso = Math.max(0.7, s.penna * Math.min(mm, 6)), passi = TRATTI[tipo] && TRATTI[tipo].map(t => Math.max(1, t * mm));
      if (prim.p === 'testo') {
        const a = (prim.angolo || 0) * Math.PI / 180, lettere = [...String(prim.testo)], larghi = lettere.map(x => m('carLargo')(x, prim.h)), tutto = larghi.reduce((x, y) => x + y, 0);
        let x = prim.all === 'centro' ? -tutto / 2 : prim.all === 'dx' ? -tutto : 0;
        lettere.forEach((l, i) => {
          if (l !== ' ') for (const t of tratti(l)) linea(t.map(([u, v]) => { const px = x + larghi[i] * (0.12 + u * 0.76), py = v * prim.h; return in2([prim.pos[0] + px * Math.cos(a) - py * Math.sin(a), prim.pos[1] + px * Math.sin(a) + py * Math.cos(a)]); }), c, Math.max(1, prim.h * k * 0.11));
          x += larghi[i];
        });
        continue;
      }
      const curva = prim.p === 'linea' && m('primCurva')(prim), giri = curva ? [[prim.punti, prim.archi, prim.chiusa], ...(prim.isole || []).map(x => [x.punti, x.archi, true])].map(([p, archi, chiusa]) => m('disSpezzata')(m('disGiro')(p, archi, chiusa)).map(in2)) : [spezzata(prim).map(in2)];
      if (prim.riempi) T.riempi(giri, c, prim.riempi === 'pieno' ? 1 : 0.12);
      if (tipo !== 'nessuna') for (const g of giri) linea(g, c, spesso, passi);
    }
  }
  return png(W, H, T.d);
}
