// Prove delle polilinee con lati curvi, senza browser. I numeri si rifanno a mano: mezzi giri e quarti di giro di raggio tondo.
// Forma dei dati: docs/contratti.md, C2 ("archi": per ogni punto la tangente di un quarto dell'angolo del lato che comincia lì).
import test from 'node:test';
import assert from 'node:assert/strict';
import { nucleo, banchetto, semplice } from './carica.mjs';

const vicino = (a, b, perche = '', entro = 1e-9) => assert.ok(Math.abs(a - b) <= entro, `${a} non è ${b} ${perche}`);
const uguale = (a, b, perche) => assert.deepEqual(semplice(a), semplice(b), perche);
const tondo = v => JSON.parse(JSON.stringify(v, (k, n) => (typeof n === 'number' ? Math.round(n * 1e6) / 1e6 + 0 : n)));
const Q = Math.SQRT2 - 1;   // un quarto di giro
function banco() {
  const b = banchetto(), { m, doc } = b;
  m('edilSegui')(b.lavoro.registro);
  const fai = (nome, argomenti) => { const e = b.esegui(nome, argomenti); assert.equal(e.ok, true, nome + ': ' + e.errore); return semplice(e.esito); };
  const no = (nome, argomenti, come) => { const e = b.esegui(nome, argomenti); assert.equal(e.ok, false, nome); assert.match(e.errore, come); };
  const metti = dati => { let id; b.lavoro.registro.esegui('Prova', t => { id = t.aggiungi(dati); }); return id; };
  const mis = o => Object.fromEntries(m('TIPI')[o.tipo].misure(o, doc).map(x => [x.titolo, x.valore]));
  return { ...b, fai, no, metti, mis, o: id => tondo(semplice(m('docOggetto')(doc, id))), vera: id => m('docOggetto')(doc, id), prim: id => m('oggettoPrimitive')(doc, m('docOggetto')(doc, id)) };
}
// uno stadio: due lati dritti lunghi 4 e due mezzi giri di raggio 1, in senso antiorario
const STADIO = { tipo: 'polilinea', punti: [[0, 0], [4, 0], [4, 2], [0, 2]], archi: [0, 1, 0, 1], chiusa: true };

test('un lato curvo: centro, raggio, verso, punti intermedi; mezzo giro, un quarto, più di mezzo giro', () => {
  const m = nucleo(), t = m('disTondo');
  uguale(tondo(t([1, 0], [-1, 0], 1)), { c: [0, 0], r: 1, da: 0, a: 180, orario: false });
  uguale(tondo(t([1, 0], [-1, 0], -1)), { c: [0, 0], r: 1, da: 180, a: 0, orario: true }, 'in senso orario passa da sotto');
  const quarto = t([1, 0], [0, 1], Q); vicino(quarto.r, 1); vicino(m('arcoAmpiezza')(quarto.da, quarto.a), 90); vicino(Math.hypot(...quarto.c), 0);
  const grande = m('disPiega')(270);   // tre quarti di giro da (1,0) a (0,-1)
  vicino(grande, 1 + Math.SQRT2); const tq = t([1, 0], [0, -1], grande); vicino(tq.r, 1); vicino(Math.hypot(...tq.c), 0); vicino(m('arcoAmpiezza')(tq.da, tq.a), 270);
  vicino(m('disAmpiezza')(-grande), 270);
  const g = { punti: [[1, 0], [0, -1]], archi: [grande] };
  uguale(tondo([1 / 3, 2 / 3].map(f => m('disPuntoLato')(g, 0, f))), [[0, 1], [-1, 0]]);
  vicino(m('disFrazione')(g, 0, [-5, 0]), 2 / 3); vicino(m('disLungo')(g), 1.5 * Math.PI);
  // per tre punti, in tutti e due i versi e oltre il mezzo giro
  vicino(m('disPiegaTre')([1, 0], [0, 1], [-1, 0]), 1); vicino(m('disPiegaTre')([1, 0], [0, -1], [-1, 0]), -1);
  vicino(m('disPiegaTre')([1, 0], [-1, 0], [0, -1]), grande); assert.equal(m('disPiegaTre')([0, 0], [1, 1], [2, 2]), 0, 'tre punti in fila: dritto');
  // tangente: partendo verso l'alto da (1,0) si arriva in (-1,0) con mezzo giro
  vicino(m('disPiegaTangente')(90, [1, 0], [-1, 0]), 1); vicino(m('disPiegaTangente')(90, [1, 0], [0, 1]), Q); assert.equal(m('disPiegaTangente')(0, [0, 0], [-1, 0]), null);
  vicino(m('disDirezione')(g, 0), 90); vicino(m('disDirezione')(g, 0, true), 0, 'dopo 270 gradi si punta verso destra', 1e-6);
});

