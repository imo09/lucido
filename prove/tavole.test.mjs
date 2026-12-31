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
  // la quota: 1,50 mm se non si dice altro
  b.esegui('quota', { da: [0, 0], a: [4, 0], linea: [2, -1] });
  uguale([ultimo(b).altezza, ultimo(b).altezzaCarta], [0.15, 1.5]);
  vicino(alto({ ...b.doc, scala: 20 }, ultimo(b)), 0.03);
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
