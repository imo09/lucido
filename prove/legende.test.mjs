// Prove delle legende senza browser: le voci lette dal disegno, il loro aggiornarsi, le correzioni a mano, i comandi, i formati.
import test from 'node:test';
import assert from 'node:assert/strict';
import { banchetto, semplice } from './carica.mjs';

function pianta() {
  const b = banchetto({ TextDecoder, TextEncoder });
  const fai = (nome, argomenti, opzioni) => { const e = b.esegui(nome, argomenti, opzioni); assert.equal(e.ok, true, nome + ': ' + e.errore); return e; };
  fai('muro', { punti: [[0, 0], [6, 0], [6, 4], [0, 4]], chiudi: true, spessore: 0.3 });
  fai('muro', { punti: [[3, 0], [3, 4]], spessore: 0.1 });
  fai('inserisci', { blocco: 'LAVABO', punto: [1, 1] });
  fai('inserisci', { blocco: 'LAVABO', punto: [2, 1] });
  fai('inserisci', { blocco: 'PRESA', punto: [2, 2] });
  fai('tratteggio', { punti: [[1, 2], [2, 2], [2, 4], [1, 4]] });
  return { ...b, fai, legenda: id => b.doc.oggetti.find(o => id ? o.id === id : o.tipo === 'legenda') };
}
const voci = (b, o = b.legenda(), opz) => semplice(b.m('legGruppi')(b.doc, o, opz)).flatMap(g => g.voci);
const nomi = (b, o, opz) => voci(b, o, opz).map(v => v.descrizione);
const testi = b => semplice(b.m('oggettoPrimitive')(b.doc, b.legenda())).filter(x => x.p === 'testo').map(x => x.testo);

test('la legenda legge muri, aree e simboli con nomi leggibili', () => {
  const b = pianta(), e = b.fai('legenda', { punto: [8, 4] });
  assert.equal(e.messaggio, 'Legenda con 5 voci');
  assert.deepEqual(nomi(b), ['Muri', 'Muri tramezzi', 'Tratteggio a linee', 'Lavabo', 'Presa']);
  assert.deepEqual(testi(b), ['Legenda', 'Muri', 'Muri', 'Muri tramezzi', 'Aree', 'Tratteggio a linee', 'Simboli', 'Lavabo', 'Presa']);
  assert.equal(b.m('docLucido')(b.doc, b.legenda().lucido).nome, 'TESTI');
  assert.deepEqual(voci(b).map(v => v.chiave), ['muro:l2|300', 'muro:l3|100', 'area:l1|linee|100', 'blocco:LAVABO', 'blocco:PRESA']);
});

test('datiVoce: chiave stabile, ripiego leggibile per i blocchi propri, descrizione del lucido se c\'è', () => {
  const b = pianta(), dati = o => semplice(b.m('datiVoce')(b.doc, o)), lavabo = b.doc.oggetti.find(o => o.blocco === 'LAVABO');
  assert.deepEqual(Object.keys(dati(lavabo)), ['chiave', 'codice', 'titolo', 'descrizione', 'categoria']);
  assert.deepEqual([dati(lavabo).chiave, dati(lavabo).titolo, dati(lavabo).categoria], ['blocco:LAVABO', 'Lavabo', 'sanitari']);
  assert.match(dati(lavabo).descrizione, /^Lavabo, \d,\d\d x \d,\d\d m/);
  const id = b.fai('linea', { punti: [[10, 10], [11, 10]] }).esito.creati[0];
  b.fai('blocco', { nome: 'PALO-DA-GIARDINO', oggetti: [id], base: [10, 10] });
  assert.deepEqual([dati({ tipo: 'inserimento', blocco: 'PALO-DA-GIARDINO', lucido: 'l1' }).titolo, dati({ tipo: 'inserimento', blocco: 'PIANTA$PALO', lucido: 'l1' }).titolo], ['Palo da giardino', 'Palo']);
  const muro = b.doc.oggetti[0], prima = dati(muro).chiave;
  b.lavoro.registro.esegui('prova', t => t.lucido.cambia('l2', { descrizione: 'Muratura portante' }));
  assert.deepEqual([dati(b.doc.oggetti[0]).titolo, dati(b.doc.oggetti[0]).chiave], ['Muratura portante', prima]);
});

