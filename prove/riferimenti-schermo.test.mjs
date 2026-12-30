// Prove a schermo del modulo dei RIFERIMENTI E SOTTOFONDI, in un browser vero: un'immagine messa sotto (da file, trascinata, incollata),
// portata in scala con due clic e una misura, il pannello Sottofondi, un PDF vero letto dal lettore caricato a richiesta (resa, dettaglio
// quando si ingrandisce, aggancio ai vertici, estrazione dei vettori), un disegno collegato che si rilegge quando l'origine cambia,
// il file con gli allegati. Con IMMAGINI=/cartella salva alcune schermate.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs';
import { pagina, finche, quieta, composta, riga, stato, oggetti, esegui, clicDisegno, schermoDi, tela, salvato, svuotaAvvisi, avvisoIntero, finestraAperta } from './banco.mjs';
import { pdfMinimo } from './riferimenti-pdf.mjs';

const IMMAGINI = process.env.IMMAGINI;
const foto = async (p, nome) => { if (IMMAGINI) await p.screenshot({ path: path.join(IMMAGINI, 'riferimenti-' + nome + '.png') }); };
// un'immagine di prova 800 x 600: fondo bianco, una "parete" nera lunga 440 pixel (da x 100 a x 540, a 310 pixel dall'alto) e un quadrato in alto a destra
const png = p => p.evaluate(async () => {
  const t = document.createElement('canvas'); t.width = 800; t.height = 600;
  const c = t.getContext('2d'); c.fillStyle = 'white'; c.fillRect(0, 0, 800, 600); c.fillStyle = 'black'; c.fillRect(100, 300, 440, 20); c.fillRect(660, 40, 100, 100);
  return t.toDataURL('image/png').split(',')[1];
}).then(b64 => Buffer.from(b64, 'base64'));
// sceglie un file dal più del pannello Sottofondi
async function scegliFile(p, file) {
  await p.click('#sottofondo-nuovo');
  const [scelta] = await Promise.all([p.waitForEvent('filechooser'), p.click('.menu button:has-text("Immagine, PDF o file di disegno")')]);
  await scelta.setFiles(file);
}
const pronto = async (p, quanti) => { await finche(p, n => inCorso === 0 && W.doc.sottofondi.length === n && W.doc.sottofondi.every(s => { const c = rifContenuto(s); return c && c.stato === 'pronto'; }), quanti, 20000); await quieta(p); await tela(p); };
const sottofondi = p => p.evaluate(() => JSON.parse(JSON.stringify(W.doc.sottofondi)));
// dove sta nel disegno un punto del contenuto, dato in pixel dell'immagine dall'angolo in alto a sinistra (o in punti di pagina dal basso)
const dalContenuto = (p, i, x, y, largo, alto) => p.evaluate(([i, x, y, largo, alto]) => { const s = W.doc.sottofondi[i], k = s.larghezza / largo; return matPunto(sottofondoMatrice(s), [x * k, (alto === null ? y : alto - y) * k]); }, [i, x, y, largo, alto]);
// quanto è chiaro il disegno in un punto, da 0 a 255 (media dei pixel intorno)
const chiaro = (p, punto) => p.evaluate(q => { const s = vistaSchermo(W.vista, q), d = AREA.c.getImageData(Math.round(s[0] * AREA.dpr) - 1, Math.round(s[1] * AREA.dpr) - 1, 3, 3).data; let somma = 0; for (let i = 0; i < d.length; i += 4) somma += d[i] + d[i + 1] + d[i + 2]; return somma / (d.length / 4) / 3; }, punto);
const tavolo = p => p.evaluate(() => { const c = colore('--tavolo'); return [1, 3, 5].reduce((s, i) => s + parseInt(c.slice(i, i + 2), 16), 0) / 3; });

