// Prove a schermo del CLIC DESTRO e delle icone della barra di stato (blocco C): passi e tipi di aggancio, menu sul disegno e
// sull'interfaccia, aggancio per un punto solo, la stessa strada da tastiera.
import test from 'node:test';
import assert from 'node:assert/strict';
import { pagina, riga, finche, composta, senzaAvvio, schermoDi, clicDisegno, esegui, stato, pausa, tela } from './banco.mjs';

const voci = p => p.evaluate(() => [...document.querySelectorAll('.menu > button')].map(b => b.querySelector('.cresce').textContent));
const voce = (p, testo) => p.locator('.menu > button', { hasText: testo }).first();
const destro = async (p, punto, o = {}) => { const [x, y] = await schermoDi(p, punto); await p.mouse.move(x - 3, y - 3); await p.mouse.move(x, y); await p.mouse.click(x, y, { button: 'right', ...o }); };
const chiusoMenu = p => p.evaluate(() => !document.querySelector('.menu'));

for (const tema of ['dark', 'light']) test('icone in basso, tema ' + tema + ': nome, stato, clic destro con passi e tipi che restano dopo la ricarica', async () => {
  const { p, chiudi } = await pagina({ tema });
  const icone = await p.evaluate(() => [...document.querySelectorAll('#stato .bs')].map(b => { const r = b.getBoundingClientRect(); return [b.getAttribute('aria-label'), b.textContent, !!b.querySelector('svg'), r.width >= 24 && r.height >= 24, !!b.title]; }));
  assert.deepEqual(icone, ['GRIGLIA', 'SNAP', 'ORTO', 'POLARE', 'AGGANCIO', 'PENNE'].map(n => [n, '', true, true, true]));
  await p.click('#stato-snap', { button: 'right' });
  assert.deepEqual(await voci(p), ['Snap', '1 cm', '5 cm (attuale)', '10 cm', '25 cm', '50 cm', '1,00 m', 'Altro passo']);
  await composta(p, 'menu dello snap');
  await voce(p, '25 cm').click();
  assert.match(await p.getAttribute('#stato-snap', 'title'), /multipli di 25 cm/);
  assert.equal(await p.getAttribute('#stato-snap', 'aria-pressed'), 'false', 'scegliere il passo non accende');
  // un passo scritto a mano, con il controllo
  await p.click('#stato-polare', { button: 'right' });
  await voce(p, 'Altro passo').click();
  await p.fill('#valore-campo', '500'); await p.click('#valore-ok');
  assert.match(await p.textContent('#valore-errore'), /da 1 a 180/);
  await composta(p, 'finestra del passo');
  await p.fill('#valore-campo', '12,5'); await p.click('#valore-ok');
  assert.match(await p.getAttribute('#stato-polare', 'title'), /multipli di 12,50 gradi/);
  await p.click('#stato-griglia', { button: 'right' }); await voce(p, '1,00 m').click();
  // i tipi di aggancio, uno per uno
  await p.click('#stato-aggancio', { button: 'right' });
  assert.equal(await p.getAttribute('.menu > button:nth-of-type(1)', 'aria-checked'), 'true');
  await composta(p, 'menu dell\'aggancio');
  await voce(p, 'Medio').click(); await voce(p, 'Prolungamento').click();   // il menu resta aperto: se ne scelgono quanti servono
  assert.equal(await chiusoMenu(p), false);
  await p.keyboard.press('Escape');
  await p.reload(); await senzaAvvio(p);
  assert.deepEqual(await p.evaluate(() => [passoDi('snap'), passoDi('polare'), passoDi('griglia'), aggAcceso('medio'), aggAcceso('prolungamento'), aggAcceso('parallela'), aggAcceso('estremo')]), [0.25, 12.5, 1, false, true, false, true]);
  assert.doesNotMatch(await p.getAttribute('#stato-aggancio', 'title'), /punti medi/);
  await p.click('#stato-aggancio', { button: 'right' }); await voce(p, 'Come in partenza').click();
  assert.deepEqual(await p.evaluate(() => [aggAcceso('medio'), aggAcceso('prolungamento')]), [true, false]);
  await chiudi();
});

