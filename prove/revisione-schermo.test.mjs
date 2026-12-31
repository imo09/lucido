// REVISIONE con il browser: tocchi veri (un dito e due dita, dal protocollo del browser) su telefono e tablet, in piedi e coricati, in chiaro e in scuro;
// lente, agganci, misura, nuvole, note, elenco, tavole; e lo stesso elenco su computer.
import test from 'node:test';
import assert from 'node:assert/strict';
import { pagina, esegui, oggetti, schermoDi, composta, tela, finche, riga, clicDisegno, vai } from './banco.mjs';

// dita(p) -> tocca('touchStart', [[x, y], ...]): i tocchi come li manda lo schermo, anche due insieme
async function dita(p) {
  const c = await p.context().newCDPSession(p);
  return (type, punti = []) => c.send('Input.dispatchTouchEvent', { type, touchPoints: punti.map(([x, y], id) => ({ x, y, id })) });
}
// una stanza doppia, inquadrata: gli spigoli stanno su coordinate note
async function casa(p) {
  await esegui(p, 'rettangolo', { da: [0, 0], a: [8, 6] });
  await esegui(p, 'rettangolo', { da: [0.3, 0.3], a: [4.5, 5.7] });
  await esegui(p, 'zoom', { modo: 'estensioni' }); await tela(p);
}
const tocca = async (p, punto, [dx, dy] = [0, 0]) => { const [x, y] = await schermoDi(p, punto); await p.touchscreen.tap(x + dx, y + dy); };
const premi = async (p, dove) => { await p.tap(dove); await tela(p); };
const strumento = async (p, nome) => { if (await p.locator('#rev-strumento-' + nome).count()) return premi(p, '#rev-strumento-' + nome); await premi(p, '#rev-altro'); await premi(p, `.menu [data-comando="${nome}"]`); };
const testo = p => p.evaluate(() => { const v = document.getElementById('rev-voce'); return v.hidden ? '' : document.getElementById('rev-testo').textContent; });
const vista = p => p.evaluate(() => ({ cx: W.vista.cx, cy: W.vista.cy, zoom: W.vista.zoom }));
// nel foglio di una tavola: dove sta sullo schermo un punto del modello visto dalla prima finestra
const nelFoglio = (p, punto) => p.evaluate(q => { const f = tavAperta(W).finestre[0], s = vistaSchermo(tavVistaFoglio(W), matPunto(tavMatrice(W.doc, f), q)), r = AREA.sopra.getBoundingClientRect(); return [r.left + s[0], r.top + s[1]]; }, punto);

