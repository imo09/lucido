// Stili di quota: quelli pronti, ciò che si regola, il comando DST, come passano da un disegno all'altro, DXF e DWG.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { createRequire } from 'node:module';
import { banchetto, semplice, RADICE } from './carica.mjs';

const tondo = v => (v === undefined ? undefined : JSON.parse(JSON.stringify(v, (_, x) => (typeof x === 'number' ? Math.round(x * 1e4) / 1e4 + 0 : x))));
const uguale = (a, b, m) => assert.deepEqual(tondo(a), tondo(b), m);
const fai = (b, nome, argomenti = {}) => { const r = b.esegui(nome, argomenti); assert.ok(r.ok, nome + ': ' + r.errore); return r; };
const no = (b, nome, argomenti, regola) => { const r = b.esegui(nome, argomenti); assert.ok(!r.ok, nome + ' doveva rifiutare'); assert.match(r.errore, regola); };
const quota = (b, x, y, altro = {}) => fai(b, 'quota', { da: [0, 0], a: [x, 0], linea: [0, y], ...altro }).esito.creati[0];
const o = (b, id) => b.m('docOggetto')(b.doc, id);
const prim = (b, id, d = b.doc) => b.m('oggettoPrimitive')(d, o(b, id));
const scritta = (b, id) => prim(b, id).find(x => x.p === 'testo').testo;
const nomi = b => semplice(b.m('disStili')(b.doc)).map(s => s.nome);
const disegni = (b, d = b.doc) => d.oggetti.filter(b.m('disEQuota')).map(x => tondo(semplice(b.m('oggettoPrimitive')(d, x))));

test('i due stili pronti ci sono sempre, e un disegno che non li tocca non cambia di un byte', () => {
  const b = banchetto(), q = quota(b, 4, 1);
  uguale([nomi(b), 'stiliQuota' in b.doc, 'stileQuota' in b.doc, 'stile' in o(b, q)], [['Tratto obliquo', 'Frecce'], false, false, false]);
  const prima = JSON.stringify(b.doc.oggetti);
  b.riga('DIM 0;0 1;0 Stile', 'Tratto obliquo'); b.lavoro.sessione.lascia && b.lavoro.sessione.lascia(); b.esegui('stilequota', { azione: 'corrente', nome: 'Tratto obliquo' });
  uguale([JSON.stringify(b.doc.oggetti) === prima, 'stiliQuota' in b.doc], [true, false], 'scegliere quello che c\'è già non scrive nulla');
  const riga = b.m('oggettoProprieta')(b.doc, o(b, q)).find(r => r.chiave === 'stile');
  uguale([riga.testo, riga.scelte], ['Tratto obliquo', ['Tratto obliquo', 'Frecce']], 'in Proprietà una quota senza stile è un Tratto obliquo');
  // uno stile pronto entra nel disegno quando una quota lo porta, nello stesso passo
  const f = quota(b, 4, 2, { stile: 'frecce' });
  uguale([o(b, f).stile, b.doc.stiliQuota.map(s => s.nome), b.doc.stileQuota], ['Frecce', ['Frecce'], undefined]);
  fai(b, 'annulla'); uguale('stiliQuota' in b.doc, false);
});

