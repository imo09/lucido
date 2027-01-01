// Prove a schermo del CLIC DESTRO e delle icone della barra di stato (blocco C): passi e tipi di aggancio, menu sul disegno e
// sull'interfaccia, aggancio per un punto solo, la stessa strada da tastiera.
import test from 'node:test';
import assert from 'node:assert/strict';
import { pagina, riga, finche, composta, senzaAvvio, schermoDi, clicDisegno, esegui, stato, pausa, tela, strumento } from './banco.mjs';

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
  assert.deepEqual(await voci(p), ['Incolla', 'Seleziona tutto', 'Tutto il disegno', 'Zoom a finestra'], 'nel vuoto');
  assert.ok(await voce(p, 'Incolla').isDisabled(), 'incolla è spenta finché non si copia qualcosa');
  await composta(p, 'menu nel vuoto');
  await voce(p, 'Seleziona tutto').click();
  assert.equal(await p.evaluate(() => W.selezione.quanti()), 2);
  // su un oggetto non scelto: diventa la selezione
  await p.keyboard.press('Escape');
  await destro(p, [2, 1]);
  assert.deepEqual(await voci(p), ['Sposta', 'Copia', 'Ruota', 'Specchia', 'Scala', 'Cancella', 'Taglia negli appunti', 'Copia negli appunti', 'Incolla', 'Seleziona simili', 'Porta sul lucido', 'Isola i lucidi', 'Nascondi i lucidi', 'Proprietà']);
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
  await p.click(await strumento(p, 'arco'), { button: 'right' });
  await composta(p, 'menu di un pulsante');
  assert.ok((await voci(p)).includes('Personalizza'));
  await voce(p, 'Togli').click();
  assert.equal(await p.locator('#strumento-arco:not([data-altri])').count(), 0);
  await p.click('#strumento-linea', { button: 'right' }); await voce(p, 'Aggiungi un pulsante').click(); await voce(p, 'Arco').click();
  assert.equal(await p.locator('[data-gruppo="disegna"] #strumento-arco:not([data-altri])').count(), 1);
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
  assert.deepEqual([sue.some(v => /^Elimina /.test(v)), sue.includes('Duplica'), sue.includes('Rinomina')], [true, azioni.includes('duplica'), azioni.includes('cambia')]);
  await voce(p, 'Elimina').click();
  assert.equal(await p.evaluate(() => W.doc.tavole.length), 0);
  // Libreria
  await p.click('#azione-libreria');
  await p.locator('.lib-voce[data-blocco]').first().click({ button: 'right' });
  const conVarianti = await p.evaluate(() => { const v = libTutte().find(v => v.nome === 'LAVABO'); return libFratelli(v).length; }); assert.ok(conVarianti > 1);
  await p.keyboard.press('Escape');
  await p.click('#lib-voce-LAVABO', { button: 'right' });
  assert.deepEqual(await voci(p), ['Inserisci', 'Varianti', 'Metti fra i preferiti']);
  await composta(p, 'menu di un blocco');
  await voce(p, 'Metti fra i preferiti').click();
  assert.deepEqual(await p.evaluate(() => libMiei().preferiti), ['LAVABO']);
  await p.click('#lib-voce-LAVABO', { button: 'right' }); assert.ok((await voci(p)).includes('Togli dai preferiti'));
  await voce(p, 'Varianti').click(); assert.equal((await voci(p)).length, conVarianti);
  await p.keyboard.press('Escape'); await p.keyboard.press('Escape');
  await p.click('#lib-voce-LAVABO', { button: 'right' }); await voce(p, 'Inserisci').click();
  assert.equal((await stato(p)).comando, 'inserisci');
  await p.keyboard.press('Escape'); await p.keyboard.press('Escape');
  // un blocco del disegno cambia variante, o prende il posto di un altro della Libreria
  assert.ok((await esegui(p, 'inserisci', { blocco: 'LAVABO', punto: [4, 3] })).ok);
  await p.evaluate(() => W.selezione.solo([W.doc.oggetti.at(-1).id]));
  await p.mouse.move(...await schermoDi(p, [7, 6])); await p.focus('#tela-sopra'); await p.keyboard.press('Shift+F10');
  await voce(p, 'Cambia variante').click(); await p.locator('.menu > button:not([aria-checked="true"])').last().click();
  const nuovo = await p.evaluate(() => W.doc.oggetti.at(-1).blocco); assert.notEqual(nuovo, 'LAVABO');
  await p.evaluate(() => W.selezione.solo([W.doc.oggetti.at(-1).id]));
  await p.click('#lib-voce-LAVABO', { button: 'right' }); await voce(p, 'Al posto dei selezionati').click();
  assert.equal(await p.evaluate(() => W.doc.oggetti.at(-1).blocco), 'LAVABO');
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

