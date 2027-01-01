// Quote strette: dove va il testo quando non sta fra le due linee di riferimento. Ingombri veri del carattere: nessun testo tocca un altro testo né una linea.
import test from 'node:test';
import assert from 'node:assert/strict';
import { banchetto, semplice } from './carica.mjs';

const tondo = v => JSON.parse(JSON.stringify(v, (_, x) => (typeof x === 'number' ? Math.round(x * 1e6) / 1e6 + 0 : x)));
const fai = (b, nome, argomenti) => { const r = b.esegui(nome, argomenti); assert.ok(r.ok, nome + ': ' + r.errore); return r; };
const quote = d => d.oggetti.filter(o => o.tipo === 'quota');
const testo = (b, d, o) => b.m('oggettoPrimitive')(d, o).find(x => x.p === 'testo');
const imposta = (b, scala, segno = 'tratto', unita = 'm') => b.lavoro.registro.esegui('Prepara', t => { t.documento({ scala }); t.op({ su: 'doc', fa: 'cambia', campi: { stiliQuota: [{ nome: 'S', altezzaCarta: 1.8, segno, unita, decimali: 2 }], stileQuota: 'S' } }); });
// guarda(b, d, girate): i riquadri veri dei testi, visti lungo la linea di quota; dice quali coppie si toccano e quali linee passano su un testo
function guarda(b, d, girate = 0) {
  const { m } = b, torna = p => m('matPunto')(m('matRuota')(-girate), p), h = m('altezzaVera')(quote(d)[0], d), prim = quote(d).map(o => m('oggettoPrimitive')(d, o)), male = [];
  const box = prim.map(ps => {
    const t = ps.find(x => x.p === 'testo'), p = torna(t.pos), w = m('carLargo')(t.testo, h) / 2, [su, giu] = m('carAlto')(t.testo, h), dritto = Math.cos((t.angolo - girate) * Math.PI / 180) > 0;
    return { x1: p[0] - w, x2: p[0] + w, y1: p[1] - (dritto ? giu : su), y2: p[1] + (dritto ? su : giu) };
  });
  box.forEach((r, i) => prim.forEach((ps, j) => {
    if (j > i && r.x1 < box[j].x2 && box[j].x1 < r.x2 && r.y1 < box[j].y2 && box[j].y1 < r.y2) male.push('testi ' + i + ' e ' + j);
    const dentro = { x1: r.x1 + 1e-6, x2: r.x2 - 1e-6, y1: r.y1 + 0.06 * h, y2: r.y2 - 0.06 * h };   // la punta di una freccia può sfiorare il margine sotto le cifre
    for (const l of ps) if (l.p === 'linea') { const pp = l.punti.map(torna); for (let k = 0; k + 1 < pp.length; k++) if (m('segToccaRq')(pp[k], pp[k + 1], dentro)) male.push('la linea ' + j + ' passa sul testo ' + i); }
  }));
  return male;
}

test('la pianta di sempre: muro 30, tramezzo 10, vano, tramezzo 10, muro 30; a 1:50, 1:100 e 1:200, con tratti, frecce e punti', () => {
  for (const segno of ['tratto', 'freccia', 'punto']) for (const misure of [[0.3, 0.1, 3, 0.1, 0.3], [0.3, 0.1, 0.1, 3], [3, 0.1, 0.3, 0.1, 3], [0.1, 0.1], [0.3, 3, 0.1, 1.2, 0.1, 3.5, 0.3], [0.1, 0.12, 0.1, 0.3, 0.1]]) {
    const b = banchetto(); imposta(b, 100, segno);
    let x = 0;
    fai(b, 'quoteserie', { punti: [[0, 0], ...misure.map(v => [x += v, 0])], linea: [0, 1] });
    for (const scala of [20, 50, 100, 200]) assert.deepEqual(guarda(b, { ...b.doc, scala }), [], [segno, misure.join(' '), '1:' + scala].join(', '));
  }
  // con la quota totale 7 mm più in fuori: le sue linee di riferimento passano accanto ai due capi della fila
  for (const segno of ['tratto', 'freccia', 'punto']) for (const scala of [50, 100, 200]) for (const misure of [[0.3, 0.1, 3, 0.1, 0.3], [0.3, 0.1, 0.1, 3, 0.1, 0.3], [0.1, 3, 1.2, 0.1, 0.3]]) {
    const b = banchetto(); imposta(b, scala, segno);
    let x = 0;
    fai(b, 'quoteserie', { punti: [[0, 0], ...misure.map(v => [x += v, 0])], linea: [0, 1] }); fai(b, 'quota', { da: [0, 0], a: [x, 0], linea: [0, 1 + 0.007 * scala] });
    assert.deepEqual(guarda(b, b.doc), [], ['con la totale', segno, misure.join(' '), '1:' + scala].join(', '));
  }
});

