// Prove dell'elenco di comandi senza browser: istruzioni, lettura, errori raccolti, nomi provvisori, inserimento in un punto, e i gesti
// su una proposta in attesa (togliere un oggetto, spostarla tutta).
import test from 'node:test';
import assert from 'node:assert/strict';
import { banchetto, semplice } from './carica.mjs';

const banco = () => { const b = banchetto(); return { ...b, esempio: () => semplice(b.m('ELC_ESEMPIO')), importa: (voci, altro = {}) => b.esegui('elenco', { testo: typeof voci === 'string' ? voci : JSON.stringify(voci), ...altro }), proposta: () => b.lavoro.registro.proposta }; };
const tipi = oggetti => oggetti.map(o => o.tipo).join(' ');
const tondo = v => JSON.parse(JSON.stringify(v), (k, x) => typeof x === 'number' ? Math.round(x * 1e6) / 1e6 : x);

test('l\'esempio delle istruzioni si importa senza errori, è una proposta, e si accetta in un passo solo', () => {
  const b = banco();
  b.esegui('linea', { punti: [[-5, -5], [-4, -5]] });
  const prima = JSON.stringify(b.doc.oggetti), corrente = b.doc.corrente, e = b.importa(b.esempio());
  assert.equal(e.ok, true, e.errore);
  assert.equal(e.messaggio, 'Proposta con 7 oggetti');
  assert.equal(JSON.stringify(b.doc.oggetti), prima, 'finché non si accetta il disegno resta com\'è');
  const passi = b.lavoro.registro.fatti.length;
  b.proposta().accetta();
  assert.equal(tipi(b.oggetti()), 'linea muro muro muro muro porta finestra quota');
  assert.equal(b.oggetti()[5].muro, b.oggetti()[1].id, 'il riferimento è diventato l\'id vero');
  assert.deepEqual([b.lavoro.registro.fatti.length, b.doc.corrente], [passi + 1, corrente]);
  b.esegui('annulla', {});
  assert.equal(JSON.stringify(b.doc.oggetti), prima);
});

test('istruzioni: nascono dal registro, dicono ogni comando ammesso e i suoi argomenti, i lucidi e i blocchi', () => {
  const b = banco();
  b.esegui('lucido', { azione: 'nuovo', nome: 'GIARDINO' });
  const e = b.esegui('istruzioni', {}), t = e.esito.testo, ammessi = b.m('comandiElenco')().filter(b.m('elcAmmesso'));
  assert.equal(e.ok, true);
  for (const def of ammessi) { assert.ok(t.includes('\n### ' + def.nome + '\n'), def.nome); for (const k of Object.keys(def.parametri)) assert.ok(t.includes('\n- ' + k + ' ('), def.nome + '.' + k); }
  for (const fuori of ['annulla', 'zoom', 'esporta', 'elenco', 'sottofondo', 'tavola']) assert.equal(t.includes('\n### ' + fuori + '\n'), false, fuori);
  assert.ok(t.includes('GIARDINO') && t.includes('LETTO-MATRIMONIALE') && t.includes('"$perimetro.0"'));
  assert.equal(/undefined|\u2014|\u00b7/.test(t), false);
  assert.ok(t.length < 100000, 'si incolla in una chat: ' + t.length);
});

