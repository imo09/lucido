// Prove dei FORMATI, senza browser: DXF letto e scritto da noi, DWG con LibreDWG in WebAssembly, SVG e foglio della stampa.
// I file di esempio stanno in prove/esempi/ e sono scritti per queste prove:
//   stanza-r12.dxf      una stanza in centimetri, formato R12, senza unità dichiarate: polilinea con un arco, blocco, testi, oggetti che non si leggono
//   dettagli-2010.dxf   millimetri dichiarati, formato 2010: testi lunghi, quote, tratteggi con un'isola, ellisse, spline, colore vero, xref, spazio carta
// Per provare anche DWG veri di altri programmi (che non stanno nella repo):   DWG_ESEMPI=/cartella/con/i/dwg node --test prove/formati.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { RADICE, NUCLEO, carica, nucleo, semplice } from './carica.mjs';

const esempio = nome => fs.readFileSync(path.join(RADICE, 'prove', 'esempi', nome));
const ambiente = () => nucleo({ TextDecoder });
// il nucleo senza i file del modulo del disegno (32, 33, 62, 63): i tipi quota e tratteggio non ci sono
const senzaDisegno = () => carica(NUCLEO.filter(f => !/^(32|33|62|63)-/.test(f)), { console, TextDecoder });
const tondo = v => JSON.parse(JSON.stringify(v, (k, x) => typeof x === 'number' ? Math.round(x * 1e6) / 1e6 : x));
const vicino = (a, b, perche = '') => assert.ok(Math.abs(a - b) <= 1e-6, `${a} non è ${b} ${perche}`);
// i blocchi letti da un file prendono un titolo e una descrizione: qui si confronta il loro disegno
const soloDisegno = blocchi => semplice(Object.fromEntries(Object.entries(blocchi).map(([k, b]) => [k, { nome: b.nome, base: b.base, oggetti: b.oggetti }])));
const senzaId = o => { const { id, ...resto } = o; return resto; };
const ordinato = o => Object.fromEntries(Object.entries(o).sort((a, b) => a[0].localeCompare(b[0])));
const perTipo = oggetti => oggetti.reduce((c, o) => { c[o.tipo] = (c[o.tipo] || 0) + 1; return c; }, {});

// I tipi quota e tratteggio sono quelli veri del modulo del disegno, che il nucleo carica: le prove li usano così come sono.
const conTipi = m => m;
// un disegno con un oggetto per ogni tipo che il DXF porta, lucidi con stili diversi e un blocco
function disegnoDiProva(m) {
  const doc = m('docNuovo')('Giro di prova');
  Object.assign(doc.lucidi[3], { colore: '#3366cc' }); Object.assign(doc.lucidi[4], { tipoLinea: 'tratteggiata' }); Object.assign(doc.lucidi[5], { visibile: false }); Object.assign(doc.lucidi[6], { bloccato: true, tipoLinea: 'tratto-punto', penna: 0.7 });
  doc.blocchi['PORTA-80'] = { nome: 'PORTA-80', base: [0, 0], oggetti: [{ tipo: 'linea', lucido: 'l1', da: [0, 0], a: [0.8, 0] }, { tipo: 'arco', lucido: 'l1', centro: [0, 0], raggio: 0.8, da: 0, a: 90 }], descrizione: '', categoria: '' };
  doc.oggetti = [
    { id: 'o20', tipo: 'linea', lucido: 'l2', da: [0, 0], a: [4.4, 0] },
    { id: 'o21', tipo: 'polilinea', lucido: 'l2', punti: [[0, 0], [0, 3], [4.4, 3], [4.4, 0]], chiusa: true, colore: 'rosso', penna: 0.7 },
    { id: 'o22', tipo: 'cerchio', lucido: 'l4', centro: [2, 1.5], raggio: 0.5, tipoLinea: 'tratto-punto' },
    { id: 'o23', tipo: 'arco', lucido: 'l4', centro: [1, 1], raggio: 0.8, da: 30, a: 120, colore: '#aa5500' },
    { id: 'o24', tipo: 'testo', lucido: 'l8', pos: [1, 2], testo: 'Camera 2 - 13,20 m² è già', altezza: 0.2, angolo: 0, all: 'centro' },
    { id: 'o25', tipo: 'testo', lucido: 'l8', pos: [3, 2], testo: 'Nord', altezza: 0.15, angolo: 90, all: 'sx' },
    { id: 'o26', tipo: 'testo', lucido: 'l8', pos: [4, 2.5], testo: 'a destra', altezza: 0.15, angolo: 0, all: 'dx' },
    { id: 'o27', tipo: 'inserimento', lucido: 'l4', blocco: 'PORTA-80', pos: [1.2, 0], angolo: 90, scala: 1 },
    { id: 'o28', tipo: 'inserimento', lucido: 'l4', blocco: 'PORTA-80', pos: [3, 3], angolo: 180, scala: 1.25 },
    { id: 'o29', tipo: 'quota', lucido: 'l5', da: [0, 0], a: [4.4, 0], linea: [2, -0.6], modo: 'orizzontale', altezza: 0.18, testo: '' },
    { id: 'o30', tipo: 'quota', lucido: 'l5', da: [0, 0], a: [0, 3], linea: [-0.6, 1], modo: 'verticale', altezza: 0.18, testo: '3,00 netti' },
    { id: 'o31', tipo: 'quota', lucido: 'l5', da: [0, 0], a: [4.4, 3], linea: [2, 2], modo: 'allineata', altezza: 0.18, testo: '' },
    { id: 'o32', tipo: 'tratteggio', lucido: 'l2', contorno: [[0, 0], [0.3, 0], [0.3, 3], [0, 3]], motivo: 'linee', passo: 0.05, angolo: 45 },
    { id: 'o33', tipo: 'tratteggio', lucido: 'l2', contorno: [[5, 0], [6, 0], [6, 1]], motivo: 'pieno', passo: 0.1, angolo: 0 },
    { id: 'o34', tipo: 'tratteggio', lucido: 'l2', contorno: [[5, 2], [6, 2], [6, 3], [5, 3]], motivo: 'incrociato', passo: 0.1, angolo: 30 }
  ];
  return m('docControlla')(doc);
}
const confronta = (prima, dopo, perche) => assert.deepEqual(tondo(semplice(dopo.oggetti)).map(senzaId).map(ordinato), tondo(semplice(prima.oggetti)).map(senzaId).map(ordinato), perche);

