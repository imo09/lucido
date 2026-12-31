// Prove dell'EDILIZIA, parte seconda, senza browser: muri curvi con angoli, vani e aperture; ante, portefinestre e pilastri a ogni scala;
// altezza e davanzale; specchio dei blocchi fra le proprietà; legende, maniglie, elenco di comandi, DXF e DWG.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { createRequire } from 'node:module';
import { banchetto, semplice, RADICE } from './carica.mjs';

const require = createRequire(import.meta.url), SCALE = [20, 50, 100, 200, 500, 1000, 2000, 5000];
const tondo = (v, k = 1e3) => JSON.parse(JSON.stringify(v), (_, x) => typeof x === 'number' ? Math.round(x * k) / k + 0 : x);
const vicino = (a, b, che, e = 1e-6) => assert.ok(Math.abs(a - b) < e, che + ': ' + a + ' invece di ' + b);
function banco() {
  const b = banchetto({ TextDecoder }), { m, doc } = b;
  m('edilSegui')(b.lavoro.registro);
  const fai = (nome, argomenti = {}) => { const e = b.esegui(nome, argomenti); assert.equal(e.ok, true, nome + ': ' + e.errore); return semplice(e.esito); };
  const o = id => m('docOggetto')(doc, id), muro = id => m('edilQuadro')(doc).perId.get(id);
  return { ...b, fai, o, muro, crea: (nome, argomenti) => fai(nome, argomenti).creati[0], vani: () => fai('vani').vani, prim: (id, scala) => semplice(m('TIPI')[o(id).tipo].primitive(o(id), scala ? { ...doc, scala } : doc)) };
}
// una stanza di 6 x 4 (in asse) chiusa a nord da un mezzo cerchio di raggio 3
function abside() {
  const b = banco();
  b.dritti = b.fai('muro', { punti: [[6, 0], [6, -4], [0, -4], [0, 0]].reverse(), spessore: 0.3 }).creati;
  b.curvo = b.crea('muro', { punti: [[6, 0], [0, 0]], passa: [3, 3], spessore: 0.3 });
  return b;
}
const NETTA = 5.7 * 3.85 + Math.PI * 2.85 ** 2 / 2;

test('muro curvo: tre punti, lunghezza e raggio, specchio e rotazione, angoli puliti con i muri dritti', () => {
  const b = abside(), { m, doc } = b, o = b.o(b.curvo), muro = b.muro(b.curvo);
  vicino(o.arco, 1, 'mezzo giro antiorario');
  vicino(muro.L, 3 * Math.PI, 'lunghezza dell\'arco');
  assert.deepEqual(semplice(m('oggettoProprieta')(doc, o)).filter(r => r.calcolata).map(r => r.titolo + ' ' + r.testo), ['Lunghezza 9,42 m', 'Raggio 3,00 m']);
  // lungo e fuori vanno e tornano, anche oltre i capi
  for (const [s, d] of [[0, 0], [2, 0.15], [9, -0.15], [-0.4, 0.1], [9.8, 0]]) assert.deepEqual(tondo(m('edilLungo')(muro, m('edilPunto')(muro, s, d)), 1e6), [s, d]);
  // un arco per tre punti qualsiasi passa davvero per il terzo, da una parte e dall'altra
  for (const p of [[1, 0.2], [1, 3], [3, -0.4], [2, -5]]) {
    const uno = m('edilMuro')({ da: [0, 0], a: [4, 0], spessore: 0.2, arco: m('edilArcoPer')([0, 0], [4, 0], p) }), [s, d] = m('edilLungo')(uno, p);
    assert.ok(Math.abs(d) < 1e-9 && s > 0 && s < uno.L, 'passa per ' + p);
    assert.deepEqual(tondo([m('edilPunto')(uno, 0, 0), m('edilPunto')(uno, uno.L, 0)]), [[0, 0], [4, 0]]);
  }
  // dove l'arco continua il muro dritto, le facce si toccano senza sporgere
  assert.ok(!b.prim(b.curvo).some(p => p.p === 'linea' && !p.riempi), 'nessuna testata fra i due');
  const facce = semplice(muro.capi).flatMap(c => [c.lo, c.hi]).map(p => tondo(p));
  assert.deepEqual(facce.map(p => p[1]), [0, 0, 0, 0]);
  // specchiato gira dall'altra parte, e il vano ha la stessa superficie
  const tutti = doc.oggetti.map(x => x.id); b.fai('specchia', { oggetti: tutti, da: [0, 0], a: [0, 1], cancella: true });
  vicino(b.o(b.curvo).arco, -1, 'specchio'); vicino(b.vani()[0].area, NETTA, 'area specchiata', 0.011);
  b.fai('ruota', { oggetti: tutti, centro: [0, 0], angolo: 33 });
  vicino(b.vani()[0].area, NETTA, 'area ruotata', 0.011);
  assert.match(b.esegui('muro', { punti: [[0, 0], [1, 0], [2, 0]], passa: [1, 1] }).errore, /due punti/);
  assert.match(b.esegui('muro', { punti: [[20, 0], [20.2, 0]], passa: [20.1, 0.1], spessore: 0.3 }).errore, /troppo stretta/);
  assert.equal(b.o(b.crea('muro', { punti: [[20, 0], [24, 0]], passa: [22, 0] })).arco, undefined, 'tre punti in fila: muro dritto');
});