test('SNAP e POLARE usano il passo scelto', async () => {
  const { p, chiudi } = await pagina();
  await p.evaluate(() => { passoImposta('snap', 0.5); passoImposta('polare', 30); statoCambia('snap', true); statoCambia('aggancio', false); });
  await riga(p, 'L'); await clicDisegno(p, [1.2, 1.3]);
  await p.evaluate(() => { statoCambia('snap', false); statoCambia('polare', true); });
  await clicDisegno(p, [1 + 4 * Math.cos(Math.PI / 6), 1.5 + 4 * Math.sin(Math.PI / 6) + 0.03]);
  const { da, a } = await p.evaluate(() => W.doc.oggetti.at(-1));
  assert.deepEqual(da, [1, 1.5]);
  assert.ok(Math.abs(Math.atan2(a[1] - da[1], a[0] - da[0]) * 180 / Math.PI - 30) < 1e-6);
  await chiudi();
});

test('clic destro sul disegno: menu a riposo, Invio durante un comando, oggetto scelto, lucidi, ultimo comando', async () => {
  const { p, chiudi } = await pagina();
  await esegui(p, 'linea', { punti: [[1, 1], [5, 1]], lucido: 'MURI' }); await esegui(p, 'linea', { punti: [[1, 3], [5, 3]], lucido: 'TESTI' });
  await destro(p, [8, 5]);
  assert.deepEqual(await voci(p), ['Seleziona tutto', 'Tutto il disegno', 'Zoom a finestra'], 'nel vuoto; incolla compare quando il comando c\'è');
  await composta(p, 'menu nel vuoto');
  await voce(p, 'Seleziona tutto').click();
  assert.equal(await p.evaluate(() => W.selezione.quanti()), 2);
  // su un oggetto non scelto: diventa la selezione
  await p.keyboard.press('Escape');
  await destro(p, [2, 1]);
  assert.deepEqual(await voci(p), ['Sposta', 'Copia', 'Ruota', 'Specchia', 'Scala', 'Cancella', 'Seleziona simili', 'Porta sul lucido', 'Isola i lucidi', 'Nascondi i lucidi', 'Proprietà']);
  assert.equal(await p.evaluate(() => W.selezione.quanti()), 1);
  await composta(p, 'menu su un oggetto');
  await voce(p, 'Porta sul lucido').click(); await voce(p, 'ARREDI').click();
  assert.deepEqual(await p.evaluate(() => W.doc.oggetti.map(o => docLucido(W.doc, o.lucido).nome)), ['ARREDI', 'TESTI']);
  await destro(p, [2, 1]); await voce(p, 'Isola i lucidi').click();
  assert.deepEqual(await p.evaluate(() => W.doc.lucidi.filter(l => l.visibile).map(l => l.nome)), ['ARREDI']);
  await p.keyboard.press('Escape');
  await destro(p, [8, 5]); await voce(p, 'Mostra i lucidi nascosti').click();
  assert.ok(await p.evaluate(() => W.doc.lucidi.every(l => l.visibile)));
  // Sposta parte guidato con la selezione; durante il comando il tasto destro è Invio, senza menu
  await destro(p, [2, 1]); await voce(p, 'Sposta').click();
  assert.equal((await stato(p)).comando, 'sposta');
  await p.keyboard.press('Escape'); await p.keyboard.press('Escape');
  await riga(p, 'L'); await clicDisegno(p, [7, 1]); await clicDisegno(p, [7, 2]); await destro(p, [8, 5]);
  assert.deepEqual([(await stato(p)).comando, await chiusoMenu(p)], ['', true]);
  await destro(p, [8, 5]);
  assert.equal((await voci(p))[0], 'Ripeti Linea');
  await voce(p, 'Ripeti Linea').click();
  assert.equal((await stato(p)).comando, 'linea');
  await chiudi();
});

