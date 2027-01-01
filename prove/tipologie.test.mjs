// Tipologie: strati dei muri, comando TIPOLOGIA, appunti, apertura. Senza browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { nucleo, banchetto, semplice } from './carica.mjs';

const uguale = (a, b, detto) => assert.deepEqual(semplice(a), semplice(b), detto);
const muro = b => b.doc.oggetti.find(o => o.tipo === 'muro');

test('le stratigrafie pronte sono valide, e ognuna è anche una sezione da inserire', () => {
  const m = nucleo();
  for (const id of Object.keys(m('TPL_PRONTE'))) {
    assert.match(id, /^[MTSCFK]-[A-Z0-9-]+$/, id);
    const t = m('tplControlla')(m('tplPronta')(id));
    assert.equal(id[0], m('TPL_DI')[t.di][1], id + ': la sigla del genere');
    assert.ok(t.titolo.length <= 42, id + ': titolo breve');
    assert.ok(m('libBlocco')(id).descrizione.startsWith(t.titolo), id);
  }
});

test('muro con una tipologia della libreria: entra nel disegno una volta sola, dà lo spessore, e a 1:20 si vedono gli strati', () => {
  const b = banchetto(), { m, doc } = b;
  const e = b.esegui('muro', { punti: [[0, 0], [4, 0]], tipologia: 'M-CAPPOTTO-LATERIZIO' });
  assert.ok(e.ok, e.errore);
  uguale([doc.tipologie.length, doc.tipologie[0].codice, muro(b).tipologia, muro(b).spessore, muro(b).rovescio], [1, 'M01', doc.tipologie[0].id, 0.413, undefined]);
  b.esegui('muro', { punti: [[0, 5], [4, 5]], tipologia: 'M01' });
  assert.equal(doc.tipologie.length, 1);
  const prim = scala => m('edilMuroPrimitive')(muro(b), { ...doc, scala }, scala);
  const spoglio = scala => m('edilMuroPrimitive')({ ...muro(b), tipologia: undefined }, { ...doc, scala }, scala).length;
  uguale([prim(100).length === spoglio(100), prim(50).length > spoglio(50), prim(20).length > prim(50).length], [true, true, true]);
  // un Annulla toglie muro e tipologia
  b.lavoro.registro.annulla(); b.lavoro.registro.annulla();
  uguale([doc.oggetti.length, doc.tipologie], [0, undefined]);
});

test('in un giro chiuso il primo strato va fuori, in qualunque verso si disegni', () => {
  for (const [punti, rovescio] of [[[[0, 0], [4, 0], [4, 3], [0, 3]], true], [[[0, 0], [0, 3], [4, 3], [4, 0]], undefined]]) {
    const b = banchetto(); b.esegui('muro', { punti, chiudi: true, tipologia: 'M-CAPPOTTO-LATERIZIO' });
    uguale(b.doc.oggetti.map(o => o.rovescio), [rovescio, rovescio, rovescio, rovescio]);
  }
});

test('tipologia: nuova dagli strati, assegna, modifica, rovescia, libera, elimina; i muri cambiati a mano restano', () => {
  const b = banchetto(), { doc } = b;
  b.esegui('muro', { punti: [[0, 0], [4, 0], [4, 3]] });
  const ids = doc.oggetti.map(o => o.id), n = b.esegui('tipologia', { azione: 'nuova', di: 'tramezzo', titolo: 'Tramezzo', strati: 'intonaco 1,5; laterizio forato 8; intonaco 15 mm' });
  uguale([n.ok, n.esito.codice, n.esito.spessore], [true, 'T01', 0.11]);
  b.esegui('tipologia', { azione: 'assegna', oggetti: ids, tipologia: 't01' });
  uguale(doc.oggetti.map(o => o.spessore), [0.11, 0.11]);
  b.lavoro.registro.esegui('a mano', t => t.cambia(ids[1], { spessore: 0.2 }));
  const c = b.esegui('tipologia', { azione: 'modifica', tipologia: 'T01', strati: 'intonaco 1,5; laterizio forato 12; intonaco 1,5' });
  uguale([c.esito.cambiati, doc.oggetti.map(o => o.spessore)], [[ids[0]], [0.15, 0.2]]);
  assert.match(c.esito.messaggio, /1 cambiato a mano resta com'è/);
  b.esegui('tipologia', { azione: 'rovescia', oggetti: [ids[0]] });
  assert.equal(doc.oggetti[0].rovescio, true);
  b.esegui('tipologia', { azione: 'libera', oggetti: [ids[0]] });
  uguale([doc.oggetti[0].tipologia, doc.oggetti[0].spessore], [undefined, 0.15]);
  b.esegui('tipologia', { azione: 'elimina', tipologia: 'T01' });
  uguale([doc.tipologie, doc.oggetti[1].tipologia], [undefined, undefined]);
  assert.match(b.esegui('tipologia', { azione: 'nuova', strati: 'sabbiolina 3' }).errore, /non c'è/);
  assert.match(b.esegui('muro', { punti: [[0, 0], [1, 0]], tipologia: 'S-INTERPIANO-PIGNATTE' }).errore, /non è di un muro/);
});

test('apertura: una tipologia scritta male si salta, il muro resta; specchiando un muro gli strati restano dalla stessa parte', () => {
  const b = banchetto(), { m } = b;
  b.esegui('muro', { punti: [[0, 0], [4, 0]], tipologia: 'M-CAPPOTTO-LATERIZIO' });
  const d = semplice(b.doc), buono = m('docControlla')(d);
  uguale(buono.tipologie, d.tipologie);
  const rotto = m('docControlla')({ ...d, tipologie: [{ ...d.tipologie[0], strati: [{ materiale: 'NIENTE', spessore: 1 }] }] });
  uguale([rotto.tipologie, rotto.oggetti.length], [undefined, 1]);
  assert.ok(m('edilMuroPrimitive')(rotto.oggetti[0], rotto, 20).length);
  assert.equal(m('oggettoTrasformato')(b.doc, muro(b), [-1, 0, 0, 1, 0, 0]).rovescio, true);
});

test('incontro a T: gli strati del tramezzo si fermano alla faccia del muro', () => {
  const b = banchetto(), { m, doc } = b;
  b.esegui('muro', { punti: [[0, 0], [4, 0]], spessore: 0.4 });
  b.esegui('muro', { punti: [[2, 0], [2, 3]], tipologia: 'T-FORATI-8' });
  const vista = { ...doc, scala: 20 }, tramezzo = doc.oggetti[1], bassa = Math.min(...m('edilMuroPrimitive')(tramezzo, vista, 20).filter(x => !x.riempi).flatMap(x => x.punti.map(p => p[1])));
  assert.ok(Math.abs(bassa - 0.2) < 1e-6, String(bassa));
});
