// TEXTURE PRONTE E MODELLI: i disegni sono propri di {{NOME}}, costruiti qui per calcolo; nessuno viene da file di altri. Motore, senza pagina: si prova con node.
//   TEX_MODELLI   disegni che si rifanno da poche misure (lato e fuga di una piastrella): { titolo, misure: { chiave: { titolo, predefinito, ... } }, fai }
//   TEX_PRONTE    le texture della libreria: { titolo, categoria, misura, modello } oppure con largo, alto, sfalso e oggetti
// Le misure di quelle "vere" sono in metri, di quelle "sulla carta" in millimetri. Non sono i simboli di una norma: se serve una rappresentazione
// prescritta, va verificata.

const texLinea = (x1, y1, x2, y2) => ({ tipo: 'linea', da: [x1, y1], a: [x2, y2] });
const texSpezzata = (punti, chiusa = false, archi) => ({ tipo: 'polilinea', punti, chiusa, ...(archi ? { archi } : {}) });
const texRettangolo = (x, y, w, h) => texSpezzata([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], true);
const texCerchio = (x, y, r) => ({ tipo: 'cerchio', centro: [x, y], raggio: r });
const texArco = (x, y, r, da, a) => ({ tipo: 'arco', centro: [x, y], raggio: r, da: aNorma(da), a: aNorma(a) });
const texPunto = (x, y) => ({ tipo: 'punto', pos: [x, y] });
const texFila = (n, fai) => Array.from({ length: n }, (_, i) => fai(i)).flat();
// texCaso(seme) -> una funzione che dà sempre gli stessi numeri fra 0 e 1: il disegno irregolare è uguale a ogni apertura
function texCaso(seme) { let s = seme * 7919 + 13; return () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; }; }
const texIn = (v, passi) => Math.round(v * passi) / passi;
// un pezzo rettangolare con la sua fuga: senza fuga basta una linea per lato, in comune con il pezzo accanto
const texPezzo = (x, y, w, h, fuga) => (fuga > 0 ? [texRettangolo(x, y, w, h)] : [texLinea(x, y, x + w, y), texLinea(x, y, x, y + h)]);

