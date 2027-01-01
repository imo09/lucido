// AFFIDABILITÀ E DISEGNI GRANDI, in un browser vero: la resa a gruppi è uguale a quella oggetto per oggetto, lo zoom di un disegno pesante mostra
// subito qualcosa e poi il disegno giusto.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { servizioFinto } from './assistente-banco.mjs';
import { pdfMinimo } from './riferimenti-pdf.mjs';
import { pagina, esegui, tela, finche, vai, composta, scarico, finestraAperta, avvisoIntero, quieta, senzaAvvio, svuotaAvvisi, pubblica, prossimaVersione, pausa, clicDisegno } from './banco.mjs';

for (const tema of ['light', 'dark']) test('resa a gruppi, ' + tema + ': gli stessi punti della resa oggetto per oggetto, con stili, muri, testi, blocchi e proposta', async () => {
  const { p, chiudi } = await pagina({ tema });
  await esegui(p, 'muro', { punti: [[0, 0], [5, 0], [5, 4], [0, 4]], chiudi: true });
  await esegui(p, 'tratteggio', { punti: [[1, 1], [2, 1], [2, 2], [1, 2]], motivo: 'linee', lucido: 'REVISIONE' });
  await esegui(p, 'inserisci', { blocco: 'LAVABO', punto: [3, 1] });
  await esegui(p, 'quota', { da: [0, 0], a: [5, 0], linea: [2, -1] });
  await esegui(p, 'testo', { pos: [2, 3], testo: 'Soggiorno' });
  for (let i = 0; i < 40; i++) await esegui(p, 'linea', { punti: [[6 + i / 10, 0], [7 + i / 7, 4]] });
  assert.deepEqual(await p.evaluate(() => ['muro', 'tratteggio', 'inserimento', 'quota', 'testo', 'linea'].filter(tipo => !W.doc.oggetti.some(o => o.tipo === tipo))), [], 'nel disegno c\'è di tutto');
  await p.evaluate(() => W.registro.esegui('Stili', t => W.doc.oggetti.filter(o => o.tipo === 'linea').forEach((o, i) => t.cambia(o.id, { colore: ['rosso', 'azzurro', null][i % 3] || undefined, tipoLinea: ['tratteggiata', undefined, 'tratto-punto'][i % 3] }))));
  await esegui(p, 'zoom', { modo: 'tutto' });
  await tela(p);
  const diversi = await p.evaluate(() => {
    const v = W.vista, doc = W.doc, fai = disegna => { const t = document.createElement('canvas'); t.width = v.largo; t.height = v.alto; const c = t.getContext('2d'); c.fillStyle = colore('--tavolo'); c.fillRect(0, 0, t.width, t.height); disegna(c); return c.getImageData(0, 0, t.width, t.height).data; };
    const a = fai(c => { for (const o of doc.oggetti) tracciaOggetto(c, doc, o, v, null); }), b = fai(c => resaOggetti(c, doc, doc.oggetti, v));
    let n = 0, segnati = 0;
    for (let i = 0; i < a.length; i += 4) { if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 60) n++; if (Math.abs(a[i] - a[0]) + Math.abs(a[i + 1] - a[1]) > 60) segnati++; }
    return { n, segnati };
  });
  assert.ok(diversi.segnati > 3000, 'il disegno si vede: ' + diversi.segnati);
  assert.ok(diversi.n < diversi.segnati * 0.02, 'punti diversi: ' + diversi.n + ' su ' + diversi.segnati);   // dove due tratti si incrociano nello stesso gruppo i bordi sfumano una volta sola
  await chiudi();
});