test('Maiusc+tasto destro: un aggancio per un punto solo, anche con AGGANCIO spento', async () => {
  const { p, chiudi } = await pagina();
  await esegui(p, 'linea', { punti: [[2, 1], [6, 1]] });
  await p.evaluate(() => statoCambia('aggancio', false));
  await riga(p, 'L');
  await p.keyboard.down('Shift'); await destro(p, [8, 4]); await p.keyboard.up('Shift');
  assert.ok((await voci(p)).includes('Medio'));
  await composta(p, 'menu dell\'aggancio per un punto');
  await voce(p, 'Medio').click();
  assert.equal((await stato(p)).comando, 'linea', 'il comando continua');
  await clicDisegno(p, [4.04, 1.03]);
  await clicDisegno(p, [2.04, 1.53]);
  assert.deepEqual(await p.evaluate(() => W.doc.oggetti.at(-1).da), [4, 1], 'il punto chiesto è il medio');
  assert.notDeepEqual(await p.evaluate(() => W.doc.oggetti.at(-1).a), [2, 1]);
  await clicDisegno(p, [2.04, 1.03]);
  assert.notDeepEqual(await p.evaluate(() => W.doc.oggetti.at(-1).a), [2, 1], 'dal punto dopo l\'aggancio è di nuovo spento');
  // la stessa scelta dall'icona AGGANCIO
  await p.click('#stato-aggancio', { button: 'right' }); await voce(p, 'Per un punto solo').click(); await voce(p, 'Estremo').click();
  await clicDisegno(p, [6.04, 1.03]);
  assert.deepEqual(await p.evaluate(() => W.doc.oggetti.at(-1).a), [6, 1]);
  await chiudi();
});

test('prolungamento con il mouse: ci si ferma su un tratto, poi si prende la sua retta', async () => {
  const { p, chiudi } = await pagina();
  await esegui(p, 'linea', { punti: [[1, 1], [3, 1]] });
  await p.evaluate(() => aggImposta({ prolungamento: true }));
  await riga(p, 'L');
  const [x, y] = await schermoDi(p, [2.5, 1]);
  await p.mouse.move(x - 4, y); await p.mouse.move(x, y);
  await finche(p, () => AGG_RACCOLTA.presi.length === 1);
  await clicDisegno(p, [5, 1.04]);
  await clicDisegno(p, [5, 3]);
  const da = await p.evaluate(() => W.doc.oggetti.at(-1).da);
  assert.ok(Math.abs(da[1] - 1) < 1e-9 && Math.abs(da[0] - 5) < 0.05, JSON.stringify(da));
  await p.keyboard.press('Escape');
  await finche(p, () => AGG_RACCOLTA.presi.length === 0);
  await chiudi();
});

