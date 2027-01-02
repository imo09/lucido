// Prove del LATO DA MURO: inserimento, spostamento e maniglie dei pezzi da parete, da soli e in fila.
import test from 'node:test';
import assert from 'node:assert/strict';
import { banchetto, semplice } from './carica.mjs';

const tondo = v => JSON.parse(JSON.stringify(semplice(v), (k, x) => (typeof x === 'number' ? Math.round(x * 1e4) / 1e4 + 0 : x)));
// una stanza di 5 x 4 m, muri da 0,30 con il filo interno sui lati
function stanza() {
  const b = banchetto(), fai = (n, a) => { const r = b.esegui(n, a); assert.ok(r.ok, n + ': ' + r.errore); return r.esito; }, s = b.lavoro.sessione;
  b.m('edilSegui')(b.lavoro.registro);
  fai('muro', { punti: [[0, 0], [5, 0], [5, 4], [0, 4]], chiudi: true, spessore: 0.3, filo: 'sinistra' });
  const metti = (blocco, punto, altro = {}) => fai('inserisci', { blocco, punto, ...altro }).creati[0], o = id => { const x = b.m('docOggetto')(b.doc, id); return tondo([x.pos, x.angolo]); };
  const ultimo = () => o(b.doc.oggetti.at(-1).id), scegli = (...ids) => b.lavoro.selezione.solo(ids);
  return { ...b, fai, metti, o, s, ultimo, scegli };
}

test('inserire un wc: dal centro della stanza basta un clic, Libero lo stacca', () => {
  const b = stanza(); b.s.riga('I WC');
  for (const [p, dove] of [[[2.5, 1], [[2.5, 0], 0]], [[4, 2], [[5, 2], 90]], [[2.5, 3.2], [[2.5, 4], 180]], [[1, 2], [[0, 2], 270]]]) assert.deepEqual(tondo(b.s.anteprima(p).map(x => [x.pos, x.angolo])), [dove]);
  b.s.punto([4, 2]); assert.deepEqual(b.ultimo(), [[5, 2], 90]);
  b.s.riga('I WC'); b.s.riga('Libero'); b.s.punto([2.5, 2]); assert.deepEqual(b.ultimo(), [[2.5, 2], 0]);
  b.s.riga('I WC 2,5;2'); assert.deepEqual(b.ultimo(), [[2.5, 2], 0], 'le coordinate scritte valgono come sono');
  b.s.riga('I PANCHINA'); b.s.punto([2.5, 1]); assert.deepEqual(b.ultimo(), [[2.5, 1], 0], 'un pezzo di fuori si appoggia solo da vicino');
  b.s.riga('I PANCHINA'); b.s.punto([2.5, 0.3]); assert.deepEqual(b.ultimo(), [[2.5, 0], 0]);
  const vuoto = banchetto(); vuoto.lavoro.sessione.riga('I WC'); vuoto.lavoro.sessione.punto([3, 3]); assert.deepEqual(tondo(vuoto.doc.oggetti.at(-1).pos), [3, 3], 'senza muri sta dove si clicca');
});

test('sposta: il pezzo passa da un muro all\'altro e si gira; Libero, coordinate scritte e comando senza aggancia lo muovono e basta', () => {
  const b = stanza(), wc = b.metti('WC', [2, 0]), muovi = (da, a, ...prima) => { b.scegli(wc); b.s.riga('M'); b.s.punto(da); prima.forEach(x => b.s.riga(x)); b.s.punto(a); };
  muovi([2, 0.3], [3, 0.8]); assert.deepEqual(b.o(wc), [[3, 0], 0], 'lungo la stessa parete');
  const passi = b.lavoro.registro.fatti.length; muovi([3, 0], [3, 0.4]); assert.deepEqual([b.o(wc), b.lavoro.registro.fatti.length], [[[3, 0], 0], passi], 'staccarlo non si può, e non resta un passo vuoto');
  muovi([3, 0], [4.6, 2]); assert.deepEqual(b.o(wc), [[5, 2], 90]);
  b.esegui('annulla', {}); assert.deepEqual(b.o(wc), [[3, 0], 0], 'un solo passo di Annulla');
  b.scegli(wc); b.s.riga('M'); b.s.riga('3;0'); b.s.riga('@0;1'); assert.deepEqual(b.o(wc), [[3, 1], 0], 'scritto: esatto');
  muovi([3, 1], [4.6, 2]); assert.deepEqual(b.o(wc), [[4.6, 2], 0], 'un pezzo staccato resta libero');
  const altro = b.metti('WC', [1, 0]); b.scegli(altro); b.s.riga('M'); b.s.punto([1, 0]); b.s.riga('Libero'); b.s.punto([2, 2]); assert.deepEqual(b.o(altro), [[2, 2], 0]);
  const terzo = b.metti('WC', [1, 0]); b.fai('sposta', { oggetti: [terzo], da: [0, 0], a: [1, 1] }); assert.deepEqual(b.o(terzo), [[2, 1], 0]);
});

test('una fila di cucina cambia parete restando in fila; con altro insieme si sposta come sempre', () => {
  const b = stanza(), fila = [1, 1.6, 2.2].map(x => b.metti('BASE-60', [x, 0])), sposta = (ids, da, a) => b.fai('sposta', { oggetti: ids, da, a, aggancia: true });
  sposta(fila, [1.6, 0], [4.7, 2]); assert.deepEqual(fila.map(b.o), [[[5, 1.4], 90], [[5, 2], 90], [[5, 2.6], 90]]);
  const tavolo = b.metti('TAVOLO-4-POSTI', [2, 2]); sposta([...fila, tavolo], [0, 0], [-1, 0]);
  assert.deepEqual([b.o(fila[1]), b.o(tavolo)], [[[4, 2], 90], [[1, 2], 0]]);
});

