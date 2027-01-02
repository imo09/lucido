// Prove a schermo dei CONTROLLI: CT apre il pannello, i gruppi, un clic che sceglie e inquadra, l'aggiornamento da solo, in chiaro e in scuro.
import test from 'node:test';
import assert from 'node:assert/strict';
import { pagina, riga, esegui, composta } from './banco.mjs';

const gruppi = p => p.$$eval('#pannello-controlli .ctl-testa button', b => b.map(x => x.textContent));
for (const tema of ['light', 'dark']) test('controlli a schermo, ' + tema, async () => {
  const { p, chiudi } = await pagina({ tema });
  assert.equal(await p.isVisible('#pannello-controlli'), false, 'finché non serve non c\'è');
  await esegui(p, 'muro', { punti: [[0, 0], [2.2, 0], [2.2, 2], [0, 2]], chiudi: true, spessore: 0.1, filo: 'sinistra' });
  await esegui(p, 'porta', { punto: [1.4, 0], larghezza: 0.8 });
  await esegui(p, 'inserisci', { blocco: 'VASCA-170X70', punto: [1.1, 2.1], angolo: 180 });
  await esegui(p, 'inserisci', { blocco: 'WC', punto: [0.5, 0], angolo: 0 });
  await riga(p, 'CT');
  assert.equal(await p.isVisible('#pannello-controlli'), true);
  assert.equal((await gruppi(p))[0], '1 errore');
  assert.match(await p.textContent('#ctl-esito-1'), /Vasca entra nel muro per 0,10 m/);
  await composta(p, 'pannello Controlli ' + tema);
  // un clic sceglie il pezzo e lo porta in vista
  await p.click('#ctl-esito-1');
  const scelti = await p.evaluate(() => W.selezione.elenco().map(id => docOggetto(W.doc, id).tipo)); assert.deepEqual(scelti, ['inserimento']);
  // corretto il difetto, il pannello si aggiorna da solo
  await esegui(p, 'sposta', { oggetti: await p.evaluate(() => W.selezione.elenco()), da: [0, 0], a: [0, -0.1] });
  assert.ok(!(await gruppi(p)).includes('1 errore'));
  const prima = (await gruppi(p)).join();
  await p.click('#ctl-accessibile'); assert.equal(await p.getAttribute('#ctl-accessibile', 'aria-pressed'), 'true'); assert.notEqual((await gruppi(p)).join(), prima);
  await p.click('#ctl-chiudi'); assert.equal(await p.isVisible('#pannello-controlli'), false);
  await chiudi();
});
