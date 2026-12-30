// Prove del NUCLEO, senza pagina e senza browser: misure e coordinate, geometria, documento, transazioni con annulla e ripeti,
// proposte, selezione, comandi nei tre modi (guidato, in un colpo, descritto), formati di file, vista.
// Chi aggiunge un comando o un tipo di oggetto prende a modello queste e usa banchetto() di carica.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { nucleo, banchetto, semplice } from './carica.mjs';

const vicino = (a, b, perche = '') => assert.ok(Math.abs(a - b) <= 1e-9, `${a} non è ${b} ${perche}`);
const puntoVicino = (p, q) => { vicino(p[0], q[0]); vicino(p[1], q[1]); };
// uguale: confronto per valore. Ciò che arriva dal nucleo nasce in un altro ambiente: array e oggetti si confrontano come dati semplici.
const uguale = (a, b, perche) => assert.deepEqual(semplice(a), semplice(b), perche);

// ---------- misure e coordinate ----------

test('misure a schermo: virgola decimale, due decimali, nessun punto delle migliaia', () => {
  const m = nucleo();
  assert.equal(m('misura')(4.4), '4,40');
  assert.equal(m('misura')(1234.5), '1234,50');
  assert.equal(m('misura')(-0.001), '0,00');
  assert.equal(m('misura')(0.125, 3), '0,125');
  assert.equal(m('coppia')([6.6, 2.6]), '6,60; 2,60');
  assert.equal(m('gradi')(45), '45,00°');
});

test('misure scritte a mano: virgola o punto come decimale, unità, mai le migliaia', () => {
  const leggi = nucleo()('leggiMisura');
  assert.equal(leggi('4,40'), 4.4);
  assert.equal(leggi('4.40'), 4.4);
  assert.equal(leggi('1.234'), 1.234, 'il punto è un decimale, non le migliaia');
  assert.equal(leggi(' -3 '), -3);
  assert.equal(leggi(',5'), 0.5);
  vicino(leggi('80cm'), 0.8); vicino(leggi('120 mm'), 0.12); assert.equal(leggi('2m'), 2);
  for (const no of ['', 'abc', '1,2,3', '1.234,5', '4;2', '@1']) assert.ok(Number.isNaN(leggi(no)), no);
});

test('coordinate: x;y, relative con @, polari con <', () => {
  const m = nucleo(), leggi = m('leggiPunto');
  uguale(semplice(leggi('4,40;2')), [4.4, 2]);
  uguale(semplice(leggi('4.40;2')), [4.4, 2]);
  uguale(semplice(leggi(' -1 ; 0,5 ')), [-1, 0.5]);
  uguale(semplice(leggi('@1,5;0', [2, 2])), [3.5, 2]);
  uguale(semplice(leggi('@1;1')), [1, 1], 'senza un punto prima, relativo vale dall\'origine');
  puntoVicino(leggi('@2<90', [1, 1]), [1, 3]);
  puntoVicino(leggi('3<0'), [3, 0]);
  puntoVicino(leggi('@1<45°', [0, 0]), [Math.SQRT1_2, Math.SQRT1_2]);
  for (const no of ['4,40', 'abc', '1;2;3', '1;', '@', '3<']) assert.equal(leggi(no, [0, 0]), null, no);
  assert.equal(m('scriviPunto')([4.4, 2]), '4,40;2,00');
  uguale(semplice(leggi(m('scriviPunto')([4.4, -2.25]))), [4.4, -2.25], 'ciò che si scrive si rilegge');
});

// ---------- geometria ----------

test('geometria: distanze, angoli, riquadri', () => {
  const m = nucleo();
  assert.equal(m('pDist')([0, 0], [3, 4]), 5);
  vicino(m('pAngolo')([0, 0], [1, 1]), 45); vicino(m('pAngolo')([0, 0], [0, -1]), 270);
  puntoVicino(m('pPolare')([1, 1], 2, 90), [1, 3]);
  assert.equal(m('segDistanza')([1, 1], [0, 0], [2, 0]), 1);
  assert.equal(m('segDistanza')([5, 0], [0, 0], [2, 0]), 3, 'oltre l\'estremo conta l\'estremo');
  const rq = m('rqDaPunti')([[3, 1], [0, 2]]);
  uguale(semplice(rq), { x1: 0, y1: 1, x2: 3, y2: 2 });
  assert.equal(m('rqContienePunto')(rq, [1, 1.5]), true);
  assert.equal(m('rqContiene')(rq, m('rqDaPunti')([[1, 1], [2, 2]])), true);
  assert.equal(m('rqSiToccano')(rq, m('rqDaPunti')([[4, 0], [5, 5]])), false);
  assert.equal(m('rqEVuoto')(m('rqVuoto')()), true);
});

test('geometria: intersezioni fra segmenti, cerchi e archi', () => {
  const m = nucleo(), incroci = m('primIncroci');
  puntoVicino(m('segIncrocio')([0, 0], [2, 2], [0, 2], [2, 0]), [1, 1]);
  assert.equal(m('segIncrocio')([0, 0], [1, 1], [3, 0], [3, 5]), null);
  puntoVicino(m('segIncrocio')([0, 0], [1, 1], [3, 0], [3, 5], true), [3, 3]);
  assert.equal(m('segIncrocio')([0, 0], [1, 0], [0, 1], [1, 1]), null, 'parallele');
  const linea = { p: 'linea', punti: [[-2, 0], [2, 0]] }, cerchio = { p: 'cerchio', c: [0, 0], r: 1 };
  uguale(semplice(incroci(linea, cerchio)).map(p => p.map(Math.round)), [[-1, 0], [1, 0]]);
  assert.equal(incroci(cerchio, linea).length, 2, 'in qualsiasi ordine');
  assert.equal(incroci(linea, { p: 'arco', c: [0, 0], r: 1, da: 90, a: 270 }).length, 1, 'l\'arco conta solo dove c\'è');
  assert.equal(incroci(cerchio, { p: 'cerchio', c: [1, 0], r: 1 }).length, 2);
  assert.equal(incroci(cerchio, { p: 'cerchio', c: [5, 0], r: 1 }).length, 0);
  assert.equal(incroci({ p: 'linea', punti: [[0, 0], [2, 0], [2, 2]] }, { p: 'linea', punti: [[1, -1], [1, 1], [3, 1]] }).length, 2, 'spezzate');
});

