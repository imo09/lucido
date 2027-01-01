// Prove delle texture senza browser: il motore (reticolo, famiglie, ritaglio, misure, densità), le pronte, i modelli, il viaggio da un disegno all'altro,
// i file .pat, le personali con copia di sicurezza e sincronizzazione.
import test from 'node:test';
import assert from 'node:assert/strict';
import { banchetto, semplice, depositoFinto } from './carica.mjs';

const vicino = (a, b, d = 1e-6, detto = '') => assert.ok(Math.abs(a - b) <= d, detto + ': ' + a + ' e non ' + b);
const quadro = (x, y, l, h = l) => [[x, y], [x + l, y], [x + l, y + h], [x, y + h]];
const lungo = prim => prim.reduce((s, p) => s + (p.p === 'linea' ? p.punti.slice(1).reduce((t, q, i) => t + Math.hypot(q[0] - p.punti[i][0], q[1] - p.punti[i][1]), 0) + (p.chiusa ? 0 : 0) : p.r * (p.p === 'cerchio' ? 360 : ((p.a - p.da) % 360 + 360) % 360 || 360) * Math.PI / 180), 0);
function banco(ambiente) { const b = banchetto(ambiente), fai = (nome, argomenti) => { const e = b.esegui(nome, argomenti); assert.equal(e.ok, true, nome + ': ' + e.errore); return e; }; return { ...b, fai, prim: o => b.m('oggettoPrimitive')(b.doc, o), ultimo: () => b.doc.oggetti[b.doc.oggetti.length - 1] }; }

test('le famiglie di rette danno lo stesso disegno del modulo ripetuto pezzo per pezzo, per tutte le texture pronte', () => {
  const { m, doc } = banco(), nomi = Object.keys(m('TEX_PRONTE')), fuoriDaFamiglia = [];
  assert.ok(nomi.length >= 50, 'le pronte sono ' + nomi.length);
  const distanza = (p, [a, b]) => { const d = [b[0] - a[0], b[1] - a[1]], q = d[0] * d[0] + d[1] * d[1], v = q ? Math.max(0, Math.min(1, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / q)) : 0; return Math.hypot(a[0] + d[0] * v - p[0], a[1] + d[1] * v - p[1]); };
  for (const nome of nomi) {
    const def = m('texPronta')(nome), f = m('texFamiglie')(def), W = def.largo, H = def.alto, s = def.sfalso, k = def.misura === 'carta' ? 0.1 : 1, t = 2e-4 * Math.min(W, H) * k + 1e-9;
    const o = { tipo: 'tratteggio', contorno: quadro(W * 0.313 * k, H * 0.217 * k, W * 1.37 * k, H * 2.21 * k), angolo: 0, texture: nome }, [x1, y1, x2, y2] = [...o.contorno[0], ...o.contorno[2]];
    const rette = semplice(m('libRetteTratti')(m('texRette')(def, o, 100, 0), { contorno: o.contorno }, 0));
    const segmenti = semplice(def.oggetti.flatMap(x => (x.tipo === 'linea' ? [[x.da, x.a]] : x.tipo === 'polilinea' ? m('disLati')(m('disGiro')(x.punti, x.archi, x.chiusa)).filter(l => l.p === 'linea').map(l => l.punti) : [])));
    const sciolti = semplice(f.sciolti.filter(x => x.p === 'linea').map(x => x.punti));
    if (sciolti.length) fuoriDaFamiglia.push(nome);
    // il modulo ripetuto: ogni segmento, copiato in ogni posto del reticolo che tocca l'area
    const ripeti = elenco => elenco.flatMap(([a, b]) => { const c = []; for (let j = -4; j <= 6; j++) for (let i = -8; i <= 8; i++) { const q = [a, b].map(p => [(p[0] + i * W + j * s) * k, (p[1] + j * H) * k]); if (Math.max(q[0][0], q[1][0]) >= x1 - t && Math.min(q[0][0], q[1][0]) <= x2 + t && Math.max(q[0][1], q[1][1]) >= y1 - t && Math.min(q[0][1], q[1][1]) <= y2 + t) c.push(q); } return c; });
    const copie = ripeti(segmenti), tutti = [...rette, ...ripeti(sciolti)];
    for (const [a, b] of rette) for (const v of [0.07, 0.5, 0.93]) { const p = [a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v]; assert.ok(copie.some(c => distanza(p, c) <= t), nome + ': un tratto di troppo in ' + p); }
    for (const [a, b] of copie) for (const v of [0.31, 0.74]) { const p = [a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v]; if (p[0] > x1 + t * 4 && p[0] < x2 - t * 4 && p[1] > y1 + t * 4 && p[1] < y2 - t * 4) assert.ok(tutti.some(c => distanza(p, c) <= t), nome + ': manca un tratto in ' + p); }
  }
  assert.ok(fuoriDaFamiglia.length <= 4, 'quasi tutte si scrivono come famiglie di rette: ' + fuoriDaFamiglia);
  assert.equal(doc.texture, undefined);
});

