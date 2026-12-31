// Prove dei DATI DELLA LIBRERIA, senza browser: campi dei blocchi, un blocco che cambia, specchio che passa in DXF, porte unite da un riferimento.
import test from 'node:test';
import assert from 'node:assert/strict';
import { banchetto, semplice, nucleo } from './carica.mjs';

const tondi = v => v === undefined ? undefined : JSON.parse(JSON.stringify(v), (k, x) => typeof x === 'number' ? Math.round(x * 1e6) / 1e6 : x);
const uguale = (a, b, perche) => assert.deepEqual(tondi(a), tondi(b), perche);
const segno = { tipo: 'linea', da: [0, 0], a: [1, 0] };

test('campo facoltativo: può mancare o valere null, ma se c\'è deve essere giusto', () => {
  const m = nucleo(), controlla = m('oggettoControlla'), i = { tipo: 'inserimento', blocco: 'WC', pos: [0, 0] };
  assert.equal('specchio' in controlla(i), false);
  assert.equal(controlla({ ...i, specchio: null }).specchio, null);
  assert.equal(controlla({ ...i, specchio: true }).specchio, true);
  assert.throws(() => controlla({ ...i, specchio: 'sì' }), /specchio/);
});

test('t.blocco.cambia: il blocco cambia disegno e campi in un passo, gli inserimenti restano dove sono, Annulla riporta tutto', () => {
  const { m, doc, lavoro, esegui } = banchetto();
  lavoro.registro.esegui('Prova', t => { t.blocco.aggiungi({ nome: 'A', oggetti: [segno], dettagli: { 50: [segno, segno] } }); t.aggiungi({ tipo: 'inserimento', blocco: 'A', pos: [2, 2] }); });
  const id = doc.oggetti[0].id, ingombro = () => semplice(m('oggettoIngombro')(doc, m('docOggetto')(doc, id)));
  uguale(ingombro(), { x1: 2, y1: 2, x2: 3, y2: 2 });
  lavoro.registro.esegui('Cambia', t => t.blocco.cambia('A', { oggetti: [{ ...segno, a: [3, 0] }], titolo: 'Asta', dettagli: undefined }));
  uguale([ingombro(), doc.blocchi.A.titolo, 'dettagli' in doc.blocchi.A, doc.oggetti[0].pos], [{ x1: 2, y1: 2, x2: 5, y2: 2 }, 'Asta', false, [2, 2]]);
  esegui('annulla');
  uguale([ingombro(), doc.blocchi.A.titolo ?? null, doc.blocchi.A.dettagli[50].length], [{ x1: 2, y1: 2, x2: 3, y2: 2 }, null, 2]);
  const no = (campi, perche) => assert.throws(() => lavoro.registro.esegui('No', t => t.blocco.cambia('A', campi)), perche);
  no({ oggetti: [{ tipo: 'linea', da: [0, 0] }] }, /manca o non è valido/);
  no({ dettagli: { 50: [{ tipo: 'cerchio', centro: [0, 0], raggio: -1 }] } }, /raggio/);
  no({ nome: 'B' }, /non si cambia/);
  assert.throws(() => lavoro.registro.esegui('No', t => t.blocco.cambia('Z', {})), /non esiste/);
  // anche i livelli di dettaglio di un disegno letto da un file si controllano
  const dati = semplice(doc); dati.blocchi.A.dettagli[50][0].da = 'x';
  assert.throws(() => m('docControlla')(dati), /da/);
});

