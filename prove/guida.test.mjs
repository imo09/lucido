// Prove della GUIDA senza browser (modulo 4): capitoli e indice, ricerca, scheda dei comandi, catalogo, tabella delle scorciatoie.
// La parte a schermo (schermata, suggerimenti al passaggio, finestra delle scorciatoie) è in guida-schermo.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { carica, banchetto, semplice, leggi, NUCLEO, FILE_AIUTO } from './carica.mjs';

const FILE = [...NUCLEO, ...FILE_AIUTO, '45b-guida-indice.js'];
const nuovo = () => carica(FILE);
// i capitoli chiesti, nell'ordine in cui compaiono
const CAPITOLI = ['Primi passi', 'Area di lavoro', 'Riga di comando e coordinate', 'Selezione', 'Lucidi', 'Comandi', 'Scorciatoie', 'Agganci e aiuti al disegno', 'File e formati',
  'Sottofondi e riferimenti esterni', 'Libreria edilizia', 'Modello dell\'edificio', 'Assistente', 'Tablet e telefono', 'Copia di sicurezza'];
const aiutoProva = { breve: 'Comando di prova.', passi: ['Scrivi la sigla e premi Invio.'], esempio: 'XPROVA Invio' };

test('indice: i capitoli chiesti ci sono, nell\'ordine; ogni voce della Guida sta in un capitolo, una volta sola', () => {
  const m = nuovo(), voci = m('guidaVoci')(), indice = semplice(m('gdIndice')());
  assert.deepEqual(indice.map(c => c.titolo).slice(0, CAPITOLI.length), CAPITOLI);
  const messe = indice.flatMap(c => c.voci);
  assert.deepEqual([...messe].sort(), Object.keys(voci).sort(), 'tutte le voci, nessuna due volte');
  assert.equal(new Set(messe).size, messe.length);
  for (const c of indice) assert.ok(c.voci.length > 0 && c.intro, c.titolo + ': ha voci e una riga di presentazione');
  assert.equal(indice.some(c => c.id === 'altro'), false, 'nessuna voce del nucleo resta senza capitolo');
  // i comandi stanno tutti nel capitolo Comandi, dopo le voci scritte
  const comandi = indice.find(c => c.id === 'comandi').voci;
  assert.deepEqual(comandi.filter(k => k.startsWith('comando-')), semplice(m('comandiElenco')()).map(d => 'comando-' + d.nome));
  assert.deepEqual(comandi.slice(0, 2), ['gd-comandi', 'gd-catalogo']);
  assert.equal(m('gdCapitoloDi')('tema'), 'app');
  assert.equal(m('gdCapitoloDi')('comando-linea'), 'comandi');
  assert.equal(m('gdCapitoloDi')('non-esiste'), '');
});