test('disegno pesante: lo zoom mostra subito l\'immagine di prima, poi il disegno vero', async () => {
  const { p, chiudi } = await pagina();
  await p.evaluate(() => { W.registro.esegui('Tante', t => { for (let i = 0; i < 6000; i++) t.aggiungi({ tipo: 'linea', da: [i % 100, i / 60], a: [i % 100 + 0.8, i / 60 + 0.5] }); }); });
  await esegui(p, 'zoom', { modo: 'tutto' });
  await tela(p);
  const esito = await p.evaluate(async () => {
    // come se l'ultimo ridisegno fosse costato troppo: la soglia di tempo dipende dalla macchina, il meccanismo no
    const copia = document.createElement('canvas'); copia.width = AREA.tela.width; copia.height = AREA.tela.height; copia.getContext('2d').drawImage(AREA.tela, 0, 0);
    const v = W.vista; RESA.immagine = copia; RESA.mossa = false; RESA.vista = { cx: v.cx, cy: v.cy, zoom: v.zoom, largo: v.largo, alto: v.alto, giro: 0 };
    vistaZooma(v, 1.5); let interi = 0; const vera = disegnaTela; disegnaTela = () => { interi++; vera(); };
    resaTela(); const subito = interi; await new Promise(ok => setTimeout(ok, 400)); disegnaTela = vera;
    return { subito, dopo: interi };
  });
  assert.equal(esito.subito, 0, 'nessun ridisegno intero mentre si muove');
  assert.ok(esito.dopo >= 1, 'a riposo il disegno si rifà');
  await finche(p, () => IND_DI.has(W.doc));   // a pagina libera l'indice è pronto senza che nessuno l'abbia chiesto
  await finche(p, () => !RESA.mossa);
  await chiudi();
});

// un'immagine vera, piccola, messa sotto il disegno con il comando
const mettiImmagine = p => p.evaluate(async () => {
  const c = document.createElement('canvas'); c.width = 200; c.height = 100; const x = c.getContext('2d'); x.fillStyle = 'rgb(200, 40, 40)'; x.fillRect(0, 0, 200, 100);
  const id = await rifAllegatoPronto({ nome: 'foto.png', tipo: 'image/png', dati: await new Promise(ok => c.toBlob(ok)) }), esito = comandoEsegui(W, 'sottofondo', { allegato: id, pos: [0, 0], larghezza: 10 }, { fonte: 'codice' });
  if (!esito.ok) throw new Error(esito.errore);
  await salvaDisegno();
  return id;
});