test('lo specchio di un blocco passa in DXF e torna: scala X negativa, stesso disegno, anche ruotato e dentro un altro blocco', () => {
  const { m, doc, lavoro } = banchetto();
  lavoro.registro.esegui('Prova', t => {
    t.blocco.aggiungi({ nome: 'A', base: [0.5, 0], oggetti: [{ tipo: 'linea', da: [0, 0], a: [2, 0] }, { tipo: 'linea', da: [2, 0], a: [2, 1] }] });
    t.blocco.aggiungi({ nome: 'B', oggetti: [{ tipo: 'inserimento', blocco: 'A', pos: [1, 1], angolo: 30, specchio: true }] });
    for (const [blocco, angolo, specchio, scala] of [['A', 0, true, 1], ['A', 40, true, 2], ['A', 90, false, 1], ['B', 15, true, 1]]) t.aggiungi({ tipo: 'inserimento', blocco, pos: [3, 4], angolo, scala, ...(specchio ? { specchio } : {}) });
  });
  const punti = d => tondi(d.oggetti.map(o => m('oggettoPrimitive')(d, o).map(x => x.punti)));
  const testo = m('dxfScrivi')(doc).testo, riletto = m('docControlla')({ ...m('dxfLeggi')(testo).doc });
  uguale(riletto.oggetti.map(o => [o.tipo, o.specchio === true]), [['inserimento', true], ['inserimento', true], ['inserimento', false], ['inserimento', true]]);
  assert.deepEqual(punti(riletto), punti(doc));
  // un file di un altro programma: Y negativa, oppure tutte e due negative (solo girato)
  const conScale = (sx, sy) => { const l = m('dxfLeggi')('0\nSECTION\n2\nBLOCKS\n0\nBLOCK\n2\nA\n10\n0\n20\n0\n0\nLINE\n8\n0\n10\n0\n20\n0\n11\n2\n21\n1\n0\nENDBLK\n0\nENDSEC\n0\nSECTION\n2\nENTITIES\n0\nINSERT\n8\n0\n2\nA\n10\n5\n20\n5\n41\n' + sx + '\n42\n' + sy + '\n50\n0\n0\nENDSEC\n0\nEOF\n'), d = m('docControlla')({ ...l.doc }); return tondi([d.oggetti.map(o => o.tipo), m('oggettoPrimitive')(d, d.oggetti[0])[0].punti]); };
  assert.deepEqual(conScale(-1, 1), [['inserimento'], [[5, 5], [3, 6]]]);
  assert.deepEqual(conScale(1, -1), [['inserimento'], [[5, 5], [7, 4]]]);
  assert.deepEqual(conScale(-1, -1), [['inserimento'], [[5, 5], [3, 4]]]);
  assert.deepEqual(conScale(2, 1), [['linea'], [[5, 5], [9, 6]]], 'scale diverse: si apre');
});

test('SFU: una porta unita da un riferimento segue il suo muro; se il muro non è entrato resta senza', () => {
  const fuori = banchetto(), muro = fuori.esegui('muro', { punti: [[0, 0], [5, 0]] }).esito.creati[0];
  fuori.esegui('muro', { punti: [[0, 3], [5, 3]] });
  fuori.esegui('porta', { muro, distanza: 1 }); fuori.esegui('finestra', { punto: [2, 3] });
  const b = banchetto(), { m, doc } = b, altro = semplice(fuori.doc);
  // nel disegno che riceve gli id sono già presi da altri muri
  b.esegui('muro', { punti: [[0, 20], [5, 20]] });
  m('rifContenutoMetti')('dcasa', { genere: 'disegno', nome: 'Casa', doc: m('docControlla')(altro), vivo: true });
  b.esegui('sottofondo', { disegno: 'dcasa', pos: [10, 0] });
  assert.equal(b.esegui('sottofondo-unisci', {}).ok, true);
  const [, m1, m2, porta, finestra] = doc.oggetti;
  uguale([porta.tipo, porta.muro, finestra.muro, m('edilOspite')(doc, porta).dentro, m('edilOspite')(doc, finestra).dentro], ['porta', m1.id, m2.id, true, true]);
  // il lucido dei muri spento nel riferimento: la porta entra senza muro, non legata a quello di qualcun altro
  b.esegui('annulla');
  b.esegui('sottofondo-imposta', { lucidoEsterno: 'MURI', acceso: false });
  assert.equal(b.esegui('sottofondo-unisci', {}).ok, true);
  uguale(doc.oggetti.slice(1).map(o => [o.tipo, o.muro]), [['porta', null], ['finestra', null]]);
});
