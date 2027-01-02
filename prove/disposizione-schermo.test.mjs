// Prove a schermo della DISPOSIZIONE dell'interfaccia: pannelli e tavolozza che si agganciano ai quattro bordi, larghezze, schede,
// Personalizza con il mouse e da tastiera, disposizioni salvate, "Lettura" nella barra di stato.
import test from 'node:test';
import assert from 'node:assert/strict';
import { pagina, riga, finche, composta, senzaAvvio } from './banco.mjs';

const centro = async (p, sel, dx = 0.5, dy = 0.5) => { const n = p.locator(sel).first(); await n.scrollIntoViewIfNeeded(); const r = await n.boundingBox(); return [r.x + r.width * dx, r.y + r.height * dy]; };
async function trascina(p, da, a, { lascia = true } = {}) {
  await p.mouse.move(...da); await p.mouse.down();
  await p.mouse.move(da[0] + 8, da[1] + 8, { steps: 2 }); await p.mouse.move(...a, { steps: 6 });
  if (lascia) await p.mouse.up();
}
const dove = p => p.evaluate(() => Object.fromEntries(DISP_LATI.map(l => [l, [...document.querySelectorAll('#bordo-' + l + ' :is(.pannello, #tavolozza)')].filter(n => n.checkVisibility()).map(n => n.id.replace('pannello-', ''))])));
const nelGruppo = (p, id) => p.evaluate(id => [...document.querySelectorAll('[data-gruppo="' + id + '"] .strumento:not([data-altri])')].map(b => b.dataset.comando || b.id), id);

for (const tema of ['dark', 'light']) test('barre e pannelli, tema ' + tema + ': si trascinano ai quattro bordi, si allargano, restano dopo la ricarica', async () => {
  const { p, chiudi } = await pagina({ tema });
  assert.deepEqual(await dove(p), { sinistra: ['tavolozza'], alto: [], destra: ['lucidi', 'proprieta', 'sottofondi'], basso: [] });
  const era = await p.evaluate(() => W.vista.largo);
  // un clic sulla testata non sposta nulla; un trascinamento lasciato in mezzo al disegno nemmeno
  await p.click('#pannello-lucidi h2');
  await trascina(p, await centro(p, '#pannello-proprieta h2'), await centro(p, '#area'));
  assert.deepEqual((await dove(p)).destra, ['lucidi', 'proprieta', 'sottofondi']);
  // Proprietà a sinistra: il segno dice dove si aggancia, Esc rinuncia
  const sinistra = await centro(p, '#centro', 0.02);
  await trascina(p, await centro(p, '#pannello-proprieta h2'), sinistra, { lascia: false });
  assert.equal(await p.textContent('.disp-ombra'), 'Proprietà: a sinistra');
  assert.ok(await p.isVisible('.disp-segno'));
  await p.keyboard.press('Escape'); await p.mouse.up();
  assert.deepEqual((await dove(p)).sinistra, ['tavolozza']);
  await trascina(p, await centro(p, '#pannello-proprieta h2'), sinistra);
  assert.deepEqual((await dove(p)).sinistra, ['tavolozza', 'proprieta']);
  // Lucidi sotto Proprietà, nella stessa colonna
  await trascina(p, await centro(p, '#pannello-lucidi h2'), await centro(p, '#pannello-proprieta', 0.5, 0.8));
  assert.deepEqual(await dove(p), { sinistra: ['tavolozza', 'proprieta', 'lucidi'], alto: [], destra: ['sottofondi'], basso: [] });
  // la tavolozza in alto diventa una fila; Sottofondi in basso, una striscia
  await trascina(p, await centro(p, '.tavolozza-presa'), await centro(p, '#centro', 0.5, 0.03));
  await trascina(p, await centro(p, '#pannello-sottofondi h2'), await centro(p, '#centro', 0.5, 0.98));
  assert.deepEqual(await dove(p), { sinistra: ['proprieta', 'lucidi'], alto: ['tavolozza'], destra: [], basso: ['sottofondi'] });
  assert.equal(await p.getAttribute('#tavolozza', 'data-forma'), 'fila');
  // ciò che non ci sta va in "Altri strumenti"
  const altri = await p.evaluate(() => [...document.querySelectorAll('.strumento[data-comando]')].filter(b => b.hidden).map(b => COMANDI[b.dataset.comando].titolo));
  assert.ok(altri.length > 0);
  await p.click('#strumenti-altro');
  const nelMenu = await p.evaluate(() => [...document.querySelectorAll('.menu .cresce')].map(n => n.textContent));
  assert.deepEqual(altri.filter(t => !nelMenu.includes(t)), []);
  await p.keyboard.press('Escape');
  await composta(p, 'tavolozza in fila, tema ' + tema);
  if (process.env.IMMAGINI) await p.screenshot({ path: `${process.env.IMMAGINI}/disposizione-bordi-${tema}.png` });
  // la larghezza: con il mouse, da tastiera, e con un doppio clic quella di partenza
  const largo = () => p.evaluate(() => Math.round(document.querySelector('#bordo-sinistra .colonna').getBoundingClientRect().width));
  assert.equal(await largo(), 248);
  const [x, y] = await centro(p, '#bordo-sinistra .tirante');
  await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + 60, y, { steps: 4 }); await p.mouse.up();
  assert.equal(await largo(), 308);
  await p.focus('#bordo-sinistra .tirante'); await p.keyboard.press('ArrowLeft');
  assert.equal(await largo(), 300);
  assert.equal(await p.evaluate(() => document.activeElement.className), 'tirante', 'il fuoco resta sul bordo');
  await p.reload(); await senzaAvvio(p);
  assert.deepEqual(await dove(p), { sinistra: ['proprieta', 'lucidi'], alto: ['tavolozza'], destra: [], basso: ['sottofondi'] });
  assert.equal(await largo(), 300);
  await p.dblclick('#bordo-sinistra .tirante');
  assert.equal(await largo(), 248);
  await riga(p, 'DISP ripristina');
  assert.deepEqual(await dove(p), { sinistra: ['tavolozza'], alto: [], destra: ['lucidi', 'proprieta', 'sottofondi'], basso: [] });
  assert.equal(await p.evaluate(() => W.vista.largo), era);
  assert.equal(await p.evaluate(() => W.registro.fatti.length), 0, 'la disposizione non è un passo di Annulla');
  await chiudi();
});

