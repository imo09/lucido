// Prove dei comandi aggiunti a disegno e modifica, senza browser: serie, stira, unisci, copia proprietà, testo su più righe, direttrice,
// appunti fra disegni, spezza, dividi, cima, allinea, ordine, ellisse, poligono, punto, retta. In un colpo e guidati dalla riga di comando.
import test from 'node:test';
import assert from 'node:assert/strict';
import { banchetto, nucleo, semplice, carica, leggi, FILE_AIUTO } from './carica.mjs';

const tondo = v => JSON.parse(JSON.stringify(v, (k, x) => typeof x === 'number' ? Math.round(x * 1e6) / 1e6 + 0 : x));
const uguale = (a, b, perche) => assert.deepEqual(tondo(semplice(a)), tondo(semplice(b)), perche);
function banco() {
  const b = banchetto(), { m, doc } = b;
  m('edilSegui')(b.lavoro.registro);
  const fai = (nome, argomenti) => { const e = b.esegui(nome, argomenti); assert.equal(e.ok, true, nome + ': ' + e.errore); return semplice(e.esito); };
  const metti = dati => { let id; b.lavoro.registro.esegui('Prova', t => { id = t.aggiungi(dati); }); return id; };
  return { ...b, fai, metti, no: (nome, argomenti, testo) => { const e = b.esegui(nome, argomenti); assert.equal(e.ok, false, nome); assert.match(e.errore, testo); },
    o: id => tondo(semplice(m('docOggetto')(doc, id))), passi: () => b.lavoro.registro.fatti.length, seleziona: (...ids) => b.lavoro.selezione.solo(ids), errori: () => semplice(b.storia().filter(r => r.startsWith('errore'))) };
}
const NUOVI = { serie: 'SR', stira: 'S', unisci: 'J', 'copia-proprieta': 'MA', paragrafo: 'MT', direttrice: 'LE', 'copia-appunti': 'CAP', 'taglia-appunti': 'TAP', incolla: 'INC', spezza: 'BR', dividi: 'DIV',
  cima: 'CHA', allinea: 'AL', ordine: 'DR', ellisse: 'EL', poligono: 'POL', punto: 'PT', retta: 'XL', maniglia: 'MG', vertice: 'VE' };

test('ogni comando ha sigla, aiuto completo, icona sua, guida e descrizione dei parametri', () => {
  const m = nucleo(), pagina = leggi('src/63-modifica-schermo.js') + leggi('src/63-maniglie-schermo.js'), comuni = { ...carica(['52-icone.js'])('ICONE') };
  for (const [nome, sigla] of Object.entries(NUOVI)) {
    const def = m('comandoTrova')(nome), d = m('comandoDescrizione')(def);
    assert.equal(m('comandoTrova')(sigla).nome, nome, sigla);
    assert.ok(d.aiuto.breve && d.aiuto.passi.length && d.aiuto.esempio.startsWith(sigla), nome + ': aiuto');
    assert.match(pagina, new RegExp('\\b' + d.icona + ': \'M'), nome + ': icona');
    assert.equal(comuni[d.icona], undefined, nome + ': l\'icona non copre una comune');
    assert.equal(typeof def.guida, 'function');
    for (const [k, p] of Object.entries(d.schema.properties)) assert.ok(p.description.length > 8, nome + '.' + k);
  }
  assert.ok(FILE_AIUTO.includes('42-aiuto-maniglie.js'));
});

// ---------- primo gruppo ----------