test('un disegno senza texture non ha nulla in più, e applicarne una si annulla fino all\'ultimo byte', () => {
  const b = banco();
  b.fai('tratteggio', { punti: quadro(0, 0, 4), passo: 0.2 });
  assert.deepEqual(Object.keys(semplice(b.ultimo())).sort(), ['angolo', 'contorno', 'id', 'lucido', 'motivo', 'passo', 'tipo']);
  const prima = JSON.stringify(b.doc), testo = JSON.stringify(b.prim(b.ultimo()));
  assert.equal('texture' in b.doc, false);
  b.fai('texture', { texture: 'PIASTRELLE-60X60', punti: quadro(10, 0, 3) });
  assert.ok(b.doc.texture['PIASTRELLE-60X60']);
  b.lavoro.registro.annulla();
  assert.equal(JSON.stringify({ ...b.doc, prossimo: 0 }), JSON.stringify({ ...JSON.parse(prima), prossimo: 0 }));
  assert.equal(JSON.stringify(b.prim(b.doc.oggetti[0])), testo);
  const riletto = b.m('docControlla')(JSON.parse(prima));
  assert.equal('texture' in riletto, false);
  assert.equal(b.m('VERSIONE_DOC'), 2);
});

test('misura vera e misura sulla carta: la piastrella resta 60 x 60, il tratteggio resta grande uguale sul foglio', () => {
  const b = banco(), passi = o => { const x = [...new Set(b.prim(o).filter(p => Math.abs(p.punti[0][0] - p.punti[1][0]) < 1e-9).map(p => Math.round(p.punti[0][0] * 1e4) / 1e4))].sort((p, q) => p - q); return x[1] - x[0]; };
  b.fai('texture', { texture: 'PIASTRELLE-60X60', punti: quadro(0.1, 0.1, 12) });
  const vera = b.ultimo();
  b.fai('texture', { texture: 'PIASTRELLE-60X60', punti: quadro(0.1, 0.1, 12), misura: 'carta' });
  const carta = b.ultimo();
  vicino(passi(vera), 0.6); vicino(passi(carta), 0.6);
  b.fai('scaladisegno', { scala: '1:200' });
  vicino(passi(vera), 0.6, 1e-6, 'a 1:200 la vera'); vicino(passi(carta), 1.2, 1e-6, 'a 1:200 quella sulla carta');
  b.fai('cambiatexture', { oggetti: [vera.id], scala: 0.5 });
  b.fai('scaladisegno', { scala: '1:50' });
  vicino(passi(b.doc.oggetti[0]), 0.3); vicino(passi(b.doc.oggetti[1]), 0.3);
  b.fai('cambiatexture', { oggetti: [carta.id], misura: 'vera' });
  vicino(passi(b.doc.oggetti[1]), 0.6);
  // un motivo semplice, sulla carta
  b.fai('texture', { texture: 'linee', punti: quadro(0, 0, 4), misura: 'carta', scala: 2, angolo: 90 });
  vicino(passi(b.ultimo()), 0.1, 1e-6, '2 mm a 1:50');
  b.fai('scaladisegno', { scala: '1:100' });
  vicino(passi(b.ultimo()), 0.2, 1e-6, '2 mm a 1:100');
});

test('angolo, partenza, specchio e spostamento: il disegno segue il suo tratteggio', () => {
  const b = banco();
  b.fai('texture', { texture: 'COPPI', punti: quadro(1, 1, 2), angolo: 30, partenza: [1.1, 1.2] });
  b.fai('texture', { texture: 'PARQUET-SPINA', punti: quadro(1, 1, 2), angolo: 30 });
  const tondo = v => Math.round(v * 1e5) / 1e5 + 0, segno = p => (p.p === 'linea' ? p.punti.map(q => q.map(tondo).join(',')).sort().join(' ') : [p.p, ...p.c, p.r].map(v => (typeof v === 'number' ? tondo(v) : v)).join(','));
  for (const o of semplice(b.doc.oggetti)) for (const matrice of [b.m('matTrasla')(3.3, -2.1), b.m('matRuota')(41, [2, 5]), b.m('matSpecchia')([0, 0], [1, 2]), b.m('matSpecchia')([0, 3], [0, 9])]) {
    const mosso = b.m('oggettoTrasformato')(b.doc, o, matrice);
    const atteso = b.prim(o).map(p => (p.p === 'linea' ? { p: 'linea', punti: p.punti.map(q => b.m('matPunto')(matrice, q)) } : { ...p, c: b.m('matPunto')(matrice, p.c) })).map(segno).sort(), fatto = b.m('TIPI').tratteggio.primitive(mosso, b.doc).map(segno).sort();
    assert.equal(fatto.length, atteso.length);
    const diverse = atteso.filter(x => !fatto.includes(x)).length;
    assert.ok(diverse <= atteso.length * 0.02, o.texture + ': ' + diverse + ' segni diversi su ' + atteso.length);
  }
  b.fai('texture', { texture: 'PIASTRELLE-60X60', punti: quadro(7.13, 2.41, 3), parte: 'centro' });
  assert.deepEqual(semplice(b.ultimo().partenza), [8.63, 3.91]);
  b.fai('texture', { texture: 'PIASTRELLE-60X60', punti: quadro(7.13, 2.41, 3), parte: 'angolo' });
  assert.deepEqual(semplice(b.ultimo().partenza), [7.13, 2.41]);
});

