// Prove a schermo delle TAVOLE, in un browser vero: il foglio con le finestre, scegliere spostare e ridimensionare una finestra, entrare e
// disegnarci dentro, il pannello e i dati del cartiglio, il Tavolo, l'editor del cartiglio, la stampa di fogli diversi in un documento solo.
// Con IMMAGINI=/cartella salva alcune schermate.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pagina, riga, stato, oggetti, esegui, tela, finche, pausa, composta, finestraAperta, finestraChiusa, quieta, salvato, vai, apri, INDIRIZZO } from './banco.mjs';

const IMMAGINI = process.env.IMMAGINI;
const foto = async (p, nome) => { if (IMMAGINI) await p.screenshot({ path: path.join(IMMAGINI, 'tavole-' + nome + '.png') }); };
const fatto = async (p, nome, argomenti) => { const e = await esegui(p, nome, argomenti); assert.ok(e.ok, nome + ': ' + JSON.stringify(e)); return e.esito; };
// dove sta sullo schermo un punto del foglio, in millimetri
const suFoglio = (p, punto) => p.evaluate(q => { const r = document.getElementById('tela-sopra').getBoundingClientRect(), s = vistaSchermo(tavVistaFoglio(W), q); return [r.left + s[0], r.top + s[1]]; }, punto);
const clicFoglio = async (p, punto, altro = {}) => { const [x, y] = await suFoglio(p, punto); await p.mouse.click(x, y, altro); await tela(p); };
const trascinaFoglio = async (p, da, a) => { const u = await suFoglio(p, da), v = await suFoglio(p, a); await p.mouse.move(...u); await p.mouse.down(); await p.mouse.move((u[0] + v[0]) / 2, (u[1] + v[1]) / 2); await p.mouse.move(...v); await p.mouse.up(); await tela(p); };
const tavola = (p, i = 0) => p.evaluate(n => JSON.parse(JSON.stringify(W.doc.tavole[n])), i);
const pixel = (p, punto) => p.evaluate(q => { const s = vistaSchermo(tavVistaFoglio(W), q); return [...AREA.c.getImageData(Math.round(s[0] * AREA.dpr), Math.round(s[1] * AREA.dpr), 1, 1).data].slice(0, 3); }, punto);
const vicino = (a, b, quanto, testo) => assert.ok(Math.abs(a - b) <= quanto, `${testo}: ${a} invece di ${b}`);
// un rettangolo di 10 x 8 m con una croce, e una tavola A3 con una finestra a 1:100
async function preparata(opzioni = {}, tavolaOpzioni = {}) {
  const dati = await pagina(opzioni), { p } = dati;
  await fatto(p, 'rettangolo', { da: [0, 0], a: [10, 8] });
  await fatto(p, 'linea', { punti: [[0, 0], [10, 8]] });
  await fatto(p, 'tavola', { nome: 'Pianta', formato: 'A3', scala: 100, ...tavolaOpzioni });
  await p.click('#linguette [role="tab"]:has-text("Pianta")');
  await tela(p);
  return dati;
}

test('il foglio: carta bianca sul piano anche nel tema scuro; una finestra si sceglie, si sposta con la calamita, si ridimensiona, si annulla', async () => {
  const { p, chiudi } = await preparata();
  assert.equal(await p.evaluate(() => document.documentElement.dataset.tema), 'scuro');
  assert.deepEqual(await pixel(p, [8, 8]), [255, 255, 255], 'la carta è bianca');
  assert.deepEqual(await pixel(p, [-8, 100]), await p.evaluate(() => [1, 3, 5].map(i => parseInt(colore('--piano').slice(i, i + 2), 16))), 'intorno c\'è il piano');
  assert.equal(await p.textContent('#etichetta-vista'), 'Pianta: A3 orizzontale, scala 1:100');
  const [f] = (await tavola(p)).finestre, mezzo = [f.x + 20, f.y + 20];
  await clicFoglio(p, mezzo);
  assert.equal(await p.evaluate(() => W.scelta), f.id);
  await composta(p, 'foglio con una finestra scelta');
  await foto(p, 'foglio');
  // ridimensiona dal quadratino in alto a destra, poi sposta
  await trascinaFoglio(p, [f.x + f.largo, f.y + f.alto], [f.x + f.largo - 100, f.y + f.alto - 60]);
  let g = (await tavola(p)).finestre[0];
  vicino(g.largo, f.largo - 100, 1.5, 'larghezza'); vicino(g.alto, f.alto - 60, 1.5, 'altezza');
  assert.equal(g.scala, 100, 'ridimensionare non cambia la scala');
  await trascinaFoglio(p, mezzo, [mezzo[0] + 40, mezzo[1] + 30]);
  g = (await tavola(p)).finestre[0];
  vicino(g.x, f.x + 40, 2, 'x'); vicino(g.y, f.y + 30, 2, 'y');
  // tornando vicino al posto di prima la calamita la rimette esatta
  await trascinaFoglio(p, [g.x + 20, g.y + 20], [f.x + 21, f.y + 21]);
  g = (await tavola(p)).finestre[0];
  assert.deepEqual([g.x, g.y], [f.x, f.y], 'attirata dal margine del foglio');
  await p.keyboard.press('Control+z'); await p.keyboard.press('Control+z'); await p.keyboard.press('Control+z');
  assert.deepEqual((await tavola(p)).finestre[0], f);
  // sul foglio, fuori dalle finestre, non si disegna
  await riga(p, 'L');
  assert.equal((await stato(p)).comando, '', 'LINEA non parte');
  await chiudi();
});

