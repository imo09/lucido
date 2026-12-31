// Prove dei tratteggi: isole, clic dentro l'area, legame con il contorno. Numeri che si rifanno a mano.
import test from 'node:test';
import assert from 'node:assert/strict';
import { banchetto, semplice } from './carica.mjs';

const circa = (a, b, entro = 1e-6) => assert.ok(Math.abs(a - b) <= entro, a + ' invece di ' + b);
const uguale = (a, b, nota) => assert.deepEqual(semplice(a), b, nota);
const ultimo = b => b.doc.oggetti[b.doc.oggetti.length - 1];
const fai = (b, nome, argomenti) => { const e = b.esegui(nome, argomenti); assert.ok(e.ok, nome + ': ' + e.errore); return e.esito || e; };
const crea = (b, nome, argomenti) => { fai(b, nome, argomenti); return ultimo(b).id; };
const prendi = (b, id) => b.doc.oggetti.find(o => o.id === id);
const area = (b, id) => b.m('disAreaNetta')(prendi(b, id));
const rett = (b, x, y, l, h) => crea(b, 'polilinea', { punti: [[x, y], [x + l, y], [x + l, y + h], [x, y + h]], chiusa: true });

test('isole: un cerchio in un rettangolo resta vuoto; dentro il cerchio un altro quadrato torna pieno', () => {
  const b = banchetto(), r = rett(b, 0, 0, 10, 6), c = crea(b, 'cerchio', { centro: [5, 3], raggio: 2 }), q = rett(b, 4.5, 2.5, 1, 1);
  const e = fai(b, 'tratteggio', { oggetti: [r, c, q], motivo: 'pieno' });
  assert.equal(e.creati.length, 2);
  circa(area(b, e.creati[0]) + area(b, e.creati[1]), 60 - 4 * Math.PI + 1);
  const t = e.creati.map(id => prendi(b, id)).find(o => o.isole);
  uguale([t.contorno.length, t.isole.length, t.isole[0].archi.length], [4, 1, 4]);
  uguale(t.segue, { contorno: [r], isole: [c] });
  // senza isole riempie tutto
  const pieni = fai(b, 'tratteggio', { oggetti: [r, c], isole: false });
  uguale(pieni.creati.map(id => !prendi(b, id).isole), [true, true]);
});

test('le linee si fermano sul bordo dell\'isola, anche curvo', () => {
  const b = banchetto(), linee = b.m('disTratteggioLinee');
  const quadro = [[0, 0], [4, 0], [4, 4], [0, 4]], piega = Math.tan(Math.PI / 8);
  const cerchio = { punti: [[3, 2], [2, 3], [1, 2], [2, 1]], archi: [piega, piega, piega, piega] };
  const t = semplice(linee(quadro, 2, 0, 1200, { isole: [cerchio] }));   // una riga sola, a y = 2
  assert.equal(t.length, 2);
  circa(t[0][0][0], 0); circa(t[0][1][0], 1); circa(t[1][0][0], 3); circa(t[1][1][0], 4);
  // mezza luna: un semicerchio di raggio 2 sopra l'asse; a y = 1 la corda è lunga 2 * radice di 3
  const s = semplice(linee([[2, 0], [-2, 0]], 1, 0, 1200, { archi: [1, 0] }));
  assert.equal(s.length, 1);
  circa(s[0][1][0] - s[0][0][0], 2 * Math.sqrt(3));
});