test('geometria: ingombro, distanza dal segno, dentro e tocca per ogni primitiva', () => {
  const m = nucleo(), ingombro = m('primIngombro'), distanza = m('primDistanza'), dentro = m('primDentro'), tocca = m('primTocca'), rq = m('rqDaPunti');
  const arco = { p: 'arco', c: [0, 0], r: 1, da: 0, a: 90 };
  const b = ingombro(arco);
  vicino(b.x1, 0); vicino(b.y1, 0); vicino(b.x2, 1); vicino(b.y2, 1);
  uguale(semplice(ingombro({ p: 'arco', c: [0, 0], r: 1, da: 350, a: 10 })).x2, 1, 'un arco che passa per lo zero arriva al quadrante');
  vicino(distanza(arco, [2, 0]), 1); vicino(distanza(arco, [0, 0]), 1); vicino(distanza(arco, [-1, 0]), Math.SQRT2);
  const cerchio = { p: 'cerchio', c: [0, 0], r: 2 };
  vicino(distanza(cerchio, [0, 0]), 2, 'conta il segno, non l\'area');
  assert.equal(dentro(cerchio, rq([[-3, -3], [3, 3]])), true);
  assert.equal(dentro(cerchio, rq([[-3, -3], [1, 3]])), false);
  assert.equal(tocca(cerchio, rq([[1, 1], [3, 3]])), true);
  assert.equal(tocca(cerchio, rq([[-0.5, -0.5], [0.5, 0.5]])), false, 'un riquadro tutto dentro il cerchio non ne tocca il segno');
  const linea = { p: 'linea', punti: [[0, 0], [4, 4]] };
  assert.equal(tocca(linea, rq([[1, 2.5], [2, 3]])), false, 'vicino alla linea, ma non la tocca');
  assert.equal(tocca(linea, rq([[1, 1.5], [2, 3]])), true);
  assert.equal(dentro(linea, rq([[1, 1], [5, 5]])), false);
  const testo = { p: 'testo', pos: [0, 0], testo: 'Camera', h: 0.2, angolo: 0, all: 'sx' };
  assert.equal(distanza(testo, [0.3, 0.1]), 0, 'un testo vale per tutta la sua area');
  assert.ok(distanza(testo, [0.3, 1]) > 0.7);
  const quadro = { p: 'linea', punti: [[0, 0], [2, 0], [2, 2], [0, 2]], chiusa: true };
  assert.equal(distanza(quadro, [1, 1]), 1, 'una figura non riempita si prende dal bordo');
  assert.equal(distanza({ ...quadro, riempi: 'campitura' }, [1, 1]), 0, 'una riempita anche da dentro');
  assert.equal(distanza(quadro, [0, 1]), 0, 'il lato che chiude c\'è');
});

test('geometria: sposta, ruota, scala, specchia', () => {
  const m = nucleo(), applica = m('matPunto');
  puntoVicino(applica(m('matTrasla')(2, -1), [1, 1]), [3, 0]);
  puntoVicino(applica(m('matRuota')(90, [1, 1]), [2, 1]), [1, 2]);
  puntoVicino(applica(m('matScala')(2, [1, 1]), [2, 3]), [3, 5]);
  puntoVicino(applica(m('matSpecchia')([0, 0], [0, 1]), [2, 3]), [-2, 3]);
  puntoVicino(applica(m('matComponi')(m('matTrasla')(1, 0), m('matRuota')(90)), [0, 0]), [0, 1]);
  assert.equal(m('matRibalta')(m('matSpecchia')([0, 0], [1, 1])), true);
  assert.equal(m('matRibalta')(m('matRuota')(30)), false);
  vicino(m('matFattore')(m('matScala')(3)), 3);
});

// ---------- documento ----------

test('documento nuovo: lucidi di partenza, lucido corrente, forma completa', () => {
  const m = nucleo(), doc = m('docNuovo')('Pianta');
  uguale([doc.formato, doc.versione, doc.nome, doc.unita, doc.scala], ['lucido', 1, 'Pianta', 'm', 100]);
  assert.ok(doc.lucidi.length >= 8 && doc.lucidi[0].nome === '0' && doc.corrente === doc.lucidi[0].id);
  for (const l of doc.lucidi) assert.ok(m('INCHIOSTRI').includes(l.colore) && l.visibile && !l.bloccato && l.penna > 0, l.nome);
  uguale([doc.oggetti, doc.sottofondi, doc.tavole, doc.blocchi], [[], [], [], {}]);
  assert.equal(m('docLucido')(doc, 'muri').nome, 'MURI', 'un lucido si trova anche per nome, senza badare alle maiuscole');
});

test('docControlla: completa, conserva ciò che non conosce, rifiuta ciò che non può usare', () => {
  const m = nucleo(), controlla = m('docControlla'), doc = m('docNuovo')('Pianta');
  doc.oggetti.push({ id: 'o40', tipo: 'linea', lucido: 'l1', da: [0, 0], a: [1, 0] }, { id: 'o41', tipo: 'ascensore', lucido: 'l1', cabina: 2 }, { id: 'o42', tipo: 'testo', lucido: 'l2', pos: [0, 0], testo: 'Sala' });
  const letto = controlla(JSON.parse(JSON.stringify({ ...doc, appunti: 'a mano' })));
  assert.equal(letto.appunti, 'a mano');
  uguale(semplice(letto.oggetti[1]), { id: 'o41', tipo: 'ascensore', lucido: 'l1', cabina: 2 }, 'un tipo sconosciuto resta com\'è');
  uguale([letto.oggetti[2].altezza, letto.oggetti[2].angolo, letto.oggetti[2].all], [0.2, 0, 'sx'], 'i campi mancanti prendono il predefinito');
  assert.ok(letto.prossimo > 42, 'il contatore degli id sta oltre il più alto');
  const no = (cambia, perche) => assert.throws(() => controlla(cambia(JSON.parse(JSON.stringify(doc)))), perche);
  no(d => null); no(d => ({ ...d, oggetti: 5 })); no(d => ({ ...d, formato: 'altro' }));
  no(d => { d.oggetti[0].a = 'x'; return d; }, 'campo non valido');
  no(d => { d.oggetti[1].id = 'o40'; return d; }, 'id doppio');
  no(d => { d.oggetti[0].lucido = 'l99'; return d; }, 'lucido che non esiste');
  assert.equal((() => { try { controlla({ ...doc, versione: 99 }); } catch (e) { return e.piuNuovo; } })(), true, 'una versione più nuova si riconosce');
  assert.equal(controlla({ oggetti: [] }).lucidi.length, doc.lucidi.length, 'senza lucidi arrivano quelli di partenza');
});

test('tipi di oggetto: primitive, ingombro, misure, stile dal lucido, descrizione', () => {
  const m = nucleo(), doc = m('docNuovo')('Prova'), muri = m('docLucido')(doc, 'MURI');
  const linea = { id: 'o1', tipo: 'linea', lucido: muri.id, da: [0, 0], a: [3, 4] };
  uguale(semplice(m('oggettoPrimitive')(doc, linea)), [{ p: 'linea', punti: [[0, 0], [3, 4]] }]);
  uguale(semplice(m('oggettoIngombro')(doc, linea)), { x1: 0, y1: 0, x2: 3, y2: 4 });
  uguale(semplice(m('oggettoStile')(doc, linea)), { colore: 'nero', tipoLinea: 'continua', penna: 0.5 });
  assert.equal(m('oggettoStile')(doc, { ...linea, colore: 'rosso' }).colore, 'rosso', 'ciò che l\'oggetto dice di suo vince sul lucido');
  assert.equal(m('oggettoDescrivi')(doc, linea), 'Linea su MURI, 5,00 m');
  const righe = m('oggettoProprieta')(doc, linea);
  uguale(righe.map(r => r.titolo), ['Lucido', 'Da', 'A', 'Lunghezza', 'Angolo', 'Colore', 'Tipo di linea', 'Penna']);
  uguale([righe[1].testo, righe[3].testo, righe[3].calcolata, righe[5].testo], ['0,00; 0,00', '5,00 m', true, 'da lucido (nero)']);
  const quadro = { id: 'o2', tipo: 'polilinea', lucido: 'l1', punti: [[0, 0], [4, 0], [4, 3], [0, 3]], chiusa: true };
  uguale(semplice(m('TIPI').polilinea.misure(quadro)), [{ titolo: 'Lunghezza', valore: 14, unita: 'm' }, { titolo: 'Area', valore: 12, unita: 'm²' }]);
  assert.equal(m('TIPI').cerchio.agganci({ centro: [0, 0], raggio: 1 }).length, 5);
  uguale(semplice(m('oggettoPrimitive')(doc, { id: 'o3', tipo: 'ascensore', lucido: 'l1' })), [], 'un tipo sconosciuto non si disegna');
  assert.throws(() => m('tipoOggetto')({ nome: 'monco' }));
});

