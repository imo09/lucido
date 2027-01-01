// Prove del modulo DISEGNO, MODIFICA E AGGANCI, senza browser: la geometria dei motori (32 e 33) con i suoi numeri,
// i tipi quota e tratteggio, e ogni comando nei tre modi: guidato dalla riga di comando, in un colpo con gli argomenti, descritto per una macchina.
import test from 'node:test';
import assert from 'node:assert/strict';
import { nucleo, banchetto, semplice, carica, leggi } from './carica.mjs';

const vicino = (a, b, perche = '', entro = 1e-9) => assert.ok(Math.abs(a - b) <= entro, `${a} non è ${b} ${perche}`);
const puntoVicino = (p, q, perche = '', entro = 1e-9) => { vicino(p[0], q[0], perche, entro); vicino(p[1], q[1], perche, entro); };
const uguale = (a, b, perche) => assert.deepEqual(semplice(a), semplice(b), perche);
const tondo = v => JSON.parse(JSON.stringify(v, (k, n) => (typeof n === 'number' ? Math.round(n * 1e6) / 1e6 + 0 : n)));
const ultimo = b => b.oggetti()[b.oggetti().length - 1];
const errori = b => b.storia().filter(r => r.startsWith('errore'));

const DEL_MODULO = ['polilinea', 'arco', 'rettangolo', 'testo', 'quota', 'tratteggio', 'sposta', 'copia', 'ruota', 'specchia', 'scala', 'offset', 'taglia', 'estendi', 'raccorda', 'esplodi', 'misura', 'area'];

// ---------- il registro ----------

test('i comandi del modulo sono nel registro, con sigla, testi di aiuto completi, icona e descrizione per una macchina', () => {
  const m = nucleo(), icone = { ...carica(['52-icone.js'])('ICONE') }, aggiunte = leggi('src/63-agganci.js');
  const sigle = { polilinea: 'PL', arco: 'A', rettangolo: 'REC', testo: 'T', quota: 'DIM', tratteggio: 'H', sposta: 'M', copia: 'CO', ruota: 'RO', specchia: 'MI', scala: 'SC',
    offset: 'O', taglia: 'TR', estendi: 'EX', raccorda: 'F', esplodi: 'X', misura: 'DI', area: 'AR' };
  for (const nome of DEL_MODULO) {
    const def = m('comandoTrova')(nome), d = m('comandoDescrizione')(def);
    assert.equal(m('comandoTrova')(sigle[nome]).nome, nome, nome + ': la sigla porta al comando');
    assert.ok(d.aiuto.breve && d.aiuto.passi.length && d.aiuto.esempio.startsWith(sigle[nome]) && d.aiuto.attenzione, nome + ': aiuto completo');
    assert.ok(icone[d.icona] || new RegExp('\\b' + d.icona + ': \'M').test(aggiunte), nome + ': l\'icona ' + d.icona + ' esiste');
    assert.equal(d.schema.type, 'object');
    for (const [chiave, par] of Object.entries(d.schema.properties)) assert.ok(par.description.length > 8, nome + '.' + chiave + ': descrizione del parametro');
    assert.equal(typeof def.guida, 'function', nome + ': ha il suo dialogo guidato');
    assert.equal(m('comandoDaStrumento')(d.strumento).nome, nome);
  }
  uguale(DEL_MODULO.filter(n => m('comandoTrova')(n).solaLettura), ['misura', 'area']);
  uguale(DEL_MODULO.filter(n => m('comandoTrova')(n).tocco), ['misura', 'area'], 'solo i comandi che interrogano si usano a mano al tocco');
  assert.ok(m('GRUPPI').interroga.tavolozza, 'Misura e Area stanno fra gli strumenti');
  for (const nome of ['quota', 'tratteggio']) assert.ok(m('TIPI')[nome], 'tipo ' + nome + ' registrato');
});

// ---------- geometria del disegno ----------

test('archi: per tre punti e da centro, inizio e fine', () => {
  const m = nucleo(), tre = m('disArcoTrePunti'), centro = m('disArcoCentro');
  let a = tre([1, 0], [0, 1], [-1, 0]);
  puntoVicino(a.centro, [0, 0]); vicino(a.raggio, 1); uguale([a.da, a.a], [0, 180]);
  a = tre([-1, 0], [0, 1], [1, 0]);   // gli stessi punti nell'altro verso: lo stesso arco, sempre antiorario
  uguale([Math.round(a.da), Math.round(a.a)], [0, 180]);
  a = tre([0, 0], [1, 1], [2, 0]);
  puntoVicino(a.centro, [1, 0]); uguale([a.da, a.a], [0, 180]);
  a = tre([2, 0], [0, -2], [0, 2]);   // tre quarti di giro passando da sotto: da 90 a 0 in senso antiorario
  puntoVicino(a.centro, [0, 0]); vicino(a.raggio, 2); uguale([Math.round(a.da), Math.round(a.a)], [90, 0]);
  vicino(m('arcoAmpiezza')(a.da, a.a), 270);
  assert.equal(tre([0, 0], [1, 1], [2, 2]), null, 'tre punti in fila');
  assert.equal(tre([0, 0], [0, 0], [2, 2]), null);
  a = centro([0, 0], [1, 0], [0, 5]);
  uguale(a, { centro: [0, 0], raggio: 1, da: 0, a: 90 });
  assert.equal(centro([0, 0], [1, 0], [3, 0]), null, 'inizio e fine nella stessa direzione');
  assert.equal(centro([0, 0], [0, 0], [3, 0]), null);
});

test('quota: geometria, misura in metri con la virgola, tratti a 45 gradi, modi, trasformazioni', () => {
  const m = nucleo(), doc = m('docNuovo')('Q'), prim = o => m('TIPI').quota.primitive(m('oggettoControlla')({ tipo: 'quota', lucido: 'l1', id: 'o1', ...o }), doc);
  const q = prim({ da: [0, 0], a: [4.4, 0], linea: [2, -0.6], modo: 'orizzontale', altezza: 0.2 });
  uguale(q.map(x => x.p), ['linea', 'linea', 'linea', 'linea', 'linea', 'testo'], 'due linee di riferimento, linea di quota, due tratti, testo');
  uguale(tondo(q[0].punti), [[0, -0.1], [0, -0.7]], 'la linea di riferimento si stacca dal punto e supera la linea di quota');
  uguale(tondo(q[2].punti), [[-0.1, -0.6], [4.5, -0.6]], 'la linea di quota passa per il punto dato e sporge ai due lati');
  const tratto = q[3].punti;
  vicino(m('pAngolo')(tratto[0], tratto[1]), 45, 'tratto a 45 gradi'); vicino(m('pDist')(tratto[0], tratto[1]), 0.2);
  puntoVicino(m('pMedio')(tratto[0], tratto[1]), [0, -0.6]);
  uguale([q[5].testo, q[5].all, q[5].angolo, q[5].h], ['4,40', 'centro', 0, 0.2]);
  puntoVicino(q[5].pos, [2.2, -0.53]);
  // allineata su una diagonale 3-4-5: misura la distanza vera, il testo segue la linea
  const d = prim({ da: [0, 0], a: [3, 4], linea: [0, 2], modo: 'allineata' });
  assert.equal(d[5].testo, '5,00'); vicino(d[5].angolo, m('pAngolo')([0, 0], [3, 4]));
  assert.equal(prim({ da: [0, 0], a: [3, 4], linea: [5, 2], modo: 'verticale' })[5].testo, '4,00');
  assert.equal(prim({ da: [0, 0], a: [3, 4], linea: [5, 2], modo: 'verticale' })[5].angolo, 90, 'una quota verticale si legge da destra');
  assert.equal(prim({ da: [3, 4], a: [0, 0], linea: [5, 2], modo: 'verticale' })[5].angolo, 90, 'anche se i punti sono dati al contrario');
  assert.equal(prim({ da: [0, 0], a: [3, 4], linea: [0, 9], modo: 'orizzontale', testo: 'var.' })[5].testo, 'var.', 'un testo scritto a mano vince sulla misura');
  // senza altezza e senza testo valgono i predefiniti del tipo
  uguale((({ altezza, testo, modo }) => [altezza, testo, modo])(m('oggettoControlla')({ tipo: 'quota', da: [0, 0], a: [1, 0], linea: [0, 1] })), [0.15, '', 'allineata']);
  assert.throws(() => m('oggettoControlla')({ tipo: 'quota', da: [0, 0], a: [1, 0] }), /linea/);
  // quota lineare: il modo lo decide dove sta il cursore
  const modo = m('disQuotaModo');
  uguale([modo([0, 0], [4, 3], [2, -1]), modo([0, 0], [4, 3], [6, 1]), modo([0, 0], [4, 3], [2, 1.6]), modo([0, 0], [4, 3], [9, 4])], ['orizzontale', 'verticale', 'orizzontale', 'verticale']);
  // spostata e scalata la quota si ricalcola da sola
  const b = banchetto();
  b.esegui('quota', { da: [0, 0], a: [4.4, 0], linea: [2, -0.6], modo: 'orizzontale' });
  const id = ultimo(b).id;
  b.esegui('scala', { oggetti: [id], centro: [0, 0], fattore: 2 });
  uguale(b.m('oggettoProprieta')(b.doc, ultimo(b)).find(r => r.chiave === 'misura-misura').testo, '8,80 m');
  vicino(ultimo(b).altezza, 0.36);
  assert.match(b.m('oggettoDescrivi')(b.doc, ultimo(b)), /^Quota su 0, 8,80 m$/);
});

