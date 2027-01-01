// Banco delle prove a schermo: un browser vero guidato da Playwright, una copia della cartella servita da un piccolo
// server locale (il service worker non funziona da file://), e gli aiuti comuni. Lo usano schermo.test.mjs (dotazione
// comune) ed esempio-schermo.test.mjs (schermata di esempio). La "pubblicazione di una versione nuova" è vera:
// nel banco si cambia versione.json e si rifà la build.
//
// Dove trovare Playwright e il browser, se non sono fra i pacchetti del progetto:
//   PLAYWRIGHT=/percorso/di/playwright/index.mjs   CHROME=/percorso/di/chrome   node prove/tutte.mjs
// Con IMMAGINI=/una/cartella i giri salvano alcune immagini delle schermate.
// Con SOLO=390-scuro si esegue un giro soltanto, mentre si lavora (il giro completo resta quello che conta).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { RADICE, CONF, leggi, carica, FILE_AIUTO } from './carica.mjs';

export const MISURE = [[320, 568], [360, 640], [390, 844], [1280, 800]];   // tre telefoni (lettura) e un computer (area di lavoro completa)
export const DESKTOP = [1440, 900];
export const TEMI = [['chiaro', 'light'], ['scuro', 'dark']];
export const NOME = CONF.nome, CHIAVE = NOME + '-dati', DA_PARTE = NOME + '-da-parte';
export const AIUTO = carica(FILE_AIUTO)('AIUTO');
const IMMAGINI = process.env.IMMAGINI, SOLO = process.env.SOLO;
const stile = leggi('src/10-stile.css');
const GIRI = process.env.GIRI;   // GIRI=1280 esegue solo i giri a quella larghezza
export const ruolo = nome => ({ chiaro: stile.match(new RegExp(`:root \\{[^}]*--${nome}:\\s*(#\\w{6})`))[1], scuro: stile.match(new RegExp(`data-tema="scuro"\\] \\{[^}]*--${nome}:\\s*(#\\w{6})`))[1] });
export const rgb = esa => 'rgb(' + [1, 3, 5].map(i => parseInt(esa.slice(i, i + 2), 16)).join(', ') + ')';
export const pausa = ms => new Promise(ok => setTimeout(ok, ms));

// ---------- Playwright e browser ----------
async function trovaPlaywright() {
  // nell'ordine: il percorso indicato, i pacchetti che node trova da questa cartella
  if (process.env.PLAYWRIGHT) return await import(process.env.PLAYWRIGHT);
  try { return createRequire(import.meta.url)('playwright'); } catch (e) { /* si prova con import */ }
  try { return await import('playwright'); } catch (e) { /* non c'è */ }
  throw new Error('Playwright non trovato: le prove a schermo NON sono state eseguite. Indica il percorso con PLAYWRIGHT=...');
}
const { chromium } = await trovaPlaywright();
export const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});

