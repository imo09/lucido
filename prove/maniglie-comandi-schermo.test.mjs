// Prove a schermo dei comandi aggiunti a disegno e modifica: tavolozza e menu in uno schermo alto 800 px, resa dei tipi nuovi, Ctrl+C e
// Ctrl+V fra due disegni e fra due schede, testo su più righe scritto nelle Proprietà.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { pagina, riga, stato, oggetti, clicDisegno, tinta, esegui, tela, composta, finche, senzaAvvio, INDIRIZZO } from './banco.mjs';

const tondo = v => JSON.parse(JSON.stringify(v, (k, n) => (typeof n === 'number' ? Math.round(n * 1000) / 1000 + 0 : n)));
const scatto = (p, nome) => process.env.IMMAGINI && p.screenshot({ path: path.join(process.env.IMMAGINI, nome + '.png') });
const errori = p => p.evaluate(() => W.sessione.storia.filter(r => r.tipo === 'errore').map(r => r.testo));

test('a 1280 x 800 la tavolozza sta senza scorrere e i menu Modifica, Inserisci e Formato hanno le voci nuove dentro lo schermo', async () => {
  const { p, chiudi } = await pagina({ largo: 1280, alto: 800 });
  const t = await p.evaluate(() => { const e = document.querySelector('.strumento').closest('[id]').parentElement, x = [...document.querySelectorAll('.strumento')].map(b => b.getBoundingClientRect().bottom); return { fine: Math.max(...x), limite: document.getElementById('lavoro').getBoundingClientRect().bottom, scorre: e.scrollHeight > e.clientHeight + 1 }; });
  assert.ok(t.fine <= t.limite, JSON.stringify(t));
  for (const nome of ['serie', 'stira', 'unisci', 'paragrafo', 'direttrice']) assert.ok(await p.$('#strumento-' + nome), nome);
  for (const nome of ['spezza', 'ellisse', 'incolla', 'maniglia']) assert.equal(await p.isVisible('#strumento-' + nome), false, nome + ' sta nel menu e dietro il più del suo gruppo');
  for (const [menu, voci] of [['modifica', ['serie', 'stira', 'allinea', 'unisci', 'cima', 'spezza', 'dividi', 'copia-appunti', 'taglia-appunti', 'incolla', 'vertice']], ['inserisci', ['ellisse', 'poligono', 'punto', 'retta', 'paragrafo', 'direttrice']], ['formato', ['copia-proprieta', 'ordine']]]) {
    await p.click('#menu-' + menu);
    const leggi = () => p.evaluate(() => { const m = [...document.querySelectorAll('.menu')].at(-1), r = m.getBoundingClientRect(); return { fine: r.bottom, scorre: m.scrollHeight > m.clientHeight + 1, voci: [...m.querySelectorAll('[data-comando]')].map(v => v.dataset.comando) }; }), visto = await leggi();
    // i comandi meno usati stanno in un sottomenu
    for (const sotto of { modifica: ['Altre modifiche'], inserisci: ['Altre figure'] }[menu] || []) {
      await p.locator('.menu > button', { hasText: sotto }).click();
      const dentro = await leggi(); assert.ok(dentro.fine <= 800 && !dentro.scorre, sotto); visto.voci.push(...dentro.voci);
      await p.keyboard.press('Escape'); if (!await p.$('.menu')) await p.click('#menu-' + menu);
    }
    for (const v of voci) assert.ok(visto.voci.includes(v), menu + ': ' + v);
    await scatto(p, 'menu-' + menu);
    assert.ok(visto.fine <= 800 && !visto.scorre, menu + ' ' + JSON.stringify(visto));
    await p.locator('.menu [role="menuitem"]').last().scrollIntoViewIfNeeded(); assert.ok(await p.locator('.menu [role="menuitem"]').last().isVisible());
    await p.keyboard.press('Escape');
  }
  await chiudi();
});

for (const tema of ['dark', 'light']) test('i tipi nuovi si vedono, si scelgono e si leggono nelle proprietà, tema ' + tema, async () => {
  const { p, chiudi } = await pagina({ tema });
  await riga(p, 'REC 0;0 8;5', 'EL 2;3,5 3,5;3,5 0,8', 'POL 6 5;3,5 5,9;3,5', 'PT 1;1 2;1', '', 'XL O 0;2', '');
  await riga(p, 'MT 4;1,5 0,25', 'Pavimento in legno', 'spessore 2 cm', 'posa a correre', '');
  await riga(p, 'LE 2;3,5 1;5,8', '', 'Vasca ovale', 'da ordinare', ''); await riga(p, 'LE P P 5;3,5 6,5;5,8', '', 'Tavolo', '');
  const c = tondo((await esegui(p, 'poligono', { lati: 3, centro: [10, 1], punto: [11, 1] })).ok); assert.equal(c, true);
  await riga(p, 'Z E'); await tela(p);
  assert.deepEqual(await errori(p), []);
  assert.equal(await tinta(p, [3.5, 3.5], ['ink-nero', 'tavolo']), 'ink-nero');
  if (tema === 'light') {   // il DWG scritto si rilegge per controllo: nulla manca, e le scritte ci sono
    const dwg = await p.evaluate(async () => { const c = CONVERTITORI.dwg; await c.carica(); const e = await dwgScrivi(W.doc), d = await dwgLeggi(e.dati.slice().buffer); return { mancano: e.rapporto.mancano, testi: d.doc.oggetti.filter(o => o.tipo === 'testo').map(o => o.testo).sort(), tipi: [...new Set(d.doc.oggetti.map(o => o.tipo))].sort() }; });
    assert.deepEqual(dwg.mancano, {}); assert.deepEqual(dwg.testi, ['Pavimento in legno', 'Tavolo', 'Vasca ovale', 'da ordinare', 'posa a correre', 'spessore 2 cm']);
    assert.ok(dwg.tipi.includes('polilinea') && dwg.tipi.includes('linea'));
  }
  await clicDisegno(p, [2, 4.3]); assert.equal(await p.evaluate(() => docOggetto(W.doc, W.selezione.elenco()[0]).tipo), 'ellisse');
  await tela(p); await composta(p, 'ellisse scelta'); await scatto(p, 'tipi-nuovi-' + tema);
  await chiudi();
});

