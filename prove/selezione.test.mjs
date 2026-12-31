// Prove del modulo SELEZIONE senza browser: riquadri a finestra e a interseca per ogni tipo, filtro, proprietà, e i quattro comandi nei tre modi.
import test from 'node:test';
import assert from 'node:assert/strict';
import { banchetto, semplice } from './carica.mjs';

const uguale = (a, b, messaggio) => assert.deepEqual(semplice(a), b, messaggio);
// un disegno con un oggetto per ogni tipo del nucleo; metti(dati) aggiunge un oggetto e ne dà l'id
function banco() {
  const b = banchetto();
  b.metti = dati => { let id; b.lavoro.registro.esegui('Prova', t => { id = t.aggiungi(dati); }); return id; };
  b.scelti = () => b.lavoro.selezione.elenco();
  return b;
}
const rq = (x1, y1, x2, y2) => ({ x1, y1, x2, y2 });

test('riquadri: dentro e tocca per linea, polilinea, cerchio, arco, testo e blocco', () => {
  const b = banco(), { m, doc } = b, dentro = (id, r) => m('riqOggettoDentro')(doc, m('docOggetto')(doc, id), r), tocca = (id, r) => m('riqOggettoTocca')(doc, m('docOggetto')(doc, id), r);
  const linea = b.metti({ tipo: 'linea', da: [0, 0], a: [4, 2] });
  uguale([dentro(linea, rq(-1, -1, 5, 3)), dentro(linea, rq(1, -1, 5, 3)), tocca(linea, rq(1, -1, 5, 3)), tocca(linea, rq(1.9, 0.9, 2.1, 1.1))], [true, false, true, true]);
  uguale([tocca(linea, rq(3, 0, 4, 1)), tocca(linea, rq(0, 1.5, 1, 2))], [false, false], 'il riquadro incrocia l\'ingombro ma non il segno');
  const aperta = b.metti({ tipo: 'polilinea', punti: [[10, 0], [14, 0], [14, 3]] }), chiusa = b.metti({ tipo: 'polilinea', punti: [[20, 0], [24, 0], [24, 3], [20, 3]], chiusa: true });
  uguale([dentro(aperta, rq(9, -1, 15, 4)), tocca(aperta, rq(11, 1, 13, 2)), tocca(aperta, rq(13, 1, 15, 2))], [true, false, true]);
  uguale([tocca(chiusa, rq(19, 1, 21, 2)), tocca(chiusa, rq(21, 1, 23, 2)), tocca(chiusa, rq(21, 2.5, 23, 3.5))], [true, false, true], 'il lato che chiude conta; il vuoto dentro un contorno no');
  const cerchio = b.metti({ tipo: 'cerchio', centro: [30, 0], raggio: 2 });
  uguale([dentro(cerchio, rq(27.9, -2.1, 32.1, 2.1)), dentro(cerchio, rq(28.5, -3, 33, 3))], [true, false]);
  uguale([tocca(cerchio, rq(29.5, -0.5, 30.5, 0.5)), tocca(cerchio, rq(31.5, -0.5, 33, 0.5)), tocca(cerchio, rq(31.45, 1.45, 33, 3)), tocca(cerchio, rq(31.3, 1.3, 31.35, 1.35))], [false, true, false, false],
    'conta la circonferenza: non il vuoto al centro, non l\'angolo del suo ingombro');
  assert.equal(tocca(cerchio, rq(31.9, -0.001, 33, 0.001)), true, 'anche un riquadro sottile che lo sfiora al quadrante');
  const arco = b.metti({ tipo: 'arco', centro: [40, 0], raggio: 2, da: 0, a: 90 });
  uguale([dentro(arco, rq(39.9, -0.1, 42.1, 2.1)), dentro(arco, rq(38, -2, 42.1, 2.1)), tocca(arco, rq(41, 1, 42, 2)), tocca(arco, rq(40, 0, 41, 1)), tocca(arco, rq(37, -1, 39, 1)), tocca(arco, rq(41.9, -1, 42.1, 0.05))], [true, true, true, false, false, true],
    'l\'ingombro dell\'arco è quello del suo tratto, non del cerchio intero');
  const testo = b.metti({ tipo: 'testo', pos: [50, 0], testo: 'Cucina', altezza: 1 });   // largo 4,56 con il carattere vero
  uguale([dentro(testo, rq(49.9, -0.3, 54.6, 1.1)), dentro(testo, rq(49.9, -0.3, 52, 1.1)), tocca(testo, rq(51, 0.2, 51.2, 0.4)), tocca(testo, rq(54.6, 0, 55, 1))], [true, false, true, false], 'un testo vale per tutta la sua area');
  b.lavoro.registro.esegui('Blocco', t => t.blocco.aggiungi({ nome: 'CROCE', base: [0, 0], oggetti: [{ tipo: 'linea', da: [-1, 0], a: [1, 0] }, { tipo: 'linea', da: [0, -1], a: [0, 1] }] }));
  const blocco = b.metti({ tipo: 'inserimento', blocco: 'CROCE', pos: [60, 0], scala: 2 });
  uguale([dentro(blocco, rq(57.9, -2.1, 62.1, 2.1)), dentro(blocco, rq(59, -2.1, 62.1, 2.1)), tocca(blocco, rq(61, -0.5, 61.5, 0.5)), tocca(blocco, rq(60.5, 0.5, 61.5, 1.5))], [true, false, true, false], 'un blocco vale per i segni che contiene');
});