test('ritaglio esatto: contorni con archi e isole, segmenti e curve', () => {
  const b = banco(), { m } = b;
  b.fai('cerchio', { centro: [3, 3], raggio: 2.5 });
  b.fai('rettangolo', { da: [2, 2], a: [3.7, 3.4] });
  for (const nome of ['PIASTRELLE-20X20', 'CUBETTI-A-VENTAGLIO', 'CIOTTOLI', 'COPPI', 'ONDE', 'PALLADIANA']) {
    b.fai('texture', { texture: nome, dentro: [[1, 3]], angolo: 17 });
    const o = b.ultimo();
    assert.equal(o.isole.length, 1, 'il rettangolo resta vuoto');
    let punti = 0;
    for (const p of b.prim(o)) {
      const q = p.p === 'linea' ? [p.punti[0], p.punti[1], [(p.punti[0][0] + p.punti[1][0]) / 2, (p.punti[0][1] + p.punti[1][1]) / 2]] : m('arcoSpezzata')(p.c, p.r, p.p === 'cerchio' ? 0 : p.da, p.p === 'cerchio' ? 360 : p.a);
      for (const [x, y] of q) { punti++; assert.ok(Math.hypot(x - 3, y - 3) <= 2.5 + 1e-5, nome + ' esce dal cerchio'); assert.ok(!(x > 2 + 1e-5 && x < 3.7 - 1e-5 && y > 2 + 1e-5 && y < 3.4 - 1e-5), nome + ' entra nell\'isola'); }
    }
    assert.ok(punti > 40, nome);
    // la quantità di tratto è quella dell'area netta: non manca nulla
    const def = b.doc.texture[nome], f = m('texFamiglie')(def), k = m('texScala')(def, o, 100), atteso = f.lungo / k * m('disAreaNetta')(o), vero = lungo(b.prim(o));
    assert.ok(Math.abs(vero / atteso - 1) < 0.12, nome + ': ' + vero.toFixed(2) + ' m di tratto, attesi circa ' + atteso.toFixed(2));
  }
});

test('troppo fitta o troppo grande: solo la tinta, detto; a una scala più grande tornano i tratti, anche in una finestra', () => {
  const b = banco(), e = b.fai('texture', { texture: 'MOSAICO', punti: quadro(0, 0, 3) });
  assert.match(e.messaggio, /Mosaico 5 x 5, 9,00 m²$/);
  b.fai('scaladisegno', { scala: '1:200' });
  let p = semplice(b.prim(b.ultimo()));
  assert.deepEqual([p.length, p[0].riempi, p[0].tipoLinea], [1, 'campitura', 'nessuna']);
  assert.match(b.m('oggettoProprieta')(b.doc, b.ultimo()).find(r => r.chiave === 'misura-avviso').testo, /Troppo fitta a 1:200/);
  assert.ok(b.m('TIPI').tratteggio.primitive(b.ultimo(), { ...b.doc, scala: 20 }).length > 50);
  b.fai('scaladisegno', { scala: '1:100' });
  const da = performance.now(), grande = b.fai('texture', { texture: 'MOSAICO', punti: quadro(0, 0, 300) });
  assert.match(grande.messaggio, /Troppi tratti/);
  assert.equal(b.prim(b.ultimo()).length, 1);
  b.fai('texture', { texture: 'CIOTTOLI', punti: quadro(0, 0, 11) });
  assert.ok(b.prim(b.ultimo()).length > 10000);
  assert.ok(performance.now() - da < 4000, 'non blocca');
});

