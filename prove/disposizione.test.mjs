// PROVE della disposizione dell'interfaccia, senza browser: il modello (55-disposizione.js) con il registro dei comandi vero.
import test from 'node:test';
import assert from 'node:assert/strict';
import { carica, NUCLEO, depositoFinto, banchetto } from './carica.mjs';

const FILE = [...NUCLEO, '52-icone.js', '54-registri.js', '55-disposizione.js'];
const uguale = (a, b, detto) => assert.deepEqual(JSON.parse(JSON.stringify(a)), b, detto);
function banco() {
  const m = carica([...new Set(FILE)].sort(), { localStorage: depositoFinto() });
  const pannello = m('pannello');
  for (const [id, zona, ordine] of [['lucidi', 'destra', 10], ['proprieta', 'destra', 20], ['sottofondi', 'destra', 40], ['assistente', 'laterale', 10], ['libreria', 'laterale', 60]]) pannello({ id, titolo: id, zona, ordine, disegna: () => [] });
  return m;
}
const tutti = (gruppi, id) => gruppi.find(g => g.id === id).comandi.map(c => c.nome);   // anche quelli nel menu "Altri"
const nomi = (gruppi, id) => [...gruppi.find(g => g.id === id).comandi.map(c => c.nome)];

test('ogni comando che si usa ha un pulsante, nel gruppo e nella scheda giusti', () => {
  const m = banco(), gruppi = m('dispStrumenti')(m('dispVuota')());
  const con = new Set(gruppi.flatMap(g => g.comandi.map(c => c.nome)));
  const senza = m('comandiElenco')().filter(c => c.tavolozza !== false && !con.has(c.nome) && !['assistente', 'aiuto'].includes(c.gruppo)).map(c => c.nome);
  uguale(senza, []);
  const scheda = Object.fromEntries(gruppi.map(g => [g.id, g.scheda]));
  uguale([scheda.disegna, scheda.modifica, scheda.edilizia, scheda.annota, scheda.blocchi, scheda.sottofondi, scheda.tavole, scheda.vista], ['inizio', 'inizio', 'edilizia', 'annota', 'inserisci', 'inserisci', 'tavole', 'vista']);
  assert.ok(gruppi.find(g => g.id === 'sottofondi').raccolto, 'i comandi dei sottofondi stanno sotto un pulsante solo');
});

test('i comandi meno usati: nel menu "Altri" del gruppo nell\'aspetto classico, pulsanti con le schede; se ne tira fuori uno alla volta', () => {
  const m = banco(), strumenti = m('dispStrumenti'), base = m('dispVuota')(), gruppo = (d, id, aspetto) => strumenti(d, aspetto).find(g => g.id === id);
  assert.ok(gruppo(base, 'disegna').altri.includes('ellisse') && !gruppo(base, 'disegna').altri.includes('linea'));
  uguale(gruppo(base, 'disegna', 'schede').altri, []);
  uguale([gruppo(base, 'tavole').raccolto, gruppo(base, 'tavole', 'schede').raccolto], [true, false]);
  // spostare un pulsante non tira fuori gli altri; mettere un comando fra i pulsanti sì, e togliendolo sparisce
  let d = m('dispPasso')(base, 'linea', 1);
  uguale(gruppo(d, 'disegna').altri, [...gruppo(base, 'disegna').altri]);
  d = m('dispPulsante')(d, 'ellisse', { gruppo: 'disegna', prima: 'linea' });
  assert.ok(!gruppo(d, 'disegna').altri.includes('ellisse') && gruppo(d, 'disegna').altri.includes('punto'));
  uguale(nomi(strumenti(d), 'disegna').filter(n => !gruppo(d, 'disegna').altri.includes(n)).slice(0, 3), ['polilinea', 'ellisse', 'linea']);
  uguale(m('dispOrdina')(d), JSON.parse(JSON.stringify(d)));
});

