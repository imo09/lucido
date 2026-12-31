// Prove a schermo dell'EDILIZIA, parte seconda: muro curvo con i clic e con la sua maniglia, porta a due ante con l'opzione, pilastro, specchio
// dal pannello Proprietà, in chiaro e in scuro. I conti stanno in libreria-aperture.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { pagina, riga, stato, oggetti, schermoDi, clicDisegno, tinta, esegui, tela } from './banco.mjs';

const tondo = v => JSON.parse(JSON.stringify(v), (k, x) => typeof x === 'number' ? Math.round(x * 100) / 100 + 0 : x);
for (const tema of ['light', 'dark']) test('muro curvo, due ante, pilastro e proprietà con il mouse, tema ' + tema, async () => {
  const { p, chiudi } = await pagina({ tema });
  await riga(p, 'MU 0;0 6;0', ''); 
  // l'opzione Arco: un punto dell'arco, poi la fine
  await riga(p, 'MU 6;0', 'A'); assert.match((await stato(p)).invito, /Un punto dell'arco/);
  await riga(p, '3;3', '0;0', '');
  const curvo = tondo((await oggetti(p)).at(-1)); assert.deepEqual([curvo.tipo, curvo.da, curvo.a, curvo.arco], ['muro', [6, 0], [0, 0], 1]);
  await riga(p, 'Z E'); await tela(p);
  assert.equal(await tinta(p, [3, 2.85], ['ink-nero', 'tavolo']), 'ink-nero', 'la faccia interna sta sull\'arco');
  // porta a due ante: il clic è il centro del vano
  await riga(p, 'PO', 'A', 'Doppia', 'L', '1,20'); assert.match((await stato(p)).invito, /nel centro del vano \(larghezza 1,20\)/);
  await clicDisegno(p, [3, 3]); await clicDisegno(p, [3, 1]);
  const porta = (await oggetti(p)).at(-1); assert.deepEqual([porta.anta, Math.round(porta.larghezza * 100)], ['doppia', 120]); assert.ok(Math.abs(Math.abs(porta.pos[0] - 3) - 0.6) < 0.02);
  // la maniglia di mezzo cambia la curva e la porta resta nel muro
  await p.evaluate(id => W.selezione.solo([id]), curvo.id); await tela(p);
  const [x1, y1] = await schermoDi(p, [3, 3]), [x2, y2] = await schermoDi(p, [3, 2]);
  await p.mouse.move(x1, y1); await p.mouse.down(); await p.mouse.move((x1 + x2) / 2, (y1 + y2) / 2, { steps: 4 }); await p.mouse.move(x2, y2, { steps: 4 }); await p.mouse.up(); await tela(p);
  assert.ok(Math.abs((await oggetti(p)).find(o => o.id === curvo.id).arco - 2 / 3) < 0.03);
  assert.ok(await p.evaluate(id => { const o = docOggetto(W.doc, id), m = edilOspite(W.doc, o); return m.dentro && edilEstremi(o).every(q => Math.abs(edilLungo(m.muro, q)[1]) < 1e-6); }, porta.id));
  // pilastro dallo strumento
  await p.keyboard.press('Escape'); await riga(p, 'PIL'); await clicDisegno(p, [2, 1]); await p.keyboard.press('Escape');
  assert.equal((await oggetti(p)).at(-1).tipo, 'pilastro');
  // lo specchio di un blocco si vede e si cambia dalle Proprietà
  await esegui(p, 'inserisci', { blocco: 'LAVABO', punto: [4, 1] }); const blocco = (await oggetti(p)).at(-1).id;
  await p.evaluate(id => W.selezione.solo([id]), blocco); const pannello = () => p.evaluate(() => document.body.innerText);
  assert.match(await pannello(), /Specchio\s*no/i); await esegui(p, 'proprieta', { oggetti: [blocco], campo: 'specchio', valore: 'sì' }); assert.match(await pannello(), /Specchio\s*sì/i);
  await chiudi();
});