for (const tema of ['light', 'dark']) test('la finestra scelta ha la sua barra, ' + tema + ': scala, blocco, entra; gli strumenti di modifica valgono per lei; Proprietà la descrive', async () => {
  const { p, chiudi } = await preparata({ tema }, { disposizione: 'affiancate' });
  const due = (await tavola(p)).finestre, mezzo = f => [f.x + f.largo / 2, f.y + 20], scelta = async () => (await tavola(p)).finestre.find(f => f.id === due[0].id);
  assert.equal(await p.isVisible('#tav-barra'), false);
  // passandoci sopra si vede quale si sceglierebbe
  await p.mouse.move(...await suFoglio(p, mezzo(due[1]))); await tela(p);
  assert.equal(await p.evaluate(() => TAV.sopra), due[1].id);
  await clicFoglio(p, mezzo(due[0]));
  await composta(p, 'barra della finestra, ' + tema); await foto(p, 'barra-' + tema);
  // la scala dal menu, una scala scritta, il blocco
  await p.click('#tav-barra-scala'); await p.click('.menu button:has-text("1:50"):not(:has-text("500"))');
  await tela(p); assert.equal((await scelta()).scala, 50); assert.equal(await p.textContent('#tav-barra-scala'), '1:50'); assert.equal(await p.textContent('#prop-finestra-scala'), '1:50');
  await p.click('#tav-barra-scala'); await p.click('.menu button:has-text("Altra scala")');
  await p.fill('dialog[open] input', '75'); await p.keyboard.press('Enter'); await finche(p, () => tavFinestra(tavAperta(W), W.scelta).scala === 75);
  await p.click('#tav-barra-blocca'); await tela(p); assert.ok((await scelta()).bloccata); assert.ok(await p.isDisabled('#tav-barra-scala'));
  await p.click('#tav-barra-blocca'); await tela(p);
  await p.click('#prop-finestra-scala'); await p.click('.menu button:has-text("1:200")'); assert.equal((await scelta()).scala, 200);
  // Sposta con due punti, Scala e Cancella dalla riga: valgono per la finestra
  const prima = await scelta();
  await riga(p, 'M'); await riga(p, '0;0'); await riga(p, '12;-7');
  assert.deepEqual([(await scelta()).x, (await scelta()).y], [prima.x + 12, prima.y - 7]);
  await riga(p, 'SC'); await riga(p, '100'); assert.equal((await scelta()).scala, 100);
  await p.click('#tav-barra-altro'); await p.click('.menu button:has-text("Duplica")');
  assert.equal((await tavola(p)).finestre.length, 3);
  await riga(p, 'E'); assert.equal((await tavola(p)).finestre.length, 2);
  // entra e torna dalla barra; nel Modello la barra non c'è
  await clicFoglio(p, mezzo(due[1])); await p.click('#tav-barra-entra'); assert.ok(await p.evaluate(() => !!W.finestra));
  await p.click('#tav-barra-esci'); assert.equal(await p.evaluate(() => W.finestra), null);
  await p.click('#linguette [role="tab"]:has-text("Modello")'); assert.equal(await p.isVisible('#tav-barra'), false);
  await chiudi();
});