for (const [largo, alto, tema] of [[320, 568, 'dark'], [390, 844, 'light'], [820, 1180, 'dark'], [568, 320, 'light'], [844, 390, 'dark'], [1180, 820, 'light']]) test(`revisione a ${largo} x ${alto}, ${tema}: barra, misura con aggancio, nuvola e nota, elenco, tutto con le dita`, async () => {
  const { p, chiudi } = await pagina({ largo, alto, tema, tocco: true });
  await casa(p);
  await composta(p, 'barra al tocco');
  // la barra nasce dai comandi con tocco: true: ognuno sta nella barra o in Altro, nessun altro
  const barra = await p.$$eval('#rev-barra [data-comando]', n => n.map(b => b.dataset.comando));
  assert.deepEqual(barra.slice(0, 4), ['misura', 'area', 'nuvola', 'nota']);
  await p.tap('#rev-altro');
  const altri = await p.$$eval('.menu [data-comando]', n => n.map(b => b.dataset.comando));
  assert.deepEqual([...barra, ...altri].sort(), await p.evaluate(() => comandiElenco().filter(c => c.tocco).map(c => c.nome).sort()));
  await composta(p, 'menu Altro');
  await p.evaluate(() => menuChiudi());

  await strumento(p, 'misura');
  assert.equal(await testo(p), 'Misura: primo punto');
  await composta(p, 'striscia');
  await tocca(p, [4.5, 0.3], [-9, -9]); await tocca(p, [8, 6], [10, 8]); await tela(p);
  assert.match(await testo(p), /^Distanza 6,69 m/, 'due tocchi imprecisi presi agli spigoli');
  assert.equal(await p.evaluate(() => W.misurato.testo), '6,69 m');
  await composta(p, 'esito della misura');
  await p.tap('#rev-chiudi');
  assert.deepEqual([await testo(p), await p.evaluate(() => W.misurato)], ['', null]);

  await strumento(p, 'nuvola');
  await tocca(p, [5.5, 4]); await tocca(p, [7.5, 1.5]);
  assert.equal((await oggetti(p)).length, 3, 'la nuvola c\'è prima della nota');
  assert.equal(await p.evaluate(() => document.activeElement.id), 'rev-testo-campo', 'si scrive subito');
  await composta(p, 'campo della nota');
  await p.keyboard.type('Porta da spostare'); await p.tap('#rev-testo-campo-ok');
  assert.equal(await testo(p), 'Nuvola 1: Porta da spostare');
  await strumento(p, 'nota'); await tocca(p, [6, 0.7]); await p.keyboard.type('Quota?'); await p.keyboard.press('Enter');
  const [, , n, t] = await oggetti(p);
  assert.deepEqual([n.nota, n.numero, n.punti.length, t.nota, t.numero, t.punti.length], ['Porta da spostare', '1', 4, 'Quota?', '2', 1]);
  assert.equal(await p.evaluate(() => W.registro.fatti.length), 4, 'ognuna è un passo solo');
  await composta(p, 'esito della nota');
  await p.tap('#rev-annulla');
  assert.equal((await oggetti(p)).length, 3);
  await strumento(p, 'ripeti');
  assert.equal((await oggetti(p)).length, 4);

  await strumento(p, 'revisioni');
  await finche(p, () => document.getElementById('rev-voci'));
  await composta(p, 'elenco delle revisioni');
  await p.tap('#rev-voci li:nth-child(1) [id^=rev-chiudi-]');
  assert.equal((await oggetti(p))[2].stato, 'chiusa');
  await p.tap('#rev-filtro-chiuse');
  assert.deepEqual(await p.$$eval('#rev-voci li', v => v.map(x => x.dataset.numero)), ['1']);
  await composta(p, 'revisioni chiuse');
  await p.tap('#rev-voci .rev-vai');
  const [x, y] = await schermoDi(p, [6.5, 2.75]), a = await p.locator('#area').boundingBox();
  assert.ok(Math.abs(x - a.x - a.width / 2) < a.width * 0.35 && Math.abs(y - a.y - a.height / 2) < a.height * 0.25, 'la revisione è in mezzo al disegno');
  await composta(p, 'revisione scelta');
  await chiudi();
});

test('lente: compare sopra il dito, non sotto; segue lo spigolo; il punto si mette quando il dito si alza', async () => {
  const { p, chiudi } = await pagina({ largo: 390, alto: 844, tocco: true }), dito = await dita(p);
  await casa(p);
  await strumento(p, 'misura'); await tocca(p, [0.3, 0.3]);
  const lente = () => p.evaluate(() => (document.getElementById('lavoro').dataset.lente || '').split(' ').filter(Boolean).map(Number));
  const lontana = async ([x, y], dove) => { const [X, Y] = await lente(), a = await p.locator('#area').boundingBox(); assert.ok(Math.hypot(X + a.x - x, Y + a.y - y) >= 60 + 24, dove + ': il dito non copre la lente'); return [X, Y]; };
  const [x, y] = await schermoDi(p, [4.5, 5.7]);
  await dito('touchStart', [[x - 60, y + 90]]); await dito('touchMove', [[x - 30, y + 40]]); await dito('touchMove', [[x - 12, y + 12]]); await tela(p);
  const [, Y] = await lontana([x - 12, y + 12], 'in mezzo');
  assert.ok(Y < y - 60, 'sta sopra');
  assert.deepEqual(await p.evaluate(() => [REVS.mira.punto, document.getElementById('lavoro').dataset.aggancio]), [[4.5, 5.7], 'estremo']);
  assert.equal(await p.evaluate(() => getComputedStyle(document.getElementById('rev-voce')).visibility), 'hidden', 'mentre si mira la striscia non copre il disegno');
  assert.equal(await p.evaluate(() => W.sessione.attiva().richiesta.messaggio), 'Secondo punto', 'finché il dito è giù non c\'è risposta');
  // in alto non c'è posto: la lente va di fianco, dalla parte libera
  for (const xx of [30, 195, 360]) { await dito('touchMove', [[xx, 70]]); await tela(p); const [X] = await lontana([xx, 70], 'in alto a ' + xx); assert.ok(X >= 60 && X <= 330); }
  await dito('touchMove', [[x - 12, y + 12]]); await dito('touchEnd'); await tela(p);
  assert.match(await testo(p), /^Distanza 6,84 m/);
  assert.deepEqual(await lente(), []);
  await chiudi();
});