test('modelli con le misure, duplicati, oggetti del disegno: la texture cambia e i tratteggi con lei', () => {
  const b = banco();
  b.fai('texturecrea', { nome: 'Gres 30x60', modello: 'piastrelle', misure: 'largo=0,30 alto=0,60 fuga=0,003', titolo: 'Gres 30 x 60' });
  const def = b.doc.texture['GRES-30X60'];
  vicino(def.largo, 0.303); vicino(def.alto, 0.603);
  assert.deepEqual(semplice(def.modello), { tipo: 'piastrelle', largo: 0.3, alto: 0.6, fuga: 0.003, sfalso: 0 });
  b.fai('texture', { texture: 'gres 30 x 60', punti: quadro(0, 0, 3) });
  const prima = b.prim(b.ultimo()).length, e = b.fai('texturecrea', { nome: 'GRES-30X60', modello: 'piastrelle', misure: 'largo=0,15 alto=0,60' });
  assert.match(e.messaggio, /1 tratteggio aggiornato/);
  assert.notEqual(b.prim(b.ultimo()).length, prima, 'il conto tenuto da parte si rifà');
  assert.match(b.esegui('texturecrea', { nome: 'GRES-30X60', togli: true }).errore, /è usata nel disegno/);
  assert.match(b.esegui('texturecrea', { nome: 'x', modello: 'piastrelle', misure: 'lato=3' }).errore, /largo, alto, fuga, sfalso/);
  assert.match(b.esegui('texturecrea', { nome: 'x', definizione: '{"largo":0,"alto":1,"oggetti":[]}' }).errore, /più grandi di zero/);
  b.fai('linea', { punti: [[10, 10], [10.4, 10]] }); b.fai('cerchio', { centro: [10.2, 10.2], raggio: 0.1 }); b.fai('testo', { pos: [10, 10], testo: 'no' });
  b.fai('texturecrea', { nome: 'mia', oggetti: b.doc.oggetti.slice(-3).map(o => o.id), da: [10, 10], a: [10.4, 10.5], categoria: 'esterni' });
  const mia = semplice(b.doc.texture.MIA);
  assert.deepEqual(mia.oggetti.map(o => o.tipo), ['linea', 'cerchio']);
  vicino(mia.largo, 0.4); vicino(mia.alto, 0.5); vicino(mia.oggetti[1].centro[0], 0.2);
  b.fai('texturecrea', { nome: 'mia in mm', copia: 'MIA', misura: 'carta' });
  vicino(b.doc.texture['MIA-IN-MM'].largo, 4); vicino(b.doc.texture['MIA-IN-MM'].oggetti[1].raggio, 1);
  b.fai('texturecrea', { nome: 'mia in mm', togli: true });
  assert.equal('MIA-IN-MM' in b.doc.texture, false);
});

test('cambiare texture: contorno, angolo e partenza restano, la scala torna quella della texture; superfici e motivi compresi', () => {
  const b = banco();
  b.fai('superficie', { superficie: 'prato', punti: quadro(0, 0, 5) });
  const id = b.ultimo().id, contorno = JSON.stringify(b.ultimo().contorno);
  b.fai('cambiatexture', { oggetti: [id], texture: 'CIOTTOLI', angolo: 20, partenza: [1, 1], colore: 'marrone', fondo: 'giallo' });
  let o = semplice(b.m('docOggetto')(b.doc, id));
  assert.deepEqual([o.texture, o.superficie, o.angolo, o.partenza, o.colore, o.fondo, o.fattore, o.carta], ['CIOTTOLI', undefined, 20, [1, 1], 'marrone', 'giallo', 1, false]);
  assert.equal(JSON.stringify(o.contorno), contorno);
  const p = semplice(b.prim(b.m('docOggetto')(b.doc, id)))[0];
  assert.deepEqual([p.riempi, p.colore, p.tipoLinea], ['pieno', 'giallo', 'nessuna']);
  b.fai('cambiatexture', { oggetti: [id], scala: 3 });
  assert.equal(b.m('docOggetto')(b.doc, id).fattore, 3);
  b.fai('cambiatexture', { oggetti: [id], texture: 'incrociato', fondo: 'nessuno' });
  o = semplice(b.m('docOggetto')(b.doc, id));
  assert.deepEqual([o.motivo, o.texture, o.fattore, o.carta, o.fondo, o.angolo, o.partenza], ['incrociato', undefined, undefined, undefined, undefined, 20, [1, 1]]);
  b.fai('cambiatexture', { oggetti: [id], texture: 'prato', scala: 2 });
  o = semplice(b.m('docOggetto')(b.doc, id));
  assert.deepEqual([o.superficie, o.fattore], ['prato', 2]);
  vicino(b.m('libTratteggioPerScala')(o, 100).passo, 1);
  assert.match(b.esegui('cambiatexture', { oggetti: [id] }).errore, /Serve la texture nuova/);
  assert.match(b.esegui('texture', { texture: 'nonsiusa', punti: quadro(0, 0, 1) }).errore, /Nessuna texture/);
});