test('serie rettangolare: righe, colonne, distanze negative, un passo solo; la porta sta nel muro nuovo', () => {
  const b = banco(), muro = b.metti({ tipo: 'muro', da: [0, 0], a: [2, 0], spessore: 0.2 }), porta = b.metti({ tipo: 'porta', pos: [1, 0], larghezza: 0.8, muro }), prima = b.passi();
  const e = b.fai('serie', { oggetti: [muro, porta], colonne: 3, righe: 2, passoX: 4, passoY: -5 });
  assert.equal(e.creati.length, 10); assert.equal(b.passi(), prima + 1);
  const muri = b.oggetti().filter(o => o.tipo === 'muro'), porte = b.oggetti().filter(o => o.tipo === 'porta');
  uguale(muri.map(o => o.da), [[0, 0], [4, 0], [8, 0], [0, -5], [4, -5], [8, -5]]);
  for (const p of porte) { const suo = muri.find(x => x.id === p.muro); uguale(p.pos, [suo.da[0] + 1, suo.da[1]]); }
  assert.equal(new Set(porte.map(p => p.muro)).size, 6);
  b.no('serie', { oggetti: [muro] }, /almeno due righe o due colonne/);
  b.no('serie', { oggetti: [muro], colonne: 2 }, /manca la distanza fra le colonne/);
  b.no('serie', { oggetti: [muro], colonne: 2.5, passoX: 1 }, /numero intero/);
  b.no('serie', { oggetti: [muro], colonne: 100, righe: 100, passoX: 1, passoY: 1 }, /più di 5000/);
});

test('serie polare: giro completo, arco di giro, copie dritte; guidata', () => {
  const b = banco(), id = b.metti({ tipo: 'linea', da: [1, 0], a: [2, 0] });
  b.fai('serie', { oggetti: [id], tipo: 'polare', centro: [0, 0], quanti: 4 });
  uguale(b.oggetti().map(o => o.a), [[2, 0], [0, 2], [-2, 0], [0, -2]]);
  const c = banco(), l = c.metti({ tipo: 'linea', da: [1, 0], a: [3, 0] });
  c.fai('serie', { oggetti: [l], tipo: 'polare', centro: [0, 0], quanti: 3, angolo: -90, ruota: false });
  uguale(c.oggetti().at(-1).da, [-1, -2]); uguale(c.oggetti().at(-1).a, [1, -2]);
  const g = banco(), x = g.metti({ tipo: 'cerchio', centro: [2, 0], raggio: 0.5 });
  g.seleziona(x); g.riga('SR', 'P', '0;0', '6', '', 'S'); assert.deepEqual(g.errori(), []); assert.equal(g.oggetti().length, 6);
  const r = banco(), y = r.metti({ tipo: 'cerchio', centro: [0, 0], raggio: 0.5 });
  r.seleziona(y); r.riga('SR', 'R', '4', '2', '3', '-5'); assert.deepEqual(r.errori(), []);
  uguale(r.oggetti().at(-1).centro, [9, -5]);
  r.seleziona(y); r.riga('SR R 2 1 C 7;3'); assert.deepEqual(r.errori(), []); uguale(r.oggetti().at(-1).centro, [7, 0]);
});