test('file a caso: in serie o una alla volta, in ordine o no, dritte, in piedi, oblique, sopra e sotto il disegno', () => {
  let seme = 7;
  const caso = () => (seme = seme * 16807 % 2147483647) / 2147483647;
  for (let giro = 0; giro < 160; giro++) {
    const b = banchetto(), { m } = b, girate = [0, 90, 37, 180][giro % 4], misure = Array.from({ length: 2 + Math.floor(caso() * 7) }, () => [0.1, 0.1, 0.12, 0.3, 0.3, 0.45, 0.8, 0.9, 1.2, 2, 3, 4.5][Math.floor(caso() * 12)]);
    imposta(b, [50, 100, 200][Math.floor(caso() * 3)], ['tratto', 'freccia', 'punto'][Math.floor(caso() * 3)], caso() < 0.7 ? 'm' : 'cm');
    let x = 0;
    const gira = p => m('matPunto')(m('matRuota')(girate), p), punti = [[0, 0], ...misure.map(v => [x += v, 0])].map(gira), linea = gira([0, caso() < 0.5 ? -1 : 1]), come = caso();
    if (come < 0.35) fai(b, 'quoteserie', { punti, linea, modo: 'allineata' });
    else for (const i of misure.map((_, k) => [come > 0.65 ? caso() : k, k]).sort((u, v) => u[0] - v[0]).map(u => u[1])) { const al = caso() < 0.3; fai(b, 'quota', { da: punti[al ? i + 1 : i], a: punti[al ? i : i + 1], linea }); }
    assert.equal(quote(b.doc).length, misure.length);
    for (const scala of [20, 50, 100, 200]) assert.deepEqual(guarda(b, { ...b.doc, scala }, girate), [], 'giro ' + giro + ', ' + misure.join(' ') + ', 1:' + scala);
  }
});

test('stili a caso: segno, lunghezze, distanze, altezza, unità, prefisso e suffisso; i testi si dispongono con le misure vere dello stile', () => {
  let seme = 11;
  const caso = () => (seme = seme * 16807 % 2147483647) / 2147483647, uno = elenco => elenco[Math.floor(caso() * elenco.length)], forse = (k, v) => (caso() < 0.5 ? { [k]: v } : {}), fra = (da, a) => Math.round((da + caso() * (a - da)) * 100) / 100;
  for (let giro = 0; giro < 240; giro++) {
    const b = banchetto(), { m } = b, girate = [0, 90, 37, 180][giro % 4], misure = Array.from({ length: 2 + Math.floor(caso() * 6) }, () => uno([0.1, 0.1, 0.12, 0.3, 0.3, 0.45, 0.8, 0.9, 1.2, 2, 3, 4.5]));
    const segno = uno(['tratto', 'freccia', 'punto', 'nessuno']), altezzaCarta = fra(1, 3.5), stile = { nome: 'A caso', altezzaCarta, segno, unita: uno(['m', 'cm', 'mm']), decimali: uno([0, 1, 2, 3]), ...(segno === 'freccia' ? forse('aperta', true) : {}), ...forse('segnoLungo', fra(0.5, 4)), ...forse('segnoPenna', fra(0.1, 0.5)), ...forse('prosegue', fra(0, 3)),
      ...forse('oltre', fra(0, 4)), ...forse('distacco', fra(0, 4)), ...forse('lungoRif', fra(1, 9)), ...forse('stacco', fra(0.35 * altezzaCarta, 2)), ...forse('prefisso', uno(['L ', 'circa ', '~'])), ...forse('suffisso', uno([' cm', ' m', ' (netti)'])) };
    b.lavoro.registro.esegui('Prepara', t => { t.documento({ scala: uno([50, 100, 200]) }); t.op({ su: 'doc', fa: 'cambia', campi: { stiliQuota: [stile], stileQuota: 'A caso' } }); });
    let x = 0;
    const gira = p => m('matPunto')(m('matRuota')(girate), p), punti = [[0, 0], ...misure.map(v => [x += v, 0])].map(gira);
    fai(b, 'quoteserie', { punti, linea: gira([0, caso() < 0.5 ? -1 : 1]), modo: 'allineata' });
    for (const scala of [20, 50, 100, 200]) assert.deepEqual(guarda(b, { ...b.doc, scala }, girate), [], 'giro ' + giro + ', 1:' + scala + ', ' + misure.join(' ') + ', ' + JSON.stringify(stile));
  }
});

