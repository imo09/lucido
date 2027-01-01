// Prove a schermo dell'ABACO, in un browser vero: la tabella messa con un clic, il pannello con generi, colonne, codici e note, il file scaricato,
// e la sua composizione in chiaro e in scuro.
import test from 'node:test';
import assert from 'node:assert/strict';
import { pagina, riga, stato, oggetti, clicDisegno, esegui, tela, composta, scarico, tinta, strumento } from './banco.mjs';

const abaco = async p => (await oggetti(p)).find(o => o.tipo === 'abaco');
const righe = p => p.evaluate(() => [...document.querySelectorAll('#pannello-abaco .leg-riga')].map(r => r.querySelector('.leg-nome').textContent + ' ' + r.querySelector('.aba-quanti').textContent + (r.dataset.nascosta === 'si' ? ' (nascosta)' : '')));
async function prepara(p) {
  await esegui(p, 'muro', { punti: [[0, 0], [8, 0], [8, 5], [0, 5]], chiudi: true });
  for (const x of [1, 3, 5]) await esegui(p, 'porta', { punto: [x, 0], altezza: 2.1, larghezza: x === 5 ? 0.9 : 0.8 });
  await esegui(p, 'finestra', { punto: [4, 5], larghezza: 1.2, altezza: 1.4, davanzale: 0.9 });
  for (const [blocco, x] of [['LAVABO', 1], ['LETTO-MATRIMONIALE', 4], ['PRESA', 6]]) await esegui(p, 'inserisci', { blocco, punto: [x, 2] });
  await esegui(p, 'zoom', { modo: 'finestra', da: [-1, -12], a: [24, 6] });
}

for (const tema of ['light', 'dark']) test('abaco a schermo, ' + tema + ': un clic lo mette, il pannello è compatto, codici, note e colonne sono comandi che si annullano', async () => {
  const { p, chiudi } = await pagina({ tema });
  await prepara(p);
  await p.click(await strumento(p, 'abaco'));
  assert.match((await stato(p)).invito, /^ABACO {2}Angolo in alto a sinistra \[Elenca\/Titolo\]:$/);
  await clicDisegno(p, [10, 5]);
  assert.deepEqual((await abaco(p)).pos.map(v => Math.round(v)), [10, 5]);
  await tela(p);
  await composta(p, 'pannello Abaco ' + tema);
  // i generi su una riga, il più per gli altri; le righe stanno chiuse
  const generi = () => p.$$eval('.aba-generi .leg-scelta', b => b.filter(x => !x.hidden).map(x => x.textContent));
  const chiusi = await generi(); assert.ok(chiusi.length < 6 && chiusi[0] === 'Porte', chiusi.join());
  assert.deepEqual(await righe(p), []);
  await p.click('#aba-generi-piu');
  assert.deepEqual(await generi(), ['Porte', 'Finestre', 'Muri', 'Sanitari', 'Arredi', 'Elettrico']);
  await p.click('#aba-genere-elettrico'); await p.click('#aba-genere-muri');
  assert.deepEqual((await abaco(p)).generi, ['porte', 'finestre', 'pilastri', 'scale', 'sanitari', 'cucina', 'arredi', 'elettrico']);
  // codici a tutti con un pulsante, che poi non serve più
  assert.match(await p.textContent('#aba-ricava'), /^Dai un codice a 4 pezzi$/);
  await p.click('#aba-ricava');
  assert.equal(await p.$('#aba-ricava'), null);
  await p.click('#aba-righe');
  assert.deepEqual((await righe(p)).slice(0, 3), ['P01 Porta 2', 'P02 Porta 1', 'F01 Finestra 1']);
  await p.click('#aba-nota-1'); await p.fill('#aba-campo', 'REI 30'); await p.keyboard.press('Enter');
  await p.click('#aba-riga-2'); await p.fill('#aba-campo', 'Porta del bagno'); await p.keyboard.press('Enter');
  await p.click('#aba-occhio-3');
  assert.deepEqual((await righe(p)).slice(0, 3), ['P01 Porta 2', 'P02 Porta del bagno 1', 'F01 Finestra 1 (nascosta)']);
  await composta(p, 'pannello Abaco pieno ' + tema);
  await p.click('#aba-colonne'); await p.click('.menu button:has-text("Lucido")');
  await p.click('#aba-ordina'); await p.click('.menu button:has-text("Per misura")');
  let o = await abaco(p);
  assert.deepEqual([o.colonne, o.ordina, Object.values(o.correzioni)], [{ lucido: true }, 'misura', [{ note: 'REI 30' }, { descrizione: 'Porta del bagno' }, { nascosta: true }]]);
  const f = await scarico(p, () => p.click('#aba-esporta'));
  assert.match(f.nome, /- Abaco\.csv$/); assert.match(f.testo, /^\uFEFFGenere;Codice;/); assert.match(f.testo, /Porte;P01;;Porta;0,80;2,10;.*;REI 30\r\n/);
  for (let i = 0; i < 5; i++) await riga(p, 'U');
  o = await abaco(p); assert.deepEqual([o.colonne, o.ordina, o.correzioni], [undefined, 'codice', undefined]);
  // sulla tela la figura della porta ha il colore del suo lucido
  await p.evaluate(() => W.selezione.svuota()); await esegui(p, 'zoom', { modo: 'finestra', da: [10, 1], a: [16, 5] }); await tela(p);
  const punto = await p.evaluate(id => { const x = oggettoPrimitive(W.doc, docOggetto(W.doc, id)).find(x => x.colore === 'azzurro' && x.chiusa && !x.riempi); return pMedio(x.punti[0], x.punti[1]); }, o.id);
  assert.equal(await tinta(p, punto, ['ink-azzurro', 'ink-grigio', 'tavolo']), 'ink-azzurro');
  assert.equal(await p.isVisible('#pannello-abaco'), false);
  await chiudi();
});
