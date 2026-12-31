// AFFIDABILITÀ E DISEGNI GRANDI, in un browser vero: la resa a gruppi è uguale a quella oggetto per oggetto, lo zoom di un disegno pesante mostra
// subito qualcosa e poi il disegno giusto.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { pagina, esegui, tela, finche, vai, composta, scarico, finestraAperta, avvisoIntero, quieta } from './banco.mjs';

for (const tema of ['light', 'dark']) test('resa a gruppi, ' + tema + ': gli stessi punti della resa oggetto per oggetto, con stili, muri, testi, blocchi e proposta', async () => {
  const { p, chiudi } = await pagina({ tema });
  await esegui(p, 'muro', { punti: [[0, 0], [5, 0], [5, 4], [0, 4]], chiudi: true });
  await esegui(p, 'tratteggio', { punti: [[1, 1], [2, 1], [2, 2], [1, 2]], motivo: 'linee', lucido: 'REVISIONE' });
  await esegui(p, 'inserisci', { blocco: 'LAVABO', punto: [3, 1] });
  await esegui(p, 'quota', { da: [0, 0], a: [5, 0], linea: [2, -1] });
  await esegui(p, 'testo', { punto: [2, 3], testo: 'Soggiorno' });
  for (let i = 0; i < 40; i++) await esegui(p, 'linea', { punti: [[6 + i / 10, 0], [7 + i / 7, 4]] });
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

for (const tema of ['light', 'dark']) test('copia di sicurezza, ' + tema + ': dice il peso prima, porta gli allegati, su un altro dispositivo tornano; il promemoria', async () => {
  const { p, chiudi } = await pagina({ tema });
  const allegato = await mettiImmagine(p);
  await vai(p, 'impostazioni');
  assert.equal(await p.textContent('#copia-ultima'), 'Nessuna copia fatta da qui');
  await p.click('#esporta'); await finestraAperta(p);
  assert.match(await p.textContent('dialog'), /1 disegno e 1 allegato: /);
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
  assert.equal(JSON.parse(leggera.testo).disegni.length, 1);
  await chiudi();
  // un altro dispositivo: si importa con Unisci, il disegno e il suo sfondo ci sono
  const q = await pagina({ tema });
  await vai(q.p, 'impostazioni');
  const [scelta] = await Promise.all([q.p.waitForEvent('filechooser'), q.p.click('#importa')]);
  await scelta.setFiles({ name: 'copia.lucidocopia', mimeType: 'application/octet-stream', buffer: contenuto });
  await finestraAperta(q.p);
  assert.match(await q.p.textContent('dialog'), /Nel file: 1 disegno e 1 allegato\. .*Unisci: 1 disegno nuovo, 1 allegato\./);
  await scarico(q.p, () => q.p.click('#unisci'));
  await avvisoIntero(q.p, 'Dati uniti'); await quieta(q.p);
  assert.equal(await q.p.evaluate(async id => { const a = await allegatoLeggi(id); return a && a.nome; }, allegato), 'foto.png');
  // il promemoria: un disegno di venti giorni fa, mai copiato
  await q.p.evaluate(() => { document.getElementById('avvisi').replaceChildren(); INDICE = [{ id: 'x', nome: 'x', oggetti: 3, creato: Date.now() - 20 * 86400000, modificato: Date.now() }]; copRicorda(); });
  await avvisoIntero(q.p, 'Disegni senza copia di sicurezza');
  assert.equal(await q.p.evaluate(() => copRicorda()), false, 'una volta al giorno');
  await q.chiudi();
});
