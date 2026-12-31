// Rifà icone e varianti del marchio da marchio.json, l'unico punto in cui è disegnato.
//   node strumenti/marchio.mjs    scrive icone/ e docs/marchio/; poi serve node build.mjs, che mette il segno in testata e nella schermata di avvio
// "pieno" sono le sagome; "tratti" sono le stesse sagome come due linee larghe, per l'avvio che le disegna; "piccolo" è il segno a 16 pixel, su pixel interi.
import fs from 'node:fs';
import path from 'node:path';

const RADICE = path.join(import.meta.dirname, '..');
const M = JSON.parse(fs.readFileSync(path.join(RADICE, 'marchio.json'), 'utf8'));
const { scuro, chiaro } = M.colori;
const segno = (forme, c) => `<path d="${forme.elle}" fill="${c.elle}"/><path d="${forme.quarto}" fill="${c.quarto}"/>`;
const svg = (riquadro, dentro) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${riquadro}">${dentro}</svg>\n`;
const icona = angolo => svg('-14 -14 92 92', `<rect x="-14" y="-14" width="92" height="92"${angolo ? ` rx="${angolo}"` : ''} fill="${scuro.fondo}"/>` + segno(M.pieno, scuro));

// i disegni da scrivere: una prova controlla che i file siano questi
export const DISEGNI = {
  'icone/icona.svg': icona(20),
  'icone/icona-maschera.svg': icona(0),   // a tutto campo: chi installa l'app la ritaglia come vuole, il segno sta nel cerchio sicuro
  'icone/icona-piccola.svg': svg('0 0 16 16', `<rect width="16" height="16" rx="3" fill="${scuro.fondo}"/>` + segno(M.piccolo, scuro)),
  'docs/marchio/su-scuro.svg': svg(M.riquadro, segno(M.pieno, scuro)),
  'docs/marchio/su-chiaro.svg': svg(M.riquadro, segno(M.pieno, chiaro)),
  'docs/marchio/un-colore.svg': svg(M.riquadro, segno(M.pieno, { elle: 'currentColor', quarto: 'currentColor' }))
};
const PNG = [['icone/icona-192.png', 'icone/icona.svg', 192], ['icone/icona-512.png', 'icone/icona.svg', 512], ['icone/icona-maschera-512.png', 'icone/icona-maschera.svg', 512]];

if (process.argv[1] === import.meta.filename) {
  for (const [f, testo] of Object.entries(DISEGNI)) fs.writeFileSync(path.join(RADICE, f), testo);
  const { createRequire } = await import('node:module');
  const { chromium } = createRequire(import.meta.url)('playwright');
  const b = await chromium.launch(), p = await b.newPage();
  for (const [f, da, lato] of PNG) {
    await p.setViewportSize({ width: lato, height: lato });
    await p.setContent(`<style>body{margin:0}svg{display:block;width:${lato}px;height:${lato}px}</style>` + DISEGNI[da]);
    await p.screenshot({ path: path.join(RADICE, f), omitBackground: true });
  }
  await b.close();
}