test('la definizione viaggia con gli appunti, con i blocchi personali e con i riferimenti uniti; un omonimo diverso prende un altro nome', () => {
  const localStorage = depositoFinto(), b = banco({ localStorage }), altro = banco({ localStorage });
  b.fai('texturecrea', { nome: 'MIA', modello: 'spina', misure: 'lungo=0,40 largo=0,08' });
  b.fai('texture', { texture: 'MIA', punti: quadro(0, 0, 2) });
  altro.fai('texturecrea', { nome: 'MIA', modello: 'esagoni' });
  const testo = JSON.stringify(b.m('modPrendi')(b.doc, [b.ultimo().id], [0, 0])), dati = altro.m('modAppuntiLeggi')(testo);
  altro.lavoro.registro.esegui('Incolla', t => altro.m('modPosa')({ doc: altro.doc, t }, dati, [5, 5]));
  assert.equal(altro.ultimo().texture, 'MIA-2');
  assert.equal(altro.prim(altro.ultimo()).length, b.prim(b.ultimo()).length);
  altro.lavoro.registro.esegui('Incolla', t => altro.m('modPosa')({ doc: altro.doc, t }, dati, [9, 5]));
  assert.deepEqual(Object.keys(altro.doc.texture), ['MIA', 'MIA-2'], 'incollando due volte non nascono doppioni');
  // blocco personale
  b.fai('blocco', { nome: 'TAPPETO', base: [0, 0], oggetti: [b.ultimo().id] });
  b.fai('libreriapersonale', { azione: 'salva', blocco: 'TAPPETO' });
  const terzo = banco({ localStorage }); terzo.m('libPersonaliLeggi')();
  terzo.fai('inserisci', { blocco: 'TAPPETO', punto: [1, 1] });
  assert.ok(terzo.doc.texture.MIA && !terzo.doc.blocchi.TAPPETO.texture);
  assert.ok(terzo.prim(terzo.ultimo()).length > 50);
  assert.ok(terzo.m('docDipendeBlocco')(terzo.doc, 'TAPPETO').includes('texture'));
  // riferimento unito
  const ospite = banco(); ospite.m('rifContenutoMetti')('a1', { genere: 'disegno', nome: 'x.lucido', doc: altro.doc, vivo: false });
  ospite.fai('sottofondo', { allegato: 'a1', pos: [0, 0] }); ospite.fai('sottofondo-unisci', {});
  assert.deepEqual(Object.keys(ospite.doc.texture), ['MIA-2']);
  // tolta la definizione (un file rovinato) si vede un tratteggio semplice, e lo si dice
  const orfano = { ...semplice(b.m('docControlla')(JSON.parse(testo.includes('x') ? JSON.stringify(altro.doc) : '{}'))) }; delete orfano.texture;
  const d = altro.m('docControlla')(orfano), o = d.oggetti.find(x => x.tipo === 'tratteggio');
  assert.ok(altro.m('TIPI').tratteggio.primitive(o, d).length > 5);
  assert.match(altro.m('texDetta')(d, o), /non è nel disegno/);
});

