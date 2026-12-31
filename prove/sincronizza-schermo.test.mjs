// Prove a schermo della SINCRONIZZAZIONE: due browser veri contro un solo Dropbox finto. L'app si costruisce con una chiave di prova
// (LUCIDO_DROPBOX, letta da build.mjs), tranne nella prima prova, che guarda la sezione com'è finché la chiave manca.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { dropboxFinto, CHIAVE_PROVA } from './sincronizza-banco.mjs';
process.env.LUCIDO_DROPBOX = CHIAVE_PROVA;          // prima del banco, che costruisce subito l'app
const { browser, pubblica, costruito, INDIRIZZO, apri, pagina, vai, finche, composta, avvisoIntero, svuotaAvvisi, finestraAperta, finestraChiusa, esegui, riga, scarico, senzaAvvio, leggiConto } = { ...(await import('./banco.mjs')), leggiConto: p => p.evaluate(() => sincConto()) };

const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'POST, OPTIONS', 'access-control-expose-headers': 'Dropbox-API-Result, Retry-After' };
// un dispositivo: un browser suo, collegato al Dropbox finto. Gli errori in console contano, tranne quelli delle risposte guaste volute
async function dispositivo(finto, { largo = 1440, alto = 900, tema = 'dark', tocco = false } = {}) {
  const contesto = await browser.newContext({ viewport: { width: largo, height: alto }, colorScheme: tema, acceptDownloads: true, hasTouch: tocco }), errori = [];
  await contesto.route(/^https:\/\/(api|content)\.dropboxapi\.com\//, async strada => {
    const q = strada.request();
    if (q.method() === 'OPTIONS') return strada.fulfill({ status: 200, headers: CORS });
    const r = await finto.rispondi({ indirizzo: q.url(), intestazioni: q.headers(), corpo: q.postDataBuffer() || Buffer.alloc(0) });
    return r === 'rete' ? strada.abort('failed') : strada.fulfill({ status: r.stato, headers: { ...CORS, ...r.intestazioni }, body: r.corpo });
  });
  await contesto.route('https://www.dropbox.com/**', strada => strada.fulfill({ status: 302, headers: { location: finto.nega ? finto.rifiuta(strada.request().url()) : finto.permetti(strada.request().url()) } }));
  const nuova = async () => {
    const p = await contesto.newPage();
    p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errori.push(m.text()); });
    p.on('pageerror', e => errori.push(String(e)));
    return p;
  };
  const p = await nuova();
  await apri(p);
  return { p, contesto, nuova, errori, chiudi: async () => { await contesto.close(); assert.deepEqual(errori, [], 'errori in console'); } };
}
const ferma = p => finche(p, () => !SINC.giro && !SINC.miei && SINC.fase !== 'corso');
// il giro si chiede dal pulsante vero, e si aspetta l'esito
const sincronizza = async p => { await ferma(p); await p.evaluate(() => sincParti(true)); await ferma(p); };
async function collega(p) {
  await vai(p, 'impostazioni');
  await Promise.all([p.waitForNavigation({ url: u => u.href.startsWith(INDIRIZZO) }), p.click('#sinc-collega')]);
  await senzaAvvio(p);
  await finche(p, () => document.getElementById('sinc-conto') && /Studio di prova/.test(document.getElementById('sinc-conto').textContent));
}
const fase = p => p.evaluate(() => SINC.fase);
const nomi = p => p.evaluate(async () => (await magazzinoElenco()).disegni.map(v => v.nome).sort());
const linee = (p, id) => p.evaluate(async id => { const l = await magazzinoLeggi(id); return l.doc ? l.doc.oggetti.map(o => o.a[0]) : null; }, id);
const aperto = p => p.evaluate(() => ({ id: W.doc.id, nome: W.doc.nome, linee: W.doc.oggetti.map(o => o.a[0]) }));
// l'esito del salvataggio si legge solo nell'area di lavoro: qui si guarda che non ci sia più nulla da scrivere
const salvato = p => finche(p, () => !disegnoDaSalvare && !disegnoNonSalvato && !salvataggioInCorso);
async function linea(p, lunga) { const e = await esegui(p, 'linea', { punti: [[0, 0], [lunga, 0]] }); assert.equal(e.ok, true); await salvato(p); }
const immagine = async (p, nome) => { if (!process.env.IMMAGINI) return; if (nome !== 'conflitto') { await svuotaAvvisi(p); await p.evaluate(() => document.getElementById('sincronizza').scrollIntoView({ block: 'center' })); await p.waitForTimeout(400); } await p.screenshot({ path: path.join(process.env.IMMAGINI, 'sincronizza-' + nome + '.png') }); };

