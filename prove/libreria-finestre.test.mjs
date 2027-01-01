// PROVE DELLA LIBRERIA NELLE FINESTRE DELLE TAVOLE, senza browser: lo stesso disegno, visto a scale diverse, con il dettaglio di ognuna;
// etichette dei vani in millimetri di carta; descrizione dei lucidi; ESPLODI alla scala che si vede.
import test from 'node:test';
import assert from 'node:assert/strict';
import { banchetto, semplice } from './carica.mjs';

const vicino = (a, b, detto) => assert.ok(Math.abs(a - b) < 1e-6, `${detto || ''} ${a} invece di ${b}`);
function cantiere() {
  const b = banchetto({ TextDecoder, TextEncoder }), fai = (nome, argomenti) => { const e = b.esegui(nome, argomenti); assert.equal(e.ok, true, nome + ': ' + e.errore); return e; };
  fai('muro', { punti: [[0, 0], [6, 0], [6, 4], [0, 4]], chiudi: true, spessore: 0.3 });
  return { ...b, fai, prim: (doc, o) => semplice(b.m('oggettoPrimitive')(doc, o)) };
}

test('ogni finestra ha il dettaglio della sua scala: porte, finestre, muri, blocchi, linee e superfici, nella stessa tavola', () => {
  const b = cantiere(), { fai, m } = b;
  fai('porta', { punto: [2, 0] }); fai('finestra', { punto: [4, 0] });
  fai('inserisci', { blocco: 'SEDIA', punto: [2, 2] }); fai('inserisci', { blocco: 'ALBERO-6', punto: [10, 2] });
  fai('tracciato', { segno: 'siepe', punti: [[0, 8], [10, 8]] }); fai('superficie', { superficie: 'lastre', punti: [[0, 10], [8, 10], [8, 14], [0, 14]] });
  fai('tavola', { nome: 'Pianta', formato: 'A1' });
  const t = () => b.doc.tavole[0], SCALE = [20, 50, 200, 500, 1000, 5000];
  b.lavoro.registro.esegui('prova', x => x.tavola.cambia(t().id, { finestre: SCALE.map((scala, i) => m('tavFinestraControlla')({ id: 'f' + (i + 1), x: 30, y: 30, largo: 700, alto: 500, scala, centro: [5, 6] })) }));
  const tipo = nome => b.doc.oggetti.find(o => o.tipo === nome || o.blocco === nome), visto = i => m('tavDocFinestra')(b.doc, t().finestre[i]), quante = nome => SCALE.map((_, i) => b.prim(visto(i), tipo(nome)).length);
  const prima = JSON.stringify(b.doc.oggetti), modello = nome => b.prim(b.doc, tipo(nome)).length, nel = ['porta', 'finestra', 'muro', 'SEDIA', 'ALBERO-6', 'tracciato', 'tratteggio'].map(modello);
  // la porta: con il telaio a 1:20, con l'arco fino a 1:50, a 45 gradi a 1:200, poi nel muro pieno non c'è più; lo stesso la finestra
  const porta = SCALE.map((_, i) => b.prim(visto(i), tipo('porta')));
  assert.ok(porta[0].length > porta[1].length, 'più segni a 1:20 che a 1:50');
  assert.deepEqual(porta.map(x => x.some(p => p.p === 'arco')), [true, true, false, false, false, false]);
  const [[da, a]] = porta[2].map(x => x.punti); vicino(Math.abs((a[1] - da[1]) / (a[0] - da[0])), 1, 'anta a 45 gradi');
  assert.deepEqual(quante('porta').slice(3), [0, 0, 0]); assert.deepEqual(quante('finestra').slice(3), [0, 0, 0]);
  const pieno = i => b.prim(visto(i), tipo('muro')).filter(x => x.riempi).length;
  assert.deepEqual([pieno(1), pieno(3)], [3, 1], 'a 1:50 il muro è diviso dai due vani, a 1:500 è una fascia sola');
  // la sedia sparisce, l'albero diventa un segno che sulla carta è sempre uguale, poi sparisce
  const largo = (nome, i) => { const r = m('oggettoIngombro')(visto(i), tipo(nome)); return (r.x2 - r.x1) * 1000 / SCALE[i]; };
  assert.deepEqual(quante('SEDIA').map(n => n > 0), [true, true, true, true, false, false]);
  assert.ok(Math.abs(largo('ALBERO-6', 1) - 120) < 3, 'chioma vera a 1:50'); assert.ok(largo('ALBERO-6', 4) < 6.5);
  // ciò che una finestra non disegna non lo mostra nemmeno: né si sceglie, né si stampa
  const mostra = i => m('tavOggettiVisibili')(b.doc, t(), t().finestre[i]).map(o => o.blocco || o.tipo);
  assert.deepEqual(['porta', 'SEDIA'].map(n => [0, 1, 2, 3, 4, 5].filter(i => mostra(i).includes(n)).length), [2, 4], 'a 1:20 la porta è fuori dal bordo, da 1:500 non si disegna');
  // il foglio in SVG: la finestra a 1:500 ha meno segni di quella a 1:50
  const { svg } = m('tavSvg')(b.doc, t()), pezzi = svg.split('<g clip-path=').slice(1).map(x => x.length);
  assert.equal(pezzi.length, SCALE.length); assert.ok(pezzi[3] < pezzi[1]);
  // guardare dalle finestre non tocca né il disegno né ciò che si vede nel Modello
  assert.equal(JSON.stringify(b.doc.oggetti), prima);
  assert.deepEqual(['porta', 'finestra', 'muro', 'SEDIA', 'ALBERO-6', 'tracciato', 'tratteggio'].map(modello), nel);
  // con SD cambia il Modello, le finestre restano
  const alle200 = quante('porta'); fai('scaladisegno', { scala: '1:500' });
  assert.equal(modello('porta'), 0); assert.deepEqual(quante('porta'), alle200);
});