test('lettura tollerante: recinzione, parole intorno, virgola di troppo, { comandi }', () => {
  const b = banco(), leggi = t => semplice(b.m('elcLeggi')(t)), una = '{ "comando": "linea", "argomenti": { "punti": [[0,0],[1,0]] } }';
  for (const t of [`[${una}]`, `Ecco il disegno:\n\`\`\`json\n[${una},]\n\`\`\`\nFammi sapere [se va].`, `Va bene: [${una}] ecco`, `{ "comandi": [${una}] }`, una, '\uFEFF[' + una + ']'])
    assert.deepEqual([leggi(t).voci.length, leggi(t).errori], [1, []], t);
  assert.match(leggi('niente').errori[0].testo, /Non c'è un elenco/);
  assert.match(leggi('[{ "comando": "linea",\n "argomenti": ').errori[0].testo, /non è JSON valido/);
  assert.match(leggi('[]').errori[0].testo, /vuoto/);
  assert.equal(leggi('[{"comando":"testo","argomenti":{"pos":[0,0],"testo":"a,] b"}},]').voci[0].argomenti.testo, 'a,] b', 'dentro un testo non si tocca nulla');
});

test('errori raccolti tutti insieme, con il posto nell\'elenco; nulla si inserisce se non lo si chiede', () => {
  const b = banco(), voci = [
    { nome: 'm', comando: 'muro', argomenti: { punti: [[0, 0], [4, 0]] } }, { comando: 'volta', argomenti: {} }, { nome: 'x', comando: 'cerchio', argomenti: { centro: [0, 0] } },
    { comando: 'cancella', argomenti: { oggetti: ['$x'] } }, { comando: 'porta', argomenti: { muro: '$m.7', distanza: 1 } }, { comando: 'porta', argomenti: { muro: 'o3', distanza: 1 } },
    { comando: 'linea', argomenti: { punti: [[0, 0], [1, 0]], lucido: 'NIENTE' } }, { comando: 'zoom', argomenti: {} }, { nome: 'm', comando: 'linea', argomenti: { punti: [[0, 0], [1, 0]] } }, { comando: 'linea', punti: [[0, 0], [1, 1]] }, 'boh'];
  const e = b.importa(voci);
  assert.equal(e.ok, false);
  assert.equal(b.proposta(), null);
  for (const atteso of [/ha 10 errori su 11 comandi/, /\n2\. volta: il comando non esiste/, /\n3\. cerchio "x": .*manca "raggio"/, /\n4\. cancella: "\$x": il comando "x" non è riuscito/, /\n5\. porta: "\$m\.7": il comando "m" ha creato 1 oggetto, contati da 0/,
    /\n6\. porta: "o3" non è un riferimento/, /\n7\. linea: .*NIENTE non esiste/, /\n8\. zoom: questo comando non si può usare/, /\n9\. linea "m": il nome "m" è già usato/, /\n10\. linea: gli argomenti vanno dentro/, /\n11\. senza comando: manca "comando"/, /Correggi e riscrivi l'elenco intero/])
    assert.match(e.errore, atteso);
  const f = b.importa(voci, { conErrori: true });
  assert.equal(f.ok, true, f.errore);
  assert.match(f.messaggio, /Proposta con 1 oggetto\. 10 comandi lasciati fuori/);
  assert.match(b.importa(b.esempio()).errore, /già una proposta/);
});

test('punto di inserimento: si sposta tutto, e nulla si attacca a ciò che sta in 0;0', () => {
  const b = banco();
  b.esegui('muro', { punti: [[0, 0], [6, 0]], spessore: 0.3 });
  const vecchio = b.oggetti()[0], voci = [{ comando: 'muro', argomenti: { punti: [[0, 0], [5, 0]] } }, { comando: 'porta', argomenti: { punto: [2, 0], lato: [2, 1] } }, { comando: 'testo', argomenti: { pos: '1;1', testo: 'Bagno' } }];
  assert.equal(b.importa(voci, { punto: [20, 10] }).ok, true);
  b.proposta().accetta();
  const [, muro, porta, testo] = tondo(b.oggetti());
  assert.deepEqual([muro.da, muro.a, porta.muro, porta.pos[1], testo.pos], [[20, 10], [25, 10], muro.id, 10, [21, 11]]);
  assert.deepEqual(b.oggetti()[0], vecchio);
});

test('lucidi: quelli che ci sono già restano come sono e ricevono gli oggetti, quelli nuovi nascono', () => {
  const b = banco(), prima = semplice(b.m('docLucido')(b.doc, 'ARREDI'));
  const e = b.importa([{ comando: 'lucido', argomenti: { azione: 'nuovo', nome: 'Arredi', colore: 'rosso' } }, { comando: 'linea', argomenti: { punti: [[0, 0], [1, 0]] } },
    { comando: 'lucido', argomenti: { azione: 'imposta', nome: 'ARREDI', visibile: false } }, { comando: 'lucido', argomenti: { azione: 'nuovo', nome: 'GIARDINO', colore: 'verde' } }, { comando: 'cerchio', argomenti: { centro: [0, 0], raggio: 1 } }]);
  assert.equal(e.ok, true, e.errore);
  assert.match(e.messaggio, /Il lucido ARREDI c'è già: resta com'è/);
  b.proposta().accetta();
  assert.deepEqual(semplice(b.m('docLucido')(b.doc, 'ARREDI')), prima);
  assert.deepEqual(b.oggetti().map(o => b.m('docLucido')(b.doc, o.lucido).nome), ['ARREDI', 'GIARDINO']);
  assert.equal(b.doc.corrente, 'l1');
  assert.match(b.importa([{ comando: 'lucido', argomenti: { azione: 'elimina', nome: 'QUOTE' } }]).errore, /non elimina lucidi/);
});

test('riferimenti: uno, tutti, dopo una copia; un oggetto tolto si dice', () => {
  const b = banco(), r = { comando: 'rettangolo', nome: 'r', argomenti: { da: [0, 0], a: [1, 1] } };
  const e = b.importa([r, { nome: 'c', comando: 'copia', argomenti: { oggetti: '$r', da: [0, 0], a: [3, 0] } }, { comando: 'sposta', argomenti: { oggetti: ['$c.0'], da: [0, 0], a: [0, 5] } }]);
  assert.equal(e.ok, true, e.errore);
  assert.equal(b.proposta().differenze().aggiunti.length, 2);
  b.proposta().rifiuta();
  assert.match(b.importa([r, { comando: 'cancella', argomenti: { oggetti: '$r' } }, { comando: 'sposta', argomenti: { oggetti: '$r', da: [0, 0], a: [1, 0] } }]).errore, /3\. sposta: "\$r": l'oggetto è stato tolto/);
});

test('proposta: togliere un oggetto, un lucido intero, un muro con le sue aperture', () => {
  const b = banco(); b.importa(b.esempio());
  const voci = () => semplice(b.m('elcVoci')(b.proposta())).map(g => [g.nome, g.voci.length]);
  assert.deepEqual(voci(), [['MURI', 4], ['APERTURE', 2], ['QUOTE', 1]]);
  assert.match(b.m('elcVoci')(b.proposta())[0].voci[0].testo, /^Muro, 6,00 m$/);
  const id = i => b.proposta().doc.oggetti[i].id;
  assert.equal(b.esegui('proposta-togli', { oggetti: 'quote' }).messaggio, '1 oggetto tolto dalla proposta');
  assert.equal(b.esegui('proposta-togli', { oggetti: id(0) }).messaggio, '1 oggetto tolto dalla proposta, con 1 apertura');
  assert.deepEqual(voci(), [['MURI', 3], ['APERTURE', 1]]);
  assert.match(b.esegui('proposta-togli', { oggetti: 'o999' }).errore, /non è nella proposta/);
  b.proposta().accetta();
  assert.equal(tipi(b.oggetti()), 'muro muro muro finestra');
  assert.match(b.esegui('proposta-togli', { oggetti: 'o1' }).errore, /Non c'è una proposta/);
});

test('proposta che cambia o cancella: togliendo la voce l\'oggetto torna com\'era', () => {
  const b = banco(), una = b.esegui('linea', { punti: [[0, 0], [1, 0]] }).esito.creati[0], due = b.esegui('linea', { punti: [[0, 1], [1, 1]] }).esito.creati[0], prima = b.oggetti();
  const p = b.m('propostaApri')(b.lavoro.registro, {});
  b.esegui('proprieta', { oggetti: [una], colore: 'rosso' }, { proposta: p }); b.esegui('cancella', { oggetti: [due] }, { proposta: p }); b.esegui('cerchio', { centro: [0, 0], raggio: 1 }, { proposta: p });
  assert.deepEqual(semplice(b.m('elcVoci')(p)).flatMap(g => g.voci.map(v => v.genere)), ['aggiunto', 'cambiato', 'tolto']);
  assert.equal(b.esegui('proposta-togli', { oggetti: una + ', ' + due }).ok, true);
  assert.deepEqual(semplice(b.m('elcVoci')(p)).flatMap(g => g.voci.map(v => v.genere)), ['aggiunto']);
  p.accetta();
  assert.deepEqual(b.oggetti().filter(o => o.tipo === 'linea').sort((x, y) => x.id < y.id ? -1 : 1), prima);
});

test('proposta: spostarla tutta, aperture comprese, senza muovere ciò che c\'era', () => {
  const b = banco(); b.esegui('linea', { punti: [[0, 0], [1, 0]] });
  const linea = b.oggetti()[0]; b.importa(b.esempio());
  const prima = tondo(b.proposta().doc.oggetti);
  assert.equal(b.esegui('proposta-sposta', { da: [0, 0], a: [10, 5] }).messaggio, '7 oggetti spostati nella proposta');
  const dopo = tondo(b.proposta().doc.oggetti);
  assert.deepEqual(dopo[0], linea);
  assert.deepEqual([dopo[1].da, dopo[5].pos, dopo[7].linea], [[10, 5], [prima[5].pos[0] + 10, prima[5].pos[1] + 5], [13, 4]]);
  b.proposta().accetta();
  assert.equal(b.lavoro.registro.fatti.length, 2);
});

test('riga di comando: EC chiede il punto se l\'elenco è già letto; PSP e PTG girano con la proposta in attesa', () => {
  const b = banco();
  b.riga('EC');
  assert.match(b.storia().at(-1), /Serve il testo/);
  b.m('ELC').testo = JSON.stringify(b.esempio());
  b.riga('EC');
  assert.match(b.lavoro.sessione.invito(), /Dove va lo 0;0 dell'elenco \[Origine\]/);
  assert.equal(b.lavoro.sessione.anteprima([1, 1]).length, 7);
  b.riga('5;5');
  assert.deepEqual(tondo(b.proposta().doc.oggetti[0].da), [5, 5]);
  b.riga('PSP 0;0 1;0'); b.riga('PTG', 'QUOTE');
  assert.deepEqual(tondo(b.proposta().doc.oggetti[0].da), [6, 5]);
  assert.equal(b.proposta().differenze().aggiunti.length, 6);
  assert.equal(b.m('ELC').testo, '');
});

test('argomenti senza senso non fermano la prova: ogni comando ammesso, con valori sbagliati, dà un errore a parole', () => {
  const b = banco();
  for (const def of b.m('comandiElenco')().filter(b.m('elcAmmesso'))) for (const v of [null, 'x', -1, [], {}, [[1]], '$r']) {
    const argomenti = Object.fromEntries(Object.keys(def.parametri).map(k => [k, v])), r = b.m('elcControlla')(b.doc, JSON.stringify([{ nome: 'r', comando: 'linea', argomenti: { punti: [[0, 0], [1, 0]] } }, { comando: def.nome, argomenti }]));
    for (const e of r.errori) assert.ok(typeof e.testo === 'string' && e.testo && !/undefined|TypeError|NaN/.test(e.testo), def.nome + ' ' + JSON.stringify(v) + ': ' + e.testo);
  }
  assert.equal(b.doc.oggetti.length, 0);
});