// ---------- banco: copia della cartella, build vera, server locale ----------
const BANCO = fs.mkdtempSync(path.join(os.tmpdir(), NOME + '-banco-'));
for (const v of ['src', 'font', 'icone', 'lib', 'skill', 'build.mjs', 'versione.json', 'marchio.json', 'dropbox.json'].filter(v => fs.existsSync(path.join(RADICE, v)))) fs.cpSync(path.join(RADICE, v), path.join(BANCO, v), { recursive: true });
let versione = CONF.versione, pubblicazioni = 0;
export const inLinea = () => versione;
export const prossimaVersione = largo => '9.' + largo + '.' + (++pubblicazioni);
// pubblica({ versione }) cambia il numero; pubblica({ ritocco }) cambia solo il contenuto, lasciando il numero com'è;
// pubblica({ daCapo: true }) rimette nel banco i sorgenti e la versione veri
export function pubblica({ versione: nuova, ritocco, daCapo } = {}) {
  if (daCapo) { fs.cpSync(path.join(RADICE, 'src'), path.join(BANCO, 'src'), { recursive: true }); nuova = CONF.versione; }
  if (nuova) { fs.writeFileSync(path.join(BANCO, 'versione.json'), JSON.stringify({ ...CONF, versione: nuova })); versione = nuova; }
  if (ritocco) fs.appendFileSync(path.join(BANCO, 'src', '90-avvio.js'), `\n// ${ritocco}\n`);
  const esito = spawnSync(process.execPath, [path.join(BANCO, 'build.mjs')], { encoding: 'utf8' });
  assert.equal(esito.status, 0, esito.stderr);
}
pubblica();
export const costruito = f => fs.readFileSync(path.join(BANCO, f), 'utf8');
const TIPI = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' };
const server = http.createServer((richiesta, risposta) => {
  let p = decodeURIComponent(new URL(richiesta.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(BANCO, path.normalize(p));
  if (!f.startsWith(BANCO) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { risposta.writeHead(404); risposta.end(); return; }
  // come un servizio di pagine statiche: il browser può tenersi una copia per dieci minuti (è la condizione dell'errore E1)
  risposta.writeHead(200, { 'Content-Type': TIPI[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'max-age=600' });
  risposta.end(fs.readFileSync(f));
});
await new Promise(ok => server.listen(0, '127.0.0.1', ok));
export const INDIRIZZO = `http://localhost:${server.address().port}/`;
test.after(async () => { await browser.close(); server.close(); fs.rmSync(BANCO, { recursive: true, force: true }); });

// ---------- un giro per ogni misura e per ogni tema ----------
// giri('dotazione comune', async ({ t, p, contesto, ascolta, largo, alto, tema, schema, immagine }) => { ... })
export function giri(nome, corpo) {
  for (const [largo, alto] of MISURE) for (const [tema, schema] of TEMI) test(`${nome} a ${largo} x ${alto}, tema ${tema}`, { skip: (SOLO && SOLO !== `${largo}-${tema}`) || (GIRI && GIRI !== String(largo)) }, async t => {
    pubblica({ daCapo: true });   // ogni giro parte dalla versione vera, in un browser pulito
    const contesto = await browser.newContext({ viewport: { width: largo, height: alto }, colorScheme: schema, acceptDownloads: true });
    await contesto.addInitScript(SPIA);
    const errori = [];
    const ascolta = p => { p.on('console', m => { if (m.type() === 'error') errori.push(m.text()); }); p.on('pageerror', e => errori.push(String(e))); return p; };
    const p = ascolta(await contesto.newPage());
    const immagine = async titolo => { if (IMMAGINI) await p.screenshot({ path: path.join(IMMAGINI, `${titolo}-${largo}-${tema}.png`) }); };
    await corpo({ t, p, contesto, ascolta, largo, alto, tema, schema, immagine });
    await contesto.close();
    assert.deepEqual(errori, [], 'errori in console');
  });
}

// ---------- aiuti ----------
// Spia messa in pagina prima di ogni altro codice: annota se la schermata di avvio è mai comparsa
// e se il tema era già deciso quando il corpo della pagina non esisteva ancora (cioè prima del primo disegno).
const SPIA = () => {
  window.__spia = { avvii: [], temaSenzaCorpo: null };
  new MutationObserver(() => {
    const r = document.documentElement;
    if (!r) return;
    if (r.dataset.avvio) window.__spia.avvii.push(r.dataset.avvio);
    if (r.dataset.tema && window.__spia.temaSenzaCorpo === null) window.__spia.temaSenzaCorpo = document.body === null;
  }).observe(document, { attributes: true, subtree: true, attributeFilter: ['data-avvio', 'data-tema'] });
};
// finche(p, funzione, argomento): aspetta che la funzione, eseguita nella pagina, dia un valore vero (regge anche le ricariche)
export async function finche(p, funzione, argomento, ms = 8000) {
  const fine = Date.now() + ms;
  for (;;) {
    try { const v = await p.evaluate(funzione, argomento); if (v) return v; } catch (e) { /* pagina in ricarica */ }
    if (Date.now() > fine) assert.fail('atteso troppo: ' + funzione);
    await pausa(60);
  }
}
export const avvio = p => p.evaluate(() => document.documentElement.dataset.avvio || null);
// l'app è pronta quando la schermata di avvio è andata via e il disegno è aperto (o è comparsa la schermata di recupero)
export const senzaAvvio = p => finche(p, () => !document.documentElement.dataset.avvio && (document.body.dataset.pronta === '1' || document.querySelector('.recupero')));
// quieta(p): aspetta che i lavori lunghi siano finiti (importazione, apertura di un disegno)
export const quieta = p => finche(p, () => inCorso === 0);
export async function apri(p) {   // apre l'app e salta la schermata di avvio
  await p.goto(INDIRIZZO, { waitUntil: 'domcontentloaded' });
  await p.mouse.click(5, 5);
  await senzaAvvio(p);
}
export async function nuovaSessione(p) {   // come chiudere e riaprire l'app: la schermata di avvio può tornare
  await p.evaluate(() => sessionStorage.clear());
  await p.reload({ waitUntil: 'domcontentloaded' });
}
export async function vai(p, percorso) {   // cambia schermata e apre tutte le sezioni
  await p.evaluate(h => { location.hash = h; }, percorso);
  await finche(p, h => location.hash === h && (h === '' ? document.body.dataset.vista === 'lavoro' && !document.getElementById('lavoro').hidden : document.querySelector('#vista > *')), percorso === '' ? '' : '#' + percorso);
  await p.evaluate(() => document.querySelectorAll('#vista details').forEach(d => { d.open = true; }));
  await pausa(30);
}
export async function scarico(p, azione) {
  const [s] = await Promise.all([p.waitForEvent('download'), azione()]);
  return { nome: s.suggestedFilename(), testo: fs.readFileSync(await s.path(), 'utf8') };
}
export async function importa(p, testo) {
  const [scelta] = await Promise.all([p.waitForEvent('filechooser'), p.click('#importa')]);
  await scelta.setFiles({ name: 'copia.json', mimeType: 'application/json', buffer: Buffer.from(testo) });
}
// la finestra è chiusa del tutto quando è sparita e ha restituito il suo passo di cronologia
export const finestraChiusa = p => finche(p, () => !document.querySelector('dialog') && !(history.state && history.state.finestra));
export const finestraAperta = p => finche(p, () => document.querySelector('dialog[open]') && history.state && history.state.finestra);
// l'avviso che comincia con queste parole c'è, sta su una riga e non è troncato
export async function avvisoIntero(p, inizio) {
  const a = await finche(p, t => { const s = [...document.querySelectorAll('.avviso > span')].find(s => s.textContent.startsWith(t)); return s && { intero: s.scrollWidth <= s.clientWidth, alto: s.parentElement.getBoundingClientRect().height }; }, inizio);
  assert.deepEqual([a.intero, a.alto <= 56], [true, true], 'avviso "' + inizio + '" su una riga, non troncato');
}
export const svuotaAvvisi = p => p.evaluate(() => document.getElementById('avvisi').replaceChildren());
export const guasta = p => p.evaluate(() => { window.__metti = Storage.prototype.setItem; Storage.prototype.setItem = function () { throw new DOMException('pieno', 'QuotaExceededError'); }; });
export const ripara = p => p.evaluate(() => { Storage.prototype.setItem = window.__metti; });

// composta(p, dove): la schermata com'è adesso rispetta le regole che valgono ovunque.
//   1. nessuno scorrimento laterale (R8): la pagina non è più larga dello schermo, nessun elemento esce dai bordi, nessuna scritta tagliata nei pulsanti
//   2. bersagli di almeno 44 px per tutto ciò che si tocca; nell'area di lavoro su computer, dove si usa il mouse, almeno 24 (deroga in docs/progetto.md)
//   3. testi leggibili (R6), misurati sui colori davvero a schermo: almeno 4,50 sul fondo che hanno dietro, senza trasparenze
//   4. nessuna didascalia fissa (R4): accanto ai controlli ci sono solo etichette, pulsanti e collegamenti; il resto lo spiega la "i"
export async function composta(p, dove) {
  const guasti = await p.evaluate(() => {
    const largo = document.documentElement.clientWidth, guasti = [];
    const minimo = document.body.dataset.vista === 'lavoro' && document.body.dataset.modo === 'desktop' ? 24 : 44;
    const visibile = e => { const r = e.getBoundingClientRect(); return r.width && r.height && e.checkVisibility({ visibilityProperty: true, contentVisibilityAuto: true }); };
    const luce = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const colore = s => { const n = s.match(/[\d.]+/g).map(Number); return { c: n.slice(0, 3), a: n.length > 3 ? n[3] : 1 }; };
    if (document.documentElement.scrollWidth > largo) guasti.push('pagina larga ' + document.documentElement.scrollWidth);
    for (const e of document.querySelectorAll('body *')) {
      if (!visibile(e)) continue;
      const r = e.getBoundingClientRect(), chi = `${e.tagName}#${e.id}.${e.className}`;
      if (r.right > largo + 0.5 || r.left < -0.5) guasti.push(`fuori dai bordi: ${chi} da ${Math.round(r.left)} a ${Math.round(r.right)}`);
      if (e.matches('.btn, .segmenti button') && e.scrollWidth > e.clientWidth + 1) guasti.push('scritta tagliata: ' + e.textContent);
      if (e.matches('a, button, summary, input') && (r.width < minimo || r.height < minimo)) guasti.push(`bersaglio piccolo: ${chi} ${Math.round(r.width)}x${Math.round(r.height)}`);
      if (![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
      let opaco = 1, fondo = null;
      for (let a = e; a; a = a.parentElement) { const s = getComputedStyle(a); opaco *= +s.opacity; if (!fondo) { const f = colore(s.backgroundColor); if (f.a > 0) fondo = f; } }
      const testo = colore(getComputedStyle(e).color);
      const [chiaro, scuro] = [luce(testo.c), luce((fondo || { c: [255, 255, 255] }).c)].sort((a, b) => b - a), rapporto = (chiaro + 0.05) / (scuro + 0.05);
      if (opaco < 1 || testo.a < 1 || (fondo && fondo.a < 1) || rapporto < 4.5) guasti.push(`poco leggibile: "${e.textContent.trim().slice(0, 30)}" ${rapporto.toFixed(2)}${opaco < 1 ? ' con trasparenza' : ''}`);
      if (e.closest('.campo, .riga, .sezione-corpo, .modulo') && !e.closest('.etichetta, label, button, a, summary, li, .errore, .riquadro, .segmenti, [id^="guida-"], h2')) guasti.push('didascalia fissa: "' + e.textContent.trim().slice(0, 40) + '"');
    }
    return guasti;
  });
  assert.deepEqual(guasti, [], dove);
}

// ---------- aiuti per le prove dell'area di lavoro ----------
// Servono a provare comandi, pannelli e gesti sul disegno. Nella pagina W è il disegno aperto: p.evaluate(() => W.doc.oggetti.length).

// pagina(opzioni) -> { p, contesto, errori }: una pagina nuova in un browser pulito, a misura di computer, con l'app aperta e pronta.
// Chi la usa chiude il contesto alla fine e controlla che errori sia vuoto (lo fa da sé chiudi()).
export async function pagina({ largo = DESKTOP[0], alto = DESKTOP[1], tema = 'dark', tocco = false } = {}) {
  pubblica({ daCapo: true });
  const contesto = await browser.newContext({ viewport: { width: largo, height: alto }, colorScheme: tema, acceptDownloads: true, hasTouch: tocco });
  const errori = [], p = await contesto.newPage();
  p.on('console', m => { if (m.type() === 'error') errori.push(m.text()); });
  p.on('pageerror', e => errori.push(String(e)));
  await apri(p);
  return { p, contesto, errori, chiudi: async () => { await contesto.close(); assert.deepEqual(errori, [], 'errori in console'); } };
}
// riga(p, 'L 0;0 4,40;0', ''): scrive nella riga di comando, una riga alla volta, ognuna seguita da Invio ('' = Invio a vuoto)
export async function riga(p, ...righe) {
  for (const r of righe) { await p.fill('#comando', r); await p.press('#comando', 'Enter'); }
}
// stato(p) -> ciò che si legge a schermo e in memoria: comando e richiesta in corso, invito, coordinate, numero di oggetti, passi, selezione, esito
export const stato = p => p.evaluate(() => ({ comando: document.getElementById('lavoro').dataset.comando, richiesta: document.getElementById('lavoro').dataset.richiesta,
  invito: document.getElementById('invito').textContent, coordinate: document.getElementById('coordinate').textContent, oggetti: W.doc.oggetti.length,
  passi: W.registro.fatti.map(x => x.nome), selezione: W.selezione.elenco(), esito: document.getElementById('disegno-esito').textContent,
  storia: [...document.querySelectorAll('#storia p')].map(r => r.textContent.trim()) }));
export const oggetti = p => p.evaluate(() => JSON.parse(JSON.stringify(W.doc.oggetti)));
// schermoDi(p, [x, y]) -> dove sta sullo schermo un punto del disegno: per fare clic e trascinare su coordinate note
export const schermoDi = (p, punto) => p.evaluate(q => { const r = document.getElementById('tela-sopra').getBoundingClientRect(), s = vistaSchermo(W.vista, q); return [r.left + s[0], r.top + s[1]]; }, punto);
// clicDisegno(p, [x, y], { modifiers: ['Shift'], button: 'right' }): un clic su un punto del disegno, anche con un tasto premuto
export async function clicDisegno(p, punto, { modifiers = [], ...opzioni } = {}) {
  const [x, y] = await schermoDi(p, punto);
  await p.mouse.move(x, y);
  for (const t of modifiers) await p.keyboard.down(t);
  await p.mouse.click(x, y, opzioni);
  for (const t of modifiers) await p.keyboard.up(t);
}
// tinta(p, [x, y]) -> 'segno' se in quel punto del disegno c'è un tratto, e a quale ruolo di colore somiglia di più fra quelli dati:
//   await tinta(p, [2, 0], ['ink-nero', 'tavolo', 'proposta'])  ->  'ink-nero'
// Guarda i pixel intorno al punto e prende il più lontano dal colore del tavolo: un tratto di un pixel è sfumato ai bordi.
export const tinta = (p, punto, ruoli) => p.evaluate(([q, ruoli]) => {
  const s = vistaSchermo(W.vista, q), d = AREA.c.getImageData(Math.round(s[0] * AREA.dpr) - 3, Math.round(s[1] * AREA.dpr) - 3, 7, 7).data;
  const rgb = esa => [1, 3, 5].map(i => parseInt(esa.slice(i, i + 2), 16)), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), tavolo = rgb(colore('--tavolo'));
  let scelto = tavolo;
  const griglia = rgb(colore('--griglia'));   // i puntini della griglia non sono un tratto
  for (let i = 0; i < d.length; i += 4) { const px = [d[i], d[i + 1], d[i + 2]]; if (dist(px, griglia) > 12 && dist(px, tavolo) > dist(scelto, tavolo)) scelto = px; }
  // un pixel sfumato sta sulla retta fra il tavolo e il colore del tratto: conta la direzione, non la distanza
  const verso = c => { const a = scelto.map((v, i) => v - tavolo[i]), b = rgb(colore('--' + c)).map((v, i) => v - tavolo[i]), n = Math.hypot(...a) * Math.hypot(...b); return n ? (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / n : (Math.hypot(...a) < 8 && Math.hypot(...b) < 8 ? 1 : -1); };
  return ruoli.map(r => [verso(r), r]).sort((a, b) => b[0] - a[0])[0][1];
}, [punto, ruoli]);
export async function trascinaDisegno(p, da, a, opzioni = {}) {
  const [x1, y1] = await schermoDi(p, da), [x2, y2] = await schermoDi(p, a);
  await p.mouse.move(x1, y1); await p.mouse.down(opzioni);
  await p.mouse.move((x1 + x2) / 2, (y1 + y2) / 2, { steps: 4 }); await p.mouse.move(x2, y2, { steps: 4 });
  await p.mouse.up(opzioni);
}
// salvato(p): aspetta che il disegno aperto sia scritto nell'archivio del browser
export const salvato = p => finche(p, () => !disegnoDaSalvare && !salvataggioInCorso && /^Salvato/.test(document.getElementById('disegno-esito').textContent));
// esegui(p, 'linea', { punti: [[0,0],[1,0]] }) -> l'esito del comando in un colpo, come lo chiamerebbe l'assistente
export const esegui = (p, nome, argomenti = {}, fonte = 'codice') => p.evaluate(([n, a, f]) => comandoEsegui(W, n, a, { fonte: f }), [nome, argomenti, fonte]);
// tela(p): aspetta che il disegno a schermo sia aggiornato (un fotogramma)
export const tela = p => p.evaluate(() => new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(ok))));

// filaVoce(p, 'tex-categorie', '#tex-cat-esterni'): sceglie una voce di una fila corta; se non è in vista, prima apre la fila con il più
export async function filaVoce(p, fila, voce) {
  if (!(await p.isVisible(voce))) await p.click(`#${fila}-piu[aria-expanded="false"]`);
  await p.click(voce);
}
// strumento(p, 'taglia'): il pulsante della tavolozza, aprendo prima il suo gruppo se sta dietro il più
export async function strumento(p, nome) {
  const s = '#strumento-' + nome;
  if (!(await p.isVisible(s))) await p.click(`[data-gruppo]:has(${s}) .altri`);
  return s;
}
// categoria(p, 'verde'): nel pannello Libreria apre quella categoria, aprendo prima la fila se serve
export const categoria = (p, id) => filaVoce(p, 'lib-categorie', '#lib-cat-' + id);
