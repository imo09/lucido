// Prove delle icone e dei menu, in un browser vero: ogni comando, ogni voce di menu e ogni voce del clic destro ha la sua icona (docs/piattaforma.md,
// L1); con un menu aperto nessuna scheda di suggerimento lo copre (L2). Con IMMAGINI=/cartella salva i menu, in chiaro e in scuro.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { pagina, pausa, finche, composta } from './banco.mjs';

const IMMAGINI = process.env.IMMAGINI;
const foto = async (p, nome) => { if (IMMAGINI) await p.screenshot({ path: path.join(IMMAGINI, 'icone-' + nome + '.png') }); };

test('ogni comando, voce di menu e voce del clic destro ha un\'icona che c\'è; nello stesso menu non ce ne sono due uguali', async () => {
  const { p, chiudi } = await pagina();
  const esito = await p.evaluate(() => {
    const voci = Object.values(VOCI_MENU).filter(v => !v.separatore), menu = {};
    for (const v of voci) (menu[v.menu + '/' + (v.dentro || '')] ||= []).push([voceIcona(v), v.id]);
    return { comandi: comandiElenco().filter(c => !dispIcona(c)).map(c => c.nome), menu: voci.filter(v => !ICONE[voceIcona(v)]).map(v => v.menu + '/' + v.id),
      destro: Object.entries(VOCI_CONTESTO).filter(([, v]) => !v.voci && typeof v.icona !== 'function' && !ICONE[voceIcona(v)]).map(([k]) => k),
      doppie: Object.entries(menu).flatMap(([dove, x]) => x.filter(([i], n) => x.findIndex(y => y[0] === i) !== n).map(([i, id]) => dove + ' ' + id + ': ' + i)),
      // un tracciato solo, che sta nella griglia: la misura vera, non i numeri scritti
      fuori: Object.keys(ICONE).filter(n => { const s = icona(n); document.body.append(s); const r = s.querySelector('path').getBBox(); s.remove(); return r.x < 1 || r.y < 1 || r.x + r.width > 23 || r.y + r.height > 23; }) };
  });
  assert.deepEqual(esito, { comandi: [], menu: [], destro: [], doppie: [], fuori: [] });
  await chiudi();
});

for (const tema of ['light', 'dark']) test('i menu aperti mostrano un\'icona per voce, ' + tema, async () => {
  const { p, chiudi } = await pagina({ tema });
  for (const nome of await p.evaluate(() => [...document.querySelectorAll('#menu button')].map(b => b.id))) {
    await p.click('#' + nome);
    assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll('.menu button')].filter(b => b.firstElementChild.tagName !== 'svg').map(b => b.textContent)), [], nome);
    await composta(p, nome); await foto(p, tema + '-' + nome);
    await p.keyboard.press('Escape');
  }
  await chiudi();
});

test('con un menu aperto la barra dei menu non ha schede; le voci del menu sì, di lato; chiuso il menu tutto torna', async () => {
  const { p, chiudi } = await pagina();
  await p.click('#menu-strumenti');
  const r = await p.evaluate(() => { const b = document.getElementById('menu-strumenti').getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; });
  await p.mouse.move(r[0] + 8, r[1] + 3, { steps: 4 }); await pausa(900);
  assert.equal(await p.evaluate(() => document.getElementById('sugg')), null, 'sul pulsante che ha aperto il menu');
  await p.hover('#menu-vista'); await pausa(900);
  assert.equal(await p.evaluate(() => document.getElementById('sugg')), null, 'su un altro pulsante della barra');
  await p.hover('.menu button:nth-of-type(2)'); await finche(p, () => document.getElementById('sugg'));
  assert.ok(await p.evaluate(() => document.getElementById('sugg').getBoundingClientRect().left >= document.querySelector('.menu button').getBoundingClientRect().right), 'di lato, non sopra le voci');
  // tornando sulla barra la scheda della voce se ne va
  await p.hover('#menu-vista'); await finche(p, () => !document.getElementById('sugg'));
  await p.keyboard.press('Escape');
  await p.mouse.move(700, 450); await p.hover('#menu-vista'); await finche(p, () => document.getElementById('sugg'));
  await chiudi();
});