test('Ctrl+C, un altro disegno, Ctrl+V: gli oggetti seguono il cursore e portano lucidi e blocchi; Ctrl+X toglie', async () => {
  const { p, contesto, chiudi } = await pagina();
  await esegui(p, 'lucido', { azione: 'nuovo', nome: 'SPECIALE', colore: 'verde' });
  await p.evaluate(() => W.registro.esegui('P', t => { const l = W.doc.lucidi.find(x => x.nome === 'SPECIALE').id, m = t.aggiungi({ tipo: 'muro', da: [0, 0], a: [4, 0], spessore: 0.3, lucido: l }); t.aggiungi({ tipo: 'porta', pos: [1, 0], larghezza: 0.8, muro: m }); }));
  await riga(p, 'Z E'); await clicDisegno(p, [7, 3]);
  await p.evaluate(() => W.selezione.solo(W.doc.oggetti.map(o => o.id)));
  await p.focus('#comando'); await p.keyboard.press('Control+c');
  assert.match((await stato(p)).storia.at(-1), /2 oggetti copiati negli appunti/);
  // un altro disegno della stessa scheda
  await p.evaluate(() => nuovoDisegno('Secondo')); await finche(p, () => W.doc.nome === 'Secondo');
  assert.equal((await oggetti(p)).length, 0);
  await p.keyboard.press('Control+v');
  assert.deepEqual([(await stato(p)).comando, (await stato(p)).richiesta], ['incolla', 'punto']);
  assert.ok(await p.evaluate(() => W.sessione.anteprima([1, 1]).length) >= 2);
  await scatto(p, 'incolla'); await clicDisegno(p, [2, 1]);
  const [m, d] = await oggetti(p); assert.equal(d.muro, m.id); assert.equal((await stato(p)).passi.length, 1);
  assert.equal(await p.evaluate(id => W.doc.lucidi.find(l => l.id === id).nome, m.lucido), 'SPECIALE');
  // un'altra scheda: la memoria dell'app è vuota, il testo arriva dagli appunti del sistema
  const altra = await contesto.newPage(); await altra.goto(INDIRIZZO, { waitUntil: 'domcontentloaded' }); await altra.mouse.click(5, 5); await senzaAvvio(altra);
  await altra.evaluate(() => nuovoDisegno('Terzo')); await finche(altra, () => W.doc.nome === 'Terzo');
  assert.equal(await altra.evaluate(() => MOD_APPUNTI.dati), null);
  await altra.keyboard.press('Control+v'); await finche(altra, () => W.sessione.attiva()); await riga(altra, 'O');
  assert.deepEqual([(await oggetti(altra)).length, tondo((await oggetti(altra))[0].da)], [2, [0, 0]]);
  await altra.close();
  // taglia, e Annulla rimette
  await p.evaluate(() => W.selezione.solo(W.doc.oggetti.map(o => o.id))); await p.keyboard.press('Control+x'); assert.equal((await oggetti(p)).length, 0);
  await p.keyboard.press('Control+z'); assert.equal((await oggetti(p)).length, 2);
  // in un campo di testo copia e incolla restano quelli del browser, e un testo qualunque non avvia nulla
  await p.evaluate(() => { W.selezione.svuota(); }); await p.fill('#comando', '12;34'); await p.locator('#comando').selectText(); await p.press('#comando', 'Control+c'); await p.fill('#comando', ''); await p.press('#comando', 'Control+v');
  assert.deepEqual([await p.inputValue('#comando'), (await stato(p)).comando], ['12;34', '']);
  await chiudi();
});

test('un testo su più righe si corregge nelle Proprietà senza perdere gli a capo', async () => {
  const { p, chiudi } = await pagina();
  await riga(p, 'MT 1;1 0,2', 'Prima', 'Seconda', '');
  await p.evaluate(() => W.selezione.solo([W.doc.oggetti[0].id])); await tela(p);
  const campo = '#prop-campo-testo'; await p.click('#prop-testo');
  assert.equal(await p.evaluate(c => document.querySelector(c).tagName, campo), 'TEXTAREA');
  assert.equal(await p.inputValue(campo), 'Prima\nSeconda');
  await composta(p, 'campo di più righe'); await scatto(p, 'proprieta-righe');
  await p.press(campo, 'Control+End'); await p.press(campo, 'Shift+Enter'); await p.type(campo, 'Terza'); await p.press(campo, 'Enter');
  assert.equal((await oggetti(p))[0].testo, 'Prima\nSeconda\nTerza');
  await chiudi();
});