for (const tema of ['light', 'dark']) test('copia di sicurezza, ' + tema + ': dice il peso prima, porta allegati e blocchi personali, su un altro dispositivo tornano, Annulla rimette anche la libreria; il promemoria', async () => {
  const { p, chiudi } = await pagina({ tema });
  const allegato = await mettiImmagine(p), personale = (q, nome) => q.evaluate(nome => libCopiaMetti({ versione: 1, blocchi: { ...libQui().blocchi, [nome]: { nome, base: [0, 0], oggetti: [{ tipo: 'cerchio', centro: [0, 0], raggio: 1 }] } }, storia: {} }, true), nome);
  assert.equal(await personale(p, 'STUFA'), true);
  await vai(p, 'impostazioni');
  assert.equal(await p.textContent('#copia-ultima'), 'Nessuna copia fatta da qui');
  await p.click('#esporta'); await finestraAperta(p);
  assert.match(await p.textContent('dialog'), /1 disegno e 1 blocco personale, con 1 allegato: /);
  assert.match(await p.textContent('dialog'), /Con gli allegati il file pesa \d+,\d\d MB, senza \d+,\d\d MB/);
  await composta(p, 'finestra della copia');
  const [file] = await Promise.all([p.waitForEvent('download'), p.click('#copia-con')]);
  assert.match(file.suggestedFilename(), /^lucido-copia-\d{4}-\d\d-\d\d\.lucidocopia$/);
  const contenuto = fs.readFileSync(await file.path());
  await finche(p, () => /^Ultima copia: /.test(document.getElementById('copia-ultima').textContent));
  await composta(p, 'impostazioni con la copia');
  // la copia senza allegati è il file di sempre
  await p.click('#esporta'); await finestraAperta(p);
  const leggera = await scarico(p, () => p.click('#copia-senza'));
  assert.deepEqual([JSON.parse(leggera.testo).disegni.length, Object.keys(JSON.parse(leggera.testo).libreria.blocchi)], [1, ['STUFA']]);
  await chiudi();
  // un altro dispositivo: si importa con Unisci, il disegno e il suo sfondo ci sono
  const q = await pagina({ tema }), suoi = () => q.p.evaluate(() => Object.keys(LIB_PERSONALI.blocchi).sort().join());
  await personale(q.p, 'LANTERNA');
  await vai(q.p, 'impostazioni');
  const [scelta] = await Promise.all([q.p.waitForEvent('filechooser'), q.p.click('#importa')]);
  await scelta.setFiles({ name: 'copia.lucidocopia', mimeType: 'application/octet-stream', buffer: contenuto });
  await finestraAperta(q.p);
  assert.match(await q.p.textContent('dialog'), /Nel file: 1 disegno, 1 blocco personale e 1 allegato\. Qui: 1 disegno e 1 blocco personale\..*Unisci: 1 disegno nuovo, 1 blocco personale nuovo, 1 allegato\./);
  await composta(q.p, 'finestra Importa con allegati e blocchi personali');
  await scarico(q.p, () => q.p.click('#unisci'));
  await avvisoIntero(q.p, 'Dati uniti'); await quieta(q.p);
  assert.equal(await q.p.evaluate(async id => { const a = await allegatoLeggi(id); return a && a.nome; }, allegato), 'foto.png');
  assert.equal(await suoi(), 'LANTERNA,STUFA');
  await q.p.click('.avviso.con-azione button'); await finche(q.p, () => inCorso === 0 && !LIB_PERSONALI.blocchi.STUFA); await quieta(q.p);
  assert.deepEqual([await suoi(), await q.p.evaluate(async () => (await magazzinoTutti()).disegni.length)], ['LANTERNA', 1], 'Annulla rimette disegni e libreria');
  // il promemoria: un disegno di venti giorni fa, mai copiato
  await q.p.evaluate(() => { document.getElementById('avvisi').replaceChildren(); INDICE = [{ id: 'x', nome: 'x', oggetti: 3, creato: Date.now() - 20 * 86400000, modificato: Date.now() }]; copRicorda(); });
  await avvisoIntero(q.p, 'Disegni senza copia di sicurezza');
  assert.equal(await q.p.evaluate(() => copRicorda()), false, 'una volta al giorno');
  await q.chiudi();
});

// ---------- proposta e conversazione che sopravvivono a una ricarica ----------
const CHIAVE = 'sk-ant-chiave-di-prova-0123456789';
const finto = p => p.evaluate(`window.__s = (${servizioFinto.toString()})(); window.fetch = __s.fetch; 0`);
const ricarica = async p => { await finche(p, () => !ATTESA.orologio); await p.evaluate(() => ATTESA.prossima); await p.reload(); await senzaAvvio(p); await finto(p); await quieta(p); await tela(p); };
const chiedi = async (p, testo) => { await p.fill('#ass-testo', testo); await p.press('#ass-testo', 'Enter'); await quieta(p); await finche(p, () => !assLavora); await tela(p); };
const inArchivio = p => p.evaluate(async () => { await ATTESA.prossima; return (await attesaDeposito().tutti('attesa')).join(''); });