test('assistente e Libreria restano aperti insieme, e se lo spazio manca le colonne si stringono', async () => {
  const { p, chiudi } = await pagina({ largo: 1100, alto: 700 });
  await p.click('#azione-assistente'); await p.click('#azione-libreria');
  assert.deepEqual((await dove(p)).destra, ['lucidi', 'proprieta', 'sottofondi', 'assistente', 'libreria']);
  assert.ok(await p.evaluate(() => document.getElementById('centro').offsetWidth >= 320), 'il disegno tiene il suo spazio');
  await p.click('#azione-assistente');
  assert.deepEqual((await dove(p)).destra, ['lucidi', 'proprieta', 'sottofondi', 'libreria']);
  await p.click('#menu-vista'); await p.click('.menu button:has-text("Pannelli")');
  await p.click('.menu button:has-text("Sottofondi")');
  assert.equal(await p.getAttribute('.menu button:has-text("Sottofondi")', 'aria-checked'), 'false', 'il menu resta aperto e si aggiorna');
  await p.click('.menu button:has-text("Libreria")'); await p.keyboard.press('Escape');
  assert.deepEqual((await dove(p)).destra, ['lucidi', 'proprieta']);
  assert.equal(await p.getAttribute('#azione-libreria', 'aria-pressed'), 'false');
  await chiudi();
});

