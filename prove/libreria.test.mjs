// Prove della LIBRERIA EDILIZIA, senza browser: muri con angoli e incontri a T, porte, finestre e vani che aprono il muro e lo seguono,
// vani riconosciuti con superficie netta, blocchi pronti con i tre livelli di dettaglio, comandi nei tre modi.
import test from 'node:test';
import assert from 'node:assert/strict';
import { banchetto, semplice, nucleo } from './carica.mjs';

const vicino = (a, b, perche = '') => assert.ok(Math.abs(a - b) <= 1e-6, `${a} non è ${b} ${perche}`);
const puntoVicino = (p, q, perche = '') => { vicino(p[0], q[0], perche); vicino(p[1], q[1], perche); };
// uguale: confronto per valore, con i numeri arrotondati al milionesimo (i conti con la virgola lasciano code come 0,9500000000000001)
const tondi = v => v === undefined ? undefined : JSON.parse(JSON.stringify(v), (k, x) => typeof x === 'number' ? Math.round(x * 1e6) / 1e6 : x);
const uguale = (a, b, perche) => assert.deepEqual(tondi(a), tondi(b), perche);
// un banchetto in cui le aperture seguono i muri, come nella pagina
function cantiere() {
  const b = banchetto(), note = [];
  b.m('edilSegui')(b.lavoro.registro, testo => note.push(testo));
  const prim = id => semplice(b.m('oggettoPrimitive')(b.doc, b.m('docOggetto')(b.doc, id)));
  const bordi = id => prim(id).filter(x => !x.riempi), pieni = id => prim(id).filter(x => x.riempi);
  return { ...b, note, prim, bordi, pieni, oggetto: id => semplice(b.m('docOggetto')(b.doc, id)) };
}
// la stanza di prova: 5 x 4 metri in asse, muri da 0,30
const stanza = c => c.esegui('muro', { punti: [[0, 0], [5, 0], [5, 4], [0, 4]], chiudi: true }).esito.creati;

test('muro: tipo registrato, campitura senza contorno, bordi, ingombro e selezione anche dentro lo spessore', () => {
  const c = cantiere(), { m, doc } = c;
  const e = c.esegui('muro', { punti: [[0, 0], [4, 0]] });
  uguale([e.ok, e.messaggio], [true, '1 muro da 0,30 m, 4,00 m in tutto']);
  const o = c.oggetto(e.esito.creati[0]);
  uguale([o.tipo, o.spessore, o.filo, m('docLucido')(doc, o.lucido).nome], ['muro', 0.3, 'asse', 'MURI']);
  const pieni = c.pieni(o.id), bordi = c.bordi(o.id);
  uguale([pieni.length, pieni[0].tipoLinea, pieni[0].riempi, bordi.length], [1, 'nessuna', 'campitura', 4], 'un tratto pieno e i suoi quattro bordi');
  uguale(m('oggettoIngombro')(doc, m('docOggetto')(doc, o.id)), { x1: 0, y1: -0.15, x2: 4, y2: 0.15 });
  uguale([m('oggettiNelPunto')(doc, [2, 0.05], 0.01), m('oggettiNelPunto')(doc, [2, 0.4], 0.01)], [[o.id], []]);
  // il filo: con "sinistra" la linea indicata è la faccia sinistra, e il corpo sta a destra
  const f = c.esegui('muro', { punti: [[0, 2], [4, 2]], filo: 'sinistra', spessore: 0.1 });
  uguale(m('oggettoIngombro')(doc, m('docOggetto')(doc, f.esito.creati[0])), { x1: 0, y1: 1.9, x2: 4, y2: 2 });
  assert.equal(m('docLucido')(doc, c.oggetto(f.esito.creati[0]).lucido).nome, 'MURI-TRAMEZZI', 'un tramezzo va sul suo lucido');
  // specchiato, il filo passa dall'altra parte
  assert.equal(m('oggettoTrasformato')(doc, m('docOggetto')(doc, f.esito.creati[0]), m('matSpecchia')([0, 0], [1, 0])).filo, 'destra');
  assert.equal(c.esegui('muro', { punti: [[1, 1], [1, 1]] }).ok, false);
});

test('muri: angolo a quartabuono senza linee in mezzo, incontro a T aperto, muri in fila senza testate', () => {
  const c = cantiere(), [sud, est] = stanza(c);
  // angolo: il contorno del muro a sud arriva allo spigolo esterno e a quello interno
  uguale(c.pieni(sud)[0].punti, [[-0.15, -0.15], [5.15, -0.15], [4.85, 0.15], [0.15, 0.15]]);
  uguale(c.bordi(sud).map(x => x.punti), [[[-0.15, -0.15], [5.15, -0.15]], [[0.15, 0.15], [4.85, 0.15]]], 'solo le due facce: nessuna testata, nessuna diagonale');
  assert.equal(c.bordi(est).length, 2);
  // un tramezzo da asse ad asse: sulle facce interne dei muri si apre il passaggio, il tramezzo perde le testate
  const t = c.esegui('muro', { punti: [[2.5, 0], [2.5, 4]], spessore: 0.1 }).esito.creati[0];
  uguale(c.bordi(sud).map(x => x.punti).slice(1), [[[0.15, 0.15], [2.45, 0.15]], [[2.55, 0.15], [4.85, 0.15]]], 'la faccia interna si interrompe dove arriva il tramezzo');
  const bt = c.bordi(t);
  assert.equal(bt.length, 2, 'il tramezzo ha solo i due fianchi');
  for (const x of bt) { vicino(x.punti[0][1], 0.15); vicino(x.punti[1][1], 3.85); }
  // due muri in fila: la testata in comune non si vede
  const d = cantiere(), fila = d.esegui('muro', { punti: [[0, 0], [2, 0], [5, 0]] }).esito.creati;
  uguale([d.bordi(fila[0]).length, d.bordi(fila[1]).length], [3, 3], 'due facce e una testata sola per ciascuno');
  // un muro da solo dentro un blocco o in anteprima si disegna senza guardare gli altri
  assert.equal(d.m('TIPI').muro.primitive({ tipo: 'muro', da: [0, 0], a: [2, 0], spessore: 0.3, filo: 'asse' }, d.doc).filter(x => !x.riempi).length, 4);
});