test('immagine sotto il disegno: da file, in scala con due clic e una misura, pannello, opacità, ritaglio, trascinata, incollata; resta dopo la ricarica', async () => {
  const { p, chiudi } = await pagina();
  assert.equal(await p.evaluate(() => RIF.libreria), null, 'il lettore di PDF non si carica finché non serve');
  await composta(p, 'pannello Sottofondi vuoto');
  const immagine = await png(p);
  await scegliFile(p, { name: 'rilievo.png', mimeType: 'image/png', buffer: immagine });
  await pronto(p, 1);
  let [s] = await sottofondi(p);
  assert.deepEqual([s.genere, s.nome, s.bloccato, s.opacita, !!s.allegato, await p.evaluate(() => [docLucido(W.doc, W.doc.sottofondi[0].lucido).nome, W.sottofondoScelto === W.doc.sottofondi[0].id, RIF.allegati.map(a => a.nome)])],
    ['immagine', 'rilievo.png', false, 0.5, true, ['SOTTOFONDI', true, ['rilievo.png']]]);
  assert.ok(Math.abs(s.larghezza - 800 / 150 * 2.54) < 1e-6, 'misura di partenza: una scansione a 150 punti per pollice in scala 1:100');
  await avvisoIntero(p, 'Sottofondo messo: verifica la scala');
  assert.match((await stato(p)).storia.at(-1), /^Sottofondo s\d+ messo: rilievo\.png, 13,55 x 10,16 m, misura di partenza da verificare con SFS$/);
  // si vede sotto il disegno: la parete è più scura del foglio, fuori dall'immagine c'è il tavolo
  const meta = await dalContenuto(p, 0, 320, 310, 800, 600), foglio = await dalContenuto(p, 0, 320, 200, 800, 600), fuori = await dalContenuto(p, 0, -40, 200, 800, 600), fondo = await tavolo(p);
  const [parete, bianco, vuoto] = [await chiaro(p, meta), await chiaro(p, foglio), await chiaro(p, fuori)];
  assert.ok(bianco - parete > 60 && Math.abs(vuoto - fondo) < 8, `parete ${parete}, foglio ${bianco}, fuori ${vuoto}, tavolo ${fondo}`);
  await foto(p, 'immagine');
  await composta(p, 'pannello Sottofondi con un\'immagine scelta');
  // SCALA: dal pulsante del pannello, due clic sui capi della parete e la misura vera
  await p.click('#sottofondo-scala-' + s.id);
  assert.deepEqual([(await stato(p)).comando, (await stato(p)).richiesta], ['sottofondo-scala', 'punto']);
  await clicDisegno(p, await dalContenuto(p, 0, 100, 310, 800, 600));
  await clicDisegno(p, await dalContenuto(p, 0, 540, 310, 800, 600));
  assert.match((await stato(p)).storia.at(-1), /Fra i due punti il sottofondo misura 7,4\d m/);
  await riga(p, '4,40');
  [s] = await sottofondi(p);
  const lunga = s.larghezza * s.scala * 440 / 800;
  assert.ok(Math.abs(lunga - 4.4) < 0.03, 'la parete ora è lunga 4,40 m: ' + lunga);
  assert.deepEqual([(await stato(p)).comando, (await stato(p)).passi.at(-1)], ['', 'Scala il sottofondo']);
  await tela(p);
  assert.ok(await chiaro(p, await dalContenuto(p, 0, 320, 310, 800, 600)) < 110, 'l\'immagine è stata ridisegnata alla nuova scala');
  // opacità dal cursore del pannello: un passo che si annulla
  await p.evaluate(id => { const c = document.getElementById('sottofondo-opacita-' + id); c.value = '100'; c.dispatchEvent(new Event('change', { bubbles: true })); }, s.id);
  await tela(p);
  assert.deepEqual([(await sottofondi(p))[0].opacita, await chiaro(p, await dalContenuto(p, 0, 320, 200, 800, 600)) > 250], [1, true]);
  await p.keyboard.press('Control+z');
  assert.equal((await sottofondi(p))[0].opacita, 0.5);
  // occhio: nascosto non si vede; lucchetto: bloccato non si scala
  await p.click('#sottofondo-visibile-' + s.id); await tela(p);
  assert.ok(Math.abs(await chiaro(p, await dalContenuto(p, 0, 320, 200, 800, 600)) - fondo) < 8, 'nascosto');
  await p.click('#sottofondo-visibile-' + s.id);
  await p.click('#sottofondo-bloccato-' + s.id);
  assert.deepEqual(await p.evaluate(id => [W.doc.sottofondi[0].bloccato, document.getElementById('sottofondo-scala-' + id).disabled, document.getElementById('sottofondo-bloccato-' + id).getAttribute('aria-pressed')], s.id), [true, true, 'true']);
  assert.equal((await esegui(p, 'sottofondo-sposta', { da: [0, 0], a: [1, 1] })).codice, 'bloccato');
  await p.click('#sottofondo-altro-' + s.id);
  assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll('.menu button')].map(b => [b.textContent.replace(/SF.$/, ''), b.disabled])),
    [['Scala con due punti', true], ['Allinea con due coppie di punti', true], ['Sposta', true], ['Ruota', true], ['Ritaglia', true], ['Porta sopra', false], ['Porta sotto', false], ['Inquadra', false], ['Collega un altro file', false], ['Togli', false]]);
  await composta(p, 'menu di un sottofondo');
  await p.keyboard.press('Escape');
  await p.click('#sottofondo-bloccato-' + s.id);
  // ritaglio dalla riga di comando: fuori dal riquadro torna il tavolo
  const a1 = await dalContenuto(p, 0, 0, 600, 800, 600), a2 = await dalContenuto(p, 0, 600, 250, 800, 600);
  await riga(p, `SFT ${a1.join(';')} ${a2.join(';')}`); await tela(p);
  assert.ok(Math.abs(await chiaro(p, await dalContenuto(p, 0, 710, 90, 800, 600)) - fondo) < 8 && await chiaro(p, await dalContenuto(p, 0, 320, 310, 800, 600)) < 110, 'il quadrato in alto a destra è tagliato via, la parete resta');
  await foto(p, 'ritaglio');
  // SFZ: l'immagine di una zona per l'assistente, con le coordinate per riportare un punto nel disegno
  const z1 = await dalContenuto(p, 0, 60, 360, 800, 600), z2 = await dalContenuto(p, 0, 580, 260, 800, 600);
  const zona = await esegui(p, 'sottofondo-immagine', { da: z1, a: z2, lato: 520 });
  assert.deepEqual([zona.ok, zona.passo, zona.esito.tipo, zona.esito.largo, zona.esito.nitida, zona.esito.immagine.startsWith('data:image/jpeg;base64,')], [true, null, 'image/jpeg', 520, true, true]);
  const vista = await p.evaluate(async ([e, capo]) => {
    const img = new Image(); img.src = e.immagine; await img.decode();
    const t = document.createElement('canvas'); t.width = img.width; t.height = img.height; const c = t.getContext('2d'); c.drawImage(img, 0, 0);
    const px = (capo[0] - e.da[0]) * e.pixelPerMetro, py = (e.a[1] - capo[1]) * e.pixelPerMetro, buio = (x, y) => c.getImageData(Math.round(x), Math.round(y), 1, 1).data[0] < 90;
    return [buio(px + 6, py), buio(px - 6, py), buio(px + 6, py - 20)];   // subito dentro la parete è nero, subito prima e sopra no
  }, [zona.esito, await dalContenuto(p, 0, 100, 310, 800, 600)]);
  assert.deepEqual(vista, [true, false, false], 'un punto visto nell\'immagine torna nel disegno con da, a e pixelPerMetro');
  // trascinata sul disegno: nasce centrata dove è stata lasciata. Incollata dagli appunti: al centro della vista
  await svuotaAvvisi(p);
  const [dx, dy] = await schermoDi(p, [30, 20]);
  await p.evaluate(async ([b64, x, y]) => {
    const dati = new DataTransfer(); dati.items.add(new File([Uint8Array.from(atob(b64), c => c.charCodeAt(0))], 'schizzo.png', { type: 'image/png' }));
    AREA.sopra.dispatchEvent(new DragEvent('drop', { dataTransfer: dati, bubbles: true, cancelable: true, clientX: x, clientY: y }));
  }, [immagine.toString('base64'), dx, dy]);
  await pronto(p, 2);
  let tutti = await sottofondi(p);
  assert.deepEqual([tutti[1].nome, Math.round((tutti[1].pos[0] + tutti[1].larghezza / 2) * 100) / 100, Math.round((tutti[1].pos[1] + tutti[1].altezza / 2) * 100) / 100], ['schizzo.png', 30, 20]);
  await p.evaluate(b64 => {
    const dati = new DataTransfer(); dati.items.add(new File([Uint8Array.from(atob(b64), c => c.charCodeAt(0))], 'image.png', { type: 'image/png' }));
    document.getElementById('comando').dispatchEvent(new ClipboardEvent('paste', { clipboardData: dati, bubbles: true, cancelable: true }));
  }, immagine.toString('base64'));
  await pronto(p, 3);
  tutti = await sottofondi(p);
  assert.deepEqual([tutti.map(v => v.nome), await p.evaluate(() => [...document.querySelectorAll('.sotto')].map(r => r.querySelector('.nome').textContent))],
    [['rilievo.png', 'schizzo.png', 'image.png'], ['image.png', 'schizzo.png', 'rilievo.png']], 'nel pannello sta in alto quello disegnato sopra');
  // ordine fra i sottofondi dal menu, e Togli
  await p.click('#sottofondo-altro-' + tutti[2].id); await p.click('.menu button:has-text("Porta sotto")');
  assert.deepEqual((await sottofondi(p)).map(v => v.nome), ['rilievo.png', 'image.png', 'schizzo.png']);
  await p.click('#sottofondo-altro-' + tutti[2].id); await p.click('.menu button:has-text("Togli")');
  assert.deepEqual((await sottofondi(p)).map(v => v.nome), ['rilievo.png', 'schizzo.png']);
  await composta(p, 'pannello Sottofondi con due immagini');
  // un file che non è un'immagine vera non entra, e lo dice
  await svuotaAvvisi(p);
  const [daRiga] = await Promise.all([p.waitForEvent('filechooser'), riga(p, 'SF', 'File')]);   // SF dalla riga di comando apre la stessa scelta del file
  await daRiga.setFiles({ name: 'finta.png', mimeType: 'image/png', buffer: Buffer.from('non sono una immagine') });
  await avvisoIntero(p, 'L\'immagine finta.png non si legge');
  await quieta(p);
  assert.equal((await sottofondi(p)).length, 2);
  // chiudendo e riaprendo l'app i sottofondi ci sono ancora, con il loro contenuto
  await salvato(p);
  await p.reload();
  await finche(p, () => document.body.dataset.pronta === '1' && W && W.doc.sottofondi.length === 2);
  await p.keyboard.press('Escape');
  await pronto(p, 2);
  assert.ok(await chiaro(p, await dalContenuto(p, 0, 320, 310, 800, 600)) < 110, 'dopo la ricarica la parete si vede ancora');
  await chiudi();
});

