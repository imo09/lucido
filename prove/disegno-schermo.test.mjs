// Prove a schermo del modulo DISEGNO, MODIFICA E AGGANCI, in un browser vero: strumenti nella tavolozza e nei menu, comandi fatti
// con il mouse, agganci con il loro segno, interruttori AGGANCIO e POLARE, resa di quote e tratteggi, misure al tocco.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { pagina, riga, stato, oggetti, schermoDi, clicDisegno, tinta, esegui, tela, composta, strumento } from './banco.mjs';

const tondo = v => JSON.parse(JSON.stringify(v, (k, n) => (typeof n === 'number' ? Math.round(n * 1000) / 1000 + 0 : n)));
const IMMAGINI = process.env.IMMAGINI;
const ultimo = async p => (await oggetti(p)).at(-1);
// porta il mouse a qualche pixel da un punto del disegno e aspetta che la tela di sopra sia ridisegnata
async function vicinoA(p, punto, [dx, dy] = [4, 3]) {
  const [x, y] = await schermoDi(p, punto);
  await p.mouse.move(x + dx, y + dy);
  await tela(p);
  return [x + dx, y + dy];
}
const aggancio = p => p.evaluate(() => document.getElementById('lavoro').dataset.aggancio || null);
// quanti pixel della tela di sopra, intorno a un punto del disegno, hanno il colore dell'evidenza: è il segno dell'aggancio
const segno = (p, punto) => p.evaluate(q => {
  const s = vistaSchermo(W.vista, q), d = AREA.cs.getImageData(Math.round((s[0] - 9) * AREA.dpr), Math.round((s[1] - 9) * AREA.dpr), Math.round(18 * AREA.dpr), Math.round(18 * AREA.dpr)).data;
  const [r, g, b] = [1, 3, 5].map(i => parseInt(colore('--evidenza').slice(i, i + 2), 16));
  let quanti = 0;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200 && Math.abs(d[i] - r) + Math.abs(d[i + 1] - g) + Math.abs(d[i + 2] - b) < 40) quanti++;
  return quanti;
}, punto);

test('strumenti del modulo: tavolozza, menu, interruttori attivi; un rettangolo e una polilinea con il mouse', async () => {
  const { p, chiudi } = await pagina();
  const attesi = ['polilinea', 'arco', 'rettangolo', 'tratteggio', 'sposta', 'copia', 'ruota', 'specchia', 'scala', 'offset', 'taglia', 'estendi', 'raccorda', 'esplodi', 'testo', 'quota', 'misura', 'area'];
  const trovati = await p.evaluate(() => [...document.querySelectorAll('.strumento')].map(b => [b.dataset.comando, b.getAttribute('aria-label'), !!b.querySelector('svg path, svg')]));
  for (const nome of attesi) assert.ok(trovati.some(([n, etichetta, disegno]) => n === nome && /\(\w+\)$/.test(etichetta) && disegno), 'strumento ' + nome + ' con nome, sigla e icona');
  await composta(p, 'area di lavoro con gli strumenti del modulo');
  // gli interruttori non sono più "non ancora attivi"
  const titoli = await p.evaluate(() => ['aggancio', 'polare'].map(id => [document.getElementById('stato-' + id).title, document.getElementById('stato-' + id).getAttribute('aria-pressed')]));
  assert.deepEqual(titoli, [['Aggancia il punto a estremi, punti medi, centri, quadranti, punti di inserimento, intersezioni, perpendicolari, tangenti, punti vicini e punti dei sottofondi (F3)', 'true'], ['Guida il punto lungo le direzioni a multipli di 45 gradi (F10)', 'false']]);
  // i menu portano ai comandi
  for (const [menu, comando, raccolta] of [['Inserisci', 'quota', 'Quote'], ['Modifica', 'raccorda'], ['Strumenti', 'misura']]) {
    await p.click(`#menu button:has-text("${menu}")`);
    if (raccolta) await p.locator('.menu > button', { hasText: raccolta }).click();   // le quote stanno insieme in un sottomenu
    assert.ok(await p.isVisible(`[role="menuitem"][data-comando="${comando}"]`), menu + ' > ' + comando);
    await p.keyboard.press('Escape');
  }
  await p.click('#menu button:has-text("Strumenti")');
  await p.click('[role="menuitem"][data-comando="area"]');
  assert.deepEqual((({ comando, invito }) => [comando, invito])(await stato(p)), ['area', 'AREA  Primo punto [Oggetto]:']);
  await p.keyboard.press('Escape');
  // rettangolo dalla tavolozza, con due clic lontani da tutto
  await p.click(await strumento(p, 'rettangolo'));
  assert.equal(await p.getAttribute('#strumento-rettangolo', 'aria-pressed'), 'true');
  await clicDisegno(p, [1, 1]); await clicDisegno(p, [5, 4]);
  assert.deepEqual(tondo((({ tipo, punti, chiusa }) => [tipo, punti, chiusa])(await ultimo(p))), ['polilinea', [[1, 1], [5, 1], [5, 4], [1, 4]], true]);
  // polilinea: tre clic e il tasto destro
  await p.click('#strumento-polilinea');
  await clicDisegno(p, [7, 1]); await clicDisegno(p, [8, 2]); await clicDisegno(p, [9, 1]);
  const [x, y] = await schermoDi(p, [9.5, 3]);
  await p.mouse.click(x, y, { button: 'right' });
  const s = await stato(p);
  assert.deepEqual([s.comando, s.oggetti, s.passi], ['', 2, ['Rettangolo', 'Polilinea']]);
  assert.deepEqual(tondo((await ultimo(p)).punti), [[7, 1], [8, 2], [9, 1]]);
  await chiudi();
});

