// AFFIDABILITÀ E DISEGNI GRANDI, senza browser: l'indice delle posizioni e i conti tenuti da parte dicono sempre ciò che direbbe un disegno riletto da capo.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { banchetto, semplice, nucleo, magazzinoFinto, RADICE } from './carica.mjs';
import { leggiCarattere } from '../strumenti/caratteri.mjs';

// numeri a caso, ma sempre gli stessi
const sorte = seme => () => { seme = seme + 0x6D2B79F5 | 0; let t = Math.imul(seme ^ seme >>> 15, 1 | seme); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// un disegno misto di n oggetti, con muri dritti e curvi che si toccano, pilastri, porte e finestre di ogni genere, quote, testi con l'altezza sulla carta, blocchi dentro blocchi
function misto(b, n, caso) {
  const { lavoro } = b, fra = (a, z) => a + caso() * (z - a), punto = () => [fra(0, 120), fra(0, 90)];
  lavoro.registro.esegui('Prepara', t => {
    t.lucido.aggiungi({ nome: 'A', colore: 'blu' }); t.lucido.aggiungi({ nome: 'B', colore: 'rosso' });
    t.blocco.aggiungi({ nome: 'SEDIA', oggetti: [{ id: 'b1', tipo: 'polilinea', lucido: 'l0', punti: [[0, 0], [0.5, 0], [0.5, 0.5], [0, 0.5]], chiusa: true }], dettagli: { 200: [{ tipo: 'linea', lucido: 'l0', da: [0, 0], a: [0.5, 0.2] }] } });
    t.blocco.aggiungi({ nome: 'TAVOLO', oggetti: [{ id: 'b1', tipo: 'cerchio', lucido: 'l0', centro: [0, 0], raggio: 0.6 }, { id: 'b2', tipo: 'inserimento', lucido: 'l0', blocco: 'SEDIA', pos: [1, 0] }] });
    for (let i = 0; i < n; i++) t.aggiungi(nuovo(lavoro.doc, caso, punto, fra, b.m));
  });
}
// ciò che ne segue altri: una figura con i lati curvi, il tratteggio del suo contorno, la quota fra due suoi punti, il raggio, l'angolo fra due suoi lati
function seguaci(t, caso, punto, fra, m) {
  const doc = t.doc, p = punto(), lucido = doc.lucidi[Math.floor(caso() * doc.lucidi.length)].id, base = { lucido, ...(caso() < 0.5 ? { stile: 'Minuto' } : {}) }, punti = [p, [p[0] + fra(2, 5), p[1]], [p[0] + fra(3, 5), p[1] + fra(2, 4)], [p[0], p[1] + fra(2, 4)]];
  const figura = t.aggiungi({ tipo: 'polilinea', lucido, punti, archi: [0, fra(0.1, 0.9), 0, 0], chiusa: true }), isola = t.aggiungi({ tipo: 'cerchio', lucido, centro: [p[0] + 1, p[1] + 1], raggio: 0.4 }), area = m('disAreaDaOggetti')(doc, { contorno: punti }, [figura], [isola]);
  t.aggiungi(semplice({ tipo: 'tratteggio', lucido, contorno: area.contorno, archi: area.archi, isole: area.isole, motivo: 'linee', passo: 0.3, angolo: 45, segue: { contorno: [figura], isole: [isola] } }));
  const quote = [{ tipo: 'quota', da: punti[0], a: punti[1], linea: [p[0], p[1] - 1] }, { tipo: 'quota-raggiale', centro: [p[0] + 1, p[1] + 1], raggio: 0.4, linea: [p[0] + 2, p[1] + 2], diametro: caso() < 0.5 }, { tipo: 'quota-angolare', vertice: punti[0], da: punti[1], a: punti[3], linea: [p[0] + 1, p[1] + 1] }];
  for (const q of quote) t.aggiungi(semplice({ ...q, ...base, altezzaCarta: 2.5, segue: m('disLega')(doc, q) }));
}
function nuovo(doc, caso, punto, fra, m) {
  const lucido = doc.lucidi[Math.floor(caso() * doc.lucidi.length)].id, p = punto(), q = [p[0] + fra(-4, 4), p[1] + fra(-4, 4)], che = caso();
  if (che < 0.04) return { tipo: 'tracciato', lucido, segno: ['siepe', 'strada', 'curva-di-livello'][Math.floor(caso() * 3)], punti: [p, q, [q[0] + 2, q[1]]], larghezza: 1, morbida: caso() < 0.5, quota: 12 };
  if (che < 0.06) return { tipo: 'puntoquotato', lucido, pos: p, quota: 3.5 };
  if (che < 0.08) return { tipo: 'tratteggio', lucido, contorno: [p, [p[0] + 2, p[1]], [p[0] + 2, p[1] + 1.5]], motivo: 'linee', passo: 0.2, angolo: 45, ...(caso() < 0.7 ? { superficie: 'prato' } : {}) };
  if (che < 0.35) return { tipo: 'linea', lucido, da: p, a: q };
  if (che < 0.45) return { tipo: 'polilinea', lucido, punti: [p, q, [q[0] + 1, q[1]]], chiusa: caso() < 0.5, ...(caso() < 0.5 ? { archi: [fra(-1.5, 1.5), 0, fra(-1, 1)] } : {}) };
  if (che < 0.52) return { tipo: 'cerchio', lucido, centro: p, raggio: fra(0.1, 2) };
  if (che < 0.6) { const da = fra(0, 360); return { tipo: 'arco', lucido, centro: p, raggio: fra(0.5, 6), da, a: (da + fra(10, 90)) % 360 }; }
  if (che < 0.7) return { tipo: 'testo', lucido, pos: p, testo: 'Vano ' + Math.floor(caso() * 100), angolo: fra(0, 90), ...(caso() < 0.5 ? { altezzaCarta: 2.5 } : {}) };
  if (che < 0.8) return { tipo: 'inserimento', lucido, blocco: caso() < 0.5 ? 'SEDIA' : 'TAVOLO', pos: p, angolo: fra(0, 360) };
  if (che < 0.88) { const muri = doc.oggetti.filter(o => o.tipo === 'muro'), da = muri.length && caso() < 0.7 ? muri[Math.floor(caso() * muri.length)].a : p; return { tipo: 'muro', lucido, da, a: [da[0] + fra(1, 4), da[1] + fra(1, 4)], spessore: 0.3, ...(caso() < 0.4 ? { arco: fra(0.05, 1.6) * (caso() < 0.5 ? -1 : 1) } : {}), filo: ['asse', 'sinistra', 'destra'][Math.floor(caso() * 3)] }; }
  if (che < 0.92) { const muri = doc.oggetti.filter(o => o.tipo === 'muro'); if (muri.length) { const w = muri[Math.floor(caso() * muri.length)], muro = m('edilMuro')(w), mano = caso() < 0.5 ? 'sx' : 'dx', quale = caso();
    const base = { lucido, muro: w.id, larghezza: 0.6, mano, angolo: muro.ang }, tipo = quale < 0.35 ? { tipo: 'finestra' } : { tipo: 'porta', anta: m('EDIL_ANTE')[Math.floor(caso() * 5)], verso: caso() < 0.5 ? 1 : -1, ...(caso() < 0.4 ? { vetrata: true } : {}) };
    return { ...base, ...tipo, ...semplice(m('edilMessa')(muro, { ...base, ...tipo }, muro.L / 2)) }; } }
  if (che < 0.97) {
    const che = caso(), base = { lucido, altezzaCarta: 2.5, ...(caso() < 0.5 ? { stile: 'Minuto', altezzaCarta: undefined } : {}) };
    return semplice(che < 0.4 ? { tipo: 'quota', ...base, da: p, a: q, linea: [p[0], p[1] + 1] } : che < 0.7 ? { tipo: 'quota-raggiale', ...base, centro: p, raggio: fra(0.5, 3), linea: q, diametro: caso() < 0.5 } : { tipo: 'quota-angolare', ...base, vertice: p, da: q, a: [p[0] + 3, p[1] + 1], linea: [p[0] + 2, p[1] + 2] });
  }
  if (che < 0.985) { const muri = doc.oggetti.filter(o => o.tipo === 'muro'), su = muri.length && caso() < 0.8 ? muri[Math.floor(caso() * muri.length)].a : p; return { tipo: 'pilastro', lucido, pos: su, forma: caso() < 0.5 ? 'circolare' : 'rettangolare', larghezza: fra(0.3, 0.8), profondita: 0.5, angolo: fra(0, 90) }; }
  if (che < 0.998) return { tipo: 'nuvola', lucido, punti: caso() < 0.5 ? [p] : [p, [p[0] + 2, p[1]], [p[0] + 2, p[1] + 1], [p[0], p[1] + 1]], nota: 'Da rivedere', numero: '1' };
  return { tipo: 'retta', lucido, pos: p, angolo: fra(0, 180) };
}

// confronta(m, doc): lo stesso disegno, letto da capo e guardato tutto, deve dare gli stessi segni, gli stessi ingombri e gli stessi oggetti in ogni riquadro
function confronta(m, doc, caso, dove) {
  const fresco = JSON.parse(JSON.stringify(doc)), ingombro = m('oggettoIngombro'), primitive = m('oggettoPrimitive'), vicini = m('indVicini'), tocca = m('rqSiToccano');
  const conti = fresco.oggetti.map(o => ingombro(fresco, o));
  doc.oggetti.forEach((o, i) => assert.deepEqual(semplice(ingombro(doc, o)), semplice(conti[i]), dove + ': ingombro di ' + o.id + ' (' + o.tipo + ')'));
  doc.oggetti.forEach((o, i) => { if (['muro', 'porta', 'finestra', 'pilastro', 'inserimento', 'nuvola', 'polilinea', 'tratteggio', 'quota', 'quota-angolare', 'quota-raggiale'].includes(o.tipo)) assert.equal(JSON.stringify(primitive(doc, o)), JSON.stringify(primitive(fresco, fresco.oggetti[i])), dove + ': segni di ' + o.id + ' (' + o.tipo + ')'); });
  for (let i = 0; i < 6; i++) {
    const x = caso() * 130 - 5, y = caso() * 100 - 5, lato = [0.01, 0.5, 5, 20, 80, 1000][i], rq = { x1: x, y1: y, x2: x + lato, y2: y + lato };
    const giusti = fresco.oggetti.filter((o, k) => tocca(conti[k], rq)).map(o => o.id), dati = vicini(doc, rq), trovati = dati.filter(o => tocca(ingombro(doc, o), rq)).map(o => o.id);
    assert.deepEqual([...trovati], giusti, dove + ': riquadro di ' + lato + ' m');
    assert.ok(dati.every(o => m('docOggetto')(doc, o.id) === o), dove + ': gli oggetti dell\'indice sono quelli del disegno');
  }
}

test('indice: dopo ogni operazione a caso, annulla, ripeti, proposta, scala, lucidi e blocchi, è uguale alla scansione completa', () => {
  const b = banchetto(), { m, lavoro, doc } = b, r = lavoro.registro, caso = sorte(20260), fra = (a, z) => a + caso() * (z - a), punto = () => [fra(0, 120), fra(0, 90)], uno = d => d.oggetti[Math.floor(caso() * d.oggetti.length)];
  misto(b, 700, caso);
  const qui = { x1: 10, y1: 10, x2: 12, y2: 12 };
  assert.equal(m('indVicini')(doc, qui), doc.oggetti, 'la prima domanda non costruisce l\'indice: è il primo disegno');
  m('indPrepara')(doc);
  assert.ok(m('IND_DI').has(doc), 'lo si prepara a pagina libera');
  confronta(m, doc, caso, 'appena nato');
  assert.ok(m('indVicini')(doc, qui).length < doc.oggetti.length / 4, 'l\'indice lascia fuori quasi tutto');
  const mosse = {
    aggiungi: t => { for (let i = 0; i < 5; i++) t.aggiungi(nuovo(t.doc, caso, punto, fra, m)); },
    togli: t => { for (let i = 0; i < 3; i++) t.togli(uno(t.doc).id); },
    sposta: t => { for (let i = 0; i < 4; i++) { const o = uno(t.doc), nuovo = m('oggettoTrasformato')(t.doc, o, m('matTrasla')(fra(-9, 9), fra(-9, 9))), campi = {}; for (const k of Object.keys(m('TIPI')[o.tipo].campi)) campi[k] = nuovo[k]; t.cambia(o.id, campi); } },
    muro: t => { const muri = t.doc.oggetti.filter(o => o.tipo === 'muro'); if (muri.length) t.cambia(muri[Math.floor(caso() * muri.length)].id, { spessore: fra(0.1, 0.6) }); },
    curva: t => { const muri = t.doc.oggetti.filter(o => o.tipo === 'muro'); if (muri.length) { const w = muri[Math.floor(caso() * muri.length)]; t.op({ su: 'oggetti', fa: 'cambia', id: w.id, campi: { arco: w.arco && caso() < 0.4 ? undefined : fra(-1.5, 1.5) } }); } },
    pilastro: t => { const muri = t.doc.oggetti.filter(o => o.tipo === 'muro'), pil = t.doc.oggetti.filter(o => o.tipo === 'pilastro'); if (muri.length && pil.length) t.cambia(pil[Math.floor(caso() * pil.length)].id, { pos: muri[Math.floor(caso() * muri.length)].da, larghezza: fra(0.2, 1) }); },
    anta: t => { const porte = t.doc.oggetti.filter(o => o.tipo === 'porta'); if (porte.length) t.cambia(porte[Math.floor(caso() * porte.length)].id, { anta: m('EDIL_ANTE')[Math.floor(caso() * 5)], vetrata: caso() < 0.5 }); },
    scala: t => t.documento({ scala: [20, 50, 100, 200, 500, 2000][Math.floor(caso() * 6)] }),
    lucido: t => { const l = t.doc.lucidi[1 + Math.floor(caso() * 2)]; t.lucido.cambia(l.id, { visibile: !l.visibile }); },
    cambiaLucido: t => t.cambia(uno(t.doc).id, { lucido: t.doc.lucidi[1].id }),
    blocco: t => t.op({ su: 'blocchi', fa: 'cambia', id: 'SEDIA', campi: { oggetti: [{ id: 'b1', tipo: 'cerchio', lucido: 'l0', centro: [0, 0], raggio: fra(0.2, 3) }] } }),
    seguaci: t => { for (let i = 0; i < 3; i++) seguaci(t, caso, punto, fra, m); },
    seguito: t => { const chi = t.doc.oggetti.filter(o => o.segue).flatMap(o => Object.values(o.segue).flat()).filter(id => m('docOggetto')(t.doc, id)); if (chi.length) { const o = m('docOggetto')(t.doc, chi[Math.floor(caso() * chi.length)]), g = caso(); if (g < 0.2) return void t.togli(o.id); if (o.raggio) return void t.cambia(o.id, { raggio: fra(0.1, 0.8) }); if (o.tipo === 'polilinea' && g < 0.6) return void t.cambia(o.id, { archi: o.archi && o.archi.length === o.punti.length ? o.archi.map(a => a && fra(0.1, 1.2)) : undefined }); const nuovo = m('oggettoTrasformato')(t.doc, o, m('matTrasla')(fra(-9, 9), fra(-9, 9))), campi = {}; for (const k of Object.keys(m('TIPI')[o.tipo].campi)) campi[k] = nuovo[k]; t.cambia(o.id, campi); } },
    stile: t => t.op({ su: 'doc', fa: 'cambia', campi: { stiliQuota: caso() < 0.2 ? undefined : [{ nome: 'Minuto', altezzaCarta: fra(1, 6), segno: 'freccia', unita: 'cm', decimali: 1, ...(caso() < 0.5 ? { segnoLungo: fra(0.5, 9), oltre: fra(0, 9), stacco: fra(0, 5), suffisso: ' cm', lungoRif: fra(1, 30), prosegue: fra(0, 9) } : {}) }, ...(caso() < 0.3 ? [{ nome: 'Tratto obliquo', altezzaCarta: fra(1, 6), segno: 'punto', unita: 'm', decimali: 2, prefisso: 'L ' }] : [])] } }),
    dettaglio: t => t.blocco.cambia('SEDIA', { dettagli: { 200: [{ tipo: 'linea', lucido: 'l0', da: [0, 0], a: [fra(0.2, 4), 0.2] }] } }),
    // texture: un'area che ne usa una, la scala e la misura che cambiano, la definizione che cambia sotto ai tratteggi
    texture: t => {
      const suoi = t.doc.oggetti.filter(o => o.tipo === 'tratteggio' && o.texture), g = caso(), p = punto(), nomi = ['PIASTRELLE-60X60', 'PALLADIANA', 'COPPI'], nome = nomi[Math.floor(caso() * 3)];
      if (g < 0.5 || !suoi.length) { t.op({ su: 'doc', fa: 'cambia', campi: { texture: { ...t.doc.texture, [nome]: (t.doc.texture || {})[nome] || semplice(m('texPronta')(nome)) } } }); t.aggiungi({ tipo: 'tratteggio', lucido: t.doc.lucidi[0].id, contorno: [p, [p[0] + fra(1, 4), p[1]], [p[0] + 3, p[1] + fra(1, 3)]], motivo: 'linee', passo: 0.1, angolo: fra(0, 90), texture: nome, fattore: fra(0.5, 2), carta: caso() < 0.3, partenza: [0, 0] }); }
      else if (g < 0.75) t.cambia(suoi[Math.floor(caso() * suoi.length)].id, { fattore: fra(0.5, 3), carta: caso() < 0.5, angolo: fra(0, 180) });
      else { const chi = suoi[Math.floor(caso() * suoi.length)].texture, def = t.doc.texture[chi]; t.op({ su: 'doc', fa: 'cambia', campi: { texture: { ...t.doc.texture, [chi]: { ...semplice(def), sfalso: fra(0, 0.3) } } } }); }
    }
  };
  // ciò che segue è dove sta ciò che è seguito: il tratteggio ha il contorno della sua figura, le quote stanno sui suoi punti
  const seguono = dove => { let quanti = 0; for (const o of doc.oggetti) if (o.tipo === 'tratteggio' && o.segue && o.segue.contorno.every(id => m('docOggetto')(doc, id))) { const area = m('disAreaDaOggetti')(doc, o, o.segue.contorno, (o.segue.isole || []).filter(id => m('docOggetto')(doc, id))); assert.ok(m('disStessaArea')(area, o), dove + ': il tratteggio ' + o.id + ' segue il contorno'); quanti++; } return quanti; };
  const nomi = Object.keys(mosse);
  let seguiti = 0, conTexture = 0;
  for (let giro = 0; giro < 130; giro++) {
    const che = caso(), nome = nomi[Math.floor(caso() * nomi.length)];
    if (che < 0.15 && r.fatti.length > 1) { r.annulla(); confronta(m, doc, caso, giro + ' annulla'); }
    else if (che < 0.25) { r.ripeti(); confronta(m, doc, caso, giro + ' ripeti'); }
    else if (che < 0.4) {
      const p = m('propostaApri')(r, { titolo: 'Prova' });
      p.registro.esegui(nome, mosse[nome]);
      confronta(m, p.doc, caso, giro + ' in proposta, ' + nome); confronta(m, doc, caso, giro + ' il disegno vero sotto la proposta');
      if (caso() < 0.5) p.accetta(); else p.rifiuta();
      confronta(m, doc, caso, giro + ' dopo la proposta');
    } else { r.esegui(nome, mosse[nome]); confronta(m, doc, caso, giro + ' ' + nome); }
    seguiti += seguono(giro + ' ' + nome); conTexture += doc.oggetti.filter(o => o.texture).length;
  }
  assert.ok(seguiti > 200, 'la prova passa davvero da oggetti che ne seguono altri: ' + seguiti);
  assert.ok(conTexture > 100, 'e dalle texture: ' + conTexture);
});

// ---------- copia di sicurezza con gli allegati ----------
const conMagazzino = () => { const m = nucleo({ Blob, TextEncoder, TextDecoder }), dep = magazzinoFinto(); m('magazzinoUsa')(dep); return { m, dep }; };
const byte = (n, v) => new Uint8Array(n).fill(v);
async function disegnoConSfondo(m, nome, dati) {
  const doc = m('docNuovo')(nome), id = await m('allegatoMetti')({ disegno: doc.id, nome: nome + '.png', tipo: 'image/png', dati, creato: 1000 });
  m('registroNuovo')(doc).esegui('Sotto', t => t.sottofondo.aggiungi({ genere: 'immagine', allegato: id, nome, pos: [0, 0], larghezza: 10 }));
  await m('magazzinoSalva')(doc);
  return { doc, id };
}

test('copia con gli allegati: andata e ritorno con gli stessi id e gli stessi byte; quella senza e quella di prima si leggono ancora', async () => {
  const { m } = conMagazzino(), a = await disegnoConSfondo(m, 'Pianta', new Blob([byte(3000, 7)])), b = await disegnoConSfondo(m, 'Prospetto', byte(500, 9).buffer);
  await m('allegatoMetti')({ disegno: 'dEliminato', nome: 'orfano.png', dati: byte(10, 1).buffer });
  const disegni = (await m('magazzinoTutti')()).disegni, testo = m('pacchetto')(m('datiNuovi')(), disegni), voci = m('copAllegatiDi')(disegni, await m('allegatiTutti')());
  assert.deepEqual([...voci.map(v => v.id)].sort(), [a.id, b.id].sort(), 'l\'allegato di un disegno eliminato resta fuori');
  const { pezzi, mancanti } = await m('copComponi')(testo, voci, m('allegatoLeggi')), file = new Blob(pezzi);
  assert.equal(mancanti, 0);
  assert.ok(Math.abs(file.size - Buffer.byteLength(testo) - 3500) < 800, 'il peso detto prima è quello vero');
  // su un altro dispositivo
  const altro = conMagazzino().m, letto = await altro('copApri')(file);
  assert.deepEqual([letto.disegni.length, letto.allegati.length, letto.dati.schema], [2, 2, 1]);
  assert.equal(await altro('copMetti')(altro('copDaMettere')(letto.allegati, letto.disegni, [])), true);
  for (const [chi, n, v] of [[a, 3000, 7], [b, 500, 9]]) {
    const r = await altro('allegatoLeggi')(chi.id);
    assert.deepEqual([r.disegno, r.creato, r.peso, Buffer.from(await r.dati.arrayBuffer()).equals(Buffer.from(byte(n, v)))], [chi.doc.id, 1000, n, true]);
  }
  assert.equal(altro('copDaMettere')(letto.allegati, letto.disegni, await altro('allegatiTutti')()).length, 0, 'ciò che c\'è già non si riscrive');
  // la copia di prima, senza allegati
  const vecchia = await altro('copApri')(new Blob([testo]));
  assert.deepEqual([vecchia.disegni.length, vecchia.allegati.length], [2, 0]);
  // file rovinati: ognuno con il suo motivo
  await assert.rejects(altro('copApri')(file.slice(0, file.size - 5)), /File incompleto: mancano allegati/);
  await assert.rejects(altro('copApri')(new Blob(['LUCIDOCOPIA 2 10\n{}'])), /Copia più nuova/);
  await assert.rejects(altro('copApri')(new Blob(['LUCIDOCOPIA 1 4\nboh!'])), /non si legge/);
});

test('copia: se gli allegati non ci stanno tutti non ne entra nessuno', async () => {
  const { m, dep } = conMagazzino(), pezzo = id => ({ id, disegno: 'd1', nome: id, tipo: '', creato: 1, dati: new Blob([byte(5, 1)]) }), vera = dep.scrivi;
  let volte = 0;
  dep.scrivi = async (voci, se) => { if (voci[0][2] !== undefined && ++volte === 3) throw new Error('pieno'); return vera(voci, se); };
  assert.equal(await m('copMetti')([pezzo('a1'), pezzo('a2'), pezzo('a3')]), false);
  assert.equal(dep.negozi.allegati.size, 0);
});

test('promemoria: solo se si è disegnato dopo l\'ultima copia, dopo i giorni scelti, una volta al giorno', () => {
  const vecchia = conMagazzino().m('copVecchia'), G = 86400000, ora = 100 * G, v = (creato, modificato, oggetti = 5) => ({ creato: creato * G, modificato: modificato * G, oggetti });
  assert.equal(vecchia([], {}, 14, ora), 0);
  assert.equal(vecchia([v(50, 50, 0)], {}, 14, ora), 0, 'un disegno vuoto non conta');
  assert.equal(vecchia([v(80, 99)], {}, 14, ora), 20, 'mai fatta una copia: contano i giorni dal primo disegno');
  assert.equal(vecchia([v(90, 99)], {}, 14, ora), 0);
  assert.equal(vecchia([v(10, 99)], { quando: 70 * G }, 14, ora), 30);
  assert.equal(vecchia([v(10, 60)], { quando: 70 * G }, 14, ora), 0, 'nulla di nuovo dopo la copia');
  assert.equal(vecchia([v(10, 99)], { quando: 70 * G, ricordato: 99.5 * G }, 14, ora), 0, 'già detto oggi');
  assert.equal(vecchia([v(10, 99)], { quando: 70 * G }, 0, ora), 0, 'Mai');
});

// ---------- proposta e conversazione in attesa ----------
const attesaFinta = () => { const mappa = new Map(); return { mappa, leggi: async (n, k) => mappa.get(k), tutti: async () => [...mappa.values()], scrivi: async voci => { for (const [, k, v] of voci) if (v === undefined) mappa.delete(k); else mappa.set(k, v); } }; };

test('proposta in attesa: scritta e riaperta dà lo stesso disegno, i campi tolti restano tolti, e chi ascolta ha una notizia sola', async () => {
  const b = banchetto(), { m, lavoro, doc } = b, caso = sorte(7);
  misto(b, 60, caso);
  const colorata = doc.oggetti.find(o => o.tipo === 'linea');
  lavoro.registro.esegui('Colore', t => t.cambia(colorata.id, { colore: 'rosso' }));
  const p = m('propostaApri')(lavoro.registro, { titolo: 'Assistente: prova', fonte: 'assistente' });
  p.registro.esegui('Linea', t => { t.aggiungi({ tipo: 'linea', da: [0, 0], a: [3, 0] }); t.op({ su: 'oggetti', fa: 'cambia', id: colorata.id, campi: { colore: undefined } }); });
  p.registro.esegui('Via', t => t.togli(doc.oggetti[5].id));
  const testo = JSON.stringify(m('attesaProposta')(p)), voluto = semplice(p.doc.oggetti);
  // la pagina si ricarica: un altro ambiente, lo stesso disegno riletto
  const n = nucleo(), altro = n('lavoroNuovo')(n('docControlla')(JSON.parse(JSON.stringify(doc))));
  let notizie = 0;
  altro.registro.ascolta(e => { if (e.tipo === 'proposta') notizie++; });
  const q = n('attesaRiapri')(altro.registro, JSON.parse(testo));
  assert.deepEqual(semplice(q.doc.oggetti), voluto);
  assert.equal('colore' in q.doc.oggetti.find(o => o.id === colorata.id), false);
  assert.deepEqual([q.titolo, q.fonte, q.operazioni(), notizie, q.superata()], ['Assistente: prova', 'assistente', 3, 1, false]);
  q.accetta();
  assert.deepEqual(semplice(altro.doc.oggetti), voluto);
  assert.equal(altro.registro.fatti.length, 1, 'un passo solo da annullare');
  // un disegno in cui i passi non si applicano più: nessuna proposta, niente a metà
  const vuoto = n('lavoroNuovo')(n('docNuovo')('Altro'));
  assert.equal(n('attesaRiapri')(vuoto.registro, JSON.parse(testo)), null);
  assert.deepEqual([vuoto.registro.proposta, vuoto.doc.oggetti.length], [null, 0]);
});

test('conversazione in attesa: mai la chiave, un\'immagine una volta sola, si cancella', async () => {
  const m = nucleo(), dep = attesaFinta(), chiave = 'sk-ant-chiave-di-prova-0123456789', foto = 'A'.repeat(5000);
  m('attesaUsa')(dep);
  const conversazione = { titolo: 'x', verifiche: [], allegati: [{ genere: 'immagine', nome: 'foto', dati: foto }], messaggi: [
    { role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: foto } }, { type: 'text', text: 'la mia chiave è ' + chiave }] },
    { role: 'assistant', content: [{ type: 'thinking', thinking: 'boh', signature: 'firma' }, { type: 'text', text: 'ok' }] }] };
  assert.equal(await m('attesaScrivi')({ id: 'd1', proposta: null, conversazione, voci: [{ tipo: 'io', testo: chiave, allegati: [] }] }, chiave), true);
  const scritto = dep.mappa.get('d1');
  assert.equal(scritto.includes(chiave), false);
  assert.ok(scritto.length < 6500, 'l\'immagine è scritta una volta: ' + scritto.length);
  const letta = await m('attesaLeggi')('d1');
  assert.equal(letta.conversazione.messaggi[0].content[0].source.data, foto);
  assert.deepEqual(semplice(letta.conversazione.messaggi[1]), conversazione.messaggi[1], 'i blocchi del servizio tornano com\'erano');
  assert.equal(await m('attesaSvuota')(), true);
  assert.deepEqual([dep.mappa.size, await m('attesaLeggi')('d1')], [0, null]);
});

