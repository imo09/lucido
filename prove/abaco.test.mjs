// Prove dell'abaco senza browser: le righe lette dal disegno, colonne, ordine, totali, correzioni, da dove legge, comandi, CSV, formati, disegni grandi.
import test from 'node:test';
import assert from 'node:assert/strict';
import { banchetto, semplice } from './carica.mjs';

function pianta() {
  const b = banchetto({ TextDecoder, TextEncoder }), fai = (nome, argomenti, opzioni) => { const e = b.esegui(nome, argomenti, opzioni); assert.equal(e.ok, true, nome + ': ' + e.errore); return e; };
  fai('muro', { punti: [[0, 0], [10, 0], [10, 6], [0, 6]], chiudi: true, altezza: 3 });
  fai('muro', { punti: [[5, 0], [5, 6]], spessore: 0.1 });
  for (const [x, altro] of [[1, {}], [3, {}], [9, { mano: 'dx', larghezza: 0.8 }], [6, { larghezza: 0.9 }]]) fai('porta', { punto: [x, 0], altezza: 2.1, ...altro });
  for (const x of [2, 7]) fai('finestra', { punto: [x, 6], larghezza: 1.2, altezza: 1.5, davanzale: 0.9 });
  fai('aprimuro', { muro: b.doc.oggetti[4].id, distanza: 3 });
  for (const [blocco, x] of [['LAVABO', 1], ['LAVABO', 2], ['BIDET', 3], ['PRESA', 4]]) fai('inserisci', { blocco, punto: [x, 1] });
  return { ...b, fai, abaco: () => b.doc.oggetti.find(o => o.tipo === 'abaco') };
}
const tabelle = (b, o = b.abaco(), opz) => semplice(b.m('abaTabelle')(b.doc, o, opz)).tabelle;
const righe = (b, o, opz) => tabelle(b, o, opz).flatMap(t => t.righe);
const testi = (b, o = b.abaco(), doc = b.doc) => semplice(b.m('oggettoPrimitive')(doc, o)).filter(x => x.p === 'testo').map(x => x.testo);

test('le righe: pezzi uguali insieme, una tabella per genere, i vani senza serramento fuori, i totali e chi non ha codice', () => {
  const b = pianta(), e = b.fai('abaco', { punto: [12, 6] });
  assert.match(e.messaggio, /^Abaco, 7 righe, 14 pezzi\. Senza codice: 11/);
  assert.deepEqual(tabelle(b).map(t => [t.genere, t.senza, t.righe.map(r => [r.descrizione, r.misure, r.quantita])]), [
    ['porte', 4, [['Porta', '0,80 x 2,10', 3], ['Porta', '0,90 x 2,10', 1]]], ['finestre', 2, [['Finestra', '1,20 x 1,50', 2]]],
    ['muri', 5, [['Muri', '30,00', 4], ['Muri tramezzi', '10,00', 1]]], ['sanitari', 0, [['Bidet', '0,36 x 0,56', 1], ['Lavabo', '0,60 x 0,48', 2]]]]);
  const t = testi(b);
  for (const atteso of ['Porte', 'L x H, m', 'Mano: 2 dx, 1 sx', 'Totale', 'davanzale 0,90', 'Senza codice: 4 porte, 2 finestre, 5 muri', 'Sanitari e bagno', '3,60', '96,00', '32,00', '38,00']) assert.ok(t.includes(atteso), atteso + ' in ' + t.join(' | '));
  assert.equal(t.includes('Codice') || t.includes('Note'), false, 'una colonna che nessuno riempie non si mostra');
  assert.equal(b.m('docLucido')(b.doc, b.abaco().lucido).nome, 'TESTI');
  assert.equal(righe(b).some(r => r.superficie !== undefined && r.misure === '10,00'), false, 'un muro senza altezza non ha superficie');
  for (const x of t) assert.doesNotMatch(x, /[\u2013\u2014\u00b7]|NaN|undefined/);
});