test('PDF sotto il disegno: lettore caricato a richiesta, scala letta dal testo, dettaglio quando si ingrandisce, aggancio ai vertici, vettori estratti', async () => {
  const { p, chiudi } = await pagina({ tema: 'light' });
  await scegliFile(p, { name: 'pianta.pdf', mimeType: 'application/pdf', buffer: Buffer.from(pdfMinimo()) });
  await pronto(p, 1);
  const [s] = await sottofondi(p);
  assert.deepEqual([s.genere, s.pagina, Math.round(s.larghezza * 100) / 100, Math.round(s.altezza * 100) / 100], ['pdf', 1, 42, 29.7]);
  assert.match((await stato(p)).storia.at(-1), /pianta\.pdf, 42,00 x 29,70 m, pagina 1 di 1, foglio A3 orizzontale, scala letta dal testo 1:100, da verificare con SFS$/);
  await avvisoIntero(p, 'Sottofondo messo: verifica la scala');
  assert.equal(await p.evaluate(() => typeof RIF.libreria.then), 'function', 'il lettore è stato caricato adesso');
  // la pagina si vede: una linea del rettangolo è più scura del foglio
  await finche(p, () => inCorso === 0 && [...RIF.rese.values()].some(r => r.base));
  await tela(p);
  const sulLato = await dalContenuto(p, 0, 300, 100, 1190.55, null), sulFoglio = await dalContenuto(p, 0, 300, 200, 1190.55, null);
  assert.ok(await chiaro(p, sulFoglio) - await chiaro(p, sulLato) > 25, 'il lato del rettangolo si vede');
  await foto(p, 'pdf');
  // i tracciati arrivano da soli poco dopo la prima resa
  await finche(p, () => { const c = [...RIF_CONTENUTI.values()][0]; return inCorso === 0 && c.pagina[1].tracciati; });
  assert.equal(await p.evaluate(() => [...RIF_CONTENUTI.values()][0].pagina[1].tracciati.length), 5);
  // ingrandendo molto la parte che si vede viene rifatta alla risoluzione dello schermo, entro il tetto di memoria
  const base = await p.evaluate(() => { const r = [...RIF.rese.values()][0]; return [r.base.tela.width, r.fine]; });
  assert.deepEqual(base, [2400, null]);
  const scritta = await schermoDi(p, await dalContenuto(p, 0, 130, 114, 1190.55, null));
  await p.mouse.move(...scritta);
  for (let i = 0; i < 6; i++) await p.mouse.wheel(0, -300);
  await finche(p, () => inCorso === 0 && [...RIF.rese.values()][0].fine);
  await quieta(p); await tela(p);
  const fine = await p.evaluate(() => { const r = [...RIF.rese.values()][0], s = W.doc.sottofondi[0]; return { px: r.fine.pixelPerPunto, base: r.base.pixelPerPunto, pixel: r.fine.tela.width * r.fine.tela.height, voluto: AREA.dpr * W.vista.zoom * s.scala * s.larghezza / 1190.55 }; });
  assert.ok(fine.px > fine.base * 2 && fine.px >= fine.voluto * 0.8 && fine.pixel <= 12000000, JSON.stringify(fine));
  await foto(p, 'pdf-dettaglio');
  // aggancio ai vertici del PDF: con il comando Linea il clic vicino a un vertice cade sul vertice
  await p.keyboard.press('Escape');
  await esegui(p, 'sottofondo-inquadra', {});
  await tela(p);
  const v1 = await dalContenuto(p, 0, 100, 100, 1190.55, null), v2 = await dalContenuto(p, 0, 500, 400, 1190.55, null), passo = await p.evaluate(() => 6 / W.vista.zoom);
  await riga(p, 'L');
  await clicDisegno(p, [v1[0] + passo, v1[1] - passo]);
  assert.deepEqual(await p.evaluate(() => aggSegno && aggSegno.tipo === 'sottofondo' && document.getElementById('lavoro').dataset.aggancio === 'sottofondo' && aggSegno.p.map(n => Math.round(n * 1e6))), v1.map(n => Math.round(n * 1e6)), 'il segno dell\'aggancio sta sul vertice');
  await clicDisegno(p, [v2[0] - passo, v2[1] + passo]);
  await riga(p, '');
  const linea = (await oggetti(p))[0];
  assert.ok(Math.hypot(linea.da[0] - v1[0], linea.da[1] - v1[1]) < 1e-9 && Math.hypot(linea.a[0] - v2[0], linea.a[1] - v2[1]) < 1e-9, 'la linea ricalca la diagonale del PDF, da vertice a vertice');
  // con AGGANCIO spento il punto resta dov'è il cursore
  await p.keyboard.press('F3');
  await riga(p, 'L'); await clicDisegno(p, [v1[0] + passo, v1[1] - passo]); await p.keyboard.press('Escape');
  assert.equal(await p.evaluate(() => aggSegno), null);
  await p.keyboard.press('F3');
  // ESTRAI-VETTORI dal menu del sottofondo: lucido MURI, tutta la pagina
  await p.click('#sottofondo-altro-' + s.id); await p.click('.menu button:has-text("Estrai i vettori")');
  await finche(p, () => document.getElementById('lavoro').dataset.comando === 'sottofondo-vettori');
  await riga(p, 'MURI', 'Tutto');
  const estratti = await oggetti(p);
  assert.deepEqual([estratti.length, estratti.slice(1).map(o => o.tipo), await p.evaluate(() => [...new Set(W.doc.oggetti.slice(1).map(o => docLucido(W.doc, o.lucido).nome))])], [5, ['polilinea', 'linea', 'polilinea', 'polilinea'], ['MURI']]);
  assert.match((await stato(p)).storia.at(-1), /^4 oggetti estratti dal PDF sul lucido MURI: 1 linea, 3 polilinee$/);
  await p.keyboard.press('Control+z');
  assert.equal((await oggetti(p)).length, 1, 'un passo solo');
  // l'immagine nitida di una zona, per l'assistente: la via che aspetta
  const zona = await p.evaluate(async ([da, a]) => { const e = await rifImmagineZona({ da, a, lato: 1600 }); return [e.ok, e.esito.nitida, e.esito.largo, e.esito.immagine.length > 2000]; }, [await dalContenuto(p, 0, 90, 90, 1190.55, null), await dalContenuto(p, 0, 190, 140, 1190.55, null)]);
  assert.deepEqual(zona, [true, true, 1600, true]);
  await svuotaAvvisi(p);
  await composta(p, 'area di lavoro con un PDF sotto, tema chiaro');
  // un PDF di due pagine: entra la prima, le frecce del pannello passano alla seconda (un A4 verticale) tenendo la scala
  await scegliFile(p, { name: 'tavole.pdf', mimeType: 'application/pdf', buffer: Buffer.from(pdfMinimo({ pagine: 2 })) });
  await pronto(p, 2);
  assert.ok((await stato(p)).storia.includes('Il PDF ha 2 pagine: è stata messa la prima, le altre si scelgono dal pannello Sottofondi'));
  const due = (await sottofondi(p))[1];
  assert.equal(await p.evaluate(() => document.querySelector('.sotto-pagine span').textContent), 'Pagina 1 di 2');
  await p.click('#sottofondo-pagina-dopo-' + due.id);
  await finche(p, () => inCorso === 0 && W.doc.sottofondi[1].pagina === 2 && document.querySelector('.sotto-pagine span').textContent === 'Pagina 2 di 2');
  const seconda = (await sottofondi(p))[1];
  assert.deepEqual([Math.round(seconda.larghezza * 100) / 100, Math.round(seconda.altezza * 100) / 100, await p.evaluate(id => document.getElementById('sottofondo-pagina-dopo-' + id).disabled, due.id)], [21, 29.7, true]);
  await finche(p, () => inCorso === 0 && RIF.rese.get(W.doc.sottofondi[1].allegato + '/2') && RIF.rese.get(W.doc.sottofondi[1].allegato + '/2').base);
  await esegui(p, 'sottofondo-inquadra', { sottofondo: due.id }); await tela(p);
  assert.ok(await chiaro(p, await dalContenuto(p, 1, 300, 300, 595.28, null)) - await chiaro(p, await dalContenuto(p, 1, 250, 400, 595.28, null)) > 25, 'la linea della seconda pagina si vede');
  // ruotato e ritagliato: il dettaglio ingrandito resta al suo posto
  await esegui(p, 'sottofondo-ruota', { sottofondo: due.id, angolo: 30 });
  const sullaLinea = await dalContenuto(p, 1, 250, 400, 595.28, null);
  await p.evaluate(q => { Object.assign(W.vista, { cx: q[0], cy: q[1], zoom: 2500 }); notizia('vista'); }, sullaLinea);
  await finche(p, () => inCorso === 0 && RIF.rese.get(W.doc.sottofondi[1].allegato + '/2').fine);
  await quieta(p); await tela(p);
  assert.ok(await chiaro(p, [sullaLinea[0] + 0.05, sullaLinea[1]]) - await chiaro(p, sullaLinea) > 25, 'la linea ruotata passa ancora per il suo punto, anche nel dettaglio');
  await foto(p, 'pdf-ruotato');
  await esegui(p, 'sottofondo-togli', { sottofondo: due.id });
  await svuotaAvvisi(p);
  // un PDF rotto non entra, e lo dice
  await scegliFile(p, { name: 'rotto.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 niente') });
  await avvisoIntero(p, 'Il PDF rotto.pdf non si legge');
  await quieta(p);
  assert.equal((await sottofondi(p)).length, 1);
  await chiudi();
});