test('un pulsante toccato subito dopo aver trascinato in fretta il disegno risponde al primo tocco, sempre', async () => {
  const { p, chiudi } = await pagina({ largo: 390, alto: 844, tocco: true }), d = await dita(p);
  await p.evaluate(() => { window.__clic = 0; document.getElementById('rev-barra').addEventListener('click', () => { window.__clic++; }, true); });
  for (let i = 1; i <= 24; i++) {
    await d('touchStart', [[200, 500]]); await d('touchMove', [[230, 520]]); await d('touchMove', [[260, 540]]); await d('touchEnd');
    await p.tap('#rev-strumento-misura');
    await finche(p, n => window.__clic === n, i, 2000).catch(() => assert.fail('tocco ' + i + ' senza risposta'));
    await p.evaluate(() => revChiudi());
  }
  await chiudi();
});

test('due dita con uno strumento attivo: il disegno si sposta e si ingrandisce, nessun punto viene messo, poi si riprende', async () => {
  const { p, chiudi } = await pagina({ largo: 390, alto: 844, tocco: true }), dito = await dita(p);
  await casa(p);
  // il gesto di prima, senza strumenti: serve da confronto
  const gesto = async () => {
    await dito('touchStart', [[120, 400]]); await dito('touchStart', [[120, 400], [220, 400]]);
    await dito('touchMove', [[110, 410], [240, 410]]); await dito('touchMove', [[100, 420], [260, 420]]);
    await dito('touchEnd', [[100, 420]]); await dito('touchMove', [[60, 300]]); await dito('touchEnd');   // l'ultimo dito che si muove non trascina più niente
    return vista(p);
  };
  const inizio = await vista(p), atteso = await gesto();
  assert.ok(Math.abs(atteso.zoom / inizio.zoom - 1.6) < 0.01);
  // il primo dito, alzato e riappoggiato, non fa saltare il disegno
  await p.evaluate(v => { Object.assign(W.vista, v); notizia('vista'); }, inizio);
  for (const nome of ['misura', 'area', 'nuvola', 'nota']) {
    await strumento(p, nome);
    assert.deepEqual(await gesto(), atteso, nome + ': stesso spostamento e stesso ingrandimento');
    assert.deepEqual(await p.evaluate(() => [W.sessione.attiva().comando.nome, REVS.mira, W.sessione.storia.at(-1).tipo]), [nome, null, 'comando'], 'nessun punto messo');
    await p.evaluate(v => { Object.assign(W.vista, v); notizia('vista'); }, inizio);
  }
  await tocca(p, [2, 2]); await p.keyboard.type('Qui'); await p.keyboard.press('Enter');
  assert.deepEqual((await oggetti(p)).at(-1).punti.map(q => q.map(v => Math.round(v * 10) / 10)), [[2, 2]]);
  // senza strumenti un dito trascina ancora, e il sistema che interrompe il gesto non mette punti
  const prima = await vista(p);
  await dito('touchStart', [[200, 500]]); await dito('touchMove', [[230, 520]]); await dito('touchMove', [[260, 540]]); await dito('touchEnd');
  assert.ok((await vista(p)).cx < prima.cx);
  await strumento(p, 'misura');
  await dito('touchStart', [[200, 500]]); await dito('touchMove', [[230, 520]]); await dito('touchCancel');
  assert.equal(await p.evaluate(() => W.sessione.attiva().richiesta.messaggio), 'Primo punto');
  await chiudi();
});

