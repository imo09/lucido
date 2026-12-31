// Prove a schermo dell'AREA DI LAVORO, in un browser vero: tutta la catena, da un tasto o un clic fino al disegno salvato.
// Riga di comando, mouse, tavolozza, lucidi, selezione, proposte, vista, elenco dei disegni, file, salvataggio, lettura su tablet e telefono.
// Chi aggiunge un modulo prende a modello queste e usa gli aiuti di banco.mjs: pagina, riga, stato, oggetti, clicDisegno, trascinaDisegno, salvato, esegui.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pagina, riga, stato, oggetti, schermoDi, clicDisegno, tinta, trascinaDisegno, salvato, esegui, tela, finche, pausa, composta, scarico, avvisoIntero, svuotaAvvisi, finestraAperta, finestraChiusa, vai, apri, ruolo, rgb, NOME } from './banco.mjs';

const tondo = punti => punti.map(p => p.map(n => Math.round(n * 100) / 100));
const IMMAGINI = process.env.IMMAGINI;

test('una linea dalla riga di comando e una con il mouse, annulla, ricarica: il disegno si ritrova', async () => {
  const { p, chiudi } = await pagina();
  assert.deepEqual(await p.evaluate(() => [document.body.dataset.vista, document.body.dataset.modo, W.doc.nome, W.doc.oggetti.length]), ['lavoro', 'desktop', 'Disegno 1', 0]);
  await composta(p, 'area di lavoro vuota');
  // dalla riga di comando: lo stato del comando si legge a schermo a ogni passo
  await riga(p, 'L');
  assert.deepEqual((({ comando, richiesta, invito }) => [comando, richiesta, invito])(await stato(p)), ['linea', 'punto', 'LINEA  Primo punto:']);
  assert.equal(await p.getAttribute('#strumento-linea', 'aria-pressed'), 'true', 'lo strumento in uso è evidenziato');
  await riga(p, '0;0', '4,40;0');
  assert.equal((await stato(p)).invito, 'LINEA  Punto successivo [Indietro]:');
  assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll('#opzioni button')].map(b => b.textContent)), ['Indietro'], 'le opzioni sono anche pulsanti');
  await riga(p, '');
  let s = await stato(p);
  assert.deepEqual([s.comando, s.invito, s.oggetti, s.passi], ['', 'Comando:', 1, ['Linea']]);
  assert.deepEqual(tondo([(await oggetti(p))[0].da, (await oggetti(p))[0].a]), [[0, 0], [4.4, 0]]);
  // con il mouse: lo strumento dalla tavolozza, due clic, il tasto destro per finire
  await p.click('#strumento-linea');
  assert.deepEqual(await p.evaluate(() => [document.activeElement.id, document.getElementById('strumento-linea').getAttribute('aria-label'), document.getElementById('strumento-linea').dataset.comando]), ['comando', 'Linea (L)', 'linea']);
  await clicDisegno(p, [1, 1]);
  const [mx, my] = await schermoDi(p, [3, 2]);
  await p.mouse.move(mx, my);
  assert.equal((await stato(p)).coordinate, 'X 3,00  Y 2,00  m', 'coordinate vive, con la virgola');
  await p.mouse.click(mx, my);
  await p.mouse.click(mx + 40, my + 40, { button: 'right' });
  s = await stato(p);
  assert.deepEqual([s.comando, s.oggetti, s.passi], ['', 2, ['Linea', 'Linea']]);
  assert.deepEqual(tondo([(await oggetti(p))[1].da, (await oggetti(p))[1].a]), [[1, 1], [3, 2]]);
  await tela(p);
  // ciò che si è disegnato si vede davvero: il punto medio della linea ha l'inchiostro del lucido, un punto vuoto il colore del tavolo
  const ruoli = ['ink-nero', 'ink-azzurro', 'tavolo', 'proposta', 'rimozione'];
  assert.deepEqual([await tinta(p, [2.2, 0], ruoli), await tinta(p, [2.2, 0.5], ruoli)], ['ink-nero', 'tavolo']);
  if (IMMAGINI) await p.screenshot({ path: path.join(IMMAGINI, 'lavoro-1440-scuro.png') });
  // annulla: con Ctrl+Z e con il pulsante in barra; ripeti con Ctrl+Y
  await p.keyboard.press('Control+z');
  assert.equal((await stato(p)).oggetti, 1);
  await p.keyboard.press('Control+y');
  assert.equal((await stato(p)).oggetti, 2);
  await p.click('#azione-annulla');
  s = await stato(p);
  assert.deepEqual([s.oggetti, s.storia.at(-1), await p.isDisabled('#azione-ripeti')], [1, 'Annullato: Linea', false]);
  // salvataggio automatico con esito a schermo, poi ricarica
  await salvato(p);
  assert.match((await stato(p)).esito, /^Salvato alle \d\d:\d\d$/);
  await p.reload({ waitUntil: 'domcontentloaded' });
  await finche(p, () => document.body.dataset.pronta === '1');
  assert.deepEqual(await p.evaluate(() => [W.doc.nome, W.doc.oggetti.length, W.doc.oggetti[0].tipo, W.doc.oggetti[0].a, INDICE.length]), ['Disegno 1', 1, 'linea', [4.4, 0], 1]);
  await chiudi();
});

