// Prove a schermo dell'ELENCO DI COMANDI, in un browser vero: la finestra con gli errori, l'inserimento in 0;0 e in un punto, il pannello
// Proposta con l'evidenza sul disegno, le voci tolte una per una e tutto accettato in un passo.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { pagina, riga, stato, oggetti, clicDisegno, esegui, tela, finche, composta, finestraAperta, finestraChiusa, vai } from './banco.mjs';

const righe = p => p.evaluate(() => [...document.querySelectorAll('#pannello-proposta .elc-riga')].map(r => r.classList.contains('elc-gruppo') ? '# ' + r.querySelector('h3').textContent : r.querySelector('.elc-nome').textContent));
const esempio = p => p.evaluate(() => 'Ecco:\n```json\n' + JSON.stringify(ELC_ESEMPIO) + '\n```');

for (const tema of ['light', 'dark']) test('importare un elenco, ' + tema + ': errori, 0;0, pannello Proposta, accetta', async () => {
  const { p, chiudi } = await pagina({ tema });
  await p.click('#menu-file');
  await p.click('.menu button:has-text("Importa un elenco")');
  await finestraAperta(p);
  assert.equal(await p.isDisabled('#elc-origine'), true);
  await p.fill('#elc-testo', '[{"nome":"a","comando":"muro","argomenti":{"punti":[[0,0],[3,0]]}},{"comando":"volta"},{"comando":"porta","argomenti":{"muro":"$b.0","distanza":1}}]');
  await finche(p, () => document.querySelectorAll('#elc-errori li').length === 2);
  assert.deepEqual(await p.evaluate(() => [document.getElementById('elc-riassunto').textContent, ...[...document.querySelectorAll('#elc-errori li')].map(l => l.textContent)]),
    ['1 oggetto pronto, da 1 comando. I comandi con errori restano fuori.', '2. volta: il comando non esiste', '3. porta: "$b.0": nessun comando precedente si chiama "b"']);
  await p.fill('#elc-testo', await esempio(p));
  await finche(p, () => !document.getElementById('elc-errori') && document.getElementById('elc-riassunto'));
  await p.click('#elc-origine');
  await finestraChiusa(p);
  assert.deepEqual(await righe(p), ['# MURI (4)', 'Muro, 6,00 m', 'Muro, 4,00 m', 'Muro, 6,00 m', 'Muro, 4,00 m', '# APERTURE (2)', 'Porta, 0,90 m', 'Finestra, 1,20 m', '# QUOTE (1)', 'Quota, 6,00 m']);
  assert.equal((await oggetti(p)).length, 0);
  await composta(p, 'pannello Proposta ' + tema);
  // passando sulla riga della quota, la quota si evidenzia sulla tela di sopra
  await p.hover('#pannello-proposta .elc-riga:last-of-type');
  assert.equal(await p.evaluate(() => ELC_VISTA.evidenza.length), 1);
  await tela(p);
  assert.ok(await p.evaluate(() => { const t = document.getElementById('tela-sopra'), d = t.getContext('2d').getImageData(0, 0, t.width, t.height).data; for (let i = 3; i < d.length; i += 4) if (d[i]) return true; return false; }), 'l\'evidenza si vede');
  await p.click('#pannello-proposta .elc-gruppo[data-lucido="QUOTE"] .bl');
  await p.click('#pannello-proposta [aria-label="Togli dalla proposta: Finestra, 1,20 m"]');
  assert.equal((await righe(p)).length, 7);
  await p.click('#elc-sposta');
  await riga(p, '0;0 1;1');
  await p.click('#proposta-accetta');
  const messi = await oggetti(p);
  assert.deepEqual([messi.map(o => o.tipo).join(' '), messi[0].da, (await stato(p)).passi.length], ['muro muro muro muro porta', [1, 1], 1]);
  assert.equal(await p.isVisible('#pannello-proposta'), false);
  await chiudi();
});

test('elenco al cursore: si sceglie il punto con un clic, vedendo che cosa arriva; Esc rifiuta', async () => {
  const { p, chiudi } = await pagina();
  await esegui(p, 'zoom', { modo: 'finestra', da: [-2, -2], a: [18, 12] });
  await riga(p, 'EC');
  await finestraAperta(p);
  await p.fill('#elc-testo', await esempio(p));
  await p.click('#elc-punto');
  await finestraChiusa(p);
  assert.match((await stato(p)).invito, /Dove va lo 0;0 dell'elenco \[Origine\]/);
  await clicDisegno(p, [8, 5]);
  const da = await p.evaluate(() => W.registro.proposta.doc.oggetti[0].da.map(v => Math.round(v * 10) / 10));
  assert.deepEqual(da, [8, 5]);
  await p.keyboard.press('Escape');
  assert.deepEqual([(await oggetti(p)).length, await p.evaluate(() => W.registro.proposta)], [0, null]);
  await chiudi();
});

test('le istruzioni non si copiano più dall\'app; la skill si scarica dalle Impostazioni', async () => {
  const { p, chiudi } = await pagina();
  assert.equal(await p.evaluate(() => !!comandoTrova('IS') || !!comandoTrova('istruzioni')), false);
  await riga(p, 'EC');
  await finestraAperta(p);
  assert.equal(await p.locator('#elc-istruzioni').count(), 0);
  await p.keyboard.press('Escape');
  await finestraChiusa(p);
  await vai(p, 'impostazioni');
  await composta(p, 'skill');
  const [file] = await Promise.all([p.waitForEvent('download'), p.click('#skill-scarica')]);
  assert.equal(file.suggestedFilename(), 'lucido-skill.zip');
  const dati = fs.readFileSync(await file.path());
  assert.equal(dati.subarray(0, 4).toString('latin1'), 'PK\x03\x04');
  assert.ok(dati.includes(fs.readFileSync(new URL('../skill/SKILL.md', import.meta.url))));
  await chiudi();
});