// ---------- DXF: pezzi ----------

test('colori, tipi di linea e penne fra i nomi di AutoCAD e quelli dell\'app', () => {
  const m = ambiente(), aci = m('dxfAciRgb'), colore = m('dxfColore');
  assert.deepEqual(semplice([aci(1), aci(7), aci(11), aci(30), aci(140), aci(250), aci(255)]), [[255, 0, 0], [255, 255, 255], [255, 128, 128], [255, 128, 0], [0, 191, 255], [51, 51, 51], [255, 255, 255]]);
  for (const nome of m('INCHIOSTRI')) assert.equal(colore(m('dxfAci')(nome)), nome, nome + ' va e torna');
  assert.equal(colore(256), null, 'come il lucido'); assert.equal(colore(0), null, 'come il blocco');
  assert.equal(colore(NaN, 0x3366cc), '#3366cc'); assert.equal(colore(NaN, 0), 'nero', 'il nero vero è l\'inchiostro di base');
  assert.equal(colore(-5), 'blu', 'un numero negativo è un lucido spento: il colore resta');
  assert.equal(m('dxfAci')(colore(42)), 42, 'un colore della tavolozza torna al suo numero');
  const tl = m('dxfTipoLinea');
  assert.deepEqual([tl('Continuous'), tl('HIDDEN2'), tl('DASHED'), tl('DOT'), tl('CENTER'), tl('ACAD_ISO10W100'), tl('ByLayer'), tl('BATTING')], ['continua', 'tratteggiata', 'tratteggiata', 'puntinata', 'tratto-punto', 'tratto-punto', null, undefined]);
  assert.deepEqual([m('dxfPenna')(50), m('dxfPenna')(30), m('dxfPenna')(0), m('dxfPenna')(-1), m('dxfPenna')(211), m('dxfPenna')(5), m('dxfPenna')(9)], [0.5, 0.25, 0.05, null, 1, 0.05, 0.09]);
});

test('testi: segni speciali, codici di formato dei testi lunghi, caratteri fuori dalla tabella', () => {
  const m = ambiente();
  assert.equal(m('dxfScritta')('%%c 20 \\U+00E8 45%%d %%p0,5'), '⌀ 20 è 45° ±0,5');
  assert.deepEqual(semplice(m('dxfRighe')('{\\fArial|b1;Soggiorno}\\P\\H0.8x;21,50 m\\U+00B2\\P\\A1;1\\S1/2;')), ['Soggiorno', '21,50 m²', '11/2']);
  // un DXF vecchio è scritto nella tabella di Windows, uno nuovo in UTF-8: si leggono tutti e due
  const righe = t => '  0\r\nSECTION\r\n  2\r\nENTITIES\r\n  0\r\nTEXT\r\n  8\r\n0\r\n 10\r\n0\r\n 20\r\n0\r\n 40\r\n1\r\n  1\r\n' + t + '\r\n  0\r\nENDSEC\r\n  0\r\nEOF\r\n';
  const windows = Buffer.from(righe('perch\xe9 no'), 'latin1'), utf8 = Buffer.from(righe('perché no'), 'utf8');
  assert.equal(m('dxfLeggi')(new Uint8Array(windows)).doc.oggetti[0].testo, 'perché no');
  assert.equal(m('dxfLeggi')(new Uint8Array(utf8)).doc.oggetti[0].testo, 'perché no');
  assert.equal(m('dxfLeggi')(utf8.buffer.slice(utf8.byteOffset, utf8.byteOffset + utf8.length)).doc.oggetti[0].testo, 'perché no', 'anche da un ArrayBuffer');
});

// ---------- DXF: lettura dei file di esempio ----------