test('in un angolo conta la parete a cui il pezzo dà le spalle; un pezzo girato o specchiato resta com\'era', () => {
  const b = stanza(), a = b.metti('BASE-ANGOLO', [5, 0.01]), storto = b.metti('WC', [1, 0], { angolo: 90, specchio: true });
  assert.equal(b.m('edilAttacco')(b.doc, b.m('docOggetto')(b.doc, a)).giro, 0);
  b.fai('sposta', { oggetti: [storto], da: [1, 0], a: [4.8, 2], aggancia: true }); assert.deepEqual([b.o(storto), b.doc.oggetti.find(x => x.id === storto).specchio], [[[5, 2], 180], true]);
});

test('maniglia: trascinare il quadratino tiene il pezzo al muro; con il muro spento il pezzo è libero', () => {
  const b = stanza(), wc = b.metti('WC', [2, 0]), tira = (da, a, ...prima) => { b.scegli(wc); b.s.avvia('maniglia', { fonte: 'mouse' }); b.s.punto(da); prima.forEach(x => b.s.riga(x)); b.s.punto(a); };
  b.scegli(wc); b.s.avvia('maniglia', { fonte: 'mouse' }); b.s.punto([2, 0]); assert.match(b.s.invito(), /\[Libero\]/);
  assert.deepEqual(tondo(b.s.anteprima([4.5, 2]).filter(x => x.tipo === 'inserimento').map(x => [x.pos, x.angolo])), [[[5, 2], 90]]); b.s.interrompi();
  tira([2, 0], [4.5, 2]); assert.deepEqual(b.o(wc), [[5, 2], 90]);
  tira([5, 2], [3, 2], 'Libero'); assert.deepEqual(b.o(wc), [[3, 2], 90]);
  const altro = b.metti('WC', [1, 0]), muri = b.doc.lucidi.find(l => l.id === b.doc.oggetti.find(o => o.tipo === 'muro').lucido).nome;
  b.fai('lucido', { azione: 'imposta', nome: muri, visibile: false }); assert.equal(b.m('edilAttacco')(b.doc, b.m('docOggetto')(b.doc, altro)), null);
});

test('negli angoli il pezzo si ferma a filo, da solo o in fila; anche contro un tramezzo e un pilastro, su tutte le pareti', () => {
  const b = stanza(), w = b.m('libBlocco')('WC').misure[0] / 2, dove = (blocco, p) => { b.s.riga('I ' + blocco); const r = tondo(b.s.anteprima(p).map(x => [x.pos, x.angolo]))[0]; b.s.interrompi(); return r; };
  assert.deepEqual([dove('WC', [0.1, 0.05]), dove('WC', [4.9, 0.05])], [[[w, 0], 0], [[5 - w, 0], 0]]);
  assert.deepEqual([dove('WC', [0.1, 3.95]), dove('WC', [4.95, 3.9]), dove('WC', [0.05, 0.1])], [[[w, 4], 180], [[5, 4 - w], 90], [[0, w], 270]]);
  assert.deepEqual(dove('BASE-60', [5.1, 0.02]), [[5, 0.3], 90], 'anche con il cursore già dentro l\'altro muro');
  assert.deepEqual(dove('PRESA', [0.1, 0.05]), [[0.1, 0], 0], 'un simbolo conta come un punto');
  b.fai('muro', { punti: [[2, 0], [2, 4]], spessore: 0.1 }); b.fai('pilastro', { punto: [3.5, 0.1], larghezza: 0.4, profondita: 0.4 });
  assert.deepEqual([dove('WC', [1.9, 0.02]), dove('WC', [2.1, 0.02]), dove('WC', [3.25, 0.02]), dove('WC', [3.75, 0.02])].map(x => x[0][0]), [1.95 - w, 2.05 + w, 3.3 - w, 3.7 + w].map(x => tondo(x)));
  assert.deepEqual(dove('ARMADIO-4-ANTE', [2.6, 0.02]), [[2.6, 0], 0], 'dove non ci sta resta sotto il cursore');
  const fila = [2.5, 3.1].map(y => b.metti('BASE-60', [5, y], { angolo: 90 })); b.fai('sposta', { oggetti: fila, da: [5, 2.5], a: [4.9, 3.9], aggancia: true });
  assert.deepEqual(fila.map(b.o), [[[5, 3.1], 90], [[5, 3.7], 90]]);
});

test('letti, divani e scrivanie si appoggiano solo da vicino, e si staccano senza Libero', () => {
  const b = stanza();
  for (const k of ['LETTO-MATRIMONIALE', 'DIVANO-3-POSTI', 'POLTRONA', 'SCRIVANIA', 'CULLA', 'LETTO-DEGENZA']) { b.s.riga('I ' + k); assert.deepEqual(tondo(b.s.anteprima([2.5, 1]).concat(b.s.anteprima([2.5, 0.4])).map(x => x.pos)), [[2.5, 1], [2.5, 0]], k); b.s.interrompi(); }
  const letto = b.metti('LETTO-MATRIMONIALE', [2.5, 0]); b.scegli(letto); b.s.riga('M'); b.s.punto([2.5, 0]); b.s.punto([2.5, 1]); assert.deepEqual(b.o(letto), [[2.5, 1], 0]);
  for (const k of ['LETTO-A-SCOMPARSA-160', 'COMODINO', 'ARMADIO-2-ANTE']) assert.equal(b.m('edilEntro')(b.m('libBlocco')(k)), Infinity, k);
});
