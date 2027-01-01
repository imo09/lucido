// Prove del MODELLO DELL'EDIFICIO senza browser: piani e zone, altezze e da dove vengono, solai con fori, tetti, travi, vani, descrizione, formati.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { banchetto, semplice } from './carica.mjs';

const vicino = (a, b, detto) => assert.ok(Math.abs(a - b) < 1e-6, `${detto || ''} ${a} invece di ${b}`);
const uguale = (a, b, detto) => assert.deepEqual(semplice(a), b, detto);
function cantiere() {
  const b = banchetto({ TextDecoder, TextEncoder }), fai = (nome, argomenti) => { const e = b.esegui(nome, argomenti); assert.equal(e.ok, true, nome + ': ' + e.errore); return e; };
  return { ...b, fai, tipi: t => b.doc.oggetti.filter(o => o.tipo === t), piani: () => semplice(b.m('mdlPiani')(b.doc)) };
}
const mezzo = o => [0, 1].map(i => o.pos[i] + [Math.cos, Math.sin][i](o.angolo * Math.PI / 180) * o.larghezza / 2);   // il centro di un'apertura
const casa = (x = 0) => { const b = cantiere(); b.fai('muro', { punti: [[x, 0], [x + 8, 0], [x + 8, 6], [x, 6]], chiudi: true, spessore: 0.3, filo: 'destra' }); return b; };

