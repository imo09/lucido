// MISURA DEI DISEGNI GRANDI: quanto costano i gesti di ogni giorno con 10.000, 30.000 e 100.000 oggetti misti, in un browser vero.
//   node strumenti/misura.mjs            tutte e tre le misure          node strumenti/misura.mjs 10000 30000     solo quelle
// Serve la pagina costruita (node build.mjs) e Playwright (come per le prove a schermo). I tempi sono in millisecondi: il valore di mezzo
// di più ripetizioni. Dipendono dalla macchina e da ciò che sta facendo: valgono per confrontare un prima e un dopo, non in assoluto.
// Non è una prova: non entra nella serie. I risultati discussi stanno in docs/moduli/affidabilita.md.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const RADICE = path.join(import.meta.dirname, '..'), quante = process.argv.slice(2).map(Number).filter(n => n > 0);
const playwright = await (async () => { if (process.env.PLAYWRIGHT) return import(process.env.PLAYWRIGHT); try { return createRequire(import.meta.url)('playwright'); } catch (e) { return import('playwright'); } })();
const TIPI = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((q, r) => {
  const p = decodeURIComponent(new URL(q.url, 'http://x').pathname), f = path.join(RADICE, path.normalize(p.endsWith('/') ? p + 'index.html' : p));
  if (!f.startsWith(RADICE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': TIPI[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f));
});
await new Promise(ok => server.listen(0, '127.0.0.1', ok));
const browser = await playwright.chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});

