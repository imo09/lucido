// Prove delle maniglie, senza browser: dove stanno per ogni tipo, che cosa diventa l'oggetto, muri con le loro porte, vertici, comando guidato.
import test from 'node:test';
import assert from 'node:assert/strict';
import { banchetto, semplice } from './carica.mjs';

const tondo = v => JSON.parse(JSON.stringify(v, (k, x) => typeof x === 'number' ? Math.round(x * 1e6) / 1e6 + 0 : x));
function banco() {
  const b = banchetto(), { m, doc } = b;
  m('edilSegui')(b.lavoro.registro);
  const fai = (nome, argomenti) => { const e = b.esegui(nome, argomenti); assert.equal(e.ok, true, nome + ': ' + e.errore); return semplice(e.esito); };
  const metti = dati => { let id; b.lavoro.registro.esegui('Prova', t => { id = t.aggiungi(dati); }); return id; };
  return { ...b, fai, metti, o: id => tondo(semplice(m('docOggetto')(doc, id))), man: (id, braccio = 0) => m('manDi')(doc, m('docOggetto')(doc, id), braccio),
    tira: (ids, da, a, modo) => fai('maniglia', { oggetti: [].concat(ids), da, a, ...(modo ? { modo } : {}) }), passi: () => b.lavoro.registro.fatti.length };
}

test('ogni tipo ha le sue maniglie, e i quadratini già disegnati ci cadono sopra', () => {
  const b = banco(), muro = b.metti({ tipo: 'muro', da: [0, -3], a: [6, -3], spessore: 0.3 });
  b.fai('blocco', { nome: 'B1', oggetti: [b.metti({ tipo: 'linea', da: [0, 0], a: [1, 0] })], base: [0, 0] });
  const nomi = {
    linea: [{ da: [0, 0], a: [4, 0] }, 'da a medio'], polilinea: [{ punti: [[0, 0], [4, 0], [4, 2]], chiusa: true }, 'vertice-0 vertice-1 vertice-2 lato-0 lato-1 lato-2'],
    cerchio: [{ centro: [1, 1], raggio: 1 }, 'centro raggio raggio raggio raggio'], arco: [{ centro: [0, 0], raggio: 1, da: 0, a: 90 }, 'centro da a medio'],
    testo: [{ pos: [1, 1], testo: 'A' }, 'pos angolo'], paragrafo: [{ pos: [1, 1], testo: 'A\nB' }, 'pos angolo'], inserimento: [{ blocco: 'B1', pos: [2, 2], angolo: 30 }, 'pos angolo'],
    quota: [{ da: [0, 0], a: [4, 0], linea: [2, 1] }, 'da a linea linea testo'], tratteggio: [{ contorno: [[0, 0], [2, 0], [2, 2]] }, 'vertice-0 vertice-1 vertice-2 lato-0 lato-1 lato-2'],
    porta: [{ pos: [1, -3], larghezza: 0.8, muro }, 'pos larghezza medio'], finestra: [{ pos: [3, -3], larghezza: 1, muro }, 'pos larghezza medio'], direttrice: [{ punti: [[0, 0], [1, 1]], testo: 'N' }, 'vertice-0 vertice-1'],
    ellisse: [{ centro: [0, 0], semiasse1: 2, semiasse2: 1 }, 'centro semiasse1 semiasse2 semiasse1 semiasse2 angolo'], punto: [{ pos: [1, 1] }, 'pos'], retta: [{ pos: [1, 1] }, 'pos angolo'] };
  for (const [tipo, [campi, attesi]] of Object.entries(nomi)) {
    const id = b.metti({ tipo, ...campi }), maniglie = b.man(id, 0.5), oggetto = b.m('docOggetto')(b.doc, id);
    assert.equal(semplice(maniglie.map(x => x.nome)).join(' '), attesi, tipo);
    for (const a of b.m('TIPI')[tipo].agganci(oggetto, b.doc)) assert.ok(maniglie.some(x => Math.hypot(x.p[0] - a.p[0], x.p[1] - a.p[1]) < 1e-9), tipo + ': il quadratino in ' + a.p + ' non è una maniglia');
  }
});