// una misura di un modello: lunghezza (nell'unità della texture), oppure con uno: true una quantità intera, con parte: true una frazione da 0 a 1
const TEX_MODELLI = {
  piastrelle: { titolo: 'Piastrelle', misure: { largo: { titolo: 'Larghezza', predefinito: 0.6 }, alto: { titolo: 'Altezza', predefinito: 0.6 }, fuga: { titolo: 'Fuga', predefinito: 0, zero: true }, sfalso: { titolo: 'Sfalsamento della fila', predefinito: 0, parte: true } },
    fai: ({ largo, alto, fuga, sfalso }) => ({ largo: largo + fuga, alto: alto + fuga, sfalso: (largo + fuga) * sfalso, oggetti: texPezzo(0, 0, largo, alto, fuga) }) },
  listoni: { titolo: 'Listoni a correre', misure: { lungo: { titolo: 'Lunghezza', predefinito: 1.2 }, largo: { titolo: 'Larghezza', predefinito: 0.12 }, file: { titolo: 'File diverse', predefinito: 5, uno: true, max: 12 } },
    fai: ({ lungo, largo, file }) => ({ largo: lungo, alto: largo * file, sfalso: 0, oggetti: texFila(file, i => { const x = texIn((i * 0.381966) % 1, 100) * lungo; return [texLinea(0, i * largo, lungo, i * largo), texLinea(x, i * largo, x, (i + 1) * largo)]; }) }) },
  spina: { titolo: 'Spina di pesce', misure: { lungo: { titolo: 'Lunghezza', predefinito: 0.6 }, largo: { titolo: 'Larghezza', predefinito: 0.1 } },
    fai: ({ lungo, largo }) => { const n = Math.max(1, Math.round(lungo / largo)), w = lungo / n; return { largo: 2 * lungo, alto: w, sfalso: w, oggetti: [texRettangolo(0, 0, lungo, w), texRettangolo(lungo, -(n - 1) * w, w, lungo)] }; } },
  ungherese: { titolo: 'Spina ungherese', misure: { lungo: { titolo: 'Lunghezza', predefinito: 0.6 }, largo: { titolo: 'Larghezza', predefinito: 0.1 }, angolo: { titolo: 'Taglio', predefinito: 45, gradi: true } },
    fai: ({ lungo, largo, angolo }) => { const a = disRad(Math.min(75, Math.max(15, angolo))), c = lungo * Math.cos(a), t = c * Math.tan(a); return { largo: 2 * c, alto: largo / Math.cos(a), sfalso: 0, oggetti: [texLinea(0, 0, c, t), texLinea(c, t, 2 * c, 0), texLinea(0, 0, 0, largo / Math.cos(a)), texLinea(c, 0, c, largo / Math.cos(a))] }; } },
  quadri: { titolo: 'Parquet a quadri', misure: { lato: { titolo: 'Lato del quadro', predefinito: 0.3 }, listelli: { titolo: 'Listelli', predefinito: 5, uno: true, max: 20 } },
    fai: ({ lato: s, listelli: n }) => ({ largo: 2 * s, alto: s, sfalso: s, oggetti: [...texFila(n, i => [texLinea(0, i * s / n, s, i * s / n), texLinea(s + i * s / n, 0, s + i * s / n, s)]), texLinea(0, 0, 0, s), texLinea(s, 0, 2 * s, 0)] }) },
  esagoni: { titolo: 'Esagoni', misure: { lato: { titolo: 'Lato', predefinito: 0.1 } },
    fai: ({ lato: s }) => { const w = Math.sqrt(3) * s; return { largo: w, alto: 1.5 * s, sfalso: w / 2, oggetti: [texSpezzata([[0, s / 2], [0, -s / 2], [w / 2, -s], [w, -s / 2]])] }; } },
  ottagoni: { titolo: 'Ottagoni con tozzetto', misure: { lato: { titolo: 'Passo', predefinito: 0.3 }, tozzetto: { titolo: 'Tozzetto', predefinito: 0.09 } },
    fai: ({ lato: a, tozzetto }) => { const d = Math.min(tozzetto, a * 0.8) / Math.SQRT2; return { largo: a, alto: a, sfalso: 0, oggetti: [texSpezzata([[d, 0], [0, d], [-d, 0], [0, -d]], true), texLinea(d, 0, a - d, 0), texLinea(0, d, 0, a - d)] }; } },
  losanghe: { titolo: 'Losanghe', misure: { largo: { titolo: 'Larghezza', predefinito: 0.2 }, alto: { titolo: 'Altezza', predefinito: 0.3 } },
    fai: ({ largo, alto }) => ({ largo, alto, sfalso: 0, oggetti: [texLinea(0, 0, largo, alto), texLinea(0, alto, largo, 0)] }) },
  muratura: { titolo: 'Mattoni di fascia e di testa', misure: { lungo: { titolo: 'Fascia', predefinito: 0.25 }, corto: { titolo: 'Testa', predefinito: 0.12 }, alto: { titolo: 'Altezza', predefinito: 0.055 }, fuga: { titolo: 'Fuga', predefinito: 0.01, zero: true } },
    fai: ({ lungo, corto, alto, fuga }) => { const W = lungo + corto + 2 * fuga; return { largo: W, alto: alto + fuga, sfalso: W / 2, oggetti: [...texPezzo(0, 0, lungo, alto, fuga), ...texPezzo(lungo + fuga, 0, corto, alto, fuga)] }; } },
  corsi: { titolo: 'Corsi irregolari', misure: { largo: { titolo: 'Larghezza media', predefinito: 0.35 }, alto: { titolo: 'Altezza media', predefinito: 0.12 }, file: { titolo: 'File diverse', predefinito: 5, uno: true, max: 12 }, varia: { titolo: 'Quanto cambiano le altezze', predefinito: 0.5, parte: true } },
    fai: ({ largo, alto, file, varia }) => {
      const caso = texCaso(3), W = largo * 5, alti = Array.from({ length: file }, () => 1 + (caso() - 0.5) * varia), H = alto * file, somma = alti.reduce((a, b) => a + b, 0), oggetti = [];
      let y = 0;
      for (const v of alti) { const h = v / somma * H, da = caso(); oggetti.push(texLinea(0, y, W, y), ...texFila(5, i => { const x = texIn((i + da + (caso() - 0.5) * 0.5) / 5, 200) * W; return [texLinea(x, y, x, y + h)]; })); y += h; }
      return { largo: W, alto: H, sfalso: 0, oggetti };
    } },
  incerta: { titolo: 'Opera incerta', misure: { largo: { titolo: 'Larghezza media', predefinito: 0.35 }, alto: { titolo: 'Altezza media', predefinito: 0.3 } },
    // un muro di pezzi sfalsati con i vertici mossi: resta una rete chiusa, e i vertici su una griglia fine la lasciano fatta di rette che si ripetono
    fai: ({ largo, alto }) => {
      const nx = 4, ny = 4, W = largo * nx, H = alto * ny, caso = texCaso(11), nodi = Array.from({ length: ny }, (_, r) => Array.from({ length: 2 * nx }, (_, c) => [texIn((c / 2 + (caso() - 0.5) * 0.42) / nx, 48), texIn((r + (caso() - 0.5) * 0.5) / ny, 48)]));
      const n = (r, c) => { const p = nodi[r % ny][(c + 2 * nx) % (2 * nx)]; return [(p[0] + (c >= 2 * nx ? 1 : 0)) * W, (p[1] + (r >= ny ? 1 : 0)) * H]; };
      return { largo: W, alto: H, sfalso: 0, oggetti: texFila(ny, r => texFila(2 * nx, c => [{ tipo: 'linea', da: n(r, c), a: n(r, c + 1) }, ...(c % 2 === r % 2 ? [{ tipo: 'linea', da: n(r, c), a: n(r + 1, c) }] : [])])) };
    } },
  ventaglio: { titolo: 'Cubetti a ventaglio', misure: { raggio: { titolo: 'Raggio del ventaglio', predefinito: 0.6 }, giri: { titolo: 'Giri di cubetti', predefinito: 6, uno: true, max: 12 } },
    fai: ({ raggio: R, giri }) => {
      const oggetti = [], taglio = r => (r <= (Math.SQRT2 - 1) * R + 1e-9 ? -90 : disGradi(Math.acos(Math.min(1, (r * r + R * R) / (2 * Math.SQRT2 * R * r)))) - 45);
      for (let i = 1; i <= giri; i++) {
        const r = R * i / giri, da = taglio(r), prima = R * (i - 1) / giri, n = Math.max(3, Math.round(disRad(180 - 2 * da) * r / (R / giri))), giro = i / giri <= Math.SQRT2 - 1;
        oggetti.push(giro ? texCerchio(0, 0, r) : texArco(0, 0, r, da, 180 - da));
        if (i > 1) for (let k = giro ? 0 : 1; k < n; k++) { const a = giro ? 360 * k / n : da + (180 - 2 * da) * k / n; oggetti.push({ tipo: 'linea', da: pPolare([0, 0], prima, a), a: pPolare([0, 0], r, a) }); }
      }
      return { largo: 2 * R, alto: R, sfalso: R, oggetti };
    } },
  righe: { titolo: 'Righe a gruppi', misure: { passo: { titolo: 'Passo', predefinito: 0.5 }, quante: { titolo: 'Righe per gruppo', predefinito: 1, uno: true, max: 10 }, stretto: { titolo: 'Distanza nel gruppo', predefinito: 0.05 } },
    fai: ({ passo, quante, stretto }) => ({ largo: passo, alto: passo, sfalso: 0, oggetti: texFila(quante, i => [texLinea(texModulo(i * stretto, passo), 0, texModulo(i * stretto, passo), passo)]) }) },
  diagonali: { titolo: 'Righe inclinate a gruppi', misure: { passo: { titolo: 'Passo', predefinito: 3 }, quante: { titolo: 'Righe per gruppo', predefinito: 1, uno: true, max: 10 }, stretto: { titolo: 'Distanza nel gruppo', predefinito: 0.6 } },
    fai: ({ passo, quante, stretto }) => { const W = passo * Math.SQRT2; return { largo: W, alto: W, sfalso: 0, oggetti: texFila(quante, i => [texLinea(i * stretto * Math.SQRT2, 0, W + i * stretto * Math.SQRT2, W)]) }; } },
  sparsi: { titolo: 'Punti sparsi', misure: { passo: { titolo: 'Distanza media', predefinito: 1.6 }, lato: { titolo: 'Punti per lato', predefinito: 6, uno: true, max: 20 } },
    fai: ({ passo, lato: n }) => { const caso = texCaso(5), W = passo * n; return { largo: W, alto: W, sfalso: 0, oggetti: texFila(n, r => texFila(n, c => [texPunto((c + 0.15 + caso() * 0.7) * passo, (r + 0.15 + caso() * 0.7) * passo)])) }; } },
  ciottoli: { titolo: 'Ciottoli', misure: { passo: { titolo: 'Distanza media', predefinito: 0.09 } },
    fai: ({ passo: p }) => { const caso = texCaso(17), n = 6; return { largo: n * p, alto: n * p * 0.86, sfalso: 0, oggetti: texFila(n, r => texFila(n, c => [texCerchio((c + (r % 2) / 2 + (caso() - 0.5) * 0.12) * p, (r + 0.5 + (caso() - 0.5) * 0.12) * p * 0.86, p * (0.27 + caso() * 0.14))])) }; } }
};
// texDaModello({ tipo, ...misure }) -> { modello, largo, alto, sfalso, oggetti }: le misure che mancano sono quelle di partenza; errore a parole se una non va
function texDaModello(modello) {
  const m = Object.hasOwn(TEX_MODELLI, modello.tipo) ? TEX_MODELLI[modello.tipo] : null;
  if (!m) throw erroreUtente('Modello di texture sconosciuto: ' + modello.tipo + '. Ci sono ' + Object.keys(TEX_MODELLI).join(', '), 'argomento');
  const pronte = { tipo: modello.tipo };
  for (const [k, c] of Object.entries(m.misure)) {
    const v = modello[k] === undefined ? c.predefinito : modello[k];
    if (!Number.isFinite(v) || (c.zero || c.parte ? v < 0 : v <= 0) || (c.parte && v > 1) || (c.uno && v > c.max)) throw erroreUtente(m.titolo + ', ' + c.titolo.toLowerCase() + ': il valore non va' + (c.parte ? '; va da 0 a 1' : c.uno ? '; va da 1 a ' + c.max : ''), 'argomento');
    pronte[k] = c.uno ? Math.round(v) : v;
  }
  return { modello: pronte, ...m.fai(pronte) };
}

