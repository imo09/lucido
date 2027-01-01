// Prove a schermo delle LEGENDE, in un browser vero: la legenda messa con un clic, i colori dei campioni sulla tela, il pannello con le
// scelte e le correzioni, e la sua composizione in chiaro e in scuro.
import test from 'node:test';
import assert from 'node:assert/strict';
import { pagina, riga, stato, oggetti, clicDisegno, tinta, esegui, tela, composta, strumento, filaVoce } from './banco.mjs';

const legenda = async p => (await oggetti(p)).find(o => o.tipo === 'legenda');
const righe = p => p.evaluate(() => [...document.querySelectorAll('.leg-riga')].map(r => r.querySelector('.leg-nome').textContent + (r.dataset.nascosta === 'si' ? ' (nascosta)' : '')));
async function prepara(p) {
  await esegui(p, 'muro', { punti: [[0, 0], [5, 0], [5, 4], [0, 4]], chiudi: true });
  await esegui(p, 'tratteggio', { punti: [[1, 1], [2, 1], [2, 2], [1, 2]], motivo: 'pieno', lucido: 'REVISIONE' });
  await esegui(p, 'inserisci', { blocco: 'LAVABO', punto: [3, 1] });
  await esegui(p, 'inserisci', { blocco: 'PRESA', punto: [4, 1] });
  await esegui(p, 'zoom', { modo: 'finestra', da: [-1, -5], a: [14, 5] });
}

test('legenda a schermo: un clic la mette, i campioni hanno il colore vero, si aggiorna col disegno', async () => {
  const { p, chiudi } = await pagina();
  await prepara(p);
  await p.click(await strumento(p, 'legenda'));
  assert.match((await stato(p)).invito, /^LEGENDA {2}Angolo in alto a sinistra \[Elenca\/Titolo\/Colonne\/Conteggi\]:$/);
  await clicDisegno(p, [7, 4]);
  const o = await legenda(p);
  assert.deepEqual(o.pos.map(v => Math.round(v * 10) / 10), [7, 4]);
  assert.deepEqual(await righe(p), ['Muri', 'Revisione', 'Lavabo', 'Presa']);
  // il campione pieno è rosso come il lucido REVISIONE, anche se la legenda sta su TESTI
  await p.evaluate(() => W.selezione.svuota());
  await tela(p);
  const centro = await p.evaluate(id => { const x = oggettoPrimitive(W.doc, docOggetto(W.doc, id)).find(x => x.riempi === 'pieno'); return rqCentro(primIngombro(x)); }, o.id);
  assert.equal(await tinta(p, centro, ['ink-rosso', 'ink-grigio', 'tavolo']), 'ink-rosso');
  assert.equal(await p.isVisible('#pannello-legenda'), false, 'senza legenda selezionata il pannello non c\'è');
  await p.evaluate(id => W.selezione.solo([id]), o.id);
  await esegui(p, 'inserisci', { blocco: 'BIDET', punto: [2, 3] });
  assert.ok((await righe(p)).includes('Bidet'));
  await chiudi();
});

for (const tema of ['light', 'dark']) test('pannello Legenda, ' + tema + ': scelte e correzioni sono comandi, si annullano, e il pannello sta composto', async () => {
  const { p, chiudi } = await pagina({ tema });
  await prepara(p);
  await riga(p, 'LEG 7;4');
  assert.equal(await p.isVisible('#pannello-legenda'), true);
  await composta(p, 'pannello Legenda ' + tema);
  await p.click('#leg-voce-3');
  await p.fill('#leg-campo', 'Lavabo sospeso');
  await p.keyboard.press('Enter');
  await p.click('#leg-giu-3');
  await p.click('#leg-occhio-1');
  assert.deepEqual(await righe(p), ['Muri (nascosta)', 'Revisione', 'Presa', 'Lavabo sospeso']);
  await p.click('#leg-conteggio');
  await filaVoce(p, 'leg-fonti', '#leg-fonte-lucidi');
  let o = await legenda(p);
  assert.deepEqual([o.conteggio, o.fonti, o.correzioni], [true, ['muri', 'aree', 'tracciati', 'simboli', 'lucidi'], { 'blocco:LAVABO': { descrizione: 'Lavabo sospeso' }, 'muro:l2|300': { nascosta: true } }]);
  await p.click('#leg-da');
  await p.click('.menu button:has-text("IMPIANTI")');
  assert.deepEqual(await righe(p), ['Presa', 'Impianti']);
  await composta(p, 'pannello Legenda pieno ' + tema);
  for (let i = 0; i < 6; i++) await riga(p, 'U');
  o = await legenda(p);
  assert.deepEqual([o.conteggio, o.correzioni, o.da], [false, undefined, undefined]);
  // una voce a mano, dal più del pannello
  await p.click('#leg-aggiungi');
  await riga(p, 'Da demolire', 'Area', 'Pieno', 'giallo');
  assert.ok((await righe(p)).includes('Da demolire'));
  await chiudi();
});
