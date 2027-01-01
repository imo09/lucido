// Prove a schermo del MODELLO DELL'EDIFICIO: comandi guidati, pannello Edificio, zone sulla tela, descrizione incollata nella finestra EC, in chiaro e in scuro.
import test from 'node:test';
import assert from 'node:assert/strict';
import { pagina, riga, stato, oggetti, clicDisegno, esegui, tela, composta } from './banco.mjs';
import { nucleo } from './carica.mjs';

const piani = p => p.evaluate(() => JSON.parse(JSON.stringify(W.doc.piani || [])));
const righe = p => p.$$eval('#pannello-edificio .leg-riga', r => r.map(x => x.textContent));

for (const tema of ['light', 'dark']) test('edificio a schermo, ' + tema + ': solaio, piani, copia e tetto a mano; il pannello inquadra e cambia; tutto si annulla', async () => {
  const { p, chiudi } = await pagina({ tema });
  await esegui(p, 'muro', { punti: [[0, 0], [8, 0], [8, 6], [0, 6]], chiudi: true, spessore: 0.3, filo: 'destra' });
  await esegui(p, 'porta', { punto: [2, 0] }); await esegui(p, 'etichettavani', {});
  await esegui(p, 'zoom', { modo: 'finestra', da: [-3, -3], a: [24, 10] });
  assert.equal(await p.isVisible('#pannello-edificio'), false, 'senza piani il pannello non c\'è');
  await riga(p, 'SOL'); assert.match((await stato(p)).invito, /^SOLAIO {2}Un punto dentro la pianta \(spessore 0,30\) \[Punti\/Foro\/Spessore\]:$/);
  await clicDisegno(p, [4, 3]); assert.equal((await oggetti(p)).filter(o => o.tipo === 'solaio').length, 1);
  await riga(p, 'PI', '0', '3', ''); uguali((await piani(p)).map(x => [x.codice, x.altezza, x.zona]), [['PT', 3, null]]);
  await p.click('#mdl-copia');
  assert.deepEqual(await righe(p), ['P1 Piano primo+3,30', 'PT Piano terra0,00'], 'dall\'alto in basso');
  await riga(p, 'TET', 'D', '14;3'); const t = (await oggetti(p)).find(o => o.tipo === 'tetto'); assert.ok(t && t.timpani.length === 2);
  await tela(p); await composta(p, 'pannello Edificio ' + tema);
  // un clic sul nome inquadra il piano e mostra i suoi dati, che si cambiano lì
  await p.click('#mdl-piano-1'); await p.click('#mdl-quota-1'); await p.fill('#mdl-campo', '3,5'); await p.keyboard.press('Enter');
  assert.equal((await piani(p))[1].quota, 3.5); await composta(p, 'pannello Edificio aperto ' + tema);
  await p.click('#mdl-altezza-1'); await p.fill('#mdl-campo', 'boh'); await p.keyboard.press('Enter'); assert.equal((await piani(p))[1].altezza, 3);
  await p.click('#mdl-togli-1'); assert.equal((await piani(p)).length, 1);
  await riga(p, 'U'); assert.equal((await piani(p)).length, 2); await riga(p, 'U'); assert.equal((await piani(p))[1].quota, 3.3);
  await p.evaluate(() => W.selezione.svuota()); await chiudi();
});
const uguali = (a, b) => assert.deepEqual(JSON.parse(JSON.stringify(a.map(x => x.map(v => v === undefined ? null : v)))), b);

test('una descrizione incollata in EC diventa una proposta; con un errore la finestra dice il punto', async () => {
  const { p, chiudi } = await pagina({ tema: 'light' }), casa = JSON.parse(JSON.stringify(nucleo()('MDL_ESEMPIO')));
  await riga(p, 'EC'); await p.waitForSelector('dialog[open] textarea');
  const male = JSON.parse(JSON.stringify(casa)); male.piani[0].aperture[1].muro = 'nordd';
  await p.fill('dialog[open] textarea', JSON.stringify(male));
  await p.waitForSelector('#elc-errori li'); assert.match(await p.textContent('#elc-errori'), /^piani 1 \(Piano terra\), aperture 2, muro: "nordd" non si conosce/);
  await p.fill('dialog[open] textarea', JSON.stringify(casa)); await p.click('#elc-origine');
  await p.waitForFunction(() => W.registro.proposta && W.registro.proposta.doc.piani.length === 2);
  await chiudi();
});
