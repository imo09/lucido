// Prove di SCALE E RAMPE, senza browser: geometria di ogni forma, disegno alle varie scale, specchio, comandi nei due modi, blocchi pronti.
import test from 'node:test';
import assert from 'node:assert/strict';
import { banchetto, semplice, nucleo } from './carica.mjs';

const vicino = (a, b, perche = '', e = 1e-6) => assert.ok(Math.abs(a - b) <= e, `${a} non è ${b} ${perche}`);
const tondi = v => JSON.parse(JSON.stringify(v), (k, x) => typeof x === 'number' ? Math.round(x * 1e4) / 1e4 + 0 : x);
const uguale = (a, b, perche) => assert.deepEqual(tondi(a), tondi(b), perche);
const m = nucleo(), SCALA = { tipo: 'scala', pos: [0, 0] };
const fai = (campi = {}) => m('oggettoControlla')({ ...SCALA, ...campi }), geo = campi => m('scaGeo')(fai(campi)), doc = scala => ({ ...m('docNuovo')('Prova'), scala });
const disegna = (campi, scala = 100) => semplice(m('TIPI').scala.primitive(fai(campi), doc(scala)));
const forme = [...m('SCA_FORME')], dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const incrociati = (a, b) => { const x = m('segIncrocio')(...a, ...b); return !!x && [...a, ...b].every(p => dist(p, x) > 1e-6); };

test('ogni forma: N alzate, N - 1 pedate uguali sulla linea di passo, un ripiano al posto di una pedata', () => {
  for (const forma of forme) {
    const g = geo({ forma, alzate: 18, pedata: 0.3, pozzo: 0.1 }), ripiano = ['pianerottolo', 'elle', 'u'].includes(forma), passi = g.alzate.slice(1).map((s, i) => s - g.alzate[i]);
    assert.equal(g.alzate.length, 18, forma);
    vicino(g.alzate[17], g.lungo, forma + ': l\'ultima alzata è l\'arrivo');
    assert.equal(passi.filter(x => Math.abs(x - 0.3) < 1e-9).length, ripiano ? 16 : 17, forma + ': pedate');
    for (const s of g.alzate) {   // ogni gradino passa per la linea di passo e va da un bordo all'altro
      const [a, b] = g.bordo(s), p = g.passo(s).p;
      vicino(dist(a, p) + dist(p, b), dist(a, b), forma + ': in fila', 1e-6);
      assert.ok(forma.includes('ventaglio') ? dist(a, b) >= 0.999 : Math.abs(dist(a, b) - 1) < 1e-6, `${forma}: gradino largo ${dist(a, b)}`);
    }
  }
  const dritta = geo({ alzate: 17, pedata: 0.29 });
  uguale([dritta.lungo, dritta.area, dritta.alzata, dritta.somma], [4.64, 4.64, 3 / 17, 6 / 17 + 0.29]);
  uguale([geo({ forma: 'elle', prima: 9 }).spigoli], [[[0, -0.5], [3.4, -0.5], [3.4, 2.9], [0, 0.5], [2.4, 0.5], [2.4, 2.9]]], 'due rampe da 8 pedate e un ripiano quadrato');
  uguale(geo({ forma: 'u', pozzo: 0.2, prima: 9 }).dx, [[0, -0.5], [3.4, -0.5], [3.4, 1.7], [0, 1.7]]);
  vicino(geo({ forma: 'chiocciola', larghezza: 0.8, pozzo: 0.2, pedata: 0.23, alzate: 15 }).area, Math.PI * (0.9 ** 2 - 0.1 ** 2), 'oltre un giro l\'area è la corona intera');
});

test('ventaglio: i gradini non si incrociano, non finiscono in punta, e da fermi tornano dritti', () => {
  for (const [forma, campi] of [['elle-ventaglio', {}], ['u-ventaglio', { pozzo: 0.1 }], ['u-ventaglio', { pozzo: 0.3, larghezza: 0.9, pedata: 0.28 }], ['elle-ventaglio', { prima: 1 }], ['elle-ventaglio', { prima: 4, larghezza: 1.2 }], ['u-ventaglio', { prima: 3 }], ['u-ventaglio', { alzate: 14, pedata: 0.26 }]]) {
    const g = geo({ forma, ...campi }), bordi = g.alzate.map(g.bordo), detto = forma + ' ' + JSON.stringify(campi);
    bordi.forEach((b, i) => bordi.slice(i + 1).forEach((c, j) => assert.ok(!incrociati(b, c), `${detto}: i gradini ${i} e ${i + j + 1} si incrociano`)));
  }
  for (const campi of [{ forma: 'elle-ventaglio' }, { forma: 'u-ventaglio', pozzo: 0.1 }]) {
    const g = geo(campi), interni = g.alzate.map(s => g.bordo(s)[1]), larghi = interni.slice(1).map((p, i) => dist(p, interni[i]));
    assert.ok(g.interna >= 0.1 - 1e-9 && Math.min(...larghi) >= g.interna * 0.7, `all'interno ${Math.min(...larghi)}, dichiarati ${g.interna}`);
    uguale(g.bordo(0).map(p => p[0]), [0, 0], 'la prima alzata è dritta');
  }
});

