// Quote di angoli, raggi e diametri, in serie e da una linea di base; stili; quote che seguono ciò che misurano. Numeri che si rifanno a mano.
import test from 'node:test';
import assert from 'node:assert/strict';
import { banchetto, semplice } from './carica.mjs';

const tondo = v => JSON.parse(JSON.stringify(v, (_, x) => (typeof x === 'number' ? Math.round(x * 1e6) / 1e6 + 0 : x)));
const uguale = (a, b, detto) => assert.deepEqual(tondo(semplice(a)), tondo(b), detto);
const fai = (b, nome, argomenti) => { const r = b.esegui(nome, argomenti); assert.ok(r.ok, nome + ': ' + r.errore); return r; };
const no = (b, nome, argomenti, detto) => { const r = b.esegui(nome, argomenti); assert.equal(r.ok, false); assert.match(r.errore, detto); };
const ultimo = b => b.oggetti().at(-1), crea = (b, nome, argomenti) => { fai(b, nome, argomenti); return ultimo(b).id; }, prendi = (b, id) => b.oggetti().find(o => o.id === id);
const prim = (b, id) => b.m('oggettoPrimitive')(b.doc, prendi(b, id)), scritta = (b, id) => prim(b, id).find(x => x.p === 'testo').testo;
const valore = (b, id) => b.m('disQuotaGeometria')(prendi(b, id)).valore, angolo = (b, id) => b.m('disAngolare')(prendi(b, id)).valore;

test('quota di un angolo: dei quattro fra due rette quello dove sta il punto; oltre 180 gradi con i tre punti', () => {
  const b = banchetto(), l1 = crea(b, 'linea', { punti: [[1, 0], [4, 0]] }), l2 = crea(b, 'linea', { punti: [[1, 1], [3, 3]] });
  for (const [linea, gradi, testo] of [[[2, 0.8], 45, '45,00°'], [[-1, 0.8], 135, '135,00°'], [[-2, -0.4], 45, '45,00°'], [[1, -1], 135, '135,00°']]) {
    const id = crea(b, 'quotaangolo', { oggetto1: l1, oggetto2: l2, linea });
    uguale([angolo(b, id), scritta(b, id), prendi(b, id).vertice], [gradi, testo, [0, 0]], linea.join(';'));
  }
  // tre punti: l'angolo dentro e il suo resto a 360, secondo dove passa l'arco
  uguale(['a', 'b'].map((_, i) => { b.riga('DAN', 'P', '10;0', '12;0', '10;2', i ? '9;-1' : '11;1'); return angolo(b, ultimo(b).id); }), [90, 270]);
  // un arco basta da solo: da 350 a 20 gradi sono 30
  const arco = crea(b, 'arco', { punti: [[20, 0], [20 + 2 * Math.cos(Math.PI / 18), -2 * Math.sin(Math.PI / 18)], [20 + Math.cos(Math.PI / 9), Math.sin(Math.PI / 9)]], modo: 'centro' }), q = crea(b, 'quotaangolo', { oggetto1: arco, linea: [23, 0] });
  uguale([angolo(b, q), scritta(b, q)], [30, '30,00°']);
  // guidato: due clic sui lati
  b.riga('DAN', l1, l2, '2;0,8'); uguale(angolo(b, ultimo(b).id), 45);
  const l3 = crea(b, 'linea', { punti: [[0, 5], [4, 5]] });
  no(b, 'quotaangolo', { oggetto1: l1, oggetto2: l3, linea: [1, 1] }, /paralleli/);
  no(b, 'quotaangolo', { oggetto1: l1, linea: [1, 1] }, /serve un arco/);
  no(b, 'quotaangolo', { vertice: [0, 0], da: [1, 0], a: [2, 0], linea: [1, 1] }, /stessa direzione/);
});