test('agganci con il mouse: estremo, medio, centro, intersezione, perpendicolare, vicino; segno a schermo; F3 li spegne', async () => {
  const { p, chiudi } = await pagina();
  await riga(p, 'L 1;1 5;1', '', 'L 4;0 4;3', '', 'C 7;3 1');
  await riga(p, 'L');
  assert.equal(await aggancio(p), null);
  await vicinoA(p, [5, 1]);
  assert.equal(await aggancio(p), 'estremo');
  assert.equal((await stato(p)).coordinate, 'X 5,00  Y 1,00  m', 'le coordinate sono quelle del punto agganciato');
  assert.ok(await segno(p, [5, 1]) > 20, 'il segno si vede sul punto');
  if (IMMAGINI) await p.screenshot({ path: path.join(IMMAGINI, 'aggancio-estremo.png') });
  await vicinoA(p, [3, 1]); assert.equal(await aggancio(p), 'medio');
  await vicinoA(p, [4, 1]); assert.equal(await aggancio(p), 'intersezione');
  await vicinoA(p, [7, 3]); assert.equal(await aggancio(p), 'centro');
  await vicinoA(p, [8, 3]); assert.equal(await aggancio(p), 'quadrante');
  await vicinoA(p, [2.2, 1]); assert.equal(await aggancio(p), 'vicino');
  await vicinoA(p, [6, 5]); assert.equal(await aggancio(p), null, 'lontano dagli oggetti il punto è libero');
  assert.equal(await segno(p, [5, 1]), 0);
  // il clic cade sul punto agganciato, non sotto il mouse
  const [mx, my] = await vicinoA(p, [5, 1]);
  await p.mouse.click(mx, my);
  await vicinoA(p, [4, 1.02], [5, 0]);   // vicino all'incrocio vince l'intersezione, anche con un punto di partenza
  assert.equal(await aggancio(p), 'intersezione');
  const [qx, qy] = await vicinoA(p, [7, 4]);
  assert.equal(await aggancio(p), 'quadrante');
  await p.mouse.click(qx, qy);
  await p.keyboard.press('Escape');
  assert.deepEqual(tondo((({ da, a }) => [da, a])(await ultimo(p))), [[5, 1], [7, 4]]);
  // perpendicolare: da un punto sopra la linea orizzontale, il cursore vicino al piede
  await riga(p, 'L 2,2;2,5');
  await vicinoA(p, [2.2, 1], [3, 4]);
  assert.equal(await aggancio(p), 'perpendicolare');
  assert.equal((await stato(p)).coordinate, 'X 2,20  Y 1,00  m');
  await p.keyboard.press('Escape');
  // F3 spegne gli agganci, anche a comando in corso: il clic resta dov'è il mouse
  await riga(p, 'L');
  await p.keyboard.press('F3');
  assert.equal(await p.getAttribute('#stato-aggancio', 'aria-pressed'), 'false');
  const [lx, ly] = await vicinoA(p, [1, 1], [5, -4]);
  assert.equal(await aggancio(p), null);
  await p.mouse.click(lx, ly);
  await clicDisegno(p, [1, 3.5]);
  await p.keyboard.press('Escape');
  const libera = await ultimo(p);
  assert.ok(Math.hypot(libera.da[0] - 1, libera.da[1] - 1) > 0.02, 'senza agganci il punto non è stato portato sull\'estremo');
  await p.click('#stato-aggancio');
  assert.equal(await p.getAttribute('#stato-aggancio', 'aria-pressed'), 'true');
  // senza un comando che chiede un punto gli agganci non si vedono
  await vicinoA(p, [5, 1]);
  assert.equal(await aggancio(p), null);
  await chiudi();
});

