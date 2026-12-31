// Prove a schermo del modulo SELEZIONE, in un browser vero a 1440 x 900: riquadri con il mouse, filtro nel pannello, proprietà modificabili.
import test from 'node:test';
import assert from 'node:assert/strict';
import { pagina, riga, stato, oggetti, schermoDi, clicDisegno, trascinaDisegno, tela, composta, esegui, avvisoIntero, browser } from './banco.mjs';

test.after(() => browser.close());

// la pianta di prova: un rettangolo di quattro linee, due cerchi dentro, un cerchio e una linea sul lucido IMPIANTI a destra
async function pianta(p) {
  await riga(p, 'L 0;0 4;0 4;3 0;3 0;0', '', 'C 2;1,5 0,5', 'C 1;1 0,05', 'LA C IMPIANTI', 'C 6;1 0,06', 'L 5;0 7;2', '', 'LA C 0');
  const o = await oggetti(p);
  return { linee: o.slice(0, 4).map(x => x.id), grande: o[4].id, piccolo: o[5].id, impianto: o[6].id, obliqua: o[7].id, tutti: o.map(x => x.id) };
}
const riquadro = p => p.evaluate(() => document.getElementById('lavoro').dataset.riquadro);
// trattoSopra(p, da, a, ruolo) -> quanta parte del lato del riquadro che passa per da (quello lontano dal mirino), sulla tela di sopra, ha il colore del ruolo (da 0 a 1)
const trattoSopra = (p, da, a, ruolo) => p.evaluate(([da, a, ruolo]) => {
  const s1 = vistaSchermo(W.vista, da), s2 = vistaSchermo(W.vista, a), x1 = Math.round(Math.min(s1[0], s2[0])) + 6, x2 = Math.round(Math.max(s1[0], s2[0])) - 6, y = Math.round(s1[1]);
  const d = AREA.cs.getImageData(Math.round(x1 * AREA.dpr), Math.round(y * AREA.dpr), Math.round((x2 - x1) * AREA.dpr), 1).data, t = colore(ruolo), rgb = [1, 3, 5].map(i => parseInt(t.slice(i, i + 2), 16));
  let n = 0;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 150 && Math.hypot(d[i] - rgb[0], d[i + 1] - rgb[1], d[i + 2] - rgb[2]) < 40) n++;
  return n / (d.length / 4);
}, [da, a, ruolo]);
async function meta(p, da, a) {   // preme in da e porta il mouse in a, senza rilasciare
  const [x1, y1] = await schermoDi(p, da), [x2, y2] = await schermoDi(p, a);
  await p.mouse.move(x1, y1); await p.mouse.down(); await p.mouse.move((x1 + x2) / 2, (y1 + y2) / 2, { steps: 3 }); await p.mouse.move(x2, y2, { steps: 3 });
  await tela(p);
}

