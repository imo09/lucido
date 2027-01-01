// Regole di testo e di costruzione, controllate sul sorgente e sul risultato della build (scheda S72, Regole R7 e R11).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import vm from 'node:vm';
import { RADICE, CONF, leggi } from './carica.mjs';

const TESTUALI = ['.js', '.mjs', '.css', '.html', '.md', '.json', '.webmanifest', '.svg', '.txt'];
function elenco(cartella) {
  const qui = path.join(RADICE, cartella);
  if (!fs.existsSync(qui)) return [];
  return fs.readdirSync(qui, { withFileTypes: true }).flatMap(v =>
    v.isDirectory() ? elenco(path.join(cartella, v.name)) : TESTUALI.includes(path.extname(v.name)) ? [path.join(cartella, v.name)] : []);
}
const RISULTATO = ['index.html', 'sw.js', 'manifest.webmanifest'];
const SORGENTE = [...elenco('src'), ...elenco('icone'), ...elenco('docs'), ...elenco('motore'), ...elenco('skill'), 'build.mjs', 'LEGGIMI.md', 'README.md', 'CLAUDE.md'].filter(f => fs.existsSync(path.join(RADICE, f)));
const PROVE = elenco('prove');
const RICETTE = [];   // le schede delle ricette stanno in fabbrica, non in questa repo
const righe = f => leggi(f).split('\n').map((riga, i) => ({ riga, dove: `${f}:${i + 1}` }));

test('nessuna lineetta lunga o media, nessun punto mediano', () => {
  const vietati = /[\u2012\u2013\u2014\u2015\u00b7]/;
  const trovati = [...SORGENTE, ...PROVE, ...RICETTE, ...RISULTATO, 'versione.json'].flatMap(righe).filter(r => vietati.test(r.riga)).map(r => r.dove);
  assert.deepEqual(trovati, []);
});

test('il nome dello studio è sempre minuscolo', () => {
  const trovati = [...SORGENTE, ...PROVE, ...RICETTE, ...RISULTATO, 'versione.json'].flatMap(righe)
    .filter(r => (r.riga.match(/nautargo/gi) || []).some(parola => parola !== 'nautargo')).map(r => r.dove);
  assert.deepEqual(trovati, []);
});

test('il nome dello studio è sempre in grassetto nei testi', () => {
  // forme ammesse: <b>...</b> nella pagina, el('b', ...) nel codice, **...** nei documenti; a parte, gli indirizzi dei siti
  const ammesse = /<b>nautargo<\/b>|el\('b', \{ testo: 'nautargo' \}\)|\*\*nautargo\*\*|\bnautargo\.com\b/g;
  const trovati = [...SORGENTE, ...RICETTE, ...RISULTATO, 'versione.json'].flatMap(righe).filter(r => /nautargo/.test(r.riga.replace(ammesse, ''))).map(r => r.dove);
  assert.deepEqual(trovati, []);
  assert.ok(leggi('index.html').includes('<b>nautargo</b>'), 'la firma è nella schermata di avvio');
});

test('la versione è scritta a mano in un solo punto: versione.json', () => {
  const numero = new RegExp('(?<![\\d.])' + CONF.versione.replaceAll('.', '\\.') + '(?![\\d.])');   // il numero intero, non un pezzo di un altro numero
  const scritta = [...SORGENTE, ...PROVE, ...RICETTE].flatMap(righe).filter(r => numero.test(r.riga)).map(r => r.dove);
  assert.deepEqual(scritta, [], 'numero di versione trovato fuori da versione.json');
  // nel sorgente dell'app nessun numero a tre parti che somigli a una versione (le migliaia all'italiana, come 1.234.567, non contano)
  const numeri = elenco('src').flatMap(righe).filter(r => (r.riga.match(/\b\d+\.\d+\.\d+\b/g) || []).some(n => !/^\d{1,3}(\.\d{3})+$/.test(n))).map(r => r.dove);
  assert.deepEqual(numeri, []);
});