test('senza la chiave dell\'app: la sezione si vede, è spenta, dice che cosa manca, e non ha pulsanti; la pagina non può chiamare Dropbox', async () => {
  process.env.LUCIDO_DROPBOX = '';
  try {
    for (const [largo, alto, tema] of [[1440, 900, 'light'], [1440, 900, 'dark'], [320, 568, 'dark']]) {
      const { p, chiudi } = await pagina({ largo, alto, tema });
      assert.equal(costruito('index.html').includes('https://api.dropboxapi.com https'), false);
      await vai(p, 'impostazioni');
      assert.equal(await p.textContent('#sincronizza .sezione-riassunto'), 'Spenta');
      assert.match(await p.textContent('#sinc-manca'), /manca la chiave che fa riconoscere questa app a Dropbox/);
      assert.deepEqual(await p.evaluate(() => [document.querySelectorAll('#sincronizza button:not(.i), #sincronizza a, #sincronizza input').length, VOCI_MENU['File/sincronizza'] === undefined,
        [...document.querySelectorAll('#vista details')].map(d => d.id).indexOf('sincronizza') - [...document.querySelectorAll('#vista details')].map(d => d.id).indexOf('dati')]), [0, true, 1]);
      await composta(p, 'sezione spenta a ' + largo);
      await p.locator('#sincronizza').scrollIntoViewIfNeeded();
      await immagine(p, 'spenta-' + largo + '-' + tema);
      await p.click('#sincronizza .i');
      await p.waitForSelector('#sincronizza .riquadro');
      await p.click('#sincronizza .rimando');
      await finche(p, () => location.hash === '#guida/sincronizza' && document.getElementById('guida-sincronizza').open);
      await p.goto(INDIRIZZO + '?code=x&state=y#disegni');   // un codice che nessuno ha chiesto non fa nulla
      await senzaAvvio(p);
      assert.equal(await p.evaluate(() => document.body.dataset.vista), 'disegni');
      await chiudi();
    }
  } finally { process.env.LUCIDO_DROPBOX = CHIAVE_PROVA; pubblica({ daCapo: true }); }
});

test('collegamento vero, con il service worker: si torna alle Impostazioni, l\'indirizzo è pulito, Indietro e ricarica funzionano', async () => {
  pubblica({ daCapo: true });
  assert.match(costruito('index.html'), /connect-src 'self' [^;]* https:\/\/api\.dropboxapi\.com https:\/\/content\.dropboxapi\.com;/);
  const finto = dropboxFinto(), a = await dispositivo(finto), { p } = a;
  await finche(p, () => navigator.serviceWorker.controller);   // la pagina che torna con ?code= la serve la memoria dell'app
  await riga(p, 'L 0;0 4;0', '');
  await vai(p, 'impostazioni');
  assert.equal(await p.textContent('#sincronizza .sezione-riassunto'), 'Non collegata');
  await composta(p, 'non collegata');
  await immagine(p, 'non-collegata');
  finto.nega = true;
  await Promise.all([p.waitForNavigation({ url: u => u.href.startsWith(INDIRIZZO) }), p.click('#sinc-collega')]);
  await avvisoIntero(p, 'Collegamento annullato');
  assert.equal(await p.evaluate(() => location.href), INDIRIZZO + '#impostazioni');
  finto.nega = false;
  await collega(p);
  assert.deepEqual(await p.evaluate(() => [location.href, document.body.dataset.vista, history.state.passo, !!document.getElementById('sincronizza').open]), [INDIRIZZO + '#impostazioni', 'impostazioni', 0, true]);
  await finche(p, () => SINC.fase === 'ok');
  assert.deepEqual([finto.disegni().map(d => d.oggetti.length), await p.textContent('#sincronizza .sezione-riassunto')], [[1], 'Allineata']);
  assert.match(await p.textContent('#sinc-stato'), /^Tutto allineato\. Ultima volta: \d\d\/\d\d\/\d{4}, \d\d:\d\d$/);
  await composta(p, 'collegata');
  await immagine(p, 'collegata');
  await p.click('#indietro');
  await finche(p, () => document.body.dataset.vista === 'lavoro');
  assert.equal(await p.evaluate(() => location.search), '');
  await p.reload();
  await senzaAvvio(p);
  await finche(p, () => SINC.fase === 'ok');
  assert.equal(finto.partite.filter(x => x.rotta === '/oauth2/token').length, 1, 'il codice non si riusa');
  // copia di sicurezza e disegno scaricato: né gettoni né conto
  await vai(p, 'impostazioni');
  const { testo } = await scarico(p, () => p.click('#esporta')), conto = await leggiConto(p);
  for (const segreto of [conto.rinnovo, conto.accesso, 'studio@esempio.it']) assert.equal(testo.includes(segreto), false);
  // Importa da collegati: la finestra dice che Sostituisci elimina anche altrove
  const chiediFile = p.waitForEvent('filechooser'); await p.click('#importa');
  await (await chiediFile).setFiles({ name: 'copia.json', mimeType: 'application/json', buffer: Buffer.from(testo) }); await finestraAperta(p);
  assert.match(await p.textContent('#importa-avviso-sincronia'), /spariscono anche dagli altri dispositivi/);
  await p.keyboard.press('Escape'); await finestraChiusa(p);
  // scollega
  await p.click('#sinc-scollega'); await finestraAperta(p);
  await composta(p, 'finestra Scollega');
  await p.click('#sinc-scollega-si'); await finestraChiusa(p);
  await avvisoIntero(p, 'Dropbox scollegato');
  assert.deepEqual([await leggiConto(p), await p.textContent('#sincronizza .sezione-riassunto'), (await nomi(p)).length], [null, 'Non collegata', 1]);
  await a.chiudi();
});

