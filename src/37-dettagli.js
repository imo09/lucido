// DISEGNO DEI DETTAGLI: gli aiuti comuni con cui si disegnano in sezione stratigrafie e nodi. Motore, senza pagina: si prova con node.
// Tutto è in metri veri, Y verso l'alto. Ciò che è fatto di carta (testi, richiami, tratti di taglio) prende il livello di scala l (2, 5, 10, 20, 50)
// e si converte con detMm. I segni hanno la forma degli oggetti del documento (docs/contratti.md, C2), come nei blocchi della libreria.
//   Penne: il bordo di ciò che è tagliato 0,35; ciò che si vede 0,18; fogli e guaine secondo il materiale; richiami e quote 0,13.
// Contratti: docs/contratti.md, sezione M.

const DET_LIVELLI = [2, 5, 10, 20, 50];
const DET_PENNE = { taglio: 0.35, vista: 0.18, fine: 0.13 };
const detVerso = (a, b) => pPer(pMeno(b, a), 1 / (pDist(a, b) || 1));
const DET_TESTO = 1.8;   // altezza delle maiuscole nei richiami, in millimetri di carta
// detMm(3, 10) -> 0.03: tre millimetri di carta, in metri, a 1:10
const detMm = (mm, l) => mm * l / 1000;
const detCon = (penna, ...segni) => segni.flat().map(o => ({ penna, ...o }));
const detTaglio = (...segni) => detCon(DET_PENNE.taglio, ...segni);
const detVista = (...segni) => detCon(DET_PENNE.vista, ...segni);
const detFine = (...segni) => detCon(DET_PENNE.fine, ...segni);

// detPezzo('CLS-ARMATO', [[0, 0], [1, 0], [1, 0.2], [0, 0.2]]) -> la campitura del materiale e il suo bordo tagliato.
//   angolo   la direzione del pezzo, per i materiali con un verso (isolanti, legno in lungo): 0 steso, 90 in piedi
//   bordo    false: solo la campitura (due pezzi dello stesso materiale che si toccano)       isole: [{ punti }], i vuoti
function detPezzo(materiale, punti, { angolo = 0, bordo = true, penna = DET_PENNE.taglio, isole = null, partenza = punti[0] } = {}) {
  const m = mtrDi(materiale);
  if (!m) throw new Error('materiale sconosciuto: ' + materiale);
  return [...(m.texture ? [{ tipo: 'tratteggio', contorno: punti, motivo: 'linee', passo: 0.05, angolo: m.lungo ? angolo : 0, texture: m.texture, partenza, penna: 0.05, ...(isole ? { isole } : {}) }] : []),
    ...(bordo ? [{ tipo: 'polilinea', chiusa: true, punti, penna }, ...(isole || []).map(i => ({ tipo: 'polilinea', chiusa: true, punti: i.punti, penna }))] : [])];
}
// detRett('EPS', x, y, largo, alto, opzioni): un pezzo rettangolare
const detRett = (materiale, x, y, w, h, opz) => detPezzo(materiale, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], opz);
// detFoglio('GUAINA', [[0, 0], [1, 0], [1, 0.2]]): un telo lungo una spezzata, con il tratto del suo materiale
function detFoglio(materiale, punti) {
  const m = mtrDi(materiale);
  if (!m || !m.linea) throw new Error('non è un materiale in fogli: ' + materiale);
  return [{ tipo: 'polilinea', chiusa: false, punti, penna: m.penna, ...(m.linea === 'continua' ? {} : { tipoLinea: m.linea }) }];
}

// detPosti(strati) -> gli stessi strati con da e a: le distanze dalla prima faccia, in metri
function detPosti(strati) { let x = 0; return strati.map(s => { const da = x; x = Math.round((x + s.spessore) * 1e6) / 1e6; return { ...s, da, a: x }; }); }
const detSpesso = strati => strati.reduce((s, x) => s + x.spessore, 0);

