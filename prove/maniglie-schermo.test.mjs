// Prove a schermo delle maniglie, in un browser vero: trascinare con agganci e ORTO, scrivere una misura, vertici con Ctrl, rotazione di un
// blocco, muro con la sua porta, Esc, un solo passo di Annulla, convivenza con riquadri e selezione.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { pagina, riga, stato, oggetti, schermoDi, clicDisegno, trascinaDisegno, esegui, tela, composta } from './banco.mjs';

const tondo = v => JSON.parse(JSON.stringify(v, (k, n) => (typeof n === 'number' ? Math.round(n * 1000) / 1000 + 0 : n)));
const scatto = (p, nome) => process.env.IMMAGINI && p.screenshot({ path: path.join(process.env.IMMAGINI, nome + '.png') });
const di = async (p, tipo, n = 0) => tondo((await oggetti(p)).filter(o => o.tipo === tipo)[n]);
const scegli = (p, ...ids) => p.evaluate(e => W.selezione.solo(e), ids);
async function lascia(p, da, a, { tasto = null, scosta = [0, 0] } = {}) {   // trascina da un punto del disegno a un altro; scosta: pixel di errore all'arrivo
  const [x1, y1] = await schermoDi(p, da), [x2, y2] = await schermoDi(p, a);
  await p.mouse.move(x1 + 2, y1 - 2);
  if (tasto) await p.keyboard.down(tasto);
  await p.mouse.down(); await p.mouse.move((x1 + x2) / 2, (y1 + y2) / 2, { steps: 4 }); await p.mouse.move(x2 + scosta[0], y2 + scosta[1], { steps: 4 }); await tela(p);
  await p.mouse.up();
  if (tasto) await p.keyboard.up(tasto);
}

test('una linea: estremo trascinato e agganciato, medio che la sposta, misura scritta, ORTO, Esc', async () => {
  const { p, chiudi } = await pagina();
  await riga(p, 'L 1;1 4;1', '', 'L 6;0 6;3', '');
  const linea = await di(p, 'linea'), prima = (await stato(p)).passi.length;
  await clicDisegno(p, [2, 1]);
  await lascia(p, [4, 1], [6, 3], { scosta: [5, 4] });   // qualche pixel più in là: l'aggancio porta sull'estremo
  assert.deepEqual([(await di(p, 'linea')).a, (await stato(p)).passi.length, (await stato(p)).selezione, (await stato(p)).comando], [[6, 3], prima + 1, [linea.id], '']);
  await p.keyboard.press('Control+z');
  assert.deepEqual((await di(p, 'linea')).a, [4, 1]);
  // un clic la prende, la misura scritta la porta di 0,80 verso il cursore; intanto l'anteprima si vede
  const [x, y] = await schermoDi(p, [4, 1]);
  await p.mouse.move(x, y); await tela(p);
  assert.equal(await p.getAttribute('#lavoro', 'data-maniglia'), 'a');
  await p.mouse.click(x, y);
  assert.deepEqual([(await stato(p)).comando, (await stato(p)).invito], ['maniglia', 'MANIGLIA  Estremo, nuova posizione:']);
  await p.keyboard.press('F8');
  const [ox, oy] = await schermoDi(p, [5.2, 1.3]);
  await p.mouse.move(ox, oy); await tela(p);
  assert.ok(await p.evaluate(() => W.sessione.anteprima(AREA.punto).length) >= 2);
  await scatto(p, 'maniglia-linea');
  await p.keyboard.type('0,8'); await p.keyboard.press('Enter');
  assert.deepEqual((await di(p, 'linea')).a, [4.8, 1]);
  // il medio sposta tutto; ORTO tiene la direzione
  await lascia(p, [2.9, 1], [3.1, 2]);
  assert.deepEqual(tondo([(await di(p, 'linea')).da, (await di(p, 'linea')).a]), [[1, 2], [4.8, 2]]);
  await p.keyboard.press('F8');
  // Esc a metà trascinamento: nulla cambia, e il rilascio non fa altro
  const passi = (await stato(p)).passi.length, [ax, ay] = await schermoDi(p, [1, 2]);
  await p.mouse.move(ax, ay); await p.mouse.down(); await p.mouse.move(ax + 60, ay + 60, { steps: 5 });
  await p.keyboard.press('Escape'); await p.mouse.up();
  assert.deepEqual([(await di(p, 'linea')).da, (await stato(p)).passi.length, (await stato(p)).comando], [[1, 2], passi, '']);
  // lontano dai quadratini il trascinamento resta un riquadro di selezione
  await trascinaDisegno(p, [5.5, -0.3], [6.5, 3.3]);
  assert.equal((await stato(p)).selezione.length, 1);
  assert.notEqual((await stato(p)).selezione[0], linea.id);
  await composta(p, 'area di lavoro con le maniglie');
  await chiudi();
});