test('tratteggio: tratti dentro il contorno, pari e dispari, incrociato, pieno, tetto al numero di linee', () => {
  const m = nucleo(), linee = m('disTratteggioLinee'), quadrato = [[0, 0], [1, 0], [1, 1], [0, 1]];
  const orizzontali = linee(quadrato, 0.1, 0);
  assert.equal(orizzontali.length, 9, 'da 0,10 a 0,90: i tratti sul bordo non contano');
  for (const [a, b] of orizzontali) { vicino(a[1], b[1]); vicino(Math.abs(b[0] - a[0]), 1); }
  vicino(orizzontali[0][0][1], 0.1); vicino(orizzontali[8][0][1], 0.9);
  const inclinati = linee(quadrato, 0.1, 45);
  assert.equal(inclinati.length, 15, 'la diagonale del quadrato è lunga 1,41: sette tratti per parte a 0,10, più quello che passa per l\'origine');
  for (const [a, b] of inclinati) {
    vicino(m('aNorma')(m('pAngolo')(a, b)) % 180, 45, 'tratto a 45 gradi', 1e-6);
    for (const p of [a, b]) assert.ok(p[0] > -1e-9 && p[0] < 1 + 1e-9 && p[1] > -1e-9 && p[1] < 1 + 1e-9, 'gli estremi stanno sul contorno');
  }
  // una figura a U: ogni tratto orizzontale alto si spezza in due
  const u = [[0, 0], [3, 0], [3, 2], [2, 2], [2, 1], [1, 1], [1, 2], [0, 2]];
  const tratti = linee(u, 0.5, 0);
  uguale(tondo(tratti.map(([a, b]) => [a[1], a[0], b[0]])), [[0.5, 0, 3], [1, 0, 1], [1, 2, 3], [1.5, 0, 1], [1.5, 2, 3]]);
  assert.ok(linee([[0, 0], [1000, 0], [1000, 1000], [0, 1000]], 0.01, 0).length <= 1200, 'un tratteggio troppo fitto si dirada');
  uguale(linee([[0, 0], [1, 0]], 0.1, 0), []);
  // primitive dei tre motivi
  const doc = m('docNuovo')('H'), prim = o => m('TIPI').tratteggio.primitive(m('oggettoControlla')({ tipo: 'tratteggio', contorno: quadrato, ...o }), doc);
  assert.equal(prim({ passo: 0.1, angolo: 0 }).length, 9);
  assert.equal(prim({ passo: 0.1, angolo: 0, motivo: 'incrociato' }).length, 18);
  uguale(prim({ motivo: 'pieno' }), [{ p: 'linea', punti: quadrato, chiusa: true, riempi: 'pieno' }]);
  uguale(prim({ passo: 5, angolo: 0 }), [{ p: 'linea', punti: quadrato, chiusa: true }], 'se non ci sta nemmeno un tratto si vede il contorno');
  uguale(m('TIPI').tratteggio.misure({ contorno: u }).map(x => [x.titolo, x.valore, x.unita]), [['Area', 5, 'm²'], ['Perimetro', 12, 'm']]);
});

test('contorni presi dagli oggetti: figure chiuse, linee e archi messi in fila, giri che non si chiudono', () => {
  const b = banchetto(), m = b.m;
  b.esegui('rettangolo', { da: [0, 0], a: [4, 3] });
  b.esegui('cerchio', { centro: [10, 0], raggio: 1 });
  // un triangolo di tre linee date in disordine e in versi diversi
  b.esegui('linea', { punti: [[20, 0], [24, 0]] }); b.esegui('linea', { punti: [[20, 3], [20, 0]] }); b.esegui('linea', { punti: [[24, 0], [20, 3]] });
  // mezzo cerchio chiuso dal suo diametro
  b.esegui('arco', { modo: 'centro', punti: [[31, 0], [32, 0], [30, 0]] }); b.esegui('linea', { punti: [[30, 0], [32, 0]] });
  b.esegui('linea', { punti: [[40, 0], [41, 0]] });   // una linea sola: non chiude
  b.esegui('testo', { pos: [0, 9], testo: 'no' });
  const ids = b.oggetti().map(o => o.id), r = m('disContorni')(b.doc, ids);
  assert.equal(r.contorni.length, 4); assert.equal(r.aperti, 1); uguale(r.scartati, [ids[ids.length - 1]]);
  const aree = r.contorni.map(c => m('disArea')(c)).sort((x, y) => x - y);
  vicino(aree[0], Math.PI / 2, 'mezzo cerchio di raggio 1', 0.005); vicino(aree[1], Math.PI, 'cerchio di raggio 1', 0.01); vicino(aree[2], 6, 'triangolo 4 x 3'); vicino(aree[3], 12, 'rettangolo');
  vicino(m('disPerimetro')([[0, 0], [4, 0], [4, 3]]), 12); vicino(m('disPerimetro')([[0, 0], [4, 0], [4, 3]], false), 7);
});

// ---------- comandi di disegno ----------

test('POLILINEA: guidata con Chiudi e Indietro, in un colpo, con Esc che tiene i punti dati', () => {
  const b = banchetto();
  assert.equal(b.riga('PL 0;0 4;0').richiesta.messaggio, 'Punto successivo');
  uguale(b.riga('4;3').richiesta.opzioni, ['Chiudi', 'Indietro', 'Arco']);
  uguale(tondo(b.lavoro.sessione.anteprima([0, 3])), [{ tipo: 'polilinea', punti: [[0, 0], [4, 0], [4, 3], [0, 3]], chiusa: false }], 'anteprima con il cursore');
  b.riga('9;9', 'I', 'C');
  uguale(b.oggetti().map(({ tipo, punti, chiusa }) => ({ tipo, punti, chiusa })), [{ tipo: 'polilinea', punti: [[0, 0], [4, 0], [4, 3]], chiusa: true }]);
  uguale(b.lavoro.registro.fatti.map(p => p.nome), ['Polilinea']);
  b.riga('PL 10;0 @2;0 @0;2', '');   // Invio: resta aperta
  uguale([ultimo(b).punti, ultimo(b).chiusa], [[[10, 0], [12, 0], [12, 2]], false]);
  b.riga('PL 20;0 21;0 22;1'); b.lavoro.sessione.interrompi();
  uguale(ultimo(b).punti, [[20, 0], [21, 0], [22, 1]], 'Esc tiene ciò che è stato disegnato');
  b.riga('PL 30;0'); b.lavoro.sessione.interrompi();
  assert.equal(b.oggetti().length, 3, 'un punto solo non lascia nulla');
  assert.equal(b.lavoro.registro.fatti.length, 3);
  // in un colpo
  const esito = b.esegui('polilinea', { punti: [[0, 0], [0, 0], [1, 0], [1, 1], [0, 0]], chiusa: true, lucido: 'MURI' });
  assert.equal(esito.messaggio, 'Polilinea chiusa di 3 punti, 3,41 m');
  uguale([ultimo(b).punti, ultimo(b).lucido], [[[0, 0], [1, 0], [1, 1]], 'l2'], 'punti doppi tolti, anche quello che richiude');
  uguale([b.esegui('polilinea', { punti: [[0, 0], [0, 0]] }).ok, b.esegui('polilinea', { punti: [[0, 0], [1, 0]], chiusa: true }).errore], [false, 'Polilinea: per chiuderla servono almeno tre punti diversi']);
  uguale(errori(b), []);
});