// un sasso di pochi lati e un triangolino, per gli inerti
const texSasso = (x, y, r, lati, giro) => texSpezzata(texFila(lati, i => [pPolare([x, y], r * (i % 2 ? 0.8 : 1), giro + i * 360 / lati)]), true);
const TEX_M = (titolo, categoria, misura, modello) => ({ titolo, categoria, misura, modello }), TEX_D = (titolo, categoria, misura, largo, alto, sfalso, oggetti) => ({ titolo, categoria, misura, largo, alto, sfalso, oggetti });
const texInerti = [texSasso(3, 3.4, 1, 3, 20), texSasso(9.4, 8.6, 1.1, 3, 200), texSasso(8.6, 2, 0.7, 3, 80), texSasso(2.4, 9.6, 0.8, 3, 300), ...[[1, 1], [5.6, 1.4], [6.4, 4.6], [11, 5], [1.4, 6.4], [4.6, 7.4], [6.6, 10.6], [11.2, 11.2], [5.2, 4.2], [9, 5.8], [7, 7.4], [0.8, 11.4]].map(p => texPunto(...p))];
const TEX_PRONTE = {
  // materiali in sezione, sulla carta
  CALCESTRUZZO: TEX_D('Calcestruzzo', 'materiali', 'carta', 12, 12, 0, texInerti),
  'CALCESTRUZZO-ARMATO': TEX_D('Calcestruzzo armato', 'materiali', 'carta', 12, 12, 0, [texLinea(0, 0, 12, 12), texLinea(0, 6, 6, 12), texLinea(6, 0, 12, 6), ...[[2, 4.4], [4.6, 7], [8.2, 10.4], [10.4, 1.4], [7.6, 4.6], [1.4, 10.4], [4.2, 1.6], [10.6, 7.6], [3.2, 9.4], [9.4, 5.4]].map(p => texPunto(...p))]),
  'MURATURA-PIENA': TEX_M('Muratura di mattoni pieni', 'materiali', 'carta', { tipo: 'diagonali', passo: 2, quante: 1 }),
  'MURATURA-FORATA': TEX_M('Muratura di forati', 'materiali', 'carta', { tipo: 'diagonali', passo: 4, quante: 2, stretto: 1 }),
  'BLOCCHI-LEGGERI': TEX_D('Blocchi leggeri', 'materiali', 'carta', 6, 6, 0, [texLinea(0, 0, 6, 6), texCerchio(4.4, 1.6, 0.5), texCerchio(1.6, 4.4, 0.5)]),
  ACCIAIO: TEX_M('Acciaio', 'materiali', 'carta', { tipo: 'diagonali', passo: 2.4, quante: 2, stretto: 0.6 }),
  'PIETRA-SEZIONE': TEX_M('Pietra', 'materiali', 'carta', { tipo: 'incerta', largo: 7, alto: 5 }),
  'LEGNO-DI-TESTA': TEX_D('Legno di testa', 'materiali', 'carta', 12, 10, 0, [10, 12, 14, 16, 18].map(r => { const g = disGradi(Math.asin(6 / r)); return texArco(6, -8, r, 90 - g, 90 + g); })),
  'LEGNO-IN-LUNGO': TEX_D('Legno in lungo', 'materiali', 'carta', 40, 9, 13, [[0.8, 0.05], [2.6, 0.12], [4.6, 0.2], [6.4, 0.12], [8, 0.05]].map(([y, b]) => texSpezzata([[0, y], [14, y], [26, y], [40, y]], false, [b, -b, b / 2, 0]))),
  'ISOLANTE-MORBIDO': TEX_D('Isolante morbido', 'materiali', 'carta', 4, 10, 0, [texSpezzata([[0, 2], [0, 8], [2, 8], [2, 2], [4, 2]], false, [0, -1, 0, 1, 0])]),
  'ISOLANTE-RIGIDO': TEX_M('Isolante rigido', 'materiali', 'carta', { tipo: 'losanghe', largo: 4, alto: 4 }),
  'INTONACO-MALTA': TEX_M('Intonaco e malta', 'materiali', 'carta', { tipo: 'sparsi', passo: 1.1, lato: 8 }),
  TERRENO: TEX_D('Terreno', 'materiali', 'carta', 14, 7, 7, [...texFila(3, i => [texLinea(1 + i * 1.4, 1, 4 + i * 1.4, 4)]), ...texFila(3, i => [texLinea(8 + i * 1.4, 4, 11 + i * 1.4, 1)])]),
  RIEMPIMENTO: TEX_D('Riempimento in ghiaia', 'materiali', 'carta', 14, 12, 0, [texSasso(2.4, 2.4, 1.7, 6, 10), texSasso(7, 2, 1.3, 5, 40), texSasso(11.4, 2.8, 1.8, 6, 25), texSasso(4.8, 5.6, 1.5, 5, 80), texSasso(9, 6.2, 1.7, 6, 0), texSasso(13.4, 6.6, 1.2, 5, 15), texSasso(1.6, 8.4, 1.6, 6, 50), texSasso(6.2, 9.8, 1.6, 5, 20), texSasso(11, 10.2, 1.5, 6, 35)]),
  VETRO: TEX_D('Vetro', 'materiali', 'carta', 12, 12, 0, [texLinea(2, 2, 5, 5), texLinea(3.2, 2, 7.2, 6), texLinea(4.4, 2, 6.4, 4), texLinea(8, 8, 11, 11), texLinea(9.2, 8, 12.2, 11)]),
  GUAINA: TEX_D('Guaina', 'materiali', 'carta', 6, 1.6, 3, [texLinea(0, 0, 6, 0), texLinea(0, 0.8, 3, 0.8)]),
  // pavimenti
  'PIASTRELLE-60X60': TEX_M('Piastrelle 60 x 60', 'pavimenti', 'vera', { tipo: 'piastrelle', largo: 0.6, alto: 0.6 }),
  'PIASTRELLE-30X60': TEX_M('Piastrelle 30 x 60 sfalsate', 'pavimenti', 'vera', { tipo: 'piastrelle', largo: 0.6, alto: 0.3, sfalso: 0.5 }),
  'PIASTRELLE-20X20': TEX_M('Piastrelle 20 x 20', 'pavimenti', 'vera', { tipo: 'piastrelle', largo: 0.2, alto: 0.2 }),
  'PIASTRELLE-60X120': TEX_M('Lastre 60 x 120', 'pavimenti', 'vera', { tipo: 'piastrelle', largo: 1.2, alto: 0.6 }),
  'LISTONI-20X120': TEX_M('Listoni 20 x 120 a un terzo', 'pavimenti', 'vera', { tipo: 'piastrelle', largo: 1.2, alto: 0.2, sfalso: 1 / 3 }),
  'PARQUET-A-CORRERE': TEX_M('Parquet a correre', 'pavimenti', 'vera', { tipo: 'listoni' }),
  'PARQUET-SPINA': TEX_M('Parquet a spina di pesce', 'pavimenti', 'vera', { tipo: 'spina' }),
  'PARQUET-UNGHERESE': TEX_M('Parquet a spina ungherese', 'pavimenti', 'vera', { tipo: 'ungherese' }),
  'PARQUET-A-QUADRI': TEX_M('Parquet a quadri', 'pavimenti', 'vera', { tipo: 'quadri' }),
  'ESAGONI-10': TEX_M('Esagoni, lato 10', 'pavimenti', 'vera', { tipo: 'esagoni' }),
  OTTAGONI: TEX_M('Ottagoni con tozzetto', 'pavimenti', 'vera', { tipo: 'ottagoni' }),
  PALLADIANA: TEX_M('Palladiana', 'pavimenti', 'vera', { tipo: 'incerta', largo: 0.22, alto: 0.2 }),
  // rivestimenti
  'PIASTRELLE-10X10': TEX_M('Piastrelle 10 x 10', 'rivestimenti', 'vera', { tipo: 'piastrelle', largo: 0.1, alto: 0.1 }),
  'PIASTRELLE-20X10': TEX_M('Piastrelle 20 x 10 sfalsate', 'rivestimenti', 'vera', { tipo: 'piastrelle', largo: 0.2, alto: 0.1, sfalso: 0.5 }),
  'PIASTRELLE-10X30': TEX_M('Piastrelle 10 x 30 verticali', 'rivestimenti', 'vera', { tipo: 'piastrelle', largo: 0.1, alto: 0.3 }),
  'PIASTRELLE-A-LOSANGA': TEX_M('Piastrelle a losanga', 'rivestimenti', 'vera', { tipo: 'losanghe' }),
  MOSAICO: TEX_M('Mosaico 5 x 5', 'rivestimenti', 'vera', { tipo: 'piastrelle', largo: 0.05, alto: 0.05 }),
  'MATTONI-A-VISTA': TEX_M('Mattoni a vista', 'rivestimenti', 'vera', { tipo: 'piastrelle', largo: 0.25, alto: 0.055, fuga: 0.01, sfalso: 0.5 }),
  'MATTONI-FASCIA-TESTA': TEX_M('Mattoni di fascia e di testa', 'rivestimenti', 'vera', { tipo: 'muratura' }),
  'PIETRA-A-CORSI': TEX_M('Pietra a corsi irregolari', 'rivestimenti', 'vera', { tipo: 'corsi' }),
  'DOGHE-VERTICALI': TEX_M('Doghe verticali', 'rivestimenti', 'vera', { tipo: 'righe', passo: 0.1 }),
  // coperture
  COPPI: TEX_D('Coppi', 'coperture', 'vera', 0.2, 0.35, 0, [texLinea(0, 0, 0, 0.35), texSpezzata([[0, 0.05], [0.2, 0.05]], false, [0.6, 0])]),
  'TEGOLE-PIANE': TEX_M('Tegole piane', 'coperture', 'vera', { tipo: 'piastrelle', largo: 0.2, alto: 0.15, sfalso: 0.5 }),
  'TEGOLE-A-INCASTRO': TEX_D('Tegole a incastro', 'coperture', 'vera', 0.25, 0.36, 0, [texLinea(0, 0, 0.25, 0), texLinea(0, 0, 0, 0.36), texLinea(0.05, 0, 0.05, 0.36), texLinea(0.15, 0.04, 0.15, 0.3)]),
  'TEGOLE-A-SQUAMA': TEX_D('Tegole a squama', 'coperture', 'vera', 0.18, 0.12, 0.09, [texSpezzata([[0, 0.03], [0.18, 0.03]], false, [0.75, 0]), texLinea(0, 0.03, 0, 0.0825)]),
  'LAMIERA-AGGRAFFATA': TEX_M('Lamiera aggraffata', 'coperture', 'vera', { tipo: 'righe', passo: 0.5, quante: 2, stretto: 0.03 }),
  'LAMIERA-GRECATA': TEX_M('Lamiera grecata', 'coperture', 'vera', { tipo: 'righe', passo: 0.25, quante: 2, stretto: 0.1 }),
  SCANDOLE: TEX_M('Scandole di legno', 'coperture', 'vera', { tipo: 'corsi', largo: 0.12, alto: 0.2, file: 6, varia: 0 }),
  // esterni e verde
  'AUTOBLOCCANTI-20X10': TEX_M('Autobloccanti 20 x 10', 'esterni', 'vera', { tipo: 'piastrelle', largo: 0.2, alto: 0.1, sfalso: 0.5 }),
  'AUTOBLOCCANTI-SPINA': TEX_M('Autobloccanti a spina', 'esterni', 'vera', { tipo: 'spina', lungo: 0.2, largo: 0.1 }),
  CUBETTI: TEX_M('Cubetti 10 x 10 sfalsati', 'esterni', 'vera', { tipo: 'piastrelle', largo: 0.1, alto: 0.1, sfalso: 0.5 }),
  'CUBETTI-A-VENTAGLIO': TEX_M('Cubetti a ventaglio', 'esterni', 'vera', { tipo: 'ventaglio' }),
  'PIETRA-IRREGOLARE': TEX_M('Lastre di pietra irregolari', 'esterni', 'vera', { tipo: 'incerta', largo: 0.5, alto: 0.4 }),
  CIOTTOLI: TEX_M('Ciottoli', 'esterni', 'vera', { tipo: 'ciottoli' }),
  'DOGHE-DA-ESTERNO': TEX_M('Doghe da esterno', 'esterni', 'vera', { tipo: 'listoni', lungo: 2, largo: 0.14, file: 4 }),
  'GRIGLIATO-ERBOSO': TEX_D('Grigliato erboso', 'esterni', 'vera', 0.25, 0.25, 0, [texLinea(0, 0, 0.25, 0), texLinea(0, 0, 0, 0.25), texRettangolo(0.05, 0.05, 0.15, 0.15), texLinea(0.09, 0.09, 0.11, 0.15), texLinea(0.13, 0.09, 0.13, 0.16), texLinea(0.17, 0.09, 0.15, 0.15)]),
  'PRATO-A-CIUFFI': TEX_D('Prato a ciuffi', 'esterni', 'carta', 9, 9, 3, [[1.5, 1.5], [6.4, 3.4], [3.2, 6.4]].flatMap(([x, y]) => [texLinea(x, y, x - 0.7, y + 1.2), texLinea(x, y, x, y + 1.6), texLinea(x, y, x + 0.7, y + 1.2)])),
  GHIAIETTO: TEX_M('Ghiaietto', 'esterni', 'carta', { tipo: 'ciottoli', passo: 1.8 }),
  // tratteggi semplici
  PUNTINATO: TEX_D('Puntinato', 'tratteggi', 'carta', 2, 1, 1, [texPunto(0, 0)]),
  'RIGHE-A-TRATTI': TEX_D('Righe a tratti', 'tratteggi', 'carta', 5, 1.5, 2.5, [texLinea(0, 0, 3, 0)]),
  'RIGHE-DOPPIE': TEX_M('Righe inclinate doppie', 'tratteggi', 'carta', { tipo: 'diagonali', passo: 3.5, quante: 2, stretto: 0.8 }),
  ROMBI: TEX_M('Rombi', 'tratteggi', 'carta', { tipo: 'losanghe', largo: 3, alto: 5 }),
  CROCETTE: TEX_D('Crocette', 'tratteggi', 'carta', 6, 3, 3, [texLinea(-0.7, 0, 0.7, 0), texLinea(0, -0.7, 0, 0.7)]),
  ONDE: TEX_D('Onde', 'tratteggi', 'carta', 6, 2.4, 0, [texSpezzata([[0, 0], [3, 0], [6, 0]], false, [0.4, -0.4, 0])]),
  ZIGZAG: TEX_D('Zigzag', 'tratteggi', 'carta', 5, 2, 0, [texSpezzata([[0, 0], [2.5, 1.6], [5, 0]])])
};
// texPronta('PIASTRELLE-60X60') -> la definizione, o null. Si calcola una volta sola
const TEX_PRONTE_FATTE = new Map(), TEX_EDIZIONE = 1;
function texPronta(nome) {
  if (!Object.hasOwn(TEX_PRONTE, nome)) return null;
  if (!TEX_PRONTE_FATTE.has(nome)) { const { modello, ...resto } = TEX_PRONTE[nome]; TEX_PRONTE_FATTE.set(nome, texControlla({ nome, ...resto, ...(modello ? texDaModello(modello) : {}), origine: { libreria: 'texture', nome, edizione: resto.edizione || TEX_EDIZIONE } })); }
  return TEX_PRONTE_FATTE.get(nome);
}
