// Prove dei COMANDI DELLA LIBRERIA, senza browser: scala del disegno, porte e muri che cambiano con la scala, sostituzione, aggiornamento,
// libreria personale, linee, superfici, punti quotati, e tutto questo con le coordinate grandi di una carta tecnica.
import test from 'node:test';
import assert from 'node:assert/strict';
import { banchetto, depositoFinto, semplice, nucleo } from './carica.mjs';

const tondi = v => v === undefined ? undefined : JSON.parse(JSON.stringify(v), (k, x) => typeof x === 'number' ? Math.round(x * 1e6) / 1e6 : x);
const uguale = (a, b, perche) => assert.deepEqual(tondi(a), tondi(b), perche);
const prim = (b, id, scala) => semplice(b.m('oggettoPrimitive')(scala ? { ...b.doc, scala } : b.doc, b.m('docOggetto')(b.doc, id)));
const crea = (b, nome, argomenti) => { const e = b.esegui(nome, argomenti); assert.ok(e.ok, e.errore); return e.esito.creati[0]; };

test('scala del disegno: SD la cambia in un passo, si legge scritta in più modi, dice che cosa sparisce', () => {
  const b = banchetto(), { doc, lavoro } = b;
  b.riga('SD 1:50');
  uguale([doc.scala, lavoro.registro.fatti.length, b.storia().at(-1)], [50, 1, 'esito: Scala del disegno 1:50']);
  uguale(['200', '1/500', '1:2000'].map(s => (b.esegui('scaladisegno', { scala: s }), doc.scala)), [200, 500, 2000]);
  lavoro.registro.annulla();
  assert.equal(doc.scala, 500);
  for (const s of ['0', 'cento', '1:0', '1:200000']) assert.match(b.esegui('scaladisegno', { scala: s }).errore, /Scala non valida/);
  crea(b, 'inserisci', { blocco: 'WC', punto: [0, 0] });
  assert.match(b.esegui('scaladisegno', { scala: '1:5000' }).messaggio, /1 blocco non si disegna$/);
  assert.match(b.esegui('inserisci', { blocco: 'WC', punto: [1, 0] }).messaggio, /In scala 1:5000 non si disegna$/);
});

test('la scala sceglie il disegno di un blocco: misura vera, segno con misura sulla carta, niente; un blocco di prima resta com\'era', () => {
  const b = banchetto(), { m } = b, albero = m('libBlocco')('ALBERO-6'), largo = scala => { const r = m('libOggettiPerScala')(albero, scala).map(o => m('TIPI')[o.tipo].primitive(o, null)).flat().reduce((r, p) => m('rqUnisci')(r, m('primIngombro')(p)), m('rqVuoto')()); return r.x2 - r.x1; };
  uguale([20, 100, 500, 1000, 2000, 5000].map(s => { const { livello, segno } = m('libScelta')(albero, s); return [livello, segno]; }), [[20, false], [100, false], [500, false], [1000, true], [1000, true], [0, true]]);
  uguale([largo(500), largo(1000), largo(2000)], [6, 2.2, 4.4], 'sotto la soglia la chioma vera, oltre un segno di 2,2 mm');
  const vecchio = { nome: 'X', base: [0, 0], oggetti: [1], dettagli: { 50: [2], 200: [3] } };   // un blocco della versione 1
  uguale([20, 50, 100, 200, 500, 5000].map(s => m('libOggettiPerScala')(vecchio, s)), [[2], [2], [1], [3], [3], [3]]);
  uguale(m('libOggettiPerScala')({ nome: 'Y', base: [0, 0], oggetti: [1] }, 1000), [1]);
});

test('porte, finestre e muri: più particolari a 1:20, come prima a 1:50 e 1:100, semplici a 1:200, il muro pieno e senza vani da 1:500', () => {
  const b = banchetto(), muro = crea(b, 'muro', { punti: [[0, 0], [5, 0]] }), porta = crea(b, 'porta', { muro, punto: [1, 0] }), finestra = crea(b, 'finestra', { muro, punto: [3.5, 0] });
  const quante = id => [20, 50, 100, 200, 500].map(s => prim(b, id, s).length);
  const p = quante(porta), f = quante(finestra);
  assert.ok(p[0] > p[1] + 6 && p[1] === p[2] && p[3] < p[2] && p[4] === 0, 'porta: ' + p);
  assert.ok(f[0] > f[1] && f[1] > f[2] && f[4] === 0, 'finestra: ' + f);
  assert.equal(prim(b, porta, 200).some(x => x.p === 'arco'), false, 'a 1:200 l\'anta è un segno solo, senza arco');
  assert.equal(prim(b, porta, 100).filter(x => x.p === 'arco').length, 1);
  const lontano = prim(b, muro, 500);
  uguale([lontano.length, lontano[0].riempi, lontano[0].chiusa], [1, 'pieno', true]);
  assert.ok(prim(b, muro, 200).filter(x => x.riempi).length === 3, 'a 1:200 i due vani aprono ancora il muro');
  // la luce dell'anta a 1:20 toglie il telaio, e il telaio sta dentro il vano
  const arco = prim(b, porta, 20).find(x => x.p === 'arco');
  uguale(arco.r, 0.72);
});

