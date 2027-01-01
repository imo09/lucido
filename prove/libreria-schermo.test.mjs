// Prove a schermo della LIBRERIA EDILIZIA, in un browser vero: muri con la campitura unita, porta con due clic, pannello Libreria
// con categorie, ricerca e miniature, inserimento con anteprima e appoggio al muro, aperture che seguono il muro, blocco dalla selezione.
import test from 'node:test';
import assert from 'node:assert/strict';
import { pagina, riga, stato, oggetti, schermoDi, clicDisegno, tinta, esegui, tela, finche, composta, salvato, categoria, filaVoce } from './banco.mjs';

const tondo = v => JSON.parse(JSON.stringify(v), (k, x) => typeof x === 'number' ? Math.round(x * 100) / 100 : x);
const IMMAGINI = process.env.IMMAGINI;
// colore(p, [x, y], ruoli) -> a quale ruolo somiglia di più il punto esatto del disegno. Serve per la campitura dei muri, che tinta() di banco.mjs
// non distingue: è un colore tenue, vicino a quello dei puntini della griglia, che tinta() salta apposta.
const colore = (p, punto, ruoli) => p.evaluate(([q, ruoli]) => {
  const s = vistaSchermo(W.vista, q), px = [...AREA.c.getImageData(Math.round(s[0] * AREA.dpr), Math.round(s[1] * AREA.dpr), 1, 1).data].slice(0, 3);
  const rgb = esa => [1, 3, 5].map(i => parseInt(esa.slice(i, i + 2), 16)), dista = r => Math.hypot(...rgb(window.colore('--' + r)).map((v, i) => v - px[i]));
  return ruoli.map(r => [dista(r), r]).sort((a, b) => a[0] - b[0])[0][1];
}, [punto, ruoli]);