test('tastiera: le lettere vanno alla riga di comando, Spazio e Invio confermano e ripetono, Esc interrompe, F8 e F7 cambiano gli interruttori', async () => {
  const { p, chiudi } = await pagina();
  await p.click('#tela-sopra');
  await p.keyboard.type('c');
  assert.deepEqual(await p.evaluate(() => [document.activeElement.id, document.getElementById('comando').value]), ['comando', 'c']);
  await p.keyboard.press('Enter');
  await p.keyboard.type('2;2'); await p.keyboard.press('Enter'); await p.keyboard.type('0,5'); await p.keyboard.press('Space');   // Spazio a riga non vuota è uno spazio
  await p.keyboard.press('Enter');
  assert.deepEqual([(await stato(p)).oggetti, (await oggetti(p))[0].raggio], [1, 0.5]);
  await p.keyboard.press('Space');   // a riga vuota vale Invio: ripete l'ultimo comando
  assert.equal((await stato(p)).invito, 'CERCHIO  Centro:');
  await p.keyboard.press('Escape');
  assert.deepEqual([(await stato(p)).comando, (await stato(p)).storia.at(-1)], ['', 'Cerchio: interrotto']);
  await p.keyboard.type('xyz'); await p.keyboard.press('Enter');
  assert.equal((await stato(p)).storia.at(-1), 'Comando sconosciuto: xyz');
  await p.keyboard.press('ArrowUp');
  assert.equal(await p.inputValue('#comando'), 'xyz', 'la freccia su richiama le righe già scritte');
  await p.keyboard.press('Escape');
  assert.equal(await p.inputValue('#comando'), '');
  // interruttori: stato a schermo, nelle preferenze, e dopo una ricarica
  assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll('#stato .bs')].map(b => [b.getAttribute('aria-label'), b.getAttribute('aria-pressed')])), [['GRIGLIA', 'true'], ['SNAP', 'false'], ['ORTO', 'false'], ['POLARE', 'false'], ['AGGANCIO', 'true'], ['PENNE', 'false']]);
  await p.keyboard.press('F8'); await p.click('#stato-snap');
  assert.deepEqual(await p.evaluate(() => [statoAcceso('orto'), statoAcceso('snap'), document.getElementById('stato-orto').getAttribute('aria-pressed'), D.imp.stati]), [true, true, 'true', { orto: true, snap: true }]);
  // ORTO e SNAP si vedono nel punto: dal primo punto ci si muove in orizzontale, a passi di 5 cm
  await riga(p, 'L 0;0');
  await clicDisegno(p, [2.02, 0.31]);
  await p.keyboard.press('Enter');
  assert.deepEqual(tondo([(await oggetti(p))[1].a]), [[2, 0]]);
  await p.reload({ waitUntil: 'domcontentloaded' });
  await finche(p, () => document.body.dataset.pronta === '1');
  assert.deepEqual(await p.evaluate(() => [statoAcceso('orto'), statoAcceso('griglia')]), [true, true]);
  await chiudi();
});