test('riquadri: un tipo registrato da un altro modulo funziona con le sue primitive; un tipo sconosciuto non si pesca', () => {
  const b = banco(), { m, doc } = b;
  m('tipoOggetto')({ nome: 'lastra', titolo: 'Lastra', campi: { da: { tipo: 'punto', titolo: 'Da' }, a: { tipo: 'punto', titolo: 'A' } },
    primitive: o => [{ p: 'linea', chiusa: true, riempi: 'campitura', punti: [o.da, [o.a[0], o.da[1]], o.a, [o.da[0], o.a[1]]] }] });
  const lastra = b.metti({ tipo: 'lastra', da: [0, 0], a: [10, 4] });
  b.lavoro.registro.esegui('Ignoto', t => t.op({ su: 'oggetti', fa: 'aggiungi', voce: { id: 'o99', tipo: 'marziano', lucido: doc.corrente, dove: [1, 1] } }));
  uguale(m('riqPesca')(doc, [-1, -1], [11, 5]).ids, [lastra], 'finestra: la lastra tutta dentro; il tipo sconosciuto no');
  uguale(m('riqPesca')(doc, [6, 3], [4, 1]).ids, [lastra], 'interseca: un riquadro tutto dentro una figura riempita la tocca');
  uguale(m('riqPesca')(doc, [4, 1], [6, 3]).ids, [], 'lo stesso riquadro a finestra non prende nulla');
  uguale([m('filtroNome')('lastra', 2), m('filtroConteggio')(doc, [lastra, 'o99']).testo], ['lastre', '1 lastra, 1 marziano']);
});

test('riquadri: il verso decide il modo; lucidi nascosti e bloccati esclusi; Maiusc aggiunge e toglie', () => {
  const b = banco(), { m, doc, lavoro } = b;
  const dentro = b.metti({ tipo: 'linea', da: [1, 1], a: [2, 1] }), acavallo = b.metti({ tipo: 'linea', da: [2, 2], a: [8, 2] });
  const bloccato = b.metti({ tipo: 'linea', da: [1, 3], a: [2, 3], lucido: 'MURI' }), nascosto = b.metti({ tipo: 'cerchio', centro: [2, 2], raggio: 0.2, lucido: 'ARREDI' });
  b.esegui('lucido', { azione: 'imposta', nome: 'MURI', bloccato: true }); b.esegui('lucido', { azione: 'imposta', nome: 'ARREDI', visibile: false });
  uguale([m('riqModo')([0, 0], [5, 4]), m('riqModo')([5, 4], [0, 0]), m('riqModo')([5, 0], [0, 4])], ['finestra', 'interseca', 'interseca']);
  uguale(m('riqPesca')(doc, [0, 0], [5, 4]), { modo: 'finestra', riquadro: rq(0, 0, 5, 4), ids: [dentro] });
  uguale(m('riqPesca')(doc, [5, 4], [0, 0]).ids, [dentro, acavallo]);
  uguale(m('riqPesca')(doc, [5, 4], [0, 0], { ancheBloccati: true }).ids, [dentro, acavallo, bloccato], 'un lucido nascosto non si prende mai');
  uguale(m('riqPesca')(doc, [5, 4], [0, 0], { modo: 'finestra' }).ids, [dentro], 'il modo dato vince sul verso');
  const s = lavoro.selezione, applica = (ids, opz) => { m('riqApplica')(s, ids, opz); return s.elenco(); };
  uguale(applica([dentro]), [dentro]);
  uguale(applica([acavallo]), [acavallo], 'senza tasti i pescati sostituiscono');
  uguale(applica([dentro], { inComando: true }), [acavallo, dentro], 'dentro un comando si aggiungono');
  uguale(applica([dentro, nascosto], { maiusc: true }), [acavallo, nascosto], 'con Maiusc chi c\'era esce e chi non c\'era entra');
});

