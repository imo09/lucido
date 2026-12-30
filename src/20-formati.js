// FORMATI ITALIANI (Buona prassi B14): virgola per i decimali, punto per le migliaia, due decimali per gli importi.
// Motore: non tocca la pagina, si prova da solo con node (prove/motore.test.mjs).

// arrotonda(1.005) -> 1.01. Gli importi si tengono sempre a due decimali (errore E10).
function arrotonda(n, decimali = 2) {
  const p = 10 ** decimali;
  return Math.sign(n) * Math.round((Math.abs(n) + Number.EPSILON) * p) / p;
}

// numero(1234.5) -> "1.234,50"     numero(1234.5, 0) -> "1.235"     numero(-0.001) -> "0,00"
function numero(n, decimali = 2) {
  const tondo = arrotonda(n, decimali);
  const [interi, dec] = Math.abs(tondo).toFixed(decimali).split('.');
  return (tondo < 0 ? '-' : '') + interi.replace(/\B(?=(\d{3})+$)/g, '.') + (dec ? ',' + dec : '');
}

// importo(12.5) -> "12,50 €" (con uno spazio che non va a capo)
function importo(n) { return numero(n) + '\u00a0€'; }

// conta(1, 'voce', 'voci') -> "1 voce"     conta(8, 'voce', 'voci') -> "8 voci"     Le parole seguono il numero.
function conta(n, uno, tanti) { return n + ' ' + (n === 1 ? uno : tanti); }

// leggiNumero("1.234,50") -> 1234.5     leggiNumero("12.5") -> 12.5     leggiNumero("abc") -> NaN
// Accetta la virgola o il punto come decimale (scheda S58). Il punto vale come migliaia in forme come 1.234 o 1.234.567,89.
function leggiNumero(testo) {
  const t = String(testo).replace(/[\s€]/g, '');
  const m = /^(-?)(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d+))?$/.exec(t) || /^(-?)(\d+)\.(\d+)$/.exec(t);
  return m ? Number(m[1] + m[2].replace(/\./g, '') + '.' + (m[3] || '0')) : NaN;
}

// ora(data) -> "09:41"     giorno(data) -> "2026-12-24", per i nomi dei file
const due = n => String(n).padStart(2, '0');
function ora(quando = new Date()) { const d = new Date(quando); return due(d.getHours()) + ':' + due(d.getMinutes()); }
function giorno(quando = new Date()) { const d = new Date(quando); return d.getFullYear() + '-' + due(d.getMonth() + 1) + '-' + due(d.getDate()); }

// ---------- misure del disegno (deroga a B14: niente punto delle migliaia, vedi docs/progetto.md) ----------
// Le misure sono in metri, con virgola decimale e due decimali. Non hanno il punto delle migliaia, perché in ingresso
// il punto vale come decimale: "1.234" scritto in una coordinata è 1,234 m, non 1234 m.

// misura(4.4) -> "4,40"     misura(1234.5) -> "1234,50"     misura(0.125, 3) -> "0,125"
function misura(n, decimali = 2) {
  const t = arrotonda(n, decimali).toFixed(decimali);
  return (Number(t) === 0 ? t.replace('-', '') : t).replace('.', ',');
}

// coppia([6.6, 2.6]) -> "6,60; 2,60"     Come si mostra un punto a schermo.
function coppia(p, decimali = 2) { return misura(p[0], decimali) + '; ' + misura(p[1], decimali); }

// gradi(45) -> "45,00°"
function gradi(n, decimali = 2) { return misura(n, decimali) + '°'; }

// leggiMisura("4,40") -> 4.4     leggiMisura("4.40") -> 4.4     leggiMisura("80cm") -> 0.8     leggiMisura("abc") -> NaN
// Virgola o punto come decimale, mai le migliaia. Dopo il numero può esserci l'unità: m (predefinita), cm, mm.
function leggiMisura(testo) {
  const m = /^([+-]?)(\d+(?:[.,]\d+)?|[.,]\d+)\s*(m|cm|mm)?$/i.exec(String(testo).trim());
  if (!m) return NaN;
  const fattore = { m: 1, cm: 0.01, mm: 0.001 }[(m[3] || 'm').toLowerCase()];
  return Number(m[1] + m[2].replace(',', '.').replace(/^\./, '0.')) * fattore;
}

// quando(ms) -> "29/12/2026, 10:42": giorno e ora all'italiana, per gli elenchi
function quando(momento) { const d = new Date(momento); return due(d.getDate()) + '/' + due(d.getMonth() + 1) + '/' + d.getFullYear() + ', ' + ora(d); }
