// MISURE DEL CARATTERE dei disegni (Space Grotesk, normale). Nucleo, senza pagina: ingombri, scelta con un clic, legende ed esportazioni usano gli
// stessi numeri dappertutto, anche nelle prove senza browser. La tabella viene dal file del carattere: node strumenti/caratteri.mjs la rifà,
// e una prova controlla che sia quella giusta.

// larghezze in millesimi del corpo: prima dallo spazio alla tilde, poi gli altri segni che il carattere ha, ognuno seguito dalla sua larghezza
const CAR_LARGHI = [257, 253, 425, 628, 613, 772, 604, 251, 379, 377, 520, 620, 251, 455, 253, 370, 641, 418, 603, 604, 625, 599, 612, 564, 623, 612, 253, 253, 620, 620, 620, 580, 1026, 630, 661, 642, 663, 563, 540, 660, 656, 244, 594, 610, 546, 865, 664, 669, 601, 669, 631, 613, 588, 666, 619, 875, 638, 610, 577, 335, 370, 335, 620, 620, 280, 575, 644, 598, 644, 592, 442, 642, 613, 245, 247, 538, 245, 860, 613, 618, 644, 644, 377, 527, 460, 612, 539, 801, 593, 612, 521, 432, 240, 432, 620];
const CAR_ALTRI = new Map('¡253 ¢599 £628 ¤620 ¥620 ¦240 §498 ¨415 ©704 ª420 «683 ¬620 ®531 ¯417 °381 ±620 ²366 ³376 ´280 µ621 ¶577 \u00b7187 ¸323 ¹251 º437 »683 ¼815 ½823 ¾895 ¿580 Æ831 Ð663 ×620 Ø669 Þ601 ß628 æ925 ð615 ÷620 ø618 þ642 ı245 Œ838 œ1022 ʻ251 ʼ251 ˆ453 ˚306 ˜427 \u2013607 \u2014911 ‘251 ’251 ‚251 “425 ”425 „425 •360 …679 ′202 ″365 ‹462 ›462 ⁄651 €683 ™566 ↑620 ↓620 −620 ∕386'.split(' ').map(x => [x[0], Number(x.slice(1))]));
const CAR_MAIUSCOLE = 0.72;   // l'altezza di un testo è quella delle maiuscole: 0,72 del corpo (traccia, 56-area.js)

// carLargo('Muri', 2.5) -> quanto è largo il testo, nella stessa unità dell'altezza. Un accento non allarga la sua lettera. Un segno che il carattere
// non ha lo mette il sistema: si conta come una cifra, o come un quadrato se è di una scrittura orientale. Gli avvicinamenti fra coppie di lettere
// (AV, To) non si contano: il testo vero può essere un po' più stretto, mai più largo di un soffio.
function carLargo(testo, alto) {
  let somma = 0;
  for (const c of String(testo)) {
    let k = c.codePointAt(0);
    if (k > 191 && k < 7936 && !CAR_ALTRI.has(c)) k = c.normalize('NFD').codePointAt(0);
    if (k >= 768 && k < 880) continue;   // un accento scritto a parte
    somma += k > 31 && k < 127 ? CAR_LARGHI[k - 32] : k === 160 ? CAR_LARGHI[0] : CAR_ALTRI.get(c) || (k >= 0x2e80 ? 1000 : 620);
  }
  return somma / 1000 * alto / CAR_MAIUSCOLE;
}
// carAlto('Più', 2.5) -> [sopra, sotto]: quanto sale dalla linea di base e quanto scende. Di solito le maiuscole e un margine; di più con una lettera
// che scende (g, p), con una parentesi, con una maiuscola accentata
function carAlto(testo, alto) {
  const t = String(testo);
  return [/[\u00c0-\u00c5\u00c8-\u00cf\u00d1-\u00d6\u00d9-\u00dd]/.test(t) ? alto * 1.33 : /[$()[\]{|}\\/]/.test(t) ? alto * 1.13 : alto * 1.03, /[$()[\]{|}]/.test(t) ? alto * 0.35 : /[gjpqyQ@\\/\u00a7\u00b5\u00b8\u00c7\u00e7\u00fd-\u00ff]/.test(t) ? alto * 0.31 : alto * 0.2];
}
