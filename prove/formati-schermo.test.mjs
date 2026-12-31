// Prove a schermo dei FORMATI, in un browser vero: importa DXF e DWG dal menu File e dalla riga di comando, esporta DXF, DWG, SVG e PNG,
// immagine del disegno per l'assistente, finestra della stampa e foglio in PDF, convertitore DWG caricato a richiesta e tenuto senza rete.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pagina, riga, stato, oggetti, salvato, esegui, tela, finche, pausa, composta, avvisoIntero, svuotaAvvisi, finestraAperta, finestraChiusa, quieta, INDIRIZZO, NOME } from './banco.mjs';
import { RADICE } from './carica.mjs';

const IMMAGINI = process.env.IMMAGINI;
const esempio = nome => fs.readFileSync(path.join(RADICE, 'prove', 'esempi', nome));
const foto = async (p, nome) => { if (IMMAGINI) await p.screenshot({ path: path.join(IMMAGINI, nome + '.png') }); };

// Il banco serve una copia della cartella senza lib/: la si aggiunge qui. La cartella del banco si riconosce chiedendo al suo server un file segnaposto.
let conLibreria = null;
async function libreriaNelBanco() {
  if (conLibreria) return conLibreria;
  for (const nome of fs.readdirSync(os.tmpdir()).filter(n => n.startsWith(NOME + '-banco-'))) {
    const cartella = path.join(os.tmpdir(), nome), segno = 'segno-' + process.pid + '-' + Math.random().toString(36).slice(2) + '.txt';
    try { fs.writeFileSync(path.join(cartella, segno), 'x'); } catch (e) { continue; }
    const mia = await fetch(INDIRIZZO + segno).then(r => r.ok, () => false);
    fs.rmSync(path.join(cartella, segno), { force: true });
    if (mia) { fs.cpSync(path.join(RADICE, 'lib'), path.join(cartella, 'lib'), { recursive: true }); return conLibreria = cartella; }
  }
  assert.fail('cartella del banco non trovata');
}
// scaricato(p, azione) -> { nome, dati }: come scarico() del banco, ma tiene i dati così come sono (un DWG e un PNG non sono testo)
async function scaricato(p, azione) {
  const [s] = await Promise.all([p.waitForEvent('download'), azione()]);
  return { nome: s.suggestedFilename(), dati: fs.readFileSync(await s.path()) };
}
const voce = (p, testo) => p.click(`.menu button:has-text("${testo}")`);
// importa(p, nome, dati, come): sceglie un file nella finestra del sistema aperta da "come"
async function importa(p, nome, dati, come) {
  const [scelta] = await Promise.all([p.waitForEvent('filechooser'), come()]);
  await scelta.setFiles({ name: nome, mimeType: 'application/octet-stream', buffer: Buffer.from(dati) });
  await pausa(50); await quieta(p);
}
const dalMenu = p => async () => { await p.click('#menu-file'); await voce(p, 'Importa DXF o DWG'); };
const storia = async p => (await stato(p)).storia;

