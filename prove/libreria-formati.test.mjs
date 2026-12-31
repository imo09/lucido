// Prove dei FORMATI PER LA LIBRERIA, senza browser: tipi di linea, motivi, superfici, tracciati e blocchi specchiati che passano in DXF e DWG,
// anche con le coordinate grandi di una carta tecnica.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { createRequire } from 'node:module';
import { banchetto, semplice, RADICE } from './carica.mjs';

const require = createRequire(import.meta.url), libreria = path.join(RADICE, 'lib', 'libredwg');
const tondi = (v, k = 1e5) => JSON.parse(JSON.stringify(v), (_, x) => typeof x === 'number' ? Math.round(x * k) / k : x);
function disegno(dove = [0, 0]) {
  const b = banchetto({ TextDecoder }), su = p => [p[0] + dove[0], p[1] + dove[1]], quadro = [[0, 0], [8, 0], [8, 5], [0, 5]];
  b.lavoro.registro.esegui('Lucidi', t => { t.lucido.aggiungi({ nome: 'LUNGHI', tipoLinea: 'tratti-lunghi' }); });
  b.m('TIPI_LINEA').forEach((tipoLinea, i) => b.lavoro.registro.esegui('Linea', t => t.aggiungi({ tipo: 'linea', da: su([0, i]), a: su([5, i]), tipoLinea })));
  Object.keys(b.m('LIB_MOTIVI')).forEach((motivo, i) => assert.ok(b.esegui('tratteggio', { punti: quadro.map(p => su([p[0] + i * 10, p[1] + 20])), motivo, passo: 0.4, angolo: 15 }).ok));
  assert.ok(b.esegui('superficie', { superficie: 'acqua', punti: quadro.map(p => su([p[0], p[1] + 30])) }).ok);
  assert.ok(b.esegui('inserisci', { blocco: 'LAVELLO-GOCCIOLATOIO', punto: su([20, 0]), angolo: 30, specchio: true }).ok);
  assert.ok(b.esegui('tracciato', { segno: 'siepe', punti: [[30, 0], [40, 0], [40, 6]].map(su) }).ok);
  return b;
}
function confronta(b, riletto, che) {
  const { m, doc } = b, di = (d, tipo) => semplice(d.oggetti.filter(o => o.tipo === tipo));
  assert.deepEqual(di(riletto, 'linea').slice(0, m('TIPI_LINEA').length).map(o => o.tipoLinea), semplice(m('TIPI_LINEA')), che + ': tipi di linea');
  assert.equal(riletto.lucidi.find(l => l.nome === 'LUNGHI').tipoLinea, 'tratti-lunghi');
  const prima = di(doc, 'tratteggio'), dopo = di(riletto, 'tratteggio');
  assert.deepEqual(dopo.map(o => [o.motivo, ...tondi([o.passo, o.angolo], 1e4)]), prima.map(o => [o.motivo, ...tondi([o.passo, o.angolo], 1e4)]), che + ': motivi');
  const [i] = di(doc, 'inserimento'), [j] = di(riletto, 'inserimento');
  assert.deepEqual(tondi([j.blocco, j.pos, j.angolo, j.scala, j.specchio]), tondi([i.blocco, i.pos, i.angolo, i.scala, i.specchio]), che + ': il blocco specchiato resta un inserimento');
  const segni = (d, o) => m('TIPI').inserimento.primitive(o, d).filter(x => x.punti).flatMap(x => x.punti).reduce((s, p) => [s[0] + p[0], s[1] + p[1]], [0, 0]).map(v => v / 1e3);
  const [a, z] = [segni(doc, i), segni(riletto, j)];
  assert.ok(Math.hypot(a[0] - z[0], a[1] - z[1]) < 1e-3, che + ': stesso disegno');
}

test('DXF: tipi di linea, motivi, superfici e blocco specchiato vanno e tornano, anche a milioni di metri dall\'origine', () => {
  for (const dove of [[0, 0], [1550000.25, 4900000.75]]) {
    const b = disegno(dove), { m, doc } = b, scritto = m('dxfScrivi')(doc), riletto = m('docControlla')({ ...m('dxfLeggi')(scritto.testo).doc });
    confronta(b, riletto, 'DXF ' + dove);
    const siepe = m('oggettoIngombro')(doc, doc.oggetti.at(-1)), avuta = riletto.oggetti.filter(o => m('docLucido')(riletto, o.lucido).nome === 'VERDE').map(o => m('oggettoIngombro')(riletto, o)).reduce((r, x) => m('rqUnisci')(r, x));
    assert.ok(Math.abs(siepe.x1 - avuta.x1) < 0.02 && Math.abs(siepe.y2 - avuta.y2) < 0.02, 'la siepe esce come linee');
    for (const nome of ['DIVIDE', 'DASHEDX2', 'DASHED2', 'LUCIDO_PRATO', 'LUCIDO_ACQUA']) assert.ok(scritto.testo.includes(nome), nome);
  }
  // i nomi di altri programmi
  const m = disegno().m;
  assert.deepEqual(['PHANTOM', 'DASHED2', 'DASHED', 'HIDDEN', 'ACAD_ISO03W100', 'CENTER'].map(n => m('dxfTipoLinea')(n)), ['tratto-due-punti', 'tratti-fitti', 'tratteggiata', 'tratteggiata', 'tratti-lunghi', 'tratto-punto']);
  // il disegno scritto a un'altra scala porta il motivo di quella scala, e una superficie che lì non si disegna si dichiara
  const b = disegno(); b.esegui('scaladisegno', { scala: '1:20000' });
  assert.ok(b.m('dxfScrivi')(b.doc).avvisi.some(a => /superficie/.test(a)));
});

test('DWG: tipi di linea, motivi e blocco specchiato vanno e tornano', async () => {
  const modulo = await require(path.join(libreria, 'libredwg.js'))({ print() {}, printErr() {} }), { dwgConverti } = require(path.join(libreria, 'dwg-lavoratore.js'));
  const b = disegno([1550000.25, 4900000.75]), { m } = b;
  m('dwgUsa')((fai, dati) => dwgConverti(modulo, fai, dati));
  const scritto = await m('dwgScrivi')(b.doc);
  assert.deepEqual(semplice(scritto.rapporto.mancano), {});
  confronta(b, m('docControlla')({ ...(await m('dwgLeggi')(scritto.dati)).doc }), 'DWG');
});