test('raggio e diametro: di un cerchio, di un arco, del lato curvo di una polilinea; testo dentro o fuori', () => {
  const b = banchetto(), c = crea(b, 'cerchio', { centro: [3, 4], raggio: 2.5 });
  const r = crea(b, 'quotaraggio', { oggetto: c, linea: [6, 8] }), d = crea(b, 'quotadiametro', { oggetto: c, linea: [3, 5] });
  uguale([scritta(b, r), scritta(b, d)], ['R 2,50', '⌀ 5,00']);
  // direzione 3;4 dal centro: il bordo è a 3+1,5 ; 4+2
  uguale(b.m('disRaggiale')(prendi(b, r)).bordo, [4.5, 6]);
  uguale(prim(b, r)[0].punti[0], [3, 4], 'il raggio parte dal centro');
  uguale(prim(b, d)[0].punti, [[3, 1.5], [3, 6.5]], 'il diametro va da un lato all\'altro');
  const p = crea(b, 'polilinea', { punti: [[10, 0], [14, 0]], archi: [180] });   // mezzo giro di raggio 2
  b.riga('DRA', p, '12;-5'); uguale([scritta(b, ultimo(b).id), ultimo(b).centro], ['R 2,00', [12, 0]]);
  no(b, 'quotaraggio', { oggetto: crea(b, 'linea', { punti: [[0, 0], [1, 0]] }), linea: [1, 1] }, /cerchio, un arco/);
});

test('in serie: 1,00 + 0,30 + 2,70 = 4,00 sulla stessa linea; si continua dalla parte del punto nuovo', () => {
  const b = banchetto();
  const r = fai(b, 'quoteserie', { punti: [[0, 0], [1, 0.2], [1.3, 0], [4, 0]], linea: [2, -1] });
  uguale(b.oggetti().map(q => [valore(b, q.id), q.modo, b.m('disQuotaGeometria')(q).q1[1]]), [[1, 'orizzontale', -1], [0.3, 'orizzontale', -1], [2.7, 'orizzontale', -1]]);
  assert.equal(r.messaggio, '3 quote, in tutto 4,00 m');
  b.riga('DCO', '6;0', '6,5;0', '');   // continua dall'ultima
  uguale(b.oggetti().slice(3).map(q => valore(b, q.id)), [2, 0.5]);
  fai(b, 'quoteserie', { quota: b.oggetti()[0].id, punti: [[-2, 0]] });
  uguale([ultimo(b).da, ultimo(b).a], [[0, 0], [-2, 0]], 'verso sinistra si parte dall\'altro capo');
  // una fila orizzontale con la linea data molto di lato: la misura non può essere zero
  fai(b, 'quoteserie', { punti: [[6, 0], [7, 0], [9, 0]], linea: [0, -0.5] }); uguale([ultimo(b).modo, valore(b, ultimo(b).id)], ['orizzontale', 2]);
  // guidato, fila nuova, con un punto tolto
  b.riga('DCO', 'N', '0;10', '3;10', '9;9', 'I', '5;10', '', '0;11'); uguale(b.oggetti().slice(-2).map(q => valore(b, q.id)), [3, 2]);
  no(b, 'quoteserie', { punti: [[0, 0]] }, /almeno due punti/);
});

test('da una linea di base: tutte dallo stesso punto, le linee a 7 mm di carta verso fuori', () => {
  const b = banchetto();
  fai(b, 'quotebase', { punti: [[0, 0], [1, 0], [2.5, 0], [4, 0]], linea: [2, -1] });
  uguale(b.oggetti().map(q => [valore(b, q.id), b.m('disQuotaGeometria')(q).q1]), [[1, [0, -1]], [2.5, [0, -1.7]], [4, [0, -2.4]]], 'scala 1:100: 7 mm sono 0,70 m');
  fai(b, 'scaladisegno', { scala: '50' }); fai(b, 'quota', { da: [0, 5], a: [1, 5], linea: [0.5, 6], modo: 'orizzontale' });
  b.riga('DBA', 'P', '10', '3;5', '');
  uguale([valore(b, ultimo(b).id), b.m('disQuotaGeometria')(ultimo(b)).q1], [3, [0, 6.5]], 'scala 1:50: 10 mm sono 0,50 m, dalla parte opposta all\'oggetto');
});