test('importa un DXF dal menu File: disegno nuovo, rapporto di ciò che non è entrato, unità scelte dalla riga di comando', async () => {
  const { p, chiudi } = await pagina();
  await riga(p, 'L 0;0 1;0', ''); await salvato(p);
  await importa(p, 'stanza-r12.dxf', esempio('stanza-r12.dxf'), dalMenu(p));
  // un rapporto in una finestra: qualcosa non è stato letto
  await finestraAperta(p);
  assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll('#esp-rapporto li')].map(li => li.textContent)), [
    'File DXF di AutoCAD R12: 12 oggetti letti, 4 lucidi, 1 blocco.',
    'Il file non dichiara le unità: lette come metri. Se le misure non tornano, importalo di nuovo scegliendo centimetri o millimetri.',
    'Il disegno misura 440,00 x 350,00 m.',
    '4 oggetti non letti: 2 POINT, 1 INSERT senza blocco, 1 3DFACE.',
    '1 polilinea con archi divisa in tratti dritti e archi.',
    '1 blocco specchiato o con scale diverse sui due assi: letto come oggetti sciolti.']);
  await composta(p, 'rapporto di importazione');
  await foto(p, 'formati-rapporto');
  await p.click('#esp-rapporto-chiudi'); await finestraChiusa(p);
  await avvisoIntero(p, 'Importato: stanza-r12');
  // è un disegno nuovo, accanto a quello di prima, con i suoi lucidi; il disegno sta tutto nella vista; gli avvisi sono nella storia dei comandi
  assert.deepEqual(await p.evaluate(() => [INDICE.length, W.doc.nome, W.doc.oggetti.length, W.doc.lucidi.map(l => l.nome).join(' '), Object.keys(W.doc.blocchi).join(' '), W.doc.origine.formato, W.doc.origine.file]), [2, 'stanza-r12', 12, '0 MURI ARREDI NASCOSTO', 'PORTA', 'dxf', 'stanza-r12.dxf']);
  assert.ok(await p.evaluate(() => { const r = vistaRiquadro(W.vista), d = docIngombro(W.doc); return r.x1 <= d.x1 && r.x2 >= d.x2 && r.y1 <= d.y1 && r.y2 >= d.y2; }), 'zoom su tutto il disegno');
  assert.ok((await storia(p)).includes('4 oggetti non letti: 2 POINT, 1 INSERT senza blocco, 1 3DFACE.'));
  await salvato(p);
  await svuotaAvvisi(p);
  // dalla riga di comando, dicendo che il file è in centimetri: la stanza misura 4,40 x 3,00 m
  await importa(p, 'stanza-r12.dxf', esempio('stanza-r12.dxf'), () => riga(p, 'IMP', 'Cm'));
  await finestraAperta(p); await p.click('#esp-rapporto-chiudi'); await finestraChiusa(p);
  assert.deepEqual(await p.evaluate(() => { const d = docIngombro(W.doc, { soloVisibili: false }); return [INDICE.length, misura(d.x2 - d.x1), misura(d.y2 - d.y1)]; }), [3, '4,40', '3,50']);
  assert.ok((await storia(p)).includes('Unità scelte da te: centimetri, misure convertite in metri.'));
  await tela(p); await foto(p, 'formati-importato');
  // un file che non è un disegno: lo dice e non apre nulla
  await svuotaAvvisi(p);
  await importa(p, 'rotto.dxf', 'ciao', dalMenu(p));
  await avvisoIntero(p, 'Questo file non si legge come DXF');
  assert.equal(await p.evaluate(() => INDICE.length), 3);
  // anche "Apri un file" accetta i DXF, e dice nella storia che cosa ha letto
  await svuotaAvvisi(p);
  await importa(p, 'dettagli.dxf', esempio('dettagli-2010.dxf'), async () => { await p.click('#menu-file'); await voce(p, 'Apri un file'); });
  await avvisoIntero(p, 'Aperto: dettagli');
  assert.ok((await storia(p)).includes('3 oggetti non letti: 2 MULTILEADER, 1 IMAGE.'));
  assert.equal(await p.evaluate(() => document.getElementById('scelta-disegno') === null && estensioniLeggibili().slice(0, 4).join(' ')), '.lucido .json .dwg .dxf', 'i formati di questo modulo; altri moduli ne aggiungono');
  await chiudi();
});

