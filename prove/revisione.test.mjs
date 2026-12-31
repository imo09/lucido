// REVISIONE senza browser: il tipo nuvola, i comandi che scrivono, elencano e chiudono, le uscite in SVG, stampa e DXF.
import test from 'node:test';
import assert from 'node:assert/strict';
import { banchetto, nucleo, semplice } from './carica.mjs';

const vicino = (a, b, t = 1e-6) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) <= t);
const lucidoRev = b => b.doc.lucidi.find(l => l.nome === 'REVISIONE');

test('nuvola: basta il contorno, il resto ha un predefinito valido', () => {
  const m = nucleo(), o = semplice(m('oggettoControlla')({ tipo: 'nuvola', id: 'o1', lucido: 'l1', punti: [[0, 0], [4, 0], [4, 3]] }));
  assert.deepEqual([o.nota, o.numero, o.stato, o.data, o.autore], ['', '', 'aperta', '', '']);
  assert.throws(() => m('oggettoControlla')({ tipo: 'nuvola', punti: [] }));
  assert.throws(() => m('oggettoControlla')({ tipo: 'nuvola', punti: [[0, 0]], stato: 'forse' }));
});

test('il contorno: archi continui con la gobba in fuori, da qualunque verso siano dati i punti, grandi quanto dice la carta', () => {
  const m = nucleo(), giro = [[0, 0], [4, 0], [4, 3], [0, 3]];
  for (const punti of [giro, [...giro].reverse()]) {
    const prim = semplice(m('revPrimitive')({ punti, nota: '', numero: '', stato: 'aperta' }, { scala: 100 }));
    assert.ok(prim.every(x => x.p === 'arco'));
    assert.equal(prim.length, 28, 'una corda ogni 5 mm di carta: 0,50 m a 1:100, su 14 m');
    const capo = (x, g) => m('pPolare')(x.c, x.r, g);
    prim.forEach((x, i) => assert.ok(vicino(capo(x, x.a), capo(prim[(i + 1) % prim.length], prim[(i + 1) % prim.length].da)), 'ogni arco comincia dove finisce quello prima'));
    const mezzo = prim.map(x => capo(x, x.da + 70));
    assert.ok(mezzo.every(([x, y]) => x < 0 || x > 4 || y < 0 || y > 3), 'le gobbe stanno fuori dal riquadro');
  }
  // alla scala di una finestra 1:50 gli archi raddoppiano; un contorno enorme non ne fa migliaia
  assert.equal(m('revPrimitive')({ punti: giro, nota: '', numero: '', stato: 'aperta' }, { scala: 50 }).length, 56);
  assert.ok(m('revPrimitive')({ punti: giro.map(p => p.map(v => v * 1000)), nota: '', numero: '', stato: 'aperta' }, { scala: 100 }).length < 400);
});

test('bollo, nota a capo e richiamo; una revisione chiusa resta più leggera', () => {
  const m = nucleo(), nota = 'Spostare la porta di venti centimetri verso la finestra';
  const prim = semplice(m('revPrimitive')({ punti: [[1, 1]], nota, numero: '12', stato: 'aperta' }, { scala: 100 }));
  assert.deepEqual(prim.map(x => x.p), ['linea', 'linea', 'cerchio', 'testo', 'testo', 'testo']);
  assert.equal(prim[3].testo, '12');
  assert.equal(prim.slice(4).map(x => x.testo).join(' '), nota);
  assert.ok(prim.slice(4).every(x => x.testo.length <= 32 && Math.abs(x.h - 0.2) < 1e-9));
  const fine = prim[1].punti[1], c = prim[2];
  assert.ok(Math.abs(Math.hypot(fine[0] - c.c[0], fine[1] - c.c[1]) - c.r) < 1e-9, 'il richiamo si ferma sul bordo del bollo');
  const chiusa = semplice(m('revPrimitive')({ punti: [[0, 0], [1, 0], [1, 1]], nota, numero: '1', stato: 'chiusa' }, { scala: 100 }));
  assert.ok(chiusa.every(x => x.tenue && (x.p === 'testo' || x.tipoLinea === 'puntinata')));
});