test('disegno collegato: dall\'archivio, attenuato, con i suoi lucidi, aggancio ai suoi punti; si rilegge quando l\'origine cambia; mancante; unito', async () => {
  const { p, chiudi } = await pagina();
  // nell'archivio c'è un altro disegno, con due muri e un cerchio fra gli arredi
  const idOrigine = await p.evaluate(async () => {
    const d = docNuovo('Pianta terra'), muri = d.lucidi.find(l => l.nome === 'MURI').id, arredi = d.lucidi.find(l => l.nome === 'ARREDI').id;
    d.oggetti.push({ id: 'o1', tipo: 'linea', lucido: muri, da: [2, 1], a: [6, 1] }, { id: 'o2', tipo: 'linea', lucido: muri, da: [6, 1], a: [6, 4] }, { id: 'o3', tipo: 'cerchio', lucido: arredi, centro: [4, 2.5], raggio: 0.5 });
    await magazzinoSalva(docControlla(d)); await aggiornaIndice();
    return d.id;
  });
  await p.click('#sottofondo-nuovo'); await p.click('.menu button:has-text("Disegno dell\'archivio")');
  await finestraAperta(p);
  await composta(p, 'finestra Collega un disegno');
  assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll('.sotto-disegni button')].map(b => b.textContent)), ['Pianta terra']);
  await p.click('.sotto-disegni button');
  await pronto(p, 1);
  let [s] = await sottofondi(p);
  assert.deepEqual([s.genere, s.disegno, s.allegato, s.origine, s.pos, s.larghezza, s.altezza], ['disegno', idOrigine, null, [2, 1], [2, 1], 4, 3]);
  await esegui(p, 'sottofondo-inquadra', {}); await tela(p);
  // si vede, più tenue di un oggetto vero disegnato accanto
  await riga(p, 'L 2;1,5 6;1,5', '');
  await p.keyboard.press('Escape'); await tela(p);
  const fondo = await tavolo(p), [collegato, vero] = [await chiaro(p, [3.33, 1]), await chiaro(p, [3.33, 1.5])];
  assert.ok(collegato - fondo > 20 && vero - collegato > 20, `riferimento ${collegato}, oggetto vero ${vero}, tavolo ${fondo}`);
  await foto(p, 'disegno-collegato');
  // non si seleziona come un oggetto
  await clicDisegno(p, [5, 1]);
  assert.deepEqual((await stato(p)).selezione, []);
  // i suoi lucidi nel pannello: solo quelli che hanno oggetti; spento MURI restano gli arredi
  assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll('.sotto-lucido')].map(r => [r.querySelector('.nome').textContent, r.dataset.visibile])), [['MURI', 'si'], ['ARREDI', 'si']]);
  await composta(p, 'pannello Sottofondi con un disegno collegato');
  await p.click('[data-lucido-esterno="MURI"]'); await tela(p);
  assert.deepEqual([(await sottofondi(p))[0].spenti, Math.abs(await chiaro(p, [4.33, 1]) - fondo) < 8, await chiaro(p, [4.02, 2.9996]) - fondo > 20], [['MURI'], true, true]);
  await p.click('[data-lucido-esterno="MURI"]');
  // aggancio agli estremi del riferimento
  await riga(p, 'L');
  await clicDisegno(p, [6.03, 3.96]); await clicDisegno(p, [2.02, 1.03]); await riga(p, '');
  assert.deepEqual((await oggetti(p)).at(-1).da.concat((await oggetti(p)).at(-1).a), [6, 4, 2, 1]);
  // l'origine cambia (salvata da un'altra scheda o riaperta più tardi): qui si rilegge da sola
  await p.evaluate(async id => {
    const letto = await magazzinoLeggi(id);
    letto.doc.oggetti.push({ id: 'o9', tipo: 'linea', lucido: letto.doc.oggetti[0].lucido, da: [2, 4], a: [6, 4] });
    await magazzinoSalva(docControlla(letto.doc)); await aggiornaIndice();
  }, idOrigine);
  await finche(p, () => inCorso === 0 && rifAppiattito(W.doc, W.doc.sottofondi[0]).voci.length === 4);
  await tela(p);
  assert.ok(await chiaro(p, [4.33, 4]) - fondo > 20, 'la linea nuova dell\'origine si vede');
  // l'origine viene eliminata: il riferimento resta, e dice che non la trova; rimessa, torna
  const copia = await p.evaluate(async id => { const letto = await magazzinoLeggi(id); await magazzinoElimina(id); await aggiornaIndice(); return letto.doc; }, idOrigine);
  await finche(p, () => rifContenuto(W.doc.sottofondi[0]).stato === 'manca');
  await tela(p);
  assert.deepEqual(await p.evaluate(() => [document.querySelector('.sotto .nome').getAttribute('aria-label'), document.querySelector('.sotto-dettagli .pannello-nota').textContent.endsWith('non trovato'), comandoEsegui(W, 'sottofondo-unisci', {}).codice]),
    ['Pianta terra, Disegno collegato, non trovato', true, 'manca']);
  await foto(p, 'disegno-mancante');
  await p.evaluate(async doc => { await magazzinoSalva(doc, { tenere: true }); await aggiornaIndice(); }, copia);
  await finche(p, () => inCorso === 0 && rifContenuto(W.doc.sottofondi[0]).stato === 'pronto');
  // UNISCI dal menu: gli oggetti diventano veri, sui lucidi con il nome del riferimento davanti; un passo solo
  const prima = (await oggetti(p)).length;
  await p.click('#sottofondo-altro-' + s.id); await p.click('.menu button:has-text("Unisci nel disegno")');
  await riga(p, 'Prefisso');
  assert.deepEqual([(await oggetti(p)).length - prima, (await sottofondi(p)).length, await p.evaluate(() => W.doc.lucidi.filter(l => l.nome.startsWith('PIANTA-TERRA-')).map(l => l.nome)), (await stato(p)).passi.at(-1)],
    [4, 0, ['PIANTA-TERRA-MURI', 'PIANTA-TERRA-ARREDI'], 'Unisci il riferimento']);
  await p.keyboard.press('Control+z');
  assert.deepEqual([(await oggetti(p)).length, (await sottofondi(p)).length], [prima, 1]);
  // un file di disegno scelto dal computer entra come riferimento tenuto in copia; due disegni non si collegano a vicenda
  const file = await p.evaluate(() => { const d = docNuovo('Dettaglio scala'); d.oggetti.push({ id: 'o1', tipo: 'cerchio', lucido: d.lucidi[0].id, centro: [20, 20], raggio: 1 }); return JSON.stringify(docControlla(d)); });
  await svuotaAvvisi(p);
  await scegliFile(p, { name: 'Dettaglio scala.lucido', mimeType: 'application/json', buffer: Buffer.from(file) });
  await pronto(p, 2);
  [, s] = await sottofondi(p);
  assert.deepEqual([s.genere, s.nome, s.disegno, !!s.allegato, s.origine, s.pos], ['disegno', 'Dettaglio scala.lucido', null, true, [19, 19], [19, 19]]);
  await avvisoIntero(p, 'Riferimento messo: Dettaglio scala.lucido');
  const giro = await p.evaluate(async id => {
    const letto = await magazzinoLeggi(id);
    letto.doc.sottofondi.push(sottofondoControlla({ id: 's99', genere: 'disegno', nome: 'Torna indietro', lucido: letto.doc.lucidi[0].id, disegno: W.doc.id, larghezza: 1, altezza: 1 }));
    await magazzinoSalva(letto.doc); await salvaDisegno(); await aggiornaIndice();
    return new Promise(ok => setTimeout(() => ok(null), 50));
  }, idOrigine);
  assert.equal(giro, null);
  await finche(p, () => inCorso === 0 && rifAppiattito(W.doc, W.doc.sottofondi[0]).avvisi.length === 1);
  await p.click('#sottofondo-' + (await sottofondi(p))[0].id);
  assert.equal(await p.evaluate(() => document.querySelector('.sotto-avviso').textContent), 'Pianta terra > Torna indietro: riferimento circolare, non si disegna');
  await svuotaAvvisi(p);
  await composta(p, 'pannello Sottofondi con un riferimento circolare');
  await chiudi();
});