test('stanza-r12.dxf: R12 senza unità; polilinea con arco, blocco, testi allineati, lucidi; ciò che non si legge si conta', () => {
  const m = ambiente(), letto = m('dxfLeggi')(new Uint8Array(esempio('stanza-r12.dxf'))), doc = m('docControlla')({ ...letto.doc }), o = semplice(doc.oggetti);
  assert.deepEqual(semplice(letto.avvisi), [
    'File DXF di AutoCAD R12: 9 oggetti letti, 4 lucidi, 1 blocco.',
    'Il file non dichiara le unità: lette come metri. Se le misure non tornano, importalo di nuovo scegliendo centimetri o millimetri.',
    'Il disegno misura 440,00 x 350,00 m.',
    '4 oggetti non letti: 2 POINT, 1 INSERT senza blocco, 1 3DFACE.']);
  assert.deepEqual(semplice(letto.rapporto.nonLetti), { POINT: 2, 'INSERT senza blocco': 1, '3DFACE': 1 });
  // i lucidi: colore, tipo di linea, bloccato, spento
  assert.deepEqual(semplice(doc.lucidi).map(l => [l.nome, l.colore, l.tipoLinea, l.visibile, l.bloccato]), [['0', 'nero', 'continua', true, false], ['MURI', 'rosso', 'continua', true, false], ['ARREDI', 'verde', 'tratteggiata', true, true], ['NASCOSTO', 'blu', 'continua', false, false]]);
  assert.equal(doc.lucidi.find(l => l.id === doc.corrente).nome, 'MURI', 'il lucido corrente del file');
  // con le unità giuste la stanza misura 4,40 x 3,00 m
  const cm = m('docControlla')({ ...m('dxfLeggi')(new Uint8Array(esempio('stanza-r12.dxf')), { unita: 'cm' }).doc }), c = semplice(cm.oggetti);
  assert.match(m('dxfLeggi')(new Uint8Array(esempio('stanza-r12.dxf')), { unita: 'cm' }).avvisi[1], /^Unità scelte da te: centimetri, misure convertite in metri\.$/);
  // la polilinea chiusa con un arco resta un oggetto solo: il terzo lato è un quarto di giro (raggio 0,50)
  assert.deepEqual(tondo(senzaId(c[0])), { tipo: 'polilinea', lucido: 'l2', punti: [[0, 0], [4.4, 0], [4.4, 2.5], [3.9, 3], [0, 3]], archi: [0, 0, 0.414214, 0, 0], chiusa: true });
  assert.deepEqual(tondo(c.find(x => x.tipo === 'cerchio')), { id: c.find(x => x.tipo === 'cerchio').id, tipo: 'cerchio', lucido: 'l3', centro: [1, 1.5], raggio: 0.45 });
  // l'arco porta colore e tipo di linea suoi
  const arco = c.find(x => x.tipo === 'arco' && x.lucido === 'l3');
  assert.deepEqual([arco.colore, arco.tipoLinea, arco.da, arco.a], ['giallo', 'tratteggiata', 45, 180]);
  // i testi: il segno speciale, e quello centrato prende il punto di allineamento
  const testi = c.filter(x => x.tipo === 'testo');
  assert.deepEqual(tondo(testi.map(senzaId)), [{ tipo: 'testo', lucido: 'l1', pos: [0.2, 2.7], testo: 'CAMERA 13,20 m²', altezza: 0.15, angolo: 0, all: 'sx' }, { tipo: 'testo', lucido: 'l1', pos: [3.2, 1.5], testo: 'Bagno', altezza: 0.12, angolo: 90, all: 'centro' }]);
  // il blocco inserito dritto resta un blocco, e anche quello specchiato (scala X negativa): si disegna ribaltato
  assert.deepEqual(tondo(c.filter(x => x.tipo === 'inserimento').map(senzaId)), [{ tipo: 'inserimento', lucido: 'l2', blocco: 'PORTA', pos: [1.2, 0], angolo: 90, scala: 1 }, { tipo: 'inserimento', lucido: 'l2', blocco: 'PORTA', pos: [3, 0], angolo: 0, scala: 1, specchio: true }]);
  assert.deepEqual(tondo(semplice(cm.blocchi.PORTA.oggetti)), [{ tipo: 'linea', lucido: 'l1', da: [0, 0], a: [0.8, 0] }, { tipo: 'arco', lucido: 'l1', centro: [0, 0], raggio: 0.8, da: 0, a: 90 }]);
  assert.deepEqual(tondo(semplice(m('oggettoPrimitive')(cm, cm.oggetti.find(x => x.specchio)))), [{ p: 'linea', punti: [[3, 0], [2.2, 0]] }, { p: 'arco', c: [3, 0], r: 0.8, da: 90, a: 180 }]);
  assert.equal(o.length, 9);
});