// ---------- ingombro dei testi sul carattere vero ----------
test('caratteri: la tabella delle larghezze è quella del file del carattere; accenti, segni che mancano, orientali, testo vuoto', () => {
  const m = nucleo(), veri = leggiCarattere(fs.readFileSync(path.join(RADICE, 'font', 'SpaceGrotesk-400.woff2'))), largo = t => Math.round(m('carLargo')(t, 0.72) * 1000);
  assert.ok(veri.size > 200);
  for (const [c, w] of veri) if (!/[\p{M}\p{C}\p{Z}]/u.test(c) || c === ' ') assert.equal(largo(c), w, 'U+' + c.charCodeAt(0).toString(16) + ': la tabella non è più quella del file, si rifà con strumenti/caratteri.mjs');
  assert.deepEqual([largo('E\u0300'), largo('\u2265'), largo('\u4e2d'), largo('')], [563, 620, 1000, 0]);
  const vuoto = m('primIngombro')({ p: 'testo', pos: [0, 0], testo: '', h: 1, angolo: 0, all: 'sx' });
  assert.ok(vuoto.x2 > 0.2, 'un testo vuoto si riesce ancora a prendere');
  // prima ogni carattere valeva 0,60 dell'altezza: una scritta stretta era troppo larga, una larga usciva dal suo riquadro
  const riquadro = t => { const r = m('primIngombro')({ p: 'testo', pos: [0, 0], testo: t, h: 1, angolo: 0, all: 'centro' }); return [r.x1, r.y1, r.x2, r.y2].map(v => Math.round(v * 100) / 100); };
  assert.deepEqual([riquadro('illi'), riquadro('MWMW'), riquadro('\u00c8 p')], [[-0.68, -0.2, 0.68, 1.03], [-2.42, -0.2, 2.42, 1.03], [-1.02, -0.31, 1.02, 1.33]]);
});