test('ricarica con una proposta e una conversazione in attesa: tornano, si continua a parlare, si accetta; la chiave non è scritta; si cancella', async () => {
  const { p, chiudi } = await pagina();
  await p.evaluate(([posto, chiave]) => localStorage.setItem(posto, JSON.stringify({ chiave, acceso: true })), ['lucido-assistente', CHIAVE]);
  await esegui(p, 'linea', { punti: [[0, 0], [5, 0]] });
  await finto(p);
  await p.click('#azione-assistente');
  await p.evaluate(() => { const s = __s; s.risposte.push({ messaggio: s.messaggio([s.uso('disegna_cerchio', { centro: [2, 2], raggio: 1 })]) }, { messaggio: s.messaggio([s.testo('Ecco un cerchio.')]) }); });
  await chiedi(p, 'un cerchio, la chiave è ' + CHIAVE);
  await p.evaluate(() => attesaSalva());
  const scritto = await inArchivio(p);
  assert.ok(scritto.includes('Ecco un cerchio.') && !scritto.includes(CHIAVE), 'la conversazione c\'è, la chiave no');
  assert.equal(await p.evaluate(async () => { const t = await magazzinoTutti(); return JSON.stringify(t).includes('Ecco un cerchio'); }), false, 'né nel disegno né nella copia');
  await ricarica(p);
  assert.match(await p.textContent('#proposta-testo'), /^Assistente: un cerchio, .*, 1 operazione$/);
  await p.click('#azione-assistente');
  assert.match(await p.textContent('#ass-filo'), /un cerchio.*Ecco un cerchio\..*Proposta, 1 operazione.*Aggiunge Cerchio su 0 \(1\)/s);
  // si continua: il servizio riceve la conversazione intera, la proposta cresce
  await p.evaluate(() => { const s = __s; s.risposte.push({ messaggio: s.messaggio([s.uso('disegna_cerchio', { centro: [4, 2], raggio: 1 })]) }, { messaggio: s.messaggio([s.testo('Due.')]) }); });
  await chiedi(p, 'un altro');
  assert.equal(await p.evaluate(() => __s.partite[0].corpo.messages.length), 5);
  await ricarica(p);
  await p.click('#proposta-accetta');
  assert.deepEqual(await p.evaluate(() => [W.doc.oggetti.length, W.registro.fatti.length, W.registro.proposta]), [3, 1, null]);
  await p.evaluate(() => salvaDisegno()); await p.evaluate(() => attesaSalva());
  await ricarica(p);
  assert.equal(await p.isVisible('#proposta'), false, 'accettata: non torna');
  await p.click('#azione-assistente');
  assert.match(await p.textContent('#ass-filo'), /Accettata alle/);
  await p.click('#ass-nuova');
  await p.evaluate(() => attesaSalva());
  assert.equal(await inArchivio(p), '');
  await chiudi();
});

test('la proposta non torna se il disegno è cambiato, e lo dice; una proposta senza assistente torna lo stesso', async () => {
  const { p, chiudi } = await pagina();
  await finto(p);
  await esegui(p, 'linea', { punti: [[0, 0], [5, 0]] });
  await p.evaluate(async () => { const q = propostaApri(W.registro, { titolo: 'Elenco', fonte: 'codice' }); comandoEsegui(W, 'linea', { punti: [[0, 1], [5, 1]] }, { proposta: q }); await salvaDisegno(); await attesaSalva(); });
  await ricarica(p);
  assert.equal(await p.textContent('#proposta-testo'), 'Elenco, 1 operazione');
  // un'altra scheda cambia il disegno
  await p.evaluate(async () => { const letto = await magazzinoLeggi(W.doc.id); letto.doc.oggetti[0] = { ...letto.doc.oggetti[0], a: [9, 9] }; await magazzinoSalva(letto.doc); });
  await ricarica(p);
  assert.equal(await p.isVisible('#proposta'), false);
  assert.match(await p.evaluate(() => W.sessione.storia.map(r => r.testo).join(' ')), /il disegno è cambiato/);
  await chiudi();
});

// ---------- lettore di PDF al primo uso ----------
const metti = (p, nome, dati) => p.evaluate(async ([nome, byte]) => { await rifMettiFile(new File([new Uint8Array(byte)], nome, { type: 'application/pdf' })); return W.doc.sottofondi.map(s => s.nome); }, [nome, [...dati]]);
const tenuti = p => p.evaluate(async () => { const esito = {}; for (const k of await caches.keys()) esito[k] = (await (await caches.open(k)).keys()).map(r => r.url.split('/lib/')[1]).filter(Boolean).sort(); return esito; });
// senza rete il browser scrive da sé una riga in console per il file che non arriva: è l'unica ammessa, e si toglie dal conto degli errori
const soloLaRete = errori => assert.deepEqual(errori.splice(0), ['Failed to load resource: net::ERR_FAILED']);