test('dentro una finestra: doppio clic entra, si disegna nel Modello in scala, Esc torna al foglio; la finestra girata disegna girato', async () => {
  const { p, chiudi } = await preparata();
  const f = (await tavola(p)).finestre[0], centro = [f.x + f.largo / 2, f.y + f.alto / 2];
  const [x, y] = await suFoglio(p, centro);
  await p.mouse.dblclick(x, y); await tela(p);
  assert.equal(await p.evaluate(() => W.finestra), f.id);
  assert.match(await p.textContent('#etichetta-vista'), /^Pianta, Finestra 1: scala 1:100$/);
  assert.equal(await p.evaluate(() => document.getElementById('lavoro').dataset.foglio), 'finestra');
  await p.keyboard.press('F3');   // senza agganci
  await riga(p, 'L');
  await clicFoglio(p, centro);
  await clicFoglio(p, [centro[0] + 20, centro[1] + 10]);
  await p.keyboard.press('Enter');
  const nuova = (await oggetti(p)).at(-1);
  vicino(nuova.da[0], f.centro[0], 0.05, 'primo punto x'); vicino(nuova.da[1], f.centro[1], 0.05, 'primo punto y');
  vicino(nuova.a[0] - nuova.da[0], 2, 0.05, '20 mm a 1:100 sono 2 m'); vicino(nuova.a[1] - nuova.da[1], 1, 0.05, '10 mm sono 1 m');
  await foto(p, 'dentro');
  await p.keyboard.press('Escape'); await tela(p);
  assert.deepEqual(await p.evaluate(() => [W.finestra, W.tavola !== null]), [null, true], 'Esc riporta sul foglio');
  // girata di 90 gradi: a destra sul foglio è verso il basso o l'alto del Modello, mai di lato
  await fatto(p, 'finestratavola', { finestra: '1', angolo: 90 });
  await fatto(p, 'vai', { dove: 'finestra', finestra: '1' });
  await riga(p, 'L');
  await clicFoglio(p, centro); await clicFoglio(p, [centro[0] + 20, centro[1]]);
  await p.keyboard.press('Enter');
  const girata = (await oggetti(p)).at(-1);
  vicino(girata.a[0], girata.da[0], 0.05, 'girata: stessa x'); vicino(Math.abs(girata.a[1] - girata.da[1]), 2, 0.05, 'girata: 2 m in verticale');
  await p.click('#linguetta-modello');
  assert.deepEqual(await p.evaluate(() => [W.tavola, W.finestra, W.vista.giro || 0]), [null, null, 0], 'il Modello non resta girato');
  await chiudi();
});

test('il pannello Tavola: scala, lucidi di una finestra, disposizione e cartiglio; i dati si scrivono una volta e valgono dappertutto', async () => {
  const { p, chiudi } = await preparata({ tema: 'light' });
  const f = (await tavola(p)).finestre[0];
  await clicFoglio(p, [f.x + 20, f.y + 20]);
  await composta(p, 'pannello Tavola con una finestra scelta');
  await p.fill('#tav-scala', '50'); await p.press('#tav-scala', 'Enter'); await tela(p);
  assert.equal((await tavola(p)).finestre[0].scala, 50);
  await p.click('#pannello-tavola summary');
  await p.click('#pannello-tavola .tav-lucidi .bl >> nth=0');
  assert.deepEqual([(await tavola(p)).finestre[0].spenti.length, await p.evaluate(() => W.doc.lucidi.every(l => l.visibile))], [1, true], 'nascosto nella finestra, visibile nel disegno');
  await p.fill('#tav-x', '40'); await p.press('#tav-x', 'Tab'); await tela(p);
  assert.deepEqual([(await tavola(p)).finestre[0].x, await p.evaluate(() => document.activeElement.id)], [40, 'tav-y']);
  await p.selectOption('#tav-disposizione', 'affiancate');
  assert.equal((await tavola(p)).finestre.length, 2);
  await p.selectOption('#tav-cartiglio', 'fascia');
  assert.equal((await tavola(p)).cartiglio, 'fascia');
  await p.click('#pannello-tavola button:has-text("Dati del cartiglio")');
  await finestraAperta(p);
  await composta(p, 'dati del cartiglio');
  await p.fill('#tav-dato-committente', 'Comune di Prova'); await p.press('#tav-dato-committente', 'Tab');
  assert.equal(await p.evaluate(() => document.activeElement.id), 'tav-dato-oggetto', 'Tab passa al campo dopo');
  await p.fill('#tav-dato-titolo', 'Pianta del piano terra'); await p.press('#tav-dato-titolo', 'Tab');
  await p.fill('#tav-revisione', 'Prima emissione'); await p.press('#tav-revisione', 'Enter');
  assert.deepEqual(await p.evaluate(() => [W.doc.datiTavole.committente, W.doc.tavole[0].dati.titolo, W.doc.tavole[0].revisioni.map(r => r.sigla + ' ' + r.testo), W.doc.tavole[0].nome]), ['Comune di Prova', 'Pianta del piano terra', ['A Prima emissione'], 'Pianta']);
  await foto(p, 'dati');
  await p.click('.finestra .principale'); await finestraChiusa(p);
  await fatto(p, 'tavola', { nome: 'Seconda', formato: 'A2' });
  const scritti = await p.evaluate(() => tavCartiglioSegni(W.doc, W.doc.tavole[1]).filter(s => s.testo).map(s => s.testo));
  assert.ok(scritti.includes('Comune di Prova') && scritti.includes('Seconda') && !scritti.includes('Pianta del piano terra'), scritti.join(' | '));
  await chiudi();
});

