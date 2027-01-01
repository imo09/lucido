// NODI COSTRUTTIVI, prima parte: attacchi a terra, solai, pareti. Voci del catalogo (37-libreria.js), una per variante. Motore, senza pagina.
// Lo schema viene dalla fonte citata; gli strati sono delle stratigrafie di {{NOME}} (TPL_PRONTE): il disegno è adattato, non copiato, e il nodo lo dice.
//   ogni nodo riceve i suoi ruoli già risolti: n.parete.strati, n.solaio.strati, ... Mai uno spessore scritto a mano se viene da uno strato:
//   così il nodo segue gli strati scelti nel disegno (37-nodi.js). serve, nell'ultimo argomento, dice che cosa deve avere la stratigrafia di ogni ruolo;
//   i richiami che parlano di uno strato passano da nosDi, così spariscono o cambiano nome con lui (docs/contratti.md, sezione M).
// Gli aiuti di segno sono in 37-dettagli.js.

// libNodo(nome, titolo, [largo, alto], ruoli, disegno(l, n) -> segni, altro) -> la riga del catalogo. Lo zero è dove dice il nodo, di norma il filo
// esterno della parete alla quota del pavimento finito. n[ruolo] = { strati, s (spessore in metri), id }
const libNodo = (nome, titolo, [w, h], ruoli, disegno, altro = {}) => [nome, titolo, 'nodi', w, h, 'DETTAGLI', 'dettaglio',
  (l, scelte) => disegno(l, nosRisolvi(nome, ruoli, scelte)), { vista: 'sezione', ruoli, ...altro }];
// detAdattato([x, y], l): la scritta che dice che lo schema è adattato; da mettere sotto ogni nodo
const detAdattato = ([x, y], l) => (l > 20 ? [] : [{ tipo: 'testo', pos: [x, y], testo: 'Schema adattato', altezza: detMm(DET_TESTO, l), altezzaCarta: DET_TESTO, angolo: 0, all: 'sx' }]);

// ---------- aiuti dei nodi di questa parte ----------
const NOD_FASCIA = 0.01;   // la striscia elastica fra il massetto e la parete: non è uno strato
const nodCat = s => mtrDi(s.materiale).categoria;
const nodPiuSpesso = (posti, prova) => posti.reduce((m, s, i) => (prova(s) && (m < 0 || s.spessore > posti[m].spessore) ? i : m), -1);
const nodMuraria = s => (nodCat(s) === 'murature' && s.materiale !== 'MATTONI-PARAMENTO') || ['CLS-ARMATO', 'XLAM', 'LAMELLARE'].includes(s.materiale);
const nodTelaio = s => s.materiale === 'ARIA-TELAIO' || /montanti|travetti|travi/i.test(s.titolo || '');
// nodParti(n.parete) -> gli strati con da e a, e chi fa che cosa: porta (lo strato portante), primi e poi (quelli prima e dopo), isola (l'isolante più
// spesso; se non c'è, uno di spessore zero contro lo strato portante: il nodo resta intero)
function nodParti({ strati }) {
  const posti = detPosti(strati), k = [nodMuraria, nodTelaio, () => true].map(prova => nodPiuSpesso(posti, prova)).find(i => i >= 0), porta = posti[k];
  return { posti, porta, primi: posti.slice(0, k), poi: posti.slice(k + 1), s: posti[posti.length - 1].a, isola: posti[nodPiuSpesso(posti, s => nodCat(s) === 'isolanti' && s.materiale !== 'ANTICALPESTIO')] || { materiale: 'XPS', spessore: 0, da: porta.da, a: porta.da } };
}
// nodV(l, posti, x, p, q): strati in piedi da y = p a y = q, il primo comincia in x; nodO(l, posti, y, p, q): strati stesi da x = p a x = q, dall'alto in
// basso. teste: '0', '1' o '01', a quale estremo lo strato finisce e si chiude con il suo bordo (altrimenti continua oltre, o tocca un altro pezzo)
function nodStesi(l, posti, asse, da, verso, p, q, teste = '') {
  if (q - p < 1e-6) return [];
  return posti.flatMap(s => { const m = mtrDi(s.materiale), c = [da + verso * s.da, da + verso * s.a], chiudi = t => detTaglio(asse === 'v' ? libL(c[0], t, c[1], t) : libL(t, c[0], t, c[1]));
    return [...detStrati({ strati: [s], asse, da: c[0], verso, lungo: [p, q], l }), ...(m.linea || m.categoria === 'aria' || !(s.spessore > 0) ? [] : [p, q].filter((_, i) => teste.includes(i)).flatMap(chiudi))]; });
}
const nodV = (l, posti, x, p, q, teste) => nodStesi(l, posti, 'v', x, 1, p, q, teste);
const nodO = (l, posti, y, p, q, teste) => nodStesi(l, posti, 'o', y, -1, p, q, teste);
// nodGiro(l, posti, via, lato): gli strati lungo una spezzata con i suoi angoli; lato 1: crescono a sinistra di chi la percorre, -1 a destra
function nodGiro(l, posti, via, lato = 1) {
  return posti.flatMap(s => {
    const m = mtrDi(s.materiale), fila = d => libParallela(via, false, lato * d), carta = s.spessore * 1000 / l, a = fila(s.da), b = fila(s.a), linea = (punti, penna) => ({ tipo: 'polilinea', chiusa: false, punti, penna });
    if (m.linea) return detFoglio(s.materiale, fila((s.da + s.a) / 2));
    if (m.categoria === 'aria' && !m.texture) return [];
    if (carta < 0.35) return [linea(fila((s.da + s.a) / 2), DET_PENNE.vista)];
    const pezzi = carta < (m.categoria === 'aria' ? 2 : 1) ? [] : !m.lungo ? detPezzo(s.materiale, [...a, ...b.slice().reverse()], { bordo: false }) : via.slice(1).flatMap((_, j) => detPezzo(s.materiale, [a[j], a[j + 1], b[j + 1], b[j]], { bordo: false, angolo: (Math.round(Math.atan2(via[j + 1][1] - via[j][1], via[j + 1][0] - via[j][0]) * 180 / Math.PI) + 360) % 180 }));
    return [...pezzi, ...(m.categoria === 'aria' ? [] : [linea(a, DET_PENNE.taglio), linea(b, DET_PENNE.taglio)])];
  });
}
// nodP(l, materiale, punti, opzioni di detPezzo): un pezzo con il suo bordo; dove sulla carta è troppo sottile resta il contorno. nodR: rettangolare
function nodP(l, materiale, punti, opz = {}) {
  const xs = punti.map(p => p[0]), ys = punti.map(p => p[1]), fine = Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)), carta = (opz.spesso || fine) * 1000 / l;
  if (!(fine > 1e-6)) return [];
  return carta < 1 ? [{ tipo: 'polilinea', chiusa: true, punti, penna: carta < 0.5 ? DET_PENNE.vista : 0.25 }] : detPezzo(materiale, punti, opz);
}
const nodR = (l, materiale, x, y, w, h, opz) => nodP(l, materiale, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], opz);
const nodNero = (...c) => libPieno(libCoppie(c));   // metallo sottile e sigillature: pieni
const nodLinea = (penna, ...c) => ({ tipo: 'polilinea', chiusa: false, punti: libCoppie(c), penna });
const nodVia = (penna, tipoLinea, ...c) => ({ ...nodLinea(penna, ...c), tipoLinea });
// terreno: campitura senza bordo; nodSuolo: la linea del terreno, più spessa
const nodTerra = (materiale, ...c) => detPezzo(materiale, libCoppie(c), { bordo: false });
const nodSuolo = (...c) => nodLinea(0.5, ...c);
const nodTubo = (x, y, r) => [...detTaglio(libC(x, y, r)), ...detVista(libC(x, y, r * 0.86)), ...[60, 90, 120].flatMap(a => detVista({ tipo: 'linea', da: pPolare([x, y], r * 0.8, a), a: pPolare([x, y], r * 1.06, a) }))];
// nodForo(segni, x, y, r): toglie dalle campiture il tondo di un tubo, che resta bianco
const nodForo = (segni, x, y, r) => segni.map(o => (o.tipo === 'tratteggio' ? { ...o, isole: [...(o.isole || []), { punti: libCurva(x, y, r, r, 0, 345, 23) }] } : o));
const nodFerri = (l, ...c) => libCoppie(c).map(([x, y]) => libPieno(libCurva(x, y, Math.max(0.006, detMm(0.4, l)), Math.max(0.006, detMm(0.4, l)), 0, 330, 11)));
// nodSigilla([x, y], largo, [dx, dy]): la sigillatura di un giunto, dalla bocca verso dentro, con il cordone che la regge
function nodSigilla([x, y], w, [dx, dy]) {
  const n = [-dy, dx], su = (a, t) => [x + dx * a * w + n[0] * t * w / 2, y + dy * a * w + n[1] * t * w / 2], c = su(1.05, 0);
  return [libPieno([su(0, -1), su(0, 1), su(0.5, 1), su(0.5, -1)]), ...detVista(libC(c[0], c[1], w * 0.48))];
}
// nodCorsi: i giunti orizzontali di un paramento di mattoni, dove c'è posto per vederli
const nodCorsi = (l, x1, x2, y1, y2, passo = 0.065) => (passo * 1000 / l < 2 ? [] : Array.from({ length: Math.max(0, Math.ceil((y2 - y1) / passo - 1e-6) - 1) }, (_, i) => ({ tipo: 'linea', da: [x1, y1 + (i + 1) * passo], a: [x2, y1 + (i + 1) * passo], penna: DET_PENNE.fine })));
// nodPiano(l, f, da, a, { y, porta, fasce }): un solaio o un pavimento con le finiture da x = da ad a, staccate dalle pareti con la striscia elastica
// agli estremi detti in fasce ('0', '1'); porta: da dove a dove va lo strato portante
function nodPiano(l, f, da, a, { y = 0, porta = [da, a], fasce = '0' } = {}) {
  const su = y - f.porta.da, w = f.porta.da > 1e-6 ? NOD_FASCIA : 0, c = i => (fasce.includes(i) ? w : 0), striscia = x => nodR(l, 'ANTICALPESTIO', x, su, w, y - su, { angolo: 90 });
  return [...nodO(l, f.primi, y, da + c('0'), a - c('1')), ...nodO(l, [f.porta], y, ...porta), ...nodO(l, f.poi, y, da, a), ...(c('0') ? striscia(da) : []), ...(c('1') ? striscia(a - w) : [])];
}
const nodBattiscopa = (l, x, verso = 1, y = 0) => nodR(l, 'LEGNO-LUNGO', verso > 0 ? x : x - 0.013, y + 0.004, 0.013, 0.08, { angolo: 90 });
// nodNote(l, x, lato, [[testo, punta, minore, scarto]]): i richiami in colonna a x, a sinistra (lato -1) o a destra (1), in ordine di altezza e mai uno
// sull'altro; i minori si tolgono a 1:20; quarto valore: millimetri di carta da cui partire sopra o sotto la punta. Senza testo il richiamo non c'è:
// quelli che parlano di uno strato prendono il testo da nosDi (37-nodi.js), che lo toglie o lo cambia se lo strato manca o è un altro
function nodNote(l, x, lato, voci) {
  if (l > 20) return [];
  const righe = voci.filter(v => v[0] && (l < 20 || !v[2])).map(([testo, punta, , scarto = 0]) => ({ testo, punta, y: punta[1] + detMm(scarto, l), alto: detMm(DET_TESTO * 1.7 * [].concat(testo).length + 1.4, l) })).sort((a, b) => b.y - a.y);
  for (let giro = 0; giro < 200; giro++) for (let i = 1; i < righe.length; i++) { const sopra = righe[i - 1], manca = sopra.alto - (sopra.y - righe[i].y); if (manca > 1e-6) { sopra.y += manca / 2; righe[i].y -= manca / 2; } }
  return righe.flatMap(r => detNota(r.testo, r.punta, [x + lato * detMm(6, l), r.y], l));
}
// nodElenco(l, f, x, { y, alto }): l'elenco degli strati di un pavimento, sopra il pavimento, a destra della linea che li attraversa
const nodElenco = (l, strati, x, { y = 0, stacco = 5, verso = 1 } = {}) => !strati.length ? [] : detElenco(strati, { asse: 'o', da: y, verso: -1, lungo: x, posto: [x + verso * detMm(5, l), y + detMm(stacco + (strati.length - 1) * DET_TESTO * 1.9, l)], l });
const nodMezzo = (s, x = 0) => x + (s.da + s.a) / 2;

// ---------- attacchi a terra ----------
// nodInterrato(l, c, x, { sotto, g, z, sx, bordo }): ciò che sta fuori da un muro contro terra, con gli strati di c (nodParti) che cominciano in x:
//   isolante e guaina fino a z (sopra il terreno), lo strato drenante fino a g (il terreno), l'intonaco dello zoccolo, la ghiaia al piede e il riporto fino a sx
function nodInterrato(l, c, x, { sotto, g, z, sx, bordo = 0.3, fondo = sotto }) {
  const giu = c.primi.filter(s => s.materiale === 'DRENANTE'), altri = c.primi.filter(s => s.materiale !== 'DRENANTE'), xi = x + (c.isola.spessore ? c.isola.da : c.porta.da), yg = Math.max(g - 0.28, sotto), xb = x - bordo, xc = xb - 0.06;
  return [...nodV(l, altri, x, sotto, z, '1'), ...nodV(l, giu, x, sotto, g, '1'), ...nodR(l, 'INTONACO', xi - 0.01, g, 0.01, z - g, { penna: 0.25 }),
    ...nodTerra('GHIAIA', xb, yg, x, yg, x, g, xb, g), ...detFoglio('FILTRO', [[xb, g - 0.02], [xb, yg], [x, yg]]), ...nodR(l, 'CLS', xc, g - 0.2, 0.06, 0.23),
    ...nodTerra('RIPORTO', sx, fondo, x, fondo, x, yg, xb, yg, xb, g - 0.2, xc, g - 0.2, xc, g, sx, g), nodSuolo(sx, g, xc, g), nodSuolo(xb, g, x, g)];
}
// nodFuoriTerra(l, p, z, alto): la parete sopra lo zoccolo. Gli strati esterni cominciano a z, sul profilo di partenza; il resto a su, sulla guaina
function nodFuoriTerra(l, p, z, su, alto) {
  const fuori = p.primi.length ? p.primi[0].da : 0;
  return [...nodV(l, p.primi, 0, z, alto, '0'), ...nodV(l, [p.porta], 0, su, alto, '0'), ...nodV(l, p.poi, 0, su, alto), nodLinea(0.5, p.porta.da, z, fuori - 0.006, z, fuori - 0.006, z - 0.012)];
}
// nodBreccia(x1, x2, y, l): il muro si interrompe e riprende: due segni di taglio
const nodBreccia = (x1, x2, y, h, l) => [...detTronco([x1, y], [x2, y], l), ...detTronco([x1, y - h], [x2, y - h], l)];
// nodPiede(l, n, x, y, { alto, dx, tubo }): il piede di un muro di cantina su una fondazione continua, con il pavimento staccato dal muro.
//   y = quota del pavimento finito della cantina; alto = fin dove sale il muro; tubo: il tubo drenante accanto alla fondazione
function nodPiede(l, c, f, x, y, { alto, dx, tubo = true }) {
  const xe = x + c.porta.da, xi = x + c.porta.a, letto = 0.025, top = y - f.porta.a - letto, b = 0.15, h = 0.25, sotto = top - h, xs = x + c.s, g = NOD_FASCIA * 1.5, su = y - f.porta.da, e = 0.06;
  const ghiaia = f.poi.filter(s => s.spessore > 0), primo = f.porta.a, yg = y - f.s;
  return [
    ...detPezzo('CLS-ARMATO', [[xe - b, sotto], [xi + b, sotto], [xi + b, top], [xi - 0.07, top], [xi - 0.09, top - 0.04], [xe + 0.09, top - 0.04], [xe + 0.07, top], [xe - b, top]]),
    ...detPezzo('CLS-ARMATO', [[xe, alto], [xe, top], [xe + 0.07, top], [xe + 0.09, top - 0.04], [xi - 0.09, top - 0.04], [xi - 0.07, top], [xi, top], [xi, alto]], { bordo: false }), ...detTaglio(libL(xe, top, xe, alto), libL(xi, top, xi, alto)),
    ...nodV(l, c.poi, x, y, alto), ...nodV(l, c.primi, x, top, alto, '0'),
    // il pavimento: staccato dal muro, su un letto di sabbia dove passa sopra la fondazione
    ...nodO(l, f.primi, y, xs + g, dx, '0'), ...nodO(l, [f.porta], y, xs + g, dx, '0'), ...nodR(l, 'PUR', xi, y - f.porta.a, xs + g - xi, f.porta.spessore, { penna: 0.18 }), ...nodR(l, 'PUR', xs, su, g, y - su - g * 1.6, { penna: 0.18 }), ...nodSigilla([xs + g / 2, y], g, [0, -1]),
    ...nodR(l, 'SABBIA', xi, top, b, letto, { penna: 0.18 }), ...ghiaia.flatMap(s => [...nodTerra(s.materiale, xi + b, y - s.a, dx, y - s.a, dx, y - s.da, xi + b, y - s.da)]), ...detFoglio('SEPARATORE', [[xi, y - primo], [dx, y - primo]]), ...detVista(libL(xi + b, yg, dx, yg)),
    ...nodTerra('TERRENO', xi + b, sotto - e, dx, sotto - e, dx, yg, xi + b, yg),
    ...(tubo ? nodTubo(xe - b - 0.1, sotto + 0.07, 0.055) : [])];
}
// nodTerraMuro: la parte comune agli attacchi con il muro contro terra isolato da fuori: parete, zoccolo, pavimento sopra il muro
function nodTerraMuro(l, p, c, f, { g, z, alto, sotto, sx, dx, x = p.porta.da - c.porta.da }) {
  const su = -f.porta.da;
  return [...nodInterrato(l, c, x, { sotto, g, z, sx }), ...nodFuoriTerra(l, p, z, su, alto), ...detFoglio('GUAINA', [[p.porta.da, su], [p.s, su]]), ...detTronco([0, alto], [p.s, alto], l), ...detTronco([dx, 0], [dx, -f.s], l)];
}
const nodNoteZoccolo = (p, c, x, g, z, sotto) => [[nosDi('Isolante della parete', p.isola, 'isolanti'), [nodMezzo(p.isola), z + 0.2]], ['Profilo di partenza con gocciolatoio', [0, z]], [nosDi('Zoccolo isolato, 30,00 cm sul terreno', c.isola, 'isolanti'), [nodMezzo(c.isola, x), g + 0.1]], ['Ghiaia al piede, con telo filtrante', [x - 0.15, g - 0.12], 1],
  [nosDi('Strato drenante', nosStrato(c.posti, 'DRENANTE')), [nodMezzo(c.posti[0], x), sotto + 0.29], 1], [nosDi('Isolante contro terra', c.isola, 'isolanti'), [nodMezzo(c.isola, x), sotto + 0.17]], [nosDi('Guaina fino allo zoccolo', nosStrato(c.primi, 'GUAINA')), [x + c.porta.da, sotto + 0.07]]];