test('porta: apre il vano nel muro, anta e arco dalla parte giusta; mano e verso; non entra dove non sta', () => {
  const c = cantiere(), { m, doc } = c, [sud] = stanza(c);
  const e = c.esegui('porta', { muro: sud, distanza: 1, larghezza: 0.8, lato: [2, 2] });
  uguale([e.ok, e.messaggio], [true, 'Porta da 0,80 m nel muro ' + sud + ', a 1,00 m dal suo inizio']);
  const p = c.oggetto(e.esito.creati[0]);
  uguale([p.tipo, p.pos, p.larghezza, p.angolo, p.mano, p.verso, p.muro, p.anta, m('docLucido')(doc, p.lucido).nome], ['porta', [1, 0], 0.8, 0, 'sx', 1, sud, 'battente', 'APERTURE']);
  // il muro ora ha due tratti pieni, con gli stipiti
  const pieni = c.pieni(sud);
  uguale(pieni.map(x => [x.punti[0][0], x.punti[1][0]]), [[-0.15, 1], [1.8, 5.15]]);
  assert.ok(c.bordi(sud).some(x => JSON.stringify(x.punti) === JSON.stringify([[1, -0.15], [1, 0.15]])), 'stipite dalla parte del cardine');
  assert.equal(m('oggettiNelPunto')(doc, [1.4, 0], 0.01).length, 0, 'nel vano non c\'è muro');
  // anta dritta verso l'interno e arco di un quarto di giro, dal cardine sulla faccia interna
  const [anta, arco] = c.prim(p.id);
  uguale([anta.punti, arco.c, arco.r, arco.da, arco.a], [[[1, 0.15], [1, 0.95]], [1, 0.15], 0.8, 0, 90]);
  // mano destra, verso l'esterno: il vano sta prima del cardine, l'anta esce di sotto
  const q = c.oggetto(c.esegui('porta', { muro: sud, punto: [4, 0.1], larghezza: 0.7, mano: 'dx', verso: -1 }).esito.creati[0]);
  uguale([q.pos, q.mano, q.verso], [[4, 0], 'dx', -1]);
  const [anta2, arco2] = c.prim(q.id);
  uguale([anta2.punti, arco2.da, arco2.a], [[[4, -0.15], [4, -0.85]], 180, 270]);
  uguale(c.pieni(sud).map(x => [x.punti[0][0], x.punti[1][0]]), [[-0.15, 1], [1.8, 3.3], [4, 5.15]]);
  // specchiando una porta il verso si ribalta
  assert.equal(m('oggettoTrasformato')(doc, m('docOggetto')(doc, p.id), m('matSpecchia')([0, 0], [1, 0])).verso, -1);
  // errori detti a parole
  assert.match(c.esegui('porta', { muro: sud, distanza: 4.6 }).errore, /non sta in quel punto del muro, che è lungo 5,00 m/);
  assert.match(c.esegui('porta', { muro: sud, distanza: 1.5 }).errore, /c'è già un'apertura/);
  assert.match(c.esegui('porta', { muro: p.id, distanza: 1 }).errore, /non è un muro/);
  assert.match(c.esegui('porta', { punto: [20, 20] }).errore, /Nessun muro vicino/);
  assert.match(c.esegui('porta', { muro: sud }).errore, /Serve la posizione/);
  // a scala 1:50 l'anta ha il suo spessore
  c.lavoro.registro.esegui('Scala', t => t.documento({ scala: 50 }));
  uguale([c.prim(p.id)[0].chiusa, c.prim(p.id)[0].punti.length], [true, 4]);
});

test('finestra e apri muro: vano centrato sul punto, serramento con lo spessore del muro, vano senza anta', () => {
  const c = cantiere(), [sud, , nord] = stanza(c);
  const f = c.oggetto(c.esegui('finestra', { punto: [2.5, 0.05], larghezza: 1.2 }).esito.creati[0]);
  uguale([f.tipo, f.pos, f.larghezza, f.spessore, f.muro, f.angolo], ['finestra', [1.9, 0], 1.2, 0.3, sud, 0]);
  const [telaio, vetro] = c.prim(f.id);
  uguale([telaio.chiusa, telaio.punti, vetro.punti], [true, [[1.9, -0.15], [3.1, -0.15], [3.1, 0.15], [1.9, 0.15]], [[1.9, 0], [3.1, 0]]]);
  uguale(c.pieni(sud).map(x => [x.punti[0][0], x.punti[1][0]]), [[-0.15, 1.9], [3.1, 5.15]]);
  const v = c.oggetto(c.esegui('aprimuro', { muro: nord, distanza: 2, larghezza: 1 }).esito.creati[0]);
  uguale([v.tipo, v.anta, v.pos, v.angolo, v.muro], ['porta', 'nessuna', [3, 4], 180, nord]);
  uguale(c.prim(v.id).map(x => [x.p, !!x.tenue]), [['linea', true], ['linea', true]], 'due linee sottili sulle facce del muro, nessuna anta');
  assert.equal(c.pieni(nord).length, 2);
});

