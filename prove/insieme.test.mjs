// Prove d'insieme senza browser: i moduli uniti lavorano sullo stesso disegno. Un disegno fatto con i comandi di più moduli (muri e
// porta, quota, tratteggio, un blocco della libreria) va in DXF e torna; il DXF scritto si collega come riferimento; gli strumenti
// per l'assistente nascono dal registro con i comandi di tutti i moduli; nessuna parola della riga di comando è di due comandi.
import test from 'node:test';
import assert from 'node:assert/strict';
import { banchetto, semplice } from './carica.mjs';

const conta = oggetti => oggetti.reduce((c, o) => { c[o.tipo] = (c[o.tipo] || 0) + 1; return c; }, {});
const tondo = v => JSON.parse(JSON.stringify(v, (k, x) => typeof x === 'number' ? Math.round(x * 1e6) / 1e6 : x));
function pianta() {
  const b = banchetto({ TextDecoder, TextEncoder });
  const fai = (nome, argomenti) => { const e = b.esegui(nome, argomenti); assert.equal(e.ok, true, nome + ': ' + e.errore); return e; };
  fai('muro', { punti: [[0, 0], [6, 0], [6, 4], [0, 4]], chiudi: true, spessore: 0.3, lucido: 'MURI' });
  fai('porta', { muro: b.doc.oggetti[0].id, distanza: 1.5, larghezza: 0.9, lato: [2, 1], lucido: 'APERTURE' });
  fai('quota', { da: [0, 0], a: [6, 0], linea: [3, -1], lucido: 'QUOTE' });
  fai('tratteggio', { punti: [[1, 1], [2, 1], [2, 2], [1, 2]] });
  fai('inserisci', { blocco: 'LETTO-MATRIMONIALE', punto: [4, 2.5] });
  return b;
}

test('andata e ritorno in DXF di un disegno con muri, porta, quota, tratteggio e un blocco della libreria', () => {
  const b = pianta(), m = b.m;
  assert.deepEqual(conta(b.doc.oggetti), { muro: 4, porta: 1, quota: 1, tratteggio: 1, inserimento: 1 });
  const scritto = m('dxfScrivi')(b.doc);
  assert.deepEqual(semplice(scritto.avvisi), [], 'tutto ciò che c\'è si scrive');
  const letto = m('dxfLeggi')(scritto.testo), doc = m('docControlla')({ ...letto.doc }), tipi = conta(doc.oggetti);
  assert.equal(semplice(letto.avvisi).some(a => /non lett/.test(a)), false, 'nulla resta fuori: ' + letto.avvisi.join(' '));
  // quota, tratteggio e blocco tornano oggetti dei loro tipi; muri e porta tornano come il loro disegno, linee e un arco
  assert.deepEqual([tipi.quota, tipi.tratteggio, tipi.inserimento, tipi.arco, tipi.muro, tipi.porta], [1, 1, 1, 1, undefined, undefined]);
  assert.ok(tipi.linea >= 10, 'le facce dei muri e l\'anta: ' + tipi.linea);
  const quota = doc.oggetti.find(o => o.tipo === 'quota'), tratteggio = doc.oggetti.find(o => o.tipo === 'tratteggio'), letto2 = doc.oggetti.find(o => o.tipo === 'inserimento');
  assert.deepEqual(tondo([quota.da, quota.a, quota.linea, quota.modo, m('docLucido')(doc, quota.lucido).nome]), [[0, 0], [6, 0], [3, -1], 'allineata', 'QUOTE']);
  assert.deepEqual(tondo([tratteggio.contorno, tratteggio.motivo, tratteggio.passo, tratteggio.angolo]), [[[1, 1], [2, 1], [2, 2], [1, 2]], 'linee', 0.1, 45]);
  assert.deepEqual(tondo([letto2.blocco, letto2.pos, letto2.angolo, letto2.scala, m('docLucido')(doc, letto2.lucido).nome]), ['LETTO-MATRIMONIALE', [4, 2.5], 0, 1, 'ARREDI']);
  assert.ok(doc.blocchi['LETTO-MATRIMONIALE'].oggetti.length > 2, 'il blocco viaggia con i suoi oggetti');
  assert.deepEqual(tondo(m('docIngombro')(doc)), tondo(m('docIngombro')(b.doc)), 'lo stesso ingombro, al milionesimo');
  // la quota riletta misura ancora 6,00 m: la resa è quella del modulo del disegno
  assert.ok(m('oggettoPrimitive')(doc, quota).some(x => x.p === 'testo' && x.testo === '6,00'));
});