for (const tema of ['dark', 'light']) test('a schede, tema ' + tema + ': File resta un menu, le altre voci diventano schede con tutti i comandi', async () => {
  const { p, chiudi } = await pagina({ tema });
  await riga(p, 'DISP schede');
  assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll('#menu button')].map(b => b.textContent)), ['File', 'Inizio', 'Edilizia', 'Annota', 'Inserisci', 'Tavole', 'Vista']);
  const visti = [];
  for (const s of ['inizio', 'edilizia', 'annota', 'inserisci', 'tavole', 'vista']) {
    await p.click('#scheda-' + s);
    assert.equal(await p.getAttribute('#scheda-' + s, 'aria-selected'), 'true');
    visti.push(...await p.evaluate(() => [...document.querySelectorAll('#tavolozza .strumento')].filter(b => !b.hidden && b.id !== 'strumenti-altro').map(b => b.dataset.comando || b.id)));
    await composta(p, 'scheda ' + s + ', tema ' + tema);
    if (process.env.IMMAGINI) await p.screenshot({ path: `${process.env.IMMAGINI}/disposizione-scheda-${s}-${tema}.png` });
  }
  // nessuna voce dei menu si perde: ogni comando di un menu è un pulsante, sta sotto il pulsante dei sottofondi o è già in barra
  const persi = await p.evaluate(visti => Object.values(VOCI_MENU).filter(v => v.menu !== 'File' && v.comando).map(v => comandoTrova(v.comando)).filter(d => !visti.includes(d.nome) && d.gruppo !== 'sottofondi' && !Object.values(AZIONI_BARRA).some(a => a.comando === d.nome)).map(d => d.nome), visti);
  assert.deepEqual(persi, []);
  assert.ok(['voce-vista-estensioni', 'voce-modifica-tutto', 'strumento-gruppo-sottofondi', 'voce-vista-personalizza'].every(id => visti.includes(id)));
  // le frecce passano da una scheda all'altra; un pulsante avvia il suo comando
  await p.focus('#scheda-vista'); await p.keyboard.press('ArrowRight');
  assert.equal(await p.evaluate(() => document.activeElement.id), 'scheda-inizio');
  await p.click('#strumento-linea');
  assert.equal(await p.evaluate(() => W.sessione.attiva().comando.nome), 'linea');
  assert.equal(await p.getAttribute('#strumento-linea', 'aria-pressed'), 'true');
  await p.keyboard.press('Escape');
  await p.click('#scheda-inserisci'); await p.click('#strumento-gruppo-sottofondi');
  assert.ok(await p.isVisible('.menu [data-comando="sottofondo-scala"]'));
  await p.keyboard.press('Escape');
  await riga(p, 'DISP classica');
  assert.ok(await p.isVisible('#menu-modifica'));
  await chiudi();
});

test('Personalizza con il mouse: pulsanti trascinati, tolti, presi dall\'elenco, gruppi spostati', async () => {
  const { p, chiudi } = await pagina({ largo: 1440, alto: 900 });
  await p.click('#strumenti-altri-disegna');   // il più apre il gruppo: l'arco è dietro
  // fuori da Personalizza un pulsante non si sposta
  await trascina(p, await centro(p, '#strumento-linea'), await centro(p, '#strumento-arco'));
  await p.keyboard.press('Escape');
  assert.equal((await nelGruppo(p, 'disegna'))[0], 'linea');
  await p.click('#menu-vista'); await p.click('.menu button:has-text("Personalizza")');
  await composta(p, 'Personalizza');
  await trascina(p, await centro(p, '#strumento-linea'), await centro(p, '#strumento-cerchio', 0.8));
  assert.deepEqual((await nelGruppo(p, 'disegna')).slice(0, 3), ['polilinea', 'cerchio', 'linea']);
  await trascina(p, await centro(p, '#strumento-arco'), await centro(p, '#area'));
  assert.ok(!(await nelGruppo(p, 'disegna')).includes('arco'));
  await p.fill('#disp-cerca', 'arco');
  assert.equal(await p.locator('#disp-comandi [data-pulsante="arco"]').count(), 1);
  await trascina(p, await centro(p, '[data-pulsante="arco"] .cresce', 0.1), await centro(p, '#strumento-testo', 0.2));
  assert.equal((await nelGruppo(p, 'annota'))[0], 'arco');
  await trascina(p, await centro(p, '[data-gruppo="annota"] h2'), await centro(p, '[data-gruppo="disegna"]', 0.5, 0.1));
  assert.equal(await p.getAttribute('.gruppo-strumenti', 'data-gruppo'), 'annota');
  // un clic su un pulsante apre le sue voci, non il comando
  await p.click('#strumento-linea');
  assert.equal(await p.evaluate(() => W.sessione.attiva() === null || !W.sessione.attiva()), true);
  await p.click('.menu button:has-text("Togli")');
  assert.equal(await p.locator('#strumento-linea').count(), 0);
  await p.click('#disp-ripristina');
  assert.equal((await nelGruppo(p, 'disegna'))[0], 'linea');
  await p.click('.avviso button');
  assert.equal(await p.locator('#strumento-linea').count(), 0, 'Ripristina si annulla');
  await p.click('#disp-fine');
  assert.ok(!await p.isVisible('#pannello-personalizza'));
  await chiudi();
});