test('muro curvo che finisce contro uno dritto e contro un altro curvo: angoli a quartabuono e incontri a T', () => {
  const b = banco(), { m } = b;
  b.fai('muro', { punti: [[0, 0], [8, 0]], spessore: 0.3 });
  const spicchio = b.crea('muro', { punti: [[8, 0], [0, 0]], passa: [4, 2], spessore: 0.3 }), x = b.muro(spicchio);
  assert.ok(x.capi.every(c => c.unito && ['lo', 'hi'].every(k => Math.abs(Math.hypot(c[k][0] - x.curva.c[0], c[k][1] - x.curva.c[1]) - m('edilRaggioA')(x, x[k])) < 1e-9)), 'gli spigoli stanno sulle due facce curve');
  const r = 5, meta = Math.asin(4 / r), R = r - 0.15, y = 3 + 0.15, a = Math.acos(y / R);   // segmento circolare netto: raggio 5, corda a 3 m dal centro
  assert.ok(meta > 0); vicino(b.vani()[0].area, R * R * a - y * Math.sqrt(R * R - y * y), 'segmento circolare', 0.011);
  // un tramezzo curvo a T, dal dritto al curvo, divide in due
  b.crea('muro', { punti: [[4, 0], [4, 2]], passa: [4.3, 1], spessore: 0.1 });
  const due = b.vani(); assert.equal(due.length, 2);
  const T = 0.1 * 2;   // il tramezzo toglie all'incirca la sua pianta
  assert.ok(Math.abs(due[0].area + due[1].area + T * 0.87 - (R * R * a - y * Math.sqrt(R * R - y * y))) < 0.03);
});

