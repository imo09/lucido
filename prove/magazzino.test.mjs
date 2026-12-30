// Prove del MAGAZZINO DEI DISEGNI (Regola R10), senza browser: un deposito finto al posto di IndexedDB, con i suoi guasti a comando.
import test from 'node:test';
import assert from 'node:assert/strict';
import { banchetto, magazzinoFinto, semplice } from './carica.mjs';

function banco() {
  const b = banchetto(), dep = magazzinoFinto();
  b.m('magazzinoUsa')(dep);
  return { ...b, dep };
}

test('magazzino: salva, elenca, rilegge; il salvataggio segna il momento della modifica', async () => {
  const { m, doc, esegui } = banco();
  assert.deepEqual(semplice(await m('magazzinoElenco')()), { esito: 'ok', disegni: [] });
  esegui('linea', { punti: [[0, 0], [4.4, 0]] });
  doc.modificato = 5;
  assert.equal(await m('magazzinoSalva')(doc), true);
  assert.ok(doc.modificato > 5);
  const elenco = await m('magazzinoElenco')();
  assert.deepEqual(semplice(elenco.disegni.map(v => [v.id, v.nome, v.oggetti, v.modificato, v.peso > 100])), [[doc.id, 'Prova', 1, doc.modificato, true]]);
  const letto = await m('magazzinoLeggi')(doc.id);
  assert.equal(letto.esito, 'ok');
  assert.deepEqual(semplice(letto.doc), semplice(doc));
  assert.equal((await m('magazzinoLeggi')('nessuno')).esito, 'assente');
  const altro = m('docNuovo')('Altro');
  altro.modificato = 1;
  await m('magazzinoSalva')(altro, { tenere: true });
  assert.deepEqual((await m('magazzinoElenco')()).disegni.map(v => [v.nome, v.modificato === 1]), [['Prova', false], ['Altro', true]], 'dal più recente; "tenere" lascia il momento com\'è');
});

test('magazzino: il salvataggio che non riesce lo dice, e ciò che era salvato resta intatto', async () => {
  const { m, doc, dep, esegui } = banco();
  await m('magazzinoSalva')(doc);
  const prima = dep.negozi.disegni.get(doc.id);
  dep.pieno = true;
  esegui('cerchio', { centro: [0, 0], raggio: 1 });
  assert.equal(await m('magazzinoSalva')(doc), false);
  assert.equal(dep.negozi.disegni.get(doc.id), prima);
  dep.pieno = false;
  assert.equal(await m('magazzinoSalva')(doc), true);
  assert.equal((await m('magazzinoLeggi')(doc.id)).doc.oggetti.length, 1);
});

test('magazzino: un disegno che non si legge resta dov\'è, non si apre e non si sovrascrive; una versione più nuova si riconosce', async () => {
  const { m, doc, dep } = banco();
  await m('magazzinoSalva')(doc);
  for (const [grezzo, piuNuovo] of [['{"formato":"lucido","ogg', false], ['"ciao"', false], [JSON.stringify({ ...doc, versione: 99 }), true]]) {
    dep.negozi.disegni.set(doc.id, grezzo);
    assert.deepEqual(semplice(await m('magazzinoLeggi')(doc.id)), { esito: 'illeggibile', grezzo, piuNuovo });
    assert.equal(await m('magazzinoSalva')(doc), false, 'salvare sopra è rifiutato');
    assert.equal(dep.negozi.disegni.get(doc.id), grezzo, 'l\'originale è ancora lì');
    const tutto = await m('magazzinoTutti')();
    assert.deepEqual(semplice([tutto.disegni, tutto.illeggibili]), [[], [{ id: doc.id, testo: grezzo }]], 'nella copia di sicurezza entra così com\'è');
  }
  assert.equal(await m('magazzinoElimina')(doc.id), true, 'si toglie solo con un gesto esplicito');
  assert.deepEqual((await m('magazzinoElenco')()).disegni, []);
});

test('magazzino non disponibile: ogni funzione risponde senza lanciare errori', async () => {
  const { m, doc, dep } = banco();
  dep.chiuso = true;
  assert.deepEqual(semplice(await m('magazzinoElenco')()), { esito: 'chiuso', disegni: [] });
  assert.equal((await m('magazzinoLeggi')(doc.id)).esito, 'chiuso');
  assert.deepEqual([await m('magazzinoSalva')(doc), await m('magazzinoElimina')(doc.id), await m('allegatoMetti')({ disegno: doc.id, dati: new Uint8Array(4) }), await m('allegatoLeggi')('a1'), await m('allegatoTogli')('a1')], [false, false, null, null, false]);
  assert.deepEqual(semplice(await m('allegatiDi')(doc.id)), []);
});

test('allegati: il contenuto dei sottofondi sta fuori dal documento, con il suo id', async () => {
  const { m, doc, lavoro } = banco(), dati = new Uint8Array([1, 2, 3, 4, 5]);
  const id = await m('allegatoMetti')({ disegno: doc.id, nome: 'rilievo.png', tipo: 'image/png', dati });
  assert.match(id, /^a/);
  await m('allegatoMetti')({ disegno: 'altro', nome: 'x.pdf', tipo: 'application/pdf', dati });
  const letto = await m('allegatoLeggi')(id);
  assert.deepEqual([letto.nome, letto.tipo, letto.peso, letto.disegno, letto.dati], ['rilievo.png', 'image/png', 5, doc.id, dati]);
  assert.deepEqual(semplice((await m('allegatiDi')(doc.id)).map(a => [a.id, a.nome, a.peso, 'dati' in a])), [[id, 'rilievo.png', 5, false]]);
  lavoro.registro.esegui('Sottofondo', t => t.sottofondo.aggiungi({ genere: 'immagine', allegato: id, larghezza: 4, altezza: 3 }));
  await m('magazzinoSalva')(doc);
  assert.equal(JSON.stringify((await m('magazzinoLeggi')(doc.id)).doc).includes('rilievo.png'), false, 'nel documento c\'è solo l\'id');
  assert.equal(await m('allegatoTogli')(id), true);
  assert.equal(await m('allegatoLeggi')(id), null);
});