test('muri, porta e vani a schermo: tavolozza, riga di comando, due clic, campitura unita agli angoli', async () => {
  const { p, chiudi } = await pagina();
  // la tavolozza ha il gruppo Edilizia, nato dal registro; il menu Inserisci porta gli stessi comandi
  assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll('.gruppo-strumenti')].find(g => g.querySelector('h2').textContent === 'Edilizia') && [...document.querySelectorAll('.strumento')].filter(b => ['muro', 'porta', 'finestra', 'portafinestra', 'aprimuro', 'pilastro'].includes(b.dataset.comando)).map(b => b.getAttribute('aria-label'))),
    ['Muro (MU)', 'Porta (PO)', 'Finestra (FIN)', 'Portafinestra (PF)', 'Apri muro (AM)', 'Pilastro (PIL)']);
  await p.click('#menu-inserisci');
  const leggi = () => p.evaluate(() => [...document.querySelectorAll('.menu button')].map(b => b.textContent.trim())), voci = await leggi();
  assert.deepEqual(voci.slice(voci.indexOf('Edilizia'), voci.indexOf('Edilizia') + 6), ['Edilizia', 'Esterni', 'Inserisci bloccoI', 'Crea bloccoB', 'Libreria', 'Gestione dei blocchi'], 'nel menu, dopo le voci del disegno e prima dei sottofondi');
  await p.locator('.menu > button', { hasText: 'Edilizia' }).click();
  assert.deepEqual((await leggi()).filter(v => /^(Muro|Porta|Finestra|Apri|Pilastro)/.test(v)), ['MuroMU', 'PortaPO', 'FinestraFIN', 'PortafinestraPF', 'Apri muroAM', 'PilastroPIL']);
  await p.keyboard.press('Escape');
  await p.keyboard.press('Escape');
  // una stanza dalla riga di comando
  await riga(p, 'MU 1;1 6;1 6;5 1;5 C');
  let s = await stato(p);
  assert.deepEqual([s.oggetti, s.passi, s.comando], [4, ['Muro'], '']);
  await tela(p);
  // dentro lo spessore c'è la campitura; sulla faccia il tratto; all'angolo nessuna linea in mezzo; nella stanza il tavolo
  const ruoli = ['campitura', 'tavolo', 'ink-nero'];
  assert.deepEqual([await colore(p, [3, 1], ruoli), await tinta(p, [3, 1.15], ['ink-nero', 'tavolo']), await colore(p, [6, 1], ruoli), await colore(p, [6.1, 0.9], ruoli), await colore(p, [3.2, 3.2], ruoli)],
    ['campitura', 'ink-nero', 'campitura', 'campitura', 'tavolo']);
  // la porta: strumento, un clic sul muro per il cardine, un clic dalla parte in cui apre
  await p.click('#strumento-porta');
  assert.deepEqual((({ comando, richiesta, invito }) => [comando, richiesta, invito])(await stato(p)), ['porta', 'oggetto', 'PORTA  Muro, nel punto del cardine (larghezza 0,80) [Larghezza/Anta]:']);
  await clicDisegno(p, [3, 1.05]);
  assert.equal((await stato(p)).invito, 'PORTA  Da che parte apre:');
  await clicDisegno(p, [3.5, 2]);
  s = await stato(p);
  const porta = (await oggetti(p)).at(-1);
  assert.deepEqual([s.comando, s.oggetti, tondo(porta.pos), porta.mano, porta.verso, porta.larghezza], ['', 5, [3, 1], 'sx', 1, 0.8]);
  await tela(p);
  assert.deepEqual([await colore(p, [3.4, 1], ruoli), await colore(p, [4.4, 1], ruoli), await tinta(p, [3, 1.5], ['ink-azzurro', 'tavolo'])], ['tavolo', 'campitura', 'ink-azzurro'], 'il vano è aperto e l\'anta è sul lucido APERTURE');
  // finestra con un clic; il vano si legge con VA
  await riga(p, 'FIN');
  await clicDisegno(p, [6, 3]);
  assert.deepEqual(tondo((({ tipo, pos, angolo, larghezza }) => [tipo, pos, angolo, larghezza])((await oggetti(p)).at(-1))), ['finestra', [6, 2.4], 90, 1.2]);
  await riga(p, 'VA');
  assert.equal((await stato(p)).storia.at(-1), '1 vano. Vano 1: 17,39 m² (4,70 x 3,70 m)');
  // qualcuno sposta il muro a sud: la porta lo segue e il disegno si ridisegna; cancellandolo, la riga di comando lo dice
  const sud = (await oggetti(p))[0].id;
  await p.evaluate(id => W.registro.esegui('Sposta', t => t.cambia(id, { da: [1, 0.5], a: [6, 0.5] })), sud);
  assert.deepEqual(tondo((await oggetti(p)).find(o => o.tipo === 'porta').pos), [3, 0.5]);
  await tela(p);
  assert.deepEqual([await colore(p, [3.4, 0.5], ruoli), await colore(p, [4.4, 0.5], ruoli)], ['tavolo', 'campitura'], 'il vano si è spostato con il muro');
  await p.evaluate(() => comandoEsegui(W, 'annulla'));
  assert.deepEqual(tondo((await oggetti(p)).find(o => o.tipo === 'porta').pos), [3, 1], 'un solo Annulla');
  await esegui(p, 'cancella', { oggetti: [sud] });
  assert.match((await stato(p)).storia.join('\n'), /1 apertura è rimasta senza muro/);
  await p.evaluate(() => comandoEsegui(W, 'annulla'));
  await composta(p, 'area di lavoro con muri e aperture');
  await salvato(p);
  if (IMMAGINI) await p.screenshot({ path: IMMAGINI + '/libreria-muri.png' });
  await chiudi();
});