test('legende: quella che legge una finestra di tavola segue ogni passo e dà le stesse voci di un disegno letto da capo', () => {
  const b = banchetto(), { m, lavoro, doc } = b, r = lavoro.registro, caso = sorte(99), fra = (a, z) => a + caso() * (z - a), punto = () => [fra(0, 120), fra(0, 90)], uno = () => doc.oggetti[Math.floor(caso() * doc.oggetti.length)];
  misto(b, 250, caso);
  b.esegui('tavola', { azione: 'nuova', nome: 'Pianta' });
  const t0 = doc.tavole[0]; r.esegui('Due finestre', t => t.tavola.cambia(t0.id, { finestre: [...t0.finestre, { ...t0.finestre[0], id: 'f9' }] }));
  const id = r.esegui('Legenda', t => t.aggiungi({ tipo: 'legenda', pos: [200, 0], fonti: ['muri', 'aperture', 'aree', 'tracciati', 'simboli', 'linee', 'lucidi', 'vani'], conteggio: true, da: { tavola: t0.id } }));
  const legenda = d => d.oggetti.find(o => o.tipo === 'legenda'), voci = d => semplice(m('legGruppi')(d, legenda(d)).map(g => [g.titolo, g.voci.map(v => [v.descrizione, v.conteggio, v.lunghezza && v.lunghezza.toFixed(3)])]));
  assert.ok(voci(doc).flatMap(g => g[1]).length > 5);
  const mosse = [t => t.aggiungi(nuovo(doc, caso, punto, fra, m)), t => { const o = uno(); if (o.tipo !== 'legenda') t.togli(o.id); }, t => t.cambia(uno().id, { colore: 'verde' }), t => t.lucido.cambia(doc.lucidi[1].id, { visibile: !doc.lucidi[1].visibile }), t => t.documento({ scala: [50, 200][Math.floor(caso() * 2)] }),
    t => t.tavola.cambia(t0.id, { finestre: doc.tavole[0].finestre.map(f => ({ ...f, scala: [100, 200, 1000][Math.floor(caso() * 3)] })) }), t => t.cambia(legenda(doc).id, { pos: punto() })];
  for (let giro = 0; giro < 60; giro++) {
    if (caso() < 0.2 && r.fatti.length > 4) r.annulla(); else r.esegui('Passo', mosse[Math.floor(caso() * mosse.length)]);
    assert.deepEqual(voci(doc), voci(JSON.parse(JSON.stringify(doc))), 'giro ' + giro);
  }
});