test('pressione lunga a riposo: il menu del posto toccato, solo con ciò che si può fare; pan, due dita e strumenti attivi non la fanno partire', async () => {
  const { p, chiudi } = await pagina({ largo: 390, alto: 844, tocco: true }), dito = await dita(p), pausa = ms => new Promise(r => setTimeout(r, ms));
  await casa(p); await esegui(p, 'nuvola', { punti: [[5, 1], [7, 3]], nota: 'Porta' });
  const tieni = async (x, y) => { await dito('touchStart', [[x, y]]); await pausa(750); const v = await p.$$eval('.menu [data-voce]', n => n.map(b => [b.textContent, b.disabled])); await dito('touchEnd'); await tela(p); return v; };
  const inizio = await vista(p), voci = await tieni(...await schermoDi(p, [2, 2]));
  assert.ok(voci.some(([t]) => t.startsWith('Nota qui')) && voci.some(([t]) => t.startsWith('Misura da qui')) && voci.every(([, spenta]) => !spenta), JSON.stringify(voci));
  assert.ok(await p.locator('.menu').isVisible(), 'alzando il dito il menu resta');
  await composta(p, 'menu della pressione lunga');
  await premi(p, '.menu [data-voce="nota-qui"]'); await p.keyboard.type('Qui'); await p.keyboard.press('Enter');
  const nota = (await oggetti(p)).at(-1);
  assert.ok(nota.nota === 'Qui' && Math.hypot(nota.punti[0][0] - 2, nota.punti[0][1] - 2) < 0.05, JSON.stringify(nota.punti));
  assert.deepEqual(await vista(p), inizio, 'il disegno non si è mosso');
  // su una nuvola: si sceglie e si segna chiusa. Le voci che cambiano il disegno su un computer qui non ci sono
  const [x, y] = await schermoDi(p, [6, 1]), sue = await tieni(x, y);
  assert.ok(sue.some(([t]) => t.startsWith('Segna chiusa')) && !sue.some(([t]) => /^(Sposta|Cancella|Porta sul lucido|Ripeti)/.test(t)), JSON.stringify(sue));
  await premi(p, '.menu [data-voce="rev-stato"]');
  assert.equal((await oggetti(p)).find(o => o.nota === 'Porta').stato, 'chiusa');
  // chi si muove trascina, chi appoggia due dita ingrandisce, chi mira mira: nessun menu
  const menu = () => p.evaluate(() => !!document.querySelector('.menu'));
  await dito('touchStart', [[200, 500]]); await dito('touchMove', [[215, 510]]); await dito('touchMove', [[230, 520]]); await pausa(700); await dito('touchMove', [[260, 540]]); await dito('touchEnd');
  assert.ok(!await menu() && (await vista(p)).cx < inizio.cx);
  await dito('touchStart', [[120, 400]]); await dito('touchStart', [[120, 400], [220, 400]]); await pausa(700); await dito('touchEnd');
  assert.equal(await menu(), false);
  await strumento(p, 'misura');
  await dito('touchStart', [[200, 500]]); await pausa(750);
  assert.deepEqual([await menu(), await p.evaluate(() => W.sessione.attiva().richiesta.messaggio)], [false, 'Primo punto']);
  await dito('touchEnd'); await tela(p);
  assert.equal(await p.evaluate(() => W.sessione.attiva().richiesta.messaggio), 'Secondo punto');
  await p.evaluate(() => revChiudi());
  // sul foglio: la nota va nel Modello, e il foglio non si può cambiare
  await esegui(p, 'tavola', { azione: 'nuova', nome: 'Pianta' }); await p.evaluate(() => tavApri(W.doc.tavole[0].id)); await tela(p);
  const dove = await nelFoglio(p, [6, 4]), sulFoglio = await tieni(...dove);
  assert.ok(!sulFoglio.some(([t]) => /^(Scala|Ruota|Bordo|Rinomina|Duplica|Elimina|Lucidi)/.test(t)), JSON.stringify(sulFoglio));
  await premi(p, '.menu [data-voce="nota-qui"]'); await p.keyboard.type('Dal foglio'); await p.keyboard.press('Enter'); await tela(p);
  const u = (await oggetti(p)).at(-1);
  assert.ok(u.nota === 'Dal foglio' && Math.hypot(u.punti[0][0] - 6, u.punti[0][1] - 4) < 0.2, JSON.stringify(u.punti));
  assert.deepEqual(await p.evaluate(() => [W.finestra, W.tavola !== null]), [null, true]);
  await chiudi();
});

