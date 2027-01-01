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
    assert.equal(id[0], t.di === 'terra' ? 'F' : m('TPL_DI')[t.di][1], id + ': la sigla del genere');   // contro terra i codici sono CT01: F01 è delle finestre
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

// ---------- porte, finestre, pilastri ----------
function stanza() {
  const b = banchetto({ TextDecoder, TextEncoder }), fai = (n, a, o) => { const e = b.esegui(n, a, o); assert.ok(e.ok, n + ': ' + e.errore); return e; };
  fai('muro', { punti: [[0, 0], [10, 0], [10, 6], [0, 6]], chiudi: true });
  const porta = (x, altro = {}) => fai('porta', { punto: [x, 0], altezza: 2.1, ...altro }).esito.creati[0], o = id => semplice(b.m('docOggetto')(b.doc, id));
  return { ...b, fai, porta, o };
}

test('tipologia di una porta: nuova da un oggetto, a quelli uguali; cambiandola cambiano tutti, tranne i modificati a mano', () => {
  const b = stanza(), { doc, fai, porta, o } = b, ids = [porta(1), porta(3), porta(5, { larghezza: 0.9 }), porta(8, { mano: 'dx' })];
  const n = fai('tipologia', { azione: 'nuova', oggetti: ids, campi: 'materiale legno; note: REI 30' });
  uguale([n.esito.codice, n.esito.cambiati], ['P01', [ids[0], ids[1], ids[3]]]);
  uguale(doc.tipologie[0], { id: doc.tipologie[0].id, di: 'porta', codice: 'P01', titolo: 'Porta', campi: { larghezza: 0.8, altezza: 2.1, anta: 'battente' }, dati: { materiale: 'legno', note: 'REI 30' } });
  fai('proprieta', { oggetti: [ids[1]], campo: 'altezza', valore: '2,40' });
  const e = fai('tipologia', { azione: 'modifica', tipologia: 'P01', campi: 'larghezza 0,90; anta scorrevole; vetro doppio; materiale' });
  uguale([e.esito.cambiati, ids.slice(0, 2).map(i => [o(i).larghezza, o(i).altezza, o(i).anta])], [[ids[0], ids[3]], [[0.9, 2.1, 'scorrevole'], [0.8, 2.4, 'battente']]]);
  assert.match(e.messaggio, /P01 Porta scorrevole, 0,90 x 2,10 m, vetro doppio: 2 porte aggiornate, 1 cambiato a mano resta com'è/);
  uguale(doc.tipologie[0].dati, { note: 'REI 30', vetro: 'doppio' });
  uguale([o(ids[0]).pos, o(ids[3]).pos], [[1, 0], [8, 0]], 'il cardine resta dov\'è');
  // in Proprietà si legge quale e se è stata cambiata; assegnandola di nuovo torna a seguire
  const letta = i => b.m('oggettoProprieta')(doc, b.m('docOggetto')(doc, i)).find(r => r.chiave === 'tipologia').testo;
  uguale([letta(ids[0]), letta(ids[1])], ['P01 Porta scorrevole', 'P01 Porta scorrevole, cambiata a mano']);
  fai('tipologia', { oggetti: [ids[1]], tipologia: 'p01' });
  uguale([o(ids[1]).larghezza, o(ids[1]).anta], [0.9, 'scorrevole']);
  fai('annulla', {}); uguale(o(ids[1]).altezza, 2.4);
  fai('tipologia', { azione: 'libera', oggetti: [ids[0]] }); uguale([o(ids[0]).tipologia, o(ids[0]).larghezza], [undefined, 0.9]);
  fai('tipologia', { azione: 'elimina', tipologia: 'P01' }); uguale([doc.tipologie, o(ids[3]).tipologia], [undefined, undefined]);
});

test('un\'altezza che la tipologia non diceva non si impone a chi ne ha una sua; una finestra resta centrata; chi non ci sta resta com\'era', () => {
  const b = stanza(), { fai, o } = b, f = (x, altro) => fai('finestra', { punto: [x, 0], larghezza: 1, ...altro }).esito.creati[0], ids = [f(2), f(5, { altezza: 1.8 }), f(9.3)];
  fai('tipologia', { azione: 'nuova', di: 'finestra', campi: 'larghezza 1' });
  fai('tipologia', { oggetti: ids, tipologia: 'F01' });
  const e = fai('tipologia', { azione: 'modifica', tipologia: 'F01', campi: 'larghezza 1,50; altezza 1,40; davanzale 0,90' });
  uguale(ids.map(i => [o(i).pos[0], o(i).larghezza, o(i).altezza]), [[1.25, 1.5, 1.4], [4.5, 1, 1.8], [8.8, 1, undefined]]);
  assert.match(e.messaggio, /1 finestra aggiornata, 1 cambiato a mano resta com'è\. 1 non ci sta nel suo muro e resta com'era/);
  assert.match(b.esegui('tipologia', { oggetti: [ids[2]], tipologia: 'F01' }).errore, /non ci sta/);
});

test('in un muro curvo una finestra più larga resta centrata e dentro il muro', () => {
  const b = stanza(), { doc, fai, o } = b, muro = fai('muro', { punti: [[20, 0], [30, 0]], passa: [25, 2] }).esito.creati[0], id = fai('finestra', { muro, punto: [23, 1.5], larghezza: 1 }).esito.creati[0];
  const centro = () => b.m('pMedio')(...b.m('edilEstremi')(o(id))), prima = centro();
  fai('tipologia', { azione: 'nuova', oggetti: [id] }); fai('tipologia', { azione: 'modifica', tipologia: 'F01', campi: 'larghezza 1,60' });
  assert.ok(b.m('edilOspite')(doc, b.m('docOggetto')(doc, id)).dentro && Math.hypot(centro()[0] - prima[0], centro()[1] - prima[1]) < 0.06 && o(id).larghezza === 1.6);
});

test('PORTA e FINESTRA prendono una tipologia, anche nei comandi guidati; una di un altro genere no', () => {
  const b = stanza(), { doc, fai, o } = b;
  fai('tipologia', { azione: 'nuova', di: 'porta', campi: 'larghezza 1,20; altezza 2,20; anta doppia; vetrata sì' });
  fai('tipologia', { azione: 'nuova', di: 'finestra', campi: 'larghezza 1,40; altezza 1,40; davanzale 1' });
  uguale(doc.tipologie.map(t => t.titolo), ['Portafinestra a due ante', 'Finestra']);
  const p = o(fai('porta', { punto: [3, 0], tipologia: 'P01' }).esito.creati[0]), f = o(fai('finestra', { punto: [6, 0], tipologia: 'f01' }).esito.creati[0]);
  uguale([p.larghezza, p.altezza, p.anta, p.vetrata, p.tipologia], [1.2, 2.2, 'doppia', true, doc.tipologie[0].id]);
  uguale([f.larghezza, f.altezza, f.davanzale, f.tipologia], [1.4, 1.4, 1, doc.tipologie[1].id]);
  assert.match(b.esegui('porta', { punto: [8, 0], tipologia: 'F01' }).errore, /non è di una porta/);
  assert.match(b.esegui('tipologia', { oggetti: [f.id], tipologia: 'P01' }).errore, /Servono porte/);
  assert.match(b.esegui('tipologia', { azione: 'nuova', di: 'porta', campi: 'larghezza 80' }).errore, /in metri/);
  assert.match(b.esegui('tipologia', { azione: 'nuova', di: 'porta', campi: 'larghezza 0,80; anta strana' }).errore, /anta non va/i);
  const quanti = doc.oggetti.length;
  b.riga('FIN', 'Tipologia', 'F01');
  b.lavoro.sessione.punto([6, 6], doc.oggetti[2].id);
  uguale([doc.oggetti.length, doc.oggetti.at(-1).tipologia, doc.oggetti.at(-1).larghezza], [quanti + 1, doc.tipologie[1].id, 1.4]);
});

test('ricava: pezzi uguali, stessa tipologia; quelle che ci sono già si riusano; vani e lucidi bloccati restano fuori', () => {
  const b = stanza(), { doc, fai, porta, o } = b; porta(1); porta(3); porta(5, { larghezza: 0.7 });
  fai('aprimuro', { punto: [9, 0] }); fai('pilastro', { punto: [5, 3] }); fai('muro', { punti: [[7, 0], [7, 6]], tipologia: 'T-FORATI-8' });
  const e = fai('tipologia', { azione: 'ricava' });
  uguale(e.esito.nuove.map(t => [t.codice, t.misure]), [['M01', '0,30'], ['P01', '0,70 x 2,10'], ['P02', '0,80 x 2,10'], ['PL01', '0,30 x 0,30']]);
  uguale(doc.oggetti.filter(x => !x.tipologia).map(x => x.anta), ['nessuna']);
  const quante = doc.tipologie.length, id = porta(6.8, { mano: 'dx' });
  fai('tipologia', { azione: 'ricava' });
  uguale([doc.tipologie.length, o(id).tipologia], [quante, doc.tipologie.find(t => t.codice === 'P02').id]);
  assert.match(fai('tipologia', { azione: 'ricava' }).messaggio, /Nessun pezzo senza tipologia/);
  // un muro di cui si sa solo lo spessore riceve poi i suoi strati
  const m = fai('tipologia', { azione: 'modifica', tipologia: 'M01', strati: 'intonaco 1,5; laterizio forato 25; intonaco 1,5' });
  uguale([m.esito.cambiati.length, doc.oggetti[0].spessore], [4, 0.28]);
  fai('porta', { muro: doc.oggetti[3].id, distanza: 1, larghezza: 1.1 }); fai('lucido', { azione: 'imposta', nome: 'APERTURE', bloccato: true });
  assert.match(fai('tipologia', { azione: 'ricava' }).messaggio, /1 pezzo è su un lucido bloccato/);
});

test('copia e incolla, apertura, dati rotti e versione di prima: come i muri', () => {
  const b = stanza(), { doc, fai, porta, m } = b, id = porta(1);
  fai('tipologia', { azione: 'nuova', oggetti: [id], campi: 'materiale legno' });
  const dati = m('modAppuntiLeggi')(JSON.stringify(m('modPrendi')(doc, [doc.oggetti[0].id, id], [0, 0]))), altro = stanza();
  altro.porta(3, { larghezza: 0.7 }); altro.fai('tipologia', { azione: 'ricava' });
  const posa = () => altro.lavoro.registro.esegui('incolla', t => m('modPosa')({ doc: altro.doc, t }, dati, [0, 20]));
  posa(); posa();
  uguale(altro.doc.tipologie.map(t => t.codice), ['M01', 'P01', 'P02'], 'il codice occupato cambia, la seconda volta si riusa');
  uguale(altro.doc.oggetti.filter(o => o.tipologia === altro.doc.tipologie[2].id).length, 2);
  const d = semplice(doc);
  uguale(m('docControlla')(d).tipologie, d.tipologie);
  for (const rotta of [{ campi: null }, { campi: { altezza: 2 } }, { campi: { larghezza: -1 } }, { campi: { larghezza: 0.8, anta: 'boh' } }, { dati: [1] }, { di: 'astronave' }, { campi: undefined, strati: [{ materiale: 'EPS', spessore: 1 }] }]) {
    const x = m('docControlla')({ ...d, tipologie: [{ ...d.tipologie[0], ...rotta }] });
    uguale([x.tipologie, x.oggetti.length], [undefined, d.oggetti.length], JSON.stringify(rotta));
    assert.ok(m('oggettoPrimitive')(x, x.oggetti.at(-1)).length && m('oggettoProprieta')(x, x.oggetti.at(-1)).length);
  }
  assert.equal(d.versione, m('VERSIONE_DOC'));
  // la legenda chiama la porta con il suo codice
  const voce = m('datiVoce')(doc, doc.oggetti.at(-1));
  uguale([voce.chiave, voce.titolo, voce.descrizione], ['tipologia:' + doc.tipologie[0].id, 'P01 Porta', 'P01 Porta, 0,80 m']);
});