// gira nella pagina: costruisce il disegno e misura
async function giro(n) {
  let s = 20261231;
  const caso = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const doc = docNuovo('Misura ' + n), lato = Math.ceil(Math.sqrt(n)), oggetti = [], PASSO = 1.6;
  doc.blocchi.PILASTRO = { nome: 'PILASTRO', base: [0, 0], oggetti: [{ tipo: 'polilinea', punti: [[-0.2, -0.2], [0.2, -0.2], [0.2, 0.2], [-0.2, 0.2]], chiusa: true }, { tipo: 'linea', da: [-0.2, -0.2], a: [0.2, 0.2] }, { tipo: 'cerchio', centro: [0, 0], raggio: 0.1 }], descrizione: '', categoria: '' };
  for (let i = 0; i < n; i++) {
    const x = (i % lato) * PASSO + caso(), y = Math.floor(i / lato) * PASSO + caso(), r = caso() * 100, p = (k = 1.5) => [x + (caso() - 0.5) * 2 * k, y + (caso() - 0.5) * 2 * k], l = 'l' + (1 + Math.floor(caso() * 8));
    oggetti.push({ id: 'o' + (100 + i), lucido: l, ...(r < 45 ? { tipo: 'linea', da: [x, y], a: p() } : r < 63 ? { tipo: 'polilinea', punti: [[x, y], p(), p(), p()], chiusa: caso() < 0.4 } : r < 68 ? { tipo: 'cerchio', centro: [x, y], raggio: 0.1 + caso() }
      : r < 75 ? { tipo: 'arco', centro: [x, y], raggio: 0.2 + caso(), da: caso() * 360, a: caso() * 360 } : r < 83 ? { tipo: 'testo', pos: [x, y], testo: 'Vano ' + i, altezza: 0.2, altezzaCarta: 2 } : r < 88 ? { tipo: 'inserimento', blocco: 'PILASTRO', pos: [x, y], angolo: caso() * 90 }
      : r < 92 ? { tipo: 'quota', da: [x, y], a: [x + 1.2, y], linea: [x, y + 0.5], modo: 'allineata', altezza: 0.15, testo: '' } : r < 95 ? { tipo: 'tratteggio', contorno: [[x, y], [x + 1, y], [x + 1, y + 0.8], [x, y + 0.8]], motivo: 'linee', passo: 0.1, angolo: 45 }
      : r < 98 ? { tipo: 'muro', da: [x, y], a: [x + 2.5, y], spessore: 0.3 } : r < 99 ? { tipo: 'porta', pos: [x, y], larghezza: 0.8, angolo: 0 } : { tipo: 'finestra', pos: [x, y], larghezza: 1.2, angolo: 0, spessore: 0.3 }) });
  }
  doc.oggetti = oggetti; doc.prossimo = n + 200;
  const testo = JSON.stringify(doc), esiti = {}, mezzo = v => v.sort((a, b) => a - b)[Math.floor(v.length / 2)];
  const tela = () => AREA.c.getImageData(0, 0, 1, 1);   // obbliga il browser a finire di disegnare
  const quadro = () => new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(ok)));
  // misura(nome, volte, fn): il valore di mezzo; si ferma prima se è già costata troppo
  const misura = async (nome, volte, fn) => { const v = []; let tutto = 0; for (let i = 0; i < volte && tutto < 2500; i++) { const da = performance.now(); await fn(i); const t = performance.now() - da; v.push(t); tutto += t; } esiti[nome] = mezzo(v); };
  const fermo = () => { clearTimeout(orologioDisegno); disegnoDaSalvare = false; };
  await misura('apre il disegno (lettura e controllo)', 1, () => { W = null; lavoroApri(docControlla(JSON.parse(testo))); });
  const doc2 = W.doc, tutto = { x1: 0, y1: 0, x2: lato * PASSO, y2: lato * PASSO }, centro = [lato * PASSO / 2, lato * PASSO / 2], vicino = () => { W.vista.zoom = 60; W.vista.cx = centro[0]; W.vista.cy = centro[1]; };
  await quadro(); fermo();
  await misura('primo disegno, tutto in vista', 1, () => { docToccato(doc2); vistaInquadra(W.vista, tutto, 0.05); disegnaTela(); tela(); });
  await misura('ridisegno, tutto in vista', 5, () => { disegnaTela(); tela(); });
  await misura('zoom di uno scatto, tutto in vista', 5, i => { vistaZooma(W.vista, i % 2 ? 1.2 : 1 / 1.2); if (typeof resaTela === 'function') resaTela(); else disegnaTela(); tela(); });
  vicino();
  await misura('ridisegno, vista di lavoro', 9, i => { W.vista.cx = centro[0] + i * 0.1; disegnaTela(); tela(); });
  vicino();
  await misura('una linea in più, fino al disegno', 5, async i => { comandoEsegui(W, 'linea', { punti: [[centro[0] + i, centro[1]], [centro[0] + i + 1, centro[1] + 1]] }); disegnaTela(); tela(); });
  fermo();
  W.sessione.avvia('linea'); W.sessione.punto([centro[0], centro[1]]);
  await misura('mouse che si muove con gli agganci', 15, i => emetti('muovi', null, [300 + i * 7, 200 + i * 5]));
  W.sessione.termina();
  await misura('che cosa c\'è sotto il mouse', 15, i => oggettiNelPunto(doc2, [centro[0] + i * 0.37, centro[1] + i * 0.21], 0.1));
  await misura('riquadro di selezione', 9, i => riqPesca(doc2, [centro[0] + i, centro[1]], [centro[0] + i + 6, centro[1] + 4]));
  const mille = doc2.oggetti.filter(o => !['muro', 'porta', 'finestra'].includes(o.tipo)).slice(0, 1000).map(o => o.id);
  await misura('sposta 1.000 oggetti', 1, () => { comandoEsegui(W, 'sposta', { oggetti: mille, da: [0, 0], a: [0.1, 0] }); disegnaTela(); tela(); });
  await misura('annulla quel passo', 1, () => { comandoEsegui(W, 'annulla'); disegnaTela(); tela(); });
  fermo();
  await misura('seleziona tutto, fino al disegno', 1, () => { W.selezione.solo(doc2.oggetti.map(o => o.id)); vistaInquadra(W.vista, tutto, 0.05); disegnaTela(); tela(); });
  await misura('toglie la selezione', 1, () => { W.selezione.svuota(); });
  vicino();
  await misura('salva', 3, async () => { await magazzinoSalva(doc2); });
  await misura('apre una proposta e aggiunge una linea', 1, () => { const p = propostaApri(W.registro, { titolo: 'Prova' }); comandoEsegui(W, 'linea', { punti: [[1, 1], [2, 2]] }, { proposta: p, fonte: 'assistente' }); disegnaTela(); tela(); p.rifiuta(); });
  comandoEsegui(W, 'tavola', { azione: 'nuova' }); fermo();
  await misura('tavola: una linea in più, fino al foglio', 3, async i => { W.tavola = null; comandoEsegui(W, 'linea', { punti: [[centro[0] + i, centro[1] + 3], [centro[0] + i + 1, centro[1] + 4]] }); tavVai(W, doc2.tavole[0].id); tavTela(); tela(); });
  tavVai(W, null); vicino(); fermo();
  comandoEsegui(W, 'legenda', { punto: [centro[0], centro[1]] });
  const legenda = doc2.oggetti.find(o => o.tipo === 'legenda'); fermo();
  if (legenda) await misura('con una legenda in vista: una linea in più', 3, async i => { comandoEsegui(W, 'linea', { punti: [[centro[0] + i, centro[1] - 3], [centro[0] + i + 1, centro[1] - 4]] }); disegnaTela(); tela(); });
  if (legenda && legenda.tipo) {   // la stessa legenda che legge una finestra della tavola: guarda il disegno alla scala della finestra
    comandoEsegui(W, 'zoom', { modo: 'tutto' }); W.registro.esegui('Finestra', t => t.cambia(legenda.id, { da: { tavola: doc2.tavole[0].id } })); vicino(); fermo(); disegnaTela();
    await misura('con una legenda che legge una finestra: una linea in più', 3, async i => { comandoEsegui(W, 'linea', { punti: [[centro[0] + i, centro[1] - 3], [centro[0] + i + 1, centro[1] - 4]] }); disegnaTela(); tela(); });
  }
  fermo(); W.selezione.svuota();
  return esiti;
}

const tempi = {};
for (const n of quante.length ? quante : [10000, 30000, 100000]) {
  const contesto = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' }), p = await contesto.newPage();
  p.on('pageerror', e => console.error('errore nella pagina: ' + e));
  await p.goto(`http://localhost:${server.address().port}/`); await p.mouse.click(5, 5);
  await p.waitForFunction(() => document.body.dataset.pronta === '1' && !document.documentElement.dataset.avvio);
  const da = Date.now();
  tempi[n] = await p.evaluate(giro, n);
  console.error(`${n} oggetti misurati in ${Math.round((Date.now() - da) / 1000)} s`);
  await contesto.close();
}
await browser.close(); server.close();
const colonne = Object.keys(tempi), righe = [...new Set(colonne.flatMap(n => Object.keys(tempi[n])))], numero = v => v === undefined ? '-' : v < 10 ? v.toFixed(1).replace('.', ',') : String(Math.round(v));
console.log('| Millisecondi | ' + colonne.map(n => Number(n).toLocaleString('it')).join(' | ') + ' |\n|---|' + colonne.map(() => '---:|').join(''));
for (const r of righe) console.log(`| ${r} | ${colonne.map(n => numero(tempi[n][r])).join(' | ')} |`);
