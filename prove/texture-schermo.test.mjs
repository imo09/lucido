// Prove a schermo delle TEXTURE, in un browser vero: il menu con le miniature, applicare e cambiare, clic destro e Proprietà, l'editor con mouse e
// tastiera, le modifiche non salvate, le personali e la copia di sicurezza, SVG, stampa, finestre di tavola e DWG, un'area enorme con un modulo piccolo.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pagina, riga, stato, oggetti, clicDisegno, esegui, tela, finche, composta, salvato, scarico, svuotaAvvisi, finestraAperta, finestraChiusa, nuovaSessione, INDIRIZZO, NOME, DESKTOP, filaVoce } from './banco.mjs';
import { RADICE } from './carica.mjs';

const voci = p => p.evaluate(() => [...document.querySelectorAll('.tex-voce')].map(b => b.dataset.texture));
const ultimo = async p => (await oggetti(p)).at(-1);
const apriEditor = async (p, dove) => { await p.evaluate(d => { location.hash = d; }, dove); await finche(p, () => document.getElementById('txed-prova')); };
const def = p => p.evaluate(() => JSON.parse(JSON.stringify(TXED.def)));
// scuro(p, id) -> quanti punti della tela non hanno il colore dello sfondo
const segnati = (p, id) => p.evaluate(id => { const t = document.getElementById(id), d = t.getContext('2d').getImageData(0, 0, t.width, t.height).data; let n = 0; for (let i = 4; i < d.length; i += 4) if (Math.abs(d[i] - d[0]) + Math.abs(d[i + 1] - d[1]) > 40) n++; return n; }, id);

for (const tema of ['dark', 'light']) test('menu delle texture in tema ' + tema + ': categorie, ricerca, un clic dentro l\'area, scheda con anteprima, tratteggio scelto, preferiti', async () => {
  const { p, chiudi } = await pagina({ tema });
  await riga(p, 'REC 0;0 6;4', 'REC 7;0 12;4', 'Z E'); await svuotaAvvisi(p);
  await p.click('#azione-texture');
  assert.equal(await p.isVisible('#pannello-texture'), true);
  for (const [categoria, attese] of [['materiali', ['texture:CALCESTRUZZO', 'texture:LEGNO-DI-TESTA']], ['pavimenti', ['texture:PIASTRELLE-60X60', 'texture:PARQUET-SPINA']], ['rivestimenti', ['texture:MOSAICO']], ['coperture', ['texture:COPPI']], ['esterni', ['superficie:prato', 'texture:CIOTTOLI']], ['tratteggi', ['motivo:linee', 'motivo:pieno', 'texture:ROMBI']]]) {
    await filaVoce(p, 'tex-categorie', '#tex-cat-' + categoria);
    const qui = await voci(p); for (const a of attese) assert.ok(qui.includes(a), categoria + ': ' + a);
    assert.ok(await p.evaluate(() => [...document.querySelectorAll('.tex-voce')].every(b => b.querySelector('svg, canvas'))), 'ogni voce ha la sua miniatura: ' + categoria);
  }
  await p.fill('#tex-cerca', 'parquet spina');
  assert.deepEqual((await voci(p)).sort(), ['texture:PARQUET-SPINA', 'texture:PARQUET-UNGHERESE']);
  await composta(p, 'menu delle texture, ' + tema);
  // un tocco avvia il comando; un clic per area; Invio finisce. La scala cambia anche a comando aperto
  await p.click('.tex-voce[data-texture="texture:PARQUET-SPINA"]');
  assert.equal((await stato(p)).comando, 'texture');
  await p.fill('#tex-scala', '2'); await p.press('#tex-scala', 'Enter');
  assert.equal((await stato(p)).comando, 'texture', 'cambiare la scala non ferma il comando');
  assert.ok(await segnati(p, 'tex-tela') > 500, 'l\'anteprima si vede');
  await clicDisegno(p, [3, 2]);
  await riga(p, '');
  let o = await ultimo(p);
  assert.deepEqual([o.tipo, o.texture, o.fattore, (await stato(p)).comando], ['tratteggio', 'PARQUET-SPINA', 2, '']);
  // con il tratteggio scelto il pulsante lo cambia, e si torna indietro con un passo
  await p.evaluate(id => W.selezione.solo([id]), o.id);
  await p.fill('#tex-cerca', ''); await filaVoce(p, 'tex-categorie', '#tex-cat-pavimenti'); await p.click('.tex-voce[data-texture="texture:ESAGONI-10"]');
  assert.equal((await stato(p)).comando, '', 'con un tratteggio scelto un tocco non avvia nulla');
  await p.click('#tex-ai-scelti');
  o = await ultimo(p); assert.equal(o.texture, 'ESAGONI-10');
  await p.click('#tex-preferito'); await filaVoce(p, 'tex-categorie', '#tex-cat-preferiti');
  assert.deepEqual(await voci(p), ['texture:ESAGONI-10']);
  await filaVoce(p, 'tex-categorie', '#tex-cat-recenti'); assert.deepEqual((await voci(p)).slice(0, 2), ['texture:ESAGONI-10', 'texture:PARQUET-SPINA']);
  await filaVoce(p, 'tex-categorie', '#tex-cat-disegno'); assert.ok((await voci(p)).includes('texture:ESAGONI-10'));
  // il contorno scelto
  const contorno = (await oggetti(p))[1].id; await p.evaluate(id => W.selezione.solo([id]), contorno);
  await p.click('#tex-nel-contorno');
  assert.deepEqual([(await ultimo(p)).texture, (await ultimo(p)).segue.contorno], ['ESAGONI-10', [contorno]]);
  await chiudi();
});

