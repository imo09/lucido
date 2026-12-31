// PROVE DELLE TAVOLE senza browser: altezze sulla carta, forma di tavole e finestre, che cosa mostra una finestra, comandi, modelli,
// cartigli, dati, SVG del foglio.
import test from 'node:test';
import assert from 'node:assert/strict';
import { banchetto, semplice } from './carica.mjs';

const uguale = (a, b, detto) => assert.deepEqual(semplice(a), b, detto);
const vicino = (a, b, detto, entro = 1e-6) => assert.ok(Math.abs(a - b) <= entro, `${detto || ''} ${a} invece di ${b}`);
const ultimo = b => b.lavoro.doc.oggetti.at(-1);

test('altezza sulla carta: testi e quote la portano in millimetri e seguono la scala di chi guarda', () => {
  const b = banchetto(), m = b.m, alto = (doc, o) => m('oggettoPrimitive')(doc, o).find(x => x.p === 'testo').h;
  // un disegno già fatto, con le altezze in metri, resta identico a ogni scala
  const vecchio = m('docControlla')({ formato: 'lucido', versione: 1, oggetti: [{ id: 'o20', tipo: 'testo', lucido: 'l1', pos: [0, 0], testo: 'Sala', altezza: 0.25 }], scala: 50 });
  uguale(vecchio.oggetti[0], { id: 'o20', tipo: 'testo', lucido: 'l1', pos: [0, 0], testo: 'Sala', altezza: 0.25, angolo: 0, all: 'sx' });
  assert.equal(alto(vecchio, vecchio.oggetti[0]), 0.25);
  // un testo nuovo: Invio prende i 2 mm sulla carta, Carta ne chiede altri, una misura in metri resta nel disegno
  b.riga('T 1;1', '', '', 'Bagno');
  uguale([ultimo(b).altezza, ultimo(b).altezzaCarta], [0.2, 2]);
  vicino(alto(b.doc, ultimo(b)), 0.2, 'in scala 1:100'); vicino(alto({ ...b.doc, scala: 50 }, ultimo(b)), 0.1, 'in scala 1:50');
  b.riga('T 1;1 Carta 3,50 0', 'Camera');
  assert.equal(ultimo(b).altezzaCarta, 3.5);
  assert.match(b.riga('T 1;1').richiesta.messaggio, /Invio per 3,50 mm/, 'l\'ultima altezza resta proposta');
  b.riga('0,30 0', 'Studio');
  assert.deepEqual([ultimo(b).altezza, ultimo(b).altezzaCarta], [0.3, undefined]);
  // la quota: 1,80 mm se non si dice altro
  b.esegui('quota', { da: [0, 0], a: [4, 0], linea: [2, -1] });
  uguale([ultimo(b).altezza, ultimo(b).altezzaCarta], [0.18, 1.8]);
  vicino(alto({ ...b.doc, scala: 20 }, ultimo(b)), 0.036);
  // da Proprietà: un'altezza in metri prende il posto di quella sulla carta, e viceversa
  const quota = ultimo(b).id, o = () => m('docOggetto')(b.doc, quota);
  assert.ok(b.esegui('proprieta', { oggetti: [quota], campo: 'altezza', valore: '0,40' }).ok);
  uguale([o().altezza, 'altezzaCarta' in o()], [0.4, false]);
  assert.ok(b.esegui('proprieta', { oggetti: [quota], campo: 'altezzaCarta', valore: '2,5' }).ok);
  uguale([o().altezzaCarta, m('oggettoProprieta')(b.doc, o()).find(r => r.chiave === 'altezza').testo], [2.5, '0,25 m']);
  // scalato, il testo resta alto uguale sulla carta; in DXF esce in metri, alla scala del disegno
  b.esegui('scala', { oggetti: [quota], centro: [0, 0], fattore: 2 });
  uguale([o().altezzaCarta, o().a], [2.5, [8, 0]]);
  assert.match(m('dxfScrivi')(b.doc).testo, /TEXT[\s\S]*? 40\r\n0\.35\r\n {2}1\r\nCamera/);
});

