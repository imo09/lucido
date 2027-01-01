// Prove del motore da terminale e del pacchetto della skill (contratti, H8). Il programma si prova come lo usa una chat: un processo a parte,
// da un'altra cartella, con i file scritti davvero.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { inflateSync } from 'node:zlib';
import { RADICE, CONF, leggi, banchetto } from './carica.mjs';
import { motore } from '../motore/carica.mjs';

const cartella = fs.mkdtempSync(path.join(os.tmpdir(), 'lucido-terminale-'));
test.after(() => fs.rmSync(cartella, { recursive: true, force: true }));
const lucido = (...argomenti) => { const r = spawnSync(process.execPath, [path.join(RADICE, 'motore', 'lucido.mjs'), ...argomenti], { cwd: cartella, encoding: 'utf8' }); assert.equal(r.stderr, '', argomenti.join(' ')); return { codice: r.status, testo: r.stdout }; };
const elenco = (nome, voci) => { const f = path.join(cartella, nome); fs.writeFileSync(f, typeof voci === 'string' ? voci : JSON.stringify(voci)); return f; };
const punti = png => {   // largo, alto e i punti di un PNG a colori senza filtri
  assert.equal(png.subarray(1, 4).toString(), 'PNG');
  const largo = png.readUInt32BE(16), alto = png.readUInt32BE(20), pezzi = [];
  for (let i = 8; i < png.length;) { const n = png.readUInt32BE(i); if (png.toString('latin1', i + 4, i + 8) === 'IDAT') pezzi.push(png.subarray(i + 8, i + 8 + n)); i += n + 12; }
  const d = inflateSync(Buffer.concat(pezzi));
  assert.equal(d.length, (largo * 3 + 1) * alto);
  return { largo, alto, in: (x, y) => [...d.subarray(y * (largo * 3 + 1) + 1 + x * 3).subarray(0, 3)] };
};