test('un testo che ci sta non si muove; da sola una stretta scrive fuori, sopra o sotto secondo dove sta ciò che misura', () => {
  const b = banchetto(); imposta(b, 100);
  const una = (a, linea) => { fai(b, 'quota', { da: [0, 0], a, linea }); const o = quote(b.doc).at(-1), t = tondo(testo(b, b.doc, o).pos); fai(b, 'annulla', {}); return [o.lato, o.riga, ...t]; };
  assert.deepEqual(una([3, 0], [0, 1]), [undefined, undefined, 1.5, 1.063]);
  assert.deepEqual(una([0.1, 0], [0, 1]), [undefined, undefined, 0.05, 1.288]);    // 1,6 altezze sopra la linea
  assert.deepEqual(una([0.1, 0], [0, -1]), [undefined, undefined, 0.05, -1.288]);
  // le quote di prima non hanno i campi: valgono lo stesso, e il comando le mette in ordine
  const vecchie = [[0, 0.3], [0.3, 0.4], [0.4, 0.5]].map(([x, y]) => b.lavoro.registro.esegui('Vecchia', t => t.aggiungi({ tipo: 'quota', da: [x, 0], a: [y, 0], linea: [0, 1], modo: 'allineata', stile: 'S' })) && quote(b.doc).at(-1).id);
  assert.notDeepEqual(guarda(b, b.doc), []);
  const r = fai(b, 'testoquota', { oggetti: vecchie });
  assert.match(r.messaggio, /testi rimessi al posto automatico/); assert.deepEqual(guarda(b, b.doc), []);
  assert.equal(fai(b, 'testoquota', { oggetti: vecchie }).messaggio, 'I testi sono già al loro posto');
});

test('una quota nuova accanto ad altre le mette in ordine nello stesso passo; un testo a mano e un lucido bloccato non si toccano', () => {
  const b = banchetto(); imposta(b, 100);
  fai(b, 'quota', { da: [0, 0], a: [0.1, 0], linea: [0, 1] });
  const prima = quote(b.doc)[0], r = fai(b, 'quota', { da: [0.1, 0], a: [0.2, 0], linea: [0, 1] });
  assert.deepEqual(semplice(r.esito.cambiati), [prima.id]);
  assert.deepEqual(tondo(quote(b.doc).map(o => [o.lato, o.riga])), [[-1, 0], [1, 0]]);
  fai(b, 'annulla', {});
  assert.deepEqual(semplice(quote(b.doc)), [semplice(prima)], 'un solo Annulla');
  fai(b, 'testoquota', { oggetti: [prima.id], punto: [-1, 2] });
  fai(b, 'quota', { da: [0.1, 0], a: [0.2, 0], linea: [0, 1] });
  assert.deepEqual(tondo(quote(b.doc)[0].testoIn), [-1, 2]); assert.equal(quote(b.doc)[0].lato, undefined);
  const c = banchetto(); imposta(c, 100); fai(c, 'quota', { da: [0, 0], a: [0.1, 0], linea: [0, 1] });
  c.lavoro.registro.esegui('Blocca', t => { const altro = t.lucido.aggiungi({ nome: 'ALTRO', colore: 'blu' }); t.lucido.cambia(quote(c.doc)[0].lucido, { bloccato: true }); t.documento({ corrente: altro }); });
  fai(c, 'quota', { da: [0.1, 0], a: [0.2, 0], linea: [0, 1] });
  assert.deepEqual([quote(c.doc)[0].lato, quote(c.doc)[1].lato], [undefined, 1]);
});