test('PDF: il lettore non si scarica prima; senza rete al primo PDF lo dice e non lascia nulla a metà; poi resta, senza rete e dopo un aggiornamento', async () => {
  pubblica({ daCapo: true });
  const { p, contesto, errori, chiudi } = await pagina();
  await finche(p, () => navigator.serviceWorker.controller);
  assert.deepEqual(Object.values(await tenuti(p)), [[]], 'all\'installazione nessuna libreria');
  await contesto.setOffline(true);
  assert.deepEqual(await metti(p, 'pianta.pdf', pdfMinimo()), []);
  await avvisoIntero(p, 'Per il primo PDF serve la rete: riprova');
  assert.equal(await p.evaluate(async () => (await allegatiDi(W.doc.id)).length), 0, 'l\'allegato di prova non resta');
  await svuotaAvvisi(p);
  await contesto.setOffline(false);
  assert.deepEqual(await metti(p, 'pianta.pdf', pdfMinimo()), ['pianta.pdf'], 'tornata la rete si riprova e riesce');
  await finche(p, async () => { for (const k of await caches.keys()) if ((await (await caches.open(k)).keys()).filter(r => r.url.includes('/lib/pdfjs/')).length === 9) return true; return false; });
  await p.evaluate(() => salvaDisegno());
  // senza rete, riaprendo l'app: il PDF si vede
  const letto = () => finche(p, () => W && W.doc.sottofondi[0] && rifContenuto(W.doc.sottofondi[0]) && rifContenuto(W.doc.sottofondi[0]).stato === 'pronto', null, 20000);
  await contesto.setOffline(true);
  await p.reload(); await senzaAvvio(p); await letto(); await quieta(p);
  await contesto.setOffline(false);
  // una versione nuova: la memoria cambia, il lettore c'è ancora e non si riscarica dalla rete
  const richieste = [];
  contesto.on('request', r => { if (r.url().includes('/lib/')) richieste.push(r.url()); });
  pubblica({ versione: prossimaVersione(1440) });
  // si torna in primo piano finché l'app se ne accorge: il primo controllo può cadere su quello che il browser fa da sé dopo la ricarica
  for (let i = 0; i < 20 && !await p.evaluate(() => !!aggiorna); i++) { await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await pausa(1000); }
  assert.equal(await p.evaluate(() => !!aggiorna), true, 'la versione nuova è pronta');
  assert.deepEqual(richieste, [], 'preso dalla memoria vecchia');
  await contesto.setOffline(true);
  await p.evaluate(() => { aggiorna(); });
  await finche(p, async () => { const k = await caches.keys(); return k.length === 1 && k[0].includes('-9.'); }, null, 15000);
  await senzaAvvio(p); await letto();
  assert.equal(Object.values(await tenuti(p))[0].length, 9);
  await contesto.setOffline(false);
  soloLaRete(errori);
  await chiudi();
  pubblica({ daCapo: true });
});

test('PDF: un disegno che ha un PDF aperto senza rete per la prima volta dice perché non si vede, e si rilegge da solo quando la rete torna', async () => {
  const { p, contesto, errori, chiudi } = await pagina();
  await metti(p, 'pianta.pdf', pdfMinimo());
  await p.evaluate(async () => { await salvaDisegno(); await navigator.serviceWorker.ready; });
  await finche(p, async () => { for (const k of await caches.keys()) if ((await (await caches.open(k)).keys()).filter(r => r.url.includes('/lib/pdfjs/')).length === 9) return true; return false; });
  await p.evaluate(async () => { for (const k of await caches.keys()) { const c = await caches.open(k); for (const r of await c.keys()) if (r.url.includes('/lib/')) await c.delete(r); } });
  const sessione = await contesto.newCDPSession(p); await sessione.send('Network.clearBrowserCache');
  await contesto.setOffline(true);
  await p.reload(); await senzaAvvio(p);
  await finche(p, () => W && W.doc.sottofondi[0] && rifContenuto(W.doc.sottofondi[0]) && rifContenuto(W.doc.sottofondi[0]).serveRete);
  assert.equal(await p.evaluate(() => rifContenuto(W.doc.sottofondi[0]).messaggio), 'Per il primo PDF serve la rete: riprova');
  await contesto.setOffline(false);
  await p.evaluate(() => dispatchEvent(new Event('online')));   // la rete finta delle prove, dopo una ricarica, non lo annuncia
  await finche(p, () => rifContenuto(W.doc.sottofondi[0]).stato === 'pronto', null, 20000);
  soloLaRete(errori);
  await chiudi();
});

