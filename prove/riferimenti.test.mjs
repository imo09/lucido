// Prove del modulo dei RIFERIMENTI E SOTTOFONDI senza browser: misure e scala, messa in scala e allineamento, ritaglio, comandi nei
// tre modi, disegni collegati (annidati, mancanti, circolari), unione, tracciati di un PDF letti con il lettore vero, pacco con allegati.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { banchetto, nucleo, semplice, magazzinoFinto, RADICE } from './carica.mjs';
import { pdfMinimo } from './riferimenti-pdf.mjs';

const AMBIENTE = { TextEncoder, TextDecoder, Blob };
const vicino = (a, b, tolleranza = 1e-6) => assert.ok(Math.abs(a - b) <= tolleranza, `${a} non è ${b}`);
const puntiVicini = (a, b, tolleranza = 1e-6) => assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) <= tolleranza, `${a} non è ${b}`);
const uguale = (a, b, messaggio) => assert.deepEqual(semplice(a), b, messaggio);
// un banchetto con un'immagine già letta (3000 x 1500 pixel) e, se serve, messa sotto
function conImmagine(metti = true) {
  const b = banchetto(AMBIENTE);
  b.m('rifContenutoMetti')('a1', { genere: 'immagine', nome: 'rilievo.jpg', tipo: 'image/jpeg', largoPx: 3000, altoPx: 1500 });
  if (metti) assert.equal(b.esegui('sottofondo', { allegato: 'a1' }).ok, true);
  return b;
}
const sotto = (b, i = 0) => b.doc.sottofondi[i];
// dove finisce nel disegno un punto delle misure proprie del contenuto
const nelDisegno = (b, s, p) => semplice(b.m('matPunto')(b.m('rifMatrice')(s), p));

test('misure di partenza: immagine come scansione alla scala del disegno, pagina di PDF dal suo foglio, scala letta dalle scritte', () => {
  const m = nucleo();
  const img = m('rifMisureImmagine')(3000, 1500, 100);
  vicino(img.larghezza, 50.8); vicino(img.altezza, 25.4);   // 3000 pixel a 150 punti per pollice sono 20 pollici, cioè 50,80 m in scala 1:100
  const pdf = m('rifMisurePdf')(1190.55, 841.89, 50);
  vicino(pdf.larghezza, 21, 1e-3); vicino(pdf.altezza, 14.85, 1e-3);   // un A3 in scala 1:50
  assert.deepEqual([m('rifFoglio')(1190.55, 841.89), m('rifFoglio')(595.28, 841.89), m('rifFoglio')(2383.94, 1683.78), m('rifFoglio')(700, 500)], ['A3 orizzontale', 'A4 verticale', 'A1 orizzontale', null]);
  const scala = m('rifScalaDaTesti');
  uguale(scala(['PIANTA PIANO TERRA', 'SCALA 1:100']), { scala: 100, incerta: false });
  uguale(scala(['Sc. 1/50', 'particolare 1:10']), { scala: 50, incerta: false }, 'vale la scritta accompagnata dalla parola scala');
  uguale(scala(['pianta 1:100', 'sezione 1:100', 'particolare 1:20']), { scala: 100, incerta: true }, 'più scale: la più frequente, e lo dice');
  assert.equal(scala(['ore 11:50', 'tel. 0461 123456', 'rapporto 1:7']), null);
});

test('SOTTOFONDO mette un\'immagine sotto il disegno: lucido SOTTOFONDI, libero, non entra negli oggetti; si annulla', () => {
  const b = conImmagine(false), { m, doc } = b;
  const esito = b.esegui('sottofondo', { allegato: 'a1', pos: [2, 1], opacita: 30 });
  assert.equal(esito.ok, true, esito.errore);
  const s = sotto(b);
  uguale([s.genere, s.nome, s.allegato, s.disegno, s.pos, s.scala, s.opacita, s.bloccato, s.visibile, m('docLucido')(doc, s.lucido).nome], ['immagine', 'rilievo.jpg', 'a1', null, [2, 1], 1, 0.3, false, true, 'SOTTOFONDI']);
  vicino(s.larghezza, 50.8); vicino(s.altezza, 25.4);
  assert.match(esito.messaggio, /^Sottofondo s\d+ messo: rilievo\.jpg, 50,80 x 25,40 m, misura di partenza da verificare con SFS$/);
  assert.equal(doc.oggetti.length, 0, 'non è un oggetto');
  assert.equal(doc.lucidi.find(l => l.id === doc.corrente).nome, '0', 'il lucido corrente resta quello di prima');
  // un secondo sottofondo usa lo stesso lucido; con la larghezza data entra già della misura voluta
  assert.equal(b.esegui('sottofondo', { allegato: 'a1', nome: 'Seconda', larghezza: 12.7 }).ok, true);
  uguale([doc.lucidi.filter(l => l.nome === 'SOTTOFONDI').length, sotto(b, 1).nome, sotto(b, 1).scala], [1, 'Seconda', 0.25]);
  // errori detti a parole, senza toccare il disegno
  uguale([b.esegui('sottofondo', {}).codice, b.esegui('sottofondo', { allegato: 'a1', disegno: 'x' }).codice, b.esegui('sottofondo', { allegato: 'a1', opacita: 150 }).codice, b.esegui('sottofondo', { allegato: 'manca' }).codice],
    ['argomento', 'argomento', 'argomento', 'non-pronto']);
  assert.equal(doc.sottofondi.length, 2);
  b.esegui('annulla', { passi: 2 });
  uguale([doc.sottofondi.length, doc.lucidi.some(l => l.nome === 'SOTTOFONDI')], [0, false], 'annullando spariscono il sottofondo e il lucido nato con lui');
});

test('un contenuto non ancora letto: il comando lo dice, chiede alla pagina di leggerlo e non scrive; riprovando riesce', () => {
  const b = banchetto(AMBIENTE), chiesti = [];
  b.m('RIF_GANCI').prepara = (chiave, pagina) => chiesti.push([chiave, pagina]);
  const primo = b.esegui('sottofondo', { allegato: 'a7' });
  uguale([primo.ok, primo.codice, primo.errore, chiesti, b.doc.sottofondi.length, b.lavoro.registro.fatti.length], [false, 'non-pronto', 'Il contenuto a7 si sta ancora leggendo: riprova fra un momento', [['a7', 1]], 0, 0]);
  b.m('rifContenutoMetti')('a7', { genere: 'immagine', nome: 'foto.png', largoPx: 800, altoPx: 600 });
  assert.equal(b.esegui('sottofondo', { allegato: 'a7' }).ok, true);
  // un contenuto che non si trova o non si legge ha il suo messaggio
  b.m('rifContenutoMetti')('a8', { stato: 'manca', genere: 'immagine', nome: 'persa.png' });
  b.m('rifContenutoMetti')('a9', { stato: 'guasto', genere: 'pdf', nome: 'rotto.pdf' });
  uguale([b.esegui('sottofondo', { allegato: 'a8' }).codice, b.esegui('sottofondo', { allegato: 'a9' }).errore], ['manca', 'Il contenuto rotto.pdf non si legge']);
});