test('clic destro sull\'interfaccia: lucidi, pulsanti, pannelli, linguette, Libreria', async () => {
  const { p, chiudi } = await pagina();
  await esegui(p, 'linea', { punti: [[1, 1], [5, 1]], lucido: 'MURI' });
  const lucido = nome => p.locator('.lucido', { hasText: new RegExp('^' + nome + '$') }).or(p.locator('.lucido').filter({ has: p.locator('text="' + nome + '"') })).first();
  await lucido('MURI').click({ button: 'right' });
  assert.deepEqual(await voci(p), ['Rendi corrente', 'Isola', 'Blocca', 'Seleziona i suoi oggetti', 'Rinomina', 'Elimina']);
  await composta(p, 'menu di un lucido');
  await voce(p, 'Seleziona i suoi').click();
  assert.equal(await p.evaluate(() => W.selezione.quanti()), 1);
  await lucido('ARREDI').click({ button: 'right' }); await voce(p, 'Rinomina').click();
  await p.fill('#valore-campo', 'muri'); await p.keyboard.press('Enter');
  assert.match(await p.textContent('#valore-errore'), /già un lucido/);
  await p.fill('#valore-campo', 'MOBILI'); await p.keyboard.press('Enter');
  await finche(p, () => W.doc.lucidi.some(l => l.nome === 'MOBILI') && !document.querySelector('dialog'));
  await lucido('MOBILI').click({ button: 'right' }); await voce(p, 'Elimina').click();
  assert.ok(await p.evaluate(() => !W.doc.lucidi.some(l => l.nome === 'MOBILI')));
  // un pulsante si toglie e si rimette dal menu del suo gruppo
  await p.click('#strumento-arco', { button: 'right' });
  await composta(p, 'menu di un pulsante');
  assert.ok((await voci(p)).includes('Personalizza'));
  await voce(p, 'Togli').click();
  assert.equal(await p.locator('#strumento-arco').count(), 0);
  await p.click('#strumento-linea', { button: 'right' }); await voce(p, 'Aggiungi un pulsante').click(); await voce(p, 'Arco').click();
  assert.equal(await p.locator('[data-gruppo="disegna"] #strumento-arco').count(), 1);
  // un pannello cambia bordo
  await p.click('#pannello-proprieta h2', { button: 'right' });
  await voce(p, 'sinistra').click();
  assert.equal(await p.locator('#bordo-sinistra #pannello-proprieta').count(), 1);
  // linguette: solo ciò che TAVOLA sa fare
  await p.click('#linguette [role="tab"]', { button: 'right' });
  assert.deepEqual(await voci(p), ['Nuova tavola']);
  await voce(p, 'Nuova tavola').click();
  await p.locator('#linguette [role="tab"]').nth(1).click({ button: 'right' });
  const sue = await voci(p), azioni = await p.evaluate(() => COMANDI.tavola.parametri.azione.valori);
  assert.deepEqual([sue.includes('Elimina'), sue.includes('Duplica'), sue.includes('Rinomina')], [true, azioni.includes('duplica'), azioni.includes('cambia')]);
  await voce(p, 'Elimina').click();
  assert.equal(await p.evaluate(() => W.doc.tavole.length), 0);
  // Libreria
  await p.click('#strumento-libreria');
  await p.locator('.lib-voce[data-blocco]').first().click({ button: 'right' });
  assert.deepEqual(await voci(p), ['Inserisci']);
  await voce(p, 'Inserisci').click();
  assert.equal((await stato(p)).comando, 'inserisci');
  await chiudi();
});

test('da tastiera: Maiusc+F10 apre il menu dove sta il fuoco, le frecce scelgono, Esc torna indietro; nei campi resta il menu del browser', async () => {
  const { p, chiudi } = await pagina();
  await p.focus('#stato-snap'); await p.keyboard.press('Shift+F10');
  await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('Enter');
  assert.equal(await p.evaluate(() => passoDi('snap')), 0.1);
  assert.equal(await p.evaluate(() => document.activeElement.id), 'stato-snap', 'il fuoco torna sull\'icona');
  await p.keyboard.press('Shift+F10'); await p.keyboard.press('Escape');
  assert.deepEqual([await chiusoMenu(p), await p.evaluate(() => document.activeElement.id)], [true, 'stato-snap']);
  await p.focus('#strumento-linea'); await p.keyboard.press('Shift+F10');
  assert.equal((await voci(p))[0], 'Linea');
  await p.keyboard.press('Escape');
  await p.focus('#tela-sopra'); await p.keyboard.press('Shift+F10');
  assert.ok((await voci(p)).includes('Tutto il disegno'));
  await p.keyboard.press('Escape');
  const nativo = await p.evaluate(() => { const e = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 }); document.getElementById('comando').dispatchEvent(e); return !e.defaultPrevented; });
  assert.ok(nativo && await chiusoMenu(p));
  await chiudi();
});