test('filtro: conteggio per tipo, lucido e colore, plurali, criteri, azioni', () => {
  const b = banco(), { m, doc, lavoro } = b;
  for (let i = 0; i < 3; i++) b.metti({ tipo: 'linea', da: [i, 0], a: [i, 1 + i] });                 // lunghe 1, 2, 3
  const piccolo = b.metti({ tipo: 'cerchio', centro: [5, 5], raggio: 0.05, lucido: 'IMPIANTI' }), grande = b.metti({ tipo: 'cerchio', centro: [6, 5], raggio: 0.5, lucido: 'IMPIANTI' });
  const rosso = b.metti({ tipo: 'cerchio', centro: [7, 5], raggio: 0.08, colore: 'rosso' });
  const scritta = b.metti({ tipo: 'testo', pos: [0, 8], testo: 'Bagno piano terra', lucido: 'TESTI' }), arco = b.metti({ tipo: 'arco', centro: [9, 9], raggio: 1, da: 0, a: 180 });
  const tutti = semplice(doc.oggetti.map(o => o.id)), conto = m('filtroConteggio')(doc, tutti);
  uguale([conto.totale, conto.testo], [8, '3 linee, 3 cerchi, 1 testo, 1 arco']);
  uguale(conto.lucidi, [{ id: 'l1', nome: '0', quanti: 5 }, { id: 'l7', nome: 'IMPIANTI', quanti: 2 }, { id: 'l8', nome: 'TESTI', quanti: 1 }]);
  uguale(conto.colori, [{ nome: 'nero', quanti: 4 }, { nome: 'verde', quanti: 2 }, { nome: 'rosso', quanti: 1 }, { nome: 'grigio', quanti: 1 }]);
  uguale(['linea', 'polilinea', 'cerchio', 'arco', 'testo', 'inserimento'].map(t => m('filtroNome')(t, 2)), ['linee', 'polilinee', 'cerchi', 'archi', 'testi', 'blocchi']);
  uguale(['Cerchi', 'cerchio', 'BLOCCO', 'blocchi', 'pippo'].map(m('filtroTipo')), ['cerchio', 'cerchio', 'inserimento', 'inserimento', null]);
  const passa = grezzi => m('filtroApplica')(doc, tutti, m('filtroCriteri')(doc, grezzi));
  uguale(passa({ tipo: 'cerchio', lucido: 'IMPIANTI', raggioSotto: 0.1 }), [piccolo], 'i cerchi del lucido IMPIANTI con raggio sotto 0,10');
  uguale(passa({ tipo: 'cerchio, arco', raggioOltre: '0,40' }), [grande, arco]);
  uguale(passa({ lunghezzaOltre: 1.5, lunghezzaSotto: 2.5 }), [tutti[1]], 'confronti stretti sulla lunghezza; chi non ha una lunghezza non passa');
  uguale(passa({ lunghezzaSotto: 1 }), [piccolo, rosso], 'per un cerchio la lunghezza è la circonferenza');
  uguale([passa({ colore: 'rosso' }), passa({ colore: 'verde' }), passa({ testo: 'PIANO' }), passa({ lucido: ['TESTI', 'l7'] })], [[rosso], [piccolo, grande], [scritta], [piccolo, grande, scritta]]);
  assert.equal(m('filtroDescrivi')(doc, m('filtroCriteri')(doc, { tipo: 'cerchio', lucido: 'IMPIANTI', raggioSotto: 0.1 })), 'cerchi, lucido IMPIANTI, raggio sotto 0,10 m');
  assert.throws(() => m('filtroCriteri')(doc, { tipo: 'pippo' }), /Tipo sconosciuto: pippo/);
  assert.throws(() => m('filtroCriteri')(doc, { lucido: 'NIENTE' }), /Il lucido NIENTE non esiste/);
  // le quattro azioni
  const s = lavoro.selezione, scegli = (azione, grezzi, base) => m('filtroScegli')(doc, s, azione, m('filtroCriteri')(doc, grezzi), base).ids;
  s.solo([tutti[0], piccolo, scritta]);
  uguale(scegli('tieni', { tipo: 'cerchio' }), [piccolo]);
  uguale(scegli('escludi', { tipo: 'cerchio' }), [tutti[0], scritta]);
  uguale(scegli('aggiungi', { tipo: 'arco' }), [tutti[0], piccolo, scritta, arco]);
  uguale(scegli('seleziona', { tipo: 'linea' }), tutti.slice(0, 3));
  uguale(scegli('tieni', { tipo: 'linea' }, [tutti[1], grande]), [tutti[1]], 'con un elenco dato si lavora su quello');
  assert.throws(() => scegli('tieni', {}), /manca un criterio/);
  assert.throws(() => scegli('tieni', { tipo: 'arco' }), e => e.utente && e.codice === 'vuoto' && /Nessun oggetto corrisponde al filtro: archi/.test(e.message));
  s.svuota();
  assert.throws(() => scegli('tieni', { tipo: 'arco' }), /Nessun oggetto selezionato da filtrare/);
  // simili
  uguale(m('filtroSimili')(doc, [piccolo]), [piccolo, grande], 'stesso tipo sullo stesso lucido');
  uguale(m('filtroSimili')(doc, [piccolo], 'tipo'), [piccolo, grande, rosso]);
  uguale(m('filtroSimili')(doc, [piccolo, scritta], 'lucido'), [piccolo, grande, scritta]);
});

