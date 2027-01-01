// build.mjs - costruisce l'app pronta da pubblicare. Uso: node build.mjs
//
// 1. legge nome, versione e descrizione da versione.json (l'unico punto in cui si scrivono a mano)
// 2. unisce src/*.css e src/*.js, in ordine di numero, dentro src/00-pagina.html; i caratteri entrano in base64
//    e il marchio da marchio.json; la chiave pubblica dell'app di Dropbox da dropbox.json (vuota: la sincronizzazione resta spenta e la pagina non può chiamare Dropbox)
// 3. sostituisce i segnaposto {{NOME}}, {{VERSIONE}}, {{DESCRIZIONE}}, {{MARCHIO_...}}, {{CHIAVE_DROPBOX}}, {{CSP_DROPBOX}}, {{CSP_SCRIPT}}, {{CSP_STILE}}, {{IMPRONTA}}, {{LIBRERIE}}
// 4. scrive index.html e copia accanto i file di src/servizio/ (service worker e manifest)
// 5. prepara il pacchetto della skill (skill/<nome>-skill.zip) da skill/SKILL.md
//
// Nessuna dipendenza e nessuna trasformazione del codice: i file si uniscono così come sono.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

const QUI = import.meta.dirname;
const leggi = f => fs.readFileSync(path.join(QUI, f), 'utf8');
const scrivi = (f, testo) => fs.writeFileSync(path.join(QUI, f), testo);
const sha = (testo, forma) => createHash('sha256').update(testo).digest(forma);