const linea = (da, a, altro) => ({ tipo: 'linea', da, a, ...altro });
const dopo = (b, n = 0) => b.lavoro.doc.tavole[n];

test('forma: una tavola di prima diventa una finestra grande come il foglio, senza cornici; i campi sconosciuti restano', () => {
  const b = banchetto(), { m } = b;
  const letto = m('docControlla')({ formato: 'lucido', versione: 1, oggetti: [], tavole: [{ id: 't31', nome: 'Pianta', formato: 'A3', orientamento: 'orizzontale', scala: 50, centro: [4, 3], nota: 'mia' }] }), t = letto.tavole[0];
  uguale([t.nota, t.riquadro, t.cartiglio, t.disposizione, t.margini], ['mia', false, null, null, { sx: 0, dx: 0, sopra: 0, sotto: 0 }]);
  uguale(t.finestre, [{ nome: '', x: 0, y: 0, largo: 420, alto: 297, scala: 50, centro: [4, 3], angolo: 0, spenti: [], nascosti: [], sottofondi: false, bordo: false, bloccata: false, id: 'f1' }]);
  uguale(m('tavZona')(letto, t.finestre[0]), { x1: 4 - 10.5, y1: 3 - 7.425, x2: 4 + 10.5, y2: 3 + 7.425 }, 'un A3 a 1:50 copre 21 x 14,85 m, come prima');
  uguale(m('tavSegni')(letto, t), [], 'nessun segno in più sul foglio');
  // ciò che è rovinato si rimette in ordine, e gli id non si ripetono
  const r = m('tavControlla')({ id: 't1', nome: 'X', formato: 'Z9', finestre: [{ id: 'f3', largo: 2 }, { id: 'f3' }, null], prossima: 1 });
  uguale([r.formato, r.finestre.map(f => [f.id, f.largo]), r.prossima], ['A3', [['f3', 10], ['f4', 100]], 5]);
});

test('una finestra mostra i suoi oggetti: lucidi spenti, oggetti nascosti, zona, rotazione; il modello non cambia', () => {
  const b = banchetto(), { m } = b, vedi = f => semplice(m('tavOggettiVisibili')(b.doc, dopo(b), f)).map(o => o.id);
  let ids;
  b.lavoro.registro.esegui('Base', t => { ids = [linea([0, 0], [4, 0], { lucido: 'l1' }), linea([0, 1], [4, 1], { lucido: 'l5' }), linea([50, 0], [51, 0], { lucido: 'l1' }), linea([0, 4.6], [0.2, 4.6], { lucido: 'l1' })].map(o => t.aggiungi(o)); });
  b.esegui('tavola', { nome: 'P', formato: 'A3', scala: 50, disposizione: 'affiancate' });
  // finestra di 100 x 100 mm a 1:50: 5 x 5 m intorno a 2;2
  assert.ok(b.esegui('finestratavola', { tavola: 'P', finestra: '1', x: 30, y: 60, largo: 100, alto: 100, scala: 50, centro: [2, 2] }).ok);
  uguale(vedi('f1'), [ids[0], ids[1]], 'la terza e la quarta sono fuori');
  assert.ok(b.esegui('lucidifinestra', { azione: 'spegni', lucidi: 'QUOTE', tavola: 'P', finestra: 'f1' }).ok);
  uguale(vedi('f1'), [ids[0]]);
  uguale(b.esegui('lucidifinestra', { azione: 'spegni', lucidi: 'QUOTE', tavola: 'P', finestra: 'f1' }).codice, 'vuoto');
  b.esegui('lucidifinestra', { azione: 'tutti', tavola: 'P', finestra: 'f1' });
  assert.ok(b.esegui('oggettifinestra', { oggetti: [ids[0]], tavola: 'P', finestra: 'f1' }).ok);
  uguale(vedi('f1'), [ids[1]]);
  assert.equal(b.doc.oggetti.length, 4, 'nel modello ci sono tutti');
  b.riga('U'); uguale(vedi('f1'), [ids[0], ids[1]]);
  // girata di 45 gradi la finestra vede un rombo: la quarta linea, sopra l'angolo, ci entra
  assert.ok(b.esegui('finestratavola', { tavola: 'P', finestra: 'f1', angolo: 45, centro: [0, 2] }).ok);
  assert.ok(vedi('f1').includes(ids[3]));
  // un punto del foglio e quello del modello si corrispondono
  const f = dopo(b).finestre[0], mat = m('tavMatrice')(b.doc, f), q = m('matPunto')(mat, [1, 2]), torna = m('tavModello')(b.doc, f, q);
  vicino(q[0], 80 + 20 * Math.SQRT1_2); vicino(q[1], 110 + 20 * Math.SQRT1_2); vicino(torna[0], 1); vicino(torna[1], 2);
  // un lucido spento nel disegno è spento anche qui
  b.esegui('lucido', { azione: 'imposta', nome: 'QUOTE', visibile: false });
  assert.ok(!vedi('f1').includes(ids[1]));
  // scala, altezze sulla carta: la stessa scritta è alta 2 mm in ogni finestra
  b.esegui('testo', { pos: [0, 2], testo: 'Sala' });
  vicino(m('oggettoPrimitive')(m('tavDocFinestra')(b.doc, f), ultimo(b))[0].h * 1000 / 50, 2);
});

