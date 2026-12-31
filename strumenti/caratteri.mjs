// Legge le misure del carattere dei disegni dal suo file (font/SpaceGrotesk-400.woff2), senza librerie.
//   node strumenti/caratteri.mjs    stampa la tabella CAR_LARGHI di src/22-caratteri.js, da rifare se si cambia il carattere
// La prova dell'affidabilità usa leggiCarattere per controllare che la tabella sia quella del file.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

// leggiCarattere(dati) -> Map(carattere -> larghezza in millesimi del corpo)
export function leggiCarattere(b) {
  // woff2: testata, elenco delle tabelle con numeri a lunghezza variabile, poi un blocco solo compresso
  const NOTE = ['cmap', 'head', 'hhea', 'hmtx'], tabelle = {};
  let p = 48, posto = 0;
  const numero = () => { for (let v = 0; ;) { const x = b[p++]; v = v * 128 + (x & 127); if (!(x & 128)) return v; } };
  for (let i = b.readUInt16BE(12); i > 0; i--) {
    const segno = b[p++], quale = segno & 63, forma = segno >> 6;
    if (quale === 63) p += 4;
    let lungo = numero();
    const trasformata = quale === 10 || quale === 11 ? forma === 0 : forma !== 0;   // 10 e 11: glyf e loca
    if (trasformata) lungo = numero();
    if (NOTE[quale]) { if (trasformata) throw new Error('tabella ' + NOTE[quale] + ' in una forma non prevista'); tabelle[NOTE[quale]] = [posto, posto + lungo]; }
    posto += lungo;
  }
  const dati = zlib.brotliDecompressSync(b.subarray(p, p + b.readUInt32BE(20))), t = nome => dati.subarray(...tabelle[nome]);
  const corpo = t('head').readUInt16BE(18), quante = t('hhea').readUInt16BE(34), larghi = t('hmtx'), mappa = t('cmap'), esito = new Map();
  for (let i = 0; i < mappa.readUInt16BE(2); i++) {
    const m = mappa.subarray(mappa.readUInt32BE(8 + i * 8));
    if (m.readUInt16BE(0) !== 4) continue;   // forma 4: gli intervalli di Unicode
    const n = m.readUInt16BE(6) / 2;
    for (let s = 0; s < n; s++) {
      const fine = m.readUInt16BE(14 + s * 2), inizio = m.readUInt16BE(16 + n * 2 + s * 2), scarto = m.readInt16BE(16 + n * 4 + s * 2), dove = 16 + n * 6 + s * 2, salto = m.readUInt16BE(dove);
      for (let k = inizio; k <= fine && k < 0xffff; k++) {
        let g = salto ? m.readUInt16BE(dove + salto + (k - inizio) * 2) : k;
        if (g || !salto) g = (g + scarto) & 0xffff;
        if (g) esito.set(String.fromCharCode(k), Math.round(larghi.readUInt16BE(Math.min(g, quante - 1) * 4) * 1000 / corpo));
      }
    }
  }
  return esito;
}

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const larghi = leggiCarattere(fs.readFileSync(path.join(import.meta.dirname, '..', 'font', 'SpaceGrotesk-400.woff2')));
  const base = [...larghi.keys()].filter(c => c >= ' ' && c <= '~').sort(), altri = [...larghi.keys()].filter(c => c > '\u00a0' && !/[\p{M}\p{C}]/u.test(c) && c.normalize('NFD').length === 1).sort();
  console.log('ASCII ' + JSON.stringify(base.map(c => larghi.get(c))).replaceAll(',', ', '));
  console.log('ALTRI ' + altri.map(c => c + larghi.get(c)).join(' '));
}