test('si aggiorna a ogni cambiamento, annulla compreso, e la cache non la ferma', () => {
  const b = pianta(); b.fai('legenda', { punto: [8, 4] });
  assert.equal(testi(b).includes('Letto matrimoniale'), false);
  const alto = () => b.m('oggettoIngombro')(b.doc, b.legenda()).y1, prima = alto();
  b.fai('inserisci', { blocco: 'LETTO-MATRIMONIALE', punto: [4, 2] });
  assert.equal(testi(b).some(t => /^Letto matrimoniale/.test(t)), true);
  assert.ok(alto() < prima, 'l\'ingombro cresce con le voci');
  b.fai('annulla', {});
  assert.equal(testi(b).some(t => /^Letto/.test(t)), false);
  assert.equal(alto(), prima);
  b.fai('lucido', { azione: 'imposta', nome: 'MURI-TRAMEZZI', visibile: false });
  assert.equal(testi(b).includes('Muri tramezzi'), false, 'un lucido nascosto non si conta');
  const p = b.lavoro.registro.proposta || b.m('propostaApri')(b.lavoro.registro, { titolo: 'P' });
  b.fai('inserisci', { blocco: 'BIDET', punto: [5, 1] }, { proposta: p });
  const nella = p.doc.oggetti.find(o => o.tipo === 'legenda');
  assert.equal(b.m('oggettoPrimitive')(p.doc, nella).some(x => x.testo === 'Bidet'), true, 'nella proposta si vede già');
  assert.equal(testi(b).includes('Bidet'), false);
});

test('non conta se stessa, altre legende, né un blocco che ne contiene una', () => {
  const b = pianta(); const id = b.fai('legenda', { punto: [8, 4], fonti: 'lucidi, simboli', conteggio: true }).esito.creati[0], prima = nomi(b);
  assert.equal(prima.includes('Testi'), false);
  b.fai('legenda', { punto: [20, 4], fonti: 'lucidi' });
  assert.deepEqual(nomi(b, b.legenda(id)), prima);
  b.fai('blocco', { nome: 'TAVOLA-TIPO', oggetti: [id], base: [8, 4] });
  const altra = b.legenda();
  assert.equal(nomi(b, altra).includes('Tavola tipo'), false);
  assert.ok(b.m('docIngombro')(b.doc).x2 > 0, 'nessun giro senza fine');
});

test('conteggi, superfici e lunghezze: conteggi interi, il resto con virgola e due decimali', () => {
  const b = pianta(); b.fai('legenda', { punto: [8, 4], conteggio: true, superficie: true, lunghezza: true, fonti: 'aree, simboli, muri, vani' });
  const t = testi(b);
  for (const atteso of ['2,00 m²', '20,00 m', '4,00 m', '2', '1']) assert.ok(t.includes(atteso), atteso + ' in ' + t.join(' | '));
  assert.deepEqual(nomi(b).slice(-2), ['Vano 1', 'Vano 2']);
  b.fai('legenda-imposta', { conteggio: false, superficie: false, lunghezza: false });
  assert.equal(testi(b).some(x => /^\d/.test(x)), false);
});

test('due voci con lo stesso nome si distinguono con ciò che hanno di diverso', () => {
  const b = pianta(); b.fai('tratteggio', { punti: [[4, 1], [5, 1], [5, 2]], motivo: 'incrociato' }); b.fai('muro', { punti: [[0, 8], [4, 8]], spessore: 0.4, lucido: 'MURI' });
  b.fai('legenda', { punto: [8, 4], fonti: 'muri, linee' });
  b.fai('linea', { punti: [[0, 9], [1, 9]], lucido: 'QUOTE' }); b.fai('linea', { punti: [[0, 9.5], [1, 9.5]] });
  assert.deepEqual(nomi(b), ['Muri, 0,40 m', 'Muri, 0,30 m', 'Muri tramezzi', 'Linea continua, nero', 'Quote']);
});