// ---------- tavole: finestra, foglio, linguette, Tavolo ----------
const fatto = async (p, nome, argomenti) => { const e = await esegui(p, nome, argomenti); assert.ok(e.ok, nome + ': ' + JSON.stringify(e)); return e.esito; };
const suFoglio = (p, punto) => p.evaluate(q => { const r = document.getElementById('tela-sopra').getBoundingClientRect(), s = vistaSchermo(tavVistaFoglio(W), q); return [r.left + s[0], r.top + s[1]]; }, punto);
const destroFoglio = async (p, punto) => { const [x, y] = await suFoglio(p, punto); await p.mouse.click(x, y, { button: 'right' }); };
const fin = (p, i = 0) => p.evaluate(n => JSON.parse(JSON.stringify(W.doc.tavole[0].finestre[n])), i);
const scegli = async (p, ...testi) => { for (const t of testi) await voce(p, t).click(); };
async function conTavola() {
  const dati = await pagina(), { p } = dati;
  await fatto(p, 'rettangolo', { da: [0, 0], a: [10, 8] }); await fatto(p, 'linea', { punti: [[0, 0], [10, 8]], lucido: 'MURI' });
  await fatto(p, 'tavola', { nome: 'Pianta', formato: 'A3', scala: 100 });
  await p.click('#linguette [role="tab"]:has-text("Pianta")'); await tela(p);
  return dati;
}