const LIB_NODI_ATTACCHI = [
  libNodo('NODO-TERRA-CANTINA', 'Attacco a terra con cantina', [1.4, 1.3], { parete: 'M-CAPPOTTO-LATERIZIO', cantina: 'M-CANTINA', solaio: 'S-SU-AMBIENTE-FREDDO' }, (l, n) => {
    const p = nodParti(n.parete), c = nodParti(n.cantina), f = nodParti(n.solaio), x = p.porta.da - c.porta.da, su = -f.porta.da, giu = -f.porta.a, g = -0.2, z = g + 0.3, alto = 0.45, sotto = -0.85, dx = p.s + 0.5, sx = -0.45;
    return [...nodTerraMuro(l, p, c, f, { g, z, alto, sotto, sx, dx }), ...nodPiano(l, f, p.s, dx, { porta: [p.porta.da, dx] }), ...nodV(l, [c.porta, ...c.poi], x, sotto, giu), ...detTronco([x, sotto], [x + c.s, sotto], l),
      ...nodNote(l, sx, -1, [...nodNoteZoccolo(p, c, x, g, z, sotto), ['Guaina contro l\'umidità di risalita', [p.porta.da + 0.06, su]]]),
      ...nodNote(l, dx, 1, [['Muro di cantina', [nodMezzo(c.porta, x), -0.68]]]),
      ...nodElenco(l, n.solaio.strati, p.s + 0.2), ...detAdattato([sx, sotto - detMm(7, l)], l)];
  }, { serve: { parete: 'muro fuori leggero', cantina: 'controterra', solaio: 'finito alto' }, fonte: [['neufert', 71], ['allen', 338]], nota: 'Armature non indicate', parole: 'zoccolo fondazione interrato cappotto' }),
  libNodo('NODO-TERRA-VASCA', 'Vasca impermeabile della cantina', [1.45, 1.2], { cantina: 'M-CANTINA', platea: 'F-PLATEA-ISOLATA' }, (l, n) => {
    const c = nodParti(n.cantina), f = nodParti(n.platea), su = -f.porta.da, giu = -f.porta.a, alto = 0.45, dx = c.s + 0.6, sx = -0.4, fondo = f.poi.length ? f.poi[f.poi.length - 1] : f.porta, magro = nodCat(fondo) === 'calcestruzzi' && fondo !== f.porta, base = magro ? -fondo.da : -f.s, sotto = -f.s - 0.15, xe = c.porta.da, xm = (c.porta.da + c.porta.a) / 2;
    const fuori = c.primi.filter(s => s.materiale !== 'DRENANTE'), dren = c.primi.filter(s => s.materiale === 'DRENANTE'), xd = dren.length ? dren[0].a : 0, teli = fuori.filter(s => mtrDi(s.materiale).linea), pieni = fuori.filter(s => !mtrDi(s.materiale).linea);
    return [...nodTerra('RIPORTO', sx, -f.s, magro ? xd - 0.1 : 0, -f.s, magro ? xd - 0.1 : 0, base, 0, base, 0, alto, sx, alto), ...nodTerra('TERRENO', sx, sotto, dx, sotto, dx, -f.s, sx, -f.s),
      ...nodV(l, dren, 0, base, alto, '0'), ...nodV(l, pieni, 0, base, alto, '0'),
      ...nodO(l, f.poi.filter(s => s !== fondo && !mtrDi(s.materiale).linea), 0, xe, dx), ...(magro ? nodO(l, [fondo], 0, xd - 0.1, dx, '0') : []),
      ...nodPiano(l, { ...f, poi: [] }, c.s, dx, { porta: [xe, dx] }), ...nodV(l, [c.porta, ...c.poi], 0, su, alto), ...detTaglio(libL(xe, giu, xe, su)),
      ...(teli.length ? detFoglio('GUAINA', [[xe, alto], [xe, giu], [dx, giu]]) : []), ...(teli.length ? [nodLinea(0.35, xe - 0.006, giu + 0.16, xe - 0.006, giu - 0.006, xe + 0.16, giu - 0.006)] : []),
      nodNero(xm - 0.002, su - 0.09, xm + 0.002, su - 0.09, xm + 0.002, su + 0.09, xm - 0.002, su + 0.09),
      ...detTronco([0, alto], [c.s, alto], l), ...detTronco([dx, 0], [dx, -f.s], l),
      ...nodNote(l, sx, -1, [[nosDi('Strato drenante', dren[0]), [xd / 2, 0.32], 1], [nosDi('Isolante continuo, anche sotto la platea', c.isola, 'isolanti'), [nodMezzo(c.isola), 0.1]], [nosDi('Guaina continua, rinforzata nell\'angolo', teli[0], 'teli'), [xe, giu + 0.08]], [magro && 'Calcestruzzo magro', [xd - 0.05, (base - f.s) / 2], 1],
        [nosDi('Muro di calcestruzzo impermeabile', c.porta, 'calcestruzzi'), [xm - 0.04, alto - 0.05]], ['Lamierino di tenuta nella ripresa di getto', [xm, su - 0.03]]]),
      ...nodElenco(l, n.platea.strati, c.s + 0.2), ...detAdattato([sx, sotto - detMm(5, l)], l)];
  }, { serve: { cantina: 'controterra isolante', platea: 'soletta finito sotto' }, fonte: [['neufert', 71], ['neufert', 72]], nota: 'Armature non indicate. La guaina sotto la platea si aggiunge alla stratigrafia', parole: 'vasca bianca interrato falda platea' }),
  libNodo('NODO-TERRA-CAPPOTTO', 'Attacco a terra senza cantina', [1.4, 1.35], { parete: 'M-CAPPOTTO-LATERIZIO', fondazione: 'M-CANTINA', pavimento: 'F-VESPAIO-GHIAIA' }, (l, n) => {
    const p = nodParti(n.parete), c = nodParti(n.fondazione), f = nodParti(n.pavimento), x = p.porta.da - c.porta.da, xi = x + c.porta.a, su = -f.porta.da, g = -0.2, z = g + 0.3, alto = 0.45, sotto = -0.85, dx = p.s + 0.5, sx = -0.45;
    return [...nodTerraMuro(l, p, c, f, { g, z, alto, sotto, sx, dx }), ...nodPiano(l, { ...f, poi: [] }, p.s, dx, { porta: [xi, dx] }), ...nodO(l, f.poi, 0, xi, dx), ...nodTerra('TERRENO', xi, sotto, dx, sotto, dx, -f.s, xi, -f.s),
      ...nodV(l, [c.porta], x, sotto, su), ...detTronco([x, sotto], [xi, sotto], l),
      ...nodNote(l, sx, -1, [...nodNoteZoccolo(p, c, x, g, z, sotto), ['Guaina del pavimento fin sotto la parete', [p.porta.da + 0.06, su]]]),
      ...nodNote(l, dx, 1, [['Fondazione, sotto la quota del gelo', [nodMezzo(c.porta, x), sotto + 0.1]]]),
      ...nodElenco(l, n.pavimento.strati, p.s + 0.2), ...detAdattato([sx, sotto - detMm(7, l)], l)];
  }, { serve: { parete: 'muro fuori leggero', fondazione: 'controterra', pavimento: 'soletta finito' }, fonte: [['neufert', 71], ['allen', 334]], nota: 'Armature non indicate', parole: 'zoccolo fondazione vespaio contro terra cappotto' }),
  libNodo('NODO-TERRA-CALCESTRUZZO', 'Attacco a terra, muro isolato da dentro', [1.3, 1.2], { parete: 'M-CLS-ISOLATO-DENTRO', pavimento: 'F-VESPAIO-GHIAIA' }, (l, n) => {
    const p = nodParti(n.parete), f = nodParti(n.pavimento), su = -f.porta.da, g = -0.15, alto = 0.45, sotto = -0.75, dx = p.s + 0.55, sx = -0.4, xi = p.porta.a, pieni = p.poi.filter(s => nodCat(s) === 'isolanti'), altri = p.poi.filter(s => nodCat(s) !== 'isolanti'), xp = pieni.length ? pieni[pieni.length - 1].a : xi, r = 0.02;
    return [...nodTerra('TERRENO', sx, sotto, 0, sotto, 0, g, sx, g), nodSuolo(sx, g, 0, g), ...nodV(l, p.primi, 0, g, alto, '0'),
      ...detPezzo('CLS-ARMATO', [[0, sotto], [xi, sotto], [xi, alto], [0, alto], [0, 0.03], [r, 0.02], [r, -0.01], [0, -0.02]], { bordo: false }), nodLinea(0.35, 0, alto, 0, 0.03, r, 0.02, r, -0.01, 0, -0.02, 0, sotto), nodLinea(0.35, xi, sotto, xi, alto), ...detVista(libL(r, 0.005, xi, 0.005)),
      ...nodV(l, pieni, 0, sotto, alto), ...nodV(l, altri, 0, 0, alto, '0'), ...nodPiano(l, f, xp, dx), ...nodTerra('TERRENO', xp, sotto, dx, sotto, dx, -f.s, xp, -f.s), ...nodBattiscopa(l, p.s),
      ...detFoglio('GUAINA', [[xp, su], [xp, 0]]), ...detTronco([0, alto], [p.s, alto], l), ...detTronco([0, sotto], [xp, sotto], l), ...detTronco([dx, 0], [dx, -f.s], l),
      ...nodNote(l, sx, -1, [[nosDi('Calcestruzzo a vista', p.porta, 'calcestruzzi'), [xi * 0.6, 0.3]], ['Ripresa di getto nella scuretta', [r, 0.005]], ['Muro fino alla fondazione', [xi * 0.5, sotto + 0.12], 1],
        [nosDi('Isolante in piedi fra soletta e muro', pieni[0]), [(xi + xp) / 2, su - 0.06]], ['Guaina risvoltata', [xp, su + 0.03], 1]]),
      ...nodNote(l, dx, 1, [[nosDi('Isolante lungo la fondazione', pieni[0]), [(xi + xp) / 2, sotto + 0.12]]]),
      ...nodElenco(l, n.pavimento.strati, p.s + 0.2), ...detAdattato([sx, sotto - detMm(7, l)], l)];
  }, { serve: { parete: 'dentro', pavimento: 'soletta finito' }, fonte: ['allen', 304], nota: 'Armature non indicate', parole: 'contro terra calcestruzzo a vista vespaio' }),
  libNodo('NODO-TERRA-LEGNO-SOLETTA', 'Parete di legno su soletta', [1.4, 1.4], { parete: 'M-LEGNO-TELAIO', fondazione: 'M-CANTINA', pavimento: 'F-VESPAIO-GHIAIA' }, (l, n) => {
    const p = nodParti(n.parete), f = nodParti(n.pavimento), c = nodParti({ strati: n.fondazione.strati.filter(s => nodCat(s) !== 'isolanti') }), su = -f.porta.da, giu = -f.porta.a, g = su - 0.3, alto = 0.4, sotto = -1, dx = p.s + 0.55, sx = -0.4, xe = p.porta.da, xi = xe + c.porta.spessore, x = xe - c.porta.da;
    const k = Math.max(p.primi.findIndex(s => mtrDi(s.materiale).linea), 0), pelle = p.primi.slice(0, k), lastra = p.primi.slice(k), xb = x - 0.3;
    return [...nodV(l, c.primi.filter(s => s.spessore > 0), x, sotto, su - 0.03), ...nodV(l, c.primi.filter(s => !(s.spessore > 0)), x, sotto, su), ...nodTerra('GHIAIA', xb, g - 0.25, x, g - 0.25, x, g, xb, g), ...detFoglio('FILTRO', [[xb, g], [xb, g - 0.25], [x, g - 0.25]]), ...nodTerra('RIPORTO', sx, sotto, x, sotto, x, g - 0.25, xb, g - 0.25, xb, g, sx, g), nodSuolo(sx, g, x, g),
      ...detPezzo('CLS-ARMATO', [[xe, sotto], [xi, sotto], [xi, giu], [dx, giu], [dx, su], [xe, su]], { bordo: false }), nodLinea(0.35, xe, sotto, xe, su, dx, su), nodLinea(0.35, xi, sotto, xi, giu, dx, giu),
      ...nodO(l, f.poi, 0, xi, dx), ...nodTerra('TERRENO', xi, sotto, dx, sotto, dx, -f.s, xi, -f.s), ...nodPiano(l, { ...f, porta: { ...f.porta, spessore: 0, a: f.porta.da, materiale: 'GUAINA' }, poi: [] }, p.s, dx, { porta: [xe, dx] }),
      ...nodV(l, pelle, 0, su - 0.07, alto, '0'), ...nodV(l, lastra, 0, su - 0.03, alto, '0'), ...nodR(l, 'LEGNO-TESTA', xe, su, p.porta.spessore, 0.05), ...nodV(l, [p.porta], 0, su + 0.05, alto), ...nodV(l, p.poi, 0, su, alto, '0'), ...nodBattiscopa(l, p.s),
      ...(pelle.length > 1 ? [nodVia(0.35, 'puntinata', pelle[0].a, su - 0.066, xe, su - 0.066)] : []),
      ...detTronco([0, alto], [p.s, alto], l), ...detTronco([x, sotto], [xi, sotto], l), ...detTronco([dx, 0], [dx, -f.s], l),
      ...nodNote(l, sx, -1, [[nosStrato(pelle, 'aria') ? 'Rivestimento ventilato' : nosDi('', pelle[0]), [pelle.length ? nodMezzo(pelle[0]) : 0, alto - 0.1]], [nosDi('Telo antivento', lastra[0], 'TELO-TRASPIRANTE'), [lastra.length ? lastra[0].da : xe, alto - 0.18], 1], ['Banchina di legno durevole, sulla guaina', [xe + 0.03, su + 0.025]], [pelle.length > 1 && 'Rete contro gli insetti', [pelle.length ? pelle[pelle.length - 1].a - 0.008 : 0, su - 0.066]], ['Banchina 30,00 cm sopra il terreno', [x, g + 0.1]], ['Ghiaia al piede, con telo filtrante', [x - 0.15, g - 0.1], 1], [nosDi('Guaina e strato drenante', nosStrato(c.primi, 'GUAINA')), [xe, sotto + 0.15]]]),
      ...nodNote(l, dx, 1, [['Cordolo contro il gelo', [(xe + xi) / 2, sotto + 0.15]]]),
      ...nodElenco(l, n.pavimento.strati, p.s + 0.2), ...detAdattato([sx, sotto - detMm(7, l)], l)];
  }, { serve: { parete: 'telaio leggero', fondazione: 'controterra', pavimento: 'soletta finito' }, fonte: [['neufert', 71], ['allen', 156]], nota: 'Armature non indicate', parole: 'telaio zoccolo contro terra banchina' }),
  libNodo('NODO-TERRA-LEGNO-VESPAIO', 'Parete e solaio di legno su vespaio', [1.45, 1.55], { parete: 'M-LEGNO-TELAIO', fondazione: 'M-CANTINA', solaio: 'S-LEGNO-TRAVETTI' }, (l, n) => {
    const p = nodParti(n.parete), f = nodParti(n.solaio), c = nodParti({ strati: n.fondazione.strati.filter(s => nodCat(s) !== 'isolanti') }), su = -f.porta.da, giu = -f.porta.a, b = 0.045, piede = giu - 2 * b, g = piede - 0.25, alto = 0.4, sotto = g - 0.5, dx = p.s + 0.55, sx = -0.5, xe = p.porta.da, xi = xe + c.porta.spessore, x = xe - c.porta.da, dentro = g - 0.12, vivi = f.primi.filter(s => s.spessore > 0), ultimo = vivi.length ? vivi[vivi.length - 1].da : 0, tb = 0.05;
    return [...nodForo(nodTerra('GHIAIA', x - 0.35, g - 0.05, x - 0.25, g - 0.3, x, g - 0.36, x, g + 0.03, x - 0.3, g), x - 0.1, g - 0.24, 0.05), ...nodTerra('TERRENO', sx, sotto, x, sotto, x, g - 0.36, x - 0.25, g - 0.3, x - 0.35, g - 0.05, x - 0.36, g, sx, g - 0.02), nodSuolo(sx, g - 0.02, x - 0.36, g, x, g + 0.03), nodVia(0.25, 'tratti-fitti', x - 0.35, g - 0.02, x - 0.25, g - 0.3, x, g - 0.36), ...nodTubo(x - 0.1, g - 0.24, 0.05),
      ...nodV(l, c.primi, x, sotto, g + 0.02), ...nodV(l, [c.porta], x, sotto, piede, '1'), ...nodTerra('TERRENO', xi, sotto, dx, sotto, dx, dentro, xi, dentro), ...detFoglio('GUAINA', [[xi, dentro + 0.12], [xi, dentro], [dx, dentro]]),
      ...[0, 1].flatMap(i => nodR(l, 'LEGNO-TESTA', xe, piede + i * b, p.porta.spessore, b)), ...detFoglio('GUAINA', [[xe, piede], [xe + p.porta.spessore, piede]]), ...detVista(libL(xe + 0.07, piede + 2 * b - 0.02, xe + 0.07, piede - 0.16, xe + 0.1, piede - 0.16)),
      ...nodR(l, 'LEGNO-LUNGO', xe, giu, tb, su - giu, { angolo: 90 }), ...nodO(l, [f.porta], 0, xe + tb, dx, '0'), ...nodO(l, vivi.slice(-1), 0, xe, dx, '0'), ...nodO(l, vivi.slice(0, -1), 0, p.s + NOD_FASCIA, dx, '0'), ...nodR(l, 'ANTICALPESTIO', p.s, -ultimo, NOD_FASCIA, ultimo, { angolo: 90 }),
      ...nodV(l, p.primi, 0, piede - 0.05, alto, '0'), ...nodR(l, 'LEGNO-TESTA', xe, -ultimo, p.porta.spessore, b), ...nodV(l, [p.porta], 0, b - ultimo, alto), ...nodV(l, p.poi, 0, -ultimo, alto, '0'), ...nodBattiscopa(l, p.s),
      ...detTronco([0, alto], [p.s, alto], l), ...detTronco([x, sotto], [xi, sotto], l), ...detTronco([dx, 0], [dx, giu], l),
      ...nodNote(l, sx, -1, [['Rivestimento fin sotto la banchina', [0.01, 0.15]], ['Trave di bordo', [xe + tb / 2, (su + giu) / 2]], ['Banchina di legno durevole, ancorata', [xe + 0.03, piede + b * 0.5]], ['Banchina 25,00 cm sopra il terreno', [x, g + 0.14]], ['Ghiaia con tubo drenante', [x - 0.1, g - 0.24], 1]]),
      ...nodNote(l, dx, 1, [['Vespaio aerato', [dx - 0.15, (giu + dentro) / 2]], ['Telo impermeabile sul terreno', [xi + 0.25, dentro], 0, 4], ['Muro di fondazione', [(xe + xi) / 2, sotto + 0.12]]]),
      ...nodElenco(l, [...f.primi, f.porta], p.s + 0.2), ...detAdattato([sx, sotto - detMm(7, l)], l)];
  }, { serve: { parete: 'telaio leggero', fondazione: 'controterra', solaio: 'telaio finito alto' }, fonte: [['allen', 280], ['allen', 156]], nota: 'Armature non indicate. Sotto il solaio, rete o pannello che regge l\'isolante', parole: 'telaio banchina travetti intercapedine aerata' }),
  libNodo('NODO-FONDAZIONE-CONTINUA', 'Fondazione continua', [1.3, 1.45], { parete: 'M-MONOSTRATO-LEGGERO', pavimento: 'F-VESPAIO-GHIAIA' }, (l, n) => {
    const p = nodParti(n.parete), f = nodParti(n.pavimento), xe = p.porta.da, xi = p.porta.a, su = -f.porta.da, g = -0.2, alto = 0.3, b = 0.15, base = g - 0.8, h = 0.3, top = base + h, magro = 0.08, sotto = base - magro - 0.06, dx = p.s + 0.45, sx = -0.45, t = 0.1;
    return [...nodTerra('TERRENO', sx, sotto, xe - b - t, sotto, xe - b - t, base, xe - b, base, xe - b, top, xe, top, xe, g, sx, g), ...nodTerra('TERRENO', xi, top, xi + b, top, xi + b, base, xi + b + t, base, xi + b + t, sotto, dx, sotto, dx, -f.s, xi, -f.s), nodSuolo(sx, g, xe, g),
      ...nodR(l, 'CLS', xe - b - t, base - magro, p.porta.spessore + 2 * (b + t), magro), ...detPezzo('CLS-ARMATO', [[xe - b, base], [xi + b, base], [xi + b, top], [xi, top], [xi, su], [xe, su], [xe, top], [xe - b, top]], { bordo: false }),
      nodLinea(0.35, xe, su, xe, top, xe - b, top, xe - b, base, xi + b, base, xi + b, top, xi, top, xi, su), ...detVista(libL(xe, top, xi, top)), ...nodFerri(l, ...[0, 1, 2, 3, 4].flatMap(i => [xe - b + 0.05 + i * (p.porta.spessore + 2 * b - 0.1) / 4, base + 0.05])),
      ...nodV(l, p.primi, 0, g + 0.02, alto, '0'), ...nodV(l, [p.porta], 0, su, alto), ...nodV(l, p.poi, 0, su, alto), ...detFoglio('GUAINA', [[xe, g + 0.02], [xe, su], [p.s, su]]), ...nodPiano(l, { ...f, poi: [] }, p.s, dx, { porta: [xi, dx] }), ...nodO(l, f.poi, 0, xi, dx),
      ...detTronco([0, alto], [p.s, alto], l), ...detTronco([dx, 0], [dx, -f.s], l), ...detQuota([sx + 0.12, base], [sx + 0.12, g], 0, l),
      ...nodNote(l, sx, -1, [['Guaina sotto la parete', [xe + 0.06, su]], ['Ripresa di getto', [xe + 0.04, top], 1], ['Base allargata, sotto la quota del gelo', [xe - b * 0.4, base + 0.18]], ['Calcestruzzo magro', [xe - b - t / 2, base - magro / 2]]]),
      ...nodElenco(l, n.pavimento.strati, p.s + 0.15), ...detAdattato([sx, sotto - detMm(6, l)], l)];
  }, { serve: { parete: 'muro', pavimento: 'soletta finito' }, fonte: [['neufert', 69], ['allen', 99]], stato: 'verificare', nota: 'Armature solo accennate. La profondità dipende dal gelo e dal terreno', parole: 'trave rovescia cordolo plinto continuo' }),
  libNodo('NODO-FONDAZIONE-PLINTO', 'Plinto sotto un pilastro', [1.5, 1.4], { pavimento: 'F-VESPAIO-GHIAIA' }, (l, n) => {
    const f = nodParti(n.pavimento), m = 0.15, a = 0.55, base = -1, top = base + 0.35, alto = 0.3, magro = 0.08, t = 0.1, sotto = base - magro - 0.06, dx = 0.75, g = NOD_FASCIA, su = -f.porta.da;
    const meta = v => { const x = (p, q) => v > 0 ? [p, q] : [-q, -p], [p, q] = x(m, dx), capo = v > 0 ? '0' : '1'; return [...nodPiano(l, { ...f, poi: [] }, p, q, { fasce: capo, porta: x(m + g, dx) }), ...nodR(l, 'PUR', v > 0 ? m : -m - g, -f.porta.a, g, f.porta.spessore, { penna: 0.18 }), ...nodO(l, f.poi, 0, p, q),
      ...nodTerra('TERRENO', ...[[m, top], [a, top], [a, base], [a + t, base], [a + t, sotto], [dx, sotto], [dx, -f.s], [m, -f.s]].flatMap(([x0, y0]) => [v * x0, y0]))]; };
    return [...meta(1), ...meta(-1), ...nodR(l, 'CLS', -a - t, base - magro, 2 * (a + t), magro), ...detPezzo('CLS-ARMATO', [[-a, base], [a, base], [a, top], [m, top], [m, alto], [-m, alto], [-m, top], [-a, top]], { bordo: false }),
      nodLinea(0.35, -m, alto, -m, top, -a, top, -a, base, a, base, a, top, m, top, m, alto), ...detVista(libL(-m, top, m, top)), ...nodFerri(l, ...[0, 1, 2, 3, 4, 5, 6].flatMap(i => [-a + 0.05 + i * (2 * a - 0.1) / 6, base + 0.05])),
      ...detTronco([-m, alto], [m, alto], l), ...detTronco([dx, 0], [dx, -f.s], l), ...detTronco([-dx, -f.s], [-dx, 0], l),
      ...nodNote(l, -dx, -1, [['Pilastro', [-0.05, 0.18]], ['Giunto fra pavimento e pilastro', [-m - g / 2, su - 0.05]], ['Ripresa di getto', [-0.06, top], 1], ['Plinto', [-a + 0.12, base + 0.2]], ['Calcestruzzo magro', [-a - t / 2, base - magro / 2], 1]]),
      ...nodElenco(l, n.pavimento.strati, m + 0.2), ...detAdattato([-dx, sotto - detMm(6, l)], l)];
  }, { serve: { pavimento: 'soletta finito' }, fonte: [['neufert', 69], ['allen', 99]], stato: 'verificare', nota: 'Armature solo accennate. Le misure della fondazione si calcolano', parole: 'fondazione isolata pilastro' }),
  libNodo('NODO-PLATEA', 'Platea isolata, attacco della parete', [1.45, 1.15], { parete: 'M-CAPPOTTO-LATERIZIO', terra: 'M-CANTINA', platea: 'F-PLATEA-ISOLATA' }, (l, n) => {
    const p = nodParti(n.parete), c = nodParti(n.terra), f = nodParti(n.platea), x = p.porta.da - c.porta.da, xe = p.porta.da, su = -f.porta.da, giu = -f.porta.a, ultimo = f.poi[f.poi.length - 1], magro = ultimo && nodCat(ultimo) === 'calcestruzzi' ? ultimo : null, base = magro ? -magro.da : -f.s, g = -0.18, z = g + 0.3, alto = 0.45, sotto = -f.s - 0.12, dx = p.s + 0.55, sx = -0.45, xm = x - 0.08;
    return [...nodTerraMuro(l, p, c, f, { g, z, alto, sotto: base, sx, dx }), ...(magro ? [...nodTerra('RIPORTO', sx, -f.s, xm, -f.s, xm, base, sx, base), ...nodO(l, [magro], 0, xm, dx, '0')] : []), ...nodTerra('TERRENO', sx, sotto, dx, sotto, dx, -f.s, sx, -f.s),
      ...nodPiano(l, { ...f, poi: [] }, p.s, dx, { porta: [xe, dx] }), ...nodO(l, f.poi.filter(s => s !== magro), 0, xe, dx), ...nodFerri(l, ...[0, 1, 2, 3].flatMap(i => [xe + 0.06 + i * 0.2, giu + 0.05, xe + 0.06 + i * 0.2, su - 0.05])),
      ...nodNote(l, sx, -1, [...nodNoteZoccolo(p, c, x, g, z, base).slice(0, 4), ['Guaina sotto la parete', [xe + 0.06, su], 1], [nosDi('Isolante sul bordo della platea', c.isola, 'isolanti'), [nodMezzo(c.isola, x), giu + 0.03]], [magro && 'Calcestruzzo magro', [x - 0.03, (base - f.s) / 2], 1]]),
      ...nodNote(l, dx, 1, [[nosDi('Isolante continuo sotto la platea', nosStrato(f.poi, 'isolanti')), [dx - 0.1, (giu + base) / 2], 0, 4], ['Terreno compattato', [dx - 0.15, sotto + 0.03], 1, -4]]),
      ...nodElenco(l, n.platea.strati, p.s + 0.2), ...detAdattato([sx, sotto - detMm(6, l)], l)];
  }, { serve: { parete: 'muro fuori leggero', terra: 'controterra', platea: 'soletta finito sotto' }, fonte: ['neufert', 69], stato: 'verificare', nota: 'Armature solo accennate. L\'isolante sotto la platea deve reggerne il carico', parole: 'fondazione a platea radier cappotto' }),
  libNodo('NODO-DRENAGGIO', 'Drenaggio lungo il muro di cantina', [1.65, 1.6], { muro: 'M-CANTINA', pavimento: 'F-CANTINA' }, (l, n) => {
    const c = nodParti(n.muro), f = nodParti(n.pavimento), xe = c.porta.da, b = 0.15, top = -f.porta.a - 0.025, base = top - 0.25, alto = 1, g = 0.75, dx = c.s + 0.5, sx = -0.85, sotto = base - 0.1, piede = xe - b - 0.32, cima = piede - 0.3, k = (g - 0.2 - base) / (g - base), xk = piede - 0.3 * k, t = xe - b - 0.14;
    return [...nodTerra('TERRENO', sx, sotto, xe + 0.3, sotto, xe + 0.3, base, piede, base, cima, g, sx, g - 0.03), ...nodForo(nodTerra('GHIAIA', piede, base, xe - b, base, xe - b, top, 0, top, 0, g - 0.16, xk, g - 0.2), t, base + 0.09, 0.05), ...nodTerra('TERRA-COLTIVO', xk, g - 0.2, 0, g - 0.16, 0, g + 0.04, cima, g),
      ...detFoglio('FILTRO', [[xe - b, base], [piede, base], [xk, g - 0.2], [0, g - 0.16]]), nodSuolo(sx, g - 0.03, cima, g, 0, g + 0.04), ...nodPiede(l, c, f, 0, 0, { alto, dx, tubo: false }), ...nodTubo(t, base + 0.09, 0.05), ...(xe > 0 ? detFoglio('GUAINA', [[xe, top], [xe - b * 0.9, top]]) : []),
      ...detTronco([0, alto], [c.s, alto], l), ...detTronco([dx, 0], [dx, -f.s], l),
      ...nodNote(l, sx, -1, [['Strato di terra poco permeabile, in pendenza', [cima + 0.15, g - 0.08]], ['Ghiaia drenante, 4,00 - 32,00 mm', [cima + 0.3, 0.35]], ['Telo filtrante', [piede - 0.3 * 0.3, base + 0.3 * (g - base)]], ['Terreno naturale', [sx + 0.12, 0.02], 1], ['Tubo forato, sotto il pavimento della cantina', [t, base + 0.09]]]),
      ...nodNote(l, dx, 1, [[nosDi('Isolante e guaina del muro', c.isola, 'isolanti') || nosDi('Guaina del muro', nosStrato(c.primi, 'GUAINA')), [xe, 0.55]], ['Muro di cantina', [nodMezzo(c.porta), 0.35], 1]]),
      ...nodElenco(l, n.pavimento.strati, c.s + 0.3), ...detAdattato([sx, sotto - detMm(6, l)], l)];
  }, { serve: { muro: 'controterra', pavimento: 'soletta finito ghiaia' }, fonte: ['neufert', 72], nota: 'Armature non indicate', parole: 'tubo dreno trincea interrato acqua' }),
  libNodo('NODO-PAVIMENTO-CANTINA', 'Giunto fra pavimento e muro di cantina', [1.15, 0.95], { muro: 'M-CANTINA', pavimento: 'F-CANTINA' }, (l, n) => {
    const c = nodParti(n.muro), f = nodParti(n.pavimento), xe = c.porta.da, xi = c.porta.a, b = 0.15, top = -f.porta.a - 0.025, base = top - 0.25, alto = 0.3, dx = c.s + 0.45, sx = -0.3, sotto = base - 0.06, su = -f.porta.da, piede = xe - b;
    return [...nodTerra('RIPORTO', sx, sotto, piede, sotto, piede, top, 0, top, 0, alto, sx, alto), ...nodPiede(l, c, f, 0, 0, { alto, dx, tubo: false }),
      ...detTronco([0, alto], [c.s, alto], l), ...detTronco([dx, 0], [dx, -f.s], l),
      ...nodNote(l, sx, -1, [['Muro di cantina', [nodMezzo(c.porta), 0.2]], ['Sigillante su cordone', [c.s + 0.0075, -0.004], 0, 6], ['Riempimento comprimibile', [(xi + c.s) / 2 + 0.0075, (su - f.porta.a) / 2 - 0.01]], ['Cuscino di sabbia, 2,50 cm', [xi + 0.08, top + 0.012], 0, -2], ['Dente fra muro e fondazione', [nodMezzo(c.porta), top - 0.04], 0, -4], ['Fondazione', [xe - b / 2, base + 0.06], 1]]),
      ...nodElenco(l, n.pavimento.strati, c.s + 0.2), ...detAdattato([sx, sotto - detMm(6, l)], l)];
  }, { serve: { muro: 'controterra', pavimento: 'soletta finito ghiaia' }, fonte: ['allen', 100], nota: 'Armature non indicate', parole: 'giunto di isolamento soletta interrato' }),
  libNodo('NODO-MURO-CANTINA', 'Muro di cantina isolato da fuori', [1.45, 1.95], { parete: 'M-CAPPOTTO-LATERIZIO', muro: 'M-CANTINA', solaio: 'S-SU-AMBIENTE-FREDDO', pavimento: 'F-CANTINA' }, (l, n) => {
    const p = nodParti(n.parete), c = nodParti(n.muro), f = nodParti(n.solaio), k = nodParti(n.pavimento), x = p.porta.da - c.porta.da, xe = p.porta.da, giu = -f.porta.a, g = -0.2, z = g + 0.3, alto = 0.3, taglio = giu - 0.25, ripresa = taglio - 0.05, y = ripresa - 0.3, top = y - k.porta.a - 0.025, base = top - 0.25, sotto = base - 0.06, dx = p.s + 0.5, sx = -0.45, b = 0.15, t = xe - b - 0.1;
    return [...nodTerraMuro(l, p, c, f, { g, z, alto, sotto: taglio, sx, dx }), ...nodPiano(l, f, p.s, dx, { porta: [xe, dx] }), ...nodV(l, [c.porta, ...c.poi], x, taglio, giu), ...nodBreccia(x, x + c.s, taglio, 0.05, l),
      ...nodForo(nodTerra('GHIAIA', t - 0.13, base, xe - b, base, xe - b, top, x, top, x, top + 0.1, t - 0.13, top + 0.02), t, base + 0.07, 0.055), ...detFoglio('FILTRO', [[xe - b, base], [t - 0.13, base], [t - 0.13, top + 0.02], [x, top + 0.1]]), ...nodTerra('RIPORTO', sx, sotto, t - 0.13, sotto, t - 0.13, top + 0.02, x, top + 0.1, x, ripresa, sx, ripresa), ...nodPiede(l, c, k, x, y, { alto: ripresa, dx }),
      ...detTronco([dx, y], [dx, y - k.s], l),
      ...nodNote(l, sx, -1, [[nosDi('Zoccolo isolato, 30,00 cm sul terreno', c.isola, 'isolanti'), [nodMezzo(c.isola, x), g + 0.1]], ['Ghiaia al piede, con telo filtrante', [x - 0.15, g - 0.12], 1], [nosDi('Isolante contro terra, sul lato freddo', c.isola, 'isolanti'), [nodMezzo(c.isola, x), ripresa - 0.1]], [nosDi('Guaina sul muro', nosStrato(c.primi, 'GUAINA')), [xe, ripresa - 0.2]], [nosDi('Strato drenante', nosStrato(c.posti, 'DRENANTE')), [nodMezzo(c.posti[0], x), ripresa - 0.3], 1], ['Tubo drenante nella ghiaia', [t, base + 0.07]]]),
      ...nodNote(l, dx, 1, [['Faccia interna più calda', [x + c.porta.a, taglio + 0.1]], ['Pavimento della cantina staccato dal muro', [x + c.s + 0.0075, y - 0.004], 0, 14]]),
      ...nodElenco(l, n.solaio.strati, p.s + 0.2), ...detAdattato([sx, sotto - detMm(6, l)], l)];
  }, { serve: { parete: 'muro fuori leggero', muro: 'controterra', solaio: 'finito alto', pavimento: 'soletta finito ghiaia' }, fonte: [['allen', 68], ['allen', 69]], nota: 'Armature non indicate', parole: 'interrato isolamento esterno drenaggio' }),
  libNodo('NODO-BASE-DOPPIO-STRATO', 'Base del muro a doppio strato, con scarico', [1.45, 1.35], { parete: 'M-DOPPIO-ARIA', pavimento: 'F-VESPAIO-GHIAIA' }, (l, n) => {
    const p = nodParti(n.parete), f = nodParti(n.pavimento), xe = p.porta.da, xi = p.porta.a, su = -f.porta.da, par = p.primi.find(s => nodCat(s) === 'murature') || { ...p.posti[0], da: 0, a: 0, spessore: 0 }, xa = par.a, e = 0.05, yT = su + 0.26, y = x => su + (xe > xa ? e * (x - xa) / (xe - xa) : 0), g = su - 0.15, alto = 0.5, sotto = -0.75, dx = p.s + 0.5, sx = -0.4;
    const dietro = p.primi.filter(s => s.da >= xa - 1e-9 && s.spessore > 0 && nodCat(s) !== 'aria'), prima = p.primi.filter(s => s.a <= par.da + 1e-9);
    return [...nodTerra('TERRENO', sx, sotto, 0, sotto, 0, g, sx, g - 0.03), nodSuolo(sx, g - 0.03, 0, g), ...nodV(l, [{ materiale: 'CLS-ARMATO', spessore: xi, da: 0, a: xi }], 0, sotto, su, '1'), ...nodPiano(l, { ...f, poi: [] }, p.s, dx, { porta: [xi, dx] }), ...nodO(l, f.poi, 0, xi, dx), ...nodTerra('TERRENO', xi, sotto, dx, sotto, dx, -f.s, xi, -f.s),
      ...nodV(l, [...prima, ...(par.spessore ? [par] : [])], 0, su, alto, '0'), ...(par.spessore ? nodCorsi(l, par.da, par.a, su, alto) : []), ...nodV(l, [p.porta, ...p.poi], 0, su, alto), ...nodBattiscopa(l, p.s), ...detVista(libL(xe, yT, xi, yT)),
      ...dietro.flatMap(s => [...detPezzo(s.materiale, [[s.da, y(s.da)], [s.a, y(s.a)], [s.a, alto], [s.da, alto]], { angolo: 90, bordo: false }), nodLinea(0.35, s.da, alto, s.da, y(s.da), s.a, y(s.a), s.a, alto)]), ...(xe > xa ? nodP(l, 'MALTA', [[xa, su], [xe, su], [xe, su + e]], { penna: 0.18 }) : []),
      ...detFoglio('GUAINA', [[xe + 0.08, yT], [xe, yT], [xe, y(xe)], [xa, su], [0, su], [-0.014, su - 0.012]]), ...detFoglio('GUAINA', [[xe, su], [p.s, su]]), ...detFoglio('GUAINA', [[0, su], [0, g - 0.2]]),
      ...(par.spessore ? [nodVia(0.35, 'tratteggiata', 0, su + 0.055, xa, su + 0.055), ...detVista(libL(xa + 0.01, su + 0.03, -0.05, su + 0.03), libL(-0.035, su + 0.037, -0.05, su + 0.03, -0.035, su + 0.023)), ...detVista(libL(par.da + 0.03, su + 0.39, xe + 0.08, su + 0.39))] : []),
      ...detTronco([0, alto], [p.s, alto], l), ...detTronco([0, sotto], [xi, sotto], l), ...detTronco([dx, 0], [dx, -f.s], l),
      ...nodNote(l, sx, -1, [[nosDi('Mattoni a vista', par, 'MATTONI-PARAMENTO'), [par.da + 0.06, alto - 0.08]], ['Legatura metallica', [xa + 0.01, su + 0.39], 1], [nosDi('Intercapedine, libera dalla malta', nosStrato(p.primi, 'aria')), [xa + 0.015, su + 0.29]], ['Guaina infilata nel muro interno', [xe, su + 0.2]], ['Fori di scarico nel primo corso', [par.da + 0.03, su + 0.055]], ['Gocciolatoio', [-0.012, su - 0.01], 1], ['Guaina contro l\'umidità di risalita', [xe + 0.1, su], 0, -12]]),
      ...nodNote(l, dx, 1, [['Fondazione', [xi * 0.6, sotto + 0.12], 1]]), ...nodElenco(l, n.pavimento.strati, p.s + 0.2), ...detAdattato([sx, sotto - detMm(7, l)], l)];
  }, { serve: { parete: 'paramento', pavimento: 'soletta finito' }, fonte: [['allen', 19], ['allen', 25], ['allen', 163]], nota: 'Armature non indicate', parole: 'cassavuota intercapedine fori di scarico mattoni a vista scossalina' }),
  libNodo('NODO-GIUNTO-CONTROLLO', 'Giunto di controllo del pavimento', [1, 0.5], { pavimento: 'F-CLS-ESTERNO' }, (l, n) => {
    const f = nodParti(n.pavimento), a = 0.5, h = f.porta.spessore, su = -f.porta.da, giu = -f.porta.a, taglio = su - h * 0.25, m = (su + giu) / 2, w = 0.003, sotto = -f.s - 0.12, r = 0.01, rete = su - h * 0.36;
    const crepa = Array.from({ length: 6 }, (_, i) => [[0, 0.004, -0.004, 0.003, -0.003, 0][i], taglio + (giu - taglio) * i / 5]);
    return [...nodO(l, f.primi, 0, -a, a), ...nodO(l, [f.porta], 0, -a, a), ...nodO(l, f.poi, 0, -a, a), ...nodTerra('TERRENO', -a, sotto, a, sotto, a, -f.s, -a, -f.s),
      nodNero(-w, taglio, w, taglio, w, su, -w, su), { tipo: 'polilinea', chiusa: false, punti: crepa, penna: 0.25 }, ...detTaglio(libR(-0.2, m - r, 0.4, 2 * r)),
      ...[-1, 1].flatMap(v => [nodVia(0.35, 'tratteggiata', v * a, rete, v * 0.05, rete)]), ...detTronco([a, 0], [a, -f.s], l), ...detTronco([-a, -f.s], [-a, 0], l),
      ...nodNote(l, -a, -1, [['Taglio sigillato, un quarto dello spessore', [0, (su + taglio) / 2], 0, 10], ['Rete interrotta al giunto', [-0.12, rete], 0, 5], ['Barra liscia ingrassata', [-0.16, m], 0, -2], ['Fessura guidata dal taglio', [0.001, giu + h * 0.14], 0, -6]]),
      ...nodElenco(l, n.pavimento.strati, 0.28), ...detAdattato([-a, sotto - detMm(6, l)], l)];
  }, { serve: { pavimento: 'vista' }, fonte: ['allen', 106], nota: 'La barra serve dove i due lati devono restare in piano. Il taglio è almeno un quarto dello spessore', parole: 'contrazione ritiro industriale barrotti taglio' })
];