test('trasformare un oggetto: lavora sui campi dichiarati, l\'arco specchiato resta antiorario, il testo resta leggibile', () => {
  const m = nucleo(), doc = m('docNuovo')('Prova'), cambia = m('oggettoTrasformato');
  const linea = { id: 'o1', tipo: 'linea', lucido: 'l1', da: [0, 0], a: [1, 0] };
  const spostata = cambia(doc, linea, m('matTrasla')(2, 3));
  uguale(semplice([spostata.da, spostata.a, spostata.id, linea.da]), [[2, 3], [3, 3], 'o1', [0, 0]], 'una copia: l\'originale non cambia');
  const cerchio = cambia(doc, { id: 'o2', tipo: 'cerchio', lucido: 'l1', centro: [1, 0], raggio: 2 }, m('matScala')(3));
  uguale(semplice([cerchio.centro, cerchio.raggio]), [[3, 0], 6]);
  const arco = cambia(doc, { id: 'o3', tipo: 'arco', lucido: 'l1', centro: [1, 0], raggio: 1, da: 0, a: 90 }, m('matSpecchia')([0, 0], [0, 1]));
  puntoVicino(arco.centro, [-1, 0]); vicino(arco.da, 90); vicino(arco.a, 180);
  const testo = cambia(doc, { id: 'o4', tipo: 'testo', lucido: 'l1', pos: [1, 0], testo: 'Sala', altezza: 0.2, angolo: 0, all: 'sx' }, m('matSpecchia')([0, 0], [0, 1]));
  puntoVicino(testo.pos, [-1, 0]); vicino(testo.angolo, 0); assert.equal(testo.all, 'dx');
  const ruotato = cambia(doc, { id: 'o5', tipo: 'testo', lucido: 'l1', pos: [1, 0], testo: 'Sala', altezza: 0.2, angolo: 0, all: 'sx' }, m('matRuota')(90));
  puntoVicino(ruotato.pos, [0, 1]); vicino(ruotato.angolo, 90);
});

test('blocchi: un inserimento si scompone negli oggetti del blocco, messi, ruotati e scalati', () => {
  const b = banchetto(), { m, lavoro, doc } = b;
  lavoro.registro.esegui('Blocco', t => {
    t.blocco.aggiungi({ nome: 'PORTA-80', base: [0, 0], oggetti: [{ tipo: 'linea', lucido: 'l1', da: [0, 0], a: [0.8, 0] }, { tipo: 'arco', lucido: 'l1', centro: [0, 0], raggio: 0.8, da: 0, a: 90 }] });
    t.aggiungi({ tipo: 'inserimento', blocco: 'PORTA-80', pos: [2, 1], angolo: 90, scala: 2 });
  });
  const prim = m('oggettoPrimitive')(doc, doc.oggetti[0]);
  assert.equal(prim.length, 2);
  puntoVicino(prim[0].punti[0], [2, 1]); puntoVicino(prim[0].punti[1], [2, 2.6]);
  vicino(prim[1].r, 1.6); vicino(prim[1].da, 90); vicino(prim[1].a, 180);
  assert.equal(m('oggettiNelPunto')(doc, [2, 2], 0.05).length, 1, 'si seleziona come un oggetto solo');
  assert.throws(() => lavoro.registro.esegui('Via', t => t.blocco.togli('PORTA-80')), /è usato nel disegno/);
  lavoro.registro.annulla();
  uguale([doc.oggetti.length, Object.keys(doc.blocchi).length], [0, 0]);
});

test('sottofondi: riferimenti sotto il modello, con la loro forma e i loro gesti; non entrano nella selezione', () => {
  const b = banchetto(), { m, lavoro, doc } = b;
  let id;
  lavoro.registro.esegui('Sottofondo', t => { id = t.sottofondo.aggiungi({ genere: 'immagine', nome: 'rilievo.jpg', allegato: 'a1', pos: [1, 1], scala: 2, larghezza: 3, altezza: 2 }); });
  const s = doc.sottofondi[0];
  uguale(semplice([s.id, s.genere, s.lucido, s.opacita, s.bloccato, s.visibile, s.angolo, s.ritaglio, s.pagina]), [id, 'immagine', doc.corrente, 0.5, true, true, 0, null, 1]);
  uguale(semplice(m('sottofondoAngoli')(s)), [[1, 1], [7, 1], [7, 5], [1, 5]]);
  assert.equal(m('oggettiNelRiquadro')(doc, m('rqDaPunti')([[-10, -10], [10, 10]]), 'interseca').length, 0);
  lavoro.registro.esegui('Sposta', t => t.sottofondo.cambia(id, { pos: [0, 0], opacita: 0.3 }));
  assert.throws(() => lavoro.registro.esegui('No', t => t.sottofondo.cambia(id, { opacita: 3 })));
  assert.throws(() => lavoro.registro.esegui('No', t => t.sottofondo.aggiungi({ genere: 'immagine' })), 'senza allegato né disegno');
  assert.throws(() => lavoro.registro.esegui('No', t => t.sottofondo.aggiungi({ genere: 'video', allegato: 'a' })));
  assert.equal(m('docControlla')(JSON.parse(JSON.stringify(doc))).sottofondi[0].opacita, 0.3, 'si salvano e si rileggono con il disegno');
  lavoro.registro.annulla(); lavoro.registro.annulla();
  assert.equal(doc.sottofondi.length, 0);
});

// ---------- transazioni, annulla e ripeti ----------

test('transazione: più operazioni sono un passo solo; annulla e ripeti rimettono tutto com\'era', () => {
  const { m, lavoro, doc } = banchetto(), r = lavoro.registro, foto = () => JSON.stringify([doc.oggetti, doc.lucidi, doc.corrente]);
  const vuoto = foto();
  let ids;
  const passo = r.esegui('Due linee', t => { ids = [t.aggiungi({ tipo: 'linea', da: [0, 0], a: [1, 0] }), t.aggiungi({ tipo: 'linea', da: [1, 0], a: [1, 1] })]; });
  uguale([passo.nome, passo.ops.length, r.fatti.length, doc.oggetti.length], ['Due linee', 2, 1, 2]);
  uguale([doc.oggetti[0].lucido, m('docOggetto')(doc, ids[1]).a], [doc.corrente, [1, 1]]);
  const pieno = foto();
  r.esegui('Cambia', t => { t.cambia(ids[0], { a: [5, 0], colore: 'rosso' }); t.togli(ids[1]); const l = t.lucido.aggiungi({ nome: 'NUOVO' }); t.documento({ corrente: l }); });
  uguale([doc.oggetti.length, doc.oggetti[0].colore, doc.lucidi.at(-1).nome, m('docLucido')(doc, doc.corrente).nome], [1, 'rosso', 'NUOVO', 'NUOVO']);
  const cambiato = foto();
  assert.equal(r.annulla().nome, 'Cambia'); assert.equal(foto(), pieno);
  assert.equal(r.annulla().nome, 'Due linee'); assert.equal(foto(), vuoto);
  assert.equal(r.annulla(), null, 'niente altro da annullare');
  assert.equal(r.ripeti().nome, 'Due linee'); assert.equal(foto(), pieno);
  assert.equal(r.ripeti().nome, 'Cambia'); assert.equal(foto(), cambiato);
  assert.equal(r.ripeti(), null);
  r.annulla();
  r.esegui('Altro', t => t.aggiungi({ tipo: 'cerchio', centro: [0, 0], raggio: 1 }));
  assert.equal(r.rifare.length, 0, 'dopo un passo nuovo non c\'è più nulla da ripetere');
  assert.equal(r.esegui('Niente', () => {}), null, 'una transazione vuota non lascia passi');
});