test('le aperture seguono il loro muro nello stesso passo; cancellato il muro restano segnalate', () => {
  const c = cantiere(), { m, doc, lavoro } = c, [sud, est] = stanza(c);
  const porta = c.esegui('porta', { muro: sud, distanza: 1, larghezza: 0.8 }).esito.creati[0], finestra = c.esegui('finestra', { muro: est, distanza: 1 }).esito.creati[0];
  const passi = lavoro.registro.fatti.length;
  // qualcuno sposta il muro (lo farà il comando Sposta): la porta lo segue, ed è lo stesso passo
  lavoro.registro.esegui('Sposta', t => t.cambia(sud, { da: [0, -1], a: [5, -1] }));
  uguale([c.oggetto(porta).pos, lavoro.registro.fatti.length, lavoro.registro.fatti.at(-1).ops.length], [[1, -1], passi + 1, 2]);
  assert.equal(c.pieni(sud).length, 2, 'il vano è ancora aperto');
  lavoro.registro.annulla();
  uguale([c.oggetto(porta).pos, c.oggetto(sud).da], [[1, 0], [0, 0]], 'un solo Annulla riporta muro e porta');
  lavoro.registro.ripeti();
  uguale(c.oggetto(porta).pos, [1, -1]);
  lavoro.registro.annulla();
  // ruotato e ispessito: la finestra gira con il muro e ne prende lo spessore
  lavoro.registro.esegui('Ruota', t => t.cambia(est, { da: [5, 0], a: [9, 0], spessore: 0.4 }));
  const f = c.oggetto(finestra);
  puntoVicino(f.pos, [6, 0]); vicino(f.angolo, 0); vicino(f.spessore, 0.4);
  lavoro.registro.annulla();
  // allungato dalla parte dell'inizio, sulla sua retta: la porta resta dov'è
  lavoro.registro.esegui('Estendi', t => t.cambia(sud, { da: [-2, 0] }));
  uguale([c.oggetto(porta).pos, lavoro.registro.fatti.at(-1).ops.length, c.pieni(sud).map(x => [x.punti[0][0], x.punti[1][0]])], [[1, 0], 1, [[-2, 1], [1.8, 5.15]]]);
  lavoro.registro.annulla();
  // se muro e porta si spostano insieme, nessuno tocca la porta una seconda volta
  lavoro.registro.esegui('Sposta tutto', t => { t.cambia(sud, { da: [0, -2], a: [5, -2] }); t.cambia(porta, { pos: [1, -2] }); });
  uguale([c.oggetto(porta).pos, lavoro.registro.fatti.at(-1).ops.length], [[1, -2], 2]);
  lavoro.registro.annulla();
  // in proposta succede lo stesso, e accettando resta un passo solo
  const p = m('propostaApri')(lavoro.registro, { titolo: 'Allarga' });
  p.registro.esegui('Sposta', t => t.cambia(sud, { da: [0, -0.5], a: [5, -0.5] }));
  uguale([semplice(m('docOggetto')(p.doc, porta)).pos, c.oggetto(porta).pos], [[1, -0.5], [1, 0]], 'nella copia la porta ha seguito, nel disegno vero non è cambiato nulla');
  p.accetta();
  uguale([c.oggetto(porta).pos, lavoro.registro.fatti.at(-1).nome, lavoro.registro.fatti.at(-1).ops.length], [[1, -0.5], 'Allarga', 2]);
  lavoro.registro.annulla();
  // cancellando il muro la porta resta, tratteggiata, e la riga di comando lo dice
  c.esegui('cancella', { oggetti: [sud] });
  assert.match(c.note.at(-1), new RegExp('^1 apertura è rimasta senza muro \\(' + porta + '\\)'));
  assert.ok(c.prim(porta).every(x => x.tipoLinea === 'tratteggiata' && x.tenue), 'si vede tratteggiata');
  // una porta su un lucido bloccato non si muove, e viene detto
  lavoro.registro.annulla();
  c.esegui('lucido', { azione: 'imposta', nome: 'APERTURE', bloccato: true });
  lavoro.registro.esegui('Sposta', t => t.cambia(sud, { da: [0, -1], a: [5, -1] }));
  uguale(c.oggetto(porta).pos, [1, 0]);
  assert.match(c.note.at(-1), /^1 apertura su un lucido bloccato non ha seguito il muro/);
  assert.ok(c.prim(porta).every(x => x.tenue), 'ora è fuori dal suo muro: segnalata');
});