for (const tema of ['dark', 'light']) test('pannello Libreria in tema ' + tema + ': categorie, ricerca, miniature, inserimento con anteprima e appoggio al muro, blocco dalla selezione', async () => {
  const { p, chiudi } = await pagina({ tema });
  await esegui(p, 'muro', { punti: [[1, 1], [6, 1], [6, 5], [1, 5]], chiudi: true });
  // il pannello è chiuso finché non lo si apre dal pulsante in barra; le preferenze lo ricordano
  assert.deepEqual(await p.evaluate(() => [getComputedStyle(document.getElementById('pannello-libreria')).display, document.getElementById('azione-libreria').getAttribute('aria-pressed'), document.getElementById('azione-libreria').getAttribute('aria-label')]), ['none', 'false', 'Libreria']);
  const largo = await p.evaluate(() => W.vista.largo);
  await p.click('#azione-libreria');
  await finche(p, v => W.vista.largo === v - 248, largo);
  assert.deepEqual(await p.evaluate(() => [document.body.dataset.libreria, document.getElementById('azione-libreria').getAttribute('aria-pressed'), D.imp.stati.libreria, Math.round(document.getElementById('pannello-libreria').getBoundingClientRect().height) > 600]), ['aperta', 'true', true, true]);
  // il pannello: testata con la "i", ricerca, categorie, un riquadro per famiglia, miniature della prima
  assert.deepEqual(await p.evaluate(() => [document.querySelector('#pannello-libreria h2').textContent, !!document.querySelector('#pannello-libreria [data-i="libreria"]'), [...document.querySelectorAll('.lib-cat')].filter(b => !b.hidden).map(b => b.textContent + (b.getAttribute('aria-pressed') === 'true' ? '*' : '')),
    document.querySelectorAll('.lib-voce').length, document.querySelector('#lib-voce-WC').getAttribute('aria-label'), document.querySelector('#lib-voce-WC svg path').getAttribute('d').length > 50]),
    ['Libreria', true, ['Filtri', 'Sanitari*', 'Cucina', 'Arredi'], 6, 'Inserisci Vaso con cassetta, 0,38 x 0,57 m. Altre varianti: 2', true]);
  // le categorie stanno su una riga sola: il più apre quelle di tutti i reparti, scelta una la fila si richiude e la mostra
  const fila = () => p.evaluate(() => { const n = [...document.querySelectorAll('#lib-categorie > *')].filter(b => !b.hidden); return [new Set(n.filter(b => b.matches('button')).map(b => Math.round(b.offsetTop / 4))).size, n.filter(b => b.matches('h3')).map(b => b.textContent).join(' ')]; });
  assert.deepEqual(await fila(), [1, '']);
  await p.click('#lib-categorie-piu'); await composta(p, 'categorie aperte, ' + tema);
  assert.equal((await fila())[1], 'Interni Impianti Esterni Costruzione Altro');
  await p.click('#lib-cat-verde');
  assert.deepEqual([...await fila(), await p.isVisible('#lib-cat-verde')], [1, '', true]);
  // i nodi si sfogliano a parti, in una seconda fila
  await categoria(p, 'nodi'); await filaVoce(p, 'lib-parti', '#lib-parti [data-parte="Terra"]');
  assert.ok(await p.isVisible('#lib-voce-NODO-PLATEA') && !(await p.$('#lib-voce-NODO-COLMO'))); await composta(p, 'nodi a parti, ' + tema);
  await categoria(p, 'sanitari');
  await composta(p, 'pannello Libreria, sanitari, ' + tema);
  // la ricerca vale su tutte le categorie e lascia il fuoco nella casella
  await p.fill('#lib-cerca', 'letto');
  assert.deepEqual(await p.evaluate(() => [[...document.querySelectorAll('.lib-voce')].map(b => b.dataset.blocco), document.activeElement.id, document.querySelectorAll('.lib-categorie .lib-cat[aria-pressed="true"]').length]), [['LETTO-80', 'LETTO-SINGOLO', 'LETTO-PIAZZA-E-MEZZA', 'LETTO-140', 'LETTO-MATRIMONIALE', 'LETTO-180', 'LETTO-DEGENZA', 'LETTO-A-CASTELLO', 'LETTO-ESTRAIBILE', 'LETTO-A-SCOMPARSA-90', 'LETTO-A-SCOMPARSA-160', 'LETTO-A-SCOMPARSA-ORIZZONTALE', 'DIVANO-LETTO'], 'lib-cerca', 0]);
  await p.fill('#lib-cerca', 'zzz');
  assert.equal(await p.textContent('#lib-vuoto'), 'Nessuna voce con questo nome o con questi filtri');
  await composta(p, 'pannello Libreria, ricerca senza esito, ' + tema);
  // ogni categoria ha le sue miniature, tutte disegnate
  // (una famiglia di varianti vale un riquadro)
  for (const quale of await p.evaluate(() => LIB_CATEGORIE.map(c => c[0]).filter(c => !['disegno', 'personali'].includes(c)))) {
    const quanti = await p.evaluate(c => Math.min(LIB_PAGINE, new Set(libTutte().filter(v => v.categoria === c).map(v => v.famiglia || v.chiave)).size), quale);
    assert.ok(quanti >= 3, quale);
    await categoria(p, quale);
    assert.deepEqual(await p.evaluate(() => [document.querySelectorAll('.lib-voce').length, [...document.querySelectorAll('.lib-voce svg')].every(s => s.getBoundingClientRect().width > 30 && [...s.querySelectorAll('path')].map(x => x.getAttribute('d')).join('').length > 20), document.getElementById('lib-cerca').value]), [quanti, true, ''], quale);
  }
  await composta(p, 'pannello Libreria, simboli, ' + tema);
  // inserimento: un tocco sulla miniatura avvia il comando; vicino al muro l'anteprima si appoggia; un clic posa il blocco
  await categoria(p, 'sanitari');
  await p.click('#lib-voce-LAVABO');
  assert.deepEqual((({ comando, richiesta, invito }) => [comando, richiesta, invito])(await stato(p)), ['inserisci', 'punto', 'INSERISCI BLOCCO  Punto d\'inserimento di LAVABO [Ruota/Specchia/Angolo/Fattore/Libero]:']);
  const [x, y] = await schermoDi(p, [5.7, 3]);
  await p.mouse.move(x - 5, y); await p.mouse.move(x, y);
  assert.deepEqual(tondo(await p.evaluate(() => W.sessione.anteprima(AREA.punto).map(o => [o.blocco, o.pos, o.angolo]))), [['LAVABO', [5.85, 3], 90]], 'l\'anteprima sta sulla faccia del muro a est');
  await composta(p, 'inserimento in corso, ' + tema);
  if (IMMAGINI) await p.screenshot({ path: IMMAGINI + '/libreria-inserimento-' + tema + '.png' });
  await p.mouse.click(x, y);
  let ultimo = (await oggetti(p)).at(-1);
  assert.deepEqual([ultimo.tipo, ultimo.blocco, tondo(ultimo.pos), ultimo.angolo, await p.evaluate(id => docLucido(W.doc, docOggetto(W.doc, id).lucido).nome, ultimo.id), (await stato(p)).comando], ['inserimento', 'LAVABO', [5.85, 3], 90, 'ARREDI', '']);
  await tela(p);
  assert.equal(await tinta(p, [5.37, 3], ['ink-piombo', 'tavolo']), 'ink-piombo', 'il bordo del lavabo si vede, verso la stanza');
  // con Ruota dai pulsanti delle opzioni, lontano dai muri
  await categoria(p, 'arredi');
  await p.click('#lib-voce-TAVOLO-4-POSTI');
  await p.click('#opzioni button:has-text("Ruota")');
  await clicDisegno(p, [3, 3]);
  ultimo = (await oggetti(p)).at(-1);
  assert.deepEqual([ultimo.blocco, tondo(ultimo.pos), ultimo.angolo], ['TAVOLO-4-POSTI', [3, 3], 90]);
  // la scala del disegno cambia il dettaglio a schermo: a 1:50 il lavabo ha più segni
  const segni = () => p.evaluate(() => oggettoPrimitive(W.doc, W.doc.oggetti.find(o => o.blocco === 'LAVABO')).length);
  const medio = await segni();
  await p.evaluate(() => W.registro.esegui('Scala', t => t.documento({ scala: 50 })));
  assert.ok(await segni() > medio);
  await p.evaluate(() => comandoEsegui(W, 'annulla'));
  // un blocco dalla selezione: finisce nella categoria Disegno e si inserisce come gli altri
  await riga(p, 'C 9;3 0,40', 'L 8,60;3 9,40;3', '');
  const [cerchio, linea] = (await oggetti(p)).slice(-2).map(o => o.id);
  await p.evaluate(ids => W.selezione.solo(ids), [cerchio, linea]);
  await p.click('#lib-nuovo');
  assert.equal((await stato(p)).invito, 'CREA BLOCCO  Nome del nuovo blocco:');
  await riga(p, 'POZZETTO', '9;3');
  assert.deepEqual(await p.evaluate(() => [Object.keys(W.doc.blocchi).includes('POZZETTO'), W.doc.oggetti.at(-1).blocco, W.doc.oggetti.length]), [true, 'POZZETTO', 7]);
  await categoria(p, 'disegno');
  assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll('.lib-voce')].map(b => [b.dataset.blocco, b.querySelector('svg path').getAttribute('d').length > 20])), [['POZZETTO', true]]);
  await p.click('#lib-voce-POZZETTO');
  await clicDisegno(p, [9, 5]);
  assert.deepEqual(tondo((({ blocco, pos }) => [blocco, pos])((await oggetti(p)).at(-1))), ['POZZETTO', [9, 5]]);
  await composta(p, 'pannello Libreria, blocchi del disegno, ' + tema);
  // il disegno salvato si riapre con blocchi e muri
  await salvato(p);
  await p.reload();
  await finche(p, () => typeof W !== 'undefined' && W && W.doc.oggetti.length === 8 && document.querySelector('#lib-cat-sanitari'));
  assert.deepEqual(await p.evaluate(() => [Object.keys(W.doc.blocchi).sort(), W.doc.oggetti.filter(o => o.tipo === 'muro').length]), [['LAVABO', 'POZZETTO', 'TAVOLO-4-POSTI'], 4]);
  assert.equal(await p.evaluate(() => getComputedStyle(document.getElementById('pannello-libreria')).display), 'flex', 'riaperta l\'app, il pannello è ancora aperto');
  // si chiude dal suo pulsante, e dal menu Inserisci si riapre
  await p.click('#lib-chiudi');
  assert.deepEqual(await p.evaluate(() => [getComputedStyle(document.getElementById('pannello-libreria')).display, document.getElementById('azione-libreria').getAttribute('aria-pressed')]), ['none', 'false']);
  await p.click('#menu-inserisci'); await p.click('.menu button:has(:text-is("Libreria"))');
  assert.equal(await p.evaluate(() => document.body.dataset.libreria), 'aperta');
  await composta(p, 'pannello Libreria riaperto, ' + tema);
  await chiudi();
});