// ---------- pareti ----------
// I nodi di questo gruppo che sono in pianta sono sezioni orizzontali: l'esterno è in alto o a sinistra
const NOD_MONTANTE = 0.045;
// nodOrditura(l, s, stesi, tratto, montanti): lo strato fra i montanti, tagliato di traverso: l'isolante e, al suo posto, i montanti (dove cominciano)
//   stesi true: la parete corre lungo X, e lo strato va da y = c a y = c - spessore; false: lungo Y, da x = c a x = c + spessore
function nodOrditura(l, s, stesi, c, [p, q], montanti, m = NOD_MONTANTE) {
  const posti = montanti.filter(t => t >= p - 1e-9 && t + m <= q + 1e-9).sort((a, b) => a - b), rett = (mat, a, b, opz) => (b - a < 1e-6 ? [] : nodR(l, mat, ...(stesi ? [a, c - s.spessore, b - a, s.spessore] : [c, a, s.spessore, b - a]), opz));
  return [...[...posti, q].flatMap((t, i) => (nodCat(s) === 'aria' ? [] : rett(s.materiale, i ? posti[i - 1] + m : p, t, { angolo: stesi ? 0 : 90, bordo: false }))), ...posti.flatMap(t => rett('LEGNO-TESTA', t, t + m))];
}
const LIB_NODI_PARETI = [
  libNodo('NODO-ANGOLO-ESTERNO', 'Angolo esterno con cappotto, in pianta', [0.95, 0.95], { parete: 'M-CAPPOTTO-LATERIZIO' }, (l, n) => {
    const p = nodParti(n.parete), i = p.isola, L = 0.85;
    return [...nodGiro(l, p.posti, [[0, -L], [0, 0], [L, 0]], -1), ...detVista(libL(i.da, -i.a, i.a, -i.a)), nodLinea(0.5, -0.002, -0.05, -0.002, 0.002, 0.05, 0.002), ...detTronco([0, -L], [p.s, -L], l), ...detTronco([L, 0], [L, -p.s], l),
      ...nodNote(l, 0, -1, [[nosDi('Paraspigolo nell\'intonaco', p.posti[0], 'malte'), [-0.002, -0.02], 0, 3], [nosDi('Lastre sfalsate a corsi alterni', i), [i.da + (i.a - i.da) * 0.4, -i.a]], [nosDi('Isolante senza interruzioni', i), [nodMezzo(i), -i.a - 0.1]], ['Spigolo interno, il punto più freddo', [p.s, -p.s], 0, -4], [nosDi('Muratura portante', p.porta, 'murature'), [nodMezzo(p.porta), -L + 0.13], 1]]),
      ...nodElenco(l, n.parete.strati, L - 0.3), ...detAdattato([0, -L - detMm(7, l)], l)];
  }, { serve: { parete: 'cappotto' }, fonte: ['neufert', 473], parole: 'spigolo ponte termico geometrico cantonale' }),
  libNodo('NODO-ANGOLO-ESTERNO-LEGNO', 'Angolo esterno di parete in legno', [0.95, 0.95], { parete: 'M-LEGNO-TELAIO' }, (l, n) => {
    const p = nodParti(n.parete), L = 0.85, d = p.porta.da, a = p.porta.a, m = NOD_MONTANTE, t = p.posti[0].spessore, altri = p.posti.filter(s => s !== p.porta), telo = nosStrato(p.primi, 'TELO-TRASPIRANTE'), barriera = nosStrato(p.poi, 'BARRIERA-VAPORE FRENO-VAPORE');
    return [...nodGiro(l, altri, [[0, -L], [0, 0], [L, 0]], -1), ...nodOrditura(l, p.porta, true, -d, [d, L], [d, a, a + 0.5]), ...nodOrditura(l, p.porta, false, d, [-L, -a], [-a - m, -a - 0.5]),
      ...nodR(l, 'LEGNO-TESTA', -t, 0, t + 0.12, t), ...nodR(l, 'LEGNO-TESTA', -t, -0.1, t, 0.1), ...detTronco([-t, -L], [p.s, -L], l), ...detTronco([L, t], [L, -p.s], l),
      ...nodNote(l, -t, -1, [['Tavole d\'angolo sul rivestimento', [-t / 2, -0.03], 0, 4], ['Montante d\'angolo', [d + m / 2, -(d + a) / 2]], ['Montante che regge il pannello interno', [(d + a) / 2, -a - m / 2]], [nosDi('Telo antivento continuo sull\'angolo', telo), [telo ? telo.da : d, -a - 0.16]], [nosDi('Barriera al vapore continua', barriera, 'BARRIERA-VAPORE'), [barriera ? barriera.da : a, -a - 0.26]], [nosDi('Isolante fra i montanti', p.porta, 'isolanti'), [(d + a) / 2, -a - 0.36], 1]]),
      ...nodElenco(l, n.parete.strati, L - 0.16, { stacco: 10 }), ...detAdattato([-t, -L - detMm(7, l)], l)];
  }, { serve: { parete: 'telaio tavole' }, fonte: ['allen', 284], nota: 'Pochi montanti nell\'angolo, perché resti posto per l\'isolante', parole: 'telaio spigolo montanti' }),
  libNodo('NODO-ANGOLO-INTERNO-LEGNO', 'Angolo interno di parete in legno', [0.95, 0.95], { parete: 'M-LEGNO-TELAIO' }, (l, n) => {
    const p = nodParti(n.parete), L = 0.6, d = p.porta.da, a = p.porta.a, m = NOD_MONTANTE, altri = p.posti.filter(s => s !== p.porta);
    return [...nodGiro(l, altri, [[0, L], [0, 0], [-L, 0]], 1), ...nodOrditura(l, p.porta, true, -d, [-L, a], [-0.5, d - m, a - m]), ...nodOrditura(l, p.porta, false, d, [-d, L], [-d, 0.45]), ...nodR(l, 'LEGNO-TESTA', -0.025, 0, 0.025, 0.025),
      ...detTronco([0, L], [p.s, L], l), ...detTronco([-L, 0], [-L, -p.s], l),
      ...nodNote(l, p.s, 1, [[nosStrato(p.primi, 'aria') ? 'Rivestimento ventilato' : nosDi('', p.primi[0]), [p.posti[0].spessore / 2, L - 0.1]], [nosDi('Isolante fra i montanti', p.porta, 'isolanti'), [(d + a) / 2, L - 0.3], 1], ['Listello nell\'angolo del rivestimento', [-0.012, 0.012], 0, 6], ['Montante che regge la lastra esterna', [(d + a) / 2, -d + m / 2]], ['Montante di testa', [a - m / 2, -a + 0.03], 0, -2], [nosDi('Barriera al vapore continua sullo spigolo', nosStrato(p.poi, 'BARRIERA-VAPORE FRENO-VAPORE'), 'BARRIERA-VAPORE'), [a, -a + 0.008], 0, -8]]),
      ...nodElenco(l, n.parete.strati, -0.1, { verso: -1 }), ...detAdattato([-L, -p.s - detMm(8, l)], l)];
  }, { serve: { parete: 'telaio tavole' }, fonte: ['allen', 284], parole: 'telaio rientranza montanti' }),
  libNodo('NODO-INNESTO-TRAMEZZO', 'Innesto di un tramezzo nella parete', [1.1, 0.75], { parete: 'M-LEGNO-TELAIO', tramezzo: 'T-LASTRE-LANA' }, (l, n) => {
    const p = nodParti(n.parete), t = nodParti(n.tramezzo), d = p.porta.da, L = 0.5, m = NOD_MONTANTE, H = -p.s - 0.45, altri = p.posti.filter(s => s !== p.porta), x = -t.s / 2, xt = x + t.porta.da;
    return [...nodGiro(l, altri, [[-L, 0], [L, 0]], -1), ...nodOrditura(l, p.porta, true, -d, [-L, L], [-0.045 - m / 2, 0.045 - m / 2, 0.045 - m / 2 + 0.4]), ...nodV(l, t.posti.filter(s => s !== t.porta), x, H, -p.s), ...(nodTelaio(t.porta) ? nodOrditura(l, t.porta, false, xt, [H, -p.s], [-p.s - m]) : nodV(l, [t.porta], x, H, -p.s)),
      ...[x, x + t.s].flatMap((c, i) => nodNero(c, -p.s, c + (i ? 0.007 : -0.007), -p.s, c, -p.s - 0.007)), ...detTronco([-L, -p.s], [-L, 0], l), ...detTronco([L, 0], [L, -p.s], l), ...detTronco([x, H], [x + t.s, H], l),
      ...nodNote(l, -L, -1, [['Montanti aggiunti per fissare il tramezzo', [-0.045, -d - p.porta.spessore * 0.4], 0, 0], [nosStrato(p.poi, 'BARRIERA-VAPORE FRENO-VAPORE') ? 'Barriera al vapore e lastra continue' : 'Lastra continua', [-0.25, -p.porta.a], 0, -3], [nosDi('Sigillatura lungo le lastre', nosStrato(t.posti, 'lastre')) || 'Sigillatura lungo il bordo', [x - 0.003, -p.s - 0.003], 0, -8], [nodTelaio(t.porta) && 'Primo montante, su striscia elastica', [xt + 0.02, -p.s - m / 2], 0, -11], [nosDi('Lana minerale nel tramezzo', t.porta, 'LANA LANA-PANNELLO'), [nodMezzo(t.porta, x), H + 0.1]]]),
      ...nodElenco(l, n.parete.strati, 0.2), ...detAdattato([-L, H - detMm(7, l)], l)];
  }, { serve: { parete: 'telaio', tramezzo: '' }, fonte: ['allen', 284], parole: 'parete divisoria attacco montanti' }),
  ...[['NODO-PILASTRO-CAPPOTTO', 'Pilastro in facciata, con cappotto', 'M-CAPPOTTO-LATERIZIO', [['allen', 342], ['neufert', 79]], 'cappotto muratura'], ['NODO-PILASTRO-DOPPIO-STRATO', 'Pilastro in facciata, doppio strato', 'M-DOPPIO-ARIA', [['allen', 342], ['allen', 33]], 'paramento']].map(([nome, titolo, parete, fonte, serve]) =>
    libNodo(nome, titolo, [1.2, 0.65], { parete }, (l, n) => {
      const p = nodParti(n.parete), xe = p.porta.da, xi = p.porta.a, c = 0.2, lato = Math.max(0.4, p.porta.spessore + 0.1), yc = xe + lato, L = 0.55, g = 0.02, par = p.primi.find(s => nodCat(s) === 'murature'), dopo = p.poi.map(s => ({ ...s, da: s.da - xi, a: s.a - xi })), w = 0.012, e = 0.04, primi = p.primi.filter(s => s !== par);
      return [...nodO(l, primi, 0, -L, L), ...(par ? [...nodO(l, [par], 0, -L, -w / 2, '1'), ...nodO(l, [par], 0, w / 2, L, '0'), ...nodR(l, 'PUR', -w / 2, -par.a, w, par.spessore - 0.02, { penna: 0.18 }), ...nodSigilla([0, -par.da], w, [0, -1]), ...[-1, 1].flatMap(v => detVista(libL(v * 0.11, -par.da - 0.04, v * 0.11, -xe - 0.03), libL(v * 0.11 - 0.015, -xe - 0.03, v * 0.11 + 0.015, -xe - 0.03)))] : []),
        ...[-1, 1].flatMap(v => [...nodO(l, [p.porta], 0, ...(v > 0 ? [c + g, L, '0'] : [-L, -c - g, '1'])), ...nodR(l, 'PUR', v > 0 ? c : -c - g, -xi + e, g, p.porta.spessore - 2 * e, { penna: 0.18 }), ...nodSigilla([v * (c + g / 2), -xe], g, [0, -1]), ...nodSigilla([v * (c + g / 2), -xi], g, [0, 1])]),
        ...nodR(l, 'CLS-ARMATO', -c, -yc, 2 * c, lato), ...nodFerri(l, ...[-1, 1].flatMap(v => [v * (c - 0.045), -xe - 0.045, v * (c - 0.045), -yc + 0.045])), ...detVista(libR(-c + 0.03, -yc + 0.03, 2 * c - 0.06, lato - 0.06)), ...nodGiro(l, dopo, [[-L, -xi], [-c, -xi], [-c, -yc], [c, -yc], [c, -xi], [L, -xi]], -1),
        ...detTronco([-L, -p.s], [-L, 0], l), ...detTronco([L, 0], [L, -p.s], l),
        ...nodNote(l, -L, -1, [...(par ? [['Giunto del paramento in asse al pilastro', [-0.004, -par.da - 0.004], 0, 8], ['Legature metalliche nel pilastro', [-0.11, -par.a - 0.01], 1, 4]] : []), [nosDi('Isolante continuo davanti al pilastro', p.isola, 'isolanti'), [-0.3, -nodMezzo(p.isola)], 0, 2], ['Giunto morbido fra muro e pilastro', [-c - g / 2, -(xe + xi) / 2], 0, -3], ['Pilastro', [-c + 0.07, -yc + 0.1]], [nosDi('Intonaco che gira sul pilastro', dopo[0], 'malte'), [-c - (dopo.length ? dopo[0].a / 2 : 0), -yc + 0.04], 0, -4]]),
        ...nodElenco(l, n.parete.strati, 0.35), ...detAdattato([-L, -yc - 0.02 - detMm(7, l)], l)];
    }, { serve: { parete: serve }, fonte, nota: 'Sezione orizzontale. Armature solo accennate', parole: 'telaio tamponamento ponte termico colonna pianta' })),
  libNodo('NODO-MURO-FRA-ALLOGGI', 'Muro doppio fra due alloggi', [1.25, 1.1], { parete: 'T-FRA-ALLOGGI', solaio: 'S-SOLETTA-GALLEGGIANTE' }, (l, n) => {
    const p = nodParti(n.parete), f = nodParti(n.solaio), i = p.posti.indexOf(p.isola), sx0 = p.posti.slice(0, Math.max(i, 0)), dx0 = p.posti.slice(i + 1), su = -f.porta.da, giu = -f.porta.a, alto = 0.4, sotto = giu - 0.3, g = 0.015, a = -0.45, b = p.s + 0.5, j = p.isola, mori = (x1, x2) => (x2 - x1 > 0.03 ? nodR(l, 'PUR', x1, giu - g, x2 - x1, g, { penna: 0.18 }) : []);
    return [...nodV(l, [j], 0, sotto, alto), ...[sx0, dx0].flatMap(q => [...nodV(l, q, 0, su, alto), ...nodV(l, q, 0, sotto, giu - g, '1'), ...(q.length ? mori(q[0].da, q[q.length - 1].a) : [])]),
      ...nodPiano(l, f, a, 0, { porta: [a, j.da], fasce: '1' }), ...nodPiano(l, f, p.s, b, { porta: [j.a, b] }), ...detTaglio(libL(j.da, giu, j.da, su), libL(j.a, giu, j.a, su)), ...nodBattiscopa(l, 0, -1), ...nodBattiscopa(l, p.s),
      ...detTronco([0, alto], [p.s, alto], l), ...detTronco([0, sotto], [p.s, sotto], l), ...detTronco([b, 0], [b, -f.s], l), ...detTronco([a, -f.s], [a, 0], l),
      ...nodNote(l, a, -1, [['Due pareti senza legami fra loro', [nodMezzo(sx0.length ? sx0[sx0.length - 1] : j), 0.28]], [nosDi('Lana minerale su tutta la superficie', j, 'LANA LANA-PANNELLO'), [nodMezzo(j), 0.17]], ['Striscia elastica', [-NOD_FASCIA / 2, -0.03], 1, 3], ['Il giunto taglia anche la soletta', [nodMezzo(j), (su + giu) / 2]], ['Giunto elastico in testa alla parete', [nodMezzo(sx0.length ? sx0[sx0.length - 1] : j), giu - g / 2], 0, -5]]),
      ...nodElenco(l, n.solaio.strati, p.s + 0.2), ...detAdattato([a, sotto - detMm(6, l)], l)];
  }, { serve: { parete: 'doppio', solaio: 'soletta finito alto' }, fonte: ['neufert', 479], stato: 'verificare', nota: 'Armature non indicate. L\'isolamento acustico richiesto va verificato', parole: 'divisorio acustica giunto strutturale schiera' }),
  ...[['NODO-TESTA-TRAMEZZO-LASTRE', 'Testa di parete leggera sotto il solaio', 'T-LASTRE-DOPPIE', ['allen', 100], 'telaio'], ['NODO-TESTA-TRAMEZZO-FORATI', 'Testa di tramezzo sotto il solaio', 'T-FORATI-12', [['allen', 100], ['allen', 101]], 'muro']].map(([nome, titolo, parete, fonte, serve]) =>
    libNodo(nome, titolo, [0.75, 0.75], { parete, solaio: 'S-SOLETTA-GALLEGGIANTE' }, (l, n) => {
      const p = nodParti(n.parete), f = nodParti(n.solaio), y0 = -f.s, sotto = y0 - 0.32, g = 0.02, L = 0.25, leggera = nodTelaio(p.porta), yt = y0 - g, da = p.porta.da, a = p.porta.a, m = nodMezzo(p.porta), facce = [[0, [1, 0]], [p.s, [-1, 0]]].flatMap(([x, v]) => nodSigilla([x, y0 - g / 2], g * 0.9, v));
      return [...nodPiano(l, f, -L, p.s + L, { fasce: '' }), ...nodV(l, [...p.primi, ...p.poi], 0, sotto, yt, '1'), ...(leggera ? [...nodV(l, [p.porta], 0, sotto, y0), nodLinea(0.5, da + 0.0015, y0 - 0.06, da + 0.0015, y0 - 0.0015, a - 0.0015, y0 - 0.0015, a - 0.0015, y0 - 0.06), ...detVista(libL(da + 0.003, yt - 0.01, a - 0.003, yt - 0.01)), ...detTaglio(libL(m, y0 - 0.008, m, y0 + 0.045))]
        : [...nodV(l, [p.porta], 0, sotto, yt, '1'), ...nodR(l, 'PUR', da + 0.018, yt, a - da - 0.036, g, { penna: 0.18 })]), ...facce,
        ...detTronco([p.s, sotto], [0, sotto], l), ...detTronco([p.s + L, 0], [p.s + L, y0], l), ...detTronco([-L, y0], [-L, 0], l),
        ...nodNote(l, -L, -1, leggera ? [['Sigillante acustico', [0.004, y0 - g / 2], 0, 4], ['Montanti tagliati più corti, liberi di scorrere', [m - 0.02, yt - 0.01], 0, -5], [nosDi('Lastre fissate solo ai montanti', p.posti[0], 'lastre'), [p.posti[0].a / 2, sotto + 0.1]]] : [['Sigillante su cordone', [0.004, y0 - g / 2], 0, 4], ['Striscia comprimibile', [m, y0 - g / 2], 0, -3], ['Il solaio si abbassa senza caricare la parete', [m - 0.03, yt - 0.05], 0, -4], [nosDi('Intonaco interrotto al giunto', p.primi[0], 'malte'), [p.posti[0].a / 2, sotto + 0.1]]]),
        ...(leggera ? nodNote(l, p.s + L, 1, [['Guida fissata solo al solaio', [a - 0.0015, y0 - 0.045], 0, -2]]) : []), ...nodElenco(l, n.solaio.strati, m), ...detAdattato([-L, sotto - detMm(7, l)], l)];
    }, { serve: { parete: serve, solaio: '' }, fonte, nota: 'L\'altezza del giunto dipende dalla freccia del solaio. Armature non indicate', parole: 'giunto scorrimento freccia cartongesso laterizio' })),
  libNodo('NODO-BATTISCOPA', 'Battiscopa e pavimento di legno', [0.6, 0.5], { parete: 'T-FORATI-12', solaio: 'S-PIGNATTE-PARQUET' }, (l, n) => {
    const p = nodParti(n.parete), f = nodParti(n.solaio), su = -f.porta.da, r = f.primi[0] || { spessore: 0 }, sp = r.spessore, alto = 0.2, sotto = su - 0.045, dx = p.s + 0.32, xs = p.s, w = 0.012, b = 0.016, hb = 0.09, asse = 0.09;
    const tavole = Array.from({ length: 4 }, (_, i) => [xs + w + i * asse, Math.min(xs + w + (i + 1) * asse, dx)]).filter(([c, d]) => d - c > 0.01);
    return [...nodV(l, p.posti, 0, su, alto), ...detPezzo('CLS-ARMATO', [[0, sotto], [dx, sotto], [dx, su], [0, su]], { bordo: false }), ...detTaglio(libL(0, su, dx, su)), ...nodO(l, f.primi.slice(1), 0, xs + w, dx), ...nodR(l, 'ANTICALPESTIO', xs, su, w, -sp - su, { angolo: 90 }),
      ...(sp ? tavole.flatMap(([c, d], i) => [...nodR(l, r.materiale, c, -sp, d - c, sp), ...(l <= 10 ? [nodNero(c + 0.02, -sp, c + 0.024, -sp, c + 0.024, -sp + 0.004, c + 0.02, -sp + 0.004), ...(d - c > 0.07 ? [nodNero(c + 0.05, -sp, c + 0.054, -sp, c + 0.054, -sp + 0.004, c + 0.05, -sp + 0.004)] : [])] : [])]) : []),
      ...nodP(l, 'LEGNO-LUNGO', [[xs, 0.002], [xs + b, 0.002], [xs + b, hb - 0.006], [xs + b - 0.006, hb], [xs, hb], [xs, hb - 0.012], [xs + 0.004, hb - 0.016], [xs + 0.004, 0.018], [xs, 0.014]], { angolo: 90, spesso: b }),
      ...detTronco([0, alto], [p.s, alto], l), ...detTronco([dx, 0], [dx, sotto], l), ...detTronco([0, sotto], [dx, sotto], l),
      ...nodNote(l, 0, -1, [['Battiscopa fissato alla parete', [xs + b * 0.6, 0.075], 0, 4], ['Retro scavato: il legno non si imbarca', [xs + 0.002, 0.045]], ['Spazio per il movimento del legno', [xs + w / 2, -sp / 2], 0, -2], ['Striscia elastica', [xs + w / 2, -sp - 0.03], 1, -5]]),
      ...nodNote(l, dx, 1, [['Scanalature sotto le tavole', [xs + w + asse * 2 + 0.022, -sp + 0.002], 0, -12]]), ...nodElenco(l, f.primi, xs + 0.1), ...detAdattato([0, sotto - detMm(8, l)], l)];
  }, { serve: { parete: '', solaio: 'parquet' }, fonte: ['allen', 98], parole: 'zoccolino parquet finitura' })
];