test('POLARE: guida a 45 gradi con il suo segno, la misura scritta va nella direzione presa; ORTO e POLARE si escludono', async () => {
  const { p, chiudi } = await pagina();
  await p.keyboard.press('F10');
  assert.equal(await p.getAttribute('#stato-polare', 'aria-pressed'), 'true');
  await riga(p, 'L 1;1');
  await vicinoA(p, [4, 4], [6, 0]);
  assert.equal(await aggancio(p), 'polare');
  if (IMMAGINI) await p.screenshot({ path: path.join(IMMAGINI, 'polare.png') });
  await riga(p, '2');   // una misura sola: 2 m lungo la diagonale
  let l = await ultimo(p);
  assert.deepEqual(tondo(l.a), tondo([1 + Math.SQRT2, 1 + Math.SQRT2]));
  const [x, y] = await vicinoA(p, [l.a[0] + 3, l.a[1]], [0, 5]);
  assert.equal(await aggancio(p), 'polare');
  await p.mouse.click(x, y);
  await p.keyboard.press('Escape');
  l = await ultimo(p);
  assert.ok(Math.abs(l.a[1] - l.da[1]) < 1e-9, 'la seconda linea è orizzontale');
  await riga(p, 'L 1;1');
  await vicinoA(p, [4, 2.2]);
  assert.equal(await aggancio(p), null, 'lontano dalle direzioni il cursore resta libero');
  await p.keyboard.press('Escape');
  await p.keyboard.press('F8');
  assert.deepEqual(await p.evaluate(() => ['orto', 'polare'].map(id => document.getElementById('stato-' + id).getAttribute('aria-pressed'))), ['true', 'false']);
  await p.keyboard.press('F10');
  assert.deepEqual(await p.evaluate(() => ['orto', 'polare'].map(id => document.getElementById('stato-' + id).getAttribute('aria-pressed'))), ['false', 'true']);
  await chiudi();
});