test('stira: a cavallo si allunga, dentro si sposta, porte nei muri, archi, quote, solo i selezionati', () => {
  const b = banco(), m1 = b.metti({ tipo: 'muro', da: [0, 0], a: [6, 0], spessore: 0.3 }), m2 = b.metti({ tipo: 'muro', da: [6, 0], a: [6, 4], spessore: 0.3 });
  const p1 = b.metti({ tipo: 'porta', pos: [1, 0], larghezza: 0.8, muro: m1 }), p2 = b.metti({ tipo: 'porta', pos: [6, 2], angolo: 90, larghezza: 0.8, muro: m2 }), p3 = b.metti({ tipo: 'finestra', pos: [5, 0], larghezza: 0.8, muro: m1 });
  const q = b.metti({ tipo: 'quota', da: [0, 0], a: [6, 0], linea: [3, -1] }), c = b.metti({ tipo: 'cerchio', centro: [5, 2], raggio: 0.5 }), prima = b.passi();
  const e = b.fai('stira', { angolo1: [4, -2], angolo2: [7, 5], da: [0, 0], a: [1, 0] });
  assert.equal(b.passi(), prima + 1); assert.match(e.messaggio, /stirati di 1,00 m/);
  uguale([b.o(m1).da, b.o(m1).a, b.o(m2).da, b.o(m2).a], [[0, 0], [7, 0], [7, 0], [7, 4]]);
  uguale([b.o(p1).pos, b.o(p2).pos, b.o(p3).pos], [[1, 0], [7, 2], [6, 0]], 'la porta fuori resta, quella del muro spostato lo segue, la finestra nel riquadro si sposta');
  uguale([b.o(q).a, b.o(q).linea, b.o(c).centro], [[7, 0], [3, -1], [6, 2]]);
  // solo la finestra nel riquadro: scorre nel suo muro
  b.fai('stira', { angolo1: [5.4, -0.5], angolo2: [6.9, 0.5], da: [0, 0], a: [-1, 0.7] });
  uguale([b.o(p3).pos, b.o(m1).a], [[5, 0], [7, 0]]);
  // solo i selezionati, guidato
  const l1 = b.metti({ tipo: 'linea', da: [20, 0], a: [22, 0] }), l2 = b.metti({ tipo: 'linea', da: [20, 1], a: [22, 1] });
  b.seleziona(l1); b.riga('S 21;-1 23;2 0;0 @1;0'); assert.deepEqual(b.errori(), []);
  uguale([b.o(l1).a, b.o(l2).a], [[23, 0], [22, 1]]);
  // un arco preso per un estremo resta un arco che finisce nei punti giusti; preso tutto si sposta
  const arco = b.metti({ tipo: 'arco', centro: [40, 0], raggio: 1, da: 0, a: 180 });
  b.fai('stira', { angolo1: [40.5, -0.5], angolo2: [41.5, 0.5], da: [0, 0], a: [1, 0] });
  const a = b.o(arco), capo = g => tondo([a.centro[0] + a.raggio * Math.cos(g * Math.PI / 180), a.centro[1] + a.raggio * Math.sin(g * Math.PI / 180)]).map(v => Math.round(v * 1e5) / 1e5 + 0);
  assert.deepEqual([capo(a.da), capo(a.a)], [[42, 0], [39, 0]]);
  b.no('stira', { angolo1: [100, 100], angolo2: [101, 101], da: [0, 0], a: [1, 0] }, /nessun punto da muovere/);
  b.no('stira', { angolo1: [21.5, 0.5], angolo2: [22.5, 1.5], da: [2, 0], a: [0, 0] }, /lunghezza zero/);
});

