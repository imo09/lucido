// AFFIDABILITÀ E DISEGNI GRANDI, senza browser: l'indice delle posizioni e i conti tenuti da parte dicono sempre ciò che direbbe un disegno riletto da capo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { banchetto, semplice } from './carica.mjs';

// numeri a caso, ma sempre gli stessi
const sorte = seme => () => { seme = seme + 0x6D2B79F5 | 0; let t = Math.imul(seme ^ seme >>> 15, 1 | seme); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// un disegno misto di n oggetti, con muri che si toccano, porte, quote, testi con l'altezza sulla carta, blocchi dentro blocchi
function misto(b, n, caso) {
  const { lavoro } = b, fra = (a, z) => a + caso() * (z - a), punto = () => [fra(0, 120), fra(0, 90)];
  lavoro.registro.esegui('Prepara', t => {
    t.lucido.aggiungi({ nome: 'A', colore: 'blu' }); t.lucido.aggiungi({ nome: 'B', colore: 'rosso' });
    t.blocco.aggiungi({ nome: 'SEDIA', oggetti: [{ id: 'b1', tipo: 'polilinea', lucido: 'l0', punti: [[0, 0], [0.5, 0], [0.5, 0.5], [0, 0.5]], chiusa: true }] });
    t.blocco.aggiungi({ nome: 'TAVOLO', oggetti: [{ id: 'b1', tipo: 'cerchio', lucido: 'l0', centro: [0, 0], raggio: 0.6 }, { id: 'b2', tipo: 'inserimento', lucido: 'l0', blocco: 'SEDIA', pos: [1, 0] }] });
    for (let i = 0; i < n; i++) t.aggiungi(nuovo(lavoro.doc, caso, punto, fra));
  });
}
function nuovo(doc, caso, punto, fra) {
  const lucido = doc.lucidi[Math.floor(caso() * doc.lucidi.length)].id, p = punto(), q = [p[0] + fra(-4, 4), p[1] + fra(-4, 4)], che = caso();
  if (che < 0.35) return { tipo: 'linea', lucido, da: p, a: q };
  if (che < 0.45) return { tipo: 'polilinea', lucido, punti: [p, q, [q[0] + 1, q[1]]], chiusa: caso() < 0.5 };
  if (che < 0.52) return { tipo: 'cerchio', lucido, centro: p, raggio: fra(0.1, 2) };
  if (che < 0.6) { const da = fra(0, 360); return { tipo: 'arco', lucido, centro: p, raggio: fra(0.5, 6), da, a: (da + fra(10, 90)) % 360 }; }
  if (che < 0.7) return { tipo: 'testo', lucido, pos: p, testo: 'Vano ' + Math.floor(caso() * 100), angolo: fra(0, 90), ...(caso() < 0.5 ? { altezzaCarta: 2.5 } : {}) };
  if (che < 0.8) return { tipo: 'inserimento', lucido, blocco: caso() < 0.5 ? 'SEDIA' : 'TAVOLO', pos: p, angolo: fra(0, 360) };
  if (che < 0.88) { const muri = doc.oggetti.filter(o => o.tipo === 'muro'), da = muri.length && caso() < 0.7 ? muri[Math.floor(caso() * muri.length)].a : p; return { tipo: 'muro', lucido, da, a: [da[0] + fra(1, 4), da[1] + fra(1, 4)], spessore: 0.3 }; }
  if (che < 0.92) { const muri = doc.oggetti.filter(o => o.tipo === 'muro'); if (muri.length) { const w = muri[Math.floor(caso() * muri.length)]; return { tipo: 'finestra', lucido, muro: w.id, pos: [(w.da[0] + w.a[0]) / 2, (w.da[1] + w.a[1]) / 2], larghezza: 0.6 }; } }
  if (che < 0.97) return { tipo: 'quota', lucido, da: p, a: q, linea: [p[0], p[1] + 1] };
  return { tipo: 'retta', lucido, pos: p, angolo: fra(0, 180) };
}

// confronta(m, doc): lo stesso disegno, letto da capo e guardato tutto, deve dare gli stessi ingombri e gli stessi oggetti in ogni riquadro
function confronta(m, doc, caso, dove) {
  const fresco = JSON.parse(JSON.stringify(doc)), ingombro = m('oggettoIngombro'), vicini = m('indVicini'), tocca = m('rqSiToccano');
  const conti = fresco.oggetti.map(o => ingombro(fresco, o));
  doc.oggetti.forEach((o, i) => assert.deepEqual(semplice(ingombro(doc, o)), semplice(conti[i]), dove + ': ingombro di ' + o.id + ' (' + o.tipo + ')'));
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
  confronta(m, doc, caso, 'appena nato');
  assert.ok(m('indVicini')(doc, { x1: 10, y1: 10, x2: 12, y2: 12 }).length < doc.oggetti.length / 4, 'l\'indice lascia fuori quasi tutto');
  const mosse = {
    aggiungi: t => { for (let i = 0; i < 5; i++) t.aggiungi(nuovo(t.doc, caso, punto, fra)); },
    togli: t => { for (let i = 0; i < 3; i++) t.togli(uno(t.doc).id); },
    sposta: t => { for (let i = 0; i < 4; i++) { const o = uno(t.doc), nuovo = m('oggettoTrasformato')(t.doc, o, m('matTrasla')(fra(-9, 9), fra(-9, 9))), campi = {}; for (const k of Object.keys(m('TIPI')[o.tipo].campi)) campi[k] = nuovo[k]; t.cambia(o.id, campi); } },
    muro: t => { const muri = t.doc.oggetti.filter(o => o.tipo === 'muro'); if (muri.length) t.cambia(muri[Math.floor(caso() * muri.length)].id, { spessore: fra(0.1, 0.6) }); },
    scala: t => t.documento({ scala: [20, 50, 100, 200][Math.floor(caso() * 4)] }),
    lucido: t => { const l = t.doc.lucidi[1 + Math.floor(caso() * 2)]; t.lucido.cambia(l.id, { visibile: !l.visibile }); },
    cambiaLucido: t => t.cambia(uno(t.doc).id, { lucido: t.doc.lucidi[1].id }),
    blocco: t => t.op({ su: 'blocchi', fa: 'cambia', id: 'SEDIA', campi: { oggetti: [{ id: 'b1', tipo: 'cerchio', lucido: 'l0', centro: [0, 0], raggio: fra(0.2, 3) }] } })
  };
  const nomi = Object.keys(mosse);
  for (let giro = 0; giro < 90; giro++) {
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
  }
});