test('transazione: se qualcosa non va, il disegno torna com\'era; id stabili che non si ripetono', () => {
  const { lavoro, doc } = banchetto(), r = lavoro.registro;
  const primo = r.esegui('Una', t => t.aggiungi({ tipo: 'linea', da: [0, 0], a: [1, 0] })).ops[0].voce.id;
  const prima = JSON.stringify(doc.oggetti);
  assert.throws(() => r.esegui('Rotta', t => { t.aggiungi({ tipo: 'linea', da: [0, 0], a: [2, 0] }); t.togli(primo); t.aggiungi({ tipo: 'cerchio', centro: [0, 0], raggio: -1 }); }), e => e.utente === true);
  uguale([JSON.stringify(doc.oggetti), r.fatti.length, r.aperta], [prima, 1, null]);
  r.annulla();
  const secondo = r.esegui('Altra', t => t.aggiungi({ tipo: 'linea', da: [0, 0], a: [1, 0] })).ops[0].voce.id;
  assert.notEqual(secondo, primo, 'dopo un annulla l\'id non viene riusato');
  assert.throws(() => r.esegui('No', t => t.cambia(secondo, { id: 'x' })));
  assert.throws(() => r.esegui('No', t => t.togli('o999')), /non esiste/);
});

test('lucidi: bloccato non si scrive, il corrente e uno pieno non si eliminano, i nomi non si ripetono', () => {
  const { m, lavoro, doc } = banchetto(), r = lavoro.registro, muri = m('docLucido')(doc, 'MURI');
  const id = r.esegui('Linea', t => t.aggiungi({ tipo: 'linea', lucido: muri.id, da: [0, 0], a: [1, 0] })).ops[0].voce.id;
  r.esegui('Blocca', t => t.lucido.cambia(muri.id, { bloccato: true }));
  const errore = fn => { try { r.esegui('Prova', fn); } catch (e) { return e.utente ? e.message : 'guasto: ' + e.message; } return 'fatto'; };
  assert.equal(errore(t => t.aggiungi({ tipo: 'linea', lucido: muri.id, da: [0, 0], a: [1, 1] })), 'Il lucido MURI è bloccato');
  assert.equal(errore(t => t.togli(id)), 'Il lucido MURI è bloccato');
  assert.equal(errore(t => t.cambia(id, { a: [2, 0] })), 'Il lucido MURI è bloccato');
  assert.equal(errore(t => t.lucido.togli(muri.id)), 'Il lucido MURI contiene 1 oggetto: prima vanno spostati o cancellati');
  assert.equal(errore(t => t.lucido.togli(doc.corrente)), 'Il lucido corrente non si elimina: prima scegline un altro');
  assert.equal(errore(t => t.lucido.aggiungi({ nome: 'muri' })), 'Esiste già un lucido muri');
  assert.equal(errore(t => t.lucido.aggiungi({ nome: 'X', colore: 'fucsia' })), 'Colore non valido: fucsia');
  assert.equal(errore(t => t.lucido.togli(m('docLucido')(doc, 'TESTI').id)), 'fatto');
  assert.equal(errore(t => t.aggiungi({ tipo: 'linea', lucido: 'QUOTE', da: [0, 0], a: [1, 1] })), 'fatto', 'il lucido si indica anche per nome');
  assert.equal(doc.oggetti.at(-1).lucido, m('docLucido')(doc, 'QUOTE').id, 'ma nell\'oggetto resta il suo id');
});

// ---------- proposte ----------

test('proposta: il disegno non cambia finché non si accetta; accettata, è UN solo passo di annulla', () => {
  const b = banchetto(), { m, lavoro, doc } = b, r = lavoro.registro;
  b.esegui('linea', { punti: [[0, 0], [4, 0], [4, 3]] });
  const foto = () => JSON.stringify({ ...doc, prossimo: 0 });   // il contatore degli id va solo avanti: non fa parte di ciò che si annulla
  const prima = foto(), passiPrima = r.fatti.length, vecchia = doc.oggetti[0].id;
  const p = m('propostaApri')(r, { titolo: 'Dividi la camera' });
  assert.equal(r.proposta, p);
  for (const [nome, argomenti] of [['linea', { punti: [[2, 0], [2, 3]] }], ['cerchio', { centro: [1, 1], raggio: 0.5 }], ['cancella', { oggetti: [vecchia] }], ['lucido', { azione: 'nuovo', nome: 'TRAMEZZI' }]]) {
    const esito = b.esegui(nome, argomenti, { fonte: 'assistente', proposta: p });
    assert.equal(esito.ok, true, nome + ': ' + esito.errore);
  }
  assert.equal(foto(), prima, 'il disegno vero è intatto');
  uguale([p.registro.fatti.length, p.operazioni(), r.fatti.length], [4, 5, passiPrima]);
  const d = p.differenze();
  uguale([d.aggiunti.map(o => o.tipo), d.tolti.map(o => o.id), d.cambiati.length, d.altro.lucidi, d.altro.doc], [['linea', 'cerchio'], [vecchia], 0, 1, 1]);
  // con la proposta in attesa il disegno non si tocca a mano
  uguale([b.esegui('linea', { punti: [[0, 0], [1, 1]] }).codice, b.esegui('zoom', {}).ok], ['vietato', true]);
  const passo = p.accetta();
  uguale([passo.nome, passo.ops.length, passo.fonte, r.fatti.length, r.proposta, p.stato], ['Dividi la camera', 5, 'assistente', passiPrima + 1, null, 'accettata']);
  uguale([doc.oggetti.length, doc.oggetti.some(o => o.id === vecchia), m('docLucido')(doc, doc.corrente).nome], [3, false, 'TRAMEZZI']);
  assert.equal(JSON.stringify(doc.oggetti), JSON.stringify(p.doc.oggetti), 'nel disegno c\'è ciò che la proposta mostrava');
  r.annulla();
  assert.equal(foto(), prima, 'un solo annulla toglie tutta la proposta');
  r.ripeti();
  assert.equal(doc.oggetti.length, 3);
});

test('proposta: rifiutata non lascia traccia; una sola alla volta; superata se il disegno cambia; un oggetto cambiato si vede prima e dopo', () => {
  const b = banchetto(), { m, lavoro, doc } = b, r = lavoro.registro, apri = m('propostaApri');
  const id = b.esegui('linea', { punti: [[0, 0], [1, 0]] }).esito.creati[0], prima = JSON.stringify(doc);
  const eventi = [];
  r.ascolta(e => eventi.push(e.tipo));
  const p = apri(r, { titolo: 'Prova' });
  p.registro.esegui('Allunga', t => t.cambia(id, { a: [3, 0] }));
  uguale(semplice(p.differenze().cambiati), [{ prima: { ...semplice(doc.oggetti[0]) }, dopo: { ...semplice(doc.oggetti[0]), a: [3, 0] } }]);
  assert.throws(() => apri(r), e => e.utente && e.codice === 'proposta');
  p.rifiuta();
  uguale([JSON.stringify(doc), r.proposta, p.stato, r.fatti.length], [prima, null, 'rifiutata', 1]);
  assert.ok(eventi.includes('proposta') && !eventi.includes('passo'));
  assert.throws(() => p.accetta());
  const q = apri(r);
  q.registro.esegui('Via', t => t.togli(id));
  r.esegui('Intanto', t => t.aggiungi({ tipo: 'cerchio', centro: [0, 0], raggio: 1 }));   // il disegno cambia sotto la proposta (un'altra scheda, il codice)
  assert.equal(q.superata(), true);
  assert.throws(() => q.accetta(), e => e.utente && e.codice === 'superata');
  assert.equal(doc.oggetti.length, 2, 'nulla è stato applicato a metà');
  q.rifiuta();
  const s = apri(r);   // dentro una proposta si può tornare indietro di un passo
  s.registro.esegui('Uno', t => t.aggiungi({ tipo: 'linea', da: [0, 0], a: [0, 1] }));
  s.registro.esegui('Due', t => t.aggiungi({ tipo: 'linea', da: [0, 0], a: [0, 2] }));
  s.registro.annulla();
  assert.equal(s.accetta().ops.length, 1);
});