test('il Tavolo: tutte le tavole, riordinate trascinando e dai pulsanti, doppio clic apre, le caselle vanno alla stampa', async () => {
  const { p, chiudi } = await preparata();
  await fatto(p, 'tavola', { nome: 'Prospetti', formato: 'A1', orientamento: 'verticale' });
  await fatto(p, 'tavola', { nome: 'Dettagli', formato: 'A4', orientamento: 'verticale' });
  await p.click('#apri-tavolo'); await tela(p);
  const nomi = () => p.evaluate(() => W.doc.tavole.map(t => t.nome).join(' '));
  assert.equal(await p.locator('.tavolo-carta canvas').count(), 3);
  await composta(p, 'Tavolo'); await foto(p, 'tavolo');
  const [a, c] = [await p.locator('.tavolo-carta').nth(0).boundingBox(), await p.locator('.tavolo-carta').nth(2).boundingBox()];
  await p.mouse.move(a.x + 60, a.y + 60); await p.mouse.down(); await p.mouse.move(c.x + 40, c.y + 60, { steps: 4 });
  assert.equal(await p.locator('.tavolo-carta[data-qui="prima"]').count(), 1, 'una barra dice dove cade');
  await p.mouse.move(c.x + c.width - 20, c.y + 60, { steps: 2 }); await p.mouse.up();
  assert.equal(await nomi(), 'Prospetti Dettagli Pianta');
  await p.click('[aria-label="Sposta Pianta prima"]');
  assert.equal(await nomi(), 'Prospetti Pianta Dettagli');
  await p.keyboard.press('Control+z'); await p.keyboard.press('Control+z');
  assert.equal(await nomi(), 'Pianta Prospetti Dettagli');
  await p.uncheck('[aria-label="Stampa Prospetti"]');
  await p.click('#tavolo-stampa'); await finestraAperta(p);
  assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll('.finestra [role="checkbox"]')].map(i => i.getAttribute('aria-checked') === 'true')), [true, false, true]);
  await composta(p, 'stampa di più tavole');
  await p.click('#stampa-annulla'); await finestraChiusa(p);
  await p.locator('.tavolo-carta').nth(1).dblclick({ position: { x: 60, y: 60 } }); await tela(p);
  assert.deepEqual(await p.evaluate(() => [TAVOLO.aperto, tavAperta(W).nome]), [false, 'Prospetti']);
  await riga(p, 'TAVOLO');
  assert.equal(await p.evaluate(() => TAVOLO.aperto), true);
  await p.keyboard.press('Escape');
  assert.equal(await p.evaluate(() => TAVOLO.aperto), false);
  await chiudi();
});