test('vani con muri curvi: superficie esatta, una parete sola per muro, muri di altro spessore, chiocciola di soli archi', () => {
  const b = abside(), [v] = b.vani();
  vicino(v.area, NETTA, 'netta', 0.0051);
  assert.deepEqual(v.pareti.map(p => [p.lato, tondo(p.lunghezza, 100), !!p.curva]).sort(), [['est', 3.85, false], ['nord', 8.95, true], ['ovest', 3.85, false], ['sud', 5.7, false]]);
  assert.deepEqual(tondo(v.pareti.find(p => p.curva).medio, 100), [3, 2.85]);
  // un cerchio di due mezzi giri
  const c = banco(); c.crea('muro', { punti: [[0, 0], [4, 0]], passa: [2, 2], spessore: 0.2 }); c.crea('muro', { punti: [[4, 0], [0, 0]], passa: [2, -2], spessore: 0.2 });
  vicino(c.vani()[0].area, Math.PI * 1.9 ** 2, 'cerchio', 0.0051); assert.equal(c.vani()[0].pareti.length, 2);
  // un tramezzo curvo che si stacca di fianco da un muro dritto: il vano di fuori finisce a punta, dove le facce si separano
  for (const giro of [0, 1]) {
    const t = banco(), r = 2 * Math.SQRT1_2; t.fai('muro', { punti: [[0, 0], [6, 0], [6, 4], [0, 4]], chiudi: true, spessore: 0.2 });
    const capi = [[2, 0], [4, 2]]; t.crea('muro', { punti: giro ? capi.reverse() : capi, passa: [2 + r, 2 - r], spessore: 0.1 }); t.fai('muro', { punti: [[4, 2], [4, 4]], spessore: 0.1 });
    const aree = t.vani().map(v => v.area); vicino(aree[0], 13.897, 'dentro la curva', 0.02); vicino(aree[1], 7.702, 'fuori, con la punta', 0.02);
  }
  // spessori diversi in continuità: c'è uno scalino, non uno spigolo lontano
  const d = banco(); d.fai('muro', { punti: [[0, 0], [0, -4], [6, -4], [6, 0]], spessore: 0.1 }); d.crea('muro', { punti: [[6, 0], [0, 0]], passa: [3, 3], spessore: 0.3 });
  vicino(d.vani()[0].area, 5.9 * 3.95 + Math.PI * 2.85 ** 2 / 2, 'scalino', 0.0101);
});