test('ARCO, RETTANGOLO e TESTO: guidati, in un colpo, con gli errori detti a parole', () => {
  const b = banchetto();
  b.riga('A 0;0 1;1 2;0');
  uguale(tondo((({ tipo, centro, raggio, da, a }) => ({ tipo, centro, raggio, da, a }))(ultimo(b))), { tipo: 'arco', centro: [1, 0], raggio: 1, da: 0, a: 180 });
  b.riga('A C 5;5 6;5');
  assert.equal(b.lavoro.sessione.attiva().richiesta.messaggio, 'Punto finale');
  uguale(tondo(b.lavoro.sessione.anteprima([5, 9]))[1], { tipo: 'arco', centro: [5, 5], raggio: 1, da: 0, a: 90 });
  b.riga('5;9');
  uguale(tondo((({ centro, raggio, da, a }) => [centro, raggio, da, a])(ultimo(b))), [[5, 5], 1, 0, 90]);
  assert.equal(b.esegui('arco', { punti: [[0, 0], [1, 1], [2, 2]] }).errore, 'Arco: i tre punti sono in fila');
  assert.equal(b.esegui('arco', { punti: [[0, 0], [1, 0], [2, 0]], modo: 'centro' }).errore, 'Arco: inizio e fine non possono stare nella stessa direzione dal centro');
  assert.equal(b.esegui('arco', { punti: [[0, 0], [1, 0]] }).codice, 'argomento');
  assert.equal(b.esegui('arco', { punti: [[2, 0], [0, 2], [-2, 0]] }).messaggio, 'Arco di raggio 2,00 m, ampiezza 180,00°');

  b.riga('REC 10;0 @4;3');
  uguale((({ tipo, punti, chiusa }) => [tipo, punti, chiusa])(ultimo(b)), ['polilinea', [[10, 0], [14, 0], [14, 3], [10, 3]], true]);
  b.riga('REC 20;0 M 2,50 80cm');
  uguale(tondo(ultimo(b).punti), [[20, 0], [22.5, 0], [22.5, 0.8], [20, 0.8]], 'con le misure');
  assert.equal(b.esegui('rettangolo', { da: [0, 0], a: [-2, 1] }).messaggio, 'Rettangolo di 2,00 x 1,00 m');
  assert.equal(b.esegui('rettangolo', { da: [0, 0], a: [0, 1] }).ok, false);

  b.riga('T 1;1 0,25 90'); b.riga('Camera da letto');
  uguale((({ tipo, pos, testo, altezza, angolo, all }) => ({ tipo, pos, testo, altezza, angolo, all }))(ultimo(b)), { tipo: 'testo', pos: [1, 1], testo: 'Camera da letto', altezza: 0.25, angolo: 90, all: 'sx' });
  assert.equal(b.riga('T 2;2').richiesta.predefinito, 0.25, 'l\'ultima altezza resta proposta');
  b.riga('', '', 'Bagno');
  uguale([ultimo(b).altezza, ultimo(b).angolo, ultimo(b).testo], [0.25, 0, 'Bagno']);
  const esito = b.esegui('testo', { pos: '3;3', testo: ' Cucina ', all: 'centro', lucido: 'TESTI' });
  uguale([esito.messaggio, ultimo(b).testo, ultimo(b).altezza, ultimo(b).all, ultimo(b).lucido], ['Testo "Cucina"', 'Cucina', 0.2, 'centro', 'l8']);
  assert.equal(b.esegui('testo', { pos: [0, 0], testo: '  ' }).codice, 'argomento');
  uguale(errori(b), []);
});

test('QUOTA: lineare guidata dal cursore, allineata, in un colpo; misura zero rifiutata', () => {
  const b = banchetto();
  b.riga('DIM 0;0 4,40;3');
  const s = b.lavoro.sessione;
  uguale(s.attiva().richiesta.opzioni, ['Allineata', 'Orizzontale', 'Verticale', 'Stile']);
  uguale([s.anteprima([2, -1])[0].modo, s.anteprima([6, 1])[0].modo], ['orizzontale', 'verticale'], 'la quota lineare segue il cursore');
  b.riga('6;1');
  uguale((({ tipo, da, a, linea, modo }) => ({ tipo, da, a, linea, modo }))(ultimo(b)), { tipo: 'quota', da: [0, 0], a: [4.4, 3], linea: [6, 1], modo: 'verticale' });
  assert.equal(b.storia().at(-1), 'esito: Quota verticale di 3,00 m');
  b.riga('DIM 0;0 3;4 A');
  assert.equal(s.anteprima([0, 2])[0].modo, 'allineata');
  b.riga('0;2');
  assert.equal(b.storia().at(-1), 'esito: Quota allineata di 5,00 m');
  const esito = b.esegui('quota', { da: [0, 0], a: [4.4, 0], linea: [2, -0.6], modo: 'orizzontale', lucido: 'QUOTE', testo: 'L' });
  uguale([esito.ok, esito.esito.valore, ultimo(b).lucido, ultimo(b).testo, ultimo(b).altezza], [true, 4.4, 'l5', 'L', 0.18]);
  assert.equal(b.esegui('quota', { da: [0, 0], a: [0, 3], linea: [1, 1], modo: 'orizzontale' }).errore, 'Quota: in orizzontale fra questi due punti la misura è zero');
  assert.equal(b.esegui('quota', { da: [1, 1], a: [1, 1], linea: [1, 2] }).ok, false);
  assert.equal(b.esegui('quota', { da: [0, 0], a: [1, 0], linea: [0, 1], modo: 'obliqua' }).codice, 'argomento');
  assert.equal(b.oggetti().length, 3);
});

test('TRATTEGGIO: contorno scelto per oggetti o dato per punti, motivi, giro non chiuso', () => {
  const b = banchetto();
  b.esegui('rettangolo', { da: [0, 0], a: [4, 3] });
  const rett = ultimo(b).id;
  b.lavoro.selezione.solo([rett]);
  b.riga('H');   // c'è già una selezione: chiede subito il motivo
  assert.equal(b.lavoro.sessione.attiva().richiesta.messaggio, 'Motivo');
  b.riga('', '0,20', '30');
  uguale((({ tipo, contorno, motivo, passo, angolo }) => ({ tipo, contorno, motivo, passo, angolo }))(ultimo(b)), { tipo: 'tratteggio', contorno: [[0, 0], [4, 0], [4, 3], [0, 3]], motivo: 'linee', passo: 0.2, angolo: 30 });
  assert.equal(b.storia().at(-1), 'esito: 1 tratteggio, 12,00 m²');
  // per punti, pieno: non chiede passo e angolo
  b.lavoro.selezione.svuota();
  b.riga('H P 10;0 12;0 12;2', '', 'Pieno');
  uguale([ultimo(b).contorno, ultimo(b).motivo, b.lavoro.sessione.attiva()], [[[10, 0], [12, 0], [12, 2]], 'pieno', null]);
  assert.equal(b.riga('H P 0;0 1;0 1;1', '').richiesta.predefinito, 'Pieno', 'l\'ultimo motivo resta proposto');
  b.lavoro.sessione.interrompi();
  // in un colpo: un cerchio e una linea sola; il cerchio dà il tratteggio, la linea resta fuori e viene detto
  b.esegui('cerchio', { centro: [20, 0], raggio: 1 }); const cerchio = ultimo(b).id;
  b.esegui('linea', { punti: [[30, 0], [31, 0]] }); const linea = ultimo(b).id;
  const esito = b.esegui('tratteggio', { oggetti: [cerchio, linea], motivo: 'incrociato', lucido: 'ARREDI' });
  assert.match(esito.messaggio, /^1 tratteggio, 3,1[34] m²\. 1 giro non chiuso lasciato fuori$/);
  uguale([ultimo(b).motivo, ultimo(b).passo, ultimo(b).angolo, ultimo(b).lucido, ultimo(b).contorno.length, ultimo(b).archi.length], ['incrociato', 0.1, 45, 'l6', 4, 4]);
  assert.match(b.esegui('tratteggio', { oggetti: [linea] }).errore, /non formano un contorno chiuso/);
  assert.equal(b.esegui('tratteggio', {}).codice, 'argomento');
  assert.equal(b.esegui('tratteggio', { punti: [[0, 0], [1, 0], [2, 0]] }).ok, false, 'tre punti in fila non chiudono un\'area');
  // un tratteggio si sposta e si annulla come ogni oggetto
  const prima = b.oggetti().length;
  b.esegui('annulla'); assert.equal(b.oggetti().length, prima - 1);
});

// ---------- trasformazioni ----------

