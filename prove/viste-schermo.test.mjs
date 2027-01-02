// Prove a schermo delle VISTE: cubo di navigazione, vista 3D con la stessa selezione, comandi SZ e VS, ritorno alla pianta, senza rete, al tocco.
import test from 'node:test';
import assert from 'node:assert/strict';
import { pagina, riga, stato, oggetti, clicDisegno, esegui, tela, composta, finche, scarico, avvisoIntero } from './banco.mjs';

async function casa(p, { tetto = true } = {}) {
  await esegui(p, 'muro', { punti: [[0, 0], [8, 0], [8, 6], [0, 6]], chiudi: true, spessore: 0.3, filo: 'destra' });
  await esegui(p, 'finestra', { punto: [3, 0], larghezza: 1.2, altezza: 1.4, davanzale: 0.9 });
  if (tetto) await esegui(p, 'tetto', { punto: [4, 3], spessore: 0.2 });
  await esegui(p, 'zoom', { modo: 'finestra', da: [-3, -3], a: [12, 9] });
}
const fermo = p => finche(p, () => TREDI.aperta && TREDI.resa && TREDI.pezzi.length && !TREDI.moto && !TREDI.daFare && !CUBO.daFare, null, 20000);
const voce = (p, nome) => p.getByText(nome).last().click({ timeout: 5000 });
const guarda = p => p.evaluate(() => [Math.round(CUBO.dir) % 360, Math.round(CUBO.alz)]);
// clic sul cubo nel punto che mostra la direzione n
const sulCubo = (p, n) => p.evaluate(n => { const { destra, su } = cuboAssi(CUBO.dir, CUBO.alz), r = CUBO.tela.getBoundingClientRect(); return [r.left + r.width * (0.5 + v3Scalare(n, destra) * CUBO_RAGGIO), r.top + r.height * (0.5 - v3Scalare(n, su) * CUBO_RAGGIO)]; }, n);
// dove si vede un punto del disegno nella vista 3D
const inTredi = (p, q) => p.evaluate(q => { trediOcchio(); const v = new TREDI.T.Vector3(...q).project(TREDI.vede), r = TREDI.tela.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; }, q);

for (const tema of ['light', 'dark']) test('cubo e vista 3D, ' + tema + ': facce, spigoli, trascinamento, selezione in comune, proprietà, piani, ritorno alla pianta com\'era', async () => {
  const { p, chiudi } = await pagina({ tema });
  assert.equal(await p.isVisible('#cubo'), false, 'senza edificio il cubo non c\'è');
  await casa(p); await tela(p); assert.equal(await p.isVisible('#cubo'), true); assert.deepEqual(await guarda(p), [90, 90]);
  await composta(p, 'cubo sulla pianta ' + tema);
  const pianta = () => p.evaluate(() => JSON.stringify(W.vista)), prima = await pianta();
  await p.mouse.click(...await sulCubo(p, [-0.85, -0.85, 1]));   // il vertice in basso a sinistra della faccia Alto
  await fermo(p); assert.deepEqual(await guarda(p), [45, 35]); assert.equal(await p.isVisible('#etichetta-vista'), false); await composta(p, 'vista 3D ' + tema);
  await p.mouse.click(...await sulCubo(p, [0, -1, 0])); await fermo(p); assert.deepEqual(await guarda(p), [90, 0]);
  assert.equal(await p.evaluate(() => TREDI.vede === TREDI.occhio.dritto), true, 'di fronte si guarda senza prospettiva');
  // un clic sceglie, con Maiusc si aggiunge; Proprietà cambia l'oggetto e il 3D si rifà
  const muri = (await oggetti(p)).filter(o => o.tipo === 'muro').map(o => o.id), scelti = () => p.evaluate(() => [...W.selezione.elenco()]);
  await p.mouse.click(...await inTredi(p, [6, 0, 1.5])); assert.deepEqual(await scelti(p), [muri[0]]); assert.match(await p.textContent('#pannello-proprieta'), /Muro/);
  await p.keyboard.down('Shift'); await p.mouse.click(...await inTredi(p, [6, 0, 2.8])); await p.keyboard.up('Shift'); assert.equal((await scelti(p)).length, 2);
  const triangoli = () => p.evaluate(() => TREDI.pezzi.map(o => o.geometry.getAttribute('position').count).join()), t0 = await triangoli();
  await esegui(p, 'finestra', { punto: [6, 0], larghezza: 1, altezza: 1.4, davanzale: 0.9 }); await fermo(p); assert.notEqual(await triangoli(), t0); await riga(p, 'U'); await fermo(p); assert.equal(await triangoli(), t0);
  await p.mouse.click(...await inTredi(p, [9.5, 0, 4.5])); assert.deepEqual(await scelti(p), []);
  // trascinare gira, il tasto destro sposta, la rotella ingrandisce
  const [x, y] = await inTredi(p, [4, 0, 1.5]), centro = () => p.evaluate(() => [...TREDI.centro, TREDI.dist]);
  await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x - 100, y + 60, { steps: 4 }); await p.mouse.up(); await fermo(p); assert.deepEqual(await guarda(p), [125, 21]);
  const c0 = await centro(); await p.mouse.move(x, y); await p.mouse.down({ button: 'right' }); await p.mouse.move(x + 80, y, { steps: 3 }); await p.mouse.up({ button: 'right' }); const c1 = await centro(); assert.notDeepEqual(c1.slice(0, 3), c0.slice(0, 3));
  await p.mouse.wheel(0, -400); await finche(p, d => TREDI.dist < d, c1[3]);
  // il menu accanto al cubo: fino a un piano, senza copertura
  const conTetto = () => p.evaluate(() => trediCorpi().some(c => c.tipo === 'tetto')); assert.equal(await conTetto(), true);
  await p.click('#cubo-viste'); await voce(p, 'senza copertura'); await fermo(p); assert.equal(await conTetto(), false);
  await composta(p, 'vista 3D senza copertura ' + tema);
  // dall'alto si torna alla pianta, com'era
  await p.click('#cubo-viste'); await voce(p, 'Assonometria'); await fermo(p);
  await p.mouse.click(...await sulCubo(p, [0, 0, 1])); await finche(p, () => !TREDI.aperta); assert.equal(await p.isVisible('#tredi'), false); assert.equal(await pianta(), prima);
  await p.evaluate(() => W.selezione.svuota()); await chiudi();
});