test('area e lunghezza esatte: stadio, cerchio di due lati, segmento tolto, coordinate grandi', () => {
  const b = banco(), area = dati => { const o = b.vera(b.metti(dati)); return b.mis(o); };
  let r = area(STADIO); vicino(r.Area, 8 + Math.PI); vicino(r.Lunghezza, 8 + 2 * Math.PI);
  r = area({ tipo: 'polilinea', punti: [[1, 0], [-1, 0]], archi: [1, 1], chiusa: true }); vicino(r.Area, Math.PI); vicino(r.Lunghezza, 2 * Math.PI);
  r = area({ tipo: 'polilinea', punti: [[0, 0], [2, 0], [2, 2], [0, 2]], archi: [-1, 0, 0, 0], chiusa: true }); vicino(r.Area, 4 - Math.PI / 2, 'il mezzo cerchio rientra');
  // a cinque milioni di metri dall'origine (coordinate di una mappa) restano nove cifre buone
  const lontano = [2.3e6, 5.1e6], sposta = p => [p[0] + lontano[0], p[1] + lontano[1]];
  r = area({ ...STADIO, punti: STADIO.punti.map(sposta) }); vicino(r.Area, 8 + Math.PI, '', 1e-7); vicino(r.Lunghezza, 8 + 2 * Math.PI, '', 1e-7);
  const tre = b.m('disArcoTrePunti')(...[[1, 0], [0, 1], [-1, 0]].map(sposta)); vicino(tre.raggio, 1, '', 1e-8); vicino(tre.centro[0], lontano[0], '', 1e-8);
  // una polilinea aperta con gli archi ha solo la lunghezza
  uguale(Object.keys(area({ tipo: 'polilinea', punti: [[0, 0], [1, 0]], archi: [1, 0] })), ['Lunghezza']);
});

test('un disegno di prima non cambia, e un elenco di archi che non torna con i punti non piega nulla', () => {
  const b = banco(), id = b.metti({ tipo: 'polilinea', punti: [[0, 0], [4, 0], [4, 2]] });
  uguale(b.prim(id), [{ p: 'linea', punti: [[0, 0], [4, 0], [4, 2]], chiusa: false }]); assert.equal('archi' in b.o(id), false);
  // una versione che non conosce gli archi ha aggiunto un vertice: la figura si vede con i lati dritti
  const rotta = b.metti({ ...STADIO, punti: [...STADIO.punti, [-1, 1]] }); assert.equal('archi' in b.prim(rotta)[0], false); vicino(b.mis(b.vera(rotta)).Area, 9);
  assert.throws(() => b.metti({ ...STADIO, archi: ['a', 0, 0, 0] }), /archi/i);
  const doc = b.m('docControlla')(JSON.parse(JSON.stringify(semplice(b.doc)))); uguale(doc.oggetti.length, 2); uguale(doc.versione, 1, 'la versione del documento non sale');
});