test('estremi, medi, centri, raggi, archi, quote: un passo ognuno, con i campi non conosciuti al loro posto', () => {
  const b = banco(), linea = b.metti({ tipo: 'linea', da: [0, 0], a: [4, 0], codice: 'X1' }), prima = b.passi();
  assert.equal(b.tira(linea, [4, 0], [4, 3]).messaggio, 'Maniglia spostata di 3,00 m');
  assert.deepEqual([b.o(linea).da, b.o(linea).a, b.o(linea).codice, b.passi()], [[0, 0], [4, 3], 'X1', prima + 1]);
  b.tira(linea, [2, 1.5], [3, 1.5]);
  assert.deepEqual([b.o(linea).da, b.o(linea).a], [[1, 0], [5, 3]]);
  const cerchio = b.metti({ tipo: 'cerchio', centro: [10, 0], raggio: 1 });
  b.tira(cerchio, [11, 0], [13, 0]); b.tira(cerchio, [10, 0], [10, 5]);
  assert.deepEqual([b.o(cerchio).centro, b.o(cerchio).raggio], [[10, 5], 3]);
  const arco = b.metti({ tipo: 'arco', centro: [0, 0], raggio: 1, da: 0, a: 180 });
  b.tira(arco, [0, 1], [0, 0.5]);   // il punto di mezzo si abbassa, gli estremi restano
  const a = b.o(arco), capo = g => tondo(b.m('pPolare')(a.centro, a.raggio, g));
  assert.deepEqual([capo(a.da), capo(a.a), a.raggio], [[1, 0], [-1, 0], 1.25]);
  const quota = b.metti({ tipo: 'quota', da: [0, 0], a: [4, 0], linea: [2, 1] });
  b.tira(quota, [4, 1], [4, 2]);
  assert.deepEqual([b.o(quota).linea, b.o(quota).a], [[4, 2], [4, 0]]);
  const ellisse = b.metti({ tipo: 'ellisse', centro: [0, 0], semiasse1: 2, semiasse2: 1, angolo: 90 });
  b.tira(ellisse, [0, 2], [0.3, 3]);
  assert.deepEqual([b.o(ellisse).semiasse1, b.o(ellisse).semiasse2, b.o(ellisse).angolo], [3, 1, 90]);
  // ciò che non si può fare è detto a parole e non lascia nulla
  const passi = b.passi(), no = (ids, da, dove, testo) => { const e = b.esegui('maniglia', { oggetti: [].concat(ids), da, a: dove }); assert.equal(e.ok, false); assert.match(e.errore, testo); };
  no(cerchio, [13, 5], [10, 5], /raggio deve essere maggiore di zero/);
  no(linea, [5, 3], [1, 0], /estremi non possono coincidere/);
  no(linea, [9, 9], [1, 0], /non hanno una maniglia/);
  assert.equal(b.passi(), passi);
});

test('due oggetti scelti con la maniglia nello stesso punto si muovono insieme; i lucidi bloccati restano fermi', () => {
  const b = banco(), uno = b.metti({ tipo: 'muro', da: [0, 0], a: [5, 0], spessore: 0.3 }), due = b.metti({ tipo: 'muro', da: [5, 0], a: [5, 4], spessore: 0.3 }), fermo = b.metti({ tipo: 'linea', da: [5, 0], a: [9, 0], lucido: 'QUOTE' });
  assert.match(b.tira([uno, due], [5, 0], [6, 0]).messaggio, /2 oggetti$/);
  assert.deepEqual([b.o(uno).a, b.o(due).da, b.o(due).a, b.o(fermo).da], [[6, 0], [6, 0], [5, 4], [5, 0]]);
  b.lavoro.registro.esegui('Prova', t => t.lucido.cambia(b.m('docLucido')(b.doc, 'QUOTE').id, { bloccato: true }));
  assert.match(b.tira([uno, due, fermo], [6, 0], [5, 0]).messaggio, /1 su lucidi bloccati$/);
  assert.deepEqual([b.o(uno).a, b.o(fermo).da], [[5, 0], [5, 0]]);
});

test('muro trascinato: porta e finestra lo seguono, un solo annulla; porta e finestra scorrono nel muro senza uscirne', () => {
  const b = banco(), muro = b.metti({ tipo: 'muro', da: [0, 0], a: [6, 0], spessore: 0.3 });
  const porta = b.fai('porta', { muro, distanza: 1, larghezza: 0.9, lato: [2, 1] }).creati[0], prima = b.o(porta), passi = b.passi();
  b.tira(muro, [3, 0], [3, 2]);
  assert.deepEqual([b.o(porta).pos[1], b.passi()], [2, passi + 1]);
  b.fai('annulla');
  assert.deepEqual([b.o(porta), b.o(muro).da], [prima, [0, 0]]);
  // girato da un estremo, la porta gira con lui e resta dentro
  b.tira(muro, [6, 0], [0, 6]);
  assert.deepEqual([b.o(porta).angolo, b.m('edilOspite')(b.doc, b.m('docOggetto')(b.doc, porta)).dentro], [prima.angolo + 90, true]);
  b.fai('annulla');
  // la porta scorre: il punto fuori dal muro conta solo per la sua parte lungo il muro, e si ferma in fondo
  const maniglia = nome => tondo(semplice(b.man(porta).find(x => x.nome === nome).p));
  const [x] = maniglia('pos');
  b.tira(porta, maniglia('pos'), [x + 1, 5]);
  assert.deepEqual(b.o(porta).pos, [prima.pos[0] + 1, 0]);
  b.tira(porta, maniglia('medio'), [50, 0]);
  assert.equal(Math.max(maniglia('pos')[0], maniglia('larghezza')[0]), 6);
  // larghezza dall'altro capo
  const libero = b.metti({ tipo: 'finestra', pos: [1, 0], larghezza: 1, angolo: 0, spessore: 0.3, muro });
  b.tira(libero, [2, 0], [2.5, 0.4]);
  assert.equal(b.o(libero).larghezza, 1.5);
  assert.match(b.esegui('maniglia', { oggetti: [libero], da: [2.5, 0], a: [0, 0] }).errore, /maggiore di 5 cm/);
});