test('muri curvi e pilastri: l\'incontro a T contro l\'arco si apre, un pilastro copre i bordi solo finché il suo lucido è acceso, ci si aggancia al centro dell\'arco', () => {
  const { m, lavoro, doc } = banchetto(), r = lavoro.registro, prim = o => semplice(m('oggettoPrimitive')(doc, m('docOggetto')(doc, o)));
  let curvo, piatto, dritto, pilastro, lucido;
  r.esegui('Muri', t => {
    for (let i = 0; i < 450; i++) t.aggiungi({ tipo: 'muro', da: [i % 30 * 3, 200 + Math.floor(i / 30) * 3], a: [i % 30 * 3 + 2, 200 + Math.floor(i / 30) * 3], spessore: 0.2 });
    curvo = t.aggiungi({ tipo: 'muro', da: [0, 0], a: [10, 0], arco: -1, spessore: 0.3 });      // mezzo giro: la cima è a 5 m dalla linea dei due capi
    piatto = t.aggiungi({ tipo: 'muro', da: [40, 0], a: [50, 0], arco: 0.3, spessore: 0.3 });   // il centro è lontano dal suo ingombro
    lucido = t.lucido.aggiungi({ nome: 'PILASTRI', colore: 'rosso' });
  });
  const archi = () => prim(curvo).filter(x => x.p === 'arco').length;
  m('indVicini')(doc, { x1: 0, y1: 0, x2: 1, y2: 1 });   // dalla seconda domanda risponde l'indice
  assert.equal(archi(), 2, 'le due facce intere');
  r.esegui('T', t => { dritto = t.aggiungi({ tipo: 'muro', da: [5, 5], a: [5, 9], spessore: 0.3 }); });
  assert.equal(archi(), 3, 'la faccia di fuori è aperta dove arriva il muro dritto');
  assert.equal(prim(dritto).filter(x => !x.riempi).length, 3, 'e il muro dritto non ha la testa dalla parte dell\'arco');
  r.esegui('Via', t => t.togli(dritto));
  assert.equal(archi(), 2);
  r.esegui('Pilastro', t => { pilastro = t.aggiungi({ tipo: 'pilastro', pos: [5, 5], larghezza: 0.5, profondita: 0.5, lucido }); });
  assert.equal(archi(), 4, 'il pilastro copre tutte e due le facce');
  r.esegui('Spegni', t => t.lucido.cambia(lucido, { visibile: false }));
  assert.equal(archi(), 2, 'un pilastro che non si vede non copre nulla');
  r.esegui('Accendi', t => t.lucido.cambia(lucido, { visibile: true }));
  assert.equal(archi(), 4);
  r.annulla(); assert.equal(archi(), 2);
  r.ripeti(); r.esegui('Sposta', t => t.cambia(pilastro, { pos: [5, 20] })); assert.equal(archi(), 2);
  const c = semplice(m('edilArco')(m('docOggetto')(doc, piatto)).c), preso = m('aggTrova')(doc, [c[0] + 0.02, c[1]], 0.1);
  assert.ok(c[1] > 2 && m('oggettoIngombro')(doc, m('docOggetto')(doc, piatto)).y2 < 2);
  assert.deepEqual([preso && preso.tipo, preso && preso.id], ['centro', piatto]);
  assert.ok(m('indVicini')(doc, { x1: 4.9, y1: 5, x2: 5.1, y2: 5.1 }).some(o => o.id === curvo), 'la cima dell\'arco è nell\'indice');
  // una polilinea con un lato appena curvo: il suo centro è lontano dall'ingombro, ma ci si aggancia lo stesso
  let lato; r.esegui('Lato', t => { lato = t.aggiungi({ tipo: 'polilinea', punti: [[70, 0], [80, 0], [80, -1]], archi: [0.2, 0, 0] }); });
  const [cp] = semplice(m('indCentri')(m('docOggetto')(doc, lato))), lontano = m('aggTrova')(doc, [cp[0], cp[1] + 0.02], 0.1);
  assert.ok(cp[1] > 10);
  assert.deepEqual([lontano && lontano.tipo, lontano && lontano.id], ['centro', lato]);
});