for (const tema of ['dark', 'light']) test(`quota e tratteggio a schermo, tema ${tema}: si disegnano con i clic agganciati e si vedono nell'inchiostro del lucido`, async () => {
  const { p, chiudi } = await pagina({ tema });
  await riga(p, 'REC 1;1 5;4');
  const rett = (await ultimo(p)).id;
  // quota con i due punti presi sugli spigoli del rettangolo
  await p.click('#strumento-quota');
  for (const punto of [[1, 1], [5, 1]]) { const [x, y] = await vicinoA(p, punto, [4, -4]); assert.equal(await aggancio(p), 'estremo'); await p.mouse.click(x, y); }
  await clicDisegno(p, [3, 0.4]);
  const quota = await ultimo(p);
  assert.deepEqual(tondo((({ tipo, da, a, modo }) => [tipo, da, a, modo])(quota)), ['quota', [1, 1], [5, 1], 'orizzontale']);
  assert.equal((await stato(p)).storia.at(-1), 'Quota orizzontale di 4,00 m');
  await p.mouse.move(40, 400); await tela(p);
  assert.equal(await tinta(p, [2, quota.linea[1]], ['ink-nero', 'tavolo']), 'ink-nero', 'la linea di quota');
  // tratteggio pieno sul lucido ARREDI, scelto il contorno con un clic
  await esegui(p, 'lucido', { azione: 'corrente', nome: 'APERTURE' });
  await p.click(await strumento(p, 'tratteggio'));
  await clicDisegno(p, [5, 2.5]);
  await riga(p, '', 'Pieno');
  const campo = await ultimo(p);
  assert.deepEqual([campo.tipo, campo.motivo, campo.contorno.length], ['tratteggio', 'pieno', 4]);
  await p.evaluate(() => W.selezione.svuota());
  await p.mouse.move(40, 400); await tela(p);
  assert.equal(await tinta(p, [4, 3.2], ['ink-azzurro', 'ink-nero', 'tavolo']), 'ink-azzurro', 'la campitura piena ha l\'inchiostro del suo lucido');
  // a linee: fra un tratto e l'altro si vede il tavolo
  await esegui(p, 'annulla');
  await esegui(p, 'tratteggio', { oggetti: [rett], motivo: 'linee', passo: 0.5, angolo: 0 });
  await tela(p);
  assert.equal(await tinta(p, [3, 2], ['ink-azzurro', 'tavolo']), 'ink-azzurro', 'un tratto a quota 2,00');
  assert.equal(await tinta(p, [3, 2.25], ['ink-azzurro', 'tavolo']), 'tavolo', 'fra due tratti');
  // un clic dentro, a pochi pixel dallo spigolo e con AGGANCIO acceso: il punto resta dov'è e l'area è quella giusta
  await esegui(p, 'annulla');
  await p.click(await strumento(p, 'tratteggio'));
  const [vx, vy] = await vicinoA(p, [1, 1], [6, -6]);
  assert.equal(await aggancio(p), null, 'il punto interno non si aggancia');
  await p.mouse.click(vx, vy);
  assert.equal((await stato(p)).invito, 'TRATTEGGIO  Un\'altra area, oppure Invio [Isole piene]:');
  await riga(p, '', 'Linee', '0,5', '0');
  assert.deepEqual(await ultimo(p).then(o => [o.tipo, o.contorno.length, o.segue]), ['tratteggio', 4, { contorno: [rett] }]);
  // il rettangolo si allarga: il tratteggio lo segue nello stesso passo
  await esegui(p, 'stira', { angolo1: [4, 0], angolo2: [5.5, 6], da: [0, 0], a: [0.5, 0], oggetti: [rett] });
  const largo = (await oggetti(p)).find(o => o.tipo === 'tratteggio');
  assert.equal(Math.max(...largo.contorno.map(q => q[0])), 5.5);
  await esegui(p, 'annulla');
  await riga(p, 'T 1,2;4,3 0,25 0 Soggiorno', 'A 6;1 7;2 6;3');
  await p.mouse.move(40, 400); await tela(p);
  if (IMMAGINI) await p.screenshot({ path: path.join(IMMAGINI, `disegno-${tema === 'dark' ? 'scuro' : 'chiaro'}.png`) });
  await composta(p, 'area di lavoro con quota e tratteggio');
  await chiudi();
});