test('area con le dita: vertici e Fine, oppure un oggetto toccato vicino al bordo; il segno resta finché non parte altro', async () => {
  const { p, chiudi } = await pagina({ largo: 820, alto: 1180, tocco: true });
  await casa(p);
  await strumento(p, 'area');
  for (const q of [[0, 0], [8, 0], [8, 6]]) await tocca(p, q);
  await p.tap('#rev-fine');
  assert.match(await testo(p), /^Area 24,00 m², perimetro 24,00 m/);
  await p.tap('#rev-ancora'); await p.tap('#rev-opzione-0');
  assert.equal(await testo(p), 'Area: oggetto chiuso');
  await tocca(p, [4.5, 3], [-14, 0]);
  assert.match(await testo(p), /^Area 22,68 m²/);
  assert.equal(await p.evaluate(() => W.misurato.punti.length), 4);
  await strumento(p, 'misura');
  assert.equal(await p.evaluate(() => W.misurato), null);
  await strumento(p, 'misura');
  assert.equal(await p.evaluate(() => W.sessione.attiva()), null, 'toccato di nuovo lo strumento si ferma');
  await chiudi();
});

test('una nuvola toccata mostra la sua nota: si chiude, si cambia; Esc e X alla nota tengono la nuvola; il lucido bloccato lo dice', async () => {
  const { p, chiudi } = await pagina({ largo: 390, alto: 844, tema: 'light', tocco: true });
  await casa(p);
  await esegui(p, 'nuvola', { punti: [[1, 1], [4, 3]], nota: 'Bagno' });
  await tocca(p, [2.5, 2]);
  assert.equal(await testo(p), 'Nuvola 1, aperta: Bagno', 'anche toccandola in mezzo');
  await p.tap('#rev-stato');
  assert.equal(await testo(p), 'Nuvola 1, chiusa: Bagno');
  await p.tap('#rev-riscrivi');
  await composta(p, 'nota da cambiare');
  await p.fill('#rev-testo-campo', 'Bagno da rifare'); await p.tap('#rev-testo-campo-ok');
  assert.deepEqual([(await oggetti(p)).at(-1).nota, await testo(p)], ['Bagno da rifare', 'Nuvola 1, chiusa: Bagno da rifare']);
  await p.tap('#rev-chiudi');
  assert.equal(await p.evaluate(() => W.selezione.quanti()), 0);
  await strumento(p, 'nuvola'); await tocca(p, [5, 4]); await tocca(p, [7, 5]); await p.tap('#rev-chiudi');
  assert.deepEqual([(await oggetti(p)).length, (await oggetti(p)).at(-1).nota], [4, '']);
  await p.evaluate(() => W.registro.esegui('Prova', t => t.lucido.cambia(docLucido(W.doc, 'REVISIONE').id, { bloccato: true })));
  await strumento(p, 'nota'); await tocca(p, [6, 2]); await p.keyboard.type('Qui'); await p.keyboard.press('Enter');
  assert.match(await p.textContent('#rev-errore'), /REVISIONE è bloccato/);
  // con una proposta in attesa gli strumenti che scrivono si spengono, la misura no
  await p.evaluate(() => { const pr = propostaApri(W.registro, { titolo: 'Proposta' }); comandoEsegui(W, 'cerchio', { centro: [2, 1.5], raggio: 1 }, { fonte: 'assistente', proposta: pr }); });
  assert.deepEqual(await p.$$eval('#rev-strumento-nuvola, #rev-strumento-misura', n => n.map(b => b.disabled)), [false, true]);
  await strumento(p, 'misura');
  await composta(p, 'proposta e striscia insieme');
  await chiudi();
});