test('ingombro, clic, riquadri e agganci seguono la curva, non la corda', () => {
  const b = banco(), m = b.m, id = b.metti(STADIO), o = b.vera(id);
  uguale(tondo(m('oggettoIngombro')(b.doc, o)), { x1: -1, y1: 0, x2: 5, y2: 2 });
  vicino(m('oggettoDistanza')(b.doc, o, [5, 1]), 0); vicino(m('oggettoDistanza')(b.doc, o, [4, 1]), 1, 'sulla corda non c\'è nulla');
  assert.equal(m('oggettoTocca')(b.doc, o, { x1: 4.9, y1: 0.9, x2: 5.1, y2: 1.1 }), true); assert.equal(m('oggettoTocca')(b.doc, o, { x1: 3.8, y1: 0.8, x2: 4.2, y2: 1.2 }), false);
  const punti = m('TIPI').polilinea.agganci(o, b.doc), dove = tipo => tondo(punti.filter(a => a.tipo === tipo).map(a => a.p));
  uguale(dove('medio'), [[2, 0], [5, 1], [2, 2], [-1, 1]]); uguale(dove('centro'), [[4, 1], [0, 1]]);
  // incroci esatti fra il mezzo giro e una retta
  uguale(tondo(m('primIncroci')(b.prim(id)[0], { p: 'linea', punti: [[3, 1], [9, 1]] })), [[5, 1]]);
  // il mezzo giro si aggancia sulla curva
  const t = m('aggTrova')(b.doc, [5.02, 1.3], 0.2, { attivi: { presso: true } }); if (t) vicino(Math.hypot(t.p[0] - 4, t.p[1] - 1), 1);
});

test('sposta, ruota, scala e specchia: lo specchio inverte il verso degli archi, il resto no', () => {
  const b = banco(), quarto = { tipo: 'polilinea', punti: [[1, 0], [0, 1], [-3, 1]], archi: [Q, 0, 0] }, id = b.metti(quarto);
  b.fai('specchia', { oggetti: [id], da: [0, 0], a: [0, 1], cancella: true });
  uguale(b.o(id).archi, [-0.414214, 0, 0]); uguale(b.o(id).punti, [[-1, 0], [0, 1], [3, 1]]);
  uguale(tondo(b.m('primLati')(b.prim(id)[0])[0]), { p: 'arco', c: [0, 0], r: 1, da: 90, a: 180, orario: true });
  b.fai('ruota', { oggetti: [id], centro: [0, 0], angolo: 90 }); uguale(b.o(id).archi, [-0.414214, 0, 0]); uguale(b.o(id).punti[1], [-1, 0]);
  const s = b.metti(STADIO); b.fai('scala', { oggetti: [s], centro: [0, 0], fattore: 2 }); vicino(b.mis(b.vera(s)).Area, 4 * (8 + Math.PI));
});

test('offset: dentro e fuori, spigoli fra dritto e curvo, arco che sparisce, distanza troppo grande', () => {
  const b = banco(), id = b.metti(STADIO), fai = (distanza, lato, o = id) => { const e = b.fai('offset', { oggetto: o, distanza, lato }); return b.vera(e.creati[0]); };
  let o = fai(0.5, [2, -3]); vicino(b.mis(o).Area, 4 * 3 + Math.PI * 2.25); uguale(tondo(o.punti), [[0, -0.5], [4, -0.5], [4, 2.5], [0, 2.5]]);
  o = fai(0.5, [2, 1]); vicino(b.mis(o).Area, 4 * 1 + Math.PI * 0.25);
  b.no('offset', { oggetto: id, distanza: 1.5, lato: [2, 1] }, /troppo grande/);
  // cerchio di due lati: resta un cerchio concentrico
  const c = b.metti({ tipo: 'polilinea', punti: [[1, 0], [-1, 0]], archi: [1, 1], chiusa: true }); vicino(b.mis(fai(0.25, [0, 0], c)).Area, Math.PI * 0.5625); b.no('offset', { oggetto: c, distanza: 1, lato: [0, 0] }, /più grande del raggio/);
  // rettangolo raccordato di raggio 0,20 verso l'interno di 0,30: gli archi spariscono e restano gli spigoli
  const r = b.metti({ tipo: 'polilinea', chiusa: true, punti: [[0.2, 0], [3.8, 0], [4, 0.2], [4, 1.8], [3.8, 2], [0.2, 2], [0, 1.8], [0, 0.2]], archi: [0, Q, 0, Q, 0, Q, 0, Q] });
  o = fai(0.3, [2, 1], r); assert.equal(o.archi, undefined); uguale(tondo(o.punti).map(p => p.join()).sort(), ['0.3,0.3', '0.3,1.7', '3.7,0.3', '3.7,1.7']); vicino(b.mis(o).Area, 3.4 * 1.4);
  // mezzaluna: una corda dritta e un mezzo giro. Fuori, ai due spigoli vivi, la retta y = -0,10 non incontra il cerchio più grande oltre la distanza: lo incontra vicino
  const d = b.metti({ tipo: 'polilinea', chiusa: true, punti: [[-1, 0], [1, 0]], archi: [0, 1] }); o = fai(0.1, [0, -1], d);
  uguale(tondo(o.punti), [[-1.095445, -0.1], [1.095445, -0.1]]); vicino(Math.hypot(...o.punti[0]), 1.1);
  // aperta: retta e quarto di giro tangente
  const a = b.metti({ tipo: 'polilinea', punti: [[0, 0], [2, 0], [3, 1]], archi: [0, Q, 0] }); o = fai(0.5, [0, 1], a); uguale(tondo(o.punti), [[0, 0.5], [2, 0.5], [2.5, 1]]); vicino(o.archi[1], Q);
});