test('modifiche con il mouse: sposta con anteprima, taglia con un clic sul tratto, raccorda con due clic, offset', async () => {
  const { p, chiudi } = await pagina();
  await riga(p, 'L 1;1 6;1', '', 'L 3;0 3;3', '', 'L 5;0 5;3', '');
  const [base, v1] = (await oggetti(p)).map(o => o.id);
  // taglia: Invio prende tutti i limiti, un clic sul tratto in mezzo
  await p.click(await strumento(p, 'taglia'));
  await riga(p, '');
  assert.equal((await stato(p)).invito, 'TAGLIA  Tratto da togliere:');
  await clicDisegno(p, [4, 1]);
  await p.keyboard.press('Escape');
  let tutti = await oggetti(p);
  assert.deepEqual([tutti.length, tondo(tutti[0].a), tondo(tutti[3].da), tondo(tutti[3].a)], [4, [3, 1], [5, 1], [6, 1]]);
  // raccorda a spigolo: la base e la prima verticale, con il clic dalla parte da tenere
  await p.click(await strumento(p, 'raccorda'));
  await clicDisegno(p, [2, 1]); await clicDisegno(p, [3, 2.5]);
  tutti = await oggetti(p);
  assert.deepEqual(tondo([tutti[0].da, tutti[0].a, tutti[1].da, tutti[1].a]), [[1, 1], [3, 1], [3, 1], [3, 3]]);
  // offset della base, verso l'alto
  await riga(p, 'O 0,5');
  await clicDisegno(p, [2, 1]); await clicDisegno(p, [2, 2]);
  await p.keyboard.press('Escape');
  assert.deepEqual(tondo((({ da, a }) => [da, a])(await ultimo(p))), [[1, 1.5], [3, 1.5]]);
  // sposta: selezione con un clic, poi base e arrivo agganciati agli estremi
  await clicDisegno(p, [6, 1].map((n, i) => n - (i ? 0 : 0.5)));
  assert.equal((await stato(p)).selezione.length, 1);
  await p.click('#strumento-sposta');
  assert.equal((await stato(p)).invito, 'SPOSTA  Punto base:');
  let [x, y] = await vicinoA(p, [5, 1]); await p.mouse.click(x, y);
  [x, y] = await vicinoA(p, [5, 3]);
  assert.deepEqual(await p.evaluate(() => W.sessione.anteprima(AREA.punto).length), 2, 'elastico e oggetto in anteprima');
  await p.mouse.click(x, y);
  const mosso = (await oggetti(p)).find(o => o.id === tutti[3].id);
  assert.deepEqual(tondo([mosso.da, mosso.a]), [[5, 3], [6, 3]]);
  const s = await stato(p);
  assert.deepEqual([s.comando, s.passi.slice(-4)], ['', ['Taglia', 'Raccorda', 'Offset', 'Sposta']]);
  assert.ok(base && v1);
  await chiudi();
});

test('tablet: misura e area a mano con il tocco, le modifiche no', async () => {
  const { p, chiudi } = await pagina({ largo: 820, alto: 1180, tocco: true });
  await p.evaluate(() => W.registro.esegui('Prova', t => t.aggiungi({ tipo: 'polilinea', chiusa: true, punti: [[1, 1], [5, 1], [5, 4], [1, 4]] })));
  await esegui(p, 'zoom', { modo: 'estensioni' });
  assert.equal((await esegui(p, 'sposta', { oggetti: [(await ultimo(p)).id], da: [0, 0], a: [1, 0] }, 'tocco')).codice, 'vietato');
  assert.equal(await p.evaluate(() => avviaComando('misura', 'tocco')), true);
  for (const punto of [[1, 1], [5, 4]]) { const [x, y] = await schermoDi(p, punto); await p.touchscreen.tap(x + 3, y + 3); }
  assert.equal(await p.evaluate(() => W.sessione.storia.at(-1).testo), 'Distanza 5,00 m, angolo 36,87°, lungo X 4,00 m, lungo Y 3,00 m', 'i due tocchi sono stati agganciati agli spigoli');
  assert.equal((await esegui(p, 'area', { oggetto: (await ultimo(p)).id }, 'tocco')).messaggio, 'Area 12,00 m², perimetro 14,00 m');
  assert.equal((await stato(p)).passi.length, 1, 'nessun passo in più');
  await chiudi();
});