test('un DXF scritto dall\'app si collega come riferimento: si vede, ci si aggancia, si unisce', async () => {
  const b = pianta(), m = b.m, dxf = m('dxfScrivi')(b.doc).testo;
  // un secondo disegno, vuoto, che collega il primo passando dallo strato dei formati, come fa la pagina con un file .dxf
  const letto = await m('formatoLeggi')('pianta.dxf', dxf), altro = m('lavoroNuovo')(m('docNuovo')('Impianti'));
  assert.equal(letto.formato, 'dxf');
  m('rifContenutoMetti')('a1', { genere: 'disegno', nome: 'pianta.dxf', doc: letto.doc, vivo: false });
  const messo = m('comandoEsegui')(altro, 'sottofondo', { allegato: 'a1', pos: [10, 0] });
  assert.equal(messo.ok, true, messo.errore);
  const s = altro.doc.sottofondi[0];
  assert.deepEqual([s.genere, s.nome, Math.round(s.larghezza * 100) / 100], ['disegno', 'pianta.dxf', 6.3]);
  // l'aggancio del modulo del disegno prende un punto del riferimento: è una fonte in più (aggFonte), con il suo tipo
  // (pos è dove finisce l'origine del disegno collegato: lo spigolo esterno del muro, che là sta in -0,15; -0,15, qui sta in 9,85; -0,15)
  const spigolo = [9.85, -0.15], preso = m('aggTrova')(altro.doc, [spigolo[0] + 0.02, spigolo[1] + 0.03], 0.1);
  assert.deepEqual([preso && preso.tipo, preso && preso.titolo, preso && preso.id], ['sottofondo', 'Sottofondo', null]);
  assert.ok(Math.hypot(preso.p[0] - spigolo[0], preso.p[1] - spigolo[1]) < 1e-6, 'lo spigolo del muro collegato: ' + preso.p);
  // unito, il riferimento diventa oggetti veri: la quota e il blocco restano dei loro tipi
  const unito = m('comandoEsegui')(altro, 'sottofondo-unisci', {});
  assert.equal(unito.ok, true, unito.errore);
  const tipi = conta(altro.doc.oggetti);
  assert.deepEqual([altro.doc.sottofondi.length, tipi.quota, tipi.inserimento, tipi.tratteggio], [0, 1, 1, 1]);
});

test('registro unito: nessuna parola di due comandi, strumenti per l\'assistente da tutti i moduli, nomi nei limiti del servizio', () => {
  const { m } = banchetto(), comandi = m('comandiElenco')();
  const parole = comandi.flatMap(c => [c.nome, c.sigla, ...(c.alias || [])].filter(Boolean).map(p => p.toUpperCase() + ' <- ' + c.nome)), viste = new Map(), doppie = [];
  for (const p of parole) { const [parola, di] = p.split(' <- '); if (viste.has(parola) && viste.get(parola) !== di) doppie.push(p); viste.set(parola, di); }
  assert.deepEqual(doppie, []);
  // le sigle dell'abitudine restano a chi le aspetta
  const sigla = s => m('comandoTrova')(s).nome;
  assert.deepEqual(['L', 'PL', 'C', 'A', 'REC', 'H', 'T', 'DIM', 'M', 'CO', 'RO', 'MI', 'SC', 'O', 'TR', 'EX', 'F', 'X', 'E', 'U', 'DI', 'AR', 'Z', 'LA', 'I', 'B', 'XREF', 'PR', 'CH', 'SE', 'FI', 'MU', 'PO', 'FIN'].map(sigla),
    ['linea', 'polilinea', 'cerchio', 'arco', 'rettangolo', 'tratteggio', 'testo', 'quota', 'sposta', 'copia', 'ruota', 'specchia', 'scala', 'offset', 'taglia', 'estendi', 'raccorda', 'esplodi', 'cancella', 'annulla', 'misura', 'area', 'zoom', 'lucido',
      'inserisci', 'blocco', 'sottofondo', 'proprieta', 'proprieta', 'seleziona', 'filtro', 'muro', 'porta', 'finestra']);
  const strumenti = m('assStrumenti')({ guarda() {}, sottofondo() {} }, false), nomi = strumenti.map(s => s.name);
  for (const atteso of ['disegna_linea', 'disegna_polilinea', 'annota_quota', 'modifica_sposta', 'modifica_proprieta', 'selezione_filtro', 'edilizia_muro', 'edilizia_porta', 'blocchi_inserisci', 'interroga_vani', 'interroga_misura',
    'sottofondi_sottofondo', 'sottofondi_sottofondo_scala', 'sottofondi_sottofondo_immagine', 'sottofondi_sottofondo_vettori', 'allegato_sotto', 'guarda', 'leggi_oggetti']) assert.ok(nomi.includes(atteso), atteso);
  assert.equal(new Set(nomi).size, nomi.length, 'nessun nome doppio');
  for (const s of strumenti) { assert.match(s.name, /^[a-zA-Z0-9_-]{1,64}$/, s.name); assert.ok(s.description.length > 20 && s.description.length < 2600, s.name + ': descrizione di ' + s.description.length + ' caratteri'); }
  // pesa ciò che il modello riceve sempre; i comandi a richiesta possono crescere
  const sempre = JSON.stringify(strumenti.filter(s => !s.defer_loading)).length;
  assert.ok(sempre < 32000, 'gli strumenti sempre presenti restano leggeri: ' + sempre);
  // aprire, salvare, esportare e stampare restano gesti di chi usa l'app; il comando che apre il pannello non è uno strumento
  assert.equal(nomi.some(n => /^file_/.test(n)), false);
  assert.equal(comandi.filter(c => c.assistente === false).every(c => !nomi.includes(m('comandoDescrizione')(c).strumento)), true);
});