test('con le tipologie: codici in ordine, note e dati, e i pezzi modificati a mano in una riga con l\'asterisco', () => {
  const b = pianta(); b.fai('abaco', { punto: [12, 6], elenca: 'porte, finestre' }); b.fai('tipologia', { azione: 'ricava' });
  assert.deepEqual(righe(b).map(r => [r.codice, r.misure, r.quantita]), [['P01', '0,80 x 2,10', 3], ['P02', '0,90 x 2,10', 1], ['F01', '1,20 x 1,50', 2]]);
  assert.equal(testi(b).some(t => /^Senza codice/.test(t)), false);
  b.fai('tipologia', { azione: 'modifica', tipologia: 'P01', campi: 'altezza 2,20; materiale legno; note REI 30' });
  const porta = b.doc.oggetti.find(o => o.tipo === 'porta');
  b.fai('proprieta', { oggetti: [porta.id], campo: 'larghezza', valore: '0,70' });
  assert.deepEqual(righe(b).slice(0, 3).map(r => [r.codice, r.diverso, r.descrizione, r.misure, r.quantita, r.note]), [['P01', false, 'Porta, legno', '0,80 x 2,20', 2, 'REI 30'], ['P01', true, 'Porta, legno', '0,70 x 2,20', 1, 'REI 30'], ['P02', false, 'Porta', '0,90 x 2,10', 1, '']]);
  const t = testi(b);
  assert.ok(t.includes('P01 *') && t.some(x => /^\* Modificato a mano/.test(x)) && t.includes('Codice') && t.includes('REI 30'));
  // un muro con gli strati li elenca, uno per riga
  b.fai('tipologia', { oggetti: [b.doc.oggetti[4].id], tipologia: 'T-FORATI-8' }); b.fai('abaco-imposta', { elenca: 'muri' });
  const t01 = righe(b).find(r => r.chiave === 'tipologia:' + b.doc.oggetti[4].tipologia);
  assert.ok(t01.strati.length >= 2 && testi(b).some(x => t01.strati.includes(x)));
});

test('due pezzi della stessa tipologia con un\'altezza che lei non dice stanno su due righe', () => {
  const b = pianta(); b.fai('tipologia', { azione: 'nuova', di: 'porta', campi: 'larghezza 0,80' });
  b.fai('tipologia', { oggetti: b.doc.oggetti.filter(o => o.tipo === 'porta' && o.anta !== 'nessuna').map(o => o.id), tipologia: 'P01' });
  b.fai('proprieta', { oggetti: [b.doc.oggetti.find(o => o.tipo === 'porta').id], campo: 'altezza', valore: '2,40' });
  b.fai('abaco', { punto: [12, 6], elenca: 'porte' });
  assert.deepEqual(righe(b).map(r => [r.codice, r.diverso, r.misure, r.quantita]), [['P01', false, '0,80 x 2,10', 3], ['P01', false, '0,80 x 2,40', 1]]);
});

test('figure: dentro la casella, tutte alla stessa scala normale, e senza altezza resta la pianta', () => {
  const b = pianta(); b.fai('porta', { punto: [0, 3], larghezza: 0.8, anta: 'scorrevole' }); b.fai('pilastro', { punto: [8, 3], forma: 'circolare', larghezza: 0.4 }); b.fai('scalagradini', { punto: [20, 0] });
  b.fai('abaco', { punto: [12, 6], elenca: 'tutti' });
  const m = b.m, { doc, tabelle: tutte } = m('abaTabelle')(b.doc, b.abaco());
  assert.deepEqual(semplice(tutte.map(t => t.genere)), ['porte', 'finestre', 'muri', 'pilastri', 'scale', 'sanitari', 'elettrico']);
  for (const t of tutte) {
    const { scala, figure } = m('abaFigure')(doc, t, 24, 1.6);
    assert.ok(m('ABA_SCALE').includes(scala), t.genere);
    for (const f of figure) assert.ok(f && f.prim.length && f.netto[1] <= 24.01 && f.prim.every(x => { const r = m('primIngombro')(x); return r.x1 > -0.01 && r.y1 > -0.01 && r.x2 < f.largo + 0.01 && r.y2 < f.alto + 0.01; }), t.genere + ' 1:' + scala);
  }
  const scorre = tutte[0].righe.find(r => r.o.anta === 'scorrevole'), [con, senza] = [tutte[0].righe[0], scorre].map(r => semplice(m('abaFigura')(doc, r, 'porte', 100, 24, 1.6)).prim.filter(x => x.p === 'testo').map(x => x.testo));
  assert.deepEqual([con, senza], [['0,80', '2,10'], ['0,80']]);
  // la porta disegnata è quella vera: larga 0,80 a 1:100 fa 8 mm, alta 2,10 fa 21
  const f = m('abaProspetto')(tutte[0].righe[0], 100, 'sx')[0]; assert.deepEqual(semplice(f.punti[2]).map(v => Math.round(v * 100) / 100), [8, 21]);
  // finestra: ante e apertura scritte nella tipologia
  const fin = altri => m('abaProspetto')({ o: { tipo: 'finestra', larghezza: 1.2, altezza: 1 }, altri }, 50, 'sx').length;
  assert.ok(fin({ ante: '3' }) > fin({}) && fin({ ante: 1, apertura: 'fissa' }) < fin({}));
  // testi delle celle e cornici non escono dalla tabella
  const r = m('oggettoIngombro')(b.doc, b.abaco()); assert.ok(r.x1 > 12 - 0.01 && r.y2 < 6.01);
});