test('offset che apre uno spigolo fra due archi: se non si incontrano li unisce un arco intorno al vertice', () => {
  const b = banco(), id = b.metti({ tipo: 'polilinea', punti: [[0, 0], [2, 0], [4, 0]], archi: [1, 1, 0] });   // due mezzi giri appesi, con una cuspide in (2,0)
  const e = b.fai('offset', { oggetto: id, distanza: 0.5, lato: [1, -2] }), o = b.vera(e.creati[0]);
  uguale(tondo(o.punti[0]), [-0.5, 0]); uguale(tondo(o.punti.at(-1)), [4.5, 0]);
  // da sotto i due cerchi di raggio 1,50 e centri (1,0) e (3,0) si incontrano in (2, -1,118034)
  uguale(tondo(o.punti[1]), [2, -1.118034]); assert.equal(o.punti.length, 3);
  // quadrante che si chiude su sé stesso: dalla parte larga il vertice si arrotonda
  const v = b.metti({ tipo: 'polilinea', punti: [[0, 1], [1, 0], [0, -1]], archi: [-Q, -Q, 0] }), f = b.vera(b.fai('offset', { oggetto: v, distanza: 0.2, lato: [3, 0] }).creati[0]);
  for (const x of b.m('disSpezzata')(b.m('disGiro')(f.punti, f.archi, false), 3)) { const d = b.m('disPosto')(b.m('disGiro')(b.vera(v).punti, b.vera(v).archi, false), x).d; assert.ok(d > 0.2 - 1e-6 && d < 0.6, 'la parallela sta a 0,20 o più: ' + d); }
});

test('taglia, estendi, spezza e dividi su un lato curvo', () => {
  const b = banco(), id = b.metti(STADIO), muro = b.metti({ tipo: 'linea', da: [-9, 1], a: [9, 1] });
  b.fai('taglia', { oggetto: id, punto: [2, 0], limiti: [muro] });   // via la metà di sotto: restano due quarti di giro e il lato alto
  let o = b.o(id); uguale(o.punti, [[5, 1], [4, 2], [0, 2], [-1, 1]]); uguale(o.archi, [0.414214, 0, 0.414214, 0]); assert.equal(o.chiusa, false);
  // il quarto di giro in fondo si allunga lungo il suo cerchio fino a y = 0
  const terra = b.metti({ tipo: 'linea', da: [-9, 0], a: [9, 0] }); b.fai('estendi', { oggetto: id, punto: [-1, 1], limiti: [terra] });
  o = b.o(id); uguale(o.punti.at(-1), [0, 0]); uguale(o.archi, [0.414214, 0, 1, 0]);
  b.fai('estendi', { oggetto: id, punto: [5, 1], limiti: [terra] }); uguale([b.o(id).punti[0], b.o(id).archi[0]], [[4, 0], 1], 'anche dal principio');
  // spezza a metà del mezzo giro di destra
  const e = b.fai('spezza', { oggetto: id, da: [5, 1] }), altro = b.o(e.creati[0]); uguale([b.o(id).punti, b.o(id).archi], [[[4, 0], [5, 1]], [0.414214, 0]]); uguale(altro.archi, [0.414214, 0, 1, 0]);
  // una chiusa si apre nel punto, e fa tutto il giro
  const s = b.metti(STADIO); b.fai('spezza', { oggetto: s, da: [5, 1] }); uguale(b.o(s).punti, [[5, 1], [4, 2], [0, 2], [0, 0], [4, 0], [5, 1]]); vicino(b.mis(b.vera(s)).Lunghezza, 8 + 2 * Math.PI);
  // dividi in due un quarto di giro lungo pi greco/2 e un tratto lungo altrettanto: il punto sta nel mezzo
  const d = b.metti({ tipo: 'polilinea', punti: [[1, 0], [0, 1], [-Math.PI / 2, 1]], archi: [Q, 0, 0] }), p = b.fai('dividi', { oggetto: d, parti: 2 }); uguale(b.o(p.creati[0]).pos, [0, 1]);
  const pezzi = b.fai('dividi', { oggetto: b.metti({ tipo: 'polilinea', punti: [[1, 0], [-1, 0]], archi: [1, 1], chiusa: true }), parti: 4, modo: 'pezzi' }); assert.equal(pezzi.creati.length, 3);
  for (const x of [...pezzi.cambiati, ...pezzi.creati]) vicino(b.mis(b.vera(x)).Lunghezza, Math.PI / 2);
});