test('la build porta nome e versione in pagina, manifest e service worker', () => {
  const pagina = leggi('index.html'), sw = leggi('sw.js'), manifest = JSON.parse(leggi('manifest.webmanifest'));
  assert.ok(pagina.includes(`<title>${CONF.nome}</title>`));
  assert.ok(pagina.includes(`versione ${CONF.versione}</span>`), 'versione nella schermata di avvio');
  assert.ok(pagina.includes(`testo: 'versione ${CONF.versione}'`), 'versione in fondo alle Impostazioni');
  assert.equal(manifest.name, CONF.nome);
  assert.equal(manifest.version, CONF.versione);
  assert.match(sw, new RegExp(`const MEMORIA = '${CONF.nome}-${CONF.versione.replaceAll('.', '\\.')}-[0-9a-f]{8}';`), 'nome della memoria nel service worker');
  for (const f of RISULTATO) assert.equal(leggi(f).match(/\{\{[A-Z_]+\}\}/), null, f + ': segnaposto non sostituito');
});

test('il risultato è quello dei sorgenti di adesso', () => {
  // l'impronta nel service worker è calcolata sulla pagina: se non coincide, la build non è stata rifatta
  const attesa = createHash('sha256').update(fs.readFileSync(path.join(RADICE, 'index.html'))).digest('hex').slice(0, 8);
  assert.ok(leggi('sw.js').includes(`-${attesa}'`), 'rifai la build: node build.mjs');
});