test('NUVOLA e NOTA in un colpo: numero in ordine, lucido REVISIONE, data di oggi, autore solo se dato', () => {
  const b = banchetto(), oggi = b.m('tavData')(Date.now());
  assert.equal(b.esegui('nuvola', { punti: [[5, 3], [2, 1]], nota: ' Porta da spostare ' }).messaggio, 'Nuvola 1 sul lucido REVISIONE');
  assert.equal(b.esegui('nota', { punto: [1, 1], nota: 'Quota?', autore: 'M. Rossi' }).messaggio, 'Nota 2 sul lucido REVISIONE');
  const [n, t] = b.oggetti();
  assert.deepEqual([n.punti, n.nota, n.numero, n.stato, n.data, n.autore, n.lucido], [[[2, 1], [5, 1], [5, 3], [2, 3]], 'Porta da spostare', '1', 'aperta', oggi, '', lucidoRev(b).id]);
  assert.deepEqual([t.punti, t.autore], [[[1, 1]], 'M. Rossi']);
  assert.equal(b.lavoro.registro.fatti.length, 2);
  // la firma della pagina vale per chi disegna, non per l'assistente
  b.m('REV').firma = () => 'Studio';
  b.esegui('nota', { punto: [0, 0], nota: 'a' }); b.esegui('nota', { punto: [0, 0], nota: 'b' }, { fonte: 'assistente' });
  assert.deepEqual(b.oggetti().slice(2).map(o => o.autore), ['Studio', '']);
  assert.match(b.esegui('nuvola', { punti: [[0, 0], [0, 4]] }).errore, /non racchiude/);
  assert.match(b.esegui('nota', { punto: [0, 0], nota: ' ' }).errore, /serve un testo/);
  assert.equal(b.oggetti().length, 4);
});

test('NV guidato: riquadro, nota con spazi, un passo solo; senza nota; Esc tiene la nuvola; contorno a mano', () => {
  const b = banchetto();
  b.riga('NV 2;1 5;3');
  assert.equal(b.lavoro.sessione.attiva().richiesta.tipo, 'testo');
  b.riga('Porta da spostare di 20 cm');
  assert.equal(b.lavoro.sessione.attiva(), null);
  assert.deepEqual([b.oggetti()[0].nota, b.lavoro.registro.fatti.length], ['Porta da spostare di 20 cm', 1]);
  b.esegui('annulla'); assert.equal(b.oggetti().length, 0);
  b.riga('NV 2;1 2;8');
  assert.equal(b.lavoro.sessione.attiva().richiesta.messaggio, 'Angolo opposto', 'un riquadro senza larghezza si richiede');
  b.riga('5;3', '');
  assert.deepEqual([b.oggetti().length, b.oggetti()[0].nota], [1, '']);
  b.riga('NV 0;0 1;1'); b.lavoro.sessione.interrompi();
  assert.equal(b.oggetti().length, 2, 'Esc alla nota: la nuvola resta');
  b.riga('NV Contorno 0;0 4;0 4;3');
  const ante = semplice(b.lavoro.sessione.anteprima([0, 3]));
  assert.deepEqual([ante[0].tipo, ante[0].punti.length], ['nuvola', 4]);
  b.riga('0;3', '', 'Tutta la stanza');
  assert.deepEqual([b.oggetti()[2].punti.length, b.oggetti()[2].nota, b.oggetti()[2].numero], [4, 'Tutta la stanza', '3']);
  b.riga('NT 4;4', 'Che cos\'è?');
  assert.deepEqual([b.oggetti()[3].punti, b.oggetti()[3].nota], [[[4, 4]], 'Che cos\'è?']);
});