test('clic destro su una finestra della tavola: scala, angolo, adatta, bordo, blocco, sottofondi, lucidi, oggetti nascosti, nome, duplica, elimina, entra', async () => {
  const { p, chiudi } = await conTavola();
  const f = await fin(p), dentro = [f.x + 30, f.y + 30], sopra = () => destroFoglio(p, dentro);
  await sopra();
  assert.equal(await p.evaluate(() => W.scelta), f.id, 'il clic destro la sceglie');
  assert.deepEqual(await voci(p), ['Entra nella finestra', 'Scala 1:100', 'Adatta al disegno', 'Ruota il disegno', 'Bordo', 'Inquadratura bloccata', 'Sottofondi', 'Lucidi in questa finestra', 'Rinomina', 'Duplica', 'Elimina']);
  await composta(p, 'menu di una finestra');
  await scegli(p, 'Scala 1:', '1:50'); assert.equal((await fin(p)).scala, 50);
  await sopra(); await scegli(p, 'Scala 1:50', 'Altra scala');
  await p.fill('#valore-campo', '0'); await p.click('#valore-ok'); assert.match(await p.textContent('#valore-errore'), /da 0,10/);
  await p.fill('#valore-campo', '75'); await p.click('#valore-ok'); assert.equal((await fin(p)).scala, 75);
  await sopra(); await scegli(p, 'Ruota il disegno', '90 gradi'); assert.equal((await fin(p)).angolo, 90);
  await sopra(); await scegli(p, 'Ruota il disegno', 'Altro angolo');
  await p.fill('#valore-campo', '12,5'); await p.click('#valore-ok'); assert.equal((await fin(p)).angolo, 12.5);
  await sopra(); await scegli(p, 'Adatta'); assert.notEqual((await fin(p)).scala, 75);
  // le spunte: il menu resta aperto; bloccata, l'inquadratura non si cambia
  await sopra(); await scegli(p, 'Bordo', 'Sottofondi', 'Inquadratura bloccata');
  let g = await fin(p);
  assert.deepEqual([g.bordo, g.sottofondi, g.bloccata], [!f.bordo, !f.sottofondi, true]);
  assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll('.menu > button')].filter(b => b.disabled || b.getAttribute('aria-disabled') === 'true').map(b => b.querySelector('.cresce').textContent.replace(/ 1:.*/, ''))), ['Scala', 'Adatta al disegno', 'Ruota il disegno']);
  await scegli(p, 'Inquadratura bloccata'); assert.equal((await fin(p)).bloccata, false);
  // un lucido solo qui: nel resto del disegno resta acceso
  await scegli(p, 'Lucidi in questa finestra', 'MURI');
  assert.deepEqual(await p.evaluate(() => { const l = W.doc.lucidi.find(l => l.nome === 'MURI'); return [W.doc.tavole[0].finestre[0].spenti.includes(l.id), l.visibile]; }), [true, true]);
  await p.keyboard.press('Escape'); await p.keyboard.press('Escape');
  await sopra(); await scegli(p, 'Lucidi in questa finestra', 'Accendi tutti'); assert.deepEqual((await fin(p)).spenti, []);
  if (!await chiusoMenu(p)) { await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); }
  // nascosti, nome, doppia, via
  await p.evaluate(() => faiComando('oggettifinestra', { azione: 'nascondi', oggetti: [W.doc.oggetti[0].id], finestra: W.scelta }, 'prova'));
  await sopra(); await scegli(p, 'Mostra gli oggetti nascosti'); assert.deepEqual((await fin(p)).nascosti, []);
  await sopra(); await scegli(p, 'Rinomina'); await p.fill('#valore-campo', 'Piano terra'); await p.click('#valore-ok'); assert.equal((await fin(p)).nome, 'Piano terra');
  await sopra(); await scegli(p, 'Duplica'); assert.equal(await p.evaluate(() => W.doc.tavole[0].finestre.length), 2);
  await p.evaluate(() => faiComando('annulla', {}, 'prova'));
  await sopra(); await scegli(p, 'Entra'); assert.equal(await p.evaluate(() => W.finestra), f.id);
  // dentro la finestra vale il menu del disegno, con due voci in più; fuori dalla finestra si torna al foglio
  await p.evaluate(() => { W.selezione.solo([W.doc.oggetti[0].id]); });
  await destroFoglio(p, dentro); await scegli(p, 'Nascondi in questa finestra'); assert.equal((await fin(p)).nascosti.length, 1);
  await destroFoglio(p, dentro); await scegli(p, 'Mostra gli oggetti nascosti qui'); assert.equal((await fin(p)).nascosti.length, 0);
  await destroFoglio(p, dentro); await scegli(p, 'Torna al foglio'); assert.equal(await p.evaluate(() => W.finestra), null);
  await sopra(); await scegli(p, 'Elimina'); assert.equal(await p.evaluate(() => W.doc.tavole[0].finestre.length), 0);
  await chiudi();
});