test('esporta in DXF, SVG e PNG dal menu e dalla riga di comando; l\'immagine del disegno per chi deve vederlo', async () => {
  const { p, chiudi } = await pagina();
  await riga(p, 'L 0;0 4,40;0 @0;3', '', 'C 2;1,5 0,5'); await salvato(p);
  await p.click('#menu-file');
  const dxf = await scaricato(p, () => voce(p, 'Esporta in DXF'));
  assert.equal(dxf.nome, 'Disegno 1.dxf');
  const testo = dxf.dati.toString('latin1');
  assert.ok(testo.startsWith('  0\r\nSECTION\r\n  2\r\nHEADER') && testo.includes('AC1018') && testo.endsWith('EOF\r\n'));
  assert.deepEqual([(testo.match(/\r\nLINE\r\n/g) || []).length, (testo.match(/\r\nCIRCLE\r\n/g) || []).length], [2, 1]);
  await avvisoIntero(p, 'Scaricato: Disegno 1.dxf');
  // il file scritto si riapre uguale
  await importa(p, 'ritorno.dxf', dxf.dati, dalMenu(p));
  assert.deepEqual((await oggetti(p)).map(o => o.tipo), ['linea', 'linea', 'cerchio']);
  await svuotaAvvisi(p);
  // SVG, dalla riga di comando
  const svg = await scaricato(p, () => riga(p, 'ESP', 'SVG', 'Tutto'));
  assert.equal(svg.nome, 'ritorno.svg');
  const disegno = svg.dati.toString('utf8');
  assert.match(disegno, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 [\d.]+ [\d.]+" width="1600" height="\d+"/);
  assert.deepEqual([(disegno.match(/<polyline /g) || []).length, (disegno.match(/<circle /g) || []).length], [2, 1]);
  assert.match(disegno, /stroke="#[0-9A-Fa-f]{6}"/, 'gli inchiostri del foglio chiaro, anche con il tema scuro');
  assert.equal(await p.evaluate(s => new Promise(ok => { const i = new Image(); i.onload = () => ok(i.naturalWidth); i.onerror = () => ok(0); i.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(s))); }), disegno), 1600, 'il browser lo mostra');
  // PNG: un'immagine vera, della larghezza chiesta
  const png = await scaricato(p, () => esegui(p, 'esporta', { formato: 'png', largo: 800 }));
  assert.equal(png.nome, 'ritorno.png');
  assert.deepEqual([png.dati.subarray(1, 4).toString('latin1'), png.dati.readUInt32BE(16)], ['PNG', 800]);
  await quieta(p);
  // l'immagine per l'assistente: una zona a una misura data, con la corrispondenza fra punti del disegno e pixel
  const vista = await p.evaluate(async () => {
    const im = espImmagine(W.doc, { zona: { x1: -1, y1: -1, x2: 5, y2: 4 }, largo: 600 });
    const foto = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = 'data:image/png;base64,' + im.dati; }), tela = new OffscreenCanvas(foto.width, foto.height), c = tela.getContext('2d');
    c.drawImage(foto, 0, 0);
    const px = p => { const d = c.getImageData(Math.round((p[0] - im.zona.x1) * im.pixelPerMetro), Math.round((im.zona.y2 - p[1]) * im.pixelPerMetro), 1, 1).data; return '#' + [d[0], d[1], d[2]].map(v => v.toString(16).padStart(2, '0')).join(''); };
    return { largo: im.largo, alto: im.alto, mime: im.mime, vera: [foto.width, foto.height], scala: im.pixelPerMetro, sullaLinea: px([2.2, 0]), nelVuoto: px([3.5, 3.5]), tavolo: colore('--tavolo').toLowerCase() };
  });
  assert.deepEqual([vista.largo, vista.alto, vista.mime, vista.vera, vista.scala], [600, 500, 'image/png', [600, 500], 100]);
  assert.equal(vista.nelVuoto, vista.tavolo, 'dove non c\'è nulla c\'è il tavolo');
  assert.notEqual(vista.sullaLinea, vista.tavolo, 'sul punto [2,20; 0] passa la linea');
  // un disegno vuoto non si esporta in immagine, e lo dice
  await p.click('#menu-file'); await voce(p, 'Nuovo disegno'); await svuotaAvvisi(p);
  await p.click('#menu-file'); await voce(p, 'Esporta in PNG');
  await avvisoIntero(p, 'Il disegno è vuoto: niente da esportare');
  // i tre comandi hanno i testi per la Guida e si descrivono per l'assistente
  const descritti = await p.evaluate(() => ['importa', 'esporta', 'stampa'].map(n => { const d = comandoDescrizione(comandoTrova(n)), a = aiutoComando(comandoTrova(n)); return [d.sigla, d.gruppo, d.solaLettura, Object.keys(d.schema.properties).join(' '), !!(a.titolo && a.breve && a.come && a.esempio)]; }));
  assert.deepEqual(descritti, [['IMP', 'file', true, 'formato unita', true], ['ESP', 'file', true, 'formato zona largo', true], ['STAMPA', 'file', true, 'foglio orientamento scala zona tavole colori', true]]);
  await chiudi();
});