// Le sole eccezioni: l'indirizzo del servizio dell'assistente (facoltativo, con la chiave di chi usa l'app) e il legame alla sua Console;
// i due indirizzi di Dropbox e la pagina in cui si dà il permesso (facoltativi, solo con la chiave dell'app in dropbox.json).
const AMMESSI = ['http://www.w3.org/', 'https://api.anthropic.com', "href: 'https://platform.claude.com'", "'https://api.dropboxapi.com'", "'https://content.dropboxapi.com'", "'https://www.dropbox.com/oauth2/authorize'"];
const DROPBOX = ['https://api.dropboxapi.com', 'https://content.dropboxapi.com'], CHIAVE_DROPBOX = JSON.parse(leggi('dropbox.json')).chiaveApp;
test('niente dalla rete: nessun indirizzo esterno e regola CSP nella pagina', () => {
  const esterni = [...elenco('src'), 'index.html', 'sw.js', 'manifest.webmanifest'].flatMap(righe)
    .filter(r => /https?:\/\/|\/\/[a-z0-9-]+\.[a-z]{2,}\//i.test(AMMESSI.reduce((riga, a) => riga.replaceAll(a, ''), r.riga.replace(' ' + DROPBOX.join(' ') + ';', ';')))).map(r => r.dove);
  assert.deepEqual(esterni, []);
  const csp = leggi('index.html').match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];
  assert.match(csp, /default-src 'none'/);
  // 'self' e 'wasm-unsafe-eval' in script-src e connect-src 'self' servono ai convertitori caricati a richiesta da lib/ (contratti, H7):
  // WebAssembly sì, eval no. Fuori dalla propria cartella la rete ha una sola destinazione: il servizio dell'assistente. Con la chiave
  // dell'app di Dropbox se ne aggiungono due, senza chiave no.
  assert.deepEqual((csp.match(/connect-src ([^;]+)/) || ['', ''])[1].split(' '), ["'self'", 'https://api.anthropic.com', ...(CHIAVE_DROPBOX ? DROPBOX : [])], 'le sole destinazioni esterne: il servizio dell\'assistente e, con la chiave, Dropbox');
  assert.equal(/unsafe-inline|unsafe-eval|\*/.test(csp.replace("'wasm-unsafe-eval'", '')), false, 'la regola non ha aperture generiche');
  assert.equal((csp.match(/'sha256-/g) || []).length, 3, 'due script e uno stile, riconosciuti dalla loro impronta');
});

test('Dropbox: la chiave dell\'app sta solo in dropbox.json, è pubblica, e nessun segreto è scritto da nessuna parte', () => {
  assert.match(CHIAVE_DROPBOX, /^[a-z0-9]{0,40}$/);
  assert.deepEqual(Object.keys(JSON.parse(leggi('dropbox.json'))).sort(), ['chiaveApp', 'nota'], 'niente altro nel file');
  assert.ok(leggi('index.html').includes(`let SINC_CHIAVE = '${CHIAVE_DROPBOX}';`), 'la build la porta in pagina');
  assert.deepEqual([...elenco('src'), 'build.mjs', 'index.html'].flatMap(righe).filter(r => /client_secret|app_?secret|appSecret/i.test(r.riga)).map(r => r.dove), []);
  if (CHIAVE_DROPBOX) assert.deepEqual([...SORGENTE, ...PROVE].flatMap(righe).filter(r => r.riga.includes(CHIAVE_DROPBOX)).map(r => r.dove), [], 'scritta in un punto solo');
});

test('i colori stanno solo nei temi: codice senza colori, barra di sistema e manifest uguali al fondo chiaro', () => {
  const fondo = leggi('src/10-stile.css').match(/--fondo:\s*(#[0-9A-Fa-f]{6})/)[1];
  // nel codice un colore scritto a mano non c'è mai; nei dati di un disegno può esserci (arriva da un file), ma è un dato, non codice
  for (const f of elenco('src').filter(f => f.endsWith('.js'))) assert.equal(leggi(f).match(/#[0-9A-Fa-f]{6}\b/), null, f);
  assert.deepEqual(leggi('src/00-pagina.html').match(/#[0-9A-Fa-f]{6}\b/g), [fondo]);
  const manifest = JSON.parse(leggi('manifest.webmanifest'));
  assert.equal(manifest.background_color, fondo);
  assert.equal(manifest.theme_color, fondo);
});

test('pagina in italiano, con le icone dichiarate presenti', () => {
  assert.match(leggi('index.html'), /<html lang="it">/);
  const manifest = JSON.parse(leggi('manifest.webmanifest'));
  for (const i of manifest.icons) assert.ok(fs.existsSync(path.join(RADICE, i.src)), i.src);
  // l'icona "maskable" è un file a parte, a tutto campo (errore E16)
  assert.equal(manifest.icons.filter(i => i.purpose === 'maskable').length, 1);
  for (const f of leggi('sw.js').match(/const FILE = \[([^\]]+)\]/)[1].split(',').map(s => s.trim().slice(1, -1)).filter(f => f !== './')) { assert.ok(fs.existsSync(path.join(RADICE, f)), f); assert.ok(!f.startsWith('lib/'), 'le librerie non si scaricano all\'installazione: ' + f); }
  // le librerie a richiesta: ogni file c'è, con l'impronta di quello vero; e nella cartella non c'è altro che licenze e note
  const librerie = JSON.parse(leggi('sw.js').match(/const LIBRERIE = (\{[\s\S]*?\n\});/)[1]);
  assert.deepEqual(Object.keys(librerie), ['lib/pdfjs/', 'lib/libredwg/', 'lib/three/']);
  for (const [cartella, file] of Object.entries(librerie)) {
    for (const [f, impronta] of Object.entries(file)) assert.ok(createHash('sha256').update(fs.readFileSync(path.join(RADICE, cartella, f))).digest('hex').startsWith(impronta) && impronta.length === 20, cartella + f);
    const altri = fs.readdirSync(path.join(RADICE, cartella), { recursive: true, withFileTypes: true }).filter(v => v.isFile()).map(v => path.relative(path.join(RADICE, cartella), path.join(v.parentPath, v.name))).filter(f => !file[f]);
    for (const f of altri) assert.match(f, /LICENSE|COPYING|PROVENIENZA|LEGGIMI/, 'manca in LIBRERIE: ' + cartella + f);
  }
});

test('nessun nome globale dichiarato in due file di src/', () => {
  // I file diventano un solo script. Due "function" con lo stesso nome non danno errore: vince l'ultima, in silenzio.
  // Le parole candidate si leggono dalle righe di dichiarazione; se sono davvero nomi del file lo dice il motore, che rifiuta di dichiararle un'altra volta.
  const dichiarato = (testo, nome) => { try { new vm.Script(testo + '\nlet ' + nome + ';'); return false; } catch (e) { return /already been declared/.test(e.message); } };
  const di = {};
  for (const f of fs.readdirSync(path.join(RADICE, 'src')).filter(f => f.endsWith('.js'))) {
    const testo = leggi('src/' + f), candidate = new Set([...testo.matchAll(/^(?:async )?(?:function\*?|const|let|var|class) .*/gm)].flatMap(m => m[0].match(/[\p{L}_$][\p{L}\d_$]*/gu)));
    for (const nome of candidate) { try { new vm.Script('let ' + nome + ';'); } catch (e) { continue; } if (dichiarato(testo, nome)) (di[nome] ||= []).push(f); }
  }
  assert.ok(Object.keys(di).length > 200 && di.comando && di.finestra, 'i nomi si leggono davvero');
  assert.deepEqual(Object.entries(di).filter(([, file]) => file.length > 1), []);
});

test('i file di src/ hanno un numero di due cifre e stanno nell\'intervallo del loro modulo', () => {
  // la mappa degli intervalli è in docs/contratti.md, sezione B: qui si controlla solo la forma del nome
  for (const f of fs.readdirSync(path.join(RADICE, 'src'))) if (f !== 'servizio') assert.match(f, /^\d\d[a-z]?-[a-z0-9-]+\.(js|css|html)$/, f);
  assert.equal(fs.readdirSync(path.join(RADICE, 'src')).filter(f => f.endsWith('.html')).length, 1);
});

test('l\'app si presenta da sola: nei testi non si parla di chi o che cosa ha scritto il codice', () => {
  // Dentro l'app l'assistente si chiama solo "assistente". I nomi dei servizi a cui l'assistente si collegherà potranno comparire
  // soltanto nei file del modulo dell'assistente (intervalli 38, 46, 68 e docs/assistente.md), come indirizzi e nomi di servizio.
  const parole = new RegExp('\\b(' + ['clau' + 'de', 'anthro' + 'pic', 'open' + 'ai', 'chat' + 'gpt', 'copi' + 'lot', 'gemi' + 'ni'].join('|') + ')\\b|intelligenza artificiale|generat[oa] (da|con) un', 'i');
  const delModulo = f => /^src\/(38|46|68)-|^docs\/(moduli\/)?assistente\.md$|^prove\/assistente/.test(f.replaceAll(path.sep, '/'));
  const trovati = [...SORGENTE, ...PROVE, ...RISULTATO, 'versione.json'].filter(f => !delModulo(f) && f !== 'index.html' && !f.endsWith('regole.test.mjs')).flatMap(righe).filter(r => parole.test(r.riga.replace(/CLAUDE\.md/g, '').replace(/connect-src [^;]*https:\/\/api\.anthropic\.com/g, ''))).map(r => r.dove);
  assert.deepEqual(trovati, []);
});

test('licenza: il file LICENSE c\'è ed è la GPL versione 3, dichiarata nel LEGGIMI', () => {
  const licenza = leggi('LICENSE');
  assert.match(licenza, /GNU GENERAL PUBLIC LICENSE\s+Version 3, 29 June 2007/);
  assert.ok(licenza.length > 30000, 'il testo è intero');
  assert.match(leggi('LEGGIMI.md'), /GPL-3\.0/);
});

test('il comando di tutte le prove passa ogni larghezza della dotazione comune', () => {
  const larghezze = testo => [...testo.matchAll(/\d+/g)].map(m => m[0]);
  const misure = [...leggi('prove/banco.mjs').match(/const MISURE = (\[\[.*?\]\]);/)[1].matchAll(/\[(\d+),/g)].map(m => m[1]);
  assert.deepEqual(larghezze(leggi('prove/tutte.mjs').match(/LARGHEZZE = \[([^\]]+)\]/)[1]).sort(), misure.sort());
});

test('marchio: disegnato in un punto solo, icone e varianti rifatte da lì', async () => {
  const { DISEGNI } = await import('../strumenti/marchio.mjs'), M = JSON.parse(leggi('marchio.json')), stile = leggi('src/10-stile.css');
  for (const [f, testo] of Object.entries(DISEGNI)) assert.equal(leggi(f), testo, f + ': rifallo con node strumenti/marchio.mjs');
  for (const d of [...Object.values(M.pieno), ...Object.values(M.tratti).map(t => t.d)]) assert.ok(leggi('index.html').includes(`d="${d}"`), 'nella pagina: ' + d);
  for (const [tema, blocco] of [['chiaro', stile.slice(stile.indexOf(':root {'))], ['scuro', stile.slice(stile.indexOf(':root[data-tema="scuro"] {'))]])
    assert.deepEqual(['testo', 'marchio'].map(r => blocco.match(new RegExp(`--${r}: (#\\w+);`))[1]), [M.colori[tema].elle, M.colori[tema].quarto], tema);
  for (const [f, lato] of [['icona-192', 192], ['icona-512', 512], ['icona-maschera-512', 512]]) {
    const b = fs.readFileSync(path.join(RADICE, 'icone', f + '.png'));
    assert.deepEqual([b.readUInt32BE(16), b.readUInt32BE(20)], [lato, lato], f);
  }
});