test('tavole su tablet e telefono: si sfogliano, si misura e si annota guardandole, e la nota finisce nel Modello al punto giusto', async () => {
  for (const [largo, alto, tema] of [[320, 568, 'light'], [390, 844, 'dark'], [820, 1180, 'light']]) {
    const { p, chiudi } = await pagina({ largo, alto, tema, tocco: true });
    await casa(p);
    for (const nome of ['Pianta del piano terra', 'Pianta del primo piano', 'Sezioni e particolari', 'Prospetti', 'Impianto elettrico', 'Impianto idrico', 'Computo']) await esegui(p, 'tavola', { azione: 'nuova', nome });
    await p.evaluate(() => tavApri(null)); await tela(p);
    await composta(p, 'molte tavole');
    await p.tap('#rev-avanti'); await tela(p);
    assert.equal(await p.textContent('.rev-nome'), 'Pianta del piano terra1 di 7');
    await composta(p, 'una tavola');
    await p.tap('#rev-tavole'); await p.locator('.menu button').nth(3).tap();
    assert.equal(await p.textContent('.rev-nome b'), 'Sezioni e particolari');
    await p.tap('#rev-indietro');
    assert.equal(await p.evaluate(() => tavAperta(W).nome), 'Pianta del primo piano');
    // misura: si entra nella finestra da soli e se ne esce alla fine
    const foglio = await vista(p);
    await strumento(p, 'misura');
    await p.touchscreen.tap(...await nelFoglio(p, [0, 0])); await p.touchscreen.tap(...await nelFoglio(p, [8, 6])); await tela(p);
    assert.match(await testo(p), /^Distanza 10,00 m/);
    assert.deepEqual([await p.evaluate(() => W.finestra), await vista(p)], [null, foglio], 'di nuovo sul foglio, com\'era');
    await strumento(p, 'nota');
    const dove = [6, 2];
    await p.touchscreen.tap(...await nelFoglio(p, dove)); await p.keyboard.type('Dalla tavola'); await p.keyboard.press('Enter'); await tela(p);
    const nota = (await oggetti(p)).at(-1), precisione = 2 / (foglio.zoom * 1000 / await p.evaluate(() => tavAperta(W).finestre[0].scala));
    assert.ok(nota.nota === 'Dalla tavola' && Math.hypot(nota.punti[0][0] - dove[0], nota.punti[0][1] - dove[1]) <= precisione, 'in metri, nel punto toccato: ' + nota.punti[0]);
    assert.equal(await p.evaluate(() => [W.finestra, tavAperta(W).nome].join()), ',Pianta del primo piano');
    // fuori dalle finestre non si mette niente, e lo si dice
    await strumento(p, 'nota'); const quante = (await oggetti(p)).length, a = await p.locator('#area').boundingBox();
    await p.touchscreen.tap(a.x + a.width / 2, a.y + a.height - 60);
    assert.match(await p.textContent('#rev-errore'), /dentro una finestra/);
    assert.equal((await oggetti(p)).length, quante);
    await composta(p, 'errore sul foglio');
    await p.tap('#rev-chiudi');
    // dall'elenco si torna nel Modello, sul punto
    await strumento(p, 'revisioni'); await p.tap('.rev-vai');
    assert.equal(await p.evaluate(() => W.tavola), null);
    await chiudi();
  }
});