test('comando SELEZIONA: riquadro in un colpo e guidato, aggiungi e togli; non è un passo', () => {
  const b = banco(), { lavoro } = b;
  const a = b.metti({ tipo: 'linea', da: [1, 1], a: [2, 1] }), c = b.metti({ tipo: 'linea', da: [2, 2], a: [8, 2] }), passi = lavoro.registro.fatti.length;
  let e = b.esegui('seleziona', { da: [0, 0], a: [5, 4] });
  uguale([e.ok, e.esito.modo, e.esito.selezionati, e.messaggio, e.passo, b.scelti()], [true, 'finestra', [a], 'Finestra: 1 oggetto selezionato (1 linea)', null, [a]]);
  e = b.esegui('seleziona', { da: '5;4', a: '0;0' });
  uguale([e.esito.modo, b.scelti(), e.messaggio], ['interseca', [a, c], 'Interseca: 2 oggetti selezionati (2 linee)']);
  uguale([b.esegui('seleziona', { da: [0, 0], a: [5, 4], azione: 'togli' }).esito.selezionati, b.esegui('seleziona', { da: [0, 0], a: [5, 4], azione: 'aggiungi' }).esito.selezionati], [[c], [c, a]]);
  uguale(b.esegui('seleziona', { da: [5, 4], a: [0, 0], modo: 'finestra' }).esito.selezionati, [a]);
  uguale(b.esegui('seleziona', { da: [20, 20], a: [21, 21] }).messaggio, 'Finestra: nessun oggetto selezionato');
  assert.equal(b.esegui('seleziona', { da: [1, 1], a: [1, 1] }).ok, false);
  // guidato, dalla riga di comando
  b.riga('SE 5;4 0;0');
  uguale([b.scelti(), b.storia().at(-1), lavoro.sessione.attiva()], [[a, c], 'esito: Interseca: 2 oggetti selezionati (2 linee)', null]);
  b.riga('SE F T 5;4 0;0');
  uguale(b.scelti(), [c], 'Finestra fissa il modo, Togli lavora sulla selezione');
  assert.equal(lavoro.registro.fatti.length, passi, 'selezionare non lascia passi di Annulla');
  // sola lettura: passa sopra a un comando che chiede di selezionare e lo lascia riprendere
  lavoro.selezione.svuota();
  b.riga('E', 'SE 0;0 5;4');
  uguale([lavoro.sessione.attiva().comando.nome, b.scelti()], ['cancella', [a]]);
  b.riga('');
  uguale(b.oggetti().map(o => o.id), [c]);
});

test('comando FILTRO: in un colpo con argomenti JSON, guidato dalla riga, errori a parole', () => {
  const b = banco(), { lavoro } = b;
  const linea = b.metti({ tipo: 'linea', da: [0, 0], a: [4, 0] }), piccolo = b.metti({ tipo: 'cerchio', centro: [5, 5], raggio: 0.05, lucido: 'IMPIANTI' });
  const grande = b.metti({ tipo: 'cerchio', centro: [6, 5], raggio: 0.5, lucido: 'IMPIANTI' }), altrove = b.metti({ tipo: 'cerchio', centro: [7, 5], raggio: 0.05 });
  let e = b.esegui('filtro', { azione: 'seleziona', tipo: 'cerchio', lucido: 'IMPIANTI', raggioSotto: 0.1 }, { fonte: 'assistente' });
  uguale([e.ok, e.esito.selezionati, e.esito.conteggio, e.esito.criteri, e.messaggio, e.passo], [true, [piccolo], '1 cerchio', 'cerchi, lucido IMPIANTI, raggio sotto 0,10 m', 'Filtro: 1 oggetto selezionato (1 cerchio)', null]);
  uguale(b.scelti(), [piccolo]);
  assert.match(b.storia().find(r => r.startsWith('assistente')), /^assistente: FI seleziona cerchio l7 0,10$/);
  e = b.esegui('selezione_filtro', { tipo: 'cerchi' });
  uguale([e.esito.selezionati, e.messaggio], [[piccolo, grande, altrove], 'Filtro: 3 oggetti selezionati (3 cerchi)'], 'senza azione cerca in tutto il disegno; il nome dello strumento vale come nome');
  uguale(b.esegui('filtro', { azione: 'escludi', raggioOltre: 0.1 }).esito.selezionati, [piccolo, altrove]);
  uguale(b.esegui('filtro', { azione: 'aggiungi', tipo: 'linea' }).esito.selezionati, [piccolo, altrove, linea]);
  uguale(b.esegui('filtro', { azione: 'tieni', lucido: '0' }).esito.selezionati, [altrove, linea]);
  uguale(b.esegui('filtro', { azione: 'tieni', tipo: 'linea', oggetti: [linea, grande] }).esito.selezionati, [linea]);
  uguale(b.esegui('filtro', {}).esito.quanti, 4, 'seleziona senza criteri prende tutto');
  // errori: la selezione resta com'era
  e = b.esegui('filtro', { azione: 'tieni', tipo: 'arco' });
  uguale([e.ok, e.codice, e.errore, b.scelti().length], [false, 'vuoto', 'Nessun oggetto corrisponde al filtro: archi', 4]);
  uguale([b.esegui('filtro', { tipo: 'pippo' }).codice, b.esegui('filtro', { lucido: 'NIENTE' }).codice, b.esegui('filtro', { colore: 'fucsia' }).codice, b.esegui('filtro', { raggioSotto: -1 }).codice], ['argomento', 'argomento', 'argomento', 'argomento']);
  // lucidi bloccati e nascosti non entrano nella ricerca
  b.esegui('lucido', { azione: 'imposta', nome: 'IMPIANTI', bloccato: true });
  uguale(b.esegui('filtro', { tipo: 'cerchio' }).esito.selezionati, [altrove]);
  b.esegui('lucido', { azione: 'imposta', nome: 'IMPIANTI', bloccato: false });
  // guidato: l'esempio della Guida
  lavoro.selezione.svuota();
  b.riga('FI S T cerchio L IMPIANTI R S 0,10', '');
  uguale([b.scelti(), lavoro.sessione.attiva(), b.storia().at(-1)], [[piccolo], null, 'esito: Filtro: 1 oggetto selezionato (1 cerchio)']);
  // guidato con una selezione: il predefinito è Tieni, e almeno un criterio è dovuto
  lavoro.selezione.solo([linea, piccolo, grande]);
  b.riga('FI', '');
  assert.equal(lavoro.sessione.invito(), 'FILTRO  Criterio [Tipo/Lucido/Colore/Misura/Raggio/Scritta]:');
  b.riga('');
  assert.match(b.storia().at(-1), /^errore: Serve una risposta/);
  b.riga('M O 3', '');
  uguale(b.scelti(), [linea, grande], 'Misura Oltre 3: la linea di 4 m e il cerchio con circonferenza 3,14');
});