test('polilinea: Ctrl aggiunge e toglie un vertice; Lato sposta un lato', async () => {
  const { p, chiudi } = await pagina();
  await riga(p, 'REC 1;1 5;4');
  const { id } = await di(p, 'polilinea');
  await scegli(p, id);
  await lascia(p, [3, 4], [3, 5], { tasto: 'Control' });
  assert.deepEqual((await di(p, 'polilinea')).punti, [[1, 1], [5, 1], [5, 4], [3, 5], [1, 4]]);
  await clicDisegno(p, [3, 5], { modifiers: ['Control'] });
  assert.deepEqual([(await di(p, 'polilinea')).punti, (await stato(p)).comando], [[[1, 1], [5, 1], [5, 4], [1, 4]], '']);
  await clicDisegno(p, [5, 2.5]);
  await p.click('#opzioni button:has-text("Lato")');
  await riga(p, '@1;0');
  assert.deepEqual((await di(p, 'polilinea')).punti, [[1, 1], [6, 1], [6, 4], [1, 4]]);
  assert.deepEqual((await stato(p)).passi, ['Rettangolo', 'Maniglia', 'Maniglia', 'Maniglia']);
  await chiudi();
});

for (const tema of ['dark', 'light']) test(`muro con la porta, blocco che ruota, tema ${tema}`, async () => {
  const { p, chiudi } = await pagina({ tema });
  await riga(p, 'MU 0;0 6;0 6;4 0;4 C'); await riga(p, 'Z E');
  const muri = (await oggetti(p)).filter(o => o.tipo === 'muro');
  assert.equal((await esegui(p, 'porta', { muro: muri[0].id, distanza: 1, larghezza: 0.9, lato: [2, 1] })).ok, true);
  const passi = (await stato(p)).passi.length;
  await scegli(p, muri[0].id, muri[1].id, muri[3].id);   // il muro in basso e i due che lo toccano: l'angolo resta unito
  await lascia(p, [6, 0], [6, 1]);
  let ora = (await oggetti(p)).filter(o => o.tipo === 'muro');
  assert.deepEqual(tondo([ora[0].a, ora[1].da]), [[6, 1], [6, 1]]);
  const porta = await di(p, 'porta');
  assert.ok(Math.abs(porta.angolo - 9.462) < 0.01 || Math.abs(porta.angolo - 189.462) < 0.01, 'la porta gira con il muro: ' + porta.angolo);
  assert.equal((await stato(p)).passi.length, passi + 1);
  await p.keyboard.press('Control+z');
  assert.equal((await di(p, 'porta')).pos[1], 0);
  // un blocco: il tondino lo ruota, un clic e l'angolo scritto lo fissano
  assert.equal((await esegui(p, 'inserisci', { blocco: 'LETTO-MATRIMONIALE', punto: [3, 2] })).ok, true);
  const letto = await di(p, 'inserimento');
  await scegli(p, letto.id); await tela(p);
  const tondino = await p.evaluate(id => manDi(W.doc, docOggetto(W.doc, id), manMetri(W.vista, MAN_BRACCIO)).at(-1).p, letto.id);
  const [x, y] = await schermoDi(p, tondino);
  await p.mouse.move(x, y); await tela(p);
  assert.equal(await p.getAttribute('#lavoro', 'data-maniglia'), 'angolo');
  await scatto(p, 'maniglia-blocco-' + tema);
  await p.mouse.click(x, y);
  assert.equal((await stato(p)).richiesta, 'angolo');
  const [gx, gy] = await schermoDi(p, [4, 3.2]);
  await p.mouse.move(gx, gy); await tela(p); await scatto(p, 'maniglia-rotazione-' + tema);
  await riga(p, '90');
  assert.deepEqual([(await di(p, 'inserimento')).angolo, (await di(p, 'inserimento')).pos], [90, letto.pos]);
  // la Guida ha la voce, nel capitolo Selezione
  assert.equal(await p.evaluate(() => gdCapitoloDi('selezione-maniglie')), 'selezione');
  await chiudi();
});