// ---------- 1. nome e versione ----------
const { nome, versione, descrizione } = JSON.parse(leggi('versione.json'));
if (!/^[a-z][a-z0-9-]*$/.test(nome)) throw new Error('versione.json: il nome è una parola minuscola, senza spazi');
if (!/^\d+\.\d+\.\d+$/.test(versione)) throw new Error('versione.json: la versione ha tre numeri, per esempio 1.2.0');
if (/["<>&\\]/.test(descrizione)) throw new Error('versione.json: la descrizione non può contenere " < > & \\');
// nelle prove la chiave si dà con LUCIDO_DROPBOX, senza toccare il file
const dropbox = (process.env.LUCIDO_DROPBOX ?? (fs.existsSync(path.join(QUI, 'dropbox.json')) ? JSON.parse(leggi('dropbox.json')).chiaveApp : '') ?? '').trim();
if (!/^[a-z0-9]{0,40}$/.test(dropbox)) throw new Error('dropbox.json: la chiave dell\'app (App key) è fatta solo di lettere minuscole e cifre');
const marchio = JSON.parse(leggi('marchio.json'));
const metti = testo => testo.replaceAll('{{MARCHIO_RIQUADRO}}', marchio.riquadro)
  .replace(/\{\{MARCHIO_(PIENO|TRATTI)_(ELLE|QUARTO)\}\}/g, (_, come, parte) => (come === 'PIENO' ? marchio.pieno[parte.toLowerCase()] : marchio.tratti[parte.toLowerCase()].d))
  .replaceAll('{{CHIAVE_DROPBOX}}', dropbox).replaceAll('{{CSP_DROPBOX}}', dropbox ? ' https://api.dropboxapi.com https://content.dropboxapi.com' : '').replaceAll('{{NOME}}', nome).replaceAll('{{VERSIONE}}', versione).replaceAll('{{DESCRIZIONE}}', descrizione);

// ---------- 2. stile e codice ----------
const file = fs.readdirSync(path.join(QUI, 'src')).sort();
const css = file.filter(f => f.endsWith('.css')).map(f => leggi('src/' + f)).join('\n')
  .replace(/url\((font\/[\w-]+\.woff2)\)/g, (_, f) => `url(data:font/woff2;base64,${fs.readFileSync(path.join(QUI, f)).toString('base64')})`);
const moduli = file.filter(f => f.endsWith('.js'));
const js = moduli.map(f => `// ---- ${f} ----\n${leggi('src/' + f)}`).join('\n');
if (/<\/?(script|style)/i.test(js + css)) throw new Error('Nel codice c\'è scritto un tag script o style: spezza la stringa in due');

let html = leggi('src/00-pagina.html');
for (const segno of ['<!--STILE-->', '<!--CODICE-->', '{{CSP_SCRIPT}}', '{{CSP_STILE}}']) if (!html.includes(segno)) throw new Error('In 00-pagina.html manca ' + segno);
html = metti(html.replace('<!--STILE-->', () => `<style>\n${css}</style>`).replace('<!--CODICE-->', () => `<script>\n${js}</script>`));

// ---------- 3. regola di sicurezza (CSP) ----------
// La pagina esegue solo gli script e gli stili messi qui dalla build: il browser li riconosce dalla loro impronta.
const impronte = tag => [...html.matchAll(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`, 'g'))].map(m => `'sha256-${sha(m[1], 'base64')}'`).join(' ');
html = html.replace('{{CSP_SCRIPT}}', impronte('script')).replace('{{CSP_STILE}}', impronte('style'));

// ---------- 4. file pronti ----------
// L'impronta del contenuto entra nel service worker: a ogni pubblicazione il file cambia, anche se la versione è rimasta uguale.
const impronta = sha(html, 'hex').slice(0, 8);
scrivi('index.html', html);
// Le librerie caricate a richiesta: i file che servono a lavorare (non licenze e note), ognuno con la sua impronta. Il primo è quello che si chiede per primo.
const LIBRERIE = {
  'lib/pdfjs/': ['pdf.min.mjs', 'pdf.worker.min.mjs', 'wasm/jbig2.wasm', 'wasm/openjpeg.wasm', 'wasm/qcms_bg.wasm', ...['Regular', 'Bold', 'Italic', 'BoldItalic'].map(s => `standard_fonts/LiberationSans-${s}.ttf`)],
  'lib/libredwg/': ['dwg-lavoratore.js', 'libredwg.js', 'libredwg.wasm'],
  'lib/three/': ['three.module.js', 'three.core.js']
};
const librerie = JSON.stringify(Object.fromEntries(Object.entries(LIBRERIE).map(([cartella, nomi]) => [cartella, Object.fromEntries(nomi.map(f => [f, sha(fs.readFileSync(path.join(QUI, cartella, f)), 'hex').slice(0, 20)]))])), null, 1);
for (const f of fs.readdirSync(path.join(QUI, 'src', 'servizio'))) scrivi(f, metti(leggi('src/servizio/' + f)).replaceAll('{{IMPRONTA}}', impronta).replace('{{LIBRERIE}}', () => librerie));
// ---------- 5. pacchetto della skill ----------
// skill/SKILL.md in un archivio zip, nella cartella che porta il nome della skill (contratti, H8). Senza compressione e con una data fissa:
// a parità di contenuto il file è identico, e la build non lo cambia da sola.
const skill = fs.readFileSync(path.join(QUI, 'skill', 'SKILL.md'));
if (skill.toString('utf8').match(/^---\nname: ([a-z0-9-]+)\ndescription: .{1,1024}\n---\n/)?.[1] !== nome) throw new Error('skill/SKILL.md: in testa servono name, uguale a quello di versione.json, e description');
scrivi('skill/' + nome + '-skill.zip', zip(nome + '/SKILL.md', skill));
function zip(come, dati) {
  const n = Buffer.from(come), campi = Buffer.alloc(26);   // ciò che l'intestazione del file e quella dell'indice hanno uguale
  campi.writeUInt16LE(20, 0); campi.writeUInt16LE(0x21, 8);   // versione 2.0, nessuna compressione, 1 gennaio 1980
  campi.writeUInt32LE(crc32(dati), 10); campi.writeUInt32LE(dati.length, 14); campi.writeUInt32LE(dati.length, 18); campi.writeUInt16LE(n.length, 22);
  const testa = Buffer.concat([Buffer.from('PK\x03\x04', 'latin1'), campi, n]), indice = Buffer.concat([Buffer.from('PK\x01\x02', 'latin1'), Buffer.from([20, 0]), campi, Buffer.alloc(14), n]), fine = Buffer.alloc(22);
  fine.write('PK\x05\x06', 'latin1'); fine.writeUInt16LE(1, 8); fine.writeUInt16LE(1, 10); fine.writeUInt32LE(indice.length, 12); fine.writeUInt32LE(testa.length + dati.length, 16);
  return Buffer.concat([testa, dati, indice, fine]);
}
function crc32(dati) { let c = 0xffffffff; for (const x of dati) { c ^= x; for (let i = 0; i < 8; i++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; } return (c ^ 0xffffffff) >>> 0; }
console.log(`${nome} ${versione} - index.html ${Math.round(Buffer.byteLength(html) / 1024)} KB, ${moduli.length} moduli, impronta ${impronta}, Dropbox ${dropbox ? 'acceso' : 'senza chiave'}`);