test('dettagli-2010.dxf con i tipi quota e tratteggio: millimetri in metri, testi lunghi, quote, tratteggi, curve, colore vero, xref', () => {
  const m = conTipi(ambiente()), letto = m('dxfLeggi')(new Uint8Array(esempio('dettagli-2010.dxf'))), doc = m('docControlla')({ ...letto.doc }), o = tondo(semplice(doc.oggetti));
  assert.deepEqual(semplice(letto.avvisi), [
    'File DXF di AutoCAD 2010: 17 oggetti letti, 5 lucidi, 1 blocco.',
    'Unità del file: millimetri, misure convertite in metri.',
    'Il disegno misura 7,60 x 5,29 m.',
    '3 oggetti non letti: 2 MULTILEADER, 1 IMAGE.',
    '2 curve (ellissi o spline) lette come polilinee approssimate.',
    '1 blocco con scale diverse sui due assi: letto come oggetti sciolti.',
    '1 oggetto dello spazio carta non letto: si legge solo il modello.',
    '1 riferimento esterno (xref) non caricato: RILIEVO. Vanno collegati di nuovo come sottofondi.',
    'Tipi di linea non riconosciuti, letti come continua: BATTING.']);
  // lucidi: penna dal peso di linea, colore vero, lucido congelato spento
  assert.deepEqual(semplice(doc.lucidi).map(l => [l.nome, l.colore, l.tipoLinea, l.penna, l.visibile]), [['0', 'nero', 'continua', 0.25, true], ['A-MURI', 'nero', 'continua', 0.5, true], ['A-QUOTE', 'acqua', 'continua', 0.18, true], ['A-COLORE', '#3366cc', 'tratteggiata', 0.35, true], ['A-STRANO', 'magenta', 'continua', 0.25, false]]);
  // polilinea con un mezzo cerchio in senso orario (bulge -1): un oggetto solo
  assert.deepEqual(senzaId(o[0]), { tipo: 'polilinea', lucido: 'l2', punti: [[0, 0], [4.4, 0], [4.4, 3], [0, 3]], archi: [0, -1, 0, 0], chiusa: false });
  assert.deepEqual(senzaId(o[1]), { tipo: 'polilinea', lucido: 'l2', colore: '#ff00ff', penna: 0.7, punti: [[6, 0], [7, 0], [7, 1]], chiusa: true }, 'colore vero e penna dell\'oggetto');
  // testo lungo: due righe, la seconda più in basso di 5/3 dell'altezza; attacco in alto a sinistra
  assert.deepEqual(o.slice(2, 5).map(senzaId), [
    { tipo: 'testo', lucido: 'l4', pos: [1, 2.3], testo: 'Soggiorno', altezza: 0.2, angolo: 0, all: 'sx' },
    { tipo: 'testo', lucido: 'l4', pos: [1, 1.966667], testo: '21,50 m² °', altezza: 0.2, angolo: 0, all: 'sx' },
    { tipo: 'testo', lucido: 'l4', pos: [1, 1], testo: 'È qui: 45°', altezza: 0.15, angolo: 30, all: 'sx' }]);
  // quote: orizzontale e verticale restano quote, con l'altezza del testo presa dal loro disegno; quella di raggio è una quota di raggio
  assert.deepEqual(o.filter(x => x.tipo === 'quota').map(senzaId), [
    { tipo: 'quota', lucido: 'l3', da: [0, 0], a: [4.4, 0], linea: [4.4, -0.6], modo: 'orizzontale', altezza: 0.18, testo: '' },
    { tipo: 'quota', lucido: 'l3', da: [0, 0], a: [0, 3], linea: [-0.6, 3], modo: 'verticale', altezza: 0.18, testo: '3000,00 netti' }]);
  // il centro è in 500;500 e il punto sul cerchio in 0;0: il raggio è 0,50 per radice di due (il disegno scritto nel file diceva 500)
  const raggio = o.find(x => x.tipo === 'quota-raggiale'); assert.deepEqual([raggio.centro, raggio.raggio, raggio.diametro, raggio.lucido, raggio.testo], [[0.5, 0.5], 0.707107, false, 'l3', '']);
  // tratteggi: pieno, e a linee a 45 gradi con passo 0,10 con la sua isola
  assert.deepEqual(o.filter(x => x.tipo === 'tratteggio').map(senzaId), [
    { tipo: 'tratteggio', lucido: 'l2', contorno: [[0, 0], [0.3, 0], [0.3, 3], [0, 3]], motivo: 'pieno', passo: 0.1, angolo: 0 },
    { tipo: 'tratteggio', lucido: 'l2', contorno: [[5, 0], [6, 0], [6, 1], [5, 1]], isole: [{ punti: [[5.3, 0.3], [5.7, 0.3], [5.5, 0.7]] }], motivo: 'linee', passo: 0.1, angolo: 45 }]);
  // ellisse e spline: polilinee che passano dove devono
  const ellisse = o.find(x => x.tipo === 'polilinea' && x.chiusa && x.punti.length > 40), spline = o.find(x => x.tipo === 'polilinea' && !x.chiusa && x.punti.length > 20);
  assert.ok(ellisse.punti.every(p => Math.abs(((p[0] - 2) / 0.8) ** 2 + ((p[1] - 1.5) / 0.4) ** 2 - 1) < 1e-4), 'i punti stanno sull\'ellisse');
  assert.deepEqual([spline.punti[0], spline.punti[spline.punti.length - 1]], [[0, 4], [3, 4]], 'la spline parte e arriva sui punti di controllo estremi');
  vicino(spline.punti[Math.floor(spline.punti.length / 2)][1], 4, 'a metà la curva di Bézier passa a quota 4');
  // blocchi: quello dritto resta un blocco, quello con scale diverse diventa una polilinea larga 0,80 e alta 0,20
  assert.deepEqual(o.filter(x => x.tipo === 'inserimento').map(senzaId), [{ tipo: 'inserimento', lucido: 'l2', blocco: 'SEDIA', pos: [3, 1], angolo: 45, scala: 1 }]);
  assert.ok(o.some(x => x.tipo === 'polilinea' && JSON.stringify(x.punti) === JSON.stringify([[3.1, 1.9], [3.9, 1.9], [3.9, 2.1], [3.1, 2.1]])), 'blocco con scale 2 e 0,5');
  assert.deepEqual(Object.keys(doc.blocchi), ['SEDIA'], 'i blocchi delle quote e il riferimento esterno non entrano fra i blocchi');
  // un cerchio disegnato "da sotto" (asse Z rovesciato) ha la X ribaltata
  assert.deepEqual(senzaId(o.find(x => x.tipo === 'cerchio')), { tipo: 'cerchio', lucido: 'l2', centro: [1, 0.5], raggio: 0.25 });
  assert.deepEqual(senzaId(o[o.length - 1]), { tipo: 'polilinea', lucido: 'l3', punti: [[0.1, 0.1], [0.4, 0.4], [0.9, 0.4]], chiusa: false }, 'la linea di richiamo');
});

test('senza i tipi quota e tratteggio nulla si rompe: quote come disegno, tratteggi come contorni, e l\'avviso lo dice', () => {
  const m = senzaDisegno(), letto = m('dxfLeggi')(new Uint8Array(esempio('dettagli-2010.dxf'))), doc = m('docControlla')({ ...letto.doc });
  assert.equal(doc.oggetti.some(o => o.tipo === 'quota' || o.tipo === 'tratteggio'), false);
  assert.ok(letto.avvisi.includes('3 quote lette come disegno (linee e testo): non si aggiornano da sole.'));
  assert.ok(letto.avvisi.includes('2 tratteggi letti come solo contorno.'));
  assert.ok(doc.oggetti.some(o => o.tipo === 'testo' && o.testo === '4400'), 'il testo della quota com\'era nel file');
  // e un disegno che porta quote e tratteggi si scrive lo stesso: restano nel file come DIMENSION e HATCH
  const con = ambiente(), pieno = disegnoDiProva(con), scritto = m('dxfScrivi')(m('docControlla')(semplice(pieno)));
  assert.deepEqual(semplice(scritto.avvisi), []);
  assert.equal((scritto.testo.match(/\r\nDIMENSION\r\n/g) || []).length, 3);
  assert.equal((scritto.testo.match(/\r\nHATCH\r\n/g) || []).length, 3);
});

// ---------- DXF: scrittura, andata e ritorno ----------