test('disegno: taglio e tratteggio, intermedio, arrivo; le scritte fino a 1:50; semplificato a 1:200, contorno a 1:500', () => {
  for (const forma of forme) {
    const a = piano => disegna({ forma, piano }), tratti = x => x.filter(p => p.tipoLinea === 'tratteggiata').length;
    assert.ok(tratti(a('partenza')) > 3, forma + ': oltre il taglio è tratteggiata');
    uguale([tratti(a('intermedio')), tratti(a('arrivo'))], [0, 0], forma);
    const taglio = x => x.filter(p => p.p === 'linea' && p.punti.length === 6 && !p.tipoLinea).length;
    assert.ok(taglio(a('intermedio')) > taglio(a('arrivo')), forma + ': la linea di taglio');
    const testo = s => disegna({ forma }, s).filter(p => p.p === 'testo').map(p => p.testo);
    uguale([testo(20), testo(50), testo(100), testo(200)], [['18 x 16,67 / 30,00'], ['18 x 16,67 / 30,00'], [], []], forma);
    const quanti = [50, 100, 200, 500].map(s => disegna({ forma }, s).length);
    assert.ok(quanti[1] > quanti[2] && quanti[2] > quanti[3] && quanti[3] === 4, forma + ': ' + quanti);
  }
  // la linea di taglio di una rampa dritta è a 45 gradi
  const { punti: [p, q] } = m('scaTaglio')(geo({}));
  vicino(Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1]));
  // tutti i numeri sono numeri, anche nei casi stretti
  for (const campi of [{ alzate: 2 }, { forma: 'u', alzate: 2 }, { forma: 'u', prima: 1 }, { forma: 'elle', prima: 17 }, { forma: 'u-ventaglio', alzate: 3 }, { forma: 'elle-ventaglio', alzate: 2 }, { forma: 'chiocciola', alzate: 40 }, { forma: 'pianerottolo', prima: 99 }, { forma: 'u', pozzo: 3 }])
    for (const s of [20, 50, 100, 200, 500]) assert.ok(!/null|NaN/.test(JSON.stringify(disegna(campi, s))), JSON.stringify(campi));
});

test('misure, agganci e specchio: specchiare la scala è come specchiare il suo disegno; Scala non tocca il dislivello', () => {
  const o = fai({ forma: 'u-ventaglio', angolo: 30, pos: [2, 1], pozzo: 0.2, alzate: 18 }), T = m('TIPI').scala, d = doc(100);
  uguale(semplice(T.misure(o, d)).map(x => x.titolo + ' ' + (typeof x.valore === 'number' ? 'n ' + x.unita : x.valore)).slice(0, 5), ['Linea di passo n m', 'Alzata 16,67 cm', 'Pedata 30,00 cm', 'Pedata sul bordo interno 10,' + semplice(T.misure(o, d))[3].valore.split(',')[1], 'Due alzate più una pedata 63,33 cm']);
  const ag = semplice(T.agganci(o));
  uguale([ag[0], ag.every(a => a.p.every(Number.isFinite))], [{ tipo: 'inserimento', p: [2, 1] }, true]);
  for (const forma of forme) {
    const s = fai({ forma, angolo: 30, pos: [2, 1], piano: 'arrivo' }), asse = m('matSpecchia')([0, 0], [1, 2]), linee = x => semplice(T.primitive(x, d)).filter(p => p.p === 'linea').slice(0, -1);   // l'ultima è la punta: i suoi due lati si scambiano
    const attese = linee(s).map(p => p.punti.map(q => m('matPunto')(asse, q))), avute = linee(m('oggettoTrasformato')(d, s, asse)).map(p => p.punti);
    attese.forEach((punti, i) => punti.forEach((p, j) => vicino(dist(p, avute[i][j]), 0, forma)));
  }
  const grande = m('oggettoTrasformato')(d, o, m('matScala')(2));
  uguale([grande.larghezza, grande.pedata, grande.pozzo, grande.altezza, grande.alzate], [2, 0.6, 0.4, 3, 18]);
});