// detStrati({ strati, asse: 'v', da: 0, lungo: [0, 1], verso: 1, l: 10 }) -> i segni di tutti gli strati
//   asse    'v' strati in piedi (muri): si susseguono lungo X; 'o' strati stesi (solai, tetti): si susseguono lungo Y
//   da      la coordinata della prima faccia; verso 1 o -1, da che parte si va (un solaio dall'alto in basso: verso -1)
//   lungo   [inizio, fine] nell'altra direzione, uguale per tutti; lunghi: { 2: [0, 0.8] } per gli strati che si fermano prima o vanno oltre
//   salta   gli indici degli strati da non disegnare
// Uno strato in fogli, o più sottile di 0,35 mm sulla carta, è una linea; sotto 1 mm c'è solo il bordo.
function detStrati({ strati, asse = 'v', da = 0, lungo, verso = 1, l = 10, lunghi = {}, salta = [] }) {
  return detPosti(strati).flatMap((s, i) => {
    if (salta.includes(i)) return [];
    const m = mtrDi(s.materiale), [p, q] = lunghi[i] || lungo, c1 = da + verso * s.da, c2 = da + verso * s.a, su = (c, t) => (asse === 'v' ? [c, t] : [t, c]), carta = s.spessore * 1000 / l;
    if (!m) throw new Error('materiale sconosciuto: ' + s.materiale);
    if (m.linea) return detFoglio(s.materiale, [su((c1 + c2) / 2, p), su((c1 + c2) / 2, q)]);
    if (carta < 0.35) return [{ tipo: 'linea', da: su((c1 + c2) / 2, p), a: su((c1 + c2) / 2, q), penna: DET_PENNE.vista }];
    const a = Math.min(c1, c2), b = Math.max(c1, c2), punti = asse === 'v' ? [[a, p], [b, p], [b, q], [a, q]] : [[p, a], [q, a], [q, b], [p, b]];
    if (m.categoria === 'aria' && !m.texture) return [];
    if (s.materiale === 'PIGNATTE' && asse === 'o' && carta >= 8) return detPignatte(p, a, q - p, b - a);
    const fianchi = [{ tipo: 'linea', da: su(c1, p), a: su(c1, q), penna: DET_PENNE.taglio }, { tipo: 'linea', da: su(c2, p), a: su(c2, q), penna: DET_PENNE.taglio }];
    return [...(carta < 1 || m.categoria === 'aria' && carta < 2 ? [] : detPezzo(s.materiale, punti, { angolo: asse === 'v' ? 90 : 0, bordo: false })), ...(m.categoria === 'aria' ? [] : fianchi)];
  });
}

// detPignatte(x, y, largo, alto) -> un solaio a travetti e pignatte tagliato di traverso: interasse 0,50, soletta di 0,05 sopra. Il conto parte dal bordo sinistro
function detPignatte(x, y, w, h) {
  const passo = 0.5, nervo = 0.12, soletta = 0.05, H = h - soletta, pezzi = [];
  for (let a = x; a < x + w - 1e-6; a += passo) { const da = a + nervo, fine = Math.min(a + passo, x + w); if (fine - da > 0.03) pezzi.push([da, fine]); }
  return [...detRett('CLS-ARMATO', x, y, w, h, { bordo: false, isole: pezzi.map(([a, b]) => ({ punti: [[a, y], [b, y], [b, y + H], [a, y + H]] })) }), { tipo: 'linea', da: [x, y], a: [x + w, y], penna: DET_PENNE.taglio }, { tipo: 'linea', da: [x, y + h], a: [x + w, y + h], penna: DET_PENNE.taglio },
    ...pezzi.flatMap(([a, b]) => [...detVista(libR(a, y, b - a, H), libL(a, y + H / 2, b, y + H / 2)), ...[1, 2, 3].filter(i => a + i * 0.095 < b - 0.02).flatMap(i => detVista(libL(a + i * 0.095, y, a + i * 0.095, y + H)))])];
}