test('due dispositivi: il disegno aperto riceve la novità tenendo la vista; con un comando in corso aspetta', async () => {
  const finto = dropboxFinto(), a = await dispositivo(finto), b = await dispositivo(finto, { tema: 'light' });
  await linea(a.p, 1);
  await collega(a.p); await sincronizza(a.p);
  await collega(b.p); await sincronizza(b.p);
  const id = (await aperto(a.p)).id;
  await b.p.evaluate(async id => { await apriDisegno(id); }, id);
  await vai(b.p, ''); await vai(a.p, '');
  await linea(a.p, 5); await sincronizza(a.p);
  // b sta disegnando: la novità non gli toglie il comando di mano
  await b.p.evaluate(() => { Object.assign(W.vista, { cx: 3, cy: 2, zoom: 77 }); notizia('vista'); });
  await riga(b.p, 'L', '0;0');
  await svuotaAvvisi(b.p);
  await sincronizza(b.p);
  await avvisoIntero(b.p, 'Prima finisci il comando in corso');
  assert.deepEqual([(await aperto(b.p)).linee, await fase(b.p), await b.p.evaluate(() => !!W.sessione.attiva())], [[1], 'attesa', true]);
  await b.p.evaluate(() => W.sessione.interrompi());
  await sincronizza(b.p);
  await avvisoIntero(b.p, 'Aggiornato da un altro dispositivo');
  assert.deepEqual([await aperto(b.p), await b.p.evaluate(() => [W.vista.cx, W.vista.cy, W.vista.zoom])], [{ id, nome: 'Disegno 1', linee: [1, 5] }, [3, 2, 77]]);
  assert.deepEqual(await linee(b.p, id), [1, 5], 'e nell\'archivio c\'è la stessa cosa');
  await linea(b.p, 6); await sincronizza(b.p); await sincronizza(a.p);
  assert.deepEqual((await aperto(a.p)).linee, [1, 5, 6]);
  // eliminato altrove mentre qui è aperto: resta finché non si apre un altro disegno
  await a.p.evaluate(async id => { await nuovoDisegno('Altro'); await eliminaDisegno(id); }, id);
  await sincronizza(a.p); await sincronizza(b.p);
  assert.equal((await aperto(b.p)).id, id);
  await vai(b.p, 'impostazioni');
  assert.match(await b.p.textContent('#sinc-fermi'), /Disegno 1: eliminato su un altro dispositivo/);
  await composta(b.p, 'eliminato altrove');
  await immagine(b.p, 'eliminato-altrove');
  await b.p.evaluate(() => nuovoDisegno('Schizzo'));
  await sincronizza(b.p);
  assert.equal(await linee(b.p, id), null);
  await a.chiudi(); await b.chiudi();
});

