// Prove a schermo degli ARREDI: nella vista 3D ogni materia ha la sua tinta, un pezzo scelto prende l'accento, in Proprietà c'è l'altezza.
import test from 'node:test';
import assert from 'node:assert/strict';
import { pagina, esegui, composta } from './banco.mjs';

for (const tema of ['light', 'dark']) test('arredi in 3D, ' + tema, async () => {
  const { p, chiudi } = await pagina({ tema });
  await esegui(p, 'muro', { punti: [[0, 0], [4, 0], [4, 3], [0, 3]], chiudi: true, spessore: 0.1, filo: 'sinistra' });
  await esegui(p, 'inserisci', { blocco: 'DIVANO-2-POSTI', punto: [1.2, 0], angolo: 0 });
  await esegui(p, 'inserisci', { blocco: 'TAVOLO-TONDO', punto: [2.6, 1.9], angolo: 0 });
  await p.evaluate(() => trediApri());
  const pronto = await p.waitForFunction(() => TREDI.resa && TREDI.pezzi.length || !TREDI.aperta, null, { timeout: 15000 }).then(() => p.evaluate(() => TREDI.aperta));
  if (pronto) {   // senza scheda grafica la vista 3D non si apre, e lo dice un'altra prova
    const ruoli = await p.evaluate(() => [...new Set(TREDI.pezzi.flatMap(x => (x.userData.tratti || []).map(t => t.ruolo)))]);
    for (const r of ['tessuto', 'legno', 'muro']) assert.ok(ruoli.includes(r), r + ' in ' + ruoli);
    assert.equal(await p.evaluate(rr => rr.filter(r => !TREDI_TINTE[r]).join(), ruoli), '', 'ogni materia ha la sua tinta');
  }
  await p.evaluate(() => W.selezione.solo([W.doc.oggetti.find(o => o.blocco === 'DIVANO-2-POSTI').id]));
  assert.match(await p.textContent('#pannello-proprieta'), /Altezza\s*0,85 m/);
  await composta(p, 'arredi in 3D ' + tema);
  await chiudi();
});
test('tutte le materie delle forme hanno una tinta', async () => {
  const { p, chiudi } = await pagina({});
  const mancano = await p.evaluate(() => [...new Set(Object.keys(ARR_ALTEZZE).map(n => libBlocco(n)).filter(arrFormaDi).flatMap(b => arrDelBlocco(b, 50).map(x => x.materia)))].filter(x => !TREDI_TINTE[x]).join());
  assert.equal(mancano, ''); await chiudi();
});