test('disposizioni e cartigli: su ogni foglio le finestre stanno nel riquadro, non si toccano e non coprono il cartiglio', () => {
  const { m, doc } = banchetto(), tocca = (a, b) => a.x1 < b.x2 - 0.01 && a.x2 > b.x1 + 0.01 && a.y1 < b.y2 - 0.01 && a.y2 > b.y1 + 0.01, quante = { intera: 1, affiancate: 2, sovrapposte: 2, dettagli: 3, quattro: 4, prospetti: 4 };
  for (const formato of ['A4', 'A3', 'A2', 'A1', 'A0']) for (const orientamento of ['orizzontale', 'verticale']) for (const cartiglio of [null, 'riquadro', 'fascia', 'colonna', 'ridotto']) for (const disposizione in quante) {
    const t = m('tavControlla')({ id: 't1', nome: 'x', formato, orientamento, cartiglio, finestre: [] }), detto = [formato, orientamento, cartiglio, disposizione].join(' ');
    const r = semplice(m('tavRettangoli')(doc, t, disposizione)).map(f => ({ x1: f.x, y1: f.y, x2: f.x + f.largo, y2: f.y + f.alto })), u = m('tavUtile')(t), c = m('tavCartiglioRq')(doc, t);
    assert.equal(r.length, quante[disposizione], detto);
    r.forEach((a, i) => {
      assert.ok(a.x1 >= u.x1 && a.y1 >= u.y1 && a.x2 <= u.x2 && a.y2 <= u.y2, detto + ': dentro il riquadro');
      assert.ok(a.x2 - a.x1 > 20 && a.y2 - a.y1 > 20, detto + ': finestra ' + (i + 1) + ' troppo piccola ' + JSON.stringify(a));
      if (c) assert.ok(!tocca(a, c), detto + ': copre il cartiglio');
      r.slice(i + 1).forEach(z => assert.ok(!tocca(a, z), detto + ': due finestre si coprono'));
    });
  }
  uguale(m('tavUtile')(m('tavControlla')({ formato: 'A3', finestre: [] })), { x1: 20, y1: 10, x2: 410, y2: 287 });
});