test('più tavole di formato diverso escono in un PDF solo, ognuna con le sue misure; un sottofondo acceso si stampa', async () => {
  const { p, chiudi } = await preparata();
  await fatto(p, 'tavola', { nome: 'Dettagli', formato: 'A4', orientamento: 'verticale' });
  await fatto(p, 'tavola', { nome: 'Grande', formato: 'A1' });
  await p.evaluate(() => { window.__stampe = 0; window.print = () => { window.__stampe++; }; });
  const esito = await esegui(p, 'stampa', { tavole: 'tutte' });
  assert.equal(esito.ok, true, JSON.stringify(esito));
  await finche(p, () => window.__stampe === 1);
  await p.emulateMedia({ media: 'print' });
  const pdf = (await p.pdf({ preferCSSPageSize: true })).toString('latin1');
  const misure = [...pdf.matchAll(/\/MediaBox\s*\[\s*0\s+0\s+([\d.]+)\s+([\d.]+)/g)].map(m => [Math.round(m[1] / 72 * 25.4), Math.round(m[2] / 72 * 25.4)]);
  assert.deepEqual(misure, [[420, 297], [210, 297], [841, 594]], 'tre pagine, nell\'ordine del Tavolo');
  await p.emulateMedia({ media: 'screen' });
  await p.evaluate(() => dispatchEvent(new Event('afterprint')));
  assert.equal(await p.locator('#stampa-carta').count(), 0);
  // un'immagine sotto il disegno: spenta non va sulla carta, accesa sì
  const dati = await p.evaluate(() => { const t = document.createElement('canvas'); t.width = 200; t.height = 100; const c = t.getContext('2d'); c.fillStyle = 'black'; c.fillRect(0, 0, 200, 100); return t.toDataURL('image/png').split(',')[1]; });
  await p.click('#linguetta-modello'); await p.click('#sottofondo-nuovo');
  const [scelta] = await Promise.all([p.waitForEvent('filechooser'), p.click('.menu button:has-text("Immagine, PDF o file di disegno")')]);
  await scelta.setFiles({ name: 'rilievo.png', mimeType: 'image/png', buffer: Buffer.from(dati, 'base64') });
  await finche(p, () => inCorso === 0 && W.doc.sottofondi.length === 1 && rifContenuto(W.doc.sottofondi[0]).stato === 'pronto', null, 20000);
  const immagini = async n => { await fatto(p, 'stampa', { tavole: 'Pianta' }); await finche(p, k => window.__stampe === k && inCorso === 0, n, 20000); return p.locator('#stampa-carta image').count(); };
  assert.equal(await immagini(2), 0);
  await fatto(p, 'finestratavola', { tavola: 'Pianta', finestra: '1', sottofondi: true });
  assert.equal(await immagini(3), 1);
  await chiudi();
});

test('l\'editor del cartiglio: un bordo trascinato, una casella nuova con un testo, salvato con un nome vale anche in un altro disegno', async () => {
  const { p, chiudi } = await preparata({}, { cartiglio: 'fascia' });
  await p.click('#pannello-tavola button:has-text("Modifica cartiglio")');
  await finche(p, () => document.querySelector('.tved-foglio'));
  // le caselle del cartiglio hanno le misure vere del disegno: possono essere più basse di un bersaglio normale; tutto il resto segue le regole
  await composta(p, 'editor').catch(e => assert.deepEqual(e.actual.filter(g => !/BUTTON#\.tved-cella/.test(g)), [], 'editor del cartiglio'));
  await foto(p, 'editor');
  const colonne = () => p.evaluate(() => TVED.c.colonne.map(c => c.largo)), prima = await colonne();
  const b = await p.locator('[data-bordo="c0"]').boundingBox(), k = await p.evaluate(() => document.querySelector('.tved-foglio').clientWidth / TVED.c.colonne.reduce((s, c) => s + c.largo, 0));
  await p.mouse.move(b.x + b.width / 2, b.y + 20); await p.mouse.down(); await p.mouse.move(b.x + b.width / 2 + 10 * k, b.y + 20, { steps: 3 }); await p.mouse.up();
  let dopo = await colonne();
  vicino(dopo[0], prima[0] + 10, 0.6, 'la prima colonna cresce di 10 mm'); vicino(dopo[1], prima[1] - 10, 0.6, 'la seconda cala');
  // da tastiera, un millimetro alla volta
  await p.focus('[data-bordo="c0"]'); await p.keyboard.press('ArrowLeft');
  vicino((await colonne())[0], dopo[0] - 1, 0.05, 'freccia');
  assert.equal(await p.evaluate(() => document.activeElement.dataset.bordo), 'c0', 'il fuoco resta sul bordo');
  await p.click('[data-cella="1-0-0"]');
  await p.click('[data-azione="dividi"]');
  await p.selectOption('[name="contenuto"]', 'testo');
  await p.fill('[name="testo"]', 'Progetto'); await p.press('[name="testo"]', 'Tab');
  await p.fill('[name="h"]', '3,5'); await p.press('[name="h"]', 'Tab');
  await finche(p, () => document.querySelector('.tved-foglio svg').textContent.includes('Progetto'));   // lasciato il campo, il disegno si rifà un istante dopo (tavDopo)
  await p.fill('[name="nome"]', 'Studio');
  await p.fill('[name="etichetta"]', 'Fase');
  await p.click('[data-azione="salva"]');   // senza lasciare prima il campo: il clic non si perde e la modifica nemmeno
  await finche(p, () => document.body.dataset.vista === 'lavoro');
  assert.deepEqual(await p.evaluate(() => [tavCartiglio(W.doc, W.doc.tavole[0].cartiglio).nome, D.imp.cartigli.map(c => c.nome)]), ['Studio', ['Studio']]);
  assert.ok(await p.evaluate(() => tavCartiglioSegni(W.doc, W.doc.tavole[0]).some(s => s.testo === 'Progetto' && s.h === 3.5) && tavCartiglioSegni(W.doc, W.doc.tavole[0]).some(s => s.testo === 'Fase')));
  // un disegno nuovo lo trova fra i suoi, e quando lo usa se lo porta dentro
  await salvato(p);
  await p.evaluate(() => nuovoDisegno()); await quieta(p);
  await finche(p, () => W && W.doc.tavole.length === 0);
  await fatto(p, 'tavola', { nome: 'Altra', cartiglio: 'Studio' });
  assert.deepEqual(await p.evaluate(() => [W.doc.tavole[0].cartiglio.toLowerCase(), (W.doc.cartigli || []).map(c => c.nome)]), ['studio', ['Studio']]);
  await chiudi();
});

test('rifare un pannello non tocca il campo in cui si scrive: restano testo, parte scelta e conferma', async () => {
  const { p, chiudi } = await preparata({}, { cartiglio: 'fascia' });
  const valore = q => p.evaluate(s => [document.activeElement === document.querySelector(s), document.querySelector(s).value], q);
  // dati del cartiglio: un campo a metà e una revisione non ancora aggiunta
  await p.click('#pannello-tavola button:has-text("Dati del cartiglio")'); await finestraAperta(p);
  await p.fill('#tav-revisione', 'Spostato un muro');
  await p.focus('#tav-dato-titolo');
  await p.keyboard.type('Pianta terra');
  await p.evaluate(() => { document.getElementById('tav-dato-oggetto').dispatchEvent(new Event('change')); });
  await pausa(50);
  assert.deepEqual([await valore('#tav-dato-titolo'), await p.inputValue('#tav-revisione')], [[true, 'Pianta terra'], 'Spostato un muro']);
  assert.equal((await tavola(p)).dati.titolo, undefined, 'a metà non si conferma');
  await p.keyboard.press('Tab');
  await finche(p, () => W.doc.tavole[0].dati.titolo === 'Pianta terra');
  await p.click('#tav-dati-fatto'); await finestraChiusa(p);
  // editor: un testo scelto si sostituisce anche se l'editor si ridisegna in mezzo
  await p.click('#pannello-tavola button:has-text("Modifica cartiglio")');
  await finche(p, () => document.querySelector('.tved-foglio'));
  await p.focus('[name="nome"]'); await p.keyboard.press('Control+A');
  await p.evaluate(() => tvedDisegna());
  await p.keyboard.type('Stu'); await p.evaluate(() => tvedDisegna()); await p.keyboard.type('dio'); await p.evaluate(() => tvedDisegna());
  assert.deepEqual(await valore('[name="nome"]'), [true, 'Studio']);
  await p.keyboard.press('Tab');
  assert.equal(await p.evaluate(() => TVED.nome), 'Studio');
  // un pannello laterale
  await p.click('.azioni a[href="#"]'); await finche(p, () => document.body.dataset.vista === 'lavoro');
  await clicFoglio(p, await p.evaluate(() => { const f = W.doc.tavole[0].finestre[0]; return [f.x + 20, f.y + 20]; }));
  const campo = await p.evaluate(() => document.querySelector('#pannello-tavola input.tav-misura').id);
  await p.focus('#' + campo); await p.keyboard.press('Control+A'); await p.keyboard.type('2'); await p.evaluate(() => pannelliAggiorna('documento')); await p.keyboard.type('5');
  assert.deepEqual(await valore('#' + campo), [true, '25']);
  await chiudi();
});

test('tablet: le tavole si guardano e il Tavolo si apre, senza cambiare nulla', async () => {
  const { p, chiudi } = await preparata();
  await salvato(p);
  await p.setViewportSize({ width: 820, height: 1180 });
  await finche(p, () => document.body.dataset.modo === 'tablet');
  await fatto(p, 'tavolo', {}); await tela(p);
  await composta(p, 'Tavolo su tablet');
  assert.equal(await p.locator('#tavolo-nuova').count(), 0);
  await foto(p, 'tavolo-tablet');
  await chiudi();
});