test('DWG: si esporta in formato 2000 e lo dice, si riapre in copia; il convertitore si carica a richiesta e dopo il primo uso va senza rete', async () => {
  await libreriaNelBanco();
  const { p, contesto, chiudi } = await pagina();
  await p.evaluate(() => navigator.serviceWorker.ready);
  const richieste = [];
  p.on('request', r => { if (r.url().includes('/lib/')) richieste.push(r.url().split('/lib/')[1]); });
  contesto.on('request', r => { if (r.url().includes('/lib/') && !richieste.includes(r.url().split('/lib/')[1])) richieste.push(r.url().split('/lib/')[1]); });
  await riga(p, 'L 0;0 4,40;0 @0;3', '', 'C 2;1,5 0,5'); await salvato(p);
  assert.deepEqual(richieste, [], 'finché non serve, la libreria non si carica');
  await p.click('#menu-file');
  const dwg = await scaricato(p, () => voce(p, 'Esporta in DWG'));
  assert.deepEqual([dwg.nome, dwg.dati.subarray(0, 6).toString('latin1')], ['Disegno 1.dwg', 'AC1015']);
  await avvisoIntero(p, 'DWG 2000 scaricato: verificalo in AutoCAD');
  await quieta(p);
  assert.ok((await storia(p)).includes('DWG in formato 2000; verifica il file in AutoCAD prima di consegnarlo.'));
  assert.ok(richieste.includes('libredwg/dwg-lavoratore.js') && richieste.includes('libredwg/libredwg.wasm'), 'la libreria è arrivata adesso: ' + richieste.join(' '));
  await svuotaAvvisi(p);
  // si riapre: in copia, con gli stessi oggetti
  await importa(p, 'Disegno 1.dwg', dwg.dati, dalMenu(p));
  await avvisoIntero(p, 'Aperto in copia: l\'originale resta com\'è');
  assert.deepEqual(await p.evaluate(() => [INDICE.length, W.doc.nome, W.doc.oggetti.map(o => o.tipo).join(' '), W.doc.origine.formato, W.doc.origine.versione]), [2, 'Disegno 1', 'linea linea cerchio', 'dwg', 'AC1015']);
  const righe = await storia(p);
  assert.ok(righe.includes('File DWG di AutoCAD 2000: 3 oggetti letti, 9 lucidi.') && righe.some(r => r.startsWith('Letto con LibreDWG 0.13.3: la conversione può perdere qualcosa. Lavori su una copia')), righe.join(' | '));
  // un disegno nato da un DWG non si scarica mai con il nome del file da cui viene
  await svuotaAvvisi(p);
  const copia = await scaricato(p, () => riga(p, 'ESP', 'DWG'));
  assert.equal(copia.nome, 'Disegno 1 (' + NOME + ').dwg');
  await quieta(p); await svuotaAvvisi(p);
  // senza rete, dopo aver chiuso e riaperto l'app: il convertitore è rimasto nella memoria dell'app
  await finche(p, async () => { for (const k of await caches.keys()) if (await (await caches.open(k)).match('lib/libredwg/libredwg.wasm')) return true; return false; });
  await contesto.setOffline(true);
  await p.reload({ waitUntil: 'domcontentloaded' });
  await p.mouse.click(5, 5);
  await finche(p, () => !document.documentElement.dataset.avvio && document.body.dataset.pronta === '1');
  await importa(p, 'di nuovo.dwg', dwg.dati, dalMenu(p));
  await avvisoIntero(p, 'Aperto in copia: l\'originale resta com\'è');
  assert.deepEqual(await p.evaluate(() => [W.doc.nome, W.doc.oggetti.length]), ['di nuovo', 3]);
  await contesto.setOffline(false);
  // un DWG rovinato: messaggio chiaro, nessun disegno nuovo
  await svuotaAvvisi(p);
  const quanti = await p.evaluate(() => INDICE.length);
  await importa(p, 'rovinato.dwg', Buffer.concat([Buffer.from('AC1027'), Buffer.alloc(3000)]), dalMenu(p));
  await finche(p, () => [...document.querySelectorAll('.avviso > span')].some(s => s.textContent.startsWith('LibreDWG non è riuscita a leggere questo DWG di AutoCAD 2013')));
  assert.equal(await p.evaluate(() => INDICE.length), quanti);
  await chiudi();
});