test('scheda della voce scelta: varianti, disegno a ogni scala, preferiti, recenti, sostituzione, linee, libreria personale', async () => {
  const { p, chiudi } = await pagina();
  await p.click('#azione-libreria');
  assert.equal(await p.evaluate(() => getComputedStyle(document.getElementById('lib-scheda')).display), 'none', 'senza una voce scelta la scheda non c\'è');
  await p.click('#lib-voce-LAVABO');
  const scheda = () => p.evaluate(() => [document.querySelector('.lib-testa strong').textContent, [...document.querySelectorAll('.lib-varianti .lib-cat')].map(b => b.textContent + (b.getAttribute('aria-pressed') === 'true' ? '*' : '')),
    [...document.querySelectorAll('.lib-scala')].map(s => s.dataset.scala + (s.querySelector('svg') ? '' : ' no') + (s.getAttribute('aria-current') ? '*' : ''))]);
  assert.deepEqual(await scheda(), ['Lavabo', ['0,40', '0,60*', '0,80', '1,20'], ['20', '50', '100*', '200', '500', '1000 no', '2000 no', '5000 no']]);
  // un'altra variante: il comando riparte con quella
  await p.click('#lib-variante-LAVABO-80');
  assert.equal((await stato(p)).invito, 'INSERISCI BLOCCO  Punto d\'inserimento di LAVABO-80 [Ruota/Specchia/Angolo/Fattore/Libero]:');
  await clicDisegno(p, [3, 3]);
  // la scala del disegno si segna nella scheda; cambia con il comando
  await riga(p, 'SD 1:20');
  assert.deepEqual((await scheda())[2].slice(0, 3), ['20*', '50', '100']);
  // preferiti e recenti restano nelle preferenze
  await p.click('#lib-preferito');
  assert.equal(await p.getAttribute('#lib-preferito', 'aria-pressed'), 'true');
  const elenco = async id => { await categoria(p, id); return p.evaluate(() => [...document.querySelectorAll('.lib-voce')].map(b => b.dataset.blocco)); };
  assert.deepEqual([await elenco('preferiti'), await elenco('recenti'), await p.evaluate(() => JSON.parse(JSON.stringify(D.imp.libreria)))], [['LAVABO-80'], ['LAVABO-80', 'LAVABO'], { preferiti: ['LAVABO-80'], recenti: ['LAVABO-80', 'LAVABO'] }]);
  // al posto dei selezionati
  await p.click('#lib-voce-LAVABO'); await p.keyboard.press('Escape');
  await p.evaluate(() => W.selezione.solo([W.doc.oggetti.at(-1).id]));
  await p.click('#lib-sostituisci');
  assert.equal((await oggetti(p)).at(-1).blocco, 'LAVABO');
  // una linea: il riquadro avvia TRACCIATO con quel segno
  await categoria(p, 'verde'); await p.click('#lib-voce-linea-siepe');
  assert.deepEqual((({ comando, richiesta }) => [comando, richiesta])(await stato(p)), ['tracciato', 'punto']);
  await clicDisegno(p, [1, 1]); await clicDisegno(p, [5, 1]); await riga(p, '');
  const siepe = (await oggetti(p)).at(-1);
  assert.deepEqual([siepe.tipo, siepe.segno, siepe.punti.length], ['tracciato', 'siepe', 2]);
  await composta(p, 'scheda della libreria');
  // libreria personale: dal disegno al dispositivo, e resta riaprendo l'app
  await riga(p, 'C 9;3 0,40', 'B POZZETTO', (await oggetti(p)).at(-1).id, '');
  if ((await stato(p)).comando) { await riga(p, (await oggetti(p)).at(-1).id, '', '9;3'); }
  await categoria(p, 'disegno'); await p.click('#lib-voce-POZZETTO'); await p.keyboard.press('Escape');
  await p.click('#lib-salva');
  await finche(p, () => Object.keys(LIB_PERSONALI.blocchi).length === 1);
  await salvato(p); await p.reload();
  await finche(p, () => typeof W !== 'undefined' && W && document.querySelector('#lib-categorie'));
  assert.deepEqual(await p.evaluate(() => Object.keys(LIB_PERSONALI.blocchi)), ['POZZETTO']);
  await chiudi();
});