test('file .pat: si legge con i suoi errori, si scrive e torna uguale', () => {
  const localStorage = depositoFinto(), b = banco({ localStorage }), { m } = b;
  const letto = m('texPatLeggi')('; commento\n*ANSI31, ANSI Iron\n45, 0,0, 0,.125\n*DOLMIT, strati\n0, 0,0, 0,6.35\n45, 0,0, 0,17.96, 8.98,-17.96 ; coda\n*PUNTI\n0, 0,0, 4,2, 0,-8\n*VUOTO, x\n*ROTTO, y\n0, 0,0, 0\n*FERMO\n0,0,0,5,0\n');
  assert.deepEqual(semplice(letto.texture.map(d => d.nome)), ['ANSI31', 'DOLMIT', 'PUNTI']);
  vicino(letto.texture[0].righe[0][4], 3.175 * Math.SQRT1_2, 1e-6, 'pollici in millimetri');
  assert.deepEqual(semplice(letto.scartate), ['VUOTO (riga 9: non ha righe)', 'ROTTO (riga 10: alla riga 11 servono almeno cinque numeri separati da virgole)', 'FERMO (riga 12: alla riga 13 le rette hanno distanza zero)']);
  assert.throws(() => m('texPatLeggi')('ciao\n'), /asterisco/);
  assert.throws(() => m('texFileLeggi')('{"formato":"altro"}'), /non contiene texture/);
  for (const nome of ['PARQUET-SPINA', 'ESAGONI-10', 'PALLADIANA', 'CALCESTRUZZO', 'MATTONI-A-VISTA', 'PARQUET-UNGHERESE']) {
    const def = m('texPronta')(nome), { testo, saltate } = m('texPatScrivi')([def]);
    assert.equal(saltate.length, 0);
    const d = m('texPatLeggi')(testo.replace('*' + nome, '*PROVA')).texture[0], righe = m('texFamiglie')(def).rette, k = d.righe[0][3] ? 0 : 0;
    assert.equal(d.righe.length, righe.length + k, nome);
    const rapporto = Math.hypot(d.righe[0][3], d.righe[0][4]) / Math.hypot(...righe[0].salto);   // le misure piccole si prendono in pollici
    d.righe.forEach((r, i) => { vicino(r[0], righe[i].angolo, 1e-6); vicino(r[3], righe[i].salto[0] * rapporto, 1e-5, nome + ' salto'); vicino(r[1], righe[i].base[0] * rapporto, 1e-5, nome + ' base'); assert.equal(r[5].length, righe[i].tratti.length); r[5].forEach((t, j) => vicino(t, righe[i].tratti[j] * rapporto, 1e-5)); });
  }
  assert.equal(m('texPatScrivi')([m('texPronta')('CIOTTOLI')]).saltate.length, 1);
  const e = b.fai('texturepersonali', { azione: 'importa', contenuto: '*RETE, Rete fine\n0,0,0,0,3\n90,0,0,0,3\n' });
  assert.match(e.messaggio, /1 texture importata/);
  b.fai('texture', { texture: 'RETE', punti: quadro(0, 0, 3) });
  assert.equal(b.prim(b.ultimo()).length, 18);
});

test('texture personali: salvate, aggiornate con TXA, unite fra dispositivi e nella copia di sicurezza', async () => {
  const localStorage = depositoFinto(), b = banco({ localStorage }), { m } = b;
  b.fai('texturecrea', { nome: 'MIA', modello: 'esagoni', misure: 'lato=0,20' });
  b.fai('texturepersonali', { azione: 'salva', texture: 'MIA' });
  assert.match(b.esegui('texturepersonali', { azione: 'salva', texture: 'PALLADIANA' }).errore, /già una texture pronta/);
  assert.match(b.esegui('texturepersonali', { azione: 'salva', texture: 'MIA' }, { fonte: 'assistente' }).errore, /solo chi disegna/);
  const altro = banco({ localStorage }); altro.m('texPersonaliLeggi')();
  altro.fai('texture', { texture: 'mia', punti: quadro(0, 0, 4) });
  const prima = altro.prim(altro.ultimo()).length;
  b.fai('texturecrea', { nome: 'MIA', modello: 'esagoni', misure: 'lato=0,40' }); b.fai('texturepersonali', { azione: 'salva', texture: 'MIA' });
  assert.match(altro.fai('aggiornatexture').messaggio, /1 texture aggiornata: MIA/i);
  assert.ok(altro.prim(altro.ultimo()).length < prima);
  assert.match(altro.fai('aggiornatexture').messaggio, /già aggiornate/);
  altro.lavoro.registro.annulla();
  assert.equal(altro.prim(altro.ultimo()).length, prima);
  // un altro dispositivo la cambia per conto suo: restano tutte e due
  const qui = m('texGrezze')(), la = semplice(qui); la.blocchi.MIA = { ...la.blocchi.MIA, largo: 0.5, origine: { libreria: 'personale', nome: 'MIA', edizione: 9 } };
  qui.blocchi.MIA = { ...qui.blocchi.MIA, alto: 0.7, origine: { libreria: 'personale', nome: 'MIA', edizione: 8 } };
  assert.equal(Object.keys((await m('SINC_VOCI').texture.unisci(qui, la)).blocchi).length, 2);
  const copia = m('texCopia')();
  assert.equal(m('texQuante')(copia), '1 texture personale');
  b.fai('texturepersonali', { azione: 'togli', texture: 'MIA' });
  assert.equal(m('texCopiaNovita')(copia), '1 texture personale nuova');
  assert.equal(m('texCopiaMetti')(copia, false), true);
  assert.deepEqual(Object.keys(m('TEX_PERSONALI').voci), ['MIA']);
});