test('stili: segno, unità, decimali e altezza sulla carta; cambiato lo stile cambiano le sue quote', () => {
  const b = banchetto();
  const prima = crea(b, 'quota', { da: [0, 0], a: [4.4, 0], linea: [2, -1] });
  uguale(['stile' in prendi(b, prima), 'stiliQuota' in b.doc], [false, false], 'senza stili un disegno resta com\'era');
  b.riga('DST', 'Imposta', 'Esecutivo', 'Freccia', '2', 'cm', '0', '');
  uguale(b.doc.stiliQuota, [{ nome: 'Esecutivo', altezzaCarta: 2, segno: 'freccia', unita: 'cm', decimali: 0 }]);
  const q = crea(b, 'quota', { da: [0, 0], a: [4.4, 0], linea: [2, -2] }), h = () => prim(b, q).find(x => x.p === 'testo').h;
  uguale([scritta(b, prima), scritta(b, q), prendi(b, q).stile, h()], ['4,40', '440', 'Esecutivo', 0.2]);
  assert.ok(prim(b, q).some(x => x.riempi === 'pieno'), 'le frecce sono piene');
  fai(b, 'stilequota', { nome: 'esecutivo', unita: 'mm', carta: 3, segno: 'punto' });
  uguale([scritta(b, q), h(), b.doc.stiliQuota.length, b.doc.stiliQuota[0].decimali], ['4400', 0.3, 1, 0], 'il nome non guarda le maiuscole; ciò che non si dice resta');
  // l'altezza propria della quota vince
  fai(b, 'proprieta', { oggetti: [q], campo: 'altezzaCarta', valore: '1,8' }); uguale(h(), 0.18);
  fai(b, 'stilequota', { azione: 'applica', nome: 'Esecutivo', oggetti: [prima, q] }); uguale([scritta(b, prima), h()], ['4400', 0.3]);
  fai(b, 'stilequota', { azione: 'corrente' }); uguale('stile' in prendi(b, crea(b, 'quota', { da: [0, 0], a: [1, 0], linea: [0, 1] })), false);
  uguale(prendi(b, crea(b, 'quota', { da: [0, 0], a: [1, 0], linea: [0, 1], stile: 'ESECUTIVO' })).stile, 'Esecutivo');
  no(b, 'quota', { da: [0, 0], a: [1, 0], linea: [0, 1], stile: 'Altro' }, /non c'è\. Ci sono: Tratto obliquo, Frecce, Esecutivo/);
  no(b, 'stilequota', { nome: 'X', decimali: 1.5 }, /numero intero/);
  assert.equal(b.m('docControlla')(b.doc).stiliQuota.length, 1, 'lo stile si salva con il disegno');
  // eliminato: le quote restano, metri e tratti, con la stessa altezza
  fai(b, 'stilequota', { azione: 'elimina', nome: 'Esecutivo' }); uguale([scritta(b, q), h(), 'stiliQuota' in b.doc], ['4,40', 0.3, false]);
  b.esegui('annulla'); uguale([scritta(b, q), b.doc.stiliQuota.length], ['4400', 1]);
  // uno stile scritto male da un altro programma non rompe nulla
  const rotto = b.m('docControlla')({ ...semplice(b.doc), stiliQuota: [{ nome: 'Esecutivo', segno: 'stella' }, null] }); uguale(b.m('disQuotaTesto')(rotto.oggetti.find(o => o.id === q), rotto), '4,40');
});

test('la quota segue: un capo stirato, l\'oggetto spostato, il muro allungato, la polilinea', () => {
  const b = banchetto(), l = crea(b, 'linea', { punti: [[0, 0], [4, 0]] }), q = crea(b, 'quota', { da: [0, 0], a: [4, 0], linea: [2, -1], modo: 'orizzontale' });
  uguale(prendi(b, q).segue, { da: [l], a: [l] });
  fai(b, 'sposta', { oggetti: [l], da: [0, 0], a: [1, 2] });
  uguale([prendi(b, q).da, prendi(b, q).a, prendi(b, q).linea], [[1, 2], [5, 2], [2, 1]], 'la linea di quota tiene la distanza di 1,00');
  b.esegui('annulla'); uguale(prendi(b, q).da, [0, 0], 'un passo solo si annulla insieme');
  fai(b, 'stira', { angolo1: [3, -0.5], angolo2: [5, 0.5], da: [0, 0], a: [1.5, 0] }); uguale(valore(b, q), 5.5);
  // l'allineata gira con ciò che misura
  const s = crea(b, 'linea', { punti: [[10, 0], [14, 0]] }), al = crea(b, 'quota', { da: [10, 0], a: [14, 0], linea: [12, -1], modo: 'allineata' });
  fai(b, 'ruota', { oggetti: [s], centro: [10, 0], angolo: 90 });
  uguale([prendi(b, al).a, valore(b, al), b.m('disQuotaGeometria')(prendi(b, al)).q1], [[10, 4], 4, [11, 0]]);
  // il punto medio, e un vertice di polilinea
  const p = crea(b, 'polilinea', { punti: [[20, 0], [24, 0], [24, 3]], chiusa: false }), m = crea(b, 'quota', { da: [22, 0], a: [24, 3], linea: [25, 1], modo: 'verticale' });
  fai(b, 'maniglia', { oggetti: [p], da: [24, 3], a: [24, 5] }); uguale(valore(b, m), 5);
  // un muro: gli spigoli
  const w = crea(b, 'muro', { punti: [[0, 20], [5, 20]], spessore: 0.3 }), x = b.m('disAncore')(b.doc, prendi(b, w)).filter(a => a.tipo === 'estremo' && a.p[1] < 19.9).map(a => a.p).sort((a, c) => a[0] - c[0]);
  const qm = crea(b, 'quota', { da: x[0], a: x.at(-1), linea: [2, 19], modo: 'orizzontale' }); uguale(valore(b, qm), 5);
  fai(b, 'maniglia', { oggetti: [w], da: [5, 20], a: [6.2, 20] }); uguale(valore(b, qm), 6.2);
  fai(b, 'proprieta', { oggetti: [w], campo: 'spessore', valore: '0,5' }); uguale(prendi(b, qm).da, [0, 19.75], 'più spesso: lo spigolo scende di 0,10');
  // un altro muro in fondo cambia lo spigolo: la quota resta sul muro
  fai(b, 'muro', { punti: [[6.2, 20], [6.2, 24]], spessore: 0.4 }); assert.ok(Math.abs(valore(b, qm) - 6.2) <= 0.2 + 1e-9 && prendi(b, qm).segue.a[0] === w);
});

test('la quota smette di seguire, e lo dice: oggetto cancellato, quota mossa da sola, sciolta; copiata con l\'oggetto segue la copia', () => {
  const b = banchetto(), l = crea(b, 'linea', { punti: [[0, 0], [4, 0]] }), q = crea(b, 'quota', { da: [0, 0], a: [4, 0], linea: [2, -1] });
  fai(b, 'copia', { oggetti: [l, q], da: [0, 0], a: [0, 10] });
  const [l2, q2] = b.oggetti().slice(-2); uguale(q2.segue, { da: [l2.id], a: [l2.id] });
  fai(b, 'sposta', { oggetti: [l2.id], da: [0, 0], a: [1, 0] }); uguale([prendi(b, q2.id).da, prendi(b, q).da], [[1, 10], [0, 0]]);
  fai(b, 'sposta', { oggetti: [q2.id], da: [0, 0], a: [0, 3] }); uguale(['segue' in prendi(b, q2.id), prendi(b, q2.id).da], [false, [1, 13]], 'spostata da sola non segue più');
  // solo il testo spostato: la quota continua a seguire
  fai(b, 'maniglia', { oggetti: [q], da: b.m('manDi')(b.doc, prendi(b, q)).find(m => m.nome === 'linea').p, a: [2, -2] }); assert.ok(prendi(b, q).segue);
  fai(b, 'cancella', { oggetti: [l] }); uguale(['segue' in prendi(b, q), valore(b, q)], [false, 4], 'resta dov\'è');
  b.esegui('annulla'); assert.ok(prendi(b, q).segue);
  fai(b, 'legaquote', { oggetti: [q], azione: 'sciogli' }); fai(b, 'sposta', { oggetti: [l], da: [0, 0], a: [1, 1] }); uguale(prendi(b, q).da, [0, 0]);
  b.esegui('annulla'); const r = fai(b, 'legaquote', { oggetti: [q] }); assert.equal(r.messaggio, '1 quota segue ciò che misura');
  const sola = crea(b, 'quota', { da: [50, 50], a: [51, 50], linea: [50, 49] }); assert.equal(fai(b, 'legaquote', { oggetti: [sola] }).messaggio, '0 quote seguono ciò che misurano; 1 non ha nulla sotto i suoi punti');
  uguale('segue' in prendi(b, crea(b, 'quota', { da: [0, 0], a: [4, 0], linea: [2, 1], segui: false })), false);
});

test('angoli e raggi seguono i loro lati', () => {
  const b = banchetto(), l1 = crea(b, 'linea', { punti: [[0, 0], [4, 0]] }), l2 = crea(b, 'linea', { punti: [[0, 0], [3, 3]] }), q = crea(b, 'quotaangolo', { oggetto1: l1, oggetto2: l2, linea: [2, 0.8] }), raggio = Math.hypot(2, 0.8);
  fai(b, 'ruota', { oggetti: [l2], centro: [0, 0], angolo: 30 }); uguale([angolo(b, q), b.m('disAngolare')(prendi(b, q)).r], [75, raggio]);
  fai(b, 'ruota', { oggetti: [l2], centro: [0, 0], angolo: 85 }); uguale(angolo(b, q), 160, 'oltre il quarto di giro resta l\'angolo giusto');
  fai(b, 'sposta', { oggetti: [l1, l2], da: [0, 0], a: [7, 1] }); uguale([prendi(b, q).vertice, angolo(b, q)], [[7, 1], 160]);
  fai(b, 'sposta', { oggetti: [l1, l2, q], da: [0, 0], a: [1, 1] }); uguale([prendi(b, q).vertice, !!prendi(b, q).segue], [[8, 2], true]);
  fai(b, 'cancella', { oggetti: [l2] }); uguale(['segue' in prendi(b, q), angolo(b, q)], [false, 160]);
  // tre punti presi sui vertici di una polilinea
  const p = crea(b, 'polilinea', { punti: [[20, 0], [24, 0], [20, 4]], chiusa: true }), t = crea(b, 'quotaangolo', { vertice: [20, 0], da: [24, 0], a: [20, 4], linea: [21, 1] });
  fai(b, 'maniglia', { oggetti: [p], da: [20, 4], a: [24, 4] }); uguale(angolo(b, t), 45);
  // raggio: fuori il testo tiene la distanza dal bordo, dentro la proporzione
  const c = crea(b, 'cerchio', { centro: [0, 30], raggio: 2 }), r = crea(b, 'quotaraggio', { oggetto: c, linea: [3, 30] }), d = crea(b, 'quotadiametro', { oggetto: c, linea: [0, 31] });
  fai(b, 'proprieta', { oggetti: [c], campo: 'raggio', valore: '5' }); uguale([scritta(b, r), prendi(b, r).linea, scritta(b, d), prendi(b, d).linea], ['R 5,00', [6, 30], '⌀ 10,00', [0, 32.5]]);
  fai(b, 'sposta', { oggetti: [c], da: [0, 0], a: [1, 0] }); uguale(prendi(b, r).centro, [1, 30]);
  fai(b, 'cancella', { oggetti: [c] }); uguale(['segue' in prendi(b, r), scritta(b, r)], [false, 'R 5,00']);
});

test('spostate, girate, specchiate e scalate insieme al disegno; coordinate grandi', () => {
  const O = [512345.67, 4987654.32], b = banchetto(), su = (x, y) => [O[0] + x, O[1] + y];
  const c = crea(b, 'cerchio', { centro: su(0, 0), raggio: 2 }), r = crea(b, 'quotaraggio', { oggetto: c, linea: su(3, 0) }), l1 = crea(b, 'linea', { punti: [su(5, 0), su(9, 0)] }), l2 = crea(b, 'linea', { punti: [su(5, 0), su(5, 4)] }), q = crea(b, 'quotaangolo', { oggetto1: l1, oggetto2: l2, linea: su(6, 1) }), k = crea(b, 'quota', { da: su(5, 0), a: su(9, 0), linea: su(6, -1) });
  const tutti = [c, r, l1, l2, q, k], circa = (a, v, detto) => assert.ok(Math.abs(a - v) < 1e-6, detto + ': ' + a);
  const guarda = (raggio, lungo) => { circa(angolo(b, q), 90, 'angolo'); circa(prendi(b, r).raggio, raggio, 'raggio'); circa(valore(b, k), lungo, 'lunghezza'); assert.ok([r, q, k].every(id => prendi(b, id).segue), 'seguono ancora'); };
  guarda(2, 4);
  fai(b, 'ruota', { oggetti: tutti, centro: O, angolo: 33 }); guarda(2, 4);
  fai(b, 'specchia', { oggetti: tutti, da: O, a: su(1, 1), cancella: true }); guarda(2, 4);
  fai(b, 'scala', { oggetti: tutti, centro: O, fattore: 2 }); guarda(4, 8);
});

test('DXF: angoli, raggi e diametri sono DIMENSION e tornano uguali; angolo fra due lati di AutoCAD; stile come DIMSTYLE', () => {
  const b = banchetto(), c = crea(b, 'cerchio', { centro: [3, 4], raggio: 2.5 });
  fai(b, 'quotaangolo', { vertice: [0, 0], da: [4, 0], a: [0, 3], linea: [1, 1], testo: 'retto' }); fai(b, 'quotaangolo', { vertice: [0, 0], da: [4, 0], a: [0, 3], linea: [-1, -1] });
  fai(b, 'quotaraggio', { oggetto: c, linea: [7, 7] }); fai(b, 'quotadiametro', { oggetto: c, linea: [0, 0] });
  const giro = perDwg => b.m('dxfLeggi')(b.m('dxfScrivi')(b.doc, perDwg ? { versione: 'AC1015', perLibreDWG: true } : {}).testo).doc.oggetti.slice(1).map(({ id, ...o }) => o);
  const atteso = b.oggetti().slice(1).map(({ id, segue, altezzaCarta, ...o }) => o), ordina = l => l.map(o => Object.fromEntries(Object.entries(o).sort()));
  assert.deepEqual(tondo(ordina(semplice(giro()))), tondo(ordina(atteso))); assert.deepEqual(tondo(ordina(semplice(giro(true)))), tondo(ordina(atteso)));
  const due = b.m('dxfScrivi')(b.doc).testo.replace(/\r\n 70\r\n37\r\n/, '\r\n 70\r\n34\r\n').split('\r\nAcDb3PointAngularDimension\r\n');
  // la quota fra due lati: 13 e 14 il primo, 15 e 10 il secondo, 16 l'arco. Lati y = 0 e x = 0, arco nel quarto in alto a sinistra
  const voci = (...v) => v.flatMap(([k, [x, y]]) => [' ' + k, x, ' ' + (k + 10), y]).join('\r\n');
  const testo = due[0].replace(/(100\r\nAcDbDimension\r\n[^]*?\r\n 10\r\n)[^\r]*\r\n 20\r\n[^\r]*/, '$10.0\r\n 20\r\n5.0') + '\r\nAcDb2LineAngularDimension\r\n' + voci([13, ['1.0', '0.0']], [14, ['4.0', '0.0']], [15, ['0.0', '2.0']], [16, ['-1.0', '1.0']]) + '\r\n  0' + due[1].slice(due[1].indexOf('\r\n  0') + 5) + due.slice(2).map(x => '\r\nAcDb3PointAngularDimension\r\n' + x).join('');
  const letta = b.m('dxfLeggi')(testo).doc.oggetti[1]; uguale([letta.tipo, letta.vertice, b.m('disAngolare')(letta).valore], ['quota-angolare', [0, 0], 90]); assert.ok(letta.da[0] < 0 && letta.a[1] > 0);
  fai(b, 'stilequota', { nome: 'Cm', unita: 'cm', decimali: 0 }); fai(b, 'quota', { da: [0, 0], a: [4, 0], linea: [0, -1] });
  assert.match(b.m('dxfScrivi')(b.doc).testo.replace(/\r\n\s*/g, ' '), / 2 Cm 70 0 40 0\.1 .*144 100\.0 .* 271 0 .* 0 DIMENSION .* 3 Cm 100 AcDbAlignedDimension/);
});

test('le quote non sono limiti né contorni: il clic dentro un\'area non le vede, la nuova aggancia solo i suoi punti', () => {
  const b = banchetto(), r = crea(b, 'polilinea', { punti: [[0, 0], [4, 0], [4, 4], [0, 4]], chiusa: true });
  fai(b, 'quotaangolo', { vertice: [0, 0], da: [4, 0], a: [0, 4], linea: [2, 2] });
  fai(b, 'tratteggio', { dentro: [[0.5, 0.5]], motivo: 'pieno' }); uguale([b.m('disAreaNetta')(ultimo(b)), ultimo(b).segue], [16, { contorno: [r] }]);
  uguale(fai(b, 'legaquote', { oggetti: b.oggetti().map(o => o.id) }).messaggio, '1 quota segue ciò che misura');
});

test('esplosa, una quota lascia linee, frecce piene e testo dove stavano', () => {
  const b = banchetto(), c = crea(b, 'cerchio', { centro: [0, 0], raggio: 2 }), q = crea(b, 'quotadiametro', { oggetto: c, linea: [0, 1] });
  fai(b, 'esplodi', { oggetti: [q] });
  const o = b.oggetti().slice(1); uguale(o.map(x => x.tipo).sort(), ['linea', 'testo', 'tratteggio', 'tratteggio']); uguale(o.find(x => x.tipo === 'testo').testo, '⌀ 4,00');
});

test('muri curvi, pilastri e portefinestre si quotano: raggio delle facce, centro del pilastro, estremi del vano', () => {
  const b = banchetto(), m = crea(b, 'muro', { punti: [[6, 0], [6, 4]], passa: [8, 2], spessore: 0.3 });
  b.riga('DRA', m, '7;2');
  const facce = [1.85, 2.15], r = ultimo(b); assert.ok(facce.some(x => Math.abs(x - r.raggio) < 1e-9)); uguale([r.centro, r.segue], [[6, 2], { oggetto: [m] }]);
  fai(b, 'sposta', { oggetti: [m], da: [0, 0], a: [1, 1] }); uguale([prendi(b, r.id).centro, prendi(b, r.id).raggio], [[7, 3], r.raggio]);
  const p1 = crea(b, 'pilastro', { punto: [0, 0], larghezza: 0.4, profondita: 0.4 }), p2 = crea(b, 'pilastro', { punto: [5, 0], forma: 'circolare', larghezza: 0.5 }), q = crea(b, 'quota', { da: [0, 0], a: [5, 0], linea: [2, -1] });
  uguale(prendi(b, q).segue, { da: [p1], a: [p2] }); fai(b, 'sposta', { oggetti: [p2], da: [0, 0], a: [0.5, 0] }); uguale(valore(b, q), 5.5);
});

test('specchiato, l\'oggetto cambia l\'ordine dei suoi punti ma la quota resta sui suoi; il cardine sta nel muro e la quota segue la porta', () => {
  const b = banchetto(), w = crea(b, 'muro', { punti: [[0, 0], [6, 0]], spessore: 0.3 }), p = crea(b, 'porta', { muro: w, distanza: 2, larghezza: 0.8 });
  const punti = b.m('disAncore')(b.doc, prendi(b, p)), da = prendi(b, p).pos, a = punti.map(x => x.p).sort((x, y) => Math.abs(y[1]) - Math.abs(x[1]))[0];   // dal cardine alla punta dell'anta
  const q = crea(b, 'quota', { da: [...da], a: [...a], linea: [1, 3], modo: 'allineata' }), lunga = valore(b, q);
  uguale(prendi(b, q).segue, { da: [p], a: [p] });
  fai(b, 'specchia', { oggetti: [w, p], da: [10, 0], a: [11, 4], cancella: true }); uguale([valore(b, q), !!prendi(b, q).segue], [lunga, true]); uguale(prendi(b, q).da, prendi(b, p).pos);
  // un muro curvo specchiato
  const c = crea(b, 'muro', { punti: [[20, 0], [24, 0]], passa: [22, -1], spessore: 0.2 }), r = crea(b, 'quota', { da: [20, 0], a: [24, 0], linea: [22, 2] });
  fai(b, 'specchia', { oggetti: [c], da: [0, 0], a: [0, 1], cancella: true }); uguale([prendi(b, r).da, prendi(b, r).a], [[-20, 0], [-24, 0]]);
});