test('SCALA-SOTTOFONDO: due punti sul sottofondo e la distanza vera; il primo punto resta fermo, tutto si annulla', () => {
  const b = conImmagine(), { m, doc } = b;
  b.esegui('sottofondo-sposta', { da: [0, 0], a: [3, 2] });
  const prima = sotto(b), inv = m('rifInversa')(m('rifMatrice')(prima));
  // due punti del disegno che cadono su due punti noti del contenuto
  const da = [8, 5], a = [18.16, 5], suDa = semplice(m('matPunto')(inv, da)), suA = semplice(m('matPunto')(inv, a));
  const esito = b.esegui('sottofondo-scala', { da, a, misura: 4.4 });
  assert.equal(esito.ok, true, esito.errore);
  const dopo = sotto(b);
  puntiVicini(nelDisegno(b, dopo, suDa), da);                                   // il primo punto non si è mosso
  vicino(Math.hypot(...nelDisegno(b, dopo, suA).map((v, i) => v - da[i])), 4.4); // la misura letta ora è quella vera
  vicino(dopo.scala, 4.4 / 10.16); vicino(esito.esito.fattore, 4.4 / 10.16);
  assert.match(esito.messaggio, /in scala: la misura letta 10,16 m ora vale 4,40 m, il sottofondo misura 22,00 x 11,00 m$/);
  // la misura si può scrivere all'italiana e con l'unità; due punti uguali non vanno
  assert.equal(b.esegui('sottofondo-scala', { da: '8;5', a: '12,40;5', misura: '440cm' }).ok, true);
  vicino(sotto(b).scala, 4.4 / 10.16, 1e-9);
  uguale([b.esegui('sottofondo-scala', { da: [1, 1], a: [1, 1], misura: 2 }).codice, b.esegui('sottofondo-scala', { da: [0, 0], a: [1, 0], misura: 0 }).codice], ['argomento', 'argomento']);
  b.esegui('annulla', { passi: 2 });
  uguale([sotto(b).scala, sotto(b).pos], [1, [3, 2]]);
  assert.equal(doc.sottofondi.length, 1);
});

test('SCALA guidata dalla riga di comando: due clic o due punti scritti, poi la misura', () => {
  const b = conImmagine();
  b.riga('SFS');
  uguale([b.lavoro.sessione.attiva().richiesta.tipo, b.lavoro.sessione.invito()], ['punto', 'SCALA IL SOTTOFONDO  Primo punto di una misura nota, sul sottofondo:']);
  b.lavoro.sessione.punto([2, 2]);
  uguale(semplice(b.lavoro.sessione.anteprima([4, 2])), [{ tipo: 'linea', da: [2, 2], a: [4, 2] }], 'l\'elastico fra i due punti');
  b.riga('12,16;2');
  assert.match(b.storia().at(-1), /Fra i due punti il sottofondo misura 10,16 m/);
  assert.equal(b.lavoro.sessione.attiva().richiesta.tipo, 'distanza');
  b.riga('4,40');
  uguale([b.lavoro.sessione.attiva(), b.lavoro.registro.fatti.at(-1).nome], [null, 'Scala il sottofondo']);
  vicino(sotto(b).scala, 4.4 / 10.16);
  // tutto su una riga, come nell'esempio della Guida
  b.riga('SFS 0;0 10;0 5');
  vicino(sotto(b).scala, 4.4 / 10.16 / 2);
});

test('ALLINEA con due coppie di punti: sposta, ruota e scala; senza scala sposta e ruota soltanto', () => {
  const b = conImmagine(), { m } = b;
  const prima = sotto(b), inv = m('rifInversa')(m('rifMatrice')(prima));
  const da1 = [5, 5], da2 = [15, 5], a1 = [100, 50], a2 = [100, 54], su1 = semplice(m('matPunto')(inv, da1)), su2 = semplice(m('matPunto')(inv, da2));
  const esito = b.esegui('sottofondo-allinea', { da1, a1, da2, a2 });
  assert.equal(esito.ok, true, esito.errore);
  const dopo = sotto(b);
  puntiVicini(nelDisegno(b, dopo, su1), a1); puntiVicini(nelDisegno(b, dopo, su2), a2);   // i due punti sono arrivati
  vicino(dopo.angolo, 90); vicino(dopo.scala, 0.4);
  assert.match(esito.messaggio, /allineato: ruotato di 90,00°, scalato di 0,400$/);
  b.esegui('annulla');
  // senza scala: il primo punto arriva, il secondo sta sulla direzione giusta alla distanza di prima
  assert.equal(b.esegui('sottofondo-allinea', { da1, a1, da2, a2, scala: false }).ok, true);
  puntiVicini(nelDisegno(b, sotto(b), su1), a1); puntiVicini(nelDisegno(b, sotto(b), su2), [100, 60]);
  assert.equal(sotto(b).scala, 1);
  assert.equal(b.esegui('sottofondo-allinea', { da1, a1, da2: da1, a2 }).codice, 'argomento');
  // guidato: quattro punti e la scelta
  b.esegui('annulla');
  b.riga('SFA 5;5 100;50 15;5 100;54');
  uguale([b.lavoro.sessione.attiva().richiesta.tipo, b.lavoro.sessione.attiva().richiesta.opzioni], ['opzione', ['Sì', 'No']]);
  b.riga('');
  vicino(sotto(b).scala, 0.4); vicino(sotto(b).angolo, 90);
});

test('sposta e ruota liberi, ritaglio rettangolare e ritaglio tolto; un sottofondo bloccato non si muove', () => {
  const b = conImmagine(), { m } = b;
  assert.equal(b.esegui('sottofondo-sposta', { da: [0, 0], a: [2, 3] }).ok, true);
  uguale(sotto(b).pos, [2, 3]);
  assert.equal(b.esegui('sottofondo-ruota', { centro: [2, 3], angolo: 90 }).ok, true);
  uguale([sotto(b).pos, sotto(b).angolo], [[2, 3], 90]);
  puntiVicini(semplice(m('sottofondoAngoli')(sotto(b)))[1], [2, 53.8]);   // l'angolo in basso a destra è finito in alto
  b.esegui('annulla');
  // senza centro ruota intorno al centro del sottofondo: l'ingombro resta centrato lì
  b.esegui('sottofondo-ruota', { angolo: 180 });
  puntiVicini(semplice(m('rqCentro')(m('rifIngombro')(sotto(b)))), [27.4, 15.7]);
  b.esegui('annulla');
  // ritaglio: il riquadro del disegno diventa un contorno nelle misure del contenuto, tenuto dentro i bordi
  assert.equal(b.esegui('sottofondo-ritaglia', { da: [0, 0], a: [12, 8] }).ok, true);
  uguale(sotto(b).ritaglio, [[0, 0], [10, 0], [10, 5], [0, 5]]);
  uguale(semplice(m('rifContorno')(sotto(b))), [[2, 3], [12, 3], [12, 8], [2, 8]]);
  uguale([m('rifTocca')(sotto(b), [5, 5]), m('rifTocca')(sotto(b), [20, 5])], [true, false], 'fuori dal ritaglio il sottofondo non si tocca');
  uguale([b.esegui('sottofondo-ritaglia', { da: [200, 200], a: [210, 210] }).codice, b.esegui('sottofondo-ritaglia', { da: [0, 0] }).codice], ['argomento', 'argomento']);
  assert.equal(b.esegui('sottofondo-ritaglia', { togli: true }).ok, true);
  uguale([sotto(b).ritaglio, b.esegui('sottofondo-ritaglia', { togli: true }).codice], [null, 'vuoto']);
  // bloccato: sposta, ruota, scala, allinea e ritaglia rifiutano e dicono perché; l'opacità si cambia lo stesso
  b.esegui('sottofondo-imposta', { bloccato: true });
  const prima = semplice(sotto(b));
  for (const [nome, argomenti] of [['sottofondo-sposta', { da: [0, 0], a: [1, 1] }], ['sottofondo-ruota', { angolo: 10 }], ['sottofondo-scala', { da: [0, 0], a: [1, 0], misura: 2 }],
    ['sottofondo-allinea', { da1: [0, 0], a1: [1, 1], da2: [1, 0], a2: [2, 1] }], ['sottofondo-ritaglia', { da: [3, 4], a: [5, 6] }]]) {
    const esito = b.esegui(nome, argomenti);
    uguale([esito.ok, esito.codice], [false, 'bloccato'], nome);
    assert.match(esito.errore, /è bloccato: sbloccalo dal pannello Sottofondi/);
  }
  uguale(sotto(b), prima);
  assert.equal(b.esegui('sottofondo-imposta', { opacita: 80 }).ok, true);
  // i comandi guidati non offrono un sottofondo bloccato
  b.riga('SFM');
  uguale([b.lavoro.sessione.attiva(), b.storia().at(-1)], [null, 'nota: Nessun sottofondo adatto a questo comando']);
});