// ---------- solai e balconi ----------
// nodInterpiano(l, p, f, { alto, sotto, dx, primi }): la parete con il cordolo in calcestruzzo e il solaio che ci arriva; primi: gli strati esterni, di norma
// tutti, che passano davanti al cordolo senza interrompersi; vuoto: [da, a], il tratto in altezza che lasciano libero per un altro pezzo
function nodInterpiano(l, p, f, { alto, sotto, dx, primi = p.primi, vuoto }) {
  const su = -f.porta.da, giu = -f.porta.a, xe = p.porta.da, xi = p.porta.a;
  return [...(vuoto ? [...nodV(l, primi, 0, sotto, vuoto[0], '1'), ...nodV(l, primi, 0, vuoto[1], alto, '0')] : nodV(l, primi, 0, sotto, alto)), ...nodV(l, [p.porta], 0, sotto, giu), ...nodV(l, [p.porta], 0, su, alto), ...nodV(l, p.poi, 0, su, alto), ...nodV(l, p.poi, 0, sotto, giu),
    ...detPezzo('CLS-ARMATO', [[xe, giu], [xi, giu], [xi, su], [xe, su]], { bordo: false, partenza: [xi, giu] }), ...detTaglio(libL(xe, giu, xi, giu), libL(xe, su, xi, su), libL(xe, giu, xe, su)), ...nodPiano(l, f, p.s, dx, { porta: [xi, dx] }), ...nodBattiscopa(l, p.s),
    ...detTronco([0, alto], [p.s, alto], l), ...detTronco([0, sotto], [p.s, sotto], l), ...detTronco([dx, 0], [dx, -f.s], l)];
}
// nodPendenza(l, b, y, sx, dx): le finiture di un balcone in pendenza verso sx; l'ultimo strato pieno (il massetto) prende la pendenza
function nodPendenza(l, b, y, sx, dx, k = 0.015) {
  const i = nodPiuSpesso(b.primi, s => s.spessore > 0 && nodCat(s) === 'calcestruzzi'), m = b.primi[i], cala = (dx - sx) * k, sopra = i < 0 ? b.primi : b.primi.slice(0, i);
  return [...(m ? nodP(l, m.materiale, [[sx, y - m.a], [dx, y - m.a], [dx, y - m.da], [sx, y - m.da - cala]], { spesso: m.spessore }) : []), ...nodGiro(l, sopra, [[sx, y - (m ? cala : 0)], [dx, y]], -1)];
}
// nodBalcone(l, n, passante): il balcone che esce dalla soletta, con il taglio termico o senza
function nodBalcone(l, n, passante) {
  const p = nodParti(n.parete), f = nodParti(n.solaio), b = nodParti(n.balcone), xe = p.porta.da, su = -f.porta.da, giu = -f.porta.a, hb = b.porta.spessore, yb = su - hb, y = su + b.porta.da, alto = 0.45, sotto = giu - 0.3, sx = -0.6, dx = p.s + 0.5, ym = (su + yb) / 2, fondo = su - (b.s - b.porta.da);
  return [...nodV(l, p.primi, 0, su, alto, '0'), ...nodV(l, p.primi, 0, sotto, yb, '1'), ...nodV(l, [p.porta, ...p.poi], 0, su, alto), ...nodV(l, [p.porta, ...p.poi], 0, sotto, giu), ...nodPiano(l, f, p.s, dx, { porta: [xe, dx] }), ...nodBattiscopa(l, p.s),
    ...nodO(l, [b.porta], y, sx, passante ? xe : 0), ...nodO(l, b.poi, y, sx, 0), ...nodPendenza(l, b, y, sx, 0), ...detFoglio('GUAINA', [[0, su + 0.01], [0, y + 0.15]]), ...nodR(l, 'PIASTRELLE', -0.012, y + 0.004, 0.012, 0.09, { angolo: 90 }),
    ...(passante ? detTaglio(libL(xe, giu, xe, Math.min(yb, su))) : [...detTaglio(libL(xe, giu, xe, su)), ...nodR(l, 'XPS', 0, yb, xe, hb, { angolo: 90 }), nodLinea(0.5, -0.3, su - 0.035, xe + 0.3, su - 0.035), nodLinea(0.5, -0.08, yb + 0.03, xe + 0.08, yb + 0.03), nodLinea(0.35, -0.02, yb + 0.03, xe + 0.02, su - 0.035)]),
    ...detTronco([0, alto], [p.s, alto], l), ...detTronco([0, sotto], [p.s, sotto], l), ...detTronco([dx, 0], [dx, -f.s], l), ...detTronco([sx, fondo], [sx, y], l),
    ...nodNote(l, sx, -1, [[nosDi('Cappotto fino alla soletta', p.isola, 'isolanti'), [nodMezzo(p.isola), 0.25]], ['Guaina risvoltata sulla parete, 15,00 cm', [0, y + 0.14]], ['Pavimento in pendenza verso l\'esterno', [sx + 0.2, y - 0.01], 0, 4],
      ...(passante ? [['Ponte termico: la soletta attraversa l\'isolante', [xe * 0.5, ym]]] : [['Elemento isolante al posto del calcestruzzo', [xe * 0.35, ym + 0.01]], ['Solo le barre lo attraversano', [-0.07, yb + 0.03], 0, -3]]), [nosDi('Cappotto anche sotto il balcone', p.isola, 'isolanti'), [nodMezzo(p.isola), sotto + 0.12], 1]]),
    ...(passante ? nodNote(l, dx, 1, [['Zona fredda, rischio di condensa', [p.s + 0.012, giu - 0.03], 0, -6]]) : []), ...nodElenco(l, n.solaio.strati, p.s + 0.2), ...detAdattato([sx, sotto - detMm(6, l)], l)];
}
const NOD_RUOLI_BALCONE = { parete: 'M-CAPPOTTO-LATERIZIO', solaio: 'S-SOLETTA-GALLEGGIANTE', balcone: 'S-BALCONE' }, NOD_SERVE_BALCONE = { parete: 'cappotto muratura', solaio: 'soletta finito alto', balcone: 'soletta finito alto' };
const LIB_NODI_SOLAI = [
  libNodo('NODO-SOLAIO-CAPPOTTO', 'Solaio e parete con cappotto', [1.15, 1.25], { parete: 'M-CAPPOTTO-LATERIZIO', solaio: 'S-INTERPIANO-PIGNATTE' }, (l, n) => {
    const p = nodParti(n.parete), f = nodParti(n.solaio), m = -(f.porta.da + f.porta.a) / 2, alto = 0.45, sotto = -0.7, dx = p.s + 0.62;
    return [...nodInterpiano(l, p, f, { alto, sotto, dx }),
      ...nodNote(l, 0, -1, [[nosDi('Intonaco armato', p.primi[0], 'malte'), [p.posti[0].a / 2, 0.3], 1], [nosDi('Isolante continuo davanti al cordolo', p.isola, 'isolanti'), [nodMezzo(p.isola), m + 0.04]], ['Cordolo in calcestruzzo armato', [nodMezzo(p.porta), m - 0.04]], [nosDi('Muratura portante', p.porta, 'murature'), [nodMezzo(p.porta), sotto + 0.12]]]),
      ...nodElenco(l, n.solaio.strati, p.s + 0.35), ...detAdattato([0, sotto - detMm(7, l)], l)];
  }, { serve: { parete: 'cappotto muratura', solaio: 'finito alto' }, fonte: [['allen', 65], ['neufert', 473], ['neufert', 77]], nota: 'Armature non indicate', parole: 'interpiano cordolo ponte termico isolamento esterno' }),
  libNodo('NODO-SOLAIO-DOPPIO-STRATO', 'Solaio e parete a doppio strato', [1.15, 1.2], { parete: 'M-DOPPIO-ARIA', solaio: 'S-SOLETTA-GALLEGGIANTE' }, (l, n) => {
    const p = nodParti(n.parete), f = nodParti(n.solaio), xe = p.porta.da, xi = p.porta.a, su = -f.porta.da, giu = -f.porta.a, i = p.primi.findIndex(s => nodCat(s) === 'murature'), par = p.primi[i] || { da: 0, a: 0, spessore: 0 }, fuori = p.primi.slice(0, i + 1), dietro = p.primi.slice(i + 1), t = 0.01, ya = giu + 0.045, g = 0.014, soffice = 0.02, alto = 0.45, sotto = giu - 0.35, dx = p.s + 0.5, pad = 0.012, xs = xe - pad - t, yT = su + 0.14;
    return [...nodV(l, fuori, 0, ya + t, alto, '0'), ...nodV(l, fuori, 0, sotto, ya - g, '1'), ...(par.spessore ? [...nodCorsi(l, par.da, par.a, ya + t, alto), ...nodCorsi(l, par.da, par.a, sotto, ya - g)] : []), ...nodV(l, dietro, 0, sotto, alto),
      ...nodV(l, [p.porta], 0, su, alto), ...nodV(l, p.poi, 0, su, alto), ...nodV(l, [p.porta, ...p.poi], 0, sotto, giu - soffice, '1'), ...nodR(l, 'PUR', xe + 0.03, giu - soffice, p.porta.spessore - 0.06, soffice, { penna: 0.18 }), ...nodSigilla([xe, giu - soffice / 2], soffice * 0.9, [1, 0]), ...nodSigilla([p.s, giu - soffice / 2], soffice * 0.9, [-1, 0]),
      ...nodPiano(l, f, p.s, dx, { porta: [xe, dx] }), ...nodBattiscopa(l, p.s), ...detTaglio(libL(xe, giu, xe, su)),
      ...detVista(libR(xe - pad, ya + 0.02, pad, 0.11)), nodNero(xs, ya, xs + t, ya, xs + t, ya + 0.14, xs, ya + 0.14), nodNero(par.da + 0.025, ya, xs, ya, xs, ya + t, par.da + 0.025, ya + t), ...detVista(libL(xs - 0.01, ya + 0.09, xe + 0.09, ya + 0.09), libR(xe + 0.02, ya + 0.075, 0.07, 0.03)),
      ...(par.spessore ? [...nodR(l, 'PUR', par.da + 0.025, ya - g, par.spessore - 0.025, g, { penna: 0.18 }), ...nodSigilla([par.da, ya - g / 2 + 0.003], g, [1, 0]), nodVia(0.35, 'tratteggiata', par.da, ya + t + 0.055, par.a, ya + t + 0.055), ...detVista(libL(par.da + 0.03, su + 0.35, xe + 0.08, su + 0.35))] : []),
      ...detFoglio('GUAINA', [[xe + 0.08, yT], [xe, yT], [xe, ya + 0.155], [xs - 0.002, ya + 0.145], [xs - 0.002, ya + t + 0.002], [-0.012, ya + t + 0.002], [-0.018, ya - 0.004]]),
      ...detTronco([0, alto], [p.s, alto], l), ...detTronco([0, sotto], [p.s, sotto], l), ...detTronco([dx, 0], [dx, -f.s], l),
      ...nodNote(l, 0, -1, [['Legatura metallica', [par.a + 0.01, su + 0.35], 1], ['Guaina sopra il profilo', [xe, yT - 0.05]], ['Fori di scarico', [par.da + 0.03, ya + t + 0.055]], ['Angolare staccato dalla soletta', [par.a + 0.01, ya + t / 2]], ['Giunto morbido sotto il profilo', [par.da + 0.06, ya - g / 2], 0, -3], [nosDi('Isolante dietro il paramento', p.isola, 'isolanti'), [nodMezzo(p.isola), sotto + 0.14], 1]]),
      ...nodNote(l, dx, 1, [['Giunto morbido fra muro e soletta', [xi - 0.06, giu - soffice / 2], 0, -5], ['Muro interno', [nodMezzo(p.porta), sotto + 0.14], 1]]),
      ...nodElenco(l, n.solaio.strati, p.s + 0.2), ...detAdattato([0, sotto - detMm(7, l)], l)];
  }, { serve: { parete: 'paramento', solaio: 'soletta finito alto' }, fonte: [['allen', 339], ['allen', 101], ['neufert', 77]], nota: 'Armature non indicate. L\'angolare si calcola', parole: 'cassavuota mattoni a vista angolare interpiano giunto morbido' }),
  libNodo('NODO-SOLAIO-CLS-TAGLIO-TERMICO', 'Solaio e muro di calcestruzzo isolato', [0.95, 1.1], { parete: 'M-CLS-ISOLATO-DENTRO', solaio: 'S-SOLETTA-GALLEGGIANTE' }, (l, n) => {
    const p = nodParti(n.parete), f = nodParti(n.solaio), su = -f.porta.da, giu = -f.porta.a, xi = p.porta.a, j = p.poi.findIndex(s => nodCat(s) === 'isolanti'), iso = p.poi.slice(0, j + 1), altri = p.poi.slice(j + 1), xp = iso.length ? iso[j].a : xi, alto = 0.4, sotto = giu - 0.35, dx = p.s + 0.6, m = (su + giu) / 2;
    return [...nodV(l, [...p.primi, p.porta, ...iso], 0, sotto, alto), ...nodV(l, altri, 0, su, alto), ...nodV(l, altri, 0, sotto, giu), ...nodPiano(l, f, p.s, dx, { porta: [xp, dx] }), ...nodBattiscopa(l, p.s), ...detTaglio(libL(xp, giu, xp, su)),
      nodVia(0.35, 'tratteggiata', xi - 0.14, m, xp + 0.14, m), ...detTronco([0, alto], [p.s, alto], l), ...detTronco([0, sotto], [p.s, sotto], l), ...detTronco([dx, 0], [dx, -f.s], l),
      ...nodNote(l, 0, -1, [[nosDi('Calcestruzzo a vista', p.porta, 'calcestruzzi'), [nodMezzo(p.porta), 0.25]], [nosDi('Isolante continuo fra muro e soletta', iso[0]), [(xi + xp) / 2, su - 0.04]], ['Collegamenti armati solo a tratti', [xi - 0.1, m], 0, -4], [nosDi('Barriera al vapore', altri[0], 'BARRIERA-VAPORE'), [altri.length ? altri[0].da : xp, sotto + 0.2], 1]]),
      ...nodNote(l, dx, 1, [['La soletta porta nell\'altra direzione', [dx - 0.1, m - 0.03], 0, -18]]), ...nodElenco(l, n.solaio.strati, p.s + 0.25), ...detAdattato([0, sotto - detMm(7, l)], l)];
  }, { serve: { parete: 'dentro', solaio: 'soletta finito alto' }, fonte: ['allen', 295], stato: 'verificare', nota: 'Armature non indicate. Se serve resistenza al fuoco, fra muro e soletta va lana minerale', parole: 'ponte termico cemento a vista interpiano' }),
  libNodo('NODO-SOLAIO-FACCIATA-CONTINUA', 'Solaio e facciata continua', [1.05, 1.25], { pannello: 'M-FACCIATA-CALDA', solaio: 'S-UFFICI', controsoffitto: 'K-PANNELLI' }, (l, n) => {
    const q = nodParti(n.pannello), f = nodParti(n.solaio), k = nodParti(n.controsoffitto), x0 = 0.02, xp = x0 + q.s, mont = [0.06, 0.2], xb = Math.max(xp, mont[1]) + 0.05, su = -f.porta.da, giu = -f.porta.a, yk = -f.s - k.s, t1 = 0.03, t2 = yk - 0.02, h = 0.05, alto = 0.35, sotto = yk - 0.3, dx = xb + 0.65, vetro = 0.028;
    const traverso = (y, v) => [...[x0 - 0.008, x0 + vetro].flatMap((x, i) => [v, ...(i ? [] : [-v])].map(w => (w > 0 ? y + h - 0.012 : y + 0.002)).map(yg => nodNero(x, yg, i ? mont[0] : x0, yg, i ? mont[0] : x0, yg + 0.01, x, yg + 0.01))), ...detTaglio(libR(mont[0], y, mont[1] - mont[0], h)), ...detVista(libR(mont[0] + 0.004, y + 0.004, mont[1] - mont[0] - 0.008, h - 0.008)), nodNero(0, y, 0.012, y, 0.012, y + h, 0, y + h), ...nodR(l, 'PUR', 0.012, y + 0.016, mont[0] - 0.012, h - 0.032, { penna: 0.18 })];
    const lastre = (y1, y2) => [...[0, vetro - 0.005].flatMap(d => nodR(l, 'VETRO', x0 + d, y1, 0.005, y2 - y1)), ...[mont[0], mont[1]].flatMap(x => detVista(libL(x, Math.max(y1, sotto), x, y2)))];
    return [...lastre(t1 + h - 0.014, alto), ...lastre(sotto, t2 + 0.014), ...traverso(t1, 1), ...traverso(t2, -1), ...nodV(l, q.posti, x0, t2 + h, t1, '01'),
      ...nodPiano(l, f, xb, dx, { fasce: '' }), ...detTaglio(libL(xb, giu, xb, 0)), ...nodR(l, 'LANA-PANNELLO', xp, giu + 0.03, xb - xp, f.porta.spessore - 0.03), nodLinea(0.5, xp, su + 0.003, xb + 0.03, su + 0.003), nodLinea(0.5, xp, giu + 0.027, xb - 0.002, giu + 0.027, xb - 0.002, giu + 0.09), nodLinea(0.35, xp, 0.003, xb + 0.04, 0.003),
      nodNero(xb + 0.01, su, xb + 0.17, su, xb + 0.17, su + 0.012, xb + 0.01, su + 0.012), nodVia(0.35, 'tratteggiata', mont[1] - 0.03, su + 0.012, xb + 0.01, su + 0.012), ...detTaglio(libL(xb + 0.1, su + 0.03, xb + 0.1, su - 0.09)),
      ...nodO(l, k.posti.filter(s => nodCat(s) !== 'aria'), -f.s, xp, dx, '0'), ...[0.15, 0.55].flatMap(d => detVista(libL(xb + d, giu, xb + d, yk + 0.02))), nodNero(xp, yk - 0.004, xp + 0.025, yk - 0.004, xp + 0.025, yk, xp, yk),
      ...detTronco([0, alto], [mont[1], alto], l), ...detTronco([0, sotto], [mont[1], sotto], l), ...detTronco([dx, 0], [dx, yk], l),
      ...nodNote(l, 0, -1, [['Vetro isolante', [x0 + vetro, alto - 0.08]], ['Montante in vista', [mont[1] - 0.03, alto - 0.15], 1], ['Traverso alla quota del pavimento', [mont[0] + 0.05, t1 + h / 2]], [q.isola.spessore ? 'Pannello cieco isolato' : 'Pannello cieco', [nodMezzo(q.isola, x0), su - 0.06]], ['Lana minerale contro il fuoco', [(xp + xb) / 2, (su + giu) / 2]], ['Staffa che regge il montante', [xb + 0.03, su + 0.006], 1], ['Traverso alla quota del controsoffitto', [mont[0] + 0.05, t2 + h / 2]]]),
      ...nodNote(l, dx, 1, [['Controsoffitto', [dx - 0.1, yk + 0.01], 0, -4]]), ...nodElenco(l, n.solaio.strati, xb + 0.32), ...detAdattato([0, sotto - detMm(7, l)], l)];
  }, { serve: { pannello: 'pannello', solaio: 'soletta finito alto', controsoffitto: 'lastra' }, fonte: [['neufert', 112], ['neufert', 78]], stato: 'verificare', nota: 'Profili schematici. La chiusura al fuoco fra facciata e solaio va verificata', parole: 'curtain wall vetro montanti traversi uffici' }),
  libNodo('NODO-SOLAIO-VENTILATA', 'Solaio e parete ventilata', [1.1, 1.2], { parete: 'M-VENTILATA-LASTRE', solaio: 'S-INTERPIANO-PIGNATTE' }, (l, n) => {
    const p = nodParti(n.parete), f = nodParti(n.solaio), j = p.primi.findIndex(s => nodCat(s) === 'aria'), pelle = p.primi.slice(0, Math.max(j, 0)), aria = p.primi[j] || { da: 0, a: 0 }, xe = p.porta.da, su = -f.porta.da, giu = -f.porta.a, m = (su + giu) / 2 + 0.03, g = 0.01, alto = 0.45, sotto = giu - 0.33, dx = p.s + 0.55, ys = m - 0.06;
    return [...nodInterpiano(l, p, f, { alto, sotto, dx, primi: p.primi.slice(Math.max(j, 0)) }), ...nodV(l, pelle, 0, m + g / 2, alto, '0'), ...nodV(l, pelle, 0, sotto, m - g / 2, '1'),
      nodLinea(0.35, aria.da + 0.003, sotto, aria.da + 0.003, alto), nodNero(aria.da + 0.003, ys, xe - 0.008, ys, xe - 0.008, ys + 0.005, aria.da + 0.003, ys + 0.005), nodNero(xe - 0.008, ys - 0.03, xe - 0.005, ys - 0.03, xe - 0.005, ys + 0.03, xe - 0.008, ys + 0.03), ...nodR(l, 'PUR', xe - 0.005, ys - 0.035, 0.005, 0.07), ...detTaglio(libL(xe - 0.012, ys + 0.018, xe + 0.08, ys + 0.018)),
      ...(aria.a > aria.da ? detVista(libL(-detMm(3.5, l), m, aria.da + 0.008, m), libL(aria.da - 0.006, m + 0.006, aria.da + 0.008, m, aria.da - 0.006, m - 0.006)) : []),
      ...nodNote(l, 0, -1, [[nosDi('Lastre di rivestimento', pelle[0], 'lastre LASTRE-PIETRA'), [pelle.length ? pelle[0].a / 2 : 0, 0.32]], ['Intercapedine continua, aperta sotto e sopra', [(aria.da + aria.a) / 2, 0.16]], ['Giunto aperto fra le lastre', [-detMm(2, l), m], 1, 6], ['Mensola con rondella isolante', [aria.a + 0.03, ys + 0.0025], 0, -3], [nosDi('Isolante continuo davanti al cordolo', p.isola, 'isolanti'), [nodMezzo(p.isola), giu + 0.01], 0, -6], ['Muro portante', [nodMezzo(p.porta), sotto + 0.12], 1]]),
      ...nodElenco(l, n.solaio.strati, p.s + 0.3), ...detAdattato([0, sotto - detMm(7, l)], l)];
  }, { serve: { parete: 'muratura ventilata', solaio: 'finito alto' }, fonte: [['neufert', 78], ['allen', 32], ['allen', 33]], nota: 'Armature non indicate. Gli ancoraggi si calcolano', parole: 'facciata ventilata sottostruttura interpiano cordolo' }),
  libNodo('NODO-BALCONE-TAGLIO-TERMICO', 'Balcone a sbalzo con taglio termico', [1.55, 1.15], NOD_RUOLI_BALCONE, (l, n) => nodBalcone(l, n, false), { serve: NOD_SERVE_BALCONE, fonte: [['neufert', 155], ['allen', 58]], nota: 'Armature solo accennate. L\'elemento isolante si calcola', parole: 'mensola soletta ponte termico' }),
  libNodo('NODO-BALCONE-PASSANTE', 'Balcone a sbalzo senza taglio termico', [1.55, 1.15], NOD_RUOLI_BALCONE, (l, n) => nodBalcone(l, n, true), { serve: NOD_SERVE_BALCONE, fonte: [['neufert', 155], ['allen', 58]], nota: 'Serve per l\'esistente e per confronto: fra interno ed esterno passa calore. Armature non indicate', parole: 'mensola soletta passante ponte termico esistente' }),
  libNodo('NODO-BALCONE-STACCATO', 'Balcone su struttura separata', [1.7, 1.3], NOD_RUOLI_BALCONE, (l, n) => {
    const p = nodParti(n.parete), f = nodParti(n.solaio), b = nodParti(n.balcone), su = -f.porta.da, giu = -f.porta.a, y = su + b.porta.da, yb = su - b.porta.spessore, alto = 0.4, sotto = giu - 0.45, g = 0.03, x1 = -0.72, sx = x1 - 0.13, dx = p.s + 0.45, pil = [-0.58, -0.33], m = (su + Math.max(giu, yb)) / 2, xc = x1 - 0.008;
    return [...nodInterpiano(l, p, f, { alto, sotto, dx }), ...nodO(l, [b.porta], y, x1, -g, '01'), ...nodO(l, b.poi, y, x1, pil[0], '0'), ...nodO(l, b.poi, y, pil[1], -g, '1'), ...nodPendenza(l, b, y, x1, -g), ...detTaglio(libL(-g, su, -g, y)), ...detTaglio(libL(pil[0], sotto, pil[0], yb), libL(pil[1], sotto, pil[1], yb)), ...detPezzo('CLS-ARMATO', [[pil[0], sotto], [pil[1], sotto], [pil[1], yb], [pil[0], yb]], { bordo: false }),
      nodLinea(0.5, x1, su + 0.012, xc, su + 0.012, xc, su - 0.07, sx + 0.02, su - 0.07, sx + 0.02, su + 0.02, sx + 0.01, su + 0.02), ...detTaglio(libL(-g - 0.1, m, p.porta.da + 0.09, m)), ...detTronco([pil[0], sotto], [pil[1], sotto], l),
      ...nodNote(l, sx, -1, [['Pavimento in pendenza verso la gronda', [x1 + 0.15, y - 0.012], 0, 8], ['Gronda sul bordo', [sx + 0.05, su - 0.07], 0, 0], ['Pilastro proprio del balcone', [pil[0] + 0.1, sotto + 0.12]], ['Soletta prefabbricata, staccata', [x1 + 0.12, (su + yb) / 2 - 0.02], 0, -4]]),
      ...nodNote(l, dx, 1, [[nosDi('Cappotto continuo', p.isola, 'isolanti'), [nodMezzo(p.isola), sotto + 0.3]], ['Muro portante', [nodMezzo(p.porta), sotto + 0.12], 1]]),
      ...nodElenco(l, n.solaio.strati, p.s + 0.2), ...detAdattato([sx, sotto - detMm(6, l)], l)];
  }, { serve: NOD_SERVE_BALCONE, fonte: ['neufert', 155], nota: 'Armature non indicate', parole: 'ballatoio prefabbricato pilastri indipendente' }),
  libNodo('NODO-BALCONE-APPESO', 'Balcone di acciaio appeso', [1.65, 1.25], { parete: 'M-CAPPOTTO-LATERIZIO', solaio: 'S-SOLETTA-GALLEGGIANTE' }, (l, n) => {
    const p = nodParti(n.parete), f = nodParti(n.solaio), su = -f.porta.da, giu = -f.porta.a, xe = p.porta.da, m = (su + giu) / 2, h = 0.14, yt = m + h / 2, yd = yt + 0.04, a = 0.03, x1 = -0.8, alto = 0.45, sotto = giu - 0.3, sx = x1 - 0.05, dx = p.s + 0.45, t = 0.012, tt = 0.028, k = 0.6;
    const assi = Array.from({ length: 6 }, (_, i) => -a - 0.005 - (i + 1) * 0.126).filter(x => x > x1 - 0.01), tir = [x1 + 0.12, yt], su2 = [tir[0] + (alto - yt) * k, alto];
    return [...nodInterpiano(l, p, f, { alto, sotto, dx, vuoto: [m - 0.09, m + 0.09] }), ...nodR(l, 'PUR', 0, m - 0.09, xe, 0.18), nodNero(-t, m - 0.09, 0, m - 0.09, 0, m + 0.09, -t, m + 0.09), nodNero(-a, m - 0.08, -a + t, m - 0.08, -a + t, m + 0.08, -a, m + 0.08), ...[-0.05, 0.05].flatMap(d => detTaglio(libL(-a - 0.02, m + d, xe + 0.12, m + d))),
      ...detVista(libR(x1, m - h / 2, -a - x1, h), libL(x1, m - h / 2 + 0.01, -a, m - h / 2 + 0.01), libL(x1, yt - 0.01, -a, yt - 0.01)), nodNero(x1 - 0.008, m - h / 2, x1, m - h / 2, x1, yt, x1 - 0.008, yt),
      ...nodR(l, 'LEGNO-LUNGO', x1, yt, -a - x1, yd - yt, { penna: 0.18 }), ...assi.flatMap(x => nodR(l, 'LEGNO-TESTA', x, yd, 0.118, tt)),
      ...[-0.006, 0.006].flatMap(d => detVista(libL(tir[0] + d, tir[1] - 0.04, su2[0] + d, su2[1]))), ...detTaglio(libC(tir[0], tir[1] - 0.05, 0.012)), ...detTronco([su2[0] - 0.03, alto], [su2[0] + 0.03, alto], l),
      ...nodNote(l, sx, -1, [['Tirante, agganciato al piano di sopra', [tir[0] + (0.2 - yt) * k, 0.2]], ['Tavole distanziate, l\'acqua passa', [x1 + 0.2, yd + tt / 2], 0, 4], ['Profili di acciaio zincato', [x1 + 0.08, m - 0.02], 0, -2], ['Piastra avvitata fuori dal cappotto', [-a + 0.004, m - 0.072], 0, -6], ['Distanziale strutturale isolante', [xe * 0.5, m - 0.075], 0, -10], [nosDi('Cappotto continuo', p.isola, 'isolanti'), [nodMezzo(p.isola), sotto + 0.1], 1]]),
      ...nodElenco(l, n.solaio.strati, p.s + 0.2), ...detAdattato([sx, sotto - detMm(6, l)], l)];
  }, { serve: { parete: 'cappotto muratura', solaio: 'soletta finito alto' }, fonte: [['neufert', 155], ['allen', 58]], nota: 'Profili e ancoraggi schematici, da calcolare. Parapetto non indicato', parole: 'ballatoio ferro legno tiranti sospeso' }),
  libNodo('NODO-PAVIMENTO-GALLEGGIANTE', 'Pavimento galleggiante contro la parete', [0.9, 0.75], { parete: 'T-FORATI-12', solaio: 'S-SOLETTA-GALLEGGIANTE' }, (l, n) => {
    const p = nodParti(n.parete), f = nodParti(n.solaio), su = -f.porta.da, alto = 0.3, sx = -0.22, dx = p.s + 0.5, w = NOD_FASCIA, m = nosStrato(f.primi, 'calcestruzzi lastre'), e = nosStrato(f.primi, 'isolanti');
    return [...nodPiano(l, f, p.s, dx, { porta: [sx, dx] }), ...nodPiano(l, { ...f, porta: { ...f.porta, spessore: 0, a: f.porta.da, materiale: 'SEPARATORE' }, poi: [] }, sx, 0, { fasce: '1' }), ...nodO(l, f.poi, 0, sx, p.s), ...nodV(l, p.posti, 0, su, alto), ...nodBattiscopa(l, p.s), ...nodBattiscopa(l, 0, -1),
      ...detTronco([0, alto], [p.s, alto], l), ...detTronco([dx, 0], [dx, -f.s], l), ...detTronco([sx, -f.s], [sx, 0], l),
      ...nodNote(l, sx, -1, [['Battiscopa staccato dal pavimento', [-0.007, 0.05], 0, 8], ['Striscia elastica fino al pavimento finito', [-w / 2, -0.02], 0, 5], [nosDi('Massetto galleggiante, senza contatti', m, 'MASSETTO'), [sx + 0.06, nosDentro(m, -0.045)], 0, 2], [nosDi('Strato elastico senza interruzioni', e), [sx + 0.09, nosDentro(e, 0.05 - f.porta.da)], 0, -2], ['Solaio', [sx + 0.05, su - 0.1]]]),
      ...nodElenco(l, n.solaio.strati, p.s + 0.18), ...detAdattato([sx, -f.s - detMm(7, l)], l)];
  }, { serve: { parete: '', solaio: 'galleggiante massetto' }, fonte: ['neufert', 479], nota: 'Armature non indicate', parole: 'massetto acustica calpestio tramezzo battiscopa' }),
  libNodo('NODO-PAVIMENTO-BAGNO', 'Pavimento galleggiante di un bagno', [0.9, 0.85], { parete: 'T-FORATI-12', solaio: 'S-INTERPIANO-PIGNATTE' }, (l, n) => {
    const p = nodParti(n.parete), f = nodParti(n.solaio), su = -f.porta.da, alto = 0.35, sx = -0.18, dx = p.s + 0.55, w = NOD_FASCIA, r = f.primi[0], sp = r ? r.spessore : 0, xr = p.s + 0.005, yr = -sp;
    return [...nodO(l, f.primi.slice(1), 0, p.s + w, dx), ...nodO(l, f.primi.slice(0, 1), 0, xr + sp + 0.006, dx, '0'), ...nodR(l, 'ANTICALPESTIO', p.s, su, w, yr - su, { angolo: 90 }), ...nodO(l, [f.porta], 0, sx, dx), ...nodO(l, f.poi, 0, sx, dx), ...nodO(l, f.primi, 0, sx, -w), ...nodR(l, 'ANTICALPESTIO', -w, su, w, -su, { angolo: 90 }), ...nodV(l, p.posti, 0, su, alto), ...nodBattiscopa(l, 0, -1),
      ...(sp ? [...nodR(l, 'PIASTRELLE', xr, 0.006, sp, alto - 0.006, { angolo: 90 }), nodNero(p.s + 0.002, yr, xr + sp + 0.006, yr, xr + sp + 0.006, 0, xr + sp, 0.006, xr, 0.006)] : []), ...detFoglio('GUAINA', [[p.s + 0.002, 0.2], [p.s + 0.002, yr], [dx, yr]]),
      ...detTronco([0, alto], [p.s + 0.02, alto], l), ...detTronco([dx, 0], [dx, -f.s], l), ...detTronco([sx, -f.s], [sx, 0], l),
      ...nodNote(l, sx, -1, [[sp && 'Rivestimento della parete', [xr + sp / 2, 0.26]], ['Guaina risvoltata sotto le piastrelle', [p.s + 0.002, 0.15]], ['Sigillante elastico nell\'angolo', [xr + sp, 0], 0, 2], ['Striscia elastica dietro il massetto', [p.s + w / 2, -0.05], 0, -2]]),
      ...nodElenco(l, n.solaio.strati, p.s + 0.3), ...detAdattato([sx, -f.s - detMm(7, l)], l)];
  }, { serve: { parete: '', solaio: 'piastrelle' }, fonte: ['neufert', 479], nota: 'Armature non indicate. La guaina sotto le piastrelle si aggiunge alla stratigrafia', parole: 'massetto acustica impermeabilizzazione doccia piastrelle' }),
  libNodo('NODO-CONTROSOFFITTO-PANNELLI', 'Controsoffitto a pannelli, appeso', [1.5, 0.65], { solaio: 'S-SOLETTA-GALLEGGIANTE', controsoffitto: 'K-PANNELLI' }, (l, n) => {
    const f = nodParti(n.solaio), k = nodParti(n.controsoffitto), a = 0.7, y0 = -f.s, vuoto = k.posti.filter(s => nodCat(s) === 'aria').reduce((m, s) => Math.max(m, s.a), 0), yp = y0 - vuoto, pelle = k.posti.filter(s => s.da >= vuoto - 1e-9), yk = y0 - k.s, t = 0.002, giu = -f.porta.a, hc = Math.min(0.1, vuoto * 0.5);
    const profilo = x => [nodNero(x - 0.012, yk - t, x + 0.012, yk - t, x + 0.012, yk, x - 0.012, yk), nodNero(x - t / 2, yk, x + t / 2, yk, x + t / 2, yk + 0.038, x - t / 2, yk + 0.038), ...detVista(libL(x, yk + 0.038, x, giu - 0.004)), nodNero(x - 0.015, y0 - 0.006, x + 0.015, y0 - 0.006, x + 0.015, y0, x - 0.015, y0)], giunti = [-0.6, 0, 0.6];
    return [...nodPiano(l, f, -a, a, { fasce: '' }), ...[[-a, -0.6], [-0.6, 0], [0.6, a]].flatMap(([p, q]) => nodO(l, pelle, y0, p + 0.003 * (p > -a), q - 0.003 * (q < a), '01')), ...giunti.flatMap(profilo),
      ...detTaglio(libL(0.02, yk + 0.002, 0.58, yk + 0.002, 0.52, yp + 0.05, 0.08, yp + 0.05, 0.02, yk + 0.002)), ...[0.2, 0.3, 0.4].flatMap(x => detVista(libC(x, yp + 0.02, 0.013))),
      ...detTaglio(libR(-0.45, y0 - 0.02 - hc, 0.3, hc)), ...detVista(libL(-0.45, y0 - 0.02, -0.15, y0 - 0.02 - hc), libL(-0.45, y0 - 0.02 - hc, -0.15, y0 - 0.02)), ...detTronco([a, 0], [a, yk], l), ...detTronco([-a, yk], [-a, 0], l),
      ...nodNote(l, -a, -1, [[nosDi('Soletta', f.porta, 'calcestruzzi'), [-a + 0.07, (giu - f.porta.da) / 2]], ['Canale dell\'aria', [-0.4, y0 - 0.02 - hc * 0.4], 0, 3], ['Pendino regolabile', [-0.6, yp + 0.05]], ['Profilo a T rovescia', [-0.608, yk - t / 2], 0, -1], ['Pannello che si solleva', [-0.5, (yp + yk) / 2], 0, -12]]), ...nodNote(l, a, 1, [['Apparecchio luminoso', [0.5, yp + 0.03]], ['Spazio per gli impianti', [0.66, y0 - vuoto * 0.35], 1]]),
      ...nodElenco(l, n.solaio.strati, 0.1), ...detAdattato([-a, yk - detMm(16, l)], l)];
  }, { serve: { solaio: '', controsoffitto: 'lastra' }, fonte: ['allen', 125], nota: 'Le altezze del vano dipendono dagli impianti', parole: 'impianti plenum quadrotti uffici sospeso' }),
  libNodo('NODO-CONTROSOFFITTO-LASTRE', 'Controsoffitto di lastre, contro la parete', [1.1, 0.95], { parete: 'T-FORATI-12', solaio: 'S-INTERPIANO-PIGNATTE', controsoffitto: 'K-LASTRE-LANA' }, (l, n) => {
    const p = nodParti(n.parete), f = nodParti(n.solaio), k = nodParti(n.controsoffitto), y0 = -f.s, yk = y0 - k.s, x0 = p.s, dx = x0 + 0.85, vuoto = k.posti.filter(s => nodCat(s) === 'aria').reduce((m, s) => Math.max(m, s.a), 0), yl = y0 - vuoto, pelle = k.posti.filter(s => s.da >= vuoto - 1e-9), lastra = pelle[pelle.length - 1], yi = y0 - lastra.da, sotto = yk - 0.22, g = 0.008, ult = lastra.da - vuoto > 0.03 ? lastra.da - vuoto : 0.03;
    const c = (x, y, w, h) => [nodLinea(0.35, x + w, y + h - 0.006, x + w, y, x, y, x, y + h - 0.006)];
    return [...nodPiano(l, f, 0, dx, { fasce: '' }), ...nodV(l, p.posti, 0, sotto, y0), ...nodO(l, pelle.slice(0, -1), y0, x0, dx), ...nodO(l, [lastra], y0, x0 + g, dx, '0'), ...nodSigilla([x0 + g / 2, yk], g, [0, 1]), nodLinea(0.35, x0 + 0.03, yi, x0 + 0.001, yi, x0 + 0.001, yi + 0.028, x0 + 0.03, yi + 0.028),
      ...[0.18, 0.58].flatMap(d => [...c(x0 + d - 0.025, yi, 0.05, Math.min(ult, 0.027)), ...c(x0 + d - 0.02, yi + Math.min(ult, 0.027), 0.04, 0.027), ...detVista(libL(x0 + d, yi + 0.04, x0 + d, y0)), nodNero(x0 + d - 0.015, y0 - 0.005, x0 + d + 0.015, y0 - 0.005, x0 + d + 0.015, y0, x0 + d - 0.015, y0)]),
      ...detTronco([0, sotto], [p.s, sotto], l), ...detTronco([dx, 0], [dx, yk], l), ...detTronco([0, y0], [0, 0], l),
      ...nodNote(l, 0, -1, [[vuoto && 'Spazio per gli impianti', [x0 + 0.09, y0 - vuoto * 0.3]], ['Profilo lungo la parete', [x0 + 0.002, yi + 0.02], 0, 2], ['Giunto sigillato, la lastra non tocca', [x0 + g / 2, yk], 0, -3], [nosStrato(p.posti, 'malte') ? 'Tramezzo intonacato fino al solaio' : 'Tramezzo fino al solaio', [nodMezzo(p.porta), sotto + 0.07], 1]]),
      ...nodNote(l, dx, 1, [['Pendino con gancio elastico', [x0 + 0.58, y0 - vuoto * 0.35], 0, 0], [pelle.length > 1 && nosDi('Lana minerale sulle lastre', pelle[0], 'LANA LANA-PANNELLO'), [dx - 0.06, (yl + yi) / 2], 0, 0], [nosDi('Lastra di cartongesso', lastra, 'CARTONGESSO'), [dx - 0.1, (yi + yk) / 2], 0, -5]]), ...nodElenco(l, n.solaio.strati, x0 + 0.38), ...detAdattato([0, sotto - detMm(6, l)], l)];
  }, { serve: { parete: '', solaio: '', controsoffitto: 'lastra' }, fonte: [['neufert', 479], ['allen', 125]], nota: 'Armature non indicate', parole: 'cartongesso acustica ribassato sospeso' }),
  libNodo('NODO-PASSAGGIO-PAVIMENTI', 'Passaggio fra due pavimenti', [0.95, 0.5], { sinistra: 'S-PIGNATTE-PARQUET', destra: 'S-INTERPIANO-PIGNATTE' }, (l, n) => {
    // i due pavimenti finiti restano alla stessa quota: la differenza la prende lo strato di riempimento più spesso sopra il solaio
    const a0 = nodParti(n.sinistra), b0 = nodParti(n.destra), pari = (x, h) => { const i = nodPiuSpesso(x.primi, s => s.spessore > 0 && nodCat(s) === 'calcestruzzi'); return i < 0 ? x : nodParti({ strati: x.posti.map((s, j) => (j === i ? { ...s, spessore: s.spessore + h - x.porta.da } : s)) }); };
    const h = Math.max(a0.porta.da, b0.porta.da), a = pari(a0, h), b = pari(b0, h), L = 0.45, w = NOD_FASCIA, t = 0.003, ra = a.primi[0] ? a.primi[0].spessore : 0, rb = b.primi[0] ? b.primi[0].spessore : 0, mx = -Math.min(Math.max(...a.primi.map(s => (s.materiale === 'MASSETTO' ? s.a : 0)), 0.01), Math.max(...b.primi.map(s => (s.materiale === 'MASSETTO' ? s.a : 0)), 0.01));
    const su = x => x.primi.filter(s => s.a <= -mx + 1e-6), giu = x => x.primi.filter(s => s.a > -mx + 1e-6);
    return [...nodO(l, su(a), 0, -L, -w / 2), ...nodO(l, su(b), 0, w / 2, L), ...nodO(l, giu(a), 0, -L, 0), ...nodO(l, giu(b), 0, 0, L), ...nodO(l, [a.porta], 0, -L, L), ...nodO(l, a.poi, 0, -L, L), ...nodR(l, 'ANTICALPESTIO', -w / 2, mx, w, -mx - Math.max(ra, rb), { angolo: 90 }), nodNero(-t, -Math.max(ra, rb), t, -Math.max(ra, rb), t, 0, -t, 0),
      ...detTronco([L, 0], [L, -a.s], l), ...detTronco([-L, -a.s], [-L, 0], l),
      ...nodNote(l, -L, -1, [[detStratoTesto(a.posti[0]), [-0.3, -ra / 2], 0, 9], ['Giunto elastico anche nel massetto', [0, (mx - Math.max(ra, rb)) / 2], 0, 2], ['Il sottofondo compensa gli spessori', [-0.3, -h + 0.04], 0, -2], ['Solaio', [-0.25, -h - 0.03], 1, -4]]),
      ...nodNote(l, L, 1, [[detStratoTesto(b.posti[0]), [0.3, -rb / 2], 0, 9], ['Pavimenti finiti alla stessa quota', [0.12, 0], 0, 16], ['Profilo sottile fra i due materiali', [0, -Math.max(ra, rb) / 2], 0, 22]]), ...detAdattato([-L, -a.s - detMm(7, l)], l)];
  }, { serve: { sinistra: 'massetto', destra: 'massetto' }, fonte: ['allen', 130], stato: 'verificare', nota: 'Un dislivello, se c\'è, va smussato: la misura massima dipende dalle regole di accessibilità', parole: 'soglia dislivello parquet piastrelle accessibilità' })
];
// le misure che non vengono dagli strati (giunti, profili, scavi, quote) sono scelte qui: ogni voce lo dichiara
const NOD_INDICATIVE = 'Misure indicative, non scritte nella fonte';
const LIB_NODI_TERRA = [...LIB_NODI_ATTACCHI, ...LIB_NODI_SOLAI, ...LIB_NODI_PARETI].map(v => [...v.slice(0, 8), { ...v[8], nota: (v[8].nota ? v[8].nota + '. ' : '') + NOD_INDICATIVE }]);