test('stampa: la finestra con foglio, orientamento, scala e colori; sulla carta solo il foglio, in millimetri veri, anche con il tema scuro', async () => {
  const { p, chiudi } = await pagina();
  await riga(p, 'L 0;0 12;0 @0;9', '', 'C 6;4,5 2'); await salvato(p);
  await p.evaluate(() => { window.__stampe = 0; window.print = () => { window.__stampe++; }; });
  await p.keyboard.press('Control+p');
  await finestraAperta(p);
  await composta(p, 'finestra della stampa');
  await foto(p, 'formati-stampa');
  // in partenza: tutto il disegno su un A3 orizzontale, alla scala che ci sta
  assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll('.stampa-scelte [aria-pressed="true"]')].map(b => b.textContent)), ['Tutto', 'A3', 'Orizzontale', 'Adatta (1:50)', 'Penne in nero']);
  assert.equal(await p.textContent('#stampa-nota'), '');
  // a 1:50 su un A4 verticale non ci sta: lo dice prima di stampare
  await p.click('#st-foglio-A4'); await p.click('#st-orientamento-verticale'); await p.click('#st-scala-50');
  assert.equal(await p.textContent('#stampa-nota'), 'A questa scala il disegno misura 25,44 x 19,44 cm e non sta nel foglio: uscirà tagliato.');
  assert.equal(await p.evaluate(() => document.activeElement.id), 'st-scala-50', 'il fuoco resta sulla scelta fatta');
  await composta(p, 'finestra della stampa con la nota');
  await p.click('#st-foglio-A3'); await p.click('#st-orientamento-orizzontale'); await p.click('#st-scala-100');
  assert.equal(await p.textContent('#stampa-nota'), '');
  await p.click('#stampa-vai');
  await finestraChiusa(p);
  assert.equal(await p.evaluate(() => window.__stampe), 1, 'è partita la stampa del browser');
  assert.deepEqual(await p.evaluate(() => { const s = document.querySelector('#stampa-carta svg'); return [s.getAttribute('width'), s.getAttribute('height'), s.getAttribute('viewBox'), s.querySelectorAll('polyline').length, s.querySelectorAll('circle').length, getComputedStyle(document.getElementById('stampa-carta')).display]; }), ['420mm', '297mm', '0 0 420 297', 2, 1, 'none'], 'il foglio è pronto, e a schermo non si vede');
  assert.ok((await storia(p)).includes('Stampa: A3 orizzontale, scala 1:100'));
  // il cerchio di raggio 2 m a 1:100 misura 20 mm di raggio; la penna del lucido 0 è 0,25 mm
  assert.deepEqual(await p.evaluate(() => { const c = document.querySelector('#stampa-carta circle'); return [c.getAttribute('r'), c.parentNode.getAttribute('stroke-width'), c.parentNode.getAttribute('stroke')]; }), ['20', '0.25', 'currentColor']);
  // sulla carta: solo il foglio, e il PDF che ne esce è una pagina A3 orizzontale
  await p.emulateMedia({ media: 'print' });
  const inVista = await p.evaluate(() => [...document.body.children].filter(e => getComputedStyle(e).display !== 'none').map(e => e.id));
  assert.deepEqual(inVista, ['stampa-carta']);
  const pdf = await p.pdf({ preferCSSPageSize: true, printBackground: false });
  const pagine = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length, misure = pdf.toString('latin1').match(/\/MediaBox\s*\[\s*0\s+0\s+([\d.]+)\s+([\d.]+)/);
  assert.deepEqual([pagine, Math.round(misure[1]), Math.round(misure[2])], [1, 1191, 842], 'una pagina di 420 x 297 mm');
  if (IMMAGINI) fs.writeFileSync(path.join(IMMAGINI, 'formati-stampa.pdf'), pdf);
  await p.emulateMedia({ media: 'screen' });
  // quando la stampa parte e finisce davvero: sulla carta vale il tema chiaro, poi tutto torna com'era e il foglio sparisce
  const tema = await p.evaluate(() => document.documentElement.dataset.tema);
  assert.equal(tema, 'scuro');
  assert.equal(await p.evaluate(() => { dispatchEvent(new Event('beforeprint')); return document.documentElement.dataset.tema; }), 'chiaro');
  assert.deepEqual(await p.evaluate(() => { dispatchEvent(new Event('afterprint')); return [document.documentElement.dataset.tema, document.getElementById('stampa-carta'), [...document.styleSheets[0].cssRules].filter(r => r.cssText.startsWith('@page')).length]; }), ['scuro', null, 0]);
  // in un colpo, come lo chiamerebbe l'assistente: scala libera, inchiostri, e la risposta dice se il disegno sta nel foglio
  const esito = await esegui(p, 'stampa', { foglio: 'A1', orientamento: 'verticale', scala: 20, colori: 'inchiostri' });
  assert.deepEqual([esito.ok, esito.esito.foglio, esito.esito.scala, esito.esito.dentro, esito.messaggio], [true, 'A1', 20, false, 'Stampa: A1 verticale, scala 1:20, il disegno esce dal foglio']);
  assert.deepEqual(await p.evaluate(() => { const s = document.querySelector('#stampa-carta svg'); return [s.getAttribute('width'), s.getAttribute('height'), /^#[0-9a-f]{6}$/i.test(s.querySelector('g').getAttribute('stroke'))]; }), ['594mm', '841mm', true]);
  assert.equal(await p.evaluate(() => window.__stampe), 2);
  // se la stampa parte dal menu del browser, senza passare dalla finestra, un foglio c'è lo stesso
  await p.evaluate(() => { dispatchEvent(new Event('afterprint')); dispatchEvent(new Event('beforeprint')); });
  assert.deepEqual(await p.evaluate(() => { const s = document.querySelector('#stampa-carta svg'); return [s.getAttribute('width'), s.getAttribute('height')]; }), ['297mm', '210mm']);
  await p.evaluate(() => dispatchEvent(new Event('afterprint')));
  // la voce nel menu File apre la stessa finestra
  await p.click('#menu-file'); await voce(p, 'Stampa');
  await finestraAperta(p);
  await p.click('#stampa-annulla'); await finestraChiusa(p);
  assert.equal(await p.evaluate(() => window.__stampe), 2, 'Annulla non stampa');
  await chiudi();
});

test('tablet e telefono: importare, esportare e stampare restano possibili, perché non cambiano il disegno', async () => {
  const { p, chiudi } = await pagina({ largo: 390, alto: 844, tema: 'light', tocco: true });
  await p.evaluate(() => { window.__stampe = 0; window.print = () => { window.__stampe++; }; });
  assert.deepEqual(await p.evaluate(() => ['importa', 'esporta', 'stampa'].map(n => comandoAmmesso(W, comandoTrova(n), { fonte: 'tocco' }) || 'sì')), ['sì', 'sì', 'sì']);
  await p.evaluate(() => stampaFinestra());
  await finestraAperta(p);
  await composta(p, 'finestra della stampa su telefono');
  await foto(p, 'formati-stampa-telefono');
  await p.click('#stampa-annulla'); await finestraChiusa(p);
  await chiudi();
});