test('etichette dei vani: millimetri di carta, nome e superficie uno sotto l\'altro a ogni scala; i disegni già fatti non cambiano', () => {
  const b = cantiere(), { fai, m } = b;
  fai('etichettavani', {});
  const vano = b.doc.oggetti.at(-1), righe = (doc, o = vano) => b.prim(doc, o).filter(p => p.p === 'testo');
  assert.deepEqual([vano.tipo, vano.nome, vano.altezzaCarta, righe(b.doc)[1].testo], ['vano', 'Vano 1', 2, '21,09 m²']);
  for (const scala of [20, 50, 100, 500]) {
    const [n, a] = righe({ ...b.doc, scala }), mm = 1000 / scala;
    vicino(n.h * mm, 2, 'nome a 1:' + scala); vicino(a.h * mm, 1.6, 'superficie a 1:' + scala);
    vicino((n.pos[1] - a.pos[1]) * mm, 2.8, 'distanza fra le righe a 1:' + scala); vicino(n.pos[0], a.pos[0]);
  }
  assert.deepEqual(semplice(b.esegui('vani').esito.vani.map(v => v.nome)), ['Vano 1']);
  assert.equal(b.esegui('etichettavani', {}).codice, 'vuoto');
  // in DXF il testo va dove si vede
  const [n, a] = righe(b.doc), riletto = m('dxfLeggi')(m('dxfScrivi')(b.doc).testo).doc.oggetti.filter(o => o.tipo === 'testo');
  assert.deepEqual(semplice(riletto.map(o => o.testo)), ['Vano 1', '21,09 m²']);
  vicino(riletto[0].pos[1], n.pos[1]); vicino(riletto[1].pos[1], a.pos[1]); vicino(riletto[1].altezza, 0.16);
  // la superficie è viva: cambia con i muri, e se il giro si apre sparisce
  const lato = b.doc.oggetti.filter(o => o.tipo === 'muro')[1];
  fai('proprieta', { oggetti: [lato.id], campo: 'spessore', valore: '0.5' }); assert.deepEqual(righe(b.doc).map(p => p.testo), ['Vano 1', '20,72 m²']);
  fai('cancella', { oggetti: [lato.id] }); assert.deepEqual(righe(b.doc).map(p => p.testo), ['Vano 1']);
  // un'etichetta di prima, in metri, resta com'è e vale ancora come nome e superficie
  const v = cantiere(), vecchi = [{ tipo: 'testo', pos: [3, 2.06], testo: 'Sala', altezza: 0.2, all: 'centro' }, { tipo: 'testo', pos: [3, 1.78], testo: '21,09 m²', altezza: 0.16, all: 'centro' }];
  v.lavoro.registro.esegui('prova', t => vecchi.forEach(o => t.aggiungi(o)));
  const uno = v.doc.oggetti.at(-2), com = s => v.prim({ ...v.doc, scala: s }, uno);
  assert.deepEqual(com(50), com(500)); assert.deepEqual(com(50)[0].pos, [3, 2.06]);
  assert.deepEqual(semplice(v.esegui('vani').esito.vani.map(x => x.nome)), ['Sala']);
  // EV la cambia in un vano, con lo stesso nome e nello stesso posto
  v.fai('etichettavani', {});
  assert.deepEqual(semplice(v.doc.oggetti.filter(o => ['testo', 'vano'].includes(o.tipo)).map(o => [o.tipo, o.nome, o.pos])), [['vano', 'Sala', [3, 2.06]]]);
});

