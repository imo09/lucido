#!/usr/bin/env node
// Il motore di lucido da terminale (contratti, H8): da un elenco di comandi a un disegno, senza browser.
//   node motore/lucido.mjs                       come si prepara un disegno, e l'indice dei comandi
//   node motore/lucido.mjs <verbo> ...           i verbi sono in VERBI, qui sotto
// Esce con 0 se è andato tutto bene, con 1 se c'è qualcosa da correggere. I testi vanno sull'uscita normale: li legge chi ha dato il comando.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { RADICE, CONF, leggi, motore } from './carica.mjs';
import { immaginePng } from './immagine.mjs';

const m = motore(), QUI = 'node ' + (path.relative(process.cwd(), import.meta.filename) || 'lucido.mjs');
const sbaglio = testo => Object.assign(new Error(testo), { utente: true });

// ---------- convertitori ----------
// il DWG passa da LibreDWG, la stessa libreria dell'app, qui usata da node
let moduloDwg = null;
m('dwgUsa')(async (fai, dati) => {
  const require = createRequire(import.meta.url), cartella = path.join(RADICE, 'lib', 'libredwg');
  moduloDwg = moduloDwg || await require(path.join(cartella, 'libredwg.js'))({ print() {}, printErr() {} });
  return require(path.join(cartella, 'dwg-lavoratore.js')).dwgConverti(moduloDwg, fai, dati);
});

// gli inchiostri del tema chiaro, letti da dove stanno (10-stile.css): l'anteprima ha i colori del foglio
const tema = leggi('src/10-stile.css').split(':root {')[1].split('}')[0], ruolo = nome => (tema.match(new RegExp('--' + nome + ':\\s*(#\\w{6})')) || [])[1];
const colori = n => /^#/.test(n) ? n : ruolo('ink-' + n) || ruolo('ink-nero'), fondo = ruolo('tavolo');