test('andata e ritorno: ciò che si scrive in DXF si rilegge uguale, oggetto per oggetto, con lucidi e blocchi', () => {
  const m = conTipi(ambiente()), doc = disegnoDiProva(m), scritto = m('dxfScrivi')(doc), dietro = m('dxfLeggi')(scritto.testo), riletto = m('docControlla')({ ...dietro.doc });
  assert.deepEqual(semplice(scritto.avvisi), []);
  confronta(doc, riletto, 'gli oggetti');
  assert.deepEqual(tondo(semplice(riletto.lucidi)).map(ordinato), tondo(semplice(doc.lucidi)).map(ordinato), 'i lucidi: nome, colore, tipo di linea, penna, visibile, bloccato');
  assert.deepEqual(tondo(soloDisegno(riletto.blocchi)), tondo(soloDisegno(doc.blocchi)), 'i blocchi');
  assert.equal(riletto.corrente, doc.corrente);
  assert.deepEqual(semplice(dietro.avvisi), ['File DXF di AutoCAD 2004: 15 oggetti letti, 9 lucidi, 1 blocco.', 'Unità del file: metri.', 'Il disegno misura 6,60 x 3,60 m.']);
  // il file ha ciò che AutoCAD pretende: versione, unità in metri, sezioni e tabelle, maniglie uniche, e solo caratteri semplici
  const t = scritto.testo;
  for (const pezzo of ['$ACADVER\r\n  1\r\nAC1018', '$INSUNITS\r\n 70\r\n6', '$HANDSEED', 'CLASSES', 'VPORT', 'LTYPE', 'LAYER', 'STYLE', 'APPID', 'DIMSTYLE', 'BLOCK_RECORD', '*Model_Space', '*Paper_Space', 'AcDbPolyline', 'ACAD_GROUP', 'EOF']) assert.ok(t.includes(pezzo), 'manca ' + pezzo);
  assert.equal(/[^\x00-\x7f]/.test(t), false, 'solo caratteri semplici');
  assert.ok(t.includes('Camera 2 - 13,20 m\\U+00B2 \\U+00E8 gi\\U+00E0'));
  const coppie = semplice(m('dxfCoppie')(t)), doveSeme = coppie.findIndex(c => c[1] === '$HANDSEED') + 1, seme = parseInt(coppie[doveSeme][1], 16);
  const maniglie = coppie.filter((c, i) => (c[0] === 5 || c[0] === 105) && i !== doveSeme).map(c => c[1]);
  assert.equal(new Set(maniglie).size, maniglie.length, 'nessuna maniglia doppia');
  assert.ok(maniglie.length > 40 && maniglie.every(h => parseInt(h, 16) < seme), 'il seme delle maniglie sta oltre tutte quelle usate');
  // il formato 2000, per il DWG: stessi oggetti, senza colori veri
  const vecchio = m('dxfScrivi')(doc, { versione: 'AC1015' }).testo;
  assert.ok(vecchio.includes('AC1015')); assert.equal(/\r\n420\r\n/.test(vecchio), false); assert.equal(/\r\n420\r\n/.test(t), true);
  // un secondo giro non cambia più nulla
  assert.equal(m('dxfScrivi')(riletto).testo, t, 'scrivere ciò che si è riletto dà lo stesso file');
});

test('oggetti di altri moduli: un tipo che l\'app sa disegnare esce come linee e archi, uno sconosciuto si conta e resta nel disegno', () => {
  const m = ambiente();
  m('tipoOggetto')({ nome: 'muro', titolo: 'Muro', campi: { da: { tipo: 'punto' }, a: { tipo: 'punto' }, spessore: { tipo: 'lunghezza', predefinito: 0.3 } },
    primitive: o => [{ p: 'linea', chiusa: true, punti: [o.da, o.a, [o.a[0], o.a[1] + o.spessore], [o.da[0], o.da[1] + o.spessore]] }, { p: 'arco', c: o.da, r: 0.1, da: 0, a: 90 }, { p: 'testo', pos: o.da, testo: 'M1', h: 0.1 },
      { p: 'linea', chiusa: true, riempi: 'campitura', tipoLinea: 'nessuna', punti: [o.da, o.a, [o.a[0], o.a[1] + o.spessore]] }] });   // la campitura senza tratto, come quella dei muri: non deve lasciare un contorno
  const doc = m('docNuovo')('Altri');
  doc.oggetti = [{ id: 'o20', tipo: 'muro', lucido: 'l2', da: [0, 0], a: [4, 0], spessore: 0.3 }, { id: 'o21', tipo: 'ignoto', lucido: 'l9', punti: [[0, 0], [1, 1]], nota: 'da rivedere' }];
  const pronto = m('docControlla')(doc), prima = JSON.stringify(pronto), scritto = m('dxfScrivi')(pronto);
  assert.deepEqual(semplice(scritto.avvisi), ['1 oggetto non scritto: 1 ignoto.']);
  assert.equal(JSON.stringify(pronto), prima, 'scrivere non cambia il disegno');
  assert.deepEqual(perTipo(semplice(m('dxfLeggi')(scritto.testo).doc.oggetti)), { polilinea: 1, arco: 1, testo: 1 });
  const svg = m('espSvg')(pronto).svg;
  assert.equal((svg.match(/<polygon /g) || []).length, 2); assert.equal((svg.match(/stroke="none" *\/>|fill-opacity="0.12" stroke="none"/g) || []).length, 1, 'nell\'SVG la campitura c\'è, senza tratto');
});

test('lo strato dei formati: un .dxf si apre come disegno nuovo e si scrive; un file che non è un DXF lo dice', async () => {
  const m = ambiente(), letto = await m('formatoLeggi')('Stanza R12.DXF', new Uint8Array(esempio('stanza-r12.dxf')).buffer);
  assert.deepEqual([letto.formato, letto.copia, letto.doc.nome, letto.doc.oggetti.length, letto.avvisi.length], ['dxf', false, 'Stanza R12', 9, 4]);
  assert.match(letto.doc.id, /^d/);
  assert.ok(m('estensioniLeggibili')().includes('.dxf') && m('estensioniLeggibili')().includes('.dwg'));
  assert.ok(m('formatiScrivibili')().some(c => c.nome === 'dxf') && m('formatiScrivibili')().some(c => c.nome === 'dwg'));
  const scritto = await m('formatoScrivi')('dxf', letto.doc);
  assert.deepEqual([scritto.nomeFile, scritto.mime], ['Stanza R12.dxf', 'application/dxf']);
  assert.equal((await m('formatoLeggi')('x.dxf', scritto.contenuto)).doc.oggetti.length, 9);
  await assert.rejects(m('formatoLeggi')('x.dxf', 'questo non è un disegno'), e => e.utente && /non si legge come DXF/.test(e.message));
  await assert.rejects(m('formatoLeggi')('x.dxf', new Uint8Array(Buffer.from('AutoCAD Binary DXF\r\n\x1a\0'))), e => e.utente && /DXF binario/.test(e.message));
});