test('un comando e un gruppo nuovi vanno al loro posto da soli, anche in una disposizione già cambiata', () => {
  const m = banco(), comando = m('comando'), base = m('dispVuota')();
  const cambiata = m('dispPulsante')(base, 'copia', { gruppo: 'modifica', prima: 'cancella' });
  const fai = def => comando({ sigla: '', titolo: def.nome, parametri: {}, aiuto: { breve: 'x', passi: ['x'], esempio: 'x' }, esegui: () => ({}), ...def });
  fai({ nome: 'prova-allinea', gruppo: 'modifica', icona: 'muro', ordine: 21 });
  m('gruppoComandi')({ id: 'computi', titolo: 'Computi', ordine: 60 });
  fai({ nome: 'prova-computo', gruppo: 'computi', icona: 'muro' });
  m('schedaNastro')({ id: 'rilievo', titolo: 'Rilievo', ordine: 80 });
  m('gruppoComandi')({ id: 'mire', titolo: 'Mire', ordine: 61, scheda: 'rilievo' });
  fai({ nome: 'prova-mira', gruppo: 'mire', icona: 'muro' });
  fai({ nome: 'prova-altrove', gruppo: 'modifica', gruppoPulsanti: 'mire', icona: 'muro' });
  fai({ nome: 'prova-senza-icona', gruppo: 'mire' });
  fai({ nome: 'prova-fuori', gruppo: 'mire', icona: 'muro', tavolozza: false });
  const g = m('dispStrumenti')(cambiata), modifica = nomi(g, 'modifica');
  assert.equal(modifica[0], 'copia');
  assert.ok(modifica.includes('prova-allinea') && modifica.indexOf('prova-allinea') === 1, 'il nuovo sta accanto al suo vicino, dovunque sia');
  assert.equal(g.find(x => x.id === 'computi').scheda, 'inserisci', 'un gruppo che non dice nulla va in Inserisci');
  assert.equal(g.find(x => x.id === 'mire').scheda, 'rilievo');
  uguale(nomi(g, 'mire').sort(), ['prova-altrove', 'prova-mira', 'prova-senza-icona'], 'senza icona il pulsante porta la sigla; tavolozza: false lo esclude');
});

test('i pulsanti si spostano, si tolgono, si rimettono, cambiano gruppo; i gruppi cambiano ordine e scheda', () => {
  // nomi: qui solo i pulsanti in vista, senza quelli nel menu "Altri"
  const m = banco(), strumenti = m('dispStrumenti'), nomi = (gruppi, id) => { const g = gruppi.find(g => g.id === id); return [...g.comandi.map(c => c.nome).filter(n => !g.altri.includes(n))]; };
  let d = m('dispVuota')();
  const era = nomi(strumenti(d), 'disegna');
  d = m('dispPasso')(d, 'linea', 1);
  uguale(nomi(strumenti(d), 'disegna').slice(0, 2), [era[1], 'linea']);
  uguale(m('dispPasso')(d, era[1], -1), JSON.parse(JSON.stringify(d)), 'il primo non va più in su');
  d = m('dispPasso')(d, 'linea', -1);
  uguale(nomi(strumenti(d), 'disegna'), era);
  d = m('dispPulsante')(d, 'cerchio', { gruppo: 'annota', prima: 'quota' });
  assert.ok(!nomi(strumenti(d), 'disegna').includes('cerchio'));
  assert.equal(nomi(strumenti(d), 'annota').indexOf('cerchio') + 1, nomi(strumenti(d), 'annota').indexOf('quota'));
  d = m('dispTogliPulsante')(d, 'cerchio');
  assert.ok(!strumenti(d).some(g => g.comandi.some(c => c.nome === 'cerchio')));
  d = m('dispPulsante')(d, 'cerchio', { gruppo: 'disegna' });
  assert.equal(nomi(strumenti(d), 'disegna').at(-1), 'cerchio');
  // un comando raccolto si può mettere anche fuori, e tolto da lì torna nel suo menu
  d = m('dispPulsante')(d, 'sottofondo-scala', { gruppo: 'interroga' });
  assert.ok(nomi(strumenti(d), 'interroga').includes('sottofondo-scala') && !nomi(strumenti(d), 'sottofondi').includes('sottofondo-scala'));
  d = m('dispTogliPulsante')(d, 'sottofondo-scala');
  assert.ok(nomi(strumenti(d), 'sottofondi').includes('sottofondo-scala'));
  d = m('dispMuoviGruppo')(d, 'annota', { prima: 'disegna' });
  assert.equal(strumenti(d)[0].id, 'annota');
  d = m('dispMuoviGruppo')(d, 'annota', { verso: 1 });
  assert.equal(strumenti(d)[1].id, 'annota');
  d = m('dispMuoviGruppo')(d, 'interroga', { scheda: 'inizio' });
  assert.equal(strumenti(d).find(g => g.id === 'interroga').scheda, 'inizio');
  // un gruppo svuotato non resta a schermo
  for (const n of tutti(strumenti(d), 'edilizia')) d = m('dispTogliPulsante')(d, n);
  assert.ok(!strumenti(d).some(g => g.id === 'edilizia'));
});