test('la mano si legge dalla parte in cui l\'anta si apre, come nei simboli della libreria', () => {
  const b = banchetto(), mano = (mano, verso) => b.m('abaMano')({ mano, verso });
  // cardine in 0, vano verso destra, anta in basso: chi sta sotto ha le cerniere a sinistra
  assert.deepEqual([mano('sx', -1), mano('sx', 1), mano('dx', -1), mano('dx', 1)], ['sx', 'dx', 'dx', 'sx']);
});

test('colonne, ordine, totali, larghezza: scelte a mano, aggiunte e tolte, e ritorno alla partenza', () => {
  const b = pianta(); b.fai('abaco', { punto: [12, 6], elenca: 'porte, finestre' });
  const viste = () => tabelle(b).map(t => semplice(b.m('abaColonne')(b.abaco(), t)));
  assert.deepEqual(viste(), [['figura', 'descrizione', 'misure', 'quantita'], ['figura', 'descrizione', 'misure', 'quantita', 'superficie']]);
  b.fai('abaco-imposta', { colonne: '+lucido, +note, -figura' });
  assert.deepEqual(viste()[0], ['descrizione', 'misure', 'quantita', 'lucido', 'note']);
  b.fai('abaco-imposta', { colonne: 'codice, Quantità' }); assert.deepEqual(viste()[0], ['codice', 'quantita']);
  b.fai('abaco-imposta', { colonne: '' }); assert.deepEqual([viste()[0].length, b.abaco().colonne], [4, undefined]);
  b.fai('tipologia', { azione: 'ricava' }); b.fai('tipologia', { azione: 'modifica', tipologia: 'P01', codice: 'P10' });
  assert.deepEqual(righe(b).slice(0, 2).map(r => r.codice), ['P02', 'P10']);
  b.fai('abaco-imposta', { ordina: 'misura', totali: false }); assert.deepEqual(righe(b).slice(0, 2).map(r => r.codice), ['P10', 'P02']);
  assert.equal(testi(b).includes('Totale'), false);
  const largo = () => Math.round(10 * Math.max(...semplice(b.m('oggettoPrimitive')(b.doc, b.abaco())).filter(x => x.chiusa).map(x => x.punti[1][0] - x.punti[0][0])));
  b.fai('proprieta', { oggetti: [b.abaco().id], campo: 'larghezza', valore: '180' }); assert.equal(largo(), 180);
  assert.match(b.esegui('abaco-imposta', { colonne: '+boh' }).errore, /Ci sono: figura, codice/);
  assert.match(b.esegui('abaco-imposta', { elenca: 'pesci' }).errore, /Ci sono: porte, finestre/);
  // ABACO senza punto cambia quello che c'è: è la via dell'assistente
  b.fai('abaco', { elenca: 'sanitari' }); assert.deepEqual(tabelle(b).map(t => t.genere), ['sanitari']);
});