// ---------- DWG con LibreDWG ----------
const require = createRequire(import.meta.url);
const libreria = path.join(RADICE, 'lib', 'libredwg');
let moduloDwg = null;
async function conDwg(m) {
  moduloDwg = moduloDwg || await require(path.join(libreria, 'libredwg.js'))({ print() {}, printErr() {} });
  const { dwgConverti } = require(path.join(libreria, 'dwg-lavoratore.js'));
  m('dwgUsa')((fai, dati) => dwgConverti(moduloDwg, fai, dati));
  return m;
}

test('la libreria sta in lib/libredwg con la sua licenza, e non entra nella pagina', () => {
  for (const f of ['libredwg.js', 'libredwg.wasm', 'dwg-lavoratore.js', 'COPYING', 'LEGGIMI.md']) assert.ok(fs.existsSync(path.join(libreria, f)), f);
  assert.match(fs.readFileSync(path.join(libreria, 'COPYING'), 'utf8'), /GNU GENERAL PUBLIC LICENSE\s+Version 3/);
  assert.equal(fs.readFileSync(path.join(RADICE, 'index.html'), 'utf8').includes('lucido_dwg_dxf'), false);
  for (const f of ['compila.sh', 'lucido_dwg.c', 'correzioni.patch']) assert.ok(fs.existsSync(path.join(RADICE, 'strumenti', 'libredwg', f)), f);
});