// ---------- file ----------
const FORMATI = ['lucido', 'dwg', 'dxf', 'svg', 'png', 'ifc'];
const avviso = testo => console.log('Attenzione: ' + testo);
async function apri(file) {
  if (!fs.existsSync(file)) throw sbaglio('Il file non c\'è: ' + file);
  const c = m('convertitoreDi')(file), b = fs.readFileSync(file);
  const { doc, avvisi } = await m('formatoLeggi')(path.basename(file), c && c.binario ? b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) : b.toString('utf8'));
  return { doc, avvisi };
}
// scrivi(doc, opzioni) -> i file scritti. formati: un elenco fra FORMATI, separati da virgole
async function scrivi(doc, { cartella = '.', formati = 'lucido,dwg,png' }) {
  const voluti = formati.split(',').map(f => f.trim().toLowerCase()).filter(Boolean), strano = voluti.find(f => !FORMATI.includes(f));
  if (strano) throw sbaglio(`Formato sconosciuto: ${strano}. Ci sono: ${FORMATI.join(', ')}`);
  fs.mkdirSync(cartella, { recursive: true });
  const base = doc.nome.replace(/[\\/:*?"<>|]/g, '-').trim() || 'disegno', fatti = [], metti = (nome, dati) => { const f = path.join(cartella, nome); fs.writeFileSync(f, dati); fatti.push(f); return f; };
  for (const f of voluti.filter(f => !['svg', 'png'].includes(f))) metti(base + '.' + f, (await m('formatoScrivi')(f, doc)).contenuto);
  if (voluti.includes('svg')) metti(base + '.svg', m('espSvg')(doc, { largoPx: 1800, colori, fondo }).svg);
  if (voluti.includes('png')) metti(base + '.png', immaginePng(m, doc, { colori, fondo }));
  return fatti;
}
// descrivi(doc) -> ciò che c'è nel disegno, a parole: serve a controllare senza guardare
function descrivi(doc) {
  const misura = m('misura'), r = m('docIngombro')(doc), tipi = new Map(), lucidi = new Map(doc.lucidi.map(l => [l.id, l.nome]));
  for (const o of doc.oggetti) { const k = o.tipo + ' su ' + lucidi.get(o.lucido); tipi.set(k, (tipi.get(k) || 0) + 1); }
  const vani = m('comandoEsegui')(m('lavoroNuovo')(doc), 'vani', {}), prova = m('ctlProva')(doc), righe = prova.esiti.slice(0, 30).map(e => '- ' + e.esito + ': ' + m('ctlTesto')(e));
  return [`Disegno "${doc.nome}", 1:${doc.scala}, ${m('docRiassunto')(doc)}`, ...(m('rqEVuoto')(r) ? [] : [`Ingombro: ${misura(r.x2 - r.x1)} x ${misura(r.y2 - r.y1)} m, da ${misura(r.x1)}; ${misura(r.y1)}`]),
    ...(tipi.size ? ['Oggetti: ' + [...tipi].map(([k, n]) => n + ' ' + k).join(', ')] : []), ...(vani.ok && vani.esito.vani.length ? ['Vani, superficie netta ' + misura(vani.esito.totale) + ' m²:', ...vani.esito.vani.map(v => '- ' + m('edilVanoTesto')(v) + ', centro ' + m('coppia')(v.centro))] : ['Vani: nessuno chiuso dai muri']), ...(m('mdlPiani')(doc).length ? ['Edificio: ' + m('comandoEsegui')(m('lavoroNuovo')(doc), 'edificio', {}).messaggio] : []),
    ...(prova.controllate ? ['Controlli: ' + m('ctlRiassunto')(prova) + (righe.length ? ':' : '.'), ...righe, ...(prova.esiti.length > 30 ? ['- altri ' + (prova.esiti.length - 30)] : []), ...prova.avvisi.map(a => 'Nota: ' + a)] : [])].join('\n');
}

// ---------- verbi ----------
// VERBI.nome = { uso, passo, opzioni, fai(parole, opzioni) }. Un blocco nuovo aggiunge il suo qui: compare da solo nelle istruzioni, e la skill non cambia.
//   filtri    le altre opzioni, con i valori ammessi; nota: una frase in più, nell'elenco dei verbi
//   passo     la riga di "Come si procede"; chi non ce l'ha si presenta solo con l'uso
//   fai       può dare false: qualcosa è da correggere
const consulta = (parole, { quante = '40', ...filtri }, comando, elenco, mostra, vuoto) => {
  const cerca = parole.join(' '), n = Math.max(1, Number(quante) || 40), chiedi = piu => {
    const r = m('comandoEsegui')(m('lavoroNuovo')(m('docNuovo')('Ricerca')), comando, { ...piu, ...filtri });
    if (!r.ok) throw sbaglio(r.errore);
    return r.esito[elenco];
  };
  const trovate = chiedi(cerca ? { cerca } : {});
  if (trovate.length) return console.log(mostra(trovate, n));
  const vicine = cerca ? m('motVicine')(chiedi({}).map(v => ({ parole: v.testo, ...v })), cerca) : [];
  console.log(vicine.length ? 'Nessuna voce ha tutte queste parole. Con una parte:\n' + mostra(vicine, Math.min(n, 12)) : vuoto);
};
const FILTRI = Object.keys(m('LIB_FILTRI')).filter(k => k !== 'cerca');
// i filtri con i valori ammessi, letti dal comando: "--vista pianta|prospetto|fianco|sezione"
const filtriDetti = (comando, quali) => quali.map(k => { const p = m('comandoTrova')(comando).parametri[k]; return '--' + k + ' ' + (p.tipo === 'scelta' ? p.valori.join('|') : p.descrizione.replace(/^Solo /, '').replace(/: .*$/s, '')); }).join('; ');
// disegna([file], opzioni): un elenco di comandi, o la descrizione di un edificio, diventa un disegno. Con anche un solo errore non si scrive nulla
async function disegna([file], o) {
  if (!file || !fs.existsSync(file)) throw sbaglio('Serve il file con l\'elenco di comandi, o con la descrizione dell\'edificio' + (file ? ': non c\'è ' + file : ''));
  const testo = fs.readFileSync(file, 'utf8'), da = o.su ? await apri(o.su) : { doc: m('docNuovo')('Disegno'), avvisi: [] }, { doc } = da, { edificio } = m('elcLeggi')(testo);
  const scala = o.scala !== undefined ? Number(o.scala) : edificio && edificio.scalaDisegno !== undefined ? Number(edificio.scalaDisegno) : doc.scala;
  if (!(scala > 0)) throw sbaglio('La scala è un numero: 100 vuol dire 1:100');
  doc.nome = String(o.nome || (edificio && edificio.nome) || (o.su ? doc.nome : path.basename(file).replace(/\.[^.]+$/, ''))).trim(); doc.scala = scala;
  da.avvisi.forEach(avviso);
  const prova = m('elcControlla')(doc, testo);
  if (prova.errori.length) { console.log(m('elcErrori')(prova.errori, prova.totale)); return false; }
  prova.note.forEach(n => console.log('Nota: ' + n));
  const fatto = m('docControlla')(JSON.parse(JSON.stringify(prova.doc)));
  console.log(descrivi(fatto) + '\n\nFile scritti:\n' + (await scrivi(fatto, o)).map(f => '- ' + f).join('\n'));
}
const VERBI = {
  istruzioni: { uso: 'istruzioni', opzioni: [], fai: () => console.log(m('motIndice')(m('docNuovo')('Disegno'), Object.values(VERBI).filter(v => v.passo).map(v => v.passo + ' `' + QUI + ' ' + v.uso + '`')) + '\n## Tutti i verbi\n\n' + Object.values(VERBI).map(v => '- ' + v.uso + (v.filtri ? '. Filtri: ' + v.filtri() : v.nota ? '. ' + v.nota : '')).join('\n') + '\n') },
  comandi: { uso: 'comandi muro porta finestra', opzioni: [], passo: 'Leggi gli argomenti dei comandi che pensi di usare, tutti insieme:', fai: nomi => {
    if (!nomi.length) throw sbaglio('Scrivi i nomi dei comandi, oppure "tutti"');
    const { testo, mancano } = m('motComandi')(nomi);
    if (testo) console.log(testo);
    if (mancano.length) throw sbaglio('Comandi che non esistono, o che in un elenco non si usano: ' + mancano.join(', '));
  } },
  libreria: { uso: 'libreria letto matrimoniale [--categoria arredi] [--quante 40]', filtri: () => filtriDetti('libreria', FILTRI), opzioni: ['categoria', ...FILTRI, 'quante'], passo: 'Cerca in libreria arredi, sanitari, simboli, stratigrafie e nodi, per avere il nome giusto:',
    fai: (parole, o) => consulta(parole, o, 'libreria', 'blocchi', (voci, n) => m('motVoci')(voci, n), 'Nessuna voce: prova con una parola sola, o con una categoria sola.') },
  regole: { uso: 'regole cucina [--tema corridoi] [--quante 40]', filtri: () => filtriDetti('regole', ['fonte', 'stato']), opzioni: ['tema', 'fonte', 'stato', 'quante'], passo: 'Cerca le misure e le regole di buona pratica per i locali che disegni:',
    fai: (parole, o) => consulta(parole, o, 'regole', 'regole', (regole, n) => regole.slice(0, n).map(r => `- ${r.titolo}: ${r.testo} [${r.tema}; ${r.fonte}${r.stato ? '; ' + r.stato.toLowerCase() : ''}]`).join('\n') + (regole.length > n ? `\nAltre ${regole.length - n}.` : ''), 'Nessuna regola con queste parole. Temi: ' + m('LIB_TEMI').join(', ')) },
  disegna: { uso: 'disegna elenco.json --nome "Pianta" --cartella uscita [--scala 100] [--formati lucido,dwg,dxf,svg,png] [--su esistente.lucido]', opzioni: ['nome', 'cartella', 'scala', 'formati', 'su'],
    nota: '--su aggiunge l\'elenco a un disegno che c\'è già: gli oggetti di prima restano e non si possono indicare. Per correggere un disegno tuo, cambia l\'elenco e rifallo da capo',
    passo: 'Scrivi l\'elenco in un file, poi fanne il disegno. Se ci sono errori correggili tutti e ripeti; poi guarda l\'anteprima PNG e correggi ciò che non va, prima di consegnare DWG e file .lucido:', fai: disegna },
  edificio: { uso: 'edificio descrizione.json --cartella uscita [--formati lucido,dwg,dxf,svg,png,ifc]', opzioni: ['nome', 'cartella', 'scala', 'formati'],
    nota: 'senza file spiega come si scrive la descrizione, con un esempio',
    passo: 'Per un edificio intero, con i suoi piani, scrivi una descrizione al posto dell\'elenco: è più breve. Chiedi prima la forma con `' + QUI + ' edificio`, poi:', fai: (parole, o) => parole.length ? disegna(parole, o) : console.log(m('motEdificio')()) },
  leggi: { uso: 'leggi pianta.dwg [--cartella uscita] [--formati png]', opzioni: ['cartella', 'formati'], passo: 'Se ti danno un file .lucido, .dwg o .dxf, leggilo così; --formati lo converte o ne fa un\'anteprima:', fai: async ([file], o) => {
    if (!file) throw sbaglio('Serve il file da leggere');
    const { doc, avvisi } = await apri(file);
    avvisi.forEach(avviso);
    console.log(descrivi(doc));
    if (o.formati) console.log('\nFile scritti:\n' + (await scrivi(doc, o)).map(f => '- ' + f).join('\n'));
  } }
};

// ---------- partenza ----------
// argomenti: parole e opzioni, nella forma --nome valore oppure --nome=valore
function argomenti(pezzi, ammesse) {
  const parole = [], opzioni = {};
  for (let i = 0; i < pezzi.length; i++) {
    const r = /^--([a-z]+)(?:=(.*))?$/s.exec(pezzi[i]);
    if (!r) { parole.push(pezzi[i]); continue; }
    if (!ammesse.includes(r[1])) throw sbaglio(`L'opzione --${r[1]} non c'è` + (ammesse.length ? '. Ci sono: --' + ammesse.join(', --') : ''));
    const valore = r[2] ?? pezzi[++i];
    if (valore === undefined) throw sbaglio(`A --${r[1]} manca il valore`);
    opzioni[r[1]] = valore;
  }
  return { parole, opzioni };
}
try {
  const [nome = 'istruzioni', ...resto] = process.argv.slice(2), verbo = Object.hasOwn(VERBI, nome) && VERBI[nome];
  if (nome === '--versione') console.log(CONF.nome + ' ' + CONF.versione);
  else if (!verbo) throw sbaglio(`Il verbo "${nome}" non c'è. Ci sono: ${Object.keys(VERBI).join(', ')}`);
  else { const { parole, opzioni } = argomenti(resto, verbo.opzioni); if (await verbo.fai(parole, opzioni) === false) process.exitCode = 1; }
} catch (e) {
  if (!e.utente) throw e;
  console.log('Errore: ' + e.message); process.exitCode = 1;
}