test('cambiare Tratto obliquo lo dà alle quote di prima: quelle con l\'altezza sulla carta, anche bloccate e nei blocchi; quelle in metri no', () => {
  const b = banchetto(), q = quota(b, 4, 1), sua = quota(b, 4, 2, { carta: 3 }), metri = quota(b, 4, 3, { altezza: 0.2 }), dentro = quota(b, 2, -1);
  fai(b, 'blocco', { nome: 'CASA', oggetti: [dentro], base: [0, 0] });
  const ferma = quota(b, 4, 4); b.lavoro.registro.esegui('Blocca', t => { const l = t.lucido.aggiungi({ nome: 'FERMO', colore: 'blu' }); t.cambia(ferma, { lucido: l }); t.lucido.cambia(l, { bloccato: true }); });
  const passi = disegni(b), r = fai(b, 'stilequota', { azione: 'cambia', nome: 'tratto obliquo', segnoLungo: 3, prosegue: 2 });
  assert.match(r.messaggio, /Stile di quota Tratto obliquo: .*\. 4 quote già disegnate lo prendono$/);
  uguale([o(b, q).stile, o(b, q).altezzaCarta, o(b, sua).altezzaCarta, 'stile' in o(b, metri), o(b, ferma).stile, b.doc.blocchi.CASA.oggetti[0].stile], ['Tratto obliquo', undefined, 3, false, 'Tratto obliquo', 'Tratto obliquo']);
  const tratti = id => prim(b, id).filter(x => x.p === 'linea' && x.punti.length === 2).map(x => Math.hypot(x.punti[1][0] - x.punti[0][0], x.punti[1][1] - x.punti[0][1]));
  assert.ok(tratti(q).filter(l => Math.abs(l - 0.3) < 1e-9).length === 2, '3 mm a 1:100'); assert.ok(tratti(q).some(l => Math.abs(l - 4.4) < 1e-9), 'la linea passa di 2 mm per parte');
  fai(b, 'annulla'); uguale([disegni(b), 'stiliQuota' in b.doc], [passi, false], 'un solo Annulla');
  // riportato com'era: le quote lo seguono ancora e si presentano come all'inizio
  fai(b, 'ripeti'); fai(b, 'stilequota', { azione: 'elimina', nome: 'Tratto obliquo' }); uguale(disegni(b), passi);
  no(b, 'stilequota', { azione: 'rinomina', nome: 'Frecce', nuovo: 'X' }, /stile pronto/); no(b, 'stilequota', { azione: 'elimina', nome: 'Frecce' }, /resta sempre/);
});

test('ogni valore si vede nel disegno: segni, lunghezze, penne, colori, distacco, lunghezza fissa, prefisso e suffisso', () => {
  const b = banchetto();
  fai(b, 'stilequota', { nome: 'Tutto', segno: 'aperta', carta: 2, segnoLungo: 4, segnoPenna: 0.5, penna: 0.35, colore: 'rosso', pennaRif: 0.13, coloreRif: 'blu', oltre: 3, distacco: 1, stacco: 1.5, unita: 'cm', decimali: 0, prefisso: 'L ', suffisso: ' cm', coloreTesto: 'verde' });
  const q = quota(b, 4, 1), [rif, , linea, freccia, , testo] = prim(b, q);
  uguale([rif.punti, rif.colore, rif.penna], [[[0, 0.1], [0, 1.3]], 'blu', 0.13]);
  uguale([linea.colore, linea.penna, freccia.colore, freccia.penna, freccia.riempi, freccia.chiusa], ['rosso', 0.35, 'rosso', 0.5, undefined, undefined], 'la freccia aperta è fatta di due tratti');
  uguale([freccia.punti[1], Math.abs(freccia.punti[0][0])], [[0, 1], 0.4], 'la punta sul capo, lunga 4 mm');
  uguale([testo.testo, testo.colore, testo.h, testo.pos], ['L 400 cm', 'verde', 0.2, [2, 1.15]]);
  fai(b, 'stilequota', { azione: 'cambia', nome: 'Tutto', lungoRif: 4, segno: 'punto', togli: 'colore, prefisso' });
  uguale([prim(b, q)[0].punti, prim(b, q)[2].colore, scritta(b, q), 'colore' in b.doc.stiliQuota[0]], [[[0, 0.6], [0, 1.3]], undefined, '400 cm', false]);
  // prefisso e suffisso non vanno sugli angoli né su un testo scritto a mano
  const a = fai(b, 'quotaangolo', { vertice: [0, 0], da: [2, 0], a: [0, 2], linea: [1, 1] }).esito.creati[0], mano = quota(b, 4, 2, { testo: 'luce' });
  uguale([scritta(b, a), scritta(b, mano)], ['90°', 'luce']);
  // l'SVG e una finestra a scala diversa portano le stesse penne e la stessa misura sulla carta
  const { svg } = b.m('espSvg')(b.doc); assert.match(svg, /400 cm/); assert.match(svg, /stroke-width="0\.05"/, 'il segno da 0,50 mm'); assert.match(svg, /stroke-width="0\.013"/, 'i riferimenti da 0,13 mm');
  uguale(b.m('oggettoPrimitive')({ ...b.doc, scala: 50 }, o(b, q)).find(x => x.p === 'testo').h, 0.1);
});