test('lucidi: nuovo, corrente, colore, nascosto, bloccato; ogni gesto del pannello è un comando che si annulla', async () => {
  const { p, chiudi } = await pagina();
  const lucidi = () => p.evaluate(() => [...document.querySelectorAll('.lucido')].map(l => [l.dataset.lucido, l.dataset.corrente, l.dataset.visibile]));
  assert.deepEqual((await lucidi()).slice(0, 3), [['0', 'si', 'si'], ['MURI', 'no', 'si'], ['MURI-TRAMEZZI', 'no', 'si']]);
  await p.click('#lucido-nuovo');
  assert.equal((await stato(p)).invito, 'LUCIDO  Nome del nuovo lucido:');
  await p.keyboard.type('IMPIANTI-GAS'); await p.keyboard.press('Enter');
  assert.deepEqual([(await lucidi()).at(-1), (await stato(p)).storia.at(-1), await p.textContent('#stato-lucido')], [['IMPIANTI-GAS', 'si', 'si'], 'Lucido IMPIANTI-GAS creato, ora è il corrente', 'Lucido corrente IMPIANTI-GAS']);
  await p.click('.lucido[data-lucido="MURI"] .nome');
  assert.equal(await p.evaluate(() => docLucido(W.doc, W.doc.corrente).nome), 'MURI');
  await riga(p, 'L 0;0 4;0', '');
  const muri = await p.evaluate(() => docLucido(W.doc, 'MURI').id);
  assert.equal((await oggetti(p))[0].lucido, muri, 'si disegna sul lucido corrente');
  // colore: un menu con gli inchiostri; la linea cambia tinta a schermo
  await p.click(`#lucido-colore-${muri}`);
  assert.equal(await p.locator('.menu button').count(), await p.evaluate(() => INCHIOSTRI.length));
  await composta(p, 'menu degli inchiostri');
  await p.click('.menu button:has-text("azzurro")');
  await tela(p);
  assert.deepEqual([await p.evaluate(() => docLucido(W.doc, 'MURI').colore), await tinta(p, [2, 0], ['ink-nero', 'ink-azzurro', 'ink-rosso', 'tavolo'])], ['azzurro', 'ink-azzurro']);
  // bloccato: non si disegna e non si cancella, e l'app lo dice
  await p.click(`#lucido-bloccato-${muri}`);
  await riga(p, 'L 0;1 4;1');
  assert.deepEqual([(await stato(p)).oggetti, (await stato(p)).storia.at(-1)], [1, 'Il lucido MURI è bloccato']);
  await p.keyboard.press('Escape');
  // nascosto: non si vede e non si seleziona
  await p.click(`#lucido-bloccato-${muri}`); await p.click(`#lucido-visibile-${muri}`);
  await tela(p);
  await clicDisegno(p, [2, 0]);
  assert.deepEqual([(await stato(p)).selezione, (await lucidi())[1]], [[], ['MURI', 'si', 'no']]);
  assert.deepEqual((await stato(p)).passi, ['Lucido', 'Lucido', 'Linea', 'Lucido', 'Lucido', 'Lucido', 'Lucido']);
  await p.keyboard.press('Control+z');
  assert.equal((await lucidi())[1][2], 'si', 'anche nascondere un lucido si annulla');
  await chiudi();
});

