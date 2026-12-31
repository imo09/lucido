// Prove dei difetti trovati dallo studio dei dati nei comandi di modifica: porta copiata con il suo muro, blocco specchiato senza originale,
// blocco specchiato ed esploso, campi non conosciuti in offset e taglia. Senza browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { banchetto, semplice } from './carica.mjs';

const tondo = v => JSON.parse(JSON.stringify(v, (k, x) => typeof x === 'number' ? Math.round(x * 1e6) / 1e6 + 0 : x));
function banco() {
  const b = banchetto(), fai = (nome, argomenti) => { const e = b.esegui(nome, argomenti); assert.equal(e.ok, true, nome + ': ' + e.errore); return semplice(e.esito); };
  b.m('edilSegui')(b.lavoro.registro);
  return { ...b, fai, o: id => semplice(b.m('docOggetto')(b.doc, id)), prim: id => tondo(b.m('oggettoPrimitive')(b.doc, b.m('docOggetto')(b.doc, id))) };
}
// un blocco che da una parte non è uguale all'altra, inserito a 2;0
function conBlocco(b) {
  const [l] = b.fai('linea', { punti: [[0, 0], [1, 0]] }).creati, [c] = b.fai('cerchio', { centro: [1, 0.5], raggio: 0.1 }).creati;
  b.fai('blocco', { oggetti: [l, c], nome: 'SEGNO', base: [0, 0] });
  const ins = b.doc.oggetti.find(o => o.tipo === 'inserimento');
  return ins ? ins.id : b.fai('inserisci', { blocco: 'SEGNO', punto: [0, 0] }).creati[0];
}

test('una porta copiata insieme al suo muro sta nel muro nuovo', () => {
  const b = banco(), [muro] = b.fai('muro', { punti: [[0, 0], [5, 0]], spessore: 0.3 }).creati, [porta] = b.fai('porta', { muro, distanza: 1, larghezza: 0.9, lato: [2, 1] }).creati;
  const { creati } = b.fai('copia', { oggetti: [muro, porta], da: [0, 0], a: [0, 4] });
  assert.equal(creati.length, 2);
  assert.deepEqual([b.o(creati[0]).tipo, b.o(creati[1]).muro, b.o(porta).muro], ['muro', creati[0], muro]);
  // l'ordine della selezione non conta
  const altri = b.fai('copia', { oggetti: [porta, muro], da: [0, 0], a: [0, 8] }).creati;
  assert.deepEqual([b.o(altri[0]).tipo, b.o(altri[0]).muro], ['porta', altri[1]]);
  // il vano si apre nel muro nuovo e, se quello si sposta, la porta lo segue
  assert.equal(b.m('edilOspite')(b.doc, b.m('docOggetto')(b.doc, creati[1])).dentro, true);
  b.fai('sposta', { oggetti: [creati[0]], da: [0, 0], a: [0, 1] });
  assert.equal(b.o(creati[1]).pos[1], 5);
  // copiata da sola, la porta resta legata al muro che aveva
  const [sola] = b.fai('copia', { oggetti: [porta], da: [0, 0], a: [2, 0] }).creati;
  assert.equal(b.o(sola).muro, muro);
});

test('specchia senza tenere gli originali ribalta anche i blocchi, e specchiando di nuovo tornano come prima', () => {
  const b = banco(), id = conBlocco(b), copia = b.fai('specchia', { oggetti: [id], da: [3, 0], a: [3, 1], cancella: false }).creati[0], atteso = b.prim(copia), prima = b.prim(id);
  b.fai('specchia', { oggetti: [id], da: [3, 0], a: [3, 1], cancella: true });
  assert.deepEqual(b.prim(id), atteso);
  assert.equal(b.o(id).specchio, true);
  b.fai('specchia', { oggetti: [id], da: [3, 0], a: [3, 1], cancella: true });
  assert.deepEqual(b.prim(id), prima);
});

test('esplodi tiene conto dello specchio: i pezzi restano dove si vedevano', () => {
  const b = banco(), id = conBlocco(b), copia = b.fai('specchia', { oggetti: [id], da: [3, 0], a: [4, 1], cancella: false }).creati[0], visto = b.prim(copia);
  const pezzi = b.fai('esplodi', { oggetti: [copia] }).creati;
  assert.deepEqual(pezzi.flatMap(b.prim), visto);
});

test('offset e taglia tengono i campi che non conoscono', () => {
  const b = banco(), linea = extra => b.lavoro.registro.esegui('Prova', t => t.aggiungi({ tipo: 'linea', da: [0, 0], a: [6, 0], codice: 'A.01', dati: { posa: 'a secco' }, ...extra }));
  linea();
  const id = b.doc.oggetti[0].id, nuovo = b.o(b.fai('offset', { oggetto: id, distanza: 0.5, lato: [1, 1] }).creati[0]);
  assert.deepEqual([nuovo.codice, nuovo.dati, nuovo.da], ['A.01', { posa: 'a secco' }, [0, 0.5]]);
  b.fai('linea', { punti: [[2, -1], [2, 0.2]] }); b.fai('linea', { punti: [[4, -1], [4, 0.2]] });
  const { creati } = b.fai('taglia', { oggetto: id, punto: [3, 0] });
  assert.deepEqual([b.o(id).codice, b.o(id).a, b.o(creati[0]).codice, b.o(creati[0]).dati, b.o(creati[0]).da], ['A.01', [2, 0], 'A.01', { posa: 'a secco' }, [4, 0]]);
  // un cerchio tagliato diventa un arco: cambia tipo, ma non perde ciò che portava
  b.lavoro.registro.esegui('Prova', t => t.aggiungi({ tipo: 'cerchio', centro: [2, 3], raggio: 1, codice: 'B.02' }));
  const cerchio = b.doc.oggetti.at(-1).id;
  b.fai('linea', { punti: [[0, 3], [4, 3]] });
  const arco = b.o(b.fai('taglia', { oggetto: cerchio, punto: [2, 4] }).creati[0]);
  assert.deepEqual([arco.tipo, arco.codice], ['arco', 'B.02']);
});