test('DST: duplica, rinomina, elimina, applica, togli; i valori sbagliati si rifiutano', () => {
  const b = banchetto(), q = quota(b, 4, 1);
  fai(b, 'stilequota', { azione: 'duplica', nome: 'Frecce', nuovo: 'Generali' }); uguale([nomi(b), b.doc.stileQuota], [['Tratto obliquo', 'Frecce', 'Generali'], undefined]);
  fai(b, 'stilequota', { azione: 'applica', nome: 'generali', oggetti: [q] }); uguale([o(b, q).stile, o(b, q).altezzaCarta], ['Generali', undefined]);
  fai(b, 'stilequota', { azione: 'rinomina', nome: 'Generali', nuovo: 'Esterne' }); uguale([o(b, q).stile, nomi(b)[2]], ['Esterne', 'Esterne']);
  fai(b, 'stilequota', { azione: 'rinomina', nome: 'Esterne', nuovo: 'ESTERNE' }); uguale(o(b, q).stile, 'ESTERNE');
  no(b, 'stilequota', { azione: 'duplica', nome: 'ESTERNE', nuovo: 'frecce' }, /c'è già/); no(b, 'stilequota', { azione: 'cambia', nome: 'Boh', carta: 2 }, /non c'è\. Ci sono: Tratto obliquo, Frecce, ESTERNE/);
  no(b, 'stilequota', { nome: 'ESTERNE', colore: 'fucsia' }, /fucsia non è un colore/); no(b, 'stilequota', { nome: 'ESTERNE', oltre: 90 }, /oltre/); no(b, 'stilequota', { nome: 'ESTERNE', togli: 'carta' }, /togli: carta non c'è/); no(b, 'stilequota', { nome: 'ESTERNE', suffisso: 'x'.repeat(21) }, /al massimo 20/);
  assert.equal(fai(b, 'stilequota', { azione: 'elimina', nome: 'ESTERNE' }).messaggio, 'Stile di quota ESTERNE eliminato. 1 quota diventa Tratto obliquo');
  uguale([o(b, q).stile, o(b, q).altezzaCarta, 'stiliQuota' in b.doc], [undefined, 1.8, false]);
  // da Proprietà il nome si controlla e gli stili pronti si prendono; l'altezza sua si lascia
  fai(b, 'proprieta', { oggetti: [q], campo: 'stile', valore: 'frecce' }); uguale([o(b, q).stile, o(b, q).altezzaCarta], ['Frecce', undefined]);
  no(b, 'proprieta', { oggetti: [q], campo: 'stile', valore: 'Inventato' }, /Inventato non c'è/);
  // dalla riga di comando
  b.riga('DST', 'Imposta', 'Cantiere', 'Aperta', '2,5', 'cm', '0', 'oltre', '3', 'suffisso', '_cm', '');
  uguale(b.doc.stiliQuota.find(s => s.nome === 'Cantiere'), { nome: 'Cantiere', altezzaCarta: 2.5, segno: 'freccia', unita: 'cm', decimali: 0, aperta: true, oltre: 3, suffisso: ' cm' });
});

test('mentre si quota l\'opzione Stile cambia quello corrente, nello stesso passo', () => {
  const b = banchetto();
  b.riga('DIM'); assert.equal(b.lavoro.sessione.attiva().richiesta.messaggio, 'Primo punto da misurare, stile Tratto obliquo');
  b.riga('Stile', 'Frecce'); assert.equal(b.lavoro.sessione.attiva().richiesta.messaggio, 'Primo punto da misurare, stile Frecce');
  b.riga('0;0', '4;0', '2;1'); uguale([b.doc.oggetti[0].stile, b.doc.stileQuota], ['Frecce', 'Frecce']);
  b.riga('DIM 0;0 4;0', 'Stile', 'Tratto obliquo', '2;2'); uguale([b.doc.oggetti[1].stile, b.doc.oggetti[1].altezzaCarta, b.doc.stileQuota], [undefined, 1.8, undefined], 'un nome di due parole si scrive così com\'è');
  fai(b, 'annulla'); uguale([b.doc.oggetti.length, b.doc.stileQuota], [1, 'Frecce'], 'un solo Annulla per la quota e la scelta');
  // in serie: continua da una quota con il suo stile, salvo cambiarlo lì
  const prima = b.doc.oggetti[0].id; b.riga('DCO'); assert.ok(b.lavoro.sessione.attiva());
  b.lavoro.sessione.annulla && b.lavoro.sessione.annulla(); uguale(o(b, prima).stile, 'Frecce');
});

test('gli stili vanno con le loro quote: copia e incolla, disegni uniti, blocchi della libreria personale', () => {
  const da = banchetto(), q = quota(da, 4, 1, { stile: 'Frecce' }); fai(da, 'stilequota', { nome: 'Casa', segno: 'punto', oltre: 3 }); const c = quota(da, 4, 2), solo = quota(da, 4, 3, { stile: 'Tratto obliquo' });
  const dati = { ...da.m('modPrendi')(da.doc, [q, c, solo]), base: [0, 0] }; uguale(dati.stiliQuota.map(s => s.nome), ['Frecce', 'Casa'], 'una quota senza stile non porta nulla');
  const incolla = a => { const r = a.lavoro.registro.esegui('Incolla', t => { a.esito = a.m('modPosa')({ t, doc: a.doc, lavoro: a.lavoro }, semplice(dati), [0, 0]); }); return a.esito; };
  const a = banchetto(); incolla(a); uguale([a.doc.oggetti.map(x => x.stile), disegni(a)], [['Frecce', 'Casa', undefined], disegni(da)]);
  incolla(a); uguale(a.doc.stiliQuota.length, 2, 'uno uguale si riusa');
  const altro = banchetto(); fai(altro, 'stilequota', { nome: 'casa', segno: 'nessuno' }); fai(altro, 'stilequota', { azione: 'cambia', nome: 'Frecce', segnoLungo: 6 }); const r = incolla(altro);
  uguale([semplice(r.stili), altro.doc.oggetti.map(x => x.stile), disegni(altro)], [['Frecce 2', 'Casa 2'], ['Frecce 2', 'Casa 2', undefined], disegni(da)], 'lo stesso nome con valori diversi entra con un nome nuovo');
  // un blocco tenuto fra i personali porta gli stili con sé e li lascia al disegno
  fai(da, 'blocco', { nome: 'PEZZO', oggetti: [q, c], base: [0, 0] });
  const tenuto = da.m('disConBlocco')(da.doc, da.doc.blocchi.PEZZO); uguale(tenuto.stiliQuota.map(s => s.nome), ['Frecce', 'Casa']);
  const nuovo = banchetto(); let messo; nuovo.lavoro.registro.esegui('Metti', t => { messo = nuovo.m('disDaBlocco')({ t, doc: nuovo.doc }, semplice(tenuto)); }); uguale([nuovo.doc.stiliQuota.map(s => s.nome), 'stiliQuota' in messo], [['Frecce', 'Casa'], false]);
  // un blocco con lo stesso nome ma con quote di uno stile diverso non è lo stesso blocco
  fai(da, 'inserisci', { blocco: 'PEZZO', punto: [10, 0] }); const pezzo = { ...da.m('modPrendi')(da.doc, [da.doc.oggetti.at(-1).id]), base: [0, 0] }, posa = x => x.lavoro.registro.esegui('Incolla', t => { x.esito = x.m('modPosa')({ t, doc: x.doc, lavoro: x.lavoro }, semplice(pezzo), [0, 0]); });
  const d = banchetto(); posa(d); posa(d); uguale([Object.keys(d.doc.blocchi), d.doc.stiliQuota.length], [['PEZZO'], 2]);
  fai(d, 'stilequota', { azione: 'cambia', nome: 'Casa', oltre: 1 }); posa(d); uguale([Object.keys(d.doc.blocchi), d.doc.blocchi['PEZZO-2'].oggetti.map(x => x.stile)], [['PEZZO', 'PEZZO-2'], ['Frecce', 'Casa 2']]);
  // un riferimento unito al disegno
  const ospite = banchetto(); fai(ospite, 'stilequota', { nome: 'Casa', segno: 'nessuno' });
  const sotto = semplice(da.doc); sotto.oggetti.push({ ...semplice(da.doc.blocchi.PEZZO.oggetti[1]), id: 'o900', lucido: sotto.lucidi[0].id });
  ospite.m('rifContenutoMetti')('a1', { genere: 'disegno', nome: 'x.lucido', doc: sotto, vivo: false }); fai(ospite, 'sottofondo', { allegato: 'a1', pos: [0, 0] }); fai(ospite, 'sottofondo-unisci');
  uguale([ospite.doc.stiliQuota.map(s => s.nome), ospite.doc.oggetti.at(-1).stile, ospite.doc.blocchi.X$PEZZO.oggetti.map(x => x.stile)], [['Casa', 'Frecce', 'Casa 2'], 'Casa 2', ['Frecce', 'Casa 2']]);
});

const campione = scala => {
  const b = banchetto({ TextDecoder, TextEncoder });
  b.lavoro.registro.esegui('Scala', t => t.documento({ scala }));
  const fila = y => fai(b, 'quoteserie', { punti: [0, 0.3, 0.4, 3.4].map(x => [x, 0]), linea: [0, y] });
  fila(-1); fai(b, 'cerchio', { centro: [6, 0], raggio: 1 }); const tondo = b.doc.oggetti.at(-1).id;
  fai(b, 'stilequota', { nome: 'Esecutivo è', segno: 'aperta', unita: 'cm', decimali: 0, carta: 2, suffisso: ' cm', prefisso: '⌀', colore: '#aa3311', penna: 0.35, lungoRif: 4, segnoPenna: 0.5, segnoLungo: 3 }); fila(1); fai(b, 'quotaraggio', { oggetto: tondo, linea: [8, 1] });
  fai(b, 'stilequota', { nome: 'Punti', segno: 'punto', carta: 2.5, oltre: 3, distacco: 1, stacco: 1, pennaRif: 0.13, coloreRif: 'blu', coloreTesto: 'rosso' }); fai(b, 'quotaangolo', { vertice: [20, 0], da: [23, 0], a: [22, 2], linea: [22, 1] }); fai(b, 'quota', { da: [0, 0], a: [3, 0], linea: [0, 2] }); fai(b, 'proprieta', { oggetti: [b.doc.oggetti.at(-1).id], campo: 'altezzaCarta', valore: '4' });
  fai(b, 'stilequota', { azione: 'cambia', nome: 'Tratto obliquo', segnoLungo: 3, prosegue: 2 }); fai(b, 'quotadiametro', { oggetto: tondo, linea: [4, 1], stile: 'Tratto obliquo' }); fai(b, 'stilequota', { nome: 'Nudo', segno: 'nessuno' }); fai(b, 'stilequota', { azione: 'corrente', nome: 'Punti' });
  return b;
};
const confronta = (b, letto) => {
  const d = { ...b.m('docNuovo')('Letto'), ...letto.doc };
  uguale([d.scala, d.stileQuota, Object.keys(d.blocchi)], [b.doc.scala, 'Punti', []], 'scala, stile corrente, e nessun blocco in più');
  for (const s of b.doc.stiliQuota) assert.ok(b.m('disStiliUguali')(s, d.stiliQuota.find(x => x.nome === s.nome) || {}), s.nome + ' torna uguale: ' + JSON.stringify(d.stiliQuota.find(x => x.nome === s.nome)));
  uguale(disegni(b, d), disegni(b));
  uguale(d.oggetti.filter(b.m('disEQuota')).map(x => [x.stile, x.altezzaCarta]), b.doc.oggetti.filter(b.m('disEQuota')).map(x => [x.stile, x.altezzaCarta]));
};
test('DXF: gli stili sono DIMSTYLE e tornano uguali per nome, a ogni scala e nelle due versioni; senza stili il file non cambia', () => {
  for (const scala of [20, 50, 100, 200]) for (const versione of ['AC1018', 'AC1015']) { const b = campione(scala), f = b.m('dxfScrivi')(b.doc, { versione }); confronta(b, b.m('dxfLeggi')(f.testo)); assert.match(f.avvisi.join(' '), /Stili di quota Esecutivo è: .*non hanno posto nel formato/); }
  const b = banchetto(); quota(b, 4, 1); const f = b.m('dxfScrivi')(b.doc).testo; assert.ok(!/LUCIDO|DSTYLE|_OPEN30/.test(f)); uguale('stiliQuota' in b.m('dxfLeggi')(f).doc, false);
});
test('DXF: un DIMSTYLE di un altro programma, in millimetri, diventa uno stile; le quote rigenerate altrove restano lette', () => {
  const b = campione(100), r = (...c) => c.map(([k, v]) => k + '\r\n' + v).join('\r\n') + '\r\n';
  const file = r([0, 'SECTION'], [2, 'HEADER'], [9, '$INSUNITS'], [70, 4], [0, 'ENDSEC'], [0, 'SECTION'], [2, 'TABLES'], [0, 'TABLE'], [2, 'DIMSTYLE'], [0, 'DIMSTYLE'], [105, '2A'], [2, 'QUOTE-50'], [3, '<> cm'], [40, 50], [41, 2], [42, 1], [44, 1.5], [140, 2], [142, 1], [144, 0.1], [147, 0.7], [176, 1], [271, 1], [371, 25], [0, 'DIMSTYLE'], [105, '2B'], [2, 'MAI-USATO'], [40, 50], [0, 'ENDTAB'], [0, 'ENDSEC'],
    [0, 'SECTION'], [2, 'ENTITIES'], [0, 'DIMENSION'], [8, '0'], [3, 'QUOTE-50'], [70, 32], [10, 0], [20, 500], [13, 0], [23, 0], [14, 4400], [24, 0], [50, 0], [0, 'ENDSEC'], [0, 'EOF']);
  const d = b.m('dxfLeggi')(file).doc;
  uguale([d.scala, d.stiliQuota], [50, [{ nome: 'QUOTE-50', altezzaCarta: 2, segno: 'tratto', unita: 'cm', decimali: 1, segnoLungo: 2.8284, prosegue: 0, oltre: 1.5, suffisso: ' cm', colore: 'rosso', penna: 0.25 }]]);
  uguale([b.m('disQuotaTesto')(d.oggetti[0], d), d.oggetti[0].stile, d.oggetti[0].altezza, d.oggetti[0].altezzaCarta], ['440,0 cm', 'QUOTE-50', 0.1, undefined]);
});
test('DWG: con LibreDWG gli stili vanno e tornano uguali, colori e misure fuori dal formato compresi', async () => {
  const require = createRequire(import.meta.url), cartella = path.join(RADICE, 'lib', 'libredwg'), modulo = await require(path.join(cartella, 'libredwg.js'))({ print() {}, printErr() {} }), { dwgConverti } = require(path.join(cartella, 'dwg-lavoratore.js'));
  const b = campione(50); b.m('dwgUsa')((che, dati) => dwgConverti(modulo, che, dati));
  const s = await b.m('dwgScrivi')(b.doc); confronta(b, await b.m('dwgLeggi')(s.dati.slice().buffer));
});