test('clic destro e Proprietà: cambia texture, usa questa, scala; il menu della voce la duplica nell\'editor', async () => {
  const { p, chiudi } = await pagina();
  await riga(p, 'REC 0;0 6;4', 'TX PIASTRELLE-60X60 3;2', '', 'Z E'); await svuotaAvvisi(p);
  const quale = async () => (await ultimo(p)).texture || (await ultimo(p)).motivo;
  assert.equal(await quale(), 'PIASTRELLE-60X60');
  await clicDisegno(p, [3, 1.8], { button: 'right' });
  await p.locator('.menu > button', { hasText: 'Cambia texture' }).click(); await p.locator('.menu > button', { hasText: 'Calcestruzzo' }).first().click();
  assert.equal(await quale(), 'CALCESTRUZZO');
  // Proprietà: la riga Texture apre lo stesso elenco, la scala si scrive
  await p.click('#pannello-proprieta button:has-text("CALCESTRUZZO")'); await p.locator('.menu > button', { hasText: 'Parquet a spina di pesce' }).click();
  assert.equal(await quale(), 'PARQUET-SPINA');
  await esegui(p, 'proprieta', { oggetti: [(await ultimo(p)).id], campo: 'fattore', valore: '1,5' });
  assert.equal((await ultimo(p)).fattore, 1.5);
  // usa questa: la scheda prende scala e texture
  await clicDisegno(p, [3, 2], { button: 'right' }); await p.locator('.menu > button', { hasText: 'Usa questa texture' }).click();
  assert.deepEqual(await p.evaluate(() => [TEX_ULTIMI.texture, TEX_ULTIMI.scala, document.getElementById('tex-scala').value]), ['texture:PARQUET-SPINA', 1.5, '1,5']);
  await p.keyboard.press('Escape'); await p.keyboard.press('Escape');
  await p.click('#tex-altro'); await p.locator('.menu > button', { hasText: 'Modifica' }).first().click();
  await finche(p, () => document.getElementById('txed-prova'));
  await chiudi();
});