test('SPOSTA, COPIA, RUOTA, SPECCHIA, SCALA: numeri giusti su linea, polilinea, cerchio, arco, testo', () => {
  const b = banchetto();
  b.esegui('linea', { punti: [[0, 0], [2, 0]] }); b.esegui('polilinea', { punti: [[0, 0], [1, 0], [1, 1]] }); b.esegui('cerchio', { centro: [1, 1], raggio: 0.5 });
  b.esegui('arco', { modo: 'centro', punti: [[0, 0], [1, 0], [0, 1]] }); b.esegui('testo', { pos: [1, 0], testo: 'A', angolo: 0 });
  const ids = b.oggetti().map(o => o.id), [linea, poli, cerchio, arco, testo] = ids, o = id => b.m('docOggetto')(b.doc, id);
  assert.equal(b.esegui('sposta', { oggetti: ids, da: [0, 0], a: [3, 4] }).messaggio, '5 oggetti spostati di 5,00 m');
  uguale([o(linea).da, o(linea).a, o(poli).punti, o(cerchio).centro, o(arco).centro, o(testo).pos], [[3, 4], [5, 4], [[3, 4], [4, 4], [4, 5]], [4, 5], [3, 4], [4, 4]]);
  b.esegui('sposta', { oggetti: ids, da: [3, 4], a: [0, 0] });
  // ruota di 90 gradi intorno all'origine
  assert.equal(b.esegui('ruota', { oggetti: ids, centro: [0, 0], angolo: 90 }).messaggio, '5 oggetti ruotati di 90,00°');
  uguale(tondo([o(linea).a, o(poli).punti, o(cerchio).centro, o(cerchio).raggio, o(arco).da, o(arco).a, o(testo).pos, o(testo).angolo]), [[0, 2], [[0, 0], [0, 1], [-1, 1]], [-1, 1], 0.5, 90, 180, [0, 1], 90]);
  b.esegui('ruota', { oggetti: ids, centro: [0, 0], angolo: -90 });
  // scala 2 rispetto a (1;0)
  assert.equal(b.esegui('scala', { oggetti: ids, centro: [1, 0], fattore: 2 }).messaggio, '5 oggetti scalati di 2,000 volte');
  uguale(tondo([o(linea).da, o(linea).a, o(cerchio).centro, o(cerchio).raggio, o(arco).centro, o(arco).raggio, o(arco).da, o(testo).altezza]), [[-1, 0], [3, 0], [1, 2], 1, [-1, 0], 2, 0, 0.4]);
  b.esegui('scala', { oggetti: ids, centro: [1, 0], fattore: 0.5 });
  assert.equal(b.esegui('scala', { oggetti: ids, centro: [1, 0], fattore: 0 }).errore, 'Scala: il fattore deve essere maggiore di zero');
  // specchia rispetto all'asse Y: nascono copie, gli originali restano; l'arco resta antiorario, il testo leggibile
  const esito = b.esegui('specchia', { oggetti: ids, da: [0, 0], a: [0, 1] });
  uguale([esito.messaggio, b.oggetti().length], ['5 oggetti specchiati', 10]);
  const copie = esito.esito.creati.map(o);
  uguale(tondo([copie[0].da, copie[0].a, copie[2].centro, copie[3].da, copie[3].a, copie[4].pos, copie[4].angolo, copie[4].all]), [[0, 0], [-2, 0], [-1, 1], 90, 180, [-1, 0], 0, 'dx']);
  uguale(tondo(o(linea).a), [2, 0]);
  // con cancella: gli originali diventano la copia
  b.esegui('specchia', { oggetti: [cerchio], da: [0, 0], a: [1, 0], cancella: true });
  uguale([tondo(o(cerchio).centro), b.oggetti().length], [[1, -1], 10]);
  // copia e ruota con copia
  const c = b.esegui('copia', { oggetti: [linea, poli], da: [0, 0], a: [0, 10] });
  uguale([c.messaggio, tondo(o(c.esito.creati[0]).da), tondo(o(c.esito.creati[1]).punti[2]), tondo(o(linea).da)], ['2 oggetti copiati', [0, 10], [1, 11], [0, 0]]);
  const r = b.esegui('ruota', { oggetti: [linea], centro: [0, 0], angolo: 180, copia: true });
  uguale([r.messaggio, tondo(o(r.esito.creati[0]).a), tondo(o(linea).a)], ['1 copia ruotata di 180,00°', [-2, 0], [2, 0]]);
  assert.equal(b.esegui('sposta', { oggetti: ids, da: [1, 1], a: [1, 1] }).ok, false);
  assert.equal(b.esegui('sposta', { oggetti: ['o999'], da: [0, 0], a: [1, 1] }).codice, 'argomento');
});

test('trasformazioni guidate: selezione già fatta o chiesta, anteprima, più copie in un passo, opzioni', () => {
  const b = banchetto(), s = b.lavoro.sessione;
  b.esegui('linea', { punti: [[0, 0], [2, 0]] });
  const linea = ultimo(b).id, o = id => b.m('docOggetto')(b.doc, id);
  // senza selezione il comando la chiede; "tutto" e Invio
  assert.equal(b.riga('M').richiesta.tipo, 'selezione');
  b.riga('tutto', '', '0;0');
  uguale(tondo(s.anteprima([1, 1]).map(f => [f.da, f.a])), [[[0, 0], [1, 1]], [[1, 1], [3, 1]]], 'l\'elastico e l\'oggetto come sarebbe');
  b.riga('@1;1');
  uguale([o(linea).da, o(linea).a, s.attiva()], [[1, 1], [3, 1], null]);
  // con la selezione già fatta parte dal punto base; due copie, un solo passo
  b.lavoro.selezione.solo([linea]);
  assert.equal(b.riga('CO').richiesta.messaggio, 'Punto base');
  b.riga('1;1 @0;1 @0;2', '');
  uguale([b.oggetti().length, b.lavoro.registro.fatti.at(-1).nome, b.lavoro.registro.fatti.length], [3, 'Copia', 3]);
  uguale(b.oggetti().slice(1).map(x => x.da), [[1, 2], [1, 3]]);
  b.esegui('annulla'); assert.equal(b.oggetti().length, 1, 'le copie di un comando si annullano insieme');
  // ruota con l'angolo scritto e con l'opzione Copia
  b.lavoro.selezione.solo([linea]);
  b.riga('RO 1;1 C 90');
  uguale([b.oggetti().length, tondo(ultimo(b).a), o(linea).a], [2, [1, 3], [3, 1]]);
  // specchia: Invio tiene gli originali
  b.lavoro.selezione.solo([linea]);
  b.riga('MI 0;0 1;0', '');
  uguale([b.oggetti().length, tondo(ultimo(b).a)], [3, [3, -1]]);
  // scala con riferimento: una lunghezza di 2 deve diventare 5
  b.lavoro.selezione.solo([linea]);
  b.riga('SC 1;1 R 2 5');
  uguale(tondo([o(linea).da, o(linea).a]), [[1, 1], [6, 1]]);
  b.lavoro.selezione.solo([linea]);
  b.riga('SC 1;1 0,4');
  uguale(tondo(o(linea).a), [3, 1]);
  uguale(errori(b), []);
});

test('lucidi bloccati e proposte: ciò che è bloccato resta dov\'è, in proposta il disegno vero non cambia', () => {
  const b = banchetto(), o = id => b.m('docOggetto')(b.doc, id);
  b.esegui('linea', { punti: [[0, 0], [2, 0]] }); const libera = ultimo(b).id;
  b.esegui('linea', { punti: [[0, 1], [2, 1]], lucido: 'MURI' }); const ferma = ultimo(b).id;
  b.esegui('lucido', { azione: 'imposta', nome: 'MURI', bloccato: true });
  const esito = b.esegui('sposta', { oggetti: [libera, ferma], da: [0, 0], a: [0, 5] });
  uguale([esito.messaggio, o(libera).da, o(ferma).da], ['1 oggetto spostato di 5,00 m, 1 su lucidi bloccati', [0, 5], [0, 1]]);
  for (const [nome, altri] of [['sposta', { da: [0, 0], a: [1, 0] }], ['copia', { da: [0, 0], a: [1, 0] }], ['ruota', { centro: [0, 0], angolo: 10 }], ['specchia', { da: [0, 0], a: [1, 0] }], ['scala', { centro: [0, 0], fattore: 2 }], ['esplodi', {}]]) {
    const r = b.esegui(nome, { oggetti: [ferma], ...altri });
    uguale([r.ok, r.codice], [false, 'bloccato'], nome);
  }
  for (const [nome, argomenti] of [['offset', { oggetto: ferma, lato: [0, 3] }], ['taglia', { oggetto: ferma, punto: [1, 1] }], ['estendi', { oggetto: ferma, punto: [2, 1] }], ['raccorda', { primo: ferma, secondo: libera }]]) assert.equal(b.esegui(nome, argomenti).ok, false, nome);
  uguale([o(ferma).da, o(ferma).a, b.oggetti().length], [[0, 1], [2, 1], 2]);
  // in proposta
  const p = b.m('propostaApri')(b.lavoro.registro, { titolo: 'Prova', fonte: 'assistente' });
  const in1 = b.esegui('ruota', { oggetti: [libera], centro: [0, 5], angolo: 90 }, { fonte: 'assistente', proposta: p });
  const in2 = b.esegui('rettangolo', { da: [0, 0], a: [1, 1] }, { fonte: 'assistente', proposta: p });
  uguale([in1.ok, in2.ok, tondo(o(libera).a), p.differenze().aggiunti.length, p.differenze().cambiati.length], [true, true, [2, 5], 1, 1]);
  assert.equal(b.esegui('sposta', { oggetti: [libera], da: [0, 0], a: [1, 0] }).codice, 'vietato', 'con una proposta in attesa il disegno vero non si cambia');
  assert.equal(b.esegui('misura', { da: [0, 0], a: [3, 4] }).ok, true, 'le misure sì');
  p.accetta();
  uguale([tondo(o(libera).a), b.oggetti().length, b.lavoro.registro.fatti.at(-1).nome], [[0, 7], 3, 'Prova']);
});