test('istruzioni: un indice breve con ogni comando ammesso, i lucidi, le categorie e tutti i verbi', () => {
  const { codice, testo } = lucido(), m = motore(), ammessi = m('motAmmessi')();
  assert.equal(codice, 0);
  assert.equal(lucido('istruzioni').testo, testo);
  for (const def of ammessi) assert.ok(testo.includes('\n- ' + def.nome + ': '), def.nome);
  for (const fuori of ['annulla', 'zoom', 'esporta', 'elenco', 'tavola']) assert.equal(testo.includes('\n- ' + fuori + ': '), false, fuori);
  for (const v of ['comandi', 'libreria', 'regole', 'disegna', 'leggi']) assert.match(testo, new RegExp('`node .*lucido\\.mjs ' + v + ' '), v);
  assert.ok(testo.includes('MURI-TRAMEZZI') && testo.includes('arredi (') && testo.includes('"$perimetro.0"'));
  assert.equal(/undefined|\{\{|\u2014|\u00b7/.test(testo), false);
  assert.ok(testo.includes('--vista pianta|prospetto|fianco|sezione'), 'i filtri dicono i valori ammessi');
  assert.ok(testo.length < 16000, 'si legge in un colpo: ' + testo.length);
});

test('comandi: tutti gli argomenti, e chi non c\'è è detto', () => {
  const m = motore();
  for (const def of m('motAmmessi')()) { const { testo } = m('motComandi')([def.nome]); for (const k of Object.keys(def.parametri)) assert.ok(testo.includes('\n- ' + k + ' ('), def.nome + '.' + k); assert.equal(/undefined/.test(testo), false, def.nome); }
  const { codice, testo } = lucido('comandi', 'muro', 'PO', 'zoom', 'boh');
  assert.equal(codice, 1);
  assert.ok(testo.includes('### muro') && testo.includes('### porta') && /non si usano: zoom, boh/.test(testo));
});

test('libreria e regole: si cercano a parole e con i filtri, con fonte e limite', () => {
  const letti = lucido('libreria', 'letto', 'matrimoniale', '--categoria', 'arredi');
  assert.match(letti.testo, /- LETTO-MATRIMONIALE, 1,60 x 2,00: /);
  assert.match(lucido('libreria', '--categoria=nodi', '--quante', '3').testo, /\nAltre \d+: /);
  assert.match(lucido('regole', 'cucina', '--quante', '2').testo, /^- .+ \[.+pag\. \d+/);
  assert.match(letti.testo, /2,00, da parete \[arredi/);
  // le parole in un altro ordine, o con un'altra desinenza: si vedono le voci più vicine
  assert.match(lucido('regole', 'corridoio', 'larghezza').testo, /^Nessuna voce ha tutte queste parole\. Con una parte:\n- Larghezza dei corridoi/);
  assert.match(lucido('libreria', 'zzz').testo, /^Nessuna voce: prova/);
  const male = lucido('libreria', '--colore', 'rosso');
  assert.deepEqual([male.codice, /--colore non c'è\. Ci sono: --categoria/.test(male.testo)], [1, true]);
  assert.match(lucido('libreria', '--categoria', 'boh').testo, /^Errore: /);
});

test('disegna: dall\'esempio nascono .lucido, DWG, DXF, SVG e anteprima; poi si rileggono', () => {
  const m = motore(), f = elenco('casa.json', JSON.stringify(m('ELC_ESEMPIO'))), r = lucido('disegna', f, '--nome', 'Casa "uno"', '--cartella', 'uscita', '--formati', 'lucido,dwg,dxf,svg,png', '--scala', '50');
  assert.equal(r.codice, 0, r.testo);
  assert.match(r.testo, /1:50, 7 oggetti/);
  assert.match(r.testo, /netta 18,36 m²:\n- Vano 1: 18,36 m²/);
  const di = e => fs.readFileSync(path.join(cartella, 'uscita', 'Casa -uno-.' + e)), doc = JSON.parse(di('lucido'));
  assert.deepEqual([doc.formato, doc.nome, doc.scala, doc.oggetti.length], ['lucido', 'Casa "uno"', 50, 7]);
  assert.equal(banchetto().m('docControlla')(doc).oggetti.length, 7, 'l\'app lo apre');
  assert.equal(di('dwg').subarray(0, 6).toString('latin1'), 'AC1015');
  assert.match(di('svg').toString(), /^<svg /);
  const foto = punti(di('png')), fondo = foto.in(2, 2);
  assert.ok(foto.largo === 1800 && foto.alto > 800 && fondo.every(v => v > 240));
  const letto = lucido('leggi', path.join('uscita', 'Casa -uno-.dwg'), '--formati', 'png', '--cartella', 'riletto');
  assert.equal(letto.codice, 0, letto.testo);
  assert.ok(/linea su MURI/.test(letto.testo) && fs.existsSync(path.join(cartella, 'riletto', 'Casa -uno-.png')));
  // su un disegno che c'è già: gli oggetti di prima restano
  const altro = lucido('disegna', elenco('piu.json', [{ comando: 'cerchio', argomenti: { centro: [3, 2], raggio: 1 } }]), '--su', path.join('uscita', 'Casa -uno-.lucido'), '--nome', 'Due', '--formati', 'lucido');
  assert.match(altro.testo, /8 oggetti/);
});

test('disegna: con un errore non scrive nulla, li dice tutti ed esce con 1', () => {
  const f = elenco('male.json', [{ nome: 'm', comando: 'muro', argomenti: { punti: [[0, 0], [4, 0]] } }, { comando: 'volta' }, { comando: 'porta', argomenti: { muro: '$x.0', distanza: 1 } }]), r = lucido('disegna', f, '--cartella', 'niente');
  assert.equal(r.codice, 1);
  assert.ok(/ha 2 errori su 3 comandi/.test(r.testo) && /\n2\. volta/.test(r.testo) && /\n3\. porta/.test(r.testo));
  assert.equal(fs.existsSync(path.join(cartella, 'niente')), false);
  for (const [argomenti, detto] of [[['disegna'], /Serve il file/], [['disegna', f, '--scala', 'x'], /scala è un numero/], [['leggi', 'manca.dwg'], /non c'è: manca\.dwg/], [['vola'], /verbo "vola" non c'è/], [['disegna', f, '--nome'], /manca il valore/]]) { const e = lucido(...argomenti); assert.deepEqual([e.codice, detto.test(e.testo)], [1, true], e.testo); }
  const g = elenco('buono.json', motore()('ELC_ESEMPIO'));
  assert.match(lucido('disegna', g, '--formati', 'lucido,psd').testo, /Formato sconosciuto: psd/);
});

test('anteprima: muri, campiture, scritte e colori stanno al loro posto', async () => {
  const { immaginePng } = await import('../motore/immagine.mjs'), m = motore(), lavoro = m('lavoroNuovo')(m('docNuovo')('Foto')), fai = (n, a) => { const r = m('comandoEsegui')(lavoro, n, a); assert.ok(r.ok, r.errore); };
  fai('rettangolo', { da: [0, 0], a: [10, 10] });
  fai('tratteggio', { punti: [[2, 2], [8, 2], [8, 8], [2, 8]], motivo: 'pieno' });
  fai('testo', { pos: [1, 9], testo: 'Àè 12,50 m²' });
  const foto = punti(immaginePng(m, lavoro.doc, { largo: 530, colori: () => '#102030' })), a = (x, y) => foto.in(Math.round((x + 0.3) * 50), Math.round((10.3 - y) * 50));
  assert.ok(Math.abs(foto.largo - 530) <= 1 && Math.abs(foto.alto - 530) <= 1);
  assert.deepEqual([a(5, 5), a(1, 5), a(5, 0)], [[16, 32, 48], [255, 255, 255], [16, 32, 48]]);
  let scuri = 0;
  for (let x = 1; x < 3; x += 0.02) for (let y = 9; y < 9.2; y += 0.02) if (a(x, y)[0] < 128) scuri++;
  assert.ok(scuri > 20, 'la scritta c\'è: ' + scuri);
});

test('skill: un file solo, breve, che non nomina versioni né comandi; il pacchetto è quello di adesso', () => {
  const testo = leggi('skill/SKILL.md'), zip = fs.readFileSync(path.join(RADICE, 'skill', CONF.nome + '-skill.zip'));
  assert.deepEqual(fs.readdirSync(path.join(RADICE, 'skill')).sort(), ['SKILL.md', CONF.nome + '-skill.zip'], 'nella cartella non c\'è altro');
  assert.ok(testo.length < 4000, 'resta breve: ' + testo.length);
  assert.ok(testo.includes('https://github.com/imo09/lucido.git') && testo.includes('motore/lucido.mjs'));
  for (const def of motore()('motAmmessi')()) assert.equal(testo.includes('`' + def.nome + '`'), false, 'i comandi li spiega il motore: ' + def.nome);
  // il pacchetto: lucido/SKILL.md, tale e quale
  const dati = Buffer.from(testo), nome = CONF.nome + '/SKILL.md', n = zip.readUInt16LE(26);
  assert.equal(zip.toString('utf8', 30, 30 + n), nome);
  assert.ok(zip.subarray(30 + n, 30 + n + dati.length).equals(dati), 'rifai la build: node build.mjs');
  assert.equal(zip.readUInt32LE(zip.length - 6), 30 + n + dati.length, 'l\'indice comincia dove dice');
});