test('coordinate di una carta tecnica: tela, zoom e agganci come vicino all\'origine', async () => {
  const { p, chiudi } = await pagina();
  // lo stesso disegno due volte: vicino all'origine e a milioni di metri; la tela deve essere uguale, punto per punto
  const O = [1514237.25, 4934812.5];
  const disegna = async ([x, y], zoom) => {
    const a = (dx, dy) => (x + dx) + ';' + (y + dy);
    await riga(p, `MU ${a(1, 1)} ${a(6, 1)} ${a(6, 5)}`, '');
    await esegui(p, 'porta', { punto: [x + 3, y + 1] });
    await esegui(p, 'inserisci', { blocco: 'LAVABO', punto: [x + 2, y + 3], angolo: 30 });
    await esegui(p, 'tracciato', { segno: 'siepe', punti: [[x + 1, y + 6], [x + 6, y + 6]] });
    await p.evaluate(([x, y, zoom]) => { Object.assign(W.vista, { cx: x + 3.5, cy: y + 3.5, zoom }); notizia('vista'); }, [x, y, zoom]);
    await tela(p);
  };
  const impronta = () => p.evaluate(() => { const c = document.getElementById('tela'); return Array.from(c.getContext('2d').getImageData(0, 0, c.width, c.height).data); });
  await disegna([0, 0], 64);
  const vicino = await impronta();
  await p.evaluate(() => { while (W.registro.annulla()) ; });
  await disegna(O, 64);
  const lontano = await impronta();
  assert.equal(vicino.length, lontano.length);
  let diversi = 0, segnati = 0;
  for (let i = 4; i < vicino.length; i += 4) if (Math.abs(vicino[i] - vicino[i - 4]) > 40) segnati++;
  assert.ok(segnati > 1000, 'il disegno c\'è: ' + segnati);
  for (let i = 0; i < vicino.length; i += 4) if (Math.abs(vicino[i] - lontano[i]) + Math.abs(vicino[i + 1] - lontano[i + 1]) + Math.abs(vicino[i + 2] - lontano[i + 2]) > 60) diversi++;
  assert.ok(diversi < 10, 'punti diversi: ' + diversi);
  // da vicinissimo: un pixel vale mezzo millimetro e il punto sotto il mouse resta quello
  await p.evaluate(([x, y]) => { Object.assign(W.vista, { cx: x + 6.15, cy: y + 5, zoom: 2000 }); notizia('vista'); }, O);
  await tela(p);
  await riga(p, 'L');
  await clicDisegno(p, [O[0] + 6.153, O[1] + 5.002]);
  await riga(p, '@1;0', '');
  const linea = (await oggetti(p)).at(-1);
  assert.deepEqual([linea.tipo, linea.da.map((v, i) => Math.round((v - O[i]) * 1e6) / 1e6)], ['linea', [6.15, 5]], 'aggancio al capo della faccia del muro');
  await chiudi();
});