test('comando scalagradini: dal dislivello propone alzate e pedata, e dice quando si esce dai campi usuali', () => {
  const b = banchetto(), e = b.esegui('scalagradini', { punto: [1, 1] }), o = b.oggetti()[0];
  uguale([e.ok, e.messaggio], [true, 'Scala dritta, 18 alzate: alzata 16,67 cm, pedata 29,67 cm, due alzate più una pedata 63,00 cm']);
  uguale([o.tipo, o.forma, o.alzate, o.pedata, o.altezza, m('docLucido')(b.doc, o.lucido).nome, 'pozzo' in o], ['scala', 'dritta', 18, 0.2967, 3, 'SCALE', false]);
  assert.match(b.esegui('GRA', { punto: [0, 0], altezza: 3, alzate: 12, pedata: 0.3 }).messaggio, /Fuori dai campi usuali: alzata \(da 14,00 a 20,00\), due alzate più una pedata \(da 59,00 a 65,00\)\. Da verificare con la norma in uso/);
  assert.match(b.esegui('scalagradini', { punto: [0, 0], forma: 'u-ventaglio' }).messaggio, /Sul bordo interno la pedata più stretta è di \d+,\d\d cm$/);
  assert.match(b.esegui('scalagradini', { punto: [0, 0], forma: 'u-ventaglio', altezza: 1 }).errore, /troppo poche per girare/);
  assert.equal(b.esegui('scalagradini', { punto: [0, 0], forma: 'chiocciola', larghezza: 0.8 }).esito.alzate, 15, 'nella chiocciola alzate da 20 cm');
  // riga di comando, passo per passo; "scala" resta il comando che ingrandisce
  const r = banchetto();
  r.riga('GRA', 'F', 'u', 'D', '2,80', 'Pozzo', '0,20', 'S', 'Destra', '2;1');
  assert.equal(semplice(r.lavoro.sessione.anteprima([2, 5]))[0].angolo, 90);
  r.riga('90');
  const u = r.oggetti()[0];
  uguale([r.oggetti().length, u.pos, u.angolo, u.forma, u.altezza, u.alzate, u.pozzo, u.svolta, r.lavoro.registro.fatti.length], [1, [2, 1], 90, 'u', 2.8, 16, 0.2, 'dx', 1]);
  assert.equal(r.m('comandoTrova')('scala').titolo, 'Scala');
  // salvata e riletta è la stessa
  uguale(semplice(r.m('docControlla')(JSON.parse(JSON.stringify(r.doc))).oggetti), r.oggetti());
});

test('rampa: il dislivello si ricava, o dal dislivello si ricava la pendenza; i ripiani sono in piano', () => {
  const b = banchetto();
  uguale(b.esegui('rampa', { punto: [0, 0], a: [6, 0] }).messaggio, 'Rampa di 6,00 m, pendenza 8,00 %, dislivello 0,48 m. Pendenza e ripiani da verificare con la norma in uso');
  const e = b.esegui('rampa', { punto: [0, 0], lunghezza: 13.5, altezza: 0.6, ripiani: 1 });
  uguale([e.esito.pendenza, e.esito.dislivello], [5, 0.6]);
  uguale(semplice(m('scaRampa')(b.oggetti()[1])).bordi, [6, 7.5]);
  const scritte = semplice(m('TIPI').rampa.primitive(b.oggetti()[1], doc(100)));
  assert.ok(scritte.some(p => p.testo === '5,00 %, 0,60 m'));
  assert.equal(semplice(m('TIPI').rampa.primitive(b.oggetti()[1], doc(500))).length, 1);
  assert.match(b.esegui('rampa', { punto: [0, 0], lunghezza: 2, ripiani: 2 }).errore, /non ci stanno 2 ripiani/);
  assert.match(b.esegui('rampa', { punto: [0, 0] }).errore, /Serve la lunghezza/);
  const r = banchetto();
  r.riga('RAM', 'A', '0,50', '0;0', '10;0');
  uguale([r.oggetti()[0].pendenza, r.oggetti()[0].lunghezza], [5, 10]);
});

test('blocchi: ascensori con la porta dalla parte giusta, ogni voce con la fonte, niente segni vietati', () => {
  const voci = m('LIB_SCALE_BLOCCHI').map(v => semplice(m('libBlocco')(v[0])));
  assert.ok(voci.length >= 20, 'voci: ' + voci.length);
  for (const b of voci) {
    assert.equal(b.categoria, 'scale', b.nome);
    assert.ok(b.fonte.every(f => f.pagina), b.nome + ': pagina della fonte');
    assert.ok(!/[\u2013\u2014\u00b7]/.test(b.descrizione + b.titolo), b.nome);
    for (const oggetti of [b.oggetti, ...Object.values(b.dettagli)]) for (const o of oggetti) m('oggettoControlla')(o);
  }
  const porta = nome => { const p = semplice(m('libBlocco')(nome)).oggetti.at(-1).punti; return (p[0][0] + p[1][0]) / 2; };
  assert.ok(porta('ASCENSORE-630-SX') < -0.1 && porta('ASCENSORE-630-DX') > 0.1 && Math.abs(porta('ASCENSORE-630-C')) < 1e-9);
});