test('girare il telefono non perde il comando; il testo della nota resta nel campo', async () => {
  const { p, chiudi } = await pagina({ largo: 390, alto: 844, tocco: true });
  await casa(p);
  await strumento(p, 'nota'); await tocca(p, [1, 1]); await p.keyboard.type('Metà');
  await p.setViewportSize({ width: 844, height: 390 }); await tela(p);
  assert.deepEqual(await p.evaluate(() => [W.sessione.attiva().comando.nome, document.getElementById('rev-testo-campo').value]), ['nota', 'Metà']);
  await composta(p, 'coricato con la nota aperta');
  await p.tap('#rev-testo-campo-ok');
  assert.equal((await oggetti(p)).at(-1).nota, 'Metà');
  await chiudi();
});

test('computer: nuvola e nota dalla riga e con il mouse, elenco a destra, firma, salto, chiusura; una nota dal foglio va nel Modello', async () => {
  const { p, chiudi } = await pagina({ tema: 'light' });
  await casa(p);
  await riga(p, 'RVS');
  await finche(p, () => document.body.dataset.revisioni === 'aperto');
  await composta(p, 'elenco vuoto');
  await p.fill('#rev-firma', 'Studio di prova'); await p.press('#rev-firma', 'Enter');
  await riga(p, 'NV');
  await clicDisegno(p, [5, 1]); await clicDisegno(p, [7, 3]); await riga(p, 'Porta');
  await riga(p, 'NT 1;1', 'Quota');
  const nuove = (await oggetti(p)).slice(2);
  assert.deepEqual(nuove.map(o => [o.nota, o.numero, o.autore]), [['Porta', '1', 'Studio di prova'], ['Quota', '2', 'Studio di prova']]);
  assert.deepEqual(await p.$$eval('#rev-voci li', v => v.map(x => x.dataset.numero)), ['1', '2']);
  await composta(p, 'elenco pieno');
  await p.click('#rev-voci li:nth-child(2) [id^=rev-nota-]'); await p.fill('#rev-nota-campo', 'Quota da rifare');
  await composta(p, 'nota da cambiare nell\'elenco');
  await p.press('#rev-nota-campo', 'Enter');
  await p.click('#rev-voci li:nth-child(2) [id^=rev-chiudi-]');
  assert.deepEqual((await oggetti(p)).at(-1).nota + (await oggetti(p)).at(-1).stato, 'Quota da rifarechiusa');
  await p.click('#rev-voci li:nth-child(1) .rev-vai');
  assert.deepEqual(await p.evaluate(() => W.selezione.elenco()), [nuove[0].id]);
  await p.click('#rev-voci li:nth-child(1) [id^=rev-elimina-]');
  assert.equal((await oggetti(p)).length, 3);
  assert.equal(await p.evaluate(() => getComputedStyle(document.getElementById('rev-barra')).display), 'none');
  // insieme agli altri pannelli, e si chiude dalla disposizione come loro
  await esegui(p, 'disposizione', { azione: 'pannello', nome: 'Revisioni', lato: 'sinistra' }); await tela(p);
  assert.ok(await p.locator('#bordo-sinistra #pannello-revisioni').isVisible());
  await composta(p, 'elenco a sinistra');
  await p.evaluate(() => dispMostra('revisioni', false));
  assert.deepEqual([await p.evaluate(() => document.body.dataset.revisioni), await p.locator('#pannello-revisioni').isVisible()], ['', false]);
  // dal foglio, con il mouse
  await esegui(p, 'tavola', { azione: 'nuova', nome: 'Pianta' }); await p.evaluate(() => tavApri(W.doc.tavole[0].id)); await tela(p);
  await riga(p, 'NT');
  await p.mouse.click(...await nelFoglio(p, [6, 2])); await riga(p, 'Dal foglio');
  const u = (await oggetti(p)).at(-1);
  assert.ok(u.nota === 'Dal foglio' && Math.hypot(u.punti[0][0] - 6, u.punti[0][1] - 2) < 0.2);
  assert.deepEqual(await p.evaluate(() => [W.finestra, W.tavola !== null]), [null, true]);
  await vai(p, 'guida/revisioni'); await composta(p, 'Guida, voce Revisioni');
  await chiudi();
});