// ---------- ingombro dei testi ----------
test('testi: ciò che si vede sta nel suo ingombro, e l\'ingombro non è molto più largo; un clic fuori dalla scritta non la prende', async () => {
  const { p, chiudi } = await pagina();
  const righe = ['Soggiorno 24,50 m²', 'AVATAR TAVOLO', 'illi', 'MWMWM', '\u00c8 gi\u00e0 pi\u00f9 lunga (p)', '\u00c5 [Qy] {j} $', '1:100', 'Parete in laterizio, intonaco civile'];
  const esito = await p.evaluate(async righe => {
    await document.fonts.load('400 100px "Space Grotesk"');
    const t = document.createElement('canvas'); t.width = 3600; t.height = 400;
    const c = t.getContext('2d', { willReadFrequently: true }), v = { cx: 18, cy: 1, zoom: 100, largo: 3600, alto: 400 }, fuori = [];
    for (const testo of righe) for (const all of ['sx', 'centro', 'dx']) {
      const prim = { p: 'testo', pos: [18, 1], testo, h: 0.72, angolo: 0, all }, rq = primIngombro(prim);
      c.clearRect(0, 0, 3600, 400); traccia(c, prim, v, { colore: 'black', largo: 1 });
      const d = c.getImageData(0, 0, 3600, 400).data; let x1 = 9999, x2 = 0, y1 = 9999, y2 = 0;
      for (let y = 0; y < 400; y++) for (let x = 0; x < 3600; x++) if (d[(y * 3600 + x) * 4 + 3] > 60) { x1 = Math.min(x1, x); x2 = Math.max(x2, x); y1 = Math.min(y1, y); y2 = Math.max(y2, y); }
      const [a, b] = vistaSchermo(v, [rq.x1, rq.y2]), [e, f] = vistaSchermo(v, [rq.x2, rq.y1]);
      // 3 px su lettere alte 72: il bordo sfumato dei segni sottili cambia di un punto da un computer all'altro
      if (x1 < a - 3 || x2 > e + 3 || y1 < b - 3 || y2 > f + 3 || e - a > (x2 - x1) * 1.08 + 16) fuori.push([testo, all, [x1, y1, x2, y2], [a, b, e, f].map(Math.round)]);
    }
    return fuori;
  }, righe);
  assert.deepEqual(esito, []);
  await esegui(p, 'testo', { pos: [0, 0], testo: 'illi', altezza: 1 }); await esegui(p, 'zoom', { modo: 'tutto' }); await tela(p);
  const clic = async punto => { await clicDisegno(p, punto); return p.evaluate(() => W.selezione.elenco().length); };
  assert.equal(await clic([0.7, 0.5]), 1);
  await p.keyboard.press('Escape');
  assert.equal(await clic([1.9, 0.5]), 0, 'prima il riquadro arrivava a 2,40');
  await chiudi();
});