test('Personalizza da tastiera: ogni spostamento ha la sua strada; le disposizioni si salvano con un nome', async () => {
  const { p, chiudi } = await pagina({ largo: 1440, alto: 900 });
  const premi = async (sel, ...tasti) => { await p.focus(sel); for (const t of ['Enter', ...tasti]) await p.keyboard.press(t); };
  await riga(p, 'DISP', '');
  assert.equal(await p.evaluate(() => document.activeElement.id), 'disp-cerca');
  await premi('#disp-sposta-linea', 'Enter');   // Sposta prima è spenta: il fuoco parte da Sposta dopo
  assert.equal(await p.evaluate(() => document.activeElement.id), 'disp-sposta-linea', 'il fuoco torna al pulsante');
  await premi('#disp-metti-cerchio');
  assert.ok(!(await nelGruppo(p, 'disegna')).includes('cerchio'));
  await premi('#disp-metti-cerchio');
  assert.ok((await nelGruppo(p, 'disegna')).includes('cerchio'));
  await premi('#disp-posto-lucidi', 'Enter');   // la prima voce: aggancia a sinistra
  assert.deepEqual((await dove(p)).sinistra, ['tavolozza', 'lucidi']);
  await premi('#disp-gruppo-disegna', 'ArrowDown', 'Enter');
  assert.notEqual(await p.getAttribute('.gruppo-strumenti', 'data-gruppo'), 'disegna');
  await p.focus('#disp-vedi-sottofondi'); await p.keyboard.press('Space');
  assert.ok(!(await dove(p)).destra.includes('sottofondi'));
  // salvata, ripristinata, ritrovata; e dopo la ricarica c'è ancora
  await p.fill('#disp-nome', 'Rilievo'); await p.press('#disp-nome', 'Enter');
  await riga(p, 'DISP ripristina', 'DISP apri Rilievo');
  assert.deepEqual((await dove(p)).sinistra, ['tavolozza', 'lucidi']);
  assert.deepEqual(await p.evaluate(() => D.imp.disposizioni.map(v => v.nome)), ['Rilievo']);
  await riga(p, 'DISP elimina rilievo');
  assert.deepEqual(await p.evaluate(() => D.imp.disposizioni), []);
  await chiudi();
});

test('Lettura: su un computer con la finestra piccola dice perché, e rimette gli strumenti', async () => {
  const { p, chiudi } = await pagina({ largo: 820, alto: 700 });
  assert.equal(await p.evaluate(() => document.body.dataset.modo), 'tablet');
  await composta(p, 'finestra piccola');
  await p.click('#stato-lettura');
  assert.match(await p.textContent('dialog[open]'), /820 x 700.*1000 x 560/s);
  await composta(p, 'finestra Lettura');
  await p.click('#strumenti-comunque');
  assert.equal(await p.evaluate(() => document.body.dataset.modo), 'desktop');
  assert.ok(await p.isVisible('#strumento-linea') && await p.isVisible('#comando'));
  await p.setViewportSize({ width: 1280, height: 800 });
  await finche(p, () => !document.getElementById('stato-lettura'));
  await p.setViewportSize({ width: 820, height: 700 });
  await p.click('#stato-lettura'); await p.click('#strumenti-comunque');
  assert.equal(await p.evaluate(() => document.body.dataset.modo), 'tablet');
  // allargando la finestra gli strumenti tornano da soli
  await p.setViewportSize({ width: 1280, height: 800 });
  await finche(p, () => document.body.dataset.modo === 'desktop');
  assert.equal(await p.locator('#stato-lettura').count(), 0);
  await chiudi();
});