test('sostituisci blocco: per nome, per variante, tutti insieme; restano punto, angolo, fattore e specchio', () => {
  const b = banchetto(), { doc, lavoro, m } = b, uno = crea(b, 'inserisci', { blocco: 'LAVABO', punto: [1, 1], angolo: 90, scala: 1.1, specchio: true }), due = crea(b, 'inserisci', { blocco: 'LAVABO', punto: [4, 1] });
  const dati = id => { const o = semplice(m('docOggetto')(doc, id)); return [o.blocco, o.pos, o.angolo, o.scala, !!o.specchio]; };
  let e = b.esegui('sostituisciblocco', { oggetti: [uno], blocco: 'lavabo doppio' });
  uguale([e.ok, dati(uno), dati(due)[0]], [true, ['LAVABO-DOPPIO', [1, 1], 90, 1.1, true], 'LAVABO']);
  lavoro.registro.annulla();
  uguale([dati(uno)[0], !!doc.blocchi['LAVABO-DOPPIO']], ['LAVABO', false], 'un Annulla solo, e il blocco nuovo esce dal disegno');
  b.esegui('sostituisciblocco', { oggetti: [uno], variante: 'successiva', tutti: true });
  uguale([dati(uno)[0], dati(due)[0]], ['LAVABO-80', 'LAVABO-80']);
  uguale(m('libVarianti')(doc, 'LAVABO'), ['LAVAMANI', 'LAVABO', 'LAVABO-80', 'LAVABO-DOPPIO']);
  b.riga('SB ' + due, '', 'P', 'P', 'P');
  uguale([dati(due)[0], lavoro.sessione.attiva().comando.nome], ['LAVABO-DOPPIO', 'sostituisciblocco'], 'le varianti girano in tondo');
  b.riga('');
  assert.equal(lavoro.sessione.attiva(), null);
  assert.match(b.esegui('sostituisciblocco', { oggetti: [uno], blocco: 'ASTRONAVE' }).errore, /non c'è/);
  assert.match(b.esegui('sostituisciblocco', { oggetti: [uno] }).errore, /Serve il nome/);
  assert.match(b.esegui('sostituisciblocco', { oggetti: [crea(b, 'cerchio', { centro: [0, 0], raggio: 1 })], blocco: 'WC' }).errore, /nessun blocco inserito/);
});

test('un disegno della versione 1 si apre e resta com\'era; AB aggiorna i suoi blocchi solo quando lo si chiede', () => {
  const m = nucleo(), linea = { tipo: 'linea', da: [0, 0], a: [1, 0] };
  const vecchio = { ...semplice(m('docNuovo')('Vecchio')), versione: 1, blocchi: { WC: { nome: 'WC', base: [0, 0], titolo: 'Vaso con cassetta', categoria: 'sanitari', libreria: true, oggetti: [linea], dettagli: { 50: [linea, linea], 200: [linea] } }, MIO: { nome: 'MIO', base: [0, 0], oggetti: [linea] } },
    oggetti: [{ id: 'a', tipo: 'inserimento', blocco: 'WC', pos: [2, 2], lucido: 'l1' }, { id: 'b', tipo: 'tratteggio', contorno: [[0, 0], [1, 0], [1, 1]], motivo: 'linee', passo: 0.1, angolo: 45, lucido: 'l1' }] };
  const doc = m('docControlla')(JSON.parse(JSON.stringify(vecchio)));
  uguale([doc.versione, doc.oggetti.length, doc.blocchi.WC.oggetti.length], [2, 2, 1]);
  const lavoro = m('lavoroNuovo')(doc), e = m('comandoEsegui')(lavoro, 'aggiornablocchi', {});
  uguale([e.ok, e.esito.blocchi, doc.blocchi.WC.oggetti.length > 1, doc.blocchi.WC.famiglia, doc.oggetti[0].pos, doc.blocchi.MIO.oggetti.length], [true, ['WC'], true, 'vaso', [2, 2], 1]);
  uguale(m('comandoEsegui')(lavoro, 'aggiornablocchi', {}).esito.blocchi, [], 'la seconda volta non c\'è nulla da fare');
  lavoro.registro.annulla();
  uguale(doc.blocchi.WC.oggetti.length, 1);
});

test('libreria personale: si salva con i blocchi che contiene, si ritrova in un altro disegno, si esporta, si importa, si toglie', () => {
  const deposito = depositoFinto(), b = banchetto({ localStorage: deposito });
  b.riga('C 1;1 0,50'); b.riga('B TONDO', b.oggetti().at(-1).id, '', '1;1');
  b.esegui('inserisci', { blocco: 'WC', punto: [3, 1] });
  b.esegui('blocco', { nome: 'BAGNO', oggetti: b.oggetti().map(o => o.id), base: [0, 0], descrizione: 'Il bagno tipo' });
  b.riga('LP Salva BAGNO');
  assert.equal(b.storia().at(-1), 'esito: BAGNO è nella libreria personale, con i blocchi che contiene');
  const file = b.esegui('libreriapersonale', { azione: 'esporta' }).esito.file;
  uguale([file.nome, JSON.parse(file.contenuto).formato, JSON.parse(file.contenuto).blocchi.map(x => x.nome).sort(), /"lucido"\s*:\s*"l\d/.test(file.contenuto)], ['libreria-personale.json', 'lucido-libreria', ['BAGNO', 'TONDO'], false]);
  // un altro disegno sullo stesso dispositivo
  const c = banchetto({ localStorage: deposito });
  uguale(c.esegui('libreriapersonale', {}).esito.blocchi.map(v => [v.nome, v.categoria, v.descrizione]).sort(), [['BAGNO', 'personali', 'Il bagno tipo'], ['TONDO', 'personali', 'Blocco del disegno, 1 oggetto, 1,00 x 1,00 m']]);
  const id = crea(c, 'inserisci', { blocco: 'bagno', punto: [0, 0] });
  uguale([Object.keys(c.doc.blocchi).sort(), prim(c, id).length], [['BAGNO', 'TONDO', 'WC'], prim(b, b.oggetti().at(-1).id).length], 'nel disegno entra tutto ciò che serve a disegnarlo');
  assert.match(c.esegui('libreriapersonale', { azione: 'togli', blocco: 'TONDO' }).errore, /serve al blocco BAGNO/);
  c.riga('LP Togli BAGNO', 'LP Togli TONDO');
  uguale([c.esegui('libreriapersonale', {}).messaggio, prim(c, id).length > 0], ['La libreria personale è vuota', true]);
  // da un altro dispositivo, con il file
  const d = banchetto({ localStorage: depositoFinto() }), e = d.esegui('libreriapersonale', { azione: 'importa', contenuto: file.contenuto });
  uguale([e.messaggio, d.esegui('libreria', { categoria: 'personali' }).esito.blocchi.length], ['2 blocchi importati', 2]);
  for (const [contenuto, che] of [['ciao', /non si legge/], ['{}', /non è una libreria/], [JSON.stringify({ formato: 'lucido-libreria', versione: 9, blocchi: [] }), /più nuova/], [JSON.stringify({ formato: 'lucido-libreria', versione: 1, blocchi: [{ nome: 'WC', oggetti: [] }, { nome: 'Z', oggetti: [{ tipo: 'linea' }] }] }), /nessun blocco/]])
    assert.match(d.esegui('libreriapersonale', { azione: 'importa', contenuto }).errore, che);
  // un aggiornamento: salvato di nuovo, AB lo porta nei disegni che lo usano
  d.esegui('inserisci', { blocco: 'TONDO', punto: [0, 0] });
  d.lavoro.registro.esegui('Cambia', t => t.blocco.cambia('TONDO', { oggetti: [{ tipo: 'cerchio', centro: [1, 1], raggio: 2 }] }));
  d.esegui('libreriapersonale', { azione: 'salva', blocco: 'TONDO' }); d.lavoro.registro.annulla();
  uguale([d.doc.blocchi.TONDO.oggetti[0].raggio, d.esegui('aggiornablocchi', {}).esito.blocchi, d.doc.blocchi.TONDO.oggetti[0].raggio], [0.5, ['TONDO'], 2]);
  // dispositivo pieno: lo si dice e non si perde nulla; l'assistente può solo guardare
  const pieno = depositoFinto(), f = banchetto({ localStorage: pieno });
  f.riga('C 1;1 0,50'); f.riga('B TONDO', f.oggetti().at(-1).id, '', '1;1'); pieno.pieno = true;
  assert.match(f.esegui('libreriapersonale', { azione: 'salva', blocco: 'TONDO' }).errore, /non c'è posto/);
  uguale(f.esegui('libreriapersonale', {}).esito.blocchi, []);
  assert.match(f.esegui('libreriapersonale', { azione: 'togli', blocco: 'TONDO' }, { fonte: 'assistente' }).errore, /solo chi disegna/);
});

test('tracciati: ogni linea ha un disegno a ogni scala della sua fascia e poi sparisce; larghezza, curva, quota, specchio', () => {
  const b = banchetto(), { m, doc } = b, linee = m('LIB_LINEE');
  for (const [segno, voce] of Object.entries(linee)) {
    const id = crea(b, 'tracciato', { segno, punti: [[0, 0], [40, 0], [40, 30]] }), fino = voce.fasi.at(-1).fino;
    for (const s of [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000].filter(s => s <= fino)) { const p = prim(b, id, s); assert.ok(p.length > 0 && !JSON.stringify(p).includes('null'), segno + ' 1:' + s); }
    assert.equal(prim(b, id, fino * 1.01).length, 0, segno + ': oltre l\'ultima soglia non si disegna');
    assert.ok(m('docLucido')(doc, voce.lucido), voce.lucido + ' creato');
  }
  const strada = semplice(m('oggettoIngombro')(doc, m('docOggetto')(doc, crea(b, 'tracciato', { segno: 'strada', punti: [[0, 0], [100, 0]], larghezza: 6 }))));
  uguale(strada, { x1: 0, y1: -3, x2: 100, y2: 3 });
  // una curva di livello passa per i suoi punti e porta la quota
  const curva = crea(b, 'tracciato', { segno: 'curva-di-livello', punti: [[0, 0], [50, 20], [100, 0]], quota: 125 }), p = prim(b, curva, 500), linea = p.find(x => x.p === 'linea').punti;
  uguale([linea.length > 10, linea.some(q => Math.hypot(q[0] - 50, q[1] - 20) < 1e-9), p.find(x => x.p === 'testo').testo], [true, true, '125,00']);
  // una scarpata specchiata ha i trattini dall'altra parte
  const scarpata = m('docOggetto')(doc, crea(b, 'tracciato', { segno: 'scarpata', punti: [[0, 0], [20, 0]] })), su = o => m('oggettoIngombro')({ ...doc, scala: 500 }, o);
  const giu = m('oggettoTrasformato')(doc, scarpata, m('matSpecchia')([0, 0], [1, 0]));
  assert.ok(su(scarpata).y2 > 0.5 && Math.abs(su(scarpata).y1) < 1e-9 && su(giu).y1 < -0.5 && Math.abs(su(giu).y2) < 1e-9);
  assert.match(b.esegui('tracciato', { segno: 'sentiero', punti: [[0, 0], [1, 0]], larghezza: 2 }).errore, /non ha una larghezza/);
  assert.match(b.esegui('tracciato', { segno: 'siepe', punti: [[0, 0], [1, 0]], quota: 2 }).errore, /solo per le curve/);
  assert.match(b.esegui('tracciato', { segno: 'siepe', punti: [[0, 0], [0, 0]] }).errore, /due punti diversi/);
  // un segno che questa versione non conosce si vede come linea semplice
  uguale(m('libTracciatoPrimitive')({ segno: 'altro', punti: [[0, 0], [1, 0]] }, 100), [{ p: 'linea', punti: [[0, 0], [1, 0]], chiusa: false }]);
});

test('superfici e motivi: tutti i tratti stanno dentro il contorno, il motivo cambia con la scala, il punto quotato si legge', () => {
  const b = banchetto(), { m, doc } = b, contorno = [[0, 0], [12, 0], [12, 8], [6, 3], [0, 8]];
  for (const superficie of Object.keys(m('LIB_SUPERFICI'))) {
    const id = crea(b, 'superficie', { superficie, punti: contorno }), p = prim(b, id, 100);
    assert.ok(p.length > 0, superficie);
    for (const x of p.filter(x => !x.chiusa)) { const medio = [(x.punti[0][0] + x.punti[1][0]) / 2, (x.punti[0][1] + x.punti[1][1]) / 2]; assert.ok(m('poligonoContiene')(contorno, medio), superficie + ': un tratto esce dal contorno'); }
  }
  const lastre = crea(b, 'superficie', { superficie: 'lastre', punti: contorno });
  assert.ok(prim(b, lastre, 50).length > prim(b, lastre, 1000).length && prim(b, lastre, 2000).length === 0);
  uguale(b.esegui('superficie', { superficie: 'prato', punti: contorno }).esito.area, 66);
  // i motivi si danno anche al tratteggio normale
  assert.ok(prim(b, crea(b, 'tratteggio', { punti: contorno, motivo: 'mattoni', passo: 0.5, angolo: 0 })).length > 20);
  // un contorno enorme con un passo piccolo non blocca il disegno
  const quanti = m('libMotivoTratti')([[0, 0], [5000, 0], [5000, 5000], [0, 5000]], 'prato', 0.1, 0).length;
  assert.ok(quanti > 100 && quanti < 40000, 'tratti: ' + quanti);
  b.riga('PQ 3;2 12,5 4;2 13', '');
  const punti = b.oggetti().slice(-2);
  uguale(punti.map(o => [o.tipo, o.pos, o.quota]), [['puntoquotato', [3, 2], 12.5], ['puntoquotato', [4, 2], 13]]);
  uguale([prim(b, punti[0].id).at(-1).testo, m('docLucido')(doc, punti[0].lucido).nome], ['12,50', 'TERRITORIO']);
});

test('coordinate grandi: a milioni di metri dall\'origine blocchi, muri, linee e motivi hanno la stessa forma che vicino all\'origine', () => {
  const G = [1550000.25, 4900000.75], b = banchetto(), { m, doc } = b, su = p => [p[0] + G[0], p[1] + G[1]];
  const fai = p => [crea(b, 'inserisci', { blocco: 'AUTO', punto: p([1, 1]), angolo: 30 }), crea(b, 'tracciato', { segno: 'strada', punti: [[0, 0], [30, 5], [40, 30]].map(p) }), crea(b, 'tracciato', { segno: 'corso-d-acqua', punti: [[0, 0], [30, 5], [40, 30]].map(p) }),
    crea(b, 'arco', { modo: 'tre-punti', punti: [[0.13, 0.27], [3.11, 2.41], [6.07, 0.19]].map(p) })];
  const vicini = fai(p => p), lontani = fai(su);
  vicini.forEach((id, i) => {
    const a = prim(b, id), z = prim(b, lontani[i]);
    assert.equal(a.length, z.length);
    a.forEach((x, k) => {
      (x.punti || [x.c || x.pos]).forEach((p, j) => { const q = (z[k].punti || [z[k].c || z[k].pos])[j]; assert.ok(Math.hypot(q[0] - G[0] - p[0], q[1] - G[1] - p[1]) < 1e-5, `oggetto ${i}, segno ${k}: ${p} e ${q}`); });
      if (x.r) assert.ok(Math.abs(x.r - z[k].r) < 1e-5);
    });
  });
  // muri e vani: angoli uniti e superficie giusta
  for (const p of [q => q, su]) crea(b, 'muro', { punti: [[100.13, 0.07], [105.2, 0.3], [105.1, 4.4], [100, 4.1]].map(p), chiudi: true });
  const trovati = b.esegui('vani', {}).esito.vani, vani = trovati.map(v => v.area), dove = trovati.map(v => v.centro).sort((p, q) => p[0] - q[0]);
  assert.ok(Math.hypot(dove[1][0] - G[0] - dove[0][0], dove[1][1] - G[1] - dove[0][1]) < 0.01, 'il centro del vano: ' + dove.join(' '));
  assert.equal(vani.length, 2);
  assert.ok(Math.abs(vani[0] - vani[1]) < 1e-4, vani.join(' '));
  // il motivo riempie, e i suoi tratti stanno dentro
  const contorno = [[0, 0], [12, 0], [12, 8], [0, 8]].map(su), tratti = m('libMotivoTratti')(contorno, 'prato', 0.5, 0);
  assert.ok(tratti.length > 300 && tratti.every(([p, q]) => [p, q].every(r => r[0] >= G[0] - 1e-6 && r[0] <= G[0] + 12 + 1e-6 && r[1] >= G[1] - 1e-6 && r[1] <= G[1] + 8 + 1e-6)), 'tratti: ' + tratti.length);
  assert.ok(Math.abs(b.esegui('superficie', { superficie: 'prato', punti: contorno }).esito.area - 96) < 1e-6);
  const poli = m('TIPI').polilinea.misure({ punti: contorno.map(p => [p[0] + 0.37, p[1] + 0.11]), chiusa: true }).find(x => x.titolo === 'Area').valore;
  assert.ok(Math.abs(poli - 96) < 1e-6, 'area della polilinea: ' + poli);
  // agganci
  const estremi = m('TIPI').tracciato.agganci(m('docOggetto')(doc, lontani[1]));
  uguale(estremi[0].p, G);
});