test('quote con il mouse: angolo e raggio, in serie, clic destro per continuare, stile e legame', async () => {
  const { p, chiudi } = await pagina({ largo: 1440, alto: 900 }), voce = nome => p.locator('.menu > button', { hasText: nome }).first();
  const fa = (nome, args) => esegui(p, nome, args);
  await fa('linea', { punti: [[0, 0], [4, 0]] }); await fa('linea', { punti: [[0, 0], [3, 3]] }); await fa('cerchio', { centro: [7, 2], raggio: 1.5 });
  await esegui(p, 'zoom', { modo: 'estensioni' });
  // due clic sui lati e uno per l'arco
  await riga(p, 'DAN'); await clicDisegno(p, [3, 0]); await clicDisegno(p, [2.2, 2.2]);
  assert.match((await stato(p)).invito, /arco di quota/);
  await clicDisegno(p, [1.8, 0.7]);
  assert.deepEqual([(await ultimo(p)).tipo, (await p.evaluate(() => disAngolare(W.doc.oggetti.at(-1)).valore)).toFixed(6)], ['quota-angolare', '45.000000']);
  await riga(p, 'DRA'); await clicDisegno(p, [8.5, 2]); await clicDisegno(p, [6.4, 1.2]);
  assert.deepEqual([(await ultimo(p)).tipo, (await ultimo(p)).raggio], ['quota-raggiale', 1.5]);
  // una quota, poi "Continua in serie" dal clic destro
  await fa('quota', { da: [0, 0], a: [1.5, 0], linea: [1, -1], modo: 'orizzontale' });
  await clicDisegno(p, [1.2, -1]); assert.equal((await stato(p)).selezione.length, 1);
  await clicDisegno(p, [1.2, -1], { button: 'right' }); await voce('Continua in serie').click();
  assert.match((await stato(p)).invito, /si continua da una quota di 1,50 m/);
  await riga(p, '4;0', ''); assert.deepEqual(tondo([(await ultimo(p)).da, (await ultimo(p)).a, (await ultimo(p)).linea]), [[1.5, 0], [4, 0], [1, -1]]);
  // lo stile dal clic destro
  await fa('stilequota', { nome: 'Esecutivo', segno: 'freccia', unita: 'cm', decimali: 0, carta: 2 });
  await p.keyboard.press('Escape'); await clicDisegno(p, [3.4, -1]); await clicDisegno(p, [3.4, -1], { button: 'right' });
  await voce('Stile di quota').click(); await voce('Esecutivo').click();
  assert.equal(await p.evaluate(() => disQuotaTesto(W.doc.oggetti.at(-1), W.doc)), '250');
  // il testo si trascina con la sua maniglia, poi torna al suo posto dal clic destro
  await p.keyboard.press('Escape'); await clicDisegno(p, [3.4, -1]);
  const posto = () => p.evaluate(() => disTestoCentro(W.doc.oggetti.at(-1), W.doc)), casa = await posto(), [x, y] = await schermoDi(p, casa), [x2, y2] = await schermoDi(p, [3, -1.8]);
  await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move((x + x2) / 2, (y + y2) / 2, { steps: 4 }); await p.mouse.move(x2, y2, { steps: 4 }); await p.mouse.up();
  const la = await posto(); assert.ok(Math.hypot(la[0] - 3, la[1] + 1.8) < 0.15, 'il testo sta dove lo si lascia: ' + la);
  assert.ok((await ultimo(p)).testoIn);
  await clicDisegno(p, [1.8, -1], { button: 'right' }); await voce('Testo al posto automatico').click();
  assert.deepEqual([tondo(await posto()), (await ultimo(p)).testoIn], [tondo(casa), undefined]);
  // il menu Inserisci raccoglie le quote
  await p.keyboard.press('Escape'); await p.getByRole('button', { name: 'Inserisci', exact: true }).first().click(); await voce('Quote').click(); assert.ok(await voce('Quote da una linea di base').isVisible());
  await chiudi();
});