// ---------- scorciatoia dell'assistente ----------
test('F4 apre l\'assistente con il cursore nel campo e lo richiude, anche a comando avviato; sta nel menu e nella tabella delle scorciatoie', async () => {
  const { p, chiudi } = await pagina();
  await p.evaluate(([posto, chiave]) => localStorage.setItem(posto, JSON.stringify({ chiave, acceso: true })), ['lucido-assistente', CHIAVE]);
  await p.fill('#comando', 'L'); await p.press('#comando', 'Enter');
  await p.keyboard.press('F4');
  assert.deepEqual(await p.evaluate(() => [assAperto, document.activeElement.id, document.getElementById('lavoro').dataset.comando]), [true, 'ass-testo', 'linea']);
  await p.keyboard.type('una bozza');
  await p.keyboard.press('F4');
  assert.deepEqual(await p.evaluate(() => [assAperto, document.activeElement.id, document.getElementById('lavoro').dataset.comando]), [false, 'comando', 'linea']);
  await p.keyboard.press('F4');
  assert.equal(await p.inputValue('#ass-testo'), 'una bozza', 'ciò che era scritto resta');
  await p.keyboard.press('F4');
  assert.ok(await p.evaluate(() => scorcTabella(SCORCIATOIE, STATI).some(g => g.righe.some(r => r.tasti === 'F4' && r.guida === 'assistente'))));
  await p.keyboard.press('Escape');
  await p.click('#menu-strumenti');
  assert.match(await p.textContent('.menu'), /Assistente\s*F4/);
  await chiudi();
});

// ---------- sottofondi: scelti con un clic, visibili in una proposta ----------
// due immagini colorate negli allegati: una messa sul disegno (4 x 3 m con l'angolo in 0,0), l'altra da mettere con una proposta
const allegatoColorato = (p, tinta) => p.evaluate(async tinta => {
  const t = document.createElement('canvas'); t.width = 400; t.height = 300;
  const c = t.getContext('2d'); c.fillStyle = tinta; c.fillRect(0, 0, 400, 300);
  return rifAllegatoPronto({ nome: tinta + '.png', tipo: 'image/png', dati: await new Promise(si => t.toBlob(si, 'image/png')) });
}, tinta);
const puntoDi = (p, q) => p.evaluate(q => { const s = vistaSchermo(W.vista, q), d = AREA.c.getImageData(Math.round(s[0] * AREA.dpr), Math.round(s[1] * AREA.dpr), 1, 1).data; return [...d].slice(0, 3); }, q);

test('sottofondi con un clic: dal bordo sempre, dall\'interno se liberi; gli oggetti vengono prima, il riquadro a due clic resta, il clic destro ha le azioni', async () => {
  const { p, chiudi } = await pagina();
  const id = await allegatoColorato(p, 'red');
  await esegui(p, 'sottofondo', { allegato: id, pos: [0, 0], larghezza: 4 });
  await esegui(p, 'linea', { punti: [[1, 1], [3, 1]] });
  await p.evaluate(() => { vistaInquadra(W.vista, { x1: -2, y1: -2, x2: 6, y2: 5 }); ridisegna(); rifScegliSottofondo(null, true); W.selezione.svuota(); });
  await tela(p);
  const com = () => p.evaluate(() => [W.sottofondoScelto || null, W.selezione.quanti(), !!RIQ.primo]), s = await p.evaluate(() => W.doc.sottofondi[0].id);
  await clicDisegno(p, [0, 1.5]);
  assert.deepEqual(await com(), [s, 0, false], 'il bordo sceglie e basta');
  await clicDisegno(p, [5, 4]);
  assert.deepEqual(await com(), [null, 0, true], 'fuori: lascia e comincia un riquadro');
  await p.keyboard.press('Escape');
  await clicDisegno(p, [2, 2]);
  assert.deepEqual(await com(), [s, 0, true], 'dentro uno libero: sceglie, e il riquadro parte');
  await p.keyboard.press('Escape');
  assert.deepEqual(await com(), [s, 0, false]);
  await p.keyboard.press('Escape');
  assert.deepEqual(await com(), [null, 0, false], 'Esc lo lascia');
  await clicDisegno(p, [0, 1.5]); await clicDisegno(p, [2, 1]);
  assert.deepEqual(await com(), [null, 1, false], 'un oggetto viene prima');
  await p.keyboard.press('Escape');
  await esegui(p, 'sottofondo-imposta', { sottofondo: s, bloccato: true });
  await clicDisegno(p, [2, 2]);
  assert.deepEqual(await com(), [null, 0, true], 'dentro uno bloccato non si sente');
  await p.keyboard.press('Escape');
  await clicDisegno(p, [4, 1.5]);
  assert.deepEqual(await com(), [s, 0, false], 'il bordo di uno bloccato sì');
  // durante un comando i clic sono suoi
  await p.keyboard.press('Escape');
  await p.fill('#comando', 'L'); await p.press('#comando', 'Enter');
  await clicDisegno(p, [0, 1.5]);
  assert.equal((await com())[0], null);
  await p.keyboard.press('Escape');
  await clicDisegno(p, [2, 2.5], { button: 'right' });
  assert.match(await p.textContent('.menu'), /Sottofondo red\.png/);
  await p.click('.menu button:has-text("Sottofondo red.png")');
  await p.click('.menu button:has-text("Porta sopra")');
  await finche(p, () => !document.querySelector('.menu'));
  await chiudi();
});