test('SVG e finestre di tavola: il testo sta dove lo mette la scala con cui si guarda', () => {
  const b = banchetto(); imposta(b, 100);
  fai(b, 'quoteserie', { punti: [0, 0.3, 0.4, 3.4].map(x => [x, 0]), linea: [0, 1] }); fai(b, 'tavola', { azione: 'nuova', nome: 'Pianta' });
  const f = b.doc.tavole[0].finestre[0], primo = d => tondo(b.m('disTestoCentro')(quote(d)[0], d))[0];
  for (const scala of [50, 200]) { const visto = b.m('tavDocFinestra')(b.doc, { ...f, scala }); assert.equal(primo(visto), primo({ ...b.doc, scala })); assert.deepEqual(guarda(b, visto), []); }
  assert.ok(primo(b.doc) < 0, 'a 1:100 il muro da 30 scrive di fianco'); assert.equal(primo({ ...b.doc, scala: 20 }), 0.15, 'a 1:20 il testo ci sta e torna in mezzo');
  const svg = b.m('espSvg')(b.doc).svg, scritte = [...svg.matchAll(/<text[^>]*>/g)].map(x => x[0]);
  assert.equal(scritte.length, 3);
});

test('da una linea di base le strette scrivono di fianco, lontano dalle linee di riferimento delle altre', () => {
  const b = banchetto(); imposta(b, 100);
  fai(b, 'quotebase', { punti: [[0, 0], [0.3, 0], [0.4, 0], [3, 0]], linea: [0, 1] });
  assert.deepEqual(tondo(quote(b.doc).map(o => [o.lato ?? 0, o.riga ?? 1])), [[-1, 0], [-1, 0], [0, 1]]);
  for (const scala of [50, 100, 200]) assert.deepEqual(guarda(b, { ...b.doc, scala }).filter(x => x.startsWith('testi')), []);
});

test('le frecce che non stanno vanno fuori e guardano verso l\'interno', () => {
  const b = banchetto(); imposta(b, 100, 'freccia');
  for (const [largo, verso] of [[3, -1], [0.3, 1]]) {
    fai(b, 'quota', { da: [0, 0], a: [largo, 0], linea: [0, 1] });
    const [prima] = b.m('oggettoPrimitive')(b.doc, quote(b.doc).at(-1)).filter(x => x.riempi === 'pieno');
    assert.deepEqual(tondo(prima.punti[0]), [0, 1], 'la punta sta sulla linea di riferimento');
    assert.equal(Math.sign(prima.punti[0][0] - prima.punti[1][0]), verso);
  }
});