test('campioni: stile vero, dentro la casella, blocco mai ingrandito', () => {
  const b = pianta(); b.fai('legenda', { punto: [8, 4], fonti: 'simboli, linee' });
  const id = b.fai('linea', { punti: [[0, 9], [1, 9]] }).esito.creati[0];
  b.fai('proprieta', { oggetti: [id], colore: 'rosso', tipoLinea: 'tratteggiata', penna: 0.7 });
  const prim = semplice(b.m('oggettoPrimitive')(b.doc, b.legenda())), linea = prim.find(x => x.colore === 'rosso');
  assert.deepEqual([linea.tipoLinea, linea.penna], ['tratteggiata', 0.7]);
  const fuori = prim.filter(x => x.p !== 'testo').map(x => semplice(b.m('primIngombro')(x))).filter(r => r.x1 < 8 - 1e-9 || r.x2 > 9 + 1e-9 || r.y2 - r.y1 > 0.6 + 1e-9);
  assert.deepEqual(fuori, [], 'tutto nella casella da 10 x 6 mm a 1:100');
  const presa = b.doc.oggetti.find(o => o.blocco === 'PRESA'), alto = r => r.y2 - r.y1, vera = alto(b.m('oggettoIngombro')(b.doc, presa));
  const campione = b.m('legCampioneBlocco')('PRESA', presa.scala)({ x1: 0, y1: 0, x2: 10, y2: 6 }, b.doc).reduce((r, x) => b.m('rqUnisci')(r, b.m('primIngombro')(x)), b.m('rqVuoto')());
  assert.ok(Math.abs(alto(campione) - vera) < 1e-9);
});

test('da dove legge: lucidi, zona, tutto il disegno, e un insieme di oggetti dato', () => {
  const b = pianta(); b.fai('legenda', { punto: [8, 4], lucidi: 'muri' });
  assert.deepEqual(nomi(b), ['Muri']);
  b.fai('legenda-imposta', { lucidi: '', zona: [[0.6, 0.6], [2.4, 1.6]] });
  assert.deepEqual(nomi(b), ['Lavabo']);
  b.fai('legenda-imposta', { tutto: true });
  assert.equal(nomi(b).length, 5);
  assert.deepEqual(semplice(b.m('legRaccogli')(b.doc, b.doc.oggetti.slice(0, 1), { fonti: ['muri', 'aree'] })).map(g => [g.fonte, g.voci.length]), [['muri', 1], ['aree', 0]]);
  assert.match(b.esegui('legenda-imposta', { lucidi: 'NIENTE' }).errore, /non esiste/);
  assert.match(b.esegui('legenda-imposta', { fonti: 'pesci' }).errore, /Si possono elencare: muri, aperture, aree, tracciati, vani, simboli, linee, lucidi/);
});

