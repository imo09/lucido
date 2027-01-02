// Bozza del blocco Z2: dalla vista 3D dell'app vera ricava le quattro immagini che un render o un servizio di immagini userebbero.
//   node docs/bozze/schermate.mjs
// Serve Playwright, come per le prove a schermo. Apre l'app costruita, ci mette la casa di casa.json, apre la vista 3D e scrive in img/:
//   mappa-oggi.png       la vista 3D com'è
//   mappa-render.png     la stessa scena con un sole, le ombre e una tinta per materia
//   mappa-distanze.png   più chiaro è più vicino
//   mappa-oggetti.png    una tinta piatta per ogni oggetto del disegno
//   mappe.json           le materie della scena e quanti oggetti si vedono
// Tutto ciò che tocca la scena sta qui e non nell'app: è la prova che si può fare, non il modo in cui andrà fatto.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { createRequire } from 'node:module';
import { motore, RADICE } from '../../motore/carica.mjs';

const QUI = import.meta.dirname, m = motore();
const descrizione = JSON.parse(fs.readFileSync(path.join(QUI, 'casa.json'), 'utf8'));
const vuoto = m('docNuovo')(descrizione.nome);
vuoto.scala = descrizione.scalaDisegno || vuoto.scala;
const prova = m('elcControlla')(vuoto, JSON.stringify(descrizione));
if (prova.errori.length) { console.error(m('elcErrori')(prova.errori, prova.totale)); process.exit(1); }
const testo = (await m('formatoScrivi')('lucido', m('docControlla')(JSON.parse(JSON.stringify(prova.doc))))).contenuto;