test('Impostazioni: la sezione Disposizione cambia aspetto e apre Personalizza', async () => {
  const { p, chiudi } = await pagina();
  await p.click('#ingranaggio');
  await p.click('#disposizione summary');
  await p.click('#disposizione-schede');
  assert.equal(await p.evaluate(() => D.imp.disposizione.aspetto), 'schede');
  await composta(p, 'Impostazioni, Disposizione');
  await p.click('#imp-personalizza');
  await finche(p, () => document.body.dataset.personalizza === 'si');
  assert.ok(await p.isVisible('#scheda-inizio'));
  await chiudi();
});

test('a 1280 x 800 la tavolozza non scorre e ogni comando si raggiunge: i meno usati e quelli che non ci stanno sono in "Altri"; i menu ci stanno', async () => {
  const { p, chiudi } = await pagina({ largo: 1280, alto: 800 });
  assert.deepEqual(await p.evaluate(() => [innerWidth, innerHeight]), [1280, 800]);
  const misure = () => p.evaluate(() => { const g = document.querySelector('#tavolozza .gruppi'); return g.scrollHeight - g.clientHeight; });
  assert.equal(await misure(), 0);
  // pulsanti in vista, menu "Altri" e gruppi raccolti: insieme danno tutti i comandi
  const mancano = await p.evaluate(() => {
    const ci = new Set([...document.querySelectorAll('#tavolozza .strumento')].flatMap(b => (b.hidden ? [] : b.dispAltri ? b.dispAltri().map(v => v.comando) : [b.dataset.comando])));
    for (const g of dispStrumenti(dispAttuale())) if (g.raccolto) g.comandi.forEach(c => ci.add(c.nome));
    return dispStrumenti(dispAttuale()).flatMap(g => g.comandi.map(c => c.nome)).filter(n => !ci.has(n));
  });
  assert.deepEqual(mancano, []);
  // chiuso, un gruppo sta su una riga sola; il più lo apre sul posto e resta aperto anche dopo la ricarica
  const vede = () => p.evaluate(() => { const b = [...document.querySelectorAll('[data-gruppo="disegna"] .strumento')].filter(n => !n.hidden); return [b.length, new Set(b.map(n => n.offsetTop)).size, document.getElementById('strumenti-altri-disegna').getAttribute('aria-expanded')]; });
  assert.deepEqual(await vede(), [4, 1, 'false']);
  await p.click('#strumenti-altri-disegna'); await composta(p, 'gruppo Disegna aperto');
  const aperto = await vede(); assert.ok(aperto[0] > 8 && aperto[1] > 2 && aperto[2] === 'true', String(aperto));
  assert.deepEqual(await p.evaluate(() => D.imp.gruppiAperti), ['disegna']);
  await p.click('#strumento-ellisse');
  assert.equal(await p.evaluate(() => W.sessione.attiva().comando.nome), 'ellisse'); await p.keyboard.press('Escape'); await p.keyboard.press('Escape');
  // da Personalizza un comando esce da "Altri" e diventa un pulsante
  await p.evaluate(() => dispPersonalizza(true));
  await p.click('#strumento-ellisse'); await p.locator('.menu > button', { hasText: 'Metti fra i pulsanti' }).click();
  assert.ok((await nelGruppo(p, 'disegna')).includes('ellisse'));
  await p.evaluate(() => dispPersonalizza(false)); await p.click('#strumenti-altri-disegna');
  assert.equal(await misure(), 0);
  for (const menu of ['file', 'modifica', 'vista', 'inserisci', 'formato', 'strumenti', 'aiuto']) {
    await p.click('#menu-' + menu);
    assert.ok(await p.evaluate(() => { const r = document.querySelector('.menu').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && document.querySelector('.menu').scrollHeight <= document.querySelector('.menu').clientHeight + 1; }), menu + ' sta nello schermo');
    await p.keyboard.press('Escape');
  }
  await p.click('#menu-modifica'); await p.locator('.menu > button', { hasText: 'Altre modifiche' }).click(); await composta(p, 'Altre modifiche');
  await p.locator('.menu > button', { hasText: 'Spezza' }).click();
  assert.equal(await p.evaluate(() => W.sessione.attiva().comando.nome), 'spezza');
  await chiudi();
});