test('i pannelli stanno in quattro bordi: di partenza, spostati, e quelli arrivati dopo', () => {
  const m = banco(), posti = m('dispPosti'), sposta = m('dispSposta'), P = m('PANNELLI');
  let d = m('dispVuota')();
  uguale(posti(d, P), { sinistra: [['tavolozza']], alto: [], destra: [['lucidi', 'proprieta', 'sottofondi'], ['assistente'], ['libreria']], basso: [] });
  d = sposta(d, 'proprieta', { lato: 'sinistra' }, P);
  uguale(posti(d, P).sinistra, [['tavolozza'], ['proprieta']], 'accanto al disegno');
  d = sposta(d, 'lucidi', { accanto: 'proprieta', come: 'sopra' }, P);
  uguale(posti(d, P).sinistra, [['tavolozza'], ['lucidi', 'proprieta']]);
  d = sposta(d, 'libreria', { accanto: 'sottofondi', come: 'prima' }, P);
  uguale(posti(d, P).destra, [['libreria'], ['sottofondi'], ['assistente']]);
  d = sposta(sposta(d, 'libreria', { lato: 'basso' }, P), 'lucidi', { accanto: 'libreria', come: 'sotto' }, P);
  uguale(posti(d, P).basso, [['libreria'], ['lucidi']], 'in basso stanno uno accanto all\'altro');
  d = sposta(d, 'tavolozza', { accanto: 'sottofondi', come: 'sotto' }, P);
  uguale(posti(d, P).destra, [['sottofondi'], ['tavolozza'], ['assistente']], 'la tavolozza ha sempre una colonna sua');
  m('pannello')({ id: 'tavole', titolo: 'Tavole', zona: 'destra', ordine: 50, disegna: () => [] });
  assert.ok(posti(d, P).destra[0].includes('tavole'), 'un pannello nuovo entra nella pila che c\'è');
  uguale(m('dispSposta')(d, 'lucidi', { accanto: 'lucidi', come: 'sopra' }, P), JSON.parse(JSON.stringify(d)));
});

test('dati guasti nelle preferenze non fermano l\'app: tornano i valori di partenza', () => {
  const m = banco(), ordina = m('dispOrdina'), vuota = JSON.parse(JSON.stringify(m('dispVuota')()));
  for (const guasto of [null, 7, 'x', [], { aspetto: 'boh', posti: 3, misure: [], nascosti: 'x', strumenti: { tolti: 5, gruppi: [], ordine: {}, schede: { a: 1 } } }]) uguale(ordina(guasto), vuota);
  const strana = ordina({ posti: { sinistra: [['lucidi', 'lucidi', 'non-ce', 4]], destra: 'x' }, misure: { lucidi: -3, basso: 200 }, strumenti: { gruppi: { disegna: ['non-ce', 'arco'] } } });
  const posti = m('dispPosti')(strana, m('PANNELLI'));
  uguale(posti.sinistra, [['tavolozza'], ['lucidi']]);
  assert.equal(Object.values(posti).flat(2).length, 6, 'ogni pannello c\'è, una volta sola');
  uguale(strana.misure, { basso: 200 });
  assert.equal(nomi(m('dispStrumenti')(strana), 'disegna').filter(n => n === 'arco').length, 1);
});

// ---------- blocco C: agganci nuovi, ISOLA, voci del clic destro ----------
const vicini = (a, b, eps = 1e-6) => assert.ok(a && Math.hypot(a[0] - b[0], a[1] - b[1]) < eps, JSON.stringify(a) + ' invece di ' + JSON.stringify(b));

test('agganci: tangente a cerchi e archi, solo da fuori e solo dove l\'arco c\'è', () => {
  const b = banchetto(), m = b.m, trova = (p, opz) => m('aggTrova')(b.doc, p, 0.1, opz);
  b.esegui('cerchio', { centro: [0, 0], raggio: 3 });
  const t = 9 / 5, h = 12 / 5;   // da [5, 0]: i due punti di tangenza sono [1,8; 2,4] e [1,8; -2,4]
  for (const s of [1, -1]) { const r = trova([t + 0.03, s * h], { da: [5, 0] }); uguale(r.tipo, 'tangente'); vicini(r.p, [t, s * h]); }
  uguale(trova([t + 0.03, h], { da: [1, 0] }).tipo, 'vicino', 'da dentro non c\'è tangente');
  uguale(trova([t + 0.03, h]).tipo, 'vicino', 'senza punto di partenza nemmeno');
  uguale(trova([t + 0.03, h], { da: [5, 0], modi: { tangente: false } }).tipo, 'vicino', 'si spegne da sola');
  uguale(m('aggTangenti')({ p: 'arco', c: [0, 0], r: 3, da: 0, a: 90 }, [5, 0]).length, 1, 'l\'altra tangenza cade fuori dall\'arco');
  uguale(m('aggTangenti')({ p: 'linea', punti: [[0, 0], [1, 0]] }, [5, 0]), []);
});