test('riquadri con il mouse: finestra da sinistra a destra, interseca da destra a sinistra, ognuno con il suo tratto', async () => {
  const { p, chiudi } = await pagina();
  const o = await pianta(p);
  // finestra: tratto continuo, solo ciò che sta tutto dentro
  await meta(p, [1.5, 0.5], [4.5, 3.5]);
  assert.equal(await riquadro(p), 'finestra');
  assert.ok(await trattoSopra(p, [1.5, 0.5], [4.5, 3.5], '--ink-azzurro') > 0.9, 'la finestra ha il contorno continuo');
  await p.mouse.up();
  assert.deepEqual([(await stato(p)).selezione, await riquadro(p), (await stato(p)).storia.at(-1)], [[o.grande], '', 'Finestra: 1 cerchio']);
  // interseca: lo stesso riquadro nell'altro verso prende anche le due linee che tocca; tratteggiato, in un altro tono
  await meta(p, [4.5, 3.5], [1.5, 0.5]);
  assert.equal(await riquadro(p), 'interseca');
  const tratto = await trattoSopra(p, [4.5, 3.5], [1.5, 0.5], '--ok');
  assert.ok(tratto > 0.35 && tratto < 0.85, 'interseca ha il contorno tratteggiato: ' + tratto);
  assert.equal(await trattoSopra(p, [4.5, 3.5], [1.5, 0.5], '--ink-azzurro'), 0);
  await p.mouse.up();
  assert.deepEqual([(await stato(p)).selezione, (await stato(p)).storia.at(-1)], [[o.linee[1], o.linee[2], o.grande], 'Interseca: 2 linee, 1 cerchio']);
  assert.equal(await p.textContent('#stato-selezione'), '3 selezionati');
  // Maiusc: i pescati si aggiungono, quelli già scelti escono
  await trascinaDisegno(p, [-0.5, -0.5], [4.5, 3.5]);
  assert.equal((await stato(p)).selezione.length, 6, 'tutta la stanza');
  await p.keyboard.down('Shift'); await trascinaDisegno(p, [0.5, 0.5], [3, 2.5]); await p.keyboard.up('Shift');
  assert.deepEqual((await stato(p)).selezione, o.linee, 'con Maiusc i due cerchi escono');
  await p.keyboard.down('Shift'); await trascinaDisegno(p, [8, 2.5], [4.6, -0.5]); await p.keyboard.up('Shift');
  assert.deepEqual((await stato(p)).selezione, [...o.linee, o.impianto, o.obliqua], 'e ciò che non c\'era entra');
  // un riquadro nel vuoto svuota; Esc svuota; Ctrl+A prende tutto
  await trascinaDisegno(p, [8, 5], [9, 6]);
  assert.deepEqual([(await stato(p)).selezione, (await stato(p)).storia.at(-1)], [[], 'Finestra: nessun oggetto']);
  await p.keyboard.press('Control+A');
  assert.equal((await stato(p)).selezione.length, 8);
  await p.keyboard.press('Escape');
  assert.equal((await stato(p)).selezione.length, 0);
  // lucidi bloccati e nascosti: esclusi
  await esegui(p, 'lucido', { azione: 'imposta', nome: 'IMPIANTI', bloccato: true });
  await trascinaDisegno(p, [8, 4], [-1, -1]);
  assert.deepEqual((await stato(p)).selezione, [...o.linee, o.grande, o.piccolo], 'ciò che sta su un lucido bloccato non si prende');
  await esegui(p, 'lucido', { azione: 'imposta', nome: 'IMPIANTI', bloccato: false, visibile: false });
  await trascinaDisegno(p, [8, 4], [4.5, -1]);
  assert.deepEqual((await stato(p)).selezione, [], 'né ciò che sta su un lucido nascosto');
  await chiudi();
});