test('conflitto sul disegno aperto: si continua sulla copia, con il suo Annulla; l\'altra versione è nell\'elenco. Le scritte ci stanno, anche al telefono', async () => {
  const finto = dropboxFinto(), a = await dispositivo(finto), b = await dispositivo(finto, { tema: 'light' });
  await linea(a.p, 1);
  await collega(a.p); await sincronizza(a.p);
  await collega(b.p); await sincronizza(b.p);
  const id = (await aperto(a.p)).id;
  await b.p.evaluate(async id => { await apriDisegno(id); }, id);
  await vai(b.p, '');
  await linea(a.p, 10); await linea(b.p, 20);
  await sincronizza(a.p); await svuotaAvvisi(b.p);
  await sincronizza(b.p);
  await avvisoIntero(b.p, 'Due versioni: c\'è una copia');
  await immagine(b.p, 'conflitto');
  const copia = await aperto(b.p);
  assert.notEqual(copia.id, id);
  assert.match(copia.nome, /^Disegno 1 \(copia del \d\d-\d\d-\d{4} \d\d\.\d\d\)$/);
  assert.deepEqual([copia.linee, await linee(b.p, copia.id), await linee(b.p, id)], [[1, 20], [1, 20], [1, 10]]);
  assert.match(await b.p.title(), /^Disegno 1 \(copia/);
  await linea(b.p, 21);
  await esegui(b.p, 'annulla', { }); await salvato(b.p);
  assert.deepEqual((await aperto(b.p)).linee, [1, 20], 'l\'annulla continua a funzionare');
  await sincronizza(b.p); await sincronizza(a.p);
  assert.deepEqual([await nomi(a.p), await linee(a.p, copia.id), await linee(a.p, id)], [['Disegno 1', copia.nome], [1, 20], [1, 10]]);
  await b.p.reload(); await senzaAvvio(b.p);
  assert.equal((await aperto(b.p)).id, copia.id, 'riaprendo si torna sulla copia');
  await a.p.setViewportSize({ width: 390, height: 844 });
  await a.p.evaluate(n => { SINC.notizie = ['Cambiato su due dispositivi, tenute le due versioni. La copia: ' + n]; notizia('sincronizza'); }, copia.nome);
  assert.match(await a.p.textContent('#sinc-notizie'), /tenute le due versioni/);
  assert.match(await a.p.textContent('#dati .sezione-riassunto'), /^2 disegni/);
  await composta(a.p, 'notizie a 390');
  await a.p.locator('#sincronizza').scrollIntoViewIfNeeded();
  await immagine(a.p, 'notizie-390');
  await a.chiudi(); await b.chiudi();
});

test('due schede: gira una sola alla volta, l\'altra vede arrivare la novità; senza rete aspetta e riparte da sola; l\'archivio pieno non perde nulla', async () => {
  const finto = dropboxFinto(), a = await dispositivo(finto), b = await dispositivo(finto);
  await linea(a.p, 1);
  await collega(a.p); await sincronizza(a.p);
  await collega(b.p); await sincronizza(b.p);
  const id = (await aperto(a.p)).id;
  await b.p.evaluate(async id => { await apriDisegno(id); await nuovoDisegno('Altro'); }, id);
  const due = await b.nuova();
  await apri(due);
  await due.evaluate(async id => { await apriDisegno(id); }, id);
  await ferma(due); await ferma(b.p);
  await linea(a.p, 2); await sincronizza(a.p);
  await sincronizza(b.p);                            // il giro lo fa la prima scheda; il disegno è aperto nella seconda
  await finche(due, () => W.doc.oggetti.length === 2);
  assert.deepEqual((await aperto(due)).linee, [1, 2]);
  await due.close();
  // senza rete
  await b.contesto.setOffline(true);
  await finche(b.p, () => SINC.fase === 'rete');
  await linea(b.p, 3);
  await vai(b.p, 'impostazioni');
  assert.match(await b.p.textContent('#sinc-stato'), /^Senza rete/);
  await b.contesto.setOffline(false);
  await finche(b.p, () => SINC.fase === 'ok');
  assert.ok(finto.disegni().some(d => d.nome === 'Altro'), 'la modifica fatta senza rete è partita da sola');
  // l'archivio del browser non scrive più: la novità resta su Dropbox, qui resta tutto com'era, e la sezione lo dice
  await linea(a.p, 4); await sincronizza(a.p);
  await b.p.evaluate(() => { const vero = deposito(); window.__vero = vero; magazzinoUsa({ ...vero, scrivi: async () => { throw new Error('pieno'); } }); });
  await sincronizza(b.p);
  assert.deepEqual([await fase(b.p), await linee(b.p, id)], ['errore', [1, 2]]);
  assert.match(await b.p.textContent('#sinc-fermi'), /Disegno 1: Il browser non lascia scrivere/);
  await composta(b.p, 'non scrive');
  await immagine(b.p, 'non-scrive');
  // lo stesso con il disegno aperto: ciò che si vede torna a essere ciò che è salvato
  await b.p.evaluate(() => magazzinoUsa(window.__vero));
  await b.p.evaluate(async id => { await apriDisegno(id); }, id);
  await b.p.evaluate(() => magazzinoUsa({ ...window.__vero, scrivi: async () => { throw new Error('pieno'); } }));
  await sincronizza(b.p);
  assert.deepEqual([(await aperto(b.p)).linee, await linee(b.p, id)], [[1, 2], [1, 2]]);
  await b.p.evaluate(() => magazzinoUsa(window.__vero));
  await sincronizza(b.p);
  assert.deepEqual([await fase(b.p), (await aperto(b.p)).linee, await linee(b.p, id)], ['ok', [1, 2, 4], [1, 2, 4]]);
  // Dropbox chiede di aspettare cinque minuti: da sola l'app non insiste, a mano si può
  finto.guasti.push({ rotta: /list_folder /, stato: 429, intestazioni: { 'retry-after': '300' }, volte: 1 });
  await svuotaAvvisi(b.p);
  await sincronizza(b.p);
  await avvisoIntero(b.p, 'Dropbox chiede di aspettare');
  finto.partite.length = 0;
  await b.p.evaluate(() => sincParti());
  assert.deepEqual([finto.partite.length, await fase(b.p)], [0, 'attesa']);
  await sincronizza(b.p);
  assert.equal(await fase(b.p), 'ok');
  // collegamento revocato da dropbox.com
  finto.revoca();
  await b.p.evaluate(() => { sincAccesso = null; });
  await svuotaAvvisi(b.p);
  await sincronizza(b.p);
  await avvisoIntero(b.p, 'Dropbox va collegato di nuovo');
  assert.match(await b.p.textContent('#sinc-stato'), /scaduto: collega di nuovo/);
  assert.equal(await b.p.isVisible('#sinc-collega'), true);
  await a.chiudi(); await b.chiudi();
});

test('un disegno salvato parte da solo, e un sottofondo arriva con la sua immagine', async () => {
  const finto = dropboxFinto(), a = await dispositivo(finto), b = await dispositivo(finto);
  await collega(a.p); await sincronizza(a.p); await collega(b.p); await sincronizza(b.p);
  await a.p.evaluate(() => clearTimeout(SINC.orologio));   // il giro programmato dal collegamento, 1,5 s dopo: se cade qui in mezzo la fase è già 'ok'
  await a.p.evaluate(async () => {
    const t = document.createElement('canvas'); t.width = 40; t.height = 30; t.getContext('2d').fillRect(0, 0, 20, 30);
    const id = await rifAllegatoPronto({ nome: 'rilievo.png', tipo: 'image/png', dati: await new Promise(ok => t.toBlob(ok, 'image/png')) });
    faiComando('sottofondo', { allegato: id, larghezza: 4 });
  });
  await salvato(a.p);
  assert.equal(await fase(a.p), 'attesa', 'mezzo minuto dopo partirebbe da solo');
  await a.p.evaluate(() => { clearTimeout(SINC.orologio); sincProgramma(1); });   // qui si accorcia l'attesa
  await finche(a.p, () => SINC.fase === 'ok');
  await sincronizza(b.p);
  const id = (await aperto(a.p)).id;
  await b.p.evaluate(async id => { await apriDisegno(id); }, id);
  await finche(b.p, () => { const c = RIF_CONTENUTI.get(W.doc.sottofondi[0].allegato); return c && c.stato === 'pronto' && c.largoPx === 40; });
  await a.chiudi(); await b.chiudi();
});