test('aperture nei muri curvi: larghezza vera, vano pulito, spostamento, muro che cambia, maniglie', () => {
  const b = abside(), { m, doc } = b, muro = () => b.muro(b.curvo), sta = id => m('edilEstremi')(b.o(id)).every(p => { const [s, d] = m('edilLungo')(muro(), p); return Math.abs(d) < 1e-6 && s > 0 && s < muro().L; });
  const fin = b.crea('finestra', { punto: [3, 3], larghezza: 1.4 }), porta = b.crea('porta', { muro: b.curvo, distanza: 1, larghezza: 0.9, lato: [3, 0] });
  assert.deepEqual(tondo(b.o(fin)), tondo({ ...b.o(fin), pos: [3.7, Math.sqrt(9 - 0.49)], angolo: 180, spessore: 0.3 }));
  assert.ok(sta(fin) && sta(porta));
  const [s0, s1] = [muro().vani[0].s0, muro().vani[0].s1]; vicino(s0, 1, 'dove comincia'); vicino(s1 - s0, 6 * Math.asin(0.15), 'arco sotto la porta');
  assert.match(b.esegui('porta', { muro: b.curvo, distanza: 1.5 }).errore, /già un'apertura/);
  // gli archi del muro si fermano ai vani: tre tratti pieni, sei archi, quattro stipiti
  const prim = b.prim(b.curvo); assert.deepEqual([prim.filter(x => x.p === 'arco').length, prim.filter(x => x.riempi === 'campitura').length, prim.filter(x => !x.riempi && x.p === 'linea').length], [6, 3, 4]);
  assert.equal(b.prim(b.curvo, 500).length, 1);
  // si sposta il muro: seguono; si allarga la curva: restano alla stessa parte del muro; un solo Annulla
  const prima = semplice([b.o(fin), b.o(porta)]);
  b.fai('sposta', { oggetti: [b.curvo], da: [0, 0], a: [1, 1] }); assert.ok(sta(fin) && sta(porta)); assert.deepEqual(tondo(b.o(fin).pos), tondo([4.7, Math.sqrt(9 - 0.49) + 1]));
  b.esegui('annulla', {}); assert.deepEqual(semplice([b.o(fin), b.o(porta)]), prima);
  b.fai('maniglia', { oggetti: [b.curvo], da: [3, 3], a: [3, 2] });
  vicino(b.o(b.curvo).arco, 2 / 3, 'curva meno'); assert.ok(sta(fin) && sta(porta)); assert.deepEqual(tondo(m('pMedio')(...m('edilEstremi')(b.o(fin))), 100)[0], 3);
  b.fai('maniglia', { oggetti: [b.curvo], da: [3, 2], a: [3, 0] }); assert.equal(b.o(b.curvo).arco, undefined, 'tirata fino in fila il muro è dritto'); assert.deepEqual([tondo(b.o(fin).angolo), tondo(b.o(fin).pos)], [180, [3.7, 0]]);
  b.esegui('annulla', {}); b.esegui('annulla', {});
  // maniglie di un'apertura: scorre lungo l'arco e non ne esce; si allarga restando nel muro
  const man = (id, nome) => m('manDi')(doc, b.o(id), 0).find(x => x.nome === nome);
  assert.deepEqual(m('manDi')(doc, b.o(fin), 0).map(x => x.nome).join(' '), 'pos larghezza medio');
  assert.deepEqual(m('manDi')(doc, b.o(b.curvo), 0).map(x => x.nome).join(' '), 'da a curva centro');
  b.fai('maniglia', { oggetti: [fin], da: semplice(man(fin, 'medio').p), a: [5, 3] }); assert.ok(sta(fin)); vicino(b.o(fin).larghezza, 1.4, 'larghezza');
  b.fai('maniglia', { oggetti: [fin], da: semplice(man(fin, 'pos').p), a: [9, -2] }); assert.ok(m('edilEstremi')(b.o(fin)).every(p => m('edilLungo')(muro(), p)[0] > -1e-6));
  b.esegui('annulla', {});
  b.fai('maniglia', { oggetti: [fin], da: semplice(man(fin, 'larghezza').p), a: [3, 3.2] }); assert.ok(sta(fin)); assert.ok(b.o(fin).larghezza !== 1.4);
  // spostata a mano con le Proprietà o con SPOSTA, gira con l'arco
  b.fai('proprieta', { oggetti: [porta], campo: 'larghezza', valore: '0,70' }); assert.ok(sta(porta));
});

test('muri curvi e gli altri comandi: STIRA, ESPLODI, blocchi appoggiati alla parete, ogni scala', () => {
  const b = abside(), { m, doc } = b, fin = b.crea('finestra', { punto: [3, 3], larghezza: 1.4 }), dentro = () => m('edilEstremi')(b.o(fin)).every(p => Math.abs(m('edilLungo')(b.muro(b.curvo), p)[1]) < 1e-6);
  // un lavabo contro la parete curva: a filo della faccia, con le spalle al muro
  const lavabo = b.o(b.crea('inserisci', { blocco: 'LAVABO', vano: 'Vano 1', parete: 'nord' })), [, d] = m('edilLungo')(b.muro(b.curvo), lavabo.pos); assert.ok(Math.abs(d - 0.15) < 0.002 && Math.abs(lavabo.pos[0] - 3) < 0.01, 'appoggiato: ' + d);
  const a = m('edilAggancioMuro')(doc, [3 + 2.7 * Math.cos(1), 2.7 * Math.sin(1)], 1); vicino(Math.hypot(a.pos[0] - 3, a.pos[1]), 2.85, 'aggancio alla faccia'); vicino(a.angolo, 180 / Math.PI + 90, 'girato come l\'arco', 1e-6);
  // STIRA: tutta la parte a nord si sposta con la finestra; un capo solo cambia la corda e la finestra resta nel muro
  b.fai('stira', { angolo1: [-1, -0.5], angolo2: [7, 4], da: [0, 0], a: [0, 1] }); assert.ok(dentro()); assert.deepEqual(tondo([b.o(b.curvo).da, b.o(fin).pos[1]]), tondo([[6, 1], 1 + Math.sqrt(9 - 0.49)])); vicino(b.vani()[0].area, NETTA + 5.7, 'stanza più lunga', 0.011);
  b.fai('stira', { angolo1: [5.5, -5], angolo2: [7, 1.5], da: [0, 0], a: [2, 0] }); assert.ok(dentro()); assert.deepEqual(tondo(semplice(b.o(b.curvo).da)), [8, 1]); assert.equal(b.vani().length, 1);
  // a ogni scala il muro si disegna con la stessa sagoma
  for (const scala of SCALE) { const r = m('rqDaPunti')(b.muro(b.curvo).poligono), q = b.prim(b.curvo, scala).map(x => m('primIngombro')(x)).reduce((x, y) => m('rqUnisci')(x, y)); assert.ok(Math.abs(r.x1 - q.x1) < 0.001 && Math.abs(r.x2 - q.x2) < 0.001, 'a 1:' + scala); }
  b.fai('esplodi', { oggetti: [b.curvo] }); assert.ok(doc.oggetti.some(o => o.tipo === 'arco'));
});

test('ante: ogni tipo a ogni scala, dentro il suo ingombro; a scomparsa solo dove c\'è muro', () => {
  const b = banco(), { m } = b, muro = b.crea('muro', { punti: [[0, 0], [30, 0]] });
  const porte = [['battente'], ['doppia'], ['scorrevole'], ['scomparsa'], ['battente', true], ['doppia', true], ['scorrevole', true]].map(([anta, vetrata], i) => b.crea(vetrata ? 'portafinestra' : 'porta', { muro, distanza: 1 + i * 4, larghezza: 1.2, anta }));
  assert.deepEqual(porte.map(id => m('edilNome')(b.o(id))), ['Porta', 'Porta a due ante', 'Porta scorrevole', 'Porta a scomparsa', 'Portafinestra', 'Portafinestra a due ante', 'Portafinestra scorrevole']);
  porte.forEach((id, i) => {
    for (const scala of SCALE) {
      const prim = b.prim(id, scala), nome = m('edilNome')(b.o(id)) + ' a 1:' + scala;
      if (scala >= 500) { assert.equal(prim.length, 0, nome); continue; }
      assert.ok(prim.length > 0, nome);
      const r = prim.map(p => m('primIngombro')(p)).reduce((x, y) => m('rqUnisci')(x, y)), sinistra = [2, 3].includes(i) ? 1.3 : 0.1;
      assert.ok(r.x1 > 1 + i * 4 - sinistra && r.x2 < 2.2 + i * 4 + 0.1 && r.y1 > -0.25 && r.y2 < 0.15 + 1.2 + 0.01, nome + ' ' + JSON.stringify(r));
    }
  });
  const archi = (i, scala = 100) => b.prim(porte[i], scala).filter(p => p.p === 'arco');
  assert.deepEqual([archi(0).length, archi(1).length, archi(2).length, archi(3).length], [1, 2, 0, 0]); vicino(archi(1)[0].r, 0.6, 'mezza luce');
  assert.ok(b.prim(porte[3], 50).some(p => p.tipoLinea === 'tratteggiata' && p.punti.every(q => q[0] <= 13 + 1e-9)), 'il posto dell\'anta nel muro');
  // il verso e la mano ribaltano anche le ante nuove
  const su = m('primIngombro')(b.prim(porte[2], 100)[2]); b.fai('proprieta', { oggetti: [porte[2]], campo: 'verso', valore: '-1' }); const giu = m('primIngombro')(b.prim(porte[2], 100)[2]); vicino(su.y1, -giu.y2, 'dall\'altra parte');
  assert.ok(b.crea('porta', { muro, distanza: 0.5, larghezza: 0.4, anta: 'scomparsa' })); assert.match(b.esegui('porta', { muro, distanza: 3, larghezza: 0.9, anta: 'scomparsa' }).errore, /muro pieno/);
  // da una porta a una portafinestra, e ritorno, con le Proprietà
  b.fai('proprieta', { oggetti: [porte[0]], campo: 'vetrata', valore: 'sì' }); assert.equal(m('edilNome')(b.o(porte[0])), 'Portafinestra'); b.fai('proprieta', { oggetti: [porte[0]], campo: 'anta', valore: 'doppia' }); assert.equal(archi(0).length, 2);
  // un disegno di prima, senza i campi nuovi, si apre
  const vecchio = semplice(b.doc); vecchio.oggetti.forEach(o => { delete o.vetrata; delete o.altezza; delete o.arco; if (o.tipo === 'porta') o.anta = 'battente'; }); assert.ok(m('docControlla')(vecchio)); assert.equal(m('VERSIONE_DOC'), 2);
});

test('PO, PF, PIL e MU guidati: anta, lato, arco, Indietro', () => {
  const b = banco(); b.fai('muro', { punti: [[0, 0], [10, 0]] }); const ultimo = () => semplice(b.doc.oggetti.at(-1));
  const s = b.lavoro.sessione, uno = b.doc.oggetti[0].id, sul = p => s.punto(p, uno); b.riga('PO', 'A', 'D', 'L', '1,40'); sul([3, 0.1]); s.punto([3, 1]); assert.deepEqual(tondo([ultimo().anta, ultimo().pos, ultimo().larghezza, ultimo().verso]), ['doppia', [2.3, 0], 1.4, 1]);
  b.riga('PO', 'A', 'Scorrevole', 'L', '0,80'); sul([6, 0]); s.punto([6.5, -1]); assert.deepEqual(tondo([ultimo().anta, ultimo().pos, ultimo().mano, ultimo().verso]), ['scorrevole', [6, 0], 'sx', -1]);
  b.riga('PO', 'A', 'Battente'); sul([9, 0]); s.punto([8, 1]); assert.deepEqual(tondo([ultimo().anta, ultimo().pos, ultimo().mano]), ['battente', [9, 0], 'dx']);
  b.riga('PF'); sul([4.9, 0]); s.punto([4, 1]); assert.deepEqual(tondo([ultimo().vetrata, ultimo().anta, ultimo().larghezza, ultimo().pos]), [true, 'doppia', 1.2, [4.3, 0]]);
  b.riga('PIL', 'R', '0,30', '0,50', '4;2', '6;2', ''); assert.deepEqual(semplice(b.doc.oggetti.slice(-2)).map(o => [o.tipo, o.larghezza, o.profondita, ...o.pos]), [['pilastro', 0.3, 0.5, 4, 2], ['pilastro', 0.3, 0.5, 6, 2]]);
  b.riga('PIL', 'C', '0,40', '8;2', ''); assert.deepEqual([ultimo().forma, ultimo().larghezza], ['circolare', 0.4]); assert.equal(b.o(ultimo().id).lucido, b.doc.lucidi.find(l => l.nome === 'MURI').id);
  const prima = b.doc.oggetti.length; b.riga('MU', '0;10', '6;10', 'A', '9;13', '6;16', '0;16', 'Indietro', '1;16', 'C');
  const nuovi = semplice(b.doc.oggetti.slice(prima)); assert.equal(nuovi.length, 4); vicino(nuovi[1].arco, 1, 'mezzo giro'); assert.deepEqual([nuovi[1].da, nuovi[1].a, nuovi[2].a, nuovi[3].a], [[6, 10], [6, 16], [1, 16], [0, 10]]);
  assert.ok(b.vani().some(v => v.pareti.some(p => p.curva)));
});

test('pilastri: superficie netta, bordi dei muri coperti, scale, maniglie', () => {
  const b = abside(), { m, doc } = b, [q, t, meta] = [{ punto: [3, -2], larghezza: 0.4, profondita: 0.5, angolo: 30 }, { punto: [1.5, -1], forma: 'circolare', larghezza: 0.5 }, { punto: [6, -2], larghezza: 0.5 }].map(p => b.crea('pilastro', p));
  const [v] = b.vani(); vicino(v.area, NETTA - 0.2 - Math.PI / 16 - 0.1 * 0.5, 'tolti i pilastri, quello a filo solo per la parte che sporge', 0.0101); assert.deepEqual(v.pilastri, [q, t, meta]);
  // il bordo interno del muro est si interrompe dove passa il pilastro
  const est = b.prim(b.dritti[2]).filter(p => !p.riempi && p.punti.every(x => Math.abs(x[0] - 5.85) < 1e-6)).map(p => tondo(p.punti.map(x => x[1])).sort((x, y) => x - y)).sort((x, y) => x[0] - y[0]);
  assert.deepEqual(est, [[-3.85, -2.25], [-1.75, 0]]);
  for (const scala of SCALE) { assert.equal(b.prim(q, scala)[0].riempi, scala >= 200 ? 'pieno' : 'campitura'); assert.equal(b.prim(t, scala)[1].p, 'cerchio'); }
  for (const id of [q, t]) for (const a of m('TIPI').pilastro.agganci(b.o(id), doc)) assert.ok(m('manDi')(doc, b.o(id), 0.5).some(x => m('pDist')(x.p, a.p) < 1e-9), 'ogni quadratino è una maniglia');
  b.fai('maniglia', { oggetti: [meta], da: [6.25, -2], a: [6.4, -1.7] }); assert.deepEqual(tondo([b.o(meta).larghezza, b.o(meta).profondita, b.o(meta).pos]), [0.8, 0.5, [6, -2]]);
  b.fai('maniglia', { oggetti: [t], da: [1.5, -0.75], a: [1.5, -0.7] }); vicino(b.o(t).larghezza, 0.6, 'diametro');
});

test('altezza e davanzale: facoltativi, si scrivono e si tolgono, SCALA non li moltiplica', () => {
  const b = banco(), { m, doc } = b, muro = b.crea('muro', { punti: [[0, 0], [8, 0]], altezza: 2.7 }), porta = b.crea('porta', { muro, distanza: 1, altezza: 2.1 }), fin = b.crea('finestra', { muro, distanza: 4, altezza: 1.4, davanzale: 0 }), senza = b.crea('finestra', { muro, distanza: 6 });
  assert.deepEqual([b.o(muro).altezza, b.o(porta).altezza, b.o(fin).altezza, b.o(fin).davanzale, 'altezza' in b.o(senza), 'davanzale' in b.o(senza)], [2.7, 2.1, 1.4, 0, false, false]);
  b.fai('scala', { oggetti: [muro, porta, fin, senza], centro: [0, 0], fattore: 2 });
  assert.deepEqual([b.o(muro).altezza, b.o(muro).spessore, b.o(porta).altezza, b.o(porta).larghezza, b.o(fin).davanzale, b.o(fin).altezza], [2.7, 0.6, 2.1, 1.6, 0, 1.4]);
  const riga = (id, chiave) => m('oggettoProprieta')(doc, b.o(id)).find(r => r.chiave === chiave).testo;
  assert.deepEqual([riga(muro, 'altezza'), riga(fin, 'davanzale'), riga(senza, 'davanzale')], ['2,70 m', '0,00 m', '']);
  b.fai('proprieta', { oggetti: [senza], campo: 'davanzale', valore: '90cm' }); vicino(b.o(senza).davanzale, 0.9, 'scritto in cm'); b.fai('proprieta', { oggetti: [senza], campo: 'davanzale', valore: 'nessuna' }); assert.ok(!('davanzale' in semplice(b.o(senza))));
  assert.match(b.esegui('proprieta', { oggetti: [muro], campo: 'altezza', valore: '0' }).errore, /maggiore di zero/); assert.match(b.esegui('proprieta', { oggetti: [fin], campo: 'davanzale', valore: '-1' }).errore, /da zero in su/);
  // torna uguale da un file, e un valore sbagliato si rifiuta
  const copia = m('docControlla')(semplice(doc)); assert.deepEqual(semplice(copia.oggetti), semplice(doc.oggetti));
  const guasto = semplice(doc); guasto.oggetti[0].altezza = -1; assert.throws(() => m('docControlla')(guasto), /altezza/i);
});

test('specchio di un blocco fra le proprietà: si legge, si cambia, resta in DXF', () => {
  const b = banco(), { m, doc } = b, id = b.crea('inserisci', { blocco: 'LAVELLO-GOCCIOLATOIO', punto: [3, 2], angolo: 30 }), riga = () => semplice(m('oggettoProprieta')(doc, b.o(id)).find(r => r.chiave === 'specchio'));
  assert.deepEqual([riga().titolo, riga().valore, riga().testo], ['Specchio', false, 'no']);
  const prima = semplice(m('TIPI').inserimento.primitive(b.o(id), doc)); b.fai('proprieta', { oggetti: [id], campo: 'specchio', valore: 'sì' });
  assert.equal(b.o(id).specchio, true); assert.equal(riga().testo, 'sì'); assert.notDeepEqual(semplice(m('TIPI').inserimento.primitive(b.o(id), doc)), prima);
  assert.equal(m('dxfLeggi')(m('dxfScrivi')(doc).testo).doc.oggetti.find(o => o.tipo === 'inserimento').specchio, true);
  b.fai('proprieta', { oggetti: [id], campo: 'specchio', valore: 'no' }); assert.deepEqual(semplice(m('TIPI').inserimento.primitive(b.o(id), doc)), prima);
});

test('legende ed elenco: pilastri con i muri, porte e finestre a richiesta, con i loro campioni', () => {
  const b = abside(), { m, doc } = b, muro = b.dritti[1];
  b.fai('porta', { muro, distanza: 1, anta: 'doppia', larghezza: 1.2 }); b.fai('portafinestra', { muro, distanza: 3, larghezza: 1.4 }); b.fai('finestra', { muro: b.curvo, distanza: 2 }); b.fai('finestra', { muro: b.curvo, distanza: 5 }); b.fai('pilastro', { punto: [3, -2] });
  const id = b.crea('legenda', { punto: [10, 0], fonti: 'muri, aperture', conteggio: true }), gruppi = semplice(m('legGruppi')(doc, b.o(id)).map(g => g.voci.map(v => [v.nome, v.conteggio])));
  assert.deepEqual(gruppi, [[['Muri', 4], ['Pilastro', 1]], [['Finestra', 2], ['Porta a due ante', 1], ['Portafinestra a due ante', 1]]]);
  assert.ok(!m('LEG_FONTI_DI_PARTENZA').includes('aperture'));
  for (const scala of SCALE) { const prim = m('TIPI').legenda.primitive(b.o(id), { ...doc, scala }); assert.equal(prim.some(p => p.p === 'arco'), scala <= 100, 'i campioni delle porte come nel disegno, a 1:' + scala); assert.equal(prim.some(p => p.testo === 'Finestra'), scala < 500, 'dove le porte non si disegnano la legenda non le elenca'); }
  assert.equal(m('edilVani')(doc)[0].area.toFixed(2), (NETTA - 0.09).toFixed(2));
});

test('DXF e DWG: archi, ante e pilastri escono, e si rileggono al loro posto', async () => {
  const b = abside(), { m, doc } = b; b.fai('finestra', { punto: [3, 3] }); b.fai('porta', { muro: b.dritti[1], distanza: 2, anta: 'scomparsa' }); b.fai('portafinestra', { muro: b.dritti[1], distanza: 4 }); b.fai('pilastro', { punto: [3, -2] }); b.fai('pilastro', { punto: [1, -1], forma: 'circolare' });
  const attesi = doc.oggetti.flatMap(o => m('TIPI')[o.tipo].primitive(o, doc)).filter(p => p.p === 'arco').length, ingombro = d => { const r = d.oggetti.map(o => m('oggettoIngombro')(d, o)).reduce((x, y) => m('rqUnisci')(x, y)); return tondo([r.x1, r.y1, r.x2, r.y2], 100); };
  const scritto = m('dxfScrivi')(doc), dxf = m('docControlla')({ ...m('dxfLeggi')(scritto.testo).doc });
  const modulo = await require(path.join(RADICE, 'lib', 'libredwg', 'libredwg.js'))({ print() {}, printErr() {} }), { dwgConverti } = require(path.join(RADICE, 'lib', 'libredwg', 'dwg-lavoratore.js')); m('dwgUsa')((fai, dati) => dwgConverti(modulo, fai, dati));
  const dato = await m('dwgScrivi')(doc); assert.deepEqual(semplice(dato.rapporto.mancano), {});
  for (const [che, letto] of [['DXF', dxf], ['DWG', m('docControlla')({ ...(await m('dwgLeggi')(dato.dati)).doc })]]) {
    assert.equal(letto.oggetti.filter(o => o.tipo === 'arco').length, attesi, che + ': archi'); assert.equal(letto.oggetti.filter(o => o.tipo === 'cerchio').length, 1, che + ': pilastro circolare'); assert.deepEqual(ingombro(letto), ingombro(doc), che + ': ingombro');
  }
});