test('editor: modello con le misure, mouse, tastiera, simmetria, annulla, domanda prima di uscire, i tratteggi seguono', async () => {
  const { p, chiudi } = await pagina();
  await riga(p, 'REC 0;0 6;4', 'Z E'); await svuotaAvvisi(p);
  await riga(p, 'TXE'); await riga(p, '');
  await finche(p, () => document.getElementById('txed-prova'));
  // da un modello, con la fuga
  await p.selectOption('#txed-modello', 'piastrelle'); await finche(p, () => TXED.def.modello);
  await p.fill('#txed-m-largo', '30 cm'); await p.press('#txed-m-largo', 'Tab');
  assert.equal((await def(p)).modello.largo, 0.6, 'un testo che non è un numero non passa');
  await p.fill('#txed-m-largo', '0,3'); await p.press('#txed-m-largo', 'Tab'); await finche(p, () => TXED.def.largo === 0.3);
  assert.ok(await segnati(p, 'txed-prova') > 500, 'la ripetizione dal vivo si vede');
  await composta(p, 'editor delle texture');
  // disegno a mano: il modello non vale più, e Ctrl+Z lo riporta
  const n = (await def(p)).oggetti.length, r = await p.locator('#txed-tela').boundingBox();
  await p.click('#txed-s-linea');
  const metti = async q => { const s = await p.evaluate(q => vistaSchermo(TXED.vista, q), q); await p.mouse.move(r.x + s[0], r.y + s[1]); await p.mouse.click((await p.locator('#txed-tela').boundingBox()).x + s[0], (await p.locator('#txed-tela').boundingBox()).y + s[1]); };
  await metti([0.004, 0.003]); await metti([0.3, 0.6]);
  let d = await def(p);
  assert.deepEqual([d.oggetti.length, d.oggetti.at(-1).da, d.oggetti.at(-1).a, d.modello], [n + 1, [0, 0], [0.3, 0.6], undefined], 'agganciata agli angoli del modulo');
  await p.locator('#txed-tela').focus(); await p.keyboard.press('Control+z'); d = await def(p);
  assert.deepEqual([d.oggetti.length, d.modello.tipo], [n, 'piastrelle']);
  await p.click('#txed-ripeti'); assert.equal((await def(p)).oggetti.length, n + 1);
  // dalla tastiera, con la simmetria; un segno scelto si riscrive, si sposta con le frecce, si toglie
  await p.selectOption('#txed-simmetria', 'x');
  await p.fill('#txed-scrivi', 'C 0,05;0,30 0,02'); await p.press('#txed-scrivi', 'Enter'); await finche(p, () => TXED.def.oggetti.filter(o => o.tipo === 'cerchio').length === 2);
  assert.deepEqual((await def(p)).oggetti.at(-1).centro, [0.25, 0.3]);
  await p.click('#txed-o-' + (n + 2)); await p.fill('#txed-scrivi', 'A 0,15;0,30 0,05 0 180'); await p.press('#txed-scrivi', 'Enter'); await finche(p, () => TXED.def.oggetti.at(-1).tipo === 'arco');
  await p.locator('#txed-tela').focus(); await p.keyboard.press('ArrowUp'); await finche(p, () => TXED.def.oggetti.at(-1).centro[1] > 0.3);
  await p.keyboard.press('Delete'); await finche(p, k => TXED.def.oggetti.length === k, n + 2);
  await p.fill('#txed-scrivi', 'X 1'); await p.press('#txed-scrivi', 'Enter'); assert.match(await p.textContent('#avvisi'), /Scrivi per esempio L/);
  await p.fill('#txed-scrivi', '');
  // via senza salvare: si chiede; si resta, tutto come prima
  await p.fill('#txed-nome', 'Prova mia'); await p.press('#txed-nome', 'Tab');
  await p.click('#txed-esci'); await finestraAperta(p); await p.click('#txed-resta'); await finestraChiusa(p);
  assert.equal((await def(p)).titolo, 'Prova mia');
  await p.evaluate(() => { location.hash = '#impostazioni'; }); await finestraAperta(p); await p.click('#txed-resta'); await finestraChiusa(p);
  assert.deepEqual([await p.evaluate(() => location.hash), (await def(p)).oggetti.length], ['#texture', n + 2]);
  // salvata: entra nel disegno, si applica; modificata di nuovo, il tratteggio la segue
  await p.click('#txed-salva'); await finche(p, () => document.body.dataset.vista !== 'texture');
  assert.equal(await p.evaluate(() => W.doc.texture['PROVA-MIA'].titolo), 'Prova mia');
  const e = await esegui(p, 'texture', { texture: 'PROVA-MIA', dentro: [[3, 2]] }); assert.equal(e.ok, true, e.errore);
  const quanti = () => p.evaluate(() => oggettoPrimitive(W.doc, W.doc.oggetti.at(-1)).length), prima = await quanti();
  await apriEditor(p, '#texture/PROVA-MIA'); await p.fill('#txed-scrivi', 'L 0;0,45 0,30;0,45'); await p.press('#txed-scrivi', 'Enter'); await finche(p, () => TXED.passi.length);
  await p.click('#txed-salva'); await finche(p, () => document.body.dataset.vista !== 'texture');
  assert.ok(await quanti() > prima, 'il tratteggio già fatto ha i segni nuovi');
  // uscire davvero senza salvare
  await apriEditor(p, '#texture/PROVA-MIA'); await p.click('#txed-tutti'); await p.click('#txed-togli'); await finche(p, () => !TXED.def.oggetti.length);
  await finche(p, () => /vuoto/.test(document.getElementById('txed-nota').textContent));
  await p.click('#txed-esci'); await finestraAperta(p); await p.click('#txed-perdi'); await finche(p, () => document.body.dataset.vista !== 'texture');
  assert.ok(await p.evaluate(() => W.doc.texture['PROVA-MIA'].oggetti.length > 0));
  await chiudi();
});