test('una linea si taglia contro il lato curvo di una polilinea, nel punto esatto', () => {
  const b = banco(), limite = b.metti(STADIO), l = b.metti({ tipo: 'linea', da: [2, 1], a: [9, 1] });
  b.fai('taglia', { oggetto: l, punto: [8, 1], limiti: [limite] }); uguale(b.o(l).a, [5, 1]);
  const corta = b.metti({ tipo: 'linea', da: [2, 1], a: [3, 1] }); b.fai('estendi', { oggetto: corta, punto: [3, 1], limiti: [limite] }); uguale(b.o(corta).a, [5, 1]);
  const a = b.metti({ tipo: 'arco', centro: [4, 0], raggio: 1, da: 180, a: 270 }); b.fai('estendi', { oggetto: a, punto: [4, -1], limiti: [limite] });
  // il cerchio di centro (4,0) e raggio 1 incontra il mezzo giro di centro (4,1) in (4 + radice di 3 mezzi, 0,50)
  vicino(b.vera(a).a, 30, '', 1e-6);
});

test('raccorda e cima sui vertici di una polilinea: uno, tutti, rifatto, a spigolo', () => {
  const b = banco(), r = () => b.metti({ tipo: 'polilinea', punti: [[0, 0], [4, 0], [4, 2], [0, 2]], chiusa: true }), id = r();
  b.fai('raccorda', { primo: id, secondo: id, raggio: 0.5, punto1: [2, 0], punto2: [4, 1] });
  uguale([b.o(id).punti, b.o(id).archi], [[[0, 0], [3.5, 0], [4, 0.5], [4, 2], [0, 2]], [0, 0.414214, 0, 0, 0]]); vicino(b.mis(b.vera(id)).Area, 8 - 0.25 * (1 - Math.PI / 4));
  b.fai('raccorda', { primo: id, secondo: id, raggio: 1, punto1: [4, 1.5], punto2: [2, 0] }); uguale(b.o(id).punti, [[0, 0], [3, 0], [4, 1], [4, 2], [0, 2]], 'il raccordo si rifà con un altro raggio');
  b.fai('raccorda', { primo: id, secondo: id, raggio: 0, punto1: [2, 0], punto2: [4, 1.5] }); uguale([b.o(id).punti, 'archi' in b.o(id)], [[[0, 0], [4, 0], [4, 2], [0, 2]], false]);
  // il vertice a cavallo dell'inizio
  b.fai('raccorda', { primo: id, secondo: id, raggio: 0.5, punto1: [0, 1], punto2: [2, 0] }); vicino(b.mis(b.vera(id)).Area, 8 - 0.25 * (1 - Math.PI / 4)); assert.equal(b.o(id).punti.length, 5);
  const t = r(), e = b.fai('raccorda', { primo: t, raggio: 0.5 }); assert.match(e.messaggio, /4 vertici raccordati con raggio 0,50 m/); vicino(b.mis(b.vera(t)).Area, 8 - 4 * 0.25 * (1 - Math.PI / 4)); vicino(b.mis(b.vera(t)).Lunghezza, 12 - 4 + Math.PI);
  const orario = b.metti({ tipo: 'polilinea', punti: [[0, 2], [4, 2], [4, 0], [0, 0]], chiusa: true }); b.fai('raccorda', { primo: orario, raggio: 1 }); vicino(b.mis(b.vera(orario)).Area, 8 - 4 * (1 - Math.PI / 4), 'in senso orario è uguale: uno stadio');
  const s = b.metti({ tipo: 'polilinea', punti: [[0, 0], [4, 0], [4, 0.3], [8, 0.3]] }), f = b.fai('raccorda', { primo: s, raggio: 0.2 }); assert.match(f.messaggio, /1 vertice raccordato.*1 lasciato/);
  b.no('raccorda', { primo: r(), raggio: 3 }, /nessun vertice/); const q = r(); b.no('raccorda', { primo: q, secondo: q, raggio: 0.1, punto1: [2, 0], punto2: [2, 2] }, /non sono vicini/); b.no('raccorda', { primo: q, secondo: q, raggio: 0.1 }, /due punti/);
  b.fai('cima', { primo: q, secondo: q, distanza1: 0.5, distanza2: 1, punto1: [4, 1], punto2: [2, 0] }); uguale(b.o(q).punti, [[0, 0], [3, 0], [4, 0.5], [4, 2], [0, 2]], '0,50 sul lato del primo clic');
});