test('il testo a mano: con la maniglia, segue la quota, si rispecchia, torna automatico', () => {
  const b = banchetto(); imposta(b, 100);
  fai(b, 'muro', { punti: [[0, 0], [4, 0]], spessore: 0.3 }); const m1 = b.doc.oggetti.at(-1).id; fai(b, 'quota', { da: [0, 0.15], a: [4, 0.15], linea: [0, 1] });
  const q = () => quote(b.doc)[0], centro = () => tondo(b.m('disTestoCentro')(q(), b.doc)), c0 = centro();
  fai(b, 'maniglia', { oggetti: [q().id], da: c0, a: [5, 2] });
  assert.deepEqual([centro(), tondo(q().testoIn)], [[5, 2], [5, 2]]);
  assert.equal(b.m('oggettoPrimitive')(b.doc, q()).filter(x => x.p === 'linea').length, 6, 'un filo lo lega alla sua quota');
  fai(b, 'sposta', { oggetti: [m1], da: [0, 0], a: [1, 1] });
  assert.deepEqual(centro(), [6, 3], 'il muro si sposta, la quota lo segue e il testo con lei');
  fai(b, 'specchia', { oggetti: [m1, q().id], da: [0, 0], a: [0, 1], cancella: true });
  assert.deepEqual(centro(), [-6, 3]);
  fai(b, 'stira', { oggetti: [q().id], angolo1: [-7, -1], angolo2: [0, 6], da: [0, 0], a: [0, 1] });
  assert.deepEqual(centro(), [-6, 4]);
  fai(b, 'testoquota', { oggetti: [q().id] });
  assert.equal(q().testoIn, undefined);
  // anche un angolo stretto scrive fuori dall'arco, e il suo testo si sposta
  fai(b, 'quotaangolo', { vertice: [20, 0], da: [21, 0], a: [21, 0.1], linea: [21, 0.05] });
  const ang = b.doc.oggetti.at(-1); assert.ok(Math.hypot(...b.m('pMeno')(testo(b, b.doc, ang).pos, [20, 0])) > 1.1);
  fai(b, 'testoquota', { oggetti: [ang.id], punto: [22, 1] });
  assert.deepEqual(tondo(b.m('disTestoCentro')(b.doc.oggetti.at(-1), b.doc)), [22, 1]);
});

test('DXF: il centro del testo e il segno "messo a mano"; riletto torna allo stesso posto; una fila di un altro programma si mette in ordine', () => {
  const b = banchetto(); imposta(b, 100);
  fai(b, 'quoteserie', { punti: [0, 0.3, 0.4, 0.5, 3.5, 3.6].map(x => [x, 0]), linea: [0, 1] });
  fai(b, 'quota', { da: [0, 0], a: [3.6, 0], linea: [0, 2] }); fai(b, 'testoquota', { oggetti: [quote(b.doc).at(-1).id], punto: [5, 2.5] });
  fai(b, 'quotaangolo', { vertice: [20, 0], da: [23, 0], a: [22, 2], linea: [22, 1] }); fai(b, 'testoquota', { oggetti: [b.doc.oggetti.at(-1).id], punto: [24, 3] });
  const file = b.m('dxfScrivi')(b.doc).testo, posti = d => tondo(d.oggetti.filter(o => /^quota/.test(o.tipo)).map(o => b.m('disTestoCentro')(o, d))), segni = [...file.matchAll(/AcDbDimension\r?\n[\s\S]*? 70\r?\n\s*(\d+)/g)].map(x => Number(x[1]) & 128);
  assert.deepEqual(segni, [128, 128, 128, 0, 128, 128, 128]);
  const letto = b.m('dxfLeggi')(file).doc;
  assert.deepEqual(posti(letto).map(p => p.map(v => Math.round(v * 1e4) / 1e4)), posti(b.doc).map(p => p.map(v => Math.round(v * 1e4) / 1e4)));
  assert.deepEqual(tondo(quote(letto).map(o => [o.lato, o.riga])), tondo(quote(b.doc).map(o => [o.lato, o.riga])));
  assert.deepEqual(tondo(quote(letto).at(-1).testoIn), [5, 2.5]);
  // lo stesso file senza il segno: i posti li decide lucido, e nessun testo si tocca
  const altro = b.m('dxfLeggi')(file.replace(/( 70\r?\n\s*)(160|161|165)(?=\r?\n)/g, (_, a, n) => a + (n - 128))).doc;
  assert.ok(quote(altro).every(o => !o.testoIn)); assert.deepEqual(guarda(b, { ...altro, scala: 100 }), []);
});