test('personali: salvate dall\'editor restano alla riapertura, si esportano, viaggiano nella copia di sicurezza e tornano', async () => {
  const { p, chiudi } = await pagina();
  await riga(p, 'L 0;0 1;0', '');
  await apriEditor(p, '#texture/+PIASTRELLE-60X60');
  await p.fill('#txed-nome', 'Gres bagno'); await p.press('#txed-nome', 'Tab'); await p.click('#txed-tieni'); await finche(p, () => document.body.dataset.vista !== 'texture');
  await salvato(p); await nuovaSessione(p);
  assert.equal(await p.evaluate(() => Object.keys(TEX_PERSONALI.voci).join()), 'GRES-BAGNO');
  await p.evaluate(() => texApriChiudi(true)); await tela(p);
  await filaVoce(p, 'tex-categorie', '#tex-cat-personali'); assert.deepEqual(await voci(p), ['texture:GRES-BAGNO']);
  const file = await scarico(p, () => p.click('#tex-esporta')); assert.match(JSON.stringify(file), /GRES-BAGNO/);
  const testo = await p.evaluate(() => pacchetto(D, [W.doc], [], undefined, libCopia(), texCopia()));
  await esegui(p, 'texturepersonali', { azione: 'togli', texture: 'GRES-BAGNO' });
  assert.equal(await p.evaluate(() => Object.keys(TEX_PERSONALI.voci).length), 0);
  assert.equal(await p.evaluate(t => texCopiaMetti(apriPacchetto(t).texture, false), testo), true);
  assert.equal(await p.evaluate(() => Object.keys(TEX_PERSONALI.voci).join()), 'GRES-BAGNO');
  // un file .pat con un motivo che non va: entrano gli altri, e una finestra dice perché
  const [scelta] = await Promise.all([p.waitForEvent('filechooser'), p.click('#tex-importa')]);
  await scelta.setFiles({ name: 'miei.pat', mimeType: 'text/plain', buffer: Buffer.from('*CORSI, corsi\n0, 0,0, 0,3\n*ROTTO\n45, 0,0, 0\n') });
  await finestraAperta(p); assert.match(await p.textContent('#tex-fuori'), /ROTTO \(riga 3: alla riga 4 servono almeno cinque numeri/);
  await p.click('#tex-fuori-chiudi'); await finestraChiusa(p); assert.deepEqual((await voci(p)).sort(), ['texture:CORSI', 'texture:GRES-BAGNO']);
  await chiudi();
});

test('fuori dalla tela: SVG, stampa e finestre di tavola con le due misure; andata e ritorno in DWG', async () => {
  const { p, chiudi } = await pagina();
  // il convertitore sta in lib/, che il banco non serve: come in formati-schermo
  for (const nome of fs.readdirSync(os.tmpdir()).filter(n => n.startsWith(NOME + '-banco-'))) {
    const cartella = path.join(os.tmpdir(), nome), segno = 'segno-texture-' + process.pid + '.txt';
    try { fs.writeFileSync(path.join(cartella, segno), 'x'); } catch (e) { continue; }
    const mia = await fetch(INDIRIZZO + segno).then(r => r.ok, () => false); fs.rmSync(path.join(cartella, segno), { force: true });
    if (mia) fs.cpSync(path.join(RADICE, 'lib'), path.join(cartella, 'lib'), { recursive: true });
  }
  for (const [texture, punti, altro] of [['PIASTRELLE-60X60', [[0, 0], [6, 0], [6, 6], [0, 6]], {}], ['RIGHE-A-TRATTI', [[8, 0], [14, 0], [14, 6], [8, 6]], {}], ['PARQUET-SPINA', [[16, 0], [19, 0], [19, 3], [16, 3]], { angolo: 45 }]]) { const e = await esegui(p, 'texture', { texture, punti, ...altro }); assert.equal(e.ok, true, e.errore); }
  const conti = await p.evaluate(() => { const o = W.doc.oggetti, n = (x, scala) => oggettoPrimitive({ ...W.doc, scala }, x).length; return { vera: [n(o[0], 50), n(o[0], 100)], carta: [n(o[1], 50), n(o[1], 100)] }; });
  assert.equal(conti.vera[0], conti.vera[1], 'misura vera: le stesse fughe a ogni scala'); assert.ok(conti.carta[0] > conti.carta[1] * 1.5, 'sulla carta: a 1:50 ce ne stanno di più');
  // le tavole: la stessa pianta in due finestre a scale diverse, contando i tratti dell'SVG che va in stampa
  const tratti = [];
  for (const [nome, scala] of [['Cento', 100], ['Venti', 20]]) {
    for (const [comando, argomenti] of [['tavola', { azione: 'nuova', nome, formato: 'A3' }], ['finestratavola', { tavola: nome, finestra: '1', x: 40, y: 60, largo: 120, alto: 120, scala, centro: [11, 3] }]]) { const e = await esegui(p, comando, argomenti); assert.equal(e.ok, true, e.errore); }
    tratti.push(await p.evaluate(nome => { const s = tavSvg(W.doc, W.doc.tavole.find(t => t.nome === nome)).svg; return { righe: (s.match(/<(line|poly|path|circle)/g) || []).length, vuoto: /NaN|undefined/.test(s) }; }, nome));
  }
  assert.ok(tratti.every(t => t.righe > 30 && !t.vuoto), JSON.stringify(tratti));
  const svg = await p.evaluate(() => espSvg(W.doc).svg); assert.ok(!/NaN|undefined/.test(svg) && (svg.match(/<(line|poly|path|circle)/g) || []).length > 100, 'SVG del modello');
  // DWG: scritto e riletto con il convertitore vero, i motivi tornano texture con lo stesso disegno
  const ritorno = await p.evaluate(async () => {
    const c = CONVERTITORI.dwg, dati = await c.scrivi(W.doc, {}), letto = await c.leggi(await new Blob([dati]).arrayBuffer(), { nome: 'prova.dwg' }), d = docControlla(letto.doc || letto), h = x => x.oggetti.filter(o => o.tipo === 'tratteggio');
    return { prima: h(W.doc).map(o => [o.texture, Math.round(oggettoPrimitive(W.doc, o).length / 5)]), dopo: h(d).map(o => [o.texture, Math.round(oggettoPrimitive(d, o).length / 5)]) };
  });
  assert.deepEqual(ritorno.dopo, ritorno.prima);
  assert.deepEqual(ritorno.dopo.map(x => x[0]), ['PIASTRELLE-60X60', 'RIGHE-A-TRATTI', 'PARQUET-SPINA']);
  await chiudi();
});

test('un\'area enorme con un modulo piccolo: l\'app non si ferma, lo dice, e da vicino i tratti ci sono', async () => {
  const { p, chiudi } = await pagina();
  const t0 = Date.now(), e = await esegui(p, 'texture', { texture: 'MOSAICO', punti: [[0, 0], [400, 0], [400, 300], [0, 300]] });
  assert.equal(e.ok, true, e.errore); await esegui(p, 'zoom', {}); await tela(p);
  assert.ok(Date.now() - t0 < 3000, 'creata e disegnata in ' + (Date.now() - t0) + ' ms');
  assert.match(e.messaggio, /tinta|fitt|tratti/);
  // sotto il limite, ma lontana: sulla tela si vede la tinta, nel disegno i tratti restano
  await esegui(p, 'texture', { texture: 'PIASTRELLE-60X60', punti: [[0, 400], [300, 400], [300, 700], [0, 700]] }); await esegui(p, 'zoom', {});
  const ms = await p.evaluate(() => { const t = performance.now(); for (let i = 0; i < 5; i++) resaOggetti(AREA.c, W.doc, W.doc.oggetti, W.vista); return (performance.now() - t) / 5; });
  assert.ok(ms < 120, 'un ridisegno in ' + ms.toFixed(1) + ' ms');
  await chiudi();
});