const TIPI = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((richiesta, risposta) => {
  let p = decodeURIComponent(new URL(richiesta.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(RADICE, path.normalize(p));
  if (!f.startsWith(path.normalize(RADICE)) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { risposta.writeHead(404); risposta.end(); return; }
  risposta.writeHead(200, { 'Content-Type': TIPI[path.extname(f)] || 'application/octet-stream' });
  risposta.end(fs.readFileSync(f));
});
await new Promise(ok => server.listen(0, '127.0.0.1', ok));

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch(), contesto = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' }), p = await contesto.newPage();
const finche = async (f, ms = 20000) => { const fine = Date.now() + ms; for (;;) { try { if (await p.evaluate(f)) return; } catch (e) { /* pagina in ricarica */ } if (Date.now() > fine) throw new Error('atteso troppo: ' + f); await new Promise(ok => setTimeout(ok, 80)); } };
await p.goto(`http://localhost:${server.address().port}/`, { waitUntil: 'domcontentloaded' });
await p.mouse.click(5, 5);
await finche(() => !document.documentElement.dataset.avvio && document.body.dataset.pronta === '1');
await p.evaluate(async t => { lavoroApri((await formatoLeggi('Casa di prova.lucido', t)).doc); }, testo);
await p.fill('#comando', '3D'); await p.press('#comando', 'Enter');
await finche(() => TREDI.aperta && TREDI.resa && TREDI.pezzi.length && !TREDI.moto && !TREDI.daFare && !CUBO.daFare);
await p.waitForTimeout(600);

const mappe = await p.evaluate(() => {
  const T = TREDI.T, resa = TREDI.resa, scena = TREDI.scena, esce = {};
  const scatta = () => { trediOcchio(); resa.render(scena, TREDI.vede); return TREDI.tela.toDataURL('image/png'); };
  const reti = TREDI.pezzi.filter(o => o.userData.tratti), linee = TREDI.pezzi.filter(o => !o.userData.tratti);
  esce.materie = {}; for (const r of reti) for (const t of r.userData.tratti) esce.materie[t.ruolo] = (esce.materie[t.ruolo] || 0) + (t.a - t.da) / 3;
  esce.oggi = scatta();
  // 1. render semplice: un sole con le ombre, una tinta per materia, niente spigoli
  const fondo = scena.background, [a, b] = TREDI.scatola, centro = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, a[2]];
  linee.forEach(o => { o.visible = false; });
  resa.shadowMap.enabled = true; resa.shadowMap.type = T.PCFSoftShadowMap;
  const suolo = new T.Mesh(new T.PlaneGeometry(80, 80), new T.MeshLambertMaterial({ color: new T.Color(0.91, 0.9, 0.87) })); suolo.position.set(centro[0], centro[1], a[2] - 0.01); suolo.receiveShadow = true;
  const sole = new T.DirectionalLight(new T.Color(1, 0.95, 0.87), 2.4); sole.position.set(centro[0] + 17, centro[1] - 11, a[2] + 17); sole.target.position.set(...centro); sole.castShadow = true;
  sole.shadow.mapSize.set(2048, 2048); Object.assign(sole.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 80 }); sole.shadow.bias = -0.0005;
  scena.add(suolo, sole, sole.target);
  const prima = TREDI.sole.intensity, cielo = TREDI.cielo.intensity; TREDI.sole.intensity = 0; TREDI.cielo.intensity = 1.5;
  const colori = reti.map(r => r.geometry.getAttribute('color').array.slice());
  const TINTE = { muro: [0.93, 0.91, 0.86], solaio: [0.8, 0.79, 0.76], tetto: [0.62, 0.36, 0.27], telaio: [0.96, 0.96, 0.95], anta: [0.55, 0.4, 0.28], vetro: [0.62, 0.78, 0.88], pilastro: [0.75, 0.75, 0.74], trave: [0.75, 0.75, 0.74], scala: [0.8, 0.79, 0.76] };
  for (const r of reti) { r.castShadow = !r.material.transparent; r.receiveShadow = true; const c = r.geometry.getAttribute('color'); for (const t of r.userData.tratti) { const x = TINTE[t.ruolo] || [0.85, 0.85, 0.83]; for (let i = t.da; i < t.a; i++) c.setXYZ(i, ...x); } c.needsUpdate = true; }
  scena.background = new T.Color(0.87, 0.91, 0.93);
  esce.render = scatta();
  // 2. distanze
  scena.remove(suolo, sole, sole.target); resa.shadowMap.enabled = false; TREDI.sole.intensity = prima; TREDI.cielo.intensity = cielo;
  const occhio = TREDI.vede, vicino = occhio.near, lontano = occhio.far; occhio.near = Math.max(0.5, TREDI.dist - 12); occhio.far = TREDI.dist + 14; occhio.updateProjectionMatrix();
  scena.overrideMaterial = new T.MeshDepthMaterial(); scena.background = new T.Color(0, 0, 0);
  resa.render(scena, occhio); esce.distanze = TREDI.tela.toDataURL('image/png');
  scena.overrideMaterial = null; occhio.near = vicino; occhio.far = lontano; occhio.updateProjectionMatrix();
  // 3. mappa degli oggetti
  const ids = [...new Set(reti.flatMap(r => r.userData.tratti.map(t => t.id)))], tinta = new Map(ids.map((id, i) => [id, new T.Color().setHSL((i * 0.61803) % 1, 0.75, 0.55)]));
  const veri = reti.map(r => { const m = r.material; r.material = new T.MeshBasicMaterial({ vertexColors: true }); const c = r.geometry.getAttribute('color'); for (const t of r.userData.tratti) { const x = tinta.get(t.id); for (let i = t.da; i < t.a; i++) c.setXYZ(i, x.r, x.g, x.b); } c.needsUpdate = true; return m; });
  resa.render(scena, occhio); esce.oggetti = TREDI.tela.toDataURL('image/png'); esce.quanti = ids.length;
  reti.forEach((r, i) => { r.material = veri[i]; r.geometry.getAttribute('color').array.set(colori[i]); r.geometry.getAttribute('color').needsUpdate = true; });
  linee.forEach(o => { o.visible = true; }); scena.background = fondo; trediTinte();
  return esce;
});
fs.mkdirSync(path.join(QUI, 'img'), { recursive: true });
for (const k of ['oggi', 'render', 'distanze', 'oggetti']) fs.writeFileSync(path.join(QUI, 'img', `mappa-${k}.png`), Buffer.from(mappe[k].split(',')[1], 'base64'));
fs.writeFileSync(path.join(QUI, 'img', 'mappe.json'), JSON.stringify({ materie: mappe.materie, quanti: mappe.quanti }) + '\n');
console.log(`${Object.keys(mappe.materie).length} materie, ${mappe.quanti} oggetti in vista: immagini in ${path.relative(process.cwd(), path.join(QUI, 'img'))}`);
await browser.close(); server.close();
