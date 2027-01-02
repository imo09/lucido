// Prova a schermo del LATO DA MURO: un clic lontano dal muro posa il wc contro la parete, il quadratino lo porta su un'altra, Libero lo stacca.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { pagina, riga, stato, oggetti, schermoDi, clicDisegno, tela, composta } from './banco.mjs';

const tondo = v => JSON.parse(JSON.stringify(v, (k, n) => (typeof n === 'number' ? Math.round(n * 1000) / 1000 + 0 : n)));
const scatto = (p, nome) => process.env.IMMAGINI && p.screenshot({ path: path.join(process.env.IMMAGINI, nome + '.png') });

for (const tema of ['light', 'dark']) test('wc: un clic in mezzo alla stanza, poi trascinato da una parete all\'altra, tema ' + tema, async () => {
  const { p, chiudi } = await pagina({ tema });
  await p.evaluate(() => comandoEsegui(W, 'muro', { punti: [[0, 0], [5, 0], [5, 4], [0, 4]], chiudi: true, spessore: 0.3, filo: 'sinistra' }));
  await riga(p, 'ZOOM E', 'I WC');
  const [x, y] = await schermoDi(p, [3.9, 1.7]), wc = async () => { const o = (await oggetti(p)).filter(x => x.tipo === 'inserimento').at(-1); return tondo([o.pos, o.angolo]); };
  await p.mouse.move(x - 8, y); await p.mouse.move(x, y); await tela(p);
  assert.deepEqual(tondo(await p.evaluate(() => W.sessione.anteprima(AREA.punto).map(o => [o.pos, o.angolo]))), [[[5, 1.7], 90]]);
  await composta(p, 'wc contro il muro, ' + tema); await scatto(p, 'parete-inserimento-' + tema);
  await p.mouse.click(x, y); assert.deepEqual(await wc(), [[5, 1.7], 90]);
  // il quadratino: preso sul muro a est, lasciato verso nord
  const id = (await oggetti(p)).at(-1).id, passi = (await stato(p)).passi.length; await p.evaluate(i => W.selezione.solo([i]), id);
  const [x1, y1] = await schermoDi(p, [5, 1.7]), [x2, y2] = await schermoDi(p, [2, 3.2]);
  await p.mouse.move(x1, y1); await p.mouse.down(); await p.mouse.move((x1 + x2) / 2, (y1 + y2) / 2, { steps: 4 }); await p.mouse.move(x2, y2, { steps: 4 }); await tela(p); await scatto(p, 'parete-maniglia-' + tema); await p.mouse.up();
  assert.deepEqual([await wc(), (await stato(p)).passi.length], [[[2, 4], 180], passi + 1]);
  // sposta, con Libero dai pulsanti delle opzioni
  await riga(p, 'M'); await clicDisegno(p, [2.5, 3.2]); await p.click('#opzioni button:has-text("Libero")'); await clicDisegno(p, [3, 1.9]);
  assert.deepEqual(await wc(), [[2.5, 2.7], 180]);
  await chiudi();
});