test('stili di quota: la finestra dal menu, anteprime vive, un passo solo quando si salva, scelta rapida da Proprietà e mentre si quota', async () => {
  const { p, chiudi } = await pagina({ largo: 1440, alto: 900 }), voce = nome => p.locator('.menu > button', { hasText: nome }).first(), doc = f => p.evaluate(f);
  await esegui(p, 'quoteserie', { punti: [[0, 0], [1.2, 0], [1.5, 0], [4.1, 0]], linea: [0, -1] }); await esegui(p, 'zoom', { modo: 'estensioni' });
  await doc(() => W.selezione.solo([W.doc.oggetti[0].id, W.doc.oggetti[2].id]));
  await p.getByRole('button', { name: 'Inserisci', exact: true }).first().click(); await voce('Quote').click(); await voce('Stili di quota').click();
  const f = p.getByRole('dialog', { name: 'Stili di quota' }); await f.waitFor();
  assert.deepEqual(await f.locator('.dst-voce strong').allTextContents(), ['Tratto obliquo', 'Frecce']);
  assert.deepEqual([await f.locator('.dst-voce small').allTextContents(), await f.locator('.dst-corrente').count(), await p.locator('#dst-salva').isDisabled()], [['3 quote', 'Non usato'], 1, true]);
  assert.match(await f.innerText(), /3 quote già disegnate prendono le modifiche a questo stile/);
  // un clic per renderlo corrente, e le modifiche dal vivo che non toccano il disegno finché non si salva
  await p.click('#dst-usa-1'); assert.equal(await doc(() => W.doc.stileQuota), 'Frecce');
  const passi = () => doc(() => W.registro.fatti.length), prima = await passi(), vista = () => doc(() => document.getElementById('dst-tela').toDataURL()), com = await vista();
  await p.selectOption('#dst-segno', 'aperta'); await p.fill('#dst-segnoLungo', '3,5'); await p.press('#dst-segnoLungo', 'Enter'); await p.fill('#dst-suffisso', ' m'); await p.press('#dst-suffisso', 'Tab');
  assert.equal(await p.evaluate(() => document.activeElement.id), 'dst-coloreTesto', 'il pannello si rifà senza perdere il posto');
  assert.ok(await vista() !== com, 'l\'anteprima cambia'); assert.deepEqual([await passi(), await doc(() => W.doc.stiliQuota[0].segnoLungo)], [prima, undefined]);
  await p.fill('#dst-oltre', '900'); await p.press('#dst-oltre', 'Tab'); assert.equal(await p.locator('#dst-oltre').getAttribute('aria-invalid'), 'true'); await p.fill('#dst-oltre', ''); await p.press('#dst-oltre', 'Tab');
  // chiusa senza salvare, la bozza si riprende
  await p.click('#dst-chiudi'); await p.getByRole('button', { name: 'Riprendi' }).click(); assert.equal(await p.inputValue('#dst-segnoLungo'), '3,5');
  await p.click('#dst-salva'); assert.deepEqual([await passi() - prima, await doc(() => JSON.parse(JSON.stringify(W.doc.stiliQuota)))], [1, [{ nome: 'Frecce', altezzaCarta: 1.8, segno: 'freccia', unita: 'm', decimali: 2, aperta: true, segnoLungo: 3.5, suffisso: ' m' }]]);
  await p.click('#dst-applica'); assert.deepEqual(await doc(() => W.doc.oggetti.map(o => o.stile || null)), ['Frecce', null, 'Frecce']);
  // duplica, nome, elimina
  await p.click('#dst-duplica'); assert.equal(await p.inputValue('#dst-nome'), 'Frecce 2'); await p.fill('#dst-nome', 'Generali'); await p.press('#dst-nome', 'Enter');
  assert.deepEqual(await f.locator('.dst-voce strong').allTextContents(), ['Tratto obliquo', 'Frecce', 'Generali']);
  await p.click('#dst-elimina'); assert.equal(await f.locator('.dst-voce').count(), 2);
  await p.keyboard.press('Escape'); assert.equal(await f.count(), 0);
  // Proprietà: l'elenco degli stili
  await doc(() => W.selezione.solo([W.doc.oggetti[1].id])); await p.locator('#pannello-proprieta button', { hasText: 'Tratto obliquo' }).click(); await voce('Frecce').click(); assert.equal(await doc(() => W.doc.oggetti[1].stile), 'Frecce');
  // mentre si quota
  await p.keyboard.press('Escape'); await riga(p, 'DIM'); assert.match((await stato(p)).invito, /stile Frecce/); await riga(p, 'Stile', 'Tratto obliquo'); assert.match((await stato(p)).invito, /stile Tratto obliquo/);
  await riga(p, '0;0', '4,10;0', '2;-3'); assert.equal(await doc(() => W.doc.oggetti.at(-1).stile || null), null);
  await chiudi();
});