// ---------- offset ----------

test('OFFSET: linea, polilinea aperta e chiusa, cerchio, arco; tipi non gestiti detti a parole', () => {
  const b = banchetto(), o = id => b.m('docOggetto')(b.doc, id);
  b.esegui('linea', { punti: [[0, 0], [4, 0]], lucido: 'MURI' }); const linea = ultimo(b).id;
  let r = b.esegui('offset', { oggetto: linea, distanza: 0.3, lato: [1, 5] });
  uguale([r.messaggio, tondo(ultimo(b).da), tondo(ultimo(b).a), ultimo(b).lucido], ['Copia parallela a 0,30 m', [0, 0.3], [4, 0.3], 'l2'], 'la copia sta sul lucido dell\'originale');
  b.esegui('offset', { oggetto: linea, distanza: 0.3, lato: [1, -5] });
  uguale(tondo([ultimo(b).da, ultimo(b).a]), [[0, -0.3], [4, -0.3]]);
  // una L: all'interno lo spigolo arretra su tutti e due i lati, all'esterno avanza
  b.esegui('polilinea', { punti: [[0, 0], [4, 0], [4, 3]] }); const elle = ultimo(b).id;
  b.esegui('offset', { oggetto: elle, distanza: 0.5, lato: [2, 1] });
  uguale(tondo(ultimo(b).punti), [[0, 0.5], [3.5, 0.5], [3.5, 3]]);
  b.esegui('offset', { oggetto: elle, distanza: 0.5, lato: [5, 1] });
  uguale(tondo(ultimo(b).punti), [[0, -0.5], [4.5, -0.5], [4.5, 3]]);
  // rettangolo chiuso: dentro e fuori
  b.esegui('rettangolo', { da: [10, 0], a: [14, 3] }); const rett = ultimo(b).id;
  b.esegui('offset', { oggetto: rett, distanza: 0.25, lato: [12, 1] });
  uguale([tondo(ultimo(b).punti), ultimo(b).chiusa], [[[10.25, 0.25], [13.75, 0.25], [13.75, 2.75], [10.25, 2.75]], true]);
  b.esegui('offset', { oggetto: rett, distanza: 0.25, lato: [12, -9] });
  uguale(tondo(ultimo(b).punti), [[9.75, -0.25], [14.25, -0.25], [14.25, 3.25], [9.75, 3.25]]);
  // cerchio e arco
  b.esegui('cerchio', { centro: [20, 0], raggio: 1 }); const cerchio = ultimo(b).id;
  b.esegui('offset', { oggetto: cerchio, distanza: 0.4, lato: [20.1, 0] }); vicino(ultimo(b).raggio, 0.6);
  b.esegui('offset', { oggetto: cerchio, distanza: 0.4, lato: [25, 0] }); vicino(ultimo(b).raggio, 1.4);
  assert.equal(b.esegui('offset', { oggetto: cerchio, distanza: 1, lato: [20, 0] }).errore, 'Offset: verso il centro la distanza è più grande del raggio');
  b.esegui('arco', { modo: 'centro', punti: [[30, 0], [32, 0], [30, 2]] }); const arco = ultimo(b).id;
  b.esegui('offset', { oggetto: arco, distanza: 0.5, lato: [35, 5] });
  uguale(tondo((({ tipo, centro, raggio, da, a }) => [tipo, centro, raggio, da, a])(ultimo(b))), ['arco', [30, 0], 2.5, 0, 90]);
  b.esegui('testo', { pos: [0, 9], testo: 'x' });
  assert.equal(b.esegui('offset', { oggetto: ultimo(b).id, distanza: 1, lato: [0, 0] }).errore, 'Offset vale per linee, polilinee, cerchi e archi: testo non si può copiare in parallelo');
  assert.equal(o(linea).da[1], 0, 'l\'originale non cambia');
  // guidato: la distanza una volta, poi oggetto e lato quante volte si vuole
  const quanti = b.oggetti().length;
  b.riga('O 0,10 ' + linea + ' 0;9 ' + linea + ' 0;-9', '');
  uguale([b.oggetti().length, tondo(ultimo(b).da), b.lavoro.registro.fatti.at(-1).nome, b.lavoro.sessione.attiva()], [quanti + 2, [0, -0.1], 'Offset', null]);
  assert.equal(b.riga('O').richiesta.predefinito, 0.1, 'l\'ultima distanza resta proposta');
});

// ---------- taglia ed estendi ----------

test('TAGLIA: linea fra due limiti, in testa, cerchio, arco, polilinea aperta e chiusa', () => {
  const b = banchetto(), o = id => b.m('docOggetto')(b.doc, id);
  const nuovo = (nome, argomenti) => { const r = b.esegui(nome, argomenti); assert.ok(r.ok, r.errore); return r.esito.creati[0]; };
  const base = nuovo('linea', { punti: [[0, 0], [10, 0]], lucido: 'MURI' });
  nuovo('linea', { punti: [[3, -1], [3, 1]] }); nuovo('linea', { punti: [[7, -1], [7, 1]] });
  // un clic in mezzo: restano i due pezzi fuori dai limiti; il primo tiene l'id
  let r = b.esegui('taglia', { oggetto: base, punto: [5, 0.01] });
  uguale([r.messaggio, r.esito.cambiati, r.esito.creati.length], ['Tolto un tratto: linea', [base], 1]);
  uguale(tondo([o(base).da, o(base).a, o(r.esito.creati[0]).da, o(r.esito.creati[0]).a, o(r.esito.creati[0]).lucido]), [[0, 0], [3, 0], [7, 0], [10, 0], 'l2']);
  assert.equal(b.esegui('taglia', { oggetto: base, punto: [1, 0] }).ok, false, 'il pezzo rimasto tocca il limite solo con un estremo: non ha più un tratto da togliere');
  uguale(tondo([o(base).da, o(base).a]), [[0, 0], [3, 0]]);
  // un clic in testa: la linea si accorcia fino al limite
  const testa = nuovo('linea', { punti: [[0, -20], [10, -20]] }); nuovo('linea', { punti: [[3, -21], [3, -19]] });
  r = b.esegui('taglia', { oggetto: testa, punto: [1, -20] });
  uguale([tondo([o(testa).da, o(testa).a]), r.esito.creati], [[[3, -20], [10, -20]], []]);
  // cerchio attraversato da una linea: resta l'arco dalla parte opposta al clic
  const cerchio = nuovo('cerchio', { centro: [20, 0], raggio: 2 }), taglio = nuovo('linea', { punti: [[15, 0], [25, 0]] });
  assert.match(b.esegui('taglia', { oggetto: cerchio, punto: [20, 2], limiti: [base] }).errore, /servono due incroci/);
  r = b.esegui('taglia', { oggetto: cerchio, punto: [20, 2], limiti: [taglio] });
  uguale([r.esito.tolti, tondo((({ tipo, centro, raggio, da, a }) => [tipo, centro, raggio, da, a])(o(r.esito.creati[0])))], [[cerchio], ['arco', [20, 0], 2, 180, 0]], 'tolta la metà di sopra');
  // l'arco rimasto, tagliato da una verticale: via il quarto dalla parte del clic
  const arco = r.esito.creati[0];
  nuovo('linea', { punti: [[20, -5], [20, 5]] });
  r = b.esegui('taglia', { oggetto: arco, punto: [21.4, -1.4] });
  uguale(tondo([o(arco).da, o(arco).a]), [180, 270]);
  // polilinea aperta: il tratto fra due limiti, che scavalca un vertice
  const poli = nuovo('polilinea', { punti: [[30, 0], [34, 0], [34, 4]] });
  const l1 = nuovo('linea', { punti: [[32, -1], [32, 1]] }), l2 = nuovo('linea', { punti: [[33, 2], [35, 2]] });
  r = b.esegui('taglia', { oggetto: poli, punto: [34, 0.5], limiti: [l1, l2] });
  uguale(tondo([o(poli).punti, o(r.esito.creati[0]).punti, o(r.esito.creati[0]).chiusa]), [[[30, 0], [32, 0]], [[34, 2], [34, 4]], false]);
  // polilinea chiusa: si apre, e resta la parte lontana dal clic
  const rett = nuovo('rettangolo', { da: [40, 0], a: [44, 3] }), sega = nuovo('linea', { punti: [[42, -1], [42, 4]] });
  r = b.esegui('taglia', { oggetto: rett, punto: [44, 1.5], limiti: [sega] });
  uguale(tondo([o(rett).punti, o(rett).chiusa]), [[[42, 3], [40, 3], [40, 0], [42, 0]], false]);
  // nessun incrocio, e tipi che non si tagliano
  const sola = nuovo('linea', { punti: [[0, 50], [1, 50]] });
  assert.equal(b.esegui('taglia', { oggetto: sola, punto: [0.5, 50] }).errore, 'Taglia: linea non incontra nessun limite in quel tratto');
  const testo = nuovo('testo', { pos: [0, 60], testo: 'x' });
  assert.equal(b.esegui('taglia', { oggetto: testo, punto: [0, 60] }).errore, 'Taglia vale per linee, polilinee, cerchi e archi: testo non si taglia');
});

