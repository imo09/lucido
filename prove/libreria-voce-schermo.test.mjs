// Prove a schermo della LIBRERIA PERSONALE CHE VIAGGIA: due browser contro un Dropbox finto, due schede, e la copia di sicurezza dalle Impostazioni.
import test from 'node:test';
import assert from 'node:assert/strict';
import { dropboxFinto, CHIAVE_PROVA } from './sincronizza-banco.mjs';
process.env.LUCIDO_DROPBOX = CHIAVE_PROVA;          // prima del banco, che costruisce subito l'app
const { browser, INDIRIZZO, apri, vai, finche, composta, avvisoIntero, svuotaAvvisi, finestraAperta, finestraChiusa, esegui, scarico, importa, senzaAvvio, quieta, categoria } = await import('./banco.mjs');

const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'POST, OPTIONS', 'access-control-expose-headers': 'Dropbox-API-Result, Retry-After' };
async function dispositivo(finto, colorScheme = 'light') {
  const contesto = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme, acceptDownloads: true }), errori = [];
  await contesto.route(/^https:\/\/(api|content)\.dropboxapi\.com\//, async strada => {
    const q = strada.request();
    if (q.method() === 'OPTIONS') return strada.fulfill({ status: 200, headers: CORS });
    const r = await finto.rispondi({ indirizzo: q.url(), intestazioni: q.headers(), corpo: q.postDataBuffer() || Buffer.alloc(0) });
    return strada.fulfill({ status: r.stato, headers: { ...CORS, ...r.intestazioni }, body: r.corpo });
  });
  await contesto.route('https://www.dropbox.com/**', strada => strada.fulfill({ status: 302, headers: { location: finto.permetti(strada.request().url()) } }));
  const scheda = async () => { const p = await contesto.newPage(); p.on('pageerror', e => errori.push(String(e))); await apri(p); return p; };
  return { p: await scheda(), scheda, chiudi: async () => { await contesto.close(); assert.deepEqual(errori, []); } };
}
const ferma = p => finche(p, () => !SINC.giro && !SINC.miei && SINC.fase !== 'corso');
const sincronizza = async p => { await ferma(p); await p.evaluate(() => sincParti(true)); await ferma(p); };
async function collega(p) {
  await vai(p, 'impostazioni');
  await Promise.all([p.waitForNavigation({ url: u => u.href.startsWith(INDIRIZZO) }), p.click('#sinc-collega')]);
  await senzaAvvio(p);
  await finche(p, () => document.getElementById('sinc-conto') && /Studio di prova/.test(document.getElementById('sinc-conto').textContent));
}
// un blocco del disegno, un cerchio largo quanto detto, messo nella libreria personale
async function salva(p, nome, raggio) {
  await p.evaluate(([nome, raggio]) => W.registro.esegui('Prova', t => { if (W.doc.blocchi[nome]) t.blocco.cambia(nome, { oggetti: [{ tipo: 'cerchio', centro: [0, 0], raggio }] }); else t.blocco.aggiungi({ nome, base: [0, 0], oggetti: [{ tipo: 'cerchio', centro: [0, 0], raggio }] }); }), [nome, raggio]);
  assert.equal((await esegui(p, 'libreriapersonale', { azione: 'salva', blocco: nome })).ok, true);
}
const suoi = p => p.evaluate(() => Object.fromEntries(Object.values(LIB_PERSONALI.blocchi).map(b => [b.nome.replace(/copia del .*\)/, 'copia)'), b.oggetti[0].raggio]).sort()));