test('clic dentro: linee che si incrociano senza toccarsi agli estremi', () => {
  const b = banchetto(), l = [[[-1, 0], [5, 0]], [[4, -1], [4, 4]], [[5, 3], [-1, 3]], [[0, 4], [0, -1]]].map(punti => crea(b, 'linea', { punti }));
  const e = fai(b, 'tratteggio', { dentro: [[1, 1]] }), t = prendi(b, e.creati[0]);
  circa(area(b, t.id), 12);
  uguale([t.contorno.length, !t.isole, [...t.segue.contorno].sort()], [4, true, [...l].sort()]);
  assert.match(b.esegui('tratteggio', { dentro: [[4.5, 3.5]] }).errore, /non c'è un contorno chiuso/);
  assert.match(b.esegui('tratteggio', { dentro: [[2, 0]] }).errore, /sta su una linea/);
});

test('clic dentro: figure che si sovrappongono, isole, rami che non chiudono nulla', () => {
  const b = banchetto(); rett(b, 0, 0, 10, 10); rett(b, 6, 6, 8, 8);
  crea(b, 'linea', { punti: [[0, 5], [2, 5]] });                       // un ramo che parte dal bordo e finisce nel vuoto
  crea(b, 'cerchio', { centro: [4, 2], raggio: 1 });
  crea(b, 'linea', { punti: [[7, 1], [8, 1]] });                       // una linea sciolta: non è un'isola
  const elle = fai(b, 'tratteggio', { dentro: [[1, 1]] }).creati[0], comune = fai(b, 'tratteggio', { dentro: [[8, 8]] }).creati[0];
  circa(area(b, elle), 100 - 16 - Math.PI);
  uguale([prendi(b, elle).contorno.length, prendi(b, elle).isole.length], [6, 1]);
  circa(area(b, comune), 16);
  // il clic dentro il cerchio riempie il cerchio
  circa(area(b, fai(b, 'tratteggio', { dentro: [[4, 2]] }).creati[0]), Math.PI);
  // due clic nella stessa area: un tratteggio solo
  assert.equal(fai(b, 'tratteggio', { dentro: [[1, 1], [2, 2]] }).creati.length, 1);
});

test('contorni che si toccano: due rettangoli con un lato in comune, un\'isola che tocca il bordo, cerchi tangenti', () => {
  const b = banchetto(); rett(b, 0, 0, 4, 3); rett(b, 4, 0, 4, 3);
  circa(area(b, fai(b, 'tratteggio', { dentro: [[1, 1]] }).creati[0]), 12);
  circa(area(b, fai(b, 'tratteggio', { dentro: [[6, 1]] }).creati[0]), 12);
  const d = banchetto(); rett(d, 0, 0, 6, 4); rett(d, 0, 1, 2, 2);      // quello piccolo poggia sul lato sinistro
  circa(area(d, fai(d, 'tratteggio', { dentro: [[4, 2]] }).creati[0]), 20);
  const f = banchetto(); crea(f, 'cerchio', { centro: [0, 0], raggio: 2 }); crea(f, 'cerchio', { centro: [1, 0], raggio: 1 });   // tangenti dentro
  circa(area(f, fai(f, 'tratteggio', { dentro: [[-1, 0]] }).creati[0]), 3 * Math.PI, 1e-4);
  circa(area(f, fai(f, 'tratteggio', { dentro: [[1, 0.2]] }).creati[0]), Math.PI, 1e-4);
});

test('archi oltre il mezzo giro e coordinate grandi', () => {
  const X = 1500000, Y = 5030000, b = banchetto();
  // un arco di 270 gradi e raggio 1 chiuso dalla corda: 3/4 di pi greco più il triangolo di area 1/2
  crea(b, 'polilinea', { punti: [[X + 1, Y], [X, Y - 1]], archi: [270, 0], chiusa: true });
  circa(area(b, fai(b, 'tratteggio', { dentro: [[X, Y]] }).creati[0]), 0.75 * Math.PI + 0.5, 1e-6);
  const r = rett(b, X + 10, Y, 5, 4), t = fai(b, 'tratteggio', { dentro: [[X + 12, Y + 1]] }).creati[0];
  circa(area(b, t), 20, 1e-6);
  fai(b, 'sposta', { oggetti: [r], da: [0, 0], a: [100, 0] });
  uguale(prendi(b, t).contorno.map(p => p[0] - X).sort((x, y) => x - y), [110, 110, 115, 115]);
});

test('il tratteggio segue: sposta, cambia, isola tolta, Annulla in un passo solo', () => {
  const b = banchetto(), r = rett(b, 0, 0, 10, 6), c = crea(b, 'cerchio', { centro: [5, 3], raggio: 1 }), t = fai(b, 'tratteggio', { dentro: [[1, 1]] }).creati[0], prima = semplice(prendi(b, t));
  circa(area(b, t), 60 - Math.PI);
  fai(b, 'sposta', { oggetti: [c], da: [0, 0], a: [2, 0] });
  circa(prendi(b, t).isole[0].punti.reduce((s, p) => s + p[0], 0) / 4, 7);
  b.lavoro.registro.annulla(); uguale(prendi(b, t), prima, 'un solo Annulla riporta anche il tratteggio');
  b.lavoro.registro.ripeti(); circa(prendi(b, t).isole[0].punti.reduce((s, p) => s + p[0], 0) / 4, 7);
  fai(b, 'cancella', { oggetti: [c] });
  uguale([!prendi(b, t).isole, prendi(b, t).segue], [true, { contorno: [r] }]);
  circa(area(b, t), 60);
  // tutti insieme: il legame resta
  fai(b, 'sposta', { oggetti: [r, t], da: [0, 0], a: [20, 0] });
  uguale(prendi(b, t).segue, { contorno: [r] }); circa(area(b, t), 60);
  // da solo: non segue più
  fai(b, 'sposta', { oggetti: [t], da: [0, 0], a: [0, 1] });
  uguale([!prendi(b, t).segue, !prendi(b, t).seme], [true, true]);
});

test('il contorno si apre, si richiude, perde un pezzo, viene raccordato', () => {
  const lati = [[[0, 0], [4, 0]], [[4, 0], [4, 3]], [[4, 3], [0, 3]], [[0, 3], [0, 0]]];
  const b = banchetto(), l = lati.map(punti => crea(b, 'linea', { punti })), t = fai(b, 'tratteggio', { oggetti: l }).creati[0];
  const detti = [], basta = b.lavoro.registro.ascolta(x => detti.push(...(x.avvisi || [])));
  let e = fai(b, 'sposta', { oggetti: [l[1]], da: [0, 0], a: [1, 0] });
  basta(); assert.equal(detti.length, 1, 'l\'avviso arriva a chi ascolta, una volta sola'); assert.match(detti[0], /non si chiude più/);
  circa(area(b, t), 12); assert.equal(prendi(b, t).segue.contorno.length, 4, 'aperto: resta com\'era ma il legame non si perde');
  assert.match(b.lavoro.registro.fatti.at(-1).avvisi.join(), /non si chiude più/);
  fai(b, 'sposta', { oggetti: [l[1]], da: [1, 0], a: [0, 0] });
  circa(area(b, t), 12); assert.equal(b.lavoro.registro.fatti.at(-1).avvisi, undefined);
  // un raccordo di raggio 1 toglie 1 - pi/4, e l'arco nuovo entra nel contorno
  fai(b, 'raccorda', { primo: l[0], secondo: l[1], raggio: 1, punto1: [2, 0], punto2: [4, 2] });
  circa(area(b, t), 12 - 1 + Math.PI / 4); assert.equal(prendi(b, t).segue.contorno.length, 5);
  fai(b, 'cancella', { oggetti: [l[2]] });
  assert.equal(prendi(b, t).segue, undefined, 'sparito un lato: il tratteggio resta e non segue più');
  assert.match(b.lavoro.registro.fatti.at(-1).avvisi.join(), /ha perso un pezzo/);
});

test('copiare: insieme al contorno la copia segue la copia, da sola non segue nulla; nei blocchi nessun legame', () => {
  const b = banchetto(), r = rett(b, 0, 0, 2, 2), t = fai(b, 'tratteggio', { oggetti: [r] }).creati[0];
  fai(b, 'copia', { oggetti: [r, t], da: [0, 0], a: [5, 0] });
  const copie = b.doc.oggetti.slice(-2), tc = copie.find(o => o.tipo === 'tratteggio'), rc = copie.find(o => o.tipo !== 'tratteggio');
  uguale(tc.segue, { contorno: [rc.id] });
  fai(b, 'copia', { oggetti: [t], da: [0, 0], a: [0, 5] });
  assert.equal(ultimo(b).segue, undefined);
});

test('in un vano il contorno è quello netto dei muri e segue il muro che si sposta', () => {
  const b = banchetto();
  for (const punti of [[[0, 0], [5, 0]], [[5, 0], [5, 4]], [[5, 4], [0, 4]], [[0, 4], [0, 0]]]) fai(b, 'muro', { punti, spessore: 0.2 });
  const vano = b.m('edilVani')(b.doc)[0], t = fai(b, 'tratteggio', { dentro: [[2, 2]] }).creati[0];
  circa(area(b, t), vano.area); assert.equal(prendi(b, t).segue.contorno.length, 4);
  const muro = b.doc.oggetti.filter(o => o.tipo === 'muro')[1];
  fai(b, 'sposta', { oggetti: [muro.id], da: [0, 0], a: [1, 0] });
  const ora = b.m('edilVani')(b.doc)[0];
  if (ora) circa(area(b, t), ora.area); else circa(area(b, t), vano.area);
});

test('guidato: clic dentro, Isole piene, area nella legenda al netto delle isole', () => {
  const b = banchetto(); rett(b, 0, 0, 4, 4); crea(b, 'cerchio', { centro: [2, 2], raggio: 1 });
  b.riga('H', '0,5;0,5', '', 'Pieno');
  circa(area(b, ultimo(b).id), 16 - Math.PI);
  b.riga('H', 'Isole piene', '0,5;0,5', '', 'Pieno');
  circa(area(b, ultimo(b).id), 16);
  b.riga('H', '9;9'); assert.ok(b.lavoro.sessione.attiva(), 'un clic fuori non chiude il comando'); b.lavoro.sessione.interrompi();
});

test('DXF: contorno curvo e isole vanno e tornano esatti; un file con archi nei due versi e un cerchio intero', () => {
  const b = banchetto(); rett(b, 0, 0, 7, 4); crea(b, 'cerchio', { centro: [2, 2], raggio: 1 }); crea(b, 'polilinea', { punti: [[4.5, 1], [5, 1], [5, 3], [4.5, 3]], archi: [0, 180, 0, 180], chiusa: true });
  const t = fai(b, 'tratteggio', { dentro: [[0.2, 0.2]], motivo: 'linee' }).creati[0];
  circa(area(b, t), 28 - Math.PI - (1 + Math.PI)); assert.equal(prendi(b, t).isole.length, 2);
  const letto = b.m('dxfLeggi')(b.m('dxfScrivi')(b.doc).testo).doc.oggetti.find(o => o.tipo === 'tratteggio');
  assert.ok(b.m('disStessaArea')(letto, prendi(b, t)));
  // bordi scritti come lati separati: un semicerchio orario chiuso da una retta, e dentro un cerchio intero
  const righe = [0, 'SECTION', 2, 'HEADER', 9, '$INSUNITS', 70, 6, 0, 'ENDSEC', 0, 'SECTION', 2, 'ENTITIES', 0, 'HATCH', 8, '0', 2, 'SOLID', 70, 1, 91, 2,
    92, 1, 93, 2, 72, 2, 10, 0, 20, 0, 40, 2, 50, 180, 51, 360, 73, 0, 72, 1, 10, 2, 20, 0, 11, -2, 21, 0, 97, 0,
    92, 16, 93, 1, 72, 2, 10, 0, 20, 1, 40, 0.5, 50, 0, 51, 360, 73, 1, 97, 0, 75, 0, 76, 1, 98, 0, 0, 'ENDSEC', 0, 'EOF'];
  const o = b.m('dxfLeggi')(righe.map(String).join('\r\n') + '\r\n').doc.oggetti[0];
  uguale([o.contorno.length, o.isole.length, o.isole[0].punti.length], [2, 1, 4]);
  circa(b.m('disAreaNetta')(o), 2 * Math.PI - Math.PI / 4);
  assert.ok(b.m('disContiene')(b.m('disGiroDi')(o), [0, 1.8]), 'il semicerchio sta sopra la corda');
});

test('SUPERFICIE: un clic dentro, isole vuote anche con i motivi della libreria, segue il contorno; DXF con il suo nome', () => {
  const b = banchetto(), r = rett(b, 0, 0, 10, 6), c = crea(b, 'cerchio', { centro: [5, 3], raggio: 2 });
  b.riga('SUP', 'Autobloccanti', 'Interno', '0,5;0,5', '');
  const t = ultimo(b);
  uguale([t.tipo, t.superficie, t.segue, t.isole.length], ['tratteggio', 'autobloccanti', { contorno: [r], isole: [c] }, 1]);
  const tratti = b.m('oggettoPrimitive')(b.doc, t);
  assert.ok(tratti.length > 50);
  for (const x of tratti) { const m = [(x.punti[0][0] + x.punti[1][0]) / 2, (x.punti[0][1] + x.punti[1][1]) / 2]; assert.ok(Math.hypot(m[0] - 5, m[1] - 3) > 2 - 1e-9, 'nessun tratto sull\'isola'); }
  fai(b, 'sposta', { oggetti: [r, c], da: [0, 0], a: [3, 0] });
  uguale(Math.min(...prendi(b, t.id).contorno.map(p => p[0])), 3);
  fai(b, 'tratteggio', { dentro: [[3.5, 0.5]], motivo: 'mattoni', passo: 0.5, angolo: 0 });
  const dietro = b.m('dxfLeggi')(b.m('dxfScrivi')(b.doc).testo).doc.oggetti.filter(o => o.tipo === 'tratteggio');
  uguale(dietro.map(o => [o.motivo, o.isole.length]), [['mattoni', 1], ['mattoni', 1]]);
});

test('un vano con un muro curvo: il tratteggio ha l\'arco esatto, il pilastro resta vuoto, lo spessore nuovo si segue', () => {
  const b = banchetto();
  for (const punti of [[[6, 4], [0, 4]], [[0, 4], [0, 0]], [[0, 0], [6, 0]]]) fai(b, 'muro', { punti, spessore: 0.3 });
  const curvo = crea(b, 'muro', { punti: [[6, 0], [6, 4]], passa: [8, 2], spessore: 0.3 });   // mezzo giro di raggio 2: dentro 1,85
  const e = fai(b, 'tratteggio', { dentro: [[3, 2]], motivo: 'pieno' }), id = e.creati[0], netta = 5.85 * 3.7 + Math.PI * 1.85 ** 2 / 2;
  circa(area(b, id), netta, 1e-9);
  uguale([prendi(b, id).contorno.length, prendi(b, id).archi.filter(x => x).length], [4, 1]);
  const p = crea(b, 'pilastro', { punto: [3, 2], larghezza: 0.4, profondita: 0.4 }), due = fai(b, 'tratteggio', { dentro: [[1, 1]], motivo: 'pieno' }).creati[0];
  circa(area(b, due), netta - 0.16, 1e-9); uguale(prendi(b, due).segue.isole, [p]);
  fai(b, 'sposta', { oggetti: [p], da: [0, 0], a: [1, 0] }); circa(Math.min(...prendi(b, due).isole[0].punti.map(q => q[0])), 3.8);
  fai(b, 'proprieta', { oggetti: [curvo], campo: 'spessore', valore: '0,2' }); assert.ok(area(b, id) > netta); assert.equal(prendi(b, id).archi.filter(x => x).length, 1);
});