test('piani: il primo prende tutto il disegno, il secondo vuole una zona e la dà anche al primo', () => {
  const b = casa();
  assert.match(b.esegui('edificio').messaggio, /^PT Piano terra, quota 0,00, alto 2,70 m, 1 vano, 39,96 m²\. Il disegno non ha piani/);
  b.fai('piano', { altezza: 3 });
  uguale(b.piani().map(({ id, ...p }) => p), [{ codice: 'PT', titolo: 'Piano terra', quota: 0, altezza: 3, origine: [0, 0] }]);
  assert.match(b.esegui('piano', {}).errore, /serve la zona/);
  assert.match(b.esegui('piano', { zona: [[5, 0], [20, 8]] }).errore, /La zona nuova tocca PT Piano terra/);
  b.fai('piano', { zona: [[20, 8], [10, -2]], origine: [12, 0] });
  uguale(b.piani().map(p => [p.codice, p.quota, p.altezza, p.zona, p.origine]), [['PT', 0, 3, [-2, -2, 10, 8], [0, 0]], ['P1', 3.3, 2.7, [10, -2, 20, 8], [12, 0]]]);
  // un interrato va sotto; i codici non si ripetono; le zone non si sovrappongono
  b.fai('piano', { quota: -3, zona: [[30, 0], [40, 8]] });
  uguale(b.piani().map(p => p.codice), ['S1', 'PT', 'P1']);
  assert.match(b.esegui('piano', { codice: 'pt', zona: [[50, 0], [60, 8]] }).errore, /già di un altro piano/);
  assert.match(b.esegui('piano', { zona: [[35, 0], [60, 8]] }).errore, /si sovrappongono/);
  b.fai('piano', { azione: 'modifica', piano: 'piano primo', quota: 3.4, titolo: 'Sottotetto' });
  assert.equal(b.m('mdlCerca')(b.doc, 'P1').titolo, 'Sottotetto');
  assert.match(b.esegui('piano', { azione: 'modifica', piano: 'P9', quota: 3 }).errore, /Il piano P9 non c'è\. Ci sono: S1 Interrato, PT Piano terra, P1 Sottotetto/);
  const quanti = b.doc.oggetti.length;
  b.fai('piano', { azione: 'elimina', piano: 'S1' });
  assert.deepEqual([b.piani().length, b.doc.oggetti.length], [2, quanti]);
  b.lavoro.registro.annulla(); assert.equal(b.piani().length, 3);
});

test('piani: la copia rifà la pianta a destra, un livello più su, con la struttura o con tutto', () => {
  const b = casa();
  b.fai('porta', { punto: [3, 0] }); b.fai('etichettavani', {}); b.fai('inserisci', { blocco: 'SEDIA', punto: [4, 3] });
  b.fai('piano', { altezza: 3 }); b.fai('piano', { azione: 'copia' });
  const q = b.m('mdlQuadro')(b.doc);
  uguale(q.piani.map(x => x.oggetti.map(o => o.tipo).sort()), [['inserimento', 'muro', 'muro', 'muro', 'muro', 'porta', 'vano'], ['muro', 'muro', 'muro', 'muro', 'porta', 'vano']]);
  const [pt, p1] = b.piani(), primo = x => q.piani[x].oggetti.find(o => o.tipo === 'porta').pos;
  uguale([p1.quota, p1.altezza], [3.3, 3]);
  // tolta l'origine, i due piani coincidono
  for (const i of [0, 1]) vicino(primo(0)[i] - pt.origine[i], primo(1)[i] - p1.origine[i]);
  b.fai('piano', { azione: 'copia', piano: 'PT', tutto: true });
  assert.equal(b.m('mdlQuadro')(b.doc).piani[2].oggetti.length, 7);
});

test('a chi appartiene un oggetto: la zona in cui cade; ciò che resta fuori si dice; un disegno con piani rotti si apre', () => {
  const b = casa(), { m } = b;
  b.fai('piano', { zona: [[-1, -1], [9, 7]] });
  b.fai('muro', { punti: [[20, 0], [24, 0]] }); b.fai('linea', { punti: [[20, 2], [24, 2]] });
  const q = m('mdlQuadro')(b.doc);
  assert.equal(q.fuori.length, 1, 'il muro, non la linea');
  assert.ok(m('mdlAvvisi')(b.doc).some(t => /^1 elemento fuori dalle zone/.test(t)));
  const d = JSON.parse(JSON.stringify(b.doc)); d.piani.push({ id: 'x' }, 7, { ...d.piani[0], id: 'p999' });
  const letto = m('docControlla')(d); assert.equal(letto.piani.length, 1); assert.ok(letto.prossimo > Number(letto.piani[0].id.slice(1)));
});

test('altezze: il muro arriva al soffitto, l\'apertura senza misure prende quella comune e lo si dice, la tipologia vale prima', () => {
  const b = casa(), { m } = b;
  b.fai('piano', { altezza: 3 }); b.fai('porta', { punto: [2, 0] }); b.fai('finestra', { punto: [5, 0], altezza: 1.2, davanzale: 1 }); b.fai('finestra', { punto: [5, 6] }); b.fai('aprimuro', { punto: [8, 3] });
  const p = m('mdlPiani')(b.doc)[0], alto = o => semplice(m('mdlAlzato')(b.doc, o, p)), [f1, f2] = b.tipi('finestra'), [porta, vano] = b.tipi('porta');
  uguale(alto(b.tipi('muro')[0]), { da: 0, a: 3, presunte: [] });
  uguale(alto(porta), { da: 0, a: 2.1, presunte: ['altezza'] }); uguale(alto(vano), { da: 0, a: 3, presunte: [] });
  uguale(alto(f1), { da: 1, a: 2.2, presunte: [] }); uguale(alto(f2), { da: 0.9, a: 2.3, presunte: ['davanzale', 'altezza'] });
  assert.match(m('mdlAvvisi')(b.doc).join(), /^1 porta e 1 finestra senza altezza: valgono misure comuni, da confermare/);
  // chi ha una fonte la dice con la pagina; le altre no
  uguale(m('MDL_TIPICHE').porta.altezza, [2.1, ['neufert', 113]]); assert.equal(m('MDL_TIPICHE').finestra.altezza.length, 1);
});

test('solaio: dal contorno esterno dei muri, con i fori e la stratigrafia', () => {
  const b = casa(), { m } = b;
  assert.match(b.fai('solaio', { punto: [4, 3] }).messaggio, /^Solaio di 48,00 m², spesso 0,30 m$/);
  const s = b.tipi('solaio')[0];
  assert.equal(b.doc.oggetti[0].id, s.id, 'sta sotto ai muri'); assert.equal(m('docLucido')(b.doc, s.lucido).nome, 'SOLAI');
  b.fai('solaio', { azione: 'foro', solaio: s.id, punti: [[1, 1], [3, 1], [3, 4], [1, 4]] });
  vicino(m('mdlAreaSolaio')(b.tipi('solaio')[0]), 42);
  assert.match(b.esegui('solaio', { azione: 'foro', solaio: s.id, punti: [[7, 1], [9, 1], [9, 4]] }).errore, /esce dal solaio/);
  assert.match(b.esegui('solaio', { punto: [20, 20] }).errore, /Nessun giro di muri/);
  // una scala apre il suo foro, pozzo compreso
  b.fai('scalagradini', { punto: [5, 1.5], angolo: 90, forma: 'u', larghezza: 1, altezza: 3, svolta: 'dx' });
  b.fai('solaio', { azione: 'foro', solaio: s.id, scala: b.tipi('scala')[0].id });
  const foro = b.tipi('solaio')[0].fori[1].punti; assert.equal(foro.length, 4); assert.ok(m('mdlArea')(foro) > 2 * 3);
});

test('tetto: piano, padiglione, due falde, una falda; colmo giusto; i contorni rientranti si rifiutano', () => {
  const b = casa(), { m } = b, T = a => { b.fai('tetto', { punto: [4, 3], ...a }); const o = b.tipi('tetto').at(-1); return [o, m('mdlTetto')(o)]; };
  let [o, t] = T({ forma: 'falde', pendenza: 50 });
  assert.equal(t.falde.length, 4); vicino(t.alto, 1.5, 'mezza profondità per la pendenza');
  [o, t] = T({ forma: 'falde', pendenza: 50, timpani: 'corti', sporto: 0.5 });
  assert.equal(t.falde.length, 2); uguale(o.timpani.length, 2); vicino(t.falde.reduce((s, f) => s + m('mdlArea')(f.punti || f), 0), 9 * 7);
  [, t] = T({ forma: 'falde', pendenza: 10, timpani: 'est ovest nord' }); assert.equal(t.falde.length, 1); vicino(t.alto, 0.6);
  [o] = T({ parapetto: 1, muretto: 0.3 }); uguale([o.forma, o.parapetto, o.muretto], ['piano', 1, 0.3]);
  assert.match(b.esegui('tetto', { punto: [4, 3], forma: 'falde', timpani: 'boh' }).errore, /Vale nessuno, corti, lunghi/);
  assert.match(b.esegui('tetto', { punto: [4, 3], forma: 'falde', timpani: '1 2 3 4' }).errore, /almeno una falda/);
  assert.match(b.esegui('tetto', { punti: [[0, 0], [4, 0], [4, 2], [2, 2], [2, 4], [0, 4]] }).errore, /convesso/);
  assert.match(b.esegui('tetto', { punto: [4, 3], forma: 'falde', pendenza: 500 }).errore, /percento/);
});

test('trave, pilastro con altezza, tipologie di solaio e tetto', () => {
  const b = casa(), { m } = b;
  b.fai('trave', { da: [0, 3], a: [8, 3], altezza: 0.5 });
  uguale(m('mdlAlzato')(b.doc, b.tipi('trave')[0], { altezza: 3 }), { da: 2.5, a: 3, presunte: [] });
  assert.match(b.esegui('trave', { da: [0, 0], a: [0, 0] }).errore, /coincidono/);
  b.fai('pilastro', { punto: [4, 3], altezza: 2.2 }); assert.equal(m('mdlAlzato')(b.doc, b.tipi('pilastro')[0], { altezza: 3 }).a, 2.2);
  const nome = Object.keys(m('TPL_PRONTE')).find(k => m('tplPronta')(k).di === 'solaio'), pronta = m('tplPronta')(nome);
  b.fai('solaio', { punto: [1, 1], tipologia: nome });
  const s = b.tipi('solaio')[0]; vicino(s.spessore, m('tplSpessore')(pronta)); assert.ok(s.tipologia);
  const muro = Object.keys(m('TPL_PRONTE')).find(k => m('tplPronta')(k).di === 'muro');
  assert.match(b.esegui('solaio', { punto: [1, 1], tipologia: muro }).errore, /non è di/);
});

test('descrizione: la casa di esempio diventa due piani completi, pronti per il modello', () => {
  const b = cantiere(), { m } = b, r = m('elcControlla')(b.doc, JSON.stringify(m('MDL_ESEMPIO')));
  uguale(r.errori, []);
  const e = semplice(m('mdlRiassunto')(r.doc)), q = m('mdlQuadro')(r.doc);
  assert.deepEqual(e.piani.map(p => [p.codice, p.quota, p.superficie, p.vani.map(v => v.nome).sort()]), [['PT', 0, 66.8, ['Scala', 'Soggiorno', 'Studio']], ['P1', 3, 66.8, ['Bagno', 'Camera', 'Disimpegno']]]);
  assert.deepEqual([e.avvisi, q.fuori.length], [[], 0]);
  assert.equal(q.piani[1].oggetti.find(o => o.tipo === 'solaio').fori.length, 1, 'il foro della scala');
  const scala = q.piani[0].oggetti.find(o => o.tipo === 'scala'); vicino(scala.altezza, 3, 'da pavimento a pavimento');
  // le aperture: a sud la misura parte da ovest, a nord pure, ed è dallo spigolo esterno
  const pt = q.piani[0].oggetti, apre = (x, y) => pt.some(o => m('EDIL_APERTURE').includes(o.tipo) && Math.hypot(mezzo(o)[0] - x, mezzo(o)[1] - y) < 0.01);
  assert.ok(apre(2.9 + 1.2, 0.175), 'sud'); assert.ok(apre(2 + 0.7, 8 - 0.175), 'nord'); assert.ok(apre(10 - 0.175, 1 + 0.6), 'est'); assert.ok(apre(6, 1.4), 'il muro interno, dal suo primo punto scritto');
});

test('descrizione: pianta a L, lati per numero, tipologie, arredi, comandi; gli errori dicono il punto', () => {
  const b = cantiere(), { m } = b, L = [[0, 0], [10, 0], [10, 5], [6, 5], [6, 9], [0, 9]];
  const prova = d => m('elcControlla')(b.doc, JSON.stringify(d)), dove = d => semplice(prova(d).errori).map(e => e.dove + ': ' + e.testo);
  const buona = { pianta: L, piani: [{ aperture: [{ muro: 'lato 3', a: 1, larghezza: 1, altezza: 1.4, davanzale: 0.9 }], arredi: [{ blocco: 'SEDIA', a: [3, 3] }], comandi: [{ comando: 'quota', argomenti: { da: [0, 0], a: [10, 0], linea: [5, -1] } }] }, { come: 'PT' }] };
  const r = prova(buona); uguale(r.errori, []);
  const q = m('mdlQuadro')(r.doc), f = q.piani[0].oggetti.find(o => o.tipo === 'finestra'); vicino(mezzo(f)[0], 10 - 1.5); vicino(mezzo(f)[1], 5 - 0.175);
  // messa in un altro punto si sposta tutta, zone e origini comprese
  const la = m('elcControlla')(b.doc, JSON.stringify(buona), [100, 50]).doc; uguale(la.piani.map(x => [x.origine, x.zona[0], x.zona[1]]), semplice(r.doc.piani.map(x => [[x.origine[0] + 100, 50], x.zona[0] + 100, x.zona[1] + 50])));
  assert.equal(r.doc.oggetti.filter(o => o.tipo === 'quota').length, 2, 'anche il piano copiato ha la sua quota');
  // al contrario vale lo stesso: il lato 3 resta quello scritto
  const giro = prova({ pianta: L.slice().reverse(), piani: [{ aperture: [{ muro: 'lato 1', a: 1, larghezza: 1 }] }] }); uguale(giro.errori, []);
  const g = giro.doc.oggetti.find(o => o.tipo === 'finestra'); vicino(mezzo(g)[0], 1.5, 'dal primo punto scritto del lato'); vicino(mezzo(g)[1], 9 - 0.175);
  assert.match(dove({ ...buona, piani: [{ aperture: [{ muro: 'nord', a: 1 }] }] })[0], /^piani 1, aperture 1, muro: a nord guardano più lati: scrivi "lato 3" o "lato 5"/);
  assert.match(dove({ pianta: [10, 8], piani: [{ aperture: [{ muro: 'sud', a: 9, larghezza: 2 }] }] })[0], /^piani 1, aperture 1: da 9,00 a 11,00 m non sta nel muro/);
  assert.match(dove({ pianta: [10, 8], tetti: 1, piani: [{}] })[0], /^descrizione: "tetti" non si conosce\. Vanno: nome/);
  assert.match(dove({ pianta: [10, 8], piani: [{ vani: { Sala: [30, 30] } }] })[0], /^piani 1, vani, Sala: .*vano chiuso/);
  assert.match(dove({ piani: [{}] })[0], /^piani 1: manca la pianta/);
  assert.match(dove({ pianta: [10, 8], piani: [], scale: [] })[0], /serve almeno un piano/);
  assert.match(dove({ pianta: [10, 8], piani: [null, 3, { come: 5 }] }).join('\n'), /piani 1: deve essere un oggetto[^]*piani 3, come/);
  assert.match(m('elcErrori')(prova({ pianta: [10, 8], piani: [{ boh: 1 }] }).errori, 0), /La descrizione dell'edificio ha 1 errore/);
});

test('formati: piani e oggetti nuovi tornano uguali dal file dell\'app; in DXF restano i segni', async () => {
  const b = cantiere(), { m } = b, { doc } = m('elcControlla')(b.doc, JSON.stringify(m('MDL_ESEMPIO')));
  const scritto = (await m('formatoScrivi')('lucido', doc)).contenuto, letto = (await m('formatoLeggi')('a.lucido', scritto)).doc;
  assert.deepEqual(semplice([letto.piani, letto.oggetti]), semplice([doc.piani, doc.oggetti]));
  const dxf = m('dxfLeggi')(m('dxfScrivi')(doc).testo).doc; assert.ok(dxf.oggetti.length > doc.oggetti.length); assert.equal(dxf.lucidi.some(l => l.nome === 'SOLAI'), true);
});

test('motore da terminale: edificio spiega la forma, disegna la descrizione, e con un errore non scrive nulla', () => {
  const su = fs.mkdtempSync(path.join(os.tmpdir(), 'edificio-')), lancia = (...a) => { const r = spawnSync(process.execPath, [path.join(import.meta.dirname, '..', 'motore', 'lucido.mjs'), ...a], { encoding: 'utf8' }); return [r.status, r.stdout]; };
  const [esito, testo] = lancia('edificio'); assert.equal(esito, 0); assert.match(testo, /^# Descrivere un edificio/);
  const esempio = testo.split('```json\n')[1].split('\n```')[0], f = path.join(su, 'casa.json'); fs.writeFileSync(f, esempio);
  const [ok, detto] = lancia('edificio', f, '--cartella', path.join(su, 'uscita'), '--formati', 'lucido'); assert.equal(ok, 0, detto);
  assert.match(detto, /Edificio: PT Piano terra, quota 0,00, alto 2,70 m, 3 vani/); assert.ok(fs.existsSync(path.join(su, 'uscita', 'Casa di prova.lucido')));
  fs.writeFileSync(f, esempio.replace('"sud"', '"sudd"'));
  const [no, errore] = lancia('edificio', f, '--cartella', path.join(su, 'altra')); assert.equal(no, 1); assert.match(errore, /- piani 1 \(Piano terra\), aperture 1, muro: "sudd" non si conosce/); assert.equal(fs.existsSync(path.join(su, 'altra')), false);
  fs.rmSync(su, { recursive: true });
});