test('un blocco personale arriva sull\'altro dispositivo da solo e il pannello lo mostra; tolto, sparisce; in un\'altra scheda si vede subito', async () => {
  const finto = dropboxFinto(), a = await dispositivo(finto), b = await dispositivo(finto, 'dark');
  await collega(a.p); await collega(b.p);
  await vai(a.p, ''); await vai(b.p, '');
  await ferma(a.p);
  await salva(a.p, 'STUFA', 1);
  assert.equal(await a.p.evaluate(() => SINC.fase), 'attesa', 'il giro parte da solo, poco dopo');
  await b.p.evaluate(() => libApriChiudi(true));
  await categoria(b.p, 'personali');
  await sincronizza(a.p); await sincronizza(b.p);
  await finche(b.p, () => document.querySelector('#lib-voce-STUFA'));
  await composta(b.p, 'pannello con un blocco arrivato');
  // tutti e due lo cambiano: restano tutti e due
  await salva(a.p, 'STUFA', 2); await salva(b.p, 'STUFA', 3);
  await sincronizza(a.p); await sincronizza(b.p); await sincronizza(a.p);
  assert.deepEqual([await suoi(a.p), await suoi(b.p)], Array(2).fill({ STUFA: 2, 'STUFA (copia)': 3 }));
  // un'altra scheda dello stesso dispositivo
  const due = await a.scheda();
  assert.equal((await esegui(due, 'libreriapersonale', { azione: 'togli', blocco: 'STUFA' })).ok, true);
  await finche(a.p, () => !LIB_PERSONALI.blocchi.STUFA);
  await due.close();   // chiudendosi può aver cominciato un giro suo: allora quello di qui si salta, e si ripete
  for (let i = 0; i < 20 && finto.json('/voci/libreria.json').valore.blocchi.STUFA; i++) { await sincronizza(a.p); await new Promise(ok => setTimeout(ok, 100)); } await sincronizza(b.p);
  assert.deepEqual(await suoi(b.p), { 'STUFA (copia)': 3 });
  await finche(b.p, () => !document.querySelector('#lib-voce-STUFA'));
  await a.chiudi(); await b.chiudi();
});

test('copia di sicurezza dalle Impostazioni: i blocchi personali escono con Esporta, rientrano con Unisci e Sostituisci, e Annulla rimette quelli di prima', async () => {
  const { p, chiudi } = await dispositivo(dropboxFinto(), 'dark');
  await salva(p, 'STUFA', 1); await salva(p, 'SCALEO', 2);
  await vai(p, 'impostazioni');
  const copia = (await scarico(p, () => p.click('#esporta'))).testo;
  assert.deepEqual(Object.keys(JSON.parse(copia).libreria.blocchi).sort(), ['SCALEO', 'STUFA']);
  await svuotaAvvisi(p);
  await esegui(p, 'libreriapersonale', { azione: 'togli', blocco: 'SCALEO' }); await salva(p, 'LANTERNA', 5);
  await importa(p, copia); await finestraAperta(p);
  const testi = await p.evaluate(() => [...document.querySelectorAll('dialog p')].map(e => e.textContent));
  assert.match(testi[0], /^Nel file: 1 disegno e 2 blocchi personali\. Qui: 1 disegno e 2 blocchi personali\.$/);
  assert.match(testi[1], /1 blocco personale nuovo/);
  await composta(p, 'importazione con i blocchi personali');
  await scarico(p, () => p.click('#unisci')); await finestraChiusa(p); await avvisoIntero(p, 'Dati uniti'); await quieta(p);
  assert.deepEqual(await suoi(p), { LANTERNA: 5, SCALEO: 2, STUFA: 1 });
  await svuotaAvvisi(p);
  await importa(p, copia); await finestraAperta(p);
  await scarico(p, () => p.click('#sostituisci')); await finestraChiusa(p); await avvisoIntero(p, 'Dati sostituiti'); await quieta(p);
  assert.deepEqual(await suoi(p), { SCALEO: 2, STUFA: 1 });
  await p.click('.avviso.con-azione button'); await finche(p, () => inCorso === 0 && LIB_PERSONALI.blocchi.LANTERNA);
  assert.deepEqual(await suoi(p), { LANTERNA: 5, SCALEO: 2, STUFA: 1 });
  await svuotaAvvisi(p);
  // una copia di prima, senza blocchi personali: si apre, e i miei restano anche con Sostituisci
  const { libreria, ...vecchia } = JSON.parse(copia);
  await importa(p, JSON.stringify(vecchia)); await finestraAperta(p);
  assert.match(await p.textContent('dialog'), /con i tuoi blocchi personali, che il file non porta/);
  await scarico(p, () => p.click('#sostituisci')); await finestraChiusa(p); await quieta(p);
  assert.deepEqual(await suoi(p), { LANTERNA: 5, SCALEO: 2, STUFA: 1 });
  await chiudi();
});