test('unisci mette gli archi nella polilinea, esplodi li ridà', () => {
  const b = banco(), l = (da, a) => b.metti({ tipo: 'linea', da, a }), arco = (centro, raggio, da, a) => b.metti({ tipo: 'arco', centro, raggio, da, a });
  const pezzi = [l([0, 0], [4, 0]), arco([4, 1], 1, 270, 90), l([0, 2], [4, 2]), arco([0, 1], 1, 90, 270)], e = b.fai('unisci', { oggetti: pezzi }), id = [...e.creati, ...e.cambiati][0];
  uguale([b.o(id).chiusa, b.o(id).punti, b.o(id).archi], [true, [[0, 0], [4, 0], [4, 2], [0, 2]], [0, 1, 0, 1]]);
  // un arco e la sua corda si chiudono; lo stesso cerchio tagliato da due corde non diventa un cerchio
  const f = b.fai('unisci', { oggetti: [arco([10, 0], 1, 0, 180), l([9, 0], [11, 0])] }), m = b.o(f.creati[0]); uguale([m.chiusa, m.punti, m.archi], [true, [[11, 0], [9, 0]], [1, 0]]); vicino(b.mis(b.vera(f.creati[0])).Area, Math.PI / 2);
  const g = b.fai('unisci', { oggetti: [arco([20, 0], 1, 0, 90), arco([20, 0], 1, 180, 270), l([20, 1], [19, 0]), l([20, -1], [21, 0])] }); assert.equal(b.o(g.creati[0]).tipo, 'polilinea'); vicino(b.mis(b.vera(g.creati[0])).Area, Math.PI / 2 + 1);
  const x = b.fai('esplodi', { oggetti: [id] }); uguale(x.creati.map(i => b.o(i).tipo), ['linea', 'arco', 'linea', 'arco']); uguale([b.o(x.creati[1]).centro, b.o(x.creati[1]).da, b.o(x.creati[1]).a], [[4, 1], 270, 90]);
});