// ---------- selezione ----------

test('selezione: insieme di id, con notizia solo quando cambia davvero', () => {
  const { lavoro, doc, esegui } = banchetto(), s = lavoro.selezione;
  const [a, b, c] = esegui('linea', { punti: [[0, 0], [1, 0], [1, 1], [0, 1]] }).esito.creati;
  let volte = 0;
  s.ascolta(() => volte++);
  s.solo([a]); s.solo([a]);
  uguale([s.elenco(), s.quanti(), s.ha(a), s.ha(b), volte], [[a], 1, true, false, 1]);
  s.aggiungi([b, c]); s.inverti([a, c]);
  uguale([s.elenco(), volte], [[b], 3]);
  lavoro.registro.annulla();
  uguale([s.elenco(), doc.oggetti.length], [[], 0], 'dopo un annulla la selezione non tiene oggetti che non ci sono più');
  s.svuota();
  assert.equal(volte, 4);
});

test('selezione: clic nel punto, riquadro a finestra e a interseca; lucidi nascosti e bloccati', () => {
  const b = banchetto(), { m, lavoro, doc } = b, rq = m('rqDaPunti'), nelPunto = m('oggettiNelPunto'), nelRiquadro = m('oggettiNelRiquadro');
  const [linea] = b.esegui('linea', { punti: [[0, 0], [4, 0]] }).esito.creati;
  const [cerchio] = b.esegui('cerchio', { centro: [2, 2], raggio: 1 }).esito.creati;
  const [muro] = b.esegui('linea', { punti: [[0, 3], [4, 3]], lucido: 'MURI' }).esito.creati;
  uguale(nelPunto(doc, [2, 0.05], 0.1), [linea]);
  uguale(nelPunto(doc, [2, 0.5], 0.1), [], 'lontano da tutto');
  uguale(nelPunto(doc, [2.5, 2.9], 0.15), [cerchio, muro], 'il più vicino per primo');
  uguale(nelRiquadro(doc, rq([[-1, -1], [5, 3.5]]), 'finestra'), [linea, cerchio, muro]);
  uguale(nelRiquadro(doc, rq([[1, -1], [5, 3.5]]), 'finestra'), [cerchio], 'a finestra: solo ciò che sta tutto dentro');
  uguale(nelRiquadro(doc, rq([[1, -1], [5, 3.5]]), 'interseca'), [linea, cerchio, muro], 'a interseca: tutto ciò che il riquadro tocca');
  uguale(nelRiquadro(doc, rq([[1.8, 1.8], [2.2, 2.2]]), 'interseca'), [], 'il riquadro dentro il cerchio non ne tocca il segno');
  b.esegui('lucido', { azione: 'imposta', nome: 'MURI', bloccato: true });
  uguale([nelPunto(doc, [2, 3], 0.1), nelPunto(doc, [2, 3], 0.1, { ancheBloccati: true }), nelRiquadro(doc, rq([[-1, 2.9], [5, 3.1]]), 'interseca')], [[cerchio], [muro, cerchio], [cerchio]]);
  b.esegui('lucido', { azione: 'imposta', nome: '0', visibile: false });
  uguale(nelRiquadro(doc, rq([[-9, -9], [9, 9]]), 'interseca', { ancheBloccati: true }), [muro], 'ciò che è nascosto non si seleziona');
  uguale(semplice(m('docIngombro')(doc)), { x1: 0, y1: 3, x2: 4, y2: 3 }, 'l\'ingombro conta solo i lucidi visibili');
});

// ---------- comandi ----------

test('registro dei comandi: nomi e sigle unici, testi di aiuto dovuti, ricerca per sigla, nome e alias', () => {
  const m = nucleo(), comando = m('comando'), trova = m('comandoTrova');
  for (const nome of ['linea', 'cerchio', 'cancella', 'annulla', 'ripeti', 'zoom', 'lucido']) assert.ok(m('COMANDI')[nome], nome);
  uguale(['L', 'l', 'LINEA', 'line', 'C', 'E', 'U', 'RIP', 'Z', 'LA'].map(p => trova(p).nome), ['linea', 'linea', 'linea', 'linea', 'cerchio', 'cancella', 'annulla', 'ripeti', 'zoom', 'lucido']);
  assert.equal(trova('XYZ'), undefined);
  const base = { nome: 'prova', sigla: 'PRV', titolo: 'Prova', gruppo: 'disegna', aiuto: { breve: 'Una prova.', passi: ['Primo passo.'], esempio: 'PRV Invio' }, esegui() {} };
  assert.throws(() => comando({ ...base, sigla: 'L' }), /già del comando linea/);
  assert.throws(() => comando({ ...base, nome: 'linea' }), /già registrato/);
  assert.throws(() => comando({ ...base, aiuto: { breve: 'Solo questo.' } }), /testi di aiuto/);
  assert.throws(() => comando({ ...base, gruppo: 'boh' }), /gruppo sconosciuto/);
  assert.throws(() => comando({ ...base, parametri: { x: { tipo: 'punto' } } }), /manca la descrizione/);
  assert.throws(() => comando({ ...base, nome: 'Prova Due' }), /parola minuscola/);
  assert.equal(comando(base).nome, 'prova');
});