test('DXF: la texture è il motivo dell\'HATCH con le sue righe, e riaperta torna lei; con le curve si scrive a pezzi; i motivi di altri CAD entrano come texture', () => {
  const b = banco(), { m } = b, tondo = v => Math.round(v * 1e4) / 1e4 + 0, segno = prim => prim.filter(p => p.p === 'linea' && p.riempi !== 'pieno').map(p => p.punti.map(q => q.map(tondo).join(',')).sort().join(' ')).sort();
  b.fai('texturecrea', { nome: 'MIA', modello: 'spina', misure: 'lungo=0,50 largo=0,125' });
  b.fai('texturecrea', { nome: 'MIA CARTA', modello: 'diagonali', misura: 'carta' });
  b.fai('texture', { texture: 'PIASTRELLE-60X60', punti: quadro(0, 0, 3.3), angolo: 20, partenza: [0.21, 0.13], scala: 0.5, fondo: 'giallo', colore: 'blu' });
  b.fai('texture', { texture: 'MURATURA-PIENA', punti: quadro(5, 0, 3.3), fondo: 'tenue' });
  b.fai('texture', { texture: 'MIA', punti: quadro(10, 0, 3.3), angolo: 45, partenza: [10.1, 0] });
  b.fai('texture', { texture: 'MIA', punti: quadro(10, 5, 3.3), scala: 2 });
  b.fai('texture', { texture: 'MIA-CARTA', punti: quadro(15, 0, 3.3) });
  b.fai('texture', { texture: 'linee', punti: quadro(20, 0, 3.3), scala: 3, angolo: 45, partenza: [20.07, 0] });
  const { testo, avvisi } = m('dxfScrivi')(b.doc);
  assert.ok(testo.includes('\r\nLUCIDO_TV_PIASTRELLE-60X60\r\n') && testo.includes('\r\nLUCIDO_TC_MIA-CARTA\r\n'));
  assert.ok(avvisi.some(a => /1 fondo tenue non scritto/.test(a)));
  const letto = m('dxfLeggi')(testo), doc = { ...b.doc, ...letto.doc, scala: 100 }, hatch = letto.doc.oggetti.filter(o => o.tipo === 'tratteggio');
  assert.deepEqual(semplice(hatch.map(o => [o.texture || null, o.motivo])), [[null, 'pieno'], ['PIASTRELLE-60X60', 'linee'], ['MURATURA-PIENA', 'linee'], ['MIA', 'linee'], ['MIA', 'linee'], ['MIA-CARTA', 'linee'], [null, 'linee']]);
  assert.deepEqual(Object.keys(letto.doc.texture).sort(), ['MIA', 'MIA-CARTA', 'MURATURA-PIENA', 'PIASTRELLE-60X60']);
  assert.equal(JSON.stringify(letto.doc.texture['PIASTRELLE-60X60'].oggetti), JSON.stringify(m('texPronta')('PIASTRELLE-60X60').oggetti), 'una pronta torna quella');
  b.doc.oggetti.forEach((o, i) => {
    const poi = hatch[i + 1], prima = segno(b.prim(o)), dopo = segno(m('TIPI').tratteggio.primitive(poi, doc)), mancano = prima.filter(x => !dopo.includes(x)).length;
    assert.ok(Math.abs(prima.length - dopo.length) <= 2 && mancano <= Math.max(3, prima.length * 0.04), (o.texture || o.motivo) + ': ' + mancano + ' tratti diversi su ' + prima.length + ', letti ' + dopo.length);
  });
  // riscritto e riletto ancora: niente nomi che crescono
  const due = m('dxfLeggi')(m('dxfScrivi')(m('docControlla')({ ...semplice(b.doc), ...semplice(letto.doc) })).testo);
  assert.deepEqual(Object.keys(due.doc.texture).sort(), Object.keys(letto.doc.texture).sort());
  // le curve
  const c = banco(); c.fai('texture', { texture: 'CIOTTOLI', punti: quadro(0, 0, 2) });
  const pezzi = c.m('dxfScrivi')(c.doc);
  assert.ok(pezzi.avvisi.some(a => /1 texture con curve scritta come linee e archi sciolti/.test(a)), pezzi.avvisi.join());
  assert.ok((pezzi.testo.match(/\r\n(ARC|CIRCLE|LWPOLYLINE|LINE)\r\n/g) || []).length > 50);
  // un motivo di un altro CAD, due volte a scale diverse, in millimetri
  const motivo = (x, s, a) => { const r = a * Math.PI / 180, g = (u, v) => [u * Math.cos(r) - v * Math.sin(r), u * Math.sin(r) + v * Math.cos(r)], fam = (ang, bx, by, dx, dy, t) => { const q = g(bx * s, by * s), d = g(dx * s, dy * s); return [53, ang + a, 43, q[0], 44, q[1], 45, d[0], 46, d[1], 79, t.length, ...t.flatMap(v => [49, v * s])]; };
    return [0, 'HATCH', 8, '0', 2, 'AR-BRSTD', 70, 0, 91, 1, 92, 3, 72, 0, 73, 1, 93, 4, 10, x, 20, 0, 10, x + 2000, 20, 0, 10, x + 2000, 20, 2000, 10, x, 20, 2000, 97, 0, 75, 0, 76, 1, 52, a, 41, s, 77, 0, 78, 2, ...fam(0, 0, 0, 0, 100, []), ...fam(90, 0, 0, 100, 125, [100, -100]), 98, 0]; };
  const altro = m('dxfLeggi')([0, 'SECTION', 2, 'HEADER', 9, '$INSUNITS', 70, 4, 0, 'ENDSEC', 0, 'SECTION', 2, 'ENTITIES', ...motivo(0, 1, 0), ...motivo(3000, 2, 30), 0, 'ENDSEC', 0, 'EOF'].join('\r\n'));
  assert.deepEqual(semplice(altro.doc.oggetti.map(o => [o.texture, o.angolo, o.fattore || 1])), [['AR-BRSTD', 0, 1], ['AR-BRSTD', 30, 2]]);
  vicino(altro.doc.texture['AR-BRSTD'].righe[0][4], 0.1);
  assert.ok(altro.avvisi.some(a => /1 motivo di tratteggio letto come texture: AR-BRSTD/.test(a)));
});

