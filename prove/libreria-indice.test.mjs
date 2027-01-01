// Fonti, filtri, regole, materiali e coerenza delle tabelle della libreria. Senza browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { nucleo, banchetto, semplice } from './carica.mjs';

const uguale = (a, b, detto) => assert.deepEqual(semplice(a), semplice(b), detto);

test('fonti: ogni voce dice da quale testo viene; una fonte sconosciuta è un errore', () => {
  const m = nucleo();
  uguale([m('libFonti')(), m('libFonti')(['neufert', 130]), m('libFonti')([['neufert', 130], ['allen', '16-18']])], [[{ testo: 'propria' }], [{ testo: 'neufert', pagina: '130' }], [{ testo: 'neufert', pagina: '130' }, { testo: 'allen', pagina: '16-18' }]]);
  assert.equal(m('libFonteTesto')(['neufert', 130]), 'Neufert, Architects\' Data, 2012, pag. 130');
  assert.throws(() => m('libFonti')(['altro', 1]), /sconosciuta/);
  for (const v of m('libElenco')(m('docNuovo')('x'))) assert.ok(v.fonte.length && v.fonte.every(f => m('LIB_FONTI')[f.testo]) && m('LIB_VISTE')[v.vista], v.nome);
});

test('filtri: genere, fonte, vista, scala, misure e stato si sommano; senza filtri c\'è tutto', () => {
  const b = banchetto(), chiedi = a => b.esegui('libreria', a).esito.blocchi, tutte = chiedi({});
  assert.ok(chiedi({ genere: 'nodo' }).length && chiedi({ genere: 'nodo' }).every(v => v.categoria === 'nodi'));
  assert.ok(chiedi({ genere: 'stratigrafia', fonte: 'neufert' }).every(v => v.categoria === 'stratigrafie' && v.fonte.some(f => f.testo === 'neufert')));
  assert.ok(chiedi({ vista: 'sezione' }).length && chiedi({ vista: 'sezione' }).every(v => v.vista === 'sezione'));
  assert.ok(chiedi({ scala: 5 }).length && chiedi({ scala: 5 }).every(v => v.scale[0] <= 5), 'a 1:5 solo ciò che ha un disegno fine');
  const strette = chiedi({ categoria: 'sanitari', larga: 0.5 });
  assert.ok(strette.some(v => v.nome === 'LAVAMANI') && strette.every(v => v.misure[0] <= 0.5) && !strette.some(v => v.nome === 'LAVABO'));
  assert.equal(chiedi({ stato: 'confermato' }).length + chiedi({ stato: 'verificare' }).length, tutte.length);
  assert.ok(chiedi({ cerca: 'eps' }).some(v => v.nome === 'M-CAPPOTTO-LATERIZIO'), 'si trova anche dai materiali');
});

test('regole: id unici, una fonte con la pagina, testi senza segni vietati; si cercano per parole e per tema', () => {
  const m = nucleo(), regole = m('LIB_REGOLE');
  assert.ok(regole.length >= 170);
  assert.equal(new Set(regole.map(r => r[0])).size, regole.length);
  for (const [id, tema, titolo, testo, altro] of regole) assert.ok(/^[A-Z]+-\d+$/.test(id) && tema === tema.toLowerCase() && titolo && testo && m('libFonti')(altro.fonte).every(f => f.pagina), id);
  const b = banchetto(), e = b.esegui('regole', { cerca: 'rotazione carrozzina' });
  uguale([e.ok, e.passo, e.esito.regole[0].testo, e.esito.regole[0].stato, e.esito.regole[0].fonte], [true, null, '150,00 cm', 'da verificare', 'Neufert, Architects\' Data, 2012, pag. 21']);
  assert.ok(b.esegui('regole', { tema: 'Cucina' }).esito.regole.every(r => r.tema === 'cucina'));
});

test('tabelle: nessuna lineetta lunga o punto mediano; ogni materiale ha la sua texture', () => {
  const m = nucleo(), testo = JSON.stringify(semplice([m('LIB_REGOLE'), m('TPL_PRONTE'), m('LIB_MATERIALI'), m('LIB_CATALOGO').map(v => [v[0], v[1], v[8]])]));
  assert.ok(!/[\u2013\u2014\u00b7]/.test(testo));
  for (const [id, [titolo, categoria, texture]] of Object.entries(m('LIB_MATERIALI'))) assert.ok(titolo && m('MTR_CATEGORIE').some(c => c[0] === categoria) && (texture === null || m('texPronta')(texture)), id);
});

test('ambienti tipo: ogni pezzo è un blocco della libreria ed entra nel disegno con l\'ambiente', () => {
  const m = nucleo();
  for (const [nome] of [...m('LIB_AMBIENTI'), ...m('LIB_EDIFICI')]) for (const altro of m('libDentro')(m('libBlocco')(nome))) assert.ok(m('libBlocco')(altro), nome + ': ' + altro);
  const b = banchetto(), e = b.esegui('inserisci', { blocco: 'BAGNO-TIPO-VASCA', punto: [0, 0] });
  assert.ok(e.ok && b.doc.blocchi.LAVABO && b.doc.blocchi['VASCA-170X70']);
});

test('un nodo porta con sé le sue texture, e tiene le penne dei suoi segni', () => {
  const b = banchetto(), e = b.esegui('inserisci', { blocco: 'NODO-SOLAIO-CAPPOTTO', punto: [0, 0] });
  assert.ok(e.ok && b.doc.texture['BLOCCHI-LATERIZIO'] && !b.doc.blocchi['NODO-SOLAIO-CAPPOTTO'].texture);
  b.lavoro.registro.esegui('Scala', t => t.documento({ scala: 10 }));
  const penne = new Set(b.m('TIPI').inserimento.primitive(b.m('docOggetto')(b.doc, e.esito.creati[0]), b.doc).map(x => x.penna));
  assert.ok([0.05, 0.13, 0.35].every(p => penne.has(p)), [...penne].join());
});

test('esiti lunghi: LIBRERIA e REGOLE si accorciano per stare in una risposta, e dicono che cosa manca', () => {
  const b = banchetto();
  for (const nome of ['libreria', 'regole']) { const c = b.m('COMANDI')[nome].accorcia(b.esegui(nome, {}).esito, 10500); assert.ok(JSON.stringify(c).length < 12000 && c.mostrate > 50 && c.mostrate <= c.totale, nome); }
});