test('comandi: 3D apre e chiude; un comando che chiede un punto torna in pianta; SZ e VS guidati; prospetto che segue il modello; IFC dal menu File', async () => {
  const { p, chiudi } = await pagina({ tema: 'light' });
  await riga(p, '3D'); await finche(p, () => /non c'è ancora un edificio/.test(document.getElementById('tredi-messaggio').textContent), null, 20000); await riga(p, '3D'); assert.equal(await p.evaluate(() => TREDI.aperta), false);
  await casa(p); await riga(p, '3D'); await fermo(p);
  await riga(p, 'L'); assert.equal(await p.evaluate(() => TREDI.aperta), false); await avvisoIntero(p, 'Linea si dà in pianta'); await p.keyboard.press('Escape');
  await riga(p, 'SZ'); assert.match((await stato(p)).invito, /^SEZIONE/);
  await clicDisegno(p, [3, -1]); await clicDisegno(p, [3, 7]); await clicDisegno(p, [0, 3]); await riga(p, '', '');
  assert.deepEqual((await oggetti(p)).slice(-2).map(o => o.tipo).sort(), ['sezione', 'vista']);
  await riga(p, 'VS', 'P', ''); assert.equal((await oggetti(p)).filter(o => o.tipo === 'vista').length, 5);
  await esegui(p, 'zoom', { modo: 'estensioni' }); await tela(p); await composta(p, 'sezione e prospetti');
  const sud = (await oggetti(p)).find(o => o.tipo === 'vista' && o.genere === 'prospetto' && o.direzione === 90), quante = () => p.evaluate(id => oggettoPrimitive(W.doc, docOggetto(W.doc, id)).length, sud.id), q0 = await quante();
  await esegui(p, 'finestra', { punto: [6, 0], larghezza: 1, altezza: 1.4, davanzale: 0.9 }); await tela(p); assert.ok(await quante() > q0);
  // un edificio che costa: le viste si rifanno quando ci si ferma, non a ogni gesto
  await p.evaluate(() => { VST_PIGRO.tempo = 900; }); const q1 = await quante(); await esegui(p, 'finestra', { punto: [1.2, 0], larghezza: 0.8, altezza: 1.4, davanzale: 0.9 }); assert.equal(await quante(), q1); await finche(p, ([id, n]) => oggettoPrimitive(W.doc, docOggetto(W.doc, id)).length > n, [sud.id, q1]);
  const { testo } = await scarico(p, () => p.evaluate(() => scaricaDisegno('ifc'))); assert.match(testo, /^ISO-10303-21;[\s\S]*IFCWINDOW/);
  await chiudi();
});

test('senza rete la prima volta lo dice e torna alla pianta; su telefono si guarda e si gira con il dito', async () => {
  const a = await pagina({ tema: 'light' }); await casa(a.p); await a.contesto.setOffline(true);
  await riga(a.p, '3D'); await avvisoIntero(a.p, 'Per la prima vista 3D serve la rete'); assert.equal(await a.p.evaluate(() => TREDI.aperta), false);
  await a.contesto.setOffline(false); await riga(a.p, '3D'); await fermo(a.p); await a.chiudi().catch(e => { if (!/ERR_INTERNET_DISCONNECTED|Failed to/.test(e.message)) throw e; });
  const t = await pagina({ tema: 'dark', largo: 390, alto: 844, tocco: true }); await casa(t.p); await tela(t.p); await composta(t.p, 'cubo su telefono');
  await t.p.tap('#cubo-viste'); await t.p.getByText('Assonometria', { exact: true }).tap(); await fermo(t.p); await composta(t.p, 'vista 3D su telefono'); await t.p.tap('#tredi-pianta'); assert.equal(await t.p.evaluate(() => TREDI.aperta), false); await t.chiudi();
});