test('cartiglio: i dati comuni, quelli della tavola e quelli che si compilano da soli; testi dentro le celle', () => {
  const b = banchetto(), { m } = b, testi = n => m('tavCartiglioSegni')(b.doc, dopo(b, n)).filter(s => s.p === 'testo').map(s => s.testo);
  b.esegui('tavola', { nome: 'Pianta', formato: 'A2', scala: 50 });
  b.esegui('tavola', { nome: 'Sezioni', formato: 'A1', cartiglio: 'fascia', disposizione: 'dettagli' });
  uguale([dopo(b).cartiglio, dopo(b, 1).cartiglio], ['riquadro', 'fascia']);
  assert.ok(b.esegui('datitavola', { campo: 'committente', valore: 'Comune di Prova' }).ok);
  for (const n of [0, 1]) assert.ok(testi(n).includes('Comune di Prova'), 'il committente vale in tutte le tavole');
  assert.ok(testi(0).includes('Pianta') && testi(0).includes('1:50') && testi(0).includes('1') && testi(1).includes('2') && testi(1).includes('1:100'));
  assert.match(testi(0).join('|'), /\d\d\/\d\d\/\d{4}/);
  b.esegui('datitavola', { campo: 'numero', valore: 'A.01', tavola: 'Pianta' });
  b.esegui('datitavola', { campo: 'committente', valore: 'Altro', tavola: 'Pianta', solo: true });
  uguale([m('tavValore')(b.doc, dopo(b), 'numero'), m('tavValore')(b.doc, dopo(b), 'committente'), m('tavValore')(b.doc, dopo(b, 1), 'committente')], ['A.01', 'Altro', 'Comune di Prova']);
  b.esegui('datitavola', { campo: 'numero', valore: '', tavola: 'Pianta' });
  assert.equal(m('tavValore')(b.doc, dopo(b), 'numero'), '1');
  b.esegui('finestratavola', { tavola: 'Sezioni', finestra: '2', scala: 20 });
  assert.equal(m('tavValore')(b.doc, dopo(b, 1), 'scala'), '1:100, 1:20');
  b.esegui('revisione', { tavola: 'Sezioni', testo: 'Emissione', data: '01/02/2026' }); b.esegui('revisione', { tavola: 'Sezioni', testo: 'Spostata la porta' });
  uguale(dopo(b, 1).revisioni.map(r => r.sigla), ['A', 'B']); assert.ok(testi(1).includes('Emissione') && testi(1).includes('01/02/2026'));
  b.esegui('revisione', { tavola: 'Sezioni', togli: true }); uguale(dopo(b, 1).revisioni.length, 1);
  // un testo lungo va a capo e rimpicciolisce, senza uscire dalla cella
  const lungo = m('tavRighe')('Ristrutturazione e ampliamento di un edificio residenziale con autorimessa interrata', 60, 8, 2.5);
  assert.ok(lungo.righe.length > 1 && lungo.h < 2.5 && lungo.righe.every(r => m('tavLargo')(r, lungo.h) <= 60));
  assert.match(m('tavRighe')('parola '.repeat(80), 30, 4, 2.5).righe.at(-1), /\.\.\.$/);
  // un cartiglio proprio: si salva nel disegno e vale nella tavola; quelli dell'app non si sovrascrivono
  const mio = { posto: 'basso', alto: 25, colonne: [{ largo: 100, righe: [{ alto: 25, celle: [{ largo: 60, campo: 'titolo' }, { largo: 40, testo: 'Bozza', etichetta: '' }] }] }] };
  assert.ok(b.esegui('salvacartiglio', { nome: 'Studio', disegno: JSON.stringify(mio), tavola: 'Pianta' }).ok);
  uguale([dopo(b).cartiglio, b.doc.cartigli[0].nome, testi(0)], ['Studio', 'Studio', ['Titolo della tavola', 'Pianta', 'Bozza']]);
  assert.equal(b.esegui('salvacartiglio', { nome: 'fascia', tavola: 'Pianta' }).ok, false);
  const riletto = m('docControlla')(semplice(b.doc)); uguale(riletto.cartigli, semplice(b.doc.cartigli)); uguale(riletto.datiTavole, { committente: 'Comune di Prova' });
  assert.equal(b.esegui('datitavola', { campo: 'logo', valore: 'http://esempio.it/x.png' }).ok, false, 'il logo sta nel disegno, mai in rete');
});