test('ESTENDI: linea fino a una linea e a un cerchio, polilinea, arco; nessun limite da quella parte', () => {
  const b = banchetto(), o = id => b.m('docOggetto')(b.doc, id);
  const nuovo = (nome, argomenti) => { const r = b.esegui(nome, argomenti); assert.ok(r.ok, r.errore); return r.esito.creati[0]; };
  const linea = nuovo('linea', { punti: [[0, 0], [2, 0]] }), muro = nuovo('linea', { punti: [[5, -1], [5, 1]] }), lontano = nuovo('linea', { punti: [[8, -1], [8, 1]] });
  let r = b.esegui('estendi', { oggetto: linea, punto: [1.9, 0] });
  uguale([r.messaggio, tondo(o(linea).a), o(linea).da], ['Allungato fino al limite: linea', [5, 0], [0, 0]], 'si ferma al primo limite');
  b.esegui('estendi', { oggetto: linea, punto: [4.9, 0] });
  uguale(tondo(o(linea).a), [8, 0], 'e la volta dopo al successivo');
  assert.equal(b.esegui('estendi', { oggetto: linea, punto: [0.1, 0] }).errore, 'Estendi: da quella parte linea non incontra nessun limite');
  assert.equal(b.esegui('estendi', { oggetto: linea, punto: [7.9, 0] }).ok, false);
  // un limite che la retta non raggiunge non conta: la linea corta sta sopra
  const corta = nuovo('linea', { punti: [[0, 10], [1, 10]] }); nuovo('linea', { punti: [[3, 11], [3, 12]] });
  assert.equal(b.esegui('estendi', { oggetto: corta, punto: [1, 10] }).ok, false);
  // fino a un cerchio: il primo dei due incroci; dall'altro capo, fino all'altro lato dall'interno
  const cerchio = nuovo('cerchio', { centro: [20, 0], raggio: 2 }), verso = nuovo('linea', { punti: [[14, 0], [15, 0]] });
  b.esegui('estendi', { oggetto: verso, punto: [15, 0], limiti: [cerchio] });
  uguale(tondo(o(verso).a), [18, 0]);
  b.esegui('estendi', { oggetto: verso, punto: [18, 0], limiti: [cerchio] });
  uguale(tondo(o(verso).a), [22, 0]);
  // polilinea aperta, dal primo punto
  const poli = nuovo('polilinea', { punti: [[30, 2], [30, 5], [33, 5]] }); nuovo('linea', { punti: [[28, 0], [32, 0]] });
  b.esegui('estendi', { oggetto: poli, punto: [30, 2.1] });
  uguale(tondo(o(poli).punti), [[30, 0], [30, 5], [33, 5]]);
  const rett = nuovo('rettangolo', { da: [40, 0], a: [41, 1] });
  assert.equal(b.esegui('estendi', { oggetto: rett, punto: [40, 0] }).errore, 'Estendi vale per linee, polilinee aperte e archi: polilinea chiusa non si estende');
  // arco: prosegue lungo il suo cerchio fino alla linea, da una parte e dall'altra
  const arco = nuovo('arco', { modo: 'centro', punti: [[50, 0], [52, 0], [50, 2]] }), asse = nuovo('linea', { punti: [[45, 0], [49, 0]] }), sotto = nuovo('linea', { punti: [[50, -1], [50, -3]] });
  b.esegui('estendi', { oggetto: arco, punto: [50, 2], limiti: [asse, sotto] });
  uguale(tondo([o(arco).da, o(arco).a]), [0, 180]);
  b.esegui('estendi', { oggetto: arco, punto: [52, 0], limiti: [asse, sotto] });
  uguale(tondo([o(arco).da, o(arco).a]), [270, 180]);
  assert.equal(b.esegui('estendi', { oggetto: cerchio, punto: [22, 0] }).errore, 'Estendi vale per linee, polilinee aperte e archi: cerchio non si estende');
  assert.equal(o(muro).a[1], 1); assert.equal(o(lontano).a[1], 1);
});

test('TAGLIA ed ESTENDI guidati: limiti scelti o tutti, un clic per tratto, Indietro, un solo passo', () => {
  const b = banchetto(), s = b.lavoro.sessione, o = id => b.m('docOggetto')(b.doc, id);
  b.esegui('linea', { punti: [[0, 0], [10, 0]] }); const base = ultimo(b).id;
  b.esegui('linea', { punti: [[3, -1], [3, 1]] }); const l1 = ultimo(b).id;
  b.esegui('linea', { punti: [[7, -1], [7, 1]] });
  const passi = b.lavoro.registro.fatti.length;
  b.lavoro.selezione.solo([base]);
  assert.equal(b.riga('TR').richiesta.tipo, 'selezione');
  assert.equal(b.lavoro.selezione.quanti(), 0, 'la selezione di prima non diventa il limite per sbaglio');
  b.riga('');   // Invio a vuoto: tutti gli oggetti fanno da limite
  uguale([s.attiva().richiesta.tipo, s.attiva().richiesta.messaggio], ['oggetto', 'Tratto da togliere']);
  s.punto([1, 0], base);
  uguale([b.oggetti().length, tondo([o(base).da, o(base).a]), s.attiva().richiesta.opzioni], [3, [[3, 0], [10, 0]], ['Indietro']]);
  s.punto([8, 0], base);
  uguale(tondo([o(base).da, o(base).a]), [[3, 0], [7, 0]]);
  b.riga('I');
  uguale(tondo([o(base).da, o(base).a]), [[3, 0], [10, 0]], 'Indietro rimette l\'ultimo tratto');
  s.punto([50, 50], null);
  assert.match(b.storia().at(-1), /Nessun oggetto in quel punto/);
  b.riga(base);
  assert.match(b.storia().at(-1), /il tratto si indica con un clic/);
  b.riga('');
  uguale([s.attiva(), b.lavoro.registro.fatti.length, b.lavoro.registro.fatti.at(-1).nome], [null, passi + 1, 'Taglia']);
  b.esegui('annulla');
  uguale([b.oggetti().length, o(base).da, o(base).a], [3, [0, 0], [10, 0]]);
  // estendi con un limite scelto
  b.esegui('linea', { punti: [[0, 5], [1, 5]] }); const corta = ultimo(b).id;
  b.esegui('linea', { punti: [[3, 4], [3, 6]] }); const vicina = ultimo(b).id;
  b.esegui('linea', { punti: [[6, 4], [6, 6]] }); const lontana = ultimo(b).id;
  b.riga('EX', lontana, '');
  assert.equal(b.lavoro.selezione.quanti(), 0);
  s.punto([0.9, 5], corta);
  uguale(tondo(o(corta).a), [6, 5], 'solo il limite scelto conta: quello più vicino viene scavalcato');
  b.riga('');
  assert.equal(b.lavoro.registro.fatti.at(-1).nome, 'Estendi');
  assert.ok(o(l1) && o(vicina));
});

// ---------- raccorda ed esplodi ----------