test('maniglie di un lato curvo: vertice, punto di mezzo, curva, dritto, vertice aggiunto e tolto', () => {
  const b = banco(), id = b.metti({ tipo: 'polilinea', punti: [[0, 0], [2, 0], [2, 2]] }), tira = (da, a, modo) => b.fai('maniglia', { oggetti: [id], da, ...(a ? { a } : {}), ...(modo ? { modo } : {}) });
  tira([1, 0], [1, -1], 'curva'); uguale(b.o(id).archi, [1, 0, 0]);
  tira([1, -1], [1, 1]); uguale(b.o(id).archi, [-1, 0, 0], 'il punto di mezzo cambia la curva e non sposta l\'oggetto');
  tira([0, 0], [-2, 0]); uguale([b.o(id).punti[0], b.o(id).archi], [[-2, 0], [-1, 0, 0]], 'il lato resta mezzo giro');
  tira([0, 2], [0, 2], 'aggiungi'); uguale([b.o(id).punti.length, b.o(id).archi.map(x => Math.round(x * 1e3) / 1e3)], [4, [-0.414, -0.414, 0, 0]]);
  tira(b.vera(id).punti[1], null, 'togli'); assert.equal(b.o(id).punti.length, 3); vicino(b.o(id).archi[0], -1, 'i due quarti di giro tornano mezzo giro', 1e-3);
  const meta = b.m('manDi')(b.doc, b.vera(id)).find(x => x.nome === 'lato-0').p; tira(meta, null, 'dritto'); assert.equal('archi' in b.o(id), false);
  b.no('maniglia', { oggetti: [id], da: [2, 1], modo: 'dritto' }, /lato curvo/);
  // guidato: Curva dal punto medio
  b.lavoro.selezione.solo([id]); b.riga('MG 2;1 C 3;1'); uguale(b.o(id).archi, [0, 1, 0]);
  // un cerchio di due vertici non scende sotto i due; un triangolo con un arco può
  const c = b.metti({ tipo: 'polilinea', punti: [[1, 0], [-1, 0]], archi: [1, 1], chiusa: true }); b.no('vertice', { oggetto: c, azione: 'togli', punto: [1, 0] }, /almeno/);
  b.fai('vertice', { oggetto: c, azione: 'aggiungi', punto: [0, 1] }); uguale(b.o(c).archi, [0.414214, 0.414214, 1]); vicino(b.mis(b.vera(c)).Area, Math.PI);
});

test('POLILINEA guidata con gli archi: passante, tangente, Linea, Indietro, Chiudi; in un colpo con i gradi', () => {
  const b = banco(), ultima = () => b.o(b.oggetti().at(-1).id);
  b.riga('PL 0;0 4;0 A 4;2 L 0;2 A C');   // lo stadio, tutto con archi tangenti
  uguale([ultima().punti, ultima().archi, ultima().chiusa], [[[0, 0], [4, 0], [4, 2], [0, 2]], [0, 1, 0, 1], true]);
  b.riga('PL 10;0 A 11;1 12;0', '');       // il primo lato: passa per 11;1
  uguale([ultima().punti, ultima().archi], [[[10, 0], [12, 0]], [-1, 0]]);
  b.riga('PL 20;0 22;0 A P 23;-1 24;0 I 22;2', '');   // Passante, poi Indietro, poi tangente
  uguale([ultima().punti, ultima().archi], [[[20, 0], [22, 0], [22, 2]], [0, 1, 0]]);
  const e = b.fai('polilinea', { punti: [[1, 0], [-1, 0]], archi: [180, 180], chiusa: true }); assert.match(e.messaggio, /chiusa di 2 punti, 6,28 m/);
  b.no('polilinea', { punti: [[0, 0], [1, 0], [2, 0]], archi: [90] }, /uno per lato, 2/); b.no('polilinea', { punti: [[0, 0], [1, 0]], archi: [360] }, /meno di un giro/);
});

test('SVG, DXF e tavole: un lato curvo resta curvo', () => {
  const b = banco(), m = b.m; b.metti(STADIO); b.metti({ tipo: 'polilinea', punti: [[10, 0], [12, 0]], archi: [-m('disPiega')(270), 0] });
  const svg = m('espSvg')(b.doc, { colori: () => 'black', fondo: 'white', largoPx: 800 }).svg; assert.equal((svg.match(/<path d="M[^"]*A/g) || []).length, 2); assert.match(svg, /A(\S+) \1 0 1 1 /, 'più di mezzo giro, in senso orario');
  const letto = m('dxfLeggi')(m('dxfScrivi')(b.doc).testo).doc.oggetti.map(({ punti, archi, chiusa }) => ({ punti, archi, chiusa }));
  uguale(tondo(letto), tondo(b.oggetti().map(({ punti, archi, chiusa }) => ({ punti, archi, chiusa }))));
  // un blocco con scale diverse sui due assi: la curva diventa una spezzata, larga e alta quanto deve
  const [o] = m('dxfMuovi')(STADIO, [2, 0, 0, 1, 0, 0]); assert.equal(o.archi, undefined); const r = m('rqDaPunti')(o.punti); vicino(r.x1, -2, '', 0.01); vicino(r.y2, 2);
  uguale(m('dxfMuovi')(STADIO, [-1, 0, 0, 1, 0, 0])[0].archi, [0, -1, 0, -1]);
});