test('clic destro sul foglio: finestre, formato, cartiglio con dati e revisioni, stampa, Modello', async () => {
  const { p, chiudi } = await conTavola(), sopra = () => destroFoglio(p, [3, 150]), tavola = () => p.evaluate(() => JSON.parse(JSON.stringify(W.doc.tavole[0])));
  await sopra();
  assert.deepEqual(await voci(p), ['Nuova finestra', 'Disponi le finestre', 'Formato', 'Cartiglio', 'Dati del cartiglio', 'Aggiungi una revisione', 'Modifica il cartiglio', 'Salva il cartiglio con un nome', 'Rinomina', 'Duplica', 'Elimina Pianta', 'Stampa questa tavola', 'Tavolo', 'Vai al Modello']);
  await composta(p, 'menu del foglio');
  await scegli(p, 'Disponi le finestre'); const seconda = (await voci(p))[1]; await scegli(p, seconda);
  assert.ok((await tavola()).disposizione);
  await sopra(); await scegli(p, 'Formato', 'A2'); assert.equal((await tavola()).formato, 'A2');
  await sopra(); await scegli(p, 'Formato', 'Verticale'); assert.equal((await tavola()).orientamento, 'verticale');
  await p.evaluate(() => faiComando('annulla', {}, 'prova'));
  await sopra(); await scegli(p, 'Dati del cartiglio'); await finche(p, () => !!document.querySelector('dialog[open]')); await composta(p, 'dati del cartiglio');
  await p.keyboard.press('Escape'); await finche(p, () => !document.querySelector('dialog[open]'));
  await sopra(); await scegli(p, 'Aggiungi una revisione'); assert.equal((await stato(p)).comando, 'revisione'); await p.keyboard.press('Escape'); await p.keyboard.press('Escape');
  await sopra(); await scegli(p, 'Salva il cartiglio'); assert.equal((await stato(p)).comando, 'salvacartiglio'); await p.keyboard.press('Escape'); await p.keyboard.press('Escape');
  await sopra(); await scegli(p, 'Cartiglio', 'Nessuno'); assert.ok(!(await tavola()).cartiglio || (await tavola()).cartiglio === 'nessuno');
  await sopra(); await scegli(p, 'Nuova finestra');
  assert.equal((await stato(p)).comando, 'finestratavola'); await p.keyboard.press('Escape'); await p.keyboard.press('Escape');
  await sopra(); await scegli(p, 'Vai al Modello'); assert.equal(await p.evaluate(() => W.tavola), null);
  await p.click('#linguette [role="tab"]:has-text("Pianta")'); await tela(p);
  await p.evaluate(() => faiComando('tavola', { azione: 'cambia', cartiglio: tavCartigli(W.doc)[0].nome }, 'prova'));
  await sopra(); await scegli(p, 'Modifica il cartiglio');
  assert.match(await p.evaluate(() => location.hash), /^#cartiglio\//);
  await chiudi();
});

test('clic destro sulle linguette e sul Tavolo: apri, dati, rinomina, duplica, sposta, elimina, stampa', async () => {
  const { p, chiudi } = await conTavola();
  await fatto(p, 'tavola', { nome: 'Sezione', formato: 'A4' });
  const linguetta = nome => p.locator('#linguette [role="tab"]', { hasText: nome }), sopra = nome => linguetta(nome).click({ button: 'right' }), nomi = () => p.evaluate(() => W.doc.tavole.map(t => t.nome));
  await sopra('Sezione');
  assert.deepEqual(await voci(p), ['Apri', 'Dati del cartiglio', 'Rinomina', 'Duplica', 'Sposta a sinistra', 'Sposta a destra', 'Elimina Sezione', 'Nuova tavola', 'Stampa questa tavola', 'Tavolo']);
  await composta(p, 'menu di una linguetta');
  await scegli(p, 'Sposta a sinistra'); assert.deepEqual(await nomi(), ['Sezione', 'Pianta']);
  await sopra('Sezione'); await scegli(p, 'Sposta a destra'); assert.deepEqual(await nomi(), ['Pianta', 'Sezione']);
  await sopra('Sezione'); await scegli(p, 'Apri'); assert.equal(await p.evaluate(() => tavAperta(W).nome), 'Sezione');
  await sopra('Sezione'); await scegli(p, 'Rinomina');
  await p.fill('#valore-campo', 'pianta'); await p.click('#valore-ok'); assert.match(await p.textContent('#valore-errore'), /già una tavola/);
  await p.fill('#valore-campo', 'Prospetto'); await p.click('#valore-ok'); assert.deepEqual(await nomi(), ['Pianta', 'Prospetto']);
  await sopra('Prospetto'); await scegli(p, 'Duplica'); assert.equal((await nomi()).length, 3);
  // la stampa parte con quella tavola sola
  await p.evaluate(() => { stampaAvvia = (doc, scelte) => { window.stampate = scelte.tavoleScelte.map(t => t.nome); }; });
  await sopra('Pianta'); await scegli(p, 'Stampa questa tavola'); assert.deepEqual(await p.evaluate(() => window.stampate), ['Pianta']);
  await linguetta('Pianta').click({ button: 'right' }); await scegli(p, 'Tavolo');
  await p.locator('.tavolo-carta').nth(1).click({ button: 'right' });
  assert.equal((await voci(p))[0], 'Apri'); assert.ok(!(await voci(p)).includes('Tavolo'));
  await scegli(p, 'Elimina Prospetto'); assert.ok(!(await nomi()).includes('Prospetto'));
  await p.locator('#linguette [role="tab"]').first().click({ button: 'right' });
  assert.deepEqual(await voci(p), ['Nuova tavola'], 'sul Modello');
  await scegli(p, 'Nuova tavola'); assert.equal((await nomi()).length, 3);
  await chiudi();
});

test('clic destro su una maniglia, su una legenda, e gli appunti', async () => {
  const { p, chiudi } = await pagina();
  await p.evaluate(() => statoCambia('aggancio', false));
  await fatto(p, 'polilinea', { punti: [[1, 1], [5, 1], [5, 4]] });
  const spezzata = await p.evaluate(() => { const { id } = W.doc.oggetti[0]; W.selezione.solo([id]); return id; });
  await destro(p, [5, 1]);
  assert.ok((await voci(p)).includes('Togli questo vertice'));
  await scegli(p, 'Togli questo vertice');
  assert.equal(await p.evaluate(() => W.doc.oggetti[0].punti.length), 2);
  await p.evaluate(() => faiComando('annulla', {}, 'prova')); await p.evaluate(id => W.selezione.solo([id]), spezzata);
  await destro(p, [3, 1]); await scegli(p, 'Aggiungi un vertice'); await clicDisegno(p, [3, 2]);
  assert.equal(await p.evaluate(() => W.doc.oggetti[0].punti.length), 4);
  // appunti: copia l'oggetto, poi incolla sul vuoto
  await p.evaluate(id => W.selezione.solo([id]), spezzata);
  await destro(p, [5, 3]); assert.ok(!(await voci(p)).includes('Togli questo vertice'), 'lontano dai quadratini no');
  await scegli(p, 'Copia negli appunti'); await p.evaluate(() => W.selezione.svuota());
  await destro(p, [8, 5]); await scegli(p, 'Incolla'); assert.equal((await stato(p)).comando, 'incolla');
  await clicDisegno(p, [7, 5]); assert.equal(await p.evaluate(() => W.doc.oggetti.length), 2);
  await p.evaluate(id => W.selezione.solo([id]), spezzata);
  await destro(p, [5, 3]); await scegli(p, 'Taglia negli appunti'); assert.equal(await p.evaluate(() => W.doc.oggetti.length), 1);
  // una legenda scelta ha le sue voci
  const { creati: [legenda] } = await fatto(p, 'legenda', { punto: [2, 5] });
  await p.evaluate(id => W.selezione.solo([id]), legenda);
  await p.mouse.move(...await schermoDi(p, [8, 1])); await p.focus('#tela-sopra'); await p.keyboard.press('Shift+F10');
  const sue = await voci(p); assert.ok(['Aggiungi una voce', 'Correggi una voce', 'Imposta la legenda'].every(v => sue.includes(v)), sue.join());
  await composta(p, 'menu di una legenda');
  await scegli(p, 'Aggiungi una voce'); assert.equal((await stato(p)).comando, 'legenda-aggiungi');
  await chiudi();
});