test('vani: superficie netta da faccia a faccia, dimensioni, pareti con il loro lato, nomi dai testi', () => {
  const c = cantiere(), { doc } = c, muri = stanza(c);
  let e = c.esegui('vani');
  uguale([e.ok, e.passo, e.messaggio], [true, null, '1 vano. Vano 1: 17,39 m² (4,70 x 3,70 m)']);
  const v = e.esito.vani[0];
  uguale([v.nome, v.area, v.perimetro, v.rettangolare, v.dimensioni, v.centro, v.contorno, [...v.muri].sort()], ['Vano 1', 17.39, 16.8, true, [4.7, 3.7], [2.5, 2], [[4.85, 0.15], [4.85, 3.85], [0.15, 3.85], [0.15, 0.15]], [...muri].sort()]);
  uguale(v.pareti.map(p => [p.lato, p.lunghezza, p.muro]).sort(), [['est', 3.7, muri[1]], ['nord', 4.7, muri[2]], ['ovest', 3.7, muri[3]], ['sud', 4.7, muri[0]]]);
  // un tramezzo a 2,80 m dalla parete est divide il vano in due: è ciò che serve per "dividi la camera con un tramezzo"
  const est = v.pareti.find(p => p.lato === 'est'), x = est.da[0] - 2.8 - 0.05;
  c.esegui('muro', { punti: [[x, 0], [x, 4]], spessore: 0.1 });
  c.esegui('porta', { punto: [x, 1], larghezza: 0.8 });
  e = c.esegui('vani');
  uguale(e.esito.vani.map(w => [w.nome, w.area, w.dimensioni]), [['Vano 1', 6.66, [1.8, 3.7]], ['Vano 2', 10.36, [2.8, 3.7]]]);
  vicino(e.esito.totale, 17.02);
  assert.equal(e.esito.vani.every(w => w.aperture.length === 1), true, 'la porta del tramezzo è di tutti e due i vani');
  // i nomi: il testo scritto dentro; EV scrive ciò che manca e rinomina
  c.lavoro.registro.esegui('Testo', t => t.aggiungi({ tipo: 'testo', pos: [3, 3], testo: 'Camera 1' }));
  uguale(c.esegui('vani').esito.vani.map(w => w.nome), ['Vano 1', 'Camera 1']);
  // dare un nome al primo non rinumera il secondo, e un numero già scritto altrove non si ripete
  { const { m } = c, d = JSON.parse(JSON.stringify(doc)), testi = d.oggetti.filter(o => o.tipo === 'testo'); testi[0].pos = [1, 1]; uguale(m('edilVani')(d).map(w => w.nome), ['Camera 1', 'Vano 2']); testi[0].testo = 'Vano 2'; uguale(m('edilVani')(d).map(w => w.nome), ['Vano 2', 'Vano 3']); }
  uguale(c.esegui('vani', { punto: [4, 1] }).esito.vani.map(w => w.nome), ['Camera 1']);
  const prima = doc.oggetti.length;
  uguale([c.esegui('etichettavani', {}).messaggio, doc.oggetti.length - prima], ['2 vani etichettati', 1], 'due vani al posto della scritta di prima e di niente');
  assert.deepEqual(semplice(doc.oggetti.filter(o => o.tipo === 'vano').map(o => [o.nome, c.m('oggettoPrimitive')(doc, o).filter(p => p.p === 'testo').map(p => p.testo)])), [['Vano 1', ['Vano 1', '6,66 m²']], ['Camera 1', ['Camera 1', '10,36 m²']]]);
  assert.deepEqual(semplice(doc.oggetti.find(o => o.nome === 'Camera 1').pos), [3, 3], 'dove stava il testo');
  assert.equal(doc.oggetti.some(o => o.tipo === 'testo'), false);
  uguale([c.esegui('etichettavani', { vano: 'vano 1', nome: 'Bagno' }).messaggio, c.esegui('vani').esito.vani.map(w => w.nome)], ['Il vano vano 1 ora si chiama Bagno', ['Bagno', 'Camera 1']]);
  assert.equal(c.esegui('etichettavani', {}).codice, 'vuoto');
  // un vano si indica anche con un punto
  uguale(c.esegui('etichettavani', { punto: [4, 1], nome: 'Studio' }).messaggio, 'Il vano Camera 1 ora si chiama Studio');
  assert.match(c.esegui('etichettavani', { punto: [9, 9], nome: 'Studio' }).errore, /non sta in un vano chiuso/);
  c.lavoro.registro.annulla();
  assert.match(c.esegui('etichettavani', { vano: 'Cucina' }).errore, /Il vano Cucina non c'è\. Vani del disegno: Bagno, Camera 1/);
  // un disegno senza vani chiusi
  const d = cantiere();
  d.esegui('muro', { punti: [[0, 0], [4, 0], [4, 3]] });
  uguale(d.esegui('vani').messaggio, 'Nessun vano chiuso dai muri');
});

test('vani: muri a filo interno, vano a L, muri in fila sullo stesso lato', () => {
  // perimetro a filo interno: i punti indicati sono le facce che guardano dentro
  const c = cantiere();
  c.esegui('muro', { punti: [[0, 0], [4, 0], [4, 3], [0, 3]], chiudi: true, filo: 'sinistra' });
  uguale(c.esegui('vani').esito.vani.map(v => [v.area, v.dimensioni]), [[12, [4, 3]]]);
  uguale(c.pieni(c.doc.oggetti[0].id)[0].punti, [[-0.3, -0.3], [4.3, -0.3], [4, 0], [0, 0]], 'il corpo sta fuori, con l\'angolo a quartabuono');
  // una L di 6 x 5 con un quadrato di 3 x 2 tolto: 30 - 6 = 24 a filo interno
  const l = cantiere();
  l.esegui('muro', { punti: [[0, 0], [6, 0], [6, 3], [3, 3], [3, 5], [0, 5]], chiudi: true, filo: 'sinistra', spessore: 0.2 });
  const v = l.esegui('vani').esito.vani[0];
  uguale([v.area, v.rettangolare, v.dimensioni, v.contorno.length], [24, false, [6, 5], 6]);
  assert.equal(l.esegui('vani').messaggio, '1 vano. Vano 1: 24,00 m² (ingombro 6,00 x 5,00 m)');
  // il lato sud fatto di due muri in fila conta come una parete sola per il contorno
  const f = cantiere();
  f.esegui('muro', { punti: [[0, 0], [2, 0], [5, 0], [5, 4], [0, 4]], chiudi: true });
  uguale(f.esegui('vani').esito.vani.map(w => [w.area, w.contorno.length]), [[17.39, 4]]);
});

// nodi e stratigrafie: livelli 5, 10, 20 e, per il resto, quello di 1:50; le texture che usano viaggiano con loro
function controllaDettaglio(m, b, doc) {
  uguale([Object.keys(b.dettagli), b.vista], [['5', '10', '20'], 'sezione'], b.nome);
  const usate = new Set();
  for (const oggetti of [b.oggetti, ...Object.values(b.dettagli)]) {
    assert.ok(oggetti.length > 2, b.nome);
    for (const o of oggetti) { m('oggettoControlla')(o); if (o.texture) usate.add(o.texture); }
  }
  uguale(Object.keys(b.texture || {}).sort(), [...usate].sort(), b.nome + ': texture');
  assert.ok(!b.oggetti.some(o => o.tipo === 'testo'), b.nome + ': a 1:50 senza scritte');
  const rq = b.oggetti.flatMap(o => m('TIPI')[o.tipo].primitive(o, { ...doc, scala: 50, texture: b.texture })).reduce((r, p) => m('rqUnisci')(r, m('primIngombro')(p)), m('rqVuoto')());
  const [w, h] = [rq.x2 - rq.x1, rq.y2 - rq.y1];
  assert.ok(Math.abs(w - b.misure[0]) <= Math.max(0.25, b.misure[0] * 0.2) && Math.abs(h - b.misure[1]) <= Math.max(0.25, b.misure[1] * 0.2), `${b.nome}: disegnato ${w.toFixed(2)} x ${h.toFixed(2)}, dichiarato ${b.misure}`);
}
test('libreria: ogni blocco ha nome, categoria, misure, lucido e un disegno valido a ogni livello di scala', () => {
  const m = nucleo(), catalogo = m('LIB_CATALOGO'), doc = m('docNuovo')('Prova'), categorie = m('LIB_CATEGORIE').map(c => c[0]);
  assert.ok(catalogo.length >= 170, 'numero di blocchi: ' + catalogo.length);
  assert.equal(new Set(catalogo.map(v => v[0])).size, catalogo.length, 'nomi unici');
  const perCategoria = {};
  for (const [nome, titolo, categoria] of catalogo) {
    const b = semplice(m('libBlocco')(nome));
    perCategoria[categoria] = (perCategoria[categoria] || 0) + 1;
    assert.match(nome, /^[A-Z0-9-]+$/, nome);
    assert.ok(titolo.length <= 42 && b.descrizione.startsWith(titolo), nome + ': titolo breve e descrizione');
    assert.ok(categorie.includes(categoria) && (m('docLucido')(doc, b.lucido) || m('LIB_LUCIDI')[b.lucido]), nome + ': categoria e lucido consigliato esistono');
    uguale([b.nome, b.base, b.libreria, b.origine.nome, b.simbolo === !b.dettagli], [nome, [0, 0], true, nome, true]);
    if (b.dettagli && b.dettagli[5]) { controllaDettaglio(m, b, doc); continue; }   // nodi e stratigrafie
    const livelli = b.simbolo ? { 50: b.oggetti, 100: b.oggetti, 200: b.oggetti } : { ...b.dettagli, 100: b.oggetti };
    for (const [livello, oggetti] of Object.entries(livelli)) {
      assert.ok(oggetti.length > 0, nome + ' a 1:' + livello + ': ha dei segni');
      for (const o of oggetti) { assert.ok(m('TIPI')[o.tipo], nome + ': tipo ' + o.tipo); m('oggettoControlla')(o); }
    }
    assert.ok(livelli[50].length >= livelli[100].length && (livelli[100].length >= livelli[200].length || b.finoA.misura < 200), nome + ': il dettaglio cala con la scala');
    if (livelli[20]) assert.ok(livelli[20].length >= livelli[50].length, nome + ': a 1:20 ce n\'è almeno quanto a 1:50');
    // l'ingombro disegnato corrisponde alle misure dichiarate (per i simboli: millimetri sulla carta, cioè decimetri a 1:100)
    const rq = livelli[100].flatMap(o => m('TIPI')[o.tipo].primitive(o, { ...doc, texture: b.texture })).filter(p => p.p !== 'testo').reduce((r, p) => m('rqUnisci')(r, m('primIngombro')(p)), m('rqVuoto')());
    const k = b.simbolo ? 0.1 : 1, largo = (rq.x2 - rq.x1) / k, alto = (rq.y2 - rq.y1) / k;
    if (nome !== 'SCALA-GRAFICA') assert.ok(Math.abs(largo - b.misure[0]) <= Math.max(0.12, b.misure[0] * 0.2) && Math.abs(alto - b.misure[1]) <= Math.max(0.12, b.misure[1] * 0.2), `${nome}: disegnato ${largo.toFixed(2)} x ${alto.toFixed(2)}, dichiarato ${b.misure}`);
    if (b.muro) assert.ok(rq.y1 >= -1e-9 && (b.simbolo || Math.abs(rq.x1 + rq.x2) <= 0.1), nome + ': un blocco da parete sta sopra l\'asse X, a cavallo del punto d\'inserimento');
  }
  uguale(Object.keys(perCategoria).sort(), categorie.filter(c => c !== 'disegno' && c !== 'personali').sort());
  for (const [categoria, quanti] of Object.entries(perCategoria)) assert.ok(quanti >= 3, categoria + ': ' + quanti);
  // i blocchi chiesti per nome ci sono tutti
  for (const nome of ['WC', 'BIDET', 'LAVABO', 'DOCCIA-80X80', 'DOCCIA-70X120', 'VASCA-170X70', 'LAVATRICE', 'LAVELLO-1-VASCA', 'LAVELLO-2-VASCHE', 'PIANO-COTTURA', 'FRIGORIFERO', 'BASE-60', 'COLONNA-60', 'ARMADIO-A-MURO',
    'LETTO-SINGOLO', 'LETTO-MATRIMONIALE', 'COMODINO', 'ARMADIO-2-ANTE', 'TAVOLO-4-POSTI', 'TAVOLO-6-POSTI', 'SEDIA', 'DIVANO-2-POSTI', 'DIVANO-3-POSTI', 'POLTRONA', 'SCRIVANIA', 'TAVOLINO',
    'PRESA', 'PRESA-BIVALENTE', 'INTERRUTTORE', 'DEVIATORE', 'PUNTO-LUCE', 'PUNTO-LUCE-PARETE', 'QUADRO-ELETTRICO', 'PRESA-TV', 'PRESA-DATI', 'CAMPANELLO',
    'ACQUA-CALDA', 'ACQUA-FREDDA', 'SCARICO', 'RADIATORE-80', 'CALDAIA', 'COLLETTORE', 'SPLIT', 'NORD', 'QUOTA-ALTIMETRICA', 'SEZIONE', 'ASSE', 'SCALA-GRAFICA']) assert.ok(m('libBlocco')(nome), nome);
  // misure reali di qualche blocco
  uguale(['LETTO-MATRIMONIALE', 'LETTO-SINGOLO', 'VASCA-170X70', 'DOCCIA-70X120'].map(n => m('libBlocco')(n).misure), [[1.6, 2], [0.9, 2], [1.7, 0.7], [1.2, 0.7]]);
  // si trova per nome, per titolo, per un pezzo che ne indica uno solo
  uguale(['LAVABO', 'letto matrimoniale', 'vasca 170', 'quadro elettrico', 'letto', 'niente'].map(t => (m('libTrova')(doc, t) || {}).nome), ['LAVABO', 'LETTO-MATRIMONIALE', 'VASCA-170X70', 'QUADRO-ELETTRICO', undefined, undefined]);
});

test('inserisci: il blocco entra nel disegno con i suoi livelli; il dettaglio e la misura dei simboli seguono la scala', () => {
  const c = cantiere(), { m, doc, lavoro } = c;
  const e = c.esegui('inserisci', { blocco: 'lavabo', punto: [2, 1], angolo: 90 });
  uguale([e.ok, e.messaggio, e.esito.blocco], [true, 'Lavabo in 2,00; 1,00', 'LAVABO']);
  const o = c.oggetto(e.esito.creati[0]), b = semplice(doc.blocchi.LAVABO);
  uguale([o.tipo, o.blocco, o.pos, o.angolo, o.scala, m('docLucido')(doc, o.lucido).nome], ['inserimento', 'LAVABO', [2, 1], 90, 1, 'ARREDI']);
  uguale([b.categoria, b.libreria, b.misure, Object.keys(b.dettagli), b.oggetti.every(x => x.lucido === 'l1')], ['sanitari', true, [0.6, 0.48], ['20', '50', '200'], true], 'il blocco sta nel documento, come un blocco qualsiasi');
  uguale(m('oggettoIngombro')(doc, m('docOggetto')(doc, o.id)), { x1: 1.52, y1: 0.7, x2: 2, y2: 1.3 }, 'ruotato di 90 gradi: il muro è a destra');
  assert.equal(lavoro.registro.fatti.at(-1).ops.length, 2, 'blocco e inserimento nello stesso passo');
  c.esegui('inserisci', { blocco: 'LAVABO', punto: [4, 1] });
  assert.equal(lavoro.registro.fatti.at(-1).ops.length, 1, 'la seconda volta il blocco c\'è già');
  // il dettaglio segue la scala del disegno
  const segni = () => c.prim(o.id).length;
  const medio = segni();
  lavoro.registro.esegui('Scala', t => t.documento({ scala: 50 }));
  const fine = segni();
  lavoro.registro.esegui('Scala', t => t.documento({ scala: 200 }));
  const semplici = segni();
  assert.ok(fine > medio && medio > semplici, `${fine} > ${medio} > ${semplici}`);
  uguale([20, 35, 50, 70, 100, 150, 200, 500, 1000, 25000].map(m('libLivello')), [20, 20, 50, 50, 100, 100, 200, 500, 1000, 5000]);
  // un simbolo ha la stessa misura sulla carta: a 1:200 è il doppio che a 1:100
  const presa = c.esegui('inserisci', { blocco: 'PRESA', punto: [0, 0] }).esito.creati[0], alta = () => { const r = m('oggettoIngombro')(doc, m('docOggetto')(doc, presa)); return r.y2 - r.y1; };
  vicino(alta(), 0.8);
  lavoro.registro.esegui('Scala', t => t.documento({ scala: 100 }));
  vicino(alta(), 0.4);
  assert.equal(m('docLucido')(doc, c.oggetto(presa).lucido).nome, 'IMPIANTI');
  // il disegno si salva e si rilegge con i blocchi e i loro livelli
  const riletto = m('docControlla')(JSON.parse(JSON.stringify(doc)));
  uguale([Object.keys(riletto.blocchi), riletto.blocchi.LAVABO.dettagli[50].length, m('oggettoPrimitive')(riletto, riletto.oggetti[0]).length], [['LAVABO', 'PRESA'], b.dettagli[50].length, medio]);
  // errori
  assert.match(c.esegui('inserisci', { blocco: 'ASTRONAVE', punto: [0, 0] }).errore, /Il blocco ASTRONAVE non c'è/);
  assert.match(c.esegui('inserisci', { blocco: 'WC' }).errore, /Serve il punto d'inserimento, oppure il nome di un vano/);
});

test('inserisci: specchio, appoggio al muro, vano e parete; in proposta è un passo solo', () => {
  const c = cantiere(), { m, doc, lavoro } = c;
  stanza(c);
  // appoggio al muro: il blocco va sulla faccia più vicina e si gira verso la stanza
  let e = c.esegui('inserisci', { blocco: 'WC', punto: [4.6, 2], aggancia: true });
  uguale([e.esito.posizione, e.esito.angolo], [[4.85, 2], 90]);
  uguale(m('oggettoIngombro')(doc, m('docOggetto')(doc, e.esito.creati[0])), { x1: 4.28, y1: 1.81, x2: 4.85, y2: 2.19 }, 'la cassetta contro il muro a est, il vaso verso la stanza');
  e = c.esegui('inserisci', { blocco: 'WC', punto: [2.5, 2], aggancia: true });
  uguale([e.ok, e.errore], [false, 'Nessun muro entro 0,50 m da 2,50; 2,00: avvicina il punto alla faccia del muro, oppure togli aggancia'], 'lontano dai muri lo dice');
  uguale(c.esegui('inserisci', { blocco: 'WC', punto: [2.5, 2] }).esito.posizione, [2.5, 2]);
  c.lavoro.registro.annulla();
  // in un vano: un blocco da parete va a metà della parete più lunga senza aperture, uno libero al centro
  c.esegui('finestra', { punto: [2.5, 4] });
  e = c.esegui('inserisci', { blocco: 'letto matrimoniale', vano: 'Vano 1' });
  uguale([e.ok, e.esito.posizione, e.esito.angolo, e.messaggio], [true, [2.5, 0.15], 0, 'Letto matrimoniale 1,60 x 2,00 in 2,50; 0,15, nel vano Vano 1']);
  e = c.esegui('inserisci', { blocco: 'ARMADIO-2-ANTE', vano: 'Vano 1', parete: 'est' });
  uguale([e.esito.posizione, e.esito.angolo], [[4.85, 2], 90]);
  uguale(c.esegui('inserisci', { blocco: 'TAVOLO-4-POSTI', vano: 'Vano 1' }).esito.posizione, [2.5, 2]);
  assert.match(c.esegui('inserisci', { blocco: 'WC', vano: 'Soggiorno' }).errore, /Il vano Soggiorno non c'è/);
  // specchio: il blocco ribaltato da destra a sinistra
  const dritto = c.esegui('inserisci', { blocco: 'LAVELLO-GOCCIOLATOIO', punto: [10, 0] }).esito.creati[0], rovescio = c.esegui('inserisci', { blocco: 'LAVELLO-GOCCIOLATOIO', punto: [10, 0], specchio: true }).esito.creati[0];
  const vasca = id => { const punti = c.prim(id).find(x => x.punti && x.punti.length > 10).punti; return punti.reduce((s, p) => s + p[0], 0) / punti.length; };
  assert.ok(vasca(dritto) < 9.8 && vasca(rovescio) > 10.2 && c.oggetto(rovescio).specchio === true, 'la vasca passa da sinistra a destra');
  // specchiare un inserimento con una matrice dà lo stesso disegno che specchiare i suoi segni
  const asse = m('matSpecchia')([0, 0], [1, 2]), o = m('docOggetto')(doc, dritto), attesi = semplice(m('oggettoPrimitive')(doc, o)).filter(x => x.punti).map(x => x.punti.map(p => m('matPunto')(asse, p)));
  const avuti = semplice(m('TIPI').inserimento.primitive(m('oggettoTrasformato')(doc, o, asse), doc)).filter(x => x.punti).map(x => x.punti);
  attesi.forEach((punti, i) => punti.forEach((p, j) => { assert.ok(Math.hypot(p[0] - avuti[i][j][0], p[1] - avuti[i][j][1]) < 1e-6, 'segno ' + i); }));
  // dall'assistente, in proposta: blocco e inserimento entrano con un solo passo
  const passi = lavoro.registro.fatti.length, p = m('propostaApri')(lavoro.registro, { titolo: 'Metti una poltrona' });
  e = c.esegui('inserisci', { blocco: 'POLTRONA', vano: 'Vano 1', parete: 'ovest' }, { fonte: 'assistente', proposta: p });
  uguale([e.ok, !!doc.blocchi.POLTRONA, p.differenze().aggiunti.length], [true, false, 1]);
  p.accetta();
  uguale([!!doc.blocchi.POLTRONA, lavoro.registro.fatti.length], [true, passi + 1]);
  lavoro.registro.annulla();
  uguale([!!doc.blocchi.POLTRONA, doc.oggetti.some(x => x.blocco === 'POLTRONA')], [false, false]);
});

test('blocco e libreria: la selezione diventa un blocco del disegno; l\'elenco si legge da macchina', () => {
  const c = cantiere(), { m, doc } = c;
  const linee = c.esegui('linea', { punti: [[1, 1], [2, 1], [2, 2]] }).esito.creati, cerchio = c.esegui('cerchio', { centro: [1.5, 1.5], raggio: 0.2 }).esito.creati[0];
  const e = c.esegui('blocco', { nome: ' Isola ', oggetti: [...linee, cerchio], descrizione: 'Isola della cucina' });
  uguale([e.ok, e.messaggio, e.esito.base, e.esito.tolti.length], [true, 'Blocco Isola creato con 3 oggetti', [1, 1], 3]);
  uguale([doc.oggetti.length, c.oggetto(e.esito.creati[0]).blocco, c.oggetto(e.esito.creati[0]).pos, doc.blocchi.Isola.oggetti.length, doc.blocchi.Isola.oggetti.some(o => 'id' in o), doc.blocchi.Isola.misure], [1, 'Isola', [1, 1], 3, false, [1, 1]]);
  uguale(m('oggettoIngombro')(doc, doc.oggetti[0]), { x1: 1, y1: 1, x2: 2, y2: 2 }, 'al posto degli oggetti c\'è il blocco, nello stesso punto');
  assert.equal(c.esegui('inserisci', { blocco: 'isola', punto: [5, 5] }).ok, true, 'si inserisce come gli altri');
  c.lavoro.registro.annulla(); c.lavoro.registro.annulla();
  uguale([doc.oggetti.length, Object.keys(doc.blocchi)], [3, []], 'un Annulla toglie il blocco e riporta gli oggetti');
  c.lavoro.registro.ripeti();
  assert.match(c.esegui('blocco', { nome: 'Isola', oggetti: [doc.oggetti[0].id] }).errore, /Esiste già un blocco Isola/);
  assert.match(c.esegui('blocco', { nome: 'lavabo', oggetti: [doc.oggetti[0].id] }).errore, /è di un blocco della libreria/);
  assert.equal(c.esegui('blocco', { nome: 'Copia', oggetti: [doc.oggetti[0].id], sostituisci: false, base: [0, 0] }).esito.tolti, undefined);
  // LIBRERIA: sola lettura, con i blocchi della libreria e quelli del disegno
  const l = c.esegui('libreria');
  uguale([l.ok, l.passo, l.esito.blocchi.length, l.esito.livello, l.esito.categorie.at(-1)], [true, null, m('LIB_CATALOGO').length + 2, 100, { id: 'disegno', titolo: 'Del disegno', blocchi: 2 }]);
  uguale(l.esito.blocchi.find(b => b.nome === 'LETTO-MATRIMONIALE'), { nome: 'LETTO-MATRIMONIALE', titolo: 'Letto matrimoniale 1,60 x 2,00', categoria: 'arredi', descrizione: 'Letto matrimoniale 1,60 x 2,00, 1,60 x 2,00 m', misure: [1.6, 2], lucido: 'ARREDI', daParete: true, simbolo: false, nelDisegno: false, famiglia: 'letto', variante: { larghezza: 1.6 }, finoA: { misura: 500, segno: 500 }, fonte: [{ testo: 'propria' }], vista: 'pianta', scale: [20, 500] });
  uguale(l.esito.blocchi.find(b => b.nome === 'Isola'), { nome: 'Isola', titolo: 'Isola', categoria: 'disegno', descrizione: 'Isola della cucina', misure: [1, 1], lucido: null, daParete: false, simbolo: false, nelDisegno: true, famiglia: null, variante: null, finoA: null, fonte: [{ testo: 'disegno' }], vista: 'pianta', scale: [20, 20000] });
  uguale([c.esegui('libreria', { categoria: 'elettrico' }).esito.blocchi.length, c.esegui('libreria', { cerca: 'letto' }).esito.blocchi.map(b => b.nome)], [109, ['LETTO-80', 'LETTO-SINGOLO', 'LETTO-PIAZZA-E-MEZZA', 'LETTO-140', 'LETTO-MATRIMONIALE', 'LETTO-180', 'LETTO-DEGENZA', 'LETTO-A-CASTELLO', 'LETTO-ESTRAIBILE', 'LETTO-A-SCOMPARSA-90', 'LETTO-A-SCOMPARSA-160', 'LETTO-A-SCOMPARSA-ORIZZONTALE', 'DIVANO-LETTO']]);
  assert.match(c.esegui('libreria', { categoria: 'giardino' }).errore, /i valori ammessi sono sanitari, cucina/);
});

test('comandi guidati dalla riga di comando: muro con opzioni, porta con due clic, inserisci con ruota e specchia, blocco', () => {
  const c = cantiere(), { m, doc, lavoro } = c, s = lavoro.sessione;
  // MURO: l'esempio della Guida, poi le opzioni
  c.riga('MU 0;0 5;0 @0;4', '');
  uguale([doc.oggetti.map(o => [o.tipo, o.da, o.a, o.spessore]), lavoro.registro.fatti.length, s.attiva()], [[['muro', [0, 0], [5, 0], 0.3], ['muro', [5, 0], [5, 4], 0.3]], 1, null]);
  c.riga('MU T F S');
  assert.match(s.invito(), /^MURO {2}Primo punto \(spessore 0,10, filo sinistra\) \[Spessore\/Filo\/Perimetrale\/Tramezzo\/Strati\]:$/);
  assert.equal(s.anteprima([1, 1]).length, 0);
  c.riga('5;4 0;4');
  uguale(s.anteprima([0, 0]), [{ tipo: 'muro', da: [0, 4], a: [0, 0], spessore: 0.1, filo: 'sinistra' }]);
  c.riga('0;0 I');
  assert.equal(doc.oggetti.length, 3, 'Indietro toglie l\'ultimo tratto');
  c.riga('0;2 C');
  uguale([doc.oggetti.length, doc.oggetti.at(-1).da, doc.oggetti.at(-1).a, s.attiva(), lavoro.registro.fatti.length], [5, [0, 2], [5, 4], null, 2], 'Chiudi torna al primo punto del comando');
  c.esegui('cancella', { oggetti: [doc.oggetti.at(-1).id, doc.oggetti.at(-2).id] });
  c.esegui('muro', { punti: [[0, 4], [0, 0]] });
  c.riga('MU P F A', ''); s.interrompi();
  // PORTA: un clic sul muro per il cardine, uno dalla parte in cui apre (che sceglie anche la mano)
  const sud = doc.oggetti[0].id;
  c.riga('PO L 0,90');
  assert.match(s.invito(), /^PORTA {2}Muro, nel punto del cardine \(larghezza 0,90\) \[Larghezza\/Anta\]:$/);
  s.punto([3, 0.1], doc.oggetti[2].id === sud ? null : sud);
  assert.match(s.invito(), /^PORTA {2}Da che parte apre:$/);
  uguale(s.anteprima([2, 1]).map(o => [o.tipo, o.pos, o.mano, o.verso]), [['porta', [3, 0], 'dx', 1]]);
  s.punto([2, 1]);
  const porta = doc.oggetti.at(-1);
  uguale([porta.tipo, porta.pos, porta.larghezza, porta.mano, porta.verso, porta.muro, s.attiva()], ['porta', [3, 0], 0.9, 'dx', 1, sud, null]);
  // un clic su qualcosa che non è un muro non fa danni
  c.riga('FIN'); s.punto([2.5, 0.5], porta.id);
  assert.match(c.storia().at(-1), /Quello non è un muro/);
  s.punto([1, 0], sud);
  uguale([doc.oggetti.at(-1).tipo, doc.oggetti.at(-1).pos], ['finestra', [0.4, 0]]);
  c.riga('AM', sud, '4,5;0');
  uguale([doc.oggetti.at(-1).anta, doc.oggetti.at(-1).pos], ['nessuna', [4.05, 0]], 'con l\'id scritto, il punto viene chiesto dopo');
  // INSERISCI: l'esempio della Guida; poi opzioni e appoggio al muro durante l'inserimento
  c.riga('I LETTO-MATRIMONIALE 2;3');
  uguale([doc.oggetti.at(-1).blocco, doc.oggetti.at(-1).pos, s.attiva()], ['LETTO-MATRIMONIALE', [2, 3], null]);
  c.riga('I WC');
  assert.match(s.invito(), /^INSERISCI BLOCCO {2}Punto d'inserimento di WC \[Ruota\/Specchia\/Angolo\/Fattore\/Libero\]:$/);
  uguale(s.anteprima([4.6, 2]).map(o => [o.pos, o.angolo]), [[[4.85, 2], 90]], 'vicino al muro l\'anteprima ci si appoggia');
  c.riga('R S');
  uguale(s.anteprima([2.5, 1]).map(o => [o.pos, o.angolo, o.specchio]), [[[2.5, 0.15], 90, true]], 'anche da lontano sta contro il muro più vicino');
  c.riga('L');
  uguale(s.anteprima([4.6, 2]).map(o => o.pos), [[4.6, 2]], 'Libero spegne l\'appoggio');
  c.riga('M A 45 4,6;2');
  uguale([doc.oggetti.at(-1).blocco, doc.oggetti.at(-1).pos, doc.oggetti.at(-1).angolo, doc.oggetti.at(-1).specchio], ['WC', [4.85, 2], 135, true]);
  c.riga('I', '');
  assert.match(s.invito(), /Punto d'inserimento di WC/, 'Invio a vuoto ripropone l\'ultimo blocco');
  s.interrompi();
  c.riga('I NIENTE');
  assert.match(c.storia().at(-1), /^errore: Il blocco NIENTE non c'è/);
  // BLOCCO: nome, selezione, punto base
  const letto = doc.oggetti.find(o => o.blocco === 'LETTO-MATRIMONIALE').id;
  c.riga('B ZONA-NOTTE', letto, '', '2;3');
  uguale([doc.blocchi['ZONA-NOTTE'].base, doc.blocchi['ZONA-NOTTE'].oggetti.length, doc.oggetti.at(-1).blocco], [[2, 3], 1, 'ZONA-NOTTE']);
  // VA, EV e LIB partono subito
  c.riga('VA');
  assert.match(c.storia().at(-1), /^esito: 1 vano\. Vano 1: /);
  c.riga('LIB');
  assert.match(c.storia().at(-1), /^esito: \d+ voci: Sanitari e bagno 23/);
  c.riga('EV', '');
  assert.match(c.storia().at(-1), /^esito: 1 vano etichettato/);
});

test('i comandi dell\'edilizia si descrivono da soli: sigle, esempi, strumenti per l\'assistente, voci della Guida', () => {
  const m = nucleo(), sigle = { muro: 'MU', porta: 'PO', finestra: 'FIN', portafinestra: 'PF', aprimuro: 'AM', pilastro: 'PIL', vani: 'VA', etichettavani: 'EV', inserisci: 'I', libreria: 'LIB', blocco: 'B' };
  for (const [nome, sigla] of Object.entries(sigle)) {
    const def = m('comandoTrova')(sigla), d = m('comandoDescrizione')(def), voce = m('aiutoComando')(def);
    assert.equal(def.nome, nome);
    assert.ok(d.aiuto.esempio.startsWith(sigla + ' '), nome + ': l\'esempio comincia con la sigla');
    assert.ok(d.aiuto.breve.length > 20 && d.aiuto.passi.length >= 1 && voce.come.startsWith('1. '), nome + ': testi di aiuto');
    assert.equal(d.schema.additionalProperties, false);
    for (const par of Object.values(def.parametri)) assert.ok(par.descrizione.length > 10);
  }
  const strumenti = m('comandiStrumenti')().map(s => s.name);
  for (const nome of ['edilizia_muro', 'edilizia_porta', 'edilizia_finestra', 'edilizia_aprimuro', 'edilizia_portafinestra', 'edilizia_pilastro', 'interroga_vani', 'edilizia_etichettavani', 'blocchi_inserisci', 'blocchi_libreria', 'blocchi_blocco']) assert.ok(strumenti.includes(nome), nome);
  uguale(['vani', 'libreria'].map(n => m('COMANDI')[n].solaLettura), [true, true]);
  uguale(m('comandoSchema')(m('COMANDI').inserisci).required, ['blocco']);
  uguale(m('GRUPPI').edilizia, { ordine: 15, tavolozza: true, id: 'edilizia', titolo: 'Edilizia' });
  // tipi con i campi del contratto
  uguale(['muro', 'porta', 'finestra', 'pilastro'].map(t => Object.keys(m('TIPI')[t].campi)), [['da', 'a', 'spessore', 'filo', 'arco', 'altezza', 'tipologia', 'rovescio'], ['pos', 'larghezza', 'angolo', 'mano', 'verso', 'anta', 'vetrata', 'altezza', 'tipologia', 'muro'], ['pos', 'larghezza', 'angolo', 'spessore', 'altezza', 'davanzale', 'tipologia', 'muro'], ['pos', 'forma', 'larghezza', 'profondita', 'angolo', 'altezza', 'tipologia']]);
  uguale(m('oggettoDescrivi')(m('docNuovo')('x'), { id: 'o1', tipo: 'muro', lucido: 'l2', da: [0, 0], a: [4.4, 0], spessore: 0.3, filo: 'asse' }), 'Muro su MURI, 4,40 m');
});