test('comandi: tavole e finestre si creano, cambiano, duplicano, spostano ed eliminano; inquadratura bloccata; tutto si annulla', () => {
  const b = banchetto(), { m } = b;
  b.lavoro.registro.esegui('Base', t => { t.aggiungi(linea([0, 0], [10, 0])); t.aggiungi(linea([0, 0], [0, 6])); });
  assert.equal(b.esegui('tavola', { nome: 'Pianta', disposizione: 'prospetti' }).messaggio, 'Tavola Pianta creata: A3 orizzontale, 4 finestre in scala 1:100');
  uguale(dopo(b).finestre.map(f => f.nome), ['Pianta', 'Prospetto 1', 'Prospetto 2', 'Sezione']);
  uguale(dopo(b).finestre[0].centro, [5, 3]);
  assert.equal(b.esegui('tavola', { nome: 'pianta' }).ok, false, 'due tavole non hanno lo stesso nome');
  b.esegui('finestratavola', { tavola: 'Pianta', finestra: 'Sezione', scala: 20, angolo: 90, bloccata: true });
  uguale([dopo(b).finestre[3].scala, dopo(b).finestre[3].angolo], [20, 90]);
  assert.equal(b.esegui('finestratavola', { tavola: 'Pianta', finestra: 'Sezione', scala: 50 }).codice, 'bloccato');
  assert.ok(b.esegui('finestratavola', { tavola: 'Pianta', finestra: 'Sezione', scala: 50, bloccata: false }).ok);
  // cambiando foglio le finestre prendono il posto nuovo e tengono ciò che mostrano
  const largaPrima = dopo(b).finestre[0].largo;
  b.esegui('tavola', { azione: 'cambia', nome: 'Pianta', formato: 'A1', cartiglio: 'colonna' });
  assert.ok(dopo(b).finestre[0].largo > largaPrima * 1.6); uguale([dopo(b).finestre[3].scala, dopo(b).finestre[3].angolo, dopo(b).disposizione], [50, 90, 'prospetti']);
  // adatta: la scala tonda più grande che fa stare il disegno, contando la rotazione
  assert.equal(b.esegui('finestratavola', { azione: 'adatta', tavola: 'Pianta', finestra: '1' }).esito.scala, 25);
  uguale(dopo(b).finestre[0].centro, [5, 3]);
  b.esegui('finestratavola', { azione: 'duplica', tavola: 'Pianta', finestra: '1' }); assert.equal(dopo(b).finestre.length, 5);
  b.esegui('finestratavola', { azione: 'elimina', tavola: 'Pianta', finestra: '5' }); assert.equal(dopo(b).finestre.length, 4);
  uguale([dopo(b).disposizione, dopo(b).prossima], [null, 6]);
  b.esegui('tavola', { azione: 'duplica', nome: 'Pianta' }); b.esegui('tavola', { nome: 'Dettagli', formato: 'A4', orientamento: 'verticale' });
  uguale(b.doc.tavole.map(t => t.nome), ['Pianta', 'Pianta copia', 'Dettagli']);
  b.esegui('tavola', { azione: 'sposta', nome: 'Dettagli', posto: 1 });
  uguale(b.doc.tavole.map(t => t.nome), ['Dettagli', 'Pianta', 'Pianta copia']); b.riga('U');
  uguale(b.doc.tavole.map(t => t.nome), ['Pianta', 'Pianta copia', 'Dettagli']);
  b.esegui('tavola', { azione: 'cambia', nome: 'Dettagli', nuovo: 'Particolari', margini: '10 5 5 5' });
  uguale([dopo(b, 2).nome, dopo(b, 2).margini], ['Particolari', { sx: 10, dx: 5, sopra: 5, sotto: 5 }]);
  while (b.lavoro.registro.fatti.length > 1) b.riga('U');
  assert.equal(b.doc.tavole.length, 0);
});