test('vertici: aggiungere, togliere, spostare un lato; un minimo resta', () => {
  const b = banco(), id = b.metti({ tipo: 'polilinea', punti: [[0, 0], [4, 0], [4, 3], [0, 3]], chiusa: true });
  b.tira(id, [4, 1.5], [5, 1.5], 'lato');
  assert.deepEqual(b.o(id).punti, [[0, 0], [5, 0], [5, 3], [0, 3]]);
  b.tira(id, [0, 1.5], [-1, 1.5], 'aggiungi');   // l'ultimo lato, quello che chiude
  assert.deepEqual(b.o(id).punti, [[0, 0], [5, 0], [5, 3], [0, 3], [-1, 1.5]]);
  b.fai('maniglia', { oggetti: [id], da: [5, 3], modo: 'togli' });
  b.fai('vertice', { oggetto: id, azione: 'togli', punto: [-0.9, 1.4] });
  assert.deepEqual(b.o(id).punti, [[0, 0], [5, 0], [0, 3]]);
  assert.match(b.esegui('vertice', { oggetto: id, azione: 'togli', punto: [0, 0] }).errore, /almeno 3 vertici/);
  b.fai('vertice', { oggetto: id, punto: [2, -1] });
  assert.deepEqual(b.o(id).punti, [[0, 0], [2, -1], [5, 0], [0, 3]]);
  // in una spezzata aperta, da un capo si allunga
  const aperta = b.metti({ tipo: 'polilinea', punti: [[0, 0], [4, 0]], chiusa: false });
  b.tira(aperta, [4, 0], [4, 2], 'aggiungi'); b.tira(aperta, [0, 0], [0, 2], 'aggiungi');
  assert.deepEqual(b.o(aperta).punti, [[0, 2], [0, 0], [4, 0], [4, 2]]);
  assert.match(b.esegui('vertice', { oggetto: b.metti({ tipo: 'cerchio', centro: [0, 0], raggio: 1 }), punto: [2, -1] }).errore, /vale per polilinee/);
});

test('guidato: la maniglia si prende con un punto, poi misura scritta, opzioni, rotazione con l\'angolo', () => {
  const b = banco(), id = b.metti({ tipo: 'polilinea', punti: [[0, 0], [4, 0], [4, 3]], chiusa: false }), s = b.lavoro.sessione;
  b.lavoro.selezione.solo([id]);
  b.riga('MG 4;3');
  assert.equal(s.invito(), 'MANIGLIA  Vertice, nuova posizione [Aggiungi/Togli]:');
  s.cursore = [9, 3];
  assert.deepEqual(tondo(semplice(s.anteprima([6, 3]))).at(-1).punti, [[0, 0], [4, 0], [6, 3]]);
  b.riga('1,5');   // una misura sola: nella direzione del cursore
  assert.deepEqual([b.o(id).punti[2], s.attiva()], [[5.5, 3], null]);
  b.riga('MG 0;0 @-1;0'); assert.deepEqual(b.o(id).punti[0], [-1, 0]);
  b.riga('MG 4;0 T'); assert.deepEqual(b.o(id).punti, [[-1, 0], [5.5, 3]]);
  b.riga('MG 2,25;1,5 A 2;2'); assert.deepEqual(b.o(id).punti, [[-1, 0], [2, 2], [5.5, 3]]);
  const testo = b.metti({ tipo: 'testo', pos: [10, 10], testo: 'A' });
  b.lavoro.selezione.solo([testo]);
  const [x, y] = b.man(testo, b.m('manMetri')(b.lavoro.vista, 38)).at(-1).p;
  b.riga('MG'); s.punto([x, y]);
  assert.equal(s.attiva().richiesta.tipo, 'angolo');
  b.riga('45');
  assert.deepEqual([b.o(testo).angolo, b.o(testo).pos], [45, [10, 10]]);
  // un punto lontano da tutto non prende nulla e il comando resta lì
  b.riga('MG 50;50'); assert.equal(s.attiva().richiesta.messaggio, 'Quadratino da spostare');
  s.interrompi();
});