test('note, descrizioni e righe nascoste restano quando il disegno cambia, e si annullano', () => {
  const b = pianta(); b.fai('abaco', { punto: [12, 6], elenca: 'sanitari, porte' }); b.fai('tipologia', { azione: 'ricava' });
  const prima = JSON.stringify(b.abaco());
  b.fai('abaco-riga', { riga: 'Lavabo', note: 'sospeso', descrizione: 'Lavabo in ceramica' }); b.fai('abaco-riga', { riga: 'P02', nascosta: true }); b.fai('abaco-riga', { riga: '1', nascosta: true });
  assert.deepEqual(righe(b).map(r => [r.descrizione, r.note, r.quantita]), [['Lavabo in ceramica', 'sospeso', 2], ['Porta', '', 3]]);
  b.fai('inserisci', { blocco: 'LAVABO', punto: [8, 2] }); b.fai('tipologia', { azione: 'modifica', tipologia: 'P02', campi: 'larghezza 1' });
  assert.deepEqual(righe(b).map(r => [r.descrizione, r.quantita]), [['Lavabo in ceramica', 3], ['Porta', 3]]);
  assert.equal(righe(b, undefined, { nascoste: true }).length, 4);
  b.fai('cancella', { oggetti: b.doc.oggetti.filter(o => o.blocco === 'LAVABO').map(o => o.id) }); b.fai('inserisci', { blocco: 'LAVABO', punto: [1, 1] });
  assert.equal(righe(b)[0].note, 'sospeso', 'una riga che sparisce e torna ritrova la sua nota');
  b.fai('abaco-riga', { riga: 'Lavabo in ceramica', note: '', descrizione: '' }); b.fai('abaco-riga', { riga: 'P02', nascosta: false });
  assert.deepEqual(Object.keys(semplice(b.abaco().correzioni)), ['blocco:BIDET']);
  b.fai('annulla', { passi: 9 }); assert.equal(JSON.stringify(b.abaco()), prima);
  // una nota che viene dalla tipologia si può togliere in questo abaco
  b.fai('tipologia', { azione: 'modifica', tipologia: 'P01', campi: 'note REI 60' }); b.fai('abaco-riga', { riga: 'P01', note: '' });
  assert.equal(righe(b).find(r => r.codice === 'P01').note, '');
  assert.match(b.esegui('abaco-riga', { riga: 'niente', note: 'x' }).errore, /non c'è/);
  assert.match(b.fai('abaco-riga', {}).messaggio, /^1\. Bidet, 0,36 x 0,56; 2\. Lavabo/);
});

test('da dove legge: lucidi, zona, una finestra di tavola; non conta se stesso, altre tabelle e i blocchi che ne contengono', () => {
  const b = pianta(); b.fai('abaco', { punto: [12, 6], zona: [[0, -1], [4, 2]], elenca: 'porte, sanitari' });
  assert.deepEqual(righe(b).map(r => r.quantita), [2, 1, 2]);
  b.fai('abaco-imposta', { tutto: true, lucidi: 'ARREDI' }); assert.deepEqual(tabelle(b).map(t => t.genere), ['sanitari']);
  b.fai('abaco-imposta', { tutto: true }); b.fai('tavola', { nome: 'Pianta', formato: 'A3' });
  const t = b.doc.tavole[0]; b.lavoro.registro.esegui('prova', x => x.tavola.cambia(t.id, { finestre: [{ ...t.finestre[0], scala: 50, centro: [2, 1], largo: 80, alto: 80 }] }));
  b.fai('abaco-imposta', { finestra: 'Pianta/1' }); b.fai('sposta', { oggetti: [b.abaco().id], da: [12, 6], a: [1, 2] });
  const qui = righe(b).map(r => r.quantita); assert.ok(qui.length && qui.reduce((a, c) => a + c) < 9, 'solo ciò che si vede, e l\'abaco sta dentro la finestra che legge: ' + qui);
  b.fai('legenda', { punto: [2, 2], fonti: 'simboli, lucidi', finestra: 'Pianta/1' });
  assert.deepEqual(righe(b).map(r => r.quantita), qui);
  const legenda = b.doc.oggetti.find(o => o.tipo === 'legenda'), voci = semplice(b.m('legGruppi')(b.doc, legenda)).flatMap(g => g.voci).map(v => v.chiave);
  assert.ok(voci.includes('blocco:LAVABO') && !voci.some(v => /abaco/.test(v)) && !voci.includes('lucido:l8'), voci.join());
  b.fai('abaco-imposta', { tutto: true }); const prima = righe(b).length; b.fai('abaco', { punto: [30, 6], elenca: 'disegno, porte, sanitari' });
  const secondo = b.doc.oggetti.at(-1).id; b.fai('blocco', { nome: 'TAVOLA-TIPO', oggetti: [secondo], base: [30, 6] });
  assert.equal(righe(b).length, prima); b.fai('abaco-imposta', { elenca: 'disegno, sanitari' }); assert.deepEqual(tabelle(b).map(x => x.genere), ['sanitari']);
  assert.ok(Number.isFinite(b.m('docIngombro')(b.doc).x2), 'nessun giro senza fine');
  b.fai('abaco-imposta', { finestra: 'Pianta/1' }); b.fai('tavola', { azione: 'elimina', nome: 'Pianta' });
  assert.ok(testi(b).includes('La finestra da leggere non c\'è più'));
  b.fai('abaco-imposta', { tutto: true, lucidi: '' }); b.fai('lucido', { azione: 'imposta', nome: 'ARREDI', visibile: false });
  assert.ok(testi(b).includes('Nessun pezzo nel disegno'));
});

test('a 1:500, dove le porte non si disegnano, l\'abaco le elenca lo stesso; la tabella è in millimetri di carta', () => {
  const b = pianta(); b.fai('abaco', { punto: [12, 6], zona: [[0, -1], [4, 2]] });
  const largo = () => { const r = b.m('oggettoIngombro')(b.doc, b.abaco()); return (r.x2 - r.x1) * 1000 / b.doc.scala; }, prima = [largo(), righe(b).length];
  b.fai('scaladisegno', { scala: '1:500' });
  assert.ok(Math.abs(largo() - prima[0]) < 0.01); assert.equal(righe(b).length, prima[1]);
});

test('CSV per Excel italiano: firma, punto e virgola, virgola decimale, testi fra virgolette, niente formule', () => {
  const b = pianta(); b.fai('abaco', { punto: [12, 6], titolo: 'Infissi: P/T' }); b.fai('tipologia', { azione: 'ricava' });
  b.fai('abaco-riga', { riga: 'P01', note: '=1+1; "prova"' }); b.fai('abaco-riga', { riga: 'Bidet', nascosta: true });
  const passi = b.lavoro.registro.fatti.length, e = b.fai('abaco-esporta', {}), testo = e.esito.file.contenuto, file = testo.split('\r\n');
  assert.equal(e.esito.file.nome, 'Prova - Infissi P T.csv'); assert.equal(b.lavoro.registro.fatti.length, passi, 'non è un passo');
  assert.equal(testo.charCodeAt(0), 0xFEFF); assert.equal(file[0].split(';').length, 15);
  assert.equal(file[1], 'Porte;P01;;Porta;0,80;2,10;;;;2 dx, 1 sx;3;5,04;;APERTURE;"\'=1+1; ""prova"""');
  assert.ok(file.some(r => r.startsWith('Finestre;F01;;Finestra;1,20;1,50;;;0,90;;2;3,60;')) && file.some(r => r.startsWith('Muri;M01;;Muro;;;;30,00;;;4;96,00;32,00;MURI')) && !file.some(r => /Bidet|Totale/.test(r)));
  assert.match(banchetto().esegui('abaco-esporta', {}).errore, /non c'è un abaco/);
});

test('riga di comando: ABA, ABI e ABR guidati', () => {
  const b = pianta(); b.riga('ABA', 'Titolo', 'Infissi', 'Elenca', 'porte, finestre', '12;6');
  assert.deepEqual(semplice([b.abaco().titolo, b.abaco().generi, b.abaco().pos, b.lavoro.selezione.elenco()]), ['Infissi', ['porte', 'finestre'], [12, 6], [b.abaco().id]]);
  b.riga('ABI', 'Totali', 'Ordina', 'Misura', 'Colonne', '+lucido', 'Figure', '30', '');
  assert.deepEqual(semplice([b.abaco().totali, b.abaco().ordina, b.abaco().colonne, b.abaco().figura]), [false, 'misura', { lucido: true }, 30]);
  b.riga('ABR', '2', 'Nota', 'da ordinare'); assert.equal(righe(b)[1].note, 'da ordinare');
  b.riga('ABR', '1', 'Nascondi'); assert.equal(righe(b).length, 2); assert.equal(b.lavoro.sessione.attiva(), null);
  const vuoto = banchetto(); vuoto.riga('ABI'); assert.match(vuoto.storia().join('\n'), /non c'è un abaco/);
});

test('SVG, DXF, esplodi e una proposta: l\'abaco esce scomposto come la legenda', () => {
  const b = pianta(); b.fai('abaco', { punto: [12, 6] });
  const svg = b.m('espSvg')(b.doc); assert.match(String(svg.svg || svg), />Lavabo</);
  const { testo, avvisi } = b.m('dxfScrivi')(b.doc), letto = semplice(b.m('docControlla')({ ...b.m('dxfLeggi')(testo).doc }).oggetti);
  assert.deepEqual(semplice(avvisi).filter(a => /abaco/i.test(a)), []); assert.ok(['Lavabo', 'Porte', 'Totale', '2,10'].every(t => letto.some(o => o.tipo === 'testo' && o.testo === t)));
  const p = b.m('propostaApri')(b.lavoro.registro, { titolo: 'P' }); b.fai('inserisci', { blocco: 'VASCA-170X70', punto: [8, 4] }, { proposta: p });
  assert.ok(testi(b, p.doc.oggetti.find(o => o.tipo === 'abaco'), p.doc).some(t => /^Vasca/.test(t)) && !testi(b).some(t => /^Vasca/.test(t))); p.rifiuta();
  b.fai('esplodi', { oggetti: [b.abaco().id] }); assert.ok(!b.abaco() && b.doc.oggetti.some(o => o.testo === 'Porte'));
});

test('campi strani arrivati da un file non rompono il disegno, e il disegno resta quello di prima per chi non conosce l\'abaco', () => {
  const b = pianta(), m = b.m; b.fai('abaco', { punto: [12, 6] });
  for (const campi of [{}, { testo: 0, figura: 0, larghezza: -5 }, { testo: 1e9 }, { generi: 'porte' }, { generi: ['boh'] }, { generi: [] }, { colonne: { boh: true } }, { colonne: null, da: null, correzioni: null }, { ordina: 'boh' }, { da: { zona: [1], lucidi: 'x' } }])
    assert.ok(semplice(m('oggettoPrimitive')(b.doc, m('oggettoControlla')({ id: 'x', lucido: 'l1', tipo: 'abaco', pos: [0, 0], ...campi }))).every(x => x.p !== 'testo' || (Number.isFinite(x.h) && x.pos.every(Number.isFinite))), JSON.stringify(campi));
  const d = semplice(b.doc); assert.equal(d.versione, m('VERSIONE_DOC')); assert.deepEqual(semplice(m('docControlla')(d)).oggetti, d.oggetti);
});

test('un disegno grande: un abaco di duemila pezzi si rifà in fretta', () => {
  const b = banchetto(), { m } = b, blocco = semplice(m('libBlocco')('LAVABO')), t = m('docNuovo')('Grande');
  t.blocchi.LAVABO = blocco;
  for (let i = 0; i < 2000; i++) t.oggetti.push(i % 2 ? { id: 'o' + (100 + i), tipo: 'inserimento', lucido: 'l6', blocco: 'LAVABO', pos: [i, 0], angolo: 0, scala: 1 } : { id: 'o' + (100 + i), tipo: 'porta', lucido: 'l4', pos: [i, 5], larghezza: 0.7 + (i % 20) / 20, angolo: 0, mano: 'sx', verso: 1, anta: 'battente', altezza: 2.1, muro: null });
  const doc = m('docControlla')(t), o = m('oggettoControlla')({ id: 'a', tipo: 'abaco', lucido: 'l8', pos: [0, 0] }), da = performance.now();
  m('TIPI').abaco.primitive(o, doc); const ms = performance.now() - da;
  assert.ok(ms < 1500, 'in ' + Math.round(ms) + ' ms');
});