test('selezione con un clic: proprietà a schermo, Maiusc aggiunge e toglie, Esc svuota, Canc cancella', async () => {
  const { p, chiudi } = await pagina();
  await riga(p, 'L 0;0 4;0', '', 'C 2;2 1');
  const [linea, cerchio] = (await oggetti(p)).map(o => o.id);
  const proprieta = () => p.evaluate(() => [...document.querySelectorAll('#pannello-proprieta .prop')].map(r => r.querySelector('dt').textContent + ': ' + r.querySelector('dd').textContent));
  assert.equal(await p.textContent('#pannello-proprieta .pannello-nota'), 'Nessun oggetto selezionato');
  await clicDisegno(p, [2, 0.03]);
  assert.deepEqual([(await stato(p)).selezione, await p.textContent('#pannello-proprieta .pannello-nota')], [[linea], 'Linea su 0, 4,00 m']);
  assert.deepEqual(await proprieta(), ['Id: ' + linea, 'Lucido: 0', 'Da: 0,00; 0,00', 'A: 4,00; 0,00', 'Lunghezza: 4,00 m', 'Angolo: 0,00°', 'Colore: da lucido (nero)', 'Tipo di linea: da lucido (continua)', 'Penna: da lucido (0,25 mm)']);
  await clicDisegno(p, [3, 2], { modifiers: ['Shift'] });
  assert.deepEqual([(await stato(p)).selezione, await p.textContent('#pannello-proprieta .pannello-nota'), await p.textContent('#stato-selezione')], [[linea, cerchio], '2 oggetti selezionati', '2 selezionati']);
  await clicDisegno(p, [2, 0], { modifiers: ['Shift'] });
  assert.deepEqual((await stato(p)).selezione, [cerchio]);
  await clicDisegno(p, [0.5, 3]);   // nel vuoto
  assert.deepEqual((await stato(p)).selezione, []);
  await clicDisegno(p, [3, 2]); await p.keyboard.press('Escape');
  assert.deepEqual((await stato(p)).selezione, []);
  await clicDisegno(p, [3, 2]); await p.keyboard.press('Delete');
  assert.deepEqual([(await stato(p)).oggetti, (await stato(p)).storia.at(-1), (await stato(p)).selezione], [1, '1 oggetto cancellato', []]);
  // CANCELLA senza selezione: la chiede, con i clic e Invio
  await riga(p, 'E');
  assert.match((await stato(p)).invito, /^CANCELLA  Seleziona gli oggetti da cancellare \(0 selezionati/);
  await clicDisegno(p, [1, 0]);
  assert.match((await stato(p)).invito, /\(1 selezionato, Invio/);
  await p.keyboard.press('Enter');
  assert.equal((await stato(p)).oggetti, 0);
  await composta(p, 'area di lavoro dopo i comandi');
  await chiudi();
});

test('proposta: evidenziata sul disegno, che resta com\'è; Accetta la porta dentro come un solo passo; Rifiuta la butta', async () => {
  const { p, chiudi } = await pagina({ tema: 'light' });
  await riga(p, 'L 0;0 4;0 4;3', '', 'C 1;1 0,5', 'Z', '');
  const [, , cerchio] = (await oggetti(p)).map(o => o.id);
  const proponi = () => p.evaluate(id => {
    const pr = propostaApri(W.registro, { titolo: 'Proposta dell\'assistente' });
    return [comandoEsegui(W, 'linea', { punti: [[2, 0], [2, 3]] }, { fonte: 'assistente', proposta: pr }).ok, comandoEsegui(W, 'cerchio', { centro: [3, 1], raggio: 0.5 }, { fonte: 'assistente', proposta: pr }).ok,
      comandoEsegui(W, 'cancella', { oggetti: [id] }, { fonte: 'assistente', proposta: pr }).ok];
  }, cerchio);
  const colore = punto => tinta(p, punto, ['ink-nero', 'tavolo', 'proposta', 'rimozione']);
  assert.deepEqual(await proponi(), [true, true, true]);
  await tela(p);
  assert.deepEqual([await p.textContent('#proposta-testo'), (await stato(p)).oggetti, (await stato(p)).passi.length, (await stato(p)).invito], ['Proposta dell\'assistente, 3 operazioni', 3, 2, 'Proposta in attesa, 3 operazioni. Invio accetta, Esc rifiuta:']);
  assert.deepEqual([await colore([1.5, 1]), await colore([3.5, 1])], ['rimozione', 'proposta'], 'ciò che toglie e ciò che aggiunge hanno i loro colori');
  assert.ok((await stato(p)).storia.some(r => r === 'Assistente: L 2,00;0,00 2,00;3,00'), 'i comandi dell\'assistente si leggono nella storia');
  await composta(p, 'proposta in attesa');
  if (IMMAGINI) await p.screenshot({ path: path.join(IMMAGINI, 'proposta-1440-chiaro.png') });
  // con la proposta in attesa non si disegna; guardare sì
  await riga(p, 'L');
  assert.deepEqual([(await stato(p)).comando, (await stato(p)).storia.at(-1), await p.isDisabled('#azione-annulla')], ['', 'C\'è una proposta in attesa: prima va accettata o rifiutata', true]);
  await riga(p, 'Z', '');
  // Rifiuta: nulla è cambiato
  await p.click('#proposta-rifiuta');
  assert.deepEqual([await p.isHidden('#proposta'), (await stato(p)).oggetti, (await stato(p)).passi.length], [true, 3, 2]);
  await avvisoIntero(p, 'Proposta rifiutata'); await svuotaAvvisi(p);
  // Accetta, con il pulsante: un solo passo; "Annulla" nell'avviso lo toglie tutto insieme
  await proponi();
  await p.click('#proposta-accetta');
  let s = await stato(p);
  assert.deepEqual([s.oggetti, s.passi, await p.isHidden('#proposta')], [4, ['Linea', 'Cerchio', 'Proposta dell\'assistente'], true]);
  assert.equal((await oggetti(p)).some(o => o.id === cerchio), false);
  await avvisoIntero(p, 'Proposta accettata: un solo passo');
  await p.click('.avviso.con-azione button');
  s = await stato(p);
  assert.deepEqual([s.oggetti, s.passi, (await oggetti(p)).some(o => o.id === cerchio)], [3, ['Linea', 'Cerchio'], true]);
  await svuotaAvvisi(p);
  // dalla tastiera: Invio accetta, Esc rifiuta
  await proponi(); await p.focus('#comando'); await p.keyboard.press('Enter');
  assert.equal((await stato(p)).passi.length, 3);
  await p.keyboard.press('Control+z');
  await proponi(); await p.keyboard.press('Escape');
  assert.deepEqual([(await stato(p)).passi.length, await p.isHidden('#proposta')], [2, true]);
  await chiudi();
});

test('vista: la rotella ingrandisce sul punto sotto il cursore, tasto centrale e Spazio trascinano, Zoom mostra tutto; nessuno è un passo', async () => {
  const { p, chiudi } = await pagina();
  await riga(p, 'L 0;0 10;0 10;6', '');
  const vista = () => p.evaluate(() => ({ ...W.vista })), mondo = (x, y) => p.evaluate(([x, y]) => { const r = document.getElementById('tela-sopra').getBoundingClientRect(); return vistaMondo(W.vista, [x - r.left, y - r.top]); }, [x, y]);
  const prima = await vista(), [x, y] = await schermoDi(p, [3, 2]);
  await p.mouse.move(x, y);
  await p.mouse.wheel(0, -300);
  const dopo = await vista();
  assert.ok(dopo.zoom > prima.zoom * 1.4, 'ingrandito');
  assert.deepEqual(tondo([await mondo(x, y)]), [[3, 2]], 'il punto sotto il cursore resta fermo');
  await p.mouse.down({ button: 'middle' }); await p.mouse.move(x + 50, y + 30, { steps: 3 }); await p.mouse.up({ button: 'middle' });
  assert.deepEqual(tondo([await mondo(x + 50, y + 30)]), [[3, 2]], 'il disegno segue il mouse');
  await p.keyboard.down('Space'); await p.mouse.down(); await p.mouse.move(x, y, { steps: 3 }); await p.mouse.up(); await p.keyboard.up('Space');
  assert.deepEqual(tondo([await mondo(x, y)]), [[3, 2]], 'con Spazio premuto il tasto sinistro trascina');
  assert.deepEqual([(await stato(p)).oggetti, (await stato(p)).comando, (await stato(p)).selezione], [2, '', []], 'e non disegna, non seleziona, non ripete comandi');
  await p.click('#menu-vista'); await p.click('.menu button:has-text("Tutto il disegno")');
  const tutto = await vista();
  assert.deepEqual([Math.round(tutto.cx * 100) / 100, Math.round(tutto.cy * 100) / 100], [5, 3]);
  await riga(p, 'Z 0;0 2;1');
  assert.deepEqual(tondo([[(await vista()).cx, (await vista()).cy]]), [[1, 0.5]]);
  assert.deepEqual((await stato(p)).passi, ['Linea']);
  await chiudi();
});

test('disegni: nuovo, elenco, rinomina, passa dall\'uno all\'altro, elimina con Annulla; ognuno con il suo contenuto', async () => {
  const { p, chiudi } = await pagina();
  await riga(p, 'C 0;0 1'); await salvato(p);
  await p.click('#menu-file');
  await composta(p, 'menu File');
  await p.click('.menu button:has-text("Nuovo disegno")');
  await finche(p, () => W.doc.nome === 'Disegno 2' && INDICE.length === 2);
  assert.equal((await stato(p)).oggetti, 0);
  await riga(p, 'L 0;0 1;1', ''); await salvato(p);
  await p.click('#menu-file'); await p.click('.menu button:has-text("Rinomina")');
  await finestraAperta(p);
  await composta(p, 'finestra Rinomina');
  await p.fill('#nome-disegno', ''); await p.click('#salva-nome');
  assert.equal(await p.textContent('#errore-nome'), 'Manca il nome.');
  await p.fill('#nome-disegno', 'Palazzina B'); await p.click('#salva-nome');
  await finestraChiusa(p);
  await finche(p, () => document.getElementById('disegno-nome').textContent === 'Palazzina B' && INDICE.some(v => v.nome === 'Palazzina B'));
  assert.deepEqual([(await stato(p)).passi.at(-1), await p.title()], ['Rinomina', 'Palazzina B - ' + NOME]);
  await svuotaAvvisi(p);
  // l'elenco
  await p.click('#menu-file'); await p.click('.menu button:has-text("Disegni")');
  await finche(p, () => location.hash === '#disegni' && document.querySelector('.disegni'));
  assert.deepEqual(await p.evaluate(() => [document.getElementById('titolo').textContent, [...document.querySelectorAll('.disegni .apri')].map(b => [b.querySelector('b').textContent, b.querySelector('span').textContent.replace(/\d\d\/\d\d\/\d{4}, \d\d:\d\d/, 'quando')])]),
    ['Disegni', [['Palazzina B', '1 oggetto, quando, aperto'], ['Disegno 1', '1 oggetto, quando']]]);
  await composta(p, 'elenco dei disegni');
  const primo = await p.evaluate(() => INDICE.find(v => v.nome === 'Disegno 1').id);
  await p.click('#apri-' + primo);
  await finche(p, () => location.hash === '' && W.doc.nome === 'Disegno 1' && document.body.dataset.vista === 'lavoro');
  assert.deepEqual((await oggetti(p)).map(o => o.tipo), ['cerchio']);
  // elimina quello aperto: si passa all'altro; Annulla lo rimette
  await vai(p, 'disegni');
  await p.click('#elimina-' + primo);
  await avvisoIntero(p, 'Eliminato: Disegno 1');
  assert.deepEqual(await p.evaluate(() => [INDICE.map(v => v.nome), W.doc.nome]), [['Palazzina B'], 'Palazzina B']);
  await p.click('.avviso.con-azione button');
  await finche(p, () => INDICE.length === 2);
  await p.click('#apri-' + primo);
  await finche(p, () => location.hash === '' && W.doc.nome === 'Disegno 1');
  assert.equal((await stato(p)).oggetti, 1);
  await chiudi();
});

test('file: il disegno si scarica nel formato proprio e si riapre da un file, in copia se c\'è già', async () => {
  const { p, chiudi } = await pagina();
  await riga(p, 'L 0;0 4,40;0', '', 'C 2;2 0,5'); await salvato(p);
  await p.click('#menu-file');
  const file = await scarico(p, () => p.click('.menu button:has-text("Scarica il disegno")'));
  const dentro = JSON.parse(file.testo);
  assert.deepEqual([file.nome, dentro.formato, dentro.versione, dentro.nome, dentro.oggetti.length, dentro.unita], ['Disegno 1.lucido', 'lucido', 1, 'Disegno 1', 2, 'm']);
  await svuotaAvvisi(p);
  const apriFile = async (nome, testo) => { await p.click('#menu-file'); const [scelta] = await Promise.all([p.waitForEvent('filechooser'), p.click('.menu button:has-text("Apri un file")')]); await scelta.setFiles({ name: nome, mimeType: 'application/json', buffer: Buffer.from(testo) }); };
  await apriFile('Disegno 1.lucido', file.testo);
  await avvisoIntero(p, 'Aperto come copia: Disegno 1');
  assert.deepEqual(await p.evaluate(() => [INDICE.length, new Set(INDICE.map(v => v.id)).size, W.doc.oggetti.length]), [2, 2, 2], 'il disegno che c\'era non è stato sostituito');
  await svuotaAvvisi(p);
  await apriFile('villa.lucido', JSON.stringify({ ...dentro, id: 'dnuovo', nome: 'Villa' }));
  await avvisoIntero(p, 'Aperto: Villa');
  assert.equal(await p.evaluate(() => W.doc.id), 'dnuovo');
  await svuotaAvvisi(p);
  for (const [nome, testo, motivo] of [['rotto.lucido', '{"ogg', 'Questo file non si legge'], ['pianta.xyz', 'AC1032', 'Formato non riconosciuto: pianta.xyz'], ['nuovo.lucido', JSON.stringify({ ...dentro, versione: 99 }), 'Disegno più nuovo: aggiorna l\'app']]) {
    await apriFile(nome, testo);
    await avvisoIntero(p, motivo);
    assert.equal(await p.evaluate(() => INDICE.length), 3);
    await svuotaAvvisi(p);
  }
  await chiudi();
});

test('salvataggio del disegno che non riesce: lo dice, propone la copia, non perde nulla; un disegno che non si legge resta com\'è', async () => {
  const { p, chiudi } = await pagina();
  await riga(p, 'C 0;0 1'); await salvato(p);
  const id = await p.evaluate(() => W.doc.id);
  // l'archivio smette di scrivere
  await p.evaluate(() => { const vero = depositoIDB(); magazzinoUsa({ leggi: vero.leggi, tutti: vero.tutti, scrivi: async () => { throw new Error('pieno'); } }); });
  await riga(p, 'C 0;0 2');
  await finche(p, () => document.querySelector('#striscia p'));
  assert.deepEqual(await p.evaluate(() => [document.querySelector('#striscia p').textContent, [...document.querySelectorAll('#striscia .azioni .btn')].map(b => b.textContent), document.getElementById('disegno-esito').textContent]), ['Non salvato: esporta una copia.', ['Esporta', 'Riprova'], 'Non salvato']);
  await composta(p, 'striscia del salvataggio');
  const copia = await scarico(p, () => p.click('#striscia .azioni .btn >> nth=0'));
  assert.equal(JSON.parse(copia.testo).disegni[0].oggetti.length, 2, 'nella copia c\'è anche ciò che non si è salvato');
  await p.click('#striscia .azioni .btn >> nth=1');
  await avvisoIntero(p, 'Il salvataggio non riesce ancora');
  await p.evaluate(() => magazzinoUsa(depositoIDB()));
  await p.click('#striscia .azioni .btn >> nth=1');
  await avvisoIntero(p, 'Salvato');
  await finche(p, () => !document.querySelector('#striscia p') && /^Salvato/.test(document.getElementById('disegno-esito').textContent));
  // il testo del disegno si rovina nell'archivio: alla riapertura non viene né aperto né sovrascritto
  const rotto = '{"formato":"lucido","oggetti":[{"id":"o1","tip';
  await p.evaluate(([id, rotto]) => depositoIDB().scrivi([['disegni', id, rotto]]), [id, rotto]);
  await p.reload({ waitUntil: 'domcontentloaded' });
  await finche(p, () => document.body.dataset.pronta === '1');
  await avvisoIntero(p, 'Un disegno non si legge: è in Disegni');
  assert.deepEqual(await p.evaluate(() => [W.doc.nome, W.doc.id !== INDICE.find(v => v.nome === 'Disegno 1').id, INDICE.length]), ['Disegno 2', true, 2]);
  await riga(p, 'L 0;0 1;0', ''); await salvato(p);
  assert.equal(await p.evaluate(id => depositoIDB().leggi('disegni', id), id), rotto, 'l\'originale è ancora lì, intatto');
  await vai(p, 'disegni');
  assert.equal(await p.textContent(`#apri-${id} span`), 'Non si legge: scaricalo o eliminalo');
  assert.equal((await scarico(p, () => p.click('#scarica-' + id))).testo, rotto);
  await p.click('#apri-' + id);
  await avvisoIntero(p, 'Questo disegno non si legge: è rimasto com\'è');
  await composta(p, 'elenco con un disegno che non si legge');
  await chiudi();
});

test('due schede sullo stesso disegno: ciò che una salva arriva all\'altra; con modifiche in sospeso si sceglie, senza sovrascrivere in silenzio', async () => {
  const { p, contesto, chiudi } = await pagina();
  const q = await contesto.newPage();
  await apri(q);
  await riga(p, 'C 0;0 1'); await salvato(p);
  await finche(q, () => W.doc.oggetti.length === 1);
  // la seconda scheda ha una modifica in sospeso quando la prima salva
  await q.evaluate(() => { clearTimeout(orologioDisegno); W.registro.esegui('Sua', t => t.aggiungi({ tipo: 'linea', da: [0, 0], a: [9, 9] })); clearTimeout(orologioDisegno); });
  await riga(p, 'C 0;0 2'); await salvato(p);
  await finche(q, () => document.querySelector('#striscia p'));
  assert.deepEqual(await q.evaluate(() => [document.querySelector('#striscia p').textContent, [...document.querySelectorAll('#striscia .azioni .btn')].map(b => b.textContent), W.doc.oggetti.length]), ['Disegno cambiato in un\'altra scheda.', ['Tieni questo', 'Prendi l\'altro'], 2]);
  await pausa(1200);
  assert.equal(await p.evaluate(() => W.doc.oggetti.length), 2, 'nel frattempo la seconda non ha scritto nulla');
  await q.click('#striscia .azioni .btn >> nth=1');
  await finche(q, () => !document.querySelector('#striscia p') && W.doc.oggetti.length === 2 && W.doc.oggetti.every(o => o.tipo === 'cerchio'));
  await q.close();
  await chiudi();
});

test('tavole: il più crea una tavola, la linguetta ne mostra il foglio sul disegno', async () => {
  const { p, chiudi } = await pagina();
  await riga(p, 'L 0;0 10;0 10;6', '');
  assert.equal(await p.textContent('#etichetta-vista'), 'Modello, scala 1:100');
  await p.click('#tavola-nuova');
  assert.deepEqual(await p.evaluate(() => [[...document.querySelectorAll('#linguette [role="tab"]')].map(b => [b.textContent, b.getAttribute('aria-selected')]), document.getElementById('etichetta-vista').textContent, W.doc.tavole.length]),
    [[['Modello', 'false'], ['Tavola 1', 'true']], 'Tavola 1: A3 orizzontale, scala 1:100', 1]);
  const v = await p.evaluate(() => ({ ...W.vista }));
  assert.ok(Math.abs(v.cx - 210) < 0.01 && Math.abs(v.cy - 148.5) < 0.01 && 420 * v.zoom <= v.largo, 'tutto il foglio è a schermo, in millimetri di carta');
  await p.click('#linguetta-modello');
  assert.equal(await p.textContent('#etichetta-vista'), 'Modello, scala 1:100');
  await p.keyboard.press('Control+z');
  assert.equal(await p.locator('#linguette [role="tab"]').count(), 1, 'anche una tavola si annulla');
  await chiudi();
});

for (const [nome, largo, alto] of [['tablet', 820, 1180], ['telefono', 390, 844]]) test(`${nome}: il disegno si legge, strumenti e riga di comando non ci sono, le modifiche passano da una proposta`, async () => {
  const { p, chiudi } = await pagina({ largo, alto, tocco: true });
  assert.deepEqual(await p.evaluate(() => [document.body.dataset.modo, W.lettura, ...['tavolozza', 'pannelli', 'riga', 'menu'].map(id => getComputedStyle(document.getElementById(id)).display)]), [nome, true, 'none', 'none', 'none', 'none']);
  await esegui(p, 'linea', { punti: [[0, 0], [4, 0], [4, 3], [0, 3]], chiudi: true });   // un disegno fatto altrove
  await p.click('#tutto');
  const v = await p.evaluate(() => ({ ...W.vista }));
  assert.ok(Math.abs(v.cx - 2) < 0.01 && Math.abs(v.cy - 1.5) < 0.01);
  await composta(p, 'lettura su ' + nome);
  if (IMMAGINI) await p.screenshot({ path: path.join(IMMAGINI, `lettura-${largo}-scuro.png`) });
  // a mano non si disegna, nemmeno chiamando il comando
  const rifiutato = await esegui(p, 'linea', { punti: [[0, 0], [1, 1]] }, 'tocco');
  assert.deepEqual([rifiutato.ok, rifiutato.errore, (await stato(p)).oggetti], [false, 'Da tablet e telefono le modifiche passano dall\'assistente', 4]);
  // un dito trascina il disegno
  const r = await p.locator('#tela-sopra').boundingBox(), cx = r.x + r.width / 2, cy = r.y + r.height / 2;
  await p.mouse.move(cx, cy); await p.mouse.down(); await p.mouse.move(cx + 60, cy, { steps: 3 }); await p.mouse.up();
  assert.ok((await p.evaluate(() => W.vista.cx)) < v.cx, 'trascinando a destra si vede ciò che sta a sinistra');
  // la proposta si accetta anche qui
  await p.evaluate(() => { const pr = propostaApri(W.registro, { titolo: 'Proposta dell\'assistente' }); comandoEsegui(W, 'cerchio', { centro: [2, 1.5], raggio: 1 }, { fonte: 'assistente', proposta: pr }); });
  await composta(p, 'proposta su ' + nome);
  await p.click('#proposta-accetta');
  assert.deepEqual([(await stato(p)).oggetti, (await stato(p)).passi.at(-1)], [5, 'Proposta dell\'assistente']);
  await avvisoIntero(p, 'Proposta accettata: un solo passo');
  // la cartella in barra porta all'elenco dei disegni
  await p.click('#apri-disegni');
  await finche(p, () => location.hash === '#disegni' && document.querySelector('.disegni'));
  await composta(p, 'elenco dei disegni su ' + nome);
  await chiudi();
});

test('i registri dell\'interfaccia: un modulo aggiunge pannello, voce di menu, pulsante, interruttore, scorciatoia, gesto e disegno sopra la tela dal proprio file', async () => {
  const { p, chiudi } = await pagina();
  // ciò che farebbe il file di un modulo, eseguito a pagina aperta
  await p.evaluate(() => {
    window.__visti = [];
    pannello({ id: 'prova', titolo: 'Prova', ordine: 30, ascolta: ['selezione'], disegna: () => el('p.pannello-nota', { id: 'prova-testo', testo: conta(W.selezione.quanti(), 'scelto', 'scelti') }) });
    pannello({ id: 'accanto', titolo: 'Accanto', zona: 'laterale', larghezza: 200, disegna: () => el('p.pannello-nota', { testo: 'colonna laterale' }) });
    voceMenu({ menu: 'Strumenti', id: 'prova', titolo: 'Fai la prova', fai: () => window.__visti.push('menu') });
    azioneBarra({ id: 'prova', titolo: 'Prova in barra', icona: 'tutto', fai: () => window.__visti.push('barra') });
    interruttoreStato({ id: 'prova', titolo: 'PROVA', tasto: 'F2', descrizione: 'Una prova' });
    scorciatoia({ tasti: 'Ctrl+Maiusc+K', titolo: 'Prova', fai: () => window.__visti.push('tasti') });
    puntatore(e => { if (e.tipo === 'clic' && e.alt) { window.__visti.push('clic ' + e.punto.map(n => Math.round(n)).join(';') + ' ' + e.sotto()); return true; } }, 10);
    aggiustaPunto(p => statoAcceso('prova') ? { p: [Math.round(p[0]), Math.round(p[1])], fermo: true } : p, 5);
    sovrapposizione((c, { schermo, colore }) => { window.__sopra = schermo([0, 0]).length === 2 && colore('--proposta').startsWith('#'); });
    barraCostruisci(); statoAggiorna();
  });
  await riga(p, 'C 3;2 1');
  await clicDisegno(p, [4, 2]);
  assert.deepEqual(await p.evaluate(() => [document.getElementById('prova-testo').textContent, document.querySelector('#pannello-prova h2').textContent, [...document.querySelectorAll('#pannelli .pannello')].map(x => x.id).filter(id => /-(lucidi|proprieta|prova)$/.test(id)), document.getElementById('pannello-accanto').getBoundingClientRect().width]),
    ['1 scelto', 'Prova', ['pannello-lucidi', 'pannello-proprieta', 'pannello-prova'], 200]);
  await p.click('#menu-strumenti'); await p.click('.menu button:has-text("Fai la prova")');
  await p.click('#azione-prova');
  await p.keyboard.press('Control+Shift+K'); await p.keyboard.press('F2');
  await clicDisegno(p, [4.02, 1.97], { modifiers: ['Alt'] });
  await composta(p, 'area di lavoro con i pezzi di un modulo');
  assert.deepEqual(await p.evaluate(() => [window.__visti, statoAcceso('prova'), document.getElementById('stato-prova').getAttribute('aria-pressed'), window.__sopra, W.selezione.quanti()]),
    [['menu', 'barra', 'tasti', 'clic 4;2 ' + (await oggetti(p))[0].id], true, 'true', true, 1]);
  await chiudi();
});