test('comando in un colpo: argomenti in JSON controllati, un passo nel registro, errori detti a parole senza toccare il disegno', () => {
  const b = banchetto(), { doc, lavoro } = b;
  const esito = b.esegui('linea', { punti: [[0, 0], { x: 4.4, y: 0 }, '4,40;3'], chiudi: true });
  uguale([esito.ok, esito.comando, esito.messaggio, esito.esito.creati.length, esito.passo, lavoro.registro.fatti.length], [true, 'linea', '3 linee disegnate', 3, 1, 1]);
  uguale(semplice(doc.oggetti.map(o => [o.da, o.a])), [[[0, 0], [4.4, 0]], [[4.4, 0], [4.4, 3]], [[4.4, 3], [0, 0]]]);
  assert.equal(b.esegui('disegna_cerchio', { centro: [0, 0], raggio: '80cm' }).ok, true, 'vale anche il nome dello strumento, e le misure scritte all\'italiana');
  assert.equal(doc.oggetti.at(-1).raggio, 0.8);
  const prima = JSON.stringify(doc), sbagli = [
    ['linea', {}, 'argomento', /manca "punti"/], ['linea', { punti: [[0, 0]] }, 'argomento', /almeno 2 punti/], ['linea', { punti: [[0, 0], [1, 'a']] }, 'argomento', /serve un punto/],
    ['linea', { punti: [[0, 0], [1, 1]], spessore: 2 }, 'argomento', /il parametro "spessore" non esiste/], ['linea', { punti: [[1, 1], [1, 1]] }, 'no', /coincidono/],
    ['cerchio', { centro: [0, 0], raggio: 0 }, 'argomento', /maggiore di 0,00/], ['cerchio', { centro: [0, 0], raggio: 1, lucido: 'FANTASMA' }, 'argomento', /il lucido FANTASMA non esiste/],
    ['cancella', { oggetti: ['o999'] }, 'argomento', /l'oggetto o999 non esiste/], ['boh', {}, 'sconosciuto', /Comando sconosciuto/], ['ripeti', {}, 'vuoto', /Niente da ripetere/]];
  for (const [nome, argomenti, codice, parole] of sbagli) {
    const e = b.esegui(nome, argomenti);
    uguale([e.ok, e.codice], [false, codice], nome + ' ' + JSON.stringify(argomenti));
    assert.match(e.errore, parole);
  }
  uguale([JSON.stringify(doc), lavoro.registro.fatti.length], [prima, 2], 'nessun errore ha lasciato tracce');
});

test('comando guidato dalla riga di comando: LINEA con coordinate assolute, relative e polari, opzioni Chiudi e Indietro; un comando, un passo', () => {
  const b = banchetto(), { doc, lavoro } = b, s = lavoro.sessione;
  uguale([s.attiva(), s.invito()], [null, 'Comando:']);
  b.riga('L');
  uguale([s.attiva().comando.nome, s.attiva().richiesta.tipo, s.invito()], ['linea', 'punto', 'LINEA  Primo punto:']);
  b.riga('0;0');
  assert.equal(s.invito(), 'LINEA  Punto successivo:');
  b.riga('4,40;0');
  assert.equal(s.invito(), 'LINEA  Punto successivo [Indietro]:');
  b.riga('@0;3', '@4,4<180');
  assert.equal(s.invito(), 'LINEA  Punto successivo [Chiudi/Indietro]:');
  uguale([doc.oggetti.length, lavoro.registro.fatti.length, !!lavoro.registro.aperta], [3, 0, true], 'le linee si vedono subito, il passo si chiude con il comando');
  b.riga('abc');
  assert.match(b.storia().at(-1), /^errore: Punto non valido/);
  b.riga('i');   // Indietro, dal suo inizio
  assert.equal(doc.oggetti.length, 2);
  b.riga('@-4,40;0', 'chiudi');
  uguale([s.attiva(), doc.oggetti.length, lavoro.registro.fatti.length, lavoro.registro.fatti[0].nome, lavoro.registro.fatti[0].ops.length], [null, 4, 1, 'Linea', 4]);
  uguale(semplice(doc.oggetti.map(o => [o.da, o.a].map(p => p.map(n => Math.round(n * 100) / 100)))), [[[0, 0], [4.4, 0]], [[4.4, 0], [4.4, 3]], [[4.4, 3], [0, 3]], [[0, 3], [0, 0]]]);
  lavoro.registro.annulla();
  assert.equal(doc.oggetti.length, 0, 'tutto il comando è un solo passo di annulla');
  // tutto su una riga, come nell'esempio della Guida; Invio a vuoto chiude, un altro Invio ripete l'ultimo comando
  b.riga('L 0;0 4,40;0 @0;3', '');
  uguale([doc.oggetti.length, s.attiva()], [2, null]);
  b.riga('');
  assert.equal(s.attiva().comando.nome, 'linea');
  s.interrompi();
  uguale([s.attiva(), doc.oggetti.length, lavoro.registro.fatti.length], [null, 2, 1], 'interrotto prima di disegnare: nessun passo in più');
});

test('comando guidato con il mouse: punti dai clic, distanza con un clic o scritta, misura nella direzione del cursore', () => {
  const b = banchetto(), { doc, lavoro } = b, s = lavoro.sessione;
  s.avvia('cerchio', { fonte: 'tavolozza' });
  assert.equal(s.punto([2, 2]), true);
  uguale([s.attiva().richiesta.tipo, s.invito()], ['distanza', 'CERCHIO  Raggio [Diametro]:']);
  uguale(semplice(s.anteprima([2, 3])), [{ tipo: 'cerchio', centro: [2, 2], raggio: 1 }], 'l\'anteprima segue il cursore');
  s.punto([2, 3.5]);
  uguale(semplice([doc.oggetti[0].centro, doc.oggetti[0].raggio, s.attiva()]), [[2, 2], 1.5, null]);
  b.riga('C 0;0 D 3');
  assert.equal(doc.oggetti[1].raggio, 1.5, 'opzione Diametro');
  s.avvia('linea'); s.punto([0, 0]);
  uguale(semplice(s.anteprima([1, 1])), [{ tipo: 'linea', da: [0, 0], a: [1, 1] }], 'senza anteprima propria, l\'elastico dal punto di partenza');
  s.cursore = [5, 0.0];
  b.riga('2,5');   // una misura sola: 2,50 m verso il cursore
  uguale(semplice(doc.oggetti.at(-1).a), [2.5, 0]);
  s.opzione('Indietro');
  assert.equal(doc.oggetti.length, 2);
  s.termina();
  assert.equal(s.punto([1, 1]), false, 'senza comandi in corso un clic non è una risposta');
});

test('CANCELLA usa la selezione che c\'è, oppure la chiede; salta i lucidi bloccati e lo dice', () => {
  const b = banchetto(), { doc, lavoro } = b, s = lavoro.sessione;
  const [a, c, d] = b.esegui('linea', { punti: [[0, 0], [1, 0], [1, 1], [0, 1]] }).esito.creati;
  const muro = b.esegui('linea', { punti: [[5, 5], [6, 5]], lucido: 'MURI' }).esito.creati[0];
  lavoro.selezione.solo([a]);
  b.riga('E');
  uguale([doc.oggetti.length, s.attiva(), lavoro.selezione.quanti()], [3, null, 0], 'con una selezione già fatta cancella subito');
  b.riga('E');
  assert.equal(s.attiva().richiesta.tipo, 'selezione');
  b.riga('');
  assert.match(b.storia().at(-1), /Nessun oggetto selezionato/);
  lavoro.selezione.aggiungi([c]); b.riga(d);   // un clic e un id scritto
  assert.match(s.invito(), /2 selezionati, Invio per confermare/);
  b.riga('');
  uguale([doc.oggetti.map(o => o.id), s.attiva()], [[muro], null]);
  b.esegui('lucido', { azione: 'imposta', nome: 'MURI', bloccato: true });
  const e = b.esegui('cancella', { oggetti: [muro] });
  uguale([e.ok, e.codice, doc.oggetti.length], [false, 'bloccato', 1]);
  b.riga('E tutto', '');
  assert.match(b.storia().at(-1), /Nessun oggetto selezionato/, '"tutto" non prende gli oggetti dei lucidi bloccati');
  lavoro.sessione.termina();
});

test('ANNULLA e RIPETI sono comandi: da riga, in un colpo e più passi insieme', () => {
  const b = banchetto(), { doc } = b;
  b.riga('C 0;0 1', 'C 0;0 2', 'C 0;0 3');
  b.riga('U');
  uguale([doc.oggetti.length, b.storia().at(-1)], [2, 'esito: Annullato: Cerchio']);
  uguale(b.esegui('annulla', { passi: 5 }).esito.annullati, ['Cerchio', 'Cerchio']);
  assert.equal(b.esegui('annulla').codice, 'vuoto');
  b.riga('RIP');
  assert.equal(b.esegui('ripeti', { passi: 2 }).ok, true);
  assert.equal(doc.oggetti.length, 3);
  b.riga('L 0;0 1;1');   // un comando che scrive, lasciato a metà: U lo chiude e poi lo annulla
  b.riga('U');
  uguale([doc.oggetti.length, b.lavoro.sessione.attiva()], [3, null]);
});

test('ZOOM è di sola lettura: nessun passo, passa sopra a un comando in corso e poi lo lascia riprendere', () => {
  const b = banchetto(), { lavoro, doc } = b, s = lavoro.sessione, v = lavoro.vista;
  Object.assign(v, { largo: 1000, alto: 500 });
  b.esegui('linea', { punti: [[0, 0], [10, 0], [10, 4]] });
  assert.equal(b.esegui('zoom', { modo: 'estensioni' }).passo, null);
  uguale([v.cx, v.cy, Math.round(v.zoom)], [5, 2, 84]);
  b.riga('Z 0;0 2;1');
  uguale([v.cx, v.cy, v.zoom], [1, 0.5, 500]);
  assert.equal(lavoro.registro.fatti.length, 1);
  b.riga('L 0;0 1;0', 'Z');
  uguale([s.attiva().comando.nome, lavoro.registro.aperta.ops.length], ['zoom', 1]);
  b.riga('E');   // Estensioni
  uguale([s.attiva().comando.nome, s.attiva().richiesta.messaggio], ['linea', 'Punto successivo']);
  b.riga('1;1', '');
  assert.equal(doc.oggetti.length, 4);
  assert.equal(b.esegui('zoom', { modo: 'finestra' }).ok, false);
});

test('LUCIDO: nuovo, corrente, imposta, elimina, da riga e in un colpo; ogni gesto è un passo', () => {
  const b = banchetto(), { m, doc, lavoro } = b;
  b.riga('LA N IMPIANTI-ELETTRICI');
  uguale([doc.lucidi.at(-1).nome, m('docLucido')(doc, doc.corrente).nome, lavoro.registro.fatti.length], ['IMPIANTI-ELETTRICI', 'IMPIANTI-ELETTRICI', 1]);
  b.riga('LA', '', 'muri');   // Invio a vuoto: Corrente
  assert.equal(m('docLucido')(doc, doc.corrente).nome, 'MURI');
  b.riga('LA I MURI C rosso', 'LA I MURI B S', 'LA I MURI R MURI-PORTANTI');
  uguale(semplice((({ nome, colore, bloccato }) => ({ nome, colore, bloccato }))(m('docLucido')(doc, doc.corrente))), { nome: 'MURI-PORTANTI', colore: 'rosso', bloccato: true });
  uguale(b.esegui('lucido', { azione: 'imposta', nome: 'QUOTE', visibile: false, penna: 0.13 }).messaggio, 'Lucido QUOTE: nascosto, penna 0,13 mm');
  assert.equal(b.esegui('lucido', { azione: 'imposta', nome: 'QUOTE' }).ok, false);
  assert.equal(b.esegui('lucido', { azione: 'elimina', nome: 'TESTI' }).ok, true);
  assert.match(b.esegui('lucido', { azione: 'elimina', nome: 'MURI-PORTANTI' }).errore, /corrente non si elimina/);
  assert.match(b.esegui('lucido', { azione: 'nuovo', nome: 'quote' }).errore, /Esiste già/);
  const quanti = doc.lucidi.length;
  b.riga('U');
  assert.equal(doc.lucidi.length, quanti + 1, 'anche i lucidi tornano indietro con Annulla');
});

test('un comando senza guida propria si guida dai parametri: ogni tipo ha la sua richiesta', () => {
  const b = banchetto(), { m, lavoro, doc } = b, s = lavoro.sessione, visti = [];
  m('comando')({ nome: 'prova', sigla: 'PRV', titolo: 'Prova', gruppo: 'annota', aiuto: { breve: 'Una prova.', passi: ['Rispondi.'], esempio: 'PRV Invio' },
    parametri: { dove: { tipo: 'punto', descrizione: 'Dove' }, quanto: { tipo: 'distanza', descrizione: 'Quanto', predefinito: 0.1 }, giro: { tipo: 'angolo', descrizione: 'Angolo', facoltativo: true },
      modo: { tipo: 'scelta', valori: ['dentro', 'fuori'], descrizione: 'Modo' }, chiuso: { tipo: 'booleano', descrizione: 'Chiuso', predefinito: false }, cosa: { tipo: 'oggetti', descrizione: 'Oggetti' },
      su: { tipo: 'lucido', descrizione: 'Lucido' }, nota: { tipo: 'testo', descrizione: 'Nota', facoltativo: true } },
    esegui(ctx, argomenti) { visti.push(argomenti); return { messaggio: 'fatto' }; } });
  const id = b.esegui('linea', { punti: [[0, 0], [1, 0]] }).esito.creati[0];
  b.riga('PRV');
  const domande = [];
  for (const risposta of ['1;2', '', '', 'f', 's', id, '', 'muri', 'due parole']) { domande.push(s.attiva().richiesta.tipo + ' ' + s.invito().replace('PROVA  ', '')); b.riga(risposta); }
  uguale(domande, ['punto Dove:', 'distanza Quanto <0,10>:', 'angolo Angolo:', 'opzione Modo [dentro/fuori]:', 'opzione Chiuso [Sì/No] <No>:', 'selezione Oggetti (0 selezionati, Invio per confermare):',
    'selezione Oggetti (1 selezionato, Invio per confermare):', 'testo Lucido:', 'testo Nota:']);
  uguale(semplice(visti), [{ dove: [1, 2], quanto: 0.1, modo: 'fuori', chiuso: true, cosa: [id], su: m('docLucido')(doc, 'MURI').id, nota: 'due parole' }]);
  uguale([s.attiva(), b.storia().at(-1), lavoro.registro.fatti.length], [null, 'esito: fatto', 1], 'non ha scritto nulla: nessun passo');
});

test('descrizioni leggibili da una macchina: schema degli argomenti, strumenti per l\'assistente, dati per Guida e suggerimenti', () => {
  const m = nucleo(), d = m('comandoDescrizione')(m('COMANDI').linea);
  uguale([d.nome, d.sigla, d.titolo, d.gruppo, d.gruppoTitolo, d.esteso, d.strumento, d.solaLettura, d.tocco, d.icona, d.guida], ['linea', 'L', 'Linea', 'disegna', 'Disegna', 'disegna.linea', 'disegna_linea', false, false, 'linea', 'comando-linea']);
  uguale(Object.keys(d.aiuto), ['breve', 'passi', 'opzioni', 'esempio', 'attenzione']);
  uguale(semplice(d.schema), { type: 'object', additionalProperties: false, required: ['punti'], properties: {
    punti: { type: 'array', items: { type: 'array', items: { type: 'number' }, minItems: 2, maxItems: 2 }, minItems: 2, description: 'I punti in fila: fra ognuno e il successivo nasce una linea (metri, [[x, y], ...])' },
    chiudi: { type: 'boolean', description: 'Aggiunge la linea che dall\'ultimo punto torna al primo' },
    lucido: { type: 'string', description: 'Il lucido su cui disegnare; se manca, quello corrente (nome del lucido)' } } });
  const strumenti = m('comandiStrumenti')();
  assert.equal(strumenti.length, Object.keys(m('COMANDI')).length);
  for (const s of strumenti) { assert.match(s.name, /^[a-z0-9_]{1,64}$/); assert.ok(s.description.length > 10 && s.input_schema.type === 'object'); assert.equal(m('comandoDaStrumento')(s.name).nome, m('comandoTrova')(s.name.split('_').slice(1).join('-')).nome); }
  assert.ok(m('comandiStrumenti')(c => c.solaLettura).map(s => s.name).includes('vista_zoom'), 'i comandi di sola lettura si filtrano; i moduli ne aggiungono altri');
  assert.match(strumenti.find(s => s.name === 'vista_zoom').description, /Non modifica il disegno\.$/);
  for (const nome of ['annulla', 'ripeti', 'zoom']) assert.ok(m('comandiElenco')().some(c => c.tocco && c.nome === nome), nome + ': ammesso a mano da tablet e telefono; i moduli ne aggiungono altri');
  const voce = m('aiutoComando')(m('COMANDI').linea);
  uguale([voce.titolo, voce.comando, voce.come.startsWith('1. Indica il primo punto'), voce.esempio], ['Linea (L)', 'linea', true, 'Nella riga di comando: L 0;0 4,40;0 @0;3 Invio']);
});

test('tablet e telefono: a mano solo i comandi "tocco"; l\'assistente passa, ma in proposta', () => {
  const b = banchetto(), { m, lavoro, doc } = b;
  lavoro.lettura = true;
  uguale([b.esegui('linea', { punti: [[0, 0], [1, 0]] }, { fonte: 'tocco' }).codice, lavoro.sessione.avvia('linea', { fonte: 'riga' }), doc.oggetti.length], ['vietato', false, 0]);
  assert.match(b.storia().at(-1), /le modifiche passano dall'assistente/);
  assert.equal(b.esegui('zoom', { modo: 'estensioni' }, { fonte: 'tocco' }).ok, true);
  const p = m('propostaApri')(lavoro.registro, { titolo: 'Dal telefono' });
  assert.equal(b.esegui('linea', { punti: [[0, 0], [1, 0]] }, { fonte: 'assistente', proposta: p }).ok, true);
  p.accetta();
  assert.equal(doc.oggetti.length, 1);
  assert.equal(b.esegui('annulla', {}, { fonte: 'tocco' }).ok, true, 'annullare una proposta accettata si può, anche dal telefono');
  assert.match(b.storia().find(r => r.startsWith('assistente')), /^assistente: L 0,00;0,00 1,00;0,00$/, 'ciò che fa l\'assistente si legge nella storia dei comandi');
});

// ---------- formati di file ----------

test('formato proprio: andata e ritorno, riconosciuto dall\'estensione, con il suo nome di file', async () => {
  const b = banchetto(), { m, doc } = b;
  b.esegui('linea', { punti: [[0, 0], [4.4, 0]] }); b.esegui('cerchio', { centro: [1, 1], raggio: 0.5, lucido: 'ARREDI' });
  doc.nome = 'Palazzina B: pianta/piano 1';
  const scritto = await m('formatoScrivi')('lucido', doc);
  uguale([scritto.nomeFile, scritto.mime, typeof scritto.contenuto], ['Palazzina B pianta piano 1.lucido', 'application/json', 'string']);
  uguale([JSON.parse(scritto.contenuto).formato, JSON.parse(scritto.contenuto).versione], ['lucido', 1], 'formato e versione stanno nel file');
  const letto = await m('formatoLeggi')('qualcosa.LUCIDO', scritto.contenuto);
  uguale(semplice([letto.doc, letto.formato, letto.copia, letto.avvisi]), semplice([doc, 'lucido', false, []]));
  assert.equal((await m('formatoLeggi')('copia.json', scritto.contenuto)).doc.id, doc.id);
  const motivo = async (nome, testo) => { try { await m('formatoLeggi')(nome, testo); } catch (e) { return [e.utente, e.message]; } return 'letto'; };
  uguale(await motivo('a.lucido', '{rotto'), [true, 'Questo file non si legge']);
  uguale(await motivo('a.lucido', '{"oggetti":5}'), [true, 'Questo file non si legge come Disegno {{NOME}}']);
  uguale(await motivo('a.lucido', JSON.stringify({ ...doc, versione: 99 })), [true, 'Disegno più nuovo: aggiorna l\'app']);
  uguale(await motivo('a.xyz', ''), [true, 'Formato non riconosciuto: a.xyz']);
});

test('strato dei formati: un convertitore si registra dal suo file, può caricarsi a richiesta e lavorare in copia', async () => {
  const m = nucleo(), convertitore = m('convertitore');
  let caricato = 0;
  convertitore({ nome: 'righe', titolo: 'Righe', estensioni: ['.righe', '.rg.txt'], mime: 'text/plain', copia: true,
    carica: async () => { caricato++; },
    leggi: async testo => ({ doc: { oggetti: testo.trim().split('\n').map((r, i) => ({ id: 'o' + (i + 1), tipo: 'linea', lucido: 'l1', da: [0, i], a: [Number(r), i] })) }, avvisi: ['1 riga saltata'] }),
    scrivi: doc => doc.oggetti.map(o => o.a[0]).join('\n') });
  assert.equal(m('convertitoreDi')('pianta.RG.TXT').nome, 'righe');
  assert.ok(m('estensioniLeggibili')().includes('.righe') && m('formatiScrivibili')().some(c => c.nome === 'righe'));
  const letto = await m('formatoLeggi')('pianta.righe', '2\n5\n');
  uguale([letto.doc.nome, letto.doc.oggetti.length, letto.doc.lucidi.length > 0, letto.copia, letto.avvisi, letto.formato], ['pianta', 2, true, true, ['1 riga saltata'], 'righe']);
  assert.match(letto.doc.id, /^d/, 'un file di un altro formato entra come disegno nuovo, con un id suo');
  assert.equal((await m('formatoScrivi')('righe', letto.doc)).contenuto, '2\n5');
  await m('formatoLeggi')('altra.righe', '1');
  assert.equal(caricato, 1, 'ciò che serve si carica una volta sola');
  assert.throws(() => convertitore({ nome: 'righe', estensioni: ['.x'], leggi() {} }), /già registrato/);
  assert.throws(() => convertitore({ nome: 'vuoto', estensioni: ['.v'] }));
  await assert.rejects(m('formatoScrivi')('dwg', letto.doc), e => e.utente === true);
});

// ---------- vista ----------

test('vista: dal disegno allo schermo e ritorno, zoom sul punto del cursore, inquadra, foglio di una tavola', () => {
  const m = nucleo(), v = { cx: 5, cy: 3, zoom: 100, largo: 1000, alto: 600 };
  uguale(m('vistaSchermo')(v, [5, 3]), [500, 300]);
  uguale(m('vistaSchermo')(v, [6, 4]), [600, 200], 'nel disegno la Y sale, sullo schermo scende');
  uguale(semplice(m('vistaMondo')(v, [600, 200])), [6, 4]);
  const fermo = m('vistaMondo')(v, [200, 100]);
  m('vistaZooma')(v, 2, [200, 100]);
  assert.equal(v.zoom, 200); puntoVicino(m('vistaMondo')(v, [200, 100]), fermo);
  m('vistaSposta')(v, 100, 0);
  puntoVicino(m('vistaMondo')(v, [300, 100]), fermo);
  m('vistaInquadra')(v, m('rqDaPunti')([[0, 0], [10, 3]]), 0);
  uguale([v.cx, v.cy, v.zoom], [5, 1.5, 100]);
  m('vistaInquadra')(v, m('rqVuoto')());
  assert.equal(v.zoom, 100, 'un riquadro vuoto lascia la vista com\'è');
  const doc = m('docNuovo')('Prova'), rq = m('tavolaRiquadro')(doc, { formato: 'A3', orientamento: 'orizzontale', scala: 100, centro: [0, 0] });
  uguale(semplice(rq), { x1: -21, y1: -14.85, x2: 21, y2: 14.85 }, 'un A3 a 1:100 copre 42 x 29,70 m');
});

test('TAVOLA: crea ed elimina una tavola, come passo che si annulla', () => {
  const b = banchetto(), { doc } = b;
  const e = b.esegui('tavola', { nome: 'Pianta', formato: 'A1', scala: 50 });
  uguale(semplice(doc.tavole), [{ nome: 'Pianta', formato: 'A1', orientamento: 'orizzontale', scala: 50, centro: null, id: e.esito.tavola }]);
  b.riga('TV N', '', '');
  uguale([doc.tavole[1].nome, doc.tavole[1].formato, doc.tavole[1].scala], ['Tavola 2', 'A3', 100]);
  assert.equal(b.esegui('tavola', { azione: 'elimina', nome: 'pianta' }).ok, true);
  b.riga('U');
  assert.equal(doc.tavole.length, 2);
});