test('RACCORDA: a spigolo con raggio zero, con arco tangente, parte da tenere scelta con il clic', () => {
  const b = banchetto(), o = id => b.m('docOggetto')(b.doc, id);
  const nuovo = (nome, argomenti) => { const r = b.esegui(nome, argomenti); assert.ok(r.ok, r.errore); return r.esito.creati[0]; };
  // due linee che non si toccano: una va allungata, l'altra accorciata
  const a = nuovo('linea', { punti: [[0, 0], [3, 0]] }), c = nuovo('linea', { punti: [[4, -1], [4, 5]] });
  let r = b.esegui('raccorda', { primo: a, secondo: c });
  uguale([r.messaggio, tondo([o(a).da, o(a).a, o(c).da, o(c).a]), r.esito.creati], ['Linee unite a spigolo', [[0, 0], [4, 0], [4, 0], [4, 5]], []]);
  b.esegui('annulla');
  // con il clic si tiene l'altra parte della seconda linea
  b.esegui('raccorda', { primo: a, secondo: c, punto2: [4, -0.5] });
  uguale(tondo([o(c).da, o(c).a]), [[4, -1], [4, 0]]);
  b.esegui('annulla');
  // raggio 1 fra due linee ad angolo retto: tangenti a 1 m dallo spigolo, centro a (3;1), un quarto di giro
  r = b.esegui('raccorda', { primo: a, secondo: c, raggio: 1 });
  const arco = o(r.esito.creati[0]);
  uguale([r.messaggio, tondo([o(a).da, o(a).a, o(c).da, o(c).a]), tondo([arco.tipo, arco.centro, arco.raggio, arco.da, arco.a]), arco.lucido], ['Raccordo di raggio 1,00 m', [[0, 0], [3, 0], [4, 1], [4, 5]], ['arco', [3, 1], 1, 270, 0], o(a).lucido]);
  // angolo di 60 gradi: la tangente sta a raggio / tan(30°) dallo spigolo
  const d = nuovo('linea', { punti: [[10, 0], [20, 0]] }), e = nuovo('linea', { punti: [[10, 0], b.m('pPolare')([10, 0], 10, 60)] });
  r = b.esegui('raccorda', { primo: d, secondo: e, raggio: 0.5 });
  const t = 0.5 / Math.tan(Math.PI / 6), arco60 = o(r.esito.creati[0]);
  puntoVicino(o(d).da, [10 + t, 0]); puntoVicino(o(e).da, b.m('pPolare')([10, 0], t, 60));
  puntoVicino(arco60.centro, b.m('pPolare')([10, 0], 1, 30)); vicino(b.m('arcoAmpiezza')(arco60.da, arco60.a), 120, '', 1e-6);
  vicino(b.m('pDist')(arco60.centro, o(d).da), 0.5); vicino(b.m('pDist')(arco60.centro, o(e).da), 0.5);
  // errori detti a parole
  const f = nuovo('linea', { punti: [[0, 20], [1, 20]] }), g = nuovo('linea', { punti: [[0, 21], [1, 21]] }), h = nuovo('linea', { punti: [[0.5, 20], [0.5, 20.5]] });
  assert.equal(b.esegui('raccorda', { primo: f, secondo: g }).errore, 'Raccorda: le due linee sono parallele');
  assert.equal(b.esegui('raccorda', { primo: f, secondo: h, raggio: 3 }).errore, 'Raccorda: il raggio di 3,00 m è troppo grande per queste linee');
  assert.equal(b.esegui('raccorda', { primo: f, secondo: f }).errore, 'Raccorda: servono due linee diverse');
  assert.equal(b.esegui('raccorda', { primo: f, secondo: g, raggio: -1 }).codice, 'argomento');
  const cerchio = nuovo('cerchio', { centro: [0, 30], raggio: 1 });
  assert.match(b.esegui('raccorda', { primo: f, secondo: cerchio }).errore, /^Raccorda vale fra due linee: cerchio non si raccorda/);
  // guidato: l'opzione Raggio, poi due clic; il raggio resta per la volta dopo
  const p = nuovo('linea', { punti: [[40, 0], [45, 0]] }), q = nuovo('linea', { punti: [[40, 0], [40, 5]] }), s = b.lavoro.sessione;
  assert.equal(b.riga('F').richiesta.messaggio, 'Prima linea (raggio 0,00)');
  assert.equal(b.riga('R 0,5').richiesta.messaggio, 'Prima linea (raggio 0,50)');
  s.punto([44, 0], p); s.punto([40, 4], q);
  uguale([s.attiva(), tondo(o(p).da), tondo(o(q).da), tondo(ultimo(b).centro), ultimo(b).tipo], [null, [40.5, 0], [40, 0.5], [40.5, 0.5], 'arco']);
  assert.equal(b.riga('F').richiesta.messaggio, 'Prima linea (raggio 0,50)');
});

test('ESPLODI: polilinea in linee, blocco nei suoi oggetti, quota in linee e testo; gli oggetti semplici restano', () => {
  const b = banchetto(), o = id => b.m('docOggetto')(b.doc, id);
  b.esegui('rettangolo', { da: [0, 0], a: [4, 3], lucido: 'MURI' }); const rett = ultimo(b).id;
  let r = b.esegui('esplodi', { oggetti: [rett] });
  uguale([r.messaggio, r.esito.tolti, b.oggetti().map(x => [x.tipo, x.lucido, x.da, x.a])], ['1 oggetto esploso in 4 pezzi', [rett],
    [['linea', 'l2', [0, 0], [4, 0]], ['linea', 'l2', [4, 0], [4, 3]], ['linea', 'l2', [4, 3], [0, 3]], ['linea', 'l2', [0, 3], [0, 0]]]]);
  assert.equal(b.esegui('esplodi', { oggetti: b.oggetti().map(x => x.id) }).errore, 'Nulla da esplodere: linee, cerchi, archi e testi sono già oggetti semplici');
  // un blocco inserito ruotato e scalato: i suoi oggetti vanno al loro posto
  b.lavoro.registro.esegui('Blocco', t => { t.blocco.aggiungi({ nome: 'SEDIA', base: [1, 0], oggetti: [{ tipo: 'linea', lucido: 'ARREDI', da: [1, 0], a: [2, 0] }, { tipo: 'cerchio', lucido: 'NON-ESISTE', centro: [1, 1], raggio: 0.5 }] });
    t.aggiungi({ tipo: 'inserimento', blocco: 'SEDIA', pos: [10, 10], angolo: 90, scala: 2, colore: 'rosso' }); });
  const sedia = ultimo(b).id;
  r = b.esegui('esplodi', { oggetti: [sedia] });
  const pezzi = r.esito.creati.map(o);
  uguale(tondo(pezzi.map(x => [x.tipo, x.lucido, x.colore, x.da || x.centro, x.a || x.raggio])), [['linea', 'l6', 'rosso', [10, 10], [10, 12]], ['cerchio', 'l1', 'rosso', [8, 10], 1]], 'lucido del pezzo se esiste, altrimenti quello del blocco inserito');
  // quota: tre linee, due tratti e il testo con la misura
  b.esegui('quota', { da: [0, 10], a: [4.4, 10], linea: [2, 9], modo: 'orizzontale' }); const quota = ultimo(b).id;
  r = b.esegui('esplodi', { oggetti: [quota, pezzi[0].id] });
  assert.equal(r.messaggio, '1 oggetto esploso in 6 pezzi, 1 già semplici');
  uguale(r.esito.creati.map(id => o(id).tipo), ['linea', 'linea', 'linea', 'linea', 'linea', 'testo']);
  uguale([o(r.esito.creati[5]).testo, o(r.esito.creati[5]).all], ['4,40', 'centro']);
  // guidato, con la selezione già fatta; un passo solo
  b.esegui('polilinea', { punti: [[20, 0], [21, 0], [21, 1]] });
  b.lavoro.selezione.solo([ultimo(b).id]);
  const quanti = b.oggetti().length;
  b.riga('X');
  uguale([b.oggetti().length, b.lavoro.registro.fatti.at(-1).nome, b.lavoro.selezione.quanti()], [quanti + 1, 'Esplodi', 0]);
});

// ---------- interroga ----------

