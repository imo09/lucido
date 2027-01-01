// TESSITURE DI MATTONI E SEGNI PER LE PRATICHE: si aggiungono a TEX_PRONTE (37-texture-pronte.js, che va letto prima: per questo il file non si chiama
// "apparecchi"). Le tessiture sono in prospetto e a misura vera, per calcolo: mattone 25 x 12 x 5,5 cm, giunto 1 cm. Schemi: Neufert, pag. 76.
// Ci sono già MATTONI-A-VISTA (a cortina, di fascia) e MATTONI-FASCIA-TESTA (gotico, che in inglese si chiama "Flemish").
const TEX_QUARTO = 0.065;   // un quarto di mattone con il suo giunto, e anche un corso con il suo
const texTondo = v => Math.round(v * 1e6) / 1e6;
// texMattoni('Titolo', quarti, [['FT', 0], ['T', 1]]): un modulo largo tanti quarti, e per ogni corso, dal basso, che cosa si ripete (F fascia, T testa) e da
// che quarto comincia
const texMattoni = (titolo, quarti, corsi) => TEX_D(titolo, 'rivestimenti', 'vera', texTondo(quarti * TEX_QUARTO), texTondo(corsi.length * TEX_QUARTO), 0, corsi.flatMap(([pezzi, da], r) => {
  const fatti = [];
  for (let x = 0, i = 0; x < quarti; i++) { const fascia = pezzi[i % pezzi.length] === 'F'; fatti.push(texRettangolo(texTondo((da + x) * TEX_QUARTO), texTondo(r * TEX_QUARTO), fascia ? 0.25 : 0.12, 0.055)); x += fascia ? 4 : 2; }
  return fatti;
}));
// a spina: due mattoni ad angolo retto, girati di 45 gradi. Girato, il reticolo della spina torna dritto
function texSpinaDritta(titolo, lungo, alto, fuga) {
  const w = alto + fuga, n = Math.round((lungo + fuga) / w), giro = ([x, y]) => [(x - y) / Math.SQRT2, (x + y) / Math.SQRT2];
  const pezzo = (x, y, a, b) => texSpezzata([[x, y], [x + a, y], [x + a, y + b], [x, y + b]].map(giro), true);
  return TEX_D(titolo, 'rivestimenti', 'vera', n * w * Math.SQRT2, w * Math.SQRT2, 0, [pezzo(0, 0, lungo, alto), pezzo(n * w, -(n - 1) * w, alto, lungo)]);
}
Object.assign(TEX_PRONTE, {
  'MATTONI-DI-TESTA': TEX_M('Mattoni di testa', 'rivestimenti', 'vera', { tipo: 'piastrelle', largo: 0.12, alto: 0.055, fuga: 0.01, sfalso: 0.5 }),
  'MATTONI-FASCIA-UN-QUARTO': TEX_M('Mattoni di fascia, sfalsati di un quarto', 'rivestimenti', 'vera', { tipo: 'piastrelle', largo: 0.25, alto: 0.055, fuga: 0.01, sfalso: 0.25 }),
  'MATTONI-SOVRAPPOSTI': TEX_M('Mattoni sovrapposti, giunti in fila', 'rivestimenti', 'vera', { tipo: 'piastrelle', largo: 0.25, alto: 0.055, fuga: 0.01 }),
  'MATTONI-IN-PIEDI': TEX_M('Mattoni in piedi', 'rivestimenti', 'vera', { tipo: 'piastrelle', largo: 0.055, alto: 0.25, fuga: 0.01 }),
  'MATTONI-INGLESE': texMattoni('Mattoni all\'inglese', 4, [['F', 0], ['T', 1]]),
  'MATTONI-A-CROCE': texMattoni('Mattoni a croce', 4, [['F', 0], ['T', 1], ['F', 2], ['T', 1]]),
  'MATTONI-OLANDESE': texMattoni('Mattoni all\'olandese, misti e di testa', 6, [['FT', 0], ['T', 1]]),
  'MATTONI-DUE-FASCE-TESTA': texMattoni('Mattoni, due fasce e una testa', 10, [['FFT', 0], ['FFT', 5]]),
  'MATTONI-GOTICO-IN-SALITA': texMattoni('Mattoni gotico, teste in salita', 6, [0, 1, 2, 3, 4, 5].map(da => ['FT', da])),
  'MATTONI-AMERICANO': texMattoni('Mattoni americano, testa ogni 5 corsi', 4, [['F', 0], ['F', 2], ['F', 0], ['F', 2], ['F', 0], ['T', 1]]),
  'MATTONI-A-SPINA': texSpinaDritta('Mattoni a spina di pesce', 0.25, 0.055, 0.01),
  'MATTONI-A-TRALICCIO': TEX_D('Mattoni a traliccio', 'rivestimenti', 'vera', 0.52, 0.26, 0.26, texFila(4, i => [texRettangolo(0, texTondo(i * TEX_QUARTO), 0.25, 0.055), texRettangolo(texTondo(0.26 + i * TEX_QUARTO), 0, 0.055, 0.25)])),
  // segni propri per le pratiche edilizie, senza colori: in Italia si usano anche il giallo per ciò che si demolisce e il rosso per ciò che si costruisce
  'OPERA-ESISTENTE': TEX_M('Opera esistente', 'tratteggi', 'carta', { tipo: 'diagonali', passo: 3, quante: 1 }),
  'OPERA-DA-DEMOLIRE': TEX_D('Opera da demolire (anche in giallo)', 'tratteggi', 'carta', 6, 3, 3, [texLinea(-0.7, -0.7, 0.7, 0.7), texLinea(-0.7, 0.7, 0.7, -0.7), texLinea(2, 0, 4, 0)]),
  'OPERA-NUOVA': TEX_M('Opera nuova (anche in rosso)', 'tratteggi', 'carta', { tipo: 'diagonali', passo: 1.1, quante: 1 }),
  'EDIFICIO-ESISTENTE': TEX_M('Edificio esistente', 'tratteggi', 'carta', { tipo: 'losanghe', largo: 3, alto: 3 }),
  'EDIFICIO-PREVISTO': TEX_D('Edificio previsto', 'tratteggi', 'carta', 3.6, 3.6, 0, [texLinea(0.5, 3.1, 3.1, 0.5)])
});