test('lucido REVISIONE: se manca nasce, se è nascosto si accende e lo si dice, se è bloccato non si scrive', () => {
  const b = banchetto(), id = lucidoRev(b).id;
  b.esegui('lucido', { azione: 'imposta', nome: 'REVISIONE', visibile: false });
  assert.match(b.esegui('nota', { punto: [0, 0], nota: 'a' }).messaggio, /era nascosto: ora si vede/);
  assert.equal(lucidoRev(b).visibile, true);
  b.esegui('annulla');
  assert.deepEqual([lucidoRev(b).visibile, b.oggetti().length], [false, 0], 'un passo solo');
  b.lavoro.registro.esegui('Prova', t => t.lucido.cambia(id, { bloccato: true, visibile: true }));
  assert.match(b.esegui('nota', { punto: [0, 0], nota: 'a' }).errore, /è bloccato/);
  b.lavoro.registro.esegui('Prova', t => t.lucido.togli(id));
  assert.equal(b.esegui('nota', { punto: [0, 0], nota: 'a' }).ok, true);
  assert.deepEqual([lucidoRev(b).colore, b.oggetti()[0].lucido], ['rosso', lucidoRev(b).id]);
});

test('REVISIONI, VAI, CAMBIA: elenco come dati, salto al punto, chiudere e riaprire, nota ed eliminazione con annulla', () => {
  const b = banchetto(), aperti = [];
  b.m('REV').apri = stato => aperti.push(stato);
  assert.equal(b.esegui('revisioni').messaggio, 'Nessuna revisione in questo disegno');
  b.esegui('nuvola', { punti: [[100, 100], [104, 102]], nota: 'Finestra' }); b.esegui('nota', { punto: [1, 1], nota: 'Quota' });
  assert.equal(b.esegui('cambiarevisione', { revisione: '2', azione: 'chiudi' }).messaggio, 'Nota 2 chiusa');
  assert.match(b.esegui('cambiarevisione', { revisione: '2', azione: 'chiudi' }).errore, /è già chiusa/);
  const r = b.esegui('revisioni', { stato: 'aperte' });
  assert.equal(r.messaggio, '2 revisioni, 1 aperta');
  assert.deepEqual(semplice(r.esito.revisioni).map(x => [x.numero, x.genere, x.nota, x.centro]), [['1', 'nuvola', 'Finestra', [102, 101]]]);
  assert.deepEqual(aperti, [], 'chiamato come dati non apre il pannello');
  b.riga('RVS'); assert.deepEqual(aperti, ['tutte']);
  assert.equal(b.esegui('vairevisione', { revisione: '1' }).messaggio, 'Nuvola 1, aperta: Finestra');
  const v = b.lavoro.vista;
  assert.ok(v.cx > 100 && v.cx < 106 && Math.abs(v.cy - 101) < 1 && 4 * v.zoom < v.largo * 0.6, 'la nuvola è in vista, con il disegno intorno');
  assert.deepEqual(semplice(b.lavoro.selezione.elenco()), [b.oggetti()[0].id]);
  assert.match(b.esegui('vairevisione', { revisione: '9' }).errore, /Non c'è una revisione 9/);
  b.esegui('cambiarevisione', { revisione: '2', azione: 'riapri' });
  b.esegui('cambiarevisione', { revisione: '2', azione: 'nota', nota: 'Quota da rifare' });
  assert.deepEqual([b.oggetti()[1].stato, b.oggetti()[1].nota], ['aperta', 'Quota da rifare']);
  assert.match(b.esegui('cambiarevisione', { revisione: '2', azione: 'nota' }).errore, /manca il testo/);
  b.riga('CR'); b.lavoro.sessione.punto([1, 1], b.oggetti()[1].id); b.lavoro.sessione.opzione('Elimina');
  assert.equal(b.oggetti().length, 1);
  b.esegui('annulla'); assert.equal(b.oggetti().length, 2);
  assert.equal(b.esegui('linea', { punti: [[0, 0], [1, 0]] }).ok, true);
  b.riga('CR'); b.lavoro.sessione.punto([0, 0], b.oggetti()[2].id);
  assert.equal(b.lavoro.sessione.attiva().richiesta.tipo, 'oggetto', 'una linea non è una revisione: si richiede');
});

test('da tablet e telefono: nuvola e note sì, il resto no; dal foglio partono i comandi che entrano nella finestra', () => {
  const b = banchetto(), m = b.m;
  b.lavoro.lettura = true;
  for (const nome of ['misura', 'area', 'nuvola', 'nota', 'revisioni', 'vairevisione', 'cambiarevisione']) assert.equal(m('comandoAmmesso')(b.lavoro, m('comandoTrova')(nome), { fonte: 'tocco' }), '', nome);
  assert.notEqual(m('comandoAmmesso')(b.lavoro, m('comandoTrova')('linea'), { fonte: 'tocco' }), '');
  b.lavoro.lettura = false;
  b.esegui('tavola', { azione: 'nuova' });
  m('tavVai')(b.lavoro, b.doc.tavole[0].id);
  for (const nome of ['misura', 'area', 'nuvola', 'nota']) assert.equal(m('comandoAmmesso')(b.lavoro, m('comandoTrova')(nome), { fonte: 'tocco' }), '', nome);
  assert.notEqual(m('comandoAmmesso')(b.lavoro, m('comandoTrova')('linea'), { fonte: 'tocco' }), '');
  // da una tavola il salto riporta nel Modello
  b.esegui('nota', { punto: [3, 3], nota: 'a' });
  b.esegui('vairevisione', { revisione: '1' });
  assert.equal(b.lavoro.tavola, null);
});

test('in proposta: l\'assistente aggiunge una nuvola alla copia, il disegno vero non cambia', () => {
  const b = banchetto(), p = b.m('propostaApri')(b.lavoro.registro, { titolo: 'Prova' });
  assert.equal(b.esegui('nuvola', { punti: [[0, 0], [2, 2]], nota: 'Qui' }, { fonte: 'assistente', proposta: p }).ok, true);
  assert.deepEqual([b.oggetti().length, p.doc.oggetti.length], [0, 1]);
});

test('nuvole e note escono scomposte in SVG, stampa e DXF, e non escono se il lucido è nascosto', () => {
  const b = banchetto({ TextDecoder }), m = b.m;
  b.esegui('nuvola', { punti: [[0, 0], [4, 3]], nota: 'Porta' }); b.esegui('nota', { punto: [1, 1], nota: 'Quota' });
  b.esegui('tavola', { azione: 'nuova' });
  const svg = () => m('espSvg')(b.doc), foglio = () => m('tavSvg')(b.doc, b.doc.tavole[0]), dxf = () => m('dxfScrivi')(b.doc);
  const testo = x => (typeof x === 'string' ? x : x.testo || JSON.stringify(x));
  for (const uscita of [svg, foglio]) { assert.match(testo(uscita()), /Porta/); assert.match(testo(uscita()), /Quota/); }
  const fuori = testo(dxf());
  assert.match(fuori, /\r\nARC\r\n/); assert.match(fuori, /\r\nPorta\r\n/);
  const letto = m('dxfLeggi')(new TextEncoder().encode(fuori)), tipi = new Set(semplice(letto.doc.oggetti).map(o => o.tipo));
  assert.ok(tipi.has('arco') && tipi.has('testo') && !tipi.has('nuvola'));
  b.esegui('lucido', { azione: 'imposta', nome: 'REVISIONE', visibile: false });
  for (const uscita of [svg, foglio]) assert.doesNotMatch(testo(uscita()), /Porta|Quota/);
});

test('ciò che sta sopra il disegno non ne fa parte: niente agganci, niente legenda; misura e area lasciano il segno di ciò che hanno misurato', () => {
  const b = banchetto(), m = b.m;
  b.esegui('nuvola', { punti: [[0, 0], [4, 3]], nota: 'Porta' });
  assert.equal(m('aggTrova')(b.doc, [0, 0], 0.3), null);
  assert.equal(m('legDaContare')(b.doc, b.doc.oggetti).length, 0);
  b.esegui('misura', { da: [0, 0], a: [4, 3] });
  assert.deepEqual(semplice(b.lavoro.misurato), { punti: [[0, 0], [4, 3]], chiusa: false, testo: '5,00 m' });
  b.esegui('area', { punti: [[0, 0], [4, 0], [4, 3]] }, { fonte: 'assistente' });
  assert.equal(b.lavoro.misurato.testo, '5,00 m', 'ciò che misura l\'assistente non lascia segni');
  const { creati } = b.esegui('rettangolo', { da: [0, 0], a: [2, 2] }).esito;
  b.esegui('area', { oggetto: creati[0] });
  assert.deepEqual([b.lavoro.misurato.punti.length, b.lavoro.misurato.chiusa, b.lavoro.misurato.testo], [4, true, '4,00 m²']);
});