test('IMPOSTA: opacità, visibile, bloccato, nome e ordine fra i sottofondi; TOGLI; ELENCO per chi legge e per l\'assistente', () => {
  const b = conImmagine(), { doc } = b;
  b.esegui('sottofondo', { allegato: 'a1', nome: 'Secondo' });
  b.esegui('sottofondo', { allegato: 'a1', nome: 'Terzo' });
  const nomi = () => doc.sottofondi.map(s => s.nome);
  const esito = b.esegui('sottofondo-imposta', { sottofondo: 'rilievo.jpg', opacita: 25, visibile: false, nome: 'Rilievo 1974' });
  uguale([esito.ok, esito.messaggio], [true, 'Sottofondo rilievo.jpg: opacità 25 per cento, nascosto, ora si chiama Rilievo 1974']);
  uguale([sotto(b).opacita, sotto(b).visibile, sotto(b).nome], [0.25, false, 'Rilievo 1974']);
  // ordine: l'ultimo dell'elenco è disegnato sopra agli altri
  b.esegui('sottofondo-imposta', { sottofondo: 'Rilievo 1974', ordine: 'sopra' });
  uguale(nomi(), ['Secondo', 'Rilievo 1974', 'Terzo']);
  b.esegui('sottofondo-imposta', { sottofondo: 'Rilievo 1974', ordine: 'in-cima' });
  uguale(nomi(), ['Secondo', 'Terzo', 'Rilievo 1974']);
  b.esegui('sottofondo-imposta', { sottofondo: 'terzo', ordine: 'in-fondo' });
  uguale(nomi(), ['Terzo', 'Secondo', 'Rilievo 1974']);
  assert.match(b.esegui('sottofondo-imposta', { sottofondo: 'terzo', ordine: 'sotto' }).messaggio, /già sotto a tutti gli altri/);
  b.esegui('annulla');
  uguale(nomi(), ['Secondo', 'Terzo', 'Rilievo 1974'], 'anche l\'ordine è un passo di annulla');
  const id = doc.sottofondi[2].id;
  assert.equal(doc.sottofondi[2].nome, 'Rilievo 1974', 'cambiando posto il sottofondo resta lui, con il suo id');
  // quale sottofondo: per id, per nome, per nome senza estensione; con più d'uno va detto
  uguale([b.esegui('sottofondo-imposta', { opacita: 50 }).codice, b.esegui('sottofondo-imposta', { sottofondo: 'boh', opacita: 50 }).codice, b.esegui('sottofondo-imposta', { sottofondo: id }).codice,
    b.esegui('sottofondo-imposta', { sottofondo: id, opacita: 2 }).codice, b.esegui('sottofondo-imposta', { sottofondo: id, pagina: 2 }).codice], ['argomento', 'argomento', 'argomento', 'argomento', 'argomento']);
  // elenco: sola lettura, dati semplici
  const elenco = b.esegui('sottofondi');
  uguale([elenco.ok, elenco.passo, elenco.esito.sottofondi.map(s => [s.nome, s.genere, s.opacita, s.visibile, s.bloccato, s.lucido, s.stato])],
    [true, null, [['Secondo', 'immagine', 50, true, false, 'SOTTOFONDI', 'pronto'], ['Terzo', 'immagine', 50, true, false, 'SOTTOFONDI', 'pronto'], ['Rilievo 1974', 'immagine', 25, false, false, 'SOTTOFONDI', 'pronto']]]);
  uguale(elenco.esito.sottofondi[0].riquadro, { da: [0, 0], a: [50.8, 25.4] });
  assert.match(elenco.messaggio, /^3 sottofondi: s\d+ Secondo \(immagine, 50,80 x 25,40 m\); .*Rilievo 1974 \(immagine, 50,80 x 25,40 m, nascosto\)$/);
  assert.equal(b.m('comandoTrova')('sottofondi').solaLettura, true);
  // togli, e la scelta guidata fra più sottofondi: con un clic sopra, o scrivendo l'id
  assert.equal(b.esegui('sottofondo-togli', { sottofondo: 'Secondo' }).ok, true);
  b.esegui('sottofondo-sposta', { sottofondo: 'Terzo', da: [0, 0], a: [100, 0] });
  b.riga('SFX');
  assert.match(b.lavoro.sessione.invito(), /^TOGLI IL SOTTOFONDO  Sottofondo da togliere: fai clic sul sottofondo \[s\d+\/s\d+\]:$/);
  b.lavoro.sessione.punto([-5, -5]);
  assert.match(b.storia().at(-1), /In quel punto non c'è un sottofondo/);
  b.lavoro.sessione.punto([120, 10]);
  uguale(nomi(), ['Rilievo 1974']);
  b.esegui('annulla');
  b.riga('SFX ' + id);
  uguale(nomi(), ['Terzo']);
  // con un sottofondo scelto nel pannello i comandi guidati lavorano su quello, senza chiedere
  b.esegui('annulla');
  b.lavoro.sottofondoScelto = id;
  b.riga('SFI Opacità 70');
  uguale([doc.sottofondi.find(s => s.id === id).opacita, b.lavoro.sessione.attiva()], [0.7, null]);
  assert.equal(b.esegui('sottofondo-inquadra', { sottofondo: id }).ok, true);
  vicino(b.lavoro.vista.cx, 25.4); vicino(b.lavoro.vista.cy, 12.7);
});

test('i comandi dei sottofondi lavorano anche in proposta: il disegno cambia solo accettando, in un passo solo', () => {
  const b = conImmagine(false), { m, lavoro, doc } = b;
  const p = m('propostaApri')(lavoro.registro, { titolo: 'Rilievo sotto, in scala', fonte: 'assistente' });
  const opz = { fonte: 'assistente', proposta: p };
  const messo = b.esegui('sottofondo', { allegato: 'a1' }, opz);
  assert.equal(messo.ok, true, messo.errore);
  assert.equal(b.esegui('sottofondo-scala', { sottofondo: messo.esito.sottofondo, da: [0, 0], a: [10.16, 0], misura: 4.4 }, opz).ok, true);
  assert.equal(b.esegui('sottofondo-imposta', { bloccato: true }, opz).ok, true);
  assert.equal(b.esegui('linea', { punti: [[0, 0], [4.4, 0]], lucido: 'MURI' }, opz).ok, true);
  uguale([doc.sottofondi.length, doc.oggetti.length, p.differenze().altro.sottofondi > 0], [0, 0, true]);
  uguale(b.esegui('sottofondi', {}, opz).esito.sottofondi.map(s => [s.nome, s.bloccato]), [['rilievo.jpg', true]], 'l\'elenco in proposta vede ciò che la proposta ha messo');
  p.accetta();
  uguale([doc.sottofondi.length, doc.oggetti.length, lavoro.registro.fatti.length, lavoro.registro.fatti[0].nome], [1, 1, 1, 'Rilievo sotto, in scala']);
  vicino(sotto(b).scala, 4.4 / 10.16);
  b.esegui('annulla');
  uguale([doc.sottofondi.length, doc.oggetti.length], [0, 0]);
});

// ---------- disegni collegati ----------
// un disegno esterno: due muri, una linea su un lucido suo, un blocco inserito
function esterno(m, nome = 'Pianta terra', id = 'dpianta') {
  const d = m('docNuovo')(nome);
  d.id = id;
  const muri = d.lucidi.find(l => l.nome === 'MURI').id, arredi = d.lucidi.find(l => l.nome === 'ARREDI').id;
  d.blocchi.SEDIA = { nome: 'SEDIA', base: [0, 0], oggetti: [{ tipo: 'linea', da: [0, 0], a: [0.4, 0] }, { tipo: 'cerchio', centro: [0.2, 0.2], raggio: 0.1 }] };
  d.oggetti.push({ id: 'o1', tipo: 'linea', lucido: muri, da: [2, 1], a: [6, 1] }, { id: 'o2', tipo: 'linea', lucido: muri, da: [6, 1], a: [6, 4] },
    { id: 'o3', tipo: 'cerchio', lucido: arredi, centro: [4, 2], raggio: 0.5 }, { id: 'o4', tipo: 'inserimento', lucido: arredi, blocco: 'SEDIA', pos: [3, 3], angolo: 0, scala: 1 });
  return m('docControlla')(d);
}

test('disegno collegato: si mette con le origini coincidenti, si vede con i suoi lucidi, che si accendono e si spengono', () => {
  const b = banchetto(AMBIENTE), { m, doc } = b;
  m('rifContenutoMetti')('dpianta', { genere: 'disegno', nome: 'Pianta terra', doc: esterno(m), vivo: true, modificato: 1 });
  const esito = b.esegui('sottofondo', { disegno: 'Pianta terra' });
  assert.equal(esito.ok, true, esito.errore);
  const s = sotto(b);
  uguale([s.genere, s.disegno, s.allegato, s.origine, s.pos, s.larghezza, s.altezza, s.opacita, s.spenti], ['disegno', 'dpianta', null, [2, 1], [2, 1], 4, 3, 0.6, []]);
  assert.match(esito.messaggio, /Pianta terra, 4,00 x 3,00 m, collegato: si rilegge quando cambia$/);
  // gli oggetti stanno dove stanno nel disegno d'origine
  const piatto = m('rifAppiattito')(doc, s);
  uguale(piatto.voci.map(v => [v.o.tipo, v.lucido.nome, v.via]), [['linea', 'MURI', ['Pianta terra']], ['linea', 'MURI', ['Pianta terra']], ['cerchio', 'ARREDI', ['Pianta terra']], ['inserimento', 'ARREDI', ['Pianta terra']]]);
  uguale([piatto.voci[0].o.da, piatto.voci[0].o.a, piatto.avvisi], [[2, 1], [6, 1], []]);
  // primitive pronte per la resa, con l'inchiostro del lucido esterno; il blocco è aperto nei suoi pezzi
  const prim = m('rifPrimitive')(doc, s);
  uguale(prim.map(v => [v.prim.p, v.colore]), [['linea', 'nero'], ['linea', 'nero'], ['cerchio', 'piombo'], ['linea', 'piombo'], ['cerchio', 'piombo']]);
  uguale(prim[3].prim.punti, [[3, 3], [3.4, 3]]);
  // spostato, ruotato e scalato: gli oggetti seguono
  b.esegui('sottofondo-allinea', { da1: [2, 1], a1: [10, 10], da2: [6, 1], a2: [10, 18] });
  const girato = m('rifAppiattito')(doc, sotto(b)).voci;
  puntiVicini(semplice(girato[0].o.da), [10, 10]); puntiVicini(semplice(girato[0].o.a), [10, 18]); vicino(girato[2].o.raggio, 1);
  b.esegui('annulla');
  // lucidi del riferimento: spento ARREDI restano i muri
  const spento = b.esegui('sottofondo-imposta', { lucidoEsterno: 'arredi', acceso: false });
  uguale([spento.messaggio, sotto(b).spenti, m('rifAppiattito')(doc, sotto(b)).voci.length], ['Sottofondo Pianta terra: lucido ARREDI spento', ['ARREDI'], 2]);
  uguale(b.esegui('sottofondi').esito.sottofondi[0].lucidi.filter(l => !l.acceso).map(l => l.nome), ['ARREDI']);
  assert.equal(b.esegui('sottofondo-imposta', { lucidoEsterno: 'ARREDI' }).messaggio, 'Sottofondo Pianta terra: lucido ARREDI acceso', 'senza dire acceso o spento, lo scambia');
  assert.equal(b.esegui('sottofondo-imposta', { lucidoEsterno: 'TETTO', acceso: false }).codice, 'argomento');
  // punti a cui agganciarsi: estremi, medi, centri del riferimento
  const punti = semplice(m('rifPuntiNotevoli')(doc, sotto(b)));
  for (const atteso of [[2, 1], [6, 1], [4, 1], [6, 4], [4, 2]]) assert.ok(punti.some(p => Math.hypot(p[0] - atteso[0], p[1] - atteso[1]) < 1e-9), 'manca ' + atteso);
  uguale([m('rifPuntoVicino')(doc, [6.04, 3.97], 0.1), m('rifPuntoVicino')(doc, [5, 3], 0.1)], [[6, 4], null]);
  b.esegui('sottofondo-imposta', { visibile: false });
  assert.equal(m('rifPuntoVicino')(doc, [6.04, 3.97], 0.1), null, 'a un sottofondo nascosto non ci si aggancia');
});

test('riferimenti annidati, mancanti e circolari: messaggi chiari, nessun giro infinito', () => {
  const b = banchetto(AMBIENTE), { m, doc } = b;
  // Pianta terra collega Strutture (spostata di 10 m), che collega un disegno che non c'è
  const strutture = esterno(m, 'Strutture', 'dstrutture'), pianta = esterno(m, 'Pianta terra', 'dpianta');
  const base = { genere: 'disegno', pos: [0, 0], scala: 1, angolo: 0, opacita: 0.6, visibile: true, bloccato: false, ritaglio: null, allegato: null, pagina: 1 };
  pianta.sottofondi.push(m('sottofondoControlla')({ ...base, id: 's90', nome: 'Strutture', lucido: pianta.lucidi[0].id, disegno: 'dstrutture', pos: [12, 1], origine: [2, 1], larghezza: 4, altezza: 3 }));
  strutture.sottofondi.push(m('sottofondoControlla')({ ...base, id: 's91', nome: 'Rilievo perso', lucido: strutture.lucidi[0].id, disegno: 'dperso', larghezza: 1, altezza: 1 }));
  m('rifContenutoMetti')('dpianta', { genere: 'disegno', nome: 'Pianta terra', doc: pianta, vivo: true });
  m('rifContenutoMetti')('dstrutture', { genere: 'disegno', nome: 'Strutture', doc: strutture, vivo: true });
  m('rifContenutoMetti')('dperso', { stato: 'manca', genere: 'disegno', nome: 'Rilievo perso' });
  assert.equal(b.esegui('sottofondo', { disegno: 'dpianta' }).ok, true);
  let piatto = m('rifAppiattito')(doc, sotto(b));
  uguale([piatto.voci.length, piatto.voci[4].via, piatto.voci[4].o.da, piatto.avvisi], [8, ['Pianta terra', 'Strutture'], [12, 1], ['Pianta terra > Strutture > Rilievo perso: riferimento non trovato']]);
  // Strutture ora collega questo stesso disegno: il giro si ferma e lo dice
  strutture.sottofondi[0] = m('sottofondoControlla')({ ...base, id: 's91', nome: 'Torna qui', lucido: strutture.lucidi[0].id, disegno: doc.id, larghezza: 1, altezza: 1 });
  m('rifContenutoMetti')('dstrutture', { genere: 'disegno', nome: 'Strutture', doc: strutture, vivo: true });
  m('rifContenutoMetti')(doc.id, { genere: 'disegno', nome: doc.nome, doc, vivo: true });
  piatto = m('rifAppiattito')(doc, sotto(b));
  uguale([piatto.voci.length, piatto.avvisi], [8, ['Pianta terra > Strutture > Torna qui: riferimento circolare, non si disegna']]);
  // un collegamento nuovo che chiuderebbe il giro viene rifiutato; così uno a se stesso
  const giro = b.esegui('sottofondo', { disegno: 'Strutture' });
  uguale([giro.ok, giro.codice, giro.errore], [false, 'ciclo', 'Riferimento circolare: Strutture collega già questo disegno']);
  uguale([b.esegui('sottofondo', { disegno: doc.id }).codice, b.esegui('sottofondo', { disegno: 'Non esiste' }).codice], ['ciclo', 'argomento']);
  assert.match(b.esegui('sottofondo', { disegno: 'Non esiste' }).errore, /non è nell'archivio\. Ci sono: /);
  // il riferimento diretto che sparisce: resta nel disegno, vuoto, e i comandi lo dicono
  m('rifContenutoMetti')('dpianta', { stato: 'manca', genere: 'disegno', nome: 'Pianta terra' });
  uguale([m('rifAppiattito')(doc, sotto(b)).avvisi, b.esegui('sottofondo-unisci', {}).codice, b.esegui('sottofondi').esito.sottofondi[0].stato], [['Pianta terra: riferimento non trovato'], 'manca', 'manca']);
});

test('RICARICA: quando l\'origine cambia ingombro, origine e misure si aggiornano e nulla si sposta nel disegno', () => {
  const b = banchetto(AMBIENTE), { m, doc } = b;
  const pianta = esterno(m);
  m('rifContenutoMetti')('dpianta', { genere: 'disegno', nome: 'Pianta terra', doc: pianta, vivo: true });
  b.esegui('sottofondo', { disegno: 'dpianta', pos: [10, 0], angolo: 90, larghezza: 8 });   // il doppio, ruotato, con l'origine in 10;0
  const prima = semplice(m('rifAppiattito')(doc, sotto(b)).voci[0].o);
  puntiVicini(prima.da, [8, 4]); puntiVicini(prima.a, [8, 12]);
  // nell'origine si aggiunge una linea che allarga l'ingombro verso sinistra e verso il basso
  const nuova = semplice(pianta);
  nuova.oggetti.push({ id: 'o9', tipo: 'linea', lucido: nuova.oggetti[0].lucido, da: [-1, -2], a: [0, 0] });
  m('rifContenutoMetti')('dpianta', { genere: 'disegno', nome: 'Pianta terra', doc: m('docControlla')(nuova), vivo: true });
  const riletti = [];
  m('RIF_GANCI').ricarica = (chiave, id) => riletti.push([chiave, id]);
  const esito = b.esegui('sottofondo-ricarica', {});
  uguale([esito.ok, riletti, sotto(b).origine, sotto(b).larghezza, sotto(b).altezza], [true, [['dpianta', sotto(b).id]], [-1, -2], 7, 6]);
  const dopo = semplice(m('rifAppiattito')(doc, sotto(b)).voci[0].o);
  puntiVicini(dopo.da, prima.da); puntiVicini(dopo.a, prima.a);
  puntiVicini(semplice(m('sottofondoAngoli')(sotto(b)))[0], nelDisegno(b, sotto(b), [-1, -2]));
  // senza cambiamenti non resta un passo; un'immagine non si ricarica
  const passi = b.lavoro.registro.fatti.length;
  assert.equal(b.esegui('sottofondo-ricarica', { rileggi: false }).ok, true);
  assert.equal(b.lavoro.registro.fatti.length, passi);
  b.m('rifContenutoMetti')('a1', { genere: 'immagine', nome: 'foto.png', largoPx: 100, altoPx: 100 });
  b.esegui('sottofondo', { allegato: 'a1' });
  assert.equal(b.esegui('sottofondo-ricarica', { sottofondo: 'foto.png' }).codice, 'argomento');
});

test('UNISCI: il riferimento diventa oggetti veri sui lucidi giusti, con i suoi blocchi, in un passo solo', () => {
  const b = banchetto(AMBIENTE), { m, doc } = b;
  m('rifContenutoMetti')('dpianta', { genere: 'disegno', nome: 'Pianta terra', doc: esterno(m), vivo: true });
  b.esegui('sottofondo', { disegno: 'dpianta', pos: [10, 0] });
  const passi = b.lavoro.registro.fatti.length, esito = b.esegui('sottofondo-unisci', {});
  assert.equal(esito.ok, true, esito.errore);
  uguale([esito.messaggio, doc.sottofondi.length, b.lavoro.registro.fatti.length - passi], ['Riferimento Pianta terra unito: 4 oggetti su 2 lucidi, 1 blocco', 0, 1]);
  uguale(doc.oggetti.map(o => [o.tipo, m('docLucido')(doc, o.lucido).nome]), [['linea', 'PIANTA-TERRA-MURI'], ['linea', 'PIANTA-TERRA-MURI'], ['cerchio', 'PIANTA-TERRA-ARREDI'], ['inserimento', 'PIANTA-TERRA-ARREDI']]);
  uguale([doc.oggetti[0].da, doc.oggetti[0].a, doc.oggetti[3].blocco, doc.oggetti[3].pos, Object.keys(doc.blocchi), doc.blocchi['PIANTA-TERRA$SEDIA'].oggetti.length], [[12, 1], [16, 1], 'PIANTA-TERRA$SEDIA', [13, 3], ['PIANTA-TERRA$SEDIA'], 2]);
  uguale([m('docLucido')(doc, 'PIANTA-TERRA-ARREDI').colore, new Set(doc.oggetti.map(o => o.id)).size], ['piombo', 4]);
  m('docControlla')(semplice(doc));   // il disegno unito è un disegno valido
  b.esegui('annulla');
  uguale([doc.sottofondi.length, doc.oggetti.length, Object.keys(doc.blocchi).length, doc.lucidi.some(l => l.nome.startsWith('PIANTA-'))], [1, 0, 0, false]);
  // uniti: gli oggetti vanno sui lucidi che hanno lo stesso nome; un lucido spento del riferimento non entra
  b.esegui('sottofondo-imposta', { lucidoEsterno: 'ARREDI', acceso: false });
  assert.equal(b.esegui('sottofondo-unisci', { lucidi: 'uniti' }).messaggio, 'Riferimento Pianta terra unito: 2 oggetti su 1 lucido');
  uguale(doc.oggetti.map(o => m('docLucido')(doc, o.lucido).nome), ['MURI', 'MURI']);
  // guidato
  b.esegui('annulla');
  b.riga('SFU');
  uguale(b.lavoro.sessione.attiva().richiesta.opzioni, ['Prefisso', 'Uniti']);
  b.riga('u');
  uguale([doc.oggetti.length, doc.sottofondi.length], [2, 0]);
  // un'immagine non si unisce
  b.m('rifContenutoMetti')('a1', { genere: 'immagine', nome: 'foto.png', largoPx: 100, altoPx: 100 });
  b.esegui('sottofondo', { allegato: 'a1' });
  assert.equal(b.esegui('sottofondo-unisci', {}).codice, 'argomento');
});

// ---------- PDF ----------
// Il lettore di PDF vero, quello di lib/pdfjs, gira anche in node: qui legge un PDF scritto a mano di cui si conoscono i tracciati.
const zitto = async fn => { const voci = ['log', 'warn', 'info']; const veri = voci.map(v => console[v]); for (const v of voci) console[v] = () => {}; try { return await fn(); } finally { voci.forEach((v, i) => { console[v] = veri[i]; }); } };
async function paginaPdf(opzioni) {
  return zitto(async () => {
    const lib = await import(path.join(RADICE, 'lib/pdfjs/pdf.min.mjs'));
    lib.GlobalWorkerOptions.workerSrc = path.join(RADICE, 'lib/pdfjs/pdf.worker.min.mjs');
    const compito = lib.getDocument({ data: pdfMinimo(opzioni), standardFontDataUrl: path.join(RADICE, 'lib/pdfjs/standard_fonts') + path.sep, verbosity: 0 });
    const doc = await compito.promise, pagina = await doc.getPage(1), v = pagina.getViewport({ scale: 1 });
    const letta = { OPS: lib.OPS, ops: await pagina.getOperatorList(), testi: (await pagina.getTextContent()).items, vista: { trasforma: v.transform, alto: v.height }, largoPt: v.width, altoPt: v.height };
    await compito.destroy();
    return letta;
  });
}
// il contenuto di un PDF come lo prepara la pagina dell'app
function contenutoPdf(m, letta, chiave = 'a2') {
  const testi = m('rifPdfTesti')(letta.testi, letta.vista), tracciati = m('rifPdfTracciati')(letta.ops, letta.OPS, letta.vista);
  return m('rifContenutoMetti')(chiave, { genere: 'pdf', nome: 'pianta.pdf', tipo: 'application/pdf', pagine: 1,
    pagina: { 1: { largoPt: letta.largoPt, altoPt: letta.altoPt, foglio: m('rifFoglio')(letta.largoPt, letta.altoPt), scala: m('rifScalaDaTesti')(testi.map(t => t.testo)), testi, ...tracciati } } });
}

test('PDF vettoriale: i tracciati si leggono dalla lista delle operazioni del lettore, con trasformazioni e curve', async () => {
  const letta = await paginaPdf(), m = nucleo(AMBIENTE);
  const { tracciati, troncato } = m('rifPdfTracciati')(letta.ops, letta.OPS, letta.vista);
  assert.equal(troncato, false);
  uguale(tracciati.map(t => [t.punti.length, t.chiusa, t.tratto, t.pieno]), [[4, true, true, false], [2, false, true, false], [4, true, true, false], [13, false, true, false], [4, true, false, true]]);
  uguale(tracciati[0].punti, [[100, 100], [500, 100], [500, 400], [100, 400]]);           // il rettangolo chiuso
  uguale(tracciati[1].punti, [[100, 100], [500, 400]]);                                   // la diagonale
  uguale(tracciati[2].punti, [[600, 100], [800, 100], [800, 250], [600, 250]]);           // il rettangolo spostato dalla trasformazione
  puntiVicini(tracciati[3].punti[0], [600, 400]); puntiVicini(tracciati[3].punti[12], [800, 400]); puntiVicini(tracciati[3].punti[6], [700, 475]);   // la curva, in dodici tratti
  uguale(tracciati[4].punti, [[900, 100], [1000, 100], [1000, 200], [900, 200]]);         // la campitura piena
  assert.equal(m('rifPdfTracciati')(letta.ops, letta.OPS, letta.vista, 2).troncato, true, 'oltre il tetto si ferma e lo dice');
  // le scritte, con posto e altezza; da lì la scala
  const testi = m('rifPdfTesti')(letta.testi, letta.vista);
  uguale(testi.map(t => [t.testo, t.pos, t.altezza, t.angolo]), [['SCALA 1:100', [100, 700], 24, 0], ['Soggiorno', [110, 110], 12, 0]]);
  uguale(m('rifScalaDaTesti')(testi.map(t => t.testo)), { scala: 100, incerta: false });
  // una pagina ruotata nel PDF si legge come la si vede: il punto 100;100 della pagina sta in basso a destra
  const ruotata = await paginaPdf({ ruota: 90 });
  uguale([Math.round(ruotata.largoPt), Math.round(ruotata.altoPt)], [842, 1191]);
  puntiVicini(m('rifPdfTracciati')(ruotata.ops, ruotata.OPS, ruotata.vista).tracciati[1].punti[0], [100, 1090.55], 1e-3);
});

test('PDF sotto il disegno: scala letta dal testo e da verificare, ESTRAI-VETTORI su un lucido, per zona, in proposta; aggancio ai vertici', async () => {
  const letta = await paginaPdf(), b = banchetto(AMBIENTE), { m, doc } = b;
  contenutoPdf(m, letta);
  const messo = b.esegui('sottofondo', { allegato: 'a2' });
  assert.equal(messo.ok, true, messo.errore);
  assert.match(messo.messaggio, /pianta\.pdf, 42,00 x 29,70 m, pagina 1 di 1, foglio A3 orizzontale, scala letta dal testo 1:100, da verificare con SFS$/);
  uguale([messo.esito.scalaLetta, sotto(b).pagina, sotto(b).genere], [100, 1, 'pdf']);
  // la verifica con due punti e una misura: il lato lungo del rettangolo (400 punti) è in realtà 14,00 m, non 14,11
  const k = sotto(b).larghezza / letta.largoPt;
  b.esegui('sottofondo-scala', { da: [100 * k, 100 * k], a: [500 * k, 100 * k], misura: 14 });
  // aggancio ai vertici del PDF
  const f = 14 / 400, v = p => [100 * k + (p[0] - 100) * f, 100 * k + (p[1] - 100) * f];
  puntiVicini(semplice(m('rifPuntoVicino')(doc, [v([500, 400])[0] + 0.03, v([500, 400])[1] - 0.02], 0.1)), v([500, 400]));
  assert.equal(m('rifPuntoVicino')(doc, v([300, 300]), 0.05), null);
  // estrazione: linee e polilinee sul lucido scelto, nelle coordinate in cui il sottofondo sta adesso
  const estratti = b.esegui('sottofondo-vettori', { lucido: 'MURI' });
  assert.equal(estratti.ok, true, estratti.errore);
  assert.equal(estratti.messaggio, '4 oggetti estratti dal PDF sul lucido MURI: 1 linea, 3 polilinee');
  uguale(doc.oggetti.map(o => [o.tipo, m('docLucido')(doc, o.lucido).nome, o.chiusa]), [['polilinea', 'MURI', true], ['linea', 'MURI', null], ['polilinea', 'MURI', true], ['polilinea', 'MURI', false]]);
  puntiVicini(doc.oggetti[1].da, v([100, 100])); puntiVicini(doc.oggetti[1].a, v([500, 400]));
  vicino(Math.hypot(doc.oggetti[0].punti[1][0] - doc.oggetti[0].punti[0][0], doc.oggetti[0].punti[1][1] - doc.oggetti[0].punti[0][1]), 14);
  b.esegui('annulla');
  assert.equal(doc.oggetti.length, 0, 'è un passo solo');
  // con riempimenti e testi; per zona restano solo i tracciati tutti dentro
  assert.equal(b.esegui('sottofondo-vettori', { riempimenti: true, testi: true }).messaggio, '7 oggetti estratti dal PDF sul lucido 0: 1 linea, 4 polilinee, 2 testi');
  const scritta = doc.oggetti.find(o => o.tipo === 'testo' && o.testo === 'Soggiorno');
  puntiVicini(scritta.pos, v([110, 110])); vicino(scritta.altezza, 12 * f * 0.72);
  b.esegui('annulla');
  const zona = b.esegui('sottofondo-vettori', { da: v([590, 90]), a: v([810, 260]) });
  uguale([zona.esito.creati.length, doc.oggetti[0].tipo, doc.oggetti[0].punti.length], [1, 'polilinea', 4]);
  b.esegui('annulla');
  uguale([b.esegui('sottofondo-vettori', { da: v([300, 300]), a: v([310, 310]) }).codice, b.esegui('sottofondo-vettori', { da: [0, 0] }).codice], ['vuoto', 'argomento']);
  // guidato: lucido, poi Tutto
  b.riga('SFV MURI Tutto');
  uguale([doc.oggetti.length, b.lavoro.sessione.attiva()], [4, null]);
  b.esegui('annulla');
  // in proposta: il disegno non cambia finché non si accetta
  const p = m('propostaApri')(b.lavoro.registro, { titolo: 'Vettori del PDF', fonte: 'assistente' });
  assert.equal(b.esegui('sottofondo-vettori', { lucido: 'MURI' }, { fonte: 'assistente', proposta: p }).ok, true);
  uguale([doc.oggetti.length, p.differenze().aggiunti.length], [0, 4]);
  p.rifiuta();
  // il ritaglio limita ciò che si estrae e ciò a cui ci si aggancia
  b.esegui('sottofondo-ritaglia', { da: v([590, 90]), a: v([1010, 260]) });
  assert.equal(b.esegui('sottofondo-vettori', { riempimenti: true }).esito.creati.length, 2);
  assert.equal(m('rifPuntoVicino')(doc, v([100, 100]), 0.1), null);
  // tracciati non ancora letti, pagina che non c'è, pagina senza tracciati (una scansione)
  const chiesti = [];
  m('RIF_GANCI').prepara = (...a) => chiesti.push(a);
  m('RIF_CONTENUTI').get('a2').pagina[1].tracciati = null;
  uguale([b.esegui('sottofondo-vettori', {}).codice, semplice(chiesti)], ['non-pronto', [['a2', 1, { vettori: true }]]]);
  assert.equal(b.esegui('sottofondo-imposta', { pagina: 3 }).errore, 'Il PDF ha 1 pagina: la pagina 3 non c\'è');
  m('RIF_CONTENUTI').get('a2').pagina[1].tracciati = [];
  assert.equal(b.esegui('sottofondo-vettori', {}).errore, 'Questa pagina non ha tracciati: è una scansione, si ricalca a mano');
});

test('PDF di più pagine: la pagina si cambia tenendo la stessa scala; senza scala scritta vale quella del disegno', () => {
  const b = banchetto(AMBIENTE), { m } = b;
  m('rifContenutoMetti')('a3', { genere: 'pdf', nome: 'tavole.pdf', pagine: 2, pagina: { 1: { largoPt: 1190.55, altoPt: 841.89, foglio: 'A3 orizzontale', scala: null, testi: [], tracciati: [] }, 2: { largoPt: 595.28, altoPt: 841.89, foglio: 'A4 verticale', scala: null, testi: [], tracciati: [] } } });
  const messo = b.esegui('sottofondo', { allegato: 'a3' });
  assert.match(messo.messaggio, /pagina 1 di 2, foglio A3 orizzontale, scala non scritta: presa quella del disegno, 1:100, da verificare con SFS$/);
  b.esegui('sottofondo-scala', { da: [0, 0], a: [10, 0], misura: 5 });
  b.esegui('sottofondo-ritaglia', { da: [0, 0], a: [5, 5] });
  const cambio = b.esegui('sottofondo-imposta', { pagina: 2 });
  uguale([cambio.messaggio, sotto(b).pagina, sotto(b).ritaglio, sotto(b).scala], ['Sottofondo tavole.pdf: pagina 2 di 2', 2, null, 0.5]);
  vicino(sotto(b).larghezza, 21, 1e-3); vicino(sotto(b).altezza, 29.7, 1e-3);
  assert.equal(b.esegui('sottofondo', { allegato: 'a3', pagina: 2, nome: 'Seconda' }).ok, true);
  uguale([sotto(b, 1).pagina, b.esegui('sottofondi').esito.sottofondi[1].pagine], [2, 2]);
});

// ---------- pacco con allegati ----------
test('Scarica con allegati: un file solo con il disegno, i suoi allegati e i disegni collegati; riaperto altrove rimette tutto a posto', async () => {
  const b = banchetto(AMBIENTE), { m, doc } = b, dep = magazzinoFinto();
  m('magazzinoUsa')(dep);
  const foto = new Uint8Array([137, 80, 78, 71, 1, 2, 3, 4, 5]), carta = new TextEncoder().encode('%PDF-finto con dentro di tutto: \u00e0\u00e8\n');
  const idFoto = await m('allegatoMetti')({ disegno: doc.id, nome: 'rilievo.png', tipo: 'image/png', dati: new Blob([foto]) });
  const idCarta = await m('allegatoMetti')({ disegno: doc.id, nome: 'catasto.pdf', tipo: 'application/pdf', dati: carta.buffer.slice(0) });
  // un disegno dell'archivio collegato, che a sua volta ha un'immagine sotto
  const pianta = esterno(m), idNido = await m('allegatoMetti')({ disegno: 'dpianta', nome: 'schizzo.jpg', tipo: 'image/jpeg', dati: new Blob([new Uint8Array([255, 216, 9, 9])]) });
  pianta.sottofondi.push(m('sottofondoControlla')({ id: 's80', genere: 'immagine', nome: 'schizzo.jpg', lucido: pianta.lucidi[0].id, allegato: idNido, larghezza: 2, altezza: 1 }));
  assert.equal(await m('magazzinoSalva')(pianta), true);
  m('rifContenutoMetti')(idFoto, { genere: 'immagine', nome: 'rilievo.png', largoPx: 300, altoPx: 200 });
  m('rifContenutoMetti')(idCarta, { genere: 'pdf', nome: 'catasto.pdf', pagine: 1, pagina: { 1: { largoPt: 595.28, altoPt: 841.89, scala: null, testi: [], tracciati: [] } } });
  m('rifContenutoMetti')('dpianta', { genere: 'disegno', nome: 'Pianta terra', doc: pianta, vivo: true });
  b.esegui('sottofondo', { allegato: idFoto }); b.esegui('sottofondo', { allegato: idCarta }); b.esegui('sottofondo', { disegno: 'dpianta' });
  b.esegui('linea', { punti: [[0, 0], [4.4, 0]] });
  // un sottofondo il cui allegato è sparito: il pacco lo dichiara
  b.lavoro.registro.esegui('Perso', t => t.sottofondo.aggiungi({ genere: 'immagine', nome: 'persa.png', allegato: 'anonce', larghezza: 1, altezza: 1 }));
  const scritto = await m('formatoScrivi')('lucidopacco', doc);
  uguale([scritto.nomeFile, scritto.mime, new TextDecoder().decode(scritto.contenuto.slice(0, 14))], ['Prova.lucidopacco', 'application/octet-stream', 'LUCIDOPACCO 1 ']);
  const aperto = m('rifPaccoApri')(scritto.contenuto);
  uguale([aperto.allegati.map(a => [a.nome, a.tipo, [...a.byte]]), aperto.disegni.map(d => d.nome), aperto.mancanti],
    [[['rilievo.png', 'image/png', [...foto]], ['catasto.pdf', 'application/pdf', [...carta]], ['schizzo.jpg', 'image/jpeg', [255, 216, 9, 9]]], ['Pianta terra'], ['persa.png']]);
  // su un altro dispositivo: archivio vuoto
  const altrove = nucleo(AMBIENTE), dep2 = magazzinoFinto();
  altrove('magazzinoUsa')(dep2);
  assert.ok(altrove('estensioniLeggibili')().includes('.lucidopacco'), 'Apri un file lo riconosce');
  const letto = await altrove('formatoLeggi')('Prova.lucidopacco', scritto.contenuto.buffer);
  uguale([letto.formato, letto.doc.nome, letto.doc.oggetti.length, letto.doc.sottofondi.map(s => [s.nome, s.genere, !!s.allegato, s.disegno]), letto.doc.id !== doc.id],
    ['lucidopacco', 'Prova', 1, [['rilievo.png', 'immagine', true, null], ['catasto.pdf', 'pdf', true, null], ['Pianta terra', 'disegno', true, null], ['persa.png', 'immagine', true, null]], true]);
  uguale(letto.avvisi, ['3 allegati rimessi in archivio', '1 disegno collegato è ora una copia dentro questo disegno', 'Manca il contenuto di persa.png: va collegato di nuovo']);
  const rimessi = [...dep2.negozi.allegati.values()];
  assert.equal(rimessi.length, 4, 'tre allegati e la copia del disegno collegato');
  const diNuovo = async s => new Uint8Array(await new Blob([(await altrove('allegatoLeggi')(s.allegato)).dati]).arrayBuffer());
  uguale([[...await diNuovo(letto.doc.sottofondi[0])], [...await diNuovo(letto.doc.sottofondi[1])]], [[...foto], [...carta]], 'i contenuti sono quelli di partenza, byte per byte');
  assert.ok(!rimessi.some(a => [idFoto, idCarta, idNido].includes(a.id)), 'gli id sono nuovi: non possono scontrarsi con quelli già in archivio');
  // il disegno collegato viaggia in copia, e la sua immagine lo segue con l'id nuovo
  const copia = await altrove('rifDisegnoDaAllegato')(await altrove('allegatoLeggi')(letto.doc.sottofondi[2].allegato));
  uguale([copia.doc.nome, copia.doc.oggetti.length, copia.doc.sottofondi.length, rimessi.some(a => a.id === copia.doc.sottofondi[0].allegato && a.nome === 'schizzo.jpg')], ['Pianta terra', 4, 1, true]);
  // file tronco, file di un altro genere, versione più nuova
  for (const [contenuto, codice] of [[scritto.contenuto.slice(0, scritto.contenuto.length - 3).buffer, 'illeggibile'], [new TextEncoder().encode('{"formato":"lucido"}').buffer, 'illeggibile'], [new TextEncoder().encode('LUCIDOPACCO 2 2\n{}').buffer, 'piu-nuovo']])
    await assert.rejects(() => altrove('formatoLeggi')('x.lucidopacco', contenuto), e => e.utente && e.codice === codice);
  // il file senza allegati resta quello di sempre
  assert.equal(JSON.parse((await m('formatoScrivi')('lucido', doc)).contenuto).sottofondi.length, 4);
});

test('allegati che non servono più: si tolgono solo quelli di disegni eliminati, non usati da nessuno, vecchi di un giorno', () => {
  const m = nucleo(), giorno = 24 * 3600 * 1000, adesso = 10 * giorno;
  const disegni = [{ id: 'd1', sottofondi: [{ allegato: 'a1' }, { allegato: 'a5' }] }, { id: 'd2', sottofondi: [] }];
  const allegati = [
    { id: 'a1', disegno: 'd1', creato: 0 },                    // in uso
    { id: 'a2', disegno: 'd1', creato: 0 },                    // non in uso, ma il suo disegno c'è: può servire a un Annulla
    { id: 'a3', disegno: 'dvia', creato: 0 },                  // disegno eliminato, nessuno lo usa: via
    { id: 'a4', disegno: 'dvia', creato: adesso - 3600000 },   // disegno eliminato da poco: resta, c'è ancora l'Annulla
    { id: 'a5', disegno: 'dvia', creato: 0, usa: ['a6'] },     // di un disegno eliminato, ma un altro disegno lo usa (aperto da un pacco)
    { id: 'a6', disegno: 'dvia', creato: 0 },                  // usato dalla copia a5
    { id: 'a7', disegno: 'dvia', creato: 0, usa: ['a3'] }      // una copia che nessuno usa non salva ciò che indica
  ];
  assert.deepEqual(semplice(m('rifAllegatiInutili')(allegati, disegni, adesso)), ['a3', 'a7']);
});

test('i comandi dei sottofondi si descrivono da soli: strumenti per l\'assistente con gli argomenti in JSON, voci della Guida', () => {
  const m = nucleo(AMBIENTE), nomi = m('comandiElenco')().filter(c => c.gruppo === 'sottofondi').map(c => c.nome);
  assert.deepEqual(semplice(nomi), ['sottofondo', 'sottofondi', 'sottofondo-scala', 'sottofondo-allinea', 'sottofondo-sposta', 'sottofondo-ruota', 'sottofondo-ritaglia', 'sottofondo-imposta', 'sottofondo-togli', 'sottofondo-inquadra',
    'sottofondo-ricarica', 'sottofondo-unisci', 'sottofondo-vettori', 'sottofondo-immagine']);
  const strumenti = m('comandiStrumenti')(c => c.gruppo === 'sottofondi');
  const scala = strumenti.find(s => s.name === 'sottofondi_sottofondo_scala');
  assert.deepEqual(semplice([scala.input_schema.required, Object.keys(scala.input_schema.properties)]), [['da', 'a', 'misura'], ['sottofondo', 'da', 'a', 'misura']]);
  assert.deepEqual(semplice(strumenti.filter(s => / Non modifica il disegno\.$/.test(s.description)).map(s => s.name)), ['sottofondi_sottofondi', 'sottofondi_sottofondo_inquadra', 'sottofondi_sottofondo_immagine']);
  for (const [parola, nome] of [['SFS', 'sottofondo-scala'], ['SCALA-SOTTOFONDO', 'sottofondo-scala'], ['ALLINEA-SOTTOFONDO', 'sottofondo-allinea'], ['ESTRAI-VETTORI', 'sottofondo-vettori'], ['XREF', 'sottofondo'], ['SF', 'sottofondo'], ['SFU', 'sottofondo-unisci']])
    assert.equal(m('comandoTrova')(parola).nome, nome);
  // senza pagina l'immagine di una zona non si può dare, e lo dice; con la pagina passa dal suo gancio
  const b = conImmagine();
  uguale([b.esegui('sottofondo-immagine', {}).codice, b.esegui('sottofondo-immagine', { da: [0, 0] }).codice], ['no', 'argomento']);
  b.m('RIF_GANCI').immagine = (lavoro, s, zona, lato, conDisegno) => ({ immagine: 'data:prova', tipo: 'image/jpeg', largo: lato, alto: lato / 2, da: [zona.x1, zona.y1], a: [zona.x2, zona.y2], pixelPerMetro: lato / (zona.x2 - zona.x1), nitida: true, conDisegno });
  const zona = b.esegui('sottofondo-immagine', { da: [0, 0], a: [10, 5], lato: 5000, disegno: true });
  uguale([zona.ok, zona.passo, zona.esito.immagine, zona.esito.largo, zona.esito.pixelPerMetro, zona.esito.conDisegno, zona.messaggio], [true, null, 'data:prova', 2000, 200, true, 'Immagine di rilievo.jpg: 2000 x 1000 pixel, da 0,00; 0,00 a 10,00; 5,00 m']);
  uguale(b.esegui('sottofondo-immagine', {}).esito.a, [50.8, 25.4], 'senza zona: tutto il sottofondo');
});