test('unisci: linee in fila, polilinea aperta e chiusa, archi in cerchio, stile e campi del primo', () => {
  const b = banco(), l = (da, a, altro) => b.metti({ tipo: 'linea', da, a, ...altro });
  const a1 = l([0, 0], [1, 0], { colore: 'rosso', codice: 'K' }), a2 = l([3, 0], [2, 0]);
  const e = b.fai('unisci', { oggetti: [a1, a2] });
  uguale([b.o(a1).da, b.o(a1).a, b.o(a1).colore, b.o(a1).codice, b.oggetti().length], [[0, 0], [3, 0], 'rosso', 'K', 1]); assert.match(e.messaggio, /2 pezzi uniti in linea/);
  const lati = [l([10, 0], [12, 0], { codice: 'Z' }), l([12, 2], [12, 0]), l([12, 2], [10, 2]), l([10, 0], [10, 2])], solo = l([50, 0], [51, 1]);
  const f = b.fai('unisci', { oggetti: [...lati, solo] }), nuova = b.oggetti().find(o => o.tipo === 'polilinea');
  uguale([nuova.punti.length, nuova.chiusa, nuova.codice, b.oggetti().length], [4, true, 'Z', 3]); assert.match(f.messaggio, /4 pezzi uniti in polilinea chiusa, 1 oggetto lasciato com'era/);
  const arco = (da, a) => b.metti({ tipo: 'arco', centro: [30, 0], raggio: 2, da, a }), x = arco(0, 90), y = arco(90, 180);
  b.fai('unisci', { oggetti: [x, y] }); uguale([b.o(x).da, b.o(x).a], [0, 180]);
  b.fai('unisci', { oggetti: [x, arco(180, 0)] }); uguale(b.oggetti().filter(o => o.tipo === 'cerchio').map(o => [o.centro, o.raggio]), [[[30, 0], 2]]);
  const p = b.metti({ tipo: 'polilinea', punti: [[60, 0], [61, 0], [61, 1]] }), coda = l([60, 0], [59, 0]);
  b.fai('unisci', { oggetti: [p, coda] }); uguale(b.o(p).punti, [[59, 0], [60, 0], [61, 0], [61, 1]], 'una polilinea che cresce tiene il suo id');
  b.no('unisci', { oggetti: [solo, a1] }, /non si toccano/);
});

test('copia proprietà: stile sempre, misure del testo solo fra testi, mai geometria', () => {
  const b = banco(), modello = b.metti({ tipo: 'testo', pos: [0, 0], testo: 'A', altezza: 0.5, colore: 'blu', penna: 0.35 }), t = b.metti({ tipo: 'testo', pos: [1, 1], testo: 'B', altezza: 0.2, tipoLinea: 'tratteggiata' });
  const muro = b.metti({ tipo: 'muro', da: [0, 0], a: [4, 0], spessore: 0.3 });
  b.fai('copia-proprieta', { da: modello, oggetti: [t, muro] });
  uguale([b.o(t).altezza, b.o(t).colore, b.o(t).penna, b.o(t).testo, 'tipoLinea' in b.o(t)], [0.5, 'blu', 0.35, 'B', false]);
  uguale([b.o(muro).colore, b.o(muro).spessore], ['blu', 0.3]);
  b.no('copia-proprieta', { da: modello, oggetti: [t] }, /già uguali/);
});

test('testo su più righe e direttrice: guidati, in un colpo, righe vuote, resa e formati', () => {
  const b = banco();
  b.riga('MT 1;1', '0,3', 'Prima riga', 'Seconda, con spazi', ''); assert.deepEqual(b.errori(), []);
  const p = b.oggetti()[0]; uguale([p.tipo, p.testo, p.altezza], ['paragrafo', 'Prima riga\nSeconda, con spazi', 0.3]);
  const prim = b.m('oggettoPrimitive')(b.doc, b.doc.oggetti[0]); uguale(prim.map(x => [x.testo, x.pos]), [['Prima riga', [1, 1]], ['Seconda, con spazi', [1, 0.52]]]);
  b.riga('LE 5;5 6;6', '', 'Nota', 'due', ''); assert.deepEqual(b.errori(), []);
  const n = b.oggetti()[1]; uguale([n.tipo, n.punti, n.testo, n.punta], ['direttrice', [[5, 5], [6, 6]], 'Nota\ndue', 'freccia']);
  b.riga('LE P N 8;5 7;6', '', 'Altra', ''); uguale([b.oggetti()[2].punta, b.errori()], ['nessuna', []]);
  // sulla carta: senza altezza in metri, testo e nota restano alti uguali a ogni scala (2 e 1,50 mm)
  b.riga('LE 5;5 6;6', '', 'Nota', ''); uguale(b.oggetti()[3].altezzaCarta, 1.5);
  b.fai('paragrafo', { pos: [0, 0], testo: 'Uno\nDue', carta: 2.5 });
  const alto = scala => b.m('oggettoPrimitive')({ ...b.doc, scala }, b.doc.oggetti[4])[0].h;
  uguale([alto(100), alto(50)].map(x => Math.round(x * 1e6) / 1e6), [0.25, 0.125]);
  b.no('paragrafo', { pos: [0, 0], testo: ' \n ' }, /serve un testo/);
  const svg = b.m('espSvg')(b.doc, { colori: () => 'black', fondo: 'white', largoPx: 800 }).svg; assert.ok(svg.includes('Seconda, con spazi') && svg.includes('Nota'));
});

test('appunti fra disegni: lucidi e blocchi che servono, nomi in conflitto, porta con e senza muro, posto originale', () => {
  const m = nucleo(), apri = nome => { const lavoro = m('lavoroNuovo')(m('docNuovo')(nome)); m('edilSegui')(lavoro.registro); return lavoro; };
  const uno = apri('Uno'), due = apri('Due'), fai = (l, nome, arg) => { const e = m('comandoEsegui')(l, nome, arg); assert.equal(e.ok, true, e.errore); return semplice(e.esito); };
  assert.match(m('comandoEsegui')(due, 'incolla', {}).errore, /nulla da incollare/);
  let muro, porta, sola, ins;
  uno.registro.esegui('Prova', t => {
    const l = t.lucido.aggiungi({ nome: 'SPECIALE', colore: 'verde' }), dentro = t.lucido.aggiungi({ nome: 'DENTRO', colore: 'rosso' });
    muro = t.aggiungi({ tipo: 'muro', da: [0, 0], a: [4, 0], spessore: 0.3, lucido: l, codice: 'M1' }); porta = t.aggiungi({ tipo: 'porta', pos: [2, 0], larghezza: 0.8, muro });
    t.blocco.aggiungi({ nome: 'PIEDE', base: [0, 0], oggetti: [{ tipo: 'linea', da: [0, 0], a: [1, 0], lucido: dentro }] });
    t.blocco.aggiungi({ nome: 'TAVOLO', base: [0, 0], oggetti: [{ tipo: 'inserimento', blocco: 'PIEDE', pos: [1, 1], lucido: '0' }] });
    ins = t.aggiungi({ tipo: 'inserimento', blocco: 'TAVOLO', pos: [3, 3] });
  });
  due.registro.esegui('Prova', t => t.blocco.aggiungi({ nome: 'PIEDE', base: [0, 0], oggetti: [{ tipo: 'cerchio', centro: [0, 0], raggio: 9, lucido: '0' }] }));
  const passi = uno.registro.fatti.length;
  fai(uno, 'copia-appunti', { oggetti: [muro, porta, ins], base: [0, 0] });
  assert.equal(uno.registro.fatti.length, passi, 'copiare non cambia il disegno');
  const primaDue = due.registro.fatti.length, e = fai(due, 'incolla', { punto: [10, 10] });
  assert.equal(due.registro.fatti.length, primaDue + 1);
  assert.match(e.messaggio, /3 oggetti incollati, 2 lucidi nuovi \(.*SPECIALE.*\), 2 blocchi nuovi.*PIEDE-2/);
  const [mu, po, bl] = e.creati.map(id => semplice(m('docOggetto')(due.doc, id))), nomeDi = id => due.doc.lucidi.find(l => l.id === id).nome;
  uguale([mu.da, mu.codice, nomeDi(mu.lucido), po.muro === mu.id, po.pos, bl.pos], [[10, 10], 'M1', 'SPECIALE', true, [12, 10], [13, 13]]);
  uguale([due.doc.blocchi.TAVOLO.oggetti[0].blocco, due.doc.blocchi.PIEDE.oggetti[0].tipo, nomeDi(due.doc.blocchi['PIEDE-2'].oggetti[0].lucido)], ['PIEDE-2', 'cerchio', 'DENTRO']);
  const n = due.doc.oggetti.length; due.registro.annulla(); assert.equal(due.doc.oggetti.length, n - 3); assert.equal(due.doc.blocchi.TAVOLO, undefined); due.registro.ripeti();
  // la seconda volta nulla di nuovo oltre agli oggetti: i blocchi e i lucidi ci sono già
  const quanti = [Object.keys(due.doc.blocchi).length, due.doc.lucidi.length]; fai(due, 'incolla', {}); assert.deepEqual([Object.keys(due.doc.blocchi).length, due.doc.lucidi.length], quanti);
  // una porta senza il suo muro resta libera, nel posto originale
  fai(uno, 'copia-appunti', { oggetti: [porta] }); const s = fai(due, 'incolla', {}); sola = semplice(m('docOggetto')(due.doc, s.creati[0])); uguale([sola.muro, sola.pos], [null, [2, 0]]);
  // taglia: via dal disegno, un passo
  fai(uno, 'taglia-appunti', { oggetti: [ins] }); assert.equal(m('docOggetto')(uno.doc, ins), undefined);
  // il testo degli appunti: avanti e indietro, e ciò che non è suo si lascia stare
  const testo = JSON.stringify(m('MOD_APPUNTI').dati); uguale(m('modAppuntiLeggi')(testo).oggetti, m('MOD_APPUNTI').dati.oggetti);
  assert.equal(m('modAppuntiLeggi')('ciao'), null); assert.equal(m('modAppuntiLeggi')('{"a":1}'), null);
  assert.throws(() => m('modAppuntiLeggi')('{"formato":"lucido-appunti","versione":1,"oggetti":[{"tipo":"linea"}]}'), /non si leggono/);
  assert.throws(() => m('modAppuntiLeggi')('{"formato":"lucido-appunti","versione":999}'), /più nuova/);
});

test('incollare due volte lo stesso blocco in conflitto non lo raddoppia', () => {
  const m = nucleo(), apri = nome => m('lavoroNuovo')(m('docNuovo')(nome)), uno = apri('Uno'), due = apri('Due');
  let ins; uno.registro.esegui('P', t => { t.blocco.aggiungi({ nome: 'B', base: [0, 0], oggetti: [{ tipo: 'linea', da: [0, 0], a: [1, 0], lucido: '0' }] }); ins = t.aggiungi({ tipo: 'inserimento', blocco: 'B', pos: [0, 0] }); });
  due.registro.esegui('P', t => t.blocco.aggiungi({ nome: 'B', base: [0, 0], oggetti: [{ tipo: 'linea', da: [0, 0], a: [5, 0], lucido: '0' }] }));
  m('comandoEsegui')(uno, 'copia-appunti', { oggetti: [ins] });
  for (let i = 0; i < 2; i++) assert.equal(m('comandoEsegui')(due, 'incolla', { punto: [i, 0] }).ok, true);
  assert.deepEqual(Object.keys(due.doc.blocchi).sort(), ['B', 'B-2']);
});

// ---------- secondo gruppo ----------

test('spezza: linea, polilinea aperta e chiusa, cerchio, arco, un punto solo', () => {
  const b = banco(), l = b.metti({ tipo: 'linea', da: [0, 0], a: [4, 0], codice: 'Q' });
  const e = b.fai('spezza', { oggetto: l, da: [3, 0.1], a: [1, 0] }), altro = b.oggetti().find(o => o.id !== l);
  uguale([b.o(l).a, altro.da, altro.a, altro.codice], [[1, 0], [3, 0], [4, 0], 'Q']); assert.match(e.messaggio, /Linea in due pezzi/);
  b.fai('spezza', { oggetto: l, da: [0.5, 0] }); uguale(b.o(l).a, [0.5, 0]);
  const r = b.metti({ tipo: 'polilinea', punti: [[10, 0], [14, 0], [14, 2], [10, 2]], chiusa: true });
  b.fai('spezza', { oggetto: r, da: [11, 0], a: [13, 0] }); uguale([b.o(r).chiusa, b.o(r).punti], [false, [[13, 0], [14, 0], [14, 2], [10, 2], [10, 0], [11, 0]]]);
  const r2 = b.metti({ tipo: 'polilinea', punti: [[20, 0], [24, 0], [24, 2]], chiusa: true });
  b.fai('spezza', { oggetto: r2, da: [22, 0] }); uguale(b.o(r2).punti, [[22, 0], [24, 0], [24, 2], [20, 0], [22, 0]]);
  const c = b.metti({ tipo: 'cerchio', centro: [30, 0], raggio: 1 }), n = b.fai('spezza', { oggetto: c, da: [31, 0], a: [30, 1] }), arco = b.o((n.creati[0] || c));
  uguale([arco.tipo, arco.da, arco.a], ['arco', 90, 0]);
  b.no('spezza', { oggetto: b.metti({ tipo: 'cerchio', centro: [30, 0], raggio: 1 }), da: [31, 0] }, /due punti diversi/);
  b.no('spezza', { oggetto: l, da: [0, 0] }, /su un estremo/); b.no('spezza', { oggetto: l, da: [0, 0], a: [9, 0] }, /prendono tutto/);
  b.no('spezza', { oggetto: b.metti({ tipo: 'testo', pos: [0, 0], testo: 'A' }), da: [0, 0] }, /vale per linee/);
});

test('dividi: punti e pezzi, parti e passo, cerchio e polilinea', () => {
  const b = banco(), l = b.metti({ tipo: 'linea', da: [0, 0], a: [4, 0] });
  uguale(b.fai('dividi', { oggetto: l, parti: 4 }).creati.map(id => b.o(id).pos), [[1, 0], [2, 0], [3, 0]]);
  const e = b.fai('dividi', { oggetto: l, passo: 1.5 }); uguale([e.creati.map(id => b.o(id).pos), e.resto], [[[1.5, 0], [3, 0]], 1]); assert.match(e.messaggio, /avanzano 1,00 m/);
  uguale(b.fai('dividi', { oggetto: b.metti({ tipo: 'cerchio', centro: [0, 0], raggio: 1 }), parti: 4 }).creati.map(id => b.o(id).pos), [[1, 0], [0, 1], [-1, 0], [0, -1]]);
  const p = b.metti({ tipo: 'polilinea', punti: [[10, 0], [12, 0], [12, 2]] }), d = b.fai('dividi', { oggetto: p, parti: 2, modo: 'pezzi' });
  uguale([b.o(p).punti, b.o(d.creati[0]).punti], [[[10, 0], [12, 0]], [[12, 0], [12, 2]]]);
  const k = b.metti({ tipo: 'polilinea', punti: [[20, 0], [22, 0], [22, 2], [20, 2]], chiusa: true }), pezzi = b.fai('dividi', { oggetto: k, parti: 4, modo: 'pezzi' });
  assert.equal(pezzi.creati.length + pezzi.cambiati.length, 4);
  b.no('dividi', { oggetto: l, passo: 9 }, /meno del passo/); b.no('dividi', { oggetto: l }, /serve il numero di parti oppure il passo/);
});

test('cima, allinea, ordine', () => {
  const b = banco(), a = b.metti({ tipo: 'linea', da: [0, 0], a: [4, 0], colore: 'rosso' }), c = b.metti({ tipo: 'linea', da: [5, 1], a: [5, 4] });
  const e = b.fai('cima', { primo: a, secondo: c, distanza1: 0.5, distanza2: 1 });
  uguale([b.o(a).a, b.o(c).da, b.o(e.creati[0]).da, b.o(e.creati[0]).a, b.o(e.creati[0]).colore], [[4.5, 0], [5, 1], [4.5, 0], [5, 1], 'rosso']);
  b.no('cima', { primo: a, secondo: c, distanza1: 50 }, /più lunga di una delle linee/);
  const l = b.metti({ tipo: 'linea', da: [0, 10], a: [2, 10] });
  assert.match(b.fai('allinea', { oggetti: [l], da1: [0, 10], a1: [5, 5], da2: [2, 10], a2: [5, 9] }).messaggio, /rotazione 90,00°/); uguale([b.o(l).da, b.o(l).a], [[5, 5], [5, 7]]);
  b.fai('allinea', { oggetti: [l], da1: [5, 5], a1: [0, 0], da2: [5, 7], a2: [4, 0], scala: true }); uguale([b.o(l).da, b.o(l).a], [[0, 0], [4, 0]]);
  b.no('allinea', { oggetti: [l], da1: [0, 0], a1: [1, 1], da2: [1, 0] }, /ne manca uno/);
  const o = banco(), [x, y, z] = [1, 2, 3].map(r => o.metti({ tipo: 'cerchio', centro: [0, 0], raggio: r })), fila = () => o.oggetti().map(k => k.raggio).join('');
  o.fai('ordine', { oggetti: [x] }); assert.equal(fila(), '231'); o.fai('ordine', { oggetti: [x, z], dove: 'fondo' }); assert.equal(fila(), '312');
  o.fai('ordine', { oggetti: [z], dove: 'sopra', riferimento: x }); assert.equal(fila(), '132'); o.fai('ordine', { oggetti: [y], dove: 'sotto', riferimento: x }); assert.equal(fila(), '213');
  o.lavoro.registro.annulla(); assert.equal(fila(), '132'); o.no('ordine', { oggetti: [y], dove: 'sotto' }, /serve l'oggetto di riferimento/);
  // una porta resta nel suo muro
  const w = banco(), muro = w.metti({ tipo: 'muro', da: [0, 0], a: [4, 0], spessore: 0.3 }), porta = w.metti({ tipo: 'porta', pos: [2, 0], larghezza: 0.8, muro });
  w.fai('ordine', { oggetti: [muro] }); assert.equal(w.o(porta).muro, muro); assert.equal(w.oggetti().length, 2);
});

test('ellisse, poligono, punto, retta: guidati e in un colpo', () => {
  const b = banco();
  b.riga('EL 0;0 2;0 1'); uguale([b.oggetti()[0].semiasse1, b.oggetti()[0].semiasse2, b.oggetti()[0].angolo], [2, 1, 0]);
  b.riga('POL 6 10;0 11;0'); uguale([b.oggetti()[1].punti.length, b.oggetti()[1].punti[0], b.oggetti()[1].chiusa], [6, [11, 0], true]);
  b.riga('POL 4 20;0 L 21;0'); uguale(b.oggetti()[2].punti[0], [21, 1]);
  b.riga('PT 1;1 2;1', ''); uguale(b.oggetti().slice(3).map(o => o.pos), [[1, 1], [2, 1]]);
  b.riga('XL 0;5 90', ''); uguale([b.oggetti()[5].tipo, b.oggetti()[5].angolo], ['retta', 90]);
  b.riga('XL O 0;3 0;4', ''); uguale(b.oggetti().slice(6).map(o => [o.pos, o.angolo]), [[[0, 3], 0], [[0, 4], 0]]);
  assert.deepEqual(b.errori(), []);
  b.no('poligono', { lati: 2.5 + 1, centro: [0, 0], punto: [1, 0] }, /numero intero da 3 a 120/);
  // la retta attraversa il disegno e cresce con lui
  const lunga = () => { const [p] = b.m('oggettoPrimitive')(b.doc, b.doc.oggetti[6]); return Math.max(...p.punti.map(q => q[0])); }, prima = lunga();
  b.metti({ tipo: 'linea', da: [0, 0], a: [500, 0] }); assert.ok(prima < 40 && lunga() > 500);
  assert.ok(b.m('oggettoIngombro')(b.doc, b.doc.oggetti[6]).x2 > 500);
});

test('i tipi nuovi escono in DXF come linee e testi, e si rileggono dal file del disegno', () => {
  const b = banco();
  b.fai('paragrafo', { pos: [0, 0], testo: 'Riga uno\nRiga due' }); b.fai('direttrice', { punti: [[1, 1], [2, 2]], testo: 'Nota' });
  b.fai('ellisse', { centro: [5, 5], asse: [7, 5], semiasse: 1 }); b.fai('punto', { punti: [[3, 3]] }); b.fai('retta', { punto: [0, 0], angolo: 45 });
  const dxf = b.m('dxfScrivi')(b.doc).testo;
  for (const t of ['Riga uno', 'Riga due', 'Nota']) assert.ok(dxf.includes(t), t);
  assert.ok((dxf.match(/POLYLINE/g) || []).length >= 2 && (dxf.match(/\bLINE\b/g) || []).length >= 1);
  const riletto = b.m('docControlla')(JSON.parse(JSON.stringify(b.doc))); assert.equal(riletto.oggetti.length, 5);
});