test('comando SELEZIONA-SIMILI: dalla selezione, da campioni dati, guidato', () => {
  const b = banco(), { lavoro } = b;
  const a = b.metti({ tipo: 'linea', da: [0, 0], a: [1, 0] }), c = b.metti({ tipo: 'linea', da: [0, 1], a: [1, 1] }), muri = b.metti({ tipo: 'linea', da: [0, 2], a: [1, 2], lucido: 'MURI' }), cerchio = b.metti({ tipo: 'cerchio', centro: [5, 5], raggio: 1 });
  uguale(b.esegui('seleziona-simili', {}).codice, 'vuoto');
  lavoro.selezione.solo([a]);
  uguale([b.esegui('seleziona-simili', {}).esito.selezionati, b.scelti()], [[a, c], [a, c]]);
  uguale(b.esegui('seleziona-simili', { oggetti: [a], criterio: 'tipo' }).esito.selezionati, [a, c, muri]);
  uguale(b.esegui('seleziona-simili', { oggetti: [a], criterio: 'lucido' }).messaggio, 'Simili: 3 oggetti selezionati (2 linee, 1 cerchio)');
  lavoro.selezione.solo([muri, cerchio]);
  b.riga('SS');
  uguale([b.scelti(), lavoro.sessione.attiva()], [[muri, cerchio], null], 'ognuno era solo nel suo genere');
  lavoro.selezione.svuota();
  b.riga('SS');
  assert.match(lavoro.sessione.invito(), /^SELEZIONA SIMILI  Seleziona gli oggetti campione \(0 selezionati/);
  b.riga(a, '');
  uguale(b.scelti(), [a, c]);
});

test('proprietà: righe per uno e per più oggetti, con "vari" dove differiscono', () => {
  const b = banco(), { m, doc } = b, o = id => m('docOggetto')(doc, id);
  const c1 = b.metti({ tipo: 'cerchio', centro: [2, 2], raggio: 0.5 }), c2 = b.metti({ tipo: 'cerchio', centro: [4, 2], raggio: 0.5, lucido: 'IMPIANTI', colore: 'rosso' });
  const linea = b.metti({ tipo: 'linea', da: [0, 0], a: [3, 4] }), arco = b.metti({ tipo: 'arco', centro: [0, 0], raggio: 1, da: 0, a: 90 }), poli = b.metti({ tipo: 'polilinea', punti: [[0, 0], [1, 0], [1, 1]] });
  const righe = (...ids) => semplice(m('propRighe')(doc, ids.map(o))).map(r => r.chiave + '=' + r.testo + (r.modificabile ? '' : ' (fisso)'));
  uguale(righe(c1), ['lucido=0', 'centro=2,00; 2,00', 'raggio=0,50 m', 'misura-diametro=1,00 m (fisso)', 'misura-circonferenza=3,14 m (fisso)', 'misura-area=0,79 m² (fisso)', 'colore=da lucido (nero)', 'tipoLinea=da lucido (continua)', 'penna=da lucido (0,18 mm)'].map(r => r.replace('0,18', '0,25')));
  uguale(righe(c1, c2), ['lucido=vari', 'centro=vari', 'raggio=0,50 m', 'misura-lunghezza-totale=6,28 m (fisso)', 'colore=vari', 'tipoLinea=da lucido (continua)', 'penna=vari']);
  uguale(righe(c1, linea), ['lucido=0', 'colore=da lucido (nero)', 'tipoLinea=da lucido (continua)', 'penna=da lucido (0,25 mm)'].flatMap((r, i) => i === 1 ? ['misura-lunghezza-totale=8,14 m (fisso)', r] : [r]),
    'una linea e un cerchio hanno in comune solo lucido e stile');
  uguale(righe(linea, arco).filter(r => /^(da|a)=/.test(r)), [], '"da" è un punto per la linea e un angolo per l\'arco: non è lo stesso dato');
  uguale(righe(poli).slice(0, 3), ['lucido=0', 'punti=3 punti (fisso)', 'chiusa=no']);
  uguale(semplice(m('propRighe')(doc, [o(c1), o(c2)])).find(r => r.chiave === 'raggio'), { chiave: 'raggio', titolo: 'Raggio', tipo: 'lunghezza', valore: 0.5, testo: '0,50 m', vari: false, modificabile: true });
  uguale(m('propRighe')(doc, []), []);
});

test('proprietà: i valori scritti all\'italiana o in JSON diventano dati del tipo giusto', () => {
  const { m } = banco(), v = (tipo, grezzo, opz) => semplice(m('propValore')({ tipo, valori: ['sx', 'centro', 'dx'] }, grezzo, opz));
  uguale([v('punto', '4,40;2'), v('punto', '4,40; 2,00'), v('punto', [1, 2]), v('punto', { x: 1, y: 2 }), v('punto', '@0;1', { attuale: [3, 3] }), v('punto', '@2<90', { attuale: [1, 1] }).map(n => Math.round(n * 100) / 100)], [[4.4, 2], [4.4, 2], [1, 2], [1, 2], [3, 4], [1, 3]]);
  uguale([v('punti', '0;0 4;0 4;3'), v('punti', '0,00; 0,00 4,00; 0,00'), v('punti', [[0, 0], [1, 1]])], [[[0, 0], [4, 0], [4, 3]], [[0, 0], [4, 0]], [[0, 0], [1, 1]]]);
  uguale([v('lunghezza', '0,50'), v('lunghezza', '0,50 m'), v('lunghezza', '50cm'), v('lunghezza', 0.5), v('angolo', '45,00°'), v('numero', '2,5'), v('testo', 'Cucina'), v('testo', 12)], [0.5, 0.5, 0.5, 0.5, 45, 2.5, 'Cucina', '12']);
  uguale([v('booleano', 'sì'), v('booleano', 'No'), v('booleano', true), v('scelta', 'CENTRO'), v('rif', 'nessuno'), v('rif', 'o7')], [true, false, true, 'centro', null, 'o7']);
  for (const [tipo, grezzo, attesa] of [['punto', 'qui', /serve un punto/], ['lunghezza', '-1', /maggiore di zero/], ['lunghezza', 'tanto', /serve un numero/], ['booleano', 'forse', /sì oppure no/], ['scelta', 'sopra', /i valori ammessi sono sx, centro, dx/], ['punti', '', /servono dei punti/]])
    assert.throws(() => m('propValore')({ tipo, valori: ['sx', 'centro', 'dx'] }, grezzo, { nome: 'dato' }), e => e.utente && e.codice === 'argomento' && attesa.test(e.message), tipo + ' ' + grezzo);
});

test('comando PROPRIETA: lucido, stile e dati propri, per più oggetti, in un solo passo che si annulla', () => {
  const b = banco(), { m, doc, lavoro } = b, o = id => semplice(m('docOggetto')(doc, id));
  const c1 = b.metti({ tipo: 'cerchio', centro: [2, 2], raggio: 0.5 }), c2 = b.metti({ tipo: 'cerchio', centro: [4, 2], raggio: 0.2 }), linea = b.metti({ tipo: 'linea', da: [0, 0], a: [4, 0] });
  const scritta = b.metti({ tipo: 'testo', pos: [0, 5], testo: 'Bagno' }), passi = lavoro.registro.fatti.length;
  let e = b.esegui('proprieta', { oggetti: [c1, c2], campo: 'raggio', valore: '0,30' });
  uguale([e.ok, e.esito.cambiati, e.messaggio, o(c1).raggio, o(c2).raggio, lavoro.registro.fatti.length - passi, lavoro.registro.fatti.at(-1).nome], [true, [c1, c2], '2 oggetti cambiati: raggio', 0.3, 0.3, 1, 'Proprietà']);
  b.esegui('annulla', {});
  uguale([o(c1).raggio, o(c2).raggio], [0.5, 0.2], 'un solo Annulla riporta tutti e due');
  b.esegui('ripeti', {});
  uguale([o(c1).raggio, o(c2).raggio], [0.3, 0.3]);
  // lucido per nome, colore, tipo di linea, penna; e il ritorno a "da lucido"
  e = b.esegui('proprieta', { oggetti: [c1, linea], lucido: 'MURI', colore: 'rosso', tipoLinea: 'tratteggiata', penna: 0.7 });
  uguale([e.messaggio, o(linea)], ['2 oggetti cambiati: lucido MURI, colore rosso, linea tratteggiata, penna 0,70 mm', { id: linea, tipo: 'linea', lucido: 'l2', da: [0, 0], a: [4, 0], colore: 'rosso', tipoLinea: 'tratteggiata', penna: 0.7 }]);
  e = b.esegui('proprieta', { oggetti: [linea], colore: 'da-lucido', tipoLinea: 'da-lucido', penna: 0 });
  uguale([e.messaggio, o(linea)], ['1 oggetto cambiato: colore da lucido, linea da lucido, penna da lucido', { id: linea, tipo: 'linea', lucido: 'l2', da: [0, 0], a: [4, 0] }]);
  // dati propri: per chiave o per titolo; un punto assoluto o relativo; più dati insieme in JSON
  uguale([b.esegui('proprieta', { oggetti: [linea], campo: 'A', valore: '@0;1' }).ok, o(linea).a], [true, [4, 1]]);
  uguale([b.esegui('proprieta', { oggetti: [scritta], campo: 'Altezza', valore: '30cm' }).ok, b.esegui('proprieta', { oggetti: [scritta], campo: 'testo', valore: 'Bagno 2' }).ok, o(scritta).altezza, o(scritta).testo], [true, true, 0.3, 'Bagno 2']);
  e = b.esegui('proprieta', { oggetti: [c1, c2], campi: '{"centro": [1, 1], "raggio": "0,10"}' }, { fonte: 'assistente' });
  uguale([e.messaggio, o(c1).centro, o(c2).centro, o(c2).raggio], ['2 oggetti cambiati: centro, raggio', [1, 1], [1, 1], 0.1]);
  // chi non ha quel dato resta com'è e si conta
  e = b.esegui('proprieta', { oggetti: [c1, linea, scritta], campo: 'raggio', valore: '1' });
  uguale([e.esito.cambiati, e.esito.senza, e.messaggio], [[c1], 2, '1 oggetto cambiato: raggio, 2 senza quel dato']);
  // senza oggetti: la selezione
  lavoro.selezione.solo([c2]);
  uguale([b.esegui('proprieta', { campo: 'raggio', valore: '2' }).esito.cambiati, o(c2).raggio], [[c2], 2]);
  // errori: nulla cambia, nessun passo
  const prima = lavoro.registro.fatti.length, foto = JSON.stringify(doc.oggetti);
  const errori = [[{ oggetti: [c1], campo: 'raggio', valore: '-1' }, 'argomento', /"raggio": serve una misura maggiore di zero/], [{ oggetti: [c1], campo: 'spessore', valore: '1' }, 'argomento', /Nessuno degli oggetti scelti ha il dato spessore/],
    [{ oggetti: [c1] }, 'argomento', /manca che cosa cambiare/], [{ oggetti: [c1], campo: 'raggio' }, 'argomento', /campo e valore vanno dati insieme/], [{ oggetti: [c1], campi: 'raggio=1' }, 'argomento', /serve un oggetto JSON/],
    [{ oggetti: [c1], lucido: 'NIENTE' }, 'argomento', /il lucido NIENTE non esiste/], [{ oggetti: [c1, linea], campi: '{"raggio": 1, "a": "boh"}' }, 'argomento', /"a": serve un punto/]];
  for (const [argomenti, codice, attesa] of errori) { e = b.esegui('proprieta', argomenti); uguale([e.ok, e.codice], [false, codice], JSON.stringify(argomenti)); assert.match(e.errore, attesa); }
  lavoro.selezione.svuota();
  uguale(b.esegui('proprieta', { colore: 'rosso' }).codice, 'vuoto');
  uguale([lavoro.registro.fatti.length, JSON.stringify(doc.oggetti)], [prima, foto], 'dopo gli errori il disegno è quello di prima');
});

test('comando PROPRIETA: lucidi bloccati, proposta dell\'assistente, guidato dalla riga', () => {
  const b = banco(), { m, doc, lavoro } = b, o = id => semplice(m('docOggetto')(doc, id));
  const c1 = b.metti({ tipo: 'cerchio', centro: [2, 2], raggio: 0.5 }), fermo = b.metti({ tipo: 'cerchio', centro: [4, 2], raggio: 0.5, lucido: 'MURI' }), linea = b.metti({ tipo: 'linea', da: [0, 0], a: [4, 0] });
  b.esegui('lucido', { azione: 'imposta', nome: 'MURI', bloccato: true });
  let e = b.esegui('proprieta', { oggetti: [c1, fermo], campo: 'raggio', valore: '1' });
  uguale([e.esito.cambiati, e.esito.bloccati, e.messaggio, o(fermo).raggio], [[c1], 1, '1 oggetto cambiato: raggio, 1 su lucidi bloccati', 0.5]);
  uguale([b.esegui('proprieta', { oggetti: [fermo], colore: 'rosso' }).codice, b.esegui('proprieta', { oggetti: [c1], lucido: 'MURI' }).codice], ['bloccato', 'bloccato'], 'non si cambia ciò che sta su un lucido bloccato, e non ci si porta nulla');
  // in proposta: il disegno vero non cambia finché non si accetta, poi è un passo solo
  const p = m('propostaApri')(lavoro.registro, { titolo: 'Raggi uguali' });
  e = b.esegui('modifica_proprieta', { oggetti: [c1], campi: '{"raggio": 0.25}', colore: 'blu' }, { fonte: 'assistente', proposta: p });
  uguale([e.ok, o(c1).raggio, p.differenze().cambiati.length], [true, 1, 1]);
  assert.equal(b.esegui('proprieta', { oggetti: [c1], colore: 'verde' }).codice, 'vietato', 'con una proposta in attesa il disegno non si cambia');
  assert.equal(b.esegui('filtro', { tipo: 'cerchio' }).ok, true, 'ma si può selezionare');
  p.accetta();
  uguale([o(c1).raggio, o(c1).colore, lavoro.registro.fatti.at(-1).nome], [0.25, 'blu', 'Raggi uguali']);
  // guidato: le opzioni sono i dati comuni agli oggetti scelti; più modifiche, un passo solo
  lavoro.selezione.solo([c1]);
  const passi = lavoro.registro.fatti.length;
  b.riga('PR');
  assert.equal(lavoro.sessione.invito(), 'PROPRIETÀ  Che cosa cambiare [lucido/centro/raggio/colore/tipoLinea/penna]:');
  b.riga('raggio 0,50', 'centro @1;0', 'colore da-lucido', 'lucido IMPIANTI', '');
  uguale([o(c1), lavoro.sessione.attiva(), lavoro.registro.fatti.length - passi], [{ id: c1, tipo: 'cerchio', lucido: 'l7', centro: [3, 2], raggio: 0.5 }, null, 1]);
  b.esegui('annulla', {});
  uguale([o(c1).raggio, o(c1).lucido, o(c1).colore], [0.25, 'l1', 'blu']);
  // guidato senza selezione: la chiede; un valore sbagliato si dice e il dialogo continua
  lavoro.selezione.svuota();
  b.riga('PR', linea, '', 'a 4;3', 'penna -2');
  assert.match(b.storia().at(-1), /^errore: Il minimo è 0,00$/);
  b.riga('0,5', '');
  uguale([o(linea).a, o(linea).penna, lavoro.sessione.attiva()], [[4, 3], 0.5, null]);
});

test('i comandi del modulo si descrivono da soli: sigle, strumenti per l\'assistente, schema, Guida', () => {
  const { m } = banco(), d = nome => m('comandoDescrizione')(m('comandoTrova')(nome));
  uguale(['SE', 'FI', 'SS', 'PR', 'CH', 'CAMBIA', 'FILTER', 'SIMILI'].map(p => m('comandoTrova')(p).nome), ['seleziona', 'filtro', 'seleziona-simili', 'proprieta', 'proprieta', 'proprieta', 'filtro', 'seleziona-simili']);
  uguale(['seleziona', 'filtro', 'seleziona-simili', 'proprieta'].map(n => [d(n).strumento, d(n).solaLettura, d(n).gruppoTitolo]),
    [['selezione_seleziona', true, 'Selezione'], ['selezione_filtro', true, 'Selezione'], ['selezione_seleziona_simili', true, 'Selezione'], ['modifica_proprieta', false, 'Modifica']]);
  const schema = d('filtro').schema;
  uguale([schema.required, Object.keys(schema.properties), schema.properties.azione.enum, schema.properties.raggioSotto.type], [[], ['azione', 'tipo', 'lucido', 'colore', 'lunghezzaOltre', 'lunghezzaSotto', 'raggioOltre', 'raggioSotto', 'testo', 'oggetti'], ['seleziona', 'aggiungi', 'tieni', 'escludi'], 'number']);
  uguale([d('proprieta').schema.required, d('seleziona').schema.required], [[], ['da', 'a']]);
  const strumenti = m('comandiStrumenti')().map(s => s.name);
  for (const nome of ['selezione_seleziona', 'selezione_filtro', 'selezione_seleziona_simili', 'modifica_proprieta']) assert.ok(strumenti.includes(nome), nome);
  for (const nome of ['seleziona', 'filtro', 'seleziona-simili', 'proprieta']) { const a = d(nome).aiuto; assert.ok(a.breve && a.passi.length >= 2 && a.opzioni && a.attenzione && a.esempio.startsWith(d(nome).sigla + ' '), nome); }
});