test('LUCIDO scrive la descrizione, che le legende usano; vuota si toglie; un solo Annulla', () => {
  const b = cantiere(), muri = () => b.doc.lucidi.find(l => l.nome === 'MURI');
  assert.match(b.fai('lucido', { azione: 'imposta', nome: 'MURI', descrizione: ' Muratura portante ' }).messaggio, /nelle legende "Muratura portante"/);
  assert.equal(muri().descrizione, 'Muratura portante');
  b.fai('legenda', { punto: [10, 4] });
  assert.equal(semplice(b.m('legGruppi')(b.doc, b.doc.oggetti.at(-1)))[0].voci[0].descrizione, 'Muratura portante');
  b.fai('annulla', {}); b.fai('annulla', {});
  assert.equal('descrizione' in muri(), false);
  b.riga('LA I MURI', 'Descrizione', 'Muri vecchi');
  assert.equal(muri().descrizione, 'Muri vecchi');
  b.fai('lucido', { azione: 'imposta', nome: 'MURI', descrizione: '' });
  assert.equal(muri().descrizione, undefined);
  b.fai('lucido', { azione: 'nuovo', nome: 'RECINTI', descrizione: 'Recinzioni' });
  assert.equal(b.doc.lucidi.at(-1).descrizione, 'Recinzioni');
});

test('ESPLODI scompone un blocco nei segni che si vedono alla scala del disegno', () => {
  const b = cantiere();
  b.fai('scaladisegno', { scala: '1:50' }); b.fai('inserisci', { blocco: 'LAVABO', punto: [3, 2], angolo: 30 });
  const o = b.doc.oggetti.at(-1), rq = x => { const r = semplice(b.m('oggettoIngombro')(b.doc, x)); return [r.x1, r.y1, r.x2, r.y2]; }, prima = rq(o), quanti = b.m('libOggettiPerScala')(b.doc.blocchi.LAVABO, 50).length;
  assert.notEqual(quanti, b.doc.blocchi.LAVABO.oggetti.length, 'a 1:50 il disegno è un altro');
  const pezzi = b.fai('esplodi', { oggetti: [o.id] }).esito.creati.map(id => b.m('docOggetto')(b.doc, id));
  assert.equal(pezzi.length, quanti);
  const tutti = pezzi.map(rq); [Math.min, Math.min, Math.max, Math.max].forEach((f, i) => vicino(f(...tutti.map(r => r[i])), prima[i], 'lato ' + i));
});