test('indice: le voci elencate dai capitoli esistono davvero, e le chiavi scritte da questo modulo cominciano con gd-', () => {
  const m = nuovo(), AIUTO = m('AIUTO'), registro = semplice(m('gdRegistro')());
  for (const c of Object.values(registro.capitoli)) for (const k of c.voci) assert.ok(AIUTO[k], `capitolo ${c.id}: la voce "${k}" non esiste`);
  const mie = [...leggi('src/45-aiuto-guida.js').matchAll(/^  '?([a-z-]+)'?: \{$/gm)].map(x => x[1]);
  assert.ok(mie.length >= 30, 'le voci scritte si leggono: ' + mie.length);
  for (const k of mie) { assert.match(k, /^gd-/, k); assert.ok(AIUTO[k], k); }
  // i gesti della tabella delle scorciatoie rimandano a voci che esistono
  const voci = m('guidaVoci')();
  for (const g of registro.gesti) assert.ok(!g.guida || voci[g.guida], `gesto ${g.tasti}: la voce "${g.guida}" non esiste`);
});

test('un modulo aggiunge voci dal proprio file: finiscono nel capitolo giusto da sole, o dove dice gdVoce; un capitolo nuovo si registra', () => {
  const m = nuovo(), voce = titolo => ({ titolo, breve: 'Una frase.', come: 'Così.' });
  m('Object.assign')(m('AIUTO'), { assistente: voce('Pannello'), 'ass-chiave': voce('Chiave'), 'sotto-pdf': voce('PDF sotto'), riferimenti: voce('Riferimenti'), libreria: voce('Blocchi pronti'),
    dwg: voce('DWG'), stampa: voce('Stampa'), filtro: voce('Filtro'), proposte: voce('Proposte, ancora'), 'rev-nuvole': voce('Nuvole'), 'sinc-dropbox': voce('Dropbox'), qualcosa: voce('Qualcosa'), computi: voce('Computi') });
  let dove = k => m('gdCapitoloDi')(k);
  assert.deepEqual(['assistente', 'ass-chiave', 'sotto-pdf', 'riferimenti', 'libreria', 'dwg', 'stampa', 'filtro', 'proposte', 'rev-nuvole', 'sinc-dropbox', 'qualcosa'].map(dove),
    ['assistente', 'assistente', 'sottofondi', 'sottofondi', 'libreria', 'file', 'file', 'selezione', 'assistente', 'tablet', 'copia', 'altro']);
  // con gdVoce si sceglie capitolo e posto: sotto 100 prima delle voci del capitolo, da 100 in su dopo
  m('gdVoce')('qualcosa', 'lucidi', 10);
  m('gdVoce')('filtro', 'lucidi');
  const lucidi = semplice(m('gdIndice')()).find(c => c.id === 'lucidi').voci;
  assert.deepEqual([lucidi[0], lucidi.at(-1)], ['qualcosa', 'filtro']);
  assert.deepEqual(semplice(m('gdIndice')()).find(c => c.id === 'altro').voci, ['computi'], 'ciò che non ha un capitolo resta in Altri argomenti');
  // un capitolo nuovo, fra Assistente (120) e Tablet (130)
  m('gdCapitolo')({ id: 'computi', titolo: 'Computi', intro: 'Quantità dal disegno.', ordine: 125, voci: ['computi'] });
  const titoli = semplice(m('gdIndice')()).map(c => c.titolo);
  assert.deepEqual(titoli.slice(titoli.indexOf('Assistente'), titoli.indexOf('Assistente') + 3), ['Assistente', 'Computi', 'Tablet e telefono']);
  assert.equal(semplice(m('gdIndice')()).some(c => c.id === 'altro'), false, 'il capitolo Altri argomenti c\'è solo se serve');
  const tutte = semplice(m('gdIndice')()).flatMap(c => c.voci);
  assert.equal(new Set(tutte).size, tutte.length);
  assert.deepEqual(tutte.slice().sort(), Object.keys(m('guidaVoci')()).sort());
});

test('un comando registrato da un altro file compare da solo nel capitolo Comandi, nel catalogo e nella ricerca', () => {
  const m = nuovo();
  m('gruppoComandi')({ id: 'collaudo', titolo: 'Collaudo', ordine: 12 });
  m('comando')({ nome: 'xprova', sigla: 'XP', alias: ['XPROVA'], titolo: 'Muro di prova', gruppo: 'collaudo', tocco: true, aiuto: { ...aiutoProva, esempio: 'XP Invio' },
    parametri: { spessore: { tipo: 'distanza', predefinito: 0.3, descrizione: 'Lo spessore' }, filo: { tipo: 'scelta', valori: ['asse', 'sinistra'], facoltativo: true, descrizione: 'Il filo' }, da: { tipo: 'punto', descrizione: 'Da dove' } },
    esegui() { return {}; } });
  assert.ok(semplice(m('gdIndice')()).find(c => c.id === 'comandi').voci.includes('comando-xprova'));
  const catalogo = semplice(m('gdCatalogo')()), gruppo = catalogo.find(g => g.id === 'collaudo');
  assert.deepEqual(catalogo.map(g => g.titolo).slice(0, 2), ['Disegna', 'Collaudo'], 'i gruppi nell\'ordine del registro');
  assert.deepEqual(gruppo.comandi, [{ nome: 'xprova', sigla: 'XP', titolo: 'Muro di prova', breve: 'Comando di prova.', strumento: 'collaudo_xprova', esteso: 'collaudo.xprova', tocco: true, solaLettura: false, guida: 'comando-xprova' }]);
  assert.equal(catalogo.flatMap(g => g.comandi).length, m('comandiElenco')().length, 'il catalogo ha tutti i comandi');
  assert.equal(m('gdCerca')('xp')[0].chiave, 'comando-xprova', 'per sigla');
  assert.equal(m('gdCerca')('muro prova')[0].chiave, 'comando-xprova', 'per parole del titolo');
  assert.equal(m('gdTrova')('xprova'), 'comando-xprova');
  const scheda = semplice(m('gdComandoScheda')(m('comandoTrova')('XP'), ['Ctrl+M']));
  assert.deepEqual(scheda.righe, [['Sigla', 'XP'], ['Nome', 'XPROVA'], ['Altre parole', 'XPROVA'], ['Gruppo', 'Collaudo'], ['Scorciatoia', 'Ctrl+M'], ['Strumento per l\'assistente', 'collaudo_xprova'],
    ['Al tocco', 'sì: si usa a mano anche da tablet e telefono'], ['Sola lettura', 'no: cambia il disegno, con un passo di Annulla']]);
  assert.deepEqual(scheda.parametri, [{ nome: 'spessore', tipo: 'distanza in metri', testo: 'Lo spessore', dovuto: false, predefinito: '0,30', valori: '' },
    { nome: 'filo', tipo: 'scelta', testo: 'Il filo', dovuto: false, predefinito: '', valori: 'asse, sinistra' }, { nome: 'da', tipo: 'punto', testo: 'Da dove', dovuto: true, predefinito: '', valori: '' }]);
});

test('scheda dei comandi del nucleo: sigla, strumento, tocco e sola lettura vengono dal registro', () => {
  const m = nuovo(), scheda = nome => Object.fromEntries(semplice(m('gdComandoScheda')(m('comandoTrova')(nome))).righe);
  assert.deepEqual([scheda('linea').Sigla, scheda('linea')['Strumento per l\'assistente'], scheda('linea')['Al tocco']], ['L', 'disegna_linea', 'no']);
  assert.match(scheda('zoom')['Sola lettura'], /^sì/);
  assert.match(scheda('annulla')['Al tocco'], /^sì/);
  assert.deepEqual(['0,10', '2', 'sì', 'asse', '1,50; 0'].join('|'), [0.1, 2, true, 'asse', [1.5, 0]].map(m('gdValore')).join('|'), 'i valori si scrivono all\'italiana');
});

test('ricerca: per sigla, per parola, senza accenti; una o due lettere valgono solo come sigla o inizio di parola', () => {
  const m = nuovo(), cerca = t => semplice(m('gdCerca')(t)).map(v => v.chiave);
  assert.equal(cerca('L')[0], 'comando-linea', 'la sigla esatta viene prima');
  assert.ok(cerca('L').length < cerca('').length / 8, 'una lettera non trova mezza Guida: ' + cerca('L').length);
  assert.equal(cerca('la')[0], 'comando-lucido');
  assert.equal(cerca('cerchio')[0], 'comando-cerchio');
  assert.deepEqual(cerca('proprieta').slice(0, 2), ['comando-proprieta', 'proprieta'], 'senza accento: prima il comando con quel nome, poi la voce');
  assert.deepEqual(cerca('PROPRIETÀ').slice(0, 2), ['comando-proprieta', 'proprieta'], 'maiuscole e accento');
  assert.equal(cerca('coordinate')[0], 'gd-coordinate');
  assert.ok(cerca('dwg').includes('gd-file-dwg') && cerca('chiave').includes('gd-assistente-chiave') && cerca('interseca').includes('gd-selezione-riquadri'));
  assert.ok(cerca('copia sicurezza').includes('copia'), 'più parole: devono esserci tutte');
  assert.deepEqual(cerca('zzzqqq'), []);
  assert.equal(cerca('').length, Object.keys(m('guidaVoci')()).length, 'senza testo ci sono tutte');
  assert.deepEqual(['L', 'line', 'zoom', 'tema', 'Tema', 'Riga di comando', 'Linea', 'boh', ''].map(p => m('gdTrova')(p)),
    ['comando-linea', 'comando-linea', 'comando-zoom', 'tema', 'tema', 'riga', 'comando-linea', '', '']);
});

test('scorciatoie: la tabella si legge dai registri; due tasti dello stesso comando su una riga; gli interruttori con il loro tasto; i gesti descritti', () => {
  const m = nuovo();
  const scorciatoie = { 'Ctrl+Z': { tasti: 'Ctrl+Z', comando: 'annulla' }, 'Ctrl+Y': { tasti: 'Ctrl+Y', comando: 'ripeti' }, 'Ctrl+Maiusc+Z': { tasti: 'Ctrl+Maiusc+Z', comando: 'ripeti' },
    F8: { tasti: 'F8', titolo: 'ORTO' }, F3: { tasti: 'F3', titolo: 'AGGANCIO' }, 'Ctrl+A': { tasti: 'Ctrl+A', titolo: 'Seleziona tutto' }, F2: { tasti: 'F2', titolo: 'Storia', descrizione: 'Apre la storia', aiuto: 'riga' } };
  const stati = { orto: { id: 'orto', titolo: 'ORTO', tasto: 'F8', descrizione: 'Solo in orizzontale o in verticale' }, aggancio: { id: 'aggancio', titolo: 'AGGANCIO', tasto: 'F3', descrizione: 'Aggancia', daCollegare: true, aiuto: 'gd-agganci-oggetti' },
    penne: { id: 'penne', titolo: 'PENNE', descrizione: 'Spessori' } };
  const tabella = semplice(m('scorcTabella')(scorciatoie, stati)), gruppo = id => tabella.find(g => g.id === id).righe;
  assert.deepEqual(tabella.map(g => g.titolo), ['Comandi', 'Aiuti al disegno', 'Riga di comando e tastiera', 'Mouse', 'Tocco, su tablet e telefono']);
  assert.deepEqual(gruppo('comandi').map(r => [r.tasti, r.titolo, r.guida]), [['F2', 'Storia', 'riga'], ['Ctrl+A', 'Seleziona tutto', ''], ['Ctrl+Y, Ctrl+Maiusc+Z', 'Ripeti', 'comando-ripeti'], ['Ctrl+Z', 'Annulla', 'comando-annulla']]);
  assert.equal(gruppo('comandi')[3].nota, m('comandoTrova')('annulla').aiuto.breve, 'la spiegazione è il testo breve del comando');
  assert.deepEqual(gruppo('aiuti').map(r => [r.tasti, r.titolo, r.guida]), [['F3', 'AGGANCIO', 'gd-agganci-oggetti'], ['F8', 'ORTO', 'stato-orto']]);
  assert.match(gruppo('aiuti')[0].nota, /Non ancora attivo/);
  for (const tasto of ['Invio', 'Spazio', 'Esc', 'Canc']) assert.ok(gruppo('tastiera').some(r => r.tasti === tasto), tasto);
  for (const gesto of ['Rotella', 'Tasto centrale e trascina', 'Tasto destro', 'Maiusc+clic', 'Trascina da sinistra a destra', 'Trascina da destra a sinistra']) assert.ok(gruppo('mouse').some(r => r.tasti === gesto), gesto);
  assert.deepEqual(gruppo('tocco').map(r => r.tasti), ['Un dito', 'Due dita']);
  // un modulo aggiunge un gesto suo dal proprio file
  m('scorcGesto')({ gruppo: 'mouse', tasti: 'Doppio clic', titolo: 'Apre le proprietà', ordine: 15 });
  assert.deepEqual(semplice(m('scorcTabella')({}, {})).find(g => g.id === 'mouse').righe.slice(0, 3).map(r => r.tasti), ['Clic', 'Doppio clic', 'Maiusc+clic']);
  assert.equal(semplice(m('scorcTabella')({}, {})).some(g => g.id === 'comandi'), false, 'un gruppo vuoto non compare');
});

test('gli esempi scritti nella Guida funzionano davvero nella riga di comando', () => {
  // Il primo disegno: una stanza di 4,40 per 3, un cerchio, annulla e ripeti
  let b = banchetto();
  assert.equal(b.riga('L 0;0 4,40;0 @0;3 @-4,40;0 Chiudi'), null, 'Chiudi finisce il comando');
  assert.deepEqual(b.oggetti().map(o => [o.da, o.a]), [[[0, 0], [4.4, 0]], [[4.4, 0], [4.4, 3]], [[4.4, 3], [0, 3]], [[0, 3], [0, 0]]]);
  b.riga('C 2,20;1,50 0,50');
  assert.deepEqual((({ tipo, centro, raggio }) => [tipo, centro, raggio])(b.oggetti()[4]), ['cerchio', [2.2, 1.5], 0.5]);
  b.riga('U');
  assert.equal(b.oggetti().length, 4);
  b.riga('RIP');
  assert.equal(b.oggetti().length, 5);
  assert.equal(b.lavoro.registro.fatti.length, 2, 'tutte le linee di un comando sono un solo passo');
  // Coordinate: assolute, relative, polari
  b = banchetto();
  b.riga('L 0;0 @4,40;0 @3<90', '');
  const [, seconda] = b.oggetti();
  assert.deepEqual([seconda.da, seconda.a.map(n => Math.round(n * 100) / 100)], [[4.4, 0], [4.4, 3]]);
  // Misure: virgola, punto, unità
  const leggiMisura = b.m('leggiMisura');
  assert.deepEqual(['80cm', '120mm', '1.5', '4,40', '1.234'].map(leggiMisura), [0.8, 0.12, 1.5, 4.4, 1.234]);
  // Lucidi: LA N SCALE crea il lucido e lo rende corrente
  b.riga('LA N SCALE');
  assert.equal(b.doc.lucidi.find(l => l.id === b.doc.corrente).nome, 'SCALE');
  // ciò che la Guida dice dei lucidi di partenza, degli inchiostri, delle linee e delle penne è ciò che c'è nel nucleo
  const m = nuovo(), AIUTO = m('AIUTO'), testo = k => AIUTO[k].come;
  for (const [nome] of semplice(m('LUCIDI_DI_PARTENZA'))) assert.ok(testo('gd-lucidi-partenza').includes(nome), 'lucido di partenza ' + nome);
  for (const nome of semplice(m('INCHIOSTRI'))) assert.ok(testo('gd-lucidi-stile').includes(nome), 'inchiostro ' + nome);
  for (const nome of semplice(m('TIPI_LINEA'))) assert.ok(testo('gd-lucidi-stile').includes(nome), 'tipo di linea ' + nome);
  for (const penna of semplice(m('PENNE'))) assert.ok(testo('gd-lucidi-stile').includes(penna.toFixed(2).replace('.', ',')), 'penna ' + penna);
});