test('agganci: prolungamento e parallela dai segmenti di riferimento', () => {
  const b = banchetto(), m = b.m;
  b.esegui('linea', { punti: [[0, 0], [2, 1]] }); b.esegui('linea', { punti: [[6, 0], [6, 1]] });
  const presi = [...m('aggSegmenti')(b.doc, [1, 0.5], 0.1), ...m('aggSegmenti')(b.doc, [6, 0.5], 0.1)];
  uguale(presi.length, 2);
  const trova = (p, opz = {}) => m('aggTrova')(b.doc, p, 0.1, { presi, ...opz });
  let r = trova([4.02, 1.98]); uguale(r.tipo, 'prolungamento'); vicini([r.p[0] - 2 * r.p[1], 0], [0, 0]); uguale(r.rif, [[2, 1]], 'la guida parte dall\'estremo vicino');
  r = trova([6.04, 3.05]); uguale(r.tipo, 'prolungamento'); vicini(r.p, [6, 3], 1e-6); uguale(r.rif.length, 2, 'incontro dei due prolungamenti');
  uguale(trova([1, 0.5]).tipo, 'medio', 'un punto notevole vince');
  uguale(trova([4.02, 1.98], { modi: { prolungamento: false } }), null);
  uguale(m('aggTrova')(b.doc, [4.02, 1.98], 0.1), null, 'senza riferimenti nulla');
  r = trova([14, 12.03], { da: [10, 10] }); uguale(r.tipo, 'parallela'); vicini([(r.p[0] - 10) - 2 * (r.p[1] - 10), 0], [0, 0]); uguale(r.rif, [[10, 10]]);
  uguale(trova([14, 12.03]), null, 'la parallela chiede un punto di partenza');
  uguale(trova([10.02, 10.01], { da: [10, 10] }), null, 'troppo vicino alla partenza');
  // uno spigolo dà tutti e due i suoi lati
  b.esegui('polilinea', { punti: [[20, 0], [22, 0], [22, 3]] });
  uguale(m('aggSegmenti')(b.doc, [22, 0], 0.1).length, 2);
});

test('ISOLA: lascia visibili solo i lucidi scelti, li nasconde, rimette ciò che c\'era; un passo di Annulla', () => {
  const b = banchetto(), doc = () => b.doc, visti = () => [...doc().lucidi.filter(l => l.visibile).map(l => l.nome)], tutti = visti();
  const [muro] = b.esegui('linea', { punti: [[0, 0], [2, 0]], lucido: 'MURI' }).esito.creati, [testo] = b.esegui('linea', { punti: [[0, 1], [2, 1]], lucido: 'TESTI' }).esito.creati;
  b.esegui('lucido', { azione: 'imposta', nome: 'ARREDI', visibile: false });
  const r = b.esegui('isola', { oggetti: [muro] });
  uguale([visti(), r.messaggio], [['MURI'], 'Si vede solo: MURI']);
  uguale(doc().lucidi.find(l => l.id === doc().corrente).nome, 'MURI', 'il lucido corrente non resta nascosto');
  assert.match(b.esegui('isola', { oggetti: [muro] }).errore, /già solo/);
  b.esegui('isola', { azione: 'mostra' });
  uguale(visti(), tutti.filter(n => n !== 'ARREDI'), 'torna ciò che ISOLA aveva nascosto, non ARREDI');
  b.esegui('isola', { azione: 'nascondi', lucido: 'TESTI' });
  assert.ok(!visti().includes('TESTI'));
  b.esegui('annulla');
  assert.ok(visti().includes('TESTI'), 'un passo solo');
  b.esegui('isola', { azione: 'mostra' });
  uguale(visti(), tutti, 'senza nulla di isolato mostra tutti i lucidi');
  assert.match(b.esegui('isola', { azione: 'mostra' }).errore, /già visibili/);
  assert.match(b.esegui('isola', {}).errore, /nessun oggetto/);
  // guidato, con la selezione già fatta
  b.lavoro.selezione.solo([testo]);
  b.lavoro.sessione.riga('ISO'); b.lavoro.sessione.riga('N');
  assert.ok(!visti().includes('TESTI'));
  uguale(b.lavoro.sessione.attiva(), null);
});