test('Scarica con allegati e riapri: il disegno torna con i suoi sottofondi; da telefono i sottofondi si vedono e non si toccano', async () => {
  const { p, chiudi } = await pagina();
  await scegliFile(p, { name: 'rilievo.png', mimeType: 'image/png', buffer: await png(p) });
  await pronto(p, 1);
  await riga(p, 'L 0;0 4,40;0', '');
  await p.keyboard.press('Escape');
  await svuotaAvvisi(p);
  // File, Scarica con allegati: un file solo
  await p.click('#menu-file');
  const [file] = await Promise.all([p.waitForEvent('download'), p.click('.menu button:has-text("Scarica con allegati")')]);
  assert.equal(file.suggestedFilename(), 'Disegno 1.lucidopacco');
  const byte = fs.readFileSync(await file.path());
  assert.ok(byte.subarray(0, 14).toString() === 'LUCIDOPACCO 1 ' && byte.includes(Buffer.from([0x89, 0x50, 0x4e, 0x47])), 'dentro c\'è anche l\'immagine, così com\'è');
  // riaperto con Apri un file: disegno nuovo, sottofondo ricollegato a un allegato nuovo, che si vede
  const idPrima = (await sottofondi(p))[0].allegato;
  await p.click('#menu-file');
  const [scelta] = await Promise.all([p.waitForEvent('filechooser'), p.click('.menu button:has-text("Apri un file")')]);
  await scelta.setFiles({ name: 'Disegno 1.lucidopacco', mimeType: 'application/octet-stream', buffer: byte });
  await finche(p, () => inCorso === 0 && INDICE.length === 2);
  await pronto(p, 1);
  const [s] = await sottofondi(p);
  assert.deepEqual([s.nome, s.genere, s.allegato !== idPrima, (await oggetti(p)).length, (await stato(p)).storia.includes('1 allegato rimesso in archivio')], ['rilievo.png', 'immagine', true, 1, true]);
  await esegui(p, 'sottofondo-inquadra', {}); await tela(p);
  assert.ok(await chiaro(p, await dalContenuto(p, 0, 320, 310, 800, 600)) < 110, 'la parete dell\'immagine si vede nel disegno riaperto');
  // l'allegato sparisce dall'archivio (un disegno aperto altrove senza i suoi allegati): il sottofondo resta, "non trovato"; si collega un altro file
  await p.evaluate(async () => { const s = W.doc.sottofondi[0]; await allegatoTogli(s.allegato); RIF_CONTENUTI.delete(s.allegato); RIF.figure.delete(s.allegato); ridisegna(); });
  await finche(p, () => inCorso === 0 && rifContenuto(W.doc.sottofondi[0]) && rifContenuto(W.doc.sottofondi[0]).stato === 'manca');
  assert.equal(await p.evaluate(() => document.querySelector('.sotto .nome').getAttribute('aria-label')), 'rilievo.png, Immagine, non trovato');
  await p.click('#sottofondo-altro-' + s.id);
  const [altro] = await Promise.all([p.waitForEvent('filechooser'), p.click('.menu button:has-text("Collega un altro file")')]);
  await altro.setFiles({ name: 'rilievo nuovo.png', mimeType: 'image/png', buffer: await png(p) });
  await pronto(p, 1);
  assert.deepEqual(await p.evaluate(id => [W.doc.sottofondi[0].id === id, W.doc.sottofondi[0].nome, W.registro.fatti.at(-1).nome, rifContenuto(W.doc.sottofondi[0]).nome], s.id), [true, 'rilievo.png', 'Imposta il sottofondo', 'rilievo nuovo.png']);
  await tela(p);
  assert.ok(await chiaro(p, await dalContenuto(p, 0, 320, 310, 800, 600)) < 110, 'con il file nuovo la parete si vede di nuovo');
  await salvato(p);
  // gli allegati di un disegno eliminato da tempo, che nessuno usa, vengono tolti; quelli in uso e quelli giovani restano
  const pulizia = await p.evaluate(async () => {
    await deposito().scrivi([['allegati', 'avecchio', { id: 'avecchio', disegno: 'dvia', nome: 'vecchio.png', tipo: 'image/png', dati: new Blob(['x']), creato: 1, peso: 1 }]]);
    const giovane = await allegatoMetti({ disegno: 'dvia', nome: 'giovane.png', tipo: 'image/png', dati: new Blob(['x']) });
    const tolti = await rifPulisci();
    return [tolti, await allegatoLeggi('avecchio'), !!await allegatoLeggi(giovane), !!await allegatoLeggi(W.doc.sottofondi[0].allegato)];
  });
  assert.deepEqual(pulizia, [1, null, true, true]);
  await chiudi();

  // telefono: il disegno con il suo sottofondo si legge; a mano non si mettono sottofondi
  const tel = await pagina({ largo: 390, alto: 844, tocco: true });
  const q = tel.p;
  assert.equal(await q.evaluate(() => document.body.dataset.modo), 'telefono');
  const dati = await q.evaluate(async () => {
    const t = document.createElement('canvas'); t.width = 200; t.height = 100; const c = t.getContext('2d'); c.fillStyle = 'white'; c.fillRect(0, 0, 200, 100);
    const id = await rifAllegatoPronto({ nome: 'foto.png', tipo: 'image/png', dati: await new Promise(ok => t.toBlob(ok, 'image/png')) });
    const proposta = propostaApri(W.registro, { titolo: 'Foto sotto', fonte: 'assistente' });
    const messo = comandoEsegui(W, 'sottofondo', { allegato: id, pos: [2, 2], larghezza: 6 }, { fonte: 'assistente', proposta });
    const vista = await rifImmagineZona({ lato: 200 });   // l'assistente guarda il sottofondo già dentro la proposta
    proposta.accetta();
    return [messo.ok && vista.ok && vista.esito.nitida && vista.esito.largo === 200, W.doc.sottofondi.length, comandoEsegui(W, 'sottofondo-sposta', { da: [0, 0], a: [1, 1] }, { fonte: 'tocco' }).codice, comandoEsegui(W, 'sottofondi', {}, { fonte: 'tocco' }).ok];
  });
  assert.deepEqual(dati, [true, 1, 'vietato', true], 'l\'assistente mette il sottofondo in proposta; a mano dal telefono si può solo leggere');
  await q.evaluate(() => comandoEsegui(W, 'sottofondo-inquadra', {}, { fonte: 'tocco' }));
  await finche(q, () => inCorso === 0); await tela(q);
  assert.ok(await chiaro(q, [5, 3.5]) - await tavolo(q) > 40, 'sul telefono il sottofondo si vede');
  await svuotaAvvisi(q);
  await composta(q, 'telefono con un sottofondo');
  await tel.chiudi();
});