test('copia con allegati e blocchi personali insieme: su un altro dispositivo tornano gli uni e gli altri; le copie di prima, con solo gli uni, solo gli altri o nessuno dei due, si aprono', async () => {
  const dispositivo = () => { const voci = new Map(), m = nucleo({ Blob, TextEncoder, TextDecoder, localStorage: { getItem: k => voci.get(k) ?? null, setItem: (k, v) => void voci.set(k, String(v)), removeItem: k => void voci.delete(k) } }); m('magazzinoUsa')(magazzinoFinto()); return m; };
  const blocco = (nome, raggio) => ({ nome, base: [0, 0], oggetti: [{ tipo: 'cerchio', centro: [0, 0], raggio }] }), valore = (...b) => ({ versione: 1, blocchi: Object.fromEntries(b.map(x => [x.nome, x])), storia: {} });
  const suoi = m => Object.values(m('libQui')().blocchi).map(b => b.nome).sort();
  const m = dispositivo(), a = await disegnoConSfondo(m, 'Pianta', new Blob([byte(3000, 7)]));
  assert.equal(m('libCopiaMetti')(valore(blocco('STUFA', 1), blocco('SCALEO', 2)), true), true);
  const disegni = (await m('magazzinoTutti')()).disegni, voci = await m('allegatiTutti')(), fai = async (testo, con) => con ? new Blob((await m('copComponi')(testo, voci, m('allegatoLeggi'))).pezzi) : new Blob([testo]);
  const testo = libreria => m('pacchetto')(m('datiNuovi')(), disegni, [{ id: 'dx', testo: 'rovinato' }], undefined, libreria);
  for (const [libreria, con] of [[m('libCopia')(), true], [m('libCopia')(), false], [undefined, true], [undefined, false]]) {
    const altro = dispositivo(), letto = await altro('copApri')(await fai(testo(libreria), con));
    altro('libCopiaMetti')(valore(blocco('LANTERNA', 5)), true);
    assert.deepEqual([letto.disegni.length, letto.allegati.length, !!letto.libreria], [1, con ? 1 : 0, !!libreria]);
    assert.equal(altro('libCopiaNovita')(letto.libreria), libreria ? '2 blocchi personali nuovi' : '');
    if (letto.libreria) assert.equal(altro('libCopiaMetti')(letto.libreria, false), true);
    assert.equal(await altro('copMetti')(altro('copDaMettere')(letto.allegati, letto.disegni, [])), true);
    assert.deepEqual([suoi(altro), (await altro('allegatiTutti')()).map(v => v.id)], [libreria ? ['LANTERNA', 'SCALEO', 'STUFA'] : ['LANTERNA'], con ? [a.id] : []]);
  }
  assert.deepEqual([m('copElenco')(['a']), m('copElenco')(['a', 'b']), m('copElenco')(['a', 'b', 'c'])], ['a', 'a e b', 'a, b e c']);
});