test('legende: una texture è una voce con il suo nome e il suo campione; scala, misura e fondo la distinguono', () => {
  const b = banco(), { m } = b;
  b.fai('texture', { texture: 'PARQUET-SPINA', punti: quadro(0, 0, 3) });
  b.fai('texture', { texture: 'PARQUET-SPINA', punti: quadro(4, 0, 3), angolo: 45 });
  b.fai('texture', { texture: 'PIASTRELLE-60X60', punti: quadro(8, 0, 3) });
  b.fai('texture', { texture: 'PIASTRELLE-60X60', punti: quadro(12, 0, 3), scala: 0.5 });
  b.fai('texture', { texture: 'linee', punti: quadro(16, 0, 3), misura: 'carta', scala: 2, fondo: 'giallo' });
  b.fai('legenda', { punto: [0, -2], fonti: 'aree', superficie: true });
  const l = b.ultimo(), voci = m('legGruppi')(b.doc, l)[0].voci;
  assert.deepEqual(semplice(voci.map(v => [v.descrizione, v.conteggio, Math.round(v.superficie)])), [['Parquet a spina di pesce', 2, 18], ['Piastrelle 60 x 60, modulo 0,60 x 0,60 m', 1, 9], ['Piastrelle 60 x 60, modulo 0,30 x 0,30 m', 1, 9], [voci[3].descrizione, 1, 9]]);
  for (const nome of Object.keys(m('TEX_PRONTE'))) for (const scala of [20, 100, 1000]) {
    const def = m('texPronta')(nome), q = { x1: 5, y1: 5, x2: 5 + 0.012 * scala, y2: 5 + 0.0072 * scala }, prim = m('texCampione')(def, { angolo: 0 })(q, { ...b.doc, scala });
    assert.ok(prim.length > 2 && prim.length < 2500, nome + ' 1:' + scala + ': ' + prim.length);
    assert.ok(!prim.some(p => p.riempi === 'campitura'), nome + ' 1:' + scala + ' è una tinta');
    const r = prim.reduce((x, p) => m('rqUnisci')(x, m('primIngombro')(p)), m('rqVuoto')());
    assert.ok(r.x1 > q.x1 - 1e-6 && r.x2 < q.x2 + 1e-6 && r.y1 > q.y1 - 1e-6 && r.y2 < q.y2 + 1e-6, nome + ' esce dalla casella');
  }
  const prima = b.prim(l).length;
  b.fai('texturecrea', { nome: 'PIASTRELLE-60X60', modello: 'piastrelle', misure: 'largo=0,10 alto=0,10', titolo: 'Piastrelline' });
  assert.ok(b.prim(l).some(p => p.testo && p.testo.startsWith('Piastrelline')), 'la legenda si rifà quando cambia la texture');
  assert.ok(prima > 20);
});

test('spessore: una texture nuova parte con la penna sottile; si sceglie un\'altra penna o quella del lucido', () => {
  const b = banchetto(), { m } = b, punti = [[0, 0], [3, 0], [3, 3], [0, 3]], metti = altro => { const r = b.esegui('texture', { texture: 'texture:PIASTRELLE-60X60', punti, ...altro }); assert.ok(r.ok, r.errore); return b.doc.oggetti.at(-1); };
  assert.equal(metti({}).penna, 0.05); assert.equal(metti({ penna: 0.18 }).penna, 0.18);
  const dalLucido = metti({ penna: 0 }); assert.equal('penna' in dalLucido && dalLucido.penna !== undefined, false);
  // cambiare solo la scala non tocca lo spessore
  b.esegui('cambiatexture', { oggetti: [dalLucido.id], scala: 2 }); assert.equal(m('docOggetto')(b.doc, dalLucido.id).penna, undefined);
});