test('una proposta che mette, cambia e toglie sottofondi si vede sul disegno prima di accettarla; rifiutata, torna tutto com\'era', async () => {
  const { p, chiudi } = await pagina();
  const rosso = await allegatoColorato(p, 'red'), blu = await allegatoColorato(p, 'blue');
  await esegui(p, 'sottofondo', { allegato: rosso, pos: [0, 0], larghezza: 4 });
  await p.evaluate(() => { vistaInquadra(W.vista, { x1: -2, y1: -2, x2: 12, y2: 8 }); ridisegna(); });
  await tela(p);
  const vuoto = await puntoDi(p, [8, 1.5]), sopra = await puntoDi(p, [2, 1.5]);
  await p.evaluate(blu => { const pr = propostaApri(W.registro, { titolo: 'Prova' }), s = W.doc.sottofondi[0].id;
    pr.registro.esegui('Metti', t => { t.sottofondo.aggiungi({ genere: 'immagine', nome: 'blu', allegato: blu, pos: [6, 0], larghezza: 4, altezza: 3, scala: 1, opacita: 1, lucido: W.doc.sottofondi[0].lucido }); t.sottofondo.cambia(s, { pos: [0, 4] }); });
    notizia('proposta', W.registro.proposta); ridisegna(); ridisegnaSopra(); }, blu);
  await quieta(p); await tela(p);
  const nuovo = await puntoDi(p, [8, 1.5]);
  assert.ok(nuovo[2] - nuovo[0] > 150, 'il nuovo si vede: ' + nuovo);
  assert.deepEqual(await puntoDi(p, [2, 1.5]), vuoto, 'quello spostato non è più dov\'era');
  assert.deepEqual(await puntoDi(p, [2, 5.5]), sopra, 'ed è dove lo mette la proposta');
  assert.equal(await p.evaluate(() => W.doc.sottofondi.length), 1, 'il disegno vero non è cambiato');
  await p.click('#proposta-rifiuta');
  await tela(p);
  assert.deepEqual([await puntoDi(p, [8, 1.5]), await puntoDi(p, [2, 1.5])], [vuoto, sopra]);
  await p.evaluate(() => { propostaApri(W.registro, { titolo: 'Togli' }).registro.esegui('Togli', t => t.sottofondo.togli(W.doc.sottofondi[0].id)); notizia('proposta', W.registro.proposta); ridisegna(); });
  await tela(p);
  assert.deepEqual(await puntoDi(p, [2, 1.5]), sopra, 'quello da togliere si vede ancora');
  await p.click('#proposta-accetta');
  await tela(p);
  assert.deepEqual([await puntoDi(p, [2, 1.5]), await p.evaluate(() => W.doc.sottofondi.length)], [vuoto, 0]);
  await chiudi();
});