test('correzioni a mano: restano agli aggiornamenti e si annullano', () => {
  const b = pianta(); b.fai('legenda', { punto: [8, 4] });
  const prima = JSON.stringify(b.legenda());
  b.fai('legenda-voce', { voce: 'Lavabo', descrizione: 'Lavabo sospeso' });
  b.fai('legenda-voce', { voce: '1', nascosta: true });
  b.fai('legenda-voce', { voce: 'blocco:PRESA', posto: 1 });
  b.fai('legenda-aggiungi', { descrizione: 'Zona da demolire', campione: 'area', motivo: 'pieno', colore: 'rosso', valore: '12,00 m²' });
  const attese = ['Muri tramezzi', 'Tratteggio a linee', 'Zona da demolire', 'Presa', 'Lavabo sospeso'];
  assert.deepEqual(nomi(b), attese);
  b.fai('sposta', { oggetti: [b.doc.oggetti.find(o => o.blocco === 'LAVABO').id], da: [0, 0], a: [1, 0] });
  b.fai('inserisci', { blocco: 'BIDET', punto: [5, 1] });
  assert.deepEqual(nomi(b), [...attese, 'Bidet'], 'la voce nuova va in fondo');
  // una voce che sparisce e torna ritrova la sua correzione
  b.fai('cancella', { oggetti: b.doc.oggetti.filter(o => o.blocco === 'LAVABO').map(o => o.id) });
  assert.equal(nomi(b).includes('Lavabo sospeso'), false);
  b.fai('inserisci', { blocco: 'LAVABO', punto: [1, 1] });
  assert.equal(nomi(b).includes('Lavabo sospeso'), true);
  assert.deepEqual(voci(b, undefined, { nascoste: true }).filter(v => v.nascosta).map(v => v.descrizione), ['Muri']);
  b.fai('legenda-voce', { voce: 'Lavabo sospeso', descrizione: '' });
  b.fai('legenda-voce', { voce: 'Muri', nascosta: false });
  b.fai('legenda-voce', { voce: 'Zona da demolire', togli: true });
  assert.deepEqual(semplice([b.legenda().correzioni, b.legenda().aggiunte]), [{}, []]);
  b.fai('annulla', { passi: 11 });
  assert.equal(JSON.stringify(b.legenda()), prima);
  assert.match(b.esegui('legenda-voce', { voce: 'niente', nascosta: true }).errore, /non c'è/);
  assert.match(b.esegui('legenda-aggiungi', { descrizione: 'x', campione: 'blocco', blocco: 'BOH' }).errore, /non è in questo disegno/);
});

test('titoli dei gruppi, categorie, colonne pari e testi che vanno a capo', () => {
  const b = pianta(); b.fai('legenda', { punto: [8, 4], simboli: 'categoria', titolo: '' });
  assert.deepEqual(nomi(b).slice(-2), ['Sanitari e bagno', 'Impianto elettrico']);
  b.fai('legenda-imposta', { gruppo: 'Simboli', titoloGruppo: 'Impianti' });
  assert.ok(testi(b).includes('Impianti'));
  const largo = () => { const r = b.m('oggettoIngombro')(b.doc, b.legenda()); return [r.x2 - r.x1, r.y2 - r.y1]; }, una = largo();
  b.fai('legenda-imposta', { colonne: 2 });
  assert.ok(largo()[1] < una[1] && largo()[0] > una[0]);
  b.fai('legenda-voce', { voce: 'Muri', descrizione: 'Muratura portante in blocchi di laterizio alveolato con intonaco su entrambe le facce e cappotto esterno' });
  const righe = testi(b).filter(t => /Muratura|cappotto|laterizio/.test(t));
  assert.ok(righe.length >= 2);
  for (const t of righe) assert.ok(b.m('carLargo')(t, 2.5) <= 70 - 10 - 3 + 0.01, t);
});

test('le misure seguono la scala del disegno e una sola funzione', () => {
  const b = pianta(); b.fai('legenda', { punto: [8, 4] });
  const alto = () => b.m('oggettoPrimitive')(b.doc, b.legenda()).find(x => x.testo === 'Lavabo').h;
  assert.ok(Math.abs(alto() - 0.25) < 1e-9);
  b.lavoro.registro.esegui('scala', t => t.documento({ scala: 50 }));
  assert.ok(Math.abs(alto() - 0.125) < 1e-9);
});

test('una fonte nuova si aggiunge da un altro file', () => {
  const b = pianta();
  b.m('legFonte')({ nome: 'prova', titolo: 'Prova', raccogli: (doc, oggetti) => [{ chiave: 'prova:tutti', nome: 'Tutti', conteggio: oggetti.length }] });
  b.fai('legenda', { punto: [8, 4], fonti: 'prova', conteggio: true });
  assert.deepEqual(testi(b), ['Legenda', 'Tutti', '9']);
  assert.throws(() => b.m('legFonte')({ nome: 'prova', titolo: 'Prova', raccogli() {} }), /già registrata/);
});

test('riga di comando: LEG, LEI, LEV e LEA guidati', () => {
  const b = pianta();
  b.riga('LEG', 'Conteggi', 'Elenca', 'simboli', 'Colonne', '2', '8;4');
  assert.deepEqual(semplice([b.legenda().fonti, b.legenda().colonne, b.legenda().conteggio, b.legenda().pos]), [['simboli'], 2, true, [8, 4]]);
  assert.deepEqual(semplice(b.lavoro.selezione.elenco()), [b.legenda().id]);
  b.riga('LEI', 'Cornice', 'Titolo', 'Simboli usati', '');
  assert.deepEqual([b.legenda().cornice, b.legenda().titolo], [true, 'Simboli usati']);
  b.riga('LEV', '2', 'Nascondi');
  assert.deepEqual(nomi(b), ['Lavabo']);
  b.riga('LEA', 'Nota a mano', 'Linea', 'tratteggiata', 'rosso');
  assert.deepEqual(nomi(b), ['Lavabo', 'Nota a mano']);
  assert.equal(b.lavoro.sessione.attiva(), null);
  const vuoto = banchetto(); vuoto.riga('LEV');
  assert.match(vuoto.storia().join('\n'), /non c'è una legenda/);
});

test('SVG, DXF, DWG ed esplodi tengono i colori dei campioni', async () => {
  const b = pianta(); b.fai('legenda', { punto: [8, 4], cornice: true });
  b.fai('legenda-aggiungi', { descrizione: 'Rosso', campione: 'area', motivo: 'pieno', colore: 'rosso' });
  const svg = b.m('espSvg')(b.doc).svg || b.m('espSvg')(b.doc);
  assert.match(String(svg.testo || svg), />Lavabo</);
  const { testo, avvisi } = b.m('dxfScrivi')(b.doc);
  assert.deepEqual(semplice(avvisi), []);
  const letto = b.m('docControlla')({ ...b.m('dxfLeggi')(testo).doc }), oggetti = semplice(letto.oggetti);
  assert.equal(oggetti.filter(o => o.tipo === 'testo' && ['Lavabo', 'Muri', 'Rosso'].includes(o.testo)).length, 4);
  const pieno = oggetti.find(o => o.tipo === 'tratteggio' && o.motivo === 'pieno');
  assert.ok(pieno && pieno.colore, 'il campione pieno torna un tratteggio con il suo colore: ' + JSON.stringify(pieno));
  const pezzi = semplice(b.m('modEsplodi')(b.doc, b.legenda()));
  assert.ok(pezzi.some(o => o.colore === 'rosso' && o.tipo === 'tratteggio' && o.motivo === 'pieno') && pezzi.every(o => o.tipo !== 'legenda'));
  b.fai('esplodi', { oggetti: [b.legenda().id] });
  assert.equal(b.legenda(), undefined);
});

test('campi strani arrivati da un file non rompono il disegno', () => {
  const b = pianta(), m = b.m, prova = campi => m('oggettoPrimitive')(b.doc, m('oggettoControlla')({ id: 'x', lucido: 'l1', tipo: 'legenda', pos: [0, 0], ...campi }));
  for (const campi of [{}, { colonne: -3, testo: 0, larghezza: 0, campione: 0 }, { colonne: 1e9 }, { fonti: 'aree' }, { fonti: ['boh'] }, { da: { zona: [1] } }, { da: null, correzioni: null, ordine: null, aggiunte: null, titoli: null }])
    assert.ok(prova(campi).length > 0 && prova(campi).every(x => x.p !== 'testo' || Number.isFinite(x.h)), JSON.stringify(campi));
});

test('blocchi, linee e superfici della libreria: nomi leggibili, campioni nella casella a ogni scala, niente voci per ciò che non si disegna', () => {
  const b = banchetto({ TextDecoder, TextEncoder }), fai = (nome, argomenti) => { const e = b.esegui(nome, argomenti); assert.equal(e.ok, true, nome + ': ' + e.errore); return e; };
  const b2 = { ...b, legenda: () => b.doc.oggetti.find(o => o.tipo === 'legenda') };
  fai('tracciato', { segno: 'siepe', punti: [[0, 0], [10, 0]] }); fai('tracciato', { segno: 'siepe', punti: [[0, 3], [5, 3]] }); fai('tracciato', { segno: 'strada', punti: [[0, 20], [30, 20]] });
  fai('superficie', { superficie: 'prato', punti: [[0, 5], [10, 5], [10, 10], [0, 10]] }); fai('superficie', { superficie: 'lastre', punti: [[20, 5], [30, 5], [30, 10], [20, 10]] });
  fai('tratteggio', { punti: [[40, 5], [50, 5], [50, 10]], motivo: 'mattoni' });
  fai('inserisci', { blocco: 'ALBERO-6', punto: [15, 8] }); fai('inserisci', { blocco: 'SEDIA', punto: [16, 1] }); fai('puntoquotato', { punto: [2, 2], quota: 101.5 });
  fai('legenda', { punto: [60, 30], conteggio: true, lunghezza: true });
  const tutte = voci(b2);
  assert.deepEqual(tutte.map(v => [v.chiave, v.descrizione, v.conteggio]), [['area:l1|mattoni|100', 'Tratteggio mattoni', 1], ['superficie:prato', 'Prato', 1], ['superficie:lastre', 'Pavimento in lastre', 1],
    ['tracciato:siepe', 'Siepe', 2], ['tracciato:strada', 'Strada', 1], ['blocco:SEDIA', 'Sedia', 1], ['blocco:ALBERO-6', 'Albero, chioma 6,00', 1], ['puntoquotato', 'Punto quotato', 1]]);
  assert.ok(testi(b2).includes('15,00 m'), 'la lunghezza delle siepi');
  const chiavi = () => voci(b2).map(v => v.chiave);
  for (const scala of [20, 50, 200, 100, 500, 1000, 2000, 5000]) {
    fai('scaladisegno', { scala: '1:' + scala });
    const l = b2.legenda(), mm = scala / 1000, prim = semplice(b.m('oggettoPrimitive')(b.doc, l)), dopo = l.pos[0] + 10 * mm;
    const fuori = prim.filter(x => !(x.p === 'testo' && x.pos[0] > dopo - 1e-9) && !(x.p === 'testo' && x.pos[0] === l.pos[0])).map(x => semplice(b.m('primIngombro')(x))).filter(r => r.x1 < l.pos[0] - 0.02 * mm || r.x2 > dopo + 0.02 * mm || r.y2 - r.y1 > 6.02 * mm);
    assert.deepEqual(fuori, [], '1:' + scala);
    // ogni voce ha un campione, e ogni voce è qualcosa che a questa scala si vede
    for (const v of b.m('legGruppi')(b.doc, l).flatMap(g => g.voci)) assert.ok(v.campione({ x1: 0, y1: 0, x2: 10 * mm, y2: 6 * mm }, b.doc).length, v.chiave + ' a 1:' + scala);
  }
  assert.equal(chiavi().includes('blocco:SEDIA'), false, 'a 1:5000 una sedia non si disegna');
  assert.equal(chiavi().includes('tracciato:siepe'), false);
});

test('la legenda di una finestra di tavola: ciò che si vede lì, con i segni della sua scala, da qualunque posto la si guardi', () => {
  const b = pianta(); b.fai('inserisci', { blocco: 'ALBERO-6', punto: [50, 2] }); b.fai('inserisci', { blocco: 'SEDIA', punto: [51, 8] });
  b.fai('tavola', { nome: 'Pianta', formato: 'A3' }); b.fai('finestratavola', { azione: 'nuova', tavola: 'Pianta' });
  const t = () => b.doc.tavole[0], cambia = finestre => b.lavoro.registro.esegui('prova', x => x.tavola.cambia(t().id, { finestre: t().finestre.map((f, i) => ({ ...f, ...finestre[i] })) }));
  assert.equal(t().finestre.length, 2);
  cambia([{ scala: 50, centro: [3, 2], largo: 200, alto: 150 }, { scala: 1000, centro: [50, 2], largo: 60, alto: 60 }]);
  b.fai('legenda', { punto: [100, 100], finestra: 'Pianta/1' });
  assert.deepEqual(semplice(b.legenda().da), { tavola: t().id, finestra: t().finestre[0].id });
  assert.deepEqual(voci(b).map(v => v.chiave), ['muro:l2|300', 'muro:l3|100', 'area:l1|linee|100', 'blocco:LAVABO', 'blocco:PRESA']);
  b.fai('legenda-imposta', { finestra: 'Pianta/2' });
  assert.deepEqual(voci(b).map(v => v.chiave), ['muro:l2|300', 'muro:l3|100', 'area:l1|linee|100', 'blocco:ALBERO-6'].filter(k => voci(b).some(v => v.chiave === k)));
  assert.ok(voci(b).some(v => v.chiave === 'blocco:ALBERO-6') && !voci(b).some(v => v.chiave === 'blocco:SEDIA'), 'a 1:1000 l\'albero è un segno, la sedia sparisce');
  // il campione è quello della finestra letta: sulla carta, dal Modello a 1:100, ha la misura che ha là
  const segno = (doc, k) => { const o = b.doc.oggetti.find(o => o.blocco === 'ALBERO-6'), r = b.m('oggettoIngombro')(doc, o); return (r.x2 - r.x1) / k; };
  const l = b.legenda(), voce = b.m('legGruppi')(b.doc, l).flatMap(g => g.voci).find(v => v.chiave === 'blocco:ALBERO-6'), visto = b.m('legGuarda')(b.doc, l).doc;
  const largo = b.m('legCampione')(voce.campione, { x1: 0, y1: 0, x2: 1, y2: 0.6 }, b.doc, visto).reduce((r, x) => b.m('rqUnisci')(r, b.m('primIngombro')(x)), b.m('rqVuoto')());
  assert.ok(Math.abs((largo.x2 - largo.x1) / 0.1 - segno(b.m('tavDocFinestra')(b.doc, t().finestre[1]), 1)) < 1e-6 * 1000, 'stessa misura sulla carta');
  // un lucido spento e un oggetto nascosto nella finestra letta spariscono dalla legenda; quelli della finestra che la mostra no
  b.fai('legenda-imposta', { finestra: 'Pianta/1' });
  b.fai('lucidifinestra', { azione: 'spegni', lucidi: 'IMPIANTI', finestra: t().finestre[0].id, tavola: 'Pianta' });
  assert.equal(voci(b).some(v => v.chiave === 'blocco:PRESA'), false);
  const altrove = { ...t().finestre[1], id: 'f9', spenti: ['l2', 'l3', 'l6'] };
  assert.deepEqual(semplice(b.m('legGruppi')(b.m('tavDocFinestra')(b.doc, altrove), b.legenda())).flatMap(g => g.voci).map(v => v.chiave), voci(b).map(v => v.chiave));
  // la legenda sta dentro la finestra che legge: nessun giro senza fine
  b.fai('sposta', { oggetti: [b.legenda().id], da: [100, 100], a: [4, 3] });
  assert.ok(b.m('tavOggettiVisibili')(b.doc, t(), t().finestre[0]).some(o => o.tipo === 'legenda'));
  // tutte le finestre della tavola; poi una finestra tolta lo dice; vuoto torna al disegno
  b.fai('legenda-imposta', { finestra: 'Pianta' });
  assert.equal(voci(b).some(v => v.chiave === 'blocco:ALBERO-6') && voci(b).some(v => v.chiave === 'blocco:LAVABO'), true);
  b.fai('legenda-imposta', { finestra: 'Pianta/2' }); b.fai('finestratavola', { azione: 'elimina', tavola: 'Pianta', finestra: '2' });
  assert.ok(testi(b).includes('La finestra da leggere non c\'è più'));
  b.fai('legenda-imposta', { finestra: '' });
  assert.equal(voci(b).some(v => v.chiave === 'blocco:SEDIA'), true);
  assert.match(b.esegui('legenda-imposta', { finestra: 'Pianta/7' }).errore, /non ha la finestra 7/);
  assert.match(b.esegui('legenda-imposta', { finestra: 'Boh/1' }).errore, /La tavola Boh non esiste/);
});