test('DWG: si scrive in formato 2000, si rilegge uguale, e lo si dice; il convertitore lavora sempre in copia', async () => {
  const m = await conDwg(conTipi(ambiente())), doc = disegnoDiProva(m), scritto = await m('dwgScrivi')(doc);
  assert.equal(Buffer.from(scritto.dati.slice(0, 6)).toString('latin1'), 'AC1015', 'la firma di un DWG 2000');
  assert.deepEqual(semplice(scritto.avvisi), ['DWG in formato 2000; verifica il file in AutoCAD prima di consegnarlo.', 'I colori fuori dalla tavolozza di AutoCAD diventano il più vicino dei suoi 255: il formato 2000 non ne ha altri.']);
  assert.deepEqual(semplice(scritto.rapporto.mancano), {}, 'riletto il file, ci sono tutti gli oggetti');
  assert.deepEqual(semplice(scritto.rapporto.riletti), semplice(scritto.rapporto.scritti));
  const letto = await m('dwgLeggi')(scritto.dati), riletto = m('docControlla')({ ...letto.doc });
  assert.deepEqual(semplice(letto.avvisi), ['File DWG di AutoCAD 2000: 15 oggetti letti, 9 lucidi, 1 blocco.',
    'Letto con LibreDWG 0.13.3: la conversione può perdere qualcosa. Lavori su una copia, il file originale resta com\'è.', 'Unità del file: metri.', 'Il disegno misura 6,60 x 3,60 m.']);
  // tutto uguale, tranne i colori veri, che il formato 2000 non ha: diventano il più vicino della tavolozza
  const atteso = semplice(doc);
  atteso.oggetti[3].colore = riletto.oggetti[3].colore; atteso.lucidi[3].colore = riletto.lucidi[3].colore;
  assert.match(riletto.oggetti[3].colore, /^#[0-9a-f]{6}$/); assert.notEqual(riletto.oggetti[3].colore, doc.oggetti[3].colore);
  confronta(atteso, riletto, 'gli oggetti passati dal DWG');
  assert.deepEqual(tondo(semplice(riletto.lucidi)).map(ordinato), tondo(atteso.lucidi).map(ordinato), 'i lucidi passati dal DWG');
  assert.deepEqual(tondo(soloDisegno(riletto.blocchi)), tondo(soloDisegno(atteso.blocchi)));
  // attraverso lo strato dei formati: in copia, con un id nuovo, e con gli avvisi
  const daFile = await m('formatoLeggi')('Pianta.dwg', scritto.dati.buffer.slice(scritto.dati.byteOffset, scritto.dati.byteOffset + scritto.dati.byteLength));
  assert.deepEqual([daFile.formato, daFile.copia, daFile.doc.nome, daFile.doc.oggetti.length], ['dwg', true, 'Pianta', 15]);
  assert.notEqual(daFile.doc.id, doc.id);
  const fuori = await m('formatoScrivi')('dwg', daFile.doc);
  assert.deepEqual([fuori.nomeFile, fuori.mime, Buffer.from(fuori.contenuto.slice(0, 6)).toString('latin1')], ['Pianta.dwg', 'application/acad', 'AC1015']);
});

test('DWG: angoli, raggi e diametri passano come quote', async () => {
  const m = await conDwg(conTipi(ambiente())), doc = m('docNuovo')('Quote'), comune = { lucido: 'l1', altezza: 0.15, testo: '' };
  doc.oggetti = [{ id: 'o20', tipo: 'quota-angolare', vertice: [0, 0], da: [4, 0], a: [0, 3], linea: [1, 1], ...comune }, { id: 'o21', tipo: 'quota-raggiale', centro: [3, 4], raggio: 2.5, linea: [7, 7], diametro: false, ...comune }, { id: 'o22', tipo: 'quota-raggiale', centro: [3, 4], raggio: 2.5, linea: [0, 0], diametro: true, ...comune }];
  const scritto = await m('dwgScrivi')(m('docControlla')(doc)), letto = (await m('dwgLeggi')(scritto.dati)).doc.oggetti;
  assert.deepEqual(semplice(scritto.rapporto.mancano), {});
  assert.deepEqual(tondo(semplice(letto)).map(o => [o.tipo, o.vertice || o.centro, o.da || o.raggio, o.a || o.diametro, o.linea]), [['quota-angolare', [0, 0], [4, 0], [0, 3], [1, 1]], ['quota-raggiale', [3, 4], 2.5, false, [7, 7]], ['quota-raggiale', [3, 4], 2.5, true, [0, 0]]]);
});

test('DWG: il testo di una quota stretta o spostata a mano torna dov\'era', async () => {
  const m = await conDwg(conTipi(ambiente())), doc = m('docNuovo')('Quote'), q = (id, da, a, altro) => ({ id, tipo: 'quota', lucido: 'l1', da: [da, 0], a: [a, 0], linea: [0, 1], modo: 'allineata', altezza: 0.15, testo: '', ...altro });
  doc.oggetti = [q('o20', 0, 0.3, { lato: -1, riga: 0 }), q('o21', 0.3, 0.4, { lato: 1 }), q('o22', 0.4, 3.4, {}), q('o23', 5, 8, { testoIn: [7, 2] })];
  const pronto = m('docControlla')(doc), letto = (await m('dwgLeggi')((await m('dwgScrivi')(pronto)).dati)).doc, centri = d => tondo(d.oggetti.map(o => m('disTestoCentro')(o, d).map(v => Math.round(v * 1e4) / 1e4)));
  assert.deepEqual(centri(letto), centri(pronto));
  assert.deepEqual(tondo(semplice(letto.oggetti)).map(o => [o.lato, o.riga, o.testoIn]), [[-1, 0, undefined], [1, undefined, undefined], [undefined, undefined, undefined], [undefined, undefined, [7, 2]]]);
});

test('DWG: un file che non lo è, un file rovinato e un convertitore che non si carica danno un messaggio chiaro', async () => {
  const m = await conDwg(ambiente());
  await assert.rejects(m('dwgLeggi')(new Uint8Array(Buffer.from('non sono un disegno'))), e => e.utente && e.message === 'Questo file non è un DWG');
  const rovinato = new Uint8Array(4000); rovinato.set(Buffer.from('AC1027'));
  await assert.rejects(m('dwgLeggi')(rovinato), e => e.utente && /^LibreDWG non è riuscita a leggere questo DWG di AutoCAD 2013\./.test(e.message));
  await assert.rejects(m('formatoLeggi')('x.dwg', rovinato.buffer), e => e.utente && /LibreDWG non è riuscita/.test(e.message), 'lo stesso messaggio arriva a chi apre il file');
  // dopo un file rovinato il convertitore lavora ancora
  const doc = m('docNuovo')('Dopo'); doc.oggetti = [{ id: 'o20', tipo: 'linea', lucido: 'l1', da: [0, 0], a: [1, 1] }];
  assert.equal((await m('dwgLeggi')((await m('dwgScrivi')(m('docControlla')(doc))).dati)).doc.oggetti.length, 1);
  // senza browser e senza motore: lo dice
  m('dwgUsa')(null);
  await assert.rejects(m('dwgLeggi')(new Uint8Array(Buffer.from('AC1015' + ' '.repeat(100)))), e => e.utente && /serve un browser/.test(e.message));
  m('dwgUsa')(() => ({ ok: false, guasto: 'carico' }));
  await assert.rejects(m('dwgLeggi')(new Uint8Array(Buffer.from('AC1015' + ' '.repeat(100)))), e => e.utente && e.codice === 'rete' && /non si è caricato/.test(e.message));
});

test('nomi con accenti e spazi, testi con segni strani, disegni grandi: DXF e DWG reggono', async () => {
  const m = await conDwg(ambiente()), doc = m('docNuovo')('Strani');
  doc.lucidi.push({ id: 'l10', nome: 'Piano terra - muri', colore: 'rosso', tipoLinea: 'puntinata', penna: 0.35, visibile: true, bloccato: false }, { id: 'l11', nome: 'Città quote', colore: 'verde', tipoLinea: 'continua', penna: 0.35, visibile: true, bloccato: false });
  doc.blocchi['Porta 80 sx'] = { nome: 'Porta 80 sx', base: [0.1, 0.2], oggetti: [{ tipo: 'linea', lucido: 'l1', da: [0, 0], a: [0.8, 0] }, { tipo: 'testo', lucido: 'l1', pos: [0, 0], testo: 'P1 "sx"', altezza: 0.1, angolo: 0, all: 'sx' }], descrizione: '', categoria: '' };
  doc.blocchi.Fuori = { nome: 'Fuori', base: [0, 0], oggetti: [{ tipo: 'inserimento', lucido: 'l1', blocco: 'Porta 80 sx', pos: [1, 1], angolo: 30, scala: 2 }], descrizione: '', categoria: '' };
  doc.oggetti = [
    { id: 'o30', tipo: 'inserimento', lucido: 'l10', blocco: 'Porta 80 sx', pos: [1, 1], angolo: 0, scala: 1 },
    { id: 'o31', tipo: 'inserimento', lucido: 'l11', blocco: 'Fuori', pos: [3, 1], angolo: 45, scala: 0.5 },
    { id: 'o32', tipo: 'testo', lucido: 'l11', pos: [0, 0], testo: '100% "virgolette" <tag> & \\ fine; perché no', altezza: 0.2, angolo: 0, all: 'sx' },
    ...Array.from({ length: 20000 }, (_, i) => ({ id: 'o' + (100 + i), tipo: 'linea', lucido: 'l1', da: [i * 0.01, 0], a: [i * 0.01, 1 + (i % 7) * 0.1] }))];
  const pronto = m('docControlla')(doc), dxf = m('dxfScrivi')(pronto), daDxf = m('docControlla')({ ...m('dxfLeggi')(dxf.testo).doc });
  confronta(pronto, daDxf, 'DXF: ventimila oggetti vanno e tornano');
  assert.deepEqual([semplice(daDxf.lucidi).slice(-2).map(l => l.nome), Object.keys(daDxf.blocchi)], [['Piano terra - muri', 'Città quote'], ['Porta 80 sx', 'Fuori']]);
  const inizio = Date.now(), dwg = await m('dwgScrivi')(pronto), daDwg = m('docControlla')({ ...(await m('dwgLeggi')(dwg.dati)).doc });
  assert.ok(Date.now() - inizio < 30000, 'il DWG di ventimila oggetti si scrive e si rilegge in tempi ragionevoli: ' + (Date.now() - inizio) + ' ms');
  assert.deepEqual(semplice(dwg.rapporto.mancano), {});
  confronta(pronto, daDwg, 'DWG: ventimila oggetti vanno e tornano');
  assert.deepEqual([semplice(daDwg.lucidi).slice(-2).map(l => l.nome), Object.keys(daDwg.blocchi)], [['Piano terra - muri', 'Città quote'], ['Porta 80 sx', 'Fuori']]);
});

test('DWG veri di altri programmi (solo con DWG_ESEMPI=cartella): si aprono, e gli oggetti non letti sono dichiarati', { skip: !process.env.DWG_ESEMPI }, async () => {
  const m = await conDwg(conTipi(ambiente())), cartella = process.env.DWG_ESEMPI, file = fs.readdirSync(cartella).filter(f => /\.dwg$/i.test(f));
  assert.ok(file.length > 0, 'nessun DWG in ' + cartella);
  for (const f of file) {
    const letto = await m('dwgLeggi')(new Uint8Array(fs.readFileSync(path.join(cartella, f)))), doc = m('docControlla')({ ...letto.doc });
    assert.equal(doc.oggetti.length, letto.rapporto.letti, f);
    assert.match(letto.avvisi[0], /^File DWG di AutoCAD (R13|R14|2000|2004|2007|2010|2013|2018): \d+ oggett/, f);
    console.log(f + ': ' + letto.avvisi.join(' '));
  }
});

// ---------- SVG e foglio della stampa ----------

test('SVG: ogni oggetto visibile con colore, penna e tratto; la zona fa da cornice; i lucidi nascosti restano fuori', () => {
  const m = conTipi(ambiente()), doc = disegnoDiProva(m);
  const tutto = m('espSvg')(doc), zona = semplice(tutto.zona);
  assert.match(tutto.svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 [\d.]+ [\d.]+" fill="none"/);
  assert.equal(tutto.oggetti, 15);
  assert.ok(zona.x1 < -0.6 && zona.x2 > 6 && zona.y1 < -0.6 && zona.y2 > 3, 'la zona contiene tutto il disegno');
  assert.equal((tutto.svg.match(/<circle /g) || []).length, 1); assert.equal((tutto.svg.match(/<path d="M/g) || []).length, 3, 'tre archi: uno suo e due nei blocchi');
  assert.ok(tutto.svg.includes('>Camera 2 - 13,20 m² è già</text>') && tutto.svg.includes('text-anchor="middle"') && tutto.svg.includes('transform="rotate(-90 '));
  assert.ok(tutto.svg.includes('stroke-dasharray='), 'il tratto-punto del cerchio');
  assert.equal(tutto.svg.includes('stroke="#'), false, 'senza una tavolozza tutto è nel colore di chi mostra l\'immagine');
  // con una tavolozza: i nomi degli inchiostri diventano i suoi valori, i colori dei file restano
  const colorato = m('espSvg')(doc, { colori: nome => nome.startsWith('#') ? nome : 'var(--ink-' + nome + ')', fondo: 'white', largoPx: 800 });
  assert.ok(colorato.svg.includes('stroke="var(--ink-rosso)"') && colorato.svg.includes('stroke="#aa5500"') && colorato.svg.includes(' width="800"') && colorato.svg.includes('<rect '));
  // una zona scelta: le coordinate partono dal suo angolo in alto a sinistra, e ciò che sta tutto fuori non c'è
  const pezzo = m('espSvg')(doc, { zona: { x1: 4.9, y1: -0.1, x2: 6.1, y2: 1.1 } });
  assert.equal(pezzo.oggetti, 1); assert.ok(pezzo.svg.includes('viewBox="0 0 1.2 1.2"') && pezzo.svg.includes('points="0.1,1.1 1.1,1.1 1.1,0.1"'));
  // penne: in scala con il disegno valgono penna * scala / 1000 metri (0,70 mm a 1:100 = 0,07)
  assert.ok(tutto.svg.includes('stroke-width="0.07"'));
  doc.lucidi.find(l => l.nome === 'MURI').visibile = false;
  assert.equal(m('espSvg')(m('docControlla')(semplice(doc))).oggetti, 10, 'senza gli oggetti del lucido spento');
  assert.equal(m('espZona')(m('docNuovo')('Vuoto'), 'estensioni'), null, 'un disegno vuoto non ha una zona');
});

test('stampa: il foglio in millimetri veri, la scala scelta o quella che ci sta, l\'avviso se il disegno esce', () => {
  const m = conTipi(ambiente()), doc = disegnoDiProva(m), foglio = m('stampaFoglio');
  const a3 = semplice(foglio(doc, { foglio: 'A3', orientamento: 'orizzontale', scala: 100 }));
  assert.deepEqual([a3.largoMm, a3.altoMm, a3.scala, a3.dentro, a3.adatta], [420, 297, 100, true, false]);
  vicino(a3.zona.x2 - a3.zona.x1, 40, 'a 1:100 i 400 mm utili sono 40 m'); vicino(a3.zona.y2 - a3.zona.y1, 27.7);
  const adatta = semplice(foglio(doc, { foglio: 'A4', orientamento: 'verticale' }));
  assert.deepEqual([adatta.largoMm, adatta.altoMm, adatta.scala, adatta.dentro, adatta.adatta], [210, 297, 50, true, true], 'un disegno di 6,60 m su 190 mm utili sta a 1:50');
  assert.equal(semplice(foglio(doc, { foglio: 'A4', scala: 20 })).dentro, false, 'a 1:20 non sta in un A4');
  assert.deepEqual(semplice(foglio(doc, { foglio: 'A1', orientamento: 'orizzontale', scala: 200 })).largoMm, 841);
  const svg = m('stampaSvg')(doc, foglio(doc, { foglio: 'A3', orientamento: 'orizzontale', scala: 100 })).svg;
  assert.match(svg, /viewBox="0 0 420 297" width="420mm" height="297mm"/);
  assert.ok(svg.includes('stroke-width="0.7"') && svg.includes('stroke-width="0.18"'), 'le penne valgono i loro millimetri');
  // la linea lunga 4,40 m misura 44 mm sulla carta
  const linea = svg.match(/<polyline points="([\d.]+),([\d.]+) ([\d.]+),([\d.]+)"\/>/);
  vicino(Math.hypot(linea[3] - linea[1], linea[4] - linea[2]), 44);
});
