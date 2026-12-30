// COORDINATE: come si scrive e come si legge un punto nella riga di comando. Nucleo, senza pagina.
// La virgola è il decimale, quindi le due coordinate si separano con il punto e virgola. In ingresso vale anche il punto come decimale.
//   4,40;2        assoluto: x 4,40 e y 2
//   @1,50;0       relativo all'ultimo punto: 1,50 a destra
//   @3<45         polare relativo: a 3 m dall'ultimo punto, in direzione 45 gradi
//   3<45          polare dall'origine
// Le misure possono portare l'unità: 80cm, 120mm (20-formati.js, leggiMisura). Gli angoli sono in gradi, antiorari dall'asse X.

// leggiPunto('@1,5;0', [2, 2]) -> [3.5, 2]     Restituisce null se il testo non è un punto. Un punto relativo senza base vale dall'origine.
function leggiPunto(testo, base) {
  let t = String(testo).trim().replace(/\s+/g, '');
  const relativo = t.startsWith('@');
  if (relativo) t = t.slice(1);
  const da = relativo && ePunto(base) ? base : [0, 0];
  const polare = /^([^<;]+)<([^<;]+)$/.exec(t), piano = /^([^<;]+);([^<;]+)$/.exec(t);
  if (polare) {
    const d = leggiMisura(polare[1]), a = leggiMisura(polare[2].replace(/°$/, ''));
    return Number.isNaN(d) || Number.isNaN(a) ? null : pPolare(da, d, a);
  }
  if (!piano) return null;
  const x = leggiMisura(piano[1]), y = leggiMisura(piano[2]);
  return Number.isNaN(x) || Number.isNaN(y) ? null : [da[0] + x, da[1] + y];
}

// scriviPunto([4.4, 2]) -> "4,40;2,00"     La forma che leggiPunto rilegge, per storia dei comandi ed esempi.
const scriviPunto = (p, decimali = 2) => misura(p[0], decimali) + ';' + misura(p[1], decimali);

// leggiAngolo('45') -> 45     leggiAngolo('45°') -> 45
const leggiAngolo = testo => leggiMisura(String(testo).trim().replace(/°$/, ''));