test('dove si è: Modello, foglio, finestra; la vista in metri e quella del foglio restano d\'accordo; i comandi del modello non partono sul foglio', () => {
  const b = banchetto(), { m, lavoro: l } = b, v = l.vista;
  b.lavoro.registro.esegui('Base', t => { t.aggiungi(linea([0, 0], [10, 0])); t.aggiungi(linea([0, 0], [0, 6])); });
  Object.assign(v, { cx: 1, cy: 2, zoom: 33 });
  b.esegui('tavola', { nome: 'P', formato: 'A3', scala: 50 });
  b.riga('VAI Tavola', 'P');
  uguale([l.tavola, l.finestra, Math.round(v.cx), Math.round(v.cy * 2)], [dopo(b).id, null, 210, 297], 'il foglio intero, in millimetri');
  b.riga('L'); assert.match(b.storia().at(-1), /^errore: Sei sul foglio: per usare Linea fai doppio clic in una finestra/);
  assert.equal(l.sessione.attiva(), null);
  b.riga('VAI Finestra');
  assert.equal(l.finestra, 'f1');
  const f = () => dopo(b).finestre[0], sul = p => m('vistaSchermo')(v, p), foglio = p => m('vistaSchermo')(m('tavVistaFoglio')(l), m('matPunto')(m('tavMatrice')(b.doc, f()), p));
  const pari = detto => { m('tavAllinea')(l); for (const p of [[0, 0], [10, 6], [3, 1]]) { vicino(sul(p)[0], foglio(p)[0], detto, 1e-4); vicino(sul(p)[1], foglio(p)[1], detto, 1e-4); } };
  pari('appena entrati'); m('vistaZooma')(v, 2.5, [100, 80]); pari('ingrandito'); m('vistaSposta')(v, 40, -25); pari('trascinato');
  b.esegui('finestratavola', { angolo: 30 }); pari('girata'); m('vistaZooma')(v, 0.5, [10, 10]); m('vistaSposta')(v, 7, 9); pari('girata e mossa');
  const torna = m('vistaMondo')(v, sul([2, 3])); vicino(torna[0], 2); vicino(torna[1], 3);
  b.esegui('finestratavola', { scala: 20 }); pari('cambiata scala');
  b.riga('L 0;0 1;1', ''); uguale(ultimo(b).a, [1, 1], 'dentro la finestra si disegna in metri');
  // ciò che la finestra non mostra non si sceglie
  const id = ultimo(b).id; b.esegui('oggettifinestra', { oggetti: [id] });
  assert.equal(m('lucidoUsabile')(b.doc, ultimo(b)), false);
  b.riga('VAI Foglio'); assert.equal(m('lucidoUsabile')(b.doc, ultimo(b)), true); assert.equal(v.giro, 0);
  b.riga('VAI Modello'); uguale([l.tavola, v.cx, v.cy, v.zoom], [null, 1, 2, 33], 'la vista del Modello torna com\'era');
  // la tavola sparisce con un annulla mentre la si guarda
  b.riga('VAI Tavola', 'P'); while (b.doc.tavole.length) b.riga('U'); m('tavAllinea')(l); uguale([l.tavola, v.zoom], [null, 33]);
});

test('SVG del foglio: millimetri veri, finestre ritagliate e girate, penne, cartiglio; una tavola di prima esce dov\'era', () => {
  const b = banchetto(), { m } = b;
  b.lavoro.registro.esegui('Base', t => { t.aggiungi(linea([0, 0], [4, 0], { lucido: 'l1' })); t.aggiungi({ tipo: 'cerchio', centro: [2, 2], raggio: 1, lucido: 'l1' }); });
  b.lavoro.registro.esegui('T', t => t.tavola.aggiungi({ nome: 'Vecchia', formato: 'A4', scala: 100, centro: [2, 2] }));
  let s = m('tavSvg')(b.doc, dopo(b));
  assert.match(s.svg, /^<svg [^>]*viewBox="0 0 297 210" width="297mm" height="210mm"/);
  assert.match(s.svg, /<circle cx="148.5" cy="105" r="10"/, 'il centro della tavola sta al centro del foglio');
  assert.match(s.svg, /points="128.5,125 168.5,125"/); assert.equal(s.oggetti, 2);
  b.esegui('finestratavola', { tavola: 'Vecchia', x: 50, y: 40, largo: 100, alto: 80, scala: 50, angolo: 30, bordo: true });
  s = m('tavSvg')(b.doc, dopo(b), { colori: () => 'red' });
  assert.match(s.svg, /<clipPath id="tv-t\d+-f1"><rect x="50" y="90" width="100" height="80"\/>/);
  assert.match(s.svg, /translate\(50 90\) rotate\(-30 50 40\)/); assert.match(s.svg, /<circle cx="50" cy="40" r="20"/); assert.match(s.svg, /stroke="red" stroke-width="0.25"/);
  assert.ok(!s.svg.includes('style='));
});
