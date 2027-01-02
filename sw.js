// Service worker: l'app parte anche senza rete (Regola R9, Buona prassi B29).
// La memoria porta nome, versione e impronta del contenuto, scritti dalla build: a ogni pubblicazione questo file cambia,
// il browser se ne accorge e prepara la versione nuova accanto a quella in uso. La nuova entra solo quando l'app lo chiede
// (pulsante "Aggiorna") oppure quando l'app è stata chiusa del tutto: pagina e memoria restano sempre della stessa versione.
const MEMORIA = 'lucido-0.13.0-32225377';
const FILE = ['./', 'manifest.webmanifest', 'icone/icona.svg', 'icone/icona-piccola.svg', 'icone/icona-192.png', 'icone/icona-512.png', 'icone/icona-maschera-512.png', 'skill/lucido-skill.zip'];
// Le librerie caricate a richiesta (lettore di PDF, convertitore DWG, vista 3D) non si scaricano all'installazione: entrano nella memoria al primo uso e poi
// ci restano, anche passando a una versione nuova. Per ogni file l'impronta di quello di questa versione, scritta dalla build.
const LIBRERIE = {
 "lib/pdfjs/": {
  "pdf.min.mjs": "bccc24ea711db8e44503",
  "pdf.worker.min.mjs": "145d2dd3ab0c86151011",
  "wasm/jbig2.wasm": "466f45c2a61a698152fb",
  "wasm/openjpeg.wasm": "95e5002597af0824004a",
  "wasm/qcms_bg.wasm": "663d86126d5f5fcb1c61",
  "standard_fonts/LiberationSans-Regular.ttf": "f8ace1f892b2bd9dc179",
  "standard_fonts/LiberationSans-Bold.ttf": "361c61b82d575c5c35fd",
  "standard_fonts/LiberationSans-Italic.ttf": "832b4406dbef23628800",
  "standard_fonts/LiberationSans-BoldItalic.ttf": "a224075ac17495ad0a3a"
 },
 "lib/libredwg/": {
  "dwg-lavoratore.js": "37c65dc9874c36a8cb5b",
  "libredwg.js": "c864296f7c5d9ef32968",
  "libredwg.wasm": "2421e3a1f05070a2cc87"
 },
 "lib/three/": {
  "three.module.js": "39285d39d35cc2200d6f",
  "three.core.js": "d1b39908842386771ba7"
 }
};

// installazione: i file si leggono dalla rete saltando la copia del browser, così non entra una pagina vecchia (errore E1)
self.addEventListener('install', e => {
  e.waitUntil(caches.open(MEMORIA).then(c => c.addAll(FILE.map(f => new Request(f, { cache: 'reload' })))).then(eredita));
});
// eredita(): chi aveva già usato una libreria con la versione di prima la ritrova. Se non riesce l'installazione va avanti: si riprenderà al primo uso.
async function eredita() {
  const vecchie = (await caches.keys()).filter(k => k.startsWith('lucido-') && k !== MEMORIA);
  for (const cartella of Object.keys(LIBRERIE)) {
    try { for (const k of vecchie) if (await (await caches.open(k)).match(cartella + Object.keys(LIBRERIE[cartella])[0])) { await tieni(cartella, vecchie); break; } } catch (e) { /* senza rete o senza spazio */ }
  }
}
// tieni(cartella, vecchie): mette in memoria i file di una libreria che mancano, dalle memorie vecchie o dalla rete, e solo se sono quelli di questa
// versione: file di due versioni diverse della stessa libreria non lavorano insieme.
async function tieni(cartella, vecchie = []) {
  const c = await caches.open(MEMORIA), giusta = async (r, impronta) => r && r.ok && Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', await r.clone().arrayBuffer())), b => b.toString(16).padStart(2, '0')).join('').startsWith(impronta);
  for (const [nome, impronta] of Object.entries(LIBRERIE[cartella])) {
    const f = cartella + nome;
    if (await c.match(f)) continue;
    let r = null;
    for (const k of vecchie) { r = await (await caches.open(k)).match(f); if (await giusta(r, impronta)) break; r = null; }
    for (const cache of ['default', 'reload']) if (!r) { r = await fetch(new Request(f, { cache })); if (!await giusta(r, impronta)) r = null; }
    if (r) await c.put(f, r);
  }
}
const prendo = {};   // le librerie che si stanno mettendo in memoria: una volta sola
// attivazione: le memorie delle versioni precedenti si cancellano
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('lucido-') && k !== MEMORIA) await caches.delete(k);
    await self.clients.claim();
  })());
});
// l'app ha toccato "Aggiorna": la versione nuova prende il posto della vecchia
self.addEventListener('message', e => { if (e.data === 'aggiorna') self.skipWaiting(); });
// richieste: prima la memoria, poi la rete; ogni apertura di pagina riceve la pagina in memoria
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  // la prima volta che la pagina chiede il lettore di PDF, o la libreria del 3D, la si tiene tutta, con i pezzi che serviranno dopo.
  // Il convertitore DWG lo fa da sé (lib/libredwg/dwg-lavoratore.js)
  for (const cartella of ['lib/pdfjs/', 'lib/three/']) if (r.url.split('?')[0].endsWith('/' + cartella + Object.keys(LIBRERIE[cartella])[0])) e.waitUntil(prendo[cartella] || (prendo[cartella] = tieni(cartella).catch(() => { prendo[cartella] = null; })));
  e.respondWith(caches.match(r.mode === 'navigate' ? './' : r, { cacheName: MEMORIA, ignoreSearch: true }).then(m => m || fetch(r)));
});