test('MISURA e AREA: sola lettura, nessun passo, ammessi a mano da tablet e telefono', () => {
  const b = banchetto();
  let r = b.esegui('misura', { da: [0, 0], a: [3, 4] });
  uguale([r.messaggio, r.esito.distanza, r.esito.dx, r.esito.dy, Math.round(r.esito.angolo * 100) / 100, r.passo], ['Distanza 5,00 m, angolo 53,13°, lungo X 3,00 m, lungo Y 4,00 m', 5, 3, 4, 53.13, null]);
  assert.equal(b.esegui('misura', { da: [1, 1], a: [1, 1] }).messaggio, 'Distanza 0,00 m, angolo 0,00°, lungo X 0,00 m, lungo Y 0,00 m');
  r = b.esegui('area', { punti: [[0, 0], [4, 0], [4, 3], [0, 3]] });
  uguale([r.messaggio, r.esito.area, r.esito.perimetro], ['Area 12,00 m², perimetro 14,00 m', 12, 14]);
  b.esegui('rettangolo', { da: [0, 0], a: [5, 2] }); const rett = ultimo(b).id;
  b.esegui('cerchio', { centro: [0, 0], raggio: 1 }); const cerchio = ultimo(b).id;
  b.esegui('linea', { punti: [[0, 0], [1, 0]] }); const linea = ultimo(b).id;
  b.esegui('tratteggio', { punti: [[0, 0], [2, 0], [2, 2]] }); const campitura = ultimo(b).id;
  assert.equal(b.esegui('area', { oggetto: rett }).messaggio, 'Area 10,00 m², perimetro 14,00 m');
  assert.equal(b.esegui('area', { oggetto: cerchio }).messaggio, 'Area 3,14 m², perimetro 6,28 m');
  assert.equal(b.esegui('area', { oggetto: campitura }).messaggio, 'Area 2,00 m², perimetro 6,83 m');
  assert.equal(b.esegui('area', { oggetto: linea }).errore, 'Area: linea non è una figura chiusa');
  assert.equal(b.esegui('area', {}).codice, 'argomento');
  const passi = b.lavoro.registro.fatti.length;
  // guidati; una misura passa sopra a un comando in corso senza chiuderlo
  b.riga('L 0;0 1;1');
  b.riga('DI 0;0 4,40;0');
  assert.equal(b.storia().at(-1), 'esito: Distanza 4,40 m, angolo 0,00°, lungo X 4,40 m, lungo Y 0,00 m');
  assert.equal(b.lavoro.sessione.attiva().comando.nome, 'linea', 'la linea riprende da dov\'era');
  b.riga('');
  b.riga('AR 0;0 4;0 4;3');
  uguale(tondo(b.lavoro.sessione.anteprima([0, 3])[0].punti), [[0, 0], [4, 0], [4, 3], [0, 3]]);
  b.riga('0;3', '');
  assert.equal(b.storia().at(-1), 'esito: Area 12,00 m², perimetro 14,00 m');
  b.riga('AR O ' + rett);
  assert.equal(b.storia().at(-1), 'esito: Area 10,00 m², perimetro 14,00 m');
  assert.equal(b.lavoro.registro.fatti.length, passi + 1, 'solo la linea ha lasciato un passo');
  // da tablet: a mano le misure sì, le modifiche no
  const m = b.m, lettura = m('lavoroNuovo')(m('docNuovo')('Tablet'), { lettura: true });
  uguale([m('comandoEsegui')(lettura, 'misura', { da: [0, 0], a: [1, 0] }, { fonte: 'tocco' }).ok, m('comandoEsegui')(lettura, 'area', { punti: [[0, 0], [1, 0], [1, 1]] }, { fonte: 'tocco' }).ok,
    m('comandoEsegui')(lettura, 'rettangolo', { da: [0, 0], a: [1, 1] }, { fonte: 'tocco' }).codice, lettura.sessione.avvia('misura', { fonte: 'tocco' }), lettura.sessione.avvia('sposta', { fonte: 'tocco' })], [true, true, 'vietato', true, false]);
});

// ---------- agganci ----------

test('agganci: estremo, medio, centro, quadrante, intersezione, perpendicolare, vicino, con le loro precedenze', () => {
  const b = banchetto(), m = b.m, trova = (p, opz) => { const r = m('aggTrova')(b.doc, p, 0.1, opz); return r && [r.tipo, tondo(r.p)]; };
  b.esegui('linea', { punti: [[0, 0], [4, 0]] }); const linea = ultimo(b).id;
  b.esegui('linea', { punti: [[1, -1], [1, 3]] });
  b.esegui('cerchio', { centro: [10, 0], raggio: 2 });
  b.esegui('arco', { modo: 'centro', punti: [[20, 0], [22, 0], [20, 2]] });
  b.esegui('polilinea', { punti: [[30, 0], [32, 0], [32, 2]], chiusa: true });
  b.esegui('testo', { pos: [40, 0], testo: 'x' });
  uguale(trova([4.05, 0.05]), ['estremo', [4, 0]]);
  uguale(trova([2.04, -0.03]), ['medio', [2, 0]]);
  uguale(trova([1.03, 0.04]), ['intersezione', [1, 0]]);
  uguale(trova([3, 0.06]), ['vicino', [3, 0]], 'lontano dai punti notevoli resta il punto più vicino sul segno');
  assert.equal(trova([3, 0.5]), null, 'fuori portata non si aggancia nulla');
  uguale(trova([10.05, 0.05]), ['centro', [10, 0]]);
  uguale(trova([10.02, 2.05]), ['quadrante', [10, 2]]);
  uguale(trova([11.5, 1.4]), ['vicino', tondo(m('pPolare')([10, 0], 2, m('pAngolo')([10, 0], [11.5, 1.4])))]);
  uguale(trova([8.05, 0.03]), ['quadrante', [8, 0]]);
  uguale(trova([20.03, 0.03]), ['centro', [20, 0]], 'il centro di un arco, che sta fuori dal suo ingombro');
  uguale(trova([22.02, -0.05]), ['estremo', [22, 0]]);
  uguale(trova([21.4, 1.45]), ['medio', tondo(m('pPolare')([20, 0], 2, 45))]);
  uguale(trova([31, 1.04]), ['medio', [31, 1]], 'il lato che chiude la polilinea ha il suo punto medio');
  uguale(trova([40.02, 0]), ['inserimento', [40, 0]]);
  // perpendicolare: serve il punto di partenza; un punto notevole a portata vince
  uguale(trova([3.05, 0.04], { da: [3, 5] }), ['perpendicolare', [3, 0]]);
  uguale(trova([3.05, 0.04], { da: [3.5, 5] }), ['vicino', [3.05, 0]], 'il piede della perpendicolare è lontano dal cursore');
  uguale(trova([4.02, 0.04], { da: [4, 5] }), ['estremo', [4, 0]]);
  uguale(trova([11.4, 1.45], { da: [13, 3] }), ['perpendicolare', tondo(m('pPolare')([10, 0], 2, 45))], 'su un cerchio: verso il centro');
  // modi esclusi
  uguale(trova([4.05, 0.05], { modi: { estremo: false } }), ['vicino', [4, 0]]);
  assert.equal(trova([3, 0.06], { modi: { vicino: false } }), null);
  // lucido nascosto: niente; lucido bloccato: ci si aggancia lo stesso
  b.esegui('lucido', { azione: 'nuovo', nome: 'ALTRO' });
  b.esegui('linea', { punti: [[0, 50], [4, 50]] });
  b.esegui('lucido', { azione: 'corrente', nome: '0' });
  b.esegui('lucido', { azione: 'imposta', nome: 'ALTRO', bloccato: true });
  uguale(trova([4.03, 50.03]), ['estremo', [4, 50]]);
  b.esegui('lucido', { azione: 'imposta', nome: 'ALTRO', visibile: false });
  assert.equal(trova([4.03, 50.03]), null);
  // dentro un blocco inserito: estremi e medi letti dal suo disegno
  b.lavoro.registro.esegui('Blocco', t => { t.blocco.aggiungi({ nome: 'B', oggetti: [{ tipo: 'linea', da: [0, 0], a: [2, 0] }] }); t.aggiungi({ tipo: 'inserimento', blocco: 'B', pos: [60, 0] }); });
  uguale(trova([62.03, 0.02]), ['estremo', [62, 0]]);
  uguale(trova([61.03, 0.02]), ['medio', [61, 0]]);
  uguale(trova([60.03, 0.02])[1], [60, 0]);
  assert.equal(m('aggTrova')(b.doc, [4.05, 0.05], 0.1).id, linea, 'dice anche di quale oggetto');
  assert.equal(m('aggTrova')(b.doc, [4.05, 0.05], 0.1).titolo, 'Estremo');
});

test('guida polare: il cursore vicino a una direzione a 45 gradi viene portato su quella', () => {
  const m = nucleo(), polare = m('aggPolare');
  let r = polare([3.02, 2.96], [0, 0], 0.1);
  assert.equal(r.angolo, 45); vicino(r.p[0], r.p[1]); vicino(r.p[0], 2.99);
  r = polare([5, 0.05], [1, 0], 0.1);
  uguale([r.angolo, tondo(r.p)], [0, [5, 0]]);
  r = polare([1.03, -4], [1, 0], 0.1);
  uguale([r.angolo, tondo(r.p)], [270, [1, -4]]);
  assert.equal(polare([3, 1], [0, 0], 0.1), null, 'lontano dalle otto direzioni il cursore resta libero');
  assert.equal(polare([1, 0], [1, 0], 0.1), null);
  r = polare([-2, 2.05], [0, 0], 0.1);
  assert.equal(r.angolo, 135);
});