test('riquadri: a due clic, Esc lo lascia, dentro un comando che chiede di selezionare, mai mentre un comando chiede un punto', async () => {
  const { p, chiudi } = await pagina();
  const o = await pianta(p);
  // due clic: il primo nel vuoto apre il riquadro, il secondo lo chiude
  await clicDisegno(p, [4.5, 3.5]);
  const [mx, my] = await schermoDi(p, [3, 2]);
  await p.mouse.move(mx, my); await tela(p);
  assert.deepEqual([await riquadro(p), (await stato(p)).selezione], ['interseca', []]);
  await clicDisegno(p, [1.5, 0.5]);
  assert.deepEqual([await riquadro(p), (await stato(p)).selezione], ['', [o.linee[1], o.linee[2], o.grande]]);
  // un clic su un oggetto resta un clic: quello solo
  await clicDisegno(p, [2, 0]);
  assert.deepEqual((await stato(p)).selezione, [o.linee[0]]);
  // Esc lascia il riquadro a metà e non tocca altro; il clic dopo ne apre uno nuovo
  await clicDisegno(p, [5, 3.5], { modifiers: ['Shift'] });
  await p.mouse.move(mx, my); await tela(p);
  assert.equal(await riquadro(p), 'interseca');
  await p.keyboard.press('Escape');
  assert.deepEqual([await riquadro(p), (await stato(p)).selezione], ['', [o.linee[0]]], 'con Maiusc il primo clic non svuota, ed Esc chiude solo il riquadro');
  await p.keyboard.press('Escape');
  assert.deepEqual((await stato(p)).selezione, []);
  // un trascinamento che parte sopra un oggetto non apre il riquadro
  await meta(p, [2, 0], [3, 2]);
  assert.equal(await riquadro(p), '');
  await p.mouse.up();
  // dentro CANCELLA: i riquadri si sommano, poi Invio
  await riga(p, 'E');
  await trascinaDisegno(p, [0.5, 0.5], [3, 2.5]);
  assert.match((await stato(p)).invito, /\(2 selezionati, Invio/);
  await trascinaDisegno(p, [8, 2.5], [4.6, -0.5]);
  assert.deepEqual([(await stato(p)).selezione, (await stato(p)).comando], [[o.grande, o.piccolo, o.impianto, o.obliqua], 'cancella'], 'dentro un comando i pescati si aggiungono');
  await p.keyboard.press('Enter');
  assert.deepEqual([(await stato(p)).oggetti, (await stato(p)).passi.at(-1)], [4, 'Cancella']);
  await p.keyboard.press('Control+Z');
  // mentre LINEA chiede un punto il trascinamento non è un riquadro e i clic sono punti
  await riga(p, 'L');
  await meta(p, [8, 5], [9, 6]);
  assert.equal(await riquadro(p), '');
  await p.mouse.up();
  await clicDisegno(p, [8, 5]); await clicDisegno(p, [9, 5]);
  await p.keyboard.press('Enter');
  assert.deepEqual([(await stato(p)).oggetti, (await stato(p)).selezione], [9, []]);
  // un riquadro aperto si chiude da solo se parte un comando che vuole i clic
  await clicDisegno(p, [8, 3]);
  await p.mouse.move(mx, my); await tela(p);
  assert.equal(await riquadro(p), 'interseca');
  await riga(p, 'C');
  assert.equal(await riquadro(p), '');
  await p.keyboard.press('Escape');
  // dalla riga di comando, senza mouse
  await riga(p, 'SE 4,5;3,5 1,5;0,5');
  assert.deepEqual((await stato(p)).selezione, [o.linee[1], o.linee[2], o.grande]);
  await chiudi();
});

test('filtro nel pannello Proprietà: conteggio per tipo e per lucido, Tieni e Togli, filtro per proprietà', async () => {
  const { p, chiudi } = await pagina();
  const o = await pianta(p);
  const righeFiltro = () => p.evaluate(() => [...document.querySelectorAll('#pannello-proprieta .filtro-riga[data-filtro]')].map(r => r.dataset.filtro + ': ' + r.querySelector('.filtro-nome').textContent));
  await trascinaDisegno(p, [-1, -1], [8, 4]);
  assert.deepEqual([await p.textContent('#pannello-proprieta .pannello-nota'), await p.textContent('#filtro-conteggio')], ['8 oggetti selezionati', '5 linee, 3 cerchi']);
  assert.deepEqual(await righeFiltro(), ['tipo-linea: 5 linee', 'tipo-cerchio: 3 cerchi', 'lucido-l1: 6 su 0', 'lucido-l7: 2 su IMPIANTI']);
  await composta(p, 'pannello Proprietà con il filtro');
  // per lucido: togli IMPIANTI
  await p.click('#filtro-escludi-lucido-l7');
  assert.deepEqual([(await stato(p)).selezione.length, await p.textContent('#filtro-conteggio'), (await stato(p)).storia.at(-1)], [6, '4 linee, 2 cerchi', 'Filtro, tolti 2: 6 oggetti selezionati (4 linee, 2 cerchi)']);
  assert.deepEqual(await righeFiltro(), ['tipo-linea: 4 linee', 'tipo-cerchio: 2 cerchi'], 'con un lucido solo le righe per lucido non servono');
  // per tipo: tieni i cerchi
  await p.click('#filtro-tieni-tipo-cerchio');
  assert.deepEqual([(await stato(p)).selezione, await p.textContent('#filtro-conteggio'), await righeFiltro()], [[o.grande, o.piccolo], '2 cerchi', []]);
  // per proprietà: raggio sotto 0,10, scritto all'italiana, con Invio nel campo
  await p.selectOption('#filtro-cosa', 'raggioSotto');
  await p.fill('#filtro-valore', '0,10'); await p.press('#filtro-valore', 'Enter');
  assert.deepEqual([(await stato(p)).selezione, await p.textContent('#pannello-proprieta .pannello-nota')], [[o.piccolo], 'Cerchio su 0, 0,10 m']);
  // per colore, con Togli; il filtro non è un passo di Annulla
  const passi = (await stato(p)).passi.length;
  await p.keyboard.press('Control+A');
  await p.selectOption('#filtro-cosa', 'colore'); await p.selectOption('#filtro-valore', 'verde');
  await p.click('#filtro-escludi');
  assert.deepEqual([(await stato(p)).selezione.length, (await stato(p)).passi.length], [6, passi]);
  // un filtro che non trova nulla lo dice e lascia la selezione com'è
  await p.selectOption('#filtro-cosa', 'testo'); await p.fill('#filtro-valore', 'cucina'); await p.click('#filtro-tieni');
  await avvisoIntero(p, 'Nessun oggetto corrisponde al filtro: scritta "cucina"');
  assert.equal((await stato(p)).selezione.length, 6);
  // i due pulsanti in testata: simili e filtro guidato
  await clicDisegno(p, [1, 0]);   // non sul punto medio: lì la linea scelta ha una maniglia
  await p.click('#prop-simili');
  assert.deepEqual([(await stato(p)).selezione, (await stato(p)).storia.at(-1)], [o.linee, 'Simili: 4 oggetti selezionati (4 linee)']);
  await p.click('#prop-filtro');
  assert.deepEqual([(await stato(p)).comando, (await stato(p)).invito, await p.evaluate(() => document.activeElement.id)], ['filtro', 'FILTRO  Azione [Seleziona/Aggiungi/Tieni/Escludi] <Tieni>:', 'comando']);
  await p.keyboard.press('Escape');
  // dal menu Modifica
  await p.click('#menu-modifica');
  assert.ok((await p.evaluate(() => [...document.querySelectorAll('.menu button')].map(b => b.textContent))).includes('Cambia le proprietàPR'));
  await p.locator('.menu > button', { hasText: 'Selezione' }).click();
  const voci = await p.evaluate(() => [...document.querySelectorAll('.menu button')].map(b => b.textContent)), prima = voci.indexOf('Seleziona con un riquadroSE');
  assert.deepEqual(voci.slice(prima, prima + 3), ['Seleziona con un riquadroSE', 'Filtra la selezioneFI', 'Seleziona similiSS'], 'le voci del modulo, in fila, nel sottomenu Selezione');
  await p.keyboard.press('Escape');
  await chiudi();
});

for (const tema of ['dark', 'light']) test('proprietà modificabili, tema ' + tema + ': un clic sul valore, Invio scrive, "vari", elenchi, Annulla', async () => {
  const { p, chiudi } = await pagina({ tema });
  const o = await pianta(p), dati = async id => (await oggetti(p)).find(x => x.id === id);
  const proprieta = () => p.evaluate(() => [...document.querySelectorAll('#pannello-proprieta .prop')].map(r => r.querySelector('dt').textContent + ': ' + r.querySelector('dd').textContent));
  // un oggetto: clic sul valore, si scrive, Invio
  await clicDisegno(p, [2.5, 1.5]);
  assert.deepEqual(await proprieta(), ['Id: ' + o.grande, 'Lucido: 0', 'Centro: 2,00; 1,50', 'Raggio: 0,50 m', 'Diametro: 1,00 m', 'Circonferenza: 3,14 m', 'Area: 0,79 m²', 'Colore: da lucido (nero)', 'Tipo di linea: da lucido (continua)', 'Penna: da lucido (0,25 mm)']);
  await p.click('#prop-raggio');
  assert.deepEqual(await p.evaluate(() => [document.activeElement.id, document.activeElement.value, document.activeElement.getAttribute('aria-label')]), ['prop-campo-raggio', '0,50 m', 'Raggio']);
  await composta(p, 'un valore aperto');
  await p.keyboard.type('0,80'); await p.keyboard.press('Enter');
  assert.deepEqual([(await dati(o.grande)).raggio, (await stato(p)).passi.at(-1), (await stato(p)).storia.at(-1), await p.evaluate(() => document.activeElement.id)], [0.8, 'Proprietà', '1 oggetto cambiato: raggio', 'prop-raggio']);
  assert.equal((await proprieta())[3], 'Raggio: 0,80 m');
  // tutto da tastiera: Invio sul valore lo apre, un punto relativo lo sposta
  await p.focus('#prop-centro'); await p.keyboard.press('Enter');
  await p.keyboard.type('@1;0'); await p.keyboard.press('Enter');
  assert.deepEqual((await dati(o.grande)).centro, [3, 1.5]);
  // Esc lascia com'era, senza svuotare la selezione; un valore sbagliato si dice e non cambia nulla
  await p.click('#prop-raggio'); await p.keyboard.type('9'); await p.keyboard.press('Escape');
  assert.deepEqual([(await dati(o.grande)).raggio, (await stato(p)).selezione, await p.evaluate(() => document.activeElement.id)], [0.8, [o.grande], 'prop-raggio']);
  const passi = (await stato(p)).passi.length;
  await p.click('#prop-raggio'); await p.keyboard.type('tanto'); await p.keyboard.press('Enter');
  await avvisoIntero(p, '"raggio": serve un numero, per esempio 0,50');
  assert.deepEqual([(await dati(o.grande)).raggio, (await stato(p)).passi.length, (await proprieta())[3]], [0.8, passi, 'Raggio: 0,80 m']);
  // Annulla e Ripeti passano dal registro
  await p.keyboard.press('Control+Z'); await p.keyboard.press('Control+Z');
  assert.deepEqual([(await dati(o.grande)).centro, (await dati(o.grande)).raggio, (await proprieta())[3]], [[2, 1.5], 0.5, 'Raggio: 0,50 m']);
  await p.keyboard.press('Control+Y');
  assert.equal((await dati(o.grande)).raggio, 0.8);
  // più oggetti: "vari" dove differiscono, e il valore nuovo vale per tutti, in un passo solo
  await esegui(p, 'filtro', { tipo: 'cerchio' });
  assert.deepEqual(await proprieta(), ['Lucido: vari', 'Centro: vari', 'Raggio: vari', 'Lunghezze: ' + (2 * Math.PI * 0.91).toFixed(2).replace('.', ',') + ' m', 'Colore: vari', 'Tipo di linea: da lucido (continua)', 'Penna: vari']);
  await p.click('#prop-raggio');
  assert.deepEqual(await p.evaluate(() => [document.activeElement.value, document.activeElement.placeholder]), ['', 'vari']);
  await p.keyboard.type('20cm'); await p.keyboard.press('Enter');
  assert.deepEqual([(await dati(o.grande)).raggio, (await dati(o.piccolo)).raggio, (await dati(o.impianto)).raggio, (await stato(p)).storia.at(-1), (await proprieta())[2]], [0.2, 0.2, 0.2, '3 oggetti cambiati: raggio', 'Raggio: 0,20 m']);
  await p.keyboard.press('Control+Z');
  assert.deepEqual([(await dati(o.grande)).raggio, (await dati(o.piccolo)).raggio, (await dati(o.impianto)).raggio], [0.8, 0.05, 0.06], 'un solo Annulla per tutti');
  // lucido da elenco: tutti su IMPIANTI; il colore segue il lucido
  await p.click('#prop-lucido');
  assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll('.menu button')].map(b => b.textContent)), ['0', 'MURI', 'MURI-TRAMEZZI', 'APERTURE', 'QUOTE', 'ARREDI', 'IMPIANTI', 'TESTI', 'REVISIONE']);
  await p.click('.menu button:has-text("IMPIANTI")');
  assert.deepEqual([[o.grande, o.piccolo, o.impianto].map(id => 0).length, (await dati(o.grande)).lucido, (await dati(o.piccolo)).lucido, (await proprieta())[0], (await proprieta())[4]], [3, 'l7', 'l7', 'Lucido: IMPIANTI', 'Colore: da lucido (verde)']);
  // colore, tipo di linea e penna da elenco; "da lucido" li toglie
  await p.click('#prop-colore'); await p.click('.menu button:has-text("rosso")');
  await p.click('#prop-tipoLinea'); await p.click('.menu button:has-text("tratteggiata")');
  await p.click('#prop-penna'); await p.click('.menu button:has-text("0,50 mm")');
  assert.deepEqual([await dati(o.piccolo), (await proprieta()).slice(4)], [{ id: o.piccolo, tipo: 'cerchio', lucido: 'l7', centro: [1, 1], raggio: 0.05, colore: 'rosso', tipoLinea: 'tratteggiata', penna: 0.5 }, ['Colore: rosso', 'Tipo di linea: tratteggiata', 'Penna: 0,50 mm']]);
  await tela(p);
  await composta(p, 'pannello Proprietà con più oggetti');
  await p.click('#prop-colore');
  assert.equal(await p.textContent('.menu button[aria-current="true"]'), 'rosso (attuale)');
  await p.click('.menu button:has-text("da lucido")');
  assert.equal((await dati(o.piccolo)).colore, undefined);
  // un testo: la scritta si cambia, anche con spazi; l'allineamento è un elenco
  await esegui(p, 'proprieta', { oggetti: [o.piccolo], lucido: '0' });
  await p.evaluate(() => W.registro.esegui('Testo', t => W.selezione.solo([t.aggiungi({ tipo: 'testo', pos: [0, 4], testo: 'Bagno', altezza: 0.3 })])));
  await p.click('#prop-testo'); await p.keyboard.type('Bagno piano terra'); await p.keyboard.press('Enter');
  await p.click('#prop-all'); await p.click('.menu button:has-text("centro")');
  const testo = (await oggetti(p)).at(-1);
  assert.deepEqual([testo.testo, testo.all, await p.textContent('#pannello-proprieta .pannello-nota')], ['Bagno piano terra', 'centro', 'Testo su 0, "Bagno piano terra"']);
  // un oggetto su un lucido bloccato: il pannello lo dice e non cambia nulla
  await esegui(p, 'lucido', { azione: 'imposta', nome: '0', bloccato: true });
  await p.evaluate(id => W.selezione.solo([id]), o.linee[0]);
  await p.click('#prop-a'); await p.keyboard.type('9;9'); await p.keyboard.press('Enter');
  await avvisoIntero(p, 'Nulla da cambiare: lucidi bloccati');
  assert.deepEqual((await dati(o.linee[0])).a, [4, 0]);
  await composta(p, 'pannello Proprietà alla fine');
  await chiudi();
});

test('tablet: il trascinamento sposta il disegno, non apre riquadri', async () => {
  const { p, chiudi } = await pagina({ largo: 820, alto: 1100 });
  await esegui(p, 'linea', { punti: [[0, 0], [2, 0]] });
  assert.equal(await p.evaluate(() => W.lettura), true);
  const prima = await p.evaluate(() => W.vista.cx);
  await meta(p, [3, 3], [1, 1]);
  assert.equal(await riquadro(p), '');
  await p.mouse.up();
  assert.deepEqual([(await stato(p)).selezione, await p.evaluate(v => W.vista.cx !== v, prima)], [[], true]);
  await chiudi();
});