// detTronco([0, 1], [0.4, 1], l): il segno con cui un pezzo si interrompe, perché continua oltre il disegno
function detTronco(da, a, l) {
  const u = detVerso(da, a), n = [-u[1], u[0]], fuori = detMm(2, l), g = detMm(1.5, l), c = pMedio(da, a), su = (q, s, d) => pSomma(pSomma(q, pPer(u, s)), pPer(n, d));
  return detFine({ tipo: 'polilinea', chiusa: false, punti: [su(da, -fuori, 0), su(c, -g, 0), su(c, -g / 3, g), su(c, g / 3, -g), su(c, g, 0), su(a, fuori, 0)] });
}
// detNota('Guaina impermeabile', punta, posto, l): un richiamo: un punto sul pezzo, una linea, il testo. Il testo va dalla parte opposta alla punta.
// Da usare fino a 1:20: a 1:50 i richiami non si scrivono (danno [] da soli). testo può avere più righe, in un elenco.
function detNota(testo, punta, posto, l) {
  if (l > 20) return [];
  const righe = [].concat(testo), destra = posto[0] >= punta[0], gomito = detMm(3, l), fine = [posto[0] + (destra ? gomito : -gomito), posto[1]], r = detMm(0.45, l);
  return [...detFine({ tipo: 'polilinea', chiusa: false, punti: [punta, posto, fine] }), { ...libPieno(libCurva(punta[0], punta[1], r, r, 0, 315, 7)) },
    ...righe.map((t, i) => ({ tipo: 'testo', pos: [fine[0] + (destra ? 1 : -1) * detMm(1, l), fine[1] - detMm(DET_TESTO / 2 + i * DET_TESTO * 1.7, l)], testo: t, altezza: detMm(DET_TESTO, l), altezzaCarta: DET_TESTO, angolo: 0, all: destra ? 'sx' : 'dx' }))];
}
// detElenco(strati, { asse, da, verso, lungo, posto: [x, y], l }) -> un richiamo solo che attraversa tutti gli strati e li elenca in ordine, uno per riga.
//   lungo   la coordinata, nell'altra direzione, in cui la linea attraversa gli strati       posto   dove comincia l'elenco (prima riga)
function detElenco(strati, { asse = 'v', da = 0, verso = 1, lungo, posto, l }) {
  if (l > 20) return [];
  const su = c => (asse === 'v' ? [c, lungo] : [lungo, c]), pezzi = detPosti(strati), r = detMm(0.45, l), passo = detMm(DET_TESTO * 1.9, l), destra = asse === 'v' ? true : posto[0] >= lungo;
  const centri = pezzi.map(s => su(da + verso * (s.da + s.a) / 2)), ultimo = pezzi.length - 1;
  const righe = pezzi.map((s, i) => [posto[0], posto[1] - i * passo]);
  // muri: la linea parte dal primo strato, li attraversa e sale o scende all'elenco; solai: la stessa cosa, in verticale
  const giro = asse === 'v' ? [centri[0], centri[ultimo], [posto[0], lungo], righe[lungo > righe[0][1] ? ultimo : 0]] : [centri[ultimo], centri[0], [lungo, posto[1]], posto];
  return [...detFine({ tipo: 'polilinea', chiusa: false, punti: giro.filter((p, i) => !i || pDist(p, giro[i - 1]) > 1e-6) }, ...(righe.length > 1 ? [{ tipo: 'linea', da: righe[0], a: righe[ultimo] }] : []), ...righe.map(p => ({ tipo: 'linea', da: p, a: [p[0] + (destra ? 1 : -1) * detMm(2, l), p[1]] }))),
    ...centri.map(c => libPieno(libCurva(c[0], c[1], r, r, 0, 315, 7))),
    ...pezzi.map((s, i) => ({ tipo: 'testo', pos: [righe[i][0] + (destra ? 1 : -1) * detMm(3, l), righe[i][1] - detMm(DET_TESTO / 2, l)], testo: detStratoTesto(s), altezza: detMm(DET_TESTO, l), altezzaCarta: DET_TESTO, angolo: 0, all: destra ? 'sx' : 'dx' }))];
}
// detStratoTesto({ materiale: 'EPS', spessore: 0.12 }) -> 'Polistirene espanso, 12,00 cm'
const detStratoTesto = s => (s.titolo || mtrDi(s.materiale).titolo) + (s.spessore > 0 ? ', ' + misura(s.spessore * 100) + ' cm' : '');
// detQuota([0, 0], [0.3, 0], 8, l): una quota vera a 8 mm di carta dai punti, dalla parte sinistra di chi va dal primo al secondo
function detQuota(da, a, mm, l) {
  if (l > 20) return [];
  const u = detVerso(da, a), n = [-u[1], u[0]];
  return [{ tipo: 'quota', da, a, linea: pSomma(da, pPer(n, detMm(mm, l))), modo: 'allineata', altezza: detMm(DET_TESTO, l), altezzaCarta: DET_TESTO, testo: '', penna: DET_PENNE.fine }];
}