for (const tema of ['light', 'dark']) test('filtri, stratigrafie, nodi e regole nel pannello, tema ' + tema, async () => {
  const { p, chiudi } = await pagina({ tema }), quante = () => p.evaluate(() => Number(document.querySelector('.lib-conto').textContent.split(' ')[0]));
  await p.click('#azione-libreria');
  // i filtri prendono il posto delle categorie, si sommano, e il pulsante dice quanti sono
  await p.click('#lib-filtri-apri');
  assert.deepEqual(await p.evaluate(() => [document.querySelectorAll('.lib-categorie').length, document.activeElement.id, document.getElementById('lib-filtri-apri').getAttribute('aria-expanded'), document.getElementById('lib-filtri-togli').disabled]), [0, 'lib-filtri-apri', 'true', true]);
  await p.selectOption('#lib-filtro-genere', 'stratigrafia'); const tutte = await quante();
  await p.selectOption('#lib-filtro-fonte', 'allen'); const allen = await quante();
  assert.ok(tutte > allen && allen > 5, tutte + ' > ' + allen);
  assert.equal(await p.textContent('#lib-filtri-apri'), 'Filtri 2');
  await p.fill('#lib-cerca', 'cartongesso'); assert.ok(await quante() < allen);
  await composta(p, 'pannello Libreria, filtri, ' + tema);
  await p.click('#lib-filtri-togli'); await p.fill('#lib-cerca', '');
  assert.equal(await p.textContent('#lib-filtri-apri'), 'Filtri');
  await p.click('#lib-filtri-apri');
  // una stratigrafia: strati, fonte, e i muri che ne nascono
  await categoria(p, 'stratigrafie'); await p.click('#lib-voce-M-CAPPOTTO-LATERIZIO'); await p.keyboard.press('Escape');
  assert.deepEqual(await p.evaluate(() => [document.querySelectorAll('.lib-strati li').length, document.querySelector('.lib-fonte').textContent.startsWith('Fonte: Neufert')]), [4, true]);
  await composta(p, 'scheda di una stratigrafia, ' + tema);
  await p.click('#lib-muro'); await clicDisegno(p, [1, 1]); await clicDisegno(p, [4, 1]); await p.keyboard.press('Enter');
  assert.deepEqual(await p.evaluate(() => [W.doc.tipologie.length, W.doc.oggetti.map(o => [o.tipo, o.spessore])]), [1, [['muro', 0.413]]]);
  // un nodo dice che è adattato; una regola si legge nella scheda e non avvia nulla
  await categoria(p, 'nodi'); await p.click('#lib-voce-NODO-SOLAIO-CAPPOTTO'); await p.keyboard.press('Escape');
  assert.match(await p.textContent('.lib-fonte'), /Schema adattato/);
  await categoria(p, 'regole'); await p.click('[data-regola="ACCESSIBILITA-01"]');
  assert.deepEqual(await p.evaluate(() => [document.querySelector('.lib-valore').textContent, !!document.querySelector('.lib-verificare'), W.sessione.attiva()]), ['150,00 cm', true, null]);
  await composta(p, 'regole, ' + tema);
  await chiudi();
});
